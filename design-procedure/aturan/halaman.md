# Peta layar V11

[Daftar rute dan label](../../packages/core/src/navigation.ts) harus diperiksa terhadap PRD §4 dan seluruh handler. Matriks sesi berada di folder privat matriks. Catat tambahan di [laporan](../../.agents/planning/RenovasiV11/STATUS.md).

[Perubahan D18](../riwayat/keputusan.md) mencakup home, orders, pos, history, receipt, communication, mail, access, checkout dan podetail. Tautan alerts membuka dialog pada halaman awal persona kecuali Admin HP sesuai D20. Navigasi lonceng biasa mempertahankan layar asal. [Matriks alur](../../.agents/planning/PerbaikanAlur/STATUS.md).

D19 menambah tindakan pada detail pesanan untuk cek dana, gagal antar, penerimaan kembali, refund terlambat dan persetujuan ongkir. Pesanan, rekonsiliasi, laporan, kasir, checkout dan pesan tetap memakai rute sebelumnya. Laporan Pusat dan tren jaringan ditandai terpisah.

## D20 · Admin Pusat

- Di HP dan Mode HP, gunakan Beranda, Aktivitas, Cepat, Inventori dan Akun. Tombol tengah Cepat sedikit menonjol, memakai lingkaran warna utama dan label sejajar. Kapsul berisi empat aksi dengan ikon 2.5D dan nama yang selalu terlihat. Di Aktivitas, tab Notifikasi menjadi bawaan dan tab Aktivitas menampilkan peristiwa. Tautan alerts menuju Aktivitas di HP. Di desktop, lonceng membuka pop-up pada layar asal.
- Beranda HP menampilkan sapaan, renungan, Perlu perhatian, grid dua baris, tren Nilai atau Pesanan dan performa cabang. Aktivitas terbaru hanya di desktop. Pencarian menu melekat di Semua Menu. Pertahankan filter lokal.
- Pesanan membuka daftar lengkap dengan pemilih kategori. Tautan lama orders?tab=0 tetap menuju kasir. Inventori menyediakan Daftar dan Grid. Lihat [matriks D20](../../.agents/planning/AdminD20/STATUS.md).

## D21 · Admin Pusat

- Desktop. D22 memperbarui navigasi Produk, Inventori, Supplier dan Mitra. Klik kelompok membuka anak pertama yang diizinkan sekaligus menampilkan pilihan di sidebar. Klik lagi pada anak pertama dapat melipat submenu. Daftar produk, Persediaan, Daftar Supplier dan Semua Mitra menjadi anak pertama. Tampilan aktif lainnya memakai kontrol setempat.
- HP. Sesuai D24, Produk, Inventori, Supplier, Mitra dan Keuangan membuka ringkasan dan ikon. Dari hasil pencarian Semua Menu, buka anak langsung dan kembalikan ke pencarian. Dari navigasi bawah, tujuan utama tidak menampilkan Kembali. Sesuai D23, Cepat membuka Keuangan, Ajukan Mitra, POS dan Cabang.
- Mitra. D24 menggantikan tab induk D23. Semua Mitra, Cabang, Pengajuan Masuk, Kelola akun (D31) dan Paket mitra muncul sebagai ikon di induk HP atau submenu desktop. Gunakan filter peran pada Semua Mitra. Tautan per peran dipertahankan. Detail cabang mengelompokkan Ringkasan, Tim, Stok dan Pengalihan.
- Komunikasi. Pilih kontak, ketik isi, lalu kirim. Tombol tambah membuka judul opsional dan pengaturan tambahan. Siaran tetap memiliki judul dan pemilih penerima.

Lihat [cakupan dan pengecualian](../../.agents/planning/AdminD21/STATUS.md).

## D22 · Dokumen transaksi

Gunakan alur dokumen bersama pada detail, riwayat dan setelah pembayaran. POS tidak menampilkan invoice. Struk boleh dicetak biasa atau thermal. Invoice memakai A4. Tautan membawa pengguna ke pratinjau sesuai dokumen asal. Periksa izin sebelum menampilkan data. Surat pesanan Supplier dan laporan memiliki tindakan terpisah. Lihat [matriks D22](../../.agents/planning/DokumenD22/STATUS.md).

