# ERD Teknis & Skema Basis Data — Modul Universal QRIS (`B16`)

> **Batas eksperimen.** Usulan di playground memerlukan keputusan terpisah dari pemilik sebelum integrasi. PRD dan ERD Final 3.2 tetap berlaku. QRIS belum diaktifkan di aplikasi maupun database utama.

> **Target Basis Data:** MariaDB 10.11+ / 11.x (`InnoDB`, `utf8mb4_unicode_ci`) via **Prisma 7** (`@prisma/adapter-mariadb`)  
> **Integrasi Skema Utama:** `apps/api/prisma/schema.prisma` (Blok eksisting `B01`–`B15`, penambahan baru Blok **`B16 — Universal QRIS`**)  
> **Dokumen Pendamping:** [PRD-QRIS.md](./PRD-QRIS.md)  
> **Prinsip Integritas:** Seluruh migrasi bersifat **100% aditif (*non-breaking*)**, tanpa *hard delete* (`ON DELETE RESTRICT ON UPDATE RESTRICT`), nominal uang wajib `BIGINT` Rupiah bulat, dan seluruh transaksi finansial/stok dikunci idempoten di level database.

---

## 1. Diagram Relasi Entitas (*Mermaid ERD*)

```mermaid
erDiagram
    parties ||--o{ qris_profiles : "memiliki (0..N)"
    parties ||--o{ qris_charges : "menjual (0..N)"
    accounts ||--o{ qris_profiles : "created_by / updated_by"
    files |o--o{ qris_profiles : "source_file_id (foto asli)"

    qris_profiles ||--o{ qris_charges : "profile_id (sumber statis)"
    qris_profiles |o--o{ invoice_revisions : "qris_profile_id (Fase 2)"

    orders ||--o{ qris_charges : "order_id"
    invoices ||--o{ qris_charges : "invoice_id"
    invoice_revisions ||--o{ qris_charges : "revision_id (1 PENDING aktif)"
    policy_versions |o--o{ qris_charges : "mdr_policy_id"
    accounts |o--o{ qris_charges : "confirmed_by"

    qris_charges ||--o{ qris_events : "charge_id (audit transisi)"
    qris_charges |o--o| settlements : "qris_charge_id UNIQUE (1-to-1 lunas)"
    qris_charges |o--o{ exceptions : "qris_charge_id (late/dispute)"

    settlements ||--o{ money_events : "settlement_id"
    payment_proofs |o--o| settlements : "proof_id (bukti opsional)"

    parties ||--o{ qris_validation_rejections : "party_id"
    accounts ||--o{ qris_validation_rejections : "actor_id"

    qris_profiles {
        bigint id PK
        bigint party_id FK
        varchar provider_mode
        varchar label
        varchar display_name
        varchar acquirer_domain
        varchar acquirer_label
        varchar merchant_name
        varchar merchant_city
        varchar nmid
        char mcc
        varchar merchant_criteria
        varchar business_tier
        char currency_code
        char country_code
        text static_payload
        char payload_digest
        bigint source_file_id FK
        boolean is_default
        varchar status
        datetime validated_at
        datetime archived_at
        bigint created_by FK
        bigint updated_by FK
        int version
    }

    qris_charges {
        bigint id PK
        varchar charge_no UK
        bigint party_id FK
        bigint profile_id FK
        bigint order_id FK
        bigint invoice_id FK
        bigint revision_id FK
        bigint amount
        bigint estimated_mdr_amount
        bigint mdr_policy_id FK
        text dynamic_payload
        char dynamic_crc
        varchar acquirer_label_snapshot
        varchar merchant_name_snapshot
        varchar status
        datetime expires_at
        datetime paid_at
        datetime cancelled_at
        bigint confirmed_by FK
        varchar external_ref
        text note
        int version
    }

    qris_events {
        bigint id PK
        bigint charge_id FK
        varchar event_key UK
        varchar prev_status
        varchar next_status
        bigint actor_id FK
        text reason
        json meta_json
        datetime occurred_at
    }

    qris_validation_rejections {
        bigint id PK
        bigint party_id FK
        bigint actor_id FK
        varchar source_kind
        varchar error_code
        varchar payload_prefix
        varchar reason_short
        datetime occurred_at
    }
```

---

## 2. Kamus Data Detail per Entitas

### 2.1 Tabel Baru 1 — `qris_profiles` (Master QRIS Statis Merchant per Pihak)
Menyimpan profil QRIS Merchant milik setiap pihak penjual (`parties.id`: Pusat, Cabang, Leader, atau Agen). Berdampingan secara sejajar dengan tabel `bank_accounts` (`B03`).

