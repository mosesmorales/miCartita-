"""Tables. Only this app imports them."""

import uuid

from django.conf import settings
from django.db import models


class Photo(models.Model):
    """A photo uploaded for a letter. The picture itself lives in the photo storage."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, models.CASCADE, related_name="photos", verbose_name="dueño"
    )
    letter = models.ForeignKey("letters.Letter", models.CASCADE, related_name="photos")
    path = models.CharField(max_length=120)
    content_type = models.CharField(max_length=20)
    # In bytes. The database also knows the default, because while a new version is being
    # published the previous one keeps saving photos without it.
    size = models.PositiveIntegerField("peso", default=0, db_default=0)
    created_at = models.DateTimeField("subida", auto_now_add=True)

    class Meta:
        verbose_name = "foto"
        verbose_name_plural = "fotos"

    def __str__(self):
        return f"Foto {str(self.id)[:8]}"
