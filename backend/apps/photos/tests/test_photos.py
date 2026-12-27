"""Uploading a photo, and who may see it."""

import pytest
from django.core.files.storage import storages

JPEG = b"\xff\xd8\xff\xe0" + b"\0" * 20
PNG = b"\x89PNG\r\n\x1a\n" + b"\0" * 20


@pytest.fixture
def photo(api, draft, webp):
    return api.upload(draft["id"], webp).json()


@pytest.fixture
def with_photo(api, draft, photo, content):
    """The draft, with its photo placed on the sheet."""
    content["elements"].append(
        {"type": "photo", "photoId": photo["id"], "x": 0.5, "y": 0.5, "width": 0.4, "height": 0.2,
         "rotation": 0}
    )  # fmt: skip
    assert api.patch(f"/api/letters/{draft['id']}", {"content": content}).status_code == 200


def test_the_owner_sees_the_photo_of_a_draft(api, draft, photo, webp):
    assert photo["letterId"] == draft["id"]

    response = api.get(f"/api/photos/{photo['id']}")

    assert response.status_code == 200
    assert response.content == webp
    assert response["Content-Type"] == "image/webp"
    assert response["X-Content-Type-Options"] == "nosniff"


@pytest.mark.parametrize(("start", "content_type"), [(JPEG, "image/jpeg"), (PNG, "image/png")])
def test_the_type_comes_from_the_file_and_not_from_its_name(api, draft, start, content_type):
    photo = api.upload(draft["id"], start, name="foto.gif").json()

    assert api.get(f"/api/photos/{photo['id']}")["Content-Type"] == content_type


@pytest.mark.parametrize("file", [b"<svg onload='alert(1)'/>", b"GIF89a" + b"\0" * 20, b"R"])
def test_other_files_are_rejected_even_if_they_are_called_webp(api, draft, file):
    response = api.upload(draft["id"], file)

    assert response.status_code == 415
    assert response.json()["code"] == "photo_type_not_allowed"


@pytest.mark.parametrize(("is_staff", "megabytes"), [(True, 4), (False, 1.5)])
def test_a_photo_can_weigh_up_to_its_limit(api, owner, draft, webp, is_staff, megabytes):
    owner.is_staff = owner.is_superuser = is_staff
    owner.save()
    limit = int(megabytes * 1024 * 1024)
    exact = webp + b"\0" * (limit - len(webp))

    assert api.upload(draft["id"], exact).status_code == 201
    too_large = api.upload(draft["id"], exact + b"\0")
    assert too_large.status_code == 413
    assert too_large.json()["code"] == "photo_too_large"
    assert too_large.json()["detail"] == f"La foto pesa más de {megabytes} MB."


def test_nobody_reaches_the_photos_of_someone_else(stranger_api, draft, photo, webp):
    assert stranger_api.get(f"/api/photos/{photo['id']}").status_code == 404
    assert stranger_api.upload(draft["id"], webp).status_code == 404


def test_a_published_letter_takes_no_more_photos(api, draft, publish, webp):
    publish()

    assert api.upload(draft["id"], webp).status_code == 409


def test_a_letter_only_uses_its_own_photos(api, photo, content):
    other = api.post("/api/letters", {"content": content}).json()
    content["elements"].append(
        {"type": "photo", "photoId": photo["id"], "x": 0.5, "y": 0.5, "width": 0.4, "height": 0.2,
         "rotation": 0}
    )  # fmt: skip

    response = api.patch(f"/api/letters/{other['id']}", {"content": content})

    assert response.status_code == 422
    assert response.json()["problems"][0]["path"] == "elements.9.photoId"


def test_whoever_reads_the_letter_sees_its_photos(visitor, with_photo, photo, publish, webp):
    slug = publish()["slug"]

    response = visitor.get(f"/api/public/letters/{slug}/photos/{photo['id']}")

    assert response.status_code == 200
    assert response.content == webp
    assert response["Cache-Control"] == "private, max-age=1800"
    assert response["X-Robots-Tag"] == "noindex"


def test_a_photo_of_another_letter_is_not_found(visitor, api, with_photo, photo, publish, content):
    publish()
    del content["elements"][-1]
    other = api.post("/api/letters", {"content": content}).json()
    slug = api.post(f"/api/letters/{other['id']}/publish").json()["slug"]

    assert visitor.get(f"/api/public/letters/{slug}/photos/{photo['id']}").status_code == 404


def test_a_photo_taken_out_of_the_letter_is_only_for_its_author(
    visitor, api, draft, with_photo, photo, publish, content
):
    url = f"/api/public/letters/{publish()['slug']}/photos/{photo['id']}"
    assert visitor.get(url).status_code == 200

    api.post(f"/api/letters/{draft['id']}/reopen")
    del content["elements"][-1]
    api.patch(f"/api/letters/{draft['id']}", {"content": content})
    publish()

    assert visitor.get(url).status_code == 404
    assert api.get(f"/api/photos/{photo['id']}").status_code == 200


def test_the_photos_of_a_locked_letter_need_the_permit(visitor, with_photo, photo, publish):
    letter = f"/api/public/letters/{publish(password='margarita')['slug']}"
    url = f"{letter}/photos/{photo['id']}"

    locked = visitor.get(url)
    assert locked.status_code == 403
    assert locked.json()["code"] == "letter_locked"

    visitor.post(f"{letter}/unlock", {"password": "margarita"})
    assert visitor.get(url).status_code == 200


@pytest.mark.django_db(transaction=True)
@pytest.mark.parametrize("environment", ["production", "preview", "local"])
def test_deleting_a_letter_deletes_its_pictures(api, owner, draft, webp, settings, environment):
    settings.PHOTOS_FOLDER = environment
    photo = api.upload(draft["id"], webp).json()
    path = f"{environment}/letters/{draft['id']}/{photo['id']}.webp"
    assert storages["photos"].exists(path)

    owner.letters.all().delete()

    assert not storages["photos"].exists(path)


@pytest.mark.django_db(transaction=True)
def test_a_preview_never_deletes_a_real_picture(api, owner, draft, webp, settings):
    settings.PHOTOS_FOLDER = "production"
    photo = api.upload(draft["id"], webp).json()

    settings.PHOTOS_FOLDER = "preview"  # whose database starts as a copy of the real one
    assert api.get(f"/api/photos/{photo['id']}").content == webp
    owner.letters.all().delete()

    assert not owner.photos.exists()
    assert storages["photos"].exists(f"production/letters/{draft['id']}/{photo['id']}.webp")


@pytest.mark.parametrize(
    ("limit", "value"), [("MAX_PHOTOS", 1), ("MAX_STORE_BYTES", 50), ("MAX_MONTHLY_UPLOADS", 1)]
)
def test_the_accounts_of_the_site_cannot_fill_the_store(
    api, owner, draft, webp, monkeypatch, limit, value
):
    monkeypatch.setattr(f"apps.photos.services.{limit}", value)
    assert api.upload(draft["id"], webp).status_code == 201

    owner.is_staff = owner.is_superuser = False
    owner.save()
    refused = api.upload(draft["id"], webp)
    assert refused.status_code == 422
    assert refused.json()["code"] == "limit_reached"

    # The administrator still has room.
    owner.is_staff = True
    owner.save()
    assert api.upload(draft["id"], webp).status_code == 201
