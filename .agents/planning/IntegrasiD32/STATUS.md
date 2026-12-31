# D32 · Web utama ARASS & Co dan web kerja menjadi satu

Disetujui pemilik pada 31 Desember 2026. Lingkup: web simulasi. Rancangan awal ada di [RENCANA](RENCANA.md). Arahan pemilik sesudahnya, terutama soal warna dan teks, menggantikan bagian rencana yang berbeda.

## Kemajuan

| Bagian | Isi | Status |
|---|---|---|
| Gaya bersama | Token warna, Marcellus untuk nama dan judul, sudut lebih tegas | Selesai, diuji |
| Warna kerja | Krem, espresso, emas, dan biru malam dari kartu renungan. Merah anggur hanya di halaman publik | Selesai, diuji |
| Nama dan logo | ARASS & Co di semua role, dokumen, dan struk | Selesai, diuji |
| Produk | MATARA, MAJES, SEVRA menggantikan enam produk herbal | Selesai, harga mitra menunggu pemilik |
| Web utama | Landing dalam React, harga dan stok dari katalog, tombol Masuk dan Keranjang, gulir halus | Selesai, diuji |
| Pemesanan | Keranjang tanpa akun, daftar saat checkout, invoice, bukti bayar, kirim, terima | Selesai, diuji |
| Pendaftaran mitra | Tombol di paling bawah web utama, masuk ke antrean Pengajuan mitra | Selesai, diuji |
| Antar-tab | Data simulasi di localStorage, tombol Atur ulang data simulasi | Selesai, diuji |
| Teks | Kalimat penjelas cara kerja sistem dihapus di semua role | Selesai |

## Hasil uji

Uji akhir pada 31 Desember 2026: lint dan tipe bersih, 140 uji unit lulus, build berhasil. E2E penuh pada hasil build: 250 lulus, 1 gagal, 5 dilewati karena khusus satu ukuran layar. Yang gagal adalah `portal` U31 U41 U57. Uji itu kadang mengisi kotak pencarian halaman sebelumnya, karena labelnya juga memuat "SKU". Setelah pencarian labelnya dibuat tepat, uji itu lulus 20 kali berturut-turut.

Pada putaran penuh sebelumnya, tiga uji lain (`press` klik di pinggir, `portal` notifikasi dan grafik, `portal` lima harga) gagal satu kali. Semuanya lulus saat diulang empat kali.

Uji pembanding sebelum kode berubah: 129 uji unit lulus, E2E 228 lulus dan 5 gagal.

Kontras teks tujuh role dan halaman publik diperiksa di tema terang dan gelap, pada lebar 1440 dan 390. Tidak ada yang di bawah batas dan tidak ada halaman yang bergeser ke samping. Web utama dibandingkan dengan versi zip dan sesuai.

## Uji lama yang disesuaikan

Tidak ada uji yang dihapus. Angka baru dihitung dari aturan harga.

| Berkas | Penyesuaian | Sebab |
|---|---|---|
| Semua E2E kecuali `d29` dan `toko` | Memakai sesi Admin dari `tests/sesi.ts` | Pengunjung tanpa sesi tidak lagi otomatis menjadi Admin |
| `portal`, `pm`, `operations`, `d28`, `d29`, `menu-admin`, `mitra` | Nama produk, harga, dan stok | Katalog parfum |
| `motion` | Layar uji dipendekkan, stok menipis dibaca di cabang | Katalog hanya tiga produk dan stok pusat cukup |
| `press` | Warna teks utama | Palet baru |
| `portal` D20 | Menu profil memuat "Lihat web utama" | Sambungan ke web utama |
| `portal` U29, U31 | Tombol dicari di isi halaman, panel saringan tidak ditutup | Tertinggal sejak D31, sudah gagal sebelum D32 |

## Menunggu pemilik

- Harga mitra: Kepala Cabang Rp279.300, Leader Rp319.200, Agen Terafiliasi Rp339.150, Agen Independen Rp359.100. Angka ini berasal dari persentase contoh yang lama.
- Uji di HP fisik.

## Batas

- Pesanan dan pendaftaran mitra hanya terlihat di browser yang sama. Perangkat lain menunggu [Backend D30](../BackendD30/).
- Pembayaran, email, dan QRIS masih simulasi. Pendaftaran hanya menerima email `.test` atau `.invalid`.
- Jangan dipakai untuk pembeli sungguhan sebelum D30 selesai.
- Tautan Lynk.id tidak lagi ada di web utama.
