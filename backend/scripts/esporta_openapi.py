"""Scrive lo schema OpenAPI in un file, senza server né DB: python -m scripts.esporta_openapi <file>"""
import json
import os
import sys

# gli engine non si connettono alla creazione; servono solo valori qualsiasi
for k in ("SPESE_DB_URL", "SPESE_DB_ANALYTICS_URL"):
    os.environ.setdefault(k, "postgresql+psycopg://x:x@127.0.0.1:5433/x")
for k in ("SPESE_PASSWORD_HASH", "SPESE_API_TOKEN_HASH", "SPESE_SECRET_KEY"):
    os.environ.setdefault(k, "x")

from app.main import crea_app  # noqa: E402

with open(sys.argv[1], "w") as f:
    json.dump(crea_app().openapi(), f, indent=2)
