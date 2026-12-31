# Apakah admin baru mudah menemukan mitra?

30 Desember 2026 · Audit PM Admin Pusat · Potret sebelum perubahan. Lihat [implementasi uji coba D23](D23.md).

Saya bisa membuka profil orang yang sudah dikenal. Kesulitannya muncul ketika hanya tahu tugas, misalnya mencari penanggung jawab Solo. Desktop menawarkan Cabang, Kepala Cabang dan Semua Mitra sebagai tiga pintu yang tampak setara. Di HP, Kepala Cabang tidak terlihat di deretan tab. Pengguna harus mempelajari susunan menu dua kali.

## Urutan perbaikan yang diusulkan

| Prioritas | Yang terjadi pada demo | Risiko dan usulan |
| --- | --- | --- |
| Tinggi | Di Semua Mitra, pilih Leader, tutup Filter, cari Dimas Putra, lalu muat ulang. Hasil tetap 0 dengan centang hijau dan “Belum ada data.” Menghapus peran saja mengembalikan 1 hasil. | Admin bisa menyangka agen belum terdaftar. Tampilkan “Leader ×” di luar panel. Saat kosong, tulis “Tidak ada mitra yang cocok dengan filter ini” dan sediakan Hapus filter yang mempertahankan nama. |
| Tinggi | Di HP, 31 pilihan mendahului Semua Mitra di Semua Menu. Posisinya mulai sekitar 1.208 px pada layar setinggi 844 px. Di Beranda ada Pengajuan mitra dan di Cepat ada Mitra Baru serta Cabang. | Lebih mudah memulai pengajuan daripada memeriksa orang yang sudah ada. Naikkan kelompok Mitra setelah Penjualan. Uji pintasan Mitra di Beranda sebelum menggusur pintasan lain. |
| Tinggi | Desktop menampilkan enam anak Mitra. HP menampilkan tiga tab. Membuka Agen dari Semua Menu HP menampilkan judul Agen dengan tab Semua Mitra aktif. Filter peran di daftar umum memisahkan dua jenis agen. | Samakan tiga tujuan di kedua perangkat. Tampilkan pilihan peran langsung pada daftar. Pintasan Agen harus membuka daftar dengan filter Agen yang terlihat. Pertahankan bagian Baru bergabung dan aksi yang diizinkan. |
| Sedang | Dari 13 pencarian menu, “agen” menemukan Agen. “tambah agen”, “daftar mitra”, “undang”, “paket” dan “inventori” kosong. “mitra” memunculkan 11 pilihan termasuk Notifikasi dan Riwayat siaran. | Dahulukan kecocokan nama. Tambahkan sinonim tugas yang diarahkan ke tujuan berizin. Pisahkan Mitra dari Komunikasi. |
| Sedang | Mitra Baru membuka formulir dengan Kirim pengajuan. Pengajuan membuka daftar dengan tombol Form Pengajuan Mitra. | Gunakan Ajukan mitra untuk tindakan dan Pengajuan masuk untuk daftar. Jelaskan bahwa pengajuan masih ditinjau. Hitung yang menunggu sesuai jenis. Di kode, daftar admin juga dapat memuat pemulihan dan permintaan lain. |
| Sedang | Hierarki dan Ekspor Excel ada di dalam Filter. Paket membuka Tawarkan paket dan Pantau paket. | Pisahkan pemilihan data, tampilan Daftar atau Hierarki, dan tindakan. Beri nama Paket mitra. Jaga agar aksi tambahan tetap ringkas. |

## Susunan yang layak diuji

Klik Mitra tetap langsung membuka Semua Mitra sesuai D21 dan D22. Gunakan sidebar di desktop dan tab di HP tanpa menggandakan keduanya.

1. **Semua Mitra** untuk mencari orang. Filter peran memuat Semua, Kepala Cabang, Leader, Agen. Jika memilih Agen, tawarkan Semua, Terafiliasi atau Independen. Pertahankan pintasan lama sebagai daftar dengan filter yang terlihat.
2. **Cabang** untuk melihat unit, penanggung jawab, tim dan stok. Tampilkan nama kepala cabang beserta tautan profil pada detail unit. Contoh jalur yang sudah berguna adalah Cabang → Solo → Tim.
3. **Pengajuan masuk** untuk meninjau permintaan. Bedakan Menunggu dan Selesai. Sediakan tombol **Ajukan mitra** yang sama dari daftar dan antrean. Jangan menyiratkan akun langsung aktif.

Di luar Mitra, pertahankan Beranda, Pesanan dan POS di awal. Uji pengelompokan berikut tanpa menambah tingkat klik.

| Kelompok | Urutan desktop yang diusulkan |
| --- | --- |
| Transaksi | Beranda → Pesanan → POS |
| Barang | Produk → Inventori → Supplier |
| Jaringan | Mitra → Komunikasi |
| Pengelolaan | Promo → Keuangan → Laporan |
| Akses lengkap | Semua Menu |

Di HP, pertahankan navigasi bawah. Di Semua Menu, pisahkan kelompok besar menjadi Perlu perhatian, Penjualan, Mitra, Produk dan stok, Supplier, Komunikasi, Promo, Keuangan dan laporan, Akun dan akses. Samakan istilah lintas perangkat, misalnya Buat Pesanan di Supplier desktop dan Buat PO di Semua Menu menjadi Buat pesanan pembelian. Penempatan kelompok masih hipotesis sampai frekuensi tugas diketahui.

## Batas dan validasi

- Kartu Pengajuan mitra di Beranda dan entri di Semua Menu sama-sama membuka antrean pada kedua ukuran. PRD 3.2 §19.1 dan U55 mengarahkan kartu Beranda ke formulir yang menyediakan akses antrean. Perlu keputusan bila mempertahankan tujuan antrean karena angka pada Perlu perhatian memberi kesan tugas menunggu. Audit tidak mengubah perilaku.
- Uji usulan dengan admin baru tanpa menyebut nama menu. Minta mereka mencari Dimas sesudah melihat daftar Leader, menemukan penanggung jawab Solo, melihat semua agen, mengajukan calon dan meninjau pengajuan lama. Catat klik pertama, salah masuk, keberhasilan tanpa bantuan dan dugaan pengguna tentang status akun setelah diajukan.
- Penelusuran mandiri Playwright pada demo Admin Pusat di Chromium desktop 1366 × 685, Mode HP dan emulasi sentuh 390 × 844. Belum melibatkan pengguna pemula atau HP fisik. Tidak ada penyimpanan transaksi, pengajuan atau perubahan izin. Tidak ada angka keberhasilan pengguna.
- [Bukti layar privat](file:///D:/SaharaSystem-Private/AuditPM-Menu-20261230-213939/index.html). Skrip audit.cjs, follow.cjs dan other.cjs berada di folder yang sama. Sumber yang ditinjau meliputi apps/web/src/{navigation.ts,admin.tsx,home.tsx,directory.tsx,people.tsx,main.tsx,ui.tsx}.
