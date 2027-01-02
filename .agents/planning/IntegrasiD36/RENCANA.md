# D36 · Web utama dan web kerja menjadi ARA Innovation

## Context

Pemilik merombak web utama menjadi situs dua brand, ARASS & Co dan XANARA (`FULL-RENOVASI/ara-innovation-lengkap.zip`). Versi baru itu HTML biasa. Navbar-nya tidak menempel, tombol pesannya masih ke Lynk.id, produk XANARA tidak bisa dipesan, dan tidak ada sambungan ke web kerja. Web kerja sendiri masih memakai nama, logo, warna, dan tiga produk lama.

Hasil yang dituju: satu aplikasi bernama ARA Innovation. Tampilan web utama mengikuti versi baru, sedangkan pesanan, harga, dan stoknya memakai sistem yang sudah ada.

### Keputusan pemilik

| Hal | Keputusan |
|---|---|
| Tambahan di web utama | Rincian tiap produk dan tombol WhatsApp CS |
| Daftar sebagai mitra | Tetap di kaki web utama |
| Nama | ARA Innovation saja. Nama PT dihapus di semua tempat, kecuali papan nama Bunda Ara yang tetap persis company profile |
| Harga XANARA | Umum 299.000, Kepala Cabang 209.000, Leader 239.000, Agen Terafiliasi 254.000, Agen Independen 269.000 |
| Nomor WhatsApp | Diisi Admin di Pengaturan perusahaan. Tombol tersembunyi sampai nomornya ada |
| Situs uji | Dipasang setelah uji lulus, sekalian ganti alamat ke nama ARA Innovation |

ARASS & Co tetap dipakai sebagai nama **brand parfum**.

## 1 · Produk dan data

- `packages/core/src/domain.ts`: `Product` mendapat `brand` ('ARASS & Co' atau 'XANARA'). `story.key` diperluas ke empat produk baru.
- `packages/core/src/catalog.ts`: tambah Serum 20 ml, Face and Body Soap 50 ml, Sunscreen 50 gr, Face Mist 60 ml. Teks dan kandungan hanya dari situs baru dan label kemasan, tanpa klaim tambahan.
- `packages/core/src/commands.ts` (`product.save`) dan `apps/web/src/product-page.tsx`: brand bisa dipilih. Label isian mengikuti brand: Top, Heart, Base untuk parfum, Kandungan dan Ukuran untuk XANARA.
- `apps/api/src/seed.ts`: nama perusahaan baru dan tujuh produk. Di produksi, produk baru tetap draf tanpa harga sesuai aturan yang ada.
- Database yang sudah berisi tidak ikut berubah dari seed. Buat `scripts/perbarui-d36.mjs` dan `apps/api/src/perbarui-d36.ts` mengikuti pola `pulihkan-admin.mjs` dan `pulihkan.ts`, lewat `change()` di `server/store.ts`:
  - menambah produk yang belum ada, mengisi `brand` produk lama, dan mengganti nama perusahaan hanya bila masih 'ARASS & Co';
  - aman dijalankan berulang, dan harga, stok, atau teks yang sudah diubah Admin tidak ditimpa;
  - tercatat di jejak audit, dengan pilihan melihat hasilnya dulu tanpa menyimpan.
- Kunci keranjang (`arass.keranjang`) dan penanda teknis segel struk tidak diubah, supaya keranjang dan dokumen lama tetap berlaku.

## 2 · Web utama

Pindahkan situs baru ke React di `apps/web/src/landing/`, menggantikan isi lama, dengan semua gaya tetap di bawah `.ar`.

- **Bagian:** Hero dua suasana, Tentang, Founder Story, Dua brand, Galeri, Penutup. Teks Founder Story disalin persis.
- **Navbar sticky:** pakai `TopBar` yang ada. Isinya logo, Tentang, Founder, Brand, Galeri, Keranjang, dan Masuk atau nama akun. Warna dan logonya berganti di bagian gelap dan terang. Di HP: logo, Keranjang, dan Menu. Navbar tidak boleh menutupi kendali Founder Story dan tab brand.
- **Pemesanan:** semua tautan Lynk.id dihapus. Ketujuh produk memakai `Buy` dan `Order` yang ada, lalu ke `/keranjang` atau `/app/basket`. Harga dan status habis dari katalog, jadi `harga.js` tidak dipakai.
- **Rincian produk:** lembar di atas halaman berisi foto besar, cerita, notes atau kandungan, ukuran, harga, stok, jumlah, dan Pesan. Alamatnya `/#produk-…`, jadi bisa dibagikan dan tombol Kembali menutupnya.
- **WhatsApp CS:** di kaki halaman dan menu HP. Pakai cara baca nomor di `Ask` (`people.tsx`) dan `whatsapp()` (`ui.tsx`).
- **Kaki halaman:** Instagram dua brand, WhatsApp CS, Privasi, Syarat, Masuk, Daftar sebagai mitra, Kembali ke atas.
- **Gulir:** tetap D35 lewat `glide.ts`. Geseran di Founder Story dan perjalanan brand di HP harus tetap jalan bersamanya.
- **Aset:** gambar masuk `/aset/landing/`. Tekstur 618 KB dipisah menjadi berkas gambar. Allura dan berat Newsreader yang kurang disimpan sendiri beserta lisensinya, karena CSP melarang font luar. Folder `bahan/` tidak ikut, dan zip masuk `.gitignore`.
- WebGL berhenti saat tidak terlihat. Perangkat tanpa WebGL atau yang mengurangi gerakan mendapat gambar diam.
- `main.tsx`: `/toko` dan `/catalog` menuju `/#brand`, dan judul halaman memakai ARA Innovation.

