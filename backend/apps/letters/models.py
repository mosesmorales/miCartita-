"""Tables. Only this app imports them."""

import uuid

from django.conf import settings
from django.db import models
from django.db.models import Q

EXCERPT_LENGTH = 120


class Letter(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Borrador"
        PUBLISHED = "published", "Publicada"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, models.CASCADE, related_name="letters", verbose_name="dueño"
    )
    status = models.CharField(
        "estado", max_length=10, choices=Status, default=Status.DRAFT, editable=False
    )
    # It comes with the first publication and never changes, so a printed QR works again when a
    # letter that went back to draft is published. Null and not empty: two empty ones would clash.
    slug = models.CharField("enlace", max_length=16, unique=True, null=True, editable=False)  # noqa: DJ001
    # A document of contracts/letter.schema.json. It carries the id and the version of its theme.
    content = models.JSONField("carta")
    # Taken from the content on every save, so that nothing has to read whole letters to list them
    # or to know how much they take.
    excerpt = models.CharField(
        "así empieza", max_length=EXCERPT_LENGTH, blank=True, editable=False, db_default=""
    )
    size = models.PositiveIntegerField("peso", default=0, db_default=0, editable=False)
    password_hash = models.CharField(max_length=128, blank=True, editable=False)
    password_hint = models.CharField("pista", max_length=120, blank=True)
    created_at = models.DateTimeField("creada", auto_now_add=True)
    updated_at = models.DateTimeField("editada", auto_now=True)
    published_at = models.DateTimeField("publicada", null=True, editable=False)

    class Meta:
        verbose_name = "carta"
        verbose_name_plural = "cartas"
        ordering = ("-updated_at",)
        constraints = (
            models.CheckConstraint(
                name="letter_published_with_its_link",
                condition=Q(status="draft", published_at=None)
                | Q(status="published", slug__isnull=False, published_at__isnull=False),
            ),
        )

    def __str__(self):
        # The admin copies this into its history, so it never carries the text of the letter.
        return f"Carta {str(self.id)[:8]}"

    @property
    def is_published(self) -> bool:
        return self.status == self.Status.PUBLISHED

    @property
    def theme(self) -> dict:
        return self.content["theme"]

    @property
    def has_password(self) -> bool:
        return bool(self.password_hash)
