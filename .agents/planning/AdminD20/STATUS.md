# D20 · Admin Pusat · 30 Desember 2026

Keputusan pemilik 1A, 2C, 3A, 4B dan 5B mengubah tampilan dan navigasi Admin Pusat pada portal demo. Pertahankan transaksi, batas akses dan kasir D19. Prioritas visual ada pada [keputusan D20](../../../design-procedure/riwayat/keputusan.md). Instruksi D18 untuk tujuan awal Pesanan dan lonceng HP sudah digantikan.

## Layar dan alur

| Area | Desktop | Mode HP dan viewport HP |
| --- | --- | --- |
| Beranda | Sapaan, renungan, Perlu perhatian, menu, tren dan cabang berdampingan jika cukup lebar, Aktivitas terbaru | Sapaan, renungan, Perlu perhatian, menu, tren transaksi lalu performa cabang |
| Menu | Pintasan dan akses Semua Menu dari sidebar | Baris pertama Produk, Keuangan, Supplier, Promo. Baris kedua Komunikasi, Laporan, Riwayat, Semua Menu |
| Semua Menu | Ikon dan kelompok, pencarian melekat | Empat kolom dengan ikon 2.5D, pencarian tetap terlihat saat menggulir |
| Profil dan navigasi | Sidebar, tema dan lonceng dengan pop-up | Ganti peran dan profil di header. Profil hanya menampilkan nama, tema dan Keluar. Navigasi bawah Beranda, Aktivitas, Cepat, Inventori, Akun |
| Aktivitas | Notifikasi dan Aktivitas tersedia melalui Semua Menu | Dua tab dan jumlah belum dibaca pada navigasi. Notifikasi membuka pesan, Aktivitas mengarah ke sumber peristiwa |
| Cepat | Tujuan tersedia melalui sidebar atau Semua Menu | Kapsul dengan empat ikon 2.5D dan nama yang terlihat langsung. Pesanan Baru, Mitra Baru, POS dan Keuangan membuka halaman masing-masing. Escape, sentuh di luar atau Back menutup kapsul |
| Pesanan | Daftar semua pesanan, pemilih kategori, filter, tombol Pesanan Baru | Alur sama. Pesanan Baru dan POS memakai kasir dan keranjang yang sama. Tautan lama orders?tab=0 tetap didukung |
| Grafik | Nilai dan Pesanan. Penunjuk dan tombol panah menampilkan detail | Sama, termasuk sentuhan. Beranda tidak menampilkan Rincian angka |
| Inventori | Tampilan Daftar atau Grid pada Persediaan, pencarian SKU | Sama. Pilihan dipertahankan per akun dan sesi saat muat ulang |
| Mitra, Keuangan, Komunikasi, Laporan, Akun, POS, Supplier, Produk dan Promo | Jarak, tipografi dan pilihan diselaraskan dengan komponen Admin | Header ringkas, kontrol lokal tetap tersedia. Formulir dengan lebih dari delapan opsi mendapat pencarian, misalnya Leader pada Mitra Baru |

Pencarian menu global hanya ada di Semua Menu. Ctrl+K atau Cmd+K menuju bidang tersebut. Filter lokal tetap bekerja. Pencarian daftar panjang tidak mengirim formulir. Ambang delapan opsi merupakan pilihan implementasi. Di peramban yang belum mendukung CSS base-select, daftar bawaan peramban masih dapat berbeda.

## Berkas

- `apps/web/src/admin.tsx` dan `admin.css` memuat komponen dan aturan visual khusus Admin. Ikon menggunakan aset lokal dan gambar percakapan CSS. Keempat aksi memakai gambar ikon yang sama seperti Semua Menu.
- `main.tsx`, `navigation.ts` dan `home.tsx` mengatur tujuan, pintasan, hak akses, riwayat dan aktivitas. `directory.tsx` mengatur metrik grafik. `shop.tsx` membuka daftar pesanan. `office.tsx` menyediakan dua tampilan stok dari sumber yang sama. `ui.tsx` mendukung pencarian pada pilihan panjang.
- `tests/portal.spec.ts` dan `tests/pm.spec.ts` mengikuti navigasi baru. Skenario sebelumnya untuk pembayaran, pengalihan peran, keranjang, laporan dan bukti tetap diuji.
- Kode server, skema, data dan migrasi di luar perubahan D20. Tidak ada pemuatan runtime acuan.

## Bukti lokal

Direktori privat `D:\SaharaSystem-Private\D20-20261230-182853` memuat salinan pra-D20 berdasarkan path proyek. Untuk memulihkan, bandingkan salinan berkas yang relevan dengan perubahan terbaru pengguna dan pulihkan hanya bagian D20. Dua berkas admin baru tidak ada di salinan awal.

- `index.html` membuka galeri lokal. Ada 32 tangkapan awal untuk delapan halaman, 68 tangkapan sesudah revisi serta contoh terpisah untuk profil, kapsul, Grid, pencarian Leader dan Mode HP. Galeri memeriksa 56 kombinasi halaman, ukuran dan tema. Ukuran 390 × 844 dan 1440 × 900.
- `akhir/ukur.json` memeriksa 14 rute di atas pada lebar 320, 360, 390, 430, 768, 899, 900, 1024, 1366 dan 1440 px dalam dua tema. Seluruh 280 pemuatan tanpa luapan horizontal dokumen, tanpa luapan pada sampel tombol, kartu dan teks tebal yang diperiksa, tanpa kesalahan halaman atau permintaan HTTP ke luar origin maupun /api/. Pengukuran otomatis ini tidak mencakup seluruh modal dan keadaan data. Pemeriksaan ulang setelah revisi kapsul ada di `ringkas/ukur.json` untuk 56 pemuatan pada 320 dan 390 px. Galeri menggunakan tangkapan terbaru untuk kedua ukuran tersebut.
- `perbandingan.json` mencatat perbedaan RGB pada area viewport pertama untuk 32 pasang sebelum dan sesudah D20. Di Beranda terang, 63,065% piksel berubah pada HP dan 45,006% pada desktop. Di tema gelap, 80,831% dan 72,391% berubah. Perubahan susunan dan konten disengaja. Angka ini mengukur perubahan terhadap tampilan lokal sebelumnya. Kesamaan piksel dengan V11 tidak diukur dalam revisi ini.
- Uji HP memakai Chromium dengan emulasi sentuh dan Mode HP. Validasi pada perangkat fisik serta peramban selain Chromium masih terbuka.

