# PRD Teknis — Modul POS Thermal ESC/POS, Mode Offline-First, Shift Kasir & Void Ter-audit (`T07`)

> **Batas eksperimen.** Usulan di playground memerlukan keputusan terpisah dari pemilik sebelum integrasi. PRD dan ERD Final 3.2 serta keputusan D18 tetap berlaku. Modul ini belum diaktifkan di aplikasi maupun database utama SaharaSystem.

> **Dokumen Target Implementasi:** SaharaSystem (`ara-innovation`, V11 Nadia V3 / PRD & ERD Final 3.2 · Keputusan Terbuka `T07`)  
> **Sumber Validasi Eksperimen:** Prototipe terisolasi `playground/POS-THERMAL-OFFLINE/` (teruji unit/integrasi 8/8, emulator pihak ketiga `StaticPrint` TCP 9100, serta **uji cetak fisik nyata pada printer thermal Bluetooth `RPP02N`**)  
> **Status Dokumen:** Usulan teknis hasil eksperimen (siap tinjauan pemilik)  
> **Tanggal Penyusunan:** 30 Desember 2026  
> **Stack Sistem Utama:** Monorepo `pnpm` (`Node >=24.23.0`), Backend `@ara/api` (**NestJS 11 + Express 5 + Prisma 7 + MariaDB**), Frontend `@ara/web` (**React 19 + TypeScript 5.9 + Vite 8 + Tailwind CSS 4 + React Router 7**)

---

## 1. Ringkasan Eksekutif & Bukti Validasi Lapangan

### 1.1 Masalah Bisnis (`T07` — PRD Final 3.2)
Pada SaharaSystem 3.2 (dan revisi D18), modul Kasir POS sudah mendukung satu kasir bersama (`P/K/L/A`), keranjang tertahan, pembayaran Tunai & Transfer, serta cetak struk browser/PDF. Namun, empat kebutuhan krusial lapangan yang secara eksplisit ditunda ke **`T07`** masih terbuka:
1. **Cetak Struk Thermal di Toko & Bazar:** Cetak lewat dialog print browser di HP Android sering terpotong marginnya, lambat, atau memaksa mitra memasang aplikasi printer berbayar/penuh iklan.
2. **Operasi Saat Jaringan Putus (*True Offline-First*):** Label *offline* pada PRD 3.2 baru bermakna penjualan tatap muka — saat Wi-Fi toko atau sinyal bazar terputus, transaksi kasir berhenti total.
3. **Kontrol Uang Laci (*Shift Kasir*):** Belum ada mekanisme resmi pencatatan modal awal laci, mutasi kas kecil (*petty cash*), dan penghitungan uang fisik saat tutup kasir untuk mendeteksi selisih (kurang/lebih).
4. **Pembatalan Nota Setelah Lunas (*Void Ter-audit*):** Kesalahan input setelah nota lunas membutuhkan alur pembatalan yang mengembalikan stok & membalik jurnal kas secara transparan tanpa pernah menghapus catatan historis.

### 1.2 Solusi Target: Zero-Cost, Driver-Free, Offline-Resilient POS
Menghadirkan modul **POS Thermal + Offline + Shift & Void** dengan biaya infrastruktur tambahan **Rp0** (tanpa middleware berbayar, tanpa aplikasi pihak ketiga wajib):
1. **Mesin Cetak ESC/POS Murni (Pure TypeScript, 58mm & 80mm):** Menghasilkan *byte stream* ESC/POS baku langsung di browser (sanitasi ASCII/PC437, word-wrap ketat 32/48 kolom, perbesaran teks nyata `GS !` `1×1`/`1×2`/`2×2`, QR Raster `GS v 0` sebagai default paling universal + opsi QR Native `GS ( k`, potong kertas `GS V`, dan sinyal laci kas `ESC p`).
2. **Cetak Langsung Multi-Jalur + Fallback Universal:** Mendukung **Web Bluetooth (BLE)** langsung dari Google Chrome Android/Desktop, **Web Serial** (USB & Bluetooth Classic SPP COM Port di Desktop Windows), **LAN TCP Port 9100** (opsional dengan *local agent* + SSRF guard), dan **Fallback Browser Print / PDF 58mm & 80mm** (untuk iOS Safari / browser non-BLE / mitra tanpa printer).
3. **Kasir Offline-First (`Service Worker` + `IndexedDB`):** Transaksi **Tunai** tetap berjalan dan struk tetap tercetak ke printer BLE/USB meski internet mati; antrean disinkronkan secara **idempoten** saat sinyal kembali, dengan **deteksi konflik stok** (anti stok negatif).
4. **Shift Kasir + Petty Cash + Z-Report & Void Ter-audit:** Kunci 1 shift aktif per kasir, perhitungan kas ekspektasi vs uang fisik (wajib catatan jika selisih), cetak Z-Report thermal, dan Void 1-kali idempoten yang membalik `stock_moves` & `money_events`.

### 1.3 Bukti Validasi Empiris Eksperimen (30 Desember 2026)

