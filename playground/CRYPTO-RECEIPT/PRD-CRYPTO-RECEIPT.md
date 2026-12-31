# PRD Teknis — Modul Crypto-Receipt (Struk Thermal & Dokumen Anti-Edit Verifikasi Offline · Blok `B18`)

> **Batas eksperimen.** Usulan di playground memerlukan keputusan terpisah dari pemilik sebelum integrasi. PRD dan ERD Final 3.2 serta keputusan D18–D24 tetap berlaku. Modul Crypto-Receipt belum diaktifkan di aplikasi maupun database utama SaharaSystem.

> **Dokumen Target Implementasi:** SaharaSystem (`ara-innovation`, V11 Nadia V3 / PRD & ERD Final 3.2 · D22 Dokumen Transaksi · Terintegrasi opsional dengan `B16` QRIS & `B17` POS Thermal/Offline)  
> **Sumber Validasi Eksperimen:** Prototipe terisolasi `playground/CRYPTO-RECEIPT/` (teruji **12/12 unit & round-trip `jsQR`**, **3 putaran Audit PM** dengan 10 temuan `PM-CR01`–`PM-CR10` terdokumentasi, uji simulasi kompresi WhatsApp JPEG 75%, anti-XSS, nominal 10 digit `BigInt`, *full offline reload* Service Worker, dan responsif `320px–1366px` termasuk transisi `899px`/`900px`)  
> **Status Dokumen:** Usulan teknis hasil eksperimen (Putusan PM: *Go for Blueprint*; gerbang uji fisik `RPP02N` & kamera HP tetap wajib sebelum rollout)  
> **Tanggal Penyusunan:** 31 Desember 2026  
> **Stack Sistem Utama:** Monorepo `pnpm` (`Node >=24.23.0`), Backend `@ara/api` (**NestJS 11 + Express 5 + Prisma 7 + MariaDB**), Frontend `@ara/web` (**React 19 + TypeScript 5.9 + Vite 8 + Tailwind CSS 4 + React Router 7**)

---

## 1. Ringkasan Eksekutif & Keputusan Produk

### 1.1 Masalah Bisnis
Pada SaharaSystem 3.2 (dan revisi `D22` Dokumen Transaksi + usulan `B17` POS Thermal/Offline), bukti transaksi yang beredar di luar sistem berbentuk **struk kertas thermal 58mm/80mm** dan **dokumen digital PDF/PNG**. Di operasional lapangan, muncul lima risiko nyata:
1. **Struk Thermal Palsu / Cetak Sendiri:** Kertas thermal polos mudah ditiru menggunakan printer Bluetooth murah dan aplikasi printer gratis (menaikkan nominal untuk klaim retur/refund).
2. **Edit Gambar PNG/Screenshot Lewat WhatsApp Setelah Link 7 Hari (`D22`) Habis:** Tautan berbagi `/dokumen/{ref}` kedaluwarsa sesudah 7 hari; pada hari ke-14+, CS kesulitan memverifikasi cepat apakah screenshot PNG kiriman pembeli/mitra pernah diedit di Canva/editor gambar (mis. mengubah `BELUM LUNAS` menjadi `LUNAS` atau menaikkan nominal).
3. **Serah Terima Gudang Tanpa Membuka Akses Keuangan:** Petugas gudang/penyerahan cabang perlu memastikan pesanan benar-benar `LUNAS` dan daftar barangnya cocok tanpa diberi akses ke laporan keuangan cabang.
4. **Kasir Bazar / Event Offline (`B17`):** Saat internet mati total di lokasi bazar, struk yang tercetak belum memiliki bukti terverifikasi bahwa nota tersebut benar-benar keluar dari perangkat kasir cabang resmi Sahara.
5. **Kupon / Voucher Promo Fisik:** Kupon cetak di acara/pembinaan rawan dicetak tiruannya, diubah nominal potongannya, atau difotokopi untuk dipakai berulang kali.

