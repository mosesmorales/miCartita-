"""The shared files agree with their schemas and with each other."""

import copy
import json
from pathlib import Path

import pytest
from jsonschema import Draft202012Validator

import contracts

ROOT = Path(__file__).resolve().parents[3]
THEME_FILES = sorted(ROOT.glob("themes/*/v*/theme.json"))
EXAMPLE_FILES = sorted(ROOT.glob("contracts/examples/*.json"))


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def errors(schema, document):
    Draft202012Validator.check_schema(schema)
    return [error.message for error in Draft202012Validator(schema).iter_errors(document)]


@pytest.mark.parametrize("path", THEME_FILES, ids=lambda path: path.parent.parent.name)
def test_every_theme_passes_its_schema(path):
    theme = read(path)

    assert errors(read(ROOT / "contracts/theme.schema.json"), theme) == []
    assert path.parent == ROOT / "themes" / theme["id"] / f"v{theme['version']}"
    assert theme["qr"]["center"] in theme["stickers"]


def test_there_is_an_example_letter_for_every_theme():
    assert {read(path)["theme"]["id"] for path in EXAMPLE_FILES} == {
        theme_id for theme_id, _ in contracts.themes()
    }


@pytest.mark.parametrize("path", EXAMPLE_FILES, ids=lambda path: path.stem)
def test_every_example_letter_passes_its_schema(path):
    letter = read(path)

    assert errors(contracts.letter_schema(), letter) == []

    theme = contracts.themes()[letter["theme"]["id"], letter["theme"]["version"]]
    for element in letter["elements"]:
        if element["type"] == "sticker":
            assert element["sticker"] in theme["stickers"]
        if element["type"] == "photo":
            assert (ROOT / f"contracts/examples/photos/{element['photoId']}.svg").exists()


@pytest.mark.parametrize(
    ("index", "change"),
    [
        (0, {"x": 1.2}),
        (0, {"width": 0}),
        (0, {"rotation": 270}),
        (0, {"fontSize": 0.02}),
        (0, {"text": ""}),
        (0, {"color": "#FF0000"}),
        (0, {"type": "video"}),
        (3, {"sticker": "../secreto"}),
        (5, {"photoId": "foto-1"}),
    ],
    ids=lambda value: next(iter(value)) if isinstance(value, dict) else "",
)
def test_the_letter_schema_rejects_what_the_canvas_cannot_draw(index, change):
    letter = copy.deepcopy(read(ROOT / "contracts/examples/papel-kraft.json"))
    letter["elements"][index].update(change)

    assert errors(contracts.letter_schema(), letter) != []
