# Status D34 · Audit global setelah renovasi

Mulai 31 Desember 2026. Cabang `audit-d34`, commit lokal per tahap, tanpa push. Rencana lengkap ada di [RENCANA.md](RENCANA.md).

| Tahap | Keadaan |
|---|---|
| 0 · Patokan | Selesai |
| 1 · Temuan awal | Selesai |
| 2 · Pemeriksaan otomatis | Selesai |
| 3 · Alur kerja per siklus | Selesai |
| 4 · Kecepatan | Selesai, dengan dua batas yang belum terpenuhi. Lihat [Kecepatan](#kecepatan) |
| 5 · Standar dan dokumen | Selesai |

## Skill yang dipakai

| Tahap | Skill dan bagiannya |
|---|---|
| 0, 1, 2, 4 | `engineering-workflows`: `baseline.md` (bukti gagal dulu, ubah sekecil mungkin, uji ulang) |
| 1, 2, 3 | `ui-ux-pro-max`: aksesibilitas, sentuhan, formulir dan umpan balik, navigasi. Hanya untuk web kerja |
| Web utama | `taste-skill`: bagian redesign yang mempertahankan merek, gerak, dan reduced motion. Hanya untuk web utama |

## Permintaan pemilik selama audit

- Semua Mitra dibuka sebagai Hierarki dua panel. Di HP panel kiri menjadi baris cabang yang bisa digeser, isinya tepat di bawahnya. Menggantikan D33 yang memulai dari Daftar.
- Web utama: satu gerakan gulir selalu satu bagian, tetap halus. Menggantikan D33 yang membolehkan gulir cepat melewati beberapa bagian. Perbaikan pertama masih bocor 2 sampai 6 bagian saat roda diputar cepat. Aturannya ditulis ulang tanpa bergantung pada jeda antar takik, dan berlaku juga saat gerak dikurangi. Setelah dinilai kaku, geraknya disetel ulang: 90% sampai dari 0,62 menjadi 0,48 detik, dan gerakan berikutnya tidak lagi hilang saat halaman masih bergerak. Setelan pertama masih melompat 2 sampai 4 bagian saat digulir cepat di touchpad. Sekarang gulir cepat beruntun dihitung satu gerakan sampai ada jeda sekitar 0,3 detik. Diuji dengan 17 pola dan 30 variasi acak roda serta touchpad.
- Web utama: tombol Kembali ke atas.
- Tombol Daftar sebagai mitra tampil untuk semua, termasuk yang sedang masuk.

## Temuan tambahan selama pemeriksaan

Tingkat: A menghalangi, B mengganggu, C kosmetik. Semuanya sudah diperbaiki kecuali disebut lain.

| # | Tingkat | Temuan | Perbaikan dan bukti |
|---|---|---|---|
| 14 | A | 19 formulir mengira perintah yang ditolak sudah tersimpan. Draf dihapus dan galat hanya lewat 4 detik | Galat tetap di bawah tombol, draf dijaga. `apps/web/test/formulir.test.mjs`, `d34.spec.ts` |
| 15 | A | Server menerima pengeluaran dari Supplier walau halamannya tidak ada | `keeper` di `commands.ts`, `akses.test.mjs` |
| 16 | A | Akun yang dibatasi masih bisa membuat dan membatalkan QRIS pesanan | `party` di `commands.ts`, `akses.test.mjs` |
| 17 | A | Kelola akun gagal tampil karena impor `MailIssues` hilang | Impor ditambah, `accounts.spec.ts` |
| 18 | B | Galat lama hilang saat dicoba lagi, formulir bergeser, klik kedua mengenai isian lain | Tempat galat dipertahankan selama menunggu, `d34.spec.ts` |
| 19 | B | Isian teks tanpa batas panjang, pesan server teknis | Batas di isian dan pesan jelas di `shape.ts` |
| 20 | B | Ekspor Excel terlihat mati saat pertama ditekan | Tombol menunjukkan Menyiapkan |
| 21 | C | Teks 10 dan 11 px, target sentuh di bawah 44 px | Paling kecil 12 px dan 44 px |
| 22 | A | Halaman HP melebar setengah detik saat berpindah, jadi ketukan di menu bawah bisa mengenai Cepat | Bilah kerangka dibatasi tepi layar. `d34.spec.ts`, gagal sebelum diperbaiki |
| 23 | A | Pustaka email memuat 20 celah yang sudah diumumkan, 4 tinggi | Dinaikkan ke versi aman, alamat dikirim tanpa diurai ulang |
| 24 | A | Database yang dikembalikan ke salinan lama tercampur dengan ingatan server | Ingatan dibuang bila nomor perubahannya mundur. `api.test.mjs` |
| 25 | B | Daftar pesanan, notifikasi, dan laporan menggambar semua baris. 1.000 pesanan menjadi halaman 137.000 px di HP | 20 baris dulu, lalu Tampilkan lagi. Jumlahnya tetap saat kembali dari rincian. `d34.spec.ts` |
| 26 | B | Pengaturan yang belum diisi baru diketahui saat pembeli gagal membayar | Peringatan dan tombol isi di Beranda Admin dan Kepala Cabang. `d34.spec.ts` |
| 27 | B | Ambil sendiri bisa dipilih walau penjual belum punya alamat | Dimatikan dengan keterangan. `d34.spec.ts` |
| 28 | C | Judul halaman Admin berbeda dari nama menunya, submenu persediaan mitra tidak menyala | Judul sama dengan menu |
| 29 | C | Label tahap pesanan bersentuhan, jarak kartu tidak rata, keranjang kosong tanpa tombol | Dirapikan |

Dugaan yang tidak terbukti: bukti PDF yang ditolak Chrome karena `sandbox` (temuan 7). Perlindungannya dibiarkan.

## Hasil akhir

1 Januari 2027, pada build terakhir di cabang `audit-d34`.

| Pemeriksaan | Hasil |
|---|---|
| Uji aturan bisnis, web, dan server | 162, 3, dan 32 lulus. 0 gagal |
| Uji browser | HP 154 lulus, desktop 150 lulus. 0 gagal, 0 goyah, 14 dilewati karena hanya berlaku di satu ukuran |
| Pemeriksa halaman | 5.272 layar: 7 peran dan tamu, HP dan desktop, terang dan gelap, data contoh, kosong, dan besar. 0 temuan |
| Pemeriksa tombol dan formulir | 3.461 tombol ditekan dan 228 formulir diisi kosong, terlalu panjang, dan dikirim dua kali, di semua peran dan tamu, HP dan desktop. 0 tombol mati, 0 galat |
| Hak akses | 82 perintah kali 7 peran, 0 bocor |
| Beban | 20 pembeli, 1.000 pesanan: baca p95 204 ms, simpan p95 761 ms, 0 gagal, 0 nomor ganda |
| Kecepatan di HP lambat | Kasir lolos. Dua halaman belum, lihat [Kecepatan](#kecepatan) |
| Celah pustaka | 0 pada yang dipasang di server dan web. 9 pada alat pengembangan saja (1 rendah, 8 sedang) |
| Lint, tipe, build, `check:build`, `check:workspace` | Lulus |

Pemeriksa halaman dan beban dijalankan sebelum perapian format terakhir di `office.tsx` dan `home.tsx` serta penyetelan gulir web utama. Uji browser dan pemeriksa tombol dijalankan sesudah perapian itu. Gulir web utama masih disetel setelah pemeriksa tombol selesai. Sesudah setelan terakhir itu, yang diulang adalah uji browser penuh.

Uji siaran U26 sempat gagal satu kali di HP. Sebabnya uji berganti akun sebelum perintah sampai ke server. Pembantu uji kini menunggu perintah yang masih berjalan. Di aplikasi, dialog siaran tetap terbuka sampai server menerima.

Tombol yang tercatat berpindah memang disengaja: balasan cepat naik karena kotak pesan memanjang mengikuti teks, pilihan cabang bergeser ke tengah, dan pilihan momen di web utama menjorok sebagai tanda aktif.

"Tombol mati" yang muncul sesekali ternyata salah pemeriksanya: kartu Renungan tiba sesaat setelah Beranda, nomor urut bergeser satu, dan tombol sebelahnya yang ditekan. Tempat kartunya sudah disediakan, jadi isi halaman bergeser paling banyak 0,005. Pemeriksa kini menandai elemennya.

Pemeriksa tombol sempat macet saat RAM komputer tinggal 273 MB. Pemeriksa kini melapor sendiri bila diam 90 detik. Jalankan paling banyak dua proses sekaligus di komputer 8 GB.

Belum diuji: printer thermal, kamera, iPhone dan Android fisik, pembaca layar, situs terpasang di Vercel dan Railway, email sungguhan, dan Google asli.

## Kecepatan

Prosesor diperlambat 4 kali, ukuran HP, median tiga putaran. Batas proyek: p95 33 ms dan tidak ada sendatan di atas 100 ms.

| Langkah | Sebelum | Sesudah, data contoh | Sesudah, 1.000 pesanan |
|---|---|---|---|
| Ketuk 8 produk di kasir | 107 ms, gagal | 59 ms, lolos | 100 ms, lolos |
| Admin membuka Inventori, Akun, Beranda | p95 sampai 50 ms, gagal | lolos | Beranda p95 50 ms, gagal tipis |
| Kepala Cabang membuka Inventori, Akun, Beranda | lolos | lolos | lolos |
| Admin membuka Aktivitas | 148 ms, gagal | **148 ms, gagal** | **167 ms, gagal** |
| Kepala Cabang membuka Pesanan | 114 ms, gagal | **128 ms, gagal** | **154 ms, gagal** |

Tata letak tidak bergeser di semua langkah. Dua baris terakhir adalah satu sendatan saat halaman dibuka, bukan saat dipakai. Sebabnya menggambar baris daftar dan bukan penghitungan. Dengan data besar, Aktivitas turun dari sekitar 350 ms.

Penyebab yang diperbaiki: selektor `body:has(…)` yang memeriksa ulang seluruh halaman, kerangka yang mengukur isi sampai jauh di bawah layar, daftar tanpa batas, dan pembuat format tanggal yang dibuat ulang per baris.

Beban server: 20 pembeli, 1.000 pesanan, baca p95 204 ms dan simpan p95 761 ms. Tidak ada nomor pesanan ganda.

## Pemeriksa yang bisa diulang

- `node tests/audit/halaman.mjs <hp|pc> [port] [peran|semua] [contoh|kosong|besar]`
- `node tests/audit/tombol.mjs <hp|pc> [port] [peran] [halaman]`
- `node tests/audit/kecepatan.mjs [port] [contoh|besar]`
- `node tests/beban.mjs [detik] [jumlah riwayat]`
- `packages/core/test/akses.test.mjs`: 82 perintah kali 7 peran
- `packages/core/test/acak.test.mjs`: langkah acak yang memeriksa stok, saldo, dan hak akses
