Draf PRD v0.3 untuk diskusi dengan Pak Rezqi

# Sistem Penjualan Mitra dan Komisi

Perusahaan ingin mengelola jaringan agen, memproses pesanan produk dari pusat, dan membayar komisi mingguan yang bisa ditelusuri sampai ke transaksi asal.

## 1. Tujuan dan cakupan versi pertama

Nama kerja yang diusulkan adalah Sistem Penjualan Mitra dan Komisi. Jika klien juga membutuhkan gaji pokok, absensi, atau tunjangan karyawan, kebutuhan payroll dibahas sebagai modul tersendiri setelah status tiap peran jelas.

Versi pertama mencakup pengelolaan mitra dan referral oleh pusat, katalog dan pesanan, stok dan pengiriman, perhitungan komisi, pencairan mingguan, pencatatan keuangan operasional, serta dashboard sesuai akses pengguna.

Calon agen diajukan → Admin verifikasi dan menetapkan referral → Agen atau leader mencatat pesanan → Pusat memproses pembayaran dan pengiriman → Sistem menghitung komisi → Finance mencairkan dan mencocokkan pembayaran

### Keputusan yang paling memengaruhi desain

| Keputusan | Usulan awal |
|---|---|
| Siapa pembelinya? | Agen atau leader membuat pesanan atas nama konsumen. Pusat menerbitkan tagihan, menerima pembayaran, dan mengatur pengiriman. Jika klien memilih stok untuk dijual ulang, penjualan ke konsumen perlu bukti dan alur pencatatan tersendiri. |
| Kapan komisi menjadi hak mitra? | Setelah penjualan konsumen terverifikasi, pembayaran lunas, barang diterima, dan masa tunggu retur sesuai kebijakan berakhir. Pesanan baru menampilkan estimasi. |
| Siapa yang bisa melihat jaringan? | Pusat melihat semua jaringan. Leader dan kepala cabang hanya melihat performa dalam lingkup referral yang ditetapkan pusat. Wilayah berfungsi sebagai filter pelaporan. |
| Dari mana komisi berasal? | Dasarnya penjualan barang yang memenuhi syarat. Paket awal, pendaftaran, dan pembelian stok agen dikecualikan dari komisi versi pertama. Status paket wajib atau opsional tetap perlu keputusan klien. |

### Validasi model penjualan

Jika skema ini masuk kategori penjualan langsung, perusahaan perlu memvalidasi perizinan, alur katalog, paket awal, program pemasaran, dan calon penerima komisi. Pasal 51A memasukkan komisi dari iuran atau perekrutan sebagai kriteria skema piramida. PP No. 3 Tahun 2026, Pasal 43 dan 51–51A

## 2. Mitra, referral, dan hak akses

| Peran | Yang dapat dilakukan | Performa yang dapat dilihat |
|---|---|---|
| Agen | Menjual produk, mengajukan calon agen, dan melihat transaksi serta komisi sendiri. | Performa sendiri, status undangan sendiri, serta rincian minimum transaksi yang mendasari komisi referral miliknya. |
| Leader | Menjual produk, mengajukan calon agen, dan memantau agen yang direferensikannya. | Performa sendiri dan agen aktif yang terhubung langsung kepadanya. |
| Kepala cabang | Memantau jaringan dan dapat mengusulkan penempatan calon agen ke leader. Pada versi pertama, akses penjualan dinonaktifkan. | Performa leader yang ditugaskan dan agen yang direferensikan langsung oleh leader tersebut. |
| Admin pusat | Menetapkan peran, pengundang, cabang, dan penugasan leader. Mengelola aturan nasional. Hak operasional, gudang, dan finance diberikan sesuai tugas. | Seluruh cabang dan jaringan, termasuk mitra independen. Data sensitif mengikuti izin tiap petugas. |
| Suplier | Peran telah ditetapkan. Proses kerja dan izin masih perlu dikonfirmasi. | Akses data ditutup sampai cakupannya disetujui. |

### Penetapan referral tanpa kode

1. Ajukan calon. Agen atau leader mengirim nama dan kontak calon dengan persetujuannya. Kepala cabang mengusulkan calon beserta leader yang diusulkan sebagai pengundang. Calon juga bisa mendaftar langsung ke pusat.

