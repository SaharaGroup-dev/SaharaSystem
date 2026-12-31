# Audit PM — Eksperimen `CRYPTO-RECEIPT`

31 Desember 2026 · Evaluasi produk, *Jobs-to-be-Done (JTBD)*, *Assumption Mapping*, dan *Release Readiness* (Level 2) atas prototipe terisolasi `playground/CRYPTO-RECEIPT/`.

> **Rekomendasi PM (`Release Readiness`): SIAP UJI FISIK (`RPP02N` & KAMERA HP) — tetap *HOLD* untuk integrasi produksi sampai uji fisik & keputusan pemilik selesai.**  
> Seluruh temuan P0–P2 (`PM-CR01` s/d `PM-CR06`) telah ditindaklanjuti dan lulus regresi otomatis (**11/11 unit** + **E2E Chrome**). Yang tersisa hanya validasi lapangan asumsi `A1`–`A3` pada perangkat nyata.

### Status Tindak Lanjut PM-CR01 s/d PM-CR06
- `[x]` **PM-CR01 (P0):** PNG terdeteksi `PIXEL_TAMPERED` kini tampil **merah keras (`✕ GAMBAR PNG TELAH DIEDIT!`)** dengan nominal QR asli sebagai pembanding — tidak lagi tampil hijau.
- `[x]` **PM-CR02 (P0):** Invoice `BELUM_LUNAS` kini tampil **kuning peringatan (`⚠ ASLI · BELUM LUNAS — jangan serahkan barang!`)**; `VOID` merah; `REFUND` ditandai khusus retur.
- `[x]` **PM-CR03 (P1):** Ledger menolak duplikat `(sellerCode, docNo, rev)` berbeda (`409 DUPLICATE_DOC_REV`) disertai tombol 1 klik **`Naikkan ke v2 & Simpan`**, dan menandai revisi lama otomatis `SUPERSEDED`.
- `[x]` **PM-CR04 (P1):** Klik `Cek Keaslian →` / `Uji PNG →` pada Mode 0 kini otomatis menyimpan dulu agar pemula tidak terkena *false-alarm* penipuan (`0` fraud alerts palsu).
- `[x]` **PM-CR05 (P1):** Daftar nama barang & kuantitas dari database sistem kini langsung tampil di dalam kartu hasil Verifier.
- `[x]` **PM-CR06 (P2):** Label kertas & PNG diperjelas **`Scan via Verifier Sahara (Petugas)`**, HP `< 900 px` dilengkapi bilah aksi lengket (`Total · Simpan · Cetak`), dan Mode 1 `UNSYNCED_OFFLINE_POS` kini punya tombol **`Sinkronkan Struk Offline Ini ke Sistem`**.

---

## 1. Peta Tugas Pengguna (*JTBD*) & Titik Putus Teramati

