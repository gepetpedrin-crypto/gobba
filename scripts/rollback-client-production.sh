#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose -f .runtime/nitro-docker/docker-compose.yaml up -d --no-deps --force-recreate gobba-gateway
echo "Gobba: gateway voltou ao servidor de desenvolvimento."