2. Verifikasi. Admin mencocokkan identitas dan kontak, meminta konfirmasi calon atas pengundang, serta menangani klaim ganda sebelum aktivasi. Sistem mencatat siapa yang mengajukan dan siapa yang menetapkan.

3. Aktifkan. Admin memilih satu pengundang atau status independen, memeriksa persetujuan syarat dan pembayaran paket jika diwajibkan, lalu mengaktifkan akun. Agen independen bisa menjual dan mengundang. Cabang pada profilnya dapat dipakai pusat untuk pelaporan wilayah.

Simpan pengundang, peran, dan penugasan cabang dengan tanggal berlaku. Setiap leader punya maksimal satu kepala cabang aktif. Cegah penunjukan diri dan hubungan melingkar. Saat pindah atau keluar, pusat menetapkan apakah tim ikut pindah, tetap, atau masuk antrean penugasan. Hak melihat anggota tim mengikuti jaringan saat ini, dengan data tim baru sejak tanggal efektif. Riwayat komisi pribadi tetap tersedia.

Promosi di Pusat → Mitra → Leader → Syarat menjadi Leader. Admin mengatur ambang jumlah undangan langsung yang aktif. Usulan: calon yang mencapai ambang masuk antrean peninjauan, dengan bukti penjualan dan kesiapan membina tim sebagai bahan keputusan. Admin menetapkan tanggal efektif dan penugasan kepala cabang. Aturan undangan hanya dipakai untuk penilaian peran.

## 3. Pesanan, katalog, dan inventori

| Tahap | Alur versi pertama |
|---|---|
| Pilih produk | Agen atau leader melihat foto, harga nasional, dan ketersediaan. Pilih jenis pesanan, masukkan jumlah, data konsumen yang diperlukan, dan alamat kirim. Tampilkan rincian ongkir, diskon, dan total sebelum konfirmasi. |
| Pesan dan bayar | Sistem membuat nomor pesanan dan menahan stok. Usulan awal memakai transfer ke rekening perusahaan. Finance mencocokkan jumlah dan referensi mutasi. Bukti unggahan masuk antrean pemeriksaan. Pesanan kedaluwarsa atau batal melepas stok yang ditahan. |
| Kirim dan terima | Pusat menyiapkan pesanan yang pembayarannya terverifikasi. Gudang mencatat barang keluar dan resi. Penerimaan dicatat dengan bukti penerima atau status kurir yang bisa ditelusuri. Pengiriman gagal masuk antrean pengecualian. |
| Batalkan atau retur | Sebelum kirim, lepaskan stok dan proses refund jika dana masuk. Setelah kirim, catat retur per produk dan kuantitas. Gudang memeriksa kondisi sebelum menambah stok layak jual. Finance mencocokkan refund dan sistem memperbarui komisi terkait. |

### Data produk dan stok di pusat

Harga nasional. Satu harga aktif per SKU dengan tanggal berlaku. Simpan harga, diskon, pajak jika relevan, dan ongkir pada pesanan terkonfirmasi. Perubahan katalog berlaku pada konfirmasi baru. Jika harga berubah saat barang masih di keranjang, minta pengguna meninjau total baru.

Pergerakan stok. Mulai dari satu gudang pusat sebagai asumsi. Tampilkan stok fisik, stok tertahan, stok tersedia, dan stok rusak atau karantina. Catat setiap penerimaan, pengiriman, retur, dan penyesuaian dengan alasan serta referensi dokumen. Pemesanan serentak tidak boleh menghasilkan stok negatif.

Jenis transaksi. Bedakan penjualan ke konsumen, paket awal mitra, dan pengambilan stok atau pembelian internal. Satu penjualan konsumen memiliki satu referensi dan satu penjual tercatat. Jika agen sudah memegang stok, alur penjualan ulang perlu memeriksa bukti penjualan tanpa menarik stok gudang pusat untuk kedua kalinya.

Pada versi pertama, jalur komisi memakai pesanan yang diterima dan diproses pusat atas nama konsumen. Klien perlu menentukan apakah transaksi offline, konsinyasi, dan penjualan dari stok agen sudah menjadi kebutuhan harian. Jawabannya menentukan data dan integrasi yang perlu masuk versi pertama.

