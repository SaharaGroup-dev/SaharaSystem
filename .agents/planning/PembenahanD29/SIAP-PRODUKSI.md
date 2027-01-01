# Syarat produksi

Keadaan per 1 Januari 2027. Menggantikan versi D29.

**Kode siap dipasang di situs uji. Belum boleh dipakai untuk transaksi nyata** sampai bagian pertama dan kedua di bawah selesai.

## 1 · Harus diisi pemilik

- [ ] Harga dan modal asli setiap produk. Harga mitra sekarang masih persentase contoh.
- [ ] Rekening, foto QRIS, alamat pengambilan, tarif kirim, dan kontak bantuan. Yang kosong tampil sebagai peringatan di Beranda, dengan tombol untuk mengisinya.
- [ ] Teks Kebijakan Privasi serta Syarat dan Ketentuan. Sekarang masih draf dan perlu diperiksa ahli hukum.
- [ ] Finance menetapkan pajak, tanggal pengakuan pendapatan, dan perlakuan ongkos angkut PO.
- [ ] Persetujuan kutipan renungan.

## 2 · Harus dicoba di situs uji

Langkah pemasangan ada di [PASANG.md](../BackendD33/PASANG.md). Semuanya belum pernah dijalankan di luar komputer ini.

- [ ] Vercel dan database Railway menyala, lalu daftar periksa di PASANG.md selesai.
- [ ] Email aktivasi dan lupa sandi sampai ke kotak masuk, bukan spam.
- [ ] Masuk dengan Google.
- [ ] Printer thermal 58 dan 80 mm, dari Android dan dari iPhone.
- [ ] Kamera untuk foto bukti dan pindai.
- [ ] Cadangan terjadwal, lalu satu kali latihan pemulihan.
- [ ] CI berjalan hijau setelah cabang dikirim ke GitHub.

## 3 · Sebelum dibuka untuk umum

- [ ] Uji keamanan oleh pihak luar.
- [ ] Pemantauan galat dan ketersediaan, dengan penanggung jawab yang jelas.
- [ ] Pembaca layar pada login, POS, dan checkout.
- [ ] Masa simpan dan penghapusan data pribadi.
- [ ] SOP disahkan dan pengguna dilatih.

## Sudah selesai sejak D29

API dan database untuk semua modul, login asli, hak akses di server, jejak audit yang tahan ubah, penguncian stok, batas percobaan bersama, batas 72 jam, penyimpanan berkas, cadangan dan pemulihan, CSP, CI, serta uji beban. Buktinya di [STANDAR.md](STANDAR.md).

## Batas yang diketahui

- QRIS memakai kode statis. Penjual mencocokkan mutasi lalu menandai lunas. Tidak ada konfirmasi otomatis dari bank.
- WhatsApp dibuka dengan pesan yang sudah terisi. Pengirimannya tetap ditekan pengguna.
- Admin satu akun tanpa faktor kedua. Risikonya diterima pemilik.
