# Keputusan visual

29 Desember 2026 · V11 Nadia V3 menggantikan referensi visual terdahulu. Pertahankan katalog pelanggan, pengalih persona demo dan tema gelap. Gunakan keputusan pemilik lalu PRD dan ERD 3.2 untuk penyimpangan wajib.

## 30 Desember 2026 · DISETUJUI · D18

Permintaan pemilik berlaku di desktop, mode HP, ponsel serta kedua tema. Notifikasi mengambang dari lonceng. Grafik menampilkan nilai sesuai titik. Pilihan awal Pesanan Baru digantikan oleh D20. Daftar kontak, percakapan dan siaran menggantikan formulir Komunikasi sebagai layar pertama. Satu kasir menyediakan keranjang tertahan bagi P/K/L/A. Pemilihan sumber POS V11 DIGANTIKAN oleh spesifikasi POS pemilik. Identitas visual Nadia dan akses 3.2 tetap berlaku.

Acuan publik diverifikasi terhadap 13 aset CSS dan JS V11. Spesifikasi, backup sebelum revisi dan bukti ada di direktori privat Perbaikan-20261230-162343. Untuk pemulihan, bandingkan perubahan per file di backup dengan kondisi terbaru. Pertahankan riwayat migrasi dan data. Lihat [hasil](../../.agents/planning/PerbaikanAlur/STATUS.md) untuk sampel 390×844 dan 1440×900, penyimpangan dan risiko.

## D19 · 30 Desember 2026

DISETUJUI untuk ditindaklanjuti oleh pemilik. [Temuan PM01–PM10](../../.agents/planning/AuditPM-D18/AUDIT.md) pada web simulasi. Pertahankan navigasi D18, tampilkan langkah pemulihan dan nilai yang berubah di dekat keputusan pengguna. Catatan bukti, pilihan sementara dan prosedur pemulihan ada di [tindak lanjut](../../.agents/planning/AuditPM-D18/TINDAK-LANJUT.md).

## D20 · 30 Desember 2026 · Admin Pusat

Keputusan pemilik 1A, 2C, 3A, 4B dan 5B menggantikan bagian Pesanan, grafik dan navigasi HP Admin pada D18. Daftar semua pesanan menjadi tujuan utama. Pesanan Baru dan POS memakai kasir yang sama. Cepat membuka empat pintasan di dalam kapsul. Ganti peran tetap di header. Ikon 2.5D, susunan menu dan perilaku sesuai [matriks D20](../../.agents/planning/AdminD20/STATUS.md). D19 dan izin 3.2 tetap berlaku.

D20 · Keputusan terakhir mengenai Cepat menggantikan usulan bentuk kipas dan label yang hanya muncul saat disorot. Tombol tengah berbentuk lingkaran hijau yang sedikit menonjol, dengan posisi teks sejajar keempat tetangganya. Kapsul beranimasi dari tombol dan kembali ke titik yang sama. Di dalamnya, tampilkan empat ikon 2.5D beserta nama yang langsung terbaca. Tetap dukung pengurangan gerakan, Escape, Back dan sentuhan di luar.

D20 · Penyempurnaan gerak. Pemilik meminta transisi lebih halus dan ukuran lebih ringkas. Implementasi memakai tombol 48 px serta kapsul hingga 324 × 92 px. Pertahankan kontinuitas posisi dan kecepatan saat ditutup sebelum terbuka penuh. Durasi mengikuti gerak pegas dan preferensi pengurangan gerakan.

## D21 · 30 Desember 2026 · Hierarki Admin Pusat

Arahan terbaru pemilik menggantikan D20 pada pintasan, navigasi dan kepadatan. Urutan Cepat menjadi Keuangan, Mitra Baru, POS dengan ikon kasir, lalu Cabang. Tautan lama ke kasir tetap berlaku. Semua Mitra mendahului Cabang. Desktop memakai tombol sidebar di koordinat tetap dan kelompok yang dapat dibuka. Hilangkan tombol Kembali global pada desktop dan tujuan utama HP. Tampilkan ringkasan sebelum pilihan subhalaman di HP. Utamakan pemisah ringan, ruang kosong dan satu lokasi navigasi per tingkat. Produk serta Cabang memiliki Daftar dan Grid. Komunikasi menempatkan kontak di kiri pada desktop dan memisahkan daftar dari percakapan di HP. Hak akses dan simulasi pesan mengikuti 3.2. Lihat [matriks D21](../../.agents/planning/AdminD21/STATUS.md).

## D22 · 30 Desember 2026 · Dokumen transaksi, sidebar dan notifikasi

DISETUJUI oleh pemilik. Sebelum lunas, tampilkan tagihan di detail dan pertahankan langkah penerbitan invoice untuk pembayaran. Setelah lunas tampilkan Buat Struk untuk POS, serta Buat Invoice dan Buat Struk untuk penjualan non-POS. Buka pratinjau dengan tombol printer di kanan atas dan tiga pilihan di bawah berupa Unduh sesuai jenis, Bagikan dan Salin Link. Pilihan WhatsApp dan email hanya menampilkan simulasi dalam aplikasi.

