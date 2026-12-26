"""What the API says when a letter has something to fix."""

import pytest

from apps.letters.content import problems_in

TYPES = "text, sticker, tape, photo"


def described(content, **options):
    return [(problem.path, problem.message) for problem in problems_in(content, **options)]


def test_a_good_letter_has_no_problems(content):
    assert problems_in(content) == []


@pytest.mark.parametrize("content", [None, [], "hola", 3])
def test_something_that_is_not_a_letter(content):
    assert described(content) == [("", "Debe ser un objeto.")]


@pytest.mark.parametrize(
    ("index", "change", "problem"),
    [
        (0, {"x": 1.2}, ("elements.0.x", "Debe ser 1 o menos.")),
        (0, {"x": "0.5"}, ("elements.0.x", "Debe ser un número.")),
        (0, {"x": float("nan")}, ("elements.0.x", "Debe ser un número.")),
        (0, {"width": 0}, ("elements.0.width", "Debe ser mayor que 0.")),
        (0, {"text": ""}, ("elements.0.text", "No puede quedar vacío.")),
        (0, {"text": "a" * 5001}, ("elements.0.text", "Puede tener hasta 5000 caracteres.")),
        (0, {"text": "a\0b"}, ("elements.0.text", "Tiene un carácter que no se puede guardar.")),
        (0, {"text": "\ud83d"}, ("elements.0.text", "Tiene un carácter que no se puede guardar.")),
        (0, {"align": "top"}, ("elements.0.align", "Debe ser uno de estos: left, center, right.")),
        (0, {"color": "red"}, ("elements.0.color", "Este dato no existe en una carta.")),
        (0, {"type": "tapa"}, ("elements.0.type", f"Debe ser uno de estos: {TYPES}.")),
        (5, {"sticker": "cohete"}, ("elements.5.sticker", "El tema no tiene ese sticker.")),
    ],
    ids=lambda value: next(iter(value)) if isinstance(value, dict) else "",
)  # fmt: skip
def test_a_wrong_element_is_pointed_at(content, index, change, problem):
    content["elements"][index].update(change)

    assert described(content) == [problem]


def test_what_is_missing_is_named(content):
    del content["sheetRatio"], content["elements"][0]["text"]

    assert described(content) == [
        ("sheetRatio", "Falta este dato."),
        ("elements.0.text", "Falta este dato."),
    ]


def test_the_theme_and_its_version_must_exist(content):
    content["theme"]["version"] = 99

    assert described(content) == [("theme", "No existe esa versión del tema.")]


def test_the_api_answers_every_problem_at_once(api, content):
    content["elements"][0]["x"] = 2
    content["elements"][1]["y"] = -1

    response = api.post("/api/letters", {"content": content})

    assert response.status_code == 422
    assert response.json() == {
        "code": "invalid_letter",
        "detail": "La carta tiene algo que corregir.",
        "problems": [
            {"path": "elements.0.x", "message": "Debe ser 1 o menos."},
            {"path": "elements.1.y", "message": "Debe ser 0 o más."},
        ],
    }
