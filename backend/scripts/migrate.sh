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
DATABASE_URL="$DATABASE_URL_UNPOOLED" python manage.py migrate --no-input
