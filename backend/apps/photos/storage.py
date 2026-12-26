"""Where the pictures live. Django picks the storage from STORAGES["photos"] in the settings."""

import logging
from collections.abc import Iterator
from contextlib import contextmanager

from django.core.files.base import ContentFile, File
from django.core.files.storage import Storage
from vercel.blob import sync as blob

from .errors import PhotosUnavailable

logger = logging.getLogger(__name__)


class VercelBlobStorage(Storage):
    """A private store of Vercel Blob. The SDK finds the credentials that Vercel provides."""

    def get_available_name(self, name: str, max_length: int | None = None) -> str:
        return name  # Every name carries a new UUID, and the store refuses to overwrite.

    def _save(self, name: str, content: File) -> str:
        with _translated_errors():
            return blob.put_blob(name, content.read(), access="private").pathname

    def _open(self, name: str, mode: str = "rb") -> File:
        with _translated_errors():
            return ContentFile(blob.get_blob(name, access="private").body, name=name)

    def delete(self, name: str) -> None:
        with _translated_errors():
            blob.delete_blob(name)


@contextmanager
def _translated_errors() -> Iterator[None]:
    try:
        yield
    except blob.BlobError as error:
        logger.error("Vercel Blob failed: %s (%s)", type(error).__name__, error.code)
        raise PhotosUnavailable from error
