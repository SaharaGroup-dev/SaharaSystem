# Usulan pengelompokan menu Admin Pusat

30 Desember 2026 · Disetujui dan [diterapkan dalam D24](D24.md) · [Peta interaktif](index.html) · [Pemetaan 49 pintasan](pemetaan.csv)

## Masalah yang perlu diselesaikan

Di HP, pengguna yang mau mencari agen melihat pilihan Semua Mitra, Cabang dan Pengajuan Masuk. Di bawahnya ada pilihan Semua, Kepala Cabang, Leader dan Agen. Kemudian ada Daftar dan Hierarki. Ketiganya tampak seperti cara pindah halaman padahal fungsinya berbeda. Di desktop, sidebar sudah menyediakan tingkat pertama.

Keputusan pemilik untuk perencanaan ini adalah mengurangi pengulangan pilihan, menempatkan riwayat komunikasi di Komunikasi dan mengelompokkan fungsi keuangan. Susunan, angka 12, nama tombol, serta perubahan pintasan Beranda berikut adalah **usulan untuk dinilai**. Dokumen ini menyimpan usulan saat D23 berjalan. D24 menggantikan bagian navigasi induknya. Lingkup terbatas pada Admin Pusat.

## Semua Menu di HP

Pertahankan pencarian di atas. Pakai satu bidang ikon 2,5D berlabel, empat kolom pada lebar yang memadai. Pada 320 px atau teks diperbesar, izinkan tiga kolom agar label tetap utuh. Pisahkan baris dengan jarak, tanpa kartu untuk setiap kelompok.

| 1 | 2 | 3 | 4 |
|---|---|---|---|
| Pesanan | POS | Mitra | Komunikasi |
| Produk | Inventori | Supplier | Promo |
| Keuangan | Laporan | Aktivitas | Akun |

Urutan membaca mengikuti transaksi dan orang, barang dan promosi, lalu pengelolaan. Ini mengurangi 37 ikon awal dari 49 menjadi 12. Tugas yang sama tidak mendapat ikon kedua. Aktivitas, Inventori dan Akun tetap ada karena bilah bawah tersembunyi saat Semua Menu terbuka. Beranda bisa dicari dan tetap di bilah bawah. Kembali menuju asal dan memulihkan posisi, termasuk bila berangkat dari halaman selain Beranda. Cepat tetap pemicu tindakan.

**Pencarian lintas menu.** Pisahkan data tujuan berizin dari daftar ikon yang terlihat. Saat mengetik, tampilkan kecocokan tugas spesifik lebih dahulu, disertai nama induk. Ketuk hasil langsung menuju tujuan, meskipun ikon itu tidak tampil di halaman awal. Cari juga nama lama, peran, alias dan tindakan yang belum masuk dalam 49 ikon, misalnya catat biaya, tawarkan paket, undang agen, stok keluar dan siaran baru. Jaga akses lewat tautan lama, pesan, notifikasi serta tombol Cepat. Jangan menampilkan tujuan atau jumlah pekerjaan yang tidak boleh dilihat akun.

## Perjalanan utama di HP

### Mitra

1. Buka **Mitra**. Tampilkan judul, tombol Ajukan Mitra, lalu ringkasan Mitra aktif, Cabang dan Menunggu tinjauan. Hitung orang unik yang berhak dilihat, unit cabang dan permintaan menunggu secara terpisah. Jangan menyamakan seluruh anggota dengan yang aktif. Samakan cakupan angka dengan daftar tujuan.
2. Satu baris ikon **Semua Mitra · Cabang · Pengajuan masuk · Paket mitra**. Jika ada pekerjaan mendesak cukup beri angka pada tujuan terkait. Hindari daftar menu kedua di bawahnya.
3. Setelah memilih ikon, ganti isi halaman. Tampilkan judul anak dan satu Kembali. Ringkasan dan keempat ikon tidak ikut tampil. Dari anak kembali ke ringkasan, dari hasil pencarian kembali ke kata kunci semula. Dari Cepat atau kartu tugas kembali ke asal tanpa melewati ringkasan buatan.
4. **Semua Mitra** menampilkan pencarian dan satu baris pilihan peran. Afiliasi muncul hanya bila Agen dipilih. Pada layar sempit satukan cabang, afiliasi, status dan bulan bergabung di Filter. Tampilkan batasan aktif dan Hapus filter. Daftar atau Hierarki dipilih lewat satu tombol tampilan berlabel. Ekspor dan tindakan massal mengikuti cakupan yang terlihat.
5. **Cabang** membuka daftar unit. Daftar dan grid memakai data sama. Setelah memilih Solo, detail memakai satu tingkat Ringkasan, Tim, Stok dan Pengalihan. Tampilkan penanggung jawab yang dapat dibuka. Kepala Cabang tetap peran orang.
6. **Pengajuan masuk** memakai Menunggu dan Selesai dalam satu daftar. Jenis permintaan menjadi filter. Ajukan Mitra membuka formulir dan menjelaskan bahwa aktivasi menunggu persetujuan. **Paket mitra** memuat paket yang dipantau dan tombol Tawarkan paket.

