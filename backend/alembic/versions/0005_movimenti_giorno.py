"""vista analytics: movimenti per giorno e categoria"""
from alembic import op

revision = "0005"
down_revision = "0004"


def upgrade() -> None:
    op.execute("""
        CREATE VIEW analytics.movimenti_giorno AS
        SELECT data, categoria, count(*)::bigint AS conteggio, sum(importo_cent)::bigint AS totale_cent
        FROM app.movimenti GROUP BY data, categoria""")


def downgrade() -> None:
    op.execute("DROP VIEW analytics.movimenti_giorno")
