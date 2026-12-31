# D22 · Dokumen penjualan, notifikasi dan navigasi desktop

30 Desember 2026 · SaharaSystem · implementasi frontend simulasi

## Mencoba alur

Jalankan `pnpm --filter @ara/web dev` dari root. Di sesi Admin Pusat, buka `http://127.0.0.1:5173/demo/0/order/1102` untuk contoh pesanan lunas, atau `/demo/0/order/1108` untuk contoh transfer yang masih perlu diperiksa. Data demo dapat berubah sepanjang sesi. Buat transaksi baru dari POS untuk mencoba struk tunai.

| Skenario | Hasil |
|---|---|
| POS tunai selesai atau transfer sudah disetujui | Transaksi Baru dan Buat Struk. Tanpa invoice. |
| Transfer POS belum diverifikasi | Dokumen belum tersedia. |
| Pesanan biasa atau restok sebelum lunas | Rincian tagihan dan kontrol transaksi sesuai tahap. Langkah Terbitkan invoice untuk penagihan tetap tersedia bagi penjual. |
| Pesanan non-POS yang sudah lunas | Buat Invoice dan Buat Struk untuk pembeli atau penjual yang berhak. |
| Pengembalian dana setelah pelunasan | Bukti pembayaran asli dipertahankan dengan keterangan refund pada pratinjau. Dana yang baru ditemukan saat pembatalan tidak menerbitkan bukti lunas. |
| Pratinjau | Unduh sesuai jenis, Bagikan dan Salin Link. Ikon printer untuk cetak biasa dan pilihan thermal khusus struk. |
| Bagikan | Pilih WhatsApp atau Email, periksa pesan bertautan dan tekan Kirim simulasi. Tidak membuka layanan luar. |
| Tautan kedaluwarsa | Buka Riwayat pesanan di detail yang sama, pilih Terbitkan ulang sesuai jenis dan konfirmasi. PDF dibuat ulang, nomor dan tanggal transaksi tetap. |

## Akses dan data

- Tautan baru menggunakan `/dokumen/{referensi}`. Berlaku tujuh kali 24 jam sejak Bagikan atau Salin Link pertama, dengan referensi terpisah untuk jenis dan revisi. Pembagian ulang selama masih berlaku tidak mereset tenggat.
- Sesi tersimpan di tab demo. Untuk menguji akses pembeli, salin tautan, tutup pratinjau, ganti peran ke pembeli terkait dan tempel tautan di tab sama. Penjual dapat membuka struk POS tanpa akun pembeli. Tautan tidak melompati izin akun atau pembatasan akses.
- Tautan lama yang memiliki rekam sesi berlaku sampai tenggat asal untuk pemilik yang masih berhak. Tautan lama tidak mengarah ke revisi baru. Data sesi lama yang belum memiliki salinan pembayaran diisi dari nilai tersimpan dan profil yang tersedia ketika dimuat. Nama historis yang tidak pernah dicatat tidak bisa dipulihkan.
- Simulasi menggunakan data pembayaran tetap untuk barang, harga, nominal, alamat, rekening, identitas dan tanggal. Nama file memuat jenis, nomor dan versi. PDF memuat waktu pembuatan dalam WIB. Cetak ulang tidak memengaruhi stok atau buku transaksi.
- Surat pesanan Supplier, laporan operasional, autentikasi dan basis data tidak diubah. Tidak ada pengiriman nyata, backend baru atau penerbitan tautan lintas perangkat.

## Perubahan layar lain

Klik kelompok sidebar desktop membuka halaman pertama yang boleh diakses. Produk menuju Daftar produk, Inventori menuju Persediaan, Mitra menuju Semua Mitra, Supplier menuju Daftar Supplier. Klik kelompok yang sedang berada di anak pertama melipat atau membuka kembali pilihannya. Ringkasan HP tetap tersedia.

