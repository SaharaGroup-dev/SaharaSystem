# Memasang ARA Innovation ke Vercel

## Situs uji yang sudah menyala (1 Januari 2027)

| Bagian | Isi |
|---|---|
| Alamat | https://arainnovation.vercel.app sejak 2 Januari 2027, terbuka untuk umum atas permintaan pemilik |
| Alamat lama | https://arassnco-uji.vercel.app beralih (308) ke alamat baru beserta jalurnya. Jangan dihapus, karena QR dokumen lama memakainya |
| Sandi akun uji | 123123 untuk ketujuh akun, atas permintaan pemilik 1 Januari 2027. Situsnya terbuka, jadi jangan isi data asli |
| Vercel | proyek `arassnco-uji`, paket Hobby, wilayah Singapura |
| Database | Railway, proyek `arassnco-uji`, MariaDB 11.4, Asia Tenggara, paket percobaan |
| Rahasia | `.ara-local/vercel-uji.env` di komputer pemilik, tidak masuk Git |
| Menaikkan versi baru | `bash scripts/naik-vercel.sh` |
| Data D36 | sudah disimpan dengan `node scripts/perbarui-d36.mjs --simpan`: tujuh produk, brand, dan nama ARA Innovation |

Mengganti alamat: tambahkan domain ke proyek dengan `vercel domains add`, ubah `PUBLIC_ORIGIN`, naikkan versi baru, lalu alihkan alamat lama dengan `--redirect`. Pengguna perlu masuk lagi, dan keranjang tamu di alamat lama tidak ikut pindah. Bila Google sudah dipasang, redirect URI-nya ikut diganti.

Email dan Google belum diisi. Produksi memakai proyek, database, dan kunci yang berbeda.

Kerjakan sekali untuk situs uji, lalu ulangi dengan proyek, database, dan kunci yang berbeda untuk produksi.

## 1 · Database di Railway

1. Buat proyek baru, tambahkan **MariaDB** versi 11.4, dan pilih wilayah Singapura.
2. Aktifkan TCP Proxy pada layanan itu, lalu salin alamat, port, pengguna, sandi, dan nama database.
3. Susun menjadi `mysql://PENGGUNA:SANDI@HOST:PORT/NAMA`. Ini nilai `DATABASE_URL`.

Koneksi dari luar selalu memakai TLS dan sertifikat server selalu diperiksa. Bila sertifikat ditolak, isi `DATABASE_CA`. Jangan mematikan pemeriksaannya.

## 2 · Kunci

Jalankan `node scripts/kunci.mjs`. Simpan hasilnya di pengelola sandi, bukan di chat atau Git.

**`APP_KEY` tidak boleh hilang.** Nomor rekening dan segel struk tidak bisa dibuka tanpanya.

## 3 · Isi awal

Dari komputer ini, di PowerShell:

```powershell
. .\scripts\use-local-toolchain.ps1
$env:DATABASE_URL = 'mysql://...'
$env:APP_KEY = 'v1:...'
$env:APP_ENV = 'uji'        # atau produksi
node scripts/siapkan.mjs --server
```

Untuk produksi, isi juga `ADMIN_EMAIL` dan `ADMIN_PHONE`. Sandi Admin ditampilkan **sekali** di layar.

## 4 · Vercel

1. Impor repo ini. Root Directory dibiarkan di akar. Pengaturan build sudah ada di `vercel.json`.
2. Isi Environment Variables sebelum deploy pertama:

| Nama | Isi |
|---|---|
| `APP_ENV` | `uji` atau `produksi` |
| `APP_KEY`, `CRON_SECRET` | dari langkah 2 |
| `DATABASE_URL` | dari langkah 1 |
| `PUBLIC_ORIGIN` | alamat situs, misalnya `https://namatoko.com`, tanpa garis miring akhir |
| `SMTP_URL`, `MAIL_FROM` | email pengirim |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | dari langkah 5 |

3. Deploy, lalu buka situsnya. Tulisan "Situs sedang disiapkan" berarti `APP_ENV` tidak cocok dengan databasenya, atau langkah 3 belum dijalankan.

Vercel Hobby hanya untuk pemakaian nonkomersial. Pakai Pro untuk toko ini.

**Tanpa GitHub.** Situs bisa dinaikkan langsung dari komputer ini dengan `bash scripts/naik-vercel.sh`, jadi kode tidak perlu dikirim dulu. Repo GitHub berstatus publik per 1 Januari 2027, dan paket Hobby tidak bisa memasang repo privat milik organisasi.

**Situs uji harus dikunci selama sandinya masih bawaan.** Sandi bawaan tertulis di kode. Ganti dulu sandi semua akun uji sebelum kuncinya dilepas. Buka **Settings → Deployment Protection → Vercel Authentication**, lalu pilih **All Deployments**. Pilihan bawaannya membiarkan alamat utama terbuka.

## 5 · Masuk dengan Google

1. Di Google Cloud Console buat proyek, lalu isi layar persetujuan. Tautkan halaman `/privasi` dan `/syarat`.
2. Buat kredensial **OAuth client ID** jenis Web application.
3. Isi Authorized redirect URI dengan `PUBLIC_ORIGIN` ditambah `/api/v1/auth/google/kembali`.

## 6 · Cadangan harian

Di komputer yang mencadangkan, isi `DATABASE_URL` dan `BACKUP_KEY`, lalu jadwalkan:

```powershell
node scripts/cadangan.mjs simpan D:\cadangan-ara
```

Uji pemulihan ke MariaDB lokal sebulan sekali:

```powershell
node scripts/cadangan.mjs pulihkan D:\cadangan-ara\ara-....ara ara_uji_latihan
```

Bila database yang sedang dipakai dikembalikan ke salinan lama, nyalakan ulang server sebelum dipakai lagi.

## 7 · Setelah menyala

- [ ] Pesan dari HP sebagai pelanggan, lalu proses dari komputer sebagai Admin sampai barang diterima.
- [ ] Daftar sebagai mitra dari bawah web utama, setujui, lalu masuk dengan akun baru itu.
- [ ] Coba lupa sandi dan pastikan emailnya sampai.
- [ ] Coba masuk dengan Google.
- [ ] Buka **Akun Admin → Kutipan renungan** dan setujui kutipan setelah diperiksa.
