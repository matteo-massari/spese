from collections import Counter

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.models import Categoria, Importazione, Movimento, Regola
from app.regole import categoria_per
from app.schemas import Esito, RigaNuova


class CategorieSconosciute(ValueError):
    def __init__(self, nomi: list[str]):
        super().__init__(f"categorie sconosciute: {', '.join(nomi)}")
        self.nomi = nomi


def inserisci(s: Session, righe: list[RigaNuova], fonte: str, file: str | None = None, forza: bool = False) -> Esito:
    """Salta le righe già presenti confrontando le occorrenze, non la sola esistenza.
    Non fa commit: lo fa il chiamante."""
    # serializza gli inserimenti concorrenti: il controllo dei doppioni non è atomico
    s.execute(text("SELECT pg_advisory_xact_lock(1)"))
    regole = list(s.scalars(select(Regola)))
    righe = [
        r.model_copy(update={"categoria": categoria_per(r.descrizione, regole) or "Da verificare"})
        if (r.categoria or "").strip() in ("", "Da verificare") else r
        for r in righe
    ]
    note = set(s.scalars(select(Categoria.nome)))
    ignote = sorted({r.categoria for r in righe} - note)
    if ignote:
        raise CategorieSconosciute(ignote)
    presenti = Counter()
    if not forza and righe:
        date_lotto = {r.data for r in righe}
        presenti = Counter(s.execute(
            select(Movimento.data, Movimento.descrizione, Movimento.importo_cent).where(Movimento.data.in_(date_lotto))
        ))
    visti, nuove, saltati = Counter(), [], []
    for r in righe:
        k = (r.data, r.descrizione, r.importo_cent)
        visti[k] += 1
        (nuove if visti[k] > presenti[k] else saltati).append(r)
    imp = Importazione(fonte=fonte, file=file, nuove=len(nuove), saltate=len(saltati))
    s.add(imp)
    s.flush()
    s.add_all(Movimento(**r.model_dump(), importazione_id=imp.id) for r in nuove)
    s.flush()
    return Esito(importazione_id=imp.id, nuove=len(nuove), saltati=saltati)
