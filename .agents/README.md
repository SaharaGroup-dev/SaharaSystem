# Menjalankan ARASS & Co

Di PowerShell dari root gunakan `npm.cmd run dev`. Buka http://127.0.0.1:5173 untuk web utama, lalu tekan **Masuk**. Daftar akun contoh dan sandinya ada di halaman masuk. Di dalam portal, **Ganti peran** berpindah akun dengan cepat. Gunakan data sintetis dan lampiran contoh saja. Data tersimpan di browser ini dan sama di semua tab, jadi pembeli dan Admin bisa dibuka berdampingan. Pakai **Atur ulang data simulasi** di halaman masuk untuk mengulang. Web mandiri tidak memerlukan API atau database.

Jika portal sudah aktif di port yang diminta, `npm.cmd run dev` menampilkan alamat dan PID lalu selesai. Server tetap berjalan di terminal pertama. Untuk memulai ulang, tekan Ctrl+C di terminal pertama lalu jalankan kembali perintah tersebut.

## Toolchain lokal

```powershell
. .\scripts\use-local-toolchain.ps1
pnpm.cmd install --frozen-lockfile
pnpm.cmd --filter @ara/web dev
```

## Pemeriksaan

```powershell
pnpm.cmd check:workspace
pnpm.cmd lint
pnpm.cmd typecheck
pnpm.cmd build
pnpm.cmd check:build
pnpm.cmd test:web
pnpm.cmd test:e2e
pnpm.cmd db:validate
pnpm.cmd --filter @ara/api exec prisma migrate status
pnpm.cmd db:v11 check ara_dev
```

Untuk regresi autentikasi isolasi gunakan `pnpm.cmd db:v11 auth ara_v11_auth_185931` setelah build API. Skema uji transaksi terpisah menggunakan `pnpm.cmd db:v11 seed ara_v11_test_185931` kemudian `pnpm.cmd db:v11 test ara_v11_test_185931`. Kedua nama menunjuk database latihan lokal yang sudah dimigrasikan di mesin ini. Jangan gunakan seed pada dev.

## Database

MariaDB portabel terikat ke loopback port 13306. Jika diperlukan jalankan `scripts/start-local-db.ps1`. Pertahankan .env lokal dan database shadow terpisah. Sebelum migrasi, ambil dump dan validasi pemulihan terisolasi. Ikuti [rujukan privat](PRD.md). Migrasi baru menghentikan pensiun tabel bisnis bila masih berisi baris. Identitas lama di tabel transisi menunggu pemetaan email terverifikasi. Akses akun lama hanya diuji di database sintetis.

[Progres](second-brain/progress/SEKARANG.md) · [Laporan](planning/RenovasiV11/STATUS.md)
