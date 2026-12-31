# D34 · Audit global setelah renovasi: semua role, modul, dan fitur

## Context

Renovasi selesai. Pemilik meminta semuanya dicek dan diuji ulang, sesuai standar yang pernah diminta (ISO/IEC 25010, 27001, IEEE, WCAG, ISO 9001, SOP, Kano, siklus O2C, P2P, R2R, Inventory), sampai detail kecil.

Sistemnya sudah berbeda jauh dari terakhir saya uji. D32 menambah web utama dan D33 menambah server, database, login asli, dan paket Vercel. Hasil uji saya yang lama tidak berlaku lagi, dan STANDAR.md serta SIAP-PRODUKSI.md masih menggambarkan sistem lama.

Saat rencana ini ditulis: lint bersih dan 147 uji aturan lulus. Uji server, uji browser, dan database belum saya jalankan, karena sesi lain sedang menjalankan uji browsernya.

**Keputusan pemilik:** Admin tetap satu akun dengan kata sandi saja. Salah catat dibetulkan dengan pembatalan beralasan. Hasil disimpan sebagai commit lokal per tahap, tanpa push.

**Tidak berubah:** warna, logo, foto, tata letak hasil renovasi, urutan menu, aturan harga, dan hak akses. Tidak ada modul baru.

## Temuan awal

Berasal dari membaca kode. Setiap butir dibuktikan dulu dengan uji yang gagal, baru diperbaiki. Bila ternyata tidak terbukti, dicatat sebagai bukan masalah.

| # | Temuan | Akibat bagi pengguna | Lokasi |
|---|---|---|---|
| 1 | Nota offline ditolak bila harga berubah sebelum tersambung. "Hapus" membuangnya tanpa jejak | Uang sudah di laci, penjualannya hilang | `basket` di `domain.ts`, `dropSale` di `server.ts` |
| 2 | Kas seharusnya di layar ikut menghitung nota offline yang belum terkirim, server tidak | Tutup shift mencatat selisih kas palsu | `useShift` di `cash-desk.tsx`, `closeShift` |
| 3 | Nota offline bertanggal saat terkirim, bukan saat dijual | Laporan harian bergeser | `pos.sell` di `commands.ts` |
| 4 | Tidak ada penangkap galat tampilan | Satu galat kecil membuat seluruh layar putih | `main.tsx` |
| 5 | Biaya dan tagihan supplier tidak bisa dibatalkan | Salah ketik nominal menetap di laba dan jurnal | `expense.add`, `po.bill` |
| 6 | Pratinjau PDF surat pesanan memakai `<object>`, sedangkan kebijakan keamanan melarangnya | Pratinjau kosong di versi terpasang | `documents.tsx`, `policy` di `app.ts` |
| 7 | Bukti PDF dikirim dengan mode `sandbox` (dugaan) | Chrome bisa menolak membukanya | `download` di `files.ts` |
| 8 | Daftar dengan email yang sudah ada tetap menampilkan "Periksa email Anda", tetapi tidak ada email yang dikirim | Pelanggan menunggu tanpa akhir | `signUp` di `access.ts` |
| 9 | Email yang gagal terkirim hanya tercatat di server | Admin tidak tahu mitra tidak menerima aktivasi | `mail.ts` |
| 10 | Admin yang kehilangan email tidak bisa dipulihkan siapa pun | Terkunci dari sistem sendiri | `recoverIdentity` |
| 11 | Setiap ketukan kasir menyalin seluruh data | Makin lambat saat data bertambah. Kemungkinan ikut menyebabkan sendatan 117 ms | `instant` dan `show` di `server.ts` |
| 12 | Tidak ada manifest aplikasi | Kasir tidak bisa memasang ikon ARASS & Co di layar utama HP | `index.html` |
| 13 | CI tidak menjalankan uji server dan browser | Kerusakan bisa lolos saat rilis | `periksa.yml` |

Sisa dari D31 juga dicek ulang: klik di pinggir tombol dan nama tombol "Kelola akun" yang kembar.

## Tahap

