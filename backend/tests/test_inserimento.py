from datetime import date

import pytest
from sqlalchemy import func, select

from app.inserimento import CategorieSconosciute, inserisci
from app.models import Categoria, Importazione, Movimento
from app.schemas import RigaNuova

RIGA = RigaNuova(data=date(2026, 11, 3), descrizione="CONAD", importo_cent=-125050, categoria="Spesa")


@pytest.fixture
def con_db(sessione):
    sessione.add(Categoria(nome="Spesa", gruppo="budget"))
    sessione.add(Movimento(data=RIGA.data, descrizione="CONAD", tipo="", importo_cent=-125050, categoria="Spesa"))
    sessione.commit()
    return sessione


def test_doppioni_per_occorrenze(con_db):
    e = inserisci(con_db, [RIGA, RIGA], "csv")
    assert e.nuove == 1 and len(e.saltati) == 1


def test_forza_inserisce_doppioni(con_db):
    e = inserisci(con_db, [RIGA, RIGA], "csv", forza=True)
    assert e.nuove == 2 and e.saltati == []


def test_categoria_sconosciuta_non_scrive_nulla(con_db):
    r = RigaNuova(data=date(2026, 11, 4), descrizione="X", importo_cent=-1, categoria="Inventata")
    with pytest.raises(CategorieSconosciute) as ex:
        inserisci(con_db, [r], "csv")
    assert ex.value.nomi == ["Inventata"]
    con_db.commit()
    assert con_db.scalar(select(func.count()).select_from(Movimento)) == 1
    assert con_db.scalar(select(func.count()).select_from(Importazione)) == 0


def test_registro_importazione(con_db):
    e = inserisci(con_db, [RIGA, RIGA], "api_claude", file="x.csv")
    con_db.commit()
    imp = con_db.get(Importazione, e.importazione_id)
    assert (imp.fonte, imp.file, imp.nuove, imp.saltate) == ("api_claude", "x.csv", 1, 1)
    assert con_db.scalar(select(func.count()).select_from(Movimento).where(Movimento.importazione_id == imp.id)) == 1
