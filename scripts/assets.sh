#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
compose=(docker compose -f .runtime/nitro-docker/docker-compose.yaml)
# Conversion can be resumed after a stopped Codespace; do not delete existing output.
"${compose[@]}" exec -T nitro sh -c 'test -d /app/nitro-converter/node_modules && supervisorctl status swf-http-server | grep RUNNING'
"${compose[@]}" exec -T nitro bash -c 'cp /app/configuration/nitro-converter/configuration.json /app/nitro-converter/configuration.json && cd /app/nitro-converter && yarn ts-node-dev --transpile-only src/Main.ts'
# The upstream watcher may remain running after conversion. Use scripts/publish-assets.sh in another terminal once conversion is complete.
