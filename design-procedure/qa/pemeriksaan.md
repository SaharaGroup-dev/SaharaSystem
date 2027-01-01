# Verifikasi V11

Ikuti qa/PARITAS.md privat. Jalankan tools/verify.cjs dari paket. Bandingkan dengan tools/visual.cjs dari root, waktu sama, kedua tema dan sepuluh ukuran. Simpan bukti di luar repo. Jangan ubah acuan, ambang atau area gambar. Pisahkan hasil identik, berbeda, error dan belum diuji. Periksa navigasi, keyboard, sentuh, transisi dan akses langsung.

Untuk [D18](../riwayat/keputusan.md), uji pop-up dan Escape, hover dan panah grafik, tujuan awal Pesanan sesuai D20, pilihan penerima saat refresh, pengalihan akun, keranjang tertahan, bukti penyerahan, struk ulang, penolakan alamat kosong dan PDF PO berversi. Pisahkan angka kesamaan piksel dari keberhasilan alur.

D19 · Jalankan tes domain web dan `pnpm.cmd exec playwright test tests/pm.spec.ts` dari root. Periksa peran penjual setelah pembatalan, stok gagal antar, qty POS, promo, alamat, fokus, biaya, Excel, tutup pesan dan tab 320 px. Lihat [hasil dan cakupan](../../.agents/planning/AuditPM-D18/TINDAK-LANJUT.md).

## D20 · Admin Pusat

Jalankan Playwright dengan filter D20 di kedua proyek serta regresi lintas peran. Uji keyboard dan sentuh, Back, Escape, perubahan tema, profil, posisi pencarian saat menggulir, empat rute Cepat, daftar pesanan serta pencarian dan tampilan inventori sesudah muat ulang. Bandingkan desktop, Mode HP dan viewport kecil pada kedua tema. Pisahkan hasil pemeriksaan luapan dari penilaian visual. Lihat [bukti D20](../../.agents/planning/AdminD20/STATUS.md).

Untuk Cepat, pastikan empat gambar lokal termuat dan tidak ada ikon garis pada pilihan. Periksa label sebelum hover, perataan kelima label navigasi, posisi tombol saat berubah menjadi tutup dan animasi kapsul pada kedua arah. Ketuk satu per satu dan periksa tujuan. Periksa juga Escape ketika kolom pencarian Leader berisi teks. Panel harus menutup dan fokus kembali ke pemicu tanpa mengirim formulir atau mengubah pilihan.

