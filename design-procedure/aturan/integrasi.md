# Integrasi

React Router menangani rute. Simulasi memakai sesi terpisah per tab serta transaksi bersama. Jangan memuat API, CDN atau sumber acuan saat runtime.

D22 menyimpan salinan data pembayaran dan referensi dokumen dalam sesi demo. Tautan baru memakai rute /dokumen/{referensi} tanpa memaksa perpindahan akun. Uji masa berlaku dari pembuatan pertama dan putuskan akses ketika versi atau izin berubah. Jangan gunakan layanan eksternal dalam simulasi WhatsApp dan email.

D25 memakai komponen Entrance dari apps/web/src/entrance.tsx dengan motion/react-mini yang dibundel lokal. Jangan menggandakan animasi masuk lewat CSS pada kelompok yang sama. Posisi gulir tautan langsung dipisah per akun, halaman, ID dan tab tanpa menyertakan token dokumen.

D32 menyimpan data simulasi di localStorage dengan kunci pada `src/store.ts`, jadi data bertahan setelah browser ditutup dan sama di semua tab. Akun aktif, draf isian, dan posisi gulir tetap di sessionStorage per tab. Setiap perubahan membaca data terbaru lebih dulu lewat `apply`, dan tab lain diperbarui lewat event storage. Jangan menulis kunci itu di luar `commit`.

Keranjang pengunjung di `src/cart.ts` hanya memuat nomor produk dan jumlah. Harga dan stok selalu dibaca dari katalog. Isinya hanya pindah ke akun pelanggan.
