import os

from alembic import context
from sqlalchemy import create_engine, text

from app.models import Base

url = os.environ["SPESE_DB_URL"]


def run_migrations_online() -> None:
    engine = create_engine(url)
    with engine.connect() as conn:
        conn.execute(text("CREATE SCHEMA IF NOT EXISTS app"))  # ospita alembic_version
        context.configure(
            connection=conn,
            target_metadata=Base.metadata,
            include_schemas=True,
            version_table_schema="app",
        )
        with context.begin_transaction():
            context.run_migrations()
        conn.commit()


run_migrations_online()
