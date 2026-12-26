"""Routes: read the request, call a service or a selector, and answer. No models here."""

from django.middleware.csrf import get_token
from ninja import Router, Status

from shared.schemas import errors

from . import services
from .schemas import Session, SignInIn, SignUpIn

router = Router(by_alias=True)


@router.get("/session", response=Session, auth=None, operation_id="getSession")
def get_session(request):
    """Who has signed in, or null. It also leaves the CSRF cookie that every write needs."""
    get_token(request)
    return _session_of(request.user if request.user.is_authenticated else None)


@router.post("/session", response={200: Session, **errors(403, 422, 429)}, operation_id="signIn")
def sign_in(request, data: SignInIn):
    """With a 429, the Retry-After header says how many seconds to wait."""
    password = data.password.get_secret_value()
    return _session_of(services.sign_in(request, email=data.email, password=password))


@router.delete("/session", response={200: Session, **errors(403)}, operation_id="signOut")
def sign_out(request):
    services.sign_out(request)
    return _session_of(None)


@router.post(
    "/accounts", response={201: Session, **errors(403, 409, 422, 429)}, operation_id="signUp"
)
def sign_up(request, data: SignUpIn):
    """Creates an account and leaves it signed in. In a 422, `problems` names each field."""
    user = services.sign_up(
        request, name=data.name, email=data.email, password=data.password.get_secret_value()
    )
    return Status(201, _session_of(user))


def _session_of(user) -> dict:
    account = {"name": user.first_name, "email": user.email or user.username} if user else None
    return {"account": account}
