# ERD Teknis & Skema Basis Data — Modul POS Thermal, Offline-First, Shift & Void (`B17`)

> **Batas eksperimen.** Usulan di playground memerlukan keputusan terpisah dari pemilik sebelum integrasi. PRD dan ERD Final 3.2 tetap berlaku. Skema Blok `B17` belum diterapkan ke database utama SaharaSystem.

> **Target Basis Data:** MariaDB 10.11+ / 11.x (`InnoDB`, `utf8mb4_unicode_ci`) via **Prisma 7** (`@prisma/adapter-mariadb`)  
> **Integrasi Skema Utama:** `apps/api/prisma/schema.prisma` (Blok eksisting `B01`–`B15`, usulan QRIS `B16`, penambahan baru Blok **`B17 — POS Thermal, Offline Sync, Shift & Void`**)  
> **Dokumen Pendamping:** [PRD-POS-THERMAL-OFFLINE.md](./PRD-POS-THERMAL-OFFLINE.md)  
> **Prinsip Integritas:** Seluruh migrasi bersifat **100% aditif (*non-breaking*)**, tanpa *hard delete* (`ON DELETE RESTRICT ON UPDATE RESTRICT`), seluruh nominal Rupiah wajib `BIGINT` integer bulat, dan seluruh operasi shift, void, serta sinkronisasi offline dikunci idempoten di level database.

---

## 1. Diagram Relasi Entitas (*Mermaid ERD*)

```mermaid
erDiagram
    parties ||--o{ pos_printer_profiles : "memiliki (0..N)"
    parties ||--o{ pos_shifts : "menjalankan (0..N)"
    parties ||--o{ pos_offline_sync_items : "milik pihak (0..N)"

    accounts ||--o{ pos_printer_profiles : "created_by / updated_by"
    accounts ||--o{ pos_shifts : "cashier_account_id / closed_by"
    accounts ||--o{ pos_shift_cash_moves : "actor_id"
    accounts ||--o{ pos_voids : "requested_by / approved_by"
    accounts ||--o{ pos_receipt_reprints : "printed_by"

    pos_shifts ||--o{ pos_shift_cash_moves : "mutasi laci (0..N)"
    pos_shifts |o--o{ orders : "pos_shift_id (0..N)"
    pos_shifts |o--o{ pos_voids : "shift_id (0..N)"
    pos_shifts |o--o{ pos_offline_sync_items : "shift_id (0..N)"
    pos_shifts |o--o{ exceptions : "pos_shift_id (selisih kas)"

    orders |o--o| pos_voids : "order_id UNIQUE (maks 1 void)"
    orders ||--o{ pos_receipt_reprints : "riwayat salinan (0..N)"
    orders |o--o| pos_offline_sync_items : "order_id UNIQUE (hasil sync)"

    money_events |o--o| pos_voids : "money_reversal_id"
    exceptions |o--o| pos_offline_sync_items : "offline_sync_item_id"

    pos_printer_profiles {
        bigint id PK
        bigint party_id FK
        varchar label
        varchar paper_size
        varchar qr_mode
        tinyint qr_scale
        varchar cut_mode
        varchar transport_pref
        varchar header_size
        varchar body_size
        varchar total_size
        varchar footer_size
        varchar store_header
        varchar store_address
        varchar store_phone
        varchar footer_line_1
        varchar footer_line_2
        smallint ble_chunk_size
        smallint ble_chunk_delay_ms
        boolean open_drawer_on_cash
        boolean is_default
        varchar status
    }

    pos_shifts {
        bigint id PK
        varchar shift_no UK
        bigint party_id FK
        bigint cashier_account_id FK
        varchar device_id
        bigint opening_cash
        bigint cash_sales_total
        bigint transfer_sales_total
        bigint qris_sales_total
        bigint cash_void_total
        bigint cash_in_total
        bigint cash_out_total
        bigint expected_cash
        bigint counted_cash
        bigint variance
        int paid_count
        int void_count
        varchar status
        datetime opened_at
        datetime closed_at
        bigint closed_by FK
        text close_note
    }

    pos_shift_cash_moves {
        bigint id PK
        bigint shift_id FK
        varchar event_key UK
        varchar move_type
        bigint amount
        text reason
        bigint actor_id FK
        datetime occurred_at
    }

    pos_voids {
        bigint id PK
        bigint order_id UK
        bigint shift_id FK
        text reason
        bigint requested_by FK
        bigint approved_by FK
        bigint money_reversal_id FK
        datetime voided_at
    }

    pos_offline_sync_items {
        bigint id PK
        varchar client_tx_id UK
        bigint party_id FK
        bigint shift_id FK
        bigint cashier_account_id FK
        varchar device_id
        varchar offline_receipt_no
        varchar payment_method
        bigint total_amount
        varchar outcome
        bigint order_id UK
        json payload_json
        json shortages_json
        text error_message
        datetime occurred_offline_at
        datetime synced_at
    }

    pos_receipt_reprints {
        bigint id PK
        bigint order_id FK
        int reprint_no
        varchar transport_channel
        varchar paper_size
        bigint printed_by FK
        datetime printed_at
    }
```

---

## 2. Kamus Data Detail per Entitas

### 2.1 Tabel Baru 1 — `pos_printer_profiles` (Profil Printer Thermal & Template Struk per Pihak)
Menyimpan pengaturan kertas, skala teks ESC/POS (`1x1`/`1x2`/`2x2`), tuning BLE (`chunkSize`, `chunkDelayMs`), serta identitas struk milik tiap `parties.id`.

