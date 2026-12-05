from datetime import date

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import crea_app
from app.models import Categoria
from app.tempo import oggi

CSV = """﻿Data;Descrizione;Tipo;Importo (EUR);Categoria
01/01/2027;CONAD;POS;-1.250,50;Spesa
01/01/2027;CONAD;POS;-1.250,50;Spesa
13/01/2027;ACME SRL;Stipendio;2000,00;Stipendio
14/01/2027;BAR;POS;-3,00;
"""
RIGA = {"data": "2026-11-03", "descrizione": "CONAD", "importo_cent": -1000, "categoria": "Spesa"}
TOK = {"Authorization": "Bearer tok"}


@pytest.fixture(autouse=True)
def categorie(sessione):
    sessione.add_all(Categoria(nome=n, gruppo=g) for n, g in [
        ("Spesa", "budget"), ("Pasti fuori", "budget"), ("Stipendio", "entrata"), ("Da verificare", "fuori_budget")])
    sessione.commit()


@pytest.fixture
def utente(client):
    assert client.post("/api/auth/login", json={"password": "pw"}).status_code == 204
    return client


@pytest.fixture
def dicembre(client):
    client.app.dependency_overrides[oggi] = lambda: date(2026, 12, 15)


def test_post_movimenti_claude(client):
    r = client.post("/api/movimenti", json={"movimenti": [RIGA]}, headers=TOK)
    assert r.json()["nuove"] == 1
    assert client.get("/api/importazioni", headers=TOK).json()[0]["fonte"] == "api_claude"


def test_post_movimenti_utente(utente):
    utente.post("/api/movimenti", json={"movimenti": [RIGA]})
    assert utente.get("/api/importazioni").json()[0]["fonte"] == "manuale"


def test_categoria_sconosciuta(client):
    r = client.post("/api/movimenti", json={"movimenti": [{**RIGA, "categoria": "Boh"}]}, headers=TOK)
    assert r.status_code == 422 and r.json()["detail"] == {"categorie_sconosciute": ["Boh"]}


def test_upload_csv(client):
    def carica(t):
        return client.post("/api/importazioni", files={"file": ("m.csv", t.encode())}, headers=TOK)
    assert carica(CSV).json()["nuove"] == 4
    assert carica(CSV).json()["nuove"] == 0


def test_upload_csv_riga_con_colonna_extra_422(client):
    r = client.post("/api/importazioni", files={"file": ("m.csv", (CSV + "01/01/2027;X;POS;-1,00;Spesa;extra\n").encode())}, headers=TOK)
    assert r.status_code == 422


def test_upload_csv_categoria_sconosciuta(client):
    r = client.post("/api/importazioni", files={"file": ("m.csv", CSV.replace(";Spesa", ";Boh").encode())}, headers=TOK)
    assert r.status_code == 422 and r.json()["detail"] == {"categorie_sconosciute": ["Boh"]}


def test_patch_categoria_e_modifiche(client):
    client.post("/api/movimenti", json={"movimenti": [RIGA]}, headers=TOK)
    id = client.get("/api/movimenti", headers=TOK).json()[0]["id"]
    assert client.patch(f"/api/movimenti/{id}", json={"categoria": "Pasti fuori"}, headers=TOK).json()["categoria"] == "Pasti fuori"
    m = client.get(f"/api/movimenti/{id}/modifiche", headers=TOK).json()
    assert ("categoria", "Spesa", "Pasti fuori") in [(x["campo"], x["prima"], x["dopo"]) for x in m]
    assert client.patch("/api/movimenti/999", json={}, headers=TOK).status_code == 404


def test_delete(client):
    client.post("/api/movimenti", json={"movimenti": [RIGA]}, headers=TOK)
    id = client.get("/api/movimenti", headers=TOK).json()[0]["id"]
    assert client.delete(f"/api/movimenti/{id}", headers=TOK).status_code == 204
    assert client.get("/api/movimenti", headers=TOK).json() == []


def test_mesi_e_filtri(client):
    client.post("/api/movimenti", json={"movimenti": [RIGA, {**RIGA, "data": "2026-12-01", "descrizione": "X"}]}, headers=TOK)
    assert client.get("/api/mesi", headers=TOK).json() == ["2026-12", "2026-11"]
    assert len(client.get("/api/movimenti?mese=2026-11&categoria=Spesa", headers=TOK).json()) == 1
    assert client.get("/api/movimenti?mese=boh", headers=TOK).status_code == 422


def test_categorie(client):
    assert client.put("/api/categorie/Spesa", json={"gruppo": "fuori_budget"}, headers=TOK).json()["gruppo"] == "fuori_budget"
    assert {c["nome"] for c in client.get("/api/categorie", headers=TOK).json()} >= {"Spesa", "Stipendio"}
    assert client.put("/api/categorie/Nuova", json={"gruppo": "budget"}, headers=TOK).status_code == 200
    assert {"nome": "Nuova", "gruppo": "budget"} in client.get("/api/categorie", headers=TOK).json()