| Pengujian | Target & Lingkungan | Hasil Aktual & Temuan Kritis untuk Produksi |
| :--- | :--- | :--- |
| **Uji Cetak Fisik Nyata (BLE)** | **Printer Thermal Bluetooth `RPP02N`** via Google Chrome HP Android (HTTPS) | **LULUS (`SUCCESS`)** — `2.012 byte` ESC/POS (teks + garis kolom + **QR Raster `GS v 0`**) tercetak mulus dalam **`682 ms`** (`chunkSize = 100B`, `chunkDelay = 25ms`), **0 aplikasi pihak ketiga, biaya Rp0**. |
| **Uji Emulator Pihak Ketiga (TCP 9100)** | **`StaticPrint: Printer Emulator`** di HP Android lewat Wi-Fi LAN | **LULUS** — byte ESC/POS 58mm/80mm dirender rapi. Temuan lapangan: di Android dengan Data Seluler aktif, aplikasi kadang menampilkan IP seluler (`10.x.x.x`), sedangkan konektivitas LAN memakai IP Wi-Fi (`192.168.x.x`) atau Tailscale (`100.64.0.0/10`). |
| **Temuan Browser Android** | Pengujian langsung di HP Android | **KRITIS:** Browser bawaan HP (Mi Browser, Vivo Browser, HeyTap, Samsung Browser, Opera) dan In-App WebView WhatsApp **memblokir Web Bluetooth** (`getAvailability() === false` / `NotFoundError` instan). Selain itu, pada Android 12+, `getAvailability() === false` **tidak boleh langsung menghentikan aksi** sebelum memanggil `requestDevice()`, karena dialog izin *"Perangkat di sekitar"* baru muncul saat `requestDevice()` dipanggil di Google Chrome. |
| **Uji Otomatis Unit & Integrasi** | Suite `node --test` (8 skenario penuh) | **8/8 LULUS** — sanitasi ASCII & 0 overflow 58mm/80mm (termasuk teks `2×2` & `qrScale`), mock TCP 9100 bit-identik + SSRF guard (RFC1918 + Tailscale `100.64.0.0/10`), siklus Shift + Petty Cash + Z-Report, Void RBAC & idempoten, Offline Sync idempoten + deteksi konflik stok (0 stok negatif), CRUD produk, dan isolasi akses. |

### 1.4 Batasan Ruang Lingkup (*Scope & Non-Goals*)

| Kategori | Cakupan |
| :--- | :--- |
| **In-Scope (Fase 1 — Wajib)** | Engine ESC/POS murni (`58mm`/`80mm`, sanitasi ASCII, teks `1×1`/`1×2`/`2×2`, QR Raster `GS v 0` & Native `GS ( k`, Cut, Cash Drawer), profil printer & kustomisasi template struk per `party_id` (termasuk *inline direct edit* di pratinjau), transport Web Bluetooth BLE + Web Serial + Browser Print/PDF Fallback, Shift Kasir (buka/tutup/petty cash/selisih/Z-Report), Void nota ter-audit (pembalikan stok & jurnal kas), watermark `SALINAN / CETAK ULANG` + audit cetak ulang, dan antrean Offline-First (`IndexedDB`) untuk transaksi Tunai dengan sinkronisasi idempoten & deteksi konflik stok. |
| **In-Scope (Fase 2 — Terencana)** | Dukungan cetak struk QRIS Dinamis terintegrasi penuh bila modul [PRD-QRIS.md](../QRIS/PRD-QRIS.md) (`B16`) diaktifkan, serta opsional *Local LAN Print Bridge* desktop ringan untuk printer meja LAN TCP 9100 di Pusat/Cabang besar. |
| **Out-of-Scope (Non-Goals)** | **Mode Remote BLE Trigger via SSE dan Mini-Game Tetris** *(hanya alat bantu pengujian jarak jauh di playground — **tidak masuk** sistem produksi)*; transaksi **Transfer/QRIS saat Offline** (tetap butuh koneksi/verifikasi); *hard delete* nota/shift; integrasi driver proprietary per merek printer; dan dukungan Web Bluetooth di iOS Safari (otomatis jatuh ke Fallback Print/PDF). |

---

## 2. Konteks Arsitektur, RBAC & Kepatuhan SaharaSystem 3.2 + D18

### 2.1 Peta Peran (*RBAC*) & Kepemilikan Data (`parties`)
Mengacu pada `PRD Final 3.2`, `ERD Final 3.2` (`B01`–`B08`), dan Keputusan **`D18`** (POS satu kasir untuk `P/K/L/A`):