| Kolom | Tipe MariaDB | Null | Default | Keterangan & Aturan Bisnis |
| :--- | :--- | :-: | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | `AUTO_INCREMENT` | Primary Key |
| `created_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Waktu dibuat (UTC) |
| `updated_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Diperbarui otomatis saat mutasi |
| `version` | `INT UNSIGNED` | NO | `1` | *Optimistic concurrency lock* |
| `party_id` | `BIGINT UNSIGNED` | NO | — | FK → `parties.id`. Pihak pemilik QRIS (`CENTRAL`/`BRANCH`/`MEMBER`). |
| `provider_mode` | `VARCHAR(48)` | NO | `'STATIC_CONVERSION'` | Mode integrasi: `'STATIC_CONVERSION'` (Fase 1), slot ekstensi `'GATEWAY_API'` / `'BISNAP_API'`. |
| `label` | `VARCHAR(120)` | YES | `NULL` | Label opsional dari user (mis. `"QRIS Kasir Depan"`). |
| `display_name` | `VARCHAR(191)` | NO | — | Nama toko yang tampil di struk & layar POS (default dari `merchant_name`). |
| `acquirer_domain` | `VARCHAR(191)` | NO | — | Reverse-domain Tag `26..50` subtag `00` (mis. `ID.CO.BRI.WWW`, `COM.GO-JEK.WWW`). |
| `acquirer_label` | `VARCHAR(120)` | NO | — | Label penyedia ramah pengguna (`BCA`, `BRI`, `GoPay Merchant`, `DANA Bisnis`, dll.). |
| `merchant_name` | `VARCHAR(191)` | NO | — | Nilai asli Tag `59` dari payload QRIS. |
| `merchant_city` | `VARCHAR(120)` | NO | `'-'` | Nilai asli Tag `60` dari payload QRIS. |
| `nmid` | `VARCHAR(64)` | YES | `NULL` | National Merchant ID dari Tag `51` subtag `02` (jika ada). |
| `mcc` | `CHAR(4)` | NO | — | Merchant Category Code 4 digit (Tag `52`, dilarang `'0000'`). |
| `merchant_criteria` | `VARCHAR(16)` | YES | `NULL` | Subtag `03` (`UMI`, `UKE`, `UME`, `UBE`, `URE`). |
| `business_tier` | `VARCHAR(24)` | NO | `'UMI'` | Kategori MDR untuk laporan estimasi: `'UMI'` \| `'REGULAR'`. |
| `currency_code` | `CHAR(3)` | NO | `'360'` | Kode mata uang ISO 4217 (wajib `'360'` = IDR). |
| `country_code` | `CHAR(2)` | NO | `'ID'` | Kode negara ISO 3166-1 (wajib `'ID'`). |
| `static_payload` | `TEXT` | NO | — | String EMVCo statis utuh (spasi internal Tag `59`/`60` **wajib dipertahankan**). |
| `payload_digest` | `CHAR(64)` | NO | — | `SHA-256` hex dari `static_payload` untuk deteksi duplikat cepat. |
| `source_file_id` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `files.id`. File gambar asli hasil sanitasi `sharp` (NULL jika input tempel teks). |
| `is_default` | `TINYINT(1)` | NO | `0` | Penanda QRIS utama untuk `party_id`. |
| `status` | `VARCHAR(48)` | NO | `'ACTIVE'` | `'ACTIVE'` \| `'INACTIVE'` \| `'ARCHIVED'`. |
| `active_default_guard` | `BIGINT UNSIGNED` | YES | *GENERATED* | `IF(status = 'ACTIVE' AND is_default = 1, party_id, NULL)` — `UNIQUE` menjamin maks **1 default aktif** per `party_id`. |
| `active_digest_guard` | `CHAR(64)` | YES | *GENERATED* | `IF(status <> 'ARCHIVED', payload_digest, NULL)` — `UNIQUE(party_id, active_digest_guard)` cegah upload QRIS sama 2×. |
| `validated_at` | `DATETIME(3)` | NO | — | Waktu terakhir lolos 12 aturan validasi EMVCo. |
| `archived_at` | `DATETIME(3)` | YES | `NULL` | Diisi saat `status = 'ARCHIVED'`. |
| `created_by` | `BIGINT UNSIGNED` | NO | — | FK → `accounts.id`. |
| `updated_by` | `BIGINT UNSIGNED` | NO | — | FK → `accounts.id`. |

---

### 2.2 Tabel Baru 2 — `qris_charges` (Tagihan QRIS Dinamis per Transaksi)
Menyimpan setiap tagihan QRIS dinamis yang diterbitkan untuk 1 revisi invoice (`invoice_revisions.id`) pada 1 pesanan (`orders.id`).

| Kolom | Tipe MariaDB | Null | Default | Keterangan & Aturan Bisnis |
| :--- | :--- | :-: | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | `AUTO_INCREMENT` | Primary Key |
| `created_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Waktu dibuat |
| `updated_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Waktu diperbarui |
| `version` | `INT UNSIGNED` | NO | `1` | *Optimistic concurrency lock* |
| `charge_no` | `VARCHAR(64)` | NO | — | `UNIQUE`. Nomor referensi unik (`QR-YYYYMMDD-XXXXXX`). |
| `party_id` | `BIGINT UNSIGNED` | NO | — | FK → `parties.id` (wajib cocok dengan `orders.seller_id` & `qris_profiles.party_id`). |
| `profile_id` | `BIGINT UNSIGNED` | NO | — | FK → `qris_profiles.id` (profil QRIS sumber yang dipakai). |
| `order_id` | `BIGINT UNSIGNED` | NO | — | FK → `orders.id`. |
| `invoice_id` | `BIGINT UNSIGNED` | NO | — | FK → `invoices.id`. |
| `revision_id` | `BIGINT UNSIGNED` | NO | — | FK → `invoice_revisions.id` (mengunci nominal terhadap revisi invoice spesifik). |
| `amount` | `BIGINT` | NO | — | Nominal Rupiah bulat (`> 0`, wajib `=== invoice_revisions.due`). |
| `estimated_mdr_amount` | `BIGINT` | NO | `0` | Estimasi MDR informatif (`>= 0`) sesuai `mdr_policy_id` saat diterbitkan. |
| `mdr_policy_id` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `policy_versions.id` (`qris.mdr_schedule` aktif saat itu). |
| `dynamic_payload` | `TEXT` | NO | — | String EMVCo dinamis (`01=12`, `54=<amount>`, `63=<CRC16>`). |
| `dynamic_crc` | `CHAR(4)` | NO | — | 4 karakter HEX `CRC16` hasil perhitungan untuk verifikasi cepat. |
| `acquirer_label_snapshot` | `VARCHAR(120)` | NO | — | Snapshot label penyedia saat transaksi (imun terhadap perubahan/arsip profil). |
| `merchant_name_snapshot` | `VARCHAR(191)` | NO | — | Snapshot nama merchant saat transaksi. |
| `status` | `VARCHAR(48)` | NO | `'PENDING'` | `'PENDING'` \| `'PAID'` \| `'CANCELLED'` \| `'EXPIRED'` \| `'SUPERSEDED'` \| `'PAID_LATE_REVIEW'` \| `'VOIDED'`. |
| `pending_revision_guard` | `BIGINT UNSIGNED` | YES | *GENERATED* | `IF(status = 'PENDING', revision_id, NULL)` — `UNIQUE` menjamin maks **1 QR `PENDING`** per `invoice_revisions.id`. |
| `expires_at` | `DATETIME(3)` | NO | — | Waktu kedaluwarsa tampilan layar (dari `policy_versions` `qris.charge_ttl_seconds`). |
| `paid_at` | `DATETIME(3)` | YES | `NULL` | Waktu pelunasan terkonfirmasi. |
| `cancelled_at` | `DATETIME(3)` | YES | `NULL` | Waktu pembatalan manual. |
| `confirmed_by` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `accounts.id` (kasir/penjual yang mengonfirmasi lunas). |
| `external_ref` | `VARCHAR(191)` | YES | `NULL` | Opsional nomor referensi eksternal (juga menjadi slot *referenceNo* untuk Fase 2 API). |
| `note` | `TEXT` | YES | `NULL` | Catatan operasional (mis. alasan batal / review pembayaran terlambat). |