| Kolom | Tipe MariaDB | Null | Default | Keterangan & Aturan Bisnis |
| :--- | :--- | :-: | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | `AUTO_INCREMENT` | Primary Key |
| `created_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Waktu dibuat (UTC) |
| `updated_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Diperbarui otomatis |
| `version` | `INT UNSIGNED` | NO | `1` | *Optimistic concurrency lock* |
| `party_id` | `BIGINT UNSIGNED` | NO | — | FK → `parties.id`. Pihak pemilik profil (`CENTRAL`/`BRANCH`/`MEMBER`). |
| `label` | `VARCHAR(120)` | NO | `'Printer Kasir Utama'` | Nama profil (mis. `"RPP02N Bazar"`, `"Kasir Meja 80mm"`). |
| `paper_size` | `VARCHAR(16)` | NO | `'58mm'` | `'58mm'` (32 kol) \| `'80mm'` (48 kol). |
| `qr_mode` | `VARCHAR(16)` | NO | `'RASTER'` | `'RASTER'` (`GS v 0` universal) \| `'NATIVE'` (`GS ( k`) \| `'NONE'`. |
| `qr_scale` | `TINYINT UNSIGNED` | NO | `4` | Skala modul QR `3..6`. |
| `cut_mode` | `VARCHAR(16)` | NO | `'PARTIAL'` | `'PARTIAL'` \| `'FULL'` \| `'NONE'` (sobek manual 58mm). |
| `transport_pref` | `VARCHAR(24)` | NO | `'BLE'` | `'BLE'` \| `'SERIAL'` \| `'TCP9100'` \| `'BROWSER_PDF'`. |
| `header_size` | `VARCHAR(8)` | NO | `'1x2'` | Skala teks judul ESC/POS: `'1x1'` \| `'1x2'` \| `'2x2'`. |
| `body_size` | `VARCHAR(8)` | NO | `'1x1'` | Skala teks isi/item: `'1x1'` \| `'1x2'`. |
| `total_size` | `VARCHAR(8)` | NO | `'1x2'` | Skala teks baris Total: `'1x1'` \| `'1x2'` \| `'2x2'`. |
| `footer_size` | `VARCHAR(8)` | NO | `'1x1'` | Skala teks footer: `'1x1'` \| `'1x2'`. |
| `store_header` | `VARCHAR(191)` | NO | — | Nama toko / cabang tercetak di atas struk. |
| `store_address` | `VARCHAR(255)` | YES | `NULL` | Baris alamat / cabang. |
| `store_phone` | `VARCHAR(64)` | YES | `NULL` | Kontak WA / telepon layanan. |
| `footer_line_1` | `VARCHAR(191)` | YES | `NULL` | Teks footer baris 1. |
| `footer_line_2` | `VARCHAR(191)` | YES | `NULL` | Teks footer baris 2. |
| `ble_chunk_size` | `SMALLINT UNSIGNED` | NO | `100` | Ukuran paket tulis BLE (`20..240` byte; default teruji `100`). |
| `ble_chunk_delay_ms` | `SMALLINT UNSIGNED` | NO | `25` | Jeda antar paket BLE (`0..200` ms; default teruji `25`). |
| `open_drawer_on_cash` | `TINYINT(1)` | NO | `0` | Kirim pulsa `ESC p` pada pembayaran Tunai pertama (`!isReprint`). |
| `is_default` | `TINYINT(1)` | NO | `1` | Penanda profil printer default per `party_id`. |
| `status` | `VARCHAR(32)` | NO | `'ACTIVE'` | `'ACTIVE'` \| `'ARCHIVED'`. |
| `active_default_guard` | `BIGINT UNSIGNED` | YES | *GENERATED* | `IF(status = 'ACTIVE' AND is_default = 1, party_id, NULL)` — menjamin maks **1 profil default aktif** per `party_id`. |
| `created_by` | `BIGINT UNSIGNED` | NO | — | FK → `accounts.id`. |
| `updated_by` | `BIGINT UNSIGNED` | NO | — | FK → `accounts.id`. |

---

### 2.2 Tabel Baru 2 — `pos_shifts` (Sesi Buka & Tutup Shift Kasir)
Menyimpan siklus hidup sesi kasir beserta angka rekonsiliasi laci tunai dan ringkasan Z-Report.

| Kolom | Tipe MariaDB | Null | Default | Keterangan & Aturan Bisnis |
| :--- | :--- | :-: | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | `AUTO_INCREMENT` | Primary Key |
| `created_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Waktu dibuat |
| `updated_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Waktu diperbarui |
| `version` | `INT UNSIGNED` | NO | `1` | *Optimistic concurrency lock* |
| `shift_no` | `VARCHAR(64)` | NO | — | `UNIQUE`. Nomor shift (`SHF-YYYYMMDD-XXXX`). |
| `party_id` | `BIGINT UNSIGNED` | NO | — | FK → `parties.id`. |
| `cashier_account_id` | `BIGINT UNSIGNED` | NO | — | FK → `accounts.id` (kasir penanggung jawab shift). |
| `device_id` | `VARCHAR(128)` | YES | `NULL` | ID perangkat browser kasir (memudahkan pelacakan offline). |
| `opening_cash` | `BIGINT` | NO | `0` | Modal uang pecahan awal di laci (`>= 0`). |
| `cash_sales_total` | `BIGINT` | NO | `0` | Total omzet Tunai bersih (nota lunas non-void) saat tutup shift. |
| `transfer_sales_total` | `BIGINT` | NO | `0` | Total omzet Transfer pada shift ini. |
| `qris_sales_total` | `BIGINT` | NO | `0` | Total omzet QRIS pada shift ini (bila `B16` aktif). |
| `cash_void_total` | `BIGINT` | NO | `0` | Total nominal nota Tunai yang di-Void selama shift. |
| `cash_in_total` | `BIGINT` | NO | `0` | Total petty cash masuk (`IN`). |
| `cash_out_total` | `BIGINT` | NO | `0` | Total petty cash keluar (`OUT`). |
| `expected_cash` | `BIGINT` | NO | `0` | Kas ekspektasi (`opening_cash + cash_sales_total + cash_in_total - cash_out_total`). |
| `counted_cash` | `BIGINT` | YES | `NULL` | Uang fisik hasil hitung kasir saat tutup shift (`>= 0`). |
| `variance` | `BIGINT` | YES | `NULL` | Selisih laci (`counted_cash - expected_cash`; positif = lebih, negatif = kurang). |
| `paid_count` | `INT UNSIGNED` | NO | `0` | Jumlah nota sah pada shift. |
| `void_count` | `INT UNSIGNED` | NO | `0` | Jumlah nota di-Void pada shift. |
| `status` | `VARCHAR(24)` | NO | `'OPEN'` | `'OPEN'` \| `'CLOSED'`. |
| `open_cashier_guard` | `BIGINT UNSIGNED` | YES | *GENERATED* | `IF(status = 'OPEN', cashier_account_id, NULL)` — `UNIQUE` menjamin **1 kasir maks 1 shift `OPEN`**. |
| `opened_at` | `DATETIME(3)` | NO | — | Waktu shift dibuka. |
| `closed_at` | `DATETIME(3)` | YES | `NULL` | Waktu shift ditutup. |
| `closed_by` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `accounts.id`. |
| `close_note` | `TEXT` | YES | `NULL` | Catatan tutup shift (**wajib diisi jika `variance <> 0`**). |

---

### 2.3 Tabel Baru 3 — `pos_shift_cash_moves` (Mutasi Kas Kecil Laci / Petty Cash)
Log *append-only* uang masuk/keluar non-penjualan di laci selama shift `OPEN`.