| Peran Bisnis | Buka/Tutup Shift & Petty Cash | Transaksi POS Offline (Tunai) | Kelola Profil Printer & Template Struk | Cetak Ulang (`Salinan`) | Void Nota Ter-audit | Tinjau Konflik Stok Offline |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `ADMIN_PUSAT` | **Ya** (Pusat) | **Ya** (Pusat) | **Ya** (`CENTRAL`) | **Ya** (Pusat) | **Ya** (Pusat + override berizin audit) | **Ya** |
| `KEPALA_CABANG` | **Ya** (Cabang sendiri) | **Ya** (Cabang sendiri) | **Ya** (`BRANCH` sendiri) | **Ya** (Cabang sendiri) | **Ya** (Cabang sendiri dalam jendela waktu) | **Ya** (Cabang sendiri) |
| `LEADER` | **Ya** (POS pribadi) | **Ya** (POS pribadi) | **Ya** (`MEMBER` sendiri) | **Ya** (POS pribadi) | **Ya** (POS pribadi dalam jendela waktu) | **Ya** (POS pribadi) |
| `AGEN` (Terafiliasi / Independen) | **Ya** (POS pribadi) | **Ya** (POS pribadi) | **Ya** (`MEMBER` sendiri) | **Ya** (POS pribadi) | **Ya** (POS pribadi dalam jendela waktu) | **Ya** (POS pribadi) |
| `SUPPLIER` | **Tidak** | **Tidak** | **Tidak** | **Tidak** | **Tidak** | **Tidak** |
| `PELANGGAN` | **Tidak** | **Tidak** | **Tidak** | **Tidak** | **Tidak (`403`)** | **Tidak** |

### 2.2 Penegakan Sanksi, Izin Petugas & Aturan D18
1. **Sanksi & Pembatasan (`sanctions` + `restrictions`):**
   - Akun dengan pembatasan aktif pada `pos` ditolak (`403 FORBIDDEN`) untuk buka shift, mutasi kas laci, sinkronisasi POS baru, maupun Void.
   - Jika sanksi `pos` dijatuhkan saat kasir sudah telanjur memiliki transaksi di antrean offline sebelumnya, saat sinkronisasi transaksi tidak dihapus diam-diam melainkan ditandai `REJECTED` dan dicatat ke `exceptions` untuk ditinjau Admin Pusat / Kepala Cabang.
2. **Izin Petugas (`staff_grants`):**
   - Operasional shift & kasir Pusat/Cabang: butuh peran pemilik `party_id` atau grant `BRANCH_SALES`.
   - Override Void lewat batas jendela waktu (mis. `> 24 jam`) & peninjauan selisih kas shift besar: butuh pemilik `party_id` atau grant `FINANCE` / `BUSINESS_ADMIN`.
3. **Kepatuhan Penuh D18:**
   - Keranjang aktif dan keranjang tertahan tetap **belum memengaruhi stok, penjualan, shift, maupun keuangan** sampai benar-benar dibayar/diselesaikan.
   - Kanal POS ditetapkan otomatis (`orders.channel = 'POS'`).

---

## 3. Arsitektur Teknis & Pemetaan Modul Monorepo

### 3.1 Struktur Modul Backend (`apps/api/src/pos-ops/`)
Terhubung ke `PrismaService` serta modul inti (`Orders`, `Settlements`, `Inventory`, `Finance`, `Exceptions`, `Policy`, `Audit`):

```text
apps/api/src/pos-ops/
├── pos-ops.module.ts
├── pos-ops.controller.ts           # Endpoint /api/v1/pos/* (printer-profiles, shifts, voids, offline-sync, reprints)
├── pos-printers.service.ts         # CRUD profil printer & template struk per party_id
├── pos-shifts.service.ts           # Buka shift, petty cash IN/OUT, kalkulasi ekspektasi, tutup shift & variance guard
├── pos-voids.service.ts            # Void nota ACID, cek RBAC & jendela waktu, reversal stok + money_events
├── pos-offline-sync.service.ts     # Batch sync idempoten (client_tx_id), deteksi konflik stok -> exceptions
├── pos-policy.service.ts           # Baca policy_versions (shift_required, void_window_hours, offline limits)
└── dto/
    ├── upsert-printer-profile.dto.ts
    ├── open-shift.dto.ts
    ├── cash-move.dto.ts
    ├── close-shift.dto.ts
    ├── void-order.dto.ts
    └── offline-sync-batch.dto.ts
```

### 3.2 Struktur Modul Frontend (`apps/web/src/pos-thermal/`)
Mengikuti konvensi React 19 + TypeScript 5.9 + V11 Nadia V3 (`ui.tsx`, `styles.css`, `pos.tsx`, `documents.tsx`):

```text
apps/web/src/pos-thermal/
├── qr-matrix.ts                    # Pure TS ISO/IEC 18004 QR generator (V1-V6 ECC-L) untuk raster GS v 0
├── escpos.ts                       # Pure TS ESC/POS encoder (58mm/80mm, ASCII sanitizer, 1x1/1x2/2x2, QR, cut, drawer)
├── escpos-decoder.ts               # Pure TS decoder balik Uint8Array -> pratinjau visual 0-overflow & inspector
├── receipt-builder.ts              # Builder struk nota (normal/salinan/void), test print, dan Z-Report tutup shift
├── transports.ts                   # Web Bluetooth BLE (5 UUID + fallback + chunking + browser guard), Web Serial, Browser Print
├── offline-db.ts                   # IndexedDB wrapper (catalog snapshot, active shift snapshot, offlineQueue)
├── PrinterSettingsPanel.tsx        # Kartu pengaturan printer & editor langsung pratinjau struk (A+/A-, QR pencil)
├── ShiftControlPanel.tsx           # Buka shift, petty cash, tutup shift + selisih laci + cetak Z-Report
├── VoidOrderDialog.tsx             # Dialog Void ter-audit dengan alasan wajib
└── OfflineSyncBanner.tsx           # Indikator Online/Offline, badge antrean IndexedDB, tombol sinkron & daftar konflik
```

