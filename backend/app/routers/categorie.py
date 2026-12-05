from fastapi import APIRouter, Depends
from sqlalchemy import select

from app.auth import chi
from app.db import Sessione
from app.models import Categoria
from app.schemas import CategoriaOut, GruppoIn

router = APIRouter(prefix="/categorie", dependencies=[Depends(chi)])


@router.get("")
def elenco(s: Sessione) -> list[CategoriaOut]:
    return [CategoriaOut.model_validate(c) for c in s.scalars(select(Categoria).order_by(Categoria.nome))]


@router.put("/{nome}")
def imposta(nome: str, dati: GruppoIn, s: Sessione) -> CategoriaOut:
    return CategoriaOut.model_validate(s.merge(Categoria(nome=nome, gruppo=dati.gruppo)))
