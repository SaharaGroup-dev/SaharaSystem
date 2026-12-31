# D32 · Menyatukan web utama ARASS & Co dengan web kerja

## Context

Web utama (`arassnco-landing.zip`) adalah satu halaman HTML/CSS/JS biasa. Semua tombol pesannya mengarah ke Lynk.id, jadi tidak ada pesanan yang masuk ke sistem. Web kerja (React + TypeScript + Vite, `apps/web`) memakai warna hijau, nama SaharaSystem, dan katalog herbal.

Hasil yang dituju: satu aplikasi dan satu gaya. Pembeli memesan di web utama, pesanan masuk ke Admin Pusat, lalu pembayaran sampai barang diterima berjalan lewat alur sistem yang sudah ada.

**Keputusan pemilik (31 Des 2026)**

| Hal | Keputusan |
|---|---|
| Sambungan | Satu browser, antar-tab. Belum memakai server (D30 tetap terpisah) |
| Cara pesan | Keranjang bebas tanpa login, akun diminta saat checkout |
| Produk | 6 produk herbal diganti MATARA, MAJES, SEVRA |
| Nama | ARASS & Co di semua role |

Keputusan ini menggantikan butir "tidak berubah: warna, logo, foto" pada D29. Akan dicatat sebagai D32.

**Yang sudah ada dan dipakai ulang**
- Pelanggan (role 6) sudah membeli dari Admin Pusat: `seller()`, `checkout()`, `change()`, dan `notify()` di `domain.ts`. Aturan bisnis ini tidak diubah.
- Halaman checkout, bukti transfer, QRIS, dan lacak pesanan sudah ada: `checkout.tsx`, `order-page.tsx`, `payments.tsx`.
- `register()` dan `checkSignIn()` di `auth.ts`, `Entrance` di `entrance.tsx`, pemuatan modul terpisah di `modules.tsx`.

## Alur akhir

```
/ (landing) → Pesan MATARA → /keranjang (tanpa login) → Checkout
  → /login atau /signup → keranjang ikut pindah → alamat, promo, tinjau → Buat pesanan
Admin: notifikasi + Pesanan "Tinjau pesanan" → Terbitkan invoice
Pembeli: transfer + unggah bukti, atau QRIS bila Admin sudah menghubungkannya
Admin: Verifikasi → Kirim + resi → Pembeli: Terima barang → Selesai
```

## Langkah

### 0 · Persiapan
- Catat mulai lewat `scripts/log.mjs`. Buat `.agents/planning/IntegrasiD32/`, tautkan dari BACKLOG.
- D31 (animasi) masih berstatus berjalan dan banyak berkas belum di-commit. Jalankan semua uji dulu sebagai pembanding, dan jangan menimpa pekerjaan itu. Commit hanya bila pemilik meminta.
- Tambahkan `arassnco-landing.zip` ke `.gitignore`. Ekstrak ke scratchpad, ambil hanya `assets/img`. Folder `bahan/` dan `alat/` tidak ikut.

### 1 · Gaya bersama (semua role)
Ganti token di `styles.css`, bukan menata ulang halaman.

| Token | Terang | Gelap |
|---|---|---|
| Latar / kertas | `#faf5ee` / `#fffdf9` | `#140809` / `#241012` |
| Teks / redup | `#2a1712` / `#6d5648` | `#f7ebdd` / `#d3bdac` |
| Aksen | `#5b1825` (anggur, dari tombol SEVRA) | `#e3b978` (emas) |
| Tombol utama | anggur, teks putih | emas, teks `#1c0a06` |
| Lapisan aksen | `#f6e6d3` | `#3d1a1c` |

- Ganti nama `--green` menjadi `--accent`. Tambah `--fill`, `--on-fill`, dan `--ok`. Sekitar 30 warna hijau yang tertulis langsung (`#00664d`, `#159b86`, `#079f82`, dll.) dipindah ke token.
- Hijau tetap dipakai lewat `--ok` khusus untuk arti berhasil atau uang masuk, supaya merah anggur tidak terbaca sebagai galat.
- Font: Marcellus untuk nama merek dan `h1` saja. Isi, tabel, dan angka tetap Inter supaya cepat dibaca.
- Sudut lebih tegas: tombol dan isian 6px, kartu 10px. Kartu `.attention` dan `ribbon.svg` memakai gradasi anggur dan emas.
- Tidak dibawa ke web kerja: laut WebGL, kelopak, parallax, teks raksasa. Ikon menu berwarna, ilustrasi renungan, susunan menu, dan ukuran sentuh tetap.
- Font di-host lokal (Marcellus, Newsreader italic, Poppins beserta lisensi OFL) di `public/aset`, karena aturan proyek melarang CDN.

### 2 · Nama dan logo
- `Brand` di `login.tsx` memakai logo dan nama ARASS & Co. Ubah judul tab, footer, `index.html` (deskripsi, favicon, `theme-color`), nama penjual dan perusahaan, teks dokumen, struk, dan verifier.
- Pengecekan judul di `dev-local.ps1` ikut diganti.
- Pengenal teknis tidak diubah, misalnya `sahara.crypto.receipt` dan `SAHARA-PNG-LSB-V1`, karena dipakai membaca segel dokumen lama.

### 3 · Produk parfum
- `fixtures.ts`: 0 MATARA, 1 MAJES, 2 SEVRA. Harga standar Rp399.000, foto dari landing. Notes, tagline, dan deskripsi masuk ke field opsional baru pada `Product`.
- Harga mitra dihitung dengan rumus `pricing()` yang ada: Kepala Cabang Rp279.300, Leader Rp319.200, Agen Terafiliasi Rp339.150, Agen Independen Rp359.100. **Ini turunan rumus contoh, perlu dikonfirmasi pemilik.** Bisa diubah Admin di halaman produk.
- Pesanan, stok, paket, pasokan, penawaran, dan PO contoh dipetakan ke tiga produk ini. HPP dan harga pemasok tetap angka contoh.

