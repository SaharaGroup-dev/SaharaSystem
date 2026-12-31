# ERD Teknis & Spesifikasi Data — Modul Hierarki Mitra (`B01` & `B02` SaharaSystem 3.2)

> **Batas eksperimen & keselarasan skema.** Dokumen ini adalah pasangan teknis dari [PRD-HIERARKI-MITRA.md](./PRD-HIERARKI-MITRA.md) dan [DESIGN-LAYOUT-HIERARKI-MITRA.md](./DESIGN-LAYOUT-HIERARKI-MITRA.md). Skema di bawah **memakai langsung tabel inti Blok `B01` (Identitas & Pembatasan) dan Blok `B02` (Mitra, Cabang & Riwayat Hubungan) dari ERD Final 3.2** — **tanpa tabel komisi, tanpa tabel pohon duplikat, dan 100% aditif (nol perubahan *breaking*)** pada MariaDB/Prisma 7 SaharaSystem.

> **Target Basis Data:** MariaDB 10.11+ / 11.x (`InnoDB`, `utf8mb4_unicode_ci`) via Prisma 7  
> **Otoritas Integritas:** ERD Final 3.2 (`B01`, `B02`, `B03`, `B15`), tanpa *hard delete* (`ON DELETE RESTRICT ON UPDATE RESTRICT`), uang `BIGINT`, waktu `DATETIME(3)` UTC (tampil `Asia/Jakarta`).

---

## 1. Prinsip Arsitektur Data (Anti-Duplikasi & Sumbu Terpisah)

Mengikuti aturan **A1 (Sumbu Data yang Tidak Boleh Disatukan)** pada ERD Final 3.2, seluruh tampilan Hierarki Mitra, Status Ganda, dan Mutasi Jabatan dibangun dari **4 sumbu tabel terpisah**:

| Sumbu Data | Tabel Inti ERD 3.2 | Yang Dijaga |
| :--- | :--- | :--- |
| **1. Identitas, Sandi, Peran & Sanksi** | `accounts`, `role_periods`, `sanctions`, `restrictions`, `account_events` (`B01`) | Status akun (`ACTIVE`/`SUSPENDED`/`ARCHIVED`), status belum buat sandi (`password_set_at IS NULL`), peran operasional efektif, dan sanksi aktif tidak saling menimpa — sehingga **status ganda (*multi-status*)** terhitung akurat dari sumber aslinya. |
| **2. Struktur Cabang & Pengelolaan Pusat** | `branches`, `branch_terms`, `parties` (`B02`, `B03`) | Tepat 1 `branch_terms` aktif (`ends_at IS NULL`) per cabang: bermode `BRANCH_HEAD` (dipimpin KC) atau `HQ_MANAGED` (dikelola sementara oleh Pusat). Pengalihan/pergantian KC tidak mengubah kepemilikan rekening, stok, dan transaksi lampau. |
| **3. Asal Pengundang Permanen (NET-01)** | `invitations` (`B02`) | Relasi `mentor_id → invited_id` tetap utuh ketika mitra promosi menjadi `LEADER`. Menjadi sumber resmi penanda **status ganda jaringan** (`Binaan [Nama]` / `Sudah jadi Leader`) tanpa menduplikasi simpul pada pohon cabang. |
| **4. Penempatan Operasional & Mutasi** | `members`, `placements`, `move_requests`, `move_choices` (`B02`) | Tepat 1 `placements` aktif (`ends_at IS NULL`) per mitra: menentukan `branch_id`, `supervisor_id` (KC untuk Leader, Leader untuk Agen Terafiliasi, `NULL` untuk KC & Agen Independen), dan `affiliation` (`AFFILIATED` vs `INDEPENDENT`). Seluruh perubahan jabatan/penempatan dicatat transaksional lewat `move_requests` + `move_choices`. |

---

## 2. Diagram Relasi Entitas (*Mermaid ERD*)

