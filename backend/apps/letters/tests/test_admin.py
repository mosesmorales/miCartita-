"""Pasting a letter in the admin, checking it and publishing it."""

import json

import pytest
from django.contrib.admin.models import LogEntry

ADD = "/admin/letters/letter/add/"


@pytest.fixture
def admin(client, owner):
    client.force_login(owner)
    return client


def form(content, button="_draft", **fields):
    text = content if isinstance(content, str) else json.dumps(content)
    return {"content": text, "password": "", "password_hint": "", button: "1", **fields}


def test_the_letter_starts_empty_ready_to_paste(admin):
    page = admin.get(ADD)

    assert page.context["adminform"].form["content"].value() == ""


def test_a_pasted_letter_is_saved_as_a_draft(admin, owner, content):
    response = admin.post(ADD, form(content), follow=True)

    letter = owner.letters.get()
    assert letter.content == content
    assert not letter.is_published
    assert "La carta es válida y se guardó." in response.text
    assert "Querida Lucía" in response.text


def test_a_pasted_letter_is_published_with_its_password(admin, visitor, owner, content):
    page = admin.post(
        ADD,
        form(content, "_publish", password="margarita", password_hint="La flor del recetario"),
        follow=True,
    ).text

    letter = owner.letters.get()
    assert f'href="/c/{letter.slug}"' in page
    assert f'href="/mis-cartas/{letter.id}/qr"' in page
    assert visitor.get(f"/api/public/letters/{letter.slug}").json()["access"] == "locked"


@pytest.mark.parametrize("button", ["_draft", "_publish"])
def test_what_is_wrong_is_shown_and_nothing_is_saved(admin, owner, content, button):
    content["elements"][0]["x"] = 2

    page = admin.post(ADD, form(content, button)).text

    assert "elements.0.x: Debe ser 1 o menos." in page
    assert not owner.letters.exists()


@pytest.mark.parametrize(
    ("fields", "problem"),
    [
        ({"password": "abc"}, "La clave necesita al menos 4 caracteres."),
        ({"password_hint": "La flor"}, "Escribiste una pista sin clave."),
        ({"content": '{"schemaVersion": 1'}, "Esto no es JSON."),
    ],
)
def test_a_failed_publication_does_not_leave_a_draft_behind(admin, owner, content, fields, problem):
    page = admin.post(ADD, form(content, "_publish") | fields).text

    assert problem in page
    assert not owner.letters.exists()


def test_a_draft_is_edited_and_then_published(admin, owner, draft, content):
    url = f"/admin/letters/letter/{draft['id']}/change/"
    content["elements"][0]["text"] = "Puebla, 4 de mayo"
    assert "Querétaro, 3 de mayo" in admin.get(url).text

    admin.post(url, form(content, "_publish"))

    letter = owner.letters.get()
    assert letter.is_published
    assert letter.excerpt.startswith("Puebla, 4 de mayo")


def test_a_letter_published_again_keeps_the_password_it_had(admin, api, owner, draft, publish):
    publish(password="margarita", passwordHint="La flor")
    api.post(f"/api/letters/{draft['id']}/reopen")
    url = f"/admin/letters/letter/{draft['id']}/change/"
    assert "la misma clave que ya tenía" in admin.get(url).text

    admin.post(url, form(owner.letters.get().content, "_publish", password_hint="La flor"))

    letter = owner.letters.get()
    assert letter.is_published
    assert letter.has_password


def test_a_published_letter_can_only_be_looked_at(admin, owner, draft, publish, content):
    publish()
    url = f"/admin/letters/letter/{draft['id']}/change/"
    page = admin.get(url)
    assert page.status_code == 200
    assert "Guardar borrador" not in page.text

    content["elements"][0]["text"] = "Otro texto"

    assert admin.post(url, form(content)).status_code == 403
    assert owner.letters.get().content != content


def test_the_wait_after_too_many_wrong_passwords_can_be_ended(admin, visitor, draft, publish):
    unlock = f"/api/public/letters/{publish(password='margarita')['slug']}/unlock"
    for _ in range(10):
        visitor.post(unlock, {"password": "nardo"})
    assert visitor.post(unlock, {"password": "margarita"}).status_code == 429

    page = admin.post(
        "/admin/letters/letter/",
        {"action": "end_wait", "_selected_action": draft["id"]},
        follow=True,
    ).text

    assert "Quitar la espera de la clave" in page
    assert "Ya se puede volver a probar la clave." in page
    assert visitor.post(unlock, {"password": "margarita"}).status_code == 200


def test_the_letters_of_someone_else_do_not_appear(client, stranger, draft):
    client.force_login(stranger)

    assert "Querida Lucía" not in client.get("/admin/letters/letter/").text
    assert client.get(f"/admin/letters/letter/{draft['id']}/change/").status_code == 302


def test_the_history_of_the_admin_never_copies_the_letter(admin, owner, content):
    admin.post(ADD, form(content, "_publish", password="margarita"))
    admin.post(f"/admin/letters/letter/{owner.letters.get().id}/delete/", {"post": "yes"})

    history = [f"{entry.object_repr} {entry.change_message}" for entry in LogEntry.objects.all()]
    assert len(history) == 2
    assert "Querida" not in str(history)
    assert "margarita" not in str(history)
    assert not owner.letters.exists()
