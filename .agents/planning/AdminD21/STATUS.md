# D21 · Admin Pusat

30 Desember 2026 · SaharaSystem · frontend simulasi lokal

## Cara mencoba

Jalankan `pnpm --filter @ara/web dev` dari root. Buka `http://127.0.0.1:5173/demo/0/home`. Gunakan Mode HP di sidebar atau viewport ponsel. Untuk kembali ke desktop dari mode simulasi gunakan Desktop. Tidak diperlukan proses API.

Galeri dan berkas pemulihan berada di `D:\SaharaSystem-Private\D21-20261230-202723`. Buka `index.html` di folder tersebut. Pilih layar, perangkat dan tema. Folder `apps/web/src`, `tests`, `design-procedure` dan `.agents/second-brain` di sana berisi salinan awal sebelum revisi. Jangan menimpa pekerjaan lain saat mengambil sebagiannya.

## Matriks perubahan

| Area | Desktop | HP dan Mode HP |
|---|---|---|
| Hierarki | Tombol di koordinat tetap membuka atau menutup sidebar. Klik kelompok hanya membuka pilihan anak. Tidak ada panah Kembali global. | Kembali muncul di anak. Beranda, Aktivitas, Inventori utama dan Akun tetap memakai bilah bawah. Semua Menu hanya memiliki satu Kembali. |
| Produk | Daftar produk, Impor produk dan Riwayat harga di sidebar. | Ringkasan produk, tayang dan draf serta tiga ikon tujuan. Daftar dan Grid tersedia di kedua ukuran. |
| Inventori | Enam tujuan di sidebar, pencarian SKU dan kontrol tampilan pada Persediaan. | Stok fisik, SKU menipis dan karantina. Pintasan Persediaan, Mutasi stok, Stok opname, Karantina, Penerimaan dan Pengeluaran. Ketuk barang menipis untuk mencari SKU di Persediaan. |
| Supplier | Daftar Supplier, Penawaran Masuk, Buat Pesanan, Pesanan Pembelian dan Riwayat Pembelian. | Ringkasan dan lima pilihan yang sama. Penawaran dan pesanan kosong memiliki keterangan. |
| Mitra | Semua Mitra lebih dahulu, diikuti Cabang, Kepala Cabang, Leader, Agen dan Pengajuan. | Semua Mitra, Cabang dan Pengajuan sebagai tab. Peran dapat disaring pada Semua Mitra. Tautan khusus peran di Semua Menu tetap berfungsi. Aksi paket terpisah dari filter. |
| Cabang | Ringkasan metrik, filter periode, pilihan cabang, pencarian, daftar atau grid dan kontribusi. | Konten yang sama dalam satu kolom dengan opsi grid dua kolom. Profil memakai Ringkasan, Tim, Stok dan Pengalihan. |
| Komunikasi | Kontak dan percakapan berdampingan. Kontak terbaru naik setelah pengiriman. | Satu layar per langkah. Pilih kontak, kirim setelah pratinjau, lalu kembali ke daftar. Tombol tambah memuat judul opsional, lampiran, tujuan dan pengaturan pemberitahuan. |
| Cepat | Aksi tersedia di halaman terkait. | Keuangan, Mitra Baru, POS dan Cabang. Ikon kasir baru berupa SVG 2.5D lokal. Kapsul dan gerak D20 dipertahankan. |

## Batas perilaku

- Arahan D21 menggantikan pintasan Pesanan Baru dan hierarki D20 untuk Admin Pusat. Rute lama `new` dan `orders?tab=0` masih membuka kasir yang sama. Halaman Pesanan membuka semua pesanan.
- Rute kelompok tanpa tab di HP membuka ringkasan untuk Produk, Inventori dan Supplier. Tautan anak menggunakan nomor tab lama, termasuk `members?tab=4` untuk Semua Mitra dan `members?tab=0` untuk Cabang. Simpan produk, impor dan hitung stok kembali ke daftar yang sesuai.
- Ringkasan lintas cabang mencakup riwayat awal simulasi. Detail distribusi menggunakan pesanan sesi dan periode terpilih. Kedua sumber diberi keterangan tersendiri.
- Pola Komunikasi mengadaptasi daftar dan ruang percakapan. Pengiriman tetap simulasi dari Admin Pusat kepada mitra sesuai izin, dengan status baca dan riwayat siaran terpisah. Tidak ada integrasi WhatsApp atau percakapan dua arah baru.
- Penyederhanaan visual mencakup ruang antarbaris, judul ganda, perataan, garis pemisah serta pengurangan kartu bertumpuk di area yang direvisi. Enam persona lainnya mempertahankan navigasi mereka.

## Inventaris