### 1.2 Solusi Target: Hybrid 2-Level Verifiable Crypto-Receipt (Zero-Cost)
Menghadirkan modul **Crypto-Receipt** tanpa biaya API eksternal (**Rp0 per verifikasi**) dengan arsitektur verifikasi **2 tingkat**:
1. **Tingkat 1 — Kriptografi Offline (`< 2 ms`, Jalan di Mode Pesawat):**
   - Setiap dokumen sah membawa **1 QR Code kompak** berformat biner **`SHR1`** + **RFC 9285 Base45** (masuk **QR Alphanumeric Mode**, ~58% lebih ramping dari JSON+Hex) berisi data inti transaksi, SHA-256 digest 8-byte daftar barang, dan tanda tangan digital **ECDSA P-256 (SHA-256)** 64-byte.
   - Mendukung **Mode 0 (Direct Server Root)** dan **Mode 1 (Offline Delegated Branch Device Certificate Chain — 2 tingkat)** dengan kompresi kunci publik kurva P-256 (`65B → 33B`) sehingga kasir bazar offline tetap dapat menerbitkan struk sah yang terverifikasi offline hanya menggunakan 1 *Root Public Key* Sahara.
   - Untuk dokumen gambar **PNG (`D22`)**, ditambahkan perlindungan **ganda**: QR Kriptografi terlihat (**tahan kompresi foto WhatsApp JPEG 75%**) + chunk metadata PNG `tEXt` + **Segel Piksel LSB 70-byte** yang langsung mendeteksi modifikasi sekecil 1 piksel pada file PNG asli (`PIXEL_TAMPERED`).
2. **Tingkat 2 — Pencocokan Database Sistem Otomatis (Saat Online):**
   - Saat perangkat Verifier tersambung jaringan, aplikasi otomatis mencocokkan token ke buku besar `crypto_receipt_seals` di server untuk menangkap 4 kondisi yang mustahil dideteksi kriptografi offline murni:
     - **QR Fiktif / Tidak Tercatat (`NOT_FOUND_IN_SYSTEM`)**
     - **Manipulasi Data vs Catatan DB (`DATA_MISMATCH`)**
     - **Perubahan Status Pasca-Cetak (`VOID`, `REFUND`, `REDEEMED`, `SUPERSEDED`)**
     - **Pencatatan Otomatis Percobaan Penipuan (`crypto_fraud_alerts` → `exceptions`)**

### 1.3 Batasan Ruang Lingkup (*Scope & Non-Goals*)

| Kategori | Cakupan |
| :--- | :--- |
| **In-Scope (Fase 1 — Wajib, Sesuai Keputusan Pemilik)** | Format token kompak `SHR1:` + Base45 (QR Alphanumeric) **tanpa Google Lens** — pemindaian melalui **Verifier resmi di dalam aplikasi Sahara** (label kertas/PNG: **`Scan via Verifier Sahara (Petugas)`**); penandatanganan server Mode 0 (Root KMS/HSM + rotasi `kid`) dan Mode 1 (sertifikat perangkat cabang offline 2-tingkat + pencabutan); cetak raster `GS v 0` 58mm/80mm; ekspor PNG bersegel ganda (`QR + tEXt + LSB`); verifikasi 2-tingkat (offline PWA/SW + online database); tampilan rincian item saat online; pencegahan duplikat `(party, docType, docNo, rev)` + auto-`SUPERSEDED`; penolakan transaksi `<= Rp0`; dan log peringatan penipuan (`exceptions`). |
| **In-Scope (Fase 2 — Terencana, Non-Breaking)** | Opsi format tautan **Google Lens / Kamera Bawaan HP** (`HTTPS://CEK.SAHARA.ID/V/<Base32-Alphanumeric>`) yang dikontrol lewat `policy_versions` (`crypto_receipt.google_lens_url_mode`) apabila pemilik kelak ingin membuka verifikasi untuk pembeli umum; penyematan metadata bertanda tangan di PDF (`D22`). |
| **Out-of-Scope (Non-Goals)** | Menyimpan *private key* Root di frontend/browser *(hanya digunakan sebagai JWK demo sintetis di playground — dilarang keras di produksi!)*; *hard delete* catatan segel/verifikasi; verifikasi status *real-time* `VOID/REFUND/REDEEMED` saat perangkat 100% offline (batas fisik kriptografi); dan penggantian alur verifikasi mutasi bank transfer. |

### 1.4 Bukti Validasi Empiris Eksperimen (30–31 Desember 2026)

