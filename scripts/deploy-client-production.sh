#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
base=.runtime/nitro-docker/docker-compose.yaml
runtime=.runtime/nitro-docker
dc=(docker compose -f "$base")
python3 scripts/configure.py
# Build in the existing Node container; keep the active gateway unchanged on failure.
"${dc[@]}" exec -T nitro sh -ec '
  cp /app/configuration/nitro-react/public/* /app/nitro-react/public/
  cd /app/nitro-react
  mkdir -p /app/gobba-build
  yarn build --base /client-build/ --outDir /app/gobba-build/staging --emptyOutDir
  test -s /app/gobba-build/staging/index.html
  test -s /app/gobba-build/staging/renderer-config.json
  test -s /app/gobba-build/staging/ui-config.json
  grep -q gobba-boot /app/gobba-build/staging/index.html
  grep -q /client-build/ /app/gobba-build/staging/index.html
'
python3 scripts/configure-production-gateway.py
# Publish only after a successful build and validation of the output.
"${dc[@]}" exec -T nitro sh -ec '
  cd /app/gobba-build
  rm -rf previous
  if [ -d current ]; then mv current previous; fi
  mv staging current
'
prod=(docker compose -f "$base" -f config/production.override.yaml)
"${prod[@]}" run --rm --no-deps gobba-gateway nginx -t
"${prod[@]}" up -d --no-deps --force-recreate gobba-gateway
curl --retry 5 --retry-connrefused --retry-delay 1 -fsS http://127.0.0.1:8000/ -o /tmp/gobba-production-check.html
grep -q /client-build/ /tmp/gobba-production-check.html
curl -fsS http://127.0.0.1:8000/renderer-config.json -o /dev/null
echo "Gobba: cliente compilado ativo. Para voltar ao desenvolvimento: bash scripts/rollback-client-production.sh"
