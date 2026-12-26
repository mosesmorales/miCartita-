"""How the photos reach Vercel Blob. The store itself is not contacted here."""

from unittest.mock import create_autospec

import pytest
from django.core.files.base import ContentFile
from django.core.files.storage import storages
from vercel.blob import sync as blob

from apps.photos.errors import PhotosUnavailable


@pytest.fixture
def storage(settings, monkeypatch):
    for name in ("BLOB_STORE_ID", "BLOB_READ_WRITE_TOKEN", "VERCEL_OIDC_TOKEN"):
        monkeypatch.delenv(name, raising=False)
    settings.STORAGES = {
        **settings.STORAGES,
        "photos": {"BACKEND": "apps.photos.storage.VercelBlobStorage"},
    }
    return storages["photos"]


def test_photos_are_always_uploaded_and_read_as_private(storage, monkeypatch):
    put = create_autospec(blob.put_blob)
    put.return_value.pathname = "letters/una/foto.webp"
    get = create_autospec(blob.get_blob)
    get.return_value.body = b"foto"
    monkeypatch.setattr(blob, "put_blob", put)
    monkeypatch.setattr(blob, "get_blob", get)

    assert storage.save("letters/una/foto.webp", ContentFile(b"foto")) == "letters/una/foto.webp"
    assert storage.open("letters/una/foto.webp").read() == b"foto"

    put.assert_called_once_with("letters/una/foto.webp", b"foto", access="private")
    get.assert_called_once_with("letters/una/foto.webp", access="private")


def test_without_the_store_the_api_says_so_instead_of_breaking(storage, api, draft, webp):
    with pytest.raises(PhotosUnavailable):
        storage.open("letters/una/foto.webp")

    response = api.upload(draft["id"], webp)

    assert response.status_code == 503
    assert response.json()["code"] == "photos_unavailable"
