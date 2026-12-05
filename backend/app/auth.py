import hashlib
import hmac
from typing import Literal

from fastapi import Depends, HTTPException, Request

from app.config import get_impostazioni
from app.db import Sessione
from app.models import TokenApi


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def chi(request: Request, s: Sessione) -> Literal["utente", "claude"]:
    intestazione = request.headers.get("authorization", "")
    if intestazione.lower().startswith("bearer "):
        # il token creato dalle Impostazioni sostituisce quello di .env
        riga = s.get(TokenApi, 1)
        atteso = riga.hash if riga else get_impostazioni().api_token_hash
        if atteso and hmac.compare_digest(hash_token(intestazione[7:]), atteso):
            return "claude"
    if request.session.get("ok"):
        return "utente"
    raise HTTPException(401, "Non autenticato")


def solo_utente(quale: Literal["utente", "claude"] = Depends(chi)) -> None:
    if quale != "utente":
        raise HTTPException(403, "Solo dall'app, con la password")
