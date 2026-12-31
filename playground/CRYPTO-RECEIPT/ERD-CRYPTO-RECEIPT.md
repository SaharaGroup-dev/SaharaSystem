# ERD Teknis & Skema Basis Data — Modul Crypto-Receipt & Document Anti-Tamper (`B18`)

> **Batas eksperimen.** Usulan di playground memerlukan keputusan terpisah dari pemilik sebelum integrasi. PRD dan ERD Final 3.2 tetap berlaku. Skema Blok `B18` belum diterapkan ke database utama SaharaSystem.

> **Target Basis Data:** MariaDB 10.11+ / 11.x (`InnoDB`, `utf8mb4_unicode_ci`) via **Prisma 7** (`@prisma/adapter-mariadb`)  
> **Integrasi Skema Utama:** `apps/api/prisma/schema.prisma` (Blok eksisting `B01`–`B15`, usulan QRIS `B16`, usulan POS Thermal/Offline `B17`, penambahan baru Blok **`B18 — Crypto-Receipt, Offline Device Cert & Anti-Tamper`**)  
> **Dokumen Pendamping:** [PRD-CRYPTO-RECEIPT.md](./PRD-CRYPTO-RECEIPT.md)  
> **Prinsip Integritas:** 100% **aditif (*non-breaking*)**, **tanpa *hard delete*** (`ON DELETE RESTRICT ON UPDATE RESTRICT`), seluruh nominal Rupiah `BIGINT` integer bulat (`> 0`), **nol *private key* di database** (hanya kunci publik & referensi KMS/HSM), serta kunci keunikan revisi dokumen `(party_id, doc_type, doc_no, rev)` di level database.

---

## 1. Diagram Relasi Entitas (*Mermaid ERD*)

```mermaid
erDiagram
    parties ||--o{ crypto_device_certs : "memiliki perangkat (0..N)"
    parties ||--o{ crypto_receipt_seals : "menerbitkan segel (0..N)"
    parties |o--o{ crypto_verify_logs : "memverifikasi (0..N)"
    parties |o--o{ crypto_fraud_alerts : "terkait pihak (0..N)"

    accounts ||--o{ crypto_signing_keys : "created_by / revoked_by"
    accounts ||--o{ crypto_device_certs : "cashier_account_id / revoked_by"
    accounts ||--o{ crypto_receipt_seals : "issued_by / status_updated_by"
    accounts |o--o{ crypto_verify_logs : "verifier_account_id"
    accounts |o--o{ crypto_fraud_alerts : "resolved_by"

    crypto_signing_keys ||--o{ crypto_device_certs : "root_kid (1..N)"
    crypto_signing_keys ||--o{ crypto_receipt_seals : "root_kid (1..N)"
    crypto_device_certs |o--o{ crypto_receipt_seals : "device_cert_id (Mode 1)"

    orders |o--o{ crypto_receipt_seals : "order_id (0..N)"
    invoices |o--o{ crypto_receipt_seals : "invoice_id (0..N)"
    invoice_revisions |o--o| crypto_receipt_seals : "invoice_revision_id"
    returns |o--o{ crypto_receipt_seals : "return_id (0..N)"
    promo_claims |o--o| crypto_receipt_seals : "promo_claim_id"

    crypto_receipt_seals |o--o{ crypto_verify_logs : "seal_id (0..N)"
    crypto_receipt_seals |o--o{ crypto_fraud_alerts : "seal_id (0..N)"
    crypto_verify_logs ||--o| crypto_fraud_alerts : "verify_log_id"
    exceptions |o--o| crypto_fraud_alerts : "exception_id"

    crypto_signing_keys {
        bigint id PK
        smallint kid UK
        varchar label
        varchar algorithm
        varchar kms_key_ref UK
        binary public_key_compressed
        binary public_key_raw
        char fingerprint_sha256 UK
        varchar status
        datetime activated_at
        datetime retired_at
        datetime revoked_at
        text revoke_reason
        bigint created_by FK
        bigint revoked_by FK
    }

    crypto_device_certs {
        bigint id PK
        varchar cert_serial UK
        bigint party_id FK
        bigint cashier_account_id FK
        smallint root_kid FK
        varchar branch_code
        varchar device_code
        varchar device_label
        binary device_pubkey_compressed
        char pubkey_fingerprint UK
        varbinary cert_body_bin
        binary root_signature_bin
        varchar status
        datetime issued_at
        datetime expires_at
        datetime revoked_at
        bigint revoked_by FK
        text revoke_reason
    }

    crypto_receipt_seals {
        bigint id PK
        varchar seal_no UK
        bigint party_id FK
        bigint order_id FK
        bigint invoice_id FK
        bigint invoice_revision_id FK
        bigint return_id FK
        bigint promo_claim_id FK
        varchar doc_type
        varchar doc_no
        int rev
        char token_sha256 UK
        tinyint sign_mode
        smallint root_kid FK
        bigint device_cert_id FK
        varchar seller_code
        varchar seller_label
        varchar payment_method
        bigint total_amount
        int item_count
        int total_qty
        char items_digest_hex
        json items_snapshot_json
        varchar issued_status
        varchar current_status
        text status_note
        int scan_count
        datetime issued_at
        datetime expires_at
        datetime last_scanned_at
        datetime status_updated_at
        bigint issued_by FK
        bigint status_updated_by FK
    }

    crypto_verify_logs {
        bigint id PK
        bigint seal_id FK
        bigint verifier_account_id FK
        bigint verifier_party_id FK
        varchar channel
        varchar crypto_code
        varchar system_status
        varchar lsb_status
        varchar final_verdict
        varchar claimed_doc_no
        bigint claimed_total_amount
        int latency_ms
        datetime verified_at
    }

    crypto_fraud_alerts {
        bigint id PK
        varchar alert_no UK
        bigint party_id FK
        bigint seal_id FK
        bigint verify_log_id UK
        bigint exception_id UK
        varchar alert_code
        varchar severity
        varchar claimed_doc_no
        bigint claimed_total_amount
        bigint expected_total_amount
        text summary
        varchar resolution_status
        bigint resolved_by FK
        datetime resolved_at
        text resolution_note
    }
```

---

