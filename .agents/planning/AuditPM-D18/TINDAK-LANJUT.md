# Tindak lanjut audit PM D18 · D19

30 Desember 2026 · [Audit sebelum perubahan](AUDIT.md) · [Bukti sebelum dan sesudah](file:///D:/SaharaSystem-Private/PM-D18-Fix-20261230/bukti/index.html)

Buka `D:\SaharaSystem-Private\PM-D18-Fix-20261230\bukti\index.html` melalui Explorer bila editor memblokir tautan lokal. Semua bukti memakai data sintetis. Jalankan `pnpm.cmd --filter @ara/web dev` dari root dan gunakan tab baru dengan sesi demo bersih. Pilih **Ganti peran** di tab yang sama untuk mengikuti transaksi.

## Hasil per alur

| ID | Tindakan dan hasil pada simulasi | Lokasi di apps/web/src |
| --- | --- | --- |
| PM01 | Batal setelah unggah bukti tetap di Verifikasi. Stok tertahan. Penjual memilih hasil cek bank. Dana masuk membuat kewajiban refund sebesar dana aktual. Dana terlambat dicatat di detail Batal dengan penyelesaian tersendiri. | domain.ts, shop.tsx, office.tsx |
| PM02 | Pengiriman menyimpan kurir, resi, waktu dan bukti. Setelah laporan gagal, penjual bisa mengirim ulang paket yang masih dibawa kurir tanpa potongan kedua, atau menerima kembali barang per produk dan referensi. Barang karantina terpisah. Seluruh barang kembali memicu refund. Pengambilan mencatat waktu siap dan akun penerima saat konfirmasi. | domain.ts, shop.tsx |
| PM03 | Jumlah ditolak tetap terlihat. Kasir dapat mengoreksi atau menggunakan jumlah yang terakhir sah. Bayar dan Tahan terkunci sampai isian sah. Ketukan setelah 80 tetap di keranjang, setelah 4 membuka tagihan Rp800.000. | pos.tsx, domain.ts |
| PM04–05 | Alamat tetap ada setelah ganti metode penerimaan. Isian pengiriman nonaktif ketika mengambil sendiri. Promo diperiksa ulang setelah refresh. HEMAT10 tetap memberi total Rp195.000. Persetujuan harus diulang. | shop.tsx, ui.tsx, domain.ts |
| PM06 | Panel ongkir menampilkan pengusul, alasan, nilai awal, selisih dan total usulan. Harga usulan dipakai di tampilan selama status konfirmasi. Penerbitan invoice menunggu keputusan pembeli. | shop.tsx, domain.ts |
| PM07 | Daftar, ringkasan dan Excel Pusat memakai transaksi milik Pusat. Penjualan cabang Rp170.000 tidak ikut dijumlahkan di rincian Pusat. Kedua angka Rp640.000. Tren jaringan diberi penjelasan terpisah. | office.tsx, finance.ts, domain.ts |
| PM08 | Escape atau silang menyembunyikan pemberitahuan tanpa mengirim tanda baca. Buka pesan atau Mengerti mencatat pembacaan. | main.tsx, domain.ts |
| PM09 | Kesalahan format nomor dan kode pos terkait secara aksesibel ke kolom. Fokus berpindah ke isian salah pertama. | shop.tsx, ui.tsx |
| PM10 | Merek ringkas pada lebar sempit, petunjuk geser di tepi tab, tab terpilih dijaga dalam area terlihat. | main.tsx, ui.tsx, styles.css |

## Batas keputusan

- T08 belum final. Simulasi menggunakan waktu pembayaran untuk kas, penyerahan untuk produk dan HPP, waktu koreksi untuk retur dan waktu pembayaran refund untuk kas keluar. Dalam uji Desember–Januari, kas Rp215.000 tercatat Desember, produk Rp200.000 Januari. Data lama tanpa waktu serah memakai tanggal penerimaan atau pembayaran sebagai cadangan.
- Bukti baca berarti tindakan membuka atau menandai pesan. Pemahaman isi dan pembacaan lampiran tidak diukur.
- Satu kasus dana terlambat per pesanan batal. Pencocokan transfer manual di sesi demo. Penerimaan kembali parsial dilanjutkan sampai seluruh paket kembali. Skenario paket hilang permanen dan sengketa yang membutuhkan keputusan manual belum dimodelkan.
- Belum ada uji pengguna, pembaca layar, HP fisik atau pengukuran ulang paritas piksel. Tidak ada perubahan pada API, database, Sites atau integrasi eksternal.

## Verifikasi

- `pnpm.cmd test:web` lulus 47/47. Dua tes awal PM01 dan PM02 gagal sebelum perubahan. Tes tambahan mencakup dana parsial, karantina, perlindungan kasir, tanggal koreksi dan pemilik laporan di `apps/web/test/flows.test.mjs`.
- `pnpm.cmd lint`, `pnpm.cmd --filter @ara/web typecheck`, `pnpm.cmd exec tsc -p tsconfig.tools.json`, `pnpm.cmd --filter @ara/web build` dan `pnpm.cmd check:build` lulus. Vite memperingatkan ukuran sebagian bundle melebihi 500 kB.
- Regresi awal 86/92. Label berulang di laporan dan resi diperbaiki. Tes kasir menunggu tampilan siap dan judul struk bernomor. Tes pengiriman mengisi kurir dan bukti serah. Tidak ada tes yang dinonaktifkan.
- Build baru dengan `$env:WEB_BUILD='1'` dan `pnpm.cmd exec playwright test --workers=2` lulus 110/110 dalam 3,6 menit. Sebanyak 92 regresi di `tests/portal.spec.ts` dan 18 kasus di `tests/pm.spec.ts`, termasuk pembacaan ulang Excel. Pengujian memakai Chromium desktop dan emulasi HP serta pemeriksaan galat halaman dan permintaan ke API atau asal eksternal.
- 48 kombinasi empat halaman Admin pada dua tema dan lebar 320, 360, 390, 899, 900 dan 1440 px tanpa luapan horizontal dokumen. Mode HP juga dicoba untuk jumlah POS. Skrip awal mencoba menekan Bayar nonaktif dan mencapai batas waktu. Uji lanjut menggunakan ketukan koordinat di Chromium untuk 80 dan 4. Galeri diperiksa pada 320, 390 dan 1440 px.
- Salinan kondisi awal, log dan bukti berada di `D:\SaharaSystem-Private\PM-D18-Fix-20261230`. Lihat `suite.log`, `unit47.log`, `bukti/responsive.json`, `bukti/period.json` dan `bukti/laporan2.xlsx`. Untuk pemulihan, bandingkan per file dengan direktori awal di lokasi itu dan gabungkan hanya perubahan terkait. Jangan menimpa perubahan lokal lain.
