"""The API root. Each app adds its own router here with api.add_router()."""

from typing import Literal

from django.conf import settings
from django.middleware.csrf import get_token
from ninja import NinjaAPI, Schema
from ninja.errors import HttpError, ValidationError
from ninja.security import APIKeyCookie, SessionAuth

import contracts
from apps.accounts.api import router as accounts
from apps.letters.api import public_router as public_letters
from apps.letters.api import router as letters
from apps.photos.api import public_router as public_photos
from apps.photos.api import router as photos
from shared.errors import AppError, Problem
from shared.schemas import ApiError


class MiCartitaAPI(NinjaAPI):
    def get_openapi_schema(self, **kwargs):
        schema = super().get_openapi_schema(**kwargs)
        schema["components"]["schemas"].update(contracts.letter_components())
        return schema


class AccountSession(SessionAuth):
    """Anyone with an account. Each route only reaches what belongs to `request.auth`. Writing
    also needs the CSRF header."""

    def authenticate(self, request, key):
        user = super().authenticate(request, key)
        if user:
            get_token(request)  # Leaves the CSRF cookie, in case the browser has lost it.
        return user


class SameSite(APIKeyCookie):
    """Lets anyone in, but writing needs the CSRF header. Without it, another site could sign
    someone in to an account that is not theirs, and read there what they write."""

    param_name = settings.CSRF_COOKIE_NAME

    def authenticate(self, request, key):
        return True


api = MiCartitaAPI(
    title="miCartita",
    version="1.0.0",
    # The interactive docs are for local work. The published copy is contracts/openapi.json.
    openapi_url="/openapi.json" if settings.DEBUG else None,
)
api.add_router("/letters", letters, auth=AccountSession(), tags=["letters"])
api.add_router("/photos", photos, auth=AccountSession(), tags=["photos"])
api.add_router("", accounts, auth=SameSite(), tags=["accounts"])
api.add_router("/public/letters", public_letters, tags=["public"])
api.add_router("/public/letters", public_photos, tags=["public"])


class Health(Schema):
    status: Literal["ok"]
    themes: int


@api.get("/health", response=Health, tags=["health"], operation_id="getHealth")
def health(request):
    """Answers without a database. The theme count shows that the shared files were deployed."""
    return {"status": "ok", "themes": len(contracts.themes())}


@api.exception_handler(AppError)
def answer_app_error(request, error: AppError):
    response = _error(request, error.status, error.code, error.message, error.problems)
    if error.retry_after is not None:
        response["Retry-After"] = str(error.retry_after)
    return response


@api.exception_handler(ValidationError)
def answer_invalid_request(request, error: ValidationError):
    """The web app sent something with the wrong shape. The details are for whoever fixes it."""
    problems = [
        Problem(".".join(str(step) for step in item["loc"]), item["msg"]) for item in error.errors
    ]
    return _error(request, 422, "invalid_request", "La solicitud no es válida.", problems)


@api.exception_handler(HttpError)
def answer_http_error(request, error: HttpError):
    """The errors that Ninja raises by itself."""
    if error.status_code == 401:
        return _error(request, 401, "not_signed_in", "Inicia sesión para continuar.")
    if error.status_code == 403:
        return _error(request, 403, "csrf_failed", "Recarga la página y vuelve a intentar.")
    return _error(request, error.status_code, "invalid_request", "La solicitud no es válida.")


def _error(request, status: int, code: str, detail: str, problems: list[Problem] = ()):
    body = ApiError(code=code, detail=detail, problems=[vars(problem) for problem in problems])
    return api.create_response(request, body.model_dump(by_alias=True), status=status)
