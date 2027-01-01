# SaharaSystem · 29 Desember 2026

Pisahkan temuan visual dengan perbedaan bisnis yang diwajibkan pemilik. Periksa mode HP, lebar 899 dan 900 serta kedua tema secara mandiri.

[Rujukan aktif](../../PRD.md)

## Perbandingan layar dan interaksi

Bandingkan hanya pasangan dengan ID, tema, viewport dan kondisi yang sama. Gunakan jumlah piksel berbeda dibagi total piksel gabungan. Laporkan juga jumlah gambar yang identik penuh. Beri keterangan bila fixture memengaruhi tinggi halaman. Lihat [laporan V11](../../planning/RenovasiV11/STATUS.md).

Uji halaman kedua saat hasil cukup banyak, lalu ganti cabang dan buka detail. Setelah kembali, tab dan filter harus sesuai akun. Jalankan `pnpm.cmd test:e2e -g "direktori memisahkan"`. Uji dengan viewport HP dan desktop. Emulasi sentuh Chromium belum membuktikan perilaku perangkat fisik.

30 Desember 2026 · Uji pintasan Semua Menu dari posisi yang sudah digulir, lalu tombol di dalam halaman, selain Back sistem. Pada grafik, bandingkan angka pada titik awal dan akhir dengan pointer dan tombol panah. Untuk kasir, periksa transaksi tertahan setelah reload, harga dan stok yang berubah, serta penyerahan sebelum struk. Bandingkan build statis agar pemuatan ulang saat menyunting tidak mengganggu tes.

## Uji juga keadaan di antara dua langkah transaksi

Saat menguji pembatalan, bandingkan sebelum bukti, sesudah unggah dan sesudah verifikasi dari akun kedua pihak. Periksa antrean rekonsiliasi serta tindakan lanjutan. Saat menguji kasir, bandingkan Tab lalu Bayar dengan ketuk langsung setelah mengetik. Periksa jumlah di struk akhir. Saat menguji laporan, tambahkan penjualan cabang yang sudah diserahkan lalu jumlahkan kolom Excel yang sepadan dengan ringkasannya.

[Bukti simulasi D18 dan cara mengulang](../../planning/AuditPM-D18/VERIFIKASI.md). Temuan ini berlaku untuk checkout lokal yang diperiksa. Ulangi setelah perubahan data contoh atau aturan agar kesimpulan tetap tepat.

## Menunggu keadaan layar dan menguji input yang ditolak

Pada kasir HP, tunggu tampilan kasir siap sebelum memilih jalur bilah keranjang. Tunggu judul struk bernomor sebelum membaca nomor transaksi. Locator yang mencari teks umum bisa cocok lebih awal. Untuk tombol yang sengaja nonaktif, periksa statusnya lalu uji sentuh koordinat dan pastikan tidak berpindah ke pembayaran. Klik otomatis pada kontrol nonaktif hanya akan menunggu. [Bukti Chromium dan batas pengujian D19](../../planning/AuditPM-D18/TINDAK-LANJUT.md).

## Pemeriksaan Admin Pusat

Periksa susunan visual Beranda pada viewport sentuh dan Mode HP. Uji tombol Kembali sebelum dan sesudah memilih aksi dari kapsul. Pastikan fokus kembali ke Cepat saat dibatalkan. Gunakan nomor pesanan pada pengujian jurnal karena beberapa bukti pembayaran bisa masuk bersamaan. Untuk pergantian Daftar dan Grid, periksa isi dan nama aksesibel tanpa bergantung pada pemenggalan baris.

Di Chromium, Escape pada input pencarian yang berisi teks bisa menghapus kueri sambil membiarkan popover terbuka. Uji ketika tidak ada hasil, tutup, buka kembali, lalu pilih satu hasil dengan Enter. Kasus Leader di `tests/portal.spec.ts` menguji fokus dan keutuhan draf dengan mode desktop dan sentuh.

## D21 · Navigasi yang mengikuti ukuran layar

Ketika rute induk berubah menjadi ringkasan di HP, uji lagi semua jalur simpan, impor dan tautan internal menuju anak. Periksa juga percakapan setelah kirim agar sekali Kembali langsung membawa pengguna ke kontak. Pisahkan pilihan navigasi dari filter dan tindakan. Periksa luapan pada elemen yang benar-benar terlihat, lalu buka juga setiap panel tambahan.

## D22 · Verifikasi komponen bersama

