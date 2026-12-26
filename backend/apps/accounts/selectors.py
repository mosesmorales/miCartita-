"""Everything that only reads."""

from .models import User


def username_of(email: str) -> str | None:
    """How the account is written in the table. The case of an email never matters."""
    usernames = User.objects.filter(username__iexact=email).values_list("username", flat=True)
    # The admin can create two that only differ in the case. The exact one goes first.
    return min(usernames, key=lambda username: username != email, default=None)
