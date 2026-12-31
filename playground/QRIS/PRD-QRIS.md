# PRD Teknis — Modul Universal QRIS Statis → Dinamis (Nominal Otomatis)

> **Batas eksperimen.** Usulan di playground memerlukan keputusan terpisah dari pemilik sebelum integrasi. PRD dan ERD Final 3.2 tetap berlaku. QRIS belum diaktifkan di aplikasi maupun database utama.

> **Dokumen Target Implementasi:** SaharaSystem (`ara-innovation`, V11 Nadia V3 / PRD & ERD Final 3.2)  
> **Sumber Validasi Eksperimen:** Prototipe terisolasi `playground/` (teruji unit, integrasi, dan E2E Chromium)  
> **Status Dokumen:** Usulan teknis hasil eksperimen  
> **Tanggal Penyusunan:** 30 Desember 2026  
> **Stack Sistem Utama:** Monorepo `pnpm` (`Node >=24.23.0`), Backend `@ara/api` (**NestJS 11 + Express 5 + Prisma 7 + MariaDB + Sharp**), Frontend `@ara/web` (**React 19 + TypeScript 5.9 + Vite 8 + Tailwind CSS 4 + React Router 7**)

---

## 1. Ringkasan Eksekutif & Prinsip Produk

### 1.1 Masalah Bisnis
Pada sistem SaharaSystem 3.2 saat ini (`apps/web/src/domain.ts`, `apps/web/src/shop.tsx`), transaksi POS (`channel = 'POS'`) hanya mendukung dua metode pembayaran: **`Tunai`** dan **`Transfer`** (manual input rekening + verifikasi mutasi). Di lapangan, mayoritas pembeli ritel dan UMKM membayar menggunakan **QRIS** karena cepat dan lintas bank/e-wallet.