def test_importo_oltre_bigint_422(client):
    r = client.post("/api/movimenti", json={"movimenti": [{**RIGA, "importo_cent": 10**11 + 1}]}, headers=TOK)
    assert r.status_code == 422


def test_senza_auth_401(client):
    assert all(client.get(f"/api/{p}").status_code == 401 for p in ("mesi", "movimenti", "importazioni", "categorie", "budget", "obiettivi"))


def test_budget_passato_422(client, dicembre):
    r = client.post("/api/budget", json={"categoria": "Spesa", "dal_mese": "2026-11", "importo_cent": 1}, headers=TOK)
    assert r.status_code == 422


def test_budget_in_vigore(client, dicembre):
    for mese, c in (("2026-12", 30000), ("2027-01", 25000)):
        assert client.post("/api/budget", json={"categoria": "Spesa", "dal_mese": mese, "importo_cent": c}, headers=TOK).status_code == 200
    # il caso del brief: 300 € da 2026-11 si inserisce con "oggi" a novembre
    client.app.dependency_overrides[oggi] = lambda: date(2026, 11, 10)
    client.post("/api/budget", json={"categoria": "Spesa", "dal_mese": "2026-11", "importo_cent": 30000}, headers=TOK)
    assert client.get("/api/budget?mese=2026-12", headers=TOK).json()[0]["importo_cent"] == 30000
    assert client.get("/api/budget?mese=2026-12", headers=TOK).json()[0]["dal_mese"] == "2026-12"
    assert client.get("/api/budget?mese=2027-02", headers=TOK).json()[0]["importo_cent"] == 25000
    assert [b["dal_mese"] for b in client.get("/api/budget/Spesa/storico", headers=TOK).json()] == ["2027-01", "2026-12", "2026-11"]


def test_obiettivi(client, dicembre):
    assert client.post("/api/obiettivi", json={"dal_mese": "2026-11", "risparmio_cent": 1}, headers=TOK).status_code == 422
    client.post("/api/obiettivi", json={"dal_mese": "2026-12", "risparmio_cent": 50000}, headers=TOK)
    assert client.get("/api/obiettivi", headers=TOK).json()[0]["risparmio_cent"] == 50000
    assert client.get("/api/obiettivi", headers=TOK).json()[0]["dal_mese"] == "2026-12"


@pytest.mark.parametrize("importo", ["1e999999999", "inf"])
def test_upload_csv_importo_mostruoso_422(client, importo):
    t = CSV.replace("-3,00", importo)
    assert client.post("/api/importazioni", files={"file": ("m.csv", t.encode())}, headers=TOK).status_code == 422


def test_upload_csv_campo_enorme_422(client):
    t = CSV + "01/01/2027;" + "x" * 200_000 + ";POS;-1,00;Spesa\n"
    assert client.post("/api/importazioni", files={"file": ("m.csv", t.encode())}, headers=TOK).status_code == 422


def test_errore_al_commit_non_risponde_successo(monkeypatch):
    def commit_rotto(self):
        raise RuntimeError("commit fallito")

    monkeypatch.setattr(Session, "commit", commit_rotto)
    c = TestClient(crea_app(), raise_server_exceptions=False)
    assert c.put("/api/categorie/Nuova", json={"gruppo": "budget"}, headers=TOK).status_code == 500


def test_budget_dal_mese_predefinito_e_mese_corrente(client, dicembre):
    r = client.post("/api/budget", json={"categoria": "Spesa", "importo_cent": 100}, headers=TOK)
    assert r.status_code == 200 and r.json()["dal_mese"] == "2026-12"


@pytest.mark.parametrize("mese", ["2026-1", "2026-13", "2026-00", "2026-12\n"])
def test_mese_malformato_422(client, mese):
    assert client.get("/api/budget", params={"mese": mese}, headers=TOK).status_code == 422


def test_ogni_rotta_api_richiede_auth(client):
    # FastAPI >=0.121 non espone più le rotte incluse in app.routes: si percorre lo schema OpenAPI
    liberi = {"/api/salute", "/api/auth/login", "/api/auth/logout"}
    n = 0
    for path, metodi in client.app.openapi()["paths"].items():
        if path in liberi:
            continue
        for metodo in metodi:
            url = path.replace("{id}", "1").replace("{mese}", "2026-11").replace("{categoria}", "Spesa").replace("{nome}", "Spesa")
            assert client.request(metodo, url).status_code == 401, (metodo, path)
            n += 1
    assert n >= 14
