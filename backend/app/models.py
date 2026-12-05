from datetime import date, datetime
from typing import Any

from sqlalchemy import BigInteger, CheckConstraint, Date, DateTime, ForeignKey, Index, MetaData, Text, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    metadata = MetaData(schema="app")


class Categoria(Base):
    __tablename__ = "categorie"
    __table_args__ = (CheckConstraint("gruppo IN ('budget','fuori_budget','entrata')", name="categorie_gruppo_check"),)
    nome: Mapped[str] = mapped_column(Text, primary_key=True)
    gruppo: Mapped[str] = mapped_column(Text)


class Budget(Base):
    __tablename__ = "budget"
    categoria: Mapped[str] = mapped_column(ForeignKey("app.categorie.nome", onupdate="CASCADE"), primary_key=True)
    dal_mese: Mapped[date] = mapped_column(Date, primary_key=True)
    importo_cent: Mapped[int] = mapped_column(BigInteger)


class Obiettivo(Base):
    __tablename__ = "obiettivi"
    dal_mese: Mapped[date] = mapped_column(Date, primary_key=True)
    risparmio_cent: Mapped[int] = mapped_column(BigInteger)


class Importazione(Base):
    __tablename__ = "importazioni"
    __table_args__ = (CheckConstraint("fonte IN ('csv','api_claude','manuale')", name="importazioni_fonte_check"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    quando: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    fonte: Mapped[str] = mapped_column(Text)
    file: Mapped[str | None] = mapped_column(Text)
    nuove: Mapped[int]
    saltate: Mapped[int]


class Movimento(Base):
    __tablename__ = "movimenti"
    __table_args__ = (Index("movimenti_data_idx", "data"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    data: Mapped[date] = mapped_column(Date)
    descrizione: Mapped[str] = mapped_column(Text)
    tipo: Mapped[str] = mapped_column(Text)
    importo_cent: Mapped[int] = mapped_column(BigInteger)
    categoria: Mapped[str] = mapped_column(ForeignKey("app.categorie.nome", onupdate="CASCADE"))
    importazione_id: Mapped[int | None] = mapped_column(ForeignKey("app.importazioni.id"))
    creato_il: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class MovimentoModifica(Base):
    __tablename__ = "movimenti_modifiche"
    id: Mapped[int] = mapped_column(primary_key=True)
    movimento_id: Mapped[int] = mapped_column(BigInteger)  # niente FK: il log sopravvive alla cancellazione
    campo: Mapped[str] = mapped_column(Text)
    prima: Mapped[str | None] = mapped_column(Text)
    dopo: Mapped[str | None] = mapped_column(Text)
    quando: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Impostazione(Base):
    __tablename__ = "impostazioni"
    chiave: Mapped[str] = mapped_column(Text, primary_key=True)
    valore: Mapped[Any] = mapped_column(JSONB)
    aggiornato_il: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class ImpostazioneLog(Base):
    __tablename__ = "impostazioni_log"
    id: Mapped[int] = mapped_column(primary_key=True)
    chiave: Mapped[str] = mapped_column(Text)
    prima: Mapped[Any] = mapped_column(JSONB)
    dopo: Mapped[Any] = mapped_column(JSONB)
    quando: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Regola(Base):
    __tablename__ = "regole"
    id: Mapped[int] = mapped_column(primary_key=True)
    pattern: Mapped[str] = mapped_column(Text)
    categoria: Mapped[str] = mapped_column(ForeignKey("app.categorie.nome", onupdate="CASCADE"))
    priorita: Mapped[int] = mapped_column(default=100)


class TokenApi(Base):
    """Riga unica (id=1): hash sha256 del token per il chatbot. Il token in chiaro non si salva mai."""
    __tablename__ = "token_api"
    id: Mapped[int] = mapped_column(primary_key=True)
    hash: Mapped[str] = mapped_column(Text)
    creato_il: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
