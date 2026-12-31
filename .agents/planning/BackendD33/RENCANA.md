# D33 · Backend penuh, database, dan rilis ke Vercel

## Context

Semua alur ARASS & Co masih hidup di browser. Pesanan dari HP pembeli tidak sampai ke Admin, dan API baru berisi login lama yang hanya aktif saat pengujian. Pemilik meminta sistem yang benar-benar dipakai semua role: backend penuh, database, login Google untuk pelanggan, kutipan Al-Qur'an dan hadis, kriptografi, dan pendaftaran mitra dari landing. Semua konteks demo dihapus.

**Hasil:** satu alamat Vercel yang bisa dikirim ke klien. Data tersimpan di MariaDB dan alurnya berjalan lintas perangkat. Menggantikan usulan D30.

**Perubahan di versi ini:** web utama dan web kerja sudah disatukan (D32). Kodenya diperiksa ulang dan 11 bagian yang belum tercakup ditambahkan.

### Posisi sekarang

- Hasil front end D18 sampai D32 sudah di-commit di cabang lokal `backend-d33`. Belum di-push.
- Lint dan tipe bersih, 140 uji unit lulus.
- MariaDB 11.4 lokal menyala: 8 migrasi dan 25 trigger terpasang, tabel 3.2 yang diperiksa (akun, produk, pesanan) masih kosong.
- Belum ada kode backend yang diubah.

### Keputusan pemilik

| Hal | Keputusan |
|---|---|
| Hosting | Vercel, wajib dengan backend dan database |
| Database | MariaDB di Railway, wilayah Singapura |
| Akun uji | 1 akun per role, sandi `123123`, tidak ditampilkan di login, **hanya di lingkungan uji** |
| Google | Hanya pelanggan. Menggantikan PRD ID-01 yang juga mengizinkan mitra |
| Pembayaran | Transfer dan QRIS statis, Admin memeriksa uang masuk |
| Daftar mitra | Pintunya di paling bawah landing |

## Bagian yang belum tergapai, sekarang ditambahkan

| # | Temuan di kode hasil sinkronisasi | Penanganan | Tahap |
|---|---|---|---|
| 1 | **Email asli ditolak.** Daftar pelanggan, daftar mitra, impor Excel, supplier, dan pemulihan hanya menerima `.test` atau `.invalid` | Aturan email asli di satu tempat, dengan verifikasi lewat tautan | 1 |
| 2 | Landing dan `/keranjang` dibuka tanpa login, sedangkan rencana lama hanya mengirim data ke akun yang masuk | Endpoint publik khusus katalog: harga standar, cerita produk, dan ketersediaan. Tanpa data akun, HPP, atau harga mitra | 2 |
| 3 | Cerita parfum (tagline, deskripsi, notes) dan teks landing diambil dari katalog, tetapi tabel produk belum punya kolomnya | Tambah kolom. Teks tetap tampil saat server lambat | 2 |
| 4 | Tombol dan formulir **Daftar sebagai mitra sudah ada** (`/daftar-mitra`), lengkap dengan kota, pengundang, dan catatan. Tabelnya belum punya kolom itu, dan pesannya membocorkan nomor yang sudah terdaftar | Pakai formulir yang ada, tambah kolom dan centang persetujuan dihubungi, samakan jawabannya | 2 |
| 5 | Keranjang pengunjung pindah ke akun setelah login. Login Google meninggalkan halaman lalu kembali | Setelah Google selesai, keranjang digabung dan pembeli langsung kembali ke checkout | 1–2 |
| 6 | Akun aktif sekarang berbeda per tab. Dengan sesi asli, satu browser berarti satu akun | Diterima sebagai perilaku normal. Untuk uji pembeli dan Admin bersamaan, pakai jendela samaran atau perangkat lain | 1 |
| 7 | QR yang dihasilkan kasir masih berupa kode contoh `SAHARA-DEMO`, bukan QRIS toko | QR dibuat dari QRIS asli milik penjual | 3 |
| 8 | Lampiran disimpan sebagai teks di data, dibatasi 1,5 MB. Foto HP sering lebih besar | Kecilkan otomatis di browser, unggah terpisah, data hanya menyimpan nomor berkas | 2–3 |
| 9 | Tautan dokumen 7 hari dan tautan surat PO hanya terbuka di browser yang sama | Token acak di tabel `document_links`, akses diperiksa server | 3, 5 |
| 10 | Mode offline menyimpan halaman `/demo/...` | Ganti ke `/app/...`, jangan pernah menyimpan jawaban API, hapus data kasir dari perangkat saat keluar | 4 |
| 11 | Belum ada halaman Kebijakan Privasi dan Syarat, serta gambar pratinjau saat tautan dibagikan | Buat halamannya dan tautkan di kaki landing. Dibutuhkan untuk layar persetujuan Google dan karena situs menyimpan data pribadi | 2 |