Namun, mewajibkan integrasi API pembayaran langsung (*BI-SNAP* per bank/e-wallet) atau *payment gateway* berbayar sejak awal menimbulkan hambatan berat:
1. Pengguna UMKM/mitra (Cabang, Leader, Agen) sering belum memiliki akses API merchant web, NIB, atau NPWP badan.
2. Sahara sebagai penyedia sistem **tidak boleh menanggung biaya langganan, biaya integrasi, maupun biaya per transaksi** untuk pembayaran milik pengguna.
3. Pengguna sudah memiliki QRIS Merchant masing-masing dari berbagai bank/e-wallet berbeda (BCA, BRI, BNI, Mandiri/Livin' Merchant, BSI, GoPay Merchant, DANA Bisnis, ShopeePay Merchant, OVO Merchant, Nobu, dll.).

### 1.2 Solusi Target: Universal QRIS Statis → Dinamis (Zero-Cost, Provider-Agnostic)
Menghadirkan modul **Universal QRIS** yang **100% bebas penyedia** (tidak terikat ke satu bank atau e-wallet tertentu) dengan prinsip:
1. **Setup 1 Kali per Pihak Penjual (`parties.id`):** Setiap pihak penjual aktif (`ADMIN_PUSAT`, `KEPALA_CABANG`, `LEADER`, `AGEN`) cukup mengunggah **1 gambar/screenshot QRIS Statis Merchant Indonesia** dari bank atau e-wallet mana pun di halaman **Rekening & QRIS Tujuan** (`/bank`).
2. **Validasi Kompatibilitas Ketat + Edukasi Visual:** Sistem menyediakan catatan panduan singkat, tombol **"Lihat Contoh QRIS"**, serta mesin validator EMVCo 12-aturan yang **otomatis menolak QR asal-asalan** (QR transfer pribadi, link URL, QRIS ber-nominal tetap, CRC rusak, non-Indonesia/non-Rupiah) lengkap dengan alasan penolakan dan saran perbaikan.
3. **Generasi QRIS Dinamis Ber-Nominal Otomatis:** Saat transaksi POS, sistem mengubah string QRIS statis milik penjual secara lokal sesuai standar resmi **EMVCo MPM QRIS** (Tag `01=12`, sisipkan Tag `54` nominal Rupiah bulat, hitung ulang Tag `63` `CRC-16/CCITT-FALSE`) dan merendernya menjadi QR Code **ISO/IEC 18004** tajam. Pembeli cukup scan dari aplikasi bank/e-wallet apa pun — **nominal langsung terisi otomatis** tanpa diketik manual.
4. **Dana 100% Langsung ke Akun Penjual, Biaya Sahara Rp0:** Uang masuk langsung ke rekening bank/e-wallet penerbit QRIS milik penjual. Jika ada potongan MDR sesuai ketentuan Bank Indonesia, potongan terjadi langsung di sisi penyedia QRIS milik penjual.
5. **Penyelesaian Terkunci & Transaksional (ACID):** Setelah kasir melihat notifikasi dana masuk di HP/soundbox toko, kasir menekan **1 tombol konfirmasi** (dengan opsi unggah bukti foto sesuai kebijakan) → sistem mengeksekusi pelunasan, pemotongan stok, pencatatan jurnal keuangan, dan pembuatan struk secara atomik dan idempoten.

### 1.3 Batasan Ruang Lingkup (*Scope & Non-Goals*)

| Kategori | Cakupan |
| :--- | :--- |
| **In-Scope (Fase 1 — Wajib)** | Manajemen Profil QRIS Universal per `party_id` (upload gambar + paste kode + multi-profil + default + arsip), validator EMVCo 12-aturan, modal Contoh QRIS, metode `QRIS` di POS (`pos` → `sale` → `receipt/:id`), generator QRIS Dinamis + SVG + TTL timer, konfirmasi 1 klik (opsional bukti foto), integrasi `orders`/`invoices`/`invoice_revisions`/`settlements`/`stock_moves`/`money_events`/`audit_events`, cetak struk thermal 58mm/PDF/PNG, ekspor CSV/Excel. |
| **In-Scope (Fase 2 — Terencana di PRD & ERD)** | Tampilan QRIS Dinamis pada halaman Invoice pesanan non-POS (`order/:id`, sinkron dengan `invoice_revisions.rev`) + unggah bukti bayar pembeli (`payment_proofs`), serta slot ekstensi `provider_mode` untuk integrasi API *BYO-Key* (BI-SNAP / Payment Gateway) di masa depan tanpa perubahan skema destruktif. |
| **Out-of-Scope (Non-Goals)** | Pembacaan notifikasi HP pihak ketiga (*MacroDroid/listener*), scraping akun bank/e-wallet, penyimpanan dana (*escrow/holding*) oleh Sahara, dan jaminan *single-use* di sisi server bank pada mode konversi statis lokal. |

---

## 2. Konteks Arsitektur & Aturan Bisnis SaharaSystem 3.2

### 2.1 Peta Peran (*RBAC*) & Kepemilikan Data (`parties`)
Mengacu pada `apps/api/prisma/schema.prisma` (`B01`, `B02`, `B03`), `apps/web/src/domain.ts`, dan `apps/web/src/navigation.ts`:

| Peran Bisnis | Indeks Persona Web | Memiliki `parties.id` Penjual? | Boleh Kelola QRIS Sendiri (`/bank`)? | Boleh Transaksi POS QRIS? | Boleh Melihat QRIS Pihak Lain? |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `ADMIN_PUSAT` | `0` | Ya (`CENTRAL`) | **Ya** (QRIS Pusat) | **Ya** | Hanya melihat status/metadata audit (tanpa mengubah QRIS milik mitra kecuali ada izin `BUSINESS_ADMIN` + alasan audit) |
| `KEPALA_CABANG` | `1` | Ya (`BRANCH`) | **Ya** (QRIS Cabang) | **Ya** | **Tidak** (isolasi ketat ke `party_id` cabang sendiri) |
| `LEADER` | `2` | Ya (`MEMBER`) | **Ya** (QRIS Pribadi/Toko Leader) | **Ya** | **Tidak** (Leader tidak boleh melihat nominal/keuangan/QRIS bawahan) |
| `AGEN` (Terafiliasi) | `3` | Ya (`MEMBER`) | **Ya** (QRIS Toko Agen) | **Ya** | **Tidak** |
| `AGEN` (Independen) | `4` | Ya (`MEMBER`) | **Ya** (QRIS Toko Agen) | **Ya** | **Tidak** |
| `SUPPLIER` | `5` | Ya (`SUPPLIER`) | **Tidak** (PO dibayar via `bank_accounts`) | **Tidak** | **Tidak** |
| `PELANGGAN` | `6` | Opsional (Pembeli) | **Tidak** | **Tidak** (hanya pembeli) | Hanya melihat QRIS dinamis *saat membayar invoice resmi* pada Fase 2 |

### 2.2 Penegakan Sanksi, Pembatasan & Izin Petugas
1. **Sanksi & Pembatasan (`sanctions` + `restrictions`):**
   - Jika akun memiliki pembatasan aktif pada aksi `pos` (`blocked(a, 'pos')`), tombol pembuatan `qris_charges` untuk POS dan konfirmasi pembayaran POS **wajib ditolak (`403 FORBIDDEN`)**.
   - Jika akun dibatasi pada `bank` atau `account` tidak berstatus `ACTIVE` (atau `archived`), mutasi `qris_profiles` **wajib ditolak (`403 FORBIDDEN`)**.
2. **Izin Petugas (`staff_grants` + `permissions`):**
   - Untuk operasional Pusat/Cabang yang mendelegasikan petugas:
     - Kelola profil QRIS (`CREATE`, `SET_DEFAULT`, `ARCHIVE`): membutuhkan kepemilikan `party_id` **atau** grant `BUSINESS_ADMIN` / `FINANCE` sesuai cakupan `party_id`.
     - Buat & konfirmasi tagihan QRIS POS: membutuhkan akses POS (`BRANCH_SALES` / peran pemilik `party_id` dengan `role <= 4`).
     - Audit & laporan rekonsiliasi/MDR QRIS: membutuhkan `FINANCE` atau pemilik `party_id`.
3. **Penguncian Saat Belum Disetup (*Strict Unconfigured Guard*):**
   - Apabila `party_id` penjual belum memiliki satu pun `qris_profiles` berstatus `ACTIVE`:
     - Di UI POS (`/sale`): opsi metode **`QRIS`** dalam keadaan **`disabled`** (`aria-disabled="true"`) disertai banner peringatan dan tombol pintas **"Atur QRIS di Rekening Tujuan"** (`/bank`).
     - Di Backend (`POST /api/v1/qris/charges`): wajib menolak dengan `400 BAD_REQUEST` (`QRIS_NOT_CONFIGURED`).

---

## 3. Arsitektur Teknis & Pemetaan Modul Monorepo

### 3.1 Struktur Modul Backend (`apps/api/src/qris/`)
Dibangun sebagai modul NestJS mandiri yang terhubung ke Prisma (`PrismaService`) dan modul inti (`Orders`, `Settlements`, `Inventory`, `Finance`, `Files`, `Audit`):

```text
apps/api/src/qris/
├── qris.module.ts                  # Registrasi controller, service, dan dependency
├── qris.controller.ts              # Endpoint REST /api/v1/qris/*
├── qris-profiles.service.ts        # CRUD, validasi, upload gambar (sharp), default, arsip
├── qris-charges.service.ts         # Generate dinamis, TTL, konfirmasi ACID, cancel, expire
├── qris-emvco.engine.ts            # Pure TS: TLV parser/serializer, CRC16, 12-rule validator, dynamic builder
├── qris-encoder.engine.ts          # Pure TS: ISO/IEC 18004 QR SVG encoder (V1-V16 ECC-L)
├── qris-image-decoder.service.ts   # Decode gambar di server via sharp (grayscale + crop) -> jsQR fallback
├── qris-acquirer.registry.ts       # Pemetaan reverse-domain EMVCo -> label bank/e-wallet Indonesia
├── qris-policy.service.ts          # Pembacaan policy_versions (TTL, MDR UMI/Reguler, proof_mode, max_profiles)
├── dto/
│   ├── validate-qris.dto.ts
│   ├── create-qris-profile.dto.ts
│   ├── update-qris-profile.dto.ts
│   ├── create-qris-charge.dto.ts
│   └── confirm-qris-charge.dto.ts
└── __tests__/
    ├── qris-emvco.engine.spec.ts
    ├── qris-profiles.integration.spec.ts
    └── qris-charges.integration.spec.ts
```

### 3.2 Struktur Modul Frontend (`apps/web/src/`)
Mengikuti gaya komponen bertipe React 19 + V11 Nadia V3 (`ui.tsx`, `styles.css`, `ikon.ts`):

```text
apps/web/src/
├── qris/
│   ├── emvco.ts                    # Shared/mirror pure TS validator untuk umpan balik instan di browser
│   ├── image-decoder.ts            # Offline multi-pass image QR decoder (BarcodeDetector + jsQR)
│   ├── QrisSettingsSection.tsx     # Panel Pengaturan QRIS di halaman /bank (upload, daftar profil, arsip)
│   ├── QrisExampleModal.tsx        # Modal visual "Lihat Contoh QRIS" (mockup resmi + tabel Cocok vs Ditolak)
│   ├── QrisPosStage.tsx            # Tampilan QR dinamis di /sale (countdown TTL, konfirmasi 1 klik, bukti opsional)
│   └── QrisRejectionAlert.tsx      # Komponen alert penolakan terstruktur (alasan + saran perbaikan)
├── domain.ts                       # Ekstensi tipe Account/Order (`method: 'Tunai' | 'Transfer' | 'QRIS'`, `qrisProfile`)
├── people.tsx                      # Integrasi QrisSettingsSection ke rute `bank` ("Rekening & QRIS tujuan")
├── shop.tsx                        # Integrasi opsi `QRIS` + QrisPosStage ke `Checkout` (`sale`) & `OrderPage`
├── documents.tsx                   # Dukungan label `QRIS (<Penyedia>)` pada struk 58mm, PDF, dan salinan PNG
└── finance.ts                      # Pengelompokan ringkasan pemasukan & estimasi MDR informatif untuk QRIS
```

> **Catatan Konvensi Kode:** Pada `apps/web/src/domain.ts`, seluruh nominal Rupiah menggunakan `bigint` (integer tanpa desimal), dan pada `@ara/api` + MariaDB menggunakan `BigInt` (`BIGINT` SQL). Algoritma `buildDynamicQris` **wajib menerima `bigint` (atau integer aman `> 0n`)** agar konsisten 100% dengan sistem utama.

---

## 4. Spesifikasi Mesin Universal QRIS EMVCo (Algoritma Inti)

### 4.1 Pipeline Pembacaan Gambar QRIS (*Dual-Layer Decoding*)
Agar gambar hasil screenshot HP (rasio tinggi 9:20, resolusi 1080×2400, ada header warna/teks bank, atau latar belakang agak gelap) tetap terbaca mulus:

1. **Lapisan 1 — Browser Client (`apps/web/src/qris/image-decoder.ts`):**
   - Validasi awal file: hanya `image/png`, `image/jpeg`, `image/webp`, maksimal **4 MB**.
   - Coba `window.BarcodeDetector({ formats: ['qr_code'] })` bila tersedia di browser.
   - Jika tidak tersedia atau gagal, jalankan **`jsQR`** (bundled lokal, **0 CDN eksternal** sesuai prinsip kemandirian V11) secara *multi-pass* di `<canvas>` putih:
     1. Skala penuh maks `1400px` (`dontInvert`)
     2. Skala `900px` (`dontInvert`)
     3. Crop vertikal tengah `12%–88%` tinggi, maks `1000px` (`dontInvert`) — khusus screenshot aplikasi bank/e-wallet dengan header & footer tebal
     4. Crop fokus tengah `8%–92%` lebar × `18%–82%` tinggi, maks `900px` (`attemptBoth`)
     5. Skala `600px` (`attemptBoth`) — menangani gambar terlalu besar/ber-noise
2. **Lapisan 2 — Server Verification & Fallback (`apps/api/src/qris/qris-image-decoder.service.ts`):**
   - Saat file gambar diunggah ke server untuk disimpan di tabel `files`, server **wajib** memverifikasi *magic bytes* file gambar, melakukan re-encode aman lewat **`sharp`** (menghapus metadata EXIF/GPS & membatasi dimensi maksimal `1600×1600`), lalu dapat melakukan *server-side decode* sebagai verifikasi silang bahwa payload teks yang dikirim benar-benar berasal dari gambar tersebut (jika diunggah via mode gambar).

### 4.2 Matriks 12 Aturan Validasi Kompatibilitas Ketat (`validateQrisCompatibility`)
Setiap payload yang masuk (baik dari hasil decode gambar maupun tempel teks manual) **wajib lolos 12 pemeriksaan berurutan** di client maupun di server. Jika gagal pada aturan mana pun, sistem **menolak penyimpanan (`400`)** dan mengembalikan `{ compatible: false, code, reason, hint }`:

| No | `code` (Error Code) | Kondisi Penolakan Teknis | Pesan Penolakan (`reason`) | Saran Perbaikan (`hint`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `QRIS_EMPTY` | String kosong setelah `.trim()` | Kode QRIS masih kosong. | Unggah foto/screenshot QRIS Merchant kamu atau tempel kode teks `000201...`. |
| 2 | `QRIS_LINK_OR_PERSONAL` | Diawali skema URL/deeplink (`https://`, `http://`, `www.`, `mailto:`, `tel:`, `wifi:`, `dana:`, `gojek:`, `shopee:`, `whatsapp:`, `upi:`) | Ini adalah QR tautan/link aplikasi atau QR transfer pribadi, bukan QRIS Merchant resmi. | Unggah gambar QRIS Toko/Usaha yang berlogo resmi QRIS (bukan menu *"Terima Uang"* akun personal). |
| 3 | `QRIS_NOT_EMVCO` | Tidak diawali `000201` (EMVCo Payload Format Indicator v01) | Format QR ini bukan standar QRIS Indonesia (`EMVCo 000201`). | Pastikan gambar adalah QRIS Merchant/Bisnis resmi, bukan barcode produk, QR Wi-Fi, atau teks biasa. |
| 4 | `QRIS_MALFORMED_TLV` | Gagal parsing TLV 2-digit Tag + 2-digit Length + Value, panjang terpotong, atau panjang tidak numerik | Struktur data QRIS rusak atau terpotong. | Gunakan gambar asli hasil unduh/screenshot penuh dari aplikasi bank/e-wallet kamu. |
| 5 | `QRIS_INVALID_CRC` | Tag terakhir bukan `63`, panjang nilai bukan 4 hex, atau `crc16Ccitt(bodyWithoutLast4) !== tag63` | Kode pengaman (`CRC16`) pada QRIS tidak cocok — data rusak atau pernah diubah. | Unduh ulang gambar QRIS asli langsung dari aplikasi merchant bank/e-wallet lalu unggah kembali. |
| 6 | `QRIS_DYNAMIC_NOT_ALLOWED` | Tag `01 === '12'` **atau** Tag `54` (Transaction Amount) sudah ada pada payload | Ini adalah QRIS Dinamis / sekali pakai yang sudah terkunci nominalnya (`RpX`). | Sistem membutuhkan **QRIS Statis** (pajangan toko kosongan tanpa nominal) agar kasir bisa mengisi nominal otomatis. |
| 7 | `QRIS_MISSING_MERCHANT_ACCOUNT` | Tidak ada satu pun Tag `26..51` yang memiliki sub-TLV Tag `00` (Globally Unique Identifier / domain penyedia) | Data rekening merchant (`Tag 26–51`) tidak ditemukan pada QR ini. | Pastikan ini adalah QRIS Merchant/Usaha resmi, bukan QR akun personal. |
| 8 | `QRIS_INVALID_MCC` | Tag `52` kosong, bukan 4 digit angka, atau bernilai `'0000'` | QR ini tidak memiliki kode kategori usaha/merchant (`MCC`) yang valid. | Kemungkinan ini QR transfer pribadi (`P2P`). Gunakan QRIS resmi yang terdaftar sebagai Merchant/Bisnis. |
| 9 | `QRIS_NON_INDONESIA` | Tag `58` (Country Code) tidak sama dengan `'ID'` (case-insensitive) | QR ini bukan QRIS Indonesia (kode negara terdeteksi: `<country>`). | Sistem Sahara hanya mendukung QRIS resmi Indonesia (`ID`). |
| 10 | `QRIS_NON_IDR` | Tag `53` (Transaction Currency) ada dan tidak sama dengan `'360'` (ISO 4217 IDR) | Mata uang QR ini bukan Rupiah/IDR (kode: `<currency>`). | Gunakan QRIS Merchant Indonesia bermata uang Rupiah (`360`). |
| 11 | `QRIS_MISSING_MERCHANT_NAME` | Tag `59` (Merchant Name) kosong setelah `.trim()` | Nama toko/merchant (`Tag 59`) kosong pada QRIS ini. | Pastikan gambar QRIS berasal dari akun merchant resmi yang memiliki nama toko. |
| 12 | `QRIS_CONVERSION_INCOMPATIBLE` | Panjang payload `> 500` karakter (melampaui batas aman QR V16-L setelah penambahan Tag `54`), **atau** uji coba `buildDynamicQris(clean, 1000n)` gagal re-parse / CRC tidak valid | QRIS ini tidak kompatibel untuk pengisian nominal otomatis. | Coba unggah gambar QRIS statis lain dari bank atau e-wallet merchant kamu. |

> **Aturan Preservasi Karakter Kritis (Temuan Empiris Playground):**  
> Saat membersihkan input `staticQrisPayload`, **HANYA hapus karakter baris baru (`[\r\n]+`) dan spasi di ujung awal/akhir (`.trim()`)**. **DILARANG keras** menghapus spasi di tengah string (`\s+`) karena Tag `59` (Merchant Name, mis. `WARUNG KOPI JAYA`) dan Tag `60` (Merchant City, mis. `JAKARTA SELATAN`) menyimpan panjang byte eksplisit termasuk spasi!

### 4.3 Ekstraksi Metadata Otomatis & Pemetaan Penyedia (`qris-acquirer.registry.ts`)
Dari payload statis yang valid, sistem mengekstrak secara otomatis:
- **`acquirer_domain`:** Subtag `00` pertama pada Tag `26..50` (fallback `ID.CO.QRIS.WWW` dari Tag `51`).
- **`acquirer_label`:** Pemetaan otomatis domain reverse-DNS ke nama ramah pengguna (BCA, BRI, BNI, Bank Mandiri, BSI, CIMB Niaga, PermataBank, Nobu Bank, BTPN/Jenius, Bank Jago, SeaBank, Danamon, Maybank, OCBC, BTN, Bank Mega, Bank Sinarmas, DANA Bisnis, GoPay Merchant, ShopeePay Merchant, OVO Merchant, LinkAja, Midtrans, Xendit, DOKU, Finpay, Alto, Artajasa, Jalin, Rintis; fallback nama domain asli atau `QRIS Nasional`).
- **`nmid`:** Subtag `02` dari Tag `51` (National Merchant ID, mis. `ID1023456789012`).
- **`merchant_pan` (dimasking / hash opsional):** Subtag `01` dari Tag `26..50` — cukup disimpan hash/prefix bila diperlukan deteksi duplikat, **tidak pernah ditampilkan mentah** ke pembeli.
- **`merchant_name` (Tag `59`), `merchant_city` (Tag `60`), `mcc` (Tag `52`), `postal_code` (Tag `61`), `merchant_criteria` (Subtag `03` pada Tag `26..51`, mis. `UMI`, `UKE`, `UME`, `UBE`, `URE`).**
  - *Bonus Cerdas:* Subtag `03` (`UMI` vs lainnya) dapat dipakai sebagai **rekomendasi awal** kategori MDR (`umi` vs `regular`) saat user pertama kali mengunggah QRIS!

### 4.4 Algoritma Konversi Statis → Dinamis (`buildDynamicQris`)
Input: `staticPayload: string`, `amountIdr: bigint` (`amountIdr > 0n` dan `amountIdr <= 10_000_000_000n`).
Langkah deterministik:
1. Parse top-level TLV (`parseEmvTlv`).
2. Buang Tag `54` (jika ada) dan Tag `63` (CRC lama).
3. Ubah nilai Tag `01` menjadi `'12'` (Dynamic Point of Initiation). Jika Tag `01` tidak ada, sisipkan `{ tag: '01', value: '12' }` tepat setelah Tag `00`.
4. Sisipkan `{ tag: '54', value: amountIdr.toString() }` (Rupiah bulat tanpa desimal, sesuai praktik QRIS Indonesia) tepat setelah Tag `53` (Currency), atau sebelum Tag `58` jika Tag `53` absen.
5. Pertahankan seluruh tag merchant lainnya (`26..51`, `52`, `53`, `55..57` jika ada, `58`, `59`, `60`, `61`, `62`) secara **utuh byte-per-byte**.
6. Serialisasi ulang TLV lalu tambahkan sufiks `'6304'`.
7. Hitung `crc = crc16Ccitt(body)` (polinomial `0x1021`, initial `0xFFFF`, 4 karakter HEX huruf besar).
8. Kembalikan `${body}${crc}`.

### 4.5 Encoder QR SVG ISO/IEC 18004 (`qris-encoder.engine.ts`)
- Mode: **Byte Mode**, Error Correction Level **L**, Versi **1–16** (kapasitas hingga 586 byte data — cukup untuk seluruh QRIS Indonesia).
- Output: SVG vektor tajam (`shape-rendering="crispEdges"`, latar belakang putih `#ffffff`, modul hitam `#000000`, *quiet zone* wajib minimal **4 modul** di semua sisi agar 100% terbaca kamera HP di cahaya redup).
- **Tidak menyimpan gambar QR dinamis ke disk/S3:** SVG dihasilkan *on-the-fly* di memori (~1 ms) saat ditampilkan atau di-rehydrate dari `qris_charges.dynamic_payload` selama status `PENDING`.

---

## 5. Alur Bisnis & State Machine End-to-End

### 5.1 State Machine `qris_profiles` & `qris_charges`

```mermaid
stateDiagram-v2
    direction LR
    [*] --> ACTIVE : Upload & Lolos 12 Aturan Validasi
    ACTIVE --> INACTIVE : Nonaktifkan sementara
    INACTIVE --> ACTIVE : Aktifkan kembali
    ACTIVE --> ARCHIVED : Arsipkan / Ganti QRIS (Soft-Archive)
    INACTIVE --> ARCHIVED : Arsipkan permanen
    ARCHIVED --> [*]
```

```mermaid
stateDiagram-v2
    direction LR
    [*] --> PENDING : Kasir buat QRIS (Nominal = total_due)
    PENDING --> PAID : Kasir klik "Uang Sudah Masuk" (ACID Settlement)
    PENDING --> CANCELLED : Kasir batalkan / ubah keranjang / ganti metode
    PENDING --> EXPIRED : Waktu TTL habis (default 5 menit)
    EXPIRED --> PAID_LATE_REVIEW : Pembeli tetap bayar terlambat (flagged ke exceptions)
    CANCELLED --> PAID_LATE_REVIEW : Pembeli scan foto QR lama setelah batal
    PAID --> VOIDED : Void / Refund transaksi induk
```

### 5.2 Alur A — Pengaturan QRIS di Halaman `/bank` (*Setup 1×*)
1. Pengguna (`role <= 4`) membuka **Akun Saya → Rekening & QRIS Tujuan** (`/bank`).
2. Sistem menampilkan daftar profil QRIS aktif milik `party_id` pengguna (jika ada), kotak **Catatan Penting**, tombol **"Lihat Contoh QRIS"**, dan zona unggah gambar (klik / *drag-and-drop*) serta kolom opsional tempel teks `000201...`.
3. Pengguna memilih gambar screenshot/foto QRIS:
   - Browser men-decode gambar secara offline dan langsung menjalankan 12 aturan validasi.
   - Jika gagal decode atau tidak kompatibel → tampil `QrisRejectionAlert` berwarna merah berisi **Alasan Penolakan** + **Saran Perbaikan** + tombol pintas **"Lihat Contoh QRIS"**. Tidak ada request mutasi ke server.
   - Jika lolos → frontend mengirim file gambar + payload ke `POST /api/v1/qris/profiles`.
4. Backend menyimpan gambar asli ke tabel `files` (melalui pipeline aman `sharp`), memvalidasi ulang 12 aturan di server, mengekstrak metadata (`merchant_name`, `acquirer_domain`, `acquirer_label`, `nmid`, `mcc`, `merchant_criteria`), mengecek duplikat `payload_digest` aktif di `party_id` yang sama, lalu menyimpan baris `qris_profiles` (`status = 'ACTIVE'`, otomatis `is_default = true` bila ini profil aktif pertama).
5. Backend menulis `audit_events` (`operation = 'QRIS_PROFILE_CREATED'`), lalu mengembalikan state profil terbaru. UI menampilkan konfirmasi hijau **`✓ QRIS aktif`** beserta kartu profil merchant.
6. **Multi-Profil (Terkontrol Policy):** Melalui `policy_versions` (`key_name = 'qris.max_active_profiles_per_party'`, default `3`), satu pihak penjual boleh menyimpan lebih dari 1 QRIS (mis. BCA dan GoPay Merchant), mengatur 1 sebagai **Utama (`is_default`)**, dan mengarsipkan profil lama (`status = 'ARCHIVED'`) tanpa pernah menghapus baris historis (`onDelete: Restrict`).

### 5.3 Alur B — Transaksi POS dengan QRIS (`pos` → `sale` → `receipt/:id`)
1. Kasir memasukkan produk ke keranjang POS (`till`), memilih `pos_source` (`Kasir`, `WhatsApp`, `Event`, `Offline`), lalu membuka halaman `/sale`.
2. Pada pemilih metode bayar (`Tunai`, `Transfer`, `QRIS`):
   - Jika `party_id` penjual belum punya `qris_profiles` berstatus `ACTIVE` → tombol `QRIS` **`disabled`** + banner peringatan + tautan ke `/bank`.
   - Jika sudah punya → tombol `QRIS` aktif. Bila ada >1 profil aktif, tampil dropdown/pill pemilih profil QRIS (otomatis memilih `is_default`).
3. Kasir klik **"Buat QRIS Pembayaran"**:
   - Frontend mengirim `POST /api/v1/qris/charges` dengan header `Idempotency-Key` (`request_keys`), `qris_profile_id`, `pos_source`, dan daftar item keranjang (atau `order_id` bila order sudah terbentuk).
   - Dalam transaksi database, backend:
     1. Memvalidasi stok tersedia (`balances.good - balances.held >= qty`) dan kesesuaian harga terbaru (`price_values`).
     2. Membuat `orders` (`channel = 'POS'`, `state = 'AWAITING_PAYMENT'`), `order_lines`, `reservations` (menahan stok sementara agar tidak dibeli kasir lain bersamaan!), `invoices`, `invoice_revisions` (`rev = 1`, `due = total_due`), dan `qris_charges` (`status = 'PENDING'`, `amount = total_due`, `expires_at = now + ttl_seconds`).
     3. Menghasilkan `dynamic_payload` dan merender SVG QR.
4. Layar kasir menampilkan **QR Stage**: Nama Toko, Penyedia/Bank, QR SVG tajam, Nominal besar (`RpX`), Referensi (`QR-...`), dan **timer mundur** (default `05:00`).
5. Pembeli men-scan QR menggunakan bank/e-wallet apa pun → nominal langsung terisi → pembeli menyelesaikan pembayaran → dana masuk langsung ke rekening/e-wallet penjual.
6. **Konfirmasi Kasir (1 Klik):**
   - Begitu notifikasi uang masuk terdengar/terlihat di HP/soundbox toko, kasir klik **"✓ Uang Sudah Masuk — Selesaikan & Cetak Struk"**.
   - Jika kebijakan `qris.pos_proof_mode` = `OPTIONAL` atau `REQUIRED`, tersedia input kamera/unggah foto bukti pembayaran (`payment_proofs`) tepat di atas tombol konfirmasi.
   - Backend memproses `POST /api/v1/qris/charges/:id/confirm` dalam **1 transaksi ACID MariaDB**:
     1. `SELECT ... FROM qris_charges WHERE id = ? FOR UPDATE`
     2. Jika sudah `PAID` → kembalikan respons sukses idempoten (tidak memotong stok atau mencatat jurnal 2×!).
     3. Jika bukan `PENDING` → tolak (`409 CONFLICT`). Jika `now() > expires_at` → ubah ke `EXPIRED` dan tolak (`409 QRIS_CHARGE_EXPIRED`) dengan opsi *override* review hanya bila ada alasan eksplisit.
     4. Validasi `qris_charges.amount === invoice_revisions.due`.
     5. Insert `settlements` (`invoice_id`, `revision_id`, `qris_charge_id`, `proof_id`, `method = 'QRIS_DYNAMIC'`, `cash_amount = due`, `credit_amount = 0`, `verified_by = actor.id`, `paid_at = now()`).
     6. Lepaskan `reservations` (`status = 'CONSUMED'`), kurangi `balances.good`, hitung HPP rata-rata tertimbang (`balances.avg_cost`), insert `stock_moves` (`event_key = 'POS_SALE:<order_id>:<line_id>'`) dan `cost_issues`.
     7. Insert `money_events` (`category = 'POS_QRIS_SALE'`, `event_key = 'SETTLE:<settlement_id>'`, `delta = +due`, `order_id`, `settlement_id`).
     8. Update `qris_charges.status = 'PAID'`, `orders.state = 'COMPLETED'`, `orders.completed_at = now()`, `invoices.status = 'PAID'`, `invoice_revisions.status = 'PAID'`.
     9. Insert `order_events` dan `audit_events` (`QRIS_CHARGE_CONFIRMED`).
7. Frontend langsung mengosongkan keranjang POS, menampilkan konfirmasi sukses, dan menavigasi ke halaman **Struk** (`/receipt/:orderId`) siap cetak thermal 58mm / PDF / PNG.
8. **Pembatalan / Kedaluwarsa:**
   - Jika kasir klik **"Batalkan Tagihan QR"** atau timer `expires_at` habis (via lazy check + background worker setiap 60 detik): `qris_charges.status` → `CANCELLED` / `EXPIRED`, `reservations` dilepas (`status = 'RELEASED'`), `balances.held` dikembalikan ke `available`, dan `orders.state` → `CANCELLED` (untuk draft POS yang belum dibayar). QR pada layar kasir langsung ditutup otomatis.

### 5.4 Alur C — Integrasi Pesanan Reguler / Invoice Non-POS (Fase 2)
- Pada pesanan non-POS (`channel IN ('CATALOG', 'RESTOCK', 'WEB')`) ketika penjual menerbitkan invoice (`stage = 'Menunggu pembayaran'`) dan penjual memiliki `qris_profiles` aktif:
  - Halaman `/order/:id` menampilkan tab/opsi **Bayar via Transfer Bank** (`bank_accounts`) dan **Bayar via QRIS** (men-generate `qris_charges` yang terikat ke `invoice_revisions.id` aktif dengan nominal `invoice_revisions.due`).
  - **Invarian Revisi Invoice:** Jika ongkir diubah atau voucher restok cabang dialokasikan sehingga `invoice_revisions.rev` naik (`v1` → `v2`), seluruh `qris_charges` milik revisi lama (`v1`) **wajib otomatis berstatus `SUPERSEDED`** dan tidak bisa dipakai lagi; sistem membuat QRIS baru untuk `v2` sesuai `due` terbaru.
  - Pembeli tetap mengunggah bukti bayar (`payment_proofs`) → status menjadi `Verifikasi` → penjual memverifikasi → mencatat `settlements` (`method = 'QRIS_DYNAMIC'`).

### 5.5 Void, Retur & Refund Transaksi QRIS
- **Retur / Refund:** Mengikuti penuh alur SaharaSystem 3.2 (`returns`, `return_lines`, `refunds`, `money_events` reversal). Karena QRIS konversi lokal tidak memiliki API auto-refund ke bank, refund dilakukan via transfer bank manual dan dicatat di `refunds` (`evidence_id`, `bank_entry_id`) sebagaimana aturan PRD 3.2.
- **Void / Koreksi Kasir (jika diizinkan oleh kebijakan Pusat/Cabang):** Membalik `stock_moves` (`reverses_id`), membuat `money_events` reversal (`reversal_id`), menandai `qris_charges.status = 'VOIDED'`, dan menulis `audit_events` lengkap dengan `reason` wajib.

---

## 6. Kontrak REST API (`@ara/api` NestJS)

Seluruh endpoint berada di bawah prefix `/api/v1/qris`, dilindungi `SessionAuthGuard` + `SanctionGuard` + `PartyScopeGuard`.

| Method & Path | Aktor / Izin | `Idempotency-Key` | Fungsi & Respons Utama |
| :--- | :--- | :---: | :--- |
| `POST /api/v1/qris/validate` | `role <= 4` | Tidak | Validasi kompatibilitas 12 aturan (menerima `payload` teks atau `multipart/form-data` gambar) tanpa menyimpan. Return `200 { compatible: true, info }` atau `400 { compatible: false, code, reason, hint }`. |
| `GET /api/v1/qris/profiles` | `role <= 4` (scope `party_id` sendiri; `ADMIN_PUSAT` boleh filter `?partyId=`) | Tidak | Daftar profil QRIS (`ACTIVE`/`INACTIVE`, opsional `?includeArchived=true`) beserta status kesiapan (`isConfigured`, `activeCount`, `maxAllowed`). |
| `POST /api/v1/qris/profiles` | Pemilik `party_id` / `BUSINESS_ADMIN` / `FINANCE` | **Ya** | Unggah gambar (`multipart/form-data`) +/atau `staticPayload` + `label` + `displayName`. Validasi 12 aturan, simpan gambar ke `files`, buat `qris_profiles`, audit log. Return `201`. |
| `PATCH /api/v1/qris/profiles/:id` | Pemilik `party_id` / `BUSINESS_ADMIN` | Tidak | Ubah `label`, `displayName`, `businessTier` (`UMI`/`REGULAR`), `isDefault`, atau toggle `ACTIVE`/`INACTIVE`. |
| `DELETE /api/v1/qris/profiles/:id` | Pemilik `party_id` / `BUSINESS_ADMIN` | Tidak | **Soft-archive** (`status = 'ARCHIVED'`, `archived_at = now()`). Ditolak (`409`) jika masih ada `qris_charges` berstatus `PENDING` pada profil tersebut. |
| `POST /api/v1/qris/charges` | `role <= 4` (bebas sanksi `pos`) | **Ya** | Buat tagihan QRIS Dinamis untuk POS (atau `revisionId` Fase 2). Return `201 { charge, qrSvg, qrVersion, expiresAt, orderId, invoiceId }`. |
| `GET /api/v1/qris/charges/:id` | Pemilik `seller_id` (atau `buyer_id` di Fase 2) | Tidak | Ambil detail & status terbaru (otomatis mengevaluasi `EXPIRED` jika lewat `expires_at`), termasuk `qrSvg` bila masih `PENDING`. |
| `POST /api/v1/qris/charges/:id/confirm` | Pemilik `seller_id` (bebas sanksi `pos`) | **Ya** | Konfirmasi lunas 1 klik (opsional `proofFileId`, `note`). Eksekusi ACID: `settlements` + `stock_moves` + `cost_issues` + `money_events` + `orders=COMPLETED`. Idempoten jika sudah `PAID`. |
| `POST /api/v1/qris/charges/:id/cancel` | Pemilik `seller_id` | Tidak | Batalkan tagihan `PENDING`, lepas `reservations`, tutup QR di layar. Return `200`. |
| `POST /api/v1/qris/charges/:id/flag-late` | Pemilik `seller_id` / `FINANCE` | **Ya** | Catat kejadian pembeli tetap membayar setelah QR `EXPIRED`/`CANCELLED` → buat tiket di tabel `exceptions` (`kind = 'QRIS_LATE_PAYMENT'`) agar keuangan menindaklanjuti (buat pesanan baru atau refund). |

### Contoh Payload Respons Penolakan Validasi (`HTTP 400`)
```json
{
  "compatible": false,
  "code": "QRIS_DYNAMIC_NOT_ALLOWED",
  "reason": "Ini adalah QRIS Dinamis / sekali pakai yang sudah terkunci nominalnya (Rp15.000).",
  "hint": "Sistem membutuhkan QRIS Statis (pajangan toko kosongan tanpa nominal) agar kasir bisa mengisi nominal otomatis.",
  "traceId": "trc_01JXYZ..."
}
```

---

## 7. Integrasi Keuangan, Estimasi MDR & Pelaporan

1. **Prinsip Pembukuan (`money_events` & `apps/web/src/finance.ts`):**
   - `settlements.cash_amount` dan `money_events.delta` mencatat **nilai bruto penuh** yang dibayar pembeli (`orders.total_due`, `BigInt`).
   - Penjualan POS QRIS masuk ke kategori margin penjualan pribadi (`personal` di `finance.ts`, sama dengan POS Tunai/Transfer) dan terpisah tegas dari potensi keuntungan jaringan (`potential_entries`) serta voucher restok cabang (`credit_lots`).
2. **Estimasi MDR QRIS Bank Indonesia (Informatif & Berversi di `policy_versions`):**
   - Disimpan sebagai kolom informatif `estimated_mdr_amount` pada `qris_charges` (dan direkap pada laporan Keuangan / CSV / Excel):
     - `UMI` (Usaha Mikro): `0%` untuk transaksi `<= Rp500.000`; `0,3%` untuk `> Rp500.000`.
     - `REGULAR` (Non-UMI / PT / CV): `0%` untuk `<= Rp100.000`; `0,7%` untuk `> Rp100.000`.
   - Nilai ambang & persentase diambil dari `policy_versions` (`key_name = 'qris.mdr_schedule'`) sehingga bila Bank Indonesia mengubah tarif MDR di masa depan, Pusat cukup menerbitkan revisi policy baru tanpa mengubah kode atau merusak angka historis!
3. **Struk Thermal 58mm, PDF, PNG & Ekspor (`documents.tsx`, ExcelJS):**
   - Label metode bayar pada struk & ekspor: **`QRIS (<acquirer_label>)`** (mis. `QRIS (BRI)`, `QRIS (BCA)`, `QRIS (GoPay Merchant)`), menampilkan referensi `QR-...` dan nama merchant QRIS.

---

## 8. Spesifikasi UI/UX (Kepatuhan V11 Nadia V3)

Wajib mematuhi `design-procedure/design.md` (warna tema Sahara `#00664d` / `#172d27`, font **Inter lokal**, ikon **Lucide**, *responsive container* dan breakpoint **`899px / 900px`**, fokus dialog, *safe area*, *reduced motion* — **bukan** gaya Neumorphism playground):

1. **Halaman `/bank` ("Rekening & QRIS Tujuan"):**
   - Mempertahankan form rekening bank yang ada di bagian atas, ditambah kartu **`QRIS Merchant Toko (Universal)`** tepat di bawahnya.
   - Berisi:
     - Badge status (`Belum disetup` / `Aktif · <Jumlah> QRIS`).
     - Kotak Catatan Penting + tombol sekunder **`Lihat Contoh QRIS`** (ikon `QrCode` / `Eye` Lucide).
     - Zona unggah gambar QRIS (`accept="image/png,image/jpeg,image/webp"`) + *collapsible* tempel teks `000201...` bagi pengguna yang sudah memiliki string QRIS.
     - Komponen `QrisRejectionAlert` (`role="alert"`) yang menyorot alasan penolakan + saran perbaikan saat unggahan tidak kompatibel.
     - Daftar kartu profil QRIS aktif (Nama Toko, Penyedia/Bank terdeteksi, Kota, NMID, badge `Utama`, tombol `Jadikan Utama`, `Nonaktifkan`, `Arsipkan`).
2. **Modal **"Lihat Contoh QRIS"** (`QrisExampleModal.tsx`):**
   - Fokus terperangkap (*focus trap*), tombol `Esc` menutup dialog, dapat digulir nyaman di ponsel sempit (`360px–375px`).
   - Menampilkan ilustrasi SVG kartu QRIS Statis Merchant Indonesia (Logo QRIS, Nama Toko, NMID, kotak QR tajam, keterangan "Dari bank atau e-wallet mana saja") + grid 2 kolom (1 kolom di `<640px`): **✓ Cocok & Diterima** vs **✗ Otomatis Ditolak**.
3. **Halaman `/sale` (Pembayaran POS):**
   - Pemilih metode pembayaran: `Tunai`, `Transfer`, `QRIS`.
   - Bila QRIS belum disetup: tombol `QRIS` `disabled` + kotak peringatan dengan tautan ke `/bank`.
   - Bila aktif: menampilkan kartu ringkas QRIS tujuan (atau dropdown bila punya >1 profil), tombol primer **"Buat QRIS Pembayaran"**, lalu **QR Stage** berlatar putih bersih (`min-width: 220px` di HP, `260px` di desktop agar mudah di-scan pembeli di seberang meja!), timer mundur, tombol primer hijau **"Uang Sudah Masuk — Selesaikan"**, dan tombol sekunder **"Batalkan Tagihan QR"**.

---

## 9. Keamanan, Anti-Fraud & Mitigasi Operasional

| Risiko | Dampak | Mitigasi Teknis & Operasional |
| :--- | :--- | :--- |
| **Unggah QR asal-asalan / QR transfer pribadi** | Pembeli gagal scan atau nominal tidak terisi | Diblokir otomatis oleh **12 aturan validator EMVCo** di client **dan** server; wajib lolos uji konversi `buildDynamicQris(1000n)`. |
| **IDOR (Mitra A memakai/mengubah QRIS Mitra B)** | Uang masuk ke rekening salah atau kebocoran data | Setiap query & mutasi `qris_profiles` dan `qris_charges` **wajib** menyaring `WHERE party_id = currentActorPartyId` di lapisan service. |
| **Upload gambar berbahaya / payload SVG XSS / EXIF leak** | Eksploitasi XSS / DoS memori | Tolak `image/svg+xml` pada input upload; validasi *magic bytes* PNG/JPEG/WEBP; re-encode via `sharp` (strip metadata); batas 4 MB. |
| **Klik ganda tombol "Uang Sudah Masuk"** | Stok terpotong 2× & omzet ganda | `Idempotency-Key` (`request_keys`) + `SELECT ... FOR UPDATE` pada `qris_charges` + `UNIQUE(qris_charge_id)` pada `settlements` + `UNIQUE(event_key)` pada `stock_moves` & `money_events`. |
| **Stok habis saat pembeli sedang men-scan QR** | Stok negatif (*overselling*) | Saat `qris_charges` dibuat (`PENDING`), stok langsung ditahan lewat tabel **`reservations`** (`balances.held += qty`), dilepas otomatis bila `CANCELLED`/`EXPIRED`. |
| **Pembeli memfoto QR lama & memindai ulang di lain waktu** | Dana masuk di luar tagihan aktif | Timer TTL menutup QR di layar kasir otomatis (default 5 menit); instruksi kasir wajib cek jam/detik notif masuk di HP/soundbox toko (bukan screenshot HP pembeli); insiden dicatat lewat `flag-late` → tabel `exceptions`. |
| **QRIS dihapus saat masih ada riwayat transaksi lama** | Kerusakan laporan & integritas FK | Tidak ada *hard delete* — hanya **soft-archive** (`status = 'ARCHIVED'`) dan seluruh FK memakai `ON DELETE RESTRICT`. |

---

## 10. Strategi Implementasi & Matriks Pengujian untuk Codex

### 10.1 Urutan Implementasi Bertahap
1. **Tahap 1 — Database & Schema (`apps/api/prisma/`):** Terapkan migrasi DDL MariaDB & model Prisma dari [ERD-QRIS.md](./ERD-QRIS.md), seed `policy_versions` awal (`qris.charge_ttl_seconds = 300`, `qris.max_active_profiles_per_party = 3`, `qris.pos_proof_mode = 'OPTIONAL'`, `qris.mdr_schedule`), jalankan `pnpm db:validate && pnpm db:generate`.
2. **Tahap 2 — Mesin EMVCo & Encoder (`apps/api/src/qris/`):** Implementasi `qris-emvco.engine.ts`, `qris-encoder.engine.ts`, `qris-acquirer.registry.ts` + 100% unit test Jest untuk 12 kasus penolakan & lintas bank/e-wallet.
3. **Tahap 3 — Service & API (`@ara/api`):** Implementasi `qris-profiles.service.ts`, `qris-charges.service.ts`, `qris.controller.ts` + integration test Jest+Supertest pada database MariaDB sintetis (termasuk uji konkurensi klik ganda, stok reservation, RBAC lintas party, dan sanksi).
4. **Tahap 4 — Frontend V11 Nadia V3 (`@ara/web`):** Implementasi komponen `apps/web/src/qris/*`, integrasi `/bank`, `/sale`, `/receipt/:id`, `documents.tsx`, dan `finance.ts`.
5. **Tahap 5 — Verifikasi Menyeluruh:** Jalankan `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, serta E2E Playwright pada desktop (`1280×800`), breakpoint transisi (`899px` & `900px`), dan ponsel sempit (`375×812`).

### 10.2 Matriks Penerimaan (*Acceptance Criteria*)
- [ ] User dari peran `ADMIN_PUSAT`, `KEPALA_CABANG`, `LEADER`, dan `AGEN` dapat mengunggah foto QRIS Statis Merchant dari penyedia mana saja (BCA, BRI, Mandiri, GoPay, DANA, dll.) dan sistem mendeteksi nama toko + penyedia + NMID otomatis.
- [ ] Seluruh 12 jenis QR tidak kompatibel (URL, QR pribadi, QRIS dinamis ber-nominal, CRC rusak, non-ID, non-IDR, buram, dll.) ditolak otomatis di UI dan API dengan alasan spesifik + saran.
- [ ] Tombol **"Lihat Contoh QRIS"** membuka modal visual rapi dan aksesibel di desktop maupun HP 375px.
- [ ] Sebelum QRIS valid terpasang, tombol `QRIS` di POS `disabled` dan API `POST /api/v1/qris/charges` menolak (`400`).
- [ ] Transaksi POS QRIS menahan stok saat `PENDING`, melepas stok saat `CANCELLED`/`EXPIRED`, dan memotong stok + mencatat `settlements` + `money_events` + `audit_events` secara atomik & idempoten saat dikonfirmasi lunas.
- [ ] Tidak ada kebocoran data lintas `party_id`, tidak ada *hard delete*, dan `0` overflow horizontal pada seluruh viewport uji.
