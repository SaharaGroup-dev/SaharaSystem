# Syarat produksi

Semua tahap D29 sudah selesai di web simulasi. Sistem **tetap belum boleh dipakai untuk transaksi nyata**. Data masih tersimpan di tab browser. Butir berikut harus selesai lebih dulu.

## Menghalangi pemakaian nyata

- [ ] API dan penyimpanan database untuk pesanan, stok, pembelian, keuangan dan pesan. Saat ini API baru berisi login dan cek status.
- [ ] Jejak audit disimpan server dan tidak bisa diubah pengguna.
- [ ] Skema untuk jurnal, tutup bulan, tagihan supplier dan pembayaran supplier.
- [ ] Web tersambung ke API login. Saat ini database login hanya bisa dibuka ketika `NODE_ENV=test`.
- [ ] Hak akses diperiksa server pada setiap permintaan, termasuk kepemilikan data.
- [ ] Penguncian stok saat dua kasir menjual barang yang sama.
- [ ] Batas percobaan login disimpan bersama, bukan di memori satu proses.
- [ ] Batas 72 jam dan pengingat dijalankan penjadwal server.
- [ ] Penyedia QRIS dengan notifikasi pembayaran otomatis dan rekonsiliasi.
- [ ] Email dan WhatsApp sungguhan, serta penyimpanan berkas bukti.
- [ ] Cadangan harian dan uji pemulihan yang berhasil.

## Sebelum rilis umum

- [ ] CSP dan header keamanan lain.
- [ ] CI yang menjalankan lint, tipe, uji dan build.
- [ ] Lingkungan uji terpisah dan rencana kembali ke versi sebelumnya.
- [ ] Pemantauan galat, ketersediaan dan antrean pembayaran.
- [ ] Uji beban dan uji keamanan independen.
- [ ] Printer thermal 58 dan 80 mm, kamera, Android dan iPhone fisik.
- [ ] Pembaca layar pada alur login, POS dan checkout.
- [ ] Masa simpan dan penghapusan data pribadi.

## Keputusan perusahaan

- [ ] Finance menetapkan tanggal pengakuan, pajak (T08) dan perlakuan ongkos angkut PO.
- [ ] Pengesahan SOP dan pelatihan pengguna.
- [ ] Penanggung jawab insiden dan akses akun.
