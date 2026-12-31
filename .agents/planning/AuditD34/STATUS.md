# Status D34 · Audit global setelah renovasi

Mulai 31 Desember 2026. Cabang `audit-d34`, commit lokal per tahap, tanpa push. Rencana lengkap ada di [RENCANA.md](RENCANA.md).

| Tahap | Keadaan |
|---|---|
| 0 · Patokan | Berjalan |
| 1 · Temuan awal | Berjalan |
| 2 · Pemeriksaan otomatis | Belum |
| 3 · Alur kerja per siklus | Belum |
| 4 · Kecepatan | Belum |
| 5 · Standar dan dokumen | Belum |

## Skill yang dipakai

| Tahap | Skill dan bagiannya |
|---|---|
| 0, 1, 2, 4 | `engineering-workflows`: `baseline.md` (bukti gagal dulu, ubah sekecil mungkin, uji ulang) |
| 1, 2, 3 | `ui-ux-pro-max`: aksesibilitas, sentuhan, formulir dan umpan balik, navigasi. Hanya untuk web kerja |
| Web utama | `taste-skill`: bagian redesign yang mempertahankan merek, gerak, dan reduced motion. Hanya untuk web utama |

## Permintaan pemilik selama audit

- Semua Mitra dibuka sebagai Hierarki dua panel. Di HP panel kiri menjadi baris cabang yang bisa digeser, isinya tepat di bawahnya. Menggantikan D33 yang memulai dari Daftar.
- Web utama: satu gerakan gulir selalu satu bagian, tetap halus. Menggantikan D33 yang membolehkan gulir cepat melewati beberapa bagian. Perbaikan pertama masih bocor 2 sampai 6 bagian saat roda diputar cepat. Aturannya ditulis ulang tanpa bergantung pada jeda antar takik, dan berlaku juga saat gerak dikurangi.
- Web utama: tombol Kembali ke atas.
- Tombol Daftar sebagai mitra tampil untuk semua, termasuk yang sedang masuk.

## Temuan tambahan selama pemeriksaan

Tingkat: A menghalangi, B mengganggu, C kosmetik. Semuanya sudah diperbaiki kecuali disebut lain.

| # | Tingkat | Temuan | Perbaikan dan bukti |
|---|---|---|---|
| 14 | A | 19 formulir mengira perintah yang ditolak sudah tersimpan. Draf dihapus dan galat hanya lewat 4 detik | Galat tetap di bawah tombol, draf dijaga. `apps/web/test/formulir.test.mjs`, `d34.spec.ts` |
| 15 | A | Server menerima pengeluaran dari Supplier walau halamannya tidak ada | `keeper` di `commands.ts`, `akses.test.mjs` |
| 16 | A | Akun yang dibatasi masih bisa membuat dan membatalkan QRIS pesanan | `party` di `commands.ts`, `akses.test.mjs` |
| 17 | A | Kelola akun gagal tampil karena impor `MailIssues` hilang | Impor ditambah, `accounts.spec.ts` |
| 18 | B | Galat lama hilang saat dicoba lagi, formulir bergeser, klik kedua mengenai isian lain | Tempat galat dipertahankan selama menunggu, `d34.spec.ts` |
| 19 | B | Isian teks tanpa batas panjang, pesan server teknis | Batas di isian dan pesan jelas di `shape.ts` |
| 20 | B | Ekspor Excel terlihat mati saat pertama ditekan | Tombol menunjukkan Menyiapkan |
| 21 | C | Teks 10 dan 11 px, target sentuh di bawah 44 px | Paling kecil 12 px dan 44 px |

Dugaan yang tidak terbukti: bukti PDF yang ditolak Chrome karena `sandbox` (temuan 7). Perlindungannya dibiarkan.

## Pemeriksa yang bisa diulang

- `node tests/audit/halaman.mjs <hp|pc> [port] [peran|semua] [contoh|kosong|besar]`
- `node tests/audit/tombol.mjs <hp|pc> [port] [peran] [halaman]`
- `packages/core/test/akses.test.mjs`: 82 perintah kali 7 peran
