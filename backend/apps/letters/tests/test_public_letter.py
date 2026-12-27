"""What someone finds after scanning the QR."""

from datetime import timedelta

import pytest
from django.utils import timezone

PASSWORD = "margarita"


@pytest.fixture
def at(monkeypatch):
    """Moves the clock of the attempts and of the permits."""

    def at(**later):
        now = timezone.now() + timedelta(**later)
        monkeypatch.setattr("django.utils.timezone.now", lambda: now)
        monkeypatch.setattr("time.time", now.timestamp)

    return at


@pytest.fixture
def locked(publish):
    slug = publish(password=PASSWORD, passwordHint="La flor del recetario")["slug"]
    return f"/api/public/letters/{slug}"


def test_a_letter_without_a_password_opens_right_away(visitor, publish, content):
    response = visitor.get(f"/api/public/letters/{publish()['slug']}")

    assert response.status_code == 200
    assert response.json() == {"access": "open", "content": content}


def test_a_draft_cannot_be_read(visitor, draft):
    missing = visitor.get("/api/public/letters/AbCdEfGhIjKl")

    for slug in ("null", "None", draft["id"]):
        response = visitor.get(f"/api/public/letters/{slug}")
        assert response.status_code == 404
        assert response.json() == missing.json()


def test_an_address_with_a_null_character_is_a_letter_that_does_not_exist(visitor, draft):
    """Only Postgres rejects the character. SQLite looks for it and finds nothing."""
    letter = "/api/public/letters/%00abc"

    assert visitor.get(letter).status_code == 404
    assert visitor.get(f"{letter}/photos/{draft['id']}").status_code == 404
    assert visitor.post(f"{letter}/unlock", {"password": PASSWORD}).status_code == 404


def test_a_locked_letter_only_shows_its_theme_and_its_hint(visitor, locked, content):
    assert visitor.get(locked).json() == {
        "access": "locked",
        "theme": content["theme"],
        "passwordHint": "La flor del recetario",
    }


def test_the_right_password_opens_the_letter_and_leaves_a_permit(visitor, locked, content):
    unlocked = visitor.post(f"{locked}/unlock", {"password": PASSWORD})

    assert unlocked.status_code == 200
    assert unlocked.json() == visitor.get(locked).json() == {"access": "open", "content": content}
    cookie = unlocked.cookies["letter_permit"]
    assert cookie["httponly"]
    assert cookie["samesite"] == "Strict"
    assert cookie["path"] == locked
    assert cookie["max-age"] == 30 * 60


def test_over_https_the_permit_never_travels_in_the_clear(visitor, locked):
    unlocked = visitor.post(f"{locked}/unlock", {"password": PASSWORD}, secure=True)

    assert unlocked.cookies["letter_permit"]["secure"]


def test_the_permit_lasts_thirty_minutes(visitor, locked, at):
    visitor.post(f"{locked}/unlock", {"password": PASSWORD})
    # The browser would forget the cookie by itself. This is someone who keeps it.
    permit = {"cookie": f"letter_permit={visitor.cookies['letter_permit'].value}"}

    at(minutes=29)
    assert visitor.get(locked, headers=permit).json()["access"] == "open"
    at(minutes=2)
    assert visitor.get(locked, headers=permit).json()["access"] == "locked"


@pytest.mark.parametrize(
    ("options", "opens_with", "hint"),
    [
        ({}, PASSWORD, "La flor"),
        ({"passwordHint": "La del patio"}, PASSWORD, "La del patio"),
        ({"password": "girasol"}, "girasol", ""),
        ({"password": "girasol", "removePassword": True}, "girasol", ""),
        ({"removePassword": True}, None, None),
    ],
)
def test_a_letter_published_again_keeps_its_password_unless_told_otherwise(
    visitor, api, draft, publish, options, opens_with, hint
):
    slug = publish(password=PASSWORD, passwordHint="La flor")["slug"]
    api.post(f"/api/letters/{draft['id']}/reopen")

    assert publish(**options)["hasPassword"] is bool(opens_with)

    letter = visitor.get(f"/api/public/letters/{slug}").json()
    assert letter["access"] == ("locked" if opens_with else "open")
    assert letter.get("passwordHint") == hint
    if opens_with:
        unlocked = visitor.post(f"/api/public/letters/{slug}/unlock", {"password": opens_with})
        assert unlocked.status_code == 200