Hitung tujuh hari sejak pembuatan tautan pertama untuk jenis dan revisi yang sama. Pengiriman ulang tidak memperpanjang waktu. Hanya pembeli dan penjual terkait dengan izin yang berlaku di sesi demo dapat membukanya. Saat kedaluwarsa, terbitkan ulang dari riwayat pesanan dengan data asli dan waktu pembuatan PDF. Jangan mengubah nilai transaksi untuk cetak ulang.

D22 menggantikan bagian klik kelompok desktop pada D21. Klik membuka anak pertama yang diizinkan. Pop-up lonceng diperluas dan daftar menggulir sendiri. Halaman Aktivitas HP tetap dipertahankan. Lihat [implementasi dan uji](../../.agents/planning/DokumenD22/STATUS.md).

## D23 · 30 Desember 2026 · Menu Admin Pusat

DISETUJUI untuk dicoba berdasarkan persetujuan pemilik atas [audit PM](../../.agents/planning/AuditPM-Menu/AUDIT.md). Menggantikan bagian urutan navigasi dan label Mitra pada D21. D22 tetap membuka anak pertama. Sidebar dan tab HP memuat Semua Mitra, Cabang, Pengajuan Masuk. Kepala Cabang, Leader dan Agen menjadi penyaring yang terlihat. Tautan lama, cakupan data, dua jenis afiliasi, aksi massal dan pemisahan agen baru dipertahankan. Ajukan Mitra membuka formulir. Pengajuan Masuk membedakan Menunggu dan Selesai.

Untuk uji coba ini kartu Beranda mempertahankan antrean pengajuan mitra sesuai jumlah menunggu. Ini pilihan implementasi mengikuti usulan audit dan perilaku sebelumnya. PRD §19.1 U55 menyebut formulir terlebih dahulu. Validasi dengan pemilik dan pengguna sebelum menjadikannya keputusan permanen. Lima tujuan bawah HP dan pintasan Beranda tidak diganti. Lihat [bukti D23](../../.agents/planning/AuditPM-Menu/D23.md). Prototipe playground terpisah tidak diterapkan.

## D24 · 30 Desember 2026 · Menu induk Admin Pusat

DISETUJUI oleh pemilik setelah meninjau [rencana menu induk](../../.agents/planning/MenuIndukAdmin/RENCANA.md). Menggantikan tiga tab induk HP D23, rincian susunan menu D21 dan pintasan Riwayat di Beranda Admin. Di HP, Mitra, Inventori, Produk, Supplier dan Keuangan memakai ringkasan serta ikon. Halaman anak tidak mengulang ikon induk. Di desktop D22 tetap berlaku, klik kelompok membuka tujuan pertama dan submenu hanya ditampilkan di sidebar. Peran tetap filter orang.

Semua Menu menampilkan 12 tujuan. Cari tugas untuk membuka halaman spesifik, termasuk nama lama. Riwayat siaran ada di Komunikasi, Jurnal menjadi alias Aktivitas dan pintasan Beranda memakai Mitra. Pertahankan bilah bawah, Cepat, izin dan jalur kartu Beranda D23. D24 tidak memutuskan perbedaan U55 atau menerapkan eksplorasi playground. [Hasil dan pemulihan](../../.agents/planning/MenuIndukAdmin/D24.md).

## D25 · 31 Desember 2026 · Gerak halaman

DIGANTIKAN oleh D33 (skeleton) atas permintaan pemilik. Persetujuan penggunaan Motion for React melanjutkan spesifikasi gerak pemilik di aplikasi mandiri. Menggantikan efek masuk serentak 0,26 detik pada kartu. Judul dan sapaan masuk saat halaman dibuka. Kelompok konten menunggu area pandang masing-masing. Efek interaksi D20–D24 tetap terpisah dari animasi masuk. [Cakupan, hasil dan pemulihan](../../.agents/planning/MotionD25/STATUS.md).

## D27 · Kasir dan Mitra

[Aturan D27](../../.agents/planning/RevisiD27/STATUS.md) mengganti posisi Cetak D22, menempatkan pengaturan kasir dalam satu baris ringkas dan mengadaptasi tampilan jaringan V4, V5 dan HP.

## D28 · Seluruh jaringan dan segel

Bagan semua cabang menampilkan pohon lengkap. Pesan pribadi langsung dikirim. QR di bawah dokumen dan verifier akun mengikuti [D28](../../.agents/planning/IntegrasiD28/STATUS.md).

## D29 · 31 Desember 2026 · Pembenahan semua role

DISETUJUI oleh pemilik. Lingkup tampilan, alur dan aturan bisnis di web simulasi. Backend dikerjakan sesudahnya.

