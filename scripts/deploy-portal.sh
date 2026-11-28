#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ -z "${CODESPACE_NAME:-}" || -z "${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-}" ]]; then
  echo "Execute no Codespaces com a porta 8000 PRIVATE." >&2
  exit 1
fi
python3 scripts/configure.py
compose=(docker compose -f .runtime/nitro-docker/docker-compose.yaml)
"${compose[@]}" config --quiet
bash scripts/migrate-portal.sh
"${compose[@]}" build gobba-portal
"${compose[@]}" run --rm --no-deps gobba-portal npm test
"${compose[@]}" up -d --no-deps gobba-portal
"${compose[@]}" up -d --no-deps --force-recreate gobba-gateway
"${compose[@]}" exec -T gobba-gateway nginx -t
curl --fail --silent --show-error --retry 10 --retry-delay 2 --retry-all-errors http://127.0.0.1:8000/portal-api/health
echo
echo "Portal disponível para testes privados. SSO de demonstração ainda ativo."