| Lokasi | Keputusan |
|---|---|
| `apps/web/src/main.tsx`, `navigation.ts`, `ui.tsx` | Ubah hierarki, status aktif, tombol sidebar, judul, konteks layar dan aturan kembali. |
| `apps/web/src/admin.tsx`, `apps/web/public/aset/kasir.svg` | Ubah pintasan, tambah ringkasan dan pengalih tampilan. Gambar kasir baru. |
| `apps/web/src/shop.tsx`, `office.tsx` | Ubah Produk, Persediaan, Supplier, Keuangan dan tujuan setelah simpan. |
| `apps/web/src/people.tsx`, `directory.tsx` | Ubah Mitra dan bangun ulang susunan daftar serta profil Cabang. |
| `apps/web/src/communication.tsx`, `domain.ts` | Susun ulang Komunikasi. Tandai siaran baru agar siaran untuk satu penerima tetap tercatat sebagai siaran. |
| `apps/web/src/workspace.css` | Tambah gaya terlingkup Admin Pusat. Pertahankan tema, font dan gerak yang kompatibel. |
| `tests/portal.spec.ts`, `tests/pm.spec.ts` | Ubah pemilih mengikuti hierarki, pertahankan tes rute lama, tambah enam kasus pada dua proyek browser. |
| `design-procedure`, `.agents/second-brain`, `.agents/planning/AdminD21` | Catat keputusan, pemetaan, prosedur uji dan status. |

Bagian yang dilepas meliputi aksi Pesanan Baru di Admin Pusat, duplikasi menu anak, tombol kedua ke Beranda, daftar kontribusi cabang yang berulang dan konfirmasi chat yang menutupi kolom ketik. Tidak ada penghapusan berkas pengguna, perubahan database, backend, publikasi, commit atau push.

## Verifikasi

| Pemeriksaan | Hasil | Bukti privat |
|---|---|---|
| Lint, TypeScript web dan alat | Lulus | `lint-final.log`, `typecheck.log`, `tools-final.log` |
| Unit web | 47 lulus | `unit-final.log` |
| Build web, aset dan lisensi | Lulus. Vite memperingatkan ukuran bundel ExcelJS dan PDFKit di atas 500 kB. | `release.log`, `verified.log` |
| Playwright | Putaran pertama 112 dari 118. Putaran kedua 124 dari 124 setelah perbaikan dan penambahan tes. | `suite.log`, `final.log` |
| Build terakhir setelah perapian chat, Supplier dan penanda lokasi | 124 dari 124 lulus dalam 3,6 menit, termasuk pemeriksaan tidak ada pemberitahuan yang menutup kolom pesan. | `retest.log` |
| Interaksi tambahan | 15 lulus termasuk keyboard sidebar, 899/900 px, lima halaman Supplier, enam pintasan Inventori, paket dan isolasi draf per kontak. | `interactions.json` |
| Pengukuran build | 24 rute × 8 lebar × 2 tema. Seluruh 384 kombinasi lolos pemeriksaan tema dan luapan horizontal. | `ukur.json`, `shots.cjs` |
| Cuplikan interaksi lokal | 12 kondisi per perangkat × 4 tampilan × 2 tema. Seluruh 96 kombinasi lolos pemeriksaan yang sama. | `captures.json`, `captures.cjs` |
| Galeri | 240 gambar dimuat dan didekode oleh Chromium. | `index.html`, `gallery.json` |

Enam kegagalan awal berasal dari simpan produk pada dua ukuran, impor HP menuju halaman induk, opsi pesan dalam panel tambah di kedua proyek dan pemilih Cabang yang ambigu pada HP. Tes tetap memeriksa harga, pemulihan draf, isi hasil impor, tanda baca pesan dan filter direktori. Tes tambahan memeriksa lokasi tombol sidebar, navigasi tanpa duplikasi, grid dan daftar, akses profil cabang dan pemisahan pesan dari siaran.

Lebar yang diukur adalah 320, 360, 390, 430, 768, 900, 1024 dan 1440 piksel. Galeri berisi tangkapan 320, 390 dan 1440 serta interaksi Mode HP pada 1366 × 768. Pemeriksaan terprogram mengukur lebar dokumen, sebagian kontrol yang terlihat dan tema aktif. Kedua skrip juga memantau galat halaman, permintaan eksternal dan jalur API selama kunjungan. Tidak ditemukan insiden. Pemeriksaan visual manual dilakukan pada sampel kedua tema. Angka ini tidak mengukur kemiripan piksel dengan V11. Perubahan hierarki dan desain mengikuti revisi pemilik. Perangkat fisik, Safari dan Firefox belum diuji.

## Perintah verifikasi

```powershell
pnpm lint
pnpm --filter @ara/web typecheck
pnpm exec tsc -p tsconfig.tools.json
pnpm test:web
pnpm --filter @ara/web build
pnpm check:build
$env:WEB_BUILD = '1'
pnpm exec playwright test --workers=2 --reporter=list
```
