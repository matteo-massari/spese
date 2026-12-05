"""viste analytics: speso per mese e categoria, budget storico, andamento"""
from alembic import op

revision = "0002"
down_revision = "0001"


def upgrade() -> None:
    op.execute("""
        CREATE VIEW analytics.speso_mese_categoria AS
        SELECT to_char(m.data, 'YYYY-MM') AS mese, m.categoria, c.gruppo, sum(m.importo_cent)::bigint AS totale_cent
        FROM app.movimenti m JOIN app.categorie c ON c.nome = m.categoria
        GROUP BY 1, 2, 3""")
    op.execute("""
        CREATE VIEW analytics.budget_mese AS
        SELECT mp.mese, c.nome AS categoria,
               -coalesce(s.totale_cent, 0)::bigint AS speso_cent,
               b.importo_cent AS budget_cent,
               (b.importo_cent + coalesce(s.totale_cent, 0))::bigint AS resta_cent
        FROM (SELECT to_char(g, 'YYYY-MM') AS mese
              FROM generate_series(
                  (SELECT least(date_trunc('month', min(data)), (SELECT min(dal_mese) FROM app.budget))
                   FROM app.movimenti),
                  date_trunc('month', current_date), interval '1 month') g) mp
        CROSS JOIN app.categorie c
        CROSS JOIN LATERAL (
            SELECT importo_cent FROM app.budget
            WHERE categoria = c.nome AND dal_mese <= to_date(mp.mese || '-01', 'YYYY-MM-DD')
            ORDER BY dal_mese DESC LIMIT 1) b
        LEFT JOIN analytics.speso_mese_categoria s ON s.mese = mp.mese AND s.categoria = c.nome
        WHERE c.gruppo = 'budget'""")
    op.execute("""
        CREATE VIEW analytics.andamento_mensile AS
        SELECT s.mese,
               coalesce(sum(totale_cent) FILTER (WHERE gruppo = 'entrata'), 0)::bigint AS entrate_cent,
               -coalesce(sum(totale_cent) FILTER (WHERE gruppo <> 'entrata'), 0)::bigint AS uscite_cent,
               sum(totale_cent)::bigint AS risparmio_cent,
               o.risparmio_cent AS obiettivo_cent
        FROM analytics.speso_mese_categoria s
        LEFT JOIN LATERAL (
            SELECT risparmio_cent FROM app.obiettivi
            WHERE dal_mese <= to_date(s.mese || '-01', 'YYYY-MM-DD')
            ORDER BY dal_mese DESC LIMIT 1) o ON true
        GROUP BY s.mese, o.risparmio_cent""")


def downgrade() -> None:
    op.execute("DROP VIEW analytics.andamento_mensile")
    op.execute("DROP VIEW analytics.budget_mese")
    op.execute("DROP VIEW analytics.speso_mese_categoria")
