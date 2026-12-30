#!/usr/bin/env bash
set -euo pipefail

HOST_ADDR="${HOST_ADDR:-127.0.0.1}"
REDIRECT_PROBE_PATH="/healthz-redirect?foo=bar&baz=1"

# Strict 301 redirect with HTTPS Location preserving path and query
redirect_headers="$(curl -s -D - -o /dev/null --max-time 10 "http://${HOST_ADDR}${REDIRECT_PROBE_PATH}")"
redirect_code="$(printf '%s\n' "$redirect_headers" | awk '/^HTTP\// { code=$2 } END { print code }')"
location_header="$(printf '%s\n' "$redirect_headers" | awk -F': ' 'tolower($1)=="location" { gsub(/\r$/, "", $2); print $2 }' | tail -n 1)"

[ "$redirect_code" = "301" ]
[ "$location_header" = "https://${HOST_ADDR}${REDIRECT_PROBE_PATH}" ]

# HTTPS frontend, backend API, Swagger UI, and OpenAPI JSON routes
curl -kfsS --max-time 10 --retry 3 --retry-delay 2 "https://${HOST_ADDR}/" > /dev/null
curl -kfsS --max-time 10 --retry 3 --retry-delay 2 "https://${HOST_ADDR}/api/health" > /dev/null
curl -kfsS --max-time 10 --retry 3 --retry-delay 2 "https://${HOST_ADDR}/api/docs" > /dev/null
curl -kfsS --max-time 10 --retry 3 --retry-delay 2 "https://${HOST_ADDR}/api/docs-json" > /dev/null

echo "Edge HTTPS, Swagger, and redirect checks passed."