## D33 · Seluruh persona

Halaman tanpa baris di sidebar, kepala toko, atau menu bawah HP mendapat tombol Kembali. Halaman menu utama tidak. Halaman panjang menutup dengan tombol Ke atas. Menu aktif yang diklik lagi kembali ke atas. Bagian yang bisa digulir sendiri memakai `overscroll-behavior: contain`.

Mitra yang diklik di Hierarki, Bagan, Daftar, Tim Saya, rincian cabang, dan Kelola akun memakai `useMember` dari `member-panel.tsx`. Desktop menampilkan panel kanan yang isinya berganti saat mitra lain diklik. HP menampilkan lembar dari bawah. Panel tetap terbuka saat kembali dari profil.

## D29 · Semua role

Tata letak HP Admin D20 dan D24 menjadi dasar semua role. Bagian ini diterapkan bertahap, lihat [status](../../.agents/planning/PembenahanD29/STATUS.md).

| Role | Menu bawah HP | Isi Cepat |
|---|---|---|
| Admin Pusat | Beranda, Aktivitas, Cepat, Inventori, Akun | Tetap sesuai D21 |
| Kepala Cabang, Leader, Agen Terafiliasi | Beranda, Pesanan, Cepat, Inventori, Akun | POS, Belanja stok, Catat biaya, Ajukan calon |
| Agen Independen | Beranda, Pesanan, Cepat, Inventori, Akun | POS, Belanja stok, Catat biaya, Ajukan Afiliasi |
| Supplier | Beranda, Katalog, Cepat, Pesanan, Akun | Ajukan Penawaran, Tambah barang, Impor |
| Pelanggan | Katalog, Keranjang, Pesanan, Akun | Tidak ada |

- Satu aksi utama per layar dengan posisi tetap. Di HP menempel di bawah, di desktop di kanan.
- Tombol tidak bergeser atau berubah ukuran saat pesan muncul.
- Pengaturan pendukung dibuka sebagai lembar, lalu kembali ke isian semula. Pindah halaman hanya untuk objek baru.
- Setiap status menyebut langkah berikutnya dan pihak yang bertindak.
- Kembali dari tautan langsung menuju induk halaman, bukan selalu Beranda.

### Halaman baru dan yang berubah bentuk

| Alamat | Role | Isi dan aksi utama |
|---|---|---|
| `login` | Semua | Satu form. Role mengikuti akun. Lupa sandi memakai tautan sekali pakai 30 menit |
| `pos` dengan `step` | Admin dan mitra | HP: pilih, tinjau, bayar, hasil. Desktop: pembayaran menggantikan panel kanan |
| `checkout` dengan `step` | Mitra dan pelanggan | HP: penerimaan, promo, tinjau. Desktop satu halaman |
| `order/ID` | Semua yang berhak | Langkah berikutnya dan pihak yang bertindak, garis waktu, satu aksi utama |
| `product`, `product?edit=ID` | Admin Pusat | Info, Foto, Harga per role, Stok awal |
| `stock/ID` | Admin dan mitra | Stok, batas menipis dan mutasi satu produk. Tujuan ketukan di Inventori dan Stok menipis |
| `count` | Admin dan mitra | Satu sesi opname, tinjauan selisih, lalu simpan |
| `pack` | Admin dan Kepala Cabang | Penerima, produk, harga per penerima, kirim |
| `podetail/ID` | Admin dan Supplier | Penerimaan per baris, tagihan, pembayaran |
| `journal` | Admin dan Kepala Cabang | Transaksi, Neraca saldo, Tutup bulan. Leader dan Agen tidak punya akses |
| `activity?tab=2` | Admin Pusat | Jejak audit dengan saringan dan ekspor |
| `mail` | Mitra | Percakapan dengan Admin Pusat, dan Siaran tanpa kolom balas |
| `communication?to=ID` | Admin Pusat | Percakapan satu mitra. Filter Belum dibalas |
| `accounts` | Admin Pusat | Semua akun, filter peran dan status, sakelar aktif dengan alasan |
| `importMembers` | Admin Pusat | Template Excel, periksa per baris, lalu buat semua akun sekaligus |

