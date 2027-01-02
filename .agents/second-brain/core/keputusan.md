# SaharaSystem · 29 Desember 2026

D16 · 29 Desember 2026. Instruksi pemilik dan PRD/ERD 3.2 serta Nadia V3 menggantikan keputusan produk lama. Pertahankan data pengguna dan lima akun lama di area transisi sampai alamat email terverifikasi. Gunakan portal simulasi tanpa API. D10 tetap berlaku, satu folder tiap rencana.

D17 · 30 Desember 2026. Pemilik meminta satu tag per bidang. Gunakan [`$pm`](../../skills/pm/SKILL.md) untuk produk dan [`$engineering-workflows`](../../skills/engineering-workflows/SKILL.md) untuk PDev. Agen memilih metode, termasuk untuk tugas gabungan, tanpa meminta tag tambahan. Simpan modul dalam paket masing-masing sebagai referensi internal.

[Rujukan aktif](../../PRD.md)

D18 · 30 Desember 2026. Bagian navigasi Admin Pusat, notifikasi HP dan grafik diperbarui oleh D20. Pemilik meminta notifikasi sebagai pop-up, data grafik saat penunjuk bergerak, tab pertama Pesanan sebagai bawaan, Komunikasi dengan daftar percakapan dan POS satu kasir. Spesifikasi POS terbaru menggantikan pemilihan asal transaksi pada U50. Kanal POS ditetapkan otomatis. Keranjang aktif dan tertahan belum memengaruhi stok, penjualan atau keuangan. Peran, status transfer dan batas simulasi tetap mengikuti 3.2. [Alur dan bukti](../../planning/PerbaikanAlur/STATUS.md).

D19 · 30 Desember 2026. Pemilik meminta tindak lanjut [audit PM D18](../../planning/AuditPM-D18/AUDIT.md) pada web simulasi. [Implementasi dan batasnya](../../planning/AuditPM-D18/TINDAK-LANJUT.md). T08 tetap terbuka. Dasar tanggal serah dan penanda baca yang dipakai dalam demo adalah pilihan implementasi sementara.

D20 · 30 Desember 2026. [Revisi Admin Pusat](../../planning/AdminD20/STATUS.md) menggantikan bagian D18 tentang halaman awal Pesanan, notifikasi pada HP dan grafik. Pemilik memilih 1A, 2C, 3A, 4B dan 5B. Gunakan daftar pesanan, kasir bersama, tombol Cepat dengan empat tujuan, ikon 2.5D, susunan grid B dan Ganti peran di header. Pengalih peran hanya untuk demo.

D20 · Keputusan terakhir mengenai Cepat menggantikan usulan bentuk kipas dan label yang hanya muncul saat disorot. Tombol tengah berbentuk lingkaran hijau yang sedikit menonjol, dengan posisi teks sejajar keempat tetangganya. Kapsul beranimasi dari tombol dan kembali ke titik yang sama. Di dalamnya, tampilkan empat ikon 2.5D beserta nama yang langsung terbaca. Tetap dukung pengurangan gerakan, Escape, Back dan sentuhan di luar.

D20 · Penyempurnaan gerak. Pemilik meminta transisi lebih halus dan ukuran lebih ringkas. Implementasi memakai tombol 48 px serta kapsul hingga 324 × 92 px. Pertahankan kontinuitas posisi dan kecepatan saat ditutup sebelum terbuka penuh. Durasi mengikuti gerak pegas dan preferensi pengurangan gerakan.

## D21 · 30 Desember 2026 · Hierarki Admin Pusat

