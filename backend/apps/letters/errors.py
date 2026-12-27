from shared.errors import AppError


class LetterNotFound(AppError):
    status = 404
    code = "not_found"
    message = "No encontramos esa carta."


class AlreadyPublished(AppError):
    status = 409
    code = "already_published"
    message = "Esta carta está publicada. Para cambiarla, primero regrésala a borrador."


class InvalidLetter(AppError):
    status = 422
    code = "invalid_letter"
    message = "La carta tiene algo que corregir."


class TooManyLetters(AppError):
    status = 422
    code = "limit_reached"
    message = "Tu cuenta ya tiene todas las cartas que puede guardar."


class LetterTooLarge(AppError):
    status = 422
    code = "invalid_letter"
    message = "Esta carta es demasiado larga. Puedes repartirla en dos."


class LetterStoreFull(AppError):
    status = 422
    code = "limit_reached"
    message = "Por ahora no caben más cartas en miCartita."


class LetterLocked(AppError):
    status = 403
    code = "letter_locked"
    message = "Esta carta pide una clave."