### 0 · Pengaman dan patokan
- Tunggu uji sesi lain selesai. Prosesnya tidak saya hentikan. Bila ada berkas yang masih berubah, saya berhenti dan memberi tahu.
- Buat cabang `audit-d34`, simpan renovasi terakhir sebagai commit sendiri, setelah memastikan tidak ada rahasia di dalamnya.
- Buat `.agents/planning/AuditD34/STATUS.md`, tautkan dari `BACKLOG.md`, dan catat bagian skill yang dipakai: `engineering-workflows` untuk kode dan uji, `ui-ux-pro-max` untuk web kerja, `taste-skill` hanya untuk web utama.
- Jalankan seluruh uji sebagai patokan. Semua uji memakai database sendiri. Data portal pemilik tidak disentuh.

### 1 · Perbaiki temuan awal
- **Nota offline (1, 2, 3):** server menerima harga sekarang atau harga tepat sebelumnya, untuk nota paling lama 24 jam. Tanggalnya memakai waktu jual, kecuali bulannya sudah ditutup. Menghapus nota yang ditolak wajib beralasan dan masuk jejak audit. Tutup shift menunggu antrean kosong.
- **Pembatalan (5):** perintah `expense.void` dan `po.bill.void`. Catatan lama tetap terlihat dengan tanda Dibatalkan, jurnal pembalik bertanggal hari pembatalan, dan bulan yang ditutup tidak berubah. Memakai `log` di `audit.ts` dan pola `ledger` di `journal.ts`.
- **Layar galat (4):** pesan singkat dengan tombol Muat ulang dan Beranda. Menu tetap bisa dipakai.
- **PDF (6, 7):** pratinjau lewat `iframe`, yang sudah diizinkan. Perlindungan berkas unggahan tetap ada.
- **Email (8, 9):** pemilik email yang sudah terdaftar menerima surat berisi tautan masuk. Jawaban di layar tetap sama supaya orang luar tidak bisa menebak akun. Admin melihat peringatan bila ada email gagal, lengkap dengan tombol kirim ulang.
- **Pemulihan Admin (10):** skrip `scripts/pulihkan-admin.mjs` yang hanya bisa dijalankan pemegang akses database, dan tercatat di jejak audit.
- **Manifest (12) dan CI (13).**

### 2 · Periksa semuanya secara otomatis
Skrip baru di `tests/audit/`, supaya bisa diulang kapan saja.
- **Setiap halaman:** semua alamat dari `routes()` di `navigation.ts`, tujuh role dan tamu, HP dan desktop, terang dan gelap. Dicatat: galat konsol, permintaan gagal, layar kosong, gulir ke samping, tombol di bawah 44 px, teks di bawah 12 px, kontras, nama tombol, dan urutan judul.
- **Setiap tombol:** ditekan satu per satu. Dicatat tombol yang tidak berbuat apa-apa, berpindah tempat, atau menimbulkan galat.
- **Setiap formulir:** kosong, salah format, teks sangat panjang, nominal nol dan sangat besar, kirim dua kali. Pesan galat harus berada di bawah isiannya dan isian tidak hilang.
- **Setiap perintah server:** semua perintah di `commands.ts` dicoba oleh semua role dan tamu. Hasilnya dibandingkan dengan tabel hak akses, termasuk membuka data milik orang lain.
- **Keadaan khusus:** akun baru tanpa data, data sangat banyak, koneksi lambat, koneksi putus di tengah simpan, sesi habis, dua tab, dan dua perangkat.

