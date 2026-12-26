import pytest
from django.contrib.auth import get_user_model

from apps.accounts.models import User


def test_the_project_uses_its_own_user():
    assert get_user_model() is User


@pytest.mark.django_db
def test_an_administrator_signs_in_and_sees_the_users(client):
    User.objects.create_superuser("prueba", password="una-clave-inventada")

    signed_in = client.post(
        "/admin/login/?next=/admin/accounts/user/",
        {"username": "prueba", "password": "una-clave-inventada"},
        follow=True,
    )

    assert signed_in.status_code == 200
    assert "prueba" in signed_in.content.decode()
