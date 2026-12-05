import re
from datetime import date, datetime
from typing import Annotated, Any, Literal

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, StringConstraints, WithJsonSchema, field_serializer

Cent = Annotated[int, Field(ge=-(10**11), le=10**11)]  # ±1 miliardo di €: realistico e le somme nelle viste non vanno in overflow BIGINT


class RigaNuova(BaseModel):
    data: date
    descrizione: str
    tipo: str = ""
    importo_cent: Cent
    categoria: str | None = None  # vuota: la decidono le regole esercenti


class Esito(BaseModel):
    importazione_id: int
    nuove: int
    saltati: list[RigaNuova]


MESE_RE = r"\d{4}-(0[1-9]|1[0-2])"


def _mese(v):
    """'AAAA-MM' -> primo giorno del mese."""
    if not isinstance(v, str) or not re.fullmatch(MESE_RE, v):
        raise ValueError("atteso AAAA-MM")
    return datetime.strptime(v, "%Y-%m").date()


Mese = Annotated[date, BeforeValidator(_mese), WithJsonSchema({"type": "string", "pattern": f"^{MESE_RE}$"})]


class MovimentoOut(RigaNuova):
    model_config = ConfigDict(from_attributes=True)
    id: int


class MovimentiIn(BaseModel):
    movimenti: list[RigaNuova]
    forza: bool = False


class MovimentoPatch(BaseModel):
    data: date | None = None
    descrizione: str | None = None
    tipo: str | None = None
    importo_cent: Cent | None = None
    categoria: str | None = None


class ModificaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    movimento_id: int
    campo: str
    prima: str | None
    dopo: str | None
    quando: datetime


class ImportazioneOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    quando: datetime
    fonte: str
    file: str | None
    nuove: int
    saltate: int


class CategoriaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    nome: str
    gruppo: Literal["budget", "fuori_budget", "entrata"]


class GruppoIn(BaseModel):
    gruppo: Literal["budget", "fuori_budget", "entrata"]


class BudgetOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    categoria: str
    importo_cent: Cent
    dal_mese: date

    @field_serializer("dal_mese")
    def _ser(self, v: date) -> str:
        return v.strftime("%Y-%m")


class BudgetIn(BaseModel):
    categoria: str
    dal_mese: Mese | None = None
    importo_cent: Cent


class ObiettivoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    dal_mese: date
    risparmio_cent: Cent

    @field_serializer("dal_mese")
    def _ser(self, v: date) -> str:
        return v.strftime("%Y-%m")


class ObiettivoIn(BaseModel):
    dal_mese: Mese
    risparmio_cent: Cent


class Impostazioni(BaseModel):
    giorno_stipendio: int = Field(13, ge=1, le=31)
    soglia_arancio_pct: int = Field(10, ge=0, le=100)
    limite_pasti_fuori_settimana: int = Field(2, ge=0, le=14)
    categorie_osservate: list[str] = ["Giornali"]


class ImpostazioneLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    chiave: str
    prima: Any
    dopo: Any
    quando: datetime


class RegolaIn(BaseModel):
    pattern: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
    categoria: str
    priorita: int = Field(100, ge=0, le=10000)


class RegolaOut(RegolaIn):
    model_config = ConfigDict(from_attributes=True)
    id: int
