"""Everything that writes. This is also the only module that other apps may import.

The optional password of a letter, and the signed permit that whoever knows it receives.
"""

import math
import unicodedata
from datetime import timedelta
from uuid import UUID

from django.contrib.auth import hashers
from django.core import signing
from django.db import transaction
from django.utils import timezone

from shared.text import is_storable

from .errors import InvalidPassword, TooManyAttempts, WrongPassword
from .models import UnlockAttempts

PERMIT_COOKIE = "letter_permit"
PERMIT_LIFETIME = timedelta(minutes=30)
MIN_PASSWORD_LENGTH = 4

# Every 10 failures in a row, the next wait is longer. The last one repeats.
MAX_ATTEMPTS = 10
WAITS = [timedelta(hours=hours) for hours in (0.25, 0.5, 1, 2, 4, 8, 16, 24)]

_signer = signing.TimestampSigner(salt="apps.access.permit")


def hash_password(password: str) -> str:
    password = _normalize(password)
    if len(password) < MIN_PASSWORD_LENGTH:
        raise InvalidPassword(f"La clave necesita al menos {MIN_PASSWORD_LENGTH} caracteres.")
    if not is_storable(password):
        raise InvalidPassword("La clave tiene un carácter que no se puede usar.")
    return hashers.make_password(password)


def check_password(letter_id: UUID, password: str, password_hash: str) -> None:
    """Raises WrongPassword or TooManyAttempts.

    Never call it inside a transaction: undoing it would also undo the count of attempts.
    """
    _count_attempt(letter_id)
    password = _normalize(password)
    if not is_storable(password) or not hashers.check_password(password, password_hash):
        raise WrongPassword
    forget_failures(letter_id)


def forget_failures(letter_id: UUID) -> None:
    """The letter accepts passwords again, and its waits start over."""
    UnlockAttempts.objects.filter(letter_id=letter_id).update(count=0, locked_until=None)


def issue_permit(letter_id: UUID) -> str:
    return _signer.sign(str(letter_id))


def permit_opens(permit: str | None, letter_id: UUID) -> bool:
    try:
        return _signer.unsign(permit or "", max_age=PERMIT_LIFETIME) == str(letter_id)
    except signing.BadSignature:
        return False


@transaction.atomic
def _count_attempt(letter_id: UUID) -> None:
    """Counts before the slow check of the password, holding the row of the letter. That way a
    burst of parallel requests cannot slip past the limit."""
    UnlockAttempts.objects.get_or_create(letter_id=letter_id)
    attempts = UnlockAttempts.objects.select_for_update().get(letter_id=letter_id)

    now = timezone.now()
    if attempts.locked_until and attempts.locked_until > now:
        wait = attempts.locked_until - now
        raise TooManyAttempts(retry_after=math.ceil(wait.total_seconds()))

    attempts.count += 1
    if attempts.count % MAX_ATTEMPTS == 0:
        times = attempts.count // MAX_ATTEMPTS
        attempts.locked_until = now + WAITS[min(times, len(WAITS)) - 1]
    attempts.save()


def _normalize(password: str) -> str:
    """Phones write the same accent in different ways, and like to add a space at the end."""
    return unicodedata.normalize("NFKC", password).strip()