Arahan terbaru pemilik menggantikan D20 pada pintasan, navigasi dan kepadatan. Urutan Cepat menjadi Keuangan, Mitra Baru, POS dengan ikon kasir, lalu Cabang. Tautan lama ke kasir tetap berlaku. Semua Mitra mendahului Cabang. Desktop memakai tombol sidebar di koordinat tetap dan kelompok yang dapat dibuka. Hilangkan tombol Kembali global pada desktop dan tujuan utama HP. Tampilkan ringkasan sebelum pilihan subhalaman di HP. Utamakan pemisah ringan, ruang kosong dan satu lokasi navigasi per tingkat. Produk serta Cabang memiliki Daftar dan Grid. Komunikasi menempatkan kontak di kiri pada desktop dan memisahkan daftar dari percakapan di HP. Hak akses dan simulasi pesan mengikuti 3.2. Lihat [matriks D21](../../planning/AdminD21/STATUS.md).

## D22 · 30 Desember 2026 · Dokumen transaksi, sidebar dan notifikasi

DISETUJUI oleh pemilik. Sebelum lunas, tampilkan tagihan di detail dan pertahankan langkah penerbitan invoice untuk pembayaran. Setelah lunas tampilkan Buat Struk untuk POS, serta Buat Invoice dan Buat Struk untuk penjualan non-POS. Buka pratinjau dengan tombol printer di kanan atas dan tiga pilihan di bawah berupa Unduh sesuai jenis, Bagikan dan Salin Link. Pilihan WhatsApp dan email hanya menampilkan simulasi dalam aplikasi.

Hitung tujuh hari sejak pembuatan tautan pertama untuk jenis dan revisi yang sama. Pengiriman ulang tidak memperpanjang waktu. Hanya pembeli dan penjual terkait dengan izin yang berlaku di sesi demo dapat membukanya. Saat kedaluwarsa, terbitkan ulang dari riwayat pesanan dengan data asli dan waktu pembuatan PDF. Jangan mengubah nilai transaksi untuk cetak ulang.

D22 menggantikan bagian klik kelompok desktop pada D21. Klik membuka anak pertama yang diizinkan. Pop-up lonceng diperluas dan daftar menggulir sendiri. Halaman Aktivitas HP tetap dipertahankan. Lihat [implementasi dan uji](../../planning/DokumenD22/STATUS.md).

## D23 · 30 Desember 2026 · Menu Admin Pusat

DISETUJUI untuk dicoba berdasarkan persetujuan pemilik atas [audit PM](../../planning/AuditPM-Menu/AUDIT.md). Menggantikan bagian urutan navigasi dan label Mitra pada D21. D22 tetap membuka anak pertama. Sidebar dan tab HP memuat Semua Mitra, Cabang, Pengajuan Masuk. Kepala Cabang, Leader dan Agen menjadi penyaring yang terlihat. Tautan lama, cakupan data, dua jenis afiliasi, aksi massal dan pemisahan agen baru dipertahankan. Ajukan Mitra membuka formulir. Pengajuan Masuk membedakan Menunggu dan Selesai.

Untuk uji coba ini kartu Beranda mempertahankan antrean pengajuan mitra sesuai jumlah menunggu. Ini pilihan implementasi mengikuti usulan audit dan perilaku sebelumnya. PRD §19.1 U55 menyebut formulir terlebih dahulu. Validasi dengan pemilik dan pengguna sebelum menjadikannya keputusan permanen. Lima tujuan bawah HP dan pintasan Beranda tidak diganti. Lihat [bukti D23](../../planning/AuditPM-Menu/D23.md). Prototipe playground terpisah tidak diterapkan.

## D24 · 30 Desember 2026 · Menu induk Admin Pusat

DISETUJUI oleh pemilik setelah meninjau [rencana menu induk](../../planning/MenuIndukAdmin/RENCANA.md). Menggantikan tiga tab induk HP D23, rincian susunan menu D21 dan pintasan Riwayat di Beranda Admin. Di HP, Mitra, Inventori, Produk, Supplier dan Keuangan memakai ringkasan serta ikon. Halaman anak tidak mengulang ikon induk. Di desktop D22 tetap berlaku, klik kelompok membuka tujuan pertama dan submenu hanya ditampilkan di sidebar. Peran tetap filter orang.

