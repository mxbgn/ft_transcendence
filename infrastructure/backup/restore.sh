#!/usr/bin/env sh
set -eu

DUMP_PATH="${1:-}"
: "${DUMP_PATH:?Usage: $0 /backups/<file>.dump}"

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
COMPOSE_FILE="${SCRIPT_DIR}/../../compose.yaml"

DB_CONTAINER="ft_transcendence_db"
BACKUP_CONTAINER="ft_transcendence_backup"

DB_NAME="$(docker exec "$DB_CONTAINER" printenv POSTGRES_DB)"
DB_USER="$(docker exec "$DB_CONTAINER" printenv POSTGRES_USER)"
DB_PASS="$(docker exec "$DB_CONTAINER" printenv POSTGRES_PASSWORD)"

VOLUME="$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/backups"}}{{.Name}}{{end}}{{end}}' "$BACKUP_CONTAINER")"
[ -n "$VOLUME" ] || { echo "Could not find /backups volume on $BACKUP_CONTAINER" >&2; exit 1; }

docker compose -f "$COMPOSE_FILE" stop backend frontend nginx

if ! docker run --rm \
  --network "container:${DB_CONTAINER}" \
  -v "${VOLUME}:/backups:ro" \
  -e PGPASSWORD="$DB_PASS" \
  postgres:17-alpine \
  pg_restore -h 127.0.0.1 -U "$DB_USER" -d "$DB_NAME" \
    --clean --if-exists --no-owner --no-privileges "${DUMP_FILE}"; then
  printf 'Restore failed. DB may be partially modified; app stays stopped.\n' >&2
  printf 'Inspect logs, then run: docker compose -f %s up -d backend frontend nginx\n' "$COMPOSE_FILE" >&2
  exit 1
fi

docker compose -f "$COMPOSE_FILE" up -d backend frontend nginx
