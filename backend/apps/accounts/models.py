from django.contrib.auth.models import AbstractUser


class User(AbstractUser):
    """Our own user from the first migration, so that opening the sign-up is an ordinary change."""
