#!/bin/bash
# Eseguito da postgres alla prima inizializzazione del volume.
set -euo pipefail
psql -v ON_ERROR_STOP=1 -U postgres <<SQL
CREATE ROLE spese_app LOGIN PASSWORD '${SPESE_APP_PASSWORD}';
CREATE ROLE spese_analytics LOGIN PASSWORD '${SPESE_ANALYTICS_PASSWORD}';
ALTER ROLE spese_analytics SET statement_timeout = '5s';
CREATE DATABASE spese OWNER spese_app;
SQL
