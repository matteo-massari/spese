"""impostazioni chiave/valore con storico delle modifiche"""
from alembic import op

revision = "0003"
down_revision = "0002"


def upgrade() -> None:
    op.execute("""
        CREATE TABLE app.impostazioni (
            chiave text PRIMARY KEY,
            valore jsonb NOT NULL,
            aggiornato_il timestamptz NOT NULL DEFAULT now()
        )""")
    op.execute("""
        CREATE TABLE app.impostazioni_log (
            id serial PRIMARY KEY,
            chiave text NOT NULL,
            prima jsonb,
            dopo jsonb,
            quando timestamptz NOT NULL DEFAULT now()
        )""")
    op.execute("""
        CREATE FUNCTION app.log_impostazioni() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
            IF TG_OP = 'INSERT' THEN
                INSERT INTO app.impostazioni_log (chiave, prima, dopo) VALUES (NEW.chiave, NULL, NEW.valore);
            ELSIF NEW.valore IS DISTINCT FROM OLD.valore THEN
                INSERT INTO app.impostazioni_log (chiave, prima, dopo) VALUES (NEW.chiave, OLD.valore, NEW.valore);
            END IF;
            RETURN NEW;
        END $$""")
    op.execute("""
        CREATE TRIGGER impostazioni_log AFTER INSERT OR UPDATE ON app.impostazioni
        FOR EACH ROW EXECUTE FUNCTION app.log_impostazioni()""")


def downgrade() -> None:
    op.execute("DROP TABLE app.impostazioni_log")
    op.execute("DROP TABLE app.impostazioni")
    op.execute("DROP FUNCTION app.log_impostazioni()")