## 3 · Web kerja

- **Nama dan logo:** komponen `Brand`, halaman masuk, keranjang, Privasi dan Syarat, email, struk, invoice, PO, verifikasi dokumen, kartu renungan, `index.html`, dan manifest. Logo baru melebar sekitar 2:1, jadi wadahnya ikut disesuaikan, termasuk di struk termal. Ikon aplikasi, gambar bagikan, dan gambar produk tanpa foto dibuat ulang.
- **Tema:** token di `styles.css` digeser ke cokelat kakao, gading, dan emas dari situs baru, untuk mode terang dan malam. Tidak didominasi merah dan tetap serasi dengan kartu renungan. Warna yang tertulis langsung di CSS diganti token.
- **Produk:** katalog, kasir, dan stok bisa disaring per brand. Kata khusus parfum seperti "botol" dan "aroma" mengikuti satuan produk.
- **Sambungan balik:** logo di halaman publik dan tautan "Web utama" di menu profil membuka web utama tanpa keluar dari akun.

## 4 · Situs uji dan alamat baru

Dikerjakan paling akhir, setelah semua uji lulus.

1. Cadangkan database uji dengan `scripts/cadangan.mjs`.
2. Jalankan `perbarui-d36` dalam mode lihat dulu, periksa hasilnya, lalu simpan.
3. Tambahkan alamat **`arainnovation.vercel.app`** ke proyek Vercel yang sama. Bila sudah dipakai orang lain, pakai `arainnovation-uji.vercel.app`.
4. Ubah `PUBLIC_ORIGIN` ke alamat baru, lalu `bash scripts/naik-vercel.sh`.
5. Alihkan `arassnco-uji.vercel.app` ke alamat baru, supaya tautan dan QR dokumen lama tetap terbuka.

Akibatnya, pengguna situs uji perlu masuk lagi dan keranjang tamu di alamat lama tidak ikut pindah.

**`arainnovation.com`** tertulis di situs baru dan bisa dipasang dengan cara yang sama, tetapi butuh akses DNS domain itu dari pemilik. Saya tidak membeli domain. Produksi asli tetap memakai proyek dan database terpisah (D33).

## Urutan kerja

Produk dan data → web utama → web kerja → uji → situs uji. Setiap tahap dicatat dengan `scripts/log.mjs`. Rencana dan status disimpan di `.agents/planning/IntegrasiD36/` dan ditautkan dari `BACKLOG.md`. Keputusan D36, `design.md`, `halaman.md`, dan `PASANG.md` ikut diperbarui. Commit dan push hanya bila diminta.

## Verifikasi

- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm check:build`, dan `pnpm test:e2e`. Yang tidak saling bergantung dijalankan bersamaan.
- `check-build.mjs` ditambah: gagal bila hasil build memuat Lynk.id, atau nama PT di luar papan nama Bunda Ara.
- Uji lama yang memeriksa web utama (`toko`, `portal`, `d29`, `d34`) disesuaikan dengan struktur baru tanpa dilonggarkan.
- Uji baru:
  - navbar tetap terlihat dan terbaca di setiap bagian, di desktop dan HP;
  - ketujuh produk bisa dipesan, dari rincian produk sampai pesanan masuk ke Admin;
  - keranjang tamu tetap ada setelah masuk;
  - harga XANARA benar untuk setiap peran;
  - tombol WhatsApp muncul hanya setelah nomornya diisi;
  - `perbarui-d36` dijalankan dua kali hasilnya sama dan tidak menimpa harga Admin.
- Lihat langsung di browser pada 360, 390, 768, 1024, dan 1440 px, mode terang dan malam, serta hasil struk, invoice, dan PNG.
- Setelah dipasang: buka alamat baru, masuk, buat satu pesanan uji, dan pastikan alamat lama beralih.