| Pengujian | Cakupan & Lingkungan | Hasil Aktual |
| :--- | :--- | :--- |
| **Suite Unit & Kriptografi (`node --test`)** | 12 skenario di `Node v26.13.1` + `jsQR` lokal | **12/12 LULUS (`770 ms`)** — vektor resmi RFC 9285 Base45, round-trip `BigInt` SHR1, kompresi/dekompresi P-256 33B (15 kunci acak), encode QR Alphanumeric/Byte V1–V14 + decode balik piksel lewat `jsQR`, Mode 0 + rotasi `KID-1/2`, Mode 1 rantai sertifikat 2-tingkat, 6 serangan pemalsuan tertolak, batas 384-dot ESC/POS `RPP02N`, uji ubah 1 piksel LSB, ledger `VOID`/`DATA_MISMATCH`/`UNSYNCED_OFFLINE_POS`, `409 DUPLICATE_DOC_REV` + `SUPERSEDED`, dan tolak `Rp0` (`400`). |
| **Audit PM & Regresi Chrome (3 Putaran)** | Playwright Chromium Desktop (`1366×860`), transisi `899px`/`900px`, HP (`390×844`, `320×667`), Terang & Gelap | **10 temuan produk (`PM-CR01`–`PM-CR10`) ditemukan dan dikunci ke spesifikasi.** Seluruh uji kritis lulus: siklus Invoice `v1 (BELUM LUNAS) → v2 (LUNAS) → v1 (SUPERSEDED)`, *drag-and-drop* nyata PNG asli & editan Canva, kompresi ulang WhatsApp **JPEG 75%** (QR tetap terbaca & LSB tidak *false positive*), anti-XSS (`0` injeksi), nominal `Rp9.999.999.000`, pencabutan `KID-1` tanpa memengaruhi `KID-2`, **full page reload saat Offline Total (Mode Pesawat)** lewat Service Worker, `0` overflow, `0` error halaman, `0` request eksternal. |
| **Belum Teruji Fisik (Gerbang Implementasi)** | Printer Bluetooth `RPP02N` nyata & kamera HP Android cahaya toko/bazar | **Wajib diuji pertama** saat integrasi Fase 1 untuk mengonfirmasi kecepatan scan QR V7–V10 (`4–5 dot/modul`) pada kertas thermal fisik. |

---

## 2. Konteks Arsitektur, RBAC & Kepatuhan SaharaSystem 3.2

### 2.1 Peta Peran (*RBAC*) & Isolasi Kepemilikan (`parties`)

| Peran Bisnis | Terbitkan Segel (`Mode 0`) | Kelola Sertifikat Perangkat Offline (`Mode 1`) | Verifikasi QR / PNG di Verifier | Tandai Kupon `REDEEMED` | Kelola Root Key (`Rotate`/`Revoke`) | Tinjau `crypto_fraud_alerts` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `ADMIN_PUSAT` | **Ya** (Pusat) | **Ya** (Semua cabang/mitra dengan audit) | **Ya** (Semua cakupan) | **Ya** | **Ya** (`SECURITY_ADMIN` / `BUSINESS_ADMIN`) | **Ya** (Semua pihak) |
| `KEPALA_CABANG` | **Ya** (Cabang sendiri) | **Ya** (Perangkat cabang sendiri) | **Ya** (Cek keaslian & rincian barang miliknya/lintas cabang sesuai izin) | **Ya** (Kupon berlaku di cabang) | **Tidak** | **Ya** (Cakupan `party_id` cabang sendiri) |
| `LEADER` | **Ya** (POS pribadi) | **Ya** (Perangkat pribadi bila diizinkan policy) | **Ya** (Tanpa membocorkan laporan keuangan pihak lain) | **Ya** (Bila berlaku) | **Tidak** | **Ya** (`party_id` sendiri) |
| `AGEN` (Terafiliasi / Independen) | **Ya** (POS pribadi) | Opsional sesuai policy | **Ya** (Hanya dokumen terkait dirinya) | **Tidak** | **Tidak** | **Tidak** |
| `Petugas Gudang / Staf Cabang` (`staff_grants`) | Tidak (kecuali `BRANCH_SALES`) | **Tidak** | **Ya** (Status lunas + daftar item tanpa akses menu Keuangan!) | **Tidak** | **Tidak** | **Tidak** |
| `SUPPLIER` | **Tidak** | **Tidak** | Hanya verifikasi surat PO miliknya (opsional Fase 2) | **Tidak** | **Tidak** | **Tidak** |
| `PELANGGAN` | **Tidak** | **Tidak** | Fase 1: Tidak (Khusus Petugas) · Fase 2: Ya via tautan resmi | **Tidak** | **Tidak** | **Tidak** |

