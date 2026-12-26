"""Settings for miCartita. Everything that changes between environments comes from variables."""

import os
from pathlib import Path

import dj_database_url
from django.core.exceptions import ImproperlyConfigured

BASE_DIR = Path(__file__).resolve().parent.parent

# Vercel sets VERCEL=1 while it builds and while it serves. Anywhere else is a laptop or CI.
ON_VERCEL = os.environ.get("VERCEL") == "1"

DEBUG = not ON_VERCEL

SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "")
if not SECRET_KEY:
    if ON_VERCEL:
        raise ImproperlyConfigured("Set the DJANGO_SECRET_KEY environment variable in Vercel.")
    SECRET_KEY = "only-for-local-development-and-tests"

# Vercel only delivers the hosts assigned to this project, so any *.vercel.app that
# arrives is ours. Locally, Django already accepts localhost while DEBUG is on.
ALLOWED_HOSTS = [".vercel.app"] if ON_VERCEL else []

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "ninja",  # adds the export_openapi_schema command
    "apps.accounts",
    "apps.letters",
    "apps.photos",
    "apps.access",
]

MIDDLEWARE = [
    "config.middleware.api_headers",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

if "DATABASE_URL" in os.environ:
    DATABASES = {"default": dj_database_url.parse(os.environ["DATABASE_URL"])}
elif ON_VERCEL:
    # No silent fallback: a file database would vanish with every deployment. Pages that
    # need no data still answer, and the first query fails with a clear message.
    DATABASES = {}
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
        }
    }

# DATABASE_URL is the pooled address of Neon. Its pool hands each transaction whichever
# connection is free, and a cursor kept on the server would be lost along the way.
for database in DATABASES.values():
    database["DISABLE_SERVER_SIDE_CURSORS"] = True

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

AUTH_USER_MODEL = "accounts.User"
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": f"django.contrib.auth.password_validation.{name}"}
    for name in (
        "UserAttributeSimilarityValidator",
        "MinimumLengthValidator",
        "CommonPasswordValidator",
        "NumericPasswordValidator",
    )
]

LANGUAGE_CODE = "es-mx"
TIME_ZONE = "America/Mexico_City"
USE_I18N = True
USE_TZ = True

# With STATIC_ROOT set, Vercel runs collectstatic by itself and serves the files from its CDN.
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

# Vercel creates these variables when it connects the Blob store. On Vercel there is no
# fallback either: without them, uploading a photo fails with a clear message.
USE_VERCEL_BLOB = (
    ON_VERCEL or "BLOB_STORE_ID" in os.environ or "BLOB_READ_WRITE_TOKEN" in os.environ
)

# The site and its previews share one store, and the database of a preview starts as a copy of
# the real one. Each environment saves its photos in its own folder and only deletes from it,
# so deleting a copied letter in a preview never deletes the picture of the real letter.
PHOTOS_FOLDER = os.environ.get("VERCEL_ENV", "local")

STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    "photos": {"BACKEND": "apps.photos.storage.VercelBlobStorage"}
    if USE_VERCEL_BLOB
    else {
        "BACKEND": "django.core.files.storage.FileSystemStorage",
        "OPTIONS": {"location": BASE_DIR / "local-photos"},
    },
}

if ON_VERCEL:
    # Vercel ends TLS before Django. Without this header Django believes that every
    # request is plain HTTP and rejects the admin login as a CSRF failure.
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True

    # Replaces the handler of Vercel, which would write the whole message of every error.
    LOGGING = {
        "version": 1,
        "disable_existing_loggers": False,
        "formatters": {"private": {"()": "config.logs.PrivateFormatter"}},
        "handlers": {"stderr": {"class": "logging.StreamHandler", "formatter": "private"}},
        "root": {"handlers": ["stderr"], "level": "WARNING"},
    }
