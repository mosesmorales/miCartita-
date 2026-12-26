"""How the settings behave on Vercel. Each case needs a clean process: settings load only once."""

import json
import subprocess
import sys

from django.conf import settings

SHOW = """
import json, config.settings as s
print(json.dumps({"debug": s.DEBUG, "hosts": s.ALLOWED_HOSTS, "databases": s.DATABASES}))
"""


def load_settings(**env):
    return subprocess.run(
        [sys.executable, "-c", SHOW], cwd=settings.BASE_DIR, env=env, capture_output=True, text=True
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
