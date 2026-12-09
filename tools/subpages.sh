#!/bin/sh
# Rebuilds Finance (version 77) and Upstream (version 74) from the sibling project ../dw-category-pages into
# public/finance and public/upstream. Only on a machine that has that project; then commit and `npm run deploy`.
set -e
cd "$(dirname "$0")/.."
if [ ! -d ../dw-category-pages ]; then echo "../dw-category-pages is not on this machine: Finance and Upstream stay as they are in public/"; exit 0; fi
(cd ../dw-category-pages && npx tsc -b \
  && VITE_ONLY=77 npx vite build --outDir ../dw-today-politics/public/finance --emptyOutDir \
  && VITE_ONLY=74 npx vite build --outDir ../dw-today-politics/public/upstream --emptyOutDir)
echo "Finance and Upstream rebuilt in public/. Now: npm run deploy -- \"Finance/Upstream\""