---

## 4. Spesifikasi Mesin Cetak Thermal ESC/POS (Zero-Cost)

### 4.1 Profil Kertas, Sanitasi Karakter & Anti-Overflow
1. **Profil Lebar Kertas:**
   - **`58mm`:** `32` kolom karakter (lebar cetak `384 dot`, default `qrScale = 4`).
   - **`80mm`:** `48` kolom karakter (lebar cetak `576 dot`, default `qrScale = 5`).
2. **Sanitasi Teks ASCII / PC437 (`sanitizeEscPosText`):**
   - Printer thermal ekonomis Indonesia sering merusak byte UTF-8 non-ASCII. Semua teks wajib disanitasi sebelum dikirim ke printer: `—`/`–` → `-`, `•` → `*`, `×` → `x`, `’`/`‘` → `'`, `”`/`“` → `"`, `✓` → `[OK]`, `✗` → `[X]`, normalisasi NFKD, dan penyaringan ke rentang printable ASCII (`0x20..0x7E`).
3. **Skala Huruf Nyata (`GS ! n`) Tanpa Overflow:**
   - Mendukung skala per bagian (`headerSize`, `bodySize`, `totalSize`, `footerSize`): `1×1` (`0x00`), `1×2` (`0x01`), `2×2` (`0x11`).
   - Saat `widthMul = 2`, fungsi `line()` dan `columns()` **wajib** memakai lebar efektif `Math.floor(cols / 2)` (`16` kolom pada 58mm, `24` kolom pada 80mm) sehingga teks tidak pernah patah kacau di tepi kanan kertas.

### 4.2 Perintah ESC/POS Baku yang Digunakan

| Fungsi | Byte Hex | Catatan Kompatibilitas Lapangan |
| :--- | :--- | :--- |
| Inisialisasi + Codepage PC437 | `1B 40 1B 74 00` | Wajib di awal setiap dokumen agar state printer bersih. |
| Perataan (Kiri / Tengah / Kanan) | `1B 61 00` / `01` / `02` | Universal di semua merek thermal. |
| Tebal (Off / On) | `1B 45 00` / `01` | Universal. |
| Ukuran Huruf (`1×1`, `1×2`, `2×2`) | `1D 21 00` / `01` / `11` | Dipakai untuk Header, Total, dan opsi besarkan teks (`A+`/`A-`). |
| **QR Code Raster (Default)** | `1D 76 30 00 xL xH yL yH <bits>` | **Paling universal** — teruji cetak bersih di `RPP02N` dalam `682 ms`! |
| QR Code Native (Opsional) | `1D 28 6B ...` (Model 2) | Lebih ringan ukuran byte, tetapi tidak semua printer murah mendukungnya. |
| Gulung Kertas `n` baris | `1B 64 n` | Default `feed(3)` sebelum potong agar teks tidak terpotong pisau. |
| Potong Kertas (Partial / Full) | `1D 56 42 03` / `1D 56 00` | Dapat dimatikan (`none`) untuk printer 58mm sobek manual. |
| Sinyal Buka Laci Kas (Opsional) | `1B 70 00 19 FA` | Hanya dikirim untuk pembayaran **`Tunai`** dan **bukan cetak ulang (`!isReprint`)**. |

### 4.3 Transport Web Bluetooth (BLE) & Mitigasi Lapangan Android
Berdasarkan hasil uji nyata pada `RPP02N` dan HP Android:
1. **Urutan Penemuan Service UUID BLE:**
   - 5 Service UUID standar ESC/POS diperiksa berurutan:
     1. `000018f0-0000-1000-8000-00805f9b34fb`
     2. `0000ff00-0000-1000-8000-00805f9b34fb`
     3. `e7810a71-73ae-499d-8c15-faa9aef0c3f2`
     4. `49535343-fe7d-4ae5-8fa9-9fafd205e455` *(ISSC / Microchip)*
     5. `6e400001-b5a3-f393-e0a9-e50e24dcca9e` *(Nordic UART)*
   - Jika tidak ditemukan pada 5 UUID tersebut, lakukan inspeksi fallback `server.getPrimaryServices()` mencari karakteristik dengan `writeWithoutResponse || write`.
2. **Pengiriman Berpaket (*Chunked Write*):**
   - Default teruji: **`chunkSize = 100 byte`**, **`chunkDelay = 25 ms`** (teruji `2.012B` tuntas dalam `682 ms` di `RPP02N`).
   - Disediakan pengaturan per profil printer (`20–240 byte`, `0–200 ms`) agar kasir bisa menurunkan ke `20B / 50ms` bila memakai printer ekonomis dengan buffer BLE sangat kecil.