```mermaid
erDiagram
    accounts ||--o{ role_periods : "account_id (1 aktif)"
    accounts ||--o{ sanctions : "account_id"
    sanctions ||--o{ restrictions : "sanction_id"
    accounts ||--o{ account_events : "account_id (audit)"
    accounts ||--o| members : "account_id UNIQUE"

    branches ||--o{ branch_terms : "branch_id (1 aktif)"
    accounts ||--o{ branch_terms : "manager_id"
    branches |o--o| parties : "branch_id (ekonomi)"

    members ||--o{ invitations : "mentor_id (pengundang)"
    members ||--o{ invitations : "invited_id (diundang)"

    members ||--o{ placements : "member_id (1 aktif)"
    branches |o--o{ placements : "branch_id (NULL jika Independen)"
    members |o--o{ placements : "supervisor_id (atasan operasional)"

    members ||--o{ move_requests : "member_id"
    branches |o--o{ move_requests : "from_branch_id"
    branches |o--o{ move_requests : "to_branch_id"
    move_requests |o--o{ placements : "move_id"
    move_requests ||--o{ move_choices : "request_id"
    members ||--o{ move_choices : "member_id (nasib agen)"
    branches |o--o{ move_choices : "target_branch_id"
    members |o--o{ move_choices : "target_leader_id"

    accounts {
        bigint id PK
        varchar portal
        varchar email_norm UK
        varchar phone_norm
        varchar display_name
        datetime password_set_at
        datetime activated_at
        varchar state
        int session_epoch
        int version
    }

    role_periods {
        bigint id PK
        bigint account_id FK
        varchar role
        datetime starts_at
        datetime ends_at
        text reason
        bigint changed_by FK
    }

    sanctions {
        bigint id PK
        bigint account_id FK
        varchar kind
        text reason
        datetime starts_at
        datetime ends_at
        datetime lifted_at
        bigint actor_id FK
    }

    branches {
        bigint id PK
        varchar code UK
        varchar name
        bigint region_id FK
        text address
        varchar status
        int version
    }

    branch_terms {
        bigint id PK
        bigint branch_id FK
        bigint manager_id FK
        varchar mode
        datetime starts_at
        datetime ends_at
        text reason
    }

    members {
        bigint id PK
        bigint account_id FK
        varchar member_code UK
        datetime joined_at
        datetime first_paid_at
        datetime last_activity_at
        bigint region_id FK
        int version
    }

    invitations {
        bigint id PK
        bigint mentor_id FK
        bigint invited_id FK
        bigint application_id FK
        datetime starts_at
        datetime ends_at
        text end_reason
    }

    placements {
        bigint id PK
        bigint member_id FK
        bigint branch_id FK
        bigint supervisor_id FK
        varchar affiliation
        datetime starts_at
        datetime ends_at
        bigint move_id FK
    }

    move_requests {
        bigint id PK
        bigint member_id FK
        varchar kind
        bigint from_branch_id FK
        bigint to_branch_id FK
        bigint submitted_by FK
        varchar status
        bigint decided_by FK
        datetime effective_at
        text reason
        int version
    }

    move_choices {
        bigint id PK
        bigint request_id FK
        bigint member_id FK
        varchar action
        bigint target_branch_id FK
        bigint target_leader_id FK
    }
```

---

## 3. Kamus Relasi Kunci, Enumerasi & Aturan Integritas

### 3.1 Nilai Enumerasi Utama yang Dipakai Modul Hierarki
- `accounts.state`: `PENDING_ACTIVATION` | `ACTIVE` | `SUSPENDED` | `DISABLED` | `ARCHIVED`
- `role_periods.role`: `ADMIN_PUSAT` | `KEPALA_CABANG` | `LEADER` | `AGEN`
- `branch_terms.mode`: `BRANCH_HEAD` (dipimpin KC normal) | `HQ_MANAGED` (dikelola sementara oleh Pusat)
- `placements.affiliation`: `AFFILIATED` (wajib `branch_id IS NOT NULL`) | `INDEPENDENT` (wajib `branch_id IS NULL` & `supervisor_id IS NULL`)
- `move_requests.kind`:
  - `AGENT_REASSIGN_LEADER` (pindah Leader dalam cabang sama / lintas cabang)
  - `AGENT_TO_INDEPENDENT` (lepas ke Agen Independen Pusat)
  - `INDEPENDENT_TO_AFFILIATED` (afiliasi Agen Independen ke Cabang & Leader)
  - `LEADER_PROMOTE_TO_KC` (angkat Leader jadi KC cabangnya / ganti KC)
  - `LEADER_MOVE_BRANCH` (pindah cabang Leader beserta ketetapan `move_choices` untuk agennya)
  - `BRANCH_TOGGLE_HQ_MANAGED` (alih kelola sementara Pusat ↔ kembali ke KC)
- `move_choices.action`: `FOLLOW_LEADER` | `REASSIGN_LOCAL_LEADER` | `REASSIGN_FORMER_KC` | `CONVERT_INDEPENDENT`