| Kolom | Tipe MariaDB | Null | Default | Keterangan |
| :--- | :--- | :-: | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | `AUTO_INCREMENT` | Primary Key |
| `created_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Waktu pencatatan |
| `shift_id` | `BIGINT UNSIGNED` | NO | — | FK → `pos_shifts.id` |
| `event_key` | `VARCHAR(191)` | NO | — | `UNIQUE`. Kunci idempotensi (`SHF_CM:<shift_id>:<req_key>`). |
| `move_type` | `VARCHAR(8)` | NO | — | `'IN'` \| `'OUT'`. |
| `amount` | `BIGINT` | NO | — | Nominal Rupiah (`> 0`). |
| `reason` | `TEXT` | NO | — | Alasan wajib mutasi kas. |
| `actor_id` | `BIGINT UNSIGNED` | NO | — | FK → `accounts.id`. |
| `occurred_at` | `DATETIME(3)` | NO | — | Waktu aktual mutasi. |

---

### 2.4 Tabel Baru 4 — `pos_voids` (Audit Pembatalan Nota POS)
Menjamin setiap nota POS hanya dapat di-Void **maksimal 1 kali** (`UNIQUE(order_id)`) dan tertaut langsung ke pembalikan jurnal uang (`money_events`).

| Kolom | Tipe MariaDB | Null | Default | Keterangan |
| :--- | :--- | :-: | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | `AUTO_INCREMENT` | Primary Key |
| `created_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Waktu pencatatan |
| `order_id` | `BIGINT UNSIGNED` | NO | — | `UNIQUE`, FK → `orders.id` (hanya `orders.channel = 'POS'`). |
| `shift_id` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `pos_shifts.id` (shift tempat void dicatat). |
| `reason` | `TEXT` | NO | — | Alasan wajib pembatalan (`>= 5` karakter). |
| `requested_by` | `BIGINT UNSIGNED` | NO | — | FK → `accounts.id`. |
| `approved_by` | `BIGINT UNSIGNED` | NO | — | FK → `accounts.id` (sama dengan `requested_by` jika dalam jendela waktu & berizin). |
| `money_reversal_id` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `money_events.id` (baris pembalikan kas; `NULL` jika nota belum pernah dilunasi). |
| `voided_at` | `DATETIME(3)` | NO | — | Timestamp pembatalan efektif. |

---

### 2.5 Tabel Baru 5 — `pos_offline_sync_items` (Idempotensi & Konflik Sinkronisasi Offline)
Menyimpan jejak setiap transaksi yang berasal dari antrean `IndexedDB` perangkat kasir saat jaringan putus.

| Kolom | Tipe MariaDB | Null | Default | Keterangan |
| :--- | :--- | :-: | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | `AUTO_INCREMENT` | Primary Key |
| `created_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Waktu diterima server |
| `updated_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Waktu diperbarui |
| `client_tx_id` | `VARCHAR(128)` | NO | — | `UNIQUE`. UUID/kunci idempotensi dari perangkat kasir. |
| `party_id` | `BIGINT UNSIGNED` | NO | — | FK → `parties.id`. |
| `shift_id` | `BIGINT UNSIGNED` | YES | `NULL` | FK → `pos_shifts.id`. |
| `cashier_account_id` | `BIGINT UNSIGNED` | NO | — | FK → `accounts.id`. |
| `device_id` | `VARCHAR(128)` | YES | `NULL` | ID perangkat pengirim. |
| `offline_receipt_no` | `VARCHAR(64)` | NO | — | Nomor nota sementara yang tercetak di kertas saat offline (`OFF-...`). |
| `payment_method` | `VARCHAR(32)` | NO | `'Tunai'` | Metode bayar saat offline (default `'Tunai'`). |
| `total_amount` | `BIGINT` | NO | — | Nominal total transaksi (`>= 0`). |
| `outcome` | `VARCHAR(24)` | NO | — | `'SYNCED'` \| `'CONFLICT'` \| `'REJECTED'`. |
| `order_id` | `BIGINT UNSIGNED` | YES | `NULL` | `UNIQUE`, FK → `orders.id` (terisi saat `outcome = 'SYNCED'`). |
| `payload_json` | `JSON` | NO | — | Snapshot mentah item, harga, diskon, dan tender saat offline. |
| `shortages_json` | `JSON` | YES | `NULL` | Rincian SKU yang stoknya kurang saat `outcome = 'CONFLICT'`. |
| `error_message` | `TEXT` | YES | `NULL` | Penjelasan alasan saat `CONFLICT` / `REJECTED`. |
| `occurred_offline_at` | `DATETIME(3)` | NO | — | Timestamp lokal saat transaksi dibuat offline. |
| `synced_at` | `DATETIME(3)` | NO | — | Timestamp pemrosesan di server. |

---

### 2.6 Tabel Baru 6 — `pos_receipt_reprints` (Jejak Cetak Ulang Struk)
Log *append-only* setiap kali nota dicetak ulang (watermark `SALINAN / CETAK ULANG`), tanpa pernah memengaruhi stok atau kas.

| Kolom | Tipe MariaDB | Null | Default | Keterangan |
| :--- | :--- | :-: | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | `AUTO_INCREMENT` | Primary Key |
| `order_id` | `BIGINT UNSIGNED` | NO | — | FK → `orders.id`. |
| `reprint_no` | `INT UNSIGNED` | NO | — | Urutan cetak ulang ke-`1, 2, 3...` (`UNIQUE(order_id, reprint_no)`). |
| `transport_channel` | `VARCHAR(24)` | NO | — | `'BLE'` \| `'SERIAL'` \| `'TCP9100'` \| `'BROWSER_PDF'`. |
| `paper_size` | `VARCHAR(16)` | NO | `'58mm'` | `'58mm'` \| `'80mm'`. |
| `printed_by` | `BIGINT UNSIGNED` | NO | — | FK → `accounts.id`. |
| `printed_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | Waktu cetak ulang. |

---

### 2.7 Perubahan Aditif (*Non-Breaking*) pada Tabel Eksisting

| Tabel Eksisting | Blok | Kolom / Indeks Baru | Tujuan Integritas |
| :--- | :---: | :--- | :--- |
| `orders` | `B06` | `pos_shift_id BIGINT UNSIGNED NULL`, `client_tx_id VARCHAR(128) NULL UNIQUE`, `origin_mode VARCHAR(16) NOT NULL DEFAULT 'ONLINE'`, `voided_at DATETIME(3) NULL` + FK `pos_shift_id -> pos_shifts.id ON DELETE RESTRICT` | Mengikat transaksi POS ke shift-nya, mengunci idempotensi sync offline di tabel `orders`, membedakan asal `ONLINE` vs `OFFLINE`, dan mencatat waktu void. |
| `exceptions` | `B07` | `pos_shift_id BIGINT UNSIGNED NULL`, `offline_sync_item_id BIGINT UNSIGNED NULL` + FK `ON DELETE RESTRICT` | Menampung tiket audit untuk **`POS_SHIFT_VARIANCE`** (selisih kas laci) dan **`POS_OFFLINE_STOCK_CONFLICT`** (stok habis saat kasir offline). |

---

## 3. Skrip DDL MariaDB Siap Migrasi (`SQL`)

```sql
-- ============================================================================
-- MIGRASI BLOK B17: POS THERMAL ESC/POS, SHIFT KASIR, VOID & OFFLINE-FIRST
-- Target: MariaDB 10.11+ / InnoDB / utf8mb4_unicode_ci (ADITIF & NON-BREAKING)
-- ============================================================================

