"""What a text may carry."""


def is_storable(text: str) -> bool:
    """Postgres rejects the null character, and half of an emoji cannot be written as UTF-8."""
    try:
        return b"\0" not in text.encode()
    except UnicodeEncodeError:
        return False