### 3.2 Penegakan *Single Active Row* & Anti-Siklus (MariaDB + Layanan)
Karena MariaDB tidak mendukung *filtered unique index* (`WHERE ends_at IS NULL`) secara langsung seperti PostgreSQL, gunakan **kolom *generated* virtual/stored (`active_slot`)** pada tabel periode aktif agar keunikan terjamin di level database (bukan hanya di kode aplikasi):

1. **`role_periods`:** `active_slot TINYINT GENERATED ALWAYS AS (IF(ends_at IS NULL, 1, NULL)) VIRTUAL`, dengan `UNIQUE KEY uq_role_periods_active (account_id, active_slot)`. Menjamin **tepat 1 peran operasional aktif** per akun.
2. **`placements`:** `active_slot TINYINT GENERATED ALWAYS AS (IF(ends_at IS NULL, 1, NULL)) VIRTUAL`, dengan `UNIQUE KEY uq_placements_active (member_id, active_slot)`. Menjamin **tepat 1 penempatan aktif** per mitra (mencegah duplikasi simpul di pohon).
3. **`branch_terms`:** `active_slot TINYINT GENERATED ALWAYS AS (IF(ends_at IS NULL, 1, NULL)) VIRTUAL`, dengan:
   - `UNIQUE KEY uq_branch_terms_branch_active (branch_id, active_slot)` → **1 penanggung jawab/mode aktif per cabang**.
   - Aturan layanan tambahan: jika `mode = 'BRANCH_HEAD'`, `manager_id` tidak boleh sedang menjadi `BRANCH_HEAD` aktif di cabang lain (**1 KC memimpin tepat 1 cabang**).
4. **Pencegahan Siklus & Kedalaman (`placements.supervisor_id`):**
   - `CHECK (supervisor_id IS NULL OR supervisor_id <> member_id)`.
   - Validasi transaksi layanan:
     - Jika peran = `KEPALA_CABANG` → `supervisor_id` wajib `NULL`, `affiliation = 'AFFILIATED'`, `branch_id` wajib terisi.
     - Jika peran = `LEADER` → `supervisor_id` wajib `member.id` milik `KEPALA_CABANG` aktif pada `branch_id` yang sama.
     - Jika peran = `AGEN` & `affiliation = 'AFFILIATED'` → `supervisor_id` wajib `member.id` milik `LEADER` aktif/sah pada `branch_id` yang sama (**dilarang menunjuk ke `KEPALA_CABANG` atau sesama `AGEN`**).
     - Jika peran = `AGEN` & `affiliation = 'INDEPENDENT'` → `branch_id IS NULL` dan `supervisor_id IS NULL`.

### 3.3 Indeks Pembacaan Cepat (Target p95 < 100 ms)

| Tabel | Indeks Komposit | Kegunaan Langsung di UI Hierarki |
| :--- | :--- | :--- |
| `placements` | `(branch_id, ends_at, supervisor_id)` | Membaca pohon 3 tingkat satu cabang (`V4`, `V5`, `HP`) dan tabel `Seluruh Mitra` terurut per cabang. |
| `placements` | `(supervisor_id, ends_at)` | Membaca seluruh agen di bawah satu Leader dan menghitung `X agen` secara akurat. |
| `placements` | `(affiliation, ends_at)` | Membaca daftar terpisah `Agen Independen` (`affiliation = 'INDEPENDENT' AND ends_at IS NULL`). |
| `invitations` | `(mentor_id, ends_at)` & `(invited_id, ends_at)` | Resolusi **NET-01 Dua Sudut Pandang** (daftar binaan Leader termasuk yang sudah promosi, serta penanda `Binaan [Nama]`). |
| `sanctions` | `(account_id, lifted_at, ends_at)` | Menurunkan penanda sanksi aktif untuk *multi-status*. |
| `members` | `(first_paid_at, joined_at)` | Deteksi masa `Baru` (`first_paid_at IS NULL AND joined_at > NOW() - INTERVAL 7 DAY`). |

---

## 4. Proyeksi Pembacaan (*Read-Model*) untuk Status Ganda & NET-01

### 4.1 Derivasi Array `statusTags[]` (Tanpa Saling Menimpa)
Setiap anggota pada respons API membawa array `statusTags[]` yang dievaluasi **independen per sumbu** di server:

