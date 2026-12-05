from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel
from werkzeug.security import check_password_hash

from app.auth import chi
from app.config import get_impostazioni

router = APIRouter(prefix="/auth")


class Login(BaseModel):
    password: str


@router.post("/login", status_code=204)
def login(dati: Login, request: Request) -> Response:
    if not check_password_hash(get_impostazioni().password_hash, dati.password):
        raise HTTPException(401, "Password errata")
    request.session.clear()  # evita la session fixation
    request.session["ok"] = True
    return Response(status_code=204)


@router.post("/logout", status_code=204)
def logout(request: Request) -> Response:
    request.session.clear()
    return Response(status_code=204)


@router.get("/me")
def me(quale: Literal["utente", "claude"] = Depends(chi)) -> dict:
    return {"chi": quale}