-- 1. Profil Printer Thermal & Template Struk per Pihak
CREATE TABLE `pos_printer_profiles` (
  `id`                   BIGINT UNSIGNED   NOT NULL AUTO_INCREMENT,
  `created_at`           DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`           DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `version`              INT UNSIGNED      NOT NULL DEFAULT 1,
  `party_id`             BIGINT UNSIGNED   NOT NULL,
  `label`                VARCHAR(120)      NOT NULL DEFAULT 'Printer Kasir Utama',
  `paper_size`           VARCHAR(16)       NOT NULL DEFAULT '58mm',
  `qr_mode`              VARCHAR(16)       NOT NULL DEFAULT 'RASTER',
  `qr_scale`             TINYINT UNSIGNED  NOT NULL DEFAULT 4,
  `cut_mode`             VARCHAR(16)       NOT NULL DEFAULT 'PARTIAL',
  `transport_pref`       VARCHAR(24)       NOT NULL DEFAULT 'BLE',
  `header_size`          VARCHAR(8)        NOT NULL DEFAULT '1x2',
  `body_size`            VARCHAR(8)        NOT NULL DEFAULT '1x1',
  `total_size`           VARCHAR(8)        NOT NULL DEFAULT '1x2',
  `footer_size`          VARCHAR(8)        NOT NULL DEFAULT '1x1',
  `store_header`         VARCHAR(191)      NOT NULL,
  `store_address`        VARCHAR(255)      NULL,
  `store_phone`          VARCHAR(64)       NULL,
  `footer_line_1`        VARCHAR(191)      NULL,
  `footer_line_2`        VARCHAR(191)      NULL,
  `ble_chunk_size`       SMALLINT UNSIGNED NOT NULL DEFAULT 100,
  `ble_chunk_delay_ms`   SMALLINT UNSIGNED NOT NULL DEFAULT 25,
  `open_drawer_on_cash`  TINYINT(1)        NOT NULL DEFAULT 0,
  `is_default`           TINYINT(1)        NOT NULL DEFAULT 1,
  `status`               VARCHAR(32)       NOT NULL DEFAULT 'ACTIVE',
  `active_default_guard` BIGINT UNSIGNED GENERATED ALWAYS AS (
    IF(`status` = 'ACTIVE' AND `is_default` = 1, `party_id`, NULL)
  ) STORED,
  `created_by`           BIGINT UNSIGNED   NOT NULL,
  `updated_by`           BIGINT UNSIGNED   NOT NULL,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pos_printers_active_default` (`active_default_guard`),
  KEY `idx_pos_printers_party_status` (`party_id`, `status`),
  KEY `idx_pos_printers_created_by` (`created_by`),
  KEY `idx_pos_printers_updated_by` (`updated_by`),

  CONSTRAINT `chk_pos_printers_paper`      CHECK (`paper_size` IN ('58mm', '80mm')),
  CONSTRAINT `chk_pos_printers_qr_mode`    CHECK (`qr_mode` IN ('RASTER', 'NATIVE', 'NONE')),
  CONSTRAINT `chk_pos_printers_qr_scale`   CHECK (`qr_scale` BETWEEN 3 AND 6),
  CONSTRAINT `chk_pos_printers_cut_mode`   CHECK (`cut_mode` IN ('PARTIAL', 'FULL', 'NONE')),
  CONSTRAINT `chk_pos_printers_transport`  CHECK (`transport_pref` IN ('BLE', 'SERIAL', 'TCP9100', 'BROWSER_PDF')),
  CONSTRAINT `chk_pos_printers_sizes`      CHECK (
    `header_size` IN ('1x1', '1x2', '2x2') AND
    `body_size`   IN ('1x1', '1x2') AND
    `total_size`  IN ('1x1', '1x2', '2x2') AND
    `footer_size` IN ('1x1', '1x2')
  ),
  CONSTRAINT `chk_pos_printers_ble_tuning` CHECK (`ble_chunk_size` BETWEEN 20 AND 240 AND `ble_chunk_delay_ms` <= 200),
  CONSTRAINT `chk_pos_printers_status`     CHECK (`status` IN ('ACTIVE', 'ARCHIVED')),

  CONSTRAINT `fk_pos_printers_party_id`   FOREIGN KEY (`party_id`)   REFERENCES `parties` (`id`)  ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_pos_printers_created_by` FOREIGN KEY (`created_by`) REFERENCES `accounts` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_pos_printers_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `accounts` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Sesi Buka & Tutup Shift Kasir
CREATE TABLE `pos_shifts` (
  `id`                   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `created_at`           DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`           DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `version`              INT UNSIGNED    NOT NULL DEFAULT 1,
  `shift_no`             VARCHAR(64)     NOT NULL,
  `party_id`             BIGINT UNSIGNED NOT NULL,
  `cashier_account_id`   BIGINT UNSIGNED NOT NULL,
  `device_id`            VARCHAR(128)    NULL,
  `opening_cash`         BIGINT          NOT NULL DEFAULT 0,
  `cash_sales_total`     BIGINT          NOT NULL DEFAULT 0,
  `transfer_sales_total` BIGINT          NOT NULL DEFAULT 0,
  `qris_sales_total`     BIGINT          NOT NULL DEFAULT 0,
  `cash_void_total`      BIGINT          NOT NULL DEFAULT 0,
  `cash_in_total`        BIGINT          NOT NULL DEFAULT 0,
  `cash_out_total`       BIGINT          NOT NULL DEFAULT 0,
  `expected_cash`        BIGINT          NOT NULL DEFAULT 0,
  `counted_cash`         BIGINT          NULL,
  `variance`             BIGINT          NULL,
  `paid_count`           INT UNSIGNED    NOT NULL DEFAULT 0,
  `void_count`           INT UNSIGNED    NOT NULL DEFAULT 0,
  `status`               VARCHAR(24)     NOT NULL DEFAULT 'OPEN',
  `open_cashier_guard`   BIGINT UNSIGNED GENERATED ALWAYS AS (
    IF(`status` = 'OPEN', `cashier_account_id`, NULL)
  ) STORED,
  `opened_at`            DATETIME(3)     NOT NULL,
  `closed_at`            DATETIME(3)     NULL,
  `closed_by`            BIGINT UNSIGNED NULL,
  `close_note`           TEXT            NULL,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pos_shifts_shift_no` (`shift_no`),
  UNIQUE KEY `uq_pos_shifts_open_cashier` (`open_cashier_guard`),
  KEY `idx_pos_shifts_party_status_opened` (`party_id`, `status`, `opened_at`),
  KEY `idx_pos_shifts_cashier_opened` (`cashier_account_id`, `opened_at`),
  KEY `idx_pos_shifts_closed_by` (`closed_by`),

  CONSTRAINT `chk_pos_shifts_status`  CHECK (`status` IN ('OPEN', 'CLOSED')),
  CONSTRAINT `chk_pos_shifts_amounts` CHECK (
    `opening_cash` >= 0 AND `cash_sales_total` >= 0 AND `transfer_sales_total` >= 0 AND
    `qris_sales_total` >= 0 AND `cash_void_total` >= 0 AND `cash_in_total` >= 0 AND
    `cash_out_total` >= 0 AND (`counted_cash` IS NULL OR `counted_cash` >= 0)
  ),
  CONSTRAINT `chk_pos_shifts_close_variance_note` CHECK (
    `status` = 'OPEN' OR (`counted_cash` IS NOT NULL AND `closed_at` IS NOT NULL AND (`variance` = 0 OR CHAR_LENGTH(TRIM(COALESCE(`close_note`, ''))) > 0))
  ),

  CONSTRAINT `fk_pos_shifts_party_id`   FOREIGN KEY (`party_id`)           REFERENCES `parties` (`id`)  ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_pos_shifts_cashier_id` FOREIGN KEY (`cashier_account_id`) REFERENCES `accounts` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_pos_shifts_closed_by`  FOREIGN KEY (`closed_by`)          REFERENCES `accounts` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Mutasi Kas Kecil Laci (Petty Cash Append-Only)
CREATE TABLE `pos_shift_cash_moves` (
  `id`          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `created_at`  DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `shift_id`    BIGINT UNSIGNED NOT NULL,
  `event_key`   VARCHAR(191)    NOT NULL,
  `move_type`   VARCHAR(8)      NOT NULL,
  `amount`      BIGINT          NOT NULL,
  `reason`      TEXT            NOT NULL,
  `actor_id`    BIGINT UNSIGNED NOT NULL,
  `occurred_at` DATETIME(3)     NOT NULL,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pos_cash_moves_event_key` (`event_key`),
  KEY `idx_pos_cash_moves_shift_occurred` (`shift_id`, `occurred_at`),
  KEY `idx_pos_cash_moves_actor_id` (`actor_id`),

  CONSTRAINT `chk_pos_cash_moves_type`   CHECK (`move_type` IN ('IN', 'OUT')),
  CONSTRAINT `chk_pos_cash_moves_amount` CHECK (`amount` > 0),

  CONSTRAINT `fk_pos_cash_moves_shift_id` FOREIGN KEY (`shift_id`) REFERENCES `pos_shifts` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_pos_cash_moves_actor_id` FOREIGN KEY (`actor_id`) REFERENCES `accounts` (`id`)   ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Catatan Void Nota Ter-audit (1-to-1 per Order POS)
CREATE TABLE `pos_voids` (
  `id`                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `created_at`        DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `order_id`          BIGINT UNSIGNED NOT NULL,
  `shift_id`          BIGINT UNSIGNED NULL,
  `reason`            TEXT            NOT NULL,
  `requested_by`      BIGINT UNSIGNED NOT NULL,
  `approved_by`       BIGINT UNSIGNED NOT NULL,
  `money_reversal_id` BIGINT UNSIGNED NULL,
  `voided_at`         DATETIME(3)     NOT NULL,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pos_voids_order_id` (`order_id`),
  KEY `idx_pos_voids_shift_voided` (`shift_id`, `voided_at`),
  KEY `idx_pos_voids_requested_by` (`requested_by`),
  KEY `idx_pos_voids_approved_by` (`approved_by`),
  KEY `idx_pos_voids_money_reversal_id` (`money_reversal_id`),

  CONSTRAINT `chk_pos_voids_reason` CHECK (CHAR_LENGTH(TRIM(`reason`)) >= 5),

  CONSTRAINT `fk_pos_voids_order_id`          FOREIGN KEY (`order_id`)          REFERENCES `orders` (`id`)       ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_pos_voids_shift_id`          FOREIGN KEY (`shift_id`)          REFERENCES `pos_shifts` (`id`)   ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_pos_voids_requested_by`      FOREIGN KEY (`requested_by`)      REFERENCES `accounts` (`id`)     ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_pos_voids_approved_by`       FOREIGN KEY (`approved_by`)       REFERENCES `accounts` (`id`)     ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_pos_voids_money_reversal_id` FOREIGN KEY (`money_reversal_id`) REFERENCES `money_events` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Log Sinkronisasi & Konflik Antrean Offline (Idempoten via client_tx_id)
CREATE TABLE `pos_offline_sync_items` (
  `id`                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `created_at`          DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at`          DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `client_tx_id`        VARCHAR(128)    NOT NULL,
  `party_id`            BIGINT UNSIGNED NOT NULL,
  `shift_id`            BIGINT UNSIGNED NULL,
  `cashier_account_id`  BIGINT UNSIGNED NOT NULL,
  `device_id`           VARCHAR(128)    NULL,
  `offline_receipt_no`  VARCHAR(64)     NOT NULL,
  `payment_method`      VARCHAR(32)     NOT NULL DEFAULT 'Tunai',
  `total_amount`        BIGINT          NOT NULL,
  `outcome`             VARCHAR(24)     NOT NULL,
  `order_id`            BIGINT UNSIGNED NULL,
  `payload_json`        JSON            NOT NULL,
  `shortages_json`      JSON            NULL,
  `error_message`       TEXT            NULL,
  `occurred_offline_at` DATETIME(3)     NOT NULL,
  `synced_at`           DATETIME(3)     NOT NULL,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pos_offline_sync_client_tx` (`client_tx_id`),
  UNIQUE KEY `uq_pos_offline_sync_order_id` (`order_id`),
  KEY `idx_pos_offline_sync_party_outcome` (`party_id`, `outcome`, `synced_at`),
  KEY `idx_pos_offline_sync_shift_id` (`shift_id`),
  KEY `idx_pos_offline_sync_cashier_id` (`cashier_account_id`),

  CONSTRAINT `chk_pos_offline_sync_outcome` CHECK (`outcome` IN ('SYNCED', 'CONFLICT', 'REJECTED')),
  CONSTRAINT `chk_pos_offline_sync_amount`  CHECK (`total_amount` >= 0),

  CONSTRAINT `fk_pos_offline_sync_party_id`   FOREIGN KEY (`party_id`)           REFERENCES `parties` (`id`)    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_pos_offline_sync_shift_id`   FOREIGN KEY (`shift_id`)           REFERENCES `pos_shifts` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_pos_offline_sync_cashier_id` FOREIGN KEY (`cashier_account_id`) REFERENCES `accounts` (`id`)   ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_pos_offline_sync_order_id`   FOREIGN KEY (`order_id`)           REFERENCES `orders` (`id`)     ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Jejak Cetak Ulang Struk (Append-Only, Tanpa Mutasi Stok/Kas)
CREATE TABLE `pos_receipt_reprints` (
  `id`                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id`          BIGINT UNSIGNED NOT NULL,
  `reprint_no`        INT UNSIGNED    NOT NULL,
  `transport_channel` VARCHAR(24)     NOT NULL,
  `paper_size`        VARCHAR(16)     NOT NULL DEFAULT '58mm',
  `printed_by`        BIGINT UNSIGNED NOT NULL,
  `printed_at`        DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pos_reprints_order_seq` (`order_id`, `reprint_no`),
  KEY `idx_pos_reprints_printed_by` (`printed_by`, `printed_at`),

  CONSTRAINT `chk_pos_reprints_no`      CHECK (`reprint_no` >= 1),
  CONSTRAINT `chk_pos_reprints_channel` CHECK (`transport_channel` IN ('BLE', 'SERIAL', 'TCP9100', 'BROWSER_PDF')),
  CONSTRAINT `chk_pos_reprints_paper`   CHECK (`paper_size` IN ('58mm', '80mm')),

  CONSTRAINT `fk_pos_reprints_order_id`   FOREIGN KEY (`order_id`)   REFERENCES `orders` (`id`)   ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `fk_pos_reprints_printed_by` FOREIGN KEY (`printed_by`) REFERENCES `accounts` (`id`) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Perubahan Aditif pada Tabel Eksisting (B06 & B07)
ALTER TABLE `orders`
  ADD COLUMN `pos_shift_id` BIGINT UNSIGNED NULL AFTER `pos_source`,
  ADD COLUMN `client_tx_id` VARCHAR(128)    NULL AFTER `pos_shift_id`,
  ADD COLUMN `origin_mode`  VARCHAR(16)     NOT NULL DEFAULT 'ONLINE' AFTER `client_tx_id`,
  ADD COLUMN `voided_at`    DATETIME(3)     NULL AFTER `completed_at`,
  ADD UNIQUE KEY `uq_orders_client_tx_id` (`client_tx_id`),
  ADD KEY `idx_orders_pos_shift_id` (`pos_shift_id`),
  ADD CONSTRAINT `chk_orders_origin_mode` CHECK (`origin_mode` IN ('ONLINE', 'OFFLINE')),
  ADD CONSTRAINT `fk_orders_pos_shift_id`
    FOREIGN KEY (`pos_shift_id`) REFERENCES `pos_shifts` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE `exceptions`
  ADD COLUMN `pos_shift_id`         BIGINT UNSIGNED NULL AFTER `credit_id`,
  ADD COLUMN `offline_sync_item_id` BIGINT UNSIGNED NULL AFTER `pos_shift_id`,
  ADD KEY `idx_exceptions_pos_shift_id` (`pos_shift_id`),
  ADD KEY `idx_exceptions_offline_sync_item_id` (`offline_sync_item_id`),
  ADD CONSTRAINT `fk_exceptions_pos_shift_id`
    FOREIGN KEY (`pos_shift_id`) REFERENCES `pos_shifts` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT `fk_exceptions_offline_sync_item_id`
    FOREIGN KEY (`offline_sync_item_id`) REFERENCES `pos_offline_sync_items` (`id`)
    ON DELETE RESTRICT ON UPDATE RESTRICT;
```

---

## 4. Fragmen Skema Prisma 7 (`apps/api/prisma/schema.prisma`)

Mengikuti konvensi model `*Record`, relasi `link_*` / `via_*`, dan `@db.UnsignedBigInt` pada `apps/api/prisma/schema.prisma`:

```prisma
// ============================================================================
// B17 — POS THERMAL ESC/POS, SHIFT KASIR, VOID TER-AUDIT & OFFLINE-FIRST
// ============================================================================

// B17
model PosPrinterProfilesRecord {
  id                  BigInt         @id @default(autoincrement()) @db.UnsignedBigInt
  created_at          DateTime       @default(now()) @db.DateTime(3)
  updated_at          DateTime       @default(now()) @updatedAt @db.DateTime(3)
  version             Int            @default(1) @db.UnsignedInt
  party_id            BigInt         @db.UnsignedBigInt
  link_party_id       PartiesRecord  @relation("pos_printers_party_id", fields: [party_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  label               String         @default("Printer Kasir Utama") @db.VarChar(120)
  paper_size          String         @default("58mm") @db.VarChar(16)
  qr_mode             String         @default("RASTER") @db.VarChar(16)
  qr_scale            Int            @default(4) @db.UnsignedTinyInt
  cut_mode            String         @default("PARTIAL") @db.VarChar(16)
  transport_pref      String         @default("BLE") @db.VarChar(24)
  header_size         String         @default("1x2") @db.VarChar(8)
  body_size           String         @default("1x1") @db.VarChar(8)
  total_size          String         @default("1x2") @db.VarChar(8)
  footer_size         String         @default("1x1") @db.VarChar(8)
  store_header        String         @db.VarChar(191)
  store_address       String?        @db.VarChar(255)
  store_phone         String?        @db.VarChar(64)
  footer_line_1       String?        @db.VarChar(191)
  footer_line_2       String?        @db.VarChar(191)
  ble_chunk_size      Int            @default(100) @db.UnsignedSmallInt
  ble_chunk_delay_ms  Int            @default(25) @db.UnsignedSmallInt
  open_drawer_on_cash Boolean        @default(false)
  is_default          Boolean        @default(true)
  status              String         @default("ACTIVE") @db.VarChar(32)
  created_by          BigInt         @db.UnsignedBigInt
  link_created_by     AccountsRecord @relation("pos_printers_created_by", fields: [created_by], references: [id], onDelete: Restrict, onUpdate: Restrict)
  updated_by          BigInt         @db.UnsignedBigInt
  link_updated_by     AccountsRecord @relation("pos_printers_updated_by", fields: [updated_by], references: [id], onDelete: Restrict, onUpdate: Restrict)

  @@index([party_id, status])
  @@index([created_by])
  @@index([updated_by])
  @@map("pos_printer_profiles")
}

// B17
model PosShiftsRecord {
  id                                    BigInt                      @id @default(autoincrement()) @db.UnsignedBigInt
  created_at                            DateTime                    @default(now()) @db.DateTime(3)
  updated_at                            DateTime                    @default(now()) @updatedAt @db.DateTime(3)
  version                               Int                         @default(1) @db.UnsignedInt
  shift_no                              String                      @unique @db.VarChar(64)
  party_id                              BigInt                      @db.UnsignedBigInt
  link_party_id                         PartiesRecord               @relation("pos_shifts_party_id", fields: [party_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  cashier_account_id                    BigInt                      @db.UnsignedBigInt
  link_cashier_account_id               AccountsRecord              @relation("pos_shifts_cashier_account_id", fields: [cashier_account_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  device_id                             String?                     @db.VarChar(128)
  opening_cash                          BigInt                      @default(0)
  cash_sales_total                      BigInt                      @default(0)
  transfer_sales_total                  BigInt                      @default(0)
  qris_sales_total                      BigInt                      @default(0)
  cash_void_total                       BigInt                      @default(0)
  cash_in_total                         BigInt                      @default(0)
  cash_out_total                        BigInt                      @default(0)
  expected_cash                         BigInt                      @default(0)
  counted_cash                          BigInt?
  variance                              BigInt?
  paid_count                            Int                         @default(0) @db.UnsignedInt
  void_count                            Int                         @default(0) @db.UnsignedInt
  status                                String                      @default("OPEN") @db.VarChar(24)
  opened_at                             DateTime                    @db.DateTime(3)
  closed_at                             DateTime?                   @db.DateTime(3)
  closed_by                             BigInt?                     @db.UnsignedBigInt
  link_closed_by                        AccountsRecord?             @relation("pos_shifts_closed_by", fields: [closed_by], references: [id], onDelete: Restrict, onUpdate: Restrict)
  close_note                            String?                     @db.Text
  via_pos_shift_cash_moves_shift_id     PosShiftCashMovesRecord[]   @relation("pos_shift_cash_moves_shift_id")
  via_orders_pos_shift_id               OrdersRecord[]              @relation("orders_pos_shift_id")
  via_pos_voids_shift_id                PosVoidsRecord[]            @relation("pos_voids_shift_id")
  via_pos_offline_sync_items_shift_id   PosOfflineSyncItemsRecord[] @relation("pos_offline_sync_items_shift_id")
  via_exceptions_pos_shift_id           ExceptionsRecord[]          @relation("exceptions_pos_shift_id")

  @@index([party_id, status, opened_at])
  @@index([cashier_account_id, opened_at])
  @@index([closed_by])
  @@map("pos_shifts")
}

// B17
model PosShiftCashMovesRecord {
  id            BigInt          @id @default(autoincrement()) @db.UnsignedBigInt
  created_at    DateTime        @default(now()) @db.DateTime(3)
  shift_id      BigInt          @db.UnsignedBigInt
  link_shift_id PosShiftsRecord @relation("pos_shift_cash_moves_shift_id", fields: [shift_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  event_key     String          @unique @db.VarChar(191)
  move_type     String          @db.VarChar(8)
  amount        BigInt
  reason        String          @db.Text
  actor_id      BigInt          @db.UnsignedBigInt
  link_actor_id AccountsRecord  @relation("pos_shift_cash_moves_actor_id", fields: [actor_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  occurred_at   DateTime        @db.DateTime(3)

  @@index([shift_id, occurred_at])
  @@index([actor_id])
  @@map("pos_shift_cash_moves")
}

// B17
model PosVoidsRecord {
  id                     BigInt             @id @default(autoincrement()) @db.UnsignedBigInt
  created_at             DateTime           @default(now()) @db.DateTime(3)
  order_id               BigInt             @unique @db.UnsignedBigInt
  link_order_id          OrdersRecord       @relation("pos_voids_order_id", fields: [order_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  shift_id               BigInt?            @db.UnsignedBigInt
  link_shift_id          PosShiftsRecord?   @relation("pos_voids_shift_id", fields: [shift_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  reason                 String             @db.Text
  requested_by           BigInt             @db.UnsignedBigInt
  link_requested_by      AccountsRecord     @relation("pos_voids_requested_by", fields: [requested_by], references: [id], onDelete: Restrict, onUpdate: Restrict)
  approved_by            BigInt             @db.UnsignedBigInt
  link_approved_by       AccountsRecord     @relation("pos_voids_approved_by", fields: [approved_by], references: [id], onDelete: Restrict, onUpdate: Restrict)
  money_reversal_id      BigInt?            @db.UnsignedBigInt
  link_money_reversal_id MoneyEventsRecord? @relation("pos_voids_money_reversal_id", fields: [money_reversal_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  voided_at              DateTime           @db.DateTime(3)

  @@index([shift_id, voided_at])
  @@index([requested_by])
  @@index([approved_by])
  @@index([money_reversal_id])
  @@map("pos_voids")
}

// B17
model PosOfflineSyncItemsRecord {
  id                                    BigInt             @id @default(autoincrement()) @db.UnsignedBigInt
  created_at                            DateTime           @default(now()) @db.DateTime(3)
  updated_at                            DateTime           @default(now()) @updatedAt @db.DateTime(3)
  client_tx_id                          String             @unique @db.VarChar(128)
  party_id                              BigInt             @db.UnsignedBigInt
  link_party_id                         PartiesRecord      @relation("pos_offline_sync_party_id", fields: [party_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  shift_id                              BigInt?            @db.UnsignedBigInt
  link_shift_id                         PosShiftsRecord?   @relation("pos_offline_sync_items_shift_id", fields: [shift_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  cashier_account_id                    BigInt             @db.UnsignedBigInt
  link_cashier_account_id               AccountsRecord     @relation("pos_offline_sync_cashier_id", fields: [cashier_account_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  device_id                             String?            @db.VarChar(128)
  offline_receipt_no                    String             @db.VarChar(64)
  payment_method                        String             @default("Tunai") @db.VarChar(32)
  total_amount                          BigInt
  outcome                               String             @db.VarChar(24)
  order_id                              BigInt?            @unique @db.UnsignedBigInt
  link_order_id                         OrdersRecord?      @relation("pos_offline_sync_order_id", fields: [order_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  payload_json                          Json
  shortages_json                        Json?
  error_message                         String?            @db.Text
  occurred_offline_at                   DateTime           @db.DateTime(3)
  synced_at                             DateTime           @db.DateTime(3)
  via_exceptions_offline_sync_item_id   ExceptionsRecord[] @relation("exceptions_offline_sync_item_id")

  @@index([party_id, outcome, synced_at])
  @@index([shift_id])
  @@index([cashier_account_id])
  @@map("pos_offline_sync_items")
}

// B17
model PosReceiptReprintsRecord {
  id                BigInt         @id @default(autoincrement()) @db.UnsignedBigInt
  order_id          BigInt         @db.UnsignedBigInt
  link_order_id     OrdersRecord   @relation("pos_reprints_order_id", fields: [order_id], references: [id], onDelete: Restrict, onUpdate: Restrict)
  reprint_no        Int            @db.UnsignedInt
  transport_channel String         @db.VarChar(24)
  paper_size        String         @default("58mm") @db.VarChar(16)
  printed_by        BigInt         @db.UnsignedBigInt
  link_printed_by   AccountsRecord @relation("pos_reprints_printed_by", fields: [printed_by], references: [id], onDelete: Restrict, onUpdate: Restrict)
  printed_at        DateTime       @default(now()) @db.DateTime(3)

  @@unique([order_id, reprint_no])
  @@index([printed_by, printed_at])
  @@map("pos_receipt_reprints")
}
```

> **Catatan Prisma 7 untuk Kolom Guard:** Kolom `active_default_guard` (`pos_printer_profiles`) dan `open_cashier_guard` (`pos_shifts`) menggunakan `GENERATED ALWAYS AS (...) STORED` sehingga diterapkan pada file migrasi SQL Prisma kustom (`prisma/migrations/<ts>_add_pos_thermal_offline_b17/migration.sql`).

### Penambahan Field Relasi Balik pada Model Eksisting di `schema.prisma`
- **`PartiesRecord`:** tambahkan `via_pos_printers_party_id`, `via_pos_shifts_party_id`, `via_pos_offline_sync_party_id`.
- **`AccountsRecord`:** tambahkan `via_pos_printers_created_by`, `via_pos_printers_updated_by`, `via_pos_shifts_cashier_account_id`, `via_pos_shifts_closed_by`, `via_pos_shift_cash_moves_actor_id`, `via_pos_voids_requested_by`, `via_pos_voids_approved_by`, `via_pos_offline_sync_cashier_id`, `via_pos_reprints_printed_by`.
- **`OrdersRecord`:** tambahkan `pos_shift_id`, `link_pos_shift_id`, `client_tx_id`, `origin_mode`, `voided_at`, `via_pos_voids_order_id`, `via_pos_offline_sync_order_id`, `via_pos_reprints_order_id`.
- **`MoneyEventsRecord`:** tambahkan `via_pos_voids_money_reversal_id`.
- **`ExceptionsRecord`:** tambahkan `pos_shift_id`, `link_pos_shift_id`, `offline_sync_item_id`, `link_offline_sync_item_id`.

---

## 5. Seed Kebijakan Awal (`policy_versions` — Blok `B03`)

```sql
INSERT INTO `policy_versions` (`key_name`, `rev`, `value_json`, `starts_at`, `actor_id`, `reason`)
VALUES
  ('pos.shift_required', 1, JSON_OBJECT('enabled', TRUE), NOW(3), 1, 'Wajib buka shift kasir sebelum transaksi POS'),
  ('pos.shift_variance_alert_idr', 1, JSON_OBJECT('threshold', 10000), NOW(3), 1, 'Ambang selisih laci kas yang otomatis membuat tiket exceptions'),
  ('pos.void_window_hours', 1, JSON_OBJECT('selfServiceHours', 24), NOW(3), 1, 'Batas jam void mandiri sebelum butuh izin FINANCE/ADMIN_PUSAT'),
  ('pos.offline_allowed_methods', 1, JSON_OBJECT('methods', JSON_ARRAY('Tunai'), 'maxQueueItems', 100), NOW(3), 1, 'Metode dan batas antrean transaksi POS saat offline'),
  ('pos.ble_default_tuning', 1, JSON_OBJECT('chunkSize', 100, 'chunkDelayMs', 25, 'qrMode', 'RASTER'), NOW(3), 1, 'Setelan BLE ESC/POS teruji pada printer fisik RPP02N');
```

---

## 6. Matriks Invarian Integritas Data & Konkurensi

| No | Invarian Integritas | Mekanisme Penegakan |
| :-: | :--- | :--- |
| **I-01** | **Satu Profil Printer Default Aktif per Pihak:** Setiap `party_id` hanya boleh punya maks 1 profil printer default aktif. | `UNIQUE KEY uq_pos_printers_active_default (active_default_guard)`. |
| **I-02** | **Satu Shift `OPEN` per Kasir:** Satu akun kasir tidak bisa membuka 2 shift aktif bersamaan. | `UNIQUE KEY uq_pos_shifts_open_cashier (open_cashier_guard)`. |
| **I-03** | **Tutup Shift Selisih Wajib Catatan:** Shift `CLOSED` dengan `variance <> 0` tidak dapat disimpan tanpa `close_note`. | `CHECK chk_pos_shifts_close_variance_note` di MariaDB + validasi DTO service. |
| **I-04** | **Void Tepat 1× per Nota POS:** Satu nota tidak dapat di-Void 2× sehingga stok tidak pernah bertambah ganda. | `UNIQUE KEY uq_pos_voids_order_id (order_id)` + `SELECT ... FOR UPDATE` pada `orders` + `UNIQUE(event_key)` pada `stock_moves` & `money_events`. |
| **I-05** | **Sinkronisasi Offline Idempoten:** Replay `client_tx_id` yang sama tidak pernah membuat pesanan kedua atau memotong stok ulang. | `UNIQUE(client_tx_id)` pada `pos_offline_sync_items` & `orders` + `UNIQUE(order_id)` pada `pos_offline_sync_items`. |
| **I-06** | **Stok Tidak Pernah Negatif Saat Konflik Offline:** Jika stok server kurang dari `qty` transaksi offline, transaksi tidak boleh memaksa pengurangan `balances.good`. | `SELECT ... FOR UPDATE` pada `balances`; jika kurang, catat `outcome = 'CONFLICT'` + buat tiket di `exceptions`. |
| **I-07** | **Cetak Ulang Tanpa Mutasi:** Cetak ulang tidak pernah mengubah stok, kas, maupun total shift. | Pencatatan terisolasi di `pos_receipt_reprints` dengan `UNIQUE(order_id, reprint_no)`. |
| **I-08** | **Tanpa *Hard Delete* Historis:** Seluruh riwayat shift, mutasi laci, void, konflik offline, dan cetak ulang terjaga permanen. | Seluruh FK menggunakan `ON DELETE RESTRICT ON UPDATE RESTRICT`. |

---

## 7. Strategi Indeks & Performa

1. **Cek Shift Aktif saat Membuka Kasir (`/pos`):** Memakai `uq_pos_shifts_open_cashier` → lookup $O(1)$ / `< 1 ms`.
2. **Rekap Z-Report & Riwayat Shift per Cabang:** Memakai `idx_pos_shifts_party_status_opened (party_id, status, opened_at)` dan `idx_orders_pos_shift_id (pos_shift_id)`.
3. **Antrean Konflik Offline per Pihak:** Memakai `idx_pos_offline_sync_party_outcome (party_id, outcome, synced_at)` untuk langsung menyaring `outcome = 'CONFLICT'`.
4. **Penyimpanan Tanpa Bloat:** Byte ESC/POS dan gambar struk thermal **tidak disimpan** di database maupun disk; struk selalu dibangun ulang secara deterministik di memori dari snapshot `orders` + `pos_printer_profiles`.

---

## 8. Strategi Rollback Migrasi (Darurat)

Jika migrasi `B17` perlu dibatalkan sebelum ada data produksi yang masuk:

```sql
ALTER TABLE `exceptions`
  DROP FOREIGN KEY `fk_exceptions_offline_sync_item_id`,
  DROP FOREIGN KEY `fk_exceptions_pos_shift_id`,
  DROP KEY `idx_exceptions_offline_sync_item_id`,
  DROP KEY `idx_exceptions_pos_shift_id`,
  DROP COLUMN `offline_sync_item_id`,
  DROP COLUMN `pos_shift_id`;

ALTER TABLE `orders`
  DROP FOREIGN KEY `fk_orders_pos_shift_id`,
  DROP CHECK `chk_orders_origin_mode`,
  DROP KEY `idx_orders_pos_shift_id`,
  DROP KEY `uq_orders_client_tx_id`,
  DROP COLUMN `voided_at`,
  DROP COLUMN `origin_mode`,
  DROP COLUMN `client_tx_id`,
  DROP COLUMN `pos_shift_id`;

DROP TABLE IF EXISTS `pos_receipt_reprints`;
DROP TABLE IF EXISTS `pos_offline_sync_items`;
DROP TABLE IF EXISTS `pos_voids`;
DROP TABLE IF EXISTS `pos_shift_cash_moves`;
DROP TABLE IF EXISTS `pos_shifts`;
DROP TABLE IF EXISTS `pos_printer_profiles`;
```