Semua Menu menampilkan 12 tujuan. Cari tugas untuk membuka halaman spesifik, termasuk nama lama. Riwayat siaran ada di Komunikasi, Jurnal menjadi alias Aktivitas dan pintasan Beranda memakai Mitra. Pertahankan bilah bawah, Cepat, izin dan jalur kartu Beranda D23. D24 tidak memutuskan perbedaan U55 atau menerapkan eksplorasi playground. [Hasil dan pemulihan](../../planning/MenuIndukAdmin/D24.md).

## D25 · 31 Desember 2026 · Gerak aplikasi

DISETUJUI. Pemilik menyetujui Motion for React di portal lokal setelah permintaan awal tentang efek Framer. Pertahankan desain D24 dan izin tiap akun. Cakupan meliputi tujuh persona, autentikasi, desktop, Mode HP serta viewport sempit. Pengaturan kurangi gerakan menghilangkan penundaan, termasuk jika berubah saat animasi berjalan. [Implementasi dan bukti](../../planning/MotionD25/STATUS.md).

## Playground Hierarki Mitra · 31 Desember 2026 · ACC PRD, ERD & Design Layout (Fleksibel)

DISETUJUI pemilik sebagai acuan blueprint di `playground/HIERARKI-MITRA/` ([PRD](../../../playground/HIERARKI-MITRA/PRD-HIERARKI-MITRA.md), [ERD](../../../playground/HIERARKI-MITRA/ERD-HIERARKI-MITRA.md), [Design Layout](../../../playground/HIERARKI-MITRA/DESIGN-LAYOUT-HIERARKI-MITRA.md)) mencakup arah V4 (2-Panel Desktop), V5 (Bagan Visual Desktop), Khusus HP, tampilan status ganda (termasuk NET-01), navigasi kembali, dan pindah jabatan 1-langkah. **Belum diterapkan ke sistem utama** dan **desain tidak dipatenkan** — wajib disesuaikan kembali dengan navigasi D24, sidebar utama, dan skala cabang saat nanti dikerjakan di sistem utama. PRD dan ERD Final 3.2 tetap menjadi otoritas bisnis dan integritas data.

## D26 · 31 Desember 2026 · Integrasi playground

Pemilik meminta QRIS, POS dan hierarki mitra di aplikasi utama. CRYPTO-RECEIPT ditunda. [Lingkup demo, pengujian dan batas](../../planning/IntegrasiD26/STATUS.md).

## D27 · Alur cetak, kasir dan hierarki

Cetak pindah ke bawah bersama tiga aksi dokumen. Tawarkan cetak setelah lunas. POS menampilkan pengaturan QRIS, shift dan koneksi printer. Hierarki dua panel dan bagan tersedia di desktop, HP memakai susunan bertingkat. [Rincian](../../planning/RevisiD27/STATUS.md).

## D28 · 31 Desember 2026 · Segel dokumen dan komunikasi

Pemilik melanjutkan CRYPTO-RECEIPT setelah penundaan D26 dan D27. Pohon seluruh cabang harus menampilkan anggota sekaligus. Pesan pribadi dikirim langsung dan dapat dihapus pengirim. [Penerapan dan batas demo](../../planning/IntegrasiD28/STATUS.md).

## D29 · 31 Desember 2026 · Pembenahan semua role

DISETUJUI oleh pemilik. Lingkup tampilan, alur dan aturan bisnis di web simulasi. Backend dikerjakan sesudahnya.

1. Komunikasi dua arah antara mitra dan Admin Pusat. Siaran tetap satu arah. Menggantikan PRD MSG-01.
2. Menu bawah HP semua role memakai pola Admin dengan isi per role.
3. Cetak dilayani dari Android dan iPhone. iPhone memakai dialog cetak sistem, PDF atau bagikan.
4. Satu form login untuk semua akun, role mengikuti akun. Menggantikan dua portal pada PRD §5.
5. Jurnal otomatis untuk Admin Pusat dan Kepala Cabang. Leader dan Agen tetap memakai kas, HPP dan margin. Menggantikan sebagian pengecualian akuntansi penuh di PRD.
6. Satu orang boleh memproses sendiri. Alasan wajib diisi dan tercatat di jejak audit.
7. Pesanan yang belum dibayar batal otomatis setelah 72 jam dan stoknya dilepas. Tidak berlaku bila bukti atau QRIS sedang berjalan. Lamanya diatur Admin.

