#!/bin/sh
# Builds the sponsored category pages (Faith x Hallow, Economy x Birch Gold, Sports x DraftKings, Lifestyle x Good Ranchers)
# and pushes the build (only the build) to henrique-menezzo.github.io/dw-sponsored-categories. NOT run yet: needs his OK.
set -e
cd "$(dirname "$0")/.."
node tools/assets.cjs
npx tsc --noEmit -p .
VITE_IDEAS=1 npx vite build --outDir dist-ideas --emptyOutDir
cd dist-ideas
touch .nojekyll
rm -rf ./.git
git init -q -b main
git add -A
git commit -qm "Sponsored category pages ($(date +%Y-%m-%d))" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push -qf "https://x-access-token:$(gh auth token -u henrique-menezzo 2>/dev/null || gh auth token)@github.com/henrique-menezzo/dw-sponsored-categories.git" main
rm -rf ./.git
echo "Published: https://henrique-menezzo.github.io/dw-sponsored-categories/"
