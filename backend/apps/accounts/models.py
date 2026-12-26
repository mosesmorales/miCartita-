"""Tables. Only this app imports them."""

from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """Our own user from the first migration. Whoever signs up on the site gets their email as
    their username, so there is never a second account with the same one."""


class Attempts(models.Model):
    """How many times something was tried from one place, or against one account, in a while."""

    # A keyed hash. Neither an email nor the address of anyone's connection is kept here.
    key = models.CharField(max_length=64, primary_key=True)
    count = models.PositiveIntegerField(default=0)
    ends_at = models.DateTimeField(db_index=True)

    def __str__(self):
        return f"{self.count} intentos"