1. Komunikasi dua arah antara mitra dan Admin Pusat. Siaran tetap satu arah. Menggantikan PRD MSG-01.
2. Menu bawah HP semua role memakai pola Admin dengan isi per role.
3. Cetak dilayani dari Android dan iPhone. iPhone memakai dialog cetak sistem, PDF atau bagikan.
4. Satu form login untuk semua akun, role mengikuti akun. Menggantikan dua portal pada PRD §5.
5. Jurnal otomatis untuk Admin Pusat dan Kepala Cabang. Leader dan Agen tetap memakai kas, HPP dan margin. Menggantikan sebagian pengecualian akuntansi penuh di PRD.
6. Satu orang boleh memproses sendiri. Alasan wajib diisi dan tercatat di jejak audit.
7. Pesanan yang belum dibayar batal otomatis setelah 72 jam dan stoknya dilepas. Tidak berlaku bila bukti atau QRIS sedang berjalan. Lamanya diatur Admin.

Tidak berubah: warna, logo, foto, ikon, 12 tujuan Semua Menu D24, tautan lama, izin role dan aturan harga 3.2. Leader tetap tidak melihat nominal anggota. Tanggal pengakuan memakai tanggal serah barang sebagai asumsi sampai T08 diputuskan. [Status dan pemakaian skill](../../.agents/planning/PembenahanD29/STATUS.md).

## D31 · 31 Desember 2026 · Animasi, kendali, dan akun mitra

DISETUJUI oleh pemilik. Berlaku untuk semua role di web simulasi.

1. Tombol mengecil lalu memegas kembali saat ditekan. Bentuk transparan yang membesar dari titik sentuh DITOLAK pemilik dan tidak boleh dipakai lagi.
2. Pop-up menutup halus. Kendali bawaan browser diganti kendali portal.
3. Akun pusat bernama Admin, tanpa nama orang.
4. Desktop tidak memakai tombol Semua Menu. HP tetap memakainya.
5. Kepala halaman di HP paling banyak dua baris kendali.
6. Admin Pusat boleh membuat akun mitra lewat Excel memakai template sistem. Kepala Cabang tetap lewat penunjukan.
7. Mitra memiliki sub halaman Kelola akun untuk semua akun, filter peran, dan sakelar aktif. Alasan tetap wajib sesuai D29.

D20 dan D25 tetap berlaku untuk bentuk kapsul Cepat dan gerak masuk halaman. [Status D31](../../.agents/planning/AnimasiD31/STATUS.md).

## D32 · 31 Desember 2026 · Web utama ARASS & Co dan web kerja menjadi satu

DISETUJUI oleh pemilik. Menggantikan butir "tidak berubah: warna, logo, foto" pada D29 serta nama SaharaSystem di tampilan.

1. Web utama (landing), toko, dan portal login berada di satu aplikasi. `/` selalu web utama dan memuat tombol Masuk.
2. Gaya web kerja mengikuti warna dan huruf web utama. Susunan menu, alur, ikon menu, renungan, dan ukuran sentuh tidak berubah. Laut bergerak, kelopak, dan teks raksasa tidak dibawa ke web kerja.
3. Pengunjung mengisi keranjang tanpa akun. Akun pelanggan diminta saat checkout, lalu isi keranjangnya pindah.
4. Pesanan web utama dilayani Admin Pusat dengan aturan pesanan pelanggan yang sudah ada.
5. Enam produk contoh herbal diganti MATARA, MAJES, dan SEVRA dengan harga standar Rp399.000. Harga mitra memakai persentase contoh yang lama dan MENUNGGU konfirmasi pemilik.
6. Nama ARASS & Co dipakai di semua role. Pengenal teknis segel dokumen tetap, supaya segel lama tetap terbaca.
7. Sambungan pembeli dan Admin berlaku di satu browser, antar-tab. Pesanan dari perangkat lain menunggu Backend D30.
8. Merah anggur hanya untuk web utama, halaman masuk, dan keranjang pengunjung. Halaman kerja memakai krem, espresso, dan emas di tema terang, serta biru malam dan emas di tema gelap, supaya cocok dengan kartu renungan.
9. Calon mitra mendaftar sendiri lewat tombol di paling bawah web utama. Akun dibuat setelah Admin Pusat menyetujui. Pengundang dipilih Admin, bukan ditetapkan otomatis.
10. Antarmuka tidak memuat kalimat yang menjelaskan cara kerja sistem. Yang tersisa hanya syarat isian, akibat tindakan, peringatan uang atau stok, dan keadaan kosong.
11. Gulir halus hanya di web utama. Pemesanan dan halaman kerja memakai gulir biasa.

[Status D32](../../.agents/planning/IntegrasiD32/STATUS.md).

## D34 · 31 Desember 2026 · Audit global

Menggantikan tampilan awal Daftar di Semua Mitra dan gulir cepat yang melewati beberapa bagian di web utama. Isi lengkap ada di [catatan keputusan](../../.agents/second-brain/core/keputusan.md).

## D36 · 2 Januari 2027 · ARA Innovation dan dua brand

Menggantikan nama dan logo ARASS & Co di semua role (D32 nomor 6), tema gelap biru malam (D32 nomor 8), serta bagian aroma dan jam tayang di web utama. Isi lengkap ada di [catatan keputusan](../../.agents/second-brain/core/keputusan.md).