### 2.2 Aturan Sanksi, Isolasi Data & Kebijakan `D22`
1. **Penegakan Sanksi (`sanctions` + `restrictions`):** Akun dengan pembatasan aktif pada `pos` atau `account` nonaktif ditolak menerbitkan segel baru atau meminta sertifikat perangkat offline (`403 FORBIDDEN`). Jika cabang dinonaktifkan atau HP kasir hilang, Admin Pusat / Kepala Cabang dapat mencabut `crypto_device_certs` (`REVOKED`) secara instan.
2. **Privasi Verifikasi Lintas Pihak:** Saat petugas memeriksa nota milik pihak lain (mis. CS Pusat atau cabang penerima retur), endpoint `/api/v1/crypto-receipt/verify` **hanya** mengembalikan data yang memang tercantum pada dokumen tersebut (nomor nota, revisi, penjual, status pembayaran, nominal, dan rincian item dokumen) — **tidak pernah** membocorkan saldo keuangan, margin, atau daftar transaksi lain milik penjual.
3. **Kepatuhan Penuh `D22`:** Tautan berbagi `/dokumen/{ref}` tetap berlaku 7 hari sesuai `D22`, sementara QR Crypto-Receipt di dalam PDF/PNG/struk tetap dapat diverifikasi keaslian penerbitannya setelah hari ke-7 tanpa mengubah nilai transaksi maupun nomor dokumen asli.

---

## 3. Arsitektur Teknis & Pemetaan Modul Monorepo

### 3.1 Backend (`apps/api/src/crypto-receipt/`)
```text
apps/api/src/crypto-receipt/
├── crypto-receipt.module.ts
├── crypto-receipt.controller.ts       # REST /api/v1/crypto-receipt/*
├── signing-keys.service.ts            # Integrasi KMS/HSM Root Key, trust store publik, rotasi & pencabutan
├── device-certs.service.ts            # Penerbitan & pencabutan sertifikat perangkat offline 2-tingkat
├── receipt-seals.service.ts           # Penerbitan segel ACID, guard unik (party,doc,rev), auto-SUPERSEDED
├── receipt-verify.service.ts          # Verifikasi 2-tingkat, audit log, & eskalasi fraud_alerts -> exceptions
├── engines/
│   ├── base45.engine.ts               # Pure TS RFC 9285 Base45
│   ├── p256-compress.engine.ts        # Pure TS kompresi 65B <-> 33B kurva P-256
│   ├── shr1-codec.engine.ts           # Pure TS Binary Packer/Unpacker SHR1 + LEB128 BigInt
│   └── qr-alnum.engine.ts             # Pure TS ISO/IEC 18004 Alphanumeric & Byte QR encoder
└── dto/
    ├── issue-seal.dto.ts
    ├── issue-device-cert.dto.ts
    ├── verify-receipt.dto.ts
    └── revoke-entity.dto.ts
```

### 3.2 Frontend (`apps/web/src/crypto-receipt/`)
```text
apps/web/src/crypto-receipt/
├── verifier-engine.ts                 # Shared pure TS offline verifier (Web Crypto ECDSA P-256 + SHR1 + Base45)
├── trust-store-cache.ts               # Cache IndexedDB/SW untuk Root Public Keys & daftar pencabutan (offline-ready)
├── png-seal.ts                        # Render & verifikasi 3-lapisan PNG (QR + tEXt + LSB pixel seal)
├── qr-scanner.ts                      # BarcodeDetector + bundled jsQR offline (single-flight + center-crop 58mm)
├── VerifierPage.tsx                   # Halaman Verifier terpadu (Kamera / Gambar PNG drag-drop / Teks QR)
├── VerdictCard.tsx                    # Kartu putusan patuh hierarki PM-CR01..PM-CR10 + rincian barang
└── DeviceCertPanel.tsx                # Pengaturan aktivasi & pencabutan sertifikat perangkat offline cabang
```

---

## 4. Spesifikasi Protokol `SHR1`, Kriptografi & Anti-Edit PNG

