#!/usr/bin/env bash
# Installs a private Node 22 into /opt/node22 so Copilot doesn't touch the system Node used by other apps.
set -euo pipefail

PREFIX=/opt/node22
if [ -x "$PREFIX/bin/node" ]; then
  echo "node already installed: $("$PREFIX/bin/node" --version)"
  exit 0
fi

BASE=https://nodejs.org/dist/latest-v22.x
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

curl -fsSL "$BASE/SHASUMS256.txt" -o "$TMP/SHASUMS256.txt"
FILE=$(grep -oE 'node-v22\.[0-9]+\.[0-9]+-linux-x64\.tar\.xz' "$TMP/SHASUMS256.txt" | head -1)
curl -fsSL "$BASE/$FILE" -o "$TMP/$FILE"
(cd "$TMP" && grep " $FILE\$" SHASUMS256.txt | sha256sum -c -)

mkdir -p "$PREFIX"
tar -xJf "$TMP/$FILE" -C "$PREFIX" --strip-components=1
echo "installed: $("$PREFIX/bin/node" --version)"
