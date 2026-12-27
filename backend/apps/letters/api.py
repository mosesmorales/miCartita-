"""Routes: read the request, call a service or a selector, and answer. No models here."""

from uuid import UUID

from django.http import HttpResponse
from ninja import Router, Status

from apps.access import services as access
from shared.schemas import errors

from . import selectors, services
from .schemas import (
    DraftIn,
    LetterSummary,
    OpenLetter,
    PublicLetter,
    PublishIn,
    SavedLetter,
    UnlockIn,
)

router = Router(by_alias=True)
public_router = Router(by_alias=True)


@router.get("", response={200: list[LetterSummary], **errors(401)}, operation_id="listLetters")
def list_letters(request):
    """My letters, the last one edited first."""
    return selectors.summaries_of(request.auth)


@router.post(
    "", response={201: LetterSummary, **errors(401, 403, 422)}, operation_id="createLetter"
)
def create_letter(request, data: DraftIn):
    """Creates a draft. Its photos are uploaded afterwards, because they need its id."""
    return Status(201, services.create_draft(request.auth, data.content.root))


@router.get(
    "/{letter_id}",
    response={200: SavedLetter, **errors(401, 404, 422)},
    operation_id="getLetter",
)
def get_letter(request, letter_id: UUID):
    return selectors.letter_of(request.auth, letter_id)


@router.patch(
    "/{letter_id}",
    response={200: LetterSummary, **errors(401, 403, 404, 409, 422)},
    operation_id="saveLetter",
)
def save_letter(request, letter_id: UUID, data: DraftIn):
    """Replaces the content of a draft. Repeating the same request is safe."""
    return services.save_draft(request.auth, letter_id, data.content.root)


@router.post(
    "/{letter_id}/publish",
    response={200: LetterSummary, **errors(401, 403, 404, 409, 422)},
    operation_id="publishLetter",
)
def publish_letter(request, letter_id: UUID, data: PublishIn):
    """Freezes the letter and opens its link. To change it afterwards there is reopenLetter. A 409
    means that it was already published: getLetter has the slug."""
    return services.publish(
        request.auth,
        letter_id,
        password=data.password.get_secret_value() if data.password else "",
        password_hint=data.password_hint or "",
        remove_password=data.remove_password,
    )


@router.post(
    "/{letter_id}/reopen",
    response={200: LetterSummary, **errors(401, 403, 404, 422)},
    operation_id="reopenLetter",
)
def reopen_letter(request, letter_id: UUID):
    """Turns a published letter back into a draft. Its link answers 404 until it is published
    again, and then it is the same one. Repeating the same request is safe."""
    return services.reopen(request.auth, letter_id)


@public_router.get(
    "/{slug}", response={200: PublicLetter, **errors(404)}, operation_id="getPublicLetter"
)
def get_public_letter(request, slug: str):
    """The letter, or what is needed to ask for its password. A draft answers 404."""
    letter = selectors.published_letter(slug)
    if services.is_open(letter, request.COOKIES.get(access.PERMIT_COOKIE)):
        return {"access": "open", "content": letter.content}
    return {"access": "locked", "theme": letter.theme, "password_hint": letter.password_hint}


@public_router.post(
    "/{slug}/unlock",
    response={200: OpenLetter, **errors(403, 404, 422, 429)},
    operation_id="unlockPublicLetter",
)
def unlock_public_letter(request, response: HttpResponse, slug: str, data: UnlockIn):
    """Answers the letter and leaves a cookie that opens it, with its photos, for 30 minutes.
    With a 429, the Retry-After header says how many seconds to wait."""
    letter, permit = services.unlock(slug, data.password.get_secret_value())
    response.set_cookie(
        access.PERMIT_COOKIE,
        permit,
        max_age=access.PERMIT_LIFETIME,
        path=request.path.removesuffix("/unlock"),
        secure=request.is_secure(),
        httponly=True,
        samesite="Strict",
    )
    return {"access": "open", "content": letter.content}
