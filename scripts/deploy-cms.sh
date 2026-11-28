#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/configure.py
compose=(docker compose -f .runtime/nitro-docker/docker-compose.yaml)
"${compose[@]}" config --quiet
"${compose[@]}" up -d --no-deps --force-recreate gobba-gateway
"${compose[@]}" exec -T gobba-gateway nginx -t
curl --fail --silent --show-error --retry 5 --retry-connrefused --output /dev/null http://127.0.0.1:8000/cms/
echo 'CMS disponível em /cms/ na porta 8000 PRIVATE.'
