"""Everything that writes. This is also the only module that other apps may import.

Accounts of the site: signing up, signing in and signing out. They use the session of Django, the
same one as the admin, but an account made here can never enter the admin.
"""

import ipaddress
import math
from dataclasses import dataclass
from datetime import timedelta

from django.conf import settings
from django.contrib import auth
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import IntegrityError, transaction
from django.db.models import F
from django.http import HttpRequest
from django.utils import timezone
from django.utils.crypto import salted_hmac

from shared.errors import Problem
from shared.text import is_storable

from . import selectors
from .errors import EmailTaken, InvalidAccount, TooManyAttempts, WrongCredentials
from .models import Attempts, User


@dataclass(frozen=True)
class Limit:
    name: str
    times: int
    every: timedelta


# The first one is the rule that protects /admin/login in the firewall of Vercel. The second one
# stops whoever tries from many places at once, and is high so that nobody can easily lock an
# account that is not theirs.
SIGN_IN_FROM_A_PLACE = Limit("sign-in-place", 10, timedelta(minutes=10))
SIGN_IN_TO_AN_ACCOUNT = Limit("sign-in-account", 50, timedelta(hours=1))
SIGN_UP_FROM_A_PLACE = Limit("sign-up-place", 10, timedelta(hours=1))


def sign_up(request: HttpRequest, *, name: str, email: str, password: str) -> User:
    """Creates an account and leaves it signed in."""
    name, email = " ".join(name.split()), email.strip().lower()
    user = User(username=email, email=email, first_name=name)
    _check(user, password)

    _count(SIGN_UP_FROM_A_PLACE, _place_of(request))
    if selectors.username_of(email):
        raise EmailTaken
    user.set_password(password)
    try:
        with transaction.atomic():
            user.save()
    except IntegrityError:  # Someone else took it in between.
        raise EmailTaken from None
    auth.login(request, user)
    return user


def sign_in(request: HttpRequest, *, email: str, password: str) -> User:
    """Raises WrongCredentials or TooManyAttempts.

    Never call it inside a transaction: undoing it would also undo the count of attempts.
    """
    email = email.strip()
    counted = [
        _count(SIGN_IN_FROM_A_PLACE, _place_of(request)),
        _count(SIGN_IN_TO_AN_ACCOUNT, email.lower()),
    ]
    user = None
    if is_storable(email) and is_storable(password):
        # Without an account it also takes the time of checking a password, so that the wait does
        # not tell which emails have one.
        username = selectors.username_of(email) or email
        user = auth.authenticate(request, username=username, password=password)
    if not user:
        raise WrongCredentials
    # Only the failures count.
    Attempts.objects.filter(key__in=counted, count__gt=0).update(count=F("count") - 1)
    auth.login(request, user)
    return user


def sign_out(request: HttpRequest) -> None:
    auth.logout(request)


def _check(user: User, password: str) -> None:
    problems = []
    if not user.first_name:
        problems.append(Problem("name", "Escribe tu nombre."))
    elif not is_storable(user.first_name):
        problems.append(Problem("name", "Tiene un carácter que no se puede guardar."))
    try:
        validate_email(user.email)
    except ValidationError:
        problems.append(Problem("email", "Escribe un correo completo, como ana@ejemplo.com."))
    if is_storable(password):
        try:
            validate_password(password, user)
        except ValidationError as error:
            problems += [Problem("password", message) for message in error.messages]
    else:
        problems.append(Problem("password", "Tiene un carácter que no se puede guardar."))
    if problems:
        raise InvalidAccount(problems=problems)


def _count(limit: Limit, value: str) -> str:
    """Counts one more attempt, before the slow check of the password and holding the row. That
    way a burst of parallel requests cannot slip past the limit."""
    key = salted_hmac("apps.accounts.attempts", f"{limit.name}:{value}", algorithm="sha256")
    key = key.hexdigest()
    now = timezone.now()
    Attempts.objects.filter(ends_at__lte=now).delete()
    with transaction.atomic():
        attempts, _ = Attempts.objects.select_for_update().get_or_create(
            key=key, defaults={"ends_at": now + limit.every}
        )
        if attempts.count >= limit.times:
            wait = attempts.ends_at - now
            raise TooManyAttempts(retry_after=max(1, math.ceil(wait.total_seconds())))
        attempts.count += 1
        attempts.save()
    return key


def _place_of(request: HttpRequest) -> str:
    """The address of the connection. Vercel writes it in this header, over whatever the browser
    sent. Anywhere else the header could say anything, so it does not count."""
    address = request.META.get("REMOTE_ADDR", "")
    if settings.ON_VERCEL:
        address = request.headers.get("X-Forwarded-For", address).split(",")[0].strip()
    try:
        parsed = ipaddress.ip_address(address)
    except ValueError:
        return address
    if parsed.version == 6:
        # A single home has a whole network of these, and can change address at will.
        return str(ipaddress.ip_network((parsed, 64), strict=False))
    return str(parsed)
