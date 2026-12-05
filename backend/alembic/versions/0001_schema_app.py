"""schema app, schema analytics, trigger di log sui movimenti"""
from alembic import op

revision = "0001"
down_revision = None

CAMPI = ["data", "descrizione", "tipo", "importo_cent", "categoria"]


def upgrade() -> None:
    op.execute("CREATE SCHEMA IF NOT EXISTS app")
    op.execute("CREATE SCHEMA IF NOT EXISTS analytics")
    op.execute("""
        CREATE TABLE app.categorie (
            nome text PRIMARY KEY,
            gruppo text NOT NULL CONSTRAINT categorie_gruppo_check
                CHECK (gruppo IN ('budget','fuori_budget','entrata'))
        )""")
    op.execute("""
        CREATE TABLE app.budget (
            categoria text NOT NULL REFERENCES app.categorie(nome) ON UPDATE CASCADE,
            dal_mese date NOT NULL,
            importo_cent bigint NOT NULL,
            PRIMARY KEY (categoria, dal_mese)
        )""")
    op.execute("""
        CREATE TABLE app.obiettivi (
            dal_mese date PRIMARY KEY,
            risparmio_cent bigint NOT NULL
        )""")
    op.execute("""
        CREATE TABLE app.importazioni (
            id serial PRIMARY KEY,
            quando timestamptz NOT NULL DEFAULT now(),
            fonte text NOT NULL CONSTRAINT importazioni_fonte_check
                CHECK (fonte IN ('csv','api_claude','manuale')),
            file text,
            nuove integer NOT NULL,
            saltate integer NOT NULL
        )""")
    op.execute("""
        CREATE TABLE app.movimenti (
            id serial PRIMARY KEY,
            data date NOT NULL,
            descrizione text NOT NULL,
            tipo text NOT NULL,
            importo_cent bigint NOT NULL,
            categoria text NOT NULL REFERENCES app.categorie(nome) ON UPDATE CASCADE,
            importazione_id integer REFERENCES app.importazioni(id),
            creato_il timestamptz NOT NULL DEFAULT now()
        )""")
    op.execute("CREATE INDEX movimenti_data_idx ON app.movimenti (data)")
    op.execute("""
        CREATE TABLE app.movimenti_modifiche (
            id serial PRIMARY KEY,
            movimento_id bigint NOT NULL,
            campo text NOT NULL,
            prima text,
            dopo text,
            quando timestamptz NOT NULL DEFAULT now()
        )""")

    righe = "\n".join(
        f"""            IF NEW.{c} IS DISTINCT FROM OLD.{c} THEN
                INSERT INTO app.movimenti_modifiche (movimento_id, campo, prima, dopo)
                VALUES (OLD.id, '{c}', OLD.{c}::text, NEW.{c}::text);
            END IF;"""
        for c in CAMPI
    )
    op.execute(f"""
        CREATE FUNCTION app.log_movimenti() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
            IF TG_OP = 'UPDATE' THEN
{righe}
                RETURN NEW;
            END IF;
            INSERT INTO app.movimenti_modifiche (movimento_id, campo, prima, dopo)
            VALUES (OLD.id, '*cancellato*', row_to_json(OLD)::text, NULL);
            RETURN OLD;
        END $$""")
    op.execute("""
        CREATE TRIGGER movimenti_log AFTER UPDATE OR DELETE ON app.movimenti
        FOR EACH ROW EXECUTE FUNCTION app.log_movimenti()""")

    op.execute("GRANT USAGE ON SCHEMA analytics TO spese_analytics")
    op.execute("ALTER DEFAULT PRIVILEGES IN SCHEMA analytics GRANT SELECT ON TABLES TO spese_analytics")


def downgrade() -> None:
    op.execute("DROP SCHEMA analytics CASCADE")
    op.execute("DROP SCHEMA app CASCADE")
