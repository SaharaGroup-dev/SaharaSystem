# Perbaikan alur SaharaSystem · 30 Desember 2026

## Dasar keputusan

[D18](../../second-brain/core/keputusan.md) dan [register desain](../../../design-procedure/riwayat/keputusan.md). Respons publik HTTP 200 dua kali. Empat CSS dan sembilan JS publik sama per byte dengan V11 privat. Implementasi memakai React dan state sesi. Rujukan dan bukti privat ada di D:/SaharaSystem-Private/Perbaikan-20261230-162343. Audit awal ada di direktori sejajar Audit-20261230-144151.

## Alur menurut akun

| Akun | Tujuan dan langkah | Risiko yang diperiksa |
| --- | --- | --- |
| Admin Pusat | Pesanan → Pesanan Baru atau tab antrean. POS, inventori, laporan, voucher, komunikasi, akses, PO dan profil | Stok pusat, hak voucher, pengulangan permintaan, risiko pengiriman ganda |
| Kepala Cabang | POS cabang, pesanan masuk, restok pusat, voucher dan Kotak Masuk | Stok cabang, rekap, retur, refund dan pengingat |
| Leader | POS pribadi, katalog, restok, tim, Kotak Masuk | Perpindahan cabang, cakupan tim dan penerima siaran |
| Agen Terafiliasi | POS pribadi, katalog cabang, paket, restok dan Kotak Masuk | Keranjang, biaya, stok dan hak akses pribadi |
| Agen Independen | POS pribadi, katalog pusat, pesanan, inventori dan Kotak Masuk | Pemisahan akun serta riwayat |
| Supplier | Penawaran, katalog, PO, penerimaan, pembayaran dan notifikasi | Akses hanya PO terkait, tanpa kasir atau siaran mitra |
| Pelanggan | Masuk, daftar, pemulihan, katalog, keranjang, checkout, biaya kirim, pesanan dan akun | Tautan katalog baru, alamat, telepon, kode pos, persetujuan harga, privasi |

## Skenario penerimaan dan pemulihan

