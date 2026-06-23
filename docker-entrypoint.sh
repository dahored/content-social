#!/bin/sh
set -e

DATA_DIR="/app/data"
DEFAULTS_DIR="/app/data-defaults"

if [ ! -f "$DATA_DIR/config.json" ]; then
  echo "[entrypoint] First run — initializing data directory..."
  mkdir -p "$DATA_DIR/brands" "$DATA_DIR/accounts" "$DATA_DIR/exports"

  # Copy default networks catalog
  cp "$DEFAULTS_DIR/networks.json" "$DATA_DIR/networks.json"

  # Seed files the app expects to exist on first read
  echo '{"telegram":{"botToken":"","defaultChatId":""}}' > "$DATA_DIR/config.json"
  echo '{"carousels":[]}' > "$DATA_DIR/carousels.json"
  echo '{"templates":[]}' > "$DATA_DIR/templates.json"
  echo '{"actions":[]}' > "$DATA_DIR/staged-actions.json"
  echo '{"presets":[]}' > "$DATA_DIR/style-presets.json"
  echo '{"grids":[]}' > "$DATA_DIR/grids.json"
  echo '{"brands":[]}' > "$DATA_DIR/brands.json"
  echo '{"accounts":[]}' > "$DATA_DIR/accounts.json"
  echo '[entrypoint] Data directory initialized.'
fi

mkdir -p /app/public/uploads

# Turbopack creates symlinks in .next/dev/node_modules/ but on NAS-mounted
# volumes those paths may exist as real directories from a previous run,
# causing "Is a directory (os error 21)" panics. Remove them on every start
# so Turbopack can recreate them as proper symlinks.
rm -rf /app/.next/dev/node_modules 2>/dev/null || true

exec "$@"