Selain itu, **semua 12 berkas uji browser** memakai data dan akun di browser. Semuanya harus dipindah ke server uji, jadi pekerjaan ini dihitung di setiap tahap, bukan di akhir.

## Cek silang dengan usulan lama

| Usulan atau anggapan | Kenyataan | Dampak |
|---|---|---|
| D30: simulasi tetap ada | Bertentangan dengan permintaan baru | Simulasi dihapus, data contoh hanya di folder uji |
| D30: API hanya login | Benar, memakai 10 tabel transisi | Ditulis ulang ke tabel 3.2, logika keamanannya dipakai lagi |
| D30: 109 tabel sudah ada | Benar. Shift, QRIS merchant, jurnal, tutup bulan, saldo awal, dan tagihan supplier belum ada | Migrasi tambahan |
| Status pesanan tinggal disimpan | Layar punya 18 status, database menerima 11 | Tabel pemetaan, diuji satu per satu |
| Layar tinggal disambungkan | 89 pemanggilan `apply(` mengubah data di browser, 155 baris memakai nomor urut sebagai ID | Pekerjaan terbesar |
| Data antar-tab D32 (`store.ts`) | Perubahan langsung terlihat di tab lain | Diganti server, disegarkan tiap 20 detik |
| Penjadwal untuk batas 72 jam | Cron Vercel Hobby hanya sekali sehari | Batas waktu diperiksa setiap data dibuka atau diubah |
| Kunci segel struk | Dibuat di tiap browser | Pindah ke server |
| Renungan | 3 kutipan di `home.tsx`, tanpa hadis | Diganti isi database |

## Rancangan

```
Vercel (satu alamat, wilayah Singapura)
 ├─ /              landing, /keranjang, /daftar-mitra, /app/* (React)
 ├─ /api/v1/public katalog dan pendaftaran mitra, tanpa login
 ├─ /api/v1/*      NestJS sebagai satu Function ── TLS ──> MariaDB Railway
 ├─ cron harian    sapu batas waktu, pengingat, email gagal
 └─ Vercel Blob privat (bukti transfer, foto, dokumen)
```

1. **Aturan bisnis satu sumber.** `domain`, `orders`, `stock`, `sales`, `products`, `cart`, `purchasing`, `finance`, `journal`, `messaging`, `accounts`, `qris`, dan `audit` pindah dari `apps/web/src` ke `packages/core`. Web dan server memakai kode yang sama.
2. **Membaca.** `GET /api/v1/state` mengirim bentuk `State` yang sudah disaring menurut akun, jadi layar yang ada tidak ditulis ulang. Riwayat lama diambil per halaman.
3. **Mengubah.** Setiap `apply(...)` menjadi perintah bernama, misalnya `order.verify`. Server mengenali pelaku dari sesi dan mengabaikan role, harga, atau nilai kiriman browser.
4. **Satu perintah, satu transaksi.** Kunci baris stok, jalankan aturan, simpan ke tabel 3.2, tulis audit, commit. `request_keys` mencegah nota ganda. Email masuk `outbox` dan dikirim sesudah commit.
5. **Skema hanya bertambah.** Tabel baru: shift, merchant QRIS, jurnal, tutup bulan, saldo awal, tagihan supplier, batas percobaan. Kolom baru: cerita produk, asal pendaftaran mitra, referensi dan alasan bayar PO, tautan pesan ke pesanan, rincian kutipan. Ongkir, batas bayar, dan kontak CS memakai tabel yang sudah ada.
6. **Tidak terkunci ke Vercel.** Penyimpanan berkas dan email memakai adaptor.

### Dua lingkungan

| | Uji (tautan untuk klien) | Produksi |
|---|---|---|
| Database | Sendiri | Sendiri dan bersih |
| Akun | `admin`, `cabang`, `leader`, `agen`, `agenmandiri`, `supplier`, `pelanggan`, semua sandi `123123` | Satu Admin dengan sandi acak yang ditampilkan sekali |
| Isi awal | 3 parfum, satu cabang uji, stok uji, kutipan | 3 parfum dan kutipan. Stok, HPP, rekening dari pemilik |
| Pengaman | Tidak diindeks mesin pencari | Menolak menyala bila akun uji ditemukan |

`agen` dan `agenmandiri` sama-sama role Agen, tetapi menu dan harganya berbeda. Tautan uji bisa dibuka siapa pun yang menebak `123123`, jadi jangan isi data pelanggan asli di sana.

## Tahap kerja

Setiap tahap berakhir dengan uji lulus, commit lokal, dan versi yang bisa dicoba.