```text
tags = []
1. Jika accounts.state = 'SUSPENDED'                -> tambah { code: 'SUSPENDED', label: 'Ditangguhkan' }
   Else jika accounts.state = 'ARCHIVED'            -> tambah { code: 'ARCHIVED', label: 'Arsip' }
2. Jika role = 'AGEN'
   AND members.first_paid_at IS NULL
   AND accounts.activated_at > NOW() - INTERVAL 7 DAY
                                                    -> tambah { code: 'NEW_AGENT', label: 'Baru' }
3. Jika accounts.state = 'ACTIVE'
   AND accounts.password_set_at IS NULL             -> tambah { code: 'PASSWORD_PENDING', label: 'Belum sandi' }
4. Jika ada baris sanctions aktif
   (lifted_at IS NULL AND (ends_at IS NULL OR ends_at > NOW()))
                                                    -> tambah { code: 'SANCTION_ACTIVE', label: ringkasan_sanksi }
5. Jika role = 'LEADER'
   AND ada invitations aktif (invited_id = member.id)
   di mana role(mentor_id) = 'LEADER':
   - Bila peminta adalah mentor_id (peran LEADER)   -> tambah { code: 'PROMOTED_LEADER', label: 'Sudah jadi Leader' }
   - Bila peminta adalah ADMIN / KC                 -> tambah { code: 'MENTORED_BY', label: 'Binaan ' + nama_depan(mentor) }
```

### 4.2 Query Sudut Pandang `Leader` (PRD §6 NET-01)
Ketika akun login berperan `LEADER` (`member_id = :L`), cakupan `GET /api/v1/network/members` menggabungkan:
1. **Agen binaan operasional:** `placements` aktif dengan `supervisor_id = :L` (`role = 'AGEN'`), **UNION**
2. **Mantan agen yang sudah promosi menjadi Leader:** `invitations` aktif dengan `mentor_id = :L` di mana `role_periods` aktif milik `invited_id` adalah `LEADER`.

**Proyeksi kolom wajib untuk peran `LEADER`:**
- Diizinkan: `member_id`, `display_name`, `role`, `statusTags[]`, `verified_order_count`, `last_activity_at`, `promoted_to_leader`.
- **Dihapus di lapisan serializer/DTO:** `phone_norm`, `email_norm`, `sales_amount`, `children` (kosongkan untuk `promoted_to_leader = true`).

---

## 5. Urutan Transaksi ACID untuk 6 Alur `Ubah Jabatan / Pindah`

Semua mutasi dijalankan dalam **1 transaksi database (`prisma.$transaction`)** dengan pemeriksaan `Idempotency-Key` (`B15`), pemeriksaan `expectedVersion`, peningkatan `accounts.session_epoch` (pencabutan cache izin lama), serta penulisan `account_events` / `audit_events`.

### 5.1 `AGENT_REASSIGN_LEADER` (Pindah Leader Cabang Sama / Lintas Cabang)
1. Kunci baris `members`, `placements` aktif target, dan `placements` aktif Leader tujuan (`SELECT ... FOR UPDATE`).
2. Pastikan Leader tujuan berstatus `ACTIVE` dan memiliki `role = 'LEADER'` pada `target_branch_id`.
3. Buat `move_requests` (`status = 'APPROVED'`, `effective_at = NOW()`, `reason`).
4. Tutup `placements` lama (`ends_at = NOW()`) dan sisipkan `placements` baru (`branch_id = target_branch_id`, `supervisor_id = target_leader_id`, `affiliation = 'AFFILIATED'`, `move_id`).
5. **Evaluasi Leader Asal (PRD §6 NET-01 & U06):** Jika jumlah binaan aktif Leader lama (termasuk yang hanya ditangguhkan atau sudah promosi) turun menjadi `0`, turunkan otomatis Leader lama ke `AGEN` pada `role_periods` (jangan menurunkan `KC`).
6. Jangan mengubah `invitations` asal; biarkan histori transaksi tetap terikat pada cabang asal (U07).

### 5.2 `AGENT_TO_INDEPENDENT` & `INDEPENDENT_TO_AFFILIATED`
1. Tutup `placements` aktif lama (`ends_at = NOW()`).
2. Sisipkan `placements` baru:
   - Ke Independen: `branch_id = NULL`, `supervisor_id = NULL`, `affiliation = 'INDEPENDENT'`.
   - Ke Terafiliasi: `branch_id = target_branch_id`, `supervisor_id = target_leader_id`, `affiliation = 'AFFILIATED'`.
