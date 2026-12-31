# SaharaSystem · 29 Desember 2026

Migrasi ENUM dapat mengubah checksum fisik meski isi sama. Uji EXCEPT ALL dua arah per kolom biner. Jangan keluarkan nilai identitas ke log.

[Rujukan aktif](../../PRD.md)

## Menjalankan Vite dua kali

Vite 8.4.4 menolak proses dev kedua untuk proyek dan mode yang sama. Jalankan `npm.cmd run dev` di dua terminal secara berurutan setelah portal siap. Terminal kedua harus selesai dengan kode 0, menampilkan URL dan PID server pertama. Periksa bahwa halaman dan `/src/main.tsx` merespons HTTP 200. Uji lokal 30 Desember 2026 berhasil pada port 5173 dan salinan uji di port 63243.

`scripts/dev-local.ps1` memeriksa catatan di `apps/web/node_modules/.vite/lock`, proses Node dan HTML portal. Uji ulang jika format lock Vite, judul halaman atau lokasi cache berubah. Jika identitas server belum terkonfirmasi, skrip tetap menjalankan pemeriksaan bawaan Vite. Dua proses yang dimulai serentak sebelum portal siap masih bisa berbenturan.

## Regresi transaksi V11

Gunakan dua putaran berturut-turut dengan `node scripts/database-v11.mjs test ara_v11_test_185931` untuk membuktikan bahwa data transaksi uji tidak menetap. Periksa dengan `node scripts/database-v11.mjs check ara_dev` secara terpisah. Jangan menjalankan seed pada dev. `scripts/database-cases.mjs` menguji kunci penerima, versi pengingat, tautan, audit dan saldo PO. Tes tidak menjalankan pengirim pesan atau pekerja antrean.

Untuk pengulangan penerimaan PO, bandingkan referensi setelah memangkas spasi dengan daftar peristiwa dan riwayat penerimaan. Saat harga berubah, gunakan harga historis untuk unit yang sudah diterima. Pertahankan nilai angkut total sampai perhitungan rata-rata. Lihat U22 dan U44 dalam `apps/web/test/flows.test.mjs`. Biaya unit simulasi memakai rupiah bulat. Rekonsiliasi presisi penuh memakai MariaDB.


## Satu tag untuk banyak panduan

Pada konsolidasi PM dan PDev, simpan satu SKILL.md di akar setiap paket. Ubah panduan internal menjadi guide.md atau referensi bernama unik dan periksa juga tautan dari lampiran di luar folder modul. Uji daftar aktif dengan skills/list dan forceReload pada Codex untuk root proyek. Pada 30 Desember 2026 hasilnya enam skill lokal aktif dan nol galat. Uji terpisah dengan satu tag PM berhasil memilih panduan user story dan pengujian API. Pemeriksaan daftar saja belum membuktikan ketepatan pemilihan metode. Lihat [hasil instalasi](../../planning/InstalasiSkill/INSTALASI.md).

## D29 · Menjalankan uji di komputer 8 GB

Pakai tiga pekerja Playwright. Jangan jalankan lint, tipe atau browser lain bersamaan dengan suite E2E, dan jangan mengubah berkas uji atau folder build selama suite berjalan. Hapus laporan lama sebelum mulai supaya kegagalan memulai tidak terbaca sebagai lulus. Uji unit, lint dan tipe boleh berjalan bersama.

## D29 · Urutan CSS dan modul yang dimuat belakangan

CSS diimpor berurutan di `main.tsx`, sehingga halaman yang dimuat belakangan tidak mengubah urutan aturan. Blok `.night :is(...)` mengambil bobot tertinggi dari semua isinya, jadi menimpanya dengan pemilih `input` biasa tidak berhasil. Garis isian memakai variabel `--rim` di dalam blok itu.

## D31 · Variabel CSS yang bentrok

Cari nama variabel di semua berkas CSS sebelum mendaftarkannya, terutama lewat `@property`. Nama `--ink` untuk animasi menimpa warna teks utama dan membuat tema gelap tidak terbaca. Portal pemilik memuat perubahan langsung, jadi kesalahan sementara pun terlihat.

## D31 · Keadaan yang hilang saat tab berganti

Halaman dipasang ulang ketika `tab` di URL berubah. `useState` untuk panel yang isinya bisa mengganti tab akan kembali ke awal. Simpan dengan `useFilter`.
