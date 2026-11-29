#!/usr/bin/env bash
set -euo pipefail

COMPOSE_FILE="${COMPOSE_FILE:-compose.yaml}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1/api/health}"
APP_URL="${APP_URL:-http://127.0.0.1/}"
TIMEOUT_SECONDS="${TIMEOUT_SECONDS:-90}"

cleanup() {
  echo "Cleaning up Docker Compose stack..."
  docker compose -f "$COMPOSE_FILE" down -v --remove-orphans || true
}
trap cleanup EXIT

container_state() {
  local name="$1"
  local status health
  status="$(docker inspect --format '{{.State.Status}}' "$name" 2>/dev/null || echo "missing")"
  if [ "$status" != "running" ]; then
    printf '%s' "$status"
    return
  fi
  health="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}running{{end}}' "$name" 2>/dev/null || echo "unknown")"
  printf '%s' "$health"
}

is_ready() {
  local state="$1"
  [ "$state" = "healthy" ] || [ "$state" = "running" ]
}

echo "Validating Compose configuration..."
docker compose -f "$COMPOSE_FILE" config > /dev/null

echo "Building and starting stack via make..."
make

echo "Waiting for containers to reach healthy/running state..."
deadline=$((SECONDS + TIMEOUT_SECONDS))
while true; do
  db_s="$(container_state ft_transcendence_db)"
  be_s="$(container_state ft_transcendence_backend)"
  fe_s="$(container_state ft_transcendence_frontend)"
  nx_s="$(container_state ft_transcendence_nginx)"

  echo "Waiting... db=$db_s backend=$be_s frontend=$fe_s nginx=$nx_s"

  for s in "$db_s" "$be_s" "$fe_s" "$nx_s"; do
    if [ "$s" = "unhealthy" ] || [ "$s" = "exited" ] || [ "$s" = "dead" ]; then
      echo "A container became unhealthy or exited:"
      docker compose -f "$COMPOSE_FILE" ps
      docker compose -f "$COMPOSE_FILE" logs --tail=50
      exit 1
    fi
  done

  if is_ready "$db_s" && is_ready "$be_s" && is_ready "$fe_s" && is_ready "$nx_s"; then
    break
  fi

  if [ "$SECONDS" -ge "$deadline" ]; then
    echo "Timed out waiting for stack to become healthy:"
    docker compose -f "$COMPOSE_FILE" ps
    docker compose -f "$COMPOSE_FILE" logs --tail=50
    exit 1
  fi

  sleep 2
done

echo "Testing frontend and backend routing through Nginx..."
curl -fsS --max-time 10 "$APP_URL" > /dev/null
curl -fsS --max-time 10 "$HEALTH_URL" > /dev/null

echo "Stack E2E check passed."
