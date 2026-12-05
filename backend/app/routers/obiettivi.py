from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select

from app.auth import chi
from app.db import Sessione
from app.models import Obiettivo
from app.schemas import ObiettivoIn, ObiettivoOut
from app.tempo import oggi

router = APIRouter(prefix="/obiettivi", dependencies=[Depends(chi)])


@router.get("")
def elenco(s: Sessione) -> list[ObiettivoOut]:
    return [ObiettivoOut.model_validate(o) for o in s.scalars(select(Obiettivo).order_by(Obiettivo.dal_mese.desc()))]


@router.post("")
def imposta(dati: ObiettivoIn, s: Sessione, adesso: date = Depends(oggi)) -> ObiettivoOut:
    if dati.dal_mese < adesso.replace(day=1):
        raise HTTPException(422, "Il passato non si riscrive")
    return ObiettivoOut.model_validate(s.merge(Obiettivo(**dati.model_dump())))
