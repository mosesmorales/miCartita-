"""What the letter routes receive and answer."""

from datetime import datetime
from typing import Annotated, Any, Literal
from uuid import UUID

from pydantic import Field, RootModel, SecretStr

from shared.schemas import ApiSchema


class Letter(RootModel[dict[str, Any]]):
    """In the OpenAPI, contracts/letter.schema.json takes the place of this one."""


class ThemeRef(ApiSchema):
    id: str
    version: int


class DraftIn(ApiSchema):
    content: Letter


class PublishIn(ApiSchema):
    password: SecretStr | None = Field(None, max_length=128)
    password_hint: str | None = Field(None, max_length=120)
    remove_password: bool = Field(
        False,
        description="Only matters in a letter that had a password. Without a new one and without "
        "this, it keeps the one it had.",
    )


class UnlockIn(ApiSchema):
    password: SecretStr = Field(max_length=128)


class LetterSummary(ApiSchema):
    id: UUID
    status: Literal["draft", "published"]
    slug: str | None = Field(
        description="Its address is /c/{slug}. A draft has one if it was published before, and it "
        "opens nothing until it is published again."
    )
    theme: ThemeRef
    excerpt: str = Field(description="How the letter begins, to recognize it in a list.")
    has_password: bool
    created_at: datetime
    updated_at: datetime
    published_at: datetime | None


class SavedLetter(LetterSummary):
    content: Letter
    password_hint: str


class OpenLetter(ApiSchema):
    access: Literal["open"]
    content: Letter


class LockedLetter(ApiSchema):
    """Enough to draw the envelope and to ask for the password."""

    access: Literal["locked"]
    theme: ThemeRef
    password_hint: str = Field(description="Empty when there is no hint.")


PublicLetter = Annotated[OpenLetter | LockedLetter, Field(discriminator="access")]
