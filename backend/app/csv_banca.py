"""Parsing del CSV della banca."""
import csv
import io
from datetime import date, datetime
from decimal import Decimal, InvalidOperation

from app.schemas import RigaNuova

COLONNE = ["Data", "Descrizione", "Tipo", "Importo (EUR)", "Categoria"]


def euro_in_cent(testo):
    """'-1.250,50' -> -125050. Formato banca: virgola decimale, punto per le migliaia."""
    try:
        valore = Decimal(testo.strip().replace(".", "").replace(",", ".")) * 100
    except (InvalidOperation, ArithmeticError):
        raise ValueError(f"importo non valido: {testo!r}")
    if not valore.is_finite():
        raise ValueError(f"importo non valido: {testo!r}")
    if valore != valore.to_integral_value():
        raise ValueError(f"importo con più di due decimali: {testo!r}")
    return int(valore)


def data_iso(testo) -> date:
    return datetime.strptime(testo.strip(), "%d/%m/%Y").date()


def _righe(lettore):
    n = 1
    while True:
        n += 1
        try:
            r = next(lettore)
        except StopIteration:
            return
        except csv.Error as e:
            raise ValueError(f"riga {n}: {e}")
        yield n, r


def leggi_csv(testo) -> list[RigaNuova]:
    """Righe del CSV della banca -> RigaNuova. Errore con numero di riga se qualcosa non va."""
    lettore = csv.DictReader(io.StringIO(testo.lstrip("﻿")), delimiter=";")
    try:
        mancanti = set(COLONNE) - set(lettore.fieldnames or [])
    except csv.Error as e:
        raise ValueError(f"intestazione non valida: {e}")
    if mancanti:
        raise ValueError(f"colonne mancanti: {', '.join(sorted(mancanti))}")
    righe = []
    for n, r in _righe(lettore):
        if not any((v or "").strip() for v in r.values()):
            continue
        try:
            if None in r:
                raise ValueError("colonne in più")
            categoria = r["Categoria"].strip() or "Da verificare"
            righe.append(RigaNuova(data=data_iso(r["Data"]), descrizione=r["Descrizione"].strip(),
                                   tipo=r["Tipo"].strip(), importo_cent=euro_in_cent(r["Importo (EUR)"]),
                                   categoria=categoria))
        except (ValueError, AttributeError) as e:
            raise ValueError(f"riga {n}: {e}")
    return righe
