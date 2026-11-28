#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.runtime/nitro-docker"
docker compose ps
docker compose logs --tail=60
curl -sS --max-time 10 -o /dev/null -w 'HTTP gateway: %{http_code}\n' http://127.0.0.1:8000/
