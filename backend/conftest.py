import copy
import json
from pathlib import Path

import pytest
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client

EXAMPLES = Path(__file__).parents[1] / "contracts" / "examples"
PASSWORD = "una-clave-inventada"


@pytest.fixture(autouse=True)
def test_settings(settings):
    settings.PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]  # fast
    settings.STORAGES = {
        **settings.STORAGES,
        "photos": {"BACKEND": "django.core.files.storage.InMemoryStorage"},
    }


@pytest.fixture
def owner(db):
    return get_user_model().objects.create_superuser("duena", password=PASSWORD)


@pytest.fixture
def stranger(db):
    return get_user_model().objects.create_superuser("otra-persona", password=PASSWORD)


class Api(Client):
    """Talks to the API like the web app does: JSON, and the CSRF cookie repeated in a header."""

    def __init__(self, user=None):
        super().__init__(enforce_csrf_checks=True)
        if user:
            self.force_login(user)
            super().get("/api/letters")

    def generic(self, method, path, *args, **extra):
        if "csrftoken" in self.cookies:
            extra.setdefault("HTTP_X_CSRFTOKEN", self.cookies["csrftoken"].value)
        return super().generic(method, path, *args, **extra)

    def post(self, path, data=None, content_type="application/json", **extra):
        return super().post(path, data if data is not None else {}, content_type, **extra)

    def patch(self, path, data=None, content_type="application/json", **extra):
        return super().patch(path, data, content_type, **extra)

    def upload(self, letter_id, content, name="foto.webp"):
        data = {"letterId": letter_id, "file": SimpleUploadedFile(name, content)}
        return super().post("/api/photos", data)


@pytest.fixture
def api(owner):
    return Api(owner)


@pytest.fixture
def stranger_api(stranger):
    return Api(stranger)


@pytest.fixture
def visitor(db):
    """Someone who scanned the QR: no session and no cookies."""
    return Api()


@pytest.fixture
def content():
    """A made-up letter with texts, tape and stickers."""
    return copy.deepcopy(json.loads((EXAMPLES / "flores-prensadas.json").read_text("utf-8")))


@pytest.fixture
def draft(api, content):
    return api.post("/api/letters", {"content": content}).json()


@pytest.fixture
def publish(api, draft):
    def publish(**options):
        return api.post(f"/api/letters/{draft['id']}/publish", options).json()

    return publish


@pytest.fixture
def webp():
    """The first bytes of a WebP are all that the API looks at."""
    return b"RIFF\x1a\x00\x00\x00WEBPVP8L" + b"\x00" * 16