Uji pembalikan Cepat selama animasi berlangsung serta setelah selesai. Periksa agar tidak ada loncatan ke lebar maksimum, ukuran label stabil, keempat target sentuh minimal 44 × 44 px dan fokus kembali ke tombol saat dibatalkan. Lihat [uji gerak](../../.agents/planning/AdminD20/STATUS.md#gerak-dan-proporsi).

## D21 · Navigasi dan ruang baca

Jalankan tes D21 bersama D20, PM08, PM10, impor, lima harga, hak baca pesan dan direktori. Sesuai D22, pastikan klik kelompok desktop menuju URL anak pertama dan tombol sidebar tetap di titik yang sama. Periksa tujuan utama HP tanpa Kembali, satu Kembali pada anak, pesanan lama, akses dari Semua Menu, serta kembali dari detail tanpa kehilangan filter dan pilihan tampilan. Uji daftar dan grid Produk, Cabang dan Persediaan. Periksa data yang ditampilkan pada profil dan sumber simulasi pada ringkasan. Pastikan pesan pribadi tanpa judul tidak muncul di riwayat siaran. Uji kedua tema hingga 320 piksel. Lihat [bukti D21](../../.agents/planning/AdminD21/STATUS.md).

## D22 · Pemeriksaan dokumen

Periksa tombol untuk pesanan belum lunas, POS dan penjualan lain yang lunas, cetak ulang tanpa perubahan transaksi, header tetap, fokus dan kembali. Uji simulasi kedua kanal, salin manual, tautan lama, akses akun, revisi dan batas tepat tujuh hari. Periksa PDF dan hasil cetak satu item serta daftar panjang hingga footer. Uji notifikasi pada viewport pendek di kedua tema, termasuk filter, gulir dan Escape.

## D23 · Direktori dan antrean

Periksa tiga tujuan di kedua ukuran, pencarian sinonim, pintasan lama, dua jenis agen, jumlah keseluruhan dan kelompok baru. Cari agen saat Leader aktif, muat ulang, hapus filter dan pastikan nama tetap ada. Periksa detail lalu kembali. Setelah persetujuan muat ulang detail dan periksa riwayat. Lihat [bukti dan batas D23](../../.agents/planning/AuditPM-Menu/D23.md).

## D24 · Menu induk

Verifikasi 12 ikon dan pintasan Beranda. Cari 49 nama lama, periksa tujuan dan pemulihan kata kunci. Uji Kembali dari ikon induk, sidebar, Cepat serta dari hasil pencarian. Uji peran dan afiliasi, status PO, mutasi stok, biaya saat periode lama dipilih, ekspor, dan tampilan di kedua sisi breakpoint 899/900. Lihat [hasil D24](../../.agents/planning/MenuIndukAdmin/D24.md).

## D33 · Gerak halaman

Jalankan tests/motion.spec.ts. Periksa skeleton saat membuka halaman, klik yang tidak terhalang, Kembali tanpa skeleton, preferensi pengurangan gerak, tombol Ke atas, dan tombol Kembali di setiap peran.

## D31 · Tekan, kendali, dan akun

Jalankan `tests/press.spec.ts` dan `tests/accounts.spec.ts` di kedua ukuran. Ukur letak tombol setelah pegas selesai, bukan tepat sesudah klik. Batas beban di HP dengan prosesor diperlambat 4 kali, median tiga pengukuran: p95 paling lama 33 ms, sendatan tidak lebih dari 100 ms, tata letak tidak bergeser. Periksa warna teks di kedua tema, pop-up saat menutup, unggah berkas, dan kalender dengan papan ketik. Di Semua Mitra, ubah dua saringan berturut-turut di HP dan pastikan panelnya tetap terbuka. Lihat [hasil D31](../../.agents/planning/AnimasiD31/STATUS.md).

## D32 · Web utama dan web kerja

Jalankan `tests/toko.spec.ts` di kedua ukuran dan `apps/web/test/cart.test.mjs`. Buka dua tab, satu sebagai pembeli dan satu sebagai Admin. Pesan dari web utama, daftar, checkout, lalu pastikan pesanan muncul di Admin tanpa muat ulang. Lanjutkan sampai barang diterima. Pastikan tidak ada permintaan ke luar dan tidak ada sandi mentah di penyimpanan browser.

Periksa tujuh role di tema terang dan gelap, pada lebar 1440 dan 390. Kontras teks minimal 4,5:1 dan halaman tidak bergeser ke samping. Hijau hanya boleh berarti berhasil atau uang masuk. Pastikan mitra dan Admin tidak mengunduh modul landing.

## D34 · Audit global

Jalankan `pnpm build`, lalu:

1. `pnpm lint`, `pnpm typecheck`, `pnpm test`, dan `pnpm check:build`.
2. `pnpm test:e2e` untuk desktop dan HP. Satu server hanya boleh dipakai satu pekerja, karena semua uji berbagi database.
3. `node tests/audit/halaman.mjs hp` dan `pc`, dengan keadaan `contoh`, `kosong`, dan `besar`. Harus nol temuan.
4. `node tests/audit/tombol.mjs hp` dan `pc`. Tidak boleh ada tombol mati, galat, atau tombol yang bergeser saat ditekan.
5. `node tests/audit/kecepatan.mjs`. Aktivitas dan Pesanan masih melewati batas 100 ms saat dibuka.
6. `node tests/beban.mjs` dan `pnpm audit --prod`.

Uji yang gagal lalu lulus saat diulang tetap dicari sebabnya. Jalankan pemeriksaan lebar halaman dengan gerak menyala, karena galat D34 nomor 22 tidak terlihat saat gerak dikurangi. Lihat [hasil D34](../../.agents/planning/AuditD34/STATUS.md).
