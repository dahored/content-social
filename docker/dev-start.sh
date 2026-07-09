#!/bin/sh
set -e

CERT_DIR="/app/certs"

if [ -f "$CERT_DIR/cert.pem" ] && [ -f "$CERT_DIR/key.pem" ]; then
  echo "[dev-start] HTTPS cert found in ./certs — starting with --experimental-https"
  exec node_modules/.bin/next dev -p 3000 \
    --experimental-https \
    --experimental-https-key "$CERT_DIR/key.pem" \
    --experimental-https-cert "$CERT_DIR/cert.pem"
else
  exec node_modules/.bin/next dev -p 3000
fi
