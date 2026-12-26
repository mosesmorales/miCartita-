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


@cache
def themes() -> dict[tuple[str, int], dict]:
    """Every version of every theme, by (id, version)."""
    found = [_read(path) for path in sorted(FILES.glob("themes/*/v*/theme.json"))]
    return {(theme["id"], theme["version"]): theme for theme in found}


def _read(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))
