"""Reads the files that the API shares with the web app.

files/ is a copy of what the API needs from the contracts/ and themes/ folders at the root of
the repository, because Vercel only deploys what lives inside backend/. Never edit it by hand:
run scripts/sync-contracts.sh.
"""

import json
from functools import cache
from pathlib import Path

FILES = Path(__file__).parent / "files"


@cache
def letter_schema() -> dict:
    """The JSON Schema that every letter must pass before it is saved."""
    return _read(FILES / "letter.schema.json")


def letter_components() -> dict[str, dict]:
    """The same schema, split into the components that an OpenAPI document needs."""
    schema = letter_schema()
    names = {
        name: part.get("title", f"Letter{name.capitalize()}")
        for name, part in schema["$defs"].items()
    }

    def translate(value):
        if isinstance(value, list):
            return [translate(item) for item in value]
        if isinstance(value, dict):
            return {key: translate(item) for key, item in value.items()}
        if isinstance(value, str) and value.startswith("#/$defs/"):
            return f"#/components/schemas/{names[value.removeprefix('#/$defs/')]}"
        return value

    letter = {key: value for key, value in schema.items() if key not in ("$schema", "$defs")}
    return {
        "Letter": translate(letter),
        **{names[name]: translate(part) for name, part in schema["$defs"].items()},
    }


@cache
def themes() -> dict[tuple[str, int], dict]:
    """Every version of every theme, by (id, version)."""
    found = [_read(path) for path in sorted(FILES.glob("themes/*/v*/theme.json"))]
    return {(theme["id"], theme["version"]): theme for theme in found}


def _read(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))