---

### 2.3 Tabel Baru 3 — `qris_events` (*Append-Only State Transition Log*)
Menyimpan riwayat transisi status `qris_charges` secara permanen dan idempoten (mengikuti pola `order_events` & `account_events`).

| Kolom | Tipe MariaDB | Null | Default | Keterangan |
| :--- | :--- | :-: | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | `AUTO_INCREMENT` | Primary Key |
| `created_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Waktu pencatatan |
| `charge_id` | `BIGINT UNSIGNED` | NO | — | FK → `qris_charges.id` |
| `event_key` | `VARCHAR(191)` | NO | — | `UNIQUE`. Kunci idempotensi (mis. `QR_CHG:<id>:CREATED`, `QR_CHG:<id>:PAID`). |
| `prev_status` | `VARCHAR(48)` | YES | `NULL` | Status sebelum transisi |
| `next_status` | `VARCHAR(48)` | NO | — | Status sesudah transisi |
| `actor_id` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `accounts.id` (`NULL` jika dipicu sistem/scheduler expiry) |
| `reason` | `TEXT` | YES | `NULL` | Alasan transisi |
| `meta_json` | `JSON` | YES | `NULL` | Metadata ringkas (mis. `proof_id`, `settlement_id`, `trace_id`) |
| `occurred_at` | `DATETIME(3)` | NO | — | Timestamp kejadian aktual |

---

### 2.4 Tabel Baru 4 — `qris_validation_rejections` (Telemetri Penolakan QR Tidak Kompatibel)
Mencatat percobaan unggahan QR tidak valid (tanpa menyimpan payload penuh sensitif) untuk audit keamanan & perbaikan panduan UX.

| Kolom | Tipe MariaDB | Null | Default | Keterangan |
| :--- | :--- | :-: | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | `AUTO_INCREMENT` | Primary Key |
| `created_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Waktu pencatatan |
| `party_id` | `BIGINT UNSIGNED` | NO | — | FK → `parties.id` |
| `actor_id` | `BIGINT UNSIGNED` | NO | — | FK → `accounts.id` |
| `source_kind` | `VARCHAR(16)` | NO | — | `'IMAGE'` \| `'TEXT'` |
| `error_code` | `VARCHAR(64)` | NO | — | Salah satu dari 12 kode penolakan (`QRIS_LINK_OR_PERSONAL`, `QRIS_DYNAMIC_NOT_ALLOWED`, dll.) |
| `payload_prefix` | `VARCHAR(32)` | YES | `NULL` | Maksimal 32 karakter awal yang disanitasi untuk diagnostik |
| `reason_short` | `VARCHAR(255)` | NO | — | Ringkasan alasan penolakan |
| `occurred_at` | `DATETIME(3)` | NO | — | Timestamp kejadian |

---

### 2.5 Perubahan Aditif (*Non-Breaking*) pada Tabel Eksisting

| Tabel Eksisting | Blok | Kolom / Indeks Baru | Tujuan Integritas |
| :--- | :---: | :--- | :--- |
| `settlements` | `B07` | `qris_charge_id BIGINT UNSIGNED NULL UNIQUE` + `FK -> qris_charges.id ON DELETE RESTRICT` | Menjamin **1 tagihan QRIS maksimal menghasilkan 1 pelunasan (`settlements`)** di seluruh sejarah database! Nilai `settlements.method` mendukung `'QRIS_DYNAMIC'`. |
| `invoice_revisions` | `B06` | `qris_profile_id BIGINT UNSIGNED NULL` + `FK -> qris_profiles.id ON DELETE RESTRICT` + `INDEX(qris_profile_id)` | Menghubungkan revisi invoice (Fase 2 non-POS) ke profil QRIS tujuan penjual, sejajar dengan `bank_id`. |
| `exceptions` | `B07` | `qris_charge_id BIGINT UNSIGNED NULL` + `FK -> qris_charges.id ON DELETE RESTRICT` + `INDEX(qris_charge_id)` | Memungkinkan pencatatan pengecualian (`kind = 'QRIS_LATE_PAYMENT'` / `'QRIS_DUPLICATE_SCAN_REPORT'`) terikat langsung ke `qris_charges`. |

---

