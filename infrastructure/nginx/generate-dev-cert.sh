#!/usr/bin/env sh
set -eu

CERT_DIR="./infrastructure/nginx/certs"
CRT_PATH="$CERT_DIR/dev.crt"
KEY_PATH="$CERT_DIR/dev.key"

mkdir -p "$CERT_DIR"

if [ -f "$CRT_PATH" ] && [ -f "$KEY_PATH" ]; then
  echo "Dev cert and key already exist in $CERT_DIR; skipping."
  exit 0
fi

openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout "$KEY_PATH" \
  -out "$CRT_PATH" \
  -subj "/CN=localhost" \
  -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"

echo "Generated $CRT_PATH and $KEY_PATH"
