# Bukti dan batas audit D18

[Temuan dan kriteria penerimaan](AUDIT.md) · [Galeri privat](file:///D:/SaharaSystem-Private/AuditPM-D18/index.html)

## Lingkup

Audit heuristik dan penyelesaian tugas oleh pemeriksa menggunakan Chromium, Playwright, penelusuran kode dan fungsi simulasi. Acuan keputusan berupa instruksi pemilik D18, PRD/ERD 3.2 dan Nadia V3. Pemeriksaan menilai kesinambungan pekerjaan antarperan. Tidak ada partisipan pengguna, data produksi, transfer bank, pengiriman pesan eksternal, perubahan skema atau pengujian integrasi server. Pemeriksaan tujuh beranda memakai akun demo melalui Ganti peran. Sejumlah langkah menuju detail memakai URL langsung, sehingga keberhasilan memuat detail belum membuktikan pengguna mudah menemukannya.

## Regresi yang dijalankan ulang

Dari root dengan toolchain proyek dan Chromium lokal yang sudah terpasang. Playwright menjalankan web sendiri di port 5101. Server 5173 dipakai oleh skrip pemeriksaan terpisah.

```powershell
$b = 'D:\SaharaSystem-Private\AuditPM-D18'
pnpm.cmd exec playwright test tests/portal.spec.ts --grep 'U03 U19|U59 ·|U07 U48|U22 U23 U24|U13 U17 U53|U31 U35|U29 U36|U36 U56 U62|U14 U15 U16|Notifikasi tetap|Kasir menahan|Komunikasi pribadi' --reporter=list --output "$b/pw-results"
```

**Hasil aktual 26 dari 26 lulus** dalam 2,1 menit. Ada 13 skenario di desktop 1440 × 900 dan 13 di emulasi sentuh 390 × 844. Log sesi ini ada di `regresi.txt`. Peringatan NO_COLOR dari runner tidak menggagalkan tes.

| Cakupan terpilih | Skenario per ukuran | Yang diperiksa |
| --- | ---: | --- |
| Akses dan pendaftaran | 3 | Aktivasi, pemulihan yang ditinjau pusat, pendaftaran dengan ongkir wilayah |
| Mitra dan pembatasan | 3 | Pindah cabang, filter direktori, pembatasan POS terpisah dari pemesanan |
| Pemenuhan | 3 | Penerimaan dan revisi PO, retur dan bukti refund pelanggan, promo dan voucher |
| Kasir | 2 | Keranjang Pesanan Baru terhubung dengan POS, menahan dan melanjutkan transaksi setelah refresh |
| Interaksi dan komunikasi | 2 | Pop-up tanpa pindah URL, tooltip dua titik dan keyboard, pemisahan percakapan dan status baca |

Tes terpilih tidak mencakup semua jalur PM01–PM10. Contohnya, kasus retur setelah penerimaan lulus sementara pembatalan saat bukti masih diperiksa menghasilkan PM01. Hasil ini tidak menetapkan paritas visual, kelulusan seluruh U01–U63 atau kesiapan produksi. Lint, build, suite penuh, Prisma dan migrasi tidak dijalankan ulang dalam audit dokumentasi ini.

## Cara mengulang observasi lokal

Bukti, skrip, JSON, gambar dan Excel berada di `D:\SaharaSystem-Private\AuditPM-D18`, di luar Git. Jalankan `pnpm.cmd --filter @ara/web dev --host 127.0.0.1 --port 5173` bila web belum berjalan. Gunakan terminal kedua di root. Salin skrip ke direktori baru agar bukti asli tetap utuh.

```powershell
$b = 'D:\SaharaSystem-Private\AuditPM-D18'
$env:PMF = Join-Path (Split-Path $b) ('UlangPM-' + (Get-Date -Format yyyyMMdd-HHmmss))
New-Item -ItemType Directory -Path $env:PMF -ErrorAction Stop
Copy-Item "$b\*.cjs","$b\galeri.py" -Destination $env:PMF
$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD\.ara-local\playwright-browsers"
foreach ($name in 'roles','extra','flows','more','dispatch','reconcile','period','export','export2') {
  node "$env:PMF\$name.cjs"
}
python "$env:PMF\galeri.py"
node "$env:PMF\check.cjs"
```

Gunakan Node 24 lokal. Setelah menjalankan, periksa isi hasil sebelum menilai. Skrip observasi merekam perilaku. Tulisan OK hanya menandakan langkah skrip selesai. Tinjau properti `problem`, `error`, `external` dan nilai transaksi di JSON. Perubahan data contoh, tanggal atau nama tombol dapat mengubah hasil uji. File bukti pembayaran memakai gambar produk lokal sebagai isian sintetis.

| Sumber | Pemeriksaan |
| --- | --- |
| roles.cjs dan extra.cjs | Tujuh akun, detail Tim Saya, POS dan PO, lebar layar dan mode HP |
| flows.cjs | Pembatalan setelah bukti, promo, validasi, POS, ongkir dan pop-up pesan |
| more.cjs | Ganti cara menerima, ketukan POS valid dan invalid, delapan tujuan Admin |
| dispatch.cjs dan reconcile.cjs | Pengiriman, pembatalan lunas dan pencarian nomor pesanan batal pada tiga tab bank |
| period.cjs | Fungsi domain dan keuangan pada dua waktu virtual. Jam diubah hanya dalam proses Node itu |
| export.cjs dan export2.cjs | Membaca kembali berkas Excel yang diunduh dari UI melalui ExcelJS dan menjumlahkan kolom produk per penjual |
| galeri.py dan check.cjs | Indeks bukti lokal. Ketiga lebar 320, 390, 1440 memuat 42 gambar masing-masing, tanpa luapan dokumen atau target bagian yang hilang |

## Penilaian visual

Pemeriksaan tema gelap mencakup delapan tujuan Admin Pusat di lebar 320, 360, 390, 430, 768, 899, 900, 1024, 1366 dan 1440 px. Tujuannya Pesanan, Komunikasi, PO #1, POS, Mitra, Inventori, Keuangan dan Laporan. Pengukuran pertama berhenti setelah 56 kombinasi karena Chromium melaporkan `ERR_NETWORK_IO_SUSPENDED`. Sesi baru menyelesaikan 24 sisanya. Gabungan unik `sizes.json` dan `sizes2.json` menghasilkan 80 kombinasi. Delapan tujuan diverifikasi kembali di `incidents.json`.

- Tidak ada lebar dokumen melebihi viewport pada 80 kombinasi. Tidak ditemukan elemen `main button` yang terukur dengan lebar atau tinggi di bawah 24 piksel CSS. Pemeriksaan ini tidak mengukur jarak antaraksi, seluruh target ketuk atau kemudahan sentuh.
- Pengamatan visual menemukan masalah 320 px pada PM10 meskipun pengukuran lebar dokumen lolos. Periksa keterbacaan teks, petunjuk geser dan hierarki tindakan secara terpisah. Label Kesalahan di bawah tombol POS membuat hubungan dengan angka yang ditolak kurang jelas.
- Tema terang diperiksa pada beranda persona dan perjalanan transaksi. Tema gelap juga diperiksa di mode HP pada desktop. Tidak ada klaim semua kombinasi akun, halaman dan tema tercakup.
- Belum ada perangkat fisik, VoiceOver/TalkBack, pengukuran kontras menyeluruh, uji beban, browser lain atau diff piksel V11 baru. Kesan gerakan grafik yang mulus belum diukur.

## Uji pengguna lanjutan yang diusulkan

Rekrut pengguna sesuai peran yang menjalankan tugas tersebut sehari-hari. Mulai dengan satu putaran kecil meliputi tujuh persona dan ulangi setelah revisi. Pakai akun contoh baru per sesi tanpa mengarahkan peserta ke nama tombol.

| Tugas yang dibacakan | Bukti pemahaman yang dicatat |
| --- | --- |
| Pelanggan sudah transfer lalu berubah pikiran. Pusat menerima permintaan pembatalan. | Keduanya bisa menjelaskan siapa yang mengecek dana, kapan refund diperlukan dan di mana memantau hasil. |
| Agen membandingkan ambil dan kirim. Cabang mengubah biaya. | Agen menyebut alamat, selisih dan total dengan benar sebelum menyetujui. |
| Kasir sempat salah ketik dan harus melayani orang berikutnya. | Jumlah pada struk benar dan keranjang yang ditahan kembali ke pembeli yang tepat. |
| Kurir gagal mengantar. Barang belum sampai kembali ke penjual. | Kedua pihak menemukan tindak lanjut tanpa menandai penerimaan fiktif. |
| Supplier memeriksa PO parsial, Leader meninjau anggota yang pindah, Pusat membaca laporan. | Catat terpisah kemampuan menyebut sisa pasokan, cakupan tim dan pemilik angka. |
| Penerima menutup pemberitahuan penting lalu mencarinya lagi. | Bandingkan makna status menurut pengirim dan penerima, termasuk apakah lampiran sudah dibuka. |

Catat hasil per tugas sebagai selesai mandiri, selesai dengan bantuan, gagal atau dihentikan. Rekam waktu hingga tindakan pertama yang benar, jumlah koreksi, permintaan bantuan, salah nominal, salah alamat dan salah pengakuan penerimaan. Laporkan pembilang serta penyebut per peran. Hentikan skenario jika pengguna hendak memakai pembayaran atau data asli. Kesalahan kritis yang dapat diulang perlu ditutup sebelum pilot. Belum ada nilai kepuasan atau tingkat keberhasilan pengguna yang terukur.
