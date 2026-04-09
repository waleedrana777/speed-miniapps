#!/bin/bash
# Quick app generator — usage: ./gen.sh <category> <name>
# Categories: notes, media, social, map

CATEGORY=$1
NAME=$2
PREFIX=${NAME:0:4}
DIR="$(dirname "$0")/apps/$NAME"

if [ -z "$CATEGORY" ] || [ -z "$NAME" ]; then
  echo "Usage: ./gen.sh <notes|media|social|map> <appname>"
  exit 1
fi

mkdir -p "$DIR"
cp "$(dirname "$0")/templates/$CATEGORY.html" "$DIR/index.html"

# Replace placeholders
if [[ "$OSTYPE" == "darwin"* ]]; then
  sed -i '' "s/APP_NAME/${NAME^}/g; s/APP_PREFIX/$PREFIX/g" "$DIR/index.html"
  sed -i '' "s|\\.\\./_base/|../../_base/|g" "$DIR/index.html"
else
  sed -i "s/APP_NAME/${NAME^}/g; s/APP_PREFIX/$PREFIX/g" "$DIR/index.html"
  sed -i "s|\\.\\./_base/|../../_base/|g" "$DIR/index.html"
fi

echo "Created: $DIR/index.html"
echo "Prefix: $PREFIX"
echo "Next: Set SUPA_URL/KEY, create ${PREFIX}_items table"
