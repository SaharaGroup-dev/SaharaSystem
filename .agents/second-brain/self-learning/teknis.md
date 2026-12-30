# SaharaSystem · 29 Desember 2026

Migrasi ENUM dapat mengubah checksum fisik meski isi sama. Uji EXCEPT ALL dua arah per kolom biner. Jangan keluarkan nilai identitas ke log.

[Rujukan aktif](../../PRD.md)

## Regresi transaksi V11

Gunakan dua putaran berturut-turut dengan `node scripts/database-v11.mjs test ara_v11_test_185931` untuk membuktikan bahwa data transaksi uji tidak menetap. Periksa dengan `node scripts/database-v11.mjs check ara_dev` secara terpisah. Jangan menjalankan seed pada dev. `scripts/database-cases.mjs` menguji kunci penerima, versi pengingat, tautan, audit dan saldo PO. Tes tidak menjalankan pengirim pesan atau pekerja antrean.

Untuk pengulangan penerimaan PO, bandingkan referensi setelah memangkas spasi dengan daftar peristiwa dan riwayat penerimaan. Saat harga berubah, gunakan harga historis untuk unit yang sudah diterima. Pertahankan nilai angkut total sampai perhitungan rata-rata. Lihat U22 dan U44 dalam `apps/web/test/flows.test.mjs`. Biaya unit simulasi memakai rupiah bulat. Rekonsiliasi presisi penuh memakai MariaDB.
