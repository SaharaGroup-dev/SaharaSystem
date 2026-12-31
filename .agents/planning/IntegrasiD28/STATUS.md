# D28 · Jaringan, pesan pribadi dan segel dokumen

Pemilik mengaktifkan kembali eksperimen CRYPTO-RECEIPT pada 31 Desember 2026. Lingkup tetap aplikasi web mandiri. Tidak ada koneksi ke layanan eksternal atau impor kode playground.

## Cara mencoba

1. Buka Mitra → Semua Mitra → Bagan → Semua cabang. Pusat terhubung ke setiap cabang dan agen independen. Gunakan Ringkas semua atau pilih cabang. Di HP pilih Hierarki → Semua cabang. Pembatasan tim tetap berlaku.
2. Buka Komunikasi, pilih mitra lalu Kirim. Enter pada perangkat berpenunjuk presisi mengirim pesan, Shift+Enter untuk baris baru. Hapus untuk semua mengganti pesan pribadi yang dikirim sendiri dengan penanda pada kedua sisi, mengosongkan isi, tujuan, pop-up dan lampiran. Nomor, penerima, waktu dan audit tetap ada. Siaran banyak penerima masih memerlukan pratinjau.
3. Selesaikan POS tunai atau konfirmasi lunas dari detail pesanan. Buka Buat Struk atau Buat Invoice, kemudian gulir ke QR. Pilih Unduh PNG bersegel atau Kode verifikasi. Verifier di Akun → Verifikasi dokumen mendukung gambar, kamera dan kode SHR1. Untuk uji offline jalankan build dan preview di localhost lalu tunggu service worker aktif.
4. Admin dapat merotasi kunci demonstrasi, mencabut kunci atau perangkat, serta memeriksa log lokal. Rotasi mempertahankan verifikasi dokumen terdahulu. Pencabutan mengubah hasil untuk dokumen terkait. Pakai sesi uji terpisah.

## Batas operasional

- Web Crypto menghasilkan kunci ECDSA P-256 non-ekspor di IndexedDB. Root demo hanya dipercaya dalam sesi lokal, bukan otoritas produksi. Tidak ada KMS/HSM server, migrasi B18, API, sinkronisasi antarkasir, perintah pencabutan jarak jauh atau tiket fraud server. Jangan mengandalkan hasil ini sebagai bukti transaksi nyata.
- Penjual menerbitkan dokumen lunas bernilai positif. Pembeli bisa memakai segel yang sudah terdaftar dalam sesi. Dokumen lama yang penjualnya belum menerbitkan segel tidak mendapat tanda tangan dari pembeli. Kupon, surat PO, bukti retur terpisah dan dokumen belum lunas tidak diterbitkan dalam alur D22. Verifier memeriksa status refund dan void transaksi asal.
- Tanda tangan QR mengikat ringkasan transaksi. Pemeriksaan keutuhan piksel hanya untuk PNG bersegel asli. PDF, foto dan hasil cetak diperiksa lewat QR. Foto tanpa segel piksel tidak membuktikan seluruh gambar utuh. Kamera dan printer fisik belum diuji.
- Kode di apps/web/src meliputi hierarchy, communication, domain, seal, seal-image, verifier, people, transaction-documents, paper, pdfkit.d.ts, thermal, local-printer dan operations.css. Tes di tests/d28.spec.ts, operations.spec.ts, portal.spec.ts dan pm.spec.ts.
- Bukti di D:/SaharaSystem-Private/Integrasi-D28-20261231/ mencakup cadangan before dan tests, tangkapan layar serta review.log. Pemeriksaan lebar 320, 390, 899, 900, 1280 piksel tidak menemukan luapan horizontal di ketiga layar.
Hasil akhir D28 lulus lint, pemeriksaan tipe web dan tes, build, 53 unit, 26 E2E terarah dan 2 tambahan di Chromium desktop serta HP (test2.log dan extra.log). Uji mencakup satu piksel berubah, QR tanpa segel gambar, konflik revisi, nominal nol, VOID, rotasi dan pencabutan. Masih ada peringatan ukuran chunk Vite.