### Aturan komponen

- Garis isian memakai token `--edge`, bukan `--line`. Kontrasnya minimal 3:1 di kedua tema.
- Pada formulir dua kolom, bungkus isian dengan `.cell` supaya galat dan petunjuk tetap di bawah isiannya.
- Tombol Tambah yang berubah menjadi pengatur jumlah memakai `Quantity`, supaya fokus papan ketik tidak hilang.
- Di bilah yang menempel di bawah layar, galat dan isian tambahan tumbuh ke atas. Tombolnya diam.
- `Empty` memakai salah satu dari tiga jenis: belum ada data, tidak ditemukan, tidak punya akses.
- Belanja Kepala Cabang ke Pusat menyalakan menu Pesanan Saya. Pesanan dari agen menyalakan Pesanan Masuk.

## D32 · Web utama dan toko

| Alamat | Siapa | Isi dan aksi utama |
|---|---|---|
| `/` | Semua, tanpa atau dengan sesi | Landing. Harga dan stok dari katalog. Pesan, Keranjang, serta Masuk, Akun saya, atau Buka dashboard |
| `/#produk-…` | Semua | Rincian satu produk di atas landing: foto, cerita, kandungan atau notes, harga, stok, jumlah, dan Pesan. Kembali menutupnya |
| `/keranjang` | Pengunjung dan akun selain pelanggan | Keranjang sebelum masuk. Checkout meminta akun pelanggan |
| `/toko`, `/catalog` | Semua | Dialihkan ke bagian brand di landing (`/#brand`) |
| `/login`, `/signup` | Semua | Menyebut jumlah barang yang menunggu bila datang dari Checkout |

- Tautan `/demo/...` dan `/dokumen/...` tanpa sesi membuka halaman masuk, lalu dilanjutkan. Tidak ada lagi sesi Admin otomatis.
- Pelanggan di desktop memakai kepala toko: Toko, Pesanan, Keranjang, Akun. Di HP menu bawah tidak berubah.
- Web kerja kembali ke web utama lewat "Lihat web utama" di sidebar atau menu profil.

Halaman `/daftar-mitra` mengirim "Pengajuan mitra" ke antrean Admin yang sama dengan pengajuan dari pengundang. Tombolnya ada di paling bawah web utama dan di halaman masuk, dan tampil untuk semua orang (D34). Gulir halus dipasang oleh `src/landing/glide.ts` hanya pada web utama. Aturan satu bagian berlaku untuk roda, sentuhan, dan papan ketik. Saat perangkat meminta gerak dikurangi, aturannya sama tetapi pindahnya langsung tanpa animasi.

## D34 · Berlaku untuk semua peran

- Semua Mitra dibuka sebagai Hierarki dua panel. Di HP, cabang menjadi baris yang digeser dan orangnya tampil di bawahnya.
- Judul halaman sama dengan nama menunya, termasuk di Admin.
- Daftar panjang memakai komponen `More`: 20 baris, lalu Tampilkan lagi.
- Pengaturan yang belum lengkap tampil di Beranda Admin dan Kepala Cabang, dan di tempat pengaturan itu dibutuhkan. Setiap peringatan membawa tombol untuk mengisinya.
- Galat formulir tampil di tempatnya dan isian tidak hilang.
- Web utama: satu gerakan gulir berarti satu bagian, sekencang apa pun. Halaman bergerak seketika, 90% sampai dalam sekitar 0,5 detik, lalu mendarat pelan. Gulir cepat beruntun dihitung satu gerakan sampai tangan berhenti sekitar 0,3 detik. Roda yang diputar pelan terus-menerus lanjut satu per satu dan berhenti di setiap bagian. Tombol Kembali ke atas muncul mulai dari galeri (D36). Cara gulirnya diganti D35.

## D36 · Brand

- Katalog, kasir, daftar produk, dan persediaan punya pilihan brand dari `shelves` di `ui.tsx`.
- Formulir produk punya pilihan Brand. Isian ceritanya mengikuti brand: Top, Heart, dan Base untuk parfum, Kandungan dan Ukuran untuk XANARA.
