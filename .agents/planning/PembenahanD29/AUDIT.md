# Audit D29

Diperiksa 30 dan 31 Desember 2026 pada web simulasi, sebelum kode D29 berubah. [Status pekerjaan](STATUS.md).

**Kesimpulan: sistem belum siap produksi.** Alur utama sudah lengkap di simulasi, tetapi ada jalan buntu di pembayaran dan pembelian, login tidak memeriksa sandi, dan data belum tersimpan di server. Rincian syarat ada di [SIAP-PRODUKSI.md](SIAP-PRODUKSI.md).

## Cara mengukur

- 142 layar HP (390 px) dan 140 layar desktop (1440 px) di tujuh persona.
- Uji klik otomatis di HP: 282 klik pertama dihitung. Uji klik desktop belum dilakukan dan masuk pemeriksaan akhir.
- Pemeriksaan aksesibilitas otomatis di 81 layar pada 320 px, terang dan gelap.
- Pembacaan kode web, API dan skema database.

## Tampilan dan alur

| No | Temuan | Bukti | Tahap |
|---|---|---|---|
| T1 | Tombol kecil di HP | 958 dari 2.643 kontrol di bawah 44 px. Admin rata-rata 2,5 per layar, role lain 8,5 sampai 9,8 | 1 |
| T2 | Role lain tidak mendapat mode HP | `compact = !a.role && …` di `main.tsx` | 1 |
| T3 | Kepala halaman ganda di role lain | Dua baris, sekitar 125 px, 8 kontrol, empat jalan ke menu yang sama | 1 |
| T4 | Ikon Beranda salah | Keranjang bergambar uang, Pesanan bergambar bank, Semua Menu bergambar tanda bahaya | 1 |
| T5 | Kembali salah tujuan | Role lain dari tautan langsung selalu ke Beranda | 1 |
| T6 | Klik melempar ke halaman lain | 110 dari 282 klik pertama. Atur QRIS mengeluarkan kasir dari POS | 3, 4 |
| T7 | Tombol bergeser saat diklik | Hubungkan printer 79 px, Sembunyikan, Ringkas semua. Tambah berganti ukuran | 1, 3, 4 |
| T8 | Status printer tidak jelas | Ketukan saat tersambung langsung memutus. Tidak ada uji cetak | 3 |
| T9 | Jalan buntu tanpa penjelasan | Admin membuka #1115 milik cabang: tanpa tombol dan tanpa nama pihak yang bertindak | 5 |
| T10 | Form berat | Produk 12 isian di pop-up. Uang tanpa format Rupiah | 6 |
| T11 | Paket datar | Hanya deretan kolom angka | 6 |

## Login

| No | Temuan | Bukti | Tahap |
|---|---|---|---|
| L1 | Sandi tidak diperiksa | Sandi "salah-total" tetap masuk sebagai Leader | 2 |
| L2 | Login terpecah | Tab Internal dan Pelanggan serta pilihan role. Mitra tidak bisa memakai email | 2 |
| L3 | Lupa sandi tidak tuntas | Sandi baru tidak disimpan, tidak ada halaman reset | 2 |
| L4 | Akun terdaftar bisa ditebak | Jawaban "Tidak bisa mengakses email" berbeda bila akun ada | 2 |
| L5 | Aturan sandi berbeda | Web 8 karakter, API 15 | 2 |
| L6 | Pengelola sandi terhalang | `autoComplete="off"` di semua form | 2 |

## Siklus bisnis

| Siklus | Sudah ada | Yang kurang | Tahap |
|---|---|---|---|
| Pesanan sampai uang | Tinjau, ongkir, invoice, bukti, kirim, terima, retur, refund, dana terlambat | Kurang dan lebih bayar buntu. Siap diambil tidak bisa dibatalkan. Dikirim macet bila pembeli tidak mengonfirmasi. Stok tertahan tanpa batas waktu. POS tidak punya retur sebagian | 4, 5 |
| Beli sampai bayar | Penawaran, PO, terima sebagian, revisi, tutup sisa, refund | Satu produk per PO. Barang rusak tidak tercatat. Pembayaran tanpa tanggal, referensi dan bukti. Tidak ada nomor tagihan supplier | 7 |
| Inventori | Reservasi, karantina, opname, rata-rata tertimbang | Penerimaan manual tanpa dokumen asal dan biaya, sehingga HPP bisa nol. Void memakai biaya rata-rata sekarang | 4, 6 |
| Catat sampai laporan | Kas, HPP, margin, biaya, voucher | Tidak ada jurnal, neraca saldo atau tutup bulan | 8 |
| Kontrol | Izin per role, referensi mutasi tidak ganda | Jejak audit teks bebas tanpa nilai sebelum dan sesudah | 8 |

## Yang diambil role lain dari Admin Pusat