| Persona SaharaSystem | Tugas Inti (*Job-to-be-Done*) | Kondisi Saat Ini di Prototipe | Titik Putus Teramati |
| :--- | :--- | :--- | :--- |
| **CS / Admin Retur** | Memastikan gambar PNG struk/invoice kiriman WA tidak diedit sebelum menyetujui retur/refund | Unggah PNG di Tab `Cek Keaslian` | **PM-CR01 (P0):** PNG editan Canva (`Rp999.000`) tetap muncul dengan **kotak hijau besar `✓ ASLI & TERDAFTAR DI SISTEM`**; peringatan `Piksel Diedit ✕` hanya chip kecil di bawahnya. |
| **Petugas Gudang Cabang** | Memastikan pesanan benar-benar **`LUNAS`** dan barang apa saja yang harus diserahkan tanpa buka menu keuangan | Scan/cek Invoice di Tab `Cek Keaslian` | **PM-CR02 (P0):** Invoice **`BELUM LUNAS`** tetap tampil dengan **kotak hijau besar `✓ ASLI & TERDAFTAR`**. **PM-CR05 (P1):** Daftar nama barang tidak tampil meski tersimpan di server (`showsItemNames: false`). |
| **Kasir Cabang / Pemula** | Menerbitkan struk bersegel dengan cepat di HP dan mengujinya tanpa bingung | Tab `Buat Struk` | **PM-CR03 (P1):** Nomor nota & revisi yang sama (`POS-2612-0042 v1`) bisa disimpan 2× dengan nominal berbeda (`Rp250.000` & `Rp315.000`). **PM-CR04 (P1):** Klik `Cek Keaslian →` sebelum klik Simpan langsung dituduh fraud (`fraudAlerts +1`). **PM-CR06 (P2):** Di HP `390×844`, kertas mulai di `771 px` dan tombol aksi baru muncul di `1.374 px`. |
| **Kasir Bazar Offline** | Mencetak struk sah saat sinyal mati lalu menyinkronkannya saat sinyal kembali | Preset `Bazar Offline` (Mode 1) | Verifikasi offline berhasil, namun saat sinyal kembali belum ada alur sinkronisasi 1 klik dari status `UNSYNCED_OFFLINE_POS` ke database. |
| **Pembeli Umum** | *(Saat ini di luar lingkup sesuai keputusan pemilik: tanpa Google Lens)* | Teks struk masih bertuliskan `"Scan QR untuk cek keaslian"` | **Risiko ekspektasi:** Pembeli yang refleks memakai kamera bawaan/Google Lens akan melihat teks mentah `SHR1:...` dan mengira QR rusak. |

---

## 2. Daftar Temuan Terprioritas (Fakta Teramati vs Usulan Perbaikan)

### `PM-CR01` · **P0** · Gambar PNG yang Terbukti Diedit Tetap Menampilkan Kotak Hijau Besar `✓ ASLI`
- **Fakta teramati (reproducible):** Simpan struk `POS-2612-0042 (Rp250.000)` → jalankan Serangan 4 (`Edit PNG jadi Rp999.000`) → klik `Lihat di Verifier →`. Hasil aktual di DOM:
  - Kartu utama: class `verdict valid` (hijau), stempel **`✓ ASLI & TERDAFTAR DI SISTEM`**, judul **`Struk asli & 100% cocok dengan database sistem`**.
  - Peringatan `Piksel Diedit ✕` baru muncul terpisah sebagai chip kecil di bawah kartu hijau.
- **Dampak bisnis:** CS yang terburu-buru sangat berisiko menyetujui klaim/refund `Rp999.000` hanya karena melihat kotak hijau besar.
- **Akar penyebab:** `src/app.mjs` (`renderCombinedVerdict`) tidak menerima status segel piksel `audit.lsb.status === 'PIXEL_TAMPERED'`.
- **Usulan syarat selesai:** Saat `lsb.status === 'PIXEL_TAMPERED'`, kartu utama **wajib merah/kuning peringatan keras** (`✕ GAMBAR TELAH DIEDIT! Nominal sah pada QR hanya Rp250.000 — abaikan angka di gambar`).

### `PM-CR02` · **P0** · Invoice `BELUM LUNAS` Tampil Berkotak Hijau Besar Seolah Siap Serah Terima
- **Fakta teramati (reproducible):** Pilih preset `Invoice` (`INV-1108`, status `BELUM_LUNAS`, `Rp500.000`) → klik `Simpan ke Sistem` → klik `Cek Keaslian →`. Hasil aktual di DOM:
  - Kartu utama: class `verdict valid` (**hijau**), stempel **`✓ ASLI & TERDAFTAR DI SISTEM`**. Kata `BELUM LUNAS` hanya teks kecil biasa di bawah nominal.