## 4. Aturan dan simulasi komisi

| Penerima | Kapan komisi muncul |
|---|---|
| Agen atau leader penjual | Menerima komisi atas penjualan sendiri yang memenuhi syarat. Admin bisa menetapkan tarif penjualan agen dan leader secara terpisah. |
| Pengundang langsung | Satu pengundang langsung yang aktif menerima komisi referral jika pelanggan dilayani oleh agen yang diundangnya. Tarif mengikuti peran pengundang, agen atau leader. Usulan awal hanya mencakup penjualan oleh agen yang dirujuk. |
| Kepala cabang | Komisi jaringan muncul jika penjual berperan sebagai agen, pengundangnya adalah leader aktif, dan leader tersebut ditugaskan kepada kepala cabang itu. Penjualan pribadi leader tidak memicu komisi kepala cabang pada aturan usulan. |

Semua tarif berlaku nasional per jenis komisi dan peran. Atur tarif di Pusat → Komisi → Aturan. Sebelum berlaku, tampilkan simulasi, total persentase, dan tanggal efektif. Finance dan pemilik program memeriksa batas biaya, margin, serta ketentuan yang berlaku sebelum aturan diterbitkan.

Saat pesanan konsumen pertama kali dikonfirmasi, simpan versi tarif, peran, pengundang, dan kepala cabang yang berlaku. Usulan dasar komisi adalah harga produk setelah diskon dan retur, di luar ongkir dan pajak, dihitung per baris pesanan dan dibulatkan ke rupiah per penerima. Satu penerima hanya mendapat satu komisi untuk jenis dan baris yang sama. Jika terjadi retur parsial, hitung ulang hak atas sisa transaksi lalu catat selisih terhadap nilai sebelumnya.

Agen independen yang menjual menerima komisi penjualan sendiri. Bila ia mengundang agen lain, ia dapat menerima komisi referral langsung dari penjualan agen tersebut. Bila agen B mengundang agen A, leader yang dahulu mengundang B tidak memperoleh komisi dari penjualan A pada usulan versi pertama. Komisi kepala cabang juga belum muncul pada jalur itu.

### Simulasi yang bisa diuji

Agen A menjual produk dengan dasar komisi Rp200.000. Leader B adalah pengundang A, dan Leader B ditugaskan ke Kepala Cabang C. Dengan tarif ilustrasi 5%, 2%, dan 1%, A mendapat Rp10.000, B Rp4.000, dan C Rp2.000. Total Rp16.000.

Jika Rp50.000 dari dasar transaksi dikembalikan setelah komisi dicairkan, sistem membuat koreksi tercatat sebesar Rp2.500 untuk A, Rp1.000 untuk B, dan Rp500 untuk C. Gunakan aturan transaksi asal. Bagian yang tersisa tetap sah sesuai statusnya.

Usulan siklus Senin–Minggu WIB. Sistem memasukkan komisi pada minggu saat seluruh syarat terpenuhi. Finance memeriksa draf setelah tutup minggu dan menjalankan pembayaran sesuai jadwal yang disepakati. Komisi yang masih tertahan tetap berstatus menunggu hingga syaratnya terpenuhi. Jadwal transfer dan ambang pencairan perlu keputusan klien.

## 5. Meja kerja keuangan pusat

Finance menelusuri setiap angka dari pesanan ke mutasi bank, dan dari komisi ke transfer mitra.

