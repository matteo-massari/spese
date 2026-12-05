from datetime import date

import pytest
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.models import Categoria, Movimento, MovimentoModifica


def test_salute(client):
    assert client.get("/api/salute").json() == "ok"


def test_trigger_registra_modifica_e_cancellazione(sessione):
    sessione.add(Categoria(nome="Spesa", gruppo="budget"))
    m = Movimento(data=date(2026, 11, 3), descrizione="CONAD", tipo="POS", importo_cent=-1250, categoria="Spesa")
    sessione.add(m); sessione.commit()
    m.importo_cent = -1300; sessione.commit()
    sessione.delete(m); sessione.commit()
    log = sessione.scalars(select(MovimentoModifica).order_by(MovimentoModifica.id)).all()
    assert [(l.campo, l.prima, l.dopo) for l in log][:1] == [("importo_cent", "-1250", "-1300")]
    assert log[-1].campo == "*cancellato*"


def test_gruppo_non_valido_rifiutato(sessione):
    sessione.add(Categoria(nome="X", gruppo="boh"))
    with pytest.raises(IntegrityError): sessione.commit()
