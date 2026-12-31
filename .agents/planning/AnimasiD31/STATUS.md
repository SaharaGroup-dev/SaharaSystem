# D31 · Animasi, kendali, dan akun mitra

Disetujui pemilik pada 31 Desember 2026. Lingkup: tampilan dan alur di web simulasi untuk semua role. Backend D30 belum dimulai.

## Permintaan dan hasil

| Permintaan pemilik | Hasil |
|---|---|
| Animasi klik dan hover terasa, halus, tidak membebani | Tombol mengecil sampai 6% lalu memegas kembali. Hover hanya untuk mouse |
| Bentuk transparan yang membesar dari tombol tidak disukai | Gelombang dihapus dari semua tombol. Yang tersisa perubahan warna |
| Pop-up tersentak saat menutup | Dialog, menu profil, dan kapsul Cepat menutup tanpa lompatan |
| Tema gelap sulit dibaca | Nama variabel yang bentrok diganti, ada ujinya |
| Admin tidak punya nama orang | Akun pusat bernama Admin di semua layar dan data |
| Kendali masih bawaan browser | Bilah gulir, unggah berkas, tanggal, saran, centang, dan pesan galat memakai gaya portal |
| Bagian atas Pesanan di HP terlalu ramai | Dua baris: Pesanan Masuk dan Pesanan Saya dengan cari dan filter, lalu status |
| Desktop tidak perlu tombol Semua Menu | Dihapus dari sidebar dan Beranda desktop. Tetap ada di HP |
| Buat akun mitra lewat Excel | Halaman Impor mitra dengan template dari sistem |
| Sub halaman pengelolaan akun | Mitra, Kelola akun: semua akun, filter peran dan status, sakelar aktif |

## Aturan gerak

1. Aksi tombol tidak menunggu animasi.
2. Titik yang ditekan tetap di dalam tombol, jadi klik di pinggir tidak hilang (`depth` di `press.ts`).
3. Ketukan cepat ditahan minimal 0,12 detik supaya terlihat. Jari yang menggulir tidak menyalakan tombol.
4. Baris daftar hanya berubah warna. Tombol Cepat hanya menggelap.
5. Pengurangan gerak menyisakan perubahan warna saja. Tanpa getaran, gerak berulang, atau pustaka baru.

## Aturan impor mitra

- Hanya Admin Pusat dengan izin mengundang. Kolom: Nama lengkap, Nomor WhatsApp, Email, Jenis mitra, Nomor pengundang, Alamat.
- Seluruh baris masuk atau tidak sama sekali. Setiap baris yang salah menampilkan semua galatnya.
- Terafiliasi wajib punya pengundang: Leader atau Agen Terafiliasi aktif, atau baris lain di berkas yang sama. Leader terbentuk sendiri setelah punya anggota.
- Kepala Cabang tidak bisa diimpor, karena penunjukannya lewat halaman Cabang.
- Tidak ada kata sandi di Excel. Pemilik membuatnya lewat tautan aktivasi 30 menit yang bisa dikirim ulang.
- Selama simulasi, email harus berakhiran `.test` atau `.invalid`.
- Bila bukti pendaftaran diwajibkan di pengaturan, Admin mencentang pernyataan sudah memeriksa bukti. Pernyataan itu masuk jejak audit. Ini menggantikan unggah bukti per orang khusus untuk impor.

## Aturan sakelar akun

Alasan wajib, tercatat di jejak audit, dan sesi yang terbuka berakhir. Akun pusat tidak bisa dimatikan. Akun arsip dan penugasan yang berakhir terkunci. Satu cabang hanya boleh punya satu kepala cabang aktif. Semua Mitra dan Profil mitra memakai aturan yang sama lewat `setActive` di `accounts.ts`.

## Berkas

`press.ts`, `motion.css`, `leave.ts`, `controls.tsx`, `controls.css`, `accounts.ts`, `accounts-page.tsx`, `spreadsheet.ts`. Uji: `tests/press.spec.ts`, `tests/accounts.spec.ts`, `test/press.test.mjs`, `test/accounts.test.mjs`.

## Hasil uji

Keadaan 31 Desember 2026, sebelum pemilik merenovasi di sesi lain.

| Pemeriksaan | Hasil |
|---|---|
| Lint, tipe, uji aturan | Lulus, 129 uji |
| Uji browser terkait D31 dan Mitra | 36 lulus, 4 dilewati |
| Seluruh uji browser pada hasil akhir | 230 lulus, **3 gagal**, 5 dilewati. Belum diperbaiki karena kode sedang direnovasi pemilik |
| Kontras, nama tombol, judul | 0 temuan di 117 pemeriksaan, terang dan gelap |
| Sentuhan di bawah 44 px, teks di bawah 12 px | 0 di 82 layar |
| Beban di prosesor 4 kali lebih lambat, median tiga putaran | p95 17 ms, lolos. Sendatan terlama 117 ms, **belum lolos** batas 100 ms |

### Tiga uji yang gagal

1. `portal.spec.ts:892` desktop. Nama "Kelola akun" sekarang dipakai dua tombol: submenu Mitra yang baru dan tombol di Profil mitra. Usulan: ganti nama tombol di Profil mitra, misalnya "Atur akun ini".
2. `portal.spec.ts:833` HP. Panel filter Mitra kini tetap terbuka saat kembali dari profil, tetapi uji masih menekan Filter sehingga panelnya tertutup. Usulan: hapus ketukan kedua di uji.
3. `press.spec.ts:59` desktop. 49 dari 52 klik di pinggir tombol tercatat. Penyebab belum dipastikan. Dugaan: uji menunggu 260 ms, sedangkan pegas kembali dalam 420 ms. Periksa dulu apakah klik pengguna benar-benar bisa hilang.

## Tersisa

- Cari sebab sendatan 117 ms saat tombol ditekan.
- Setelah renovasi pemilik selesai, ulangi seluruh pemeriksaan di atas.
- Rasa animasi, kamera, dan unggah berkas di Android dan iPhone fisik.
- Pengiriman email aktivasi sungguhan menunggu backend.