## 2. Kamus Data Detail per Entitas

### 2.1 Tabel Baru 1 — `crypto_signing_keys` (Registri Kunci Publik Root & Rotasi `kid`)
Menyimpan **hanya kunci publik** dan referensi KMS/HSM untuk penandatanganan Root (`ECDSA P-256`). Tidak pernah menyimpan *private key* dalam bentuk apa pun di database.

| Kolom | Tipe MariaDB | Null | Default | Keterangan & Aturan Bisnis |
| :--- | :--- | :-: | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | `AUTO_INCREMENT` | Primary Key |
| `created_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Waktu dibuat (UTC) |
| `updated_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Diperbarui otomatis |
| `version` | `INT UNSIGNED` | NO | `1` | *Optimistic concurrency lock* |
| `kid` | `SMALLINT UNSIGNED` | NO | — | `UNIQUE` (`1..65535`). ID kunci 2-byte pada header biner `SHR1`. |
| `label` | `VARCHAR(120)` | NO | — | Label ramah manusia (mis. `"Sahara Root Key 2026"`). |
| `algorithm` | `VARCHAR(32)` | NO | `'ECDSA_P256_SHA256'` | Algoritma kriptografi standar. |
| `kms_key_ref` | `VARCHAR(255)` | NO | — | `UNIQUE`. Referensi/ARN kunci privat di KMS/HSM server. |
| `public_key_compressed` | `BINARY(33)` | NO | — | Kunci publik terkompresi P-256 (`0x02`/`0x03` + `X`). |
| `public_key_raw` | `BINARY(65)` | NO | — | Kunci publik tidak terkompresi (`0x04` + `X` + `Y`) untuk trust store Web Crypto. |
| `fingerprint_sha256` | `CHAR(64)` | NO | — | `UNIQUE`. SHA-256 hex atas `public_key_raw`. |
| `status` | `VARCHAR(24)` | NO | `'ACTIVE'` | `'ACTIVE'` (sign + verify) \| `'VERIFY_ONLY'` (rotasi lama) \| `'REVOKED'`. |
| `active_signing_guard` | `TINYINT UNSIGNED` | YES | *GENERATED* | `IF(status = 'ACTIVE', 1, NULL)` — `UNIQUE` menjamin tepat **maks 1 Root Key aktif** untuk penandatanganan baru. |
| `activated_at` | `DATETIME(3)` | NO | — | Waktu kunci mulai dipakai. |
| `retired_at` | `DATETIME(3)` | YES | `NULL` | Waktu beralih ke `VERIFY_ONLY`. |
| `revoked_at` | `DATETIME(3)` | YES | `NULL` | Waktu dicabut (bila insiden keamanan). |
| `revoke_reason` | `TEXT` | YES | `NULL` | Wajib diisi bila `status = 'REVOKED'`. |
| `created_by` | `BIGINT UNSIGNED` | NO | — | FK → `accounts.id`. |
| `revoked_by` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `accounts.id`. |

---

### 2.2 Tabel Baru 2 — `crypto_device_certs` (Sertifikat Perangkat Kasir Offline 2-Tingkat)
Menyimpan sertifikat mini perangkat kasir Cabang/Leader/Agen yang ditandatangani Root KMS (`Mode 1`), memungkinkan pencetakan struk bertanda tangan saat bazar offline serta pencabutan instan bila HP hilang.

| Kolom | Tipe MariaDB | Null | Default | Keterangan & Aturan Bisnis |
| :--- | :--- | :-: | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | `AUTO_INCREMENT` | Primary Key |
| `created_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Waktu dibuat |
| `updated_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Diperbarui otomatis |
| `version` | `INT UNSIGNED` | NO | `1` | *Optimistic lock* |
| `cert_serial` | `VARCHAR(64)` | NO | — | `UNIQUE`. Nomor seri sertifikat (`DEV-CBG-SOLO-XXXX`). |
| `party_id` | `BIGINT UNSIGNED` | NO | — | FK → `parties.id`. Pihak pemilik perangkat kasir. |
| `cashier_account_id` | `BIGINT UNSIGNED` | NO | — | FK → `accounts.id`. Akun pemegang perangkat. |
| `root_kid` | `SMALLINT UNSIGNED` | NO | — | FK → `crypto_signing_keys.kid`. Root Key yang mengesahkan sertifikat. |
| `branch_code` | `VARCHAR(16)` | NO | — | Kode cabang/pihak kompak di biner `SHR1` (maks 16B). |
| `device_code` | `VARCHAR(16)` | NO | — | Kode perangkat kompak di biner `SHR1` (mis. `KASIR-01`). |
| `device_label` | `VARCHAR(120)` | YES | `NULL` | Keterangan perangkat (mis. `"Redmi Note 13 Bazar Solo"`). |
| `device_pubkey_compressed` | `BINARY(33)` | NO | — | Kunci publik terkompresi perangkat (kunci privat tetap *non-extractable* di browser perangkat!). |
| `pubkey_fingerprint` | `CHAR(64)` | NO | — | `UNIQUE`. SHA-256 hex atas `device_pubkey_compressed`. |
| `cert_body_bin` | `VARBINARY(128)` | NO | — | Byte biner kanonik `certBody` yang disematkan pada QR Mode 1. |
| `root_signature_bin` | `BINARY(64)` | NO | — | Tanda tangan raw ECDSA P-256 dari Root KMS atas `"SHR1-CERT\0" \|\| root_kid \|\| cert_body_bin`. |
| `status` | `VARCHAR(24)` | NO | `'ACTIVE'` | `'ACTIVE'` \| `'EXPIRED'` \| `'REVOKED'`. |
| `issued_at` | `DATETIME(3)` | NO | — | Waktu terbit. |
| `expires_at` | `DATETIME(3)` | NO | — | Waktu kedaluwarsa (`expires_at > issued_at`, default +30 hari). |
| `revoked_at` | `DATETIME(3)` | YES | `NULL` | Waktu pencabutan. |
| `revoked_by` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `accounts.id`. |
| `revoke_reason` | `TEXT` | YES | `NULL` | Wajib diisi bila `status = 'REVOKED'`. |

---

