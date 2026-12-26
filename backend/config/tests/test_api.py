import re

import pytest

import contracts
from config.api import api as micartita
from conftest import Api


def test_health_answers_without_a_database(client):
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "themes": len(contracts.themes())}
    assert contracts.themes()


def test_only_reading_a_letter_and_signing_in_work_without_a_session(visitor):
    """Goes through every route, so that a new one cannot be left open by accident."""
    open_routes = set()
    for path, methods in micartita.get_openapi_schema()["paths"].items():
        url = re.sub(r"\{\w+\}", "00000000-0000-4000-8000-000000000000", path)
        for method in methods:
            response = visitor.generic(method.upper(), url)
            if response.status_code in (401, 403):
                assert response.json()["code"] in ("not_signed_in", "csrf_failed")
            else:
                open_routes.add(f"{method} {path}")

    assert open_routes == {
        "get /api/health",
        "get /api/session",
        "post /api/session",
        "delete /api/session",
        "post /api/accounts",
        "get /api/public/letters/{slug}",
        "post /api/public/letters/{slug}/unlock",
        "get /api/public/letters/{slug}/photos/{photo_id}",
    }


def test_anyone_with_an_account_writes_letters(django_user_model, db, content):
    api = Api(django_user_model.objects.create_user("lectora"))

    assert api.post("/api/letters", {"content": content}).status_code == 201


def test_a_disabled_account_cannot_do_anything(django_user_model, db):
    user = django_user_model.objects.create_user("lectora")
    api = Api(user)
    user.is_active = False
    user.save()

    assert api.get("/api/letters").status_code == 401


def test_writing_needs_the_csrf_header(api, content):
    response = api.post("/api/letters", {"content": content}, HTTP_X_CSRFTOKEN="made-up")

    assert response.status_code == 403
    assert response.json()["code"] == "csrf_failed"


def test_reading_my_letters_gives_back_a_lost_csrf_cookie(api, content):
    del api.cookies["csrftoken"]
    assert api.post("/api/letters", {"content": content}).status_code == 403

    api.get("/api/letters")

    assert api.post("/api/letters", {"content": content}).status_code == 201


@pytest.mark.parametrize(
    ("body", "content_type"), [("{", "application/json"), ("[]", "application/json"), ("", "")]
)
def test_a_malformed_request_has_the_same_shape_as_any_error(api, body, content_type):
    response = api.generic("POST", "/api/letters", body, content_type)

    assert response.status_code in (400, 422)
    assert response.json().keys() == {"code", "detail", "problems"}


@pytest.mark.parametrize("path", ["health", "public/letters/AbCdEfGhIjKl", "letters", "nothing"])
def test_nothing_of_the_api_is_indexed_or_kept_in_shared_caches(visitor, path):
    response = visitor.get(f"/api/{path}")

    assert response["X-Robots-Tag"] == "noindex"
    assert response["Cache-Control"] == "private, no-store"