- **Dampak bisnis:** Petugas gudang mudah salah mengartikan kotak hijau sebagai izin menyerahkan barang untuk pesanan yang belum dibayar.
- **Akar penyebab:** `renderCombinedVerdict` menetapkan warna `valid` (hijau) untuk semua `cryptoVerdict.valid && sys.status === 'REGISTERED_OK'` tanpa memeriksa `receipt.status`.
- **Usulan syarat selesai:** Pisahkan tegas **keaslian dokumen** dari **status pembayaran**:
  - `LUNAS` / `AKTIF` → hijau (`valid`)
  - `BELUM_LUNAS` → **kuning peringatan (`warn`)** dengan judul eksplisit **`⚠ DOKUMEN ASLI — BELUM LUNAS (Jangan serahkan barang)`**
  - `VOID` / `REFUND` → **merah (`invalid`)** walau status awal saat terbit memang `REFUND`/`VOID` (bedakan jelas `BUKTI RETUR · REFUND` agar tidak rancu dengan nota pembelian lunas).

### `PM-CR03` · **P1** · Satu Nomor Dokumen & Revisi Bisa Disimpan Ganda dengan Nominal Berbeda
- **Fakta teramati (reproducible):** Simpan `POS-2612-0042 (v1)` senilai `Rp250.000`, ubah qty item pertama dari `2` → `3` (`Rp315.000`, nomor & revisi tetap `POS-2612-0042 v1`), lalu klik `Simpan ke Sistem`. Ledger menerima keduanya:
  - `REC-...: Rp315000 (LUNAS)` dan `REC-...: Rp250000 (LUNAS)` untuk `POS-2612-0042 (v1)` yang sama.
- **Dampak bisnis:** Melanggar keunikan dokumen transaksi `D22`. Jika kasir mem-`Void` salah satu, versi satunya dengan nomor nota identik masih lolos sebagai `REGISTERED_OK`. Selain itu, `DELETE /api/receipts/:id` perlu dibatasi hanya untuk tombol reset demo (di produksi SaharaSystem tidak boleh ada *hard delete*).
- **Akar penyebab:** `src/ledger.mjs` (`registerReceipt`) hanya mengecek duplikat `tokenHash`, belum menegakkan kunci unik `(sellerCode, docNo, rev)`.
- **Usulan syarat selesai:** Tolak (`409 CONFLICT`) bila `(sellerCode, docNo, rev)` sudah tercatat dengan payload berbeda, dan sarankan naikkan nomor dokumen atau revisi (`v2`, yang menandai `v1` menjadi `SUPERSEDED`).

### `PM-CR04` · **P1** · Alur Pemula Menjebak: Klik `Cek Keaslian →` Sebelum Simpan Langsung Dituduh Fraud
- **Fakta teramati (reproducible):** Buka aplikasi bersih → langsung klik `Cek Keaslian →` pada struk bawaan di kanan → muncul kartu merah **`✕ TIDAK ADA DI SISTEM`** dan `fraudAlerts` langsung bertambah dari `0` ke `1`. Sementara tombol `Cetak RPP02N` dan `Unduh PNG` otomatis menyimpan ke sistem, tombol `Cek Keaslian →` dan `Uji PNG →` tidak.
- **Dampak bisnis:** Menyebabkan kebingungan pemula (*false alarm*) dan mencemari log peringatan keamanan sistem dengan uji coba normal.
- **Usulan syarat selesai:** Tampilkan alur berurutan yang jelas pada draf belum tersimpan: saat belum disimpan, jadikan `Cek Keaslian →` menyimpan otomatis (atau beri konfirmasi/label jelas *"Uji Tanpa Simpan (Fiktif)"* hanya di Tab `Simulasi Palsu`), dan jangan masukkan aksi uji draf ke log penipuan.

### `PM-CR05` · **P1** · Rincian Nama Barang Tidak Ditampilkan di Layar Verifikasi Online
- **Fakta teramati (reproducible):** Pada skenario Invoice `#INV-1108`, server menyimpan `items: [{ name: "Paket Restok Agen (5 Box)", qty: 1, unitPrice: 500000 }]`, tetapi kartu hasil verifikasi hanya menampilkan **`1 SKU (1 pcs)`** (`showsItemNames: false`).
- **Dampak bisnis:** Petugas gudang/retur tetap tidak dapat mencocokkan fisik barang yang diserahkan/dikembalikan tanpa membuka halaman lain.
- **Usulan syarat selesai:** Saat verifikasi online cocok (`sys.record?.items?.length`), tampilkan rincian nama barang & qty dari database tepat di bawah nominal terverifikasi; saat offline, jelaskan bahwa integritas daftar item dikunci lewat digest SHA-256.

