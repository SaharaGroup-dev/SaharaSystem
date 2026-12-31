# Playground — Area Eksperimen & R&D Mandiri

> **Batas eksperimen.** Usulan di playground memerlukan keputusan terpisah dari pemilik sebelum integrasi. PRD dan ERD Final 3.2 tetap berlaku. Eksperimen di folder ini (QRIS maupun POS Thermal/Offline/Shift/Void) belum diaktifkan di aplikasi maupun database utama.

Folder `playground/` adalah **ruang eksperimen terisolasi** untuk merancang, menguji, dan memvalidasi konsep fitur baru sebelum diimplementasikan ke sistem utama **SaharaSystem**.

## Aturan Wajib Folder `playground/`

1. **Terisolasi Penuh (Zero Coupling):**
   - Seluruh kode uji coba di folder ini **tidak boleh terhubung** dengan sistem utama (`apps/api`, `apps/web`, `scripts/`, `package.json` root, `.agents/`, maupun database MariaDB SaharaSystem).
   - Tidak boleh mengimpor modul dari `apps/` atau menuliskan data simulasi ke layanan/database nyata.
2. **Siklus Hidup Eksperimen (Kode Dihapus → Menjadi PRD & ERD):**
   - Selama tahap eksplorasi, prototipe kode dijalankan secara mandiri di dalam folder ini sampai alur bisnis, batas teknis, dan risiko operasionalnya terbukti.
   - **Setelah eksperimen selesai**, seluruh kode prototipe **dihapus**, lalu hasil akhirnya dibukukan menjadi **PRD & ERD teknis siap implementasi** di dalam **1 subfolder khusus** sesuai nama topiknya.
3. **Memulai Eksperimen Baru:**
   - Untuk bereksperimen fitur baru lainnya, buat **1 subfolder baru** (misalnya `playground/<NAMA-FITUR>/`), lakukan eksplorasi terisolasi, dan setelah selesai bersihkan kodenya hingga tersisa PRD & ERD di subfolder tersebut untuk ditinjau pemilik sebelum integrasi.

---

## Eksperimen Aktif (Tahap Eksplorasi)

| Subfolder | Topik | Dokumen & Prototipe |
| :--- | :--- | :--- |
| [`HIERARKI-MITRA/`](./HIERARKI-MITRA/) | **Tampilan & Pengelolaan Hierarki Mitra (Cabang → Kepala Cabang → Leader → Agen + Independen)** — **ACC PRD, ERD & Design Layout (fleksibel / tidak dipatenkan saat integrasi ke sistem utama)**, mencakup V4 (2-Panel Desktop), V5 (Bagan Visual Desktop), Khusus HP (`390px`/`320px`), status ganda (termasuk NET-01), navigasi kembali, dan pindah jabatan 1-langkah + prototipe rujukan React 19/TS/Vite/Tailwind | [PRD-HIERARKI-MITRA.md](./HIERARKI-MITRA/PRD-HIERARKI-MITRA.md) · [ERD-HIERARKI-MITRA.md](./HIERARKI-MITRA/ERD-HIERARKI-MITRA.md) · [DESIGN-LAYOUT-HIERARKI-MITRA.md](./HIERARKI-MITRA/DESIGN-LAYOUT-HIERARKI-MITRA.md) · [app/](./HIERARKI-MITRA/app/) |

---

## Daftar Blueprint Eksperimen Selesai

| Subfolder | Topik | Dokumen Blueprint |
| :--- | :--- | :--- |
| [`QRIS/`](./QRIS/) | **Universal QRIS Statis → Dinamis (Nominal Otomatis)** — bebas semua bank/e-wallet Indonesia, validasi kompatibilitas 12 aturan, usulan integrasi ke SaharaSystem 3.2 (Blok `B16`: NestJS + Prisma 7 + MariaDB + React V11 Nadia V3) | [PRD-QRIS.md](./QRIS/PRD-QRIS.md) · [ERD-QRIS.md](./QRIS/ERD-QRIS.md) |
| [`POS-THERMAL-OFFLINE/`](./POS-THERMAL-OFFLINE/) | **POS Thermal ESC/POS (58mm/80mm) + Offline-First + Shift Kasir & Void Ter-audit (`T07`)** — zero-cost Web Bluetooth BLE (teruji fisik pada `RPP02N` `682 ms`), Web Serial, Fallback Print/PDF, antrean `IndexedDB` idempoten + konflik stok, buka/tutup shift & Z-Report, usulan integrasi Blok `B17` ke SaharaSystem 3.2 | [PRD-POS-THERMAL-OFFLINE.md](./POS-THERMAL-OFFLINE/PRD-POS-THERMAL-OFFLINE.md) · [ERD-POS-THERMAL-OFFLINE.md](./POS-THERMAL-OFFLINE/ERD-POS-THERMAL-OFFLINE.md) |
| [`CRYPTO-RECEIPT/`](./CRYPTO-RECEIPT/) | **Crypto-Receipt: Struk Thermal & Dokumen Anti-Edit Verifikasi Offline (`B18`)** — protokol biner `SHR1` + RFC 9285 Base45 (QR Alphanumeric, Fase 1 khusus Verifier Sahara tanpa Google Lens), ECDSA P-256 KMS/HSM + rantai sertifikat perangkat cabang offline 2-tingkat (kompresi P-256 33B), perlindungan ganda PNG (`QR + tEXt + LSB`), verifikasi 2-tingkat (offline SW + database sistem + `fraud_alerts`), teruji 12/12 unit & 3 putaran Audit PM (`PM-CR01`–`PM-CR10`) | [PRD-CRYPTO-RECEIPT.md](./CRYPTO-RECEIPT/PRD-CRYPTO-RECEIPT.md) · [ERD-CRYPTO-RECEIPT.md](./CRYPTO-RECEIPT/ERD-CRYPTO-RECEIPT.md) · [AUDIT-PM.md](./CRYPTO-RECEIPT/AUDIT-PM.md) |