### 4.1 Format Biner Kompak `SHR1` + RFC 9285 Base45
- **Token QR Fase 1 (100% QR Alphanumeric Mode):** `SHR1:` + `Base45(envelopeBytes)`.
- **Struktur `envelopeBytes`:**
  - `Byte 0`: `(schemaVersion=1 << 4) | mode` (`0` = Direct Server Root, `1` = Offline Delegated Branch Device)
  - `Byte 1..2`: `kid` (`uint16 BE`) — ID Root Key penandatangan
  - `Byte 3..4`: `bodyLen` (`uint16 BE`)
  - `Byte 5..5+bodyLen-1`: `receiptBody`:
    - `flags` (1B): `[docType:3b][status:3b][hasExpiry:1b][reserved:1b]`
    - `paymentMethod` (1B)
    - `rev` (`LEB128 varint`)
    - `issuedAt` (`uint32 BE`, Unix detik)
    - `expiresAt` (`uint32 BE`, hanya ada jika `hasExpiry === 1`)
    - `totalIdr` (`LEB128 varint`, `BigInt > 0n` Rupiah bulat)
    - `itemCount`, `totalQty` (`LEB128 varint`)
    - `docNo` (<=24B), `sellerCode` (<=16B), `sellerLabel` (<=28B) (`len + UTF-8`)
    - `itemsDigest` (8B: 64-bit awal `SHA-256` dari daftar item kanonik `SKU|NAME|QTY|PRICE\n`)
  - **Jika `mode === 0`:** diikuti `rootSig` (64B raw ECDSA P-256 `r||s` atas `"SHR1-DOC\0" || kid || receiptBody`).
  - **Jika `mode === 1`:** diikuti `certLen (2B) || certBody (branchCode, deviceCode, issuedAt, expiresAt, compressedPubKey 33B) || rootSigOverCert (64B atas "SHR1-CERT\0" || kid || certBody) || deviceSigOverDoc (64B atas "SHR1-DOC\0" || kid || receiptBody)`.
- **Efisiensi Terbukti:** Mode 0 menghasilkan **~130–145 byte biner → ~200–220 karakter Base45 → QR Versi 6–7 Alphanumeric** (~58% lebih hemat karakter dari JSON+Hex). Di printer thermal 58mm (`RPP02N`, 384 dot), dicetak sebagai raster `GS v 0` skala **4–5 dot/modul** (~8 KB total byte stream ESC/POS).
- **Kompresi Titik P-256 (`65B ↔ 33B`):** Menyimpan kunci publik perangkat offline dalam format terkompresi `0x02/0x03 || x(32B)` (menghemat 32 byte / 48 karakter QR), lalu didekompresi ke `0x04 || x || y` (65B) menggunakan $y = (x^3 - 3x + b)^{(p+1)/4} \bmod p$ agar 100% kompatibel dengan `crypto.subtle.importKey('raw', ...)` pada seluruh browser (Chrome, Safari, Firefox) dan Node.

### 4.2 Keamanan Kunci Produksi (Wajib KMS / HSM)
- **Root Private Key (`kid`):** Disimpan **eksklusif** di KMS/HSM/Secret Manager server (`crypto_signing_keys.kms_key_ref`). Database MariaDB **hanya menyimpan kunci publik dan metadata**.
- **Perangkat Kasir Offline (`Mode 1`):** Browser kasir membangkitkan pasangan kunci ECDSA P-256 dengan **`extractable: false`** (*non-extractable Web Crypto key* disimpan di `IndexedDB`), hanya mengirim *public key* 33-byte ke server untuk ditandatangani menjadi `crypto_device_certs` berbatas masa berlaku (default `30 hari` via `policy_versions`).
- **Rotasi & Pencabutan:** Penerbitan `kid` baru (`ACTIVE`) mengubah `kid` lama menjadi `VERIFY_ONLY` sehingga struk lama tetap terbaca selamanya tanpa perlu tanda tangan ulang; jika suatu kunci atau HP kasir bocor/hilang, status diubah ke `REVOKED` dan langsung disinkronkan ke cache *trust store* offline PWA.

### 4.3 Perlindungan Ganda Gambar PNG (`D22`)
1. **Lapisan 1 — QR Kriptografi Terlihat:** Ditempatkan pada area bawah kartu PNG; teruji 100% tetap terbaca walau file dikirim sebagai foto biasa WhatsApp (kompresi JPEG 75%).
2. **Lapisan 2A — Chunk Metadata PNG `tEXt`:** Kata kunci `sahara.crypto.receipt` dengan CRC-32 IEEE standar.
3. **Lapisan 2B — Segel Piksel LSB 70-Byte (`y = 0`):** Paket `["SHST"(4B) || kid(2B) || ECDSA_sig(64B)]` atas `SHA-256("SAHARA-PNG-LSB-V1" || width || height || token || pixelBytes[y >= 1])`. Mengedit 1 piksel saja di area konten langsung terdeteksi `PIXEL_TAMPERED`; sedangkan bila file dikompres ulang WhatsApp/JPEG, magic `"SHST"` hilang dan sistem jujur melaporkan `RECOMPRESSED_OR_NONE` (tanpa *false positive* editan) sambil tetap memverifikasi Lapisan 1 QR.

