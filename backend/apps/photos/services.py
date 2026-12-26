"""Everything that writes. This is also the only module that other apps may import."""

import uuid
from datetime import timedelta
from uuid import UUID

from django.conf import settings
from django.core.files.base import File
from django.core.files.storage import storages
from django.db import transaction

from . import selectors
from .errors import PhotoStoreFull, PhotoTooLarge, PhotoTypeNotAllowed, TooManyPhotos
from .models import Photo

# Vercel rejects requests over 4.5 MB, and the form that carries the photo also takes some space.
MAX_BYTES = 4 * 1024 * 1024

# Anyone can have an account, and the free plan of Vercel Blob holds 1 GB, and takes 2,000 uploads
# and delivers 10 GB a month. Past that it closes the store for 30 days, and every letter would lose
# its photos. So the accounts of the site stop earlier, and the rest is left for the administrator.
# The editor shrinks every photo to MAX_ACCOUNT_BYTES: see shrink-photo.ts.
MAX_ACCOUNT_BYTES = 1536 * 1024
MAX_PHOTOS = 60
MAX_STORE_BYTES = 750 * 1024 * 1024
MAX_MONTHLY_UPLOADS = 1500


def add_photo(owner, letter_id: UUID, file: File) -> Photo:
    limit = MAX_BYTES if owner.is_staff else MAX_ACCOUNT_BYTES
    if file.size > limit:
        raise PhotoTooLarge(f"La foto pesa más de {limit / 1024**2:g} MB.")
    content_type, extension = _detect_type(file)
    if not owner.is_staff:
        _check_room(owner, file.size)

    photo_id = uuid.uuid4()
    name = f"{settings.PHOTOS_FOLDER}/letters/{letter_id}/{photo_id}.{extension}"
    path = storages["photos"].save(name, file)
    return Photo.objects.create(
        id=photo_id,
        owner=owner,
        letter_id=letter_id,
        path=path,
        content_type=content_type,
        size=file.size,
    )


def read_picture(photo: Photo) -> bytes:
    with storages["photos"].open(photo.path) as file:
        return file.read()


def photo_ids_of(letter_id: UUID) -> set[str]:
    ids = Photo.objects.filter(letter_id=letter_id).values_list("id", flat=True)
    return {str(photo_id) for photo_id in ids}


def delete_picture(sender, instance: Photo, **kwargs) -> None:
    """Runs after any photo is deleted, also when its letter or its owner goes away.

    A picture from another environment stays: see PHOTOS_FOLDER in the settings."""
    if not instance.path.startswith(f"{settings.PHOTOS_FOLDER}/"):
        return
    transaction.on_commit(lambda: storages["photos"].delete(instance.path), robust=True)


def _check_room(owner, size: int) -> None:
    if selectors.count_of(owner) >= MAX_PHOTOS:
        raise TooManyPhotos
    if (
        selectors.bytes_in_store() + size > MAX_STORE_BYTES
        or selectors.uploads_since(timedelta(days=30)) >= MAX_MONTHLY_UPLOADS
    ):
        raise PhotoStoreFull


def _detect_type(file: File) -> tuple[str, str]:
    """Trusts the first bytes, never the name or the type that the browser declares."""
    file.seek(0)
    start = file.read(12)
    file.seek(0)
    if start.startswith(b"\xff\xd8\xff"):
        return "image/jpeg", "jpg"
    if start.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png", "png"
    if start.startswith(b"RIFF") and start.endswith(b"WEBP"):
        return "image/webp", "webp"
    raise PhotoTypeNotAllowed