- Kasir memilih produk dan jumlah, mengisi label opsional lalu menahan atau membayar. Tahan tidak mengurangi stok. Untuk melanjutkan transaksi lain, pilih simpan atau kosongkan keranjang aktif. Periksa harga dan ketersediaan lagi. Tunai perlu bukti konfirmasi dari pengguna. Transfer masuk verifikasi terpisah. Hanya transaksi selesai masuk riwayat. Cetak ulang memakai identitas transaksi awal. Opname mengusulkan selisih di kasir yang sama.
- Pelanggan memeriksa alamat sebelum checkout. Kirim membutuhkan penerima, telepon, alamat, wilayah dan kode pos. Mitra dapat memilih lokasi pengambilan. Ongkir yang belum diketahui ditandai sementara. Perubahan nilai membatalkan centang persetujuan. Barang retur memerlukan bukti dan penjual mengonfirmasi penerimaan. Riwayat menyimpan penanggung ongkir, nilai jika diisi, keputusan dan bukti.
- Pusat memilih satu kontak atau beberapa penerima, menulis pesan, melihat pratinjau dan mengonfirmasi jumlah akun aktif unik. Riwayat memisahkan terkirim dan dibaca. Mitra hanya melihat siaran sendiri dan dapat menghubungi CS secara simulasi. Pengiriman nyata, balasan internal dan penjadwalan tidak diaktifkan.
- PO menghasilkan salinan PDF per versi serta ringkasan untuk kontak yang tersedia. Revisi menandai salinan sebelumnya. Tautan simulasi dibuka sebagai Supplier terkait di tab yang sama.
- Lonceng mempertahankan URL dan fokus. Grafik mendukung titik data, panah, Enter dan sentuh. Kembali ke Beranda memulihkan posisi pintasan. Hari besar memakai kalender WIB dari [SKB 2026](https://www2.kemenkopmk.go.id/sites/default/files/pengumuman/2025-09/SKB%20Libur%20Nasional%20dan%20Cuti%20Bersama%20Tahun%202026.pdf#page=3) dan [SKB 2027](https://www2.kemenkopmk.go.id/sites/default/files/pengumuman/2026-09/SKB%20Libur%20Nasional%20dan%20Cuti%20Bersama%20Tahun%202027.pdf#page=4). Perbarui bila ketetapan berubah.

## Data dan batas uji

Backup dev-before.sql dan dev-before.sha256 privat. Pemulihan diverifikasi di ara_v11_restore_20261230162343 sebelum perubahan. Migrasi 20261230164000_guard_integrity diterapkan pada clone dan ara_dev. Prisma melaporkan 8 migrasi, tanpa selisih. Checksum tabel awal selain metadata Prisma dan trigger awal tetap sama. Seed dua kali, pengujian ledger dan 12 kasus negatif berjalan di ara_v11_test_20261230162343. Autentikasi diuji di ara_v11_auth_20261230162343. Lima akun lama tetap di area transisi privat. Tidak ada seed di dev.

Pengamanan berlaku pada kasus yang diuji. Validasi lengkap seluruh domain status ERD, persistensi lintas perangkat, kunci stok antar kasir server, dokumen publik, pengiriman, pembayaran dan autentikasi terintegrasi memerlukan tindak lanjut terpisah. QRIS tetap eksperimen. Demo menggunakan sessionStorage per tab. Menutup tab dapat menghapus transaksi.

## Inventaris perubahan

| Path | Tindakan dan hasil |
| --- | --- |
| apps/web/src/main.tsx, home.tsx, ui.tsx | Pulihkan posisi, simpan persona pertama, buka dialog notifikasi di dekat lonceng, atasi klik kedua setelah dialog menghilang |
| apps/web/src/directory.tsx, styles.css | Tooltip aktif per titik, hover, panah, sentuh, animasi dan tata letak responsif |
| apps/web/src/pos.tsx, shop.tsx, domain.ts | Pisahkan kasir dari katalog. Hapus layar pemilihan sumber dan gaya kasir lama. Tambahkan penahanan, pemeriksaan ulang, konfirmasi pembayaran, riwayat, alamat, bukti retur dan perlindungan alokasi |
| apps/web/src/communication.tsx, people.tsx | Kontak, siaran, bukti baca, privasi, rekening dan notifikasi |
| apps/web/src/office.tsx, documents.tsx | Arahkan opname ke kasir, tampilkan versi PDF PO dan kontak yang tersedia |
| apps/api/prisma/migrations/20261230164000_guard_integrity/migration.sql | Tambahkan CHECK dan trigger MariaDB lewat migrasi maju. Tidak ada perubahan model Prisma yang diperlukan untuk trigger |
| scripts/database-v11.mjs | Susun lima harga sebelum publikasi. Periksa penolakan status, harga, alokasi, penerbitan dan penempatan yang salah |
| tests/portal.spec.ts, apps/web/test/flows.test.mjs | Tambahkan regresi dan perbarui ekspektasi yang digantikan oleh D18 |
| playground/README.md, playground/QRIS/*.md | Tandai batas eksperimen. Pertahankan isi teknis pengguna |
| design-procedure, .agents/second-brain | Catat keputusan, hasil dan serah terima |

Pencarian lanjutan tersimpan pada konteks.csv privat. Kecocokan di migrasi historis tetap demi checksum. Istilah generik di pustaka skill tidak menentukan aturan bisnis. Dua entri progres lama menggambarkan alur opname sebelum D18. Penolakan sumber transaksi yang tidak valid dan tes ketiadaan pilihan tetap diperlukan. Tidak ada menu atau logika imbalan jaringan aktif yang ditemukan. Tidak ada staging, push, perubahan Sites atau endpoint baru.

## Tindak lanjut audit

| Kasus | Bukti terbatas pada perilaku berikut |
| --- | --- |
| U27 dan U63 | Jam WIB, keseragaman lintas akun dan pengingat P/K/L setelah restok lunas dibatalkan dan direfund |
| U30 dan U58 | Alokasi ulang memakai perintah dan revisi invoice. Database menolak tujuan, nominal dan penerbitan ulang yang salah |
| U36 | Konteks kosong pada katalog, refresh keranjang, tetap sebagai pelanggan ketika URL diganti |
| U54 | Tombol Kembali ke Beranda memulihkan posisi dengan toleransi 2 piksel |
| U57 | Tolak harga nol serta penghapusan salah satu tingkat saat aktif |
| U61 | Tenggat, bukti pengajuan, ongkir oleh penjual, konfirmasi penerimaan, karantina, refund dan penggantian simulasi |

Lihat tindak-lanjut-U01-U63.csv privat. Kolom putusan lama mempertahankan kesimpulan audit sebelumnya. Referensi tes tidak membuktikan seluruh syarat tiap nomor, terutama kasus dengan ketergantungan server.

## Pemeriksaan tampilan

Buka visual.html di direktori privat tadi. Pilih layar dan tema lalu tekan Lihat selisih. Berkas release-pixels.csv memuat jumlah piksel dan persentase tiap pasangan. Folder release-390x844 dan release-1440x900 berisi gambar acuan, hasil dan selisih. Bukti interaksi tersimpan dalam popup-390.png, grafik-390.png, keranjang-390.png dan padanan 1440.

| Sampel | Piksel sama |
| --- | ---: |
| Beranda pusat | 76,46% |
| Akses dan rekening | 88,69% |
| Katalog pelanggan | 74,75% |
| Pesanan Baru | 23,95% |
| POS pusat | 56,84% |
| POS cabang | 45,77% |
| Komunikasi | 54,66% |
| Riwayat Siaran | 66,10% |

Sampel 8 layar × 2 ukuran × 2 tema. Seluruh 32 pasangan berbeda dan pemeriksa visual keluar dengan kode 1. Piksel sama berbobot luas gambar mencapai 57,57% dari 53,19% pada iterasi awal sampel ini. Kelompok Beranda, Akses, Katalog 79,20%. Kelompok dengan revisi pemilik pada Pesanan Baru, POS dan Komunikasi 45,16%. Angka mencakup perubahan yang disetujui, data demo, panjang halaman dan ketidaksesuaian tata letak. Angka tidak mengukur keseluruhan produk. Performa cabang, panjang kartu aktivitas, teks, jumlah notifikasi serta susunan daftar tetap berbeda dari acuan. Belum ada pengukuran ulang untuk semua layar V11 atau uji perangkat fisik.

Artefak interaksi.json mencatat 28 pemeriksaan pada lebar 320, 360, 390, 899, 900, 1024 dan 1440. Tidak ada limpahan horizontal pada empat halaman sampel. Tap grafik diuji pada 390. Uji peramban memantau permintaan HTTP eksternal dan jalur /api.

## Hasil akhir pengujian sesi

- Lulus lint, typecheck workspace, typecheck alat dan web terakhir, build workspace, build web terakhir, pemeriksaan aset dan lisensi, validasi Prisma serta git diff --check. Vite memberi peringatan ukuran chunk ExcelJS dan PDFKit.
- Unit web 40/40. Autentikasi 10/10. Playwright build terakhir 92/92, 46 skenario desktop dan 46 ponsel emulasi. Tes awal dev sempat terganggu hot reload serta ekspektasi sebelum konfirmasi retur. Pengulangan build bersih mencakup ketiganya dan klik ganda Terapkan. Log privat release-e2e.log dan web-unit-end.log.
- Aplikasi aktif di http://127.0.0.1:5173/ diperiksa dari Chromium, termasuk tab pertama Pesanan dan pop-up. Jalankan kembali dengan `pnpm --filter @ara/web dev` dari root bila proses berhenti. Tidak perlu API.
- Untuk mengulang E2E secara mandiri, jalankan `pnpm --filter @ara/web build` kemudian `$env:WEB_BUILD='1'` dan `pnpm test:e2e` di PowerShell. Jangan menyunting sumber saat menjalankan E2E mode dev.
