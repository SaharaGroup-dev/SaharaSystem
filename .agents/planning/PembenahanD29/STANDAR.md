# Standar dan buktinya

Keadaan per 1 Januari 2027, setelah [audit D34](../AuditD34/STATUS.md). Menggantikan versi D29 yang menggambarkan web simulasi.

Sertifikat ISO 9001, 14001, dan 27001 diberikan lembaga audit kepada perusahaan, bukan kepada kode ([ISO](https://www.iso.org/management-system-standards.html)). Dokumen ini berisi kontrol dan bukti yang bisa ditunjukkan sistem. Isinya bukan pernyataan lulus.

**Ada**: diuji otomatis dan lulus di lokal. **Sebagian**: ada batas yang ditulis di baris itu. **Terbuka**: belum bisa dibuktikan. **Perusahaan**: di luar sistem.

## ISO/IEC 25010:2023

| Karakteristik | Bukti | Status |
|---|---|---|
| Kesesuaian fungsi | Empat siklus bisnis di bawah, diuji di aturan, server, dan browser | Ada |
| Efisiensi kinerja | [Uji beban](../../../tests/beban.mjs) 20 pembeli dan 1.000 pesanan: baca p95 204 ms, simpan p95 761 ms. Target PRD 1 dan 2 detik. [Kelancaran layar](../../../tests/audit/kecepatan.mjs) ada di [status D34](../AuditD34/STATUS.md#kecepatan) | Sebagian: Aktivitas dan Pesanan tersendat sekali saat dibuka di HP lambat |
| Kompatibilitas | Chromium ukuran desktop dan HP | Sebagian: Safari, Firefox, dan HP fisik belum |
| Kemampuan interaksi | [Pemeriksa halaman](../../../tests/audit/halaman.mjs) dan [pemeriksa tombol](../../../tests/audit/tombol.mjs). Hasil di [status D34](../AuditD34/STATUS.md#hasil-akhir) | Sebagian: belum diuji dengan pengguna nyata |
| Keandalan | Jawaban server yang hilang, sesi habis, server lambat, dua tab, dan nota offline diuji di [d34.spec.ts](../../../tests/d34.spec.ts). Cadangan dan pemulihan diuji di lokal | Ada |
| Keamanan | Bagian ISO/IEC 27001 di bawah | Ada |
| Kemudahan pemeliharaan | Lint, tipe, uji, dan build dijalankan [CI](../../../.github/workflows/periksa.yml) | Ada. CI belum pernah berjalan karena cabang belum dikirim |
| Fleksibilitas | Menu, hak halaman, dan judul semua peran berasal dari [navigation.ts](../../../packages/core/src/navigation.ts) | Ada |
| Keselamatan | Risiko utama adalah salah uang dan stok. Dicegah dengan konfirmasi, alasan wajib, jurnal seimbang, dan jejak audit | Ada |

## Siklus bisnis (APQC)

| Siklus | Alur dan kejadian di luar rencana yang diuji | Jurnal dan stok |
|---|---|---|
| Pesanan sampai uang (O2C) | Keranjang, checkout, tarif manual, transfer, QRIS, kirim, terima, POS. Kurang dan lebih bayar, batal, 72 jam, gagal antar, retur sebagian, refund, void, tukar barang | Seimbang di setiap kejadian |
| Beli sampai bayar (P2P) | Penawaran, PO banyak produk, terima sebagian, tagihan, bayar. Barang rusak, revisi, tutup sisa, tagihan salah | Uang muka, angkut, dan refund seimbang |
| Persediaan | Masuk, keluar, hitung stok satu sesi, karantina. Dua pembeli atau dua server berebut barang terakhir | Stok tidak pernah kurang dari yang dipesan |
| Catat sampai laporan (R2R) | Biaya, jurnal, neraca saldo, tutup bulan, ekspor. Biaya salah dibatalkan dengan jurnal pembalik | Bulan yang ditutup tidak berubah |

Bukti: uji di [packages/core/test](../../../packages/core/test) dan [apps/api/test](../../../apps/api/test), serta 36.000 [langkah acak](../../../packages/core/test/acak.test.mjs) tanpa pelanggaran saldo, stok, atau hak akses. Jurnal otomatis berlaku untuk Admin Pusat dan Kepala Cabang. Leader dan Agen mengikuti PRD, tanpa jurnal.

**Kontrol internal:** hak akses per peran diperiksa server. Persetujuan bertingkat tidak dipakai. Pemilik memutuskan satu orang boleh memproses, asalkan beralasan dan tercatat.

## WCAG 2.2 AA

Diperiksa dengan skrip proyek pada semua halaman tujuh peran dan tamu, HP dan desktop, terang dan gelap. Bukan pernyataan sesuai WCAG, karena itu membutuhkan penilaian manusia.

| Kriteria | Hasil | Status |
|---|---|---|
| 1.1.1 Teks alternatif, 4.1.2 nama kontrol, 1.3.1 urutan judul | Tidak ada temuan | Ada |
| 1.4.3 Kontras teks 4,5:1 | Tidak ada temuan | Sebagian: teks di atas foto dinilai dengan mata |
| 1.4.10 Tanpa gulir menyamping | Tidak ada temuan. D34 menemukan halaman HP melebar setengah detik saat berpindah, sudah diperbaiki dan diuji | Ada |
| 1.4.11 Kontras garis isian 3:1 | Lulus | Ada |
| 2.1.1 Papan ketik, 2.4.7 dan 2.4.11 fokus | Login, POS tunai, dan checkout selesai tanpa tetikus | Sebagian: halaman lain belum dijalani penuh |
| 2.3.3 Gerak dikurangi | Preferensi perangkat dihormati di web kerja dan web utama | Ada |
| 2.5.8 Ukuran sentuh | Paling kecil 44 px, melebihi syarat 24 px | Ada |
| 3.3.1 dan 3.3.3 Galat isian | Galat tepat di bawah isiannya, isian tidak hilang | Ada |
| 3.3.7 dan 3.3.8 Isi ulang dan masuk | Alamat tersimpan. Pengelola sandi dan tempel diizinkan | Ada |
| Pembaca layar | | Terbuka |

## ISO/IEC 27001, OWASP, dan NIST

| Kontrol | Bukti | Status |
|---|---|---|
| Hak akses di server | 82 perintah dicoba tujuh peran di [akses.test.mjs](../../../packages/core/test/akses.test.mjs). Yang ditolak tidak mengubah data | Ada |
| Data dibatasi per akun | Pesanan, rekening, email, alamat, dan harga tingkat lain tidak dikirim. Berkas hanya untuk pihak terkait | Ada |
| Kata sandi | Argon2id dan minimal 15 karakter ([NIST](https://pages.nist.gov/800-63-4/sp800-63b.html)). Tautan pemulihan sekali pakai, 30 menit | Ada |
| Pesan masuk dan daftar seragam ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)) | Layar tidak membocorkan akun yang ada | Ada |
| Batas percobaan | Dihitung di database, jadi sama di semua server | Ada |
| Permintaan dari situs lain, CSP, HSTS | Ditolak, dan header terpasang di server serta Vercel | Ada di lokal |
| Jejak audit | Pelaku, waktu, objek, nilai lama dan baru, alasan. Perubahan di luar sistem ketahuan | Ada |
| Data rahasia | Nomor rekening dan isi email disegel | Ada |
| Celah pustaka | `pnpm audit --prod`, hasil di [status D34](../AuditD34/STATUS.md#hasil-akhir) | Ada |
| Cadangan | Terenkripsi. Pemulihan diuji di lokal | Sebagian: jadwal dan latihan di produksi belum |
| Faktor kedua untuk Admin | Tidak ada. **Risiko diterima pemilik, 31 Desember 2026.** Sandi Admin yang bocor membuka semua data dan pengaturan | Risiko diterima |
| Pemantauan, tanggap insiden, uji keamanan independen | | Perusahaan |

## IEEE, ISO 9001, ISO 14001, dan SOP

| Standar | Yang disediakan sistem | Tugas perusahaan |
|---|---|---|
| IEEE 29148 dan 29119 | Temuan bernomor yang tertaut ke perbaikan dan ujinya | |
| ISO 9001 | [Catatan keputusan](../../second-brain/core/keputusan.md), penanganan retur, data evaluasi supplier, ekspor | Sasaran mutu dan audit internal |
| ISO 14001 | Struk digital mengurangi kertas. Tidak ada fitur khusus | Seluruhnya |
| SOP | [Delapan draf SOP](../../../docs/sop/README.md) mengikuti label dan alur sekarang | Pengesahan dan pelatihan |

## Prioritas Kano

Kategori masih dugaan. [Kuesionernya](KANO.md) sudah siap, belum dijalankan.

| Kategori | Keadaan |
|---|---|
| Wajib ada | Login, lupa sandi, stok dan uang akurat, pembayaran tidak buntu, status printer dan QRIS, jejak audit. Semuanya sudah ada |
| Kinerja | Kasir cepat, pesan lagi, hitung stok satu sesi, pesan dua arah. Sudah ada |
| Usulan setelah rilis | QRIS dengan konfirmasi otomatis, faktor kedua untuk Admin, WhatsApp otomatis, cadangan otomatis dari server |
| Tidak dikerjakan | Grafik tambahan dan variasi animasi |
