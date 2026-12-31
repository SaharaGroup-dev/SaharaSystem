# D30 · Backend

**Status: usulan, menunggu persetujuan pemilik.** Disusun 31 Desember 2026 setelah [D29](../PembenahanD29/STATUS.md) selesai. Belum ada kode, skema atau database yang berubah.

Tujuan: alur D29 yang sekarang hanya hidup di tab browser disimpan di server, dengan hak akses, stok dan uang yang diperiksa server.

## Keadaan sekarang

| Bagian | Temuan |
|---|---|
| API | Hanya login, akun dan cek status. Modul login hanya aktif pada `NODE_ENV=test` dengan database uji khusus |
| Tabel login | API memakai 10 tabel transisi lama. Tabel `accounts`, `login_identities`, `sessions` dan `role_periods` dari skema 3.2 belum dipakai |
| Skema 3.2 | 109 tabel sudah ada untuk produk, stok, pesanan, pembelian, uang, pesan dan audit. Tabel `request_keys` dan `outbox` juga sudah ada untuk mencegah proses ganda dan mengirim pesan |
| Belum ada di skema | Shift kasir, merchant dan tagihan QRIS, jurnal, tutup bulan, saldo awal, tagihan supplier |
| Perlu disesuaikan | Pembayaran PO belum punya nomor referensi dan alasan. Pesan belum punya tautan ke pesanan |
| Aturan bisnis | Sudah tertulis dan diuji di web (`domain`, `stock`, `purchasing`, `finance`, `journal`, `messaging`, `audit`), tetapi bekerja pada satu objek di memori |

## Pendekatan

1. Dikerjakan per irisan dari layar sampai database. Setiap irisan bisa dipakai dan diuji sebelum lanjut.
2. Server menjadi satu-satunya penentu harga, stok, hak akses dan status. Hitungan murni, seperti harga dan jurnal, dipakai bersama supaya web dan server tidak berbeda angka.
3. Setiap perintah yang mengubah uang atau stok berjalan dalam satu transaksi database, mengunci baris stok, memakai kunci permintaan sekali proses, dan menulis jejak audit.
4. Simulasi tetap tersedia sebagai mode terpisah. Data contoh tidak dipindahkan ke database server.
5. Perubahan skema hanya menambah. Diuji di database uji kosong dan salinan, lalu diterapkan ke `ara_dev` setelah pemilik setuju.

## Tahap

| Tahap | Isi | Bukti selesai |
|---|---|---|
| 1 · Fondasi dan login | Modul login pindah ke tabel 3.2. Hak akses per role di server. Batas percobaan disimpan bersama. Bentuk galat seragam. Halaman login, lupa sandi dan ganti sandi tersambung | Tujuh role masuk lewat server. Permintaan ke data orang lain ditolak. Tautan reset tidak bisa dipakai dua kali |
| 2 · Produk, harga dan stok | Katalog, harga per role, saldo, mutasi, karantina, opname, penyimpanan foto lokal | Dua permintaan serentak untuk barang terakhir hanya satu yang berhasil. Nilai stok cocok dengan mutasi |
| 3 · POS | Tabel shift, penjualan, struk, void dan retur sebagian | Permintaan yang diulang tidak membuat nota ganda. Kas shift cocok |
| 4 · Pesanan | Checkout, tinjau, pembayaran, kirim, terima, retur, refund. Penjadwal untuk pengingat dan batas 72 jam | Alur penuh lintas akun di browser berbeda. Stok lepas saat batal |
| 5 · Pembelian | PO banyak produk, penerimaan, tagihan, pembayaran | Pesanan, penerimaan dan tagihan cocok. Selisih meminta alasan |
| 6 · Keuangan | Jurnal, neraca saldo, tutup bulan, jejak audit yang tidak bisa diubah pengguna | Debit sama dengan kredit untuk setiap kejadian. Bulan tertutup menolak perubahan |
| 7 · Mitra dan komunikasi | Undangan, pengajuan, perpindahan, paket, percakapan, siaran, notifikasi | Mitra hanya bisa membaca percakapannya sendiri |
| 8 · Siap rilis | CSP, CI, cadangan dan uji pemulihan, pemantauan, uji beban, email, WhatsApp dan QRIS asli | Daftar [SIAP-PRODUKSI](../PembenahanD29/SIAP-PRODUKSI.md) terpenuhi |

Tahap 1 sampai 7 cukup memakai MariaDB lokal yang sudah disiapkan proyek. Email reset ditangkap secara lokal, tidak dikirim keluar.

## Yang perlu dari pemilik

| Kapan | Keputusan |
|---|---|
| Sebelum tahap 1 | Izin mengubah aturan "portal berjalan mandiri" di `.agents/AGENTS.md`, karena web akan tersambung ke API lokal |
| Sebelum tahap 6 | Finance menetapkan tanggal pengakuan, pajak dan ongkos angkut PO |
| Sebelum tahap 8 | Server atau hosting, domain, penyedia QRIS, email dan WhatsApp |

## Risiko

| Risiko | Penanganan |
|---|---|
| Angka web dan server berbeda selama peralihan | Contoh hitung yang sama dijalankan di kedua sisi |
| Sebagian layar memakai server dan sebagian masih simulasi | Mode server hanya menampilkan modul yang sudah tersambung |
| Migrasi merusak data dev | Cadangan dan uji di salinan sebelum diterapkan |
| 129 berkas D29 belum di-commit | Disarankan di-commit dulu ke cabang terpisah sebelum tahap 1 |