## 3. Skrip DDL MariaDB Siap Migrasi (`SQL`)

```sql
-- ============================================================================
-- MIGRASI BLOK B16: UNIVERSAL QRIS (ADITIF & NON-BREAKING)
-- Target: MariaDB 10.11+ / InnoDB / utf8mb4_unicode_ci
-- ============================================================================

-- 1. Master Profil QRIS per Pihak Penjual (parties)
CREATE TABLE `qris_profiles` (
  `id`                   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `created_at`           DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`           DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `version`              INT UNSIGNED    NOT NULL DEFAULT 1,
  `party_id`             BIGINT UNSIGNED NOT NULL,
  `provider_mode`        VARCHAR(48)     NOT NULL DEFAULT 'STATIC_CONVERSION',
  `label`                VARCHAR(120)    NULL,
  `display_name`         VARCHAR(191)    NOT NULL,
  `acquirer_domain`      VARCHAR(191)    NOT NULL,
  `acquirer_label`       VARCHAR(120)    NOT NULL,
  `merchant_name`        VARCHAR(191)    NOT NULL,
  `merchant_city`        VARCHAR(120)    NOT NULL DEFAULT '-',
  `nmid`                 VARCHAR(64)     NULL,
  `mcc`                  CHAR(4)         NOT NULL,
  `merchant_criteria`    VARCHAR(16)     NULL,
  `business_tier`        VARCHAR(24)     NOT NULL DEFAULT 'UMI',
  `currency_code`        CHAR(3)         NOT NULL DEFAULT '360',
  `country_code`         CHAR(2)         NOT NULL DEFAULT 'ID',
  `static_payload`       TEXT            NOT NULL,
  `payload_digest`       CHAR(64)        NOT NULL,
  `source_file_id`       BIGINT UNSIGNED NULL,
  `is_default`           TINYINT(1)      NOT NULL DEFAULT 0,
  `status`               VARCHAR(48)     NOT NULL DEFAULT 'ACTIVE',
  `active_default_guard` BIGINT UNSIGNED GENERATED ALWAYS AS (
    IF(`status` = 'ACTIVE' AND `is_default` = 1, `party_id`, NULL)
  ) STORED,
  `active_digest_guard`  CHAR(64) GENERATED ALWAYS AS (
    IF(`status` <> 'ARCHIVED', `payload_digest`, NULL)
  ) STORED,
  `validated_at`         DATETIME(3)     NOT NULL,
  `archived_at`          DATETIME(3)     NULL,
  `created_by`           BIGINT UNSIGNED NOT NULL,
  `updated_by`           BIGINT UNSIGNED NOT NULL,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_qris_profiles_active_default` (`active_default_guard`),
  UNIQUE KEY `uq_qris_profiles_party_active_digest` (`party_id`, `active_digest_guard`),
  KEY `idx_qris_profiles_party_status` (`party_id`, `status`),
  KEY `idx_qris_profiles_source_file` (`source_file_id`),
  KEY `idx_qris_profiles_created_by` (`created_by`),
  KEY `idx_qris_profiles_updated_by` (`updated_by`),

  CONSTRAINT `chk_qris_profiles_provider_mode`
    CHECK (`provider_mode` IN ('STATIC_CONVERSION', 'GATEWAY_API', 'BISNAP_API')),
  CONSTRAINT `chk_qris_profiles_business_tier`
    CHECK (`business_tier` IN ('UMI', 'REGULAR')),
  CONSTRAINT `chk_qris_profiles_status`
    CHECK (`status` IN ('ACTIVE', 'INACTIVE', 'ARCHIVED')),
  CONSTRAINT `chk_qris_profiles_currency_country`
    CHECK (`currency_code` = '360' AND `country_code` = 'ID'),
  CONSTRAINT `chk_qris_profiles_mcc`
    CHECK (`mcc` <> '0000' AND CHAR_LENGTH(`mcc`) = 4),

  CONSTRAINT `fk_qris_profiles_party_id`
    FOREIGN KEY (`party_id`) REFERENCES `parties` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_qris_profiles_source_file_id`
    FOREIGN KEY (`source_file_id`) REFERENCES `files` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_qris_profiles_created_by`
    FOREIGN KEY (`created_by`) REFERENCES `accounts` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_qris_profiles_updated_by`
    FOREIGN KEY (`updated_by`) REFERENCES `accounts` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tagihan QRIS Dinamis per Revisi Invoice / Transaksi POS