Di viewport 1311 × 655, ukuran pop-up notifikasi berubah dari 360 × 425,75 menjadi 500 × 560 piksel. Hanya daftar yang menggulir. Filter Semua dan Belum dibaca, judul dan tombol tutup tetap terlihat. Pekerjaan terbuka tampil jika ada pengingat yang sesuai akun.

## Inventaris

| Bagian | Berkas |
|---|---|
| Transaksi, snapshot pembayaran, masa berlaku dan hak akses | `apps/web/src/domain.ts`, `main.tsx`, `shop.tsx` |
| Pratinjau, cetak, ekspor dan simulasi berbagi | `apps/web/src/transaction-documents.tsx`, `transaction-documents.css`, `paper.ts`, `pdfkit.d.ts`, `ikon.ts` |
| Menghapus aksi transaksi lama, mempertahankan surat pembelian | `apps/web/src/documents.tsx` |
| Notifikasi dan posisi panel | `apps/web/src/people.tsx`, `ui.tsx`, `styles.css` |
| Uji | `apps/web/test/flows.test.mjs`, `tests/portal.spec.ts` |

## Bukti

Folder privat `D:\SaharaSystem-Private\D22-notifikasi-20261230-205804` memuat salinan awal kode, tes dan pedoman desain, galeri `index.html`, hasil ukur serta log uji. Data di galeri adalah simulasi lokal.

| Pemeriksaan | Hasil |
|---|---|
| Lint, TypeScript web dan TypeScript alat | Lulus |
| Unit web | 50/50 |
| Playwright pada build akhir | 126/126 lulus dalam 3,7 menit. Desktop dan HP. |
| POS lintas peran | Admin Pusat, Kepala Cabang, Leader dan kedua jenis Agen berhasil membuat transaksi, melihat struk setelah refresh dan membuka tautan. Sesi baru terpisah tidak dapat membuka salinan. Bukti di `roles.json`. |
| Build dan pemeriksaan aset lokal | Lulus. Peringatan ukuran bundel PDFKit dan ExcelJS tetap ada. |
| Dokumen di Chromium | 112 kondisi dalam tema terang dan gelap pada 320, 360, 390, 900, 1311, 1440 piksel dan Mode HP. Tidak terukur luapan horizontal atau kesalahan tema pada elemen yang diperiksa. |
| Notifikasi | 10 kondisi sesudah perubahan, termasuk tinggi 420 piksel. Panel dalam batas layar. |
| Galeri | 132 cuplikan sebelum dan sesudah berhasil dimuat. |
| PDF unduhan dan hasil cetak Chromium | Delapan berkas diuji dengan 1 dan 75 baris. Pemeriksaan teks mencakup status lunas, item terakhir dan waktu pembuatan PDF. |

Putaran terarah menguji interaksi notifikasi, pilihan submenu dengan keyboard, unduh, cetak dan tautan. Untuk pengukuran filter tetap, tunggu animasi masuk selesai. Untuk perpindahan dari Riwayat harga, tunggu judul halaman aktif sebelum menekan Enter pada Produk.

Putaran pertama seluruh Playwright mencatat 122/126. Dua pemeriksaan jurnal dan aktivitas pada kedua proyek keliru mencari pratinjau #1102 setelah membuka bukti #1108. Pemeriksaan #1108 telah dipulihkan dari salinan awal. Lihat `suite.log` untuk putaran awal dan `final.log` untuk pengujian ulang.

Pengukuran visual menggunakan `after.json` dan `sesudah.json`. Tidak ditemukan galat browser atau permintaan eksternal dan API bisnis selama pemeriksaan tersebut. Pemeriksaan isi PDF memakai alat baca terisolasi di folder privat. Tidak ada penambahan dependensi proyek.

Pengujian ini belum mencakup printer fisik, HP fisik, Safari atau Firefox. Pengiriman sungguhan dan tautan untuk perangkat lain memerlukan layanan terpisah di masa depan.