### 2.3 Tabel Baru 3 — `crypto_receipt_seals` (Buku Besar Segel Dokumen Transaksi — *Append-Only*)
Registri resmi seluruh dokumen bertanda tangan (`Struk POS`, `Invoice`, `Voucher Promo`, `Bukti Retur`) untuk pencocokan Tingkat 2, penegakan keunikan `(party, docType, docNo, rev)` (`PM-CR03`), dan penolakan transaksi `<= Rp0` (`PM-CR09`).

| Kolom | Tipe MariaDB | Null | Default | Keterangan & Aturan Bisnis |
| :--- | :--- | :-: | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | `AUTO_INCREMENT` | Primary Key |
| `created_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Waktu tercatat di sistem |
| `updated_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Diperbarui saat status/scan berubah |
| `version` | `INT UNSIGNED` | NO | `1` | *Optimistic lock* |
| `seal_no` | `VARCHAR(64)` | NO | — | `UNIQUE`. ID sistem (`SEAL-YYYYMMDD-XXXXXX`). |
| `party_id` | `BIGINT UNSIGNED` | NO | — | FK → `parties.id`. Pihak penjual/penerbit dokumen. |
| `order_id` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `orders.id` (terisi untuk `STRUK_POS`/`INVOICE`). |
| `invoice_id` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `invoices.id`. |
| `invoice_revision_id` | `BIGINT UNSIGNED` | YES | `NULL` | `UNIQUE` FK → `invoice_revisions.id` (maks 1 segel per revisi invoice `D22`). |
| `return_id` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `returns.id` (untuk `BUKTI_RETUR`). |
| `promo_claim_id` | `BIGINT UNSIGNED` | YES | `NULL` | `UNIQUE` FK → `promo_claims.id` (untuk `VOUCHER_PROMO` fisik). |
| `doc_type` | `VARCHAR(24)` | NO | — | `'STRUK_POS'` \| `'INVOICE'` \| `'VOUCHER_PROMO'` \| `'BUKTI_RETUR'`. |
| `doc_no` | `VARCHAR(32)` | NO | — | Nomor dokumen kanonik (`POS-...`, `INV-...`, `VCR-...`, `RTR-...`). |
| `rev` | `INT UNSIGNED` | NO | `1` | Nomor revisi dokumen (`>= 1`). |
| `token_sha256` | `CHAR(64)` | NO | — | `UNIQUE`. SHA-256 hex atas token `SHR1:...` lengkap (mencocokkan persis tanpa perlu menyimpan ulang raw token di indeks besar). |
| `sign_mode` | `TINYINT UNSIGNED` | NO | `0` | `0` = Direct Server Root \| `1` = Offline Delegated Device Cert. |
| `root_kid` | `SMALLINT UNSIGNED` | NO | — | FK → `crypto_signing_keys.kid`. |
| `device_cert_id` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `crypto_device_certs.id` (**wajib terisi jika `sign_mode = 1`**). |
| `seller_code` | `VARCHAR(16)` | NO | — | Snapshot kode penjual pada saat terbit. |
| `seller_label` | `VARCHAR(64)` | NO | — | Snapshot nama tampil penjual pada saat terbit. |
| `payment_method` | `VARCHAR(24)` | NO | — | `'TUNAI'` \| `'TRANSFER'` \| `'QRIS'` \| `'VOUCHER_RESTOK'` \| `'NON_KAS'`. |
| `total_amount` | `BIGINT` | NO | — | Nominal Rupiah bulat **`> 0`** (`CHECK (total_amount > 0)` — kunci `PM-CR09`). |
| `item_count` | `INT UNSIGNED` | NO | `1` | Jumlah baris SKU. |
| `total_qty` | `INT UNSIGNED` | NO | `1` | Total kuantitas unit. |
| `items_digest_hex` | `CHAR(16)` | NO | — | Hex 8-byte (64-bit) digest kanonik daftar barang. |
| `items_snapshot_json` | `JSON` | NO | — | Snapshot daftar item `[{ sku, name, qty, unitPrice }]` agar tampil di layar Verifier (`PM-CR05`). |
| `issued_status` | `VARCHAR(24)` | NO | — | Status dokumen saat pertama kali ditandatangani (`LUNAS`, `BELUM_LUNAS`, `AKTIF`, `REFUND`, `VOID`). |
| `current_status` | `VARCHAR(24)` | NO | — | Status aktual di sistem (`LUNAS`, `BELUM_LUNAS`, `AKTIF`, `VOID`, `REFUND`, `REDEEMED`, `SUPERSEDED`). |
| `status_note` | `TEXT` | YES | `NULL` | Catatan perubahan status (mis. alasan Void atau `"Digantikan revisi v2"`). |
| `scan_count` | `INT UNSIGNED` | NO | `0` | Penghitung berapa kali segel ini diverifikasi online. |
| `issued_at` | `DATETIME(3)` | NO | — | Timestamp terbit (cocok dengan `issuedAt` biner QR). |
| `expires_at` | `DATETIME(3)` | YES | `NULL` | Masa berlaku dokumen/kupon (`NULL` jika tidak kedaluwarsa). |
| `last_scanned_at` | `DATETIME(3)` | YES | `NULL` | Waktu verifikasi online terakhir. |
| `status_updated_at` | `DATETIME(3)` | YES | `NULL` | Waktu perubahan `current_status` terakhir. |
| `issued_by` | `BIGINT UNSIGNED` | NO | — | FK → `accounts.id`. |
| `status_updated_by` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `accounts.id`. |

**Invarian Unik Kunci (`PM-CR03`):**
- `UNIQUE (party_id, doc_type, doc_no, rev)` — Menjamin secara mutlak di level database bahwa satu nomor dokumen & revisi milik suatu `party_id` **tidak pernah** bisa memiliki dua segel berbeda!

---

### 2.4 Tabel Baru 4 — `crypto_verify_logs` (Jejak Audit Verifikasi — *Append-Only*)
Mencatat setiap aksi pemindaian/verifikasi oleh petugas untuk audit keamanan dan deteksi pemakaian ulang.

