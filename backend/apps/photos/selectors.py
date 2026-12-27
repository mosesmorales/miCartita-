"""Everything that only reads."""

from collections.abc import Collection
from datetime import timedelta
from uuid import UUID

from django.db.models import Sum
from django.utils import timezone

from .errors import PhotoNotFound
from .models import Photo


def photo_of(owner, photo_id: UUID) -> Photo:
    return _get(owner=owner, id=photo_id)


def photo_in(letter_id: UUID, photo_id: UUID, shown: Collection[str]) -> Photo:
    """A photo of another letter, one that the letter no longer shows and one that does not exist
    look the same."""
    if str(photo_id) not in shown:
        raise PhotoNotFound
    return _get(letter_id=letter_id, id=photo_id)


def count_of(owner) -> int:
    return Photo.objects.filter(owner=owner).count()


def bytes_in_store() -> int:
    return Photo.objects.aggregate(total=Sum("size"))["total"] or 0


def uploads_since(age: timedelta) -> int:
    return Photo.objects.filter(created_at__gte=timezone.now() - age).count()


def _get(**lookup) -> Photo:
    try:
        return Photo.objects.get(**lookup)
    except Photo.DoesNotExist:
        raise PhotoNotFound from None
