#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
bash scripts/backup.sh
docker compose -f .runtime/nitro-docker/docker-compose.yaml exec -T mysql sh -c 'exec mariadb -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"' < database/migrations/001_portal.sql
docker compose -f .runtime/nitro-docker/docker-compose.yaml exec -T mysql sh -c 'exec mariadb -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"' < database/migrations/002_session_tickets.sql
docker compose -f .runtime/nitro-docker/docker-compose.yaml exec -T mysql sh -c 'exec mariadb -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"' < database/migrations/003_access_audit.sql
docker compose -f .runtime/nitro-docker/docker-compose.yaml exec -T mysql sh -c 'exec mariadb -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"' < database/migrations/004_news_staff.sql
docker compose -f .runtime/nitro-docker/docker-compose.yaml exec -T mysql sh -c 'exec mariadb -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"' < database/migrations/005_staff_controls.sql
docker compose -f .runtime/nitro-docker/docker-compose.yaml exec -T mysql sh -c 'exec mariadb -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE" -e "SHOW TABLES LIKE '\''gobba_%'\'';"'