### `PM-CR06` · **P2** · Ergonomi Layar HP `390×844` & Label Kertas Tanpa Google Lens
- **Fakta teramati (reproducible):** Di viewport HP `390×844` Tab `Buat Struk`, pratinjau kertas baru mulai pada `y = 771 px`, tombol `Simpan ke Sistem` di `1.374 px`, dan `Cetak RPP02N` di `1.421 px` (di bawah lipatan layar). Selain itu, teks pada kertas struk berbunyi `"Scan QR untuk cek keaslian"` padahal untuk saat ini **tanpa Google Lens**.
- **Usulan syarat selesai:**
  1. Di kertas struk & PNG (selama mode tanpa Google Lens), ubah label menjadi **`Scan via Verifier Sahara (Petugas)`** agar pembeli tidak bingung saat mencoba kamera bawaan HP.
  2. Di HP (`< 900 px`), tambahkan bilah ringkas atau tombol loncat/aksi cepat (`Simpan · Cetak`) yang mudah dijangkau tanpa menggulir 2 layar.
  3. Tambahkan tombol **"Sinkronkan ke Sistem"** saat Mode 1 (`UNSYNCED_OFFLINE_POS`) terdeteksi online.

---

## 3. Peta Asumsi Berisiko (*Assumption Mapping* — *Test First*)

| Asumsi (Klaim Teruji) | Jenis Risiko | Kepentingan | Bukti Saat Ini | Kondisi Batal (*Kill Condition*) & Cara Uji |
| :--- | :---: | :---: | :---: | :--- |
| **A1:** Tanpa Google Lens, pembeli tidak akan komplain/mengira QR rusak saat refleks memindainya memakai kamera bawaan HP. | *Desirable / Usable* | **Tinggi** | **Lemah** (belum diuji ke pembeli/mitra) | Jika >20% pengguna uji mengira QR rusak saat coba scan dengan kamera bawaan → wajib aktifkan format URL Google Lens atau sembunyikan QR untuk struk ritel biasa. |
| **A2:** Printer `RPP02N` fisik mencetak QR V7–V10 (`5× dot` / `~8 KB`) dengan tajam dan terbaca kamera HP < 2 detik di cahaya toko/bazar. | *Feasible / Usable* | **Tinggi** | **Lemah** (baru diuji via `jsQR` digital, belum kertas `RPP02N` fisik) | Jika kertas `RPP02N` butuh >5 detik atau gagal terbaca di 2 dari 5 percobaan → perlu turunkan kepadatan payload atau naikkan skala dot. |
| **A3:** Petugas gudang/retur benar-benar memindai QR saat serah terima/retur dibanding langsung mengetik nomor nota di pencarian web. | *Desirable* | **Tinggi** | **Lemah** (belum diuji lapangan) | Jika pada uji waktu tugas, mengetik nomor nota di pencarian lebih cepat daripada buka kamera → nilai utama fitur bergeser ke **offline bazar & anti-edit PNG**, bukan cek rutin online. |
| **A4:** Segel piksel LSB pada PNG masih cukup bernilai walau WhatsApp versi standar (non-Dokumen) mengompres gambar. | *Viable / Feasible* | **Sedang** | **Sedang** (terbukti secara teknis bahwa kompresi WA menghapus LSB, sementara QR bertahan) | Komunikasikan jujur sejak awal bahwa **QR adalah pelindung utama lintas WhatsApp**, sedangkan **LSB adalah pelindung bonus untuk file PNG asli (kirim via Dokumen/Email)**. |

---

