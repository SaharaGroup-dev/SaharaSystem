# Audit PM SaharaSystem · D18

30 Desember 2026 · HEAD `2bc7b7d` beserta perubahan lokal. Pemeriksaan produk web mandiri.

**Rekomendasi PM — tahan penggunaan untuk transaksi riil.** Demo bisa dipakai untuk uji tugas terarah dengan data sintetis. Perbaikan yang paling penting adalah memastikan setiap bukti transfer punya penanggung jawab sampai diperiksa. Temuan kedua yang perlu ditutup adalah pengiriman yang gagal setelah stok keluar.

[Galeri lokal 42 gambar](file:///D:/SaharaSystem-Private/AuditPM-D18/index.html) · [Metode, regresi dan uji pengguna](VERIFIKASI.md) · [Keputusan D18](../../second-brain/core/keputusan.md) · [Rujukan privat](../../PRD.md)

Jika tautan lokal diblokir editor, buka `D:\SaharaSystem-Private\AuditPM-D18\index.html` dari Explorer. Nomor galeri di bawah menunjukkan bukti yang relevan. Semua nilai berasal dari simulasi.

## Peta perjalanan dan titik putus

| Persona | Tugas dan bagian yang berhasil diamati | Risiko atau batas pemeriksaan |
| --- | --- | --- |
| Admin Pusat | Notifikasi terbuka di halaman yang sama. Grafik memberi nilai berbeda saat berpindah titik dan mendukung keyboard. Pesanan Baru memakai keranjang POS yang sama. | PM01, PM02, PM03 dan laporan. Belum mengukur kelancaran animasi. |
| Kepala Cabang | Menerima pesanan Agen, mengusulkan ongkir dan menunggu persetujuan. Regresi voucher menguji kompensasi setelah penerimaan. | PM06. Pembeli perlu melihat apa yang berubah sebelum menyetujui. |
| Leader | Tim Saya menunjukkan tiga anggota langsung tanpa nominal pada contoh. Regresi menguji perubahan akses saat pindah cabang. | Belum mengikuti seluruh pengajuan calon sampai aktivasi dengan Leader. |
| Agen Terafiliasi | Katalog → restok cabang → promo → konfirmasi tarif → kembali ke tinjauan penjual. | PM06. Persetujuan sudah ada, konteksnya kurang. |
| Agen Independen | Membuka POS dan checkout dari katalog, membandingkan ambil sendiri dengan kirim. | PM04. Alamat yang diedit hilang ketika kembali. |
| Supplier | PO #1 memperlihatkan 12 dari 40 unit diterima, sisa 28 dan status bayar terpisah. Regresi menguji revisi dan refund PO. | Belum menilai pemahaman pemasok atas versi dokumen dengan pengguna riil. |
| Pelanggan | Katalog, alamat, ongkir, bukti transfer dan pembatalan. Regresi mencakup pengiriman, retur sebagian dan akses bukti refund. | PM01, PM02, PM05, PM09. Pengguna dapat tersangkut sebelum penerimaan atau harus mengisi ulang. |

## Prioritas dan kriteria penerimaan

P0 memblokir pilot transaksi karena ada risiko kewajiban dana luput. P1 perlu diselesaikan sebelum uji operasional pada alur terkait. P2 mengurangi kebingungan dan biaya pemulihan. Urutan ini memakai dampak dan kemampuan pengguna memperbaiki sendiri. Frekuensi di lapangan belum diketahui. R pada PRD adalah rekomendasi dan T adalah keputusan terbuka. Seluruh solusi di bawah merupakan usulan PM.

### PM01 · P0 · Bukti transfer keluar dari antrean saat pelanggan batal

**Cara mengulang.** Pelanggan membuka #1117, mengirim bukti Rp415.000, lalu memilih Batalkan dengan alasan. Pusat melihat Batal dan bukti, tanpa tindakan verifikasi. Nomor pesanan tidak ditemukan di Belum diperiksa, Selisih maupun Terverifikasi. Pada sesi pembanding, verifikasi dahulu #1108 senilai Rp185.000 lalu batalkan sebagai pelanggan. Pusat mendapat Menunggu refund dan Selesaikan refund.

**Dampak.** Bila transfer sudah masuk namun belum dicocokkan, dana bisa luput dari pemeriksaan. Unggahan saja tidak membuktikan pembayaran. Tidak ada uang nyata yang berpindah dalam uji ini.

**Penyebab.** `apps/web/src/shop.tsx:1026–1040` menawarkan Batalkan saat Verifikasi. `domain.ts:736–764,780–798` memutuskan refund berdasarkan penanda lunas. `office.tsx:517,543–560` memilih bukti terbuka menurut status Verifikasi. PRD §8 baris 312–313 menetapkan penanganan dana, dengan pemeriksaan sebelum batal sebagai R. Galeri 01 dan `reconcile.json`.

**Syarat selesai.** Setelah unggah, permintaan batal tetap terlihat di kedua akun. Penjual memiliki satu tugas cek mutasi, pengiriman tertahan dan stok tetap terikat selama pemeriksaan. Tanpa dana, tutup dengan alasan dan lepaskan reservasi sekali. Jika dana ada, buat satu kewajiban refund dan tampilkan buktinya ke pembeli. Bila dana datang setelah batal final, munculkan kasus rekonsiliasi terpisah tanpa membuka kembali pesanan. Ulangi dengan klik ganda, bukti pengganti, penjual yang membatalkan dan muat ulang.

### PM02 · P1 · Pengiriman gagal tidak punya jalur penyelesaian

Pada #1108, Pusat memverifikasi transfer lalu mengirim dengan resi saja. Di status Dikirim, pelanggan hanya memiliki Terima barang sebagai langkah pemenuhan. Penjual tidak memiliki tindakan penanganan gagal antar di detail. Meminta pembeli mengaku menerima agar bisa retur akan memalsukan status penerimaan.

**Syarat selesai.** Rekam waktu serah, kurir atau pengambil, resi bila dikirim dan bukti serah. Sediakan pelaporan masalah dari detail, penanggung jawab, status penyelidikan dan langkah kirim ulang atau terima kembali. Uji gagal antar, barang kembali sebagian dan percobaan ganda. Stok baru pulih sebanyak penerimaan fisik yang tercatat. Jangan menerbitkan hak dari penerimaan fiktif.

Galeri 02 · PRD §8 baris 301 · `shop.tsx:831,884–896` · `domain.ts:609–621,765–779`.

### PM03 · P1 · POS mengembalikan jumlah lama saat input ditolak

Masukkan satu Paket Daily Care, stok 45. Isi 80 lalu tekan Tab. Input berubah menjadi 1, pesan meminta jumlah dikurangi, Bayar tetap aktif. Kasir dapat memilih Uang pas, mengonfirmasi dan menyimpan struk satu unit Rp200.000. Stok berlebih tidak terjual. Dalam pengujian sentuh, ketukan pertama langsung setelah mengetik 80 tetap di keranjang. Input sah 4 lalu ketuk Bayar menghasilkan Rp800.000.

**Syarat selesai.** Tampilkan jumlah yang ditolak dan sisa stok pada baris yang sama. Blokir pembayaran sampai kasir memperbaiki atau memilih kembali ke jumlah terakhir yang sah. Saat koreksi ke 4, baris, subtotal, dialog dan struk harus konsisten. Uji Enter, Tab, sentuh langsung, pindah fokus dan lanjutkan keranjang tertahan.

Galeri 03 · `pos.tsx:93,184–195,241` · `qtypay.json` memuat struk akhir.

### PM04 · P1 · Alamat baru diganti alamat profil

Agen Independen mengisi jalan, kecamatan, kode pos dan catatan lalu beralih Kirim → Ambil sendiri → Kirim. Jalan kembali ke alamat profil, tiga masukan lain kosong. Persetujuan terhapus sesuai kebutuhan. Validasi masih mencegah pengiriman formulir yang belum lengkap, tetapi alamat profil yang terisi bisa terlewat saat mengoreksi.

**Syarat selesai.** Simpan draf per akun dan keranjang selama pengguna membandingkan metode. Pulihkan isian ketika kembali, tinjau ulang ongkir, minta persetujuan baru. Pilihan ambil sendiri tidak ikut mengirim alamat draf. Uji kembali dari detail, ganti akun, kirim sukses dan transaksi baru agar draf tidak tertukar.

Galeri 04 · `shop.tsx:467–501` merender ulang kolom dari profil.

### PM05 · P1 · Memuat ulang mengubah harga checkout

Pelanggan memilih Paket Daily Care dan HEMAT10. Total Rp195.000 termasuk ongkir. Perbaiki kode pos menjadi 57139 lalu muat ulang sebelum mengirim. Kode pos bertahan, input promo kosong meski petunjuk HEMAT10 terlihat. Potongan menjadi Rp0 dan total Rp215.000 tanpa penjelasan perubahan. Persetujuan kembali kosong sehingga pengguna harus menyetujui ulang.

**Syarat selesai.** Pulihkan kode dari draf akun, periksa syarat dan hitung ulang. Jika masih sah, pertahankan total. Jika sudah habis atau kedaluwarsa, jelaskan perubahan nominal sebelum pengguna menyetujui ulang. Jangan memulihkan persetujuan otomatis.

Galeri 05 · `shop.tsx:382,504–523` memakai state komponen untuk promo · `ui.tsx:288–314` memulihkan kontrol bernama.

### PM06 · P1 · Pembeli menyetujui ongkir tanpa melihat selisih

Agen Terafiliasi memakai MITRA10. Total awal Rp168.000. Kepala Cabang mengoreksi ongkir dari Rp15.000 ke Rp30.000 dengan alasan. Dialog Agen hanya menampilkan nomor dan total Rp183.000. Setelah menyetujui, versi naik dari v1 ke v2 dan kembali ke Tinjau pesanan. Urutan persetujuan ini perlu dipertahankan.

**Syarat selesai.** Perlakukan tarif baru sebagai usulan sampai disetujui. Di dialog, tampilkan alasan, penjual, harga awal, selisih +Rp15.000, total akhir, serta akibat menolak. Jangan paksa pembeli membuka riwayat untuk membandingkan. Uji tarif turun, naik, ditarik dan sudah berubah di sesi lain.

Galeri 06 · PRD §8 · `domain.ts:705–725` menulis tarif dan total saat pengajuan.

### PM07 · P1 · Ekspor mencampur cakupan dan periode

**Cakupan terbukti di Excel.** Pada sesi awal, rincian kolom Nilai produk diserahkan dan ringkasan Produk diserahkan sama-sama Rp640.000. Pada sesi baru, Agen Terafiliasi memesan satu produk Rp170.000 tanpa promo untuk diambil. Cabang menerbitkan invoice, memeriksa bukti dan menyiapkan pesanan. Agen menerima barang. Unduh Laporan sebagai Admin Pusat.

| Setelah transaksi | Nilai produk diserahkan |
| --- | ---: |
| Rincian Pusat | Rp640.000 |
| Rincian Cabang Solo | Rp170.000 |
| Jumlah rincian | Rp810.000 |
| Ringkasan di layar dan Excel | Rp640.000 |

`office.tsx:422–465` mengambil pesanan web lintas penjual untuk rincian, sedangkan `finance.ts:18–21` membatasi ringkasan ke pemilik akun. Akibatnya selisih baru tampak setelah cabang menyerahkan barang. Ini masalah cakupan yang tidak dijelaskan. Nilai transaksi berjenjang tidak boleh otomatis disebut omzet konsolidasi.

**Periode terbukti di fungsi simulasi.** Dengan jam virtual, pembayaran 31 Desember 2026 Rp215.000 masuk sebagai kas dan belum diserahkan. Setelah kirim 1 Januari 2027, Produk diserahkan Desember berubah dari Rp0 menjadi Rp200.000, Januari tetap Rp0. `finance.ts:3–43` memakai bulan pembayaran dan status pengiriman terkini. `domain.ts:609–621` menandai penyerahan dengan boolean. PRD FIN-01 mengusulkan pemisahan kas dan barang diserahkan. T08 masih membuka keputusan tanggal pengakuan.

**Syarat selesai.** Bedakan laporan milik Pusat dan transaksi jaringan. Setiap ringkasan harus memiliki rincian pembentuk, pemilik, kanal, periode dan dasar tanggal yang terlihat. Ekspor dan layar memakai himpunan transaksi yang sama untuk ukuran yang sama. Jika menampilkan kedua cakupan, beri subtotal masing-masing. Simpan waktu peristiwa secara terpisah. Sebelum menetapkan rumus periode, minta pemilik menyepakati perlakuan bayar dahulu, serah kemudian dan retur lintas bulan. Uji ulang batas bulan beserta HPP, ongkir dan refund.

Galeri 07 · `export.json`, `export2.json`, `laporan.xlsx`, `laporan2.xlsx` dan `period.json`. Dua berkas Excel berasal dari sesi terisolasi dengan data awal setara.

### PM08 · P2 · Arti tanda Dibaca perlu dipastikan

Pusat mengirim satu pesan dengan Tampilkan saat dibuka. Kepala Cabang melihat pop-up lalu menekan Escape tanpa memilih Buka pesan. Pengirim melihat ✓✓ Dibaca. Isi pendek memang sudah terlihat. Temuan ini tidak membuktikan penerima mengabaikan pesan.

**Syarat selesai yang diusulkan.** Sepakati apakah metrik berarti tampil, dibuka atau dikonfirmasi. Jika cukup tampil, beri label Ditampilkan. Bila butuh bukti tindakan, bedakan buka detail dan konfirmasi eksplisit. Coba pesan panjang, lampiran, tutup lewat Escape, tombol silang dan buka detail. Pertahankan komunikasi satu arah sesuai hak peran meski susunan visual menyerupai aplikasi percakapan.

Galeri 08 · PRD §13 · `main.tsx:592–597,753–761` memanggil penanda baca pada kedua cara menutup.

### PM09 · P2 · Perbaikan kode pos sulit ditemukan dengan keyboard

Isi kode pos 123 lalu pilih Buat pesanan. Formulir ditolak dengan pesan lima angka yang benar. Fokus tetap pada tombol kirim. Peringatan ada di akhir formulir, jauh dari kolom. Komponen sudah memakai `role="alert"`.

**Syarat selesai.** Hubungkan pesan dengan kolom lewat `aria-describedby`, tandai `aria-invalid`, arahkan fokus ke kesalahan pertama dan pertahankan masukan lain. Uji dua kesalahan sekaligus, keyboard virtual dan pembaca layar. Galeri 05 · `promo.json` bagian focus · `shop.tsx:426` · `ui.tsx:345–379`.

### PM10 · P2 · Kepala halaman kehilangan keterbacaan di 320 px

Pada Pesanan, Mitra, Keuangan dan Komunikasi, huruf terakhir SaharaSystem turun sendirian. Pada Mitra, grup pencarian, tema dan lonceng menambah baris. Sebagian tab di sisi kanan terlihat sepotong. Ini risiko keterlihatan tab, belum ada bukti bahwa tab gagal diakses.

**Syarat selesai.** Pakai tampilan merek ringkas yang disetujui di lebar sempit, jaga nama aksesibel, beri petunjuk geser dan pastikan tab aktif selalu tergulir ke area terlihat. Periksa ulang 320, 360 dan 390 px, teks besar, tema terang dan gelap. Jangan mengecilkan sasaran ketuk untuk mengejar satu baris. Galeri 09 dan 11.

## Urutan kerja yang disarankan

1. **Transaksi yang belum terselesaikan.** Pemilik alur pesanan dan keuangan menyepakati cabang pembatalan PM01 dan pemulihan PM02. Uji status dari kedua akun, stok, kuota dan dana pada setiap transisi.
2. **Kepastian jumlah dan tujuan.** Penanggung jawab POS dan checkout menangani PM03–PM06 serta PM09. Uji harga yang disepakati, alamat di invoice dan jumlah di struk setelah interupsi.
3. **Laporan.** Pisahkan cakupan PM07 lebih dahulu. Keputusan T08 hanya diperlukan untuk menetapkan aturan periode. Pertahankan kedua berkas pembanding sebagai skenario uji sintetis.
4. **Pemahaman antarmuka.** Validasi PM08 dan PM10 dengan pengguna. Jadikan usulan kriteria di atas tes otomatis bila aturannya sudah diputuskan.

Prioritas ini merupakan hasil audit. Belum ada perubahan aplikasi atau keputusan bisnis baru.

## Pembaruan setelah audit

Catatan di atas menunjukkan kondisi sebelum perbaikan. Lihat [implementasi, pengujian dan batas keputusan D19](TINDAK-LANJUT.md).
