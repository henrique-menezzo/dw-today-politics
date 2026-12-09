#!/bin/sh
# Builds Today + Politics and pushes the build (only the build) to the public repo that serves
# henrique-menezzo.github.io/dw-today-politics. The source and the Figma exports stay on this machine.
set -e
cd "$(dirname "$0")/.."
node tools/assets.cjs
npx tsc --noEmit -p .
VITE_PUNCH=1 npx vite build --outDir dist-punch --emptyOutDir
cd dist-punch
touch .nojekyll
rm -rf ./.git
git init -q -b main
git add -A
git commit -qm "Punch, Opinion exploration ($(date +%Y-%m-%d))" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push -qf "https://x-access-token:$(gh auth token -u henrique-menezzo 2>/dev/null || gh auth token)@github.com/henrique-menezzo/dw-punch.git" main
rm -rf ./.git
echo "Published: https://henrique-menezzo.github.io/dw-punch/"
