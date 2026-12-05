"""Inserisce le regole esercenti iniziali: python -m scripts.semina_regole"""
from sqlalchemy.orm import Session

from app.db import engine_app
from app.regole import semina

if __name__ == "__main__":
    with Session(engine_app) as s:
        n = semina(s)
        s.commit()
    print(f"regole aggiunte: {n}")