Tidak berubah: warna, logo, foto, ikon, 12 tujuan Semua Menu D24, tautan lama, izin role dan aturan harga 3.2. Leader tetap tidak melihat nominal anggota. Tanggal pengakuan memakai tanggal serah barang sebagai asumsi sampai T08 diputuskan. [Status dan pemakaian skill](../../planning/PembenahanD29/STATUS.md).

## D31 · 31 Desember 2026 · Animasi, kendali, dan akun mitra

DISETUJUI oleh pemilik. Berlaku untuk semua role di web simulasi.

1. Tombol mengecil lalu memegas kembali saat ditekan. Bentuk transparan yang membesar dari titik sentuh DITOLAK pemilik dan tidak boleh dipakai lagi.
2. Pop-up menutup halus. Kendali bawaan browser diganti kendali portal.
3. Akun pusat bernama Admin, tanpa nama orang.
4. Desktop tidak memakai tombol Semua Menu. HP tetap memakainya.
5. Kepala halaman di HP paling banyak dua baris kendali.
6. Admin Pusat boleh membuat akun mitra lewat Excel memakai template sistem. Kepala Cabang tetap lewat penunjukan.
7. Mitra memiliki sub halaman Kelola akun untuk semua akun, filter peran, dan sakelar aktif. Alasan tetap wajib sesuai D29.

D20 dan D25 tetap berlaku untuk bentuk kapsul Cepat dan gerak masuk halaman. [Status D31](../../planning/AnimasiD31/STATUS.md).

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

[Status D32](../../planning/IntegrasiD32/STATUS.md).

## D33 · 31 Desember 2026 · Backend penuh dan rilis ke Vercel

DISETUJUI oleh pemilik. Menggantikan D30, aturan "portal berjalan mandiri", dan butir 7 pada D32.

1. Situs dipasang di Vercel, database MariaDB di Railway wilayah Singapura.
2. Ada dua lingkungan. `uji` memuat satu akun per peran bersandi 123123 yang tidak ditampilkan di halaman masuk. `produksi` hanya memuat satu Admin bersandi acak dan menolak menyala bila akun uji ditemukan.
3. Masuk dengan Google hanya untuk pelanggan. Ini menggantikan PRD ID-01 yang juga mengizinkan mitra.
4. Pembayaran lewat transfer dan QRIS statis. Admin memeriksa uang masuk lalu menandai lunas.
5. Kutipan Al-Qur'an dan hadis berasal dari QuranEnc dan HadeethEnc, dan tampil setelah diperiksa.

Keputusan teknis selama pengerjaan:

- Isi aplikasi disimpan utuh di tabel `entities`. Tabel 3.2 untuk akun, stok, pesanan, dan jejak audit diisi dalam transaksi yang sama, jadi trigger pengaman tetap berlaku. Pembelian, voucher, promo, dan pesan baru ada di `entities`.
- Berkas disimpan di database, bukan Vercel Blob, supaya satu cadangan memuat semuanya.
- Segel struk ditandatangani server. Sertifikat per perangkat dihapus.
- Sepuluh tabel login lama dihapus setelah isinya dicadangkan (D16).

Keputusan pemilik setelah mencoba, 31 Desember 2026:

- Keluar ada di menu foto profil. Di HP, tombol yang sama juga ada di paling bawah halaman Akun.
- Di desktop, foto profil dan tombol tema berada di kaki sidebar yang selalu terlihat. Kanan atas hanya memuat lonceng.
- Tombol pindah Mode HP dan Desktop dihapus. Tampilan mengikuti lebar layar.
- Setiap orang di daftar dan bagan mitra menampilkan nama lalu jabatan. Tanda Baru berbentuk pil di pojok kanan.
- Filter di Kelola akun memakai satu tombol ikon.
- Berlaku untuk semua peran kecuali pemilik menyebut Admin Pusat saja.
- Pindah halaman memakai skeleton singkat di letak isi yang sebenarnya. Kembali dan pindah tab hanya memudar. Efek kartu muncul satu per satu (D25) dicabut.
- Tombol Kembali tampil di setiap halaman yang tidak punya baris menu, di desktop dan HP. Halaman menu utama tetap tanpa tombol itu.
- Halaman panjang menawarkan Ke atas di ujungnya. Menu aktif yang diklik lagi juga kembali ke atas. Sidebar dan lembar yang mentok tidak menggerakkan halaman di belakangnya.
- Minus pada jumlah satu menghapus barang, di POS dan di keranjang belanja.
- Kartu produk di kasir HP memuat tombol kurangi, jadi jumlah bisa diturunkan tanpa membuka keranjang.
- Mitra yang diklik menampilkan ringkasan: panel kanan di desktop, lembar dari bawah di HP. Isinya data orang itu saja, dengan Buka profil di paling bawah. Berlaku untuk Admin, Kepala Cabang, dan Leader. Leader tetap tidak melihat nominal dan nomor HP.
- Harga per role menjadi kartu sendiri di rincian produk.
- Formulir promo (Admin) menampilkan catatan voucher sesuai penerima. Voucher cabang hanya terbit untuk pembelian Leader dan Agen Terafiliasi, karena Agen Independen dan Pelanggan membeli langsung dari Pusat.
- Tampilan awal Semua Mitra adalah Daftar. (Diganti D34.)
- Web utama: satu gulir berarti satu bagian. (Gulir cepat yang melewati beberapa bagian dicabut D34.) Scroll-snap bawaan browser tidak dipakai lagi karena menarik geseran pendek kembali di HP.
- Kepala web utama menempel di atas setelah digulir.
- Produk tanpa foto memakai gambar berlogo ARASS & Co.
- Momen parfum yang memakai parfum sama tetap berganti foto dan kalimat. Zoom pelan hanya pada tiga foto.

[Status D33](../../planning/BackendD33/STATUS.md).

## D34 · 31 Desember 2026 · Audit global dan koreksi

- Semua Mitra dibuka sebagai Hierarki dua panel. Di HP panel kiri menjadi baris cabang yang digeser, dengan tombol cari cabang. Isi cabang tampil tepat di bawahnya. Daftar dan Bagan tetap bisa dipilih.
- (Diganti D35.) Web utama: satu gerakan gulir selalu berhenti di satu bagian berikutnya, sekencang apa pun. Sentilan atau sapuan cepat beruntun dihitung satu gerakan sampai tangan berhenti sekitar 0,3 detik. Roda yang diputar pelan terus-menerus lanjut satu per satu (1 Januari 2027, menggantikan versi yang kaku lalu versi yang melompat saat digulir cepat). Bagian yang lebih tinggi dari layar HP berhenti dulu di ujungnya.
- Daftar sebagai mitra di kaki web utama tampil untuk semua orang, juga saat masuk sebagai Admin atau mitra.
- Akun Admin tetap satu dengan kata sandi saja. Risikonya diterima pemilik. Pemulihannya lewat `scripts/pulihkan-admin.mjs`, hanya untuk pemegang akses database.
- Biaya dan tagihan supplier yang salah dibatalkan dengan alasan. Catatan lama tetap terlihat, biaya mendapat jurnal pembalik bertanggal hari pembatalan, dan bulan yang sudah ditutup tidak berubah. Tagihan supplier tidak pernah masuk jurnal, jadi tidak perlu pembalik.
- Nota offline memakai waktu jual, kecuali bulannya sudah ditutup. Harga sebelum perubahan terakhir diterima sampai 24 jam. Menghapus nota yang ditolak wajib beralasan, dan tutup shift menunggu antrean kosong.
- Pendaftaran dengan email atau nomor HP yang sudah dipakai: layar menjawab sama, pemiliknya diberi tahu lewat email.
- Web utama punya tombol Kembali ke atas.
- Judul halaman Admin sama dengan nama menunya.
- Daftar panjang menampilkan 20 baris lalu Tampilkan lagi. Pakai komponen `More` di `ui.tsx`.
- Pengaturan yang belum lengkap tampil di Beranda Admin dan Kepala Cabang dengan tombol untuk mengisinya. Ambil sendiri mati sampai alamat penjual terisi.
- Supplier tidak bisa mencatat pengeluaran. Akun yang dibatasi tidak bisa membuat atau membatalkan QRIS.
- Formulir yang ditolak server menampilkan galatnya di tempat dan menjaga isian. Setiap `Form` meneruskan `{ raise: true }`.
- Penanda gaya selebar halaman memakai `useMark`, bukan `body:has(…)`, karena yang kedua membebani setiap ketukan.
- Server membuang ingatannya bila database dikembalikan ke salinan lama. Menyalakan ulang server setelah pemulihan tetap dianjurkan.

