#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/configure.py
cd .runtime/nitro-docker
docker compose config --quiet
docker compose up -d --build
docker compose ps
echo 'Abra a porta 8000 PRIVATE. A inicialização do emulador e cliente pode continuar após este comando.'