| Kolom | Tipe MariaDB | Null | Default | Keterangan |
| :--- | :--- | :-: | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | `AUTO_INCREMENT` | Primary Key |
| `seal_id` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `crypto_receipt_seals.id` (`NULL` bila QR fiktif / rusak). |
| `verifier_account_id` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `accounts.id` (akun petugas pemeriksa). |
| `verifier_party_id` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `parties.id`. |
| `channel` | `VARCHAR(24)` | NO | — | `'CAMERA'` \| `'IMAGE_UPLOAD'` \| `'TOKEN_TEXT'` \| `'API'`. |
| `crypto_code` | `VARCHAR(32)` | NO | — | `'VALID'`, `'INVALID_SIGNATURE'`, `'CERT_REVOKED'`, `'ROOT_KEY_REVOKED'`, `'DOCUMENT_EXPIRED'`, dll. |
| `system_status` | `VARCHAR(32)` | NO | — | `'REGISTERED_OK'`, `'STATUS_CHANGED'`, `'DATA_MISMATCH'`, `'NOT_FOUND_IN_SYSTEM'`, `'UNSYNCED_OFFLINE_POS'`, `'SKIPPED'`. |
| `lsb_status` | `VARCHAR(32)` | YES | `NULL` | `'INTACT'`, `'PIXEL_TAMPERED'`, `'RECOMPRESSED_OR_NONE'`, `NULL` (non-gambar). |
| `final_verdict` | `VARCHAR(24)` | NO | — | `'VALID'` \| `'WARN'` \| `'REJECTED'`. |
| `claimed_doc_no` | `VARCHAR(32)` | YES | `NULL` | Nomor dokumen yang dibaca dari QR. |
| `claimed_total_amount` | `BIGINT` | YES | `NULL` | Nominal yang dibaca dari QR. |
| `latency_ms` | `INT UNSIGNED` | NO | `0` | Waktu proses verifikasi (ms). |
| `verified_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Waktu pemeriksaan. |

---

### 2.5 Tabel Baru 5 — `crypto_fraud_alerts` (Peringatan Penipuan & Integrasi `exceptions`)
Merekam setiap indikasi manipulasi QR, editan piksel PNG (`PIXEL_TAMPERED`), struk fiktif, pemakaian kupon ganda, atau perangkat dicabut agar otomatis masuk antrean peninjauan `exceptions`.

| Kolom | Tipe MariaDB | Null | Default | Keterangan |
| :--- | :--- | :-: | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | `AUTO_INCREMENT` | Primary Key |
| `created_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Waktu kejadian |
| `updated_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Diperbarui saat ditindak |
| `alert_no` | `VARCHAR(64)` | NO | — | `UNIQUE`. Nomor insiden (`FRD-YYYYMMDD-XXXXXX`). |
| `party_id` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `parties.id` (pihak terdampak bila diketahui). |
| `seal_id` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `crypto_receipt_seals.id` (bila merujuk dokumen asli di DB). |
| `verify_log_id` | `BIGINT UNSIGNED` | NO | — | `UNIQUE` FK → `crypto_verify_logs.id`. |
| `exception_id` | `BIGINT UNSIGNED` | YES | `NULL` | `UNIQUE` FK → `exceptions.id` (eskalasi ke antrean pengecualian SaharaSystem). |
| `alert_code` | `VARCHAR(40)` | NO | — | `'PIXEL_TAMPERED'` \| `'DATA_MISMATCH'` \| `'NOT_FOUND_IN_SYSTEM'` \| `'GHOST_RECEIPT'` \| `'INVALID_SIGNATURE'` \| `'CERT_REVOKED'` \| `'ROOT_KEY_REVOKED'` \| `'DOUBLE_REDEEM'`. |
| `severity` | `VARCHAR(16)` | NO | `'HIGH'` | `'MEDIUM'` \| `'HIGH'` \| `'CRITICAL'`. |
| `claimed_doc_no` | `VARCHAR(32)` | YES | `NULL` | Nomor dokumen pada QR yang dicurigai. |
| `claimed_total_amount` | `BIGINT` | YES | `NULL` | Nominal yang diklaim pada QR. |
| `expected_total_amount` | `BIGINT` | YES | `NULL` | Nominal sah di database sistem (bila ada). |
| `summary` | `TEXT` | NO | — | Ringkasan selisih/bukti teknis. |
| `resolution_status` | `VARCHAR(24)` | NO | `'OPEN'` | `'OPEN'` \| `'REVIEWED'` \| `'DISMISSED'`. |
| `resolved_by` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `accounts.id`. |
| `resolved_at` | `DATETIME(3)` | YES | `NULL` | Waktu penutupan tinjauan. |
| `resolution_note` | `TEXT` | YES | `NULL` | Catatan investigasi (wajib diisi saat menutup). |

---

### 2.6 Penambahan Aditif pada Tabel Eksisting & Kebijakan `policy_versions`
1. **Tabel `exceptions` (B07):** Relasi 1:1 opsional dari `crypto_fraud_alerts.exception_id` (tanpa mengubah struktur wajib baris `exceptions` lama; gunakan `kind = 'CRYPTO_RECEIPT_FRAUD_ALERT'`).
2. **Entri Awal `policy_versions` (B03):**
   - `crypto_receipt.enabled` = `true`
   - `crypto_receipt.google_lens_url_mode` = `false` *(Fase 1 tanpa Google Lens sesuai keputusan pemilik)*
   - `crypto_receipt.device_cert_valid_days` = `30`
   - `crypto_receipt.png_lsb_seal_enabled` = `true`
   - `crypto_receipt.fraud_alert_auto_exception` = `true`

---

## 3. DDL SQL MariaDB Siap Migrasi (100% Aditif)

```sql
-- ============================================================================
-- Migrasi Aditif Blok B18: Crypto-Receipt, Offline Device Cert & Anti-Tamper
-- Target: MariaDB 10.11+ / 11.x (InnoDB, utf8mb4_unicode_ci)
-- ============================================================================

