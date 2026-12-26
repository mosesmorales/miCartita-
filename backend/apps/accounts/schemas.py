"""What the account routes receive and answer."""

from pydantic import Field, SecretStr

from shared.schemas import ApiSchema


class SignInIn(ApiSchema):
    email: str = Field(max_length=150)
    password: SecretStr = Field(max_length=128)


class SignUpIn(SignInIn):
    name: str = Field(max_length=60)


class Account(ApiSchema):
    name: str = Field(description="How the person signs. Empty for users made in the admin.")
    email: str


class Session(ApiSchema):
    account: Account | None = Field(description="Null while nobody has signed in.")
