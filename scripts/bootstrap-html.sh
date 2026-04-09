#!/usr/bin/env bash
# Create apps/<name>/index.html from a frozen shell template — edit only logic/body later.
# Usage (from miniapps root):
#   ./scripts/bootstrap-html.sh <app-name>           # plain shell
#   ./scripts/bootstrap-html.sh <app-name> supabase # + Supabase + items() stub

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
NAME="${1:-}"
MODE="${2:-plain}"

if [[ -z "$NAME" ]]; then
  echo "Usage: ./scripts/bootstrap-html.sh <app-name> [supabase]"
  echo "  supabase — include supa.js + items('PREFIX') stub"
  exit 1
fi

TARGET="$ROOT/apps/$NAME/index.html"
if [[ -e "$TARGET" ]]; then
  echo "Error: $TARGET already exists (refuse to overwrite)"
  exit 1
fi

PREFIX="${NAME:0:4}"
if [[ "$MODE" == "supabase" ]]; then
  SRC="$ROOT/templates/shell-supabase.html"
else
  SRC="$ROOT/templates/shell.html"
fi

if [[ ! -f "$SRC" ]]; then
  echo "Error: missing template $SRC"
  exit 1
fi

mkdir -p "$(dirname "$TARGET")"
cp "$SRC" "$TARGET"

# Title-case app folder name (portable; works on macOS bash 3.2)
TITLE=$(printf '%s' "$NAME" | awk '{ c=toupper(substr($0,1,1)); print c substr($0,2) }')

# Use | so slashes in titles do not break sed
if [[ "$OSTYPE" == darwin* ]]; then
  sed -i '' "s|APP_NAME|${TITLE}|g; s|APP_PREFIX|${PREFIX}|g" "$TARGET"
else
  sed -i "s|APP_NAME|${TITLE}|g; s|APP_PREFIX|${PREFIX}|g" "$TARGET"
fi

echo "Created: $TARGET"
echo "Table prefix: ${PREFIX}_items (if using Supabase)"
echo "Next: edit body + script — shell is stable; do not re-scaffold."
