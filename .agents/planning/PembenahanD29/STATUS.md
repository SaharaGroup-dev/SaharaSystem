# D29 · Pembenahan semua role

Disetujui pemilik pada 31 Desember 2026. Lingkup: tampilan, alur dan aturan bisnis di web simulasi. Backend dikerjakan sesudahnya, jadi hasil D29 belum bisa dipakai untuk transaksi nyata.

## Kemajuan

| Tahap | Isi | Status |
|---|---|---|
| 0 | Catatan, [audit](AUDIT.md), [standar](STANDAR.md), [Kano](KANO.md), [syarat produksi](SIAP-PRODUKSI.md) | Selesai |
| 1 | Kerangka bersama semua role | Kode selesai, diuji |
| 2 | Login dan akun | Kode selesai, diuji |
| 3 | Pola "Siap dipakai" | Kode selesai, diuji |
| 4 | POS | Kode selesai, diuji |
| 5 | Belanja stok, checkout, pesanan | Kode selesai, diuji |
| 6 | Produk, inventori, paket | Kode selesai, diuji |
| 7 | Supplier dan pembelian | Kode selesai, diuji |
| 8 | Keuangan, jurnal, jejak audit | Kode selesai, diuji |
| 9 | Komunikasi dua arah | Kode selesai, diuji |
| 10 | Perapian, [pengukuran ulang](AUDIT.md), [standar](STANDAR.md), [draf SOP](../../../docs/sop/README.md) | Kode selesai, diuji. SOP menunggu pengesahan |