3. **Aturan Diagnostik & Panduan Browser Android (Temuan Empiris Wajib):**
   - Jangan memblokir pemanggilan `requestDevice()` hanya karena `getAvailability() === false` — panggil tetap `requestDevice()` agar Android 12+ memunculkan dialog izin *"Perangkat di sekitar"*.
   - Jika gagal instan (`< 500 ms`) atau `navigator.bluetooth` absen, deteksi `User-Agent`:
     - Jika **WebView / Browser Bawaan HP** (`MiuiBrowser`, `VivoBrowser`, `HeyTapBrowser`, `SamsungBrowser`, `OPR`, `; wv)`): tampilkan instruksi jelas *"Salin tautan dan buka langsung di Google Chrome"*.
     - Jika perangkat terhubung GATT tetapi tidak punya karakteristik tulis BLE: tampilkan nama perangkat + penjelasan bahwa printer kemungkinan hanya mendukung **Bluetooth Classic (SPP)** sehingga diarahkan ke **Web Serial (Desktop)** atau **Fallback Browser Print / PDF**.

### 4.4 Transport Cadangan (Web Serial, LAN 9100 & Browser Print/PDF)
1. **Web Serial (Chrome/Edge Desktop):** Mendukung printer USB maupun printer Bluetooth Classic SPP yang sudah di-pair sebagai COM Port Windows (baud rate `9600` / `19200` / `38400` / `115200`). Tetap berjalan saat internet mati.
2. **LAN / Wi-Fi TCP Port 9100 (Opsional Fase 2):** Hanya berjalan melalui *local bridge* di jaringan toko (bukan langsung dari server cloud), dengan **SSRF guard ketat** yang hanya mengizinkan `127.0.0.1`, RFC1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), dan Tailscale CGNAT (`100.64.0.0/10`).
3. **Fallback Universal (`@media print` + PDF):** Selalu tersedia 1 klik untuk pengguna iOS Safari, Firefox, atau mitra tanpa printer thermal.

---

## 5. Alur Bisnis & State Machine End-to-End

### 5.1 State Machine Shift Kasir (`pos_shifts`) & Antrean Offline

```mermaid
stateDiagram-v2
    direction LR
    [*] --> OPEN : Buka Shift (input modal awal laci)
    OPEN --> OPEN : Transaksi POS / Void / Petty Cash (IN/OUT)
    OPEN --> CLOSED : Hitung uang fisik -> Validasi selisih -> Cetak Z-Report
    CLOSED --> [*]
```

```mermaid
stateDiagram-v2
    direction LR
    [*] --> PENDING_SYNC : Transaksi Tunai saat internet putus (simpan di IndexedDB)
    PENDING_SYNC --> SYNCED : Sinyal pulih -> Stok cukup -> Order + Settlement + StockMove ACID
    PENDING_SYNC --> DEDUPLICATED : Replay client_tx_id yang sama -> Return hasil awal (0 duplikasi)
    PENDING_SYNC --> CONFLICT : Stok server tidak cukup -> Masuk pos_offline_sync_items + exceptions (stok >= 0)
    PENDING_SYNC --> REJECTED : Sanksi pos aktif / SKU nonaktif / payload tidak sah -> exceptions
    CONFLICT --> RESOLVED : Ditinjau pemilik / Finance (opname atau refund manual)
```

### 5.2 Alur A — Shift Kasir (Buka → Operasional → Tutup & Z-Report)
1. **Buka Shift (`POST /api/v1/pos/shifts/open`):**
   - Jika kebijakan `pos.shift_required = true`, kasir wajib membuka shift sebelum membuat transaksi POS.
   - Kasir mengisi `opening_cash` (`>= 0`, modal uang pecahan di laci) dan `device_id`.
   - Database menegakkan maksimal **1 shift `OPEN` aktif per akun kasir** (melalui generated unique guard `open_cashier_guard`).
2. **Mutasi Kas Kecil / Petty Cash (`POST /api/v1/pos/shifts/:id/cash-moves`):**
   - Selama shift `OPEN`, kasir boleh mencatat kas masuk (`IN`, mis. tambah uang pecahan) atau kas keluar (`OUT`, mis. beli kantong plastik/parkir kurir) dengan **alasan wajib** dan `Idempotency-Key`.
3. **Tutup Shift & Rekonsiliasi Laci (`POST /api/v1/pos/shifts/:id/close`):**
   - Sistem menghitung secara atomik di server:
     $$\text{expected\_cash} = \text{opening\_cash} + \text{cash\_sales\_paid} + \text{cash\_in} - \text{cash\_out}$$
     *(catatan: nota Tunai yang sudah di-Void tidak masuk `cash_sales_paid` dan dicatat terpisah pada `cash_void_total` untuk transparansi laporan)*.
   - Kasir memasukkan `counted_cash` (uang fisik hasil hitung di laci).
   - $\text{variance} = \text{counted\_cash} - \text{expected\_cash}$.
   - **Guard Wajib:** Jika `variance !== 0`, kolom `close_note` (alasan penjelasan selisih) **wajib diisi (`400 BAD_REQUEST`)**. Jika `|variance| >= policy(pos.shift_variance_alert_idr)`, sistem otomatis membuat tiket di tabel `exceptions` (`kind = 'POS_SHIFT_VARIANCE'`).
   - Sistem mengunci shift (`status = 'CLOSED'`), menulis `audit_events`, dan mengembalikan ringkasan siap cetak sebagai **Z-Report Thermal**.