Ukur posisi elemen tetap setelah animasi masuk selesai. Pada dialog dengan isi panjang, uji gulir pada daftar dan kontrol yang harus tetap terlihat. Uji cetak dengan ekstraksi teks dokumen panjang agar item terakhir, jumlah dan footer ikut diperiksa. Jalankan kembali tes jurnal dan aktivitas ketika menyesuaikan pemeriksaan dokumen karena keduanya juga membuka detail pesanan. Bukti ada di [D22](../../planning/DokumenD22/STATUS.md).

## Audit menu · Filter yang bertahan dalam sesi

Uji pencarian nama yang diketahui ada setelah memilih peran berbeda, menutup filter dan memuat ulang. Periksa penanda filter aktif dan cara menghapusnya tanpa mengetik ulang. Di demo Admin Pusat, pencarian agen saat Leader dipilih menampilkan hasil kosong yang menyerupai data belum tersedia. [Bukti dan batas audit](../../planning/AuditPM-Menu/AUDIT.md).

## D23 · Periksa tujuan setelah tindakan

Tes persetujuan lama bisa menangkap status sementara sebelum aplikasi berpindah ke antrean Menunggu. Pada simulasi Admin Pusat, tunggu tautan riwayat di hasil akhir, muat ulang lalu pastikan status Disetujui masih terlihat. Periksa juga penolakan dari tab Selesai. [Hasil dan batas](../../planning/AuditPM-Menu/D23.md).

## D24 · Verifikasi pengurangan menu

Setelah menyederhanakan menu, cari setiap nama lama dan bandingkan URL dengan matriks asal. Tunggu sampai grid asal hilang sebelum membaca judul tujuan. Beranda juga memakai kelas grid yang sama. Uji pemulihan kata kunci serta Kembali dari hasil pencarian dan jalur induk secara terpisah. Pemeriksaan ini membuktikan keterjangkauan fungsi pada demo, belum mengukur kemudahan bagi pengguna baru. Lihat [D24](../../planning/MenuIndukAdmin/D24.md).

## D25 · Interupsi dan pergantian layar

Uji perpindahan desktop ke Mode HP sebelum kartu selesai masuk. Mengunci nilai terakhir pada elemen yang berubah menjadi display none atau contents bisa memicu InvalidStateError. Batalkan animasi tanpa menulis nilai antara. Fokus dari pointer jangan membuat target bergeser saat ditekan. Uji juga tautan langsung setelah menggulir halaman lain karena kunci awal React Router bisa sama. [Kasus Chromium dan batas pemeriksaan](../../planning/MotionD25/STATUS.md).

D27 · Uji status printer dengan perangkat tiruan yang memicu gattserverdisconnected. Pastikan status hilang tanpa memilih ulang perangkat selama masih terhubung. Pengujian ini tidak menilai kertas atau kualitas hasil cetak. Lihat tests/operations.spec.ts.

D29 · Skrip ukuran, kontras dan klik tidak menangkap galat yang muncul di kolom sebelah, fokus yang hilang atau menu yang salah menyala. Lengkapi dengan foto pada 320, 390, 899, 900 dan 1440 px serta satu putaran papan ketik saja. Isi `details` yang tertutup tetap punya ukuran, jadi saring dengan `checkVisibility` sebelum menghitung kontrol kecil. Lihat [hasil pengukuran](../../planning/PembenahanD29/AUDIT.md#hasil-pengukuran-ulang).

D32 · Pemilik menolak subjudul dan catatan yang menerangkan cara kerja sistem. Sebelum menulis hint atau catatan kecil, tanyakan apakah pengguna akan salah langkah tanpanya. Kalau tidak, jangan tulis.

D32 · Lihat setiap tangkapan layar satu per satu. Keranjang pengunjung rusak di desktop dan fotonya sudah ada, tetapi terlewat karena pemeriksaan otomatis hanya mengukur kontras dan geser ke samping. Kontainer `portal` harus dipasang pada kolom isi, bukan pada seluruh halaman, karena tata letak dua kolom mengikuti lebarnya.

1 Januari 2027 · Bantuan gulir terasa wajar bila tujuannya diubah selagi halaman masih melambat. Menunggu halaman diam lalu menariknya terasa dipaksa. Uji dengan merekam posisi tiap bingkai: tidak boleh mundur dan tidak boleh ada jeda di tengah gerakan. Abaikan sekitar 6 px terakhir karena pembulatan piksel tampak seperti jeda. Kecepatan jari jangan memakai batas waktu tetap, karena perangkat lambat mengirim sentuhan lebih jarang dari 80 ms. Batas: diuji di Chrome dengan roda, touchpad, dan jari simulasi, belum di HP fisik. Uji ulang dengan tes D35 di `tests/toko.spec.ts`.
