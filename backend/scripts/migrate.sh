#!/usr/bin/env bash
# Vercel runs this while it builds the API, before the new version goes live. The version
# that is still serving keeps using the database, so every migration has to work with both.
set -euo pipefail

if [ -z "${DATABASE_URL:-}" ]; then
  echo "There is no DATABASE_URL yet: no migrations to run."
  exit 0
fi

# DATABASE_URL goes through the connection pool of Neon, which is not meant for migrations.
: "${DATABASE_URL_UNPOOLED:?Set the direct address of the database to run the migrations.}"
export DATABASE_URL="$DATABASE_URL_UNPOOLED"
python manage.py migrate --no-input

# Each preview has its own copy of the database. The end-to-end tests sign in to it with this
# user, which never exists in production.
if [ "${VERCEL_ENV:-}" = "preview" ] && [ -n "${E2E_ADMIN_PASSWORD:-}" ]; then
  python manage.py shell --no-imports -c "
from os import environ
from django.contrib.auth import get_user_model

user, _ = get_user_model().objects.get_or_create(username=environ['E2E_ADMIN_USERNAME'])
user.is_staff = user.is_superuser = True
user.set_password(environ['E2E_ADMIN_PASSWORD'])
user.save()
"
  echo "The user of the end-to-end tests is ready."
fi