### 5.3 Alur B — Mode Offline-First POS & Sinkronisasi Konflik
1. **Persiapan Cache Offline:** Saat online dan membuka `/pos`, Service Worker memastikan aset UI + modul `escpos.ts` tersimpan lokal, dan aplikasi menyimpan snapshot katalog harga nasional + stok tersedia milik `party_id` serta metadata shift aktif ke **`IndexedDB`**.
2. **Saat Koneksi Putus:**
   - Banner status berubah menjadi **`Mode Offline`** (tidak memblokir kasir).
   - Metode yang diizinkan saat offline mengikuti kebijakan (`pos.offline_allowed_methods`, default: **`['Tunai']`** saja; Transfer & QRIS dinonaktifkan saat offline karena butuh verifikasi jaringan/rekening).
   - Stok efektif yang ditampilkan di layar = `snapshotStock - qtyTertahanDiOfflineQueue`.
   - Saat kasir menekan **Bayar**: transaksi disimpan ke `IndexedDB` (`offlineQueue`) lengkap dengan `client_tx_id` unik (UUID v7), `offline_receipt_no` (`OFF-<device>-<seq>`), dan timestamp lokal → struk langsung dicetak via **BLE / Web Serial / Browser Print** dengan label `[MODE OFFLINE - MENUNGGU SYNC]`.
3. **Saat Koneksi Kembali (`POST /api/v1/pos/offline-sync`):**
   - Aplikasi mengirim batch antrean dari `IndexedDB` (otomatis atau tombol **Sinkronkan Sekarang**).
   - Server memproses tiap item dalam **transaksi database per item** (sehingga 1 item konflik tidak menggagalkan item lain yang valid!):
     1. Cek `client_tx_id` di `pos_offline_sync_items` & `orders`: jika sudah ada → kembalikan **`DEDUPLICATED`** tanpa memotong stok atau mencatat jurnal 2×!
     2. Kunci baris `balances` dengan `SELECT ... FOR UPDATE`.
     3. Jika `balances.good - balances.held < qty` untuk salah satu SKU → **DILARANG stok negatif!** Server mencatat `pos_offline_sync_items` (`outcome = 'CONFLICT'`, `shortages_json`), membuat tiket di `exceptions` (`kind = 'POS_OFFLINE_STOCK_CONFLICT'`), dan menulis `audit_events`.
     4. Jika stok cukup → buat `orders` (`origin_mode = 'OFFLINE'`, `client_tx_id`), `order_lines`, `invoices`, `invoice_revisions`, `settlements`, `stock_moves`, `cost_issues`, `money_events`, dan `pos_offline_sync_items` (`outcome = 'SYNCED'`) secara atomik.
   - Item yang sudah berstatus `SYNCED`, `DEDUPLICATED`, atau `CONFLICT` dihapus dari antrean lokal `IndexedDB` agar tidak dikirim berulang.

### 5.4 Alur C — Pembatalan Nota Ter-audit (`Void`) & Cetak Ulang (`Salinan`)
1. **Void Nota (`POST /api/v1/pos/orders/:orderId/void`):**
   - Memerlukan `Idempotency-Key`, `reason` wajib (minimal 5 karakter), dan lolos validasi RBAC serta jendela waktu (`pos.void_window_hours`, default `24 jam`; lewat jendela waktu memerlukan grant `FINANCE`/`ADMIN_PUSAT`).
   - Dalam 1 transaksi ACID:
     1. `SELECT ... FROM orders WHERE id = ? FOR UPDATE`.
     2. Jika sudah ada baris di `pos_voids` (`UNIQUE(order_id)`) → kembalikan sukses idempoten (tidak mengembalikan stok 2×!).
     3. Insert `pos_voids`.
     4. Untuk setiap baris `order_lines`: buat `stock_moves` pembalikan (`reverses_id` menunjuk mutasi keluar awal) dan kembalikan `balances.good += qty` (mempertahankan rata-rata HPP asal sesuai aturan PRD 3.2).
     5. Buat `money_events` pembalikan (`reversal_id` menunjuk `money_events` penjualan asal, `delta = -total_due`).
     6. Update `orders.state = 'VOIDED'`, `orders.voided_at = now()`, insert `order_events` & `audit_events`.
2. **Cetak Ulang (`POST /api/v1/pos/orders/:orderId/reprint`):**
   - Mencatat 1 baris di `pos_receipt_reprints` (append-only) tanpa pernah mengubah stok, kas, atau shift.
   - Struk cetak ulang wajib memuat header **`*** SALINAN / CETAK ULANG ***`** (atau **`*** NOTA DIBATALKAN (VOID) ***`** bila status nota `VOIDED`) dan **tidak** mengirim sinyal buka laci kas (`ESC p`).

