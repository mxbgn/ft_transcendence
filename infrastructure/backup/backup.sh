#!/bin/sh
set -eu

export PGHOST="${POSTGRES_HOST:?Set POSTGRES_HOST in .env}"
export PGPORT="${POSTGRES_PORT:?Set POSTGRES_PORT in .env}"
export PGDATABASE="${POSTGRES_DB:?Set POSTGRES_DB in .env}"
export PGUSER="${POSTGRES_USER:?Set POSTGRES_USER in .env}"
export PGPASSWORD="${POSTGRES_PASSWORD:?Set POSTGRES_PASSWORD in .env}"

: "${BACKUP_INTERVAL_SECONDS:?Set BACKUP_INTERVAL_SECONDS in .env}"
: "${BACKUP_RETENTION_DAYS:?Set BACKUP_RETENTION_DAYS in .env}"

DIR="/backups"
STATUS="${DIR}/status.jsonl"
MAX_LINES="${BACKUP_STATUS_MAX_LINES:-200}"

sleep 10
while true; do
  ts=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
  file="${PGDATABASE}_${ts}.dump"
  part="${DIR}/${file}.part"

  if pg_dump -Fc -Z 6 -f "$part" && [ -s "$part" ] && pg_restore -l "$part" >/dev/null 2>&1; then
    mv "$part" "${DIR}/${file}"
    find "$DIR" -maxdepth 1 -name "${PGDATABASE}_*.dump" -mtime "+${BACKUP_RETENTION_DAYS}" -delete
    printf '{"status":"ok","timestamp":"%s","file":"%s","sizeBytes":%s}\n' \
      "$ts" "$file" "$(wc -c < "${DIR}/${file}" | tr -d ' ')" >> "$STATUS"
  else
    rm -f "$part"
    printf '{"status":"failed","timestamp":"%s","file":"","sizeBytes":0}\n' "$ts" >> "$STATUS"
  fi

  if [ -f "$STATUS" ]; then
    tail -n "$MAX_LINES" "$STATUS" > "${STATUS}.tmp" && mv "${STATUS}.tmp" "$STATUS"
  fi

  sleep "$BACKUP_INTERVAL_SECONDS"
done