CREATE TABLE `qris_charges` (
  `id`                      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `created_at`              DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`              DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `version`                 INT UNSIGNED    NOT NULL DEFAULT 1,
  `charge_no`               VARCHAR(64)     NOT NULL,
  `party_id`                BIGINT UNSIGNED NOT NULL,
  `profile_id`              BIGINT UNSIGNED NOT NULL,
  `order_id`                BIGINT UNSIGNED NOT NULL,
  `invoice_id`              BIGINT UNSIGNED NOT NULL,
  `revision_id`             BIGINT UNSIGNED NOT NULL,
  `amount`                  BIGINT          NOT NULL,
  `estimated_mdr_amount`    BIGINT          NOT NULL DEFAULT 0,
  `mdr_policy_id`           BIGINT UNSIGNED NULL,
  `dynamic_payload`         TEXT            NOT NULL,
  `dynamic_crc`             CHAR(4)         NOT NULL,
  `acquirer_label_snapshot` VARCHAR(120)    NOT NULL,
  `merchant_name_snapshot`  VARCHAR(191)    NOT NULL,
  `status`                  VARCHAR(48)     NOT NULL DEFAULT 'PENDING',
  `pending_revision_guard`  BIGINT UNSIGNED GENERATED ALWAYS AS (
    IF(`status` = 'PENDING', `revision_id`, NULL)
  ) STORED,
  `expires_at`              DATETIME(3)     NOT NULL,
  `paid_at`                 DATETIME(3)     NULL,
  `cancelled_at`            DATETIME(3)     NULL,
  `confirmed_by`            BIGINT UNSIGNED NULL,
  `external_ref`            VARCHAR(191)    NULL,
  `note`                    TEXT            NULL,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_qris_charges_charge_no` (`charge_no`),
  UNIQUE KEY `uq_qris_charges_pending_revision` (`pending_revision_guard`),
  KEY `idx_qris_charges_party_status_created` (`party_id`, `status`, `created_at`),
  KEY `idx_qris_charges_profile_status` (`profile_id`, `status`),
  KEY `idx_qris_charges_order_id` (`order_id`),
  KEY `idx_qris_charges_invoice_id` (`invoice_id`),
  KEY `idx_qris_charges_revision_id` (`revision_id`),
  KEY `idx_qris_charges_status_expires` (`status`, `expires_at`),
  KEY `idx_qris_charges_mdr_policy_id` (`mdr_policy_id`),
  KEY `idx_qris_charges_confirmed_by` (`confirmed_by`),

  CONSTRAINT `chk_qris_charges_amounts`
    CHECK (`amount` > 0 AND `estimated_mdr_amount` >= 0 AND `estimated_mdr_amount` <= `amount`),
  CONSTRAINT `chk_qris_charges_status`
    CHECK (`status` IN (
      'PENDING', 'PAID', 'CANCELLED', 'EXPIRED', 'SUPERSEDED', 'PAID_LATE_REVIEW', 'VOIDED'
    )),

  CONSTRAINT `fk_qris_charges_party_id`
    FOREIGN KEY (`party_id`) REFERENCES `parties` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_qris_charges_profile_id`
    FOREIGN KEY (`profile_id`) REFERENCES `qris_profiles` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_qris_charges_order_id`
    FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_qris_charges_invoice_id`
    FOREIGN KEY (`invoice_id`) REFERENCES `invoices` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_qris_charges_revision_id`
    FOREIGN KEY (`revision_id`) REFERENCES `invoice_revisions` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_qris_charges_mdr_policy_id`
    FOREIGN KEY (`mdr_policy_id`) REFERENCES `policy_versions` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_qris_charges_confirmed_by`
    FOREIGN KEY (`confirmed_by`) REFERENCES `accounts` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Log Transisi Status QRIS (Immutable Append-Only)
CREATE TABLE `qris_events` (
  `id`          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `created_at`  DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `charge_id`   BIGINT UNSIGNED NOT NULL,
  `event_key`   VARCHAR(191)    NOT NULL,
  `prev_status` VARCHAR(48)     NULL,
  `next_status` VARCHAR(48)     NOT NULL,
  `actor_id`    BIGINT UNSIGNED NULL,
  `reason`      TEXT            NULL,
  `meta_json`   JSON            NULL,
  `occurred_at` DATETIME(3)     NOT NULL,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_qris_events_event_key` (`event_key`),
  KEY `idx_qris_events_charge_occurred` (`charge_id`, `occurred_at`),
  KEY `idx_qris_events_actor_id` (`actor_id`),

  CONSTRAINT `fk_qris_events_charge_id`
    FOREIGN KEY (`charge_id`) REFERENCES `qris_charges` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_qris_events_actor_id`
    FOREIGN KEY (`actor_id`) REFERENCES `accounts` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Log Penolakan Validasi QR Tidak Kompatibel (Immutable Append-Only)
CREATE TABLE `qris_validation_rejections` (
  `id`             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `created_at`     DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `party_id`       BIGINT UNSIGNED NOT NULL,
  `actor_id`       BIGINT UNSIGNED NOT NULL,
  `source_kind`    VARCHAR(16)     NOT NULL,
  `error_code`     VARCHAR(64)     NOT NULL,
  `payload_prefix` VARCHAR(32)     NULL,
  `reason_short`   VARCHAR(255)    NOT NULL,
  `occurred_at`    DATETIME(3)     NOT NULL,

  PRIMARY KEY (`id`),
  KEY `idx_qris_rej_party_occurred` (`party_id`, `occurred_at`),
  KEY `idx_qris_rej_error_code` (`error_code`, `occurred_at`),
  KEY `idx_qris_rej_actor_id` (`actor_id`),

  CONSTRAINT `chk_qris_rej_source_kind`
    CHECK (`source_kind` IN ('IMAGE', 'TEXT')),
  CONSTRAINT `fk_qris_rej_party_id`
    FOREIGN KEY (`party_id`) REFERENCES `parties` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_qris_rej_actor_id`
    FOREIGN KEY (`actor_id`) REFERENCES `accounts` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Perubahan Aditif pada Tabel Eksisting (B06 & B07)
ALTER TABLE `invoice_revisions`
  ADD COLUMN `qris_profile_id` BIGINT UNSIGNED NULL AFTER `bank_id`,
  ADD KEY `idx_invoice_revisions_qris_profile_id` (`qris_profile_id`),
  ADD CONSTRAINT `fk_invoice_revisions_qris_profile_id`
    FOREIGN KEY (`qris_profile_id`) REFERENCES `qris_profiles` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `settlements`
  ADD COLUMN `qris_charge_id` BIGINT UNSIGNED NULL AFTER `bank_entry_id`,
  ADD UNIQUE KEY `uq_settlements_qris_charge_id` (`qris_charge_id`),
  ADD CONSTRAINT `fk_settlements_qris_charge_id`
    FOREIGN KEY (`qris_charge_id`) REFERENCES `qris_charges` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `exceptions`
  ADD COLUMN `qris_charge_id` BIGINT UNSIGNED NULL AFTER `credit_id`,
  ADD KEY `idx_exceptions_qris_charge_id` (`qris_charge_id`),
  ADD CONSTRAINT `fk_exceptions_qris_charge_id`
    FOREIGN KEY (`qris_charge_id`) REFERENCES `qris_charges` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT;
```

---

## 4. Fragmen Skema Prisma 7 (`apps/api/prisma/schema.prisma`)

Mengikuti persis konvensi penamaan model `*Record`, relasi `link_*` / `via_*`, dan tipe data di `apps/api/prisma/schema.prisma`:

```prisma
// ============================================================================
// B16 — UNIVERSAL QRIS
// ============================================================================

// B16
model QrisProfilesRecord {
  id                                    BigInt                   @id @default(autoincrement()) @db.UnsignedBigInt
  created_at                            DateTime                 @default(now()) @db.DateTime(3)
  updated_at                            DateTime                 @default(now()) @updatedAt @db.DateTime(3)
  version                               Int                      @default(1) @db.UnsignedInt
  party_id                              BigInt                   @db.UnsignedBigInt
  link_party_id                         PartiesRecord            @relation("qris_profiles_party_id", fields: [party_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  provider_mode                         String                   @default("STATIC_CONVERSION") @db.VarChar(48)
  label                                 String?                  @db.VarChar(120)
  display_name                          String                   @db.VarChar(191)
  acquirer_domain                       String                   @db.VarChar(191)
  acquirer_label                        String                   @db.VarChar(120)
  merchant_name                         String                   @db.VarChar(191)
  merchant_city                         String                   @default("-") @db.VarChar(120)
  nmid                                  String?                  @db.VarChar(64)
  mcc                                   String                   @db.Char(4)
  merchant_criteria                     String?                  @db.VarChar(16)
  business_tier                         String                   @default("UMI") @db.VarChar(24)
  currency_code                         String                   @default("360") @db.Char(3)
  country_code                          String                   @default("ID") @db.Char(2)
  static_payload                        String                   @db.Text
  payload_digest                        String                   @db.Char(64)
  source_file_id                        BigInt?                  @db.UnsignedBigInt
  link_source_file_id                   FilesRecord?             @relation("qris_profiles_source_file_id", fields: [source_file_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  is_default                            Boolean                  @default(false)
  status                                String                   @default("ACTIVE") @db.VarChar(48)
  validated_at                          DateTime                 @db.DateTime(3)
  archived_at                           DateTime?                @db.DateTime(3)
  created_by                            BigInt                   @db.UnsignedBigInt
  link_created_by                       AccountsRecord           @relation("qris_profiles_created_by", fields: [created_by], references: [id], onDelete: Restrict, onUpdate: Restrict)
  updated_by                            BigInt                   @db.UnsignedBigInt
  link_updated_by                       AccountsRecord           @relation("qris_profiles_updated_by", fields: [updated_by], references: [id], onDelete: Restrict, onUpdate: Restrict)
  via_qris_charges_profile_id           QrisChargesRecord[]      @relation("qris_charges_profile_id")
  via_invoice_revisions_qris_profile_id InvoiceRevisionsRecord[] @relation("invoice_revisions_qris_profile_id")

  @@index([party_id, status])
  @@index([source_file_id])
  @@index([created_by])
  @@index([updated_by])
  @@map("qris_profiles")
}

// B16
model QrisChargesRecord {
  id                             BigInt                 @id @default(autoincrement()) @db.UnsignedBigInt
  created_at                     DateTime               @default(now()) @db.DateTime(3)
  updated_at                     DateTime               @default(now()) @updatedAt @db.DateTime(3)
  version                        Int                    @default(1) @db.UnsignedInt
  charge_no                      String                 @unique @db.VarChar(64)
  party_id                       BigInt                 @db.UnsignedBigInt
  link_party_id                  PartiesRecord          @relation("qris_charges_party_id", fields: [party_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  profile_id                     BigInt                 @db.UnsignedBigInt
  link_profile_id                QrisProfilesRecord     @relation("qris_charges_profile_id", fields: [profile_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  order_id                       BigInt                 @db.UnsignedBigInt
  link_order_id                  OrdersRecord           @relation("qris_charges_order_id", fields: [order_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  invoice_id                     BigInt                 @db.UnsignedBigInt
  link_invoice_id                InvoicesRecord         @relation("qris_charges_invoice_id", fields: [invoice_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  revision_id                    BigInt                 @db.UnsignedBigInt
  link_revision_id               InvoiceRevisionsRecord @relation("qris_charges_revision_id", fields: [revision_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  amount                         BigInt
  estimated_mdr_amount           BigInt                 @default(0)
  mdr_policy_id                  BigInt?                @db.UnsignedBigInt
  link_mdr_policy_id             PolicyVersionsRecord?  @relation("qris_charges_mdr_policy_id", fields: [mdr_policy_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  dynamic_payload                String                 @db.Text
  dynamic_crc                    String                 @db.Char(4)
  acquirer_label_snapshot        String                 @db.VarChar(120)
  merchant_name_snapshot         String                 @db.VarChar(191)
  status                         String                 @default("PENDING") @db.VarChar(48)
  expires_at                     DateTime               @db.DateTime(3)
  paid_at                        DateTime?              @db.DateTime(3)
  cancelled_at                   DateTime?              @db.DateTime(3)
  confirmed_by                   BigInt?                @db.UnsignedBigInt
  link_confirmed_by              AccountsRecord?        @relation("qris_charges_confirmed_by", fields: [confirmed_by], references: [id], onDelete: Restrict, onUpdate: Restrict)
  external_ref                   String?                @db.VarChar(191)
  note                           String?                @db.Text
  via_qris_events_charge_id      QrisEventsRecord[]     @relation("qris_events_charge_id")
  via_settlements_qris_charge_id SettlementsRecord?     @relation("settlements_qris_charge_id")
  via_exceptions_qris_charge_id  ExceptionsRecord[]     @relation("exceptions_qris_charge_id")

  @@index([party_id, status, created_at])
  @@index([profile_id, status])
  @@index([order_id])
  @@index([invoice_id])
  @@index([revision_id])
  @@index([status, expires_at])
  @@index([mdr_policy_id])
  @@index([confirmed_by])
  @@map("qris_charges")
}

// B16
model QrisEventsRecord {
  id             BigInt            @id @default(autoincrement()) @db.UnsignedBigInt
  created_at     DateTime          @default(now()) @db.DateTime(3)
  charge_id      BigInt            @db.UnsignedBigInt
  link_charge_id QrisChargesRecord @relation("qris_events_charge_id", fields: [charge_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  event_key      String            @unique @db.VarChar(191)
  prev_status    String?           @db.VarChar(48)
  next_status    String            @db.VarChar(48)
  actor_id       BigInt?           @db.UnsignedBigInt
  link_actor_id  AccountsRecord?   @relation("qris_events_actor_id", fields: [actor_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  reason         String?           @db.Text
  meta_json      Json?
  occurred_at    DateTime          @db.DateTime(3)

  @@index([charge_id, occurred_at])
  @@index([actor_id])
  @@map("qris_events")
}

// B16
model QrisValidationRejectionsRecord {
  id             BigInt         @id @default(autoincrement()) @db.UnsignedBigInt
  created_at     DateTime       @default(now()) @db.DateTime(3)
  party_id       BigInt         @db.UnsignedBigInt
  link_party_id  PartiesRecord  @relation("qris_rejections_party_id", fields: [party_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  actor_id       BigInt         @db.UnsignedBigInt
  link_actor_id  AccountsRecord @relation("qris_rejections_actor_id", fields: [actor_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  source_kind    String         @db.VarChar(16)
  error_code     String         @db.VarChar(64)
  payload_prefix String?        @db.VarChar(32)
  reason_short   String         @db.VarChar(255)
  occurred_at    DateTime       @db.DateTime(3)

  @@index([party_id, occurred_at])
  @@index([error_code, occurred_at])
  @@index([actor_id])
  @@map("qris_validation_rejections")
}
```

> **Catatan Prisma 7 untuk Kolom `GENERATED ALWAYS AS (...) STORED`:**  
> Prisma belum mendukung sintaks deklaratif `GENERATED ALWAYS AS` secara penuh di file `.prisma`. Oleh karena itu, kolom guard `active_default_guard`, `active_digest_guard`, dan `pending_revision_guard` beserta `UNIQUE KEY` dan `CHECK` constraint **wajib diterapkan pada file migrasi SQL kustom Prisma** (`prisma/migrations/<ts>_add_universal_qris_b16/migration.sql`) agar terjamin 100% di level mesin MariaDB tanpa mengganggu Prisma Client.

### Penambahan Field Relasi Balik pada Model Eksisting di `schema.prisma`
- **`PartiesRecord`:** tambahkan `via_qris_profiles_party_id`, `via_qris_charges_party_id`, `via_qris_rejections_party_id`.
- **`AccountsRecord`:** tambahkan `via_qris_profiles_created_by`, `via_qris_profiles_updated_by`, `via_qris_charges_confirmed_by`, `via_qris_events_actor_id`, `via_qris_rejections_actor_id`.
- **`FilesRecord`:** tambahkan `via_qris_profiles_source_file_id`.
- **`PolicyVersionsRecord`:** tambahkan `via_qris_charges_mdr_policy_id`.
- **`OrdersRecord`:** tambahkan `via_qris_charges_order_id`.
- **`InvoicesRecord`:** tambahkan `via_qris_charges_invoice_id`.
- **`InvoiceRevisionsRecord`:** tambahkan `qris_profile_id BigInt? @db.UnsignedBigInt`, `link_qris_profile_id QrisProfilesRecord?`, dan `via_qris_charges_revision_id`.
- **`SettlementsRecord`:** tambahkan `qris_charge_id BigInt? @unique @db.UnsignedBigInt` dan `link_qris_charge_id QrisChargesRecord?`.
- **`ExceptionsRecord`:** tambahkan `qris_charge_id BigInt? @db.UnsignedBigInt` dan `link_qris_charge_id QrisChargesRecord?`.

---

## 5. Seed Kebijakan Awal (`policy_versions` — Blok `B03`)

```sql
INSERT INTO `policy_versions` (`key_name`, `rev`, `value_json`, `starts_at`, `actor_id`, `reason`)
VALUES
  ('qris.charge_ttl_seconds', 1, JSON_OBJECT('pos', 300, 'invoice', 1800), NOW(3), 1, 'Inisialisasi TTL tampilan QRIS'),
  ('qris.max_active_profiles_per_party', 1, JSON_OBJECT('limit', 3), NOW(3), 1, 'Batas profil QRIS aktif per pihak penjual'),
  ('qris.pos_proof_mode', 1, JSON_OBJECT('mode', 'OPTIONAL'), NOW(3), 1, 'Mode bukti foto pembayaran QRIS di POS (NONE/OPTIONAL/REQUIRED)'),
  ('qris.mdr_schedule', 1, JSON_OBJECT(
    'umi',     JSON_OBJECT('freeUpToIdr', 500000, 'rateBps', 30),
    'regular', JSON_OBJECT('freeUpToIdr', 100000, 'rateBps', 70)
  ), NOW(3), 1, 'Tarif estimasi MDR QRIS Bank Indonesia (basis points: 30 = 0.30%, 70 = 0.70%)');
```

---

## 6. Matriks Invarian Integritas Data & Konkurensi

| No | Invarian Integritas | Mekanisme Penegakan |
| :-: | :--- | :--- |
| **I-01** | **Satu Default Aktif per Pihak:** Setiap `party_id` hanya boleh memiliki maksimal 1 `qris_profiles` yang `status = 'ACTIVE'` dan `is_default = 1`. | `UNIQUE KEY uq_qris_profiles_active_default (active_default_guard)` di MariaDB + transaksi atomik saat ganti default. |
| **I-02** | **Anti-Duplikat QRIS Aktif:** Satu `party_id` tidak bisa mengunggah string QRIS identik dua kali kecuali yang lama sudah `ARCHIVED`. | `UNIQUE KEY uq_qris_profiles_party_active_digest (party_id, active_digest_guard)`. |
| **I-03** | **Satu QR `PENDING` per Revisi Invoice:** Tidak boleh ada 2 tagihan QRIS `PENDING` aktif bersamaan pada `invoice_revisions.id` yang sama. | `UNIQUE KEY uq_qris_charges_pending_revision (pending_revision_guard)`. |
| **I-04** | **Kepemilikan Lintas Tabel Konsisten:** `qris_charges.party_id === qris_profiles.party_id === orders.seller_id`, serta `qris_charges.invoice_id === invoice_revisions.invoice_id` dan `invoices.order_id === qris_charges.order_id`. | Diverifikasi ketat di dalam transaksi service sebelum `INSERT qris_charges`. |
| **I-05** | **Kunci Nominal Eksak:** `qris_charges.amount` wajib sama persis dengan `invoice_revisions.due` (`> 0`). Bila revisi invoice berubah (`rev` naik), seluruh charge revisi lama wajib ditandai `SUPERSEDED`. | Validasi di transaksi `createCharge` & `confirmCharge` + hook saat menerbitkan `invoice_revisions` baru. |
| **I-06** | **Pelunasan 1-ke-1 Idempoten:** Satu `qris_charges` hanya bisa menghasilkan maksimal 1 `settlements`, 1 set `stock_moves`, dan 1 `money_events` penjualan. | `SELECT ... FOR UPDATE` pada `qris_charges` + `UNIQUE(qris_charge_id)` pada `settlements` + `UNIQUE(invoice_id)` pada `settlements` + `UNIQUE(event_key)` pada `stock_moves` & `money_events` + `request_keys`. |
| **I-07** | **Tanpa *Hard Delete* Historis:** Penghapusan profil QRIS tidak pernah memutus riwayat struk/laporan lama. | Seluruh FK memakai `ON DELETE RESTRICT`; penghapusan di UI selalu berupa soft-archive (`status = 'ARCHIVED'`, dilarang bila masih ada charge `PENDING`). |
| **I-08** | **Reservasi & Pelepasan Stok Aman:** Selama `qris_charges.status = 'PENDING'`, stok ditahan di `reservations`; saat `CANCELLED`/`EXPIRED`, reservasi dilepas dalam transaksi yang sama. | `SELECT ... FOR UPDATE` pada baris `balances` + job pembersih `EXPIRED` menggunakan indeks `(status, expires_at)`. |

---

## 7. Strategi Indeks & Performa

1. **Query Daftar QRIS Aktif di Kasir (`/sale`) & `/bank`:**
   - Menggunakan `idx_qris_profiles_party_status (party_id, status)` → *index range scan* $O(\log N)$, rata-rata `< 1 ms`.
2. **Job Kedaluwarsa Otomatis (*Expiry Sweep* setiap 60 detik):**
   - `SELECT id FROM qris_charges WHERE status = 'PENDING' AND expires_at < NOW(3) LIMIT 200 FOR UPDATE SKIP LOCKED`
   - Memakai `idx_qris_charges_status_expires (status, expires_at)` — aman untuk multi-instance backend karena `SKIP LOCKED`.
3. **Laporan Keuangan & Rekap QRIS per Penyedia per Periode:**
   - Memakai `idx_qris_charges_party_status_created (party_id, status, created_at)` dengan pengelompokan `acquirer_label_snapshot`, sehingga tidak perlu *join* ulang ke `qris_profiles` saat menghitung ringkasan omzet & estimasi MDR.
4. **Penyimpanan Tanpa Bloat:**
   - Gambar QR dinamis **tidak disimpan** di tabel `files` maupun disk; hanya `dynamic_payload` (~220 byte teks) yang disimpan di `qris_charges` dan dirender menjadi SVG secara instan di memori.

---

## 8. Strategi Rollback Migrasi (Darurat)

Jika migrasi `B16` perlu dibatalkan sebelum ada data produksi yang masuk:
```sql
ALTER TABLE `exceptions`        DROP FOREIGN KEY `fk_exceptions_qris_charge_id`,        DROP KEY `idx_exceptions_qris_charge_id`,        DROP COLUMN `qris_charge_id`;
ALTER TABLE `settlements`       DROP FOREIGN KEY `fk_settlements_qris_charge_id`,       DROP KEY `uq_settlements_qris_charge_id`,       DROP COLUMN `qris_charge_id`;
ALTER TABLE `invoice_revisions` DROP FOREIGN KEY `fk_invoice_revisions_qris_profile_id`, DROP KEY `idx_invoice_revisions_qris_profile_id`, DROP COLUMN `qris_profile_id`;

DROP TABLE IF EXISTS `qris_validation_rejections`;
DROP TABLE IF EXISTS `qris_events`;
DROP TABLE IF EXISTS `qris_charges`;
DROP TABLE IF EXISTS `qris_profiles`;
```
