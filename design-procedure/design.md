# V11 Nadia V3

Baca [rujukan privat](../.agents/PRD.md). Ukur hasil render terakhir di Chromium, termasuk aturan bertingkat, container dan perubahan pada lebar 899/900. Pertahankan warna tema, Inter lokal, geometri Lucide dan lisensi. Bangun komponen React bertipe. Hanya aset yang diizinkan dapat masuk build.

Jaga fokus dialog, tombol kembali, gulir, safe area, input sentuh dan reduced motion. Uji desktop, mode HP dan ponsel sempit. Jangan gunakan data atau bug demo sebagai aturan akses.

Ikuti [D18](riwayat/keputusan.md) untuk Komunikasi, POS dan ketentuan di luar D20. Pada HP bilah keranjang berada di atas navigasi. Jaga label, kuantitas, pilihan filter dan draf saat beralih halaman. Pemilik stok mengikuti akun kasir.

[D19](riwayat/keputusan.md) menangani pemulihan transaksi, jumlah kasir, harga, kesalahan kolom, pesan serta tab sempit. Gunakan konteks keputusan di detail dan panel konfirmasi. Pada lebar kontainer hingga 365 px, kepala Admin menampilkan nama merek dengan nama aksesibel lengkap.

## Revisi D21 dan D22

Untuk Admin Pusat, dahulukan [keputusan D21](riwayat/keputusan.md) atas D20 dan D18. Ikuti [susunan layar](aturan/halaman.md) dan periksa [skenario D20 dan D21](qa/pemeriksaan.md). Untuk dokumen transaksi semua peran, pop-up Notifikasi dan perilaku klik kelompok sidebar, terapkan revisi D22. Pertahankan izin setiap akun.

Pratinjau dokumen D22 menampilkan kertas putih dalam kedua tema. Pertahankan header dan tiga aksi di tempat ketika isi digulir. Gunakan panel bawah di HP, dialog tengah di desktop dan kontrol cetak di kanan atas. Di pop-up Notifikasi, pertahankan tab filter dan judul saat daftar bergulir.

## D23 · Menu Admin Pusat

Ikuti [D23](riwayat/keputusan.md) untuk urutan menu dan label pengajuan. Gunakan satu navigasi utama per ukuran layar. Letakkan peran, afiliasi, cabang dan penyaring aktif di dekat daftar. Pisahkan tampilan Daftar dan Hierarki dari tindakan paket dan ekspor.

## D24 · Menu induk

Ikuti [D24](riwayat/keputusan.md) untuk Admin Pusat. Hilangkan navigasi induk D23 dari halaman anak di HP. Gunakan pilihan setempat untuk status satu daftar, seperti Menunggu dan Selesai. Gunakan pemilih tampilan tunggal untuk Daftar atau Hierarki di HP. Pertahankan pencarian di Semua Menu dan nama induk sebagai konteks hasil.

## D33 · Gerak halaman

Pindah halaman memakai `turnPage` di `apps/web/src/turn.tsx`. Judul dan navigasi diam, kartu langsung di tempatnya, isinya berupa bilah skeleton 0,2 detik lalu memudar menjadi isi asli. Isi sudah bisa diklik sejak awal. Kembali dan pindah tab hanya memudar 0,15 detik. Data yang benar-benar masih dimuat memakai komponen `Skeleton`. Jangan menambah animasi masuk per kartu atau saat menggulir. Lewati semuanya saat preferensi pengurangan gerak aktif. Menggantikan [D25](riwayat/keputusan.md).

## D31 · Umpan balik tombol dan kendali

Aturan tekan, hover, dan penutupan pop-up ada di `motion.css` dan `press.ts`. Jangan menulis `:active` atau skala sendiri di halaman. Tekan mengecil paling banyak 6% dengan pergeseran tepi sekitar 4 px, 0,09 detik masuk dan 0,42 detik kembali. Hover hanya untuk mouse dan tidak menggeser bidang klik. Baris daftar hanya berubah warna. Jangan memakai gelombang yang membesar dari titik sentuh.

Pakai `FileInput`, `DateInput`, dan `Suggest` dari `controls.tsx`, `Chips` dari `ui.tsx`, dan konfirmasi di dalam halaman. Jangan memakai dialog, tanggal, unggah berkas, atau datalist bawaan browser. Tampilkan tanggal dengan `dateText`. Kepala halaman di HP paling banyak dua baris: cari dengan ikon tindakan, lalu pilihan status. Ikuti [D31](riwayat/keputusan.md).

## D32 · Gaya, diperbarui D36

Warna, huruf, dan sudut semua role memakai token di `styles.css`. Jangan menulis warna langsung di halaman.

| Token | Arti |
|---|---|
| `--accent` | Teks tautan, ikon, dan garis pilihan. Emas tua di tema terang, emas di tema gelap |
| `--fill`, `--on-fill` | Tombol utama dan pilihan aktif, beserta teks di atasnya |
| `--tint` | Lapisan tipis untuk pilihan, label, dan kartu petunjuk |
| `--panel` | Kartu ringkasan. Selalu gelap, jadi teksnya selalu terang |
| `--ok` | Hanya untuk arti berhasil atau uang masuk, supaya tidak tertukar dengan warna merek |
| `--focus` | Garis fokus papan ketik |

Marcellus hanya untuk nama merek dan `h1`. Isi, tabel, dan angka tetap Inter. Tombol dan isian bersudut 6 px, kartu 10 px. Logo ditampilkan lewat `Brand`: cokelat di latar terang, emas di latar gelap. Logonya sudah memuat nama, jadi namanya tidak ditulis lagi di sebelahnya.

Warna kerja diturunkan dari kartu renungan: gading, kakao, dan emas untuk siang, cokelat gelap dan emas untuk malam. Halaman publik memakai cokelat yang sedikit lebih hangat lewat `body.public` di `src/site.css`. Periksa setiap perubahan warna berdampingan dengan kartu itu.

Web utama berada di `src/landing/` dan semua aturannya di bawah kelas `.ar`. Halaman masuk dan keranjang pengunjung selalu gelap. Pilihan tema berlaku setelah masuk. Ikuti [D32](riwayat/keputusan.md).

## D36 · Web utama dua brand

- Navbar menempel di semua bagian. Warnanya mengikuti bagian yang lewat di belakangnya: beri `data-light` pada bagian yang terang. Kendali yang menempel di atas layar HP dimulai dari `--bar`, supaya tidak tertutup.
- Tombol Kembali ke atas muncul mulai dari galeri, supaya tidak menutupi kendali Founder Story dan panah produk.
- Harga, nama, dan status habis selalu dari katalog lewat `useProduct`. Foto, keterangan singkat, dan urutan tampil ada di `content.ts`.
- WebGL hanya berjalan saat bagiannya terlihat. Perangkat tanpa kartu grafis yang memadai atau yang mengurangi gerakan mendapat gambar diam.
- Ikuti [D36](riwayat/keputusan.md).
