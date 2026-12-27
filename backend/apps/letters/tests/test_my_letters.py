"""Creating, saving, listing, reading and publishing my own letters."""

import copy
import re

import pytest

from apps.letters import selectors


def test_a_draft_is_created_and_read_back(api, content):
    created = api.post("/api/letters", {"content": content})

    assert created.status_code == 201
    draft = created.json()
    assert draft["status"] == "draft"
    assert draft["slug"] is None
    assert draft["theme"] == content["theme"]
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
    assert stranger_api.post(f"{url}/reopen").status_code == 404
    assert api.get(url).json()["status"] == "draft"


def test_publishing_creates_the_link(api, draft):
    published = api.post(f"/api/letters/{draft['id']}/publish").json()

    assert published["status"] == "published"
    assert re.fullmatch(r"[\w-]{12}", published["slug"])
    assert published["publishedAt"]
    assert published["hasPassword"] is False


def test_a_published_letter_does_not_change_until_it_is_a_draft_again(api, draft, publish, content):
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


def test_a_published_letter_goes_back_to_draft_and_keeps_its_link(
    api, visitor, draft, publish, content
):
    url = f"/api/letters/{draft['id']}"
    slug = publish()["slug"]
    public_url = f"/api/public/letters/{slug}"

    reopened = api.post(f"{url}/reopen")

    assert reopened.status_code == 200
    assert reopened.json() | {"status": "draft", "slug": slug, "publishedAt": None} == (
        reopened.json()
    )
    assert visitor.get(public_url).status_code == 404

    content["elements"][0]["text"] = "Puebla, 4 de mayo"
    assert api.patch(url, {"content": content}).status_code == 200
    assert visitor.get(public_url).status_code == 404

    assert publish()["slug"] == slug
    assert visitor.get(public_url).json() == {"access": "open", "content": content}


def test_going_back_to_draft_twice_changes_nothing(api, draft, publish):
    publish()
    url = f"/api/letters/{draft['id']}/reopen"

    first, second = api.post(url), api.post(url)

    assert second.status_code == 200
    assert second.json() == first.json()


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


def test_the_list_says_the_same_without_reading_the_letters(api, owner, draft, publish):
    publish(password="margarita")
    letter = api.get(f"/api/letters/{draft['id']}").json()

    (summary,) = api.get("/api/letters").json()

    assert summary == {name: letter[name] for name in summary}
    assert summary["hasPassword"] is True
    assert letter.keys() - summary.keys() == {"content", "passwordHint"}
    assert "content" not in selectors.summaries_of(owner).get()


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


def test_a_letter_of_an_account_weighs_64_kb_at_most(api, draft, content, owner):
    text = next(element for element in content["elements"] if element["type"] == "text")
    content["elements"] = [{**text, "text": "🌼" * 5000} for _ in range(3)]
    fits = copy.deepcopy(content)
    content["elements"] *= 2
    url = f"/api/letters/{draft['id']}"
    # The administrator has no limit.
    assert api.patch(url, {"content": content}).status_code == 200

    owner.is_staff = owner.is_superuser = False
    owner.save()

    for refused in (
        api.post("/api/letters", {"content": content}),
        api.patch(url, {"content": content}),
    ):
        assert refused.status_code == 422
        assert refused.json()["code"] == "invalid_letter"
    assert api.post("/api/letters", {"content": fits}).status_code == 201
    assert api.patch(url, {"content": fits}).status_code == 200


def test_the_accounts_of_the_site_cannot_fill_the_database(api, draft, content, monkeypatch, owner):
    url = f"/api/letters/{draft['id']}"
    monkeypatch.setattr("apps.letters.services.MAX_STORE_BYTES", owner.letters.get().size)
    owner.is_staff = owner.is_superuser = False
    owner.save()
    longer = copy.deepcopy(content)
    longer["elements"][0]["text"] += " ¡Hola!"

    for refused in (
        api.post("/api/letters", {"content": content}),
        api.patch(url, {"content": longer}),
    ):
        assert refused.status_code == 422
        assert refused.json()["code"] == "limit_reached"

    # What does not take more room can still be saved.
    assert api.patch(url, {"content": content}).status_code == 200
    content["elements"].pop()
    assert api.patch(url, {"content": content}).status_code == 200

    # The administrator still has room.
    owner.is_staff = True
    owner.save()
    assert api.patch(url, {"content": longer}).status_code == 200
