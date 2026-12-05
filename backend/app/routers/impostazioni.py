from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import chi
from app.db import Sessione
from app.models import Categoria, Impostazione, ImpostazioneLog
from app.schemas import ImpostazioneLogOut, Impostazioni

router = APIRouter(prefix="/impostazioni", dependencies=[Depends(chi)])


def leggi_impostazioni(s: Session) -> Impostazioni:
    return Impostazioni(**dict(s.execute(select(Impostazione.chiave, Impostazione.valore)).all()))


@router.get("")
def leggi(s: Sessione) -> Impostazioni:
    return leggi_impostazioni(s)


@router.put("")
def aggiorna(dati: Impostazioni, s: Sessione) -> Impostazioni:
    nuovi = dati.model_dump(exclude_unset=True)
    esistenti = set(s.scalars(select(Categoria.nome)))
    if ignote := set(nuovi.get("categorie_osservate", [])) - esistenti:
        raise HTTPException(422, f"Categorie inesistenti: {sorted(ignote)}")
    for chiave, valore in nuovi.items():
        s.merge(Impostazione(chiave=chiave, valore=valore))
    s.flush()
    return leggi_impostazioni(s)


@router.get("/storico")
def storico(s: Sessione) -> list[ImpostazioneLogOut]:
    righe = s.scalars(select(ImpostazioneLog).order_by(ImpostazioneLog.id.desc()))
    return [ImpostazioneLogOut.model_validate(r) for r in righe]