---

## 6. Kontrak REST API (`@ara/api` NestJS)

Seluruh endpoint berada di bawah `/api/v1/pos`, dilindungi `SessionAuthGuard` + `SanctionGuard` + `PartyScopeGuard`.

| Method & Path | Aktor / Izin | `Idempotency-Key` | Fungsi & Respons Utama |
| :--- | :--- | :---: | :--- |
| `GET /api/v1/pos/printer-profiles` | `role <= 4` (scope `party_id`) | Tidak | Ambil daftar profil printer & template struk milik `party_id`. |
| `PUT /api/v1/pos/printer-profiles/default` | Pemilik `party_id` / `BRANCH_SALES` / `BUSINESS_ADMIN` | Tidak | Simpan/ubah pengaturan kertas (`58mm`/`80mm`), mode QR, `qr_scale`, skala teks (`1x1`/`1x2`/`2x2`), header/footer struk, dan tuning BLE (`chunkSize`, `chunkDelay`). |
| `GET /api/v1/pos/shifts/active` | `role <= 4` | Tidak | Ambil shift `OPEN` aktif milik kasir + ringkasan kas real-time (`expected_cash`, omzet per metode, jumlah void). |
| `POST /api/v1/pos/shifts/open` | `role <= 4` (bebas sanksi `pos`) | **Ya** | Buka shift baru dengan `openingCash` & `deviceId`. Tolak `409` jika kasir masih punya shift `OPEN`. |
| `POST /api/v1/pos/shifts/:id/cash-moves` | Kasir pemilik shift `OPEN` | **Ya** | Catat petty cash `IN`/`OUT` dengan nominal `> 0` & alasan wajib. |
| `POST /api/v1/pos/shifts/:id/close` | Kasir pemilik shift / `FINANCE` | **Ya** | Tutup shift dengan `countedCash` + `closeNote` (wajib bila `variance !== 0`). Kembalikan data Z-Report. |
| `POST /api/v1/pos/offline-sync` | `role <= 4` | **Ya** | Sinkronisasi batch transaksi offline (`transactions[]` dengan `clientTxId`). Return per-item `{ clientTxId, outcome: 'SYNCED' \| 'DEDUPLICATED' \| 'CONFLICT' \| 'REJECTED', orderId?, exceptionId? }`. |
| `POST /api/v1/pos/orders/:orderId/void` | Pemilik `party_id` / `FINANCE` | **Ya** | Void nota ter-audit dengan `reason` wajib. ACID reversal stok + keuangan + idempoten. |
| `POST /api/v1/pos/orders/:orderId/reprint` | `role <= 4` (scope `party_id`) | Tidak | Catat jejak cetak ulang di `pos_receipt_reprints` (tanpa mutasi stok/kas) dan kembalikan snapshot nota. |

---

## 7. Spesifikasi UI/UX (Kepatuhan V11 Nadia V3)

Wajib mematuhi `design-procedure/design.md` (tema terang & gelap Nadia V3, warna hijau Sahara `#00664d`, font **Inter lokal**, ikon **Lucide**, breakpoint **`899px / 900px`**, fokus dialog & `Esc`, *reduced motion*, target sentuh minimal `44px`):

1. **Integrasi ke Halaman Kasir (`/pos` & `/sale`):**
   - Header kasir menampilkan 2 pill status ringkas: **Status Jaringan (`Online` / `Offline · N tertunda`)** dan **Status Shift (`SHF-001` / `Buka Shift`)**.
   - Jika `pos.shift_required = true` dan belum buka shift → banner halus dengan tombol 1-klik **Buka Shift** (modal modal awal laci).
   - Di halaman Struk (`/receipt/:id`): tersedia tombol primer **Cetak Thermal (BLE/Serial)** (jika terkonfigurasi) + tombol sekunder **Cetak Biasa / PDF**, plus tombol **Void Nota** (hanya tampil bagi aktor berizin).
2. **Pengaturan Printer & Pratinjau Struk (Sub-panel di Pengaturan / Kasir):**
   - Mengadopsi temuan UX bersih dari eksperimen: **1 kartu Koneksi Printer** dengan *pill switcher* jalur aktif (bukan menumpuk banyak kartu), **1 baris format kertas (`58mm`/`80mm`, `Raster`/`Native`/`Off`, `Partial`/`Full`/`Off`)**, dan **Pratinjau Kertas Thermal Asli** (hasil decode byte ESC/POS) lengkap dengan:
     - Ikon **Edit Langsung (`✎`)** di pratinjau kertas + ikon **Edit QR (`✎`)** di samping QR preview + kontrol **`A−` / `A+`** untuk mengubah ukuran teks ESC/POS nyata (`1×1` / `1×2` / `2×2`).
     - Indikator validasi lebar kertas (`0 overflow`) secara instan sebelum mencetak ke kertas fisik.

---

## 8. Keamanan, Anti-Fraud & Mitigasi Operasional