| Menu | Apa yang dikerjakan petugas |
|---|---|
| Ringkasan | Lihat antrean pembayaran belum cocok, refund tertunda, komisi siap cair, transfer gagal, dan saldo kewajiban komisi. Klik angka untuk membuka daftar pembentuknya. |
| Pembayaran masuk | Impor mutasi bank atau input referensi transaksi. Cocokkan dengan nomor pesanan dan nominal. Dana kurang, lebih, dobel, atau tanpa pesanan masuk antrean selisih. Satu mutasi hanya dapat dialokasikan sampai sejumlah nilainya. |
| Komisi mingguan | Buka draf periode, tinjau rincian per mitra dan per pesanan, periksa retur atau sengketa. Tampilkan komisi bruto, koreksi, potongan yang telah divalidasi, dan nilai bersih. Finance menyiapkan. Petugas kedua menyetujui dan mengunci daftar. |
| Transfer dan refund | Untuk tahap awal, transfer melalui kanal bank, lalu cocokkan hasil per penerima dan referensi. Satu daftar dapat berisi transfer berhasil, tertunda, dan gagal. Ulangi hanya item gagal yang statusnya telah dipastikan. Tahan pembayaran jika rekening belum valid. Setiap item dikunci untuk satu daftar pencairan aktif. Perubahan rekening perlu verifikasi ulang dan baru bisa dipakai setelah disetujui. |
| Jurnal dan laporan | Tautkan transaksi asal ke jurnal dan buku pembantu. Tampilkan penjualan bersih, HPP, margin setelah komisi, persediaan, utang komisi, refund, dan kas atau bank. Ekspor rincian dan jurnal ke sistem akuntansi perusahaan. |

Usulan pemetaan jurnal untuk ditinjau finance: uang muka masuk ke Bank dan Uang Muka Pelanggan. Saat penjualan diakui, pindahkan uang muka ke Penjualan dan catat HPP serta Persediaan. Saat komisi menjadi kewajiban, catat Beban Komisi dan Utang Komisi. Transfer yang cocok mengurangi utang dan bank. Catat potongan pajak pada akun terpisah bila berlaku.

Pisahkan jurnal paket, penjualan, retur, dan penyesuaian stok. Setiap jurnal seimbang dan punya referensi unik. Koreksi atas periode terkunci dibuat sebagai entri pembalik atau penyesuaian pada periode terbuka, merujuk catatan asal. Finance merekonsiliasi bank, persediaan, dan utang komisi sebelum penutupan bulanan. Catat saldo awal dan daftar akun sebelum operasional berjalan. Cocokkan total buku pembantu dengan buku besar.

Mitra dapat mengajukan keberatan dari rincian komisi. Finance menahan item yang dipersengketakan, mencatat alasan dan bukti, serta menyampaikan hasilnya. Jika komisi sudah dibayar, finance meninjau pengimbangan pada periode berikutnya atau penyelesaian saldo bila mitra keluar.

Petakan akun, status hubungan mitra, pajak, rekening, dan aturan pengakuan transaksi bersama tim finance klien sebelum pencairan nyata. PMK 168/2023, Pasal 3

## 6. Pengalaman desktop dan smartphone

| Pengguna | Smartphone | Desktop |
|---|---|---|
| Agen | Navigasi bawah berisi Katalog, Pesanan, Komisi, dan Akun. Keranjang dan tombol Lanjut tetap mudah dijangkau. Undangan ada di Akun. Komisi memakai kartu dan rincian per transaksi. | Katalog beberapa kolom, pencarian, dan riwayat pesanan atau komisi yang bisa difilter. |
| Leader | Alur jual sama dengan agen. Tambahkan Tim dan akses undangan. Tampilkan agen yang perlu ditindaklanjuti. | Ringkasan tim dan performa per agen, dengan rincian periode serta transaksi yang diizinkan. |
| Kepala cabang | Buka ringkasan, pilih leader, lalu lihat daftar agennya. Gunakan kartu pendek per level. | Bandingkan leader dalam jaringan yang ditugaskan, dengan filter periode dan rincian agen yang diizinkan. |
| Pusat dan finance | Tata letak kartu untuk memantau, mencari pesanan, memeriksa antrean, dan membuka detail. Semua tindakan penting tersedia dengan layar konfirmasi yang mudah dibaca. | Sidebar, pencarian, filter, tabel, dan panel detail. Beranda Pusat membuka Wilayah → Cabang → Kepala Cabang → Leader → Agen. Sediakan daftar Mitra Independen dan akses ke pengecualian. |

Gunakan satu sistem dengan susunan layar smartphone dan desktop yang dirancang khusus. Istilah yang terlihat oleh pengguna misalnya “Pengundang”, “Masih menunggu”, “Siap dibayar”, dan “Sudah dibayar”. Tampilkan alasan status, tindakan berikutnya, dan pesan kesalahan di dekat input. Gunakan kontras jelas, tombol nyaman disentuh, keyboard di desktop, dan indikator status dengan label teks. Pertahankan isi formulir saat koneksi terputus dan cegah pengiriman ulang membuat pesanan ganda.

