"""Tables. Only this app imports them."""

from django.db import models


class UnlockAttempts(models.Model):
    """How many times in a row someone has failed the password of a letter."""

    letter = models.OneToOneField(
        "letters.Letter", on_delete=models.CASCADE, primary_key=True, related_name="+"
    )
    count = models.PositiveSmallIntegerField(default=0)
    locked_until = models.DateTimeField(null=True)

    def __str__(self):
        return f"{self.count} intentos"
