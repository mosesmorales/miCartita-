from shared.errors import AppError


class InvalidAccount(AppError):
    status = 422
    code = "invalid_account"
    message = "Revisa los datos de tu cuenta."


class EmailTaken(AppError):
    status = 409
    code = "email_taken"
    message = "Ya hay una cuenta con ese correo."


class WrongCredentials(AppError):
    status = 403
    code = "wrong_credentials"
    message = "El correo o la contraseña no coinciden."


class TooManyAttempts(AppError):
    status = 429
    code = "too_many_attempts"
    message = "Demasiados intentos. Vuelve a probar más tarde."
