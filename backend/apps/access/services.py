"""Everything that writes. This is also the only module that other apps may import.

The optional password of a letter, and the signed permit that whoever knows it receives.
"""

import math
import unicodedata
from datetime import timedelta
from uuid import UUID

from django.contrib.auth import hashers
from django.core import signing
from django.db.models import F
from django.utils import timezone

from .errors import InvalidPassword, TooManyAttempts, WrongPassword
from .models import UnlockAttempts

PERMIT_COOKIE = "letter_permit"
PERMIT_LIFETIME = timedelta(minutes=30)
MAX_ATTEMPTS = 10
ATTEMPTS_WINDOW = timedelta(minutes=15)
MIN_PASSWORD_LENGTH = 4

_signer = signing.TimestampSigner(salt="apps.access.permit")


def hash_password(password: str) -> str:
    password = _normalize(password)
    if len(password) < MIN_PASSWORD_LENGTH:
        raise InvalidPassword(f"La clave necesita al menos {MIN_PASSWORD_LENGTH} caracteres.")
    return hashers.make_password(password)


def check_password(letter_id: UUID, password: str, password_hash: str) -> None:
    """Raises WrongPassword or TooManyAttempts.

    Never call it inside a transaction: undoing it would also undo the count of attempts.
    """
    _count_attempt(letter_id)
    if not hashers.check_password(_normalize(password), password_hash):
        raise WrongPassword
    UnlockAttempts.objects.filter(letter_id=letter_id).update(count=0)


def issue_permit(letter_id: UUID) -> str:
    return _signer.sign(str(letter_id))


def permit_opens(permit: str | None, letter_id: UUID) -> bool:
    try:
        return _signer.unsign(permit or "", max_age=PERMIT_LIFETIME) == str(letter_id)
    except signing.BadSignature:
        return False


def _count_attempt(letter_id: UUID) -> None:
    """Counts before the slow check of the password, in single statements that the database
    runs one at a time. That way a burst of parallel requests cannot slip past the limit."""
    now = timezone.now()
    window_ends_at = now + ATTEMPTS_WINDOW
    UnlockAttempts.objects.get_or_create(
        letter_id=letter_id, defaults={"window_ends_at": window_ends_at}
    )

    attempts = UnlockAttempts.objects.filter(letter_id=letter_id)
    attempts.filter(window_ends_at__lte=now).update(count=0, window_ends_at=window_ends_at)
    if not attempts.filter(count__lt=MAX_ATTEMPTS).update(count=F("count") + 1):
        wait = attempts.get().window_ends_at - now
        raise TooManyAttempts(retry_after=max(1, math.ceil(wait.total_seconds())))


def _normalize(password: str) -> str:
    """Phones write the same accent in different ways, and like to add a space at the end."""
    return unicodedata.normalize("NFKC", password).strip()
