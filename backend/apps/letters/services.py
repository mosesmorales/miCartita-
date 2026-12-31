"""Everything that writes. This is also the only module that other apps may import."""

import secrets
from uuid import UUID, uuid5

from django.db import transaction
from django.utils import timezone

from apps.access import services as access
from apps.photos import services as photos
from shared.errors import Problem
from shared.text import is_storable

from . import selectors
from .content import NOT_STORABLE, beginning_of, photo_ids_in, problems_in, size_of
from .errors import (
    AlreadyPublished,
    InvalidLetter,
    LetterLocked,
    LetterStoreFull,
    LetterTooLarge,
    TooManyLetters,
)
from .models import EXCERPT_LENGTH, Letter

# Anyone can have an account, and the free plan of Neon holds 1 GB and sends 5 GB a month. Past the
# first one nobody can save, and past the second one the database stops until the next month. So the
# accounts of the site stop earlier, and the rest is left for the administrator. A long letter with
# many stickers takes about 10 KB. The editor also knows MAX_LETTER_BYTES: see api-storage.ts.
MAX_LETTERS = 200
MAX_LETTER_BYTES = 64 * 1024
MAX_STORE_BYTES = 256 * 1024 * 1024


def create_draft(owner, content: dict) -> Letter:
    _check(content)
    letter = Letter(owner=owner)
    _write(letter, content)
    if not owner.is_staff:
        if selectors.letters_of(owner).count() >= MAX_LETTERS:
            raise TooManyLetters
        _check_room(letter.size)
    letter.save()
    return letter


@transaction.atomic
def save_draft(owner, letter_id: UUID, content: dict) -> Letter:
    letter = _lock_draft(owner, letter_id)
    _check(content, letter)
    replaced = letter.size
    _write(letter, content)
    if not owner.is_staff:
        _check_room(letter.size, replaced)
    letter.save(update_fields=["content", "excerpt", "size", "updated_at"])
    return letter


@transaction.atomic
def publish(
    owner,
    letter_id: UUID,
    *,
    password: str = "",
    password_hint: str = "",
    remove_password: bool = False,
) -> Letter:
    """Freezes the letter and opens its link, which is the same one if it was published before.

    A letter that had a password keeps it unless someone says otherwise: forgetting about it must
    not leave the letter open."""
    letter = _lock_draft(owner, letter_id)
    _check(letter.content, letter)
    if not letter.content["elements"]:
        raise InvalidLetter(problems=[Problem("elements", "La carta está vacía.")])
    keeps_password = letter.has_password and not remove_password
    if password_hint and not password and not keeps_password:
        # Whoever writes a hint wants a password.
        raise InvalidLetter(problems=[Problem("password", "Escribiste una pista sin clave.")])
    if not is_storable(password_hint):
        raise InvalidLetter(problems=[Problem("passwordHint", NOT_STORABLE)])

    if password or not keeps_password:
        letter.password_hash = access.hash_password(password) if password else ""
        letter.password_hint = password_hint
    elif password_hint:
        letter.password_hint = password_hint
    letter.slug = letter.slug or secrets.token_urlsafe(9)
    letter.status = Letter.Status.PUBLISHED
    letter.published_at = timezone.now()
    letter.save()
    return letter


@transaction.atomic
def reopen(owner, letter_id: UUID) -> Letter:
    """Back to draft, to change it. Its link opens nothing until it is published again."""
    letter = selectors.get_letter(_locked_letters_of(owner), id=letter_id)
    if letter.is_published:
        letter.status = Letter.Status.DRAFT
        letter.published_at = None
        letter.save(update_fields=["status", "published_at", "updated_at"])
    return letter


def draft_of(owner, letter_id: UUID) -> Letter:
    return _require_draft(selectors.letter_of(owner, letter_id))


def is_open(letter: Letter, permit: str | None) -> bool:
    return not letter.has_password or access.permit_opens(permit, _permit_id(letter))


def open_letter(slug: str, permit: str | None) -> Letter:
    """The published letter, only for whoever may read it."""
    letter = selectors.published_letter(slug)
    if not is_open(letter, permit):
        raise LetterLocked
    return letter


def photos_shown_in(letter: Letter) -> set[str]:
    """One that was taken out of the letter is still its author's, but not of whoever reads it."""
    return photo_ids_in(letter.content)


def unlock(slug: str, password: str) -> tuple[Letter, str]:
    """The published letter and a permit to keep reading it."""
    letter = selectors.published_letter(slug)
    if letter.has_password:
        access.check_password(letter.id, password, letter.password_hash)
    return letter, access.issue_permit(_permit_id(letter))


def _permit_id(letter: Letter) -> UUID:
    """Changes with the password, so a permit from before the change opens nothing."""
    return uuid5(letter.id, letter.password_hash)


def _lock_draft(owner, letter_id: UUID) -> Letter:
    """Holds the row until the end of the transaction, so that saving and publishing the same
    letter at the same time cannot change what was published."""
    return _require_draft(selectors.get_letter(_locked_letters_of(owner), id=letter_id))


def _locked_letters_of(owner):
    return selectors.letters_of(owner).select_for_update()


def _require_draft(letter: Letter) -> Letter:
    if letter.is_published:
        raise AlreadyPublished
    return letter


def _write(letter: Letter, content: dict) -> None:
    letter.content = content
    letter.excerpt = beginning_of(content, EXCERPT_LENGTH)
    letter.size = size_of(content)


def _check_room(size: int, replaced: int = 0) -> None:
    """`replaced` is what the letter took until now. With the store full, it can still shrink."""
    if size > MAX_LETTER_BYTES:
        raise LetterTooLarge
    if size > replaced and selectors.bytes_in_store() + size - replaced > MAX_STORE_BYTES:
        raise LetterStoreFull


def _check(content: dict, letter: Letter | None = None) -> None:
    problems = problems_in(content, photos.photo_ids_of(letter.id) if letter else ())
    if problems:
        raise InvalidLetter(problems=problems)