| Bagian Admin | Kepala Cabang, Leader, Agen | Supplier | Pelanggan |
|---|---|---|---|
| Satu kepala halaman dan menu profil | Ya | Ya | Ya |
| Menu bawah lima tujuan dengan Cepat | Ya | Ya | Empat tujuan tanpa Cepat |
| Urutan Beranda: perhatian, pintasan, angka, terbaru | Ya | Ya | Katalog menjadi halaman awal |
| Ikon 2.5D dari satu peta | Ya | Ya | Ya |
| Ringkasan modul di HP | Inventori, Keuangan, Tim | Katalog | Tidak perlu |
| Daftar atau Grid | Katalog, Inventori | Katalog | Katalog |
| Isian pilih dengan pencarian | Ya | Ya | Ya |
| Kembali ke induk yang benar | Ya | Ya | Ya |

## Pembanding dari sistem lain

| Praktik | Sumber | Dipakai untuk |
|---|---|---|
| Status dan uji printer dekat kasir | [Shopify](https://help.shopify.com/en/manual/sell-in-person/hardware/receipt-printers/tsp100iv/troubleshooting), [Square](https://squareup.com/help/us/en/article/5515-printer-troubleshooting), [Livin' Merchant](https://www.bankmandiri.co.id/livin-merchant/sambungkan-perangkat-printer) | Tahap 3 |
| Nominal cepat | [Square](https://developer.squareup.com/docs/catalog-api/cookbook/set-quick-amounts) | Tahap 4 |
| Metode bayar diatur per kasir | [Odoo 19](https://www.odoo.com/documentation/19.0/applications/sales/point_of_sale/payment_methods.html) | Tahap 3, 4 |
| Masa berlaku dan notifikasi QRIS | [Xendit](https://docs.xendit.co/qr-codes/payment-flows/payment), [Midtrans](https://docs.midtrans.com/docs/gopay-qris-pos-integration) | Tahap 4, produksi |
| Bluetooth web tidak didukung iPhone | [Can I Use](https://caniuse.com/web-bluetooth) | Tahap 3 |
| Checkout HP dan isian | [Baymard checkout](https://baymard.com/blog/mobile-ecommerce-checkout-forms), [Baymard isian](https://baymard.com/learn/input-fields) | Tahap 5, 6 |
| Form dan harga grosir | [Shopify form](https://shopify.dev/docs/apps/design/user-experience/forms), [Shopify B2B](https://help.shopify.com/manual/b2b/catalogs/quantity-pricing) | Tahap 5, 6 |
| Opname | [Majoo](https://majoo.id/panduan-pengguna/detail/320) | Tahap 6 |
| Keadaan kosong dan pengungkapan bertahap | [NN/g kosong](https://nngroup.com/articles/empty-state-interface-design), [NN/g bertahap](https://nngroup.com/articles/progressive-disclosure/) | Semua tahap |
| Pencocokan pesanan, penerimaan, tagihan | [ERP Research](https://erpresearch.com/glossary/three-way-matching) | Tahap 7 |

Pencarian tentang APQC tidak memberi rujukan khusus, dan dokumentasi Moka tidak ditemukan. Pembagian empat siklus di atas mengikuti permintaan pemilik.

## Hasil pengukuran ulang

Diukur pada 31 Desember 2026 dengan skrip Playwright di Chrome. Jumlah layar kali ini berbeda dari pengukuran awal, jadi persentase tidak dibandingkan langsung.

| Ukuran | Awal | Setelah D29 |
|---|---|---|
| Kontrol HP di bawah 44 px | 958 dari 2.643, 142 layar | 0 dari 1.482, 89 layar tujuh persona, lebar 390 px |
| Teks di bawah 12 px di HP | Tidak dicatat | 0 di 89 layar |
| Gulir menyamping | Tidak ada | Tidak ada, 320 sampai 1440 px |
| Garis isian | 1,2 sampai 1,8 banding 1 | Minimal 3 banding 1, terang dan gelap |
| Kontras teks | Satu gagal, 4,42 | Tidak ada yang gagal di 113 pemeriksaan |
| Klik pertama yang pindah halaman | 110 dari 282, termasuk Atur QRIS di POS | 162 dari 346 di HP, 142 dari 352 di desktop. Semuanya menu, baris daftar, tab atau objek baru |
| Tombol bergeser atau tertutup | Printer 79 px, Sembunyikan, Ringkas semua | Kolom pesan dan Buka semua ditemukan lalu diperbaiki. Tidak ada tombol yang tertutup |

Klik pertama yang pindah halaman tidak turun, karena uji baru memasukkan lebih banyak menu dan daftar. Ukuran yang relevan adalah apakah pengaturan pendukung melempar pengguna keluar dari pekerjaannya, dan itu sudah tidak terjadi pada layar yang diuji.

Pemeriksaan mata pada 320, 390, 899, 900 dan 1440 px menemukan enam hal yang tidak tertangkap skrip. Galat checkout dan produk muncul di kolom sebelah, fokus hilang setelah Tambah, merek sidebar tertimpa saat digulir, chip POS patah dua baris, bilah aksi pesanan terlalu tinggi, dan belanja cabang menyorot Pesanan Masuk. Semuanya diperbaiki.
