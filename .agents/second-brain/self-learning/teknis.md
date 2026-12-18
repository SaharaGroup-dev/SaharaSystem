# Pelajaran teknis · 19 Desember 2026

**Demo tidak membuktikan otorisasi.** Prototipe V1 memiliki pemilih peran dan penyimpanan localStorage. Ini membantu simulasi alur tetapi tidak memverifikasi pembatasan data. Saat API tersedia, uji permintaan langsung memakai akun sintetis Leader A ke pesanan tim B, termasuk ekspor. Harapkan penolakan tanpa rincian sensitif. Catat hasil ketika tes benar-benar dijalankan.

**Toolchain lokal di PowerShell · 19 Desember 2026.** Node bawaan mesin adalah v26.13.1. Skrip `use-local-toolchain.ps1` mengaktifkan Node v24.23.0 dan pnpm 10.32.1 dalam satu proses dan `node scripts/check.mjs` menemukan 26 workflow. PowerShell bawaan menolak menjalankan berkas skrip melalui pemanggilan biasa. Mode `-ExecutionPolicy Bypass` pada proses PowerShell yang menjalankan skrip berhasil. Gunakan perintah di README dan uji dengan `node -v`, `pnpm.cmd -v`, serta `node scripts/check.mjs` pada terminal yang sama. Pilihan ini teruji pada Windows x64.

**Audit dependensi Prisma · 19 Desember 2026.** Audit awal produksi menemukan `effect@3.20.0` melalui `@prisma/config@7.10.1`. Override pnpm untuk jalur tersebut mengunci `effect@3.22.1`. Audit ulang dengan `pnpm audit --prod --audit-level high` selesai tanpa temuan. Saat memperbarui Prisma, periksa lockfile dan audit ulang untuk menentukan apakah override masih diperlukan. [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw)

**Mode dev dan build bersamaan · 19 Desember 2026.** Nest CLI menulis keluaran dev ke `apps/api/build` dan keluaran build ke `apps/api/dist`. Dengan direktori terpisah, Playwright berhasil menjalankan `pnpm dev` dan `pnpm start` dalam satu pengujian. Ulangi dengan `pnpm test:e2e` setelah mengubah direktori keluaran atau konfigurasi server.