Dashboard memakai filter periode dan definisi yang sama untuk penjualan bersih, pesanan selesai, retur, mitra aktif, serta komisi siap dan terbayar. Cabang bisa dibuka hingga detail sesuai hak akses. Filter wilayah, pencarian, tautan langsung, dan ekspor mengikuti batas akses yang sama. Info rekening, identitas pribadi, serta komisi pribadi ditampilkan hanya kepada pemilik data atau petugas berizin sesuai tugas. Detail profil mitra menunjukkan hubungan pengundang langsung. Pusat dapat membuka cabang referral antaragen dari profil tersebut.

### Uji kemudahan penggunaan (PEOU)

Uji dengan agen dan admin yang jarang memakai aplikasi sejenis. Minta mereka memesan barang, mencari alasan komisi masih menunggu, menghubungkan calon agen, dan menyelesaikan daftar pencairan. Uji di HP dan desktop, termasuk layar HP 360 piksel. Target awal: minimal 4 dari 5 peserta per alur menyelesaikan tugas tanpa arahan, formulir tetap terbaca, dan aksi utama tidak perlu gulir horizontal.

## 7. Keputusan rapat dan syarat versi pertama

| Topik | Yang perlu dikonfirmasi | Dampak ke sistem |
|---|---|---|
| Penjualan | Siapa penjual resmi dan pembayar? Barang dikirim ke konsumen atau ke agen? Apakah ada pesanan offline dan siapa yang memverifikasi buktinya? | Jenis pesanan, stok, tagihan, dan pemicu komisi. |
| Paket awal | Wajib atau opsional? Apa isi, harga, serta ketentuan pembatalan? Apakah legal sudah meninjau skema dan izin penjualan? | Syarat aktivasi, pengembalian dana, dan alur pendaftaran. |
| Jaringan dan promosi | Agen undangan agen boleh berada di bawah leader lain? Apa cakupan kepala cabang untuk jalur tidak langsung? Bagaimana bila leader keluar, pindah, atau menaungi cabang lain? | Penugasan, akses data, tarif, dan riwayat tim. |
| Penerima komisi | Apakah komisi atas penjualan leader memicu komisi untuk pengundangnya? Apakah kepala cabang merupakan mitra atau karyawan? Apa batas total dan dasar hitungnya? | Pemetaan penerima, margin, dan pajak. |
| Pencairan dan koreksi | Kapan tutup, bayar, dan tahan komisi? Berapa masa retur dan batas minimal pencairan? Bagaimana menangani saldo negatif dan rekening berubah? | Validasi, rekening tujuan, koreksi, dan rekonsiliasi. |
| Pembukuan | Apa sistem akuntansi saat ini? Siapa pembuat dan penyetuju? Apa akun, pajak, metode HPP, dan bentuk laporan yang digunakan? | Pemetaan jurnal, impor saldo awal, dan ekspor. |

### Kriteria penerimaan

Transaksi sampai pencairan. Uji satu pesanan konsumen hingga resi, penerimaan, komisi, dan transfer. Tambahkan retur parsial setelah pencairan. Tunjukkan bahwa perhitungan, stok, jurnal, dan mutasi bisa ditelusuri.

Jaringan dan perubahan aturan. Uji agen independen, referral oleh agen dan leader, dua leader satu wilayah, kepala cabang berbeda, promosi, dan perpindahan. Transaksi lama memakai aturan asal. Pengguna di luar jaringan ditolak pada detail dan ekspor.

Pengecualian. Uji klaim pengundang ganda, perebutan stok terakhir, konfirmasi pembayaran berulang, transfer gagal sebagian, refund, dan penutupan periode. Pastikan setiap perubahan sensitif mencatat petugas, waktu, alasan, serta nilai sebelum dan sesudah.

Urutan pengerjaan yang diusulkan adalah validasi aturan dan contoh transaksi, prototipe HP dan desktop, pembangunan pesanan hingga pencairan, lalu uji satu siklus penuh dengan pusat dan satu cabang. Integrasi transfer otomatis atau akuntansi penuh diprioritaskan setelah alur inti tervalidasi.

