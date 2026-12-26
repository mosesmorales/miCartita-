"""Errors with a text for people. The API answers them and the admin shows them."""

from dataclasses import dataclass
from typing import Literal

# The web app decides what to do from the code, never from the text.
ErrorCode = Literal[
    "already_published",
    "csrf_failed",
    "email_taken",
    "invalid_account",
    "invalid_letter",
    "invalid_password",
    "invalid_request",
    "letter_locked",
    "limit_reached",
    "not_found",
    "not_signed_in",
    "photo_too_large",
    "photo_type_not_allowed",
    "photos_unavailable",
    "too_many_attempts",
    "wrong_credentials",
    "wrong_password",
]


@dataclass(frozen=True)
class Problem:
    path: str
    message: str


class AppError(Exception):
    status: int
    code: ErrorCode
    message: str

    def __init__(
        self,
        message: str | None = None,
        *,
        problems: list[Problem] | None = None,
        retry_after: int | None = None,
    ):
        self.message = message or self.message
        self.problems = problems or []
        self.retry_after = retry_after
        super().__init__(self.code)
