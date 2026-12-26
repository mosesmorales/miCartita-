from shared.errors import AppError


class PhotoNotFound(AppError):
    status = 404
    code = "not_found"
    message = "No encontramos esa foto."


class PhotoTooLarge(AppError):
    status = 413
    code = "photo_too_large"
    message = "La foto pesa más de 4 MB."


class PhotoTypeNotAllowed(AppError):
    status = 415
    code = "photo_type_not_allowed"
    message = "La foto debe ser WebP, JPEG o PNG."


class TooManyPhotos(AppError):
    status = 422
    code = "limit_reached"
    message = "Tu cuenta ya tiene todas las fotos que puede guardar."


class PhotoStoreFull(AppError):
    status = 422
    code = "limit_reached"
    message = "Por ahora no caben más fotos en miCartita."


class PhotosUnavailable(AppError):
    status = 503
    code = "photos_unavailable"
    message = "No pudimos llegar a tus fotos. Intenta de nuevo en un momento."
