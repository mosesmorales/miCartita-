"""The API root. Each app adds its own router here with api.add_router()."""

from typing import Literal

from django.conf import settings
from ninja import NinjaAPI, Schema

import contracts

api = NinjaAPI(
    title="miCartita",
    version="1.0.0",
    # The interactive docs are for local work. The published copy is contracts/openapi.json.
    openapi_url="/openapi.json" if settings.DEBUG else None,
)


class Health(Schema):
    status: Literal["ok"]
    themes: int


@api.get("/health", response=Health, tags=["health"], operation_id="getHealth")
def health(request):
    """Answers without a database. The theme count shows that the shared files were deployed."""
    return {"status": "ok", "themes": len(contracts.themes())}
