#!/usr/bin/env bash
# Builds the site into dist/ for Cloudflare (devinterview3d.brewithaman.in).
set -euo pipefail
cd "$(dirname "$0")/.."
node tools/build_plan.mjs
node tools/check_practicals.mjs
rm -rf dist && mkdir dist
cp -r *.html assets data audio dist/
node tools/build_lessons.mjs dist/data/lessons.json
V="${WORKERS_CI_COMMIT_SHA:-$(git rev-parse HEAD)}"; V="${V::8}"
find dist -maxdepth 1 -name '*.html' -exec sed -i "s/__V__/$V/g" {} +
find dist/assets/js -name '*.js' -exec sed -i "s/__V__/$V/g" {} +
echo "Built dist/ ($V)"