## 4. Ringkasan Kesiapan & Batas Pemeriksaan
- **Cakupan uji audit ini:** Penelusuran browser otomatis Chromium desktop `1366×860` dan HP `390×844` pada server lokal terisolasi (`4295/4296`) dengan ledger sementara (tidak mengubah data pengguna di `playground/data/` maupun aplikasi utama).
- **Yang belum teruji:** Printer fisik `RPP02N` via Web Bluetooth Android, kamera HP nyata dalam cahaya rendah, serta uji tugas dengan admin/kasir manusia tanpa panduan.
- **Keputusan terbuka untuk pemilik:**
  1. Apakah **P0 & P1 (`PM-CR01` s/d `PM-CR05`)** langsung kita perbaiki di prototipe `playground/CRYPTO-RECEIPT/` sekarang sebelum uji fisik ke `RPP02N`?
  2. Apakah target pengguna fitur ini tetap **khusus petugas internal Sahara** (tanpa Google Lens, label kertas diperjelas), atau nanti di produksi tetap ingin dibuka untuk pembeli umum?

---

## 5. Pengujian PM Putaran 2 (10 Skenario Lanjutan · 31 Desember 2026)

Dilakukan pengujian ulang independen setelah perbaikan `PM-CR01`–`PM-CR06` pada Chrome desktop (`1366×860`), HP (`390×844`), dan Tema Gelap menggunakan ledger sementara terisolasi (tanpa mengubah kode prototipe).

### A. Skenario yang Terbukti Lulus (7/10)
| Skenario | Hasil Aktual Teramati |
| :--- | :--- |
| **Perbaikan Putaran 1 (`PM-CR01`–`PM-CR06`)** | Seluruh 6 temuan putaran 1 terverifikasi tertutup (PNG editan merah, Invoice Belum Lunas kuning + daftar item, 409 + naikkan v2, pemula 0 false alarm, bilah aksi HP 390, sync Mode 1). |
| **Scan Revisi Lama (`v1`) setelah `v2` terbit** | Ditolak merah **`✕ DITOLAK · SUPERSEDED`** — mencegah pemakaian ulang nota lama. |
| **Foto Kompresi Ulang WhatsApp (JPEG 75%)** | QR tetap terbaca mulus (**`✓ ASLI & TERDAFTAR DI SISTEM`**); audit gambar jujur menampilkan **`Kompresi Ulang / Foto`** (bukan *false positive* editan). |
| **Uji Injeksi XSS pada Nama Toko & Item** | Input `<img src=x onerror=alert(1)>` dan `<b>Teh</b>` di-escape penuh (`0` elemen HTML tersisip). |
| **Nominal Ekstrem 10 Digit (`BigInt`)** | Nominal **`Rp9.999.999.000`** lulus penuh round-trip biner varint, QR, dan Verifier. |
| **Bukti Retur (`REFUND`)** | Tampil kuning-info tegas **`ℹ BUKTI RETUR / REFUND SAH — bukan bukti ambil barang`** beserta rincian item karantina. |
| **Kontras Tema Gelap (Desktop & HP 390)** | Terbaca jelas pada kedua ukuran layar, `0` error halaman, `0` error konsol tak terduga. |

### B. Temuan Baru Putaran 2 (3 Celah Tersisa)

