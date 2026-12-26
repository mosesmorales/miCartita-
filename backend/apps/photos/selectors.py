"""Everything that only reads."""

from uuid import UUID

from .errors import PhotoNotFound
from .models import Photo


def photo_of(owner, photo_id: UUID) -> Photo:
    return _get(owner=owner, id=photo_id)


def photo_in(letter_id: UUID, photo_id: UUID) -> Photo:
    """A photo of another letter and one that does not exist look the same."""
    return _get(letter_id=letter_id, id=photo_id)


def _get(**lookup) -> Photo:
    try:
        return Photo.objects.get(**lookup)
    except Photo.DoesNotExist:
        raise PhotoNotFound from None