## 8. Keputusan technology stack

Disepakati 19 Desember 2026 sebagai baseline pengembangan ARA. Sistem menggunakan Full-Stack TypeScript; PHP dan Laravel tidak digunakan.

Backend dan API. Node.js 24 LTS, TypeScript strict mode, NestJS dengan Express, REST API dan dokumentasi Swagger/OpenAPI. Business logic berada di backend.

Frontend. React, Vite, React Router, Tailwind CSS, shadcn/ui, TanStack Query dan TanStack Table, React Hook Form, Zod, Recharts. Zustand hanya jika diperlukan.

Database dan dokumen. MySQL/MariaDB (InnoDB), Prisma ORM, migrations, PDFKit untuk invoice, dan ExcelJS untuk impor serta ekspor data.

Arsitektur. Modular Monolith dalam satu monorepo (pnpm Workspaces); React dikompilasi sebagai aset statis yang dilayani NestJS. Target satu deployment, satu domain, satu database.

Keamanan dan konsistensi data. Server-side session, HttpOnly Cookie, proteksi CSRF, NestJS Guards, RBAC dan data scoping, validasi runtime, transaksi database, idempotency, audit log, serta riwayat komisi yang tidak dihapus setelah pencairan.

Pengujian dan pengelolaan kode. Jest, Playwright, k6, Git dan GitHub; pisahkan development, staging, dan production. Versi dependensi dan performa diverifikasi saat project setup.

Hosting dan pekerjaan berkala. Hostinger Web Hosting Unlimited/Business sebagai kandidat awal; Cron dan NestJS services untuk tugas yang selesai dalam satu eksekusi. VPS dipertimbangkan jika kapasitas terukur, WebSocket, atau worker permanen diperlukan.

Integrasi lanjutan. Siapkan REST API dan webhook untuk WhatsApp; metode dan biaya integrasi ditentukan kemudian. Redis, microservices, Kubernetes, dan GraphQL tidak digunakan pada fase awal.

## 9. Migrasi ke VS Code

### Ruang kerja ARA

Buka root proyek yang berisi AGENTS.md di VS Code. Jalankan instruksi `.agents/PROMPT-SETUP.md` melalui agen yang dapat membaca dan menulis file lokal. `.agents/PRD.md` menjadi dokumen kerja. Salinan Word di `docs` merekam kondisi saat migrasi pada 19 Desember 2026.

### Skill khusus proyek ARA

Gunakan engineering-workflows hanya dari .agents/skills/engineering-workflows/ di dalam proyek ARA. Jangan memasang, menyalin, menautkan atau mendaftarkan skill secara global maupun di profil pengguna. Jika agen tidak mendeteksi skill lokal, baca SKILL.md langsung dari folder tersebut setiap sesi. Verifikasi 26 workflow dan catat metode akses.

### Batas penggunaan prototipe

docs/referensi/Prototipe-V1.html hanya sebagai contoh tampilan dan alur. Jangan gunakan HTML tersebut secara langsung dalam development. Jangan menyalin kode, mengimpor, membungkus, atau menyertakannya dalam build. Bangun komponen React dan logika NestJS dari spesifikasi ini serta docs/desain.md.

### Peran dan izin

Lima peran bisnis adalah Admin Pusat, Kepala Cabang, Leader, Agen dan Suplier. Finance dan Gudang pada demo mewakili izin tugas di Admin Pusat. Konfirmasi izin Suplier sebelum implementasi. Agen independen dan referral memiliki fitur yang sama. Penjualan agen independen hanya menghasilkan komisi untuk penjualnya jika memenuhi syarat.

### Kelanjutan pekerjaan

Baca `.agents/second-brain/progress/SEKARANG.md` sebelum mulai. Catat progres setiap tugas, hasil uji, kendala dan langkah berikutnya. Perbarui core saat keputusan berubah dan self-learning saat ada pelajaran yang bisa dibuktikan. Setup pertama hanya mencakup fondasi teknis lokal tanpa halaman aplikasi. Otomatisasi WhatsApp masih menunggu keputusan.