### Keuangan

- Ringkasan mengikuti periode yang terlihat. Tampilkan dana terverifikasi, pengeluaran dan refund tertunda. Beri keterangan bila saldo tertunda memakai kondisi saat ini di luar rentang periode. Tampilkan Catat biaya sebagai tindakan.
- Empat ikon **Cek mutasi bank · Tagihan supplier · Voucher restok · Pengeluaran**. Gunakan kembali daftar pengeluaran dan formulir biaya yang sudah ada. Sediakan rincian transaksi dan ekspor di bawah ringkasan tanpa mengulang daftar tujuan. Refund tertunda menuju pesanan yang relevan. Uji kesesuaian daftar dan nilai karena kategori Refund juga bisa memuat kasus selesai.
- Rekonsiliasi memuat Belum diperiksa, Selisih dan Terverifikasi. Cek pembayaran di Beranda tetap membuka bukti pesanan. Hindari mencampur keduanya di satu angka.
- **Laporan** tetap pintu analisis. HPP dan margin di sini, dengan tautan kontekstual dari rincian keuangan. Tagihan supplier berurusan dengan uang, sedangkan penerimaan barang tetap di detail PO.

### Modul lain

| Induk | Layar pertama di HP | Isi dan tindakan |
|---|---|---|
| Inventori | Ringkasan stok dan 4 ikon | Persediaan, Mutasi stok, Stok opname, Karantina. Di Mutasi stok letakkan Catat masuk dan Catat keluar bersama riwayat. Pertahankan pintasan ke SKU menipis. |
| Produk | Ringkasan katalog dan 3 ikon | Daftar produk, Impor produk dan Riwayat harga. Gunakan pemilih tampilan untuk daftar atau grid. |
| Supplier | Ringkasan pasokan dan 3 ikon | Daftar supplier, Penawaran masuk dan Pembelian. Buat PO adalah aksi. Satukan PO aktif dan tertutup sebagai Aktif dan Selesai. Tetap tampilkan status asli, termasuk batal. |
| Pesanan | Langsung Semua pesanan | Satu pemilih kategori. Pesanan masuk, Restok cabang, Retur, Pengalihan, Bukti pembayaran, Pengiriman, Refund dan Riwayat pesanan. Kartu Beranda tetap memfilter antrean khusus. |
| POS | Langsung kasir | Riwayat POS dan cetak ulang struk dari kasir. |
| Komunikasi | Langsung daftar percakapan | Pertahankan Siaran baru dan Riwayat siaran di halaman ini. Hindari tab kedua untuk peran kontak, gunakan filter. |
| Promo | Langsung daftar promo | Buat promo dan Riwayat promo dari daftar. |
| Laporan | Langsung laporan transaksi | Periode, cakupan, performa cabang, HPP dan margin, ekspor. |
| Aktivitas | Notifikasi dan Aktivitas | Jurnal dan tab Aktivitas memakai umpan yang sama. Riwayat transaksi keuangan, pesanan serta kasir tetap terpisah. |
| Akun | Daftar berjudul Pribadi dan Perusahaan | Kontak, keamanan, rekening, pengaturan perusahaan, akses dan pemulihan. Tanpa halaman perantara tambahan. |

## Desktop, Beranda dan pintasan