3. Perbarui `session_epoch++` agar harga beli di keranjang/pesanan baru langsung memakai tingkat peran terbaru.

### 5.3 `LEADER_PROMOTE_TO_KC` & `KC_REPLACE` (Jaminan 0 Agen Yatim — Teruji Kasus Bandung)
1. Kunci baris `branches`, `branch_terms` aktif, KC lama (jika ada), Leader kandidat, dan seluruh agen aktif di bawah Leader kandidat.
2. **Tentukan penerima agen milik Leader kandidat (`receiver_leader_id`) sebelum commit:**
   - Prioritas 1: Pilihan eksplisit Admin pada `move_choices`, atau Leader aktif lain di cabang yang sama;
   - Prioritas 2: Mantan KC (`old_kc`) yang bertukar peran menjadi `LEADER` di cabang yang sama (sehingga cabang dengan 1 Leader aktif seperti Bandung tidak pernah menghasilkan agen yatim);
   - Prioritas 3: Jika tidak ada sama sekali, wajib diblokir dengan pesan eksplisit agar Admin menunjuk penerima/pilihan per agen terlebih dahulu (`409 CONFLICT`).
3. Tutup `branch_terms` lama (`ends_at = NOW()`) dan buka `branch_terms` baru (`mode = 'BRANCH_HEAD'`, `manager_id = candidate.account_id`).
4. Tutup `role_periods` lama & buka `role_periods` baru: kandidat menjadi `KEPALA_CABANG`; KC lama (jika bertukar peran) menjadi `LEADER` di bawah kandidat (atau dinonaktifkan sesuai keputusan serah terima).
5. Perbarui `placements` seluruh Leader lain di cabang agar `supervisor_id = candidate.id`, dan pindahkan seluruh agen milik kandidat ke `supervisor_id = receiver_leader_id` sambil mencatat `move_choices`.
6. **Invarian pasca-commit:** Jumlah agen terafiliasi dengan `supervisor_id` bukan `LEADER` aktif di cabang = **0**.

### 5.4 `LEADER_MOVE_BRANCH`
1. Kunci Leader beserta seluruh agen aktif di bawahnya.
2. Catat `move_requests` dan 1 baris `move_choices` per agen (`FOLLOW_LEADER` atau `REASSIGN_LOCAL_LEADER`).
3. Tutup & buka `placements` baru bagi Leader (di bawah KC cabang tujuan) dan bagi tiap agen sesuai `move_choices`-nya.
4. Putuskan izin baca cabang lama (`session_epoch++`), sementara invoice, retur, dan catatan transaksi pribadi lama tetap terikat pihak asal (PRD U07).

### 5.5 `BRANCH_TOGGLE_HQ_MANAGED`
1. Tutup `branch_terms` aktif saat ini (`ends_at = NOW()`).
2. Buka `branch_terms` baru:
   - Ke Pusat: `mode = 'HQ_MANAGED'`, `manager_id = admin.account_id`; tandai akses KC lama sesuai sanksi/penonaktifan sementara (`accounts.state = 'SUSPENDED'`, `session_epoch++`).
   - Kembali ke KC: `mode = 'BRANCH_HEAD'`, `manager_id = kc.account_id`; aktifkan kembali akses KC (`accounts.state = 'ACTIVE'`).
3. Rekening (`bank_accounts`), stok (`stock_books`), voucher cabang, dan dokumen lama tetap terikat pada `parties` pemilik asalnya tanpa pemindahan paksa.

---

## 6. Dampak Migrasi terhadap Skema Utama

| Jenis Perubahan | Rincian | Risiko *Breaking* |
| :--- | :--- | :---: |
| **Tabel Baru** | **Nol tabel baru wajib** — seluruh entitas memakai `B01`, `B02`, `B03`, dan `B15` ERD Final 3.2. | **Nol** |
| **Kolom Virtual + Indeks Unik** | Penambahan kolom generated `active_slot` + indeks unik parsial pada `role_periods`, `placements`, `branch_terms` serta indeks komposit baca cepat (§3.2–§3.3). | **Nol** (100% aditif; jalankan validasi kebersihan data sebelum memasang *unique index*). |
| **Nilai Enum Tambahan** | Pastikan `move_requests.kind` dan `move_choices.action` mencakup 6 alur perpindahan (§3.1). | **Nol** (aditif). |
