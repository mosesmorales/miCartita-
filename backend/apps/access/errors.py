from shared.errors import AppError


class WrongPassword(AppError):
    status = 403
    code = "wrong_password"
    message = "Esa no es la clave."


class TooManyAttempts(AppError):
    status = 429
    code = "too_many_attempts"
    message = "Demasiados intentos. Espera unos minutos y vuelve a probar."


class InvalidPassword(AppError):
    status = 422
    code = "invalid_password"
    message = "La clave no es válida."
