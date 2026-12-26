"""Signing up, signing in and signing out from the site."""

from datetime import timedelta

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone

from apps.accounts.models import Attempts
from conftest import Api

ANA = {"name": "Ana", "email": "ana@example.com", "password": "limonero-junto-a-la-barda"}
SIGNED_IN = {"account": {"name": "Ana", "email": "ana@example.com"}}
NOBODY = {"account": None}


@pytest.fixture
def web(db):
    """Someone who has just opened the site, with the CSRF cookie that it leaves."""
    return open_site()


@pytest.fixture
def ana(web):
    """An account that was made in another browser."""
    assert open_site().post("/api/accounts", ANA).status_code == 201
    return ANA


def open_site():
    web = Api()
    web.get("/api/session")
    return web


def sign_in(web, email=ANA["email"], password=ANA["password"], **extra):
    return web.post("/api/session", {"email": email, "password": password}, **extra)


def test_signing_up_leaves_the_account_signed_in(web, content):
    assert web.get("/api/session").json() == NOBODY

    created = web.post("/api/accounts", ANA)

    assert created.status_code == 201
    assert created.json() == web.get("/api/session").json() == SIGNED_IN
    assert web.post("/api/letters", {"content": content}).status_code == 201


def test_an_account_of_the_site_never_enters_the_admin(web, ana):
    sign_in(web)

    assert web.get("/admin/", follow=True).redirect_chain == [("/admin/login/?next=/admin/", 302)]
    user = get_user_model().objects.get(username="ana@example.com")
    assert not user.is_staff
    assert not user.is_superuser


def test_nobody_can_ask_for_more_than_an_account(web):
    web.post("/api/accounts", {**ANA, "isStaff": True, "is_staff": True, "is_superuser": True})

    assert not get_user_model().objects.get().is_staff


def test_two_accounts_do_not_see_the_letters_of_each_other(web, content):
    web.post("/api/accounts", ANA)
    letter = web.post("/api/letters", {"content": content}).json()

    teo = open_site()
    teo.post("/api/accounts", {**ANA, "name": "Teo", "email": "teo@example.com"})

    assert teo.get("/api/letters").json() == []
    assert teo.get(f"/api/letters/{letter['id']}").status_code == 404


@pytest.mark.parametrize("email", ["ana@example.com", " ANA@Example.com "])
def test_signing_in_and_out(web, ana, email):
    assert sign_in(web, email).json() == SIGNED_IN
    assert web.get("/api/letters").status_code == 200

    assert web.delete("/api/session").json() == NOBODY
    assert web.get("/api/session").json() == NOBODY
    assert web.get("/api/letters").status_code == 401


def test_the_administrator_signs_in_on_the_site_too(web, owner):
    response = sign_in(web, "duena", "una-clave-inventada")

    assert response.json() == {"account": {"name": "", "email": "duena"}}


def test_a_wrong_password_and_an_unknown_email_look_the_same(web, ana):
    wrong = sign_in(web, password="otra-clave-inventada")
    unknown = sign_in(web, email="nadie@example.com")
    disabled = get_user_model().objects.create_user("baja@example.com", password=ANA["password"])
    disabled.is_active = False
    disabled.save()
    closed = sign_in(web, email="baja@example.com")

    assert wrong.status_code == unknown.status_code == closed.status_code == 403
    assert wrong.json() == unknown.json() == closed.json()
    assert wrong.json()["code"] == "wrong_credentials"


def test_an_email_has_only_one_account(web, ana):
    again = web.post("/api/accounts", {**ANA, "email": "Ana@Example.com"})

    assert again.status_code == 409
    assert again.json()["code"] == "email_taken"
    assert get_user_model().objects.count() == 1


