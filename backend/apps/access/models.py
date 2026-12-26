"""Tables. Only this app imports them."""

from django.db import models


class UnlockAttempts(models.Model):
    """How many times someone has tried the password of a letter in the current window."""

    letter = models.OneToOneField(
        "letters.Letter", on_delete=models.CASCADE, primary_key=True, related_name="+"
    )
    count = models.PositiveSmallIntegerField(default=0)
    window_ends_at = models.DateTimeField()

    def __str__(self):
        return f"{self.count} intentos"
