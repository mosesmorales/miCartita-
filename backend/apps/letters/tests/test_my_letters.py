"""Creating, saving, listing, reading and publishing my own letters."""

import re

import pytest


def test_a_draft_is_created_and_read_back(api, content):
    created = api.post("/api/letters", {"content": content})

    assert created.status_code == 201
    draft = created.json()
    assert draft["status"] == "draft"
    assert draft["slug"] is None
    assert draft["theme"] == {"id": "flores-prensadas", "version": 1}
    assert draft["excerpt"].startswith("Querétaro, 3 de mayo Querida Lucía:")

    saved = api.get(f"/api/letters/{draft['id']}").json()
    assert saved["content"] == content
    assert saved["updatedAt"] == draft["updatedAt"]


def test_saving_twice_the_same_leaves_the_same_letter(api, draft, content):
    content["elements"][0]["text"] = "Puebla, 4 de mayo"

    for _ in range(2):
        saved = api.patch(f"/api/letters/{draft['id']}", {"content": content})
        assert saved.status_code == 200
        assert saved.json()["excerpt"].startswith("Puebla, 4 de mayo")

    assert api.get(f"/api/letters/{draft['id']}").json()["content"] == content
    assert len(api.get("/api/letters").json()) == 1


def test_the_last_letter_edited_comes_first(api, draft, content):
    second = api.post("/api/letters", {"content": content}).json()
    assert [letter["id"] for letter in api.get("/api/letters").json()] == [
        second["id"],
        draft["id"],
    ]

    api.patch(f"/api/letters/{draft['id']}", {"content": content})
    assert api.get("/api/letters").json()[0]["id"] == draft["id"]


def test_nobody_reaches_the_letter_of_someone_else(stranger_api, api, draft, content):
    url = f"/api/letters/{draft['id']}"

    assert stranger_api.get("/api/letters").json() == []
    assert stranger_api.get(url).status_code == 404
    assert stranger_api.patch(url, {"content": content}).status_code == 404
    assert stranger_api.post(f"{url}/publish").status_code == 404
    assert api.get(url).json()["status"] == "draft"


def test_publishing_creates_the_link(api, draft):
    published = api.post(f"/api/letters/{draft['id']}/publish").json()

    assert published["status"] == "published"
    assert re.fullmatch(r"[\w-]{12}", published["slug"])
    assert published["publishedAt"]
    assert published["hasPassword"] is False


def test_a_published_letter_never_changes(api, draft, publish, content):
    before = publish()
    url = f"/api/letters/{draft['id']}"
    content["elements"][0]["text"] = "Otro texto"

    saved = api.patch(url, {"content": content})
    published_again = api.post(f"{url}/publish", {"password": "otra-clave"})

    assert saved.status_code == published_again.status_code == 409
    assert saved.json()["code"] == published_again.json()["code"] == "already_published"
    after = api.get(url).json()
    assert {name: after[name] for name in before} == before
    assert after["content"]["elements"][0]["text"] == "Querétaro, 3 de mayo"


def test_an_empty_letter_can_be_saved_but_not_published(api, draft, content):
    content["elements"] = []
    url = f"/api/letters/{draft['id']}"
    assert api.patch(url, {"content": content}).status_code == 200

    response = api.post(f"{url}/publish")

    assert response.status_code == 422
    assert response.json()["problems"] == [{"path": "elements", "message": "La carta está vacía."}]


@pytest.mark.parametrize(
    ("options", "code"),
    [
        ({"password": "abc"}, "invalid_password"),
        ({"password": "      "}, "invalid_password"),
        ({"passwordHint": "El nombre del perro"}, "invalid_letter"),
        ({"password": "margarita", "passwordHint": "La flor\0"}, "invalid_letter"),
        ({"password": "margarita\ud83d"}, "invalid_password"),
        ({"password": "x" * 129}, "invalid_request"),
    ],
)
def test_a_letter_is_not_published_with_a_password_that_was_not_meant(api, draft, options, code):
    response = api.post(f"/api/letters/{draft['id']}/publish", options)

    assert response.status_code == 422
    assert response.json()["code"] == code
    assert api.get(f"/api/letters/{draft['id']}").json()["status"] == "draft"


def test_an_account_of_the_site_has_a_limit_of_letters(api, content, monkeypatch, owner):
    monkeypatch.setattr("apps.letters.services.MAX_LETTERS", 1)
    assert [api.post("/api/letters", {"content": content}).status_code for _ in range(2)] == [
        201,
        201,
    ]

    owner.is_staff = owner.is_superuser = False
    owner.save()
    refused = api.post("/api/letters", {"content": content})

    assert refused.status_code == 422
    assert refused.json()["code"] == "limit_reached"
