import hashlib
import hmac
from typing import Literal

from fastapi import HTTPException, Request

from app.config import get_impostazioni


def chi(request: Request) -> Literal["utente", "claude"]:
    intestazione = request.headers.get("authorization", "")
    if intestazione.lower().startswith("bearer "):
        h = hashlib.sha256(intestazione[7:].encode()).hexdigest()
        if hmac.compare_digest(h, get_impostazioni().api_token_hash):
            return "claude"
    if request.session.get("ok"):
        return "utente"
    raise HTTPException(401, "Non autenticato")
