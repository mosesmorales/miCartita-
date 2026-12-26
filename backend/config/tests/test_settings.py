"""How the settings behave on Vercel. Each case needs a clean process: settings load only once."""

import json
import subprocess
import sys

import pytest
from django.conf import settings

SHOW = """
import json, config.settings as s
print(json.dumps({"debug": s.DEBUG, "hosts": s.ALLOWED_HOSTS, "databases": s.DATABASES}))
"""


FAIL = """
import logging, django
logging.basicConfig()  # stands for the handler that Vercel installs before Django starts
django.setup()
try:
    try:
        raise ValueError("Queri" + "da")
    except ValueError as error:
        raise RuntimeError("marga" + "rita") from error
except RuntimeError:
    logging.getLogger("django.request").exception("Internal Server Error: /api/letters")
"""


def load_settings(script=SHOW, **env):
    return subprocess.run(
        [sys.executable, "-c", script],
        cwd=settings.BASE_DIR,
        env=env,
        capture_output=True,
        text=True,
    )


def test_vercel_refuses_to_start_without_a_secret_key():
    result = load_settings(VERCEL="1")

    assert result.returncode != 0
    assert "DJANGO_SECRET_KEY" in result.stderr


def test_vercel_turns_debug_off_and_never_falls_back_to_a_file_database():
    result = load_settings(VERCEL="1", DJANGO_SECRET_KEY="made-up-for-this-test")

    assert json.loads(result.stdout) == {
        "debug": False,
        "hosts": [".vercel.app"],
        "databases": {},
    }


@pytest.mark.parametrize("environment", ["production", "preview"])
def test_each_vercel_environment_has_its_own_folder_for_the_photos(environment):
    result = load_settings(
        "import config.settings as s; print(s.PHOTOS_FOLDER)",
        VERCEL="1",
        VERCEL_ENV=environment,
        DJANGO_SECRET_KEY="made-up-for-this-test",
    )

    assert result.stdout.strip() == environment


def test_the_errors_of_vercel_never_quote_a_letter_or_a_password():
    result = load_settings(
        FAIL,
        VERCEL="1",
        DJANGO_SECRET_KEY="made-up-for-this-test",
        DJANGO_SETTINGS_MODULE="config.settings",
    )

    assert "Internal Server Error: /api/letters" in result.stderr
    assert "RuntimeError" in result.stderr
    assert "ValueError" in result.stderr
    assert "margarita" not in result.stderr
    assert "Querida" not in result.stderr


def test_the_pooled_connection_keeps_no_cursors_on_the_server():
    result = load_settings(
        VERCEL="1",
        DJANGO_SECRET_KEY="made-up-for-this-test",
        DATABASE_URL="postgres://someone:made-up@ep-made-up-pooler.neon.tech/neondb?sslmode=require",
    )

    database = json.loads(result.stdout)["databases"]["default"]
    assert database["DISABLE_SERVER_SIDE_CURSORS"] is True
    assert database["OPTIONS"] == {"sslmode": "require"}