### 0 · Persiapan dan uji jalur
- Sudah: commit front end, cabang baru, database lokal menyala, salinan rencana di `.agents/planning/BackendD33/`.
- Catat D33 di `keputusan.md` dan BACKLOG. Ubah aturan "portal berjalan mandiri" di `.agents/AGENTS.md`.
- Buktikan dengan contoh kecil: NestJS di Vercel, tersambung ke Railway lewat TLS, migrasi dan 25 trigger berhasil. Bila gagal, berhenti dan laporkan.
- Selama akun Vercel dan Railway belum ada, tahap 1 tetap dikerjakan di database lokal.

### 1 · Akun, login, dan Google
- Pindahkan `apps/api/src/auth/*` ke `accounts`, `sessions`, `access_links`, `role_periods`, `login_identities`. Pakai lagi `hashPassword`, `verifyPassword`, `checkOrigin`, `sessionDigest` dari `security.ts`.
- Google lewat server (Authorization Code, PKCE, `state`, `nonce`). Akun dikenali dari `sub`. Email milik mitra ditolak. Pelanggan lama yang memakai sandi masuk dulu sebelum menautkan Google. Nomor HP diminta saat checkout pertama.
- Lupa sandi, aktivasi, dan ganti sandi lewat email sungguhan.
- `/demo/<nomor>/...` menjadi `/app/...`. Pengalih role, daftar akun contoh, dan kotak email simulasi dihapus.
- Kerangka uji browser baru: database uji sendiri dan login lewat server, menggantikan `tests/sesi.ts`.

### 2 · Katalog, stok, dan web utama
- Produk, cerita, harga per role, promo, saldo, mutasi, opname, karantina, dan foto.
- Landing, keranjang pengunjung, dan pendaftaran mitra tersambung ke server, lengkap dengan pembatas kiriman.
- Pengajuan mitra masuk ke **Pengajuan Masuk** Admin. Akun aktif setelah disetujui dan calon membuat sandi.
- Halaman Privasi dan Syarat, gambar pratinjau tautan.

### 3 · Pesanan dan pembayaran
- Checkout, tinjau, invoice, bukti transfer, QRIS statis, verifikasi, kirim, terima, retur, refund, voucher, pengalihan cabang, dan tautan dokumen.
- Penandaan lunas tetap oleh petugas. Pesanan belum dibayar batal setelah 72 jam dan stoknya lepas.

### 4 · POS
- Shift, penjualan, struk, void, retur. Nota offline dikirim ulang saat tersambung, lalu harga dan stoknya diperiksa server. Yang tidak cocok masuk status konflik yang sudah ada.

### 5 · Pembelian dan keuangan
- Penawaran, PO, penerimaan, tagihan, pembayaran, jurnal, neraca saldo, tutup bulan, laporan.

### 6 · Mitra, komunikasi, dan renungan
- Penempatan, perpindahan, sanksi, impor Excel, paket, percakapan, siaran, notifikasi.
- **Kutipan:** sekitar 60 ayat dan hadis tentang usaha, kejujuran, kerja, dan sabar, berisi teks Arab, terjemahan, rujukan, sumber, dan derajat hadis.
  - Sumber utama QuranEnc dan HadeethEnc. Keduanya mengizinkan penerbitan ulang dengan menyebut sumber dan tanpa mengubah teks. Syarat terbaru dibaca lagi sebelum impor.
  - Hanya hadis sahih atau hasan yang tidak diperselisihkan. Tirmidzi 1209 tentang pedagang jujur tidak dipakai karena derajatnya diperselisihkan.
  - Tampil hanya bila `verified_at` terisi. Saya mencocokkan ke sumber, lalu orang yang Anda tunjuk memeriksa daftar akhirnya.
  - Pergantian 5 jam dan kutipan seragam pada Jumat serta hari besar tetap. Tanggal Idulfitri dan Iduladha 2027 bisa dikoreksi setelah Keputusan Menteri Agama terbit.

### 7 · Keamanan dan kriptografi

| Yang dilindungi | Cara |
|---|---|
| Kata sandi | Argon2id (sudah ada), salt per akun |
| Sesi, tautan reset, aktivasi, dokumen | Token acak 256 bit, database hanya menyimpan sidik SHA-256. Cookie `__Host-` HttpOnly, Secure, SameSite |
| Nomor rekening | AES-256-GCM dengan versi kunci, tampilan disamarkan |
| Struk dan invoice | Tanda tangan ECDSA P-256 dari server. Kunci privat terenkripsi, bisa diganti dan dicabut. Format `SHR1` tetap |
| Jejak audit | Hanya bisa ditambah (trigger sudah ada), ditambah rantai HMAC |
| Percobaan masuk dan formulir publik | Dibatasi per akun dan alamat IP di database |
| Berkas | Periksa jenis asli dan ukuran, nama acak, cek pemilik setiap dibuka |
| Browser | CSP, HSTS, cek Origin, tanpa skrip pihak ketiga |

