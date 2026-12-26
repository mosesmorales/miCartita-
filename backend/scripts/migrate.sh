#!/usr/bin/env bash
# Vercel runs this while it builds the API, before the new version goes live. The version
# that is still serving keeps using the database, so every migration has to work with both.
set -euo pipefail

# Without these two, the backend would believe it runs on a laptop: with DEBUG on, and with the
# photos of the site and of its previews in the same folder.
if [ "${VERCEL:-}" != "1" ] || [ -z "${VERCEL_ENV:-}" ]; then
  echo "Turn on 'Enable access to System Environment Variables' in the Vercel project." >&2
  exit 1
fi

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

# The first administrator of the site, with the name and the password that its owner writes in
# Vercel. Once it exists nothing here touches it, so both variables can be deleted.
if [ "$VERCEL_ENV" = "production" ] && [ -n "${ADMIN_PASSWORD:-}" ]; then
  python manage.py shell --no-imports -c "
from os import environ
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError

User = get_user_model()
if User.objects.filter(is_superuser=True).exists():
    print('There is already an administrator: nothing to create.')
else:
    user = User(username=environ.get('ADMIN_USERNAME', ''), is_staff=True, is_superuser=True)
    try:
        validate_password(environ['ADMIN_PASSWORD'], user)
        user.set_password(environ['ADMIN_PASSWORD'])
        user.full_clean()
    except ValidationError as error:
        raise SystemExit('ADMIN_USERNAME or ADMIN_PASSWORD: ' + ' '.join(error.messages))
    user.save()
    print('The administrator is ready.')
"
fi
