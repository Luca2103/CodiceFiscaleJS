#!/bin/sh
# Prepara il sito statico in <cartella_output>. Usato sia dal Containerfile sia dal workflow GitHub Pages.
#   sh site/build.sh <cartella_output>
# POSIX sh: gira anche su busybox (immagine caddy:alpine).
set -eu

OUT="${1:?uso: build.sh <cartella_output>}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

mkdir -p "$OUT"
cp -R "$ROOT/site/public/." "$OUT/"
# Libreria sempre presa dalla build corrente in dist/
cp "$ROOT/dist/codice.fiscale.var.js" "$OUT/"

VERSION="$(sed -n 's/^ *"version": *"\([^"]*\)".*/\1/p' "$ROOT/package.json" | head -n1)"
sed -i "s/__LIB_VERSION__/${VERSION:-?}/" "$OUT/index.html"

# Fallisce se qualche file del sito carica risorse esterne (i normali link <a> sono ammessi)
cd "$OUT"
if grep -En 'src="(https?:)?//|<link[^>]*href="(https?:)?//|@import|url\((https?:)?//|sourceMappingURL' \
    index.html app.css app.js bootstrap.min.css; then
  echo "ERRORE: riferimenti a risorse esterne trovati" >&2
  exit 1
fi

echo "Sito pronto in $OUT (CodiceFiscaleJS v${VERSION:-?})"
