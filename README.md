# Spese

App personale per tenere sotto controllo spese e budget mensili: movimenti importati dal CSV della
banca (o inseriti a mano, o da un chatbot via API), categorie assegnate con regole sugli esercenti,
budget per categoria, obiettivo di risparmio e grafici dell'andamento. Pensata per un solo utente,
in italiano, usabile da telefono (PWA).

- **backend/** — FastAPI, SQLAlchemy 2, Alembic, Postgres. Due utenti DB: `spese_app` (proprietario)
  e `spese_analytics` (sola lettura, per i report).
- **frontend/** — React 19, Vite, TypeScript, Tailwind v4, TanStack Query, Recharts. In produzione
  un nginx serve la SPA e passa `/api` all'API.

## Sviluppo

Servono Docker, Python 3.13 e Node 22.

```bash
cd backend
python3.13 -m venv .venv && .venv/bin/pip install -e '.[test]'
docker compose -f compose.dev.yaml up -d --wait     # Postgres di sviluppo su 127.0.0.1:5433
.venv/bin/pytest -q                                 # i test svuotano il DB "spese" di sviluppo
mkdir -p ../data && echo 'una-password' > ../data/.dev-password
./prova.sh                                          # API su :8001, DB separato "spese_prova"
```

```bash
cd frontend
npm ci
npm run dev        # http://localhost:5173, /api va all'API su :8001
npm test           # unit test (Vitest)
npm run e2e        # Playwright, con l'API di prova.sh accesa
npm run tipi       # rigenera src/api/schema.d.ts dall'OpenAPI del backend
```

## Produzione

`compose.example.yaml` è un esempio completo (Postgres, API, web). In breve:

1. `cp .env.example .env` e compila i valori:
   - `SPESE_PASSWORD_HASH`: `python -c "import getpass; from werkzeug.security import generate_password_hash as h; print(h(getpass.getpass()))"` (in `.env` tra apici singoli);
   - `SPESE_SECRET_KEY`: `python3 -c "import secrets; print(secrets.token_urlsafe(32))"`;
   - aggiungi `POSTGRES_PASSWORD`, `SPESE_APP_PASSWORD`, `SPESE_ANALYTICS_PASSWORD` per il container Postgres
     e usa le stesse password negli URL `SPESE_DB_URL` / `SPESE_DB_ANALYTICS_URL`.
2. `cp compose.example.yaml compose.yaml && docker compose up -d --build`. Le tabelle le crea l'API
   all'avvio (`alembic upgrade head`).
3. L'app risponde su `http://127.0.0.1:8080`. Il cookie di login è `Secure`: va servita in https.
   **Non esporla su internet senza un'autenticazione davanti** (per esempio Cloudflare Tunnel +
   Cloudflare Access): il login dell'app da solo non basta contro brute force e abusi.

Per usare un Postgres che hai già, salta il servizio `db`: crea i due utenti e il database come in
`backend/db/init/01-ruoli.sh` e punta gli URL al tuo server.

## API per il chatbot

Documentazione OpenAPI su `/api/docs`. Un chatbot può inserire movimenti con
`POST /api/movimenti` e `Authorization: Bearer <token>`; i movimenti già presenti vengono saltati e la
categoria, se manca, la decidono le regole esercenti. Il token si crea da **Impostazioni → Token per
Claude**: si vede una volta sola (l'app ne salva solo l'hash) e crearne uno nuovo disattiva il vecchio.
Con il token si possono caricare movimenti, non ricreare il token.

## CI

Su ogni pull request e su `main`: gitleaks (segreti nel codice), controllo che le variabili lette da
`backend/app/config.py` e quelle di `.env.example` coincidano, test del backend su Postgres, test e
build del frontend.

## Licenza

MIT
