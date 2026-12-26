import logging
import traceback

from django.db import OperationalError


class PrivateFormatter(logging.Formatter):
    """Says where an error happened and of what kind, but leaves out its message.

    The database and the validators quote the value that they reject, and here that can be the
    text of a letter. A failed connection has nothing private in it, so that one is kept.
    """

    def formatException(self, exc_info) -> str:
        error = exc_info[1]
        chain = []
        while error:
            message = f": {error}" if isinstance(error, OperationalError) else ""
            frames = "".join(traceback.format_tb(error.__traceback__))
            chain.append(f"{frames}{type(error).__module__}.{type(error).__qualname__}{message}")
            error = error.__cause__ or (None if error.__suppress_context__ else error.__context__)
        return "\n\nCaused by:\n".join(chain)
