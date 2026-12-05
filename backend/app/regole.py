import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Categoria, Regola

# regole di partenza con catene diffuse in Italia; si cambiano dalla pagina Impostazioni
REGOLE_INIZIALI: list[tuple[str, str]] = [
    *((p, "Spesa") for p in ("CONAD", "COOP", "LIDL", "ESSELUNGA", "CARREFOUR", "EUROSPIN")),
    *((p, "Pasti fuori") for p in ("BURGERKING", "MCDONALD'S", "DELIVEROO", "JUST EAT", "GLOVO")),
    ("EDICOLA", "Giornali"),
    *((p, "Auto") for p in ("Q8", "TAMOIL", "ENI", "TELEPASS")),
    ("DECATHLON", "Shopping"), ("OBI", "Casa"), ("IKEA", "Casa"), ("FARMACIA", "Salute"),
    ("REVOLUT", "Trasferimenti"), ("TICKETONE", "Svago"),
]


def corrisponde(pattern: str, descrizione: str) -> bool:
    """Parola intera, senza distinguere maiuscole: 'OBI' non corrisponde a 'MOBILE'."""
    return re.search(r"(?<!\w)" + re.escape(pattern) + r"(?!\w)", descrizione, re.IGNORECASE) is not None


def categoria_per(descrizione: str, regole: list[Regola]) -> str | None:
    for r in sorted(regole, key=lambda r: (r.priorita, r.id)):
        if corrisponde(r.pattern, descrizione):
            return r.categoria
    return None


def semina(s: Session) -> int:
    """Aggiunge le regole iniziali mancanti con categoria esistente; non fa commit. Ritorna quante ne ha aggiunte."""
    note = set(s.scalars(select(Categoria.nome)))
    presenti = {(p, c) for p, c in s.execute(select(Regola.pattern, Regola.categoria))}
    nuove = [Regola(pattern=p, categoria=c) for p, c in REGOLE_INIZIALI if c in note and (p, c) not in presenti]
    s.add_all(nuove)
    s.flush()
    return len(nuove)