Uji akhir pada 31 Desember 2026: lint dan tipe web lulus, 122 uji unit lulus, build berhasil, E2E 213 lulus, 0 gagal, 1 dilewati. Yang dilewati adalah uji sorotan sidebar di HP, karena sidebar hanya ada di desktop. Pengukuran ulang tercatat di [audit](AUDIT.md#hasil-pengukuran-ulang).

Uji awal sebelum kode berubah: lint dan tipe web lulus, 53 uji unit lulus, build berhasil, E2E 164 lulus dan 2 gagal. Dua kegagalan itu berasal dari `tests/menu-admin.spec.ts:6` di desktop dan HP, karena grup "Peran mitra" tidak ditemukan. Keduanya sudah ada sebelum D29.

## Uji lama yang disesuaikan

Tidak ada uji lama yang dihapus. Yang berubah hanya cara menjalankan alurnya, karena tampilannya berubah.

| Berkas | Penyesuaian | Sebab |
|---|---|---|
| `portal`, `pm`, `menu-admin`, `operations` | Tema dan Ganti peran dibuka lewat menu profil di HP | Tahap 1, satu kepala halaman |
| `portal` | Login lewat satu form, sandi dari tautan email simulasi | Tahap 2 |
| `operations`, `d28`, `pm` PM03, `portal` | Metode bayar berupa tombol radio, tombol selesai menyebut nominal | Tahap 4 |
| `portal`, `pm` | Bilah keranjang muncul setelah ada barang, checkout HP tiga langkah, tanpa centang persetujuan. Pembantu ada di `tests/belanja.ts` | Tahap 5 |
| `portal` U14 | Rekening dibaca dari kartu rekening | Tahap 3 |
| `portal` U18 | Produk inventori dibuka sebagai halaman stok | Tahap 6 |
| `portal` U26 | Pesanan Pembelian memakai halaman sendiri dengan banyak baris | Tahap 7 |
| `portal` D20 | Aktivitas punya tab ketiga, Jejak audit | Tahap 8 |
| `operations`, `d28` | Di HP, daftar agen dan hierarki dibuka dulu karena tertutup di awal | Tahap 8 |
| `portal` pesan | Pesan terbaca saat dibuka, tanpa tombol Mengerti | Tahap 9 |
| `mitra` | Judul jumlah mitra menjadi `h2` supaya urutan judul tidak melompat | Tahap 10 |

Centang persetujuan checkout diganti tombol yang menyebut total. Bila tarif berubah setelah ditampilkan, pesanan ditolak.

## Skill yang dipakai

Pemilik meminta ketiga skill dibaca sebelum kode tahap 1 diubah. Pembagian tugasnya:

- **engineering-workflows** (`.agents/skills/engineering-workflows/`) mengatur cara kerja, uji, keamanan dan migrasi. Ini koordinator tunggal.
- **ui-ux-pro-max** (`.agents/skills/ui-ux-pro-max/`) mengatur interaksi, form, navigasi dan aksesibilitas. Ini acuan tampilan utama.
- **taste-skill** dipakai terbatas. Bagian 13 skill itu menyatakan dashboard, tabel data dan form bertahap di luar cakupannya. Yang diambil hanya protokol desain ulang (bagian 11), keadaan komponen (4.5, 4.6) dan daftar ciri tampilan buatan AI (9).

**Arah desain menurut taste-skill 0.B dan 11.A:** desain ulang yang mempertahankan merek, untuk portal operasional mitra yang dipakai berjam-jam di HP dan desktop, dengan bahasa visual tenang dan jelas di atas token ARA yang sudah ada. Variasi tata letak mengikuti yang ada, gerak rendah, kepadatan sedang.

### Berlaku di semua tahap

| Skill | Bagian | Penerapan |
|---|---|---|
| engineering-workflows | `addy-incremental-implementation` | Satu irisan utuh, lalu uji, baru lanjut. Hal di luar lingkup dicatat, tidak ikut diubah |
| engineering-workflows | `matt-tdd` | Uji gagal ditulis dulu untuk aturan bisnis. Nilai harapan berasal dari contoh hitung, bukan dari kode yang sama |
| engineering-workflows | `addy-frontend-ui-engineering` | Komponen dan token yang ada dipakai ulang. Keadaan kosong, galat dan tanpa akses ikut dibuat |
| ui-ux-pro-max | §1 Accessibility, §2 Touch | Kontras 4,5:1, target sentuh 44 px, jarak 8 px, fokus terlihat |
| ui-ux-pro-max | §4 `primary-action`, §3 `content-jumping` | Satu aksi utama per layar. Tombol tidak bergeser saat pesan muncul |
| taste-skill | 11.C, 11.F | Alamat halaman, merek dan nama menu tidak berubah tanpa keputusan pemilik |
| taste-skill | 4.9, 9 | Semua teks dibaca ulang. Tanpa tanda pisah panjang, titik hias dan kartu seragam tanpa alasan |

### Per tahap

| Tahap | engineering-workflows | ui-ux-pro-max | taste-skill |
|---|---|---|---|
| 0 Catatan | `addy-documentation-and-adrs`: keputusan lama tidak dihapus, penggantinya menunjuk ke sana. `matt-domain-modeling`: satu istilah per benda | Tabel prioritas 1 sampai 10 sebagai urutan temuan | 11.B audit sebelum mengubah |
| 1 Kerangka | `matt-codebase-design`: satu tabel menu untuk semua role. `addy-deprecation-and-migration`: gaya `.d20` dipindah bertahap | §9 `bottom-nav-limit`, `back-behavior`, `back-stack-integrity`, `state-preservation`, `navigation-consistency`. §5 `fixed-element-offset`. §1 `focus-not-obscured` | 11.D tuas 1 sampai 3. 4.4 kartu hanya bila menunjukkan hierarki |
| 2 Login | `addy-security-and-hardening`: ancaman dipetakan dulu, pesan gagal seragam, sandi disimpan sebagai hash, percobaan dibatasi | §1 `accessible-authentication`. §8 `password-toggle`, `autofill-support`, `allow-paste`, `keep-input-on-error` | 4.6 label di atas isian, galat di bawahnya |
| 3 Siap dipakai | `matt-codebase-design`: satu modul kesiapan untuk POS, checkout dan dokumen | §8 `error-recovery`, `progressive-disclosure`, `sheet-dismiss-confirm`. §9 `empty-nav-state`. §3 `offline-support` | 9.F titik status hanya untuk keadaan nyata |
| 4 POS | `matt-tdd` untuk retur nota dan void memakai biaya saat dijual | §2 `press-feedback`, `no-precision-required`. §8 `input-type-keyboard`, `confirmation-dialogs`. §6 `number-tabular` | 4.5 label tombol satu baris, tanpa tombol berniat sama |
| 5 Pesanan | Alur finansial `baseline.md`: batal, kejadian ganda, pembulatan dan rekonsiliasi diuji. `matt-tdd` untuk batas 72 jam dan selisih bayar | §8 `multi-step-progress`, `form-autosave`, `unsaved-changes-guard`. §1 `redundant-entry` | 4.5 keadaan kosong menunjukkan cara mengisi |
| 6 Produk dan inventori | `addy-frontend-ui-engineering`: komponen form dipecah menurut tugas | §8 `field-grouping`, `inline-validation`, `error-summary`, `focus-management`, `forgiving-formats`. §3 `lazy-load-below-fold` | 4.9 daftar panjang memakai bentuk yang sesuai |
| 7 Pembelian | `addy-deprecation-and-migration`: bentuk PO baru ditambahkan, data PO lama tetap terbaca | §8 `input-helper-text`, `destructive-emphasis`. §6 `long-token-wrapping` | 4.6 |
| 8 Keuangan | Alur finansial `baseline.md`: jurnal seimbang dan cocok dengan laporan. `addy-security-and-hardening`: jejak audit untuk menjawab penyangkalan | §10 `data-table`, `number-formatting`, `export-option`, `sortable-table` | 4.4 angka tanpa kotak berlapis |
| 9 Komunikasi | `addy-security-and-hardening`: mitra hanya membuka percakapannya sendiri | §9 `tab-badge`. §1 `contextual-live-badge-updates`. §8 `ime-composition-enter`, `toast-accessibility` | 9.F tanpa titik hias pada setiap baris |
| 10 Perapian | `addy-code-simplification`, `addy-performance-optimization` (ukur, ubah satu hal, ukur lagi), `addy-accessibility-engineering`, `addy-shipping-and-launch` | `references/pro-rules.md`: daftar periksa sebelum serah terima | 14, hanya butir yang cocok untuk aplikasi |

### Aturan skill yang tidak diikuti

| Aturan | Alasan |
|---|---|
| taste-skill: hindari Inter dan Lucide, buat hero, variasi tata letak dan gerak skor 8 dan 6 | Huruf, ikon dan gerak ARA dipertahankan. Aturan itu untuk halaman pemasaran |
| `addy-incremental-implementation`: commit setiap irisan | Commit hanya dilakukan bila pemilik meminta |
| `addy-accessibility-engineering`: jalankan axe dan pa11y lewat `npx` | Mengunduh paket baru. Pemeriksaan memakai skrip Playwright sendiri, jadi hasilnya tidak disebut lulus axe |
| `matt-tdd`: konfirmasi titik uji ke pemilik | Titik uji mengikuti bagian Verifikasi pada rencana D29 yang sudah disetujui |
| `addy-security-and-hardening`: sesi tidak disimpan di browser, izin diperiksa server | Web masih simulasi tanpa server. Dicatat sebagai syarat produksi |

### Yang dibaca

Dibaca penuh pada 31 Desember 2026: `SKILL.md` ketiga skill, `baseline.md`, `modules.md`, `quick-reference.md`, `pro-rules.md` dan semua modul yang disebut di tabel. Belum dibaca: `addy-browser-testing-with-devtools`, `addy-debugging-and-error-recovery`, `addy-code-review-and-quality`, `addy-ci-cd-and-automation` dan `addy-observability-and-instrumentation`. Modul itu dibaca saat dibutuhkan, lalu dicatat di sini.

Pencarian `--domain ux` untuk tahap 1 menguatkan tiga hal: riwayat kembali dipertahankan, bilah tetap tidak menutupi isi atau fokus, dan jumlah belum dibaca diumumkan sebagai kalimat.

## Keputusan kecil selama pengerjaan

| Hal | Yang dipilih |
|---|---|
| Pembayaran supplier yang cocok dengan tagihan | Alasan terisi otomatis dengan nomor tagihannya. Alasan manual hanya diminta bila ada selisih |
| Ongkos angkut PO di jurnal | Dianggap dibayar dari bank. Perlu dikonfirmasi Finance |
| Percakapan contoh | Tidak dibuat. Percakapan kosong menunjukkan cara memulai |
| Belanja Kepala Cabang ke Pusat | Menyalakan menu Pesanan Saya, bukan Pesanan Masuk |

## Batas

- Printer, kamera, Android, iPhone dan pembaca layar fisik belum diuji.
- Tanggal pengakuan pendapatan memakai tanggal serah barang. Ini asumsi sampai T08 diputuskan Finance.
