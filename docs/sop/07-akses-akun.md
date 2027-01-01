# SOP-07 · Akses akun

**Tujuan:** setiap orang memakai akunnya sendiri dengan akses secukupnya.
**Pelaksana:** Admin Pusat.

## Mitra baru
1. Kepala Cabang, Leader, atau Agen Terafiliasi mengirim **Ajukan calon**.
2. Admin Pusat memeriksa identitas dan penempatan, lalu menyetujui atau menolak dengan alasan.
3. Mitra menerima tautan dan membuat kata sandi sendiri. Kata sandi tidak pernah dikirim lewat pesan.

Banyak mitra sekaligus: buka **Kelola akun**, unduh template Excel, isi, lalu unggah. Akun baru dibuat setelah semua baris benar.

## Email yang tidak sampai
Beranda Admin menampilkan peringatan bila ada email yang gagal terkirim. Periksa alamatnya, lalu kirim ulang. Jangan mengirim tautan aktivasi lewat grup.

## Kata sandi
- Minimal 15 karakter. Gunakan kalimat atau pengelola sandi.
- Lupa sandi: **Lupa kata sandi** di halaman masuk. Tautannya berlaku 30 menit dan sekali pakai.
- Kehilangan email: ajukan pemulihan. Admin Pusat memastikan identitas lewat nomor yang sudah terdaftar, bukan nomor baru dari pemohon.
- Admin yang kehilangan akses dipulihkan oleh pemegang akses server dengan `node scripts/pulihkan-admin.mjs`. Tindakan ini tercatat di jejak audit.

## Pindah, sanksi, dan berhenti
1. Selesaikan pesanan, shift, dan stok yang masih berjalan.
2. Ubah jabatan atau arsipkan lewat **Atur akun ini** di profil mitra. Untuk menangguhkan dengan cepat, pakai sakelar di **Kelola akun**. Alasan wajib diisi.
3. Akun yang berhenti ditutup pada hari terakhirnya.

## Akun Admin Pusat
Akun ini hanya satu dan masuk dengan kata sandi saja. Siapa pun yang tahu sandinya bisa mengubah rekening, harga, dan akses.
- Sandinya hanya dipegang orang yang ditunjuk, disimpan di pengelola sandi, dan diganti setiap ada pergantian orang.
- Jejak audit menulis "Admin", bukan nama orang. Catat di luar sistem siapa yang bertugas setiap hari.

## Tinjauan
Setiap tiga bulan, periksa daftar akun aktif, pembatasan yang berjalan, dan jejak audit perubahan akses.

**Bukti:** pengajuan, jejak audit.