---

## 5. Aturan Bisnis Verifikasi & Hierarki Putusan (Kunci Hasil Audit PM `PM-CR01`–`PM-CR10`)

Seluruh 10 temuan Audit PM dikunci sebagai **syarat wajib implementasi**:

### 5.1 Hierarki Prioritas Putusan Verifier (Wajib Berurutan dari Atas ke Bawah)

| Prioritas | Kondisi Terdeteksi | Warna Kartu | Stempel & Perilaku Wajib | Ref. PM |
| :-: | :--- | :---: | :--- | :---: |
| **1** | `lsb.status === 'PIXEL_TAMPERED'` | **Merah (`invalid`)** | **`✕ GAMBAR PNG TELAH DIEDIT!`** — Dilarang keras tampil hijau meski QR di bawahnya sah! Tampilkan peringatan agar tidak memercayai teks gambar, lalu tampilkan nominal asli dari QR sebagai bukti pembanding. | `PM-CR01` |
| **2** | `cryptoVerdict.code` ∈ `{ROOT_KEY_REVOKED, CERT_REVOKED, CERT_EXPIRED, INVALID_CERT_SIGNATURE, INVALID_SIGNATURE, UNTRUSTED_KEY, MALFORMED_TOKEN}` | **Merah (`invalid`)** | **`✕ DITOLAK · <KODE SPESIFIK>`** — Alasan keamanan spesifik (mis. `CERT_REVOKED` HP kasir dicabut) **wajib dipertahankan** dan **tidak boleh tertimpa** oleh label generik `TIDAK ADA DI SISTEM`! | `PM-CR10` |
| **3** | `systemCheck.status` ∈ `{DATA_MISMATCH, STATUS_CHANGED}` (`VOID`, `REFUND` pasca-terbit, `REDEEMED`, `SUPERSEDED`) | **Merah (`invalid`)** | **`✕ BEDA DENGAN SISTEM`** (tampilkan selisih QR vs DB) atau **`✕ DITOLAK · VOID / REFUND / REDEEMED / SUPERSEDED`**. | `PM-CR03` |
| **4** | `systemCheck.status === 'NOT_FOUND_IN_SYSTEM'` (dan kripto valid pada Mode 0) | **Merah (`invalid`)** | **`✕ TIDAK ADA DI SISTEM`** — Struk fiktif / tidak pernah tercatat di DB; otomatis buat baris `crypto_fraud_alerts` + `exceptions`. | Audit Ledger |
| **5** | `cryptoVerdict.code === 'DOCUMENT_EXPIRED'` | **Kuning (`warn`)** | **`⚠ ASLI · KEDALUWARSA`** — Kupon/dokumen sudah melewati `expires_at`. | Uji Serangan |
| **6** | `systemCheck.status === 'UNSYNCED_OFFLINE_POS'` (Mode 1 sah, belum sync) | **Kuning (`warn`)** | **`⚠ ASLI (KASIR OFFLINE BELUM SYNC)`** + tampilkan tombol 1 klik **`Sinkronkan ke Sistem`** bila pengguna berizin & sedang online. | `PM-CR06` |
| **7** | `effectiveStatus === 'BELUM_LUNAS'` | **Kuning (`warn`)** | **`⚠ ASLI · BELUM LUNAS`** — Peringatan eksplisit **"Jangan serahkan barang sebelum pembayaran diverifikasi lunas!"** (dilarang tampil hijau!). | `PM-CR02` |
| **8** | `docType === 'BUKTI_RETUR'` / `effectiveStatus === 'REFUND'` (memang terbit sebagai bukti retur) | **Kuning/Info (`warn`)** | **`ℹ BUKTI RETUR / REFUND SAH`** — Tandai jelas bukan bukti pengambilan barang. | `PM-CR02` |
| **9** | `effectiveStatus` ∈ `{LUNAS, AKTIF}` & `REGISTERED_OK` (atau `MODE OFFLINE` sah) | **Hijau (`valid`)** | **`✓ ASLI & TERDAFTAR DI SISTEM`** (atau **`✓ ASLI SAHARA (MODE OFFLINE)`**). | Baseline |

