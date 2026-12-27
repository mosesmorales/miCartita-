"""Checks a letter against contracts/letter.schema.json and against the theme that it uses."""

import json
import math
from collections.abc import Iterable, Iterator
from functools import cache

from jsonschema import Draft202012Validator
from jsonschema.exceptions import ValidationError

import contracts
from shared.errors import Problem
from shared.text import is_storable

NOT_STORABLE = "Tiene un carácter que no se puede guardar."

TYPE_NAMES = {
    "object": "un objeto",
    "array": "una lista",
    "string": "un texto",
    "number": "un número",
    "integer": "un número entero",
    "boolean": "true o false",
}

MESSAGES = {
    "type": lambda limit: f"Debe ser {TYPE_NAMES[limit]}.",
    "const": lambda limit: f"Debe ser {limit}.",
    "enum": lambda limit: f"Debe ser uno de estos: {', '.join(limit)}.",
    "minimum": lambda limit: f"Debe ser {limit} o más.",
    "maximum": lambda limit: f"Debe ser {limit} o menos.",
    "exclusiveMinimum": lambda limit: f"Debe ser mayor que {limit}.",
    "minLength": lambda limit: "No puede quedar vacío.",
    "maxLength": lambda limit: f"Puede tener hasta {limit} caracteres.",
    "maxItems": lambda limit: f"Puede tener hasta {limit} elementos.",
}


def problems_in(content: object, photo_ids: Iterable[str] = ()) -> list[Problem]:
    """What keeps this from being a letter. `photo_ids` are the photos uploaded for it."""
    return (
        [problem for error in _validator().iter_errors(content) for problem in _explain(error)]
        or list(_unsafe_values(content))
        or list(_unknown_references(content, set(photo_ids)))
    )


def beginning_of(content: dict, length: int) -> str:
    """How the letter begins, to recognize it in a list."""
    texts = (element.get("text", "") for element in content["elements"])
    return " ".join(" ".join(texts).split())[:length]


def photo_ids_in(content: dict) -> set[str]:
    return {element["photoId"] for element in content["elements"] if element["type"] == "photo"}


def size_of(content: dict) -> int:
    """In bytes. An emoji takes four, and a letter may have many."""
    return len(json.dumps(content, ensure_ascii=False, separators=(",", ":")).encode())


@cache
def _validator() -> Draft202012Validator:
    return Draft202012Validator(contracts.letter_schema())


def _explain(error: ValidationError) -> Iterator[Problem]:
    path = ".".join(str(step) for step in error.absolute_path)

    if error.validator == "oneOf":
        yield from _explain_element(error, path)
    elif error.validator == "required":
        for name in error.validator_value:
            if name not in error.instance:
                yield Problem(_join(path, name), "Falta este dato.")
    elif error.validator == "additionalProperties":
        for name in error.instance.keys() - error.schema["properties"].keys():
            yield Problem(_join(path, name), "Este dato no existe en una carta.")
    else:
        explain = MESSAGES.get(error.validator, lambda limit: "No tiene el formato esperado.")
        yield Problem(path, explain(error.validator_value))


def _explain_element(error: ValidationError, path: str) -> Iterator[Problem]:
    """An element fails the four types at once. Only the type that it claims to be matters."""
    kinds = [_kind(option) for option in error.validator_value]
    kind = error.instance.get("type") if isinstance(error.instance, dict) else None
    if kind not in kinds:
        yield Problem(_join(path, "type"), f"Debe ser uno de estos: {', '.join(kinds)}.")
        return
    for reason in error.context:
        if reason.schema_path[0] == kinds.index(kind):
            yield from _explain(reason)


def _kind(option: dict) -> str:
    name = option["$ref"].removeprefix("#/$defs/")
    return contracts.letter_schema()["$defs"][name]["properties"]["type"]["const"]


def _unsafe_values(content: dict) -> Iterator[Problem]:
    """JSON allows some values that PostgreSQL refuses to store."""
    values = [("sheetRatio", content["sheetRatio"])]
    for index, element in enumerate(content["elements"]):
        values += [(f"elements.{index}.{name}", value) for name, value in element.items()]

    for path, value in values:
        if isinstance(value, float) and not math.isfinite(value):
            yield Problem(path, "Debe ser un número.")
        if isinstance(value, str) and not is_storable(value):
            yield Problem(path, NOT_STORABLE)


def _unknown_references(content: dict, photo_ids: set[str]) -> Iterator[Problem]:
    theme = contracts.themes().get((content["theme"]["id"], content["theme"]["version"]))
    if theme is None:
        yield Problem("theme", "No existe esa versión del tema.")
        return
    for index, element in enumerate(content["elements"]):
        if element["type"] == "sticker" and element["sticker"] not in theme["stickers"]:
            yield Problem(f"elements.{index}.sticker", "El tema no tiene ese sticker.")
        if element["type"] == "photo" and element["photoId"] not in photo_ids:
            yield Problem(f"elements.{index}.photoId", "Esa foto no se subió para esta carta.")


def _join(path: str, name: str) -> str:
    return f"{path}.{name}" if path else name
