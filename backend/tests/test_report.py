from datetime import date
from pathlib import Path

import pytest
from sqlalchemy import text
from sqlalchemy.exc import ProgrammingError

from app.db import engine_analytics
from app.models import Budget, Categoria, Movimento, Obiettivo
from app.tempo import oggi

BACKEND_DIR = Path(__file__).resolve().parent.parent


@pytest.fixture(autouse=True)
def dati(sessione):
    sessione.add_all(Categoria(nome=n, gruppo=g) for n, g in [
        ("Spesa", "budget"), ("Pasti fuori", "budget"), ("Stipendio", "entrata"), ("Da verificare", "fuori_budget")])
    sessione.flush()  # senza relationship SQLAlchemy non ordina gli insert per FK
    sessione.add_all([Budget(categoria="Spesa", dal_mese=date(2026, 11, 1), importo_cent=30000),
                      Obiettivo(dal_mese=date(2026, 11, 1), risparmio_cent=50000)])
    mov = [("2026-11-03", -28000, "Spesa"), ("2026-11-13", 200000, "Stipendio"), ("2026-11-20", -300, "Da verificare")]
    sessione.flush()
    sessione.add_all(Movimento(data=date.fromisoformat(d), descrizione=c, tipo="", importo_cent=i, categoria=c)
                     for d, i, c in mov)
    sessione.commit()


@pytest.fixture
def utente(client):
    client.post("/api/auth/login", json={"password": "pw"})
    client.app.dependency_overrides[oggi] = lambda: date(2026, 11, 15)
    return client


def test_report_mese(utente):
    r = utente.get("/api/report/mese/2026-11").json()
    assert r["righe"] == [{"categoria": "Spesa", "speso_cent": 28000, "budget_cent": 30000,
                           "resta_cent": 2000, "pct": pytest.approx(93.33, abs=0.01), "stato": "arancio"}]
    assert r["fuori"] == {"Da verificare": 300} and r["entrate"] == {"Stipendio": 200000}
    assert r["saldo_cent"] == 200000 - 28000 - 300
    assert (r["totale_speso_cent"], r["totale_budget_cent"], r["giorni_passati"], r["giorni"]) == (28000, 30000, 15, 30)


def test_stati(utente, sessione):
    sessione.add(Movimento(data=date(2026, 11, 4), descrizione="x", tipo="", importo_cent=-2000, categoria="Spesa"))
    sessione.commit()  # speso 300 = budget
    assert utente.get("/api/report/mese/2026-11").json()["righe"][0]["stato"] == "ok"
    sessione.add(Movimento(data=date(2026, 11, 5), descrizione="y", tipo="", importo_cent=-1, categoria="Spesa"))
    sessione.commit()
    assert utente.get("/api/report/mese/2026-11").json()["righe"][0]["stato"] == "rosso"
    utente.app.dependency_overrides[oggi] = lambda: date(2026, 12, 1)  # mese chiuso: ritmo 100
    sessione.query(Movimento).filter_by(descrizione="y").delete()
    sessione.commit()
    assert utente.get("/api/report/mese/2026-11").json()["righe"][0]["stato"] == "ok"


def test_verde(utente, sessione):
    sessione.query(Movimento).filter_by(categoria="Spesa").delete()
    sessione.add(Movimento(data=date(2026, 11, 4), descrizione="x", tipo="", importo_cent=-9000, categoria="Spesa"))
    sessione.commit()
    assert utente.get("/api/report/mese/2026-11").json()["righe"][0]["stato"] == "verde"


def test_budget_storico(utente):
    utente.app.dependency_overrides[oggi] = lambda: date(2026, 12, 15)
    assert utente.post("/api/budget", json={"categoria": "Spesa", "dal_mese": "2027-01", "importo_cent": 20000}).status_code == 200
    r = utente.get("/api/report/mese/2026-11").json()["righe"][0]
    assert r["budget_cent"] == 30000 and r["stato"] == "verde"


def test_andamento(utente):
    (riga,) = utente.get("/api/report/andamento").json()
    assert riga == {"mese": "2026-11", "entrate_cent": 200000, "uscite_cent": 28300,
                    "risparmio_cent": 200000 - 28300, "obiettivo_cent": 50000}


def test_report_protetto(client):
    assert client.get("/api/report/andamento").status_code == 401


def test_analytics_non_scrive():
    with engine_analytics.connect() as c, pytest.raises(ProgrammingError):
        c.execute(text("INSERT INTO app.movimenti (data, descrizione, tipo, importo_cent, categoria) "
                       "VALUES ('2026-11-01', 'x', '', 1, 'Spesa')"))


def test_mese_senza_movimenti(utente):
    utente.app.dependency_overrides[oggi] = lambda: date(2026, 12, 1)  # mese corrente reale >= 2026-12
    r = utente.get("/api/report/mese/2026-12").json()
    assert [(x["categoria"], x["speso_cent"], x["budget_cent"]) for x in r["righe"]] == [("Spesa", 0, 30000)]
    assert r["totale_budget_cent"] == 30000 and r["saldo_cent"] == 0


def test_budget_zero_con_spesa_e_rosso(utente, sessione):
    sessione.add(Budget(categoria="Pasti fuori", dal_mese=date(2026, 11, 1), importo_cent=0))
    sessione.add(Movimento(data=date(2026, 11, 6), descrizione="z", tipo="", importo_cent=-500, categoria="Pasti fuori"))
    sessione.commit()
    r = utente.get("/api/report/mese/2026-11").json()["righe"]
    assert {x["categoria"]: x["stato"] for x in r}["Pasti fuori"] == "rosso"


def test_categorie(utente):
    r = utente.get("/api/report/categorie?da=2026-11&a=2026-11").json()
    assert {(x["categoria"], x["gruppo"], x["totale_cent"]) for x in r} == {
        ("Spesa", "budget", -28000), ("Stipendio", "entrata", 200000), ("Da verificare", "fuori_budget", -300)}
    assert {x["mese"] for x in r} == {"2026-11"}
    assert utente.get("/api/report/categorie?da=2026-12&a=2026-11").status_code == 422


def test_settimana(utente, sessione):
    sessione.add_all(Movimento(data=date(2026, 12, 1), descrizione=f"p{i}", tipo="", importo_cent=-1000, categoria="Pasti fuori")
                     for i in range(2))
    sessione.commit()
    utente.app.dependency_overrides[oggi] = lambda: date(2026, 12, 3)
    r = utente.get("/api/report/settimana").json()
    assert (r["da"], r["a"]) == ("2026-11-30", "2026-12-06")
    assert r["categorie"] == [{"categoria": "Pasti fuori", "conteggio": 2, "totale_cent": -2000}]


def test_esporta_openapi(tmp_path):
    import json
    import subprocess
    import sys
    f = tmp_path / "o.json"
    subprocess.run([sys.executable, "-m", "scripts.esporta_openapi", str(f)], check=True, cwd=BACKEND_DIR)
    assert "/api/report/settimana" in json.loads(f.read_text())["paths"]