def test_a_new_password_also_closes_the_letter_to_whoever_was_reading_it(
    visitor, api, draft, locked, publish
):
    visitor.post(f"{locked}/unlock", {"password": PASSWORD})
    permit = {"cookie": f"letter_permit={visitor.cookies['letter_permit'].value}"}
    api.post(f"/api/letters/{draft['id']}/reopen")
    assert visitor.get(locked, headers=permit).status_code == 404

    publish(password="girasol")

    assert visitor.get(locked, headers=permit).json()["access"] == "locked"


def test_the_permit_of_a_letter_does_not_open_another(visitor, api, locked, content):
    other = api.post("/api/letters", {"content": content}).json()
    slug = api.post(f"/api/letters/{other['id']}/publish", {"password": "otra-clave"}).json()[
        "slug"
    ]
    visitor.post(f"{locked}/unlock", {"password": PASSWORD})
    permit = visitor.cookies["letter_permit"].value

    response = visitor.get(
        f"/api/public/letters/{slug}", headers={"cookie": f"letter_permit={permit}"}
    )

    assert response.json()["access"] == "locked"


@pytest.mark.parametrize(
    "password", ["Margarita", "margaritas", "", "margarita\0", "margarita\ud83d"]
)
def test_a_wrong_password_does_not_open_it(visitor, locked, password):
    response = visitor.post(f"{locked}/unlock", {"password": password})

    assert response.status_code == 403
    assert response.json()["code"] == "wrong_password"
    assert "letter_permit" not in response.cookies
    assert visitor.get(locked).json()["access"] == "locked"


def test_an_accent_and_a_space_from_another_phone_do_not_matter(visitor, publish):
    slug = publish(password="canción")["slug"]

    response = visitor.post(f"/api/public/letters/{slug}/unlock", {"password": "cancio\u0301n "})

    assert response.status_code == 200


def test_after_ten_wrong_passwords_not_even_the_right_one_opens_it(visitor, locked, at):
    for _ in range(10):
        assert visitor.post(f"{locked}/unlock", {"password": "nardo"}).status_code == 403

    blocked = visitor.post(f"{locked}/unlock", {"password": PASSWORD})

    assert blocked.status_code == 429
    assert blocked.json()["code"] == "too_many_attempts"
    assert 0 < int(blocked["Retry-After"]) <= 15 * 60

    at(seconds=int(blocked["Retry-After"]) + 1)
    assert visitor.post(f"{locked}/unlock", {"password": PASSWORD}).status_code == 200


def test_each_wait_is_longer_until_the_right_password(visitor, locked, at):
    def fail_until_blocked():
        for _ in range(10):
            assert visitor.post(f"{locked}/unlock", {"password": "nardo"}).status_code == 403
        blocked = visitor.post(f"{locked}/unlock", {"password": PASSWORD})
        assert blocked.status_code == 429
        seconds = int(blocked["Retry-After"])
        at(seconds=seconds)
        return round(seconds / 60)

    waits = [fail_until_blocked() for _ in range(9)]
    assert waits == [15, 30, 60, 120, 240, 480, 960, 1440, 1440]

    assert visitor.post(f"{locked}/unlock", {"password": PASSWORD}).status_code == 200
    assert fail_until_blocked() == 15


def test_failing_slowly_also_ends_in_a_wait(visitor, locked, at):
    for _ in range(10):
        assert visitor.post(f"{locked}/unlock", {"password": "nardo"}).status_code == 403
        at(hours=1)
    # The wait started with the tenth failure, and an hour has already passed.
    for _ in range(10):
        visitor.post(f"{locked}/unlock", {"password": "nardo"})

    blocked = visitor.post(f"{locked}/unlock", {"password": PASSWORD})

    assert 15 * 60 < int(blocked["Retry-After"]) <= 30 * 60


def test_the_attempts_count_for_each_letter(visitor, api, locked, content):
    other = api.post("/api/letters", {"content": content}).json()
    slug = api.post(f"/api/letters/{other['id']}/publish", {"password": PASSWORD}).json()["slug"]
    for _ in range(11):
        visitor.post(f"{locked}/unlock", {"password": "nardo"})

    response = visitor.post(f"/api/public/letters/{slug}/unlock", {"password": PASSWORD})

    assert response.status_code == 200


def test_the_right_password_forgets_the_wrong_ones(visitor, locked):
    for _ in range(9):
        visitor.post(f"{locked}/unlock", {"password": "nardo"})
    assert visitor.post(f"{locked}/unlock", {"password": PASSWORD}).status_code == 200

    for _ in range(10):
        assert visitor.post(f"{locked}/unlock", {"password": "nardo"}).status_code == 403


def test_the_password_is_not_stored_as_it_was_written(locked, draft, owner):
    password_hash = owner.letters.get(id=draft["id"]).password_hash

    assert password_hash
    assert PASSWORD not in password_hash
