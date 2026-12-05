#!/usr/bin/env bash
# Avvia l'API in locale su un DB di prova separato da quello dei test (che viene svuotato).
# Password di login: quella in ../data/.dev-password.
set -euo pipefail
cd "$(dirname "$0")"

docker compose -f compose.dev.yaml up -d --wait
docker compose -f compose.dev.yaml exec -T db psql -U postgres -tAc \
  "SELECT 1 FROM pg_database WHERE datname='spese_prova'" | grep -q 1 \
  || docker compose -f compose.dev.yaml exec -T db psql -U postgres -c "CREATE DATABASE spese_prova OWNER spese_app"

DB="postgresql+psycopg://%s@127.0.0.1:5433/spese_prova"
export SPESE_DB_URL=$(printf "$DB" spese_app:app)
export SPESE_DB_ANALYTICS_URL=$(printf "$DB" spese_analytics:analytics)
export SPESE_PASSWORD_HASH=$(.venv/bin/python -c "from werkzeug.security import generate_password_hash as h; print(h(open('../data/.dev-password').read().strip()))")
export SPESE_API_TOKEN_HASH=$(.venv/bin/python -c "import hashlib,secrets; print(hashlib.sha256(secrets.token_bytes(32)).hexdigest())")
export SPESE_SECRET_KEY=prova-locale SPESE_COOKIE_SECURE=0

.venv/bin/alembic upgrade head
exec .venv/bin/uvicorn app.main:crea_app --factory --reload --port 8001
