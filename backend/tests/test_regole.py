import pytest
from sqlalchemy import func, select

from app.models import Categoria, Movimento, Regola
from app.regole import REGOLE_INIZIALI, categoria_per, semina

TOK = {"Authorization": "Bearer tok"}


@pytest.fixture(autouse=True)
def categorie(sessione):
    sessione.add_all(Categoria(nome=n, gruppo=g) for n, g in [
        ("Spesa", "budget"), ("Auto", "budget"), ("Pasti fuori", "budget"), ("Da verificare", "fuori_budget")])
    sessione.commit()


def test_categoria_per_priorita():
    regole = [Regola(id=2, pattern="CONAD", categoria="Spesa", priorita=100),
              Regola(id=1, pattern="MILANO", categoria="Auto", priorita=200),
              Regola(id=3, pattern="POS", categoria="Pasti fuori", priorita=50)]
    assert categoria_per("pos conad milano", regole) == "Pasti fuori"
    assert categoria_per("CONAD MILANO", regole) == "Spesa"
    assert categoria_per("XYZ", regole) is None


def test_parole_intere():
    obi, coop = [Regola(id=1, pattern="OBI", categoria="Casa"), Regola(id=2, pattern="COOP", categoria="Spesa")]
    assert categoria_per("POS MOBILE STORE", [obi]) is None
    assert categoria_per("OBI MILANO", [obi]) == "Casa"
    assert categoria_per("COOPERATIVA X", [coop]) is None
    assert categoria_per("pos coop.", [coop]) == "Spesa"
    assert categoria_per("BAR CENTRALE MI", [Regola(id=3, pattern="BAR CENTRALE", categoria="Auto")]) == "Auto"


def _post(client, desc, **extra):
    r = client.post("/api/movimenti", headers=TOK, json={"movimenti": [
        {"data": "2026-11-03", "descrizione": desc, "importo_cent": -100, **extra}]})
    assert r.status_code == 200, r.text
    return client.get("/api/movimenti", headers=TOK).json()[0]["categoria"]


def test_movimento_senza_categoria(client, sessione):
    semina(sessione)
    sessione.commit()
    assert _post(client, "LIDL 123") == "Spesa"


def test_movimento_non_riconosciuto(client, sessione):
    semina(sessione)
    sessione.commit()
    assert _post(client, "XYZ") == "Da verificare"


def test_csv_categoria_vuota(client, sessione):
    semina(sessione)
    sessione.commit()
    csv = "Data;Descrizione;Tipo;Importo (EUR);Categoria\n03/11/2026;Q8 STAZIONE;POS;-40,00;\n"
    r = client.post("/api/importazioni", headers=TOK, files={"file": ("a.csv", csv)})
    assert r.status_code == 200, r.text
    assert client.get("/api/movimenti", headers=TOK).json()[0]["categoria"] == "Auto"


def test_crud_e_anteprima(client, sessione):
    sessione.add_all(Movimento(data="2026-11-03", descrizione=d, tipo="", importo_cent=-1, categoria="Spesa")
                     for d in ("CONAD A", "pos conad b", "LIDL", "CONADX", "MOBILE"))
    sessione.commit()
    r = client.post("/api/regole", headers=TOK, json={"pattern": "CONAD", "categoria": "Spesa"})
    assert r.status_code == 200 and r.json()["priorita"] == 100
    id = r.json()["id"]
    assert client.get("/api/regole/anteprima", headers=TOK, params={"pattern": "conad"}).json() == {"corrispondenze": 2}
    assert client.get("/api/regole/anteprima", headers=TOK, params={"pattern": "  "}).json() == {"corrispondenze": 0}
    assert client.get("/api/regole/anteprima", headers=TOK, params={"pattern": "%"}).json() == {"corrispondenze": 0}
    assert client.get("/api/regole/anteprima", headers=TOK, params={"pattern": "obi"}).json() == {"corrispondenze": 0}
    assert client.post("/api/regole", headers=TOK, json={"pattern": "  ", "categoria": "Spesa"}).status_code == 422
    assert client.post("/api/regole", headers=TOK, json={"pattern": "A", "categoria": "Spesa", "priorita": -1}).status_code == 422
    r = client.put(f"/api/regole/{id}", headers=TOK, json={"pattern": "LIDL", "categoria": "Spesa", "priorita": 5})
    assert r.json()["pattern"] == "LIDL" and r.json()["priorita"] == 5
    assert [x["pattern"] for x in client.get("/api/regole", headers=TOK).json()] == ["LIDL"]
    assert client.post("/api/regole", headers=TOK, json={"pattern": "X", "categoria": "Boh"}).status_code == 422
    assert client.delete(f"/api/regole/{id}", headers=TOK).status_code == 204
    assert client.delete(f"/api/regole/{id}", headers=TOK).status_code == 404


def test_semina_idempotente(sessione):
    sessione.add_all([Categoria(nome=n, gruppo="budget") for n in {c for _, c in REGOLE_INIZIALI}
                      if sessione.get(Categoria, n) is None])
    sessione.flush()
    n = semina(sessione)
    assert n == len(REGOLE_INIZIALI)
    assert semina(sessione) == 0
    assert sessione.scalar(select(func.count()).select_from(Regola)) == len(REGOLE_INIZIALI)