### 3 · Jalani alur kerja seperti pengguna
| Siklus | Alur | Kejadian di luar rencana |
|---|---|---|
| Pesanan sampai uang (O2C) | Web utama, keranjang, checkout, invoice, bayar, kirim, terima, POS tiga cara bayar | Kurang atau lebih bayar, batal, lewat 72 jam, gagal antar, retur, refund, void |
| Beli sampai bayar (P2P) | Penawaran, PO, terima, tagihan, bayar | Barang rusak, kirim sebagian, revisi, tutup sisa, tagihan salah |
| Persediaan | Masuk, keluar, hitung stok, karantina | Selisih, stok habis saat dipesan, dua pembeli berebut |
| Catat sampai laporan (R2R) | Biaya, jurnal, tutup bulan, ekspor | Biaya salah, bulan terkunci, retur setelah tutup bulan |
| Mitra dan akun | Daftar, impor, setujui, aktivasi, pindah, nonaktif, pulihkan | Tautan basi, email gagal, ganti Kepala Cabang |
| Komunikasi | Pesan, lampiran, siaran, notifikasi | Penerima nonaktif, kirim saat offline |

- Setelah setiap siklus, jurnal harus seimbang dan `reconcile.ts` harus cocok dengan database.
- Tangkapan layar semua halaman ditinjau satu per satu: hierarki, letak tombol, jarak, teks berlebihan, istilah yang tidak konsisten, dan keadaan kosong.
- Setiap fitur yang bergantung pada pengaturan (QRIS, rekening, printer, email, ongkir, harga) harus menampilkan peringatan dan jalan ke pengaturannya di tempat yang sama.
- Temuan baru diberi nomor dan tingkat: menghalangi, mengganggu, kosmetik. Semuanya diperbaiki dalam audit ini. Yang mengubah aturan bisnis ditanyakan dulu.

### 4 · Kecepatan
- Ukur ketukan kasir dan pindah halaman dengan 1.000 pesanan di prosesor yang diperlambat 4 kali. Ganti salinan penuh dengan salinan bagian yang berubah saja (temuan 11).
- Batas lulus, median tiga pengukuran: p95 paling lama 33 ms, tidak ada sendatan di atas 100 ms, tata letak tidak bergeser.
- Ulangi `tests/beban.mjs` dengan target PRD: baca 1 detik, simpan 2 detik.

### 5 · Standar dan dokumen
- Tulis ulang [STANDAR.md](../PembenahanD29/STANDAR.md) dan [SIAP-PRODUKSI.md](../PembenahanD29/SIAP-PRODUKSI.md) sesuai sistem sekarang. Setiap baris menunjuk ke bukti ujinya.
- Prioritas Kano: yang wajib ada diperbaiki sekarang, sisanya masuk daftar usulan.
- Perbarui delapan SOP mengikuti label dan alur sekarang.
- Catat risiko Admin tanpa faktor kedua sebagai risiko yang diterima pemilik.
- Tambahkan D34 ke catatan keputusan dan panduan QA, lalu tutup dengan `node scripts/log.mjs selesai`.

## Verifikasi

- `pnpm check:workspace`, `lint`, `typecheck`, `test` (aturan, web, server), `build`, dan `check:build`.
- Uji browser penuh di desktop dan HP pada hasil akhir, dibagi ke beberapa server terpisah. Jumlahnya dibatasi karena RAM komputer hanya 8 GB.
- Seluruh skrip `tests/audit/` pada hasil akhir. **Syarat lulus: nol galat konsol, nol permintaan gagal yang tidak disengaja, nol tombol mati, nol akses yang bocor.**
- Uji yang gagal lalu lulus saat diulang tetap dicari sebabnya, bukan dianggap lulus.
- Pencocokan database, pemulihan cadangan, dan tinjauan keamanan untuk kode yang saya ubah.

## Batas

- Uji membuktikan yang diuji. Saya akan menyebut jumlah yang diperiksa dan yang belum, bukan menjanjikan sistem tanpa galat.
- Sertifikat ISO diberikan lembaga audit kepada perusahaan. Yang saya siapkan adalah buktinya.
- Belum bisa diuji dari sini: printer thermal, kamera, iPhone dan Android fisik, pembaca layar, situs di Vercel dan Railway, email sungguhan, dan Google asli.
- Masih menunggu pemilik: harga dan modal asli, rekening, QRIS, ongkir, teks Privasi dan Syarat, serta aturan pajak dari Finance.
- Perubahan server baru terlihat di portal pemilik setelah server lokalnya dinyalakan ulang. Saya beri tahu saat itu diperlukan.
