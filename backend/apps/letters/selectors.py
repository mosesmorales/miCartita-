"""Everything that only reads."""

from uuid import UUID

from django.db.models import QuerySet

from shared.text import is_storable

from .errors import LetterNotFound
from .models import Letter


def letters_of(owner) -> QuerySet[Letter]:
    return Letter.objects.filter(owner=owner)


def letter_of(owner, letter_id: UUID) -> Letter:
    """Someone else's letter and one that does not exist look the same."""
    return get_letter(letters_of(owner), id=letter_id)


def published_letter(slug: str) -> Letter:
    if not is_storable(slug):  # It comes from the address, and robots try anything.
        raise LetterNotFound
    return get_letter(Letter.objects.filter(status=Letter.Status.PUBLISHED), slug=slug)


def get_letter(letters: QuerySet[Letter], **lookup) -> Letter:
    try:
        return letters.get(**lookup)
    except Letter.DoesNotExist:
        raise LetterNotFound from None