CREATE TABLE crypto_signing_keys (
  id                     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  created_at             DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at             DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  version                INT UNSIGNED    NOT NULL DEFAULT 1,
  kid                    SMALLINT UNSIGNED NOT NULL,
  label                  VARCHAR(120)    NOT NULL,
  algorithm              VARCHAR(32)     NOT NULL DEFAULT 'ECDSA_P256_SHA256',
  kms_key_ref            VARCHAR(255)    NOT NULL,
  public_key_compressed  BINARY(33)      NOT NULL,
  public_key_raw         BINARY(65)      NOT NULL,
  fingerprint_sha256     CHAR(64)        NOT NULL,
  status                 VARCHAR(24)     NOT NULL DEFAULT 'ACTIVE',
  active_signing_guard   TINYINT UNSIGNED AS (IF(status = 'ACTIVE', 1, NULL)) PERSISTENT,
  activated_at           DATETIME(3)     NOT NULL,
  retired_at             DATETIME(3)     NULL,
  revoked_at             DATETIME(3)     NULL,
  revoke_reason          TEXT            NULL,
  created_by             BIGINT UNSIGNED NOT NULL,
  revoked_by             BIGINT UNSIGNED NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_csk_kid (kid),
  UNIQUE KEY uq_csk_kms_ref (kms_key_ref),
  UNIQUE KEY uq_csk_fingerprint (fingerprint_sha256),
  UNIQUE KEY uq_csk_single_active (active_signing_guard),
  CONSTRAINT fk_csk_created_by FOREIGN KEY (created_by) REFERENCES accounts(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_csk_revoked_by FOREIGN KEY (revoked_by) REFERENCES accounts(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT chk_csk_kid_pos CHECK (kid >= 1),
  CONSTRAINT chk_csk_status CHECK (status IN ('ACTIVE', 'VERIFY_ONLY', 'REVOKED')),
  CONSTRAINT chk_csk_revoke_reason CHECK (status <> 'REVOKED' OR (revoked_at IS NOT NULL AND revoke_reason IS NOT NULL AND CHAR_LENGTH(TRIM(revoke_reason)) >= 5))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE crypto_device_certs (
  id                       BIGINT UNSIGNED   NOT NULL AUTO_INCREMENT,
  created_at               DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at               DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  version                  INT UNSIGNED      NOT NULL DEFAULT 1,
  cert_serial              VARCHAR(64)       NOT NULL,
  party_id                 BIGINT UNSIGNED   NOT NULL,
  cashier_account_id       BIGINT UNSIGNED   NOT NULL,
  root_kid                 SMALLINT UNSIGNED NOT NULL,
  branch_code              VARCHAR(16)       NOT NULL,
  device_code              VARCHAR(16)       NOT NULL,
  device_label             VARCHAR(120)      NULL,
  device_pubkey_compressed BINARY(33)        NOT NULL,
  pubkey_fingerprint       CHAR(64)          NOT NULL,
  cert_body_bin            VARBINARY(128)    NOT NULL,
  root_signature_bin       BINARY(64)        NOT NULL,
  status                   VARCHAR(24)       NOT NULL DEFAULT 'ACTIVE',
  issued_at                DATETIME(3)       NOT NULL,
  expires_at               DATETIME(3)       NOT NULL,
  revoked_at               DATETIME(3)       NULL,
  revoked_by               BIGINT UNSIGNED   NULL,
  revoke_reason            TEXT              NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cdc_serial (cert_serial),
  UNIQUE KEY uq_cdc_pubkey_fp (pubkey_fingerprint),
  KEY idx_cdc_party_status (party_id, status),
  KEY idx_cdc_branch_device (branch_code, device_code),
  CONSTRAINT fk_cdc_party FOREIGN KEY (party_id) REFERENCES parties(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_cdc_cashier FOREIGN KEY (cashier_account_id) REFERENCES accounts(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_cdc_root_kid FOREIGN KEY (root_kid) REFERENCES crypto_signing_keys(kid) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_cdc_revoked_by FOREIGN KEY (revoked_by) REFERENCES accounts(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT chk_cdc_status CHECK (status IN ('ACTIVE', 'EXPIRED', 'REVOKED')),
  CONSTRAINT chk_cdc_dates CHECK (expires_at > issued_at),
  CONSTRAINT chk_cdc_revoke_reason CHECK (status <> 'REVOKED' OR (revoked_at IS NOT NULL AND revoke_reason IS NOT NULL AND CHAR_LENGTH(TRIM(revoke_reason)) >= 5))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE crypto_receipt_seals (
  id                   BIGINT UNSIGNED   NOT NULL AUTO_INCREMENT,
  created_at           DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at           DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  version              INT UNSIGNED      NOT NULL DEFAULT 1,
  seal_no              VARCHAR(64)       NOT NULL,
  party_id             BIGINT UNSIGNED   NOT NULL,
  order_id             BIGINT UNSIGNED   NULL,
  invoice_id           BIGINT UNSIGNED   NULL,
  invoice_revision_id  BIGINT UNSIGNED   NULL,
  return_id            BIGINT UNSIGNED   NULL,
  promo_claim_id       BIGINT UNSIGNED   NULL,
  doc_type             VARCHAR(24)       NOT NULL,
  doc_no               VARCHAR(32)       NOT NULL,
  rev                  INT UNSIGNED      NOT NULL DEFAULT 1,
  token_sha256         CHAR(64)          NOT NULL,
  sign_mode            TINYINT UNSIGNED  NOT NULL DEFAULT 0,
  root_kid             SMALLINT UNSIGNED NOT NULL,
  device_cert_id       BIGINT UNSIGNED   NULL,
  seller_code          VARCHAR(16)       NOT NULL,
  seller_label         VARCHAR(64)       NOT NULL,
  payment_method       VARCHAR(24)       NOT NULL,
  total_amount         BIGINT            NOT NULL,
  item_count           INT UNSIGNED      NOT NULL DEFAULT 1,
  total_qty            INT UNSIGNED      NOT NULL DEFAULT 1,
  items_digest_hex     CHAR(16)          NOT NULL,
  items_snapshot_json  JSON              NOT NULL,
  issued_status        VARCHAR(24)       NOT NULL,
  current_status       VARCHAR(24)       NOT NULL,
  status_note          TEXT              NULL,
  scan_count           INT UNSIGNED      NOT NULL DEFAULT 0,
  issued_at            DATETIME(3)       NOT NULL,
  expires_at           DATETIME(3)       NULL,
  last_scanned_at      DATETIME(3)       NULL,
  status_updated_at    DATETIME(3)       NULL,
  issued_by            BIGINT UNSIGNED   NOT NULL,
  status_updated_by    BIGINT UNSIGNED   NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_crs_seal_no (seal_no),
  UNIQUE KEY uq_crs_token_sha256 (token_sha256),
  UNIQUE KEY uq_crs_party_doc_rev (party_id, doc_type, doc_no, rev),
  UNIQUE KEY uq_crs_invoice_rev (invoice_revision_id),
  UNIQUE KEY uq_crs_promo_claim (promo_claim_id),
  KEY idx_crs_party_doc (party_id, doc_no, rev),
  KEY idx_crs_order (order_id),
  KEY idx_crs_status (current_status, issued_at),
  CONSTRAINT fk_crs_party FOREIGN KEY (party_id) REFERENCES parties(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_crs_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_crs_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_crs_inv_rev FOREIGN KEY (invoice_revision_id) REFERENCES invoice_revisions(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_crs_return FOREIGN KEY (return_id) REFERENCES returns(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_crs_promo_claim FOREIGN KEY (promo_claim_id) REFERENCES promo_claims(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_crs_root_kid FOREIGN KEY (root_kid) REFERENCES crypto_signing_keys(kid) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_crs_device_cert FOREIGN KEY (device_cert_id) REFERENCES crypto_device_certs(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_crs_issued_by FOREIGN KEY (issued_by) REFERENCES accounts(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_crs_status_by FOREIGN KEY (status_updated_by) REFERENCES accounts(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT chk_crs_doc_type CHECK (doc_type IN ('STRUK_POS', 'INVOICE', 'VOUCHER_PROMO', 'BUKTI_RETUR')),
  CONSTRAINT chk_crs_sign_mode CHECK ((sign_mode = 0 AND device_cert_id IS NULL) OR (sign_mode = 1 AND device_cert_id IS NOT NULL)),
  CONSTRAINT chk_crs_total_pos CHECK (total_amount > 0),
  CONSTRAINT chk_crs_rev_pos CHECK (rev >= 1),
  CONSTRAINT chk_crs_issued_status CHECK (issued_status IN ('BELUM_LUNAS', 'LUNAS', 'VOID', 'REFUND', 'AKTIF')),
  CONSTRAINT chk_crs_current_status CHECK (current_status IN ('BELUM_LUNAS', 'LUNAS', 'VOID', 'REFUND', 'AKTIF', 'REDEEMED', 'SUPERSEDED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE crypto_verify_logs (
  id                   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  seal_id              BIGINT UNSIGNED NULL,
  verifier_account_id  BIGINT UNSIGNED NULL,
  verifier_party_id    BIGINT UNSIGNED NULL,
  channel              VARCHAR(24)     NOT NULL,
  crypto_code          VARCHAR(32)     NOT NULL,
  system_status        VARCHAR(32)     NOT NULL,
  lsb_status           VARCHAR(32)     NULL,
  final_verdict        VARCHAR(24)     NOT NULL,
  claimed_doc_no       VARCHAR(32)     NULL,
  claimed_total_amount BIGINT          NULL,
  latency_ms           INT UNSIGNED    NOT NULL DEFAULT 0,
  verified_at          DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_cvl_seal_time (seal_id, verified_at),
  KEY idx_cvl_party_time (verifier_party_id, verified_at),
  KEY idx_cvl_verdict_time (final_verdict, verified_at),
  CONSTRAINT fk_cvl_seal FOREIGN KEY (seal_id) REFERENCES crypto_receipt_seals(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_cvl_account FOREIGN KEY (verifier_account_id) REFERENCES accounts(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_cvl_party FOREIGN KEY (verifier_party_id) REFERENCES parties(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT chk_cvl_channel CHECK (channel IN ('CAMERA', 'IMAGE_UPLOAD', 'TOKEN_TEXT', 'API')),
  CONSTRAINT chk_cvl_verdict CHECK (final_verdict IN ('VALID', 'WARN', 'REJECTED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE crypto_fraud_alerts (
  id                    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  created_at            DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at            DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  alert_no              VARCHAR(64)     NOT NULL,
  party_id              BIGINT UNSIGNED NULL,
  seal_id               BIGINT UNSIGNED NULL,
  verify_log_id         BIGINT UNSIGNED NOT NULL,
  exception_id          BIGINT UNSIGNED NULL,
  alert_code            VARCHAR(40)     NOT NULL,
  severity              VARCHAR(16)     NOT NULL DEFAULT 'HIGH',
  claimed_doc_no        VARCHAR(32)     NULL,
  claimed_total_amount  BIGINT          NULL,
  expected_total_amount BIGINT          NULL,
  summary               TEXT            NOT NULL,
  resolution_status     VARCHAR(24)     NOT NULL DEFAULT 'OPEN',
  resolved_by           BIGINT UNSIGNED NULL,
  resolved_at           DATETIME(3)     NULL,
  resolution_note       TEXT            NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cfa_alert_no (alert_no),
  UNIQUE KEY uq_cfa_verify_log (verify_log_id),
  UNIQUE KEY uq_cfa_exception (exception_id),
  KEY idx_cfa_party_open (party_id, resolution_status, created_at),
  CONSTRAINT fk_cfa_party FOREIGN KEY (party_id) REFERENCES parties(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_cfa_seal FOREIGN KEY (seal_id) REFERENCES crypto_receipt_seals(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_cfa_verify_log FOREIGN KEY (verify_log_id) REFERENCES crypto_verify_logs(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_cfa_exception FOREIGN KEY (exception_id) REFERENCES exceptions(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_cfa_resolved_by FOREIGN KEY (resolved_by) REFERENCES accounts(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT chk_cfa_severity CHECK (severity IN ('MEDIUM', 'HIGH', 'CRITICAL')),
  CONSTRAINT chk_cfa_resolution CHECK (resolution_status IN ('OPEN', 'REVIEWED', 'DISMISSED')),
  CONSTRAINT chk_cfa_resolve_note CHECK (resolution_status = 'OPEN' OR (resolved_at IS NOT NULL AND resolution_note IS NOT NULL AND CHAR_LENGTH(TRIM(resolution_note)) >= 5))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 4. Model Prisma 7 Siap Integrasi (`apps/api/prisma/schema.prisma` · Blok `B18`)

```prisma
// B18 — Crypto-Receipt, Offline Device Cert & Document Anti-Tamper
model CryptoSigningKeysRecord {
  id                  BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  createdAt           DateTime  @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt           DateTime  @updatedAt @map("updated_at") @db.DateTime(3)
  version             Int       @default(1) @db.UnsignedInt
  kid                 Int       @unique @db.UnsignedSmallInt
  label               String    @db.VarChar(120)
  algorithm           String    @default("ECDSA_P256_SHA256") @db.VarChar(32)
  kmsKeyRef           String    @unique @map("kms_key_ref") @db.VarChar(255)
  publicKeyCompressed Bytes     @map("public_key_compressed") @db.Binary(33)
  publicKeyRaw        Bytes     @map("public_key_raw") @db.Binary(65)
  fingerprintSha256   String    @unique @map("fingerprint_sha256") @db.Char(64)
  status              String    @default("ACTIVE") @db.VarChar(24)
  activatedAt         DateTime  @map("activated_at") @db.DateTime(3)
  retiredAt           DateTime? @map("retired_at") @db.DateTime(3)
  revokedAt           DateTime? @map("revoked_at") @db.DateTime(3)
  revokeReason        String?   @map("revoke_reason") @db.Text
  createdBy           BigInt    @map("created_by") @db.UnsignedBigInt
  revokedBy           BigInt?   @map("revoked_by") @db.UnsignedBigInt

  deviceCerts         CryptoDeviceCertsRecord[]
  seals               CryptoReceiptSealsRecord[]

  @@map("crypto_signing_keys")
}

// B18
model CryptoDeviceCertsRecord {
  id                     BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  createdAt              DateTime  @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt              DateTime  @updatedAt @map("updated_at") @db.DateTime(3)
  version                Int       @default(1) @db.UnsignedInt
  certSerial             String    @unique @map("cert_serial") @db.VarChar(64)
  partyId                BigInt    @map("party_id") @db.UnsignedBigInt
  cashierAccountId       BigInt    @map("cashier_account_id") @db.UnsignedBigInt
  rootKid                Int       @map("root_kid") @db.UnsignedSmallInt
  branchCode             String    @map("branch_code") @db.VarChar(16)
  deviceCode             String    @map("device_code") @db.VarChar(16)
  deviceLabel            String?   @map("device_label") @db.VarChar(120)
  devicePubkeyCompressed Bytes     @map("device_pubkey_compressed") @db.Binary(33)
  pubkeyFingerprint      String    @unique @map("pubkey_fingerprint") @db.Char(64)
  certBodyBin            Bytes     @map("cert_body_bin") @db.VarBinary(128)
  rootSignatureBin       Bytes     @map("root_signature_bin") @db.Binary(64)
  status                 String    @default("ACTIVE") @db.VarChar(24)
  issuedAt               DateTime  @map("issued_at") @db.DateTime(3)
  expiresAt              DateTime  @map("expires_at") @db.DateTime(3)
  revokedAt              DateTime? @map("revoked_at") @db.DateTime(3)
  revokedBy              BigInt?   @map("revoked_by") @db.UnsignedBigInt
  revokeReason           String?   @map("revoke_reason") @db.Text

  signingKey             CryptoSigningKeysRecord    @relation(fields: [rootKid], references: [kid], onDelete: Restrict, onUpdate: Restrict)
  seals                  CryptoReceiptSealsRecord[]

  @@index([partyId, status], map: "idx_cdc_party_status")
  @@index([branchCode, deviceCode], map: "idx_cdc_branch_device")
  @@map("crypto_device_certs")
}

// B18
model CryptoReceiptSealsRecord {
  id                BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  createdAt         DateTime  @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt         DateTime  @updatedAt @map("updated_at") @db.DateTime(3)
  version           Int       @default(1) @db.UnsignedInt
  sealNo            String    @unique @map("seal_no") @db.VarChar(64)
  partyId           BigInt    @map("party_id") @db.UnsignedBigInt
  orderId           BigInt?   @map("order_id") @db.UnsignedBigInt
  invoiceId         BigInt?   @map("invoice_id") @db.UnsignedBigInt
  invoiceRevisionId BigInt?   @unique @map("invoice_revision_id") @db.UnsignedBigInt
  returnId          BigInt?   @map("return_id") @db.UnsignedBigInt
  promoClaimId      BigInt?   @unique @map("promo_claim_id") @db.UnsignedBigInt
  docType           String    @map("doc_type") @db.VarChar(24)
  docNo             String    @map("doc_no") @db.VarChar(32)
  rev               Int       @default(1) @db.UnsignedInt
  tokenSha256       String    @unique @map("token_sha256") @db.Char(64)
  signMode          Int       @default(0) @map("sign_mode") @db.UnsignedTinyInt
  rootKid           Int       @map("root_kid") @db.UnsignedSmallInt
  deviceCertId      BigInt?   @map("device_cert_id") @db.UnsignedBigInt
  sellerCode        String    @map("seller_code") @db.VarChar(16)
  sellerLabel       String    @map("seller_label") @db.VarChar(64)
  paymentMethod     String    @map("payment_method") @db.VarChar(24)
  totalAmount       BigInt    @map("total_amount")
  itemCount         Int       @default(1) @map("item_count") @db.UnsignedInt
  totalQty          Int       @default(1) @map("total_qty") @db.UnsignedInt
  itemsDigestHex    String    @map("items_digest_hex") @db.Char(16)
  itemsSnapshotJson Json      @map("items_snapshot_json")
  issuedStatus      String    @map("issued_status") @db.VarChar(24)
  currentStatus     String    @map("current_status") @db.VarChar(24)
  statusNote        String?   @map("status_note") @db.Text
  scanCount         Int       @default(0) @map("scan_count") @db.UnsignedInt
  issuedAt          DateTime  @map("issued_at") @db.DateTime(3)
  expiresAt         DateTime? @map("expires_at") @db.DateTime(3)
  lastScannedAt     DateTime? @map("last_scanned_at") @db.DateTime(3)
  statusUpdatedAt   DateTime? @map("status_updated_at") @db.DateTime(3)
  issuedBy          BigInt    @map("issued_by") @db.UnsignedBigInt
  statusUpdatedBy   BigInt?   @map("status_updated_by") @db.UnsignedBigInt

  signingKey        CryptoSigningKeysRecord  @relation(fields: [rootKid], references: [kid], onDelete: Restrict, onUpdate: Restrict)
  deviceCert        CryptoDeviceCertsRecord? @relation(fields: [deviceCertId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  verifyLogs        CryptoVerifyLogsRecord[]
  fraudAlerts       CryptoFraudAlertsRecord[]

  @@unique([partyId, docType, docNo, rev], map: "uq_crs_party_doc_rev")
  @@index([partyId, docNo, rev], map: "idx_crs_party_doc")
  @@index([orderId], map: "idx_crs_order")
  @@index([currentStatus, issuedAt], map: "idx_crs_status")
  @@map("crypto_receipt_seals")
}

// B18
model CryptoVerifyLogsRecord {
  id                 BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  sealId             BigInt?   @map("seal_id") @db.UnsignedBigInt
  verifierAccountId  BigInt?   @map("verifier_account_id") @db.UnsignedBigInt
  verifierPartyId    BigInt?   @map("verifier_party_id") @db.UnsignedBigInt
  channel            String    @db.VarChar(24)
  cryptoCode         String    @map("crypto_code") @db.VarChar(32)
  systemStatus       String    @map("system_status") @db.VarChar(32)
  lsbStatus          String?   @map("lsb_status") @db.VarChar(32)
  finalVerdict       String    @map("final_verdict") @db.VarChar(24)
  claimedDocNo       String?   @map("claimed_doc_no") @db.VarChar(32)
  claimedTotalAmount BigInt?   @map("claimed_total_amount")
  latencyMs          Int       @default(0) @map("latency_ms") @db.UnsignedInt
  verifiedAt         DateTime  @default(now()) @map("verified_at") @db.DateTime(3)

  seal               CryptoReceiptSealsRecord? @relation(fields: [sealId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  fraudAlert         CryptoFraudAlertsRecord?

  @@index([sealId, verifiedAt], map: "idx_cvl_seal_time")
  @@index([verifierPartyId, verifiedAt], map: "idx_cvl_party_time")
  @@index([finalVerdict, verifiedAt], map: "idx_cvl_verdict_time")
  @@map("crypto_verify_logs")
}

// B18
model CryptoFraudAlertsRecord {
  id                  BigInt    @id @default(autoincrement()) @db.UnsignedBigInt
  createdAt           DateTime  @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt           DateTime  @updatedAt @map("updated_at") @db.DateTime(3)
  alertNo             String    @unique @map("alert_no") @db.VarChar(64)
  partyId             BigInt?   @map("party_id") @db.UnsignedBigInt
  sealId              BigInt?   @map("seal_id") @db.UnsignedBigInt
  verifyLogId         BigInt    @unique @map("verify_log_id") @db.UnsignedBigInt
  exceptionId         BigInt?   @unique @map("exception_id") @db.UnsignedBigInt
  alertCode           String    @map("alert_code") @db.VarChar(40)
  severity            String    @default("HIGH") @db.VarChar(16)
  claimedDocNo        String?   @map("claimed_doc_no") @db.VarChar(32)
  claimedTotalAmount  BigInt?   @map("claimed_total_amount")
  expectedTotalAmount BigInt?   @map("expected_total_amount")
  summary             String    @db.Text
  resolutionStatus    String    @default("OPEN") @map("resolution_status") @db.VarChar(24)
  resolvedBy          BigInt?   @map("resolved_by") @db.UnsignedBigInt
  resolvedAt          DateTime? @map("resolved_at") @db.DateTime(3)
  resolutionNote      String?   @map("resolution_note") @db.Text

  seal                CryptoReceiptSealsRecord? @relation(fields: [sealId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  verifyLog           CryptoVerifyLogsRecord    @relation(fields: [verifyLogId], references: [id], onDelete: Restrict, onUpdate: Restrict)

  @@index([partyId, resolutionStatus, createdAt], map: "idx_cfa_party_open")
  @@map("crypto_fraud_alerts")
}
```

---

## 5. Matriks Uji Integritas Basis Data Wajib

1. **Kunci Tunggal Root Aktif (`uq_csk_single_active`):** Insert 2 baris `crypto_signing_keys` dengan `status = 'ACTIVE'` → wajib ditolak MariaDB (`1062 Duplicate entry`).
2. **Larangan Nominal `<= Rp0` (`chk_crs_total_pos` — `PM-CR09`):** Insert `crypto_receipt_seals` dengan `total_amount = 0` atau `-1000` → wajib ditolak `CHECK constraint`.
3. **Kunci Unik Dokumen & Revisi (`uq_crs_party_doc_rev` — `PM-CR03`):** Insert 2 segel berbeda untuk `(party_id, doc_type, doc_no, rev)` identik → wajib ditolak `1062 Duplicate entry`.
4. **Kepatuhan Mode 0 vs Mode 1 (`chk_crs_sign_mode`):** Insert `sign_mode = 1` dengan `device_cert_id = NULL` (atau `sign_mode = 0` dengan `device_cert_id IS NOT NULL`) → wajib ditolak `CHECK constraint`.
5. **Alasan Pencabutan Wajib (`chk_csk_revoke_reason`, `chk_cdc_revoke_reason`):** Update status ke `REVOKED` tanpa `revoke_reason` minimal 5 karakter → wajib ditolak `CHECK constraint`.
6. **Anti *Hard Delete* (`ON DELETE RESTRICT`):** Percobaan `DELETE` pada `crypto_signing_keys`, `crypto_device_certs`, atau `crypto_receipt_seals` yang masih direferensikan → wajib ditolak `1451 Foreign key constraint`.
7. **Idempotensi Redeem Kupon (`SELECT ... FOR UPDATE`):** 2 permintaan paralel `POST /seals/:id/redeem` pada kupon `AKTIF` hanya boleh meluluskan tepat 1 permintaan; permintaan kedua ditolak `409 ALREADY_REDEEMED` dan dicatat ke `crypto_fraud_alerts`.