### 5.2 Aturan Operasional Wajib Lainnya
- **Anti-Duplikat & Revisi Otomatis (`PM-CR03`):** Menyimpan `(party_id, doc_type, doc_no, rev)` yang sudah ada dengan `token_sha256` berbeda **wajib ditolak (`409 DUPLICATE_DOC_REV`)**. Saat revisi baru (`rev + 1`) diterbitkan, revisi lama otomatis berubah `SUPERSEDED`.
- **Tolak Transaksi `Rp0` (`PM-CR09`):** Baik frontend maupun `POST /api/v1/crypto-receipt/seals` wajib menolak `total_amount <= 0` (`400 ZERO_TOTAL_NOT_ALLOWED`).
- **Hentikan Aksi Saat Konflik (`PM-CR07`):** Jika auto-save sebelum Cetak/Unduh/Verifikasi terkena `409` atau `400`, aksi wajib **berhenti rapi** (0 cetak, 0 download, 0 false-alarm fraud) dan menampilkan saran perbaikan.
- **Alur Pemula Konsisten (`PM-CR04`):** Aksi uji/cetak/unduh pada dokumen sah Mode 0 selalu memastikan segel sudah terdaftar dulu sehingga tidak memicu *false positive* di log penipuan.
- **Rincian Barang di Verifier (`PM-CR05`):** Saat verifikasi online cocok, tampilkan nama barang, qty, dan subtotal dari `items_snapshot_json`; saat offline, tampilkan kode `items_digest_hex`.
- **Ergonomi HP & Label Petugas (`PM-CR06`, `PM-CR08`):** Pada `< 900 px` (selaras breakpoint Sahara V11), sediakan bilah aksi cepat dan auto-scroll otomatis bila terjadi peringatan error di luar viewport; label kertas/PNG Fase 1 wajib tertulis **`Scan via Verifier Sahara (Petugas)`**.
- **Pemindai Kamera Andal:** Gunakan loop *single-flight* (`setTimeout` berurutan, bukan `setInterval`) untuk mencegah *double-scan*, bergantian frame penuh & *center-crop* untuk kertas thermal 58mm, serta dukung *drag-and-drop* dan penanganan berkas gambar rusak (`INVALID_IMAGE`) tanpa *crash*.

---

## 6. Kontrak REST API (`@ara/api` NestJS)

Prefix: `/api/v1/crypto-receipt`, dilindungi `SessionAuthGuard` + `SanctionGuard` + `PartyScopeGuard`.

| Method & Path | Aktor / Izin | `Idempotency-Key` | Fungsi & Respons Utama |
| :--- | :--- | :---: | :--- |
| `GET /trust-store` | Semua akun terautentikasi | Tidak | Ambil daftar *Root Public Key* (`ACTIVE`/`VERIFY_ONLY`), daftar `revokedKids`, dan daftar `revokedDevices` untuk di-cache offline oleh PWA/Service Worker (ETag/versioned). |
| `POST /keys/rotate` | `ADMIN_PUSAT` (`SECURITY_ADMIN`) | **Ya** | Terbitkan `kid` baru via KMS/HSM; ubah `kid` lama ke `VERIFY_ONLY`; catat `audit_events`. |
| `POST /keys/:kid/revoke` | `ADMIN_PUSAT` (`SECURITY_ADMIN`) | **Ya** | Cabut `kid` bermasalah (`reason` wajib); dorong versi trust store baru. |
| `POST /device-certs` | Pemilik `party_id` / `BRANCH_SALES` / `ADMIN_PUSAT` | **Ya** | Terima `devicePubKeyCompressed` (33B) dari WebCrypto *non-extractable* browser kasir, tanda tangani dengan Root KMS, simpan `crypto_device_certs` (berlaku `30 hari`). |
| `POST /device-certs/:id/revoke` | Pemilik `party_id` / `ADMIN_PUSAT` | **Ya** | Cabut sertifikat perangkat cabang (mis. HP kasir hilang) dengan alasan wajib. |
| `POST /seals` | `role <= 4` (bebas sanksi `pos`) | **Ya** | Terbitkan segel Mode 0 (ditandatangani Root KMS) atau daftarkan hasil sinkronisasi Mode 1 ke `crypto_receipt_seals`. Validasi `total_amount > 0` (`400`), keunikan `(party,docType,docNo,rev)` (`409`), dan auto-`SUPERSEDED` revisi lama. |
| `POST /verify` | Semua staf/mitra berizin Verifier | Tidak | Verifikasi 2-tingkat (kripto + pencocokan `crypto_receipt_seals`), tambah `scan_count`, catat `crypto_verify_logs`, dan bila terdeteksi manipulasi/fiktif buat `crypto_fraud_alerts` + `exceptions`. Kembalikan `items_snapshot_json` bila cocok. |
| `POST /seals/:id/redeem` | Kasir / Pemilik `party_id` | **Ya** | Tandai kupon/voucher `AKTIF → REDEEMED` secara atomik (`SELECT ... FOR UPDATE`, mencegah *double-redeem*). |
| `GET /fraud-alerts` | `ADMIN_PUSAT` / Pemilik `party_id` | Tidak | Daftar peringatan percobaan pemalsuan beserta status penindakannya (`OPEN`/`REVIEWED`/`DISMISSED`). |

