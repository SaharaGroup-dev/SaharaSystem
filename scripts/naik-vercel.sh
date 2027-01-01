#!/bin/bash
# Naikkan situs ke Vercel dari komputer ini, tanpa GitHub. Hanya berkas yang terlacak Git yang dikirim.
# Jalankan dari akar proyek: bash scripts/naik-vercel.sh
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .vercel/project.json ] || { echo 'Hubungkan dulu: vercel link'; exit 1; }
kirim=$(mktemp -d)
trap 'rm -rf "$kirim"' EXIT
git ls-files -z -- api apps packages scripts .gitignore .node-version .npmrc package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json vercel.json \
  ':!apps/api/test' ':!apps/web/test' | tar --null -T - -cf - | tar -xf - -C "$kirim"
mkdir "$kirim/.vercel" && cp .vercel/project.json "$kirim/.vercel/"
cd "$kirim" && vercel deploy --prod --yes
