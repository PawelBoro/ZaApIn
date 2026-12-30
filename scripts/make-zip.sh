#!/usr/bin/env bash
# Builds ZaApIn-E2.zip: the committed code from HEAD (git archive) plus the
# git-ignored docs/dokumentacja.pdf. Build the PDF first:
#   cd docs && npm install && node build-pdf.mjs
# Run from anywhere:  bash scripts/make-zip.sh
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
OUT=ZaApIn-E2.zip
PDF=docs/dokumentacja.pdf

fail() { echo "Błąd: $*" >&2; rm -f "$OUT"; exit 1; }

[ -f "$PDF" ] || fail "brak $PDF – najpierw uruchom: cd docs && node build-pdf.mjs"
if [ -n "$(git status --porcelain)" ]; then
  echo "Uwaga: są niezatwierdzone zmiany; archiwum zawiera tylko stan z HEAD." >&2
fi

rm -f "$OUT"
# --add-file uses the --prefix given before it, so the PDF lands in docs/;
# the last --prefix applies to the files from HEAD.
git archive --format=zip -o "$OUT" \
  --prefix=ZaApIn/docs/ --add-file="$PDF" \
  --prefix=ZaApIn/ HEAD

LIST=$(zipinfo -1 "$OUT")

grep -qE '(^|/)node_modules(/|$)' <<<"$LIST" && fail "archiwum zawiera node_modules"
BAD_ENV=$(grep -E '(^|/)\.env(\.[^/]*)?$' <<<"$LIST" | grep -vE '(^|/)\.env\.example$' || true)
[ -z "$BAD_ENV" ] || fail "archiwum zawiera pliki .env: $BAD_ENV"
grep -qx "ZaApIn/$PDF" <<<"$LIST" || fail "w archiwum brakuje $PDF"
grep -qE '^ZaApIn/backend/db/migrations/[^/]+\.sql$' <<<"$LIST" || fail "w archiwum brakuje migracji backend/db/migrations/*.sql"

echo "Gotowe: $OUT ($(wc -l <<<"$LIST") wpisów, $(du -h "$OUT" | cut -f1))"