---

## 7. Keamanan, Mitigasi & Rencana Implementasi Bertahap

| Risiko | Dampak | Mitigasi Wajib |
| :--- | :--- | :--- |
| **Kebocoran Private Key Root** | Penyerang dapat menerbitkan struk palsu sah offline | Private key hanya di KMS/HSM server; rotasi `kid` berkala; mekanisme `REVOKED` instan via trust store. |
| **HP Kasir Offline Hilang / Dicuri** | Pencuri mencetak struk offline palsu atas nama cabang | Kunci perangkat `extractable: false` di browser + masa berlaku pendek (`30 hari`) + pencabutan 1 klik `POST /device-certs/:id/revoke` (`CERT_REVOKED`). |
| **Edit Gambar PNG di Canva lalu Diklaim ke CS** | Salah persetujuan refund/klaim | Segel LSB menaikkan kartu utama ke **MERAH (`PM-CR01`)** + QR membongkar nominal sah + rincian barang DB ditampilkan (`PM-CR05`). |
| **Kupon Fisik Difotokopi & Dipakai 2×** | Kerugian promo berulang | Kunci atomik `SELECT ... FOR UPDATE` pada `POST /seals/:id/redeem` + penolakan `STATUS_CHANGED (REDEEMED)`. |
| **XSS pada Nama Toko / Barang di Struk/Verifier** | Eksekusi skrip di browser petugas | Sanitasi/escape ketat seluruh teks di React/DOM + sanitasi ASCII ESC/POS untuk printer thermal. |
| **Kertas Thermal `RPP02N` Sulit Di-Scan di Cahaya Redup** | Antrean melambat | Uji fisik wajib pada `RPP02N` (skala `4–5 dot/modul`, quiet zone >= 2–4 modul) + *center-crop* kamera otomatis. |

### Urutan Implementasi & Matriks Penerimaan
1. **Tahap 1 — Validasi Fisik Lapangan:** Cetak QR V7–V10 pada `RPP02N` nyata & uji waktu scan kamera HP Android dalam cahaya toko/bazar (< 2 detik).
2. **Tahap 2 — Skema Database (`B18`):** Terapkan migrasi MariaDB & Prisma dari [ERD-CRYPTO-RECEIPT.md](./ERD-CRYPTO-RECEIPT.md) + seed `policy_versions`.
3. **Tahap 3 — Modul Backend (`@ara/api`):** Implementasi codec `SHR1`/Base45/P-256, integrasi KMS/HSM, layanan `seals`, `device-certs`, `verify`, dan eskalasi `fraud_alerts → exceptions`.
4. **Tahap 4 — Modul Frontend V11 Nadia V3 (`@ara/web`):** Integrasi segel QR ke `transaction-documents.tsx` (`D22`) & `pos-thermal` (`B17`), bangun halaman Verifier 100% offline (PWA/SW), dan uji E2E desktop + `899/900px` + HP `390px` + Mode Pesawat.
5. **Kriteria Penerimaan Kunci:**
   - [ ] Seluruh 10 aturan Audit PM (`PM-CR01`–`PM-CR10`) lulus uji otomatis (termasuk `PIXEL_TAMPERED` merah, `BELUM_LUNAS` kuning, `CERT_REVOKED` tidak tertimpa, `409` + `SUPERSEDED`, tolak `Rp0`, dan *reload* offline total).
   - [ ] Zero private key di database maupun bundle frontend produksi.
   - [ ] Isolasi penuh antar-`party_id`, nol *hard delete*, dan nol *overflow* di semua viewport V11.