| Risiko | Dampak | Mitigasi Teknis & Operasional |
| :--- | :--- | :--- |
| **Transaksi offline tersinkron 2× (jaringan naik-turun)** | Stok terpotong ganda & omzet ganda | `UNIQUE(client_tx_id)` pada `pos_offline_sync_items` & `orders` + `request_keys` → replay selalu mengembalikan `DEDUPLICATED`. |
| **Stok habis di server saat kasir jualan offline** | Stok negatif (*overselling*) | Server memeriksa `balances.good - balances.held` dalam `FOR UPDATE`; jika kurang, transaksi ditahan di `pos_offline_sync_items (CONFLICT)` + `exceptions`, stok tetap `>= 0`. |
| **Kasir menghapus nota lunas untuk mengambil uang tunai** | Penggelapan kas laci | Tidak ada *hard delete*; pembatalan hanya lewat **Void Ter-audit** (`pos_voids`) ber-alasan wajib, tercatat di `audit_events`, terhitung di **Z-Report Shift** (`voidCount`, `cashVoided`), dan dibatasi jendela waktu. |
| **Kasir mencetak ulang nota untuk memicu laci kas terbuka** | Akses laci kas tanpa transaksi | Perintah `ESC p` (buka laci kas) hanya boleh di-encode pada transaksi Tunai pertama (`!isReprint`). |
| **SSRF lewat fitur cetak TCP 9100** | Probe layanan eksternal/cloud | Fitur TCP 9100 hanya diizinkan pada *local agent* dengan whitelist ketat loopback + RFC1918 + Tailscale `100.64.0.0/10`. |
| **Browser bawaan HP / WebView memblokir BLE diam-diam** | Kasir mengira tombol cetak rusak | Deteksi `User-Agent` & penangkapan `NotFoundError` instan (`< 500 ms`) menampilkan instruksi buka di Google Chrome + fallback langsung ke Print/PDF. |

---

## 9. Strategi Implementasi & Matriks Penerimaan (*Acceptance Criteria*)

### 9.1 Urutan Implementasi Bertahap
1. **Tahap 1 — Migrasi Database Blok `B17`:** Terapkan DDL MariaDB & model Prisma dari [ERD-POS-THERMAL-OFFLINE.md](./ERD-POS-THERMAL-OFFLINE.md), seed `policy_versions`, lalu jalankan `pnpm db:validate && pnpm db:generate`.
2. **Tahap 2 — Shared ESC/POS Engine:** Pindahkan engine pure TS (`escpos.ts`, `qr-matrix.ts`, `escpos-decoder.ts`, `receipt-builder.ts`) beserta unit test (0 overflow 58mm/80mm, skala `2×2`, sanitasi ASCII, QR raster/native).
3. **Tahap 3 — Backend API (`@ara/api/src/pos-ops/`):** Implementasi Shift, Petty Cash, Void ACID, Offline Batch Sync, Printer Profiles, & Reprints + integration test Jest pada MariaDB sintetis (termasuk uji konkurensi, stok konflik, RBAC, dan sanksi).
4. **Tahap 4 — Frontend V11 Nadia V3 (`@ara/web`):** Implementasi IndexedDB Offline Queue + Service Worker + UI Shift/Void/Printer Settings di `/pos` & `/receipt/:id`.
5. **Tahap 5 — Verifikasi Menyeluruh:** `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, Playwright E2E (desktop `1280×800`, `899px`/`900px`, HP `375×812`, kedua tema, *offline simulation*), ditambah 1 uji verifikasi fisik akhir di printer BLE nyata.

### 9.2 Matriks Penerimaan (*Acceptance Criteria*)
- [ ] Cetak ESC/POS `58mm` (32 kol) & `80mm` (48 kol) menghasilkan `0 overflow` pada seluruh kombinasi teks `1×1`/`1×2`/`2×2`, karakter tanda baca Indonesia, dan QR Raster/Native.
- [ ] Google Chrome Android berhasil mencetak struk ke printer BLE fisik (seperti `RPP02N`) tanpa aplikasi tambahan; browser bawaan HP/iOS menampilkan panduan jelas & menyediakan Fallback Print/PDF 1 klik.
- [ ] Transaksi Tunai saat koneksi putus tersimpan di `IndexedDB`, tetap bertahan setelah halaman di-refresh, tetap bisa dicetak ke printer BLE/USB, dan tersinkron tepat 1× (idempoten) saat online kembali.
- [ ] Konflik stok saat sinkronisasi offline tidak pernah menghasilkan stok negatif dan otomatis membentuk tiket di `exceptions`.
- [ ] Satu kasir maksimal punya 1 shift `OPEN`; tutup shift dengan selisih (`variance !== 0`) menolak simpan tanpa catatan dan menghasilkan Z-Report akurat.
- [ ] Void nota ditolak untuk peran tanpa izin (`403`) atau alasan `< 5` karakter (`400`), mengembalikan stok & membalik `money_events` tepat 1× secara idempoten, serta menandai struk cetak ulang dengan watermark `VOID` / `SALINAN`.
