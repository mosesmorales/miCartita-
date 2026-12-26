#!/usr/bin/env bash
# Regenerates everything that comes from contracts/ and themes/. Run it after changing a
# route, a schema or a theme. CI runs it too, and fails if it leaves any difference.
set -euo pipefail
cd "$(dirname "$0")/.."

# 1. The routes of the API, as the backend declares them.
(cd backend && uv run manage.py export_openapi_schema \
  --api config.api.api --indent 2 --output ../contracts/openapi.json)
echo >> contracts/openapi.json

# 2. What the API needs at runtime. Vercel only deploys the files inside backend/.
copy=backend/contracts/files
rm -rf "$copy"
mkdir -p "$copy"
cp contracts/letter.schema.json "$copy/"
for theme in themes/*/v*/theme.json; do
  mkdir -p "$copy/$(dirname "$theme")"
  cp "$theme" "$copy/$theme"
done

# 3. TypeScript types for the web app.
(cd frontend && npm run --silent generate:types)
