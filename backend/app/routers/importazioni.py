from fastapi import APIRouter, Depends, HTTPException, UploadFile
from sqlalchemy import select

from app.auth import chi
from app.csv_banca import leggi_csv
from app.db import Sessione
from app.models import Importazione
from app.routers.movimenti import inserisci_o_422
from app.schemas import Esito, ImportazioneOut

router = APIRouter(prefix="/importazioni", dependencies=[Depends(chi)])


@router.post("")
async def carica(file: UploadFile, s: Sessione) -> Esito:
    try:
        righe = leggi_csv((await file.read()).decode("utf-8-sig"))
    except (ValueError, UnicodeDecodeError, OverflowError, AttributeError) as e:  # il parser ereditato lascia passare "inf" o colonne extra
        raise HTTPException(422, str(e))
    return inserisci_o_422(s, righe, "csv", file.filename)


@router.get("")
def elenco(s: Sessione) -> list[ImportazioneOut]:
    return [ImportazioneOut.model_validate(i) for i in s.scalars(select(Importazione).order_by(Importazione.id.desc()))]
