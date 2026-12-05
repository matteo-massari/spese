"""token API per il chatbot, ricreabile dalle Impostazioni (riga unica)"""
from alembic import op

revision = "0006"
down_revision = "0005"


def upgrade() -> None:
    op.execute("""
        CREATE TABLE app.token_api (
            id integer PRIMARY KEY CHECK (id = 1),
            hash text NOT NULL,
            creato_il timestamptz NOT NULL DEFAULT now()
        )""")


def downgrade() -> None:
    op.execute("DROP TABLE app.token_api")
