# ARA Innovation

Workspace pengembangan Sistem Penjualan Mitra dan Komisi untuk Pak Rezqi. Spesifikasi ada di [PRD.md](PRD.md). Panduan antarmuka dan referensi prototipe ada di [desain.md](desain.md). Fondasi lokal menyediakan kerangka React kosong dan endpoint health untuk memeriksa koneksi API.

## Menjalankan di VS Code

Buka folder yang berisi `AGENTS.md`, lalu jalankan dari terminal PowerShell di root.

```powershell
powershell.exe -NoProfile -NoExit -ExecutionPolicy Bypass -File .\scripts\use-local-toolchain.ps1
```

Jalankan perintah berikut di shell yang dibuka oleh skrip.

```powershell
pnpm.cmd install --frozen-lockfile
if (!(Test-Path .env)) { Copy-Item .env.example .env }
pnpm.cmd dev
```

Skrip toolchain memakai npm untuk memasang Node dan pnpm dari versi yang dikunci. Binari tersimpan di `.ara-local` dan hanya ditambahkan ke PATH terminal saat skrip berjalan. Jalankan skrip lagi di terminal baru. Di sistem lain, gunakan Node yang ditetapkan di [.node-version](../.node-version) dan pnpm yang ditetapkan di `package.json`.

| Akses lokal | URL |
| --- | --- |
| React melalui Vite | http://127.0.0.1:5173 |
| API health | http://127.0.0.1:3000/api/health |
| Swagger dalam mode dev | http://127.0.0.1:3000/api/docs |
| React hasil build dan API dalam satu origin | http://127.0.0.1:3000 |

Untuk memeriksa hasil build, hentikan mode dev lalu jalankan `pnpm.cmd build` dan `pnpm.cmd start`. API dan Vite bind ke loopback. Atur `API_PORT` dan `WEB_PORT` di `.env` bila port bawaan terpakai. Health memeriksa proses HTTP. Koneksi Prisma diperiksa dengan perintah tersendiri.

## Database development

Windows x64 dapat menggunakan MariaDB portabel tanpa service Windows. Dari root jalankan:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-local-db.ps1
pnpm.cmd db:validate
pnpm.cmd db:check
```

Skrip menyiapkan MariaDB 11.4.10 di `.ara-local`, mengikat server ke `127.0.0.1:13306` dan membuat `ara_dev` serta `ara_dev_shadow` dengan akun aplikasi khusus. Simpan `.env` bersama konfigurasi lokal di mesin yang sama. Jalankan skrip lagi jika server berhenti. Log server ada di `.ara-local/mariadb-error.log`.

Jika memakai server MySQL atau MariaDB sendiri, siapkan database development khusus bernama `ara_dev` di loopback, dengan InnoDB sebagai mesin penyimpanan bawaan. Isi `DATABASE_URL` dengan pengguna khusus non-root. Enkode karakter khusus pada bagian kredensial URL. Untuk `prisma migrate dev`, siapkan database shadow terpisah dan kosong memakai `SHADOW_DATABASE_URL`. Skema awal belum berisi tabel bisnis. `prisma migrate status` akan melaporkan database belum dikelola Prisma Migrate sampai migrasi pertama diterapkan. Jalankan migrasi pertama setelah model data disepakati.

## Pemeriksaan

```powershell
pnpm.cmd check:workspace
pnpm.cmd lint
pnpm.cmd typecheck
pnpm.cmd test
pnpm.cmd build
pnpm.cmd check:build
pnpm.cmd audit --prod --audit-level high
pnpm.cmd exec playwright install chromium
pnpm.cmd test:e2e
```

Playwright menjalankan server pengembangan dan build di port 3101, 5101, dan 3102. Untuk memakai Chrome yang sudah terpasang, atur `$env:ARA_BROWSER_CHANNEL = 'chrome'` di terminal pengujian, atau gunakan `'msedge'` untuk Edge. Hasil pengujian aktual ada di [VERIFIKASI.md](second-brain/progress/VERIFIKASI.md).

Jalankan `k6 run tests/health.k6.js` ketika API tersedia di port 3000 untuk memeriksa skenario smoke endpoint health. Jika memakai binari portabel yang disiapkan di workspace Windows ini, jalankan `& .\.ara-local\k6-v2.4.0-windows-amd64\k6.exe run tests/health.k6.js`. Pengukuran kapasitas alur bisnis dijadwalkan setelah alur inti tersedia.

## Serah terima antaragen

Mulai dari [AGENTS.md](AGENTS.md), [status terakhir](second-brain/progress/SEKARANG.md) dan [backlog](second-brain/progress/BACKLOG.md). Jika agen tidak mendeteksi skill otomatis, buka [SKILL.md](skills/engineering-workflows/SKILL.md) langsung dari proyek. Catat mulai, perkembangan, hasil atau hambatan setiap tugas dengan `node scripts/log.mjs`.

Jalankan satu pemantau per workspace melalui **Terminal → Run Task → ARA · Pantau perubahan** atau `pnpm.cmd watch:progress` di terminal khusus. Bila pemantau sudah berjalan dari sesi setup, gunakan proses itu selama masih aktif. Lihat [panduan Second Brain](second-brain/README.md) untuk format catatan dan perpindahan akun. Bawa file proyek terbaru termasuk file tersembunyi dan catatan yang belum masuk Git. Pasang ulang toolchain dan dependensi dari versi terkunci di mesin tujuan. Pindahkan konfigurasi rahasia melalui jalur terpisah.
