from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends
from sqlalchemy import Connection, create_engine
from sqlalchemy.orm import Session

from app.config import get_impostazioni

_cfg = get_impostazioni()
engine_app = create_engine(_cfg.db_url, pool_pre_ping=True)
engine_analytics = create_engine(_cfg.db_analytics_url, pool_pre_ping=True)


def get_sessione() -> Iterator[Session]:
    with Session(engine_app) as s:
        try:
            yield s
            s.commit()
        except Exception:
            s.rollback()
            raise


def get_analytics() -> Iterator[Connection]:
    with engine_analytics.connect() as c:
        yield c


# scope="function": il commit avviene prima dell'invio della risposta, così un errore diventa 5xx
Sessione = Annotated[Session, Depends(get_sessione, scope="function")]
