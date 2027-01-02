# ARA Innovation · 2 Januari 2027

- `packages/core` memuat aturan bisnis. Web dan server memakai kode yang sama.
- `apps/web` adalah React dan Vite. Data diambil dari server setiap 20 detik dan setelah setiap perubahan.
- `apps/api` adalah NestJS. Setiap perubahan adalah perintah bernama di `packages/core/src/commands.ts`, dijalankan dalam satu transaksi.
- `api/index.js` dan `vercel.json` memasang API sebagai satu Function di Vercel.
- MariaDB menyimpan semuanya. Prisma hanya dipakai untuk migrasi.

[Keputusan D33](keputusan.md) · [Cara memasang](../../planning/BackendD33/PASANG.md) · [Rujukan aktif](../../PRD.md)
