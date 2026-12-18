# ARA · Panduan antarmuka

Disusun dari keputusan desain proyek dan [Prototipe V1](../docs/referensi/Prototipe-V1.html). Buka demo langsung di browser dengan data fiktif. Demo menyimpan simulasi di localStorage. Jangan salin kode, data, penyimpanan, aset tertanam atau pemeriksaan aksesnya ke aplikasi. Ketika demo berbeda dengan PRD, ikuti PRD.

## Alur yang harus mudah dilakukan

| Pengguna | Tampilan pertama | Interaksi utama |
| --- | --- | --- |
| Agen | Katalog di HP, kartu produk besar, saldo mingguan ringkas | Cari produk, periksa stok, atur jumlah, tinjau keranjang, konfirmasi pesanan, buka invoice dan lacak status. |
| Leader | Ringkasan tim dan akses penjualan | Bedakan transaksi sendiri dan tim. Buka agen langsung untuk meninjau performa. |
| Kepala Cabang | Ringkasan jaringan | Pilih leader, lalu agen yang diizinkan. Jangan tampilkan aksi menjual pada versi awal. |
| Admin Pusat | Antrean tugas sesuai izin | Cari, filter, pilih satu baris dan tinjau detail tanpa kehilangan posisi daftar. |
| Suplier | Menunggu pemetaan tugas | Jangan tampilkan data atau aksi operasional sampai izin disepakati. |

## Katalog dan komisi

Gunakan konsep B untuk Agen. Prioritaskan foto, nama, harga, ketersediaan dan tombol tambah. Hindari navigasi bawah permanen serta pengulangan dashboard. Tampilkan jumlah item dan total pada akses keranjang. Panel keranjang memuat thumbnail, pengatur jumlah, hapus, subtotal, ongkir dan total. Saat harga berubah, tunjukkan selisih dan minta konfirmasi ulang.

Tampilkan komisi minggu berjalan dengan ikon mata berlabel aksesibel “Sembunyikan nominal” atau “Tampilkan nominal”. Hindari teks “tap to show” dan input tanggal akhir. Setelah pencairan, keluarkan nominal terbayar dari saldo aktif. Riwayat dan komisi tertahan tetap bisa ditelusuri. Ketuk status untuk melihat alasan dan pesanan asal.

## Operasional dan pencairan

Gunakan konsep A untuk Leader, Kepala Cabang dan Admin Pusat. Pada desktop, gunakan sidebar ringkas dan tabel dengan detail di samping. Pada HP, tampilkan daftar lalu detail dengan tombol kembali yang menjaga filter. Finance dan Gudang merupakan tampilan tugas Admin Pusat. Hindari sakelar role demo dalam aplikasi nyata.

Di antrean pencairan, dahulukan periode, penerima, nominal, status, dan alasan penahanan. Rincian menunjukkan komisi per transaksi, koreksi, dan hasil transfer. Pisahkan tindakan meninjau dan mengonfirmasi pembayaran. Jika satu transfer gagal, tampilkan item bermasalah dan cegah pembayaran ulang item berhasil.

## Acuan visual dari demo

| Elemen | Nilai awal |
| --- | --- |
| Aksi utama dan hover | #225E46 dan #174734 |
| Latar, permukaan, sorotan | #F5F6F3, #FFFFFF, #E4EEE4 |
| Teks, sekunder, garis | #24302B, #6E7972, #E0E4DE |
| Tipografi | Arial atau sans-serif sistem, dasar 14 px, tinggi baris 1,45 |
| Kontrol | Radius 6 px, padding demo 9 × 12 px. Sesuaikan area sentuh di HP. |
| Sidebar desktop | 218 px normal, 68 px ringkas dengan label aksesibel |

Gunakan hijau untuk tindakan utama dan label tertulis untuk setiap status. Periksa kontras teks sekunder sebelum digunakan. Ratakan nilai rupiah ke kanan. Pakai ruang kosong untuk memisahkan kelompok tugas. Tur opsional mengikuti Agen → Leader → Kepala Cabang → Admin Pusat. Sorot area terkait dengan satu penjelasan pendek, sediakan lewati dan tutup.

## Pemeriksaan sebelum menerima UI

- Uji lebar 360, 390, 768 dan 1366 px. Pastikan aksi utama terlihat tanpa gulir mendatar dan fokus keyboard kembali ke pemicu setelah dialog ditutup.
- Uji memuat, kosong, gagal, coba lagi, stok habis, izin ditolak, dan koneksi terputus. Pertahankan input dan cegah duplikasi saat mencoba lagi.
- Pastikan nominal tersembunyi tetap tersembunyi saat berpindah layar. Uji akses langsung ke detail serta ekspor melalui API.
- Uji tugas PRD §6 tanpa bantuan tur. Target awal empat dari lima peserta per alur. Catat hasil aktual terpisah dari target.
