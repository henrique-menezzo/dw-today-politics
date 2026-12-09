#!/bin/sh
# Saves the code to main and GitHub Actions publishes the site (henrique-menezzo.github.io/dw-today-politics)
# about 2 minutes later. Use: npm run deploy -- "what changed"
# Anyone with write access can run it; it brings in the others' changes before pushing.
set -e
cd "$(dirname "$0")/.."
MSG="${1:-Update the site}"
# the Figma images go from raw/ to public/fc/ only on the machine that has raw/ (it stays out of git)
if [ -d raw/json ]; then node tools/assets.cjs; fi
npx tsc --noEmit -p .
git add -A
if ! git diff --cached --quiet; then
  if [ -n "$CLAUDECODE" ]; then git commit -qm "$MSG" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
  else git commit -qm "$MSG"; fi
fi
git pull -q --rebase origin main
git push -q origin main
echo "Pushed. The site updates in about 2 minutes: https://henrique-menezzo.github.io/dw-today-politics/"
echo "Progress: https://github.com/henrique-menezzo/dw-today-politics/actions"
