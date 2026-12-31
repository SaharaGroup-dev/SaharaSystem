# D25 · Gerak halaman SaharaSystem

31 Desember 2026 · Portal React lokal · [Buka galeri privat](file:///D:/SaharaSystem-Private/Motion-D25-20261230/index.html)

## Lingkup

Pemilik menyetujui penggunaan Motion for React untuk menerapkan spesifikasi efek di aplikasi. Versi 15.0.4 dikunci di `apps/web/package.json` dan `pnpm-lock.yaml`. Modul `motion/react-mini` dibundel secara lokal. Tidak ada koneksi runtime ke Framer, Sites atau API bisnis. Editor Framer tidak terverifikasi di sesi ini. Prototipe playground, database, desain dasar, urutan D24 dan aturan akses berada di luar perubahan ini.

## Perilaku

| Bagian | Efek |
|---|---|
| Autentikasi dan judul halaman | 800 ms tanpa jeda saat terpasang. Sapaan dan tanggal HP berbagi waktu meski elemen induknya memakai display contents. |
| Beranda | Renungan, ringkasan, tren, performa cabang dan aktivitas desktop masuk per kelompok. Navigasi pintasan tetap tersedia. |
| Mitra, cabang, inventori, produk, supplier, keuangan | Angka ringkasan dan koleksi masing-masing satu kelompok. Pilihan modul, filter dan tab navigasi di luar efek masuk. |
| Katalog dan detail | Satu efek untuk satu koleksi produk. Foto detail memakai skala 0,98 ke 1 tanpa translasi, terpisah dari informasi dan tombol terkait. |
| POS, pesanan, laporan, akun | Kelompok tindakan kasir dan koleksi produk terpisah. Keranjang yang menempel dan tombol keranjang HP tetap stabil. Kartu transaksi, laporan dan akun mengikuti komponen bersama. |
| Komunikasi | Daftar kontak dan panel percakapan berdiri sendiri. Alternatif yang disembunyikan oleh tata letak HP tidak mulai bergerak saat tersembunyi. |
| Navigasi dan dialog | Sidebar, menu utama, kontrol tetap, bilah bawah dan footer utilitas tidak masuk kelompok konten. Efek interaksi lokal seperti menu Cepat, grafik dan panel dokumen dipertahankan. |

Konten memakai 1.000 ms dengan jeda 100 ms sejak 15% terlihat. Ambang berubah menjadi nol jika kelompok lebih tinggi daripada layar. Efek satu kali tiap pemasangan memakai cubic-bezier(0.22, 1, 0.36, 1) dan opasitas 0 ke 1. Perpindahan vertikal sebesar 12 px di desktop atau 8 px di HP termasuk Mode HP. Tidak ditemukan rangkaian 2–4 kartu yang menyatakan urutan langkah pada layar yang ditinjau. Statistik, daftar dan grafik tidak diselingi jeda per item.

Interaksi yang sudah punya umpan balik dipertahankan. Kontrol tanpa umpan balik menggunakan skala 1,01 saat disorot dan 0,99 saat ditekan selama 250 ms. Tautan sebaris dikecualikan. Fokus keyboard, pencetakan dan aktivasi preferensi kurangi gerakan menampilkan isi segera. Saat animasi selesai, atribut gaya sementara dilepas.

## Hasil dan batas verifikasi

- Lint workspace, typecheck web, 50 uji unit web dan build Vite lulus. Vite memberi peringatan ukuran sebagian berkas di atas 500 kB setelah minifikasi.
- Pada build pertama, 9 dari 140 kasus lama gagal. Saat kelompok menghilang karena Mode HP, penghentian animasi mencoba menyimpan gaya yang sudah tidak bisa diterapkan. Pembatalan kini melepas animasi tanpa menyimpan posisi antara. Fokus dari pointer juga tidak lagi memindahkan target saat ditekan.
- Pengujian berikut menemukan detail produk yang dibuka langsung bisa mewarisi posisi gulir Beranda. Kunci awal router sekarang dipisah menurut tujuan. Verifikasi terarah lulus 18 dari 18. Skenario foto menguji keterlihatan foto, posisi awal dan keyframe tanpa menggulir secara paksa.
- Chromium menguji 12 halaman Admin Pusat pada 23 lebar dan Mode HP. Lebar yang diperiksa 320, 359, 360, 365, 366, 390, 460, 461, 520, 521, 640, 641, 670, 671, 768, 899, 900, 1100, 1101, 1150, 1151, 1366 dan 1440 px. Seluruh 288 kombinasi lulus pada kondisi gerakan dikurangi. Pengukuran terpisah saat Mode HP aktif menunjukkan 8 px, 800 ms tanpa jeda untuk judul dan 1.000 ms dengan jeda 100 ms untuk ringkasan.
- Perbandingan awal lintas lingkungan mendeteksi 864 piksel berbeda pada warna peringatan stok desktop. CSS produksi sekarang menentukan warna kedua tema secara eksplisit mengikuti warna desain yang sudah ada. Pengujian memeriksa warna sesudah pergantian tema.
- 146 tes E2E lulus pada build sesudah perbaikan posisi gulir. Sesudah revisi CSS peringatan stok dan penambahan tes warna, 12 tes terarah pada build terakhir lulus. Angka ini termasuk sebagian pengujian yang sama.
- 24 pasang PNG sebelum dan sesudah identik per bita di 390 dan 1366 px, masing-masing 12 halaman dalam tema terang dengan gerak dikurangi. Ini mengukur kondisi sampel D24 terhadap D25. Tidak ada klaim kesamaan untuk semua halaman terhadap acuan V11.
- Log privat utama adalah `release.log`, `last.log`, `finished-build.log`, `comparison-final.json`, `layout-build.json`, `observe.log` dan `media.log`.

Pengujian memakai Chromium lokal dan emulasi sentuh. Belum diuji pada perangkat fisik atau browser lain. Pemeriksaan otomatis tata letak memakai dokumen, batas elemen, visibilitas, luapan dan tumpang tindih antarsaudara yang diperiksa. Bukti gambar hanya untuk keadaan diam. Waktu dan interaksi memakai animasi aktual di Chromium. Dua rekaman di galeri berdurasi sekitar 11 detik, meliputi Beranda, gulir, Produk dan detail. Pemutaran pada mesin uji dapat dipengaruhi beban CPU.

## File, cara uji dan pemulihan

Komponen `apps/web/src/entrance.tsx` dipakai di `main.tsx`, `ui.tsx`, `home.tsx`, `admin.tsx`, `directory.tsx`, `office.tsx`, `people.tsx`, `shop.tsx`, `pos.tsx` dan `communication.tsx`. Aturan interaksi dan tampilan ada di `styles.css`, `admin.css` dan `workspace.css`. Uji khusus di `tests/motion.spec.ts`.

Dari root gunakan `pnpm --filter @ara/web dev` lalu buka [Beranda](http://127.0.0.1:5173/demo/0/home). Jalankan `pnpm exec playwright test tests/motion.spec.ts` untuk pengujian khusus. Untuk build produksi, jalankan `pnpm --filter @ara/web build` lalu tetapkan `$env:WEB_BUILD='1'` di sesi PowerShell pengujian sebelum menjalankan Playwright.

Salinan pemulihan dan bukti ada di `D:/SaharaSystem-Private/Motion-D25-20261230/`. Bandingkan sumber dengan `before/` sebelum mengembalikan perubahan terpilih. Jangan menimpa pekerjaan paralel atau perubahan setelah pengambilan salinan. Berkas baru komponen dan tes tidak ada pada salinan awal. Jangan mengembalikan seluruh repositori sekaligus.
