"""Pasting a letter as JSON, checking it and publishing it, with the same rules as the API."""

import json

from django import forms
from django.contrib import admin, messages
from django.db import transaction
from django.shortcuts import redirect
from django.utils.html import format_html

from apps.access import services as access
from shared.errors import AppError

from . import selectors, services
from .models import Letter


class PrettyJSON(json.JSONEncoder):
    def __init__(self, **options):
        super().__init__(**{**options, "indent": 2})


class LetterField(forms.JSONField):
    def prepare_value(self, value):
        """Starts empty. By itself, Django would write "null" where the letter goes."""
        return "" if value is None else super().prepare_value(value)


class LetterForm(forms.ModelForm):
    content = LetterField(
        label="Carta en JSON",
        encoder=PrettyJSON,
        widget=forms.Textarea({"rows": 28, "cols": 100, "spellcheck": "false"}),
        error_messages={"invalid": "Esto no es JSON. Revisa que esté completo."},
    )
    password = forms.CharField(
        label="Clave",
        required=False,
        max_length=128,
        help_text="Opcional. La clave y la pista solo se guardan al publicar. Si la carta ya tenía "
        "clave, déjala vacía para conservarla.",
        widget=forms.TextInput({"autocomplete": "off"}),
    )

    class Meta:
        model = Letter
        fields = ("content", "password", "password_hint")

    def clean(self):
        """Saves here, and not later, because only the services know what is wrong."""
        super().clean()
        if self.errors:
            return
        try:
            with transaction.atomic():
                self.letter = self._save(**self.cleaned_data)
        except AppError as error:
            self._show(error)

    def _save(self, content, password, password_hint) -> Letter:
        if self.instance._state.adding:
            letter = services.create_draft(self.owner, content)
        else:
            letter = services.save_draft(self.owner, self.instance.id, content)
        if "_publish" in self.data:
            letter = services.publish(
                self.owner, letter.id, password=password, password_hint=password_hint
            )
        return letter

    def _show(self, error: AppError) -> None:
        if not error.problems:
            self.add_error("password" if error.code == "invalid_password" else None, error.message)
        for problem in error.problems:
            if problem.path == "password":
                self.add_error("password", problem.message)
            else:
                self.add_error("content", f"{problem.path}: {problem.message}".removeprefix(": "))


@admin.register(Letter)
class LetterAdmin(admin.ModelAdmin):
    form = LetterForm
    list_display = ("beginning", "theme_name", "status", "updated_at")
    list_filter = ("status",)
    actions = ("end_wait",)

    def get_queryset(self, request):
        return selectors.letters_of(request.user)

    def has_change_permission(self, request, obj=None):
        return super().has_change_permission(request, obj) and not (obj and obj.is_published)

    def get_fields(self, request, obj=None):
        if obj and obj.is_published:
            return ("links", "published_at", "asks_for_password", "password_hint", "document")
        return self.form.Meta.fields

    def get_form(self, request, obj=None, **kwargs):
        form = super().get_form(request, obj, **kwargs)
        form.owner = request.user
        return form

    def save_form(self, request, form, change):
        return form.letter

    def save_model(self, request, obj, form, change):
        """The form already saved it."""

    def save_related(self, request, form, formsets, change):
        """A letter has nothing else to save."""

    def response_add(self, request, obj, post_url_continue=None):
        return self.response_change(request, obj)

    def response_change(self, request, obj):
        text = (
            "La carta ya está publicada." if obj.is_published else "La carta es válida y se guardó."
        )
        self.message_user(request, text, messages.SUCCESS)
        return redirect("admin:letters_letter_change", obj.pk)

    def render_change_form(self, request, context, *args, **kwargs):
        # The template has its own two buttons, to save the draft and to publish.
        context |= {
            "show_save": False,
            "show_save_and_continue": False,
            "show_save_and_add_another": False,
        }
        return super().render_change_form(request, context, *args, **kwargs)

    @admin.action(description="Quitar la espera de la clave", permissions=["change"])
    def end_wait(self, request, letters):
        """The way out when too many wrong passwords left the letter locked for hours."""
        for letter in letters:
            access.forget_failures(letter.id)
        self.message_user(request, "Ya se puede volver a probar la clave.", messages.SUCCESS)

    @admin.display(description="así empieza")
    def beginning(self, letter):
        return letter.excerpt[:50] or "(sin texto)"

    @admin.display(description="tema")
    def theme_name(self, letter):
        return letter.theme["id"]

    @admin.display(description="enlaces")
    def links(self, letter):
        return format_html(
            '<a href="/c/{}">Abrir la carta</a> · <a href="/mis-cartas/{}/qr">Ver su QR</a>',
            letter.slug,
            letter.id,
        )

    @admin.display(description="pide clave", boolean=True)
    def asks_for_password(self, letter):
        return letter.has_password

    @admin.display(description="carta en JSON")
    def document(self, letter):
        text = json.dumps(letter.content, ensure_ascii=False, indent=2)
        return format_html('<pre style="white-space: pre-wrap">{}</pre>', text)
