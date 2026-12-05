import calendar
from datetime import date, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Query
from sqlalchemy import Connection, text

from app.auth import chi
from app.db import Sessione, get_analytics
from app.routers.impostazioni import leggi_impostazioni
from app.schemas import MESE_RE
from app.tempo import oggi

router = APIRouter(prefix="/report", dependencies=[Depends(chi)])


@router.get("/mese/{mese}")
def mese(mese: Annotated[str, Path(pattern=f"^{MESE_RE}$")], s: Sessione, c: Connection = Depends(get_analytics),
         adesso: date = Depends(oggi)) -> dict:
    anno, mm = map(int, mese.split("-"))
    giorni = calendar.monthrange(anno, mm)[1]
    passati = adesso.day if (adesso.year, adesso.month) == (anno, mm) else giorni
    ritmo = passati / giorni * 100
    p = {"m": mese}
    soglia = leggi_impostazioni(s).soglia_arancio_pct

    righe = []
    for r in c.execute(text("SELECT categoria, speso_cent, budget_cent, resta_cent FROM analytics.budget_mese "
                            "WHERE mese = :m ORDER BY categoria"), p).mappings():
        speso, b = r["speso_cent"], r["budget_cent"]
        pct = speso / b * 100 if b else 0
        stato = "rosso" if b == 0 and speso > 0 else "ok" if speso == b else "rosso" if pct > 100 else "arancio" if pct > ritmo + soglia else "verde"
        righe.append({**r, "pct": pct, "stato": stato})
    # fuori = tutto ciò che non ha un budget in vigore e non è un'entrata
    fuori = {k: -v for k, v in c.execute(text(
        "SELECT categoria, totale_cent FROM analytics.speso_mese_categoria WHERE mese = :m AND gruppo <> 'entrata' "
        "AND categoria NOT IN (SELECT categoria FROM analytics.budget_mese WHERE mese = :m)"), p)}
    entrate = dict(c.execute(text("SELECT categoria, totale_cent FROM analytics.speso_mese_categoria "
                                  "WHERE mese = :m AND gruppo = 'entrata'"), p).all())
    speso = sum(r["speso_cent"] for r in righe)
    return {"righe": righe, "totale_speso_cent": speso, "totale_budget_cent": sum(r["budget_cent"] for r in righe),
            "fuori": fuori, "entrate": entrate, "saldo_cent": sum(entrate.values()) - speso - sum(fuori.values()),
            "giorni_passati": passati, "giorni": giorni}


@router.get("/andamento")
def andamento(c: Connection = Depends(get_analytics)) -> list[dict]:
    return [dict(r) for r in c.execute(text("SELECT * FROM analytics.andamento_mensile ORDER BY mese")).mappings()]


@router.get("/categorie")
def categorie(da: Annotated[str, Query(pattern=f"^{MESE_RE}$")], a: Annotated[str, Query(pattern=f"^{MESE_RE}$")],
              c: Connection = Depends(get_analytics)) -> list[dict]:
    if da > a:
        raise HTTPException(422, "da deve essere <= a")
    return [dict(r) for r in c.execute(text(
        "SELECT mese, categoria, gruppo, totale_cent FROM analytics.speso_mese_categoria "
        "WHERE mese BETWEEN :da AND :a ORDER BY mese, categoria"), {"da": da, "a": a}).mappings()]


@router.get("/settimana")
def settimana(c: Connection = Depends(get_analytics), adesso: date = Depends(oggi)) -> dict:
    lun = adesso - timedelta(days=adesso.weekday())
    dom = lun + timedelta(days=6)
    righe = c.execute(text(
        "SELECT categoria, sum(conteggio)::bigint AS conteggio, sum(totale_cent)::bigint AS totale_cent "
        "FROM analytics.movimenti_giorno WHERE data BETWEEN :da AND :a GROUP BY categoria ORDER BY categoria"),
        {"da": lun, "a": dom}).mappings()
    return {"da": lun, "a": dom, "categorie": [dict(r) for r in righe]}
