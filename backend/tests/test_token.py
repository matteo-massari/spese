import hashlib

from fastapi.testclient import TestClient
from sqlalchemy import select

from app.main import crea_app
from app.models import TokenApi


def _bearer(t):
    return {"Authorization": f"Bearer {t}"}


def _vale(token):
    """Prova il token con un client senza login: con la sessione un Bearer sbagliato ripiega su "utente"."""
    return TestClient(crea_app()).get("/api/auth/me", headers=_bearer(token)).status_code == 200


def _login(client):
    assert client.post("/api/auth/login", json={"password": "pw"}).status_code == 204


def test_stato_iniziale_da_env(client):
    _login(client)
    assert client.get("/api/token").json() == {"creato_il": None, "da_env": True}


def test_nuovo_token_sostituisce_il_vecchio(client, sessione):
    _login(client)
    r = client.post("/api/token")
    assert r.status_code == 200
    nuovo = r.json()["token"]
    assert len(nuovo) >= 40
    assert _vale(nuovo)
    assert not _vale("tok")  # quello di .env non vale più

    secondo = client.post("/api/token").json()["token"]
    assert not _vale(nuovo)
    assert _vale(secondo)

    righe = sessione.scalars(select(TokenApi)).all()
    assert [r.hash for r in righe] == [hashlib.sha256(secondo.encode()).hexdigest()]  # solo l'hash, una riga
    stato = client.get("/api/token").json()
    assert stato["da_env"] is False and stato["creato_il"]
    assert "hash" not in stato and "token" not in stato


def test_il_bearer_non_puo_ricrearsi(client):
    assert client.post("/api/token", headers=_bearer("tok")).status_code == 403
    assert client.get("/api/token", headers=_bearer("tok")).status_code == 403


def test_senza_credenziali(client):
    assert client.post("/api/token").status_code == 401
