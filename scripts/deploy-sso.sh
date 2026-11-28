#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/configure.py
compose=(docker compose -f .runtime/nitro-docker/docker-compose.yaml)
"${compose[@]}" config --format json | python3 -c 'import json,sys; s=json.load(sys.stdin)["services"]["arcturus"]; assert s.get("build"), "Arcturus does not have a local build configuration"'
python3 scripts/patch-emulator-sso.py
bash scripts/migrate-portal.sh
"${compose[@]}" build arcturus gobba-portal
"${compose[@]}" run --rm --no-deps gobba-portal npm test
"${compose[@]}" up -d --no-deps gobba-portal arcturus
"${compose[@]}" up -d --no-deps --force-recreate gobba-gateway
"${compose[@]}" exec -T gobba-gateway nginx -t
"${compose[@]}" ps
echo "Teste privado: entre no CMS e clique em Entrar no hotel. O ticket antigo nao deve autenticar."
