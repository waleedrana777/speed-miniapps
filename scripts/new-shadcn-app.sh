#!/usr/bin/env bash
# New Vite + React + TypeScript + Tailwind v4 + shadcn (Radix, Nova preset) app under apps/<name>.
# Usage: from miniapps root: ./scripts/new-shadcn-app.sh <app-name>
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
NAME="${1:-}"
if [[ -z "$NAME" ]]; then
  echo "Usage: ./scripts/new-shadcn-app.sh <app-name>"
  exit 1
fi

APPS="$ROOT/apps"
TARGET="$APPS/$NAME"
if [[ -e "$TARGET" ]]; then
  echo "Error: $TARGET already exists"
  exit 1
fi

mkdir -p "$APPS"
cd "$APPS"

# Fully non-interactive: template vite, radix, nova preset, no monorepo nested workspace
npx shadcn@latest init -t vite -y --no-monorepo -b radix -p nova -n "$NAME"

# Nested .git from create-vite — keep this app in the parent repo only
rm -rf "$NAME/.git"

PREFIX="${NAME:0:4}"
echo ""
echo "Created: $TARGET"
echo "Table prefix (for Supabase): ${PREFIX}_"
echo "Next:"
echo "  cd apps/$NAME && npm run dev"
echo "Add UI pieces (only what you need):"
echo "  cd apps/$NAME && npx shadcn add button slider card input label dialog sheet"
