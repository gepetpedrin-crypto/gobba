#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p backups
umask 077
dest="backups/gobba-$(date -u +%Y%m%dT%H%M%SZ).sql"
if docker compose -f .runtime/nitro-docker/docker-compose.yaml exec -T mysql sh -c 'mariadb-dump -uroot -p"$MYSQL_ROOT_PASSWORD" --single-transaction "$MYSQL_DATABASE"' > "$dest.tmp"; then
  mv "$dest.tmp" "$dest"
  echo "$dest"
else
  rm -f "$dest.tmp"
  exit 1
fi
