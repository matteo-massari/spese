import secrets
from datetime import datetime

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.auth import hash_token, solo_utente
from app.config import get_impostazioni
from app.db import Sessione
from app.models import TokenApi

router = APIRouter(prefix="/token", dependencies=[Depends(solo_utente)])


class StatoToken(BaseModel):
    creato_il: datetime | None
    da_env: bool  # nessun token creato dall'app: vale (se c'è) quello di .env


class NuovoToken(BaseModel):
    token: str
    creato_il: datetime


@router.get("")
def stato(s: Sessione) -> StatoToken:
    riga = s.get(TokenApi, 1)
    return StatoToken(creato_il=riga and riga.creato_il, da_env=riga is None and bool(get_impostazioni().api_token_hash))


@router.post("")
def crea(s: Sessione) -> NuovoToken:
    token = secrets.token_urlsafe(32)
    riga = s.merge(TokenApi(id=1, hash=hash_token(token), creato_il=datetime.now().astimezone()))
    s.flush()
    return NuovoToken(token=token, creato_il=riga.creato_il)
