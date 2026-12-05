from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import distinct_on

from app.auth import chi
from app.db import Sessione
from app.models import Budget, Categoria
from app.schemas import BudgetIn, BudgetOut, Mese
from app.tempo import oggi

router = APIRouter(prefix="/budget", dependencies=[Depends(chi)])


@router.get("")
def in_vigore(s: Sessione, mese: Annotated[Mese | None, Query()] = None,
              adesso: date = Depends(oggi)) -> list[BudgetOut]:
    mese = mese or adesso.replace(day=1)
    q = (select(Budget).ext(distinct_on(Budget.categoria)).where(Budget.dal_mese <= mese)
         .order_by(Budget.categoria, Budget.dal_mese.desc()))
    return [BudgetOut.model_validate(b) for b in s.scalars(q)]


@router.post("")
def imposta(dati: BudgetIn, s: Sessione, adesso: date = Depends(oggi)) -> BudgetOut:
    dal_mese = dati.dal_mese or adesso.replace(day=1)
    if dal_mese < adesso.replace(day=1):
        raise HTTPException(422, "Il passato non si riscrive")
    if s.get(Categoria, dati.categoria) is None:
        raise HTTPException(422, {"categorie_sconosciute": [dati.categoria]})
    return BudgetOut.model_validate(s.merge(Budget(categoria=dati.categoria, dal_mese=dal_mese, importo_cent=dati.importo_cent)))


@router.get("/{categoria}/storico")
def storico(categoria: str, s: Sessione) -> list[BudgetOut]:
    q = select(Budget).where(Budget.categoria == categoria).order_by(Budget.dal_mese.desc())
    return [BudgetOut.model_validate(b) for b in s.scalars(q)]
