#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.runtime/nitro-docker"
docker compose stop