Perlindungan ini dipasang bersama fiturnya di tahap 1 sampai 6. Tahap 7 menutup sisanya dan memeriksa semuanya. Kunci disimpan di Environment Variables Vercel dan berbeda antara uji dan produksi.

### 8 · Bersihkan demo dan rilis
- Hapus `fixtures.ts`, `reset.tsx`, `store.ts`, sekitar 116 baris bertulisan simulasi atau demo, QR contoh, `AUTH_DEMO`, dan endpoint `demo-operation`.
- Lima akun lama di tabel transisi lokal dicadangkan dulu (D16), lalu tabelnya dihapus dari skema.
- `check-build.mjs` menggagalkan build bila masih ada kata demo, simulasi, atau `example.invalid`.
- Cadangan harian terenkripsi, latihan pemulihan, CI, dan catatan galat tanpa data pribadi.

## Berkas utama

- **API:** `apps/api/src/{app.ts,app.module.ts,auth/*}`, modul baru per tahap, `apps/api/prisma/{schema.prisma,migrations}`.
- **Web:** `main.tsx` (`apply`, `load`, `switchTo`, `takeCart`), `site.tsx`, `login.tsx`, `landing/landing.tsx`, `home.tsx`, `ui.tsx` (unggah di `Form`), `seal.ts`, `cash-desk.tsx`, `payments.tsx`, `vite.config.ts`, dan semua berkas yang memanggil `apply(`.
- **Baru:** `packages/core`, `vercel.json`, pintu masuk Function, skrip pengisi data uji dan produksi.

## Verifikasi

1. **Aturan:** 140 uji unit tetap lulus setelah pindah ke `packages/core`.
2. **Database:** uji di MariaDB lokal. Dua pembeli berebut barang terakhir, hanya satu berhasil. Permintaan berulang tidak menggandakan nota. Nilai stok sama dengan mutasi, debit sama dengan kredit.
3. **Hak akses:** setiap perintah dan data dicoba oleh 7 akun dan pengunjung tanpa login, termasuk membuka milik orang lain. Leader tidak menerima nominal anggota. Endpoint publik tidak memuat HPP, harga mitra, atau data akun.
4. **Google:** email mitra, `state` salah, token kedaluwarsa, dan penautan tanpa bukti ditolak. Keranjang pengunjung utuh setelah kembali dari Google.
5. **Lintas perangkat di Vercel:** pelanggan memesan dari HP, Admin memproses dari komputer, sampai barang diterima dan jurnal terbentuk. Lalu calon mitra mendaftar dari landing sampai bisa masuk.
6. **Web utama:** skenario `tests/toko.spec.ts` diulang memakai server, termasuk harga dan stok yang diubah Admin.
7. **Kapasitas:** k6 dengan 20 pembeli bersamaan. Target PRD (p95): baca 1 detik, simpan 2 detik.
8. **Keamanan dan pemulihan:** `/security-review`, lalu cadangan dipulihkan ke database kosong dan saldonya dicocokkan.
9. Lint, tipe, build, dan seluruh Playwright di desktop dan HP. Pembanding D32: 250 lulus, 1 gagal lalu diperbaiki, 5 dilewati.

## Yang perlu dari pemilik

| Kapan | Yang dibutuhkan |
|---|---|
| Tahap 0 | Akun Vercel dan Railway. Paket gratis Vercel hanya untuk pemakaian nonkomersial, jadi pakai Pro untuk toko ini |
| Tahap 1 | Google Client ID dan Secret (saya beri panduan klik), serta alamat email pengirim |
| Tahap 2 | Harga per role, HPP, stok awal, nomor CS, serta persetujuan isi halaman Privasi dan Syarat. Harga mitra sekarang hanya turunan rumus contoh |
| Tahap 3 | Rekening bank, gambar QRIS toko, dan ongkir |
| Tahap 5 | Aturan tanggal pengakuan dan pajak dari Finance |
| Tahap 6 | Orang yang memeriksa daftar kutipan |
| Sebelum produksi | Domain, data cabang, dan data mitra asli |

## Batas rilis pertama

- Lunas otomatis lewat Midtrans atau Xendit belum termasuk.
- WhatsApp dibuka lewat tautan `wa.me` dengan pesan siap kirim, belum terkirim otomatis.
- Perubahan dari perangkat lain muncul paling lama 20 detik, bukan seketika.
- Landing dirancang untuk tiga parfum. Produk keempat muncul di toko setelah login, belum di landing.
- Transaksi nyata menunggu semua tahap dan data asli selesai. Tautan uji untuk klien bisa jalan lebih dulu.
