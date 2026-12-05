from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select

from app.auth import chi
from app.db import Sessione
from app.regole import corrisponde
from app.models import Categoria, Movimento, Regola
from app.schemas import RegolaIn, RegolaOut

router = APIRouter(prefix="/regole", dependencies=[Depends(chi)])


def _controlla(s: Sessione, dati: RegolaIn) -> None:
    if s.get(Categoria, dati.categoria) is None:
        raise HTTPException(422, {"categorie_sconosciute": [dati.categoria]})


def _regola(s: Sessione, id: int) -> Regola:
    r = s.get(Regola, id)
    if r is None:
        raise HTTPException(404, "Regola non trovata")
    return r


@router.get("")
def elenco(s: Sessione) -> list[RegolaOut]:
    return [RegolaOut.model_validate(r) for r in s.scalars(select(Regola).order_by(Regola.priorita, Regola.id))]


@router.get("/anteprima")
def anteprima(pattern: str, s: Sessione) -> dict[str, int]:
    if not pattern.strip():
        return {"corrispondenze": 0}
    # stessa funzione di inserisci: l'anteprima coincide con la realtà
    return {"corrispondenze": sum(corrisponde(pattern.strip(), d) for d in s.scalars(select(Movimento.descrizione)))}


@router.post("")
def crea(dati: RegolaIn, s: Sessione) -> RegolaOut:
    _controlla(s, dati)
    r = Regola(**dati.model_dump())
    s.add(r)
    s.flush()
    return RegolaOut.model_validate(r)


@router.put("/{id}")
def aggiorna(id: int, dati: RegolaIn, s: Sessione) -> RegolaOut:
    r = _regola(s, id)
    _controlla(s, dati)
    for k, v in dati.model_dump().items():
        setattr(r, k, v)
    s.flush()
    return RegolaOut.model_validate(r)


@router.delete("/{id}", status_code=204)
def elimina(id: int, s: Sessione) -> Response:
    s.delete(_regola(s, id))
    return Response(status_code=204)
