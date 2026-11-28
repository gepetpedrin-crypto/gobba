#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/configure.py
compose=(docker compose -f .runtime/nitro-docker/docker-compose.yaml)
"${compose[@]}" config --format json | python3 -c 'import json,sys; s=json.load(sys.stdin)["services"]["arcturus"]; assert s.get("build"), "Arcturus does not have a local build configuration"'
python3 scripts/patch-emulator-sso.py
# The existing bind-mounted configuration must not be world-writable.
"${compose[@]}" exec -T -u 0 mysql sh -c 'if [ -f /etc/mysql/conf.d/my.cnf ]; then chmod o-w /etc/mysql/conf.d/my.cnf; fi' || {
    echo "MariaDB: could not correct my.cnf permissions; inspect the host bind mount." >&2
    exit 1
}
bash scripts/migrate-portal.sh
"${compose[@]}" build arcturus gobba-portal
"${compose[@]}" run --rm --no-deps gobba-portal npm test
"${compose[@]}" up -d --no-deps gobba-portal arcturus
"${compose[@]}" up -d --no-deps --force-recreate gobba-gateway
"${compose[@]}" exec -T gobba-gateway nginx -t
"${compose[@]}" ps
echo "Teste privado: entre no CMS e clique em Entrar no hotel. O ticket antigo nao deve autenticar."