- Pertahankan urutan sidebar D23 dan aturan D22. Klik induk membuka anak pertama yang diizinkan, misalnya Semua Mitra atau Persediaan. Sidebar menampung tujuan saudara. Jangan render baris ikon HP atau deretan tab yang menyalin sidebar. Keuangan membuka ringkasan dan rincian, Laporan membuka laporan transaksi. Tampilkan aksi seperti Buat PO di konten. Pertahankan pop-up lonceng.
- Pertahankan lima tombol bawah HP dan isi Cepat. Uji mengganti pintasan Riwayat di Beranda HP dengan Mitra. Alasannya, Riwayat tersebut menampilkan isi tab Aktivitas dan pengguna tidak perlu melewati Semua Menu untuk mencapai direktori. Jangan menghilangkan jalur lama dari pencarian.
- Hilangkan tiga ikon Perlu perhatian di Semua Menu. Kartu dengan angka di Beranda tetap membuka pekerjaan langsung. Pengajuan masuk di Mitra mencakup seluruh jenis yang diizinkan. Kartu Beranda D23 hanya pengajuan mitra. Tujuan antrean dibanding formulir pada U55 masih perlu diselaraskan tersendiri.
- PRD §18.3 dan U54 menghendaki semua tujuan berizin dapat dijangkau. Usulan mengubah kepadatan tampilan awal dan mempertahankan akses melalui induk serta pencarian. Jangan menghapus rute ketika menyingkat grid. Jadikan alias hanya penunjuk ke tujuan yang sama.

## Uji sebelum dan sesudah

Uji tanpa menyebut nama menu kepada admin pemula. Bandingkan dengan D23. Catat pilihan pertama, jumlah ketukan, salah masuk, kebutuhan bantuan dan apakah pengguna dapat kembali ke konteks awal. Belum ada pengukuran keberhasilan pengguna. Risiko terbesar adalah satu langkah tambahan untuk akses langsung ke direktori dan pencatatan stok. Uji pintasan dan pencarian sebelum menambah ikon baru.

| Tugas | Jalur yang diharapkan dari induk |
|---|---|
| Cari Dimas setelah tadi mencari Leader | Mitra → Semua Mitra → hapus filter tanpa kehilangan nama |
| Cari siapa yang memimpin Solo | Mitra → Cabang → Solo |
| Tinjau pengajuan lama | Mitra → Pengajuan masuk → Selesai |
| Temukan siaran sebelumnya | Komunikasi → Riwayat siaran |
| Periksa transfer yang selisih | Keuangan → Cek mutasi bank → Selisih |
| Catat barang keluar | Inventori → Mutasi stok → Catat keluar |
| Lihat PO yang sudah ditutup | Supplier → Pembelian → Selesai |

**Urutan implementasi jika disetujui.** Pisahkan indeks pencarian dari tampilan grid. Siapkan jalur anak dan tombol kembali untuk Mitra serta Keuangan. Satukan mutasi dan pembelian. Periksa semua tautan sebelum mengurangi ikon. Terakhir uji HP, Mode HP, desktop, hak akses, riwayat kembali, refresh, tema, keyboard, fokus dan penyimpanan filter. Tetap pisahkan perubahan ini dari eksplorasi bagan organisasi di playground.

## Dasar pemeriksaan

Pemeriksaan lokal 30 Desember 2026 memakai Chromium sentuh 390 × 844, Admin Pusat demo. Seluruh 49 tombol di Semua Menu dibuka, diperiksa URL dan judul tujuannya, kemudian kembali ke daftar. Tidak ada pengiriman formulir. Bukti lokal di `D:/SaharaSystem-Private/PetaMenu-Admin-20261230-Plan`. Peta interaktif hanya alat diskusi. Nama dan angka adalah bukti kondisi atau usulan, bukan aturan bisnis baru.

Sumber aplikasi di `apps/web/src` mencakup `navigation.ts`, `admin.tsx`, `main.tsx`, `home.tsx`, `office.tsx`, `shop.tsx`, `people.tsx`, `directory.tsx`, `communication.tsx` dan `pos.tsx`. Dasar keputusan dari [D23](../AuditPM-Menu/D23.md) serta PRD 3.2 §4, §18.3 dan U54–U55.
