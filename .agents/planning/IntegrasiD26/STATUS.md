# D26 · Integrasi playground ke portal

Pemilik meminta penerapan eksperimen pada 31 Desember 2026 dan menunda CRYPTO-RECEIPT. Tidak ada impor dari playground. QR nomor nota hanya menyimpan referensi simulasi, tanpa tanda tangan atau fungsi verifikasi. Dokumen eksperimen tetap menjadi rujukan rancangan.

## Cara mencoba

Jalankan `pnpm --filter @ara/web dev` lalu buka `/demo/0/home`. Untuk memeriksa pemuatan ulang offline gunakan `pnpm --filter @ara/web build` lalu `pnpm --filter @ara/web preview` di localhost. Tunggu sampai service worker aktif sebelum memutus jaringan.

- Akun → Rekening tujuan → QRIS → Lihat contoh QRIS → Gunakan contoh → Simpan QRIS. Kasir → Bayar → QRIS. Verifikasi dengan nominal persis dan referensi simulasi unik. Tagihan reguler dapat beralih ke QRIS setelah diterbitkan. Kedaluwarsa 15 menit membatalkan reservasi POS atau memulihkan transfer reguler. Kode layar memuat penanda demo dan data contoh agar tidak bisa dipakai membayar merchant asli.
- POS → Shift kasir. Buka shift bila diperlukan. Catat kas masuk atau keluar. Periksa saldo dan tutup shift untuk laporan Z. Penjualan offline hanya tunai. Sesi menyimpan stok dan nota, IndexedDB menyimpan katalog serta antrean per sesi dan kasir. Rekonsiliasi lokal mencocokkan mutasi dan kunci penjualan tanpa memotong stok dua kali. Konflik dilabeli untuk diperiksa. Void memerlukan alasan dan membalik stok serta penerimaan.
- Nota lunas → Buat Struk → ikon printer. Pilih 58 atau 80 mm, cetak lewat browser, unduh ESC/POS atau pilih printer lokal kompatibel. Perangkat Bluetooth LE atau serial hanya diakses atas tindakan kasir. Keluaran ESC/POS adalah salinan. Nota batal memiliki salinan VOID.
- Mitra → Semua Mitra → Hierarki. Pilih cabang atau Independen. Desktop mendukung dua panel dan bagan, HP mendukung telusur per cabang. Pencarian nama tetap membuka hasil langsung. Profil jaringan menyediakan riwayat kembali. Admin dapat mengubah penugasan dengan pratinjau dan alasan. Pengganti kepala cabang menggunakan aturan serah terima yang ada. Tanpa Leader lain, agen tetap terlihat dalam pemantauan pusat.

## Sumber dan batas

Di apps/web/src, model transaksi ada di domain.ts dan qris.ts. Tampilan memakai payments.tsx, cash-desk.tsx, hierarchy.tsx, operations.css, local-printer.tsx, thermal.ts serta titik masuk main, pos, people, shop, office, transaction-documents dan directory. Pembentukan cache ada di apps/web/vite.config.ts. Uji di apps/web/test/flows.test.mjs, tests/operations.spec.ts dan tests/portal.spec.ts. Cadangan sumber web awal, log dan screenshot lokal ada di D:/SaharaSystem-Private/Integrasi-D26-20261231/.

Lingkup demo tidak mencakup endpoint, migrasi MariaDB, akses bank, sinkronisasi lintas perangkat, tiket konflik server, pencetakan LAN melalui perantara atau penegakan izin di server. Sesi browser tetap menjadi sumber transaksi. Pembatasan tampilan antarperan di demo tidak menggantikan otorisasi produksi. Printer fisik, foto kamera perangkat nyata dan kinerja jaringan lapangan belum diuji.

## Verifikasi lokal 31 Desember

- Lint, typecheck web, build, git diff --check dan 53 tes unit lulus. Build memberi peringatan ukuran chunk di atas 500 kB.
- Regresi Playwright build antara lulus 154 dari 154. Setelah penambahan pengaturan cetak dan penyempurnaan antrean, pengujian terarah meliputi aktivasi QRIS, lunas, navigasi jaringan, pemindahan agen di tema gelap, mode HP, shift, refresh offline, void, Z, struk dan dokumen.
- Pratinjau lokal pada 320, 390, 899, 900, 1280 piksel. Lebar dokumen sesuai viewport pada hierarki dan pengaturan QRIS. Bukti org*.png, bank*.png dan v26final.log di direktori privat.
- Belum ada pengujian semua kombinasi mutasi, seluruh penyedia QRIS, seluruh penolakan kode rusak atau pengiriman byte ke perangkat nyata. Jangan menganggap seluruh kriteria lapangan sudah terpenuhi.
- Build akhir lulus 14 dari 14 pengujian terarah di Chromium desktop dan HP. Bukti pw26done.log.