[Status D34](../../planning/AuditD34/STATUS.md).

## D35 · 1 Januari 2027 · Gulir dan perpindahan web utama

- Web utama bergulir bebas dan halus. Aturan satu gulir satu bagian dicabut karena terasa dipaksa. Halaman hanya dirapikan ke awal atau ujung bagian bila titik berhentinya memang sudah dekat (paling jauh 28% tinggi layar), selagi masih bergerak. Tidak pernah ditarik mundur.
- Perpindahan antara web utama, keranjang, masuk, daftar, dan dokumen hukum saling memudar, juga lewat tombol Kembali. Halaman kerja tetap memakai skeleton D33.
- Kembali ke web utama menuju tempat yang terakhir dibaca, juga bila alamatnya memuat bagian seperti `#jam`.
- Perangkat yang meminta gerakan dikurangi mendapat gulir bawaan browser dan pindah halaman langsung.

## D36 · 2 Januari 2027 · ARA Innovation dan dua brand

- Nama sistem dan perusahaan menjadi ARA Innovation. ARASS & Co tetap nama brand parfum, dan XANARA brand perawatan kulit. Nama PT tidak tampil di mana pun, kecuali di papan nama Bunda Ara.
- Web utama mengikuti rancangan dua brand dari pemilik. Bagian jam tayang dan pemilih aroma dari D32 dan D33 dihapus.
- Semua pesanan lewat sistem sendiri. Tidak ada lagi tautan Lynk.id.
- Tujuh produk. Harga umum XANARA Rp299.000, dan harga mitranya memakai persentase yang sama dengan parfum: 209.000, 239.000, 254.000, dan 269.000.
- Setiap produk punya rincian di `/#produk-…` yang bisa dibagikan.
- Tombol WhatsApp CS mengikuti nomor di Kontak bantuan pada Pengaturan perusahaan, dan tersembunyi bila nomornya kosong.
- Daftar sebagai mitra tetap di kaki web utama.
- Katalog, kasir, dan persediaan disaring per brand. Produk tanpa brand disaring menurut kategorinya.
- Tema malam web kerja mengikuti malam di web utama: cokelat gelap dan emas, bukan lagi biru malam. Kartu renungan tidak berubah.
- Struk dan invoice yang terbit sebelum D36 tetap memakai nama penerbit saat itu dan tidak diberi logo baru.
- Kunci keranjang `arass.keranjang` dan penanda teknis segel tidak diganti, supaya keranjang dan dokumen lama tetap berlaku.
- Database yang sudah berisi diperbarui lewat `scripts/perbarui-d36.mjs`. Harga, stok, dan teks yang sudah diubah Admin tidak ditimpa.

[Status D36](../../planning/IntegrasiD36/STATUS.md).