| ID | Prioritas | Fakta Teramati di Browser | Dampak & Syarat Selesai |
| :--- | :---: | :--- | :--- |
| **`PM-CR07`** | **P1** | Setelah menyimpan `POS-2612-0042 (v1)`, mengubah qty (`Rp250.000 → Rp315.000`), lalu langsung klik `Cek Keaslian →` (atau `Cetak RPP02N` / `Unduh PNG`), konflik **`409` ditelan diam-diam** oleh `saveCurrentToSystem(true)`. Hasilnya `Cek Keaslian` melempar **`✕ BEDA DENGAN SISTEM`** (+1 *fraud alert* palsu), sedangkan Cetak/Unduh bisa mencetak dokumen yang gagal tersimpan! | `ensureSavedIfDirect()` wajib mengembalikan status gagal dan **menghentikan aksi cetak/unduh/cek** sambil memunculkan peringatan `409` + tombol **`Naikkan ke v2 & Simpan`**. |
| **`PM-CR08`** | **P1** | Di HP `390×844` posisi atas (`scrollY = 0`), mengetuk tombol **`Simpan`** di bilah lengket bawah saat terjadi konflik `409` memunculkan pesan `#printLog` di **`y = 2.221 px`** (`isErrorVisibleInViewport: false`). Pengguna HP tidak melihat umpan balik apa pun dan mengira tombol macet. | Saat pesan peringatan/error muncul dari aksi simpan/cetak, otomatis gulir ke `#printLog` (`scrollIntoView`) atau tampilkan notifikasi mengambang tepat di atas bilah lengket HP. |
| **`PM-CR09`** | **P2** | Mengubah seluruh harga item ke `0` menghasilkan transaksi **`Rp0`** yang tetap diizinkan tersimpan ke sistem dan tampil hijau **`✓ ASLI & TERDAFTAR · Rp0`**. | Tolak penyimpanan transaksi bertotal `<= Rp0` di UI dan API (`400`) agar kasir tidak menerbitkan struk/kupon kosong karena lupa mengisi harga. |

> **Keputusan PM Putaran 2 (DIPERBARUI):** Seluruh temuan **`PM-CR07`**, **`PM-CR08`**, dan **`PM-CR09`** kini telah ditutup dan lulus regresi penuh (**12/12 unit** + **10/10 PM Putaran 2** + **PM Putaran 1**).
> - `[x]` **PM-CR07 (P1):** `ensureSavedIfDirect()` menghentikan aksi Cetak/Unduh/Cek saat kena konflik `409` atau `Rp0` dan menampilkan tombol **`Naikkan ke v2 & Simpan`** (`0` false-alarm fraud).
> - `[x]` **PM-CR08 (P1):** Pesan peringatan/error pada HP `390×844` otomatis digulir masuk ke tengah viewport (`revealElementIfOffscreen`) sehingga langsung terlihat di layar.
> - `[x]` **PM-CR09 (P2):** Transaksi bertotal `<= Rp0` ditolak baik di UI maupun API/ledger (`400 ZERO_TOTAL_NOT_ALLOWED`).
>
> **Status Akhir Audit PM:** **10/10 skenario bersih di browser (`SW v6`).** Siap uji fisik di printer `RPP02N` & kamera HP Android sebelum dibukukan menjadi PRD & ERD.

---

## 6. Uji Final PM (Putaran 3 — Gerbang Pra-Pembukuan PRD & ERD · 31 Desember 2026)

Pengujian *end-to-end* lanjutan terhadap 7 skenario kritis baru (`F1`–`F7`) + 12 uji unit pada Chrome (`SW v6`, ledger sementara terisolasi) untuk memastikan kesiapan pembukuan ke blueprint `PRD-CRYPTO-RECEIPT.md` & `ERD-CRYPTO-RECEIPT.md` (Blok `B18`).

