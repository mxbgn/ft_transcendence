#!/usr/bin/env bash
set -euo pipefail

HOST_ADDR="${HOST_ADDR:-127.0.0.1}"
WS_PATH="${WS_PATH:-/api/socket.io/?EIO=4&transport=websocket}"

# 1. Port 80 redirects to HTTPS
redirect_code="$(curl -s -o /dev/null -w '%{http_code}' "http://${HOST_ADDR}/")"
[ "$redirect_code" = "301" ] || [ "$redirect_code" = "302" ]

# 2. HTTPS frontend and backend routes respond
curl -kfsS --max-time 10 "https://${HOST_ADDR}/" > /dev/null
curl -kfsS --max-time 10 "https://${HOST_ADDR}/api/" > /dev/null

# 3. WebSocket upgrade request passes through /api/ without proxy/gateway failure
ws_code="$(curl -k -s -o /dev/null -w '%{http_code}' --max-time 10 \
  -H "Connection: Upgrade" \
  -H "Upgrade: websocket" \
  -H "Sec-WebSocket-Version: 13" \
  -H "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==" \
  "https://${HOST_ADDR}${WS_PATH}")"
[ "$ws_code" != "502" ] && [ "$ws_code" != "504" ]

echo "Edge HTTPS and WebSocket checks passed (redirect=$redirect_code, ws_probe=$ws_code)."
