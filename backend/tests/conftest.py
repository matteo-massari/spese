import hashlib
import os
from pathlib import Path

from werkzeug.security import generate_password_hash

# Prima di qualsiasi import di app.*: get_impostazioni è in cache.
_DB = "postgresql+psycopg://{}@127.0.0.1:5433/spese"
for k, v in {
    "SPESE_DB_URL": _DB.format("spese_app:app"),
    "SPESE_DB_ANALYTICS_URL": _DB.format("spese_analytics:analytics"),
    "SPESE_SECRET_KEY": "test-secret",
}.items():
    os.environ[k] = v
# valori di test sempre forzati: un URL esportato nella shell non deve far troncare un DB vero
os.environ["SPESE_PASSWORD_HASH"] = generate_password_hash("pw")
os.environ["SPESE_API_TOKEN_HASH"] = hashlib.sha256(b"tok").hexdigest()
os.environ["SPESE_COOKIE_SECURE"] = "0"

import pytest  # noqa: E402
from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import text  # noqa: E402
from sqlalchemy.engine import make_url  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app.db import engine_app  # noqa: E402
from app.main import crea_app  # noqa: E402
from app.models import Base  # noqa: E402

BACKEND = Path(__file__).resolve().parent.parent


@pytest.fixture(scope="session", autouse=True)
def _migra():
    # i test fanno TRUNCATE di tutte le tabelle: mai su un DB non locale
    host = make_url(os.environ["SPESE_DB_URL"]).host
    if host not in ("127.0.0.1", "localhost"):
        pytest.exit(f"test rifiutati: SPESE_DB_URL punta a {host!r}, non a un DB locale", returncode=2)
    cfg = Config(str(BACKEND / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND / "alembic"))
    command.upgrade(cfg, "head")


@pytest.fixture(autouse=True)
def _pulisci(_migra):
    tabelle = ", ".join(f'"{t.schema}"."{t.name}"' for t in Base.metadata.tables.values())
    with engine_app.begin() as c:
        c.execute(text(f"TRUNCATE {tabelle} RESTART IDENTITY CASCADE"))


@pytest.fixture
def client():
    return TestClient(crea_app())


@pytest.fixture
def sessione():
    with Session(engine_app) as s:
        yield s
