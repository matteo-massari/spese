from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import extract, func, select
from sqlalchemy.orm import Session

from app.auth import chi
from app.db import Sessione
from app.inserimento import CategorieSconosciute, inserisci
from app.models import Categoria, Movimento, MovimentoModifica
from app.schemas import Esito, Mese, ModificaOut, MovimentiIn, MovimentoOut, MovimentoPatch, RigaNuova

router = APIRouter()


def inserisci_o_422(s: Session, righe: list[RigaNuova], fonte: str, file: str | None = None, forza: bool = False) -> Esito:
    try:
        return inserisci(s, righe, fonte, file, forza)
    except CategorieSconosciute as e:
        raise HTTPException(422, {"categorie_sconosciute": e.nomi})


def _movimento(s: Session, id: int) -> Movimento:
    m = s.get(Movimento, id)
    if m is None:
        raise HTTPException(404, "Movimento non trovato")
    return m


@router.get("/mesi", dependencies=[Depends(chi)])
def mesi(s: Sessione) -> list[str]:
    ym = func.to_char(Movimento.data, "YYYY-MM")
    return list(s.scalars(select(ym).distinct().order_by(ym.desc())))


@router.get("/movimenti", dependencies=[Depends(chi)])
def elenco(s: Sessione, mese: Annotated[Mese | None, Query()] = None, categoria: str | None = None) -> list[MovimentoOut]:
    q = select(Movimento).order_by(Movimento.data.desc(), Movimento.id.desc())
    if mese:
        q = q.where(extract("year", Movimento.data) == mese.year, extract("month", Movimento.data) == mese.month)
    if categoria:
        q = q.where(Movimento.categoria == categoria)
    return [MovimentoOut.model_validate(m) for m in s.scalars(q)]


@router.post("/movimenti")
def crea(dati: MovimentiIn, s: Sessione, quale: Literal["utente", "claude"] = Depends(chi)) -> Esito:
    return inserisci_o_422(s, dati.movimenti, "api_claude" if quale == "claude" else "manuale", forza=dati.forza)


@router.patch("/movimenti/{id}", dependencies=[Depends(chi)])
def modifica(id: int, dati: MovimentoPatch, s: Sessione) -> MovimentoOut:
    m = _movimento(s, id)
    campi = dati.model_dump(exclude_none=True)
    if "categoria" in campi and s.get(Categoria, campi["categoria"]) is None:
        raise HTTPException(422, {"categorie_sconosciute": [campi["categoria"]]})
    for k, v in campi.items():
        setattr(m, k, v)
    s.flush()
    return MovimentoOut.model_validate(m)


@router.delete("/movimenti/{id}", status_code=204, dependencies=[Depends(chi)])
def elimina(id: int, s: Sessione) -> Response:
    s.delete(_movimento(s, id))
    return Response(status_code=204)


@router.get("/movimenti/{id}/modifiche", dependencies=[Depends(chi)])
def modifiche(id: int, s: Sessione) -> list[ModificaOut]:
    q = select(MovimentoModifica).where(MovimentoModifica.movimento_id == id).order_by(MovimentoModifica.id)
    return [ModificaOut.model_validate(m) for m in s.scalars(q)]
