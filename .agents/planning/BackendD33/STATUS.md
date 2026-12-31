# Status D33 · 31 Desember 2026

[Rencana](RENCANA.md) · [Cara memasang](PASANG.md)

| Tahap | Keadaan |
|---|---|
| 0 · Persiapan | Selesai di lokal. Paket Vercel diuji terpisah di Windows. Vercel dan Railway sungguhan belum dicoba |
| 1 · Akun dan login | Selesai. Google dan email sungguhan menunggu kunci dari pemilik |
| 2 · Katalog dan web utama | Selesai. Teks Privasi dan Syarat masih draf |
| 3 · Pesanan dan pembayaran | Selesai |
| 4 · POS | Selesai |
| 5 · Pembelian dan keuangan | Selesai. Belum disalin ke tabel 3.2 |
| 6 · Mitra, pesan, kutipan | Selesai. Kutipan di produksi menunggu persetujuan |
| 7 · Keamanan | Perlindungan terpasang. Tinjauan kode 31 Desember tidak menemukan celah tinggi atau sedang. Situs online belum diuji |
| 8 · Rilis | Demo dibersihkan, cadangan, pemulihan, dan uji beban lulus di lokal |

## Uji otomatis

31 Desember 2026, versi terakhir. Aturan bisnis 147 lulus, API 24 lulus. Uji browser penuh: desktop 132 dan HP 131 lulus. Tiga kegagalan (dua uji) berasal dari pemeriksaannya sendiri, sudah dibetulkan, lalu lulus saat diulang. Enam dilewati karena khusus untuk ukuran layar lain.

## Uji beban

`node tests/beban.mjs`, 20 pembeli bersamaan dengan 1.000 pesanan lama, di komputer lokal:

| | p95 | Target PRD |
|---|---|---|
| Baca | 254 ms | 1 detik |
| Simpan | 981 ms | 2 detik |

357 permintaan berhasil semua dan tidak ada nomor pesanan ganda. Perubahan dijalankan bergiliran, jadi angka ini perlu diukur lagi setelah database berada di Railway.

## Dari pemilik

- Akun Vercel Pro dan Railway, serta domain.
- Google Client ID dan Secret, email pengirim (SMTP).
- Harga per peran, HPP, stok awal, nomor CS, rekening, gambar QRIS, dan ongkir.
- Persetujuan teks Privasi dan Syarat.
- Aturan tanggal pengakuan dan pajak dari Finance.
- Orang yang memeriksa daftar kutipan.