### 4 · Landing dalam React
- Folder baru `apps/web/src/landing/`: `landing.tsx` (isi dan urutan bagian sama), `sea.ts` (shader dan `TONE`), `landing.css` (semua aturan di bawah `.ar` supaya tidak bocor ke web kerja). Gambar ke `public/aset/landing/`.
- Kelas `Halaman` menjadi hook dengan pembersihan saat keluar halaman. Kurangi gerakan dan cadangan tanpa WebGL tetap dihormati.
- Dimuat sebagai modul terpisah, jadi mitra dan admin tidak mengunduh shader dan gambar landing.
- Harga dan ketersediaan dibaca dari katalog sistem, bukan ditulis ulang. Kalau Admin mengubah harga, landing ikut berubah. Produk habis tidak bisa dipesan.
- Semua tautan Lynk.id diganti alur sistem. Navigasi ditambah Keranjang dan Masuk, atau "Akun saya"/"Buka dashboard" bila sudah masuk.

### 5 · Rute dan keranjang pengunjung (`main.tsx`, `cart.ts` baru)
- `/` selalu landing. `/keranjang` untuk pengunjung. `/toko` dan `/catalog` diarahkan ke bagian aroma.
- Tanpa sesi, `/demo/...` membuka login lalu melanjutkan ke tautan itu. Sekarang pengunjung tanpa sesi otomatis menjadi Admin, dan itu harus berhenti.
- Keranjang pengunjung hanya menyimpan nomor produk dan jumlah. Harga selalu dihitung ulang dari katalog.
- Setelah masuk atau daftar sebagai pelanggan, isinya digabung ke `account.cart` lalu lanjut ke `checkout`. Bila yang masuk mitra atau admin, keranjang tidak digabung karena harga dan alurnya berbeda, dan muncul penjelasan singkat.
- Web kerja mendapat tautan "Lihat web utama" di sidebar dan menu profil.

### 6 · Login, toko, dan form pembeli
- Login, daftar, dan lupa sandi memakai suasana landing (gelap, emas, foto botol). Form dan aturannya tetap.
- Untuk pelanggan di desktop, sidebar diganti kepala toko: logo, Toko, Pesanan, Keranjang, Akun. Di HP menu bawah tetap.
- Detail produk menampilkan notes dan deskripsi. Keranjang, checkout, kirim bukti, QRIS, dan lacak pesanan memakai komponen yang ada dengan gaya baru.

### 7 · Data antar-tab
- Data simulasi pindah dari `sessionStorage` ke `localStorage` dengan kunci baru. Akun aktif tetap per tab, jadi pembeli dan Admin bisa dibuka berdampingan.
- `apply()` membaca data terbaru sebelum mengubah, supaya dua tab tidak saling menimpa. Tab lain diperbarui lewat event `storage`.
- Data kini bertahan setelah browser ditutup. Tambahkan "Atur ulang data simulasi" dengan konfirmasi, dan perbaiki teks "Data tersimpan selama sesi".

### 8 · Uji dan dokumen
- Sesuaikan uji yang memakai nama, harga, stok, warna, dan rute lama. Sekitar 45 baris E2E menyebut produk herbal, ditambah angka di uji unit. Angka baru dihitung dari aturan, dan pemeriksaan tidak dilonggarkan.
- Perbarui `keputusan.md` (core dan design-procedure), `design.md`, `aturan/halaman.md`, `aturan/integrasi.md`, `check-build.mjs`, SEKARANG, JURNAL, dan VERIFIKASI.

## Berkas utama
`apps/web/src/`: `main.tsx`, `styles.css` dan CSS lain, `fixtures.ts`, `domain.ts` (hanya tipe `Product`), `login.tsx`, `shop.tsx`, `modules.tsx`, `navigation.ts`, `admin.tsx`, serta `landing/` dan `cart.ts` yang baru. Juga `apps/web/index.html`, `apps/web/vite.config.ts` (`/` dan `/keranjang` saat offline), `tests/`, `apps/web/test/`.

## Verifikasi
pnpm tidak terpasang, jadi alat dipanggil dari `node_modules`. Port E2E dibuat bisa diatur supaya proyek `desktop` dan `hp` berjalan bersamaan. Semua uji tetap dijalankan.

1. Bersamaan: lint, tipe, uji unit. Lalu build dan `check-build`.
2. Uji unit baru: penggabungan keranjang, harga berubah, produk nonaktif, stok kurang, masuk sebagai mitra.
3. E2E baru `tests/toko.spec.ts` di desktop dan HP dengan dua tab: pesan dari landing, daftar, checkout, muncul di Admin tanpa muat ulang, invoice, bukti, verifikasi, kirim, terima. Pastikan tidak ada permintaan ke luar dan tidak ada sandi mentah di `localStorage`.
4. E2E lama penuh, dibandingkan dengan hasil langkah 0.
5. Tangkapan layar landing dibandingkan dengan versi zip. Tujuh role diperiksa terang dan gelap, desktop dan 390px, termasuk kontras teks minimal 4,5:1.

## Batas
- Pesanan dari HP atau komputer lain belum masuk ke Admin. Itu membutuhkan backend D30.
- Pembayaran, email, dan QRIS masih simulasi. Pendaftaran hanya menerima email `.test` atau `.invalid`. Jangan dipublikasikan untuk pembeli sungguhan sebelum D30 selesai.
- Lynk.id tidak lagi ditautkan dari halaman ini. Bila masih dipakai berjualan sementara, tautannya bisa dipertahankan di footer.
