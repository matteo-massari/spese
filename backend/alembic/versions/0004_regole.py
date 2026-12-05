"""regole esercente -> categoria; categoria 'Da verificare' sempre presente"""
from alembic import op

revision = "0004"
down_revision = "0003"


def upgrade() -> None:
    op.execute("""
        CREATE TABLE app.regole (
            id serial PRIMARY KEY,
            pattern text NOT NULL,
            categoria text NOT NULL REFERENCES app.categorie(nome) ON UPDATE CASCADE,
            priorita integer NOT NULL DEFAULT 100
        )""")
    op.execute("INSERT INTO app.categorie (nome, gruppo) VALUES ('Da verificare', 'fuori_budget') ON CONFLICT DO NOTHING")


def downgrade() -> None:
    op.execute("DROP TABLE app.regole")
