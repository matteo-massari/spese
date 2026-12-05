from datetime import date

import pytest

from app.models import Budget, Categoria, Movimento
from app.tempo import oggi


@pytest.fixture
def utente(client):
    client.post("/api/auth/login", json={"password": "pw"})
    return client


@pytest.fixture
def cat(sessione):
    sessione.add_all([Categoria(nome="Spesa", gruppo="budget"), Categoria(nome="Giornali", gruppo="budget")])
    sessione.commit()


DEFAULT = {"giorno_stipendio": 13, "soglia_arancio_pct": 10, "limite_pasti_fuori_settimana": 2,
           "categorie_osservate": ["Giornali"]}


def test_default(utente):
    assert utente.get("/api/impostazioni").json() == DEFAULT


def test_put_parziale_e_storico(utente, cat):
    r = utente.put("/api/impostazioni", json={"soglia_arancio_pct": 25})
    assert r.status_code == 200 and r.json() == {**DEFAULT, "soglia_arancio_pct": 25}
    assert utente.get("/api/impostazioni").json() == {**DEFAULT, "soglia_arancio_pct": 25}
    storico = utente.get("/api/impostazioni/storico").json()
    assert [(x["chiave"], x["prima"], x["dopo"]) for x in storico] == [("soglia_arancio_pct", None, 25)]
    utente.put("/api/impostazioni", json={"soglia_arancio_pct": 30})
    assert utente.get("/api/impostazioni/storico").json()[0]["prima"] == 25


def test_validazione(utente, cat):
    assert utente.put("/api/impostazioni", json={"giorno_stipendio": 40}).status_code == 422
    assert utente.put("/api/impostazioni", json={"categorie_osservate": ["Inventata"]}).status_code == 422
    assert utente.put("/api/impostazioni", json={"categorie_osservate": ["Giornali"]}).status_code == 200


@pytest.mark.parametrize("soglia,stato", [(10, "arancio"), (25, "verde")])
def test_report_usa_soglia(utente, sessione, cat, soglia, stato):
    sessione.add_all([Budget(categoria="Spesa", dal_mese=date(2026, 11, 1), importo_cent=30000),
                      Movimento(data=date(2026, 11, 4), descrizione="x", tipo="", importo_cent=-14000, categoria="Spesa")])
    sessione.commit()
    utente.app.dependency_overrides[oggi] = lambda: date(2026, 11, 10)
    utente.put("/api/impostazioni", json={"soglia_arancio_pct": soglia})
    assert utente.get("/api/report/mese/2026-11").json()["righe"][0]["stato"] == stato


def test_senza_credenziali(client):
    assert client.get("/api/impostazioni").status_code == 401
    assert client.put("/api/impostazioni", json={}).status_code == 401
    assert client.get("/api/impostazioni/storico").status_code == 401
