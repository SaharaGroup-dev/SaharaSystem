# Menjalankan ARASS & Co

Di PowerShell dari root jalankan `npm.cmd run dev`, lalu buka http://127.0.0.1:5173. Perintah ini menyalakan MariaDB lokal, menyiapkan database, lalu menjalankan API dan web bersama.

Akun uji: `admin`, `cabang`, `leader`, `agen`, `agenmandiri`, `supplier`, dan `pelanggan`. Semua sandinya `123123`. Akun ini hanya ada di lingkungan uji. Satu browser memuat satu akun. Untuk mencoba pembeli dan Admin bersamaan, pakai jendela samaran.

Jika web sudah aktif di port yang diminta, perintah itu menampilkan alamat dan PID lalu selesai. Untuk memulai ulang, tekan Ctrl+C di terminal pertama lalu jalankan kembali.

Tanpa SMTP, email disimpan sebagai berkas di `.ara-local/surat`.

## Toolchain lokal

```powershell
. .\scripts\use-local-toolchain.ps1
pnpm.cmd install --frozen-lockfile
```

## Pemeriksaan

```powershell
pnpm.cmd check:workspace
pnpm.cmd lint
pnpm.cmd typecheck
pnpm.cmd build
pnpm.cmd check:build
pnpm.cmd test
pnpm.cmd test:e2e
pnpm.cmd db:validate
pnpm.cmd db:v11 check ara_dev
```

Uji API dan uji browser membuat database sendiri berawalan `ara_uji_` dan menghapusnya setelah selesai. Uji browser memakai hasil build, jadi jalankan `pnpm.cmd build` dulu.

## Database

MariaDB lokal terikat ke 127.0.0.1 port 13306. Skrip `scripts/start-local-db.ps1` menyalakannya. Cadangan terenkripsi dan latihan pemulihan memakai `scripts/cadangan.mjs`.

[Memasang ke Vercel](planning/BackendD33/PASANG.md) · [Progres](second-brain/progress/SEKARANG.md) · [Rujukan privat](PRD.md)
