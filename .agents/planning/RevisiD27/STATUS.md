# D27 · Alur kasir dan tampilan mitra

Keputusan pemilik mengubah letak aksi cetak D22. Pratinjau struk dan invoice menyediakan Cetak, Unduh, Bagikan dan Salin Link di bawah. Saat transaksi baru lunas, penjual dapat memilih cetak atau Nanti saja. POS hanya menawarkan struk. Invoice tetap menggunakan tata letak dokumen biasa. Cetak thermal memakai struk.

Di POS, pilih Atur QRIS untuk masuk ke pengaturan rekening. Gunakan contoh dan simpan untuk melihat konfirmasi, lalu kembali ke POS. QRIS tetap berupa simulasi. Tombol Shift kasir membuka kontrol sesi dan laporan Z.

Printer dapat dipilih dari kasir, checkout atau menu cetak struk. Koneksi aktif disimpan di memori untuk akun saat ini dan menampilkan nama Bluetooth jika tersedia. Pengiriman data hanya setelah memilih Cetak ke nama printer. Berganti akun, memuat ulang halaman atau memutus perangkat mengakhiri koneksi. Chrome dengan dukungan Web Bluetooth dan printer ESC/POS BLE diperlukan untuk pengujian fisik. USB memakai Web Serial. Perangkat yang hanya mendukung Bluetooth Classic belum teruji.

Semua Mitra menggunakan dua panel sebagai tampilan awal Admin Pusat. Mode Daftar menyediakan filter dan tindakan massal, Hierarki memakai panel cabang dan anggota, Bagan menampilkan struktur organisasi. Pada HP dan Mode HP hierarki memakai pemilih lingkup dan daftar berjenjang. Lingkup disimpan per akun. Nama cabang, jumlah dan status berasal dari data aplikasi.

Bukti dan pemulihan ada di D:/SaharaSystem-Private/Revisi-D27-20261231/. Folder before dan tests menyimpan sumber awal. look2.log dan berkas PNG mendokumentasikan lebar 320, 390, 899, 900 dan 1280 piksel untuk POS, pengaturan QRIS dan Mitra. Bluetooth memakai perangkat tiruan di Playwright. Tidak ada uji fisik atau klaim paritas piksel.
Build akhir lulus 26 tes E2E terarah, 53 unit, lint, typecheck web dan alat uji serta git diff --check. Vite masih memperingatkan ukuran chunk di atas 500 kB. Log test3.log, final0.log hingga final3.log dan build3.log.