@pytest.mark.parametrize(
    ("change", "field"),
    [
        ({"name": "   "}, "name"),
        ({"name": "Ana\0"}, "name"),
        ({"email": "ana"}, "email"),
        ({"email": "ana@example"}, "email"),
        ({"password": "corta"}, "password"),
        ({"password": "12345678901"}, "password"),
        ({"password": "contraseña\ud83d"}, "password"),
        ({"password": "ana@example.com"}, "password"),
    ],
)
def test_signing_up_says_what_to_correct(web, change, field):
    response = web.post("/api/accounts", {**ANA, **change})

    assert response.status_code == 422
    assert response.json()["code"] == "invalid_account"
    assert {problem["path"] for problem in response.json()["problems"]} == {field}
    assert get_user_model().objects.count() == 0


def test_the_problems_of_a_password_are_in_spanish(web):
    response = web.post("/api/accounts", {**ANA, "password": "corta"})

    (problem,) = response.json()["problems"]
    assert "contraseña" in problem["message"]
    assert "8" in problem["message"]


@pytest.mark.parametrize("path", ["/api/session", "/api/accounts"])
def test_another_site_cannot_sign_anyone_in(web, ana, path):
    response = web.post(path, {**ANA, "email": "otra@example.com"}, HTTP_X_CSRFTOKEN="made-up")

    assert response.status_code == 403
    assert response.json()["code"] == "csrf_failed"
    assert get_user_model().objects.count() == 1


def test_characters_that_the_database_refuses_are_an_ordinary_mistake(web):
    assert sign_in(web, email="ana\0@example.com").status_code == 403
    assert sign_in(web, password="clave\ud83d").status_code == 403


def test_too_many_wrong_passwords_also_stop_the_right_one(web, ana):
    statuses = [sign_in(web, password=f"inventada-{turn}").status_code for turn in range(11)]
    assert statuses == [403] * 10 + [429]

    stopped = sign_in(web)
    assert stopped.status_code == 429
    assert stopped.json()["code"] == "too_many_attempts"
    assert 0 < int(stopped["Retry-After"]) <= 600

    Attempts.objects.update(ends_at=timezone.now() - timedelta(seconds=1))
    assert sign_in(web).status_code == 200


def test_signing_in_well_does_not_use_up_the_attempts(web, ana):
    assert [sign_in(web).status_code for _ in range(12)] == [200] * 12


def test_an_account_is_also_protected_from_many_places(web, ana):
    statuses = [
        sign_in(web, password="inventada", REMOTE_ADDR=f"203.0.113.{turn}").status_code
        for turn in range(51)
    ]

    assert statuses == [403] * 50 + [429]
    assert sign_in(web, "otra@example.com", REMOTE_ADDR="203.0.113.99").status_code == 403


def test_one_place_cannot_create_accounts_without_end(web):
    def sign_up(turn, **extra):
        return web.post("/api/accounts", {**ANA, "email": f"ana{turn}@example.com"}, **extra)

    assert [sign_up(turn).status_code for turn in range(11)] == [201] * 10 + [429]
    assert sign_up(11, REMOTE_ADDR="203.0.113.7").status_code == 201


def test_on_vercel_the_place_is_the_one_that_vercel_writes(web, ana, settings):
    def fail(address):
        return sign_in(web, password="inventada", HTTP_X_FORWARDED_FOR=address).status_code

    # On a laptop anyone could write the header, so it changes nothing.
    assert [fail(f"203.0.113.{turn}") for turn in range(11)][-1] == 429

    settings.ON_VERCEL = True
    assert fail("203.0.113.1") == 403
    # The addresses of a home with IPv6 count as one.
    assert [fail(f"2001:db8:1:2::{turn}") for turn in range(11)] == [403] * 10 + [429]
    assert fail("2001:db8:1:3::1") == 403


def test_the_attempts_keep_no_email_and_no_address(web, ana):
    sign_in(web, password="inventada", REMOTE_ADDR="203.0.113.7")

    kept = " ".join(Attempts.objects.values_list("key", flat=True))
    assert kept
    assert "ana" not in kept
    assert "203.0.113.7" not in kept
