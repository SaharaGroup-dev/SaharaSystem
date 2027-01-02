#!/bin/bash
# Naikkan situs ke Vercel dari komputer ini, tanpa GitHub. Yang dikirim hanya kode, termasuk berkas baru yang belum di-commit.
# Berkas yang diabaikan Git, seperti rahasia, tidak ikut. Berkas yang sudah dihapus tetapi belum di-commit dilewati.
# Jalankan dari akar proyek: bash scripts/naik-vercel.sh
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .vercel/project.json ] || { echo 'Hubungkan dulu: vercel link'; exit 1; }
kirim=$(mktemp -d)
trap 'cd /; rm -rf "$kirim" 2>/dev/null || { sleep 3; rm -rf "$kirim"; } || echo "Hapus sendiri: $kirim"' EXIT
git ls-files -z --cached --others --exclude-standard -- api apps packages scripts .gitignore .node-version .npmrc package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json vercel.json \
  ':!apps/api/test' ':!apps/web/test' | while IFS= read -r -d '' berkas; do if [ -e "$berkas" ]; then printf '%s\0' "$berkas"; fi; done \
  | tar --null -T - -cf - | tar -xf - -C "$kirim"
mkdir "$kirim/.vercel" && cp .vercel/project.json "$kirim/.vercel/"
cd "$kirim" && vercel deploy --prod --yes