| Kode | Skenario Uji Final | Hasil Aktual Teramati | Status |
| :--- | :--- | :--- | :---: |
| **F1** | Siklus penuh Invoice: `v1 (BELUM LUNAS)` → `409` → naikkan `v2 (LUNAS)` → scan ulang `v1` | `v1` tampil **`⚠ ASLI · BELUM LUNAS`**, `v2` tampil **`✓ ASLI & TERDAFTAR`**, `v1` lama otomatis **`✕ DITOLAK · SUPERSEDED`** | **LULUS** |
| **F2** | *Drag-and-Drop* nyata (`DragEvent` + `DataTransfer`) pada `#verifyDropzone` | PNG asli → **`✓ ASLI` + `Piksel PNG Utuh ✓`**; PNG editan Canva → **`✕ GAMBAR PNG TELAH DIEDIT!`** | **LULUS** |
| **F3** | Cabut perangkat kasir offline (`CBG-SOLO:KASIR-01` hilang) lalu scan struk belum sync | Transaksi **tertolak merah**, namun label kartu tertimpa **`✕ PALSU · TIDAK ADA DI SISTEM`** alih-alih menampilkan alasan spesifik **`CERT_REVOKED`** (**`PM-CR10` · P2**) | **TEMUAN P2** |
| **F4** | Rotasi kunci Root: cabut `KID-1`, biarkan `KID-2` aktif | Dokumen `KID-1` ditolak **`✕ DITOLAK · ROOT_KEY_REVOKED`**, kupon `KID-2` tetap **`✓ ASLI & TERDAFTAR`** | **LULUS** |
| **F5** | Klik `Unduh PNG` saat konflik `409` | Download diblokir (`downloadCount: 0`) dan tombol **`Naikkan ke v2 & Simpan`** muncul | **LULUS** |
| **F6** | **Reload halaman saat Offline Total (Mode Pesawat)** lewat Service Worker `SW v6` | `swReady: true`, halaman termuat utuh dari cache, verifikasi token tetap **`✓ ASLI SAHARA (MODE OFFLINE)`** | **LULUS** |
| **F7** | Breakpoint transisi Sahara V11 **`899 px` vs `900 px`** | Bilah aksi lengket tampil di `899 px` (`barAt899: true`), tersembunyi di `900 px` (`barAt900: false`), `0` overflow, `0` error | **LULUS** |

### Temuan Minor Terakhir (`PM-CR10` · P2)
- **Fakta:** Saat perangkat kasir offline dicabut (`CERT_REVOKED`) dan struk belum tersinkron ke server (`NOT_FOUND_IN_SYSTEM`), `renderCombinedVerdict` menimpa stempel spesifik `CERT_REVOKED` dengan label generik `✕ PALSU · TIDAK ADA DI SISTEM` (keduanya sama-sama menolak merah, tetapi alasan operasional *"HP kasir dicabut"* tertutupi).
- **Keputusan untuk Pembukuan PRD:** Menetapkan **hierarki prioritas alasan penolakan** di PRD: penolakan keamanan spesifik (`PIXEL_TAMPERED` > `ROOT_KEY_REVOKED` / `CERT_REVOKED` / `CERT_EXPIRED` / `INVALID_CERT_SIGNATURE` > `DATA_MISMATCH` / `STATUS_CHANGED`) selalu didahulukan daripada pesan generik `NOT_FOUND_IN_SYSTEM`.

### Putusan Akhir PM (Gerbang Pembukuan PRD & ERD)
- **Status:** **SIAP DIBUKUKAN (*GO FOR BLUEPRINT*)** — 12/12 unit lulus, 9/9 temuan PM Putaran 1–2 tertutup, 6/7 uji final lulus penuh dan 1 temuan minor `PM-CR10` (P2, keamanan tetap menolak) sudah jelas solusinya untuk dikunci di spesifikasi PRD & ERD Blok `B18`.
- **Syarat Produksi Wajib Tercatat di PRD & ERD `B18`:**
  1. Private key Root **hanya di KMS/HSM server** (`@ara/api`), tidak pernah ada di frontend.
  2. Isolasi penuh per `parties.id` + RBAC SaharaSystem 3.2 + **nol *hard delete*** (`ON DELETE RESTRICT`, status hanya `ACTIVE`/`VOID`/`REFUND`/`REDEEMED`/`SUPERSEDED`).
  3. Fase 1 mengikuti keputusan pemilik (**tanpa Google Lens**, label kertas `Scan via Verifier Sahara (Petugas)`); dukungan URL Google Lens (`Base32` Alphanumeric) ditempatkan sebagai **Opsi Fase 2**.
  4. Mencatat jujur bahwa **uji cetak fisik `RPP02N` & kamera HP cahaya rendah** tetap menjadi gerbang validasi operasional pertama saat implementasi.


