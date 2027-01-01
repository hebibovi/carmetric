#!/usr/bin/env bash
# Builds the site for https://ismayilhabibov.com/roadsum/ and puts it into the
# "roadsum" folder of a clone of hebibovi/hebibovi.github.io, which serves that domain.
# Commit and push that clone afterwards.
set -euo pipefail
cd "$(dirname "$0")/.."
target="${1:-../hebibovi.github.io}"
[ -f "$target/CNAME" ] || { echo "No clone of hebibovi.github.io at $target" >&2; exit 1; }
NEXT_PUBLIC_BASE_PATH=/roadsum NEXT_PUBLIC_SITE_URL=https://ismayilhabibov.com/roadsum npx next build
rm -rf "$target/roadsum"
cp -R out "$target/roadsum"