## Koreksi pemilik setelah pilihan 1A–5B

Keputusan terakhir menggantikan eksplorasi bentuk kipas. Pemilik meminta animasi terinspirasi Dynamic Island dan tombol tengah yang lebih menonjol, selaras dengan empat menu lain. Gunakan lingkaran hijau 48 px dengan tepi sewarna bilah. Pada lebar 320, 360, 390, 430 dan 768 px, lingkaran naik 9,97 px di atas bilah. Kelima label sejajar dengan selisih vertikal 0 px. Lihat `gerak-ringkas.json` untuk pengukuran per ukuran. Kapsul maksimal 324 × 92 px. Saat dibuka, lebar dan tinggi bergerak bersama mengikuti pegas teredam. Ketika arah berubah, posisi dan kecepatan dipertahankan. Label dan ikon muncul setelah tersedia ruang. Pengurangan gerakan meniadakan transisi. Tombol tutup tetap di titik asal. Empat nama aksi selalu terbaca dan tersedia bagi pembaca layar.

Tangkapan tambahan di 320 dan 390 px serta Mode HP pada desktop 1440 px tersimpan dalam direktori privat. Pada enam kombinasi ukuran dan tema, keempat gambar 156 × 156 termuat dan label awal terlihat. Bukti meliputi `utama.png`, `390-aksi-terang.png`, `aksi.png` dan `mode-aksi.png`.

### Gerak dan proporsi

Revisi terakhir memperkecil tombol dari 54 menjadi 48 px dan kapsul dari 366 × 114 menjadi 324 × 92 px. Angka tersebut merupakan pilihan implementasi untuk mengurangi dominasi visual. Ukuran gambar 38 px. Tombol aksi memiliki target sentuh minimal 44 px. Ukuran aktual diuji termasuk pada lebar 320 px.

Acuan gerak adalah [demonstrasi Apple pada WWDC23](https://developer.apple.com/videos/play/wwdc2023/10194/?time=665) dan [pembahasan kontinuitas kecepatan](https://developer.apple.com/videos/play/wwdc2023/10158/). Aplikasi memakai perhitungan lokal. Simulasi tidak memuat aset Apple.

Bukti di `balik.json` mencatat penutupan dengan input sentuh setelah 48, 96, 176 dan 480 ms. Tidak ada perubahan lebar mendadak pada saat pembalikan. `Cepat.mp4` direkam dari tampilan Chromium lokal dengan jam pengujian terkontrol dan interval 16 ms. Rekaman memperlihatkan perubahan posisi dan ukuran. Performa pada perangkat nyata belum diukur. Salinan sebelum revisi ini ada di `pra-ringkas`.

## Reproduksi

Jalankan dari root dengan toolchain lokal sesuai [panduan setup](../../README.md). Perintah dev dan pengujian dapat dijalankan terpisah. Playwright menjalankan preview sendiri.

```powershell
pnpm.cmd --filter @ara/web dev --host 127.0.0.1 --port 5173
```

```powershell
pnpm.cmd lint
pnpm.cmd --filter @ara/web typecheck
pnpm.cmd exec tsc -p tsconfig.tools.json
pnpm.cmd test:web
pnpm.cmd --filter @ara/web build
pnpm.cmd check:build
$env:WEB_BUILD='1'
pnpm.cmd exec playwright test --workers=2 --reporter=list
```

## Hasil

- Lint, typecheck web dan tooling, 47 tes unit web, build serta pemeriksaan aset lulus. Vite memberi peringatan untuk berkas ExcelJS dan PDFKit di atas 500 kB.
- Putaran awal 108 dari 110 lulus. Tes POS HP masih mencari tombol langsung dan kini masuk melalui Cepat. PM07 desktop melewati batas waktu. Pengulangan terarah 10 dari 10 lulus dengan batas waktu tetap. Pemeriksaan jurnal memilih bukti #1108 karena beberapa pesanan bisa memiliki bukti masuk. Tes inventori membandingkan isi serta nama aksesibel agar perbedaan pemenggalan baris tidak menghasilkan kegagalan semu.

- Regresi lanjutan 116 dari 118 lulus. Dua kegagalan menunjukkan Escape masih menyisakan panel saat kolom pencarian Leader berisi teks. Setelah perbaikan, ulangan lengkap 118 dari 118 lulus pada build sebelum perubahan bentuk tombol terakhir, tercatat di `icon.log`.
- Setelah revisi kapsul dan ukuran tombol, build, pemeriksaan aset, lint berkas yang berubah, typecheck web dan tooling, 47 tes unit serta 16 dari 16 uji Playwright terarah pada build baru lulus, tercatat di `spring.log`. Cakupan meliputi desktop, Mode HP, emulasi sentuhan, empat rute, posisi pusat, label tanpa hover, pengurangan gerakan, penutupan, pemulihan fokus, navigasi, POS dan grafik. Regresi penuh tidak diulang setelah revisi visual terakhir.
