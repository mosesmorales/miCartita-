"""Routes: read the request, call a service or a selector, and answer. No models here."""

from uuid import UUID

from django.http import HttpResponse
from ninja import File, Form, Router, Status, UploadedFile

from apps.access import services as access
from apps.letters import services as letters
from shared.schemas import ApiSchema, errors

from . import selectors, services

router = Router(by_alias=True)
public_router = Router(by_alias=True)

PICTURE = {
    "responses": {
        200: {
            "description": "OK",
            "content": {"image/*": {"schema": {"type": "string", "format": "binary"}}},
        }
    }
}


class PhotoOut(ApiSchema):
    id: UUID
    letter_id: UUID


@router.post(
    "",
    response={201: PhotoOut, **errors(401, 403, 404, 409, 413, 415, 422, 503)},
    operation_id="uploadPhoto",
)
def upload_photo(request, letterId: Form[UUID], file: File[UploadedFile]):
    """Uploads a WebP, JPEG or PNG for a draft, of up to 1.5 MB, or 4 MB for the
    administrator. The id is the photoId to use in it."""
    letter = letters.draft_of(request.auth, letterId)
    return Status(201, services.add_photo(request.auth, letter.id, file))


@router.get(
    "/{photo_id}",
    response=errors(401, 404, 422, 503),
    openapi_extra=PICTURE,
    operation_id="getPhoto",
)
def get_photo(request, photo_id: UUID):
    """One of my photos, also while its letter is a draft."""
    return _picture(selectors.photo_of(request.auth, photo_id))


@public_router.get(
    "/{slug}/photos/{photo_id}",
    response=errors(403, 404, 422, 503),
    openapi_extra=PICTURE,
    operation_id="getPublicPhoto",
)
def get_public_photo(request, slug: str, photo_id: UUID):
    """A photo of a published letter. With a password, it also needs the cookie of unlock."""
    letter = letters.open_letter(slug, request.COOKIES.get(access.PERMIT_COOKIE))
    return _picture(selectors.photo_in(letter.id, photo_id, letters.photos_shown_in(letter)))


def _picture(photo) -> HttpResponse:
    # A photo never changes. The browser keeps it for as long as a permit lasts, and no longer.
    seconds = int(access.PERMIT_LIFETIME.total_seconds())
    return HttpResponse(
        services.read_picture(photo),
        content_type=photo.content_type,
        headers={"Cache-Control": f"private, max-age={seconds}"},
    )
