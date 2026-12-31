# Riset Referensi & Eksplorasi UI — Tampilan Hierarki Cabang, Kepala Cabang, Leader & Agen

> **Batas eksperimen.** Ini adalah eksperimen eksplorasi di folder `playground/`. Belum ada perubahan pada aplikasi utama (`apps/web`, `apps/api`), database, maupun keputusan produk. PRD & ERD Final 3.2 serta V11 Nadia V3 tetap berlaku hingga pemilik menetapkan keputusan.

> **Status:** Tahap Eksplorasi (Riset Referensi + Prototipe Interaktif Mandiri)  
> **Tanggal:** 30 Desember 2026  
> **Fokus Pemilik:** Melihat **seluruh mitra** sekaligus bisa menelusuri bertahap mulai dari **daftar seluruh cabang → Kepala Cabang cabang tersebut → Leader di bawah Kepala Cabang → Agen di bawah Leader** (serta memisahkan **Agen Independen** di bawah Pusat secara jelas).  
> **Prototipe Interaktif:** [`prototype/index.html`](./prototype/index.html) (100% mandiri, tanpa koneksi ke `apps/` atau DB)

---

## 1. Diagnosis: Mengapa Tampilan Saat Ini Sulit Dibaca?

Berdasarkan pemeriksaan langsung pada `apps/web/src/directory.tsx`, `apps/web/src/people.tsx`, `apps/web/src/navigation.ts`, serta tangkapan layar aktual desktop (`1366 px`) dan HP (`390 px`), ditemukan **6 akar masalah keterbacaan**:

| No | Masalah Keterbacaan di UI Saat Ini | Dampak ke Pengguna (Admin Pusat / Kepala Cabang) |
| :-: | :--- | :--- |
| **1** | **Daftar datar (*flat list*) tanpa pembeda jenjang.** Di `Semua Mitra`, baris Kepala Cabang, Leader, Agen Terafiliasi, dan Agen Independen tampil seragam — avatar bulat warna sama, indentasi sama, teks peran kecil abu-abu (`Kepala Cabang · Solo`). | Mata harus membaca satu per satu kata per baris; tidak bisa memindai (*scan*) dalam 1 detik siapa pemimpin cabang, siapa leader, dan siapa agen. |
| **2** | **Hubungan "siapa di bawah siapa" tersembunyi.** Tombol `Hierarki` terkubur di dalam `<details>Filter</details>`. Saat diklik pun hanya mengganti teks kecil menjadi `Di bawah Amelia Rani`, bukan mengelompokkan atau menyusun pohon. | Sulit menjawab pertanyaan paling dasar: *"Siapa saja agen di bawah Leader Amelia Rani di Solo?"* atau *"Leader mana yang belum punya agen?"* |
| **3** | **Ruang kosong lebar di desktop (*horizontal eye ping-pong*).** Pada layar `1366 px`, nama berada di sisi kiri, ada ruang kosong ±700 px di tengah, lalu badge `Aktif >` jauh di tepi kanan. | Informasi penting (kontak/HP, atasan, jumlah anggota, transaksi terakhir) justru tidak tampil walau layar sangat lebar. |
| **4** | **Pecahan 5 pintu setara (`Semua Mitra`, `Cabang`, `Kepala Cabang`, `Leader`, `Agen`) yang isinya repetitif.** Selain itu di `Detail Cabang → Tim`, dua banner hijau besar bertumpuk di atas, mendorong daftar tim keluar layar, dan daftar timnya pun tetap datar (tidak dikelompokkan per Leader). | Pengguna harus berpindah halaman berkali-kali hanya untuk memahami struktur 1 cabang; di HP bahkan lebih membingungkan karena jumlah pintu berbeda dengan desktop. |
| **5** | **`Agen Independen` tercampur tanpa pemisahan visual.** Di SaharaSystem 3.2, `Agen Independen` berada langsung di bawah Pusat (tanpa Cabang/Leader), berbeda secara hak beli & stok dari `Agen Terafiliasi`. Di daftar saat ini keduanya bercampur dan hanya beda kata kecil `Pusat` vs `Solo`. | Berisiko salah paham antara agen binaan cabang dan agen langsung pusat. |
| **6** | **Filter aktif tersembunyi & kotak centang massal selalu muncul.** Filter peran/status disembunyikan di balik tombol `Filter`, padahal state-nya bertahan antar muat ulang (temuan Audit PM Menu). Kotak centang kiri selalu menyita ruang meski admin hanya ingin membaca data. | Admin mengira data kosong padahal masih terfilter; layar HP terasa sempit oleh checkbox yang jarang dipakai. |

---

## 2. Referensi Sistem Nyata yang Mirip dengan SaharaSystem

SaharaSystem memiliki karakteristik bisnis yang khas (**PRD Final 3.2**):
- **Distribusi multi-tingkat non-MLM:** `Pusat → Cabang (Kepala Cabang) → Leader → Agen Terafiliasi`, ditambah jalur paralel `Pusat → Agen Independen`.
- **Aktivitas jaringan tidak menghasilkan komisi/payout uang** — fokus pemantauan adalah **struktur penempatan, stok/restok, pemenuhan pesanan cabang, pembinaan agen baru, dan status akun**.
- **Aturan akses ketat per peran:** Admin Pusat melihat semua cabang & nominal; Kepala Cabang melihat tim cabangnya; Leader hanya melihat agen langsungnya **tanpa nominal transaksi maupun nomor HP** sesuai aturan privasi/domain.

Berikut **6 kelompok sistem nyata** dengan struktur sangat mirip dan pola UI terbaik yang relevan untuk kita adopsi:

### A. SimpliDOTS & Advotics (*Distribution Management System* — FMCG Indonesia)
- **Kemiripan model:** `Principal (Pusat) → Distributor / Cabang → Supervisor (Leader) → Salesman / Agen`.
- **Pola UI unggulan:**
  - **Filter lingkup wilayah (*Scope / Territory Selector*)** selalu terlihat di bagian atas — memilih 1 cabang langsung memfokuskan seluruh daftar & ringkasan ke cabang tersebut.
  - **Ringkasan teragregasi (*Roll-up KPI*)** pada level Cabang dan Supervisor/Leader (jumlah tim aktif, total pesanan/distribusi, status pemenuhan) ditampilkan sejajar dalam kolom angka yang rata kanan (*tabular-nums*), bukan disembunyikan di halaman detail terpisah.

### B. Evermos & SR12 / OrderOnline (*Reseller & Agency Network* — Herbal/Skincare Indonesia)
- **Kemiripan model:** Brand herbal/perawatan kulit dengan jaringan `Pusat → Stokis/Cabang → Koordinator/Leader → Agen/Reseller` + jalur agen langsung.
- **Pola UI unggulan:**
  - **Kode warna lencana jenjang (*Role Tier Badges*)** yang kontras dan konsisten di seluruh aplikasi sehingga Kepala Cabang, Leader, Agen Terafiliasi, dan Agen Independen langsung terbaca dalam sekejap.
  - **Penanda kesehatan jaringan (*Actionable Status Chips*):** menyorot otomatis `Baru bergabung` (perlu pendampingan/paket perkenalan), `Dikelola Pusat` (cabang tanpa Kepala Cabang aktif), dan `Ditangguhkan` agar admin segera tahu mana yang butuh perhatian.

### C. Salesforce Account Hierarchy & ERPNext Territory Tree (*Enterprise B2B Hierarchy*)
- **Kemiripan model:** Entitas induk memiliki anak cabang, sub-tim, dan anggota hingga 3–4 level kedalaman dengan data transaksi di setiap simpul.
- **Pola UI unggulan:**
  - **Tree Table (*Tabel Pohon Bertingkat*):** Menggabungkan kekuatan **pohon hierarki** (kolom pertama dengan tombol lipat/buka `▸/▾` dan garis penghubung vertikal halus) + **tabel data berkolom** (kolom Peran, Pemantau, Jumlah Tim, Transaksi, Status).
  - **Tombol `Buka Semua` / `Lipat Semua`** dan **pencarian pintar (*Auto-Expand Match*)**: saat mengetik `"Dimas"`, cabang dan leader induknya otomatis terbuka dan baris yang cocok langsung disorot.

### D. Rippling, BambooHR & Mekari Talenta (*Modern Org Directory & Org Chart*)
- **Kemiripan model:** Direktori ratusan orang yang terikat garis pelaporan atasan-bawahan (*manager → team lead → member*) dengan kebutuhan melihat daftar sekaligus struktur.
- **Pola UI unggulan:**
  - **Dual-Mode Switcher** di 1 halaman (bukan 5 menu terpisah): pengguna bebas beralih antara **Tabel/Direktori**, **Pohon/Struktur**, dan **Bagan Visual** dengan filter yang tetap terbawa.
  - **Laci Profil Samping (*Inspector Slide-Over Drawer*):** Klik nama siapa saja di pohon atau tabel membuka panel detail di sisi kanan *tanpa meninggalkan halaman dan tanpa kehilangan posisi gulir pohon*! Di dalam laci langsung ada jejak silsilah (*lineage breadcrumb*: `Pusat › Solo › Amelia Rani › Dimas Putra`), ringkasan transaksi, daftar bawahan langsung, dan tombol aksi.

### E. Shopify Plus B2B (*Companies & Locations*)
- **Kemiripan model:** Memisahkan konsep **Unit/Cabang (*Location*)** dengan **Orang/Peran (*Contacts*)**, namun tetap menghubungkan keduanya secara langsung.
- **Pola UI unggulan:**
  - Di dalam tampilan cabang, penanggung jawab utama (*Kepala Cabang*) tampil menonjol sebagai **kartu kepala unit** (bukan tercampur rata dengan daftar agen biasa), lengkap dengan jumlah Leader & Agen dan status pengelolaan.

### F. Portal Keagenan Properti/Asuransi (Ray White / Brighton / Prudential Agency) + macOS Finder *Miller Columns*
- **Kemiripan model:** Hirarki tetap 3–4 tingkat (`Cabang → Kepala Cabang → Leader → Agen`) yang sering diakses admin di desktop sekaligus manajer/leader lewat HP di lapangan.
- **Pola UI unggulan:**
  - **Desktop — Penjelajah 3 Kolom (*Miller Columns*):** Kolom 1 = daftar Cabang (+ kelompok Agen Independen), Kolom 2 = Kepala Cabang & daftar Leader di cabang terpilih, Kolom 3 = daftar Agen di bawah Leader terpilih. Tidak ada indentasi yang kepanjangan, hubungan 3 tingkat terlihat paralel dalam 1 layar!
  - **HP (`390 px`) — *Drill-Down* Ber-Breadcrumb + Kartu Per Jenjang:** Satu tingkat per layar dengan jejak klik di atas (`Semua Cabang › Solo › Amelia Rani`), chip peran di atas daftar, dan kartu ringkas dengan maksimal 3 informasi utama (Nama + Lencana Peran, Cabang/Atasan, Metrik/Status).

---

## 3. Perbandingan 4 Pola Tampilan di Prototipe Playground

Semua 4 pola berikut sudah dibangun dalam prototipe interaktif [`prototype/index.html`](./prototype/index.html) dengan data sintetis SaharaSystem (6 Cabang, 6 Kepala Cabang — termasuk 1 cabang *"Dalam pengelolaan pusat"*, 12 Leader, 30 Agen Terafiliasi, dan 3 Agen Independen; total 51 mitra) serta palet asli **V11 Nadia V3** (Tema Terang & Gelap + Mode Desktop & HP 390 px):

| Pola Tampilan | Referensi Utama | Kekuatan Utama | Keterbatasan | Cocok Untuk Tugas Apa? |
| :--- | :--- | :--- | :--- | :--- |
| **1. Pohon Tabel (*Tree Table*) + Laci Profil** *(Rekomendasi Utama)* | Salesforce Hierarchy, ERPNext Tree, SimpliDOTS | Dalam 1 layar terlihat seluruh struktur `Cabang → Kepala Cabang → Leader → Agen` + kolom angka (Tim, Transaksi, Status) sejajar rapi. Grup `Agen Independen (Pusat)` terpisah tegas di bawah cabang. | Di layar HP `390 px` perlu berubah otomatis menjadi kartu akordeon bertingkat agar tidak ada gulir horizontal. | Membaca gambaran besar sekaligus detail seluruh cabang & jaringan dalam satu layar. |
| **2. Penjelajah 3 Kolom (*Miller Columns*)** | macOS Finder, Shopify Locations, Agency Portal | Hubungan `Cabang → Leader → Agen` paling cepat dipahami secara visual (kiri ke kanan). Sangat intuitif untuk mengecek anggota tiap Leader atau memindahkan agen antar-Leader. | Butuh ruang horizontal desktop (`≥1024 px`). Di HP otomatis berubah menjadi **Drill-Down 1 tingkat** dengan breadcrumb `Semua Cabang › Solo › Amelia Rani`. | Menelusuri cabang satu per satu, mengecek keseimbangan beban Leader, dan audit penempatan. |
| **3. Direktori Tabel Berkolom (*Scannable Table*)** | Rippling Directory, Mekari Talenta, Evermos | Mengganti daftar polos saat ini dengan kolom tegas (Mitra & Kontak, Jenjang Peran, Cabang & Pemantau, Tim/Transaksi, Status). Chip filter peran & cabang selalu terlihat; aksi massal hanya muncul saat mode pilih aktif. | Tidak memperlihatkan garis pohon secara langsung, tapi kolom **Cabang & Pemantau** (mis. `Solo · di bawah Amelia Rani`) tetap memberi konteks penuh. | Mencari orang tertentu lintas cabang, menyaring semua Leader/Agen, ekspor, atau aksi massal (aktifkan/tangguhkan). |
| **4. Bagan Visual (*Visual Org Tree*)** | BambooHR, Rippling Org Chart, Mekari Talenta | Paling mudah dipahami orang non-teknis saat rapat/presentasi: melihat bagan kotak `Pusat → Cabang & Kepala Cabang → Leader → Agen` secara grafis per cabang. | Terlalu lebar jika membuka semua 6 cabang sekaligus; paling efektif dengan pemilih cabang fokus di atas. | Presentasi struktur cabang, orientasi admin baru, atau melihat cabang kosong/dikelola pusat. |

---

## 4. Rekomendasi Arsitektur Tampilan (Hibrida Terbaik untuk SaharaSystem)

Alih-alih memecah navigasi menjadi 5 layar daftar yang identik (`Semua Mitra`, `Cabang`, `Kepala Cabang`, `Leader`, `Agen`), hasil riset dan uji prototipe menyarankan **1 ruang kerja terpadu "Jaringan & Mitra"** (selaras dengan usulan Audit PM Menu: 3 tujuan saja — **Jaringan/Mitra**, **Cabang**, **Pengajuan** — atau **2 mode utama di dalam Mitra**):

1. **Tampilan Default di Desktop: `Pohon Tabel` atau `3 Kolom` (dengan pengalih cepat ke `Direktori Tabel` & `Bagan Visual`).**
   - Setiap jenjang memakai **lencana warna semantik** yang tetap serasi dengan V11 Nadia V3:
     - **Kepala Cabang** — hijau emerald pekat (penanggung jawab unit cabang)
     - **Leader** — biru teal/slate (koordinator tim di cabang)
     - **Agen Terafiliasi** — hijau lembut/netral (anggota binaan Leader)
     - **Agen Independen** — kuning amber lembut (langsung di bawah Pusat, tanpa cabang)
   - **Agen Independen** ditempatkan di grup terpisah **"Agen Independen · Langsung di bawah Pusat"** agar tidak pernah rancu dengan cabang.
   - **Cabang dengan Kepala Cabang nonaktif** langsung menampilkan penanda peringatan **"Dikelola Pusat"** di baris cabang (bukan baru ketahuan setelah diklik).
2. **Filter Selalu Terlihat di Permukaan (Bukan di Dalam `<details>`):**
   - Baris filter chip peran (`Semua`, `Kepala Cabang`, `Leader`, `Agen Terafiliasi`, `Agen Independen`), pemilih `Cabang`, dan filter cepat status (`Aktif`, `Baru bergabung`, `Ditangguhkan`).
   - Setiap filter aktif tampil sebagai **chip dengan tombol `×`** dan tombol **"Reset filter"** saat hasil pencarian 0 (menutup celah temuan Audit PM Menu).
3. **Laci Profil Samping (*Inspector Drawer*) untuk Klik Cepat:**
   - Klik baris Cabang atau Mitra membuka panel kanan berisi **jejak hierarki** (`Pusat › Solo › Amelia Rani › Dimas Putra`), ringkasan performa, anggota langsung, dan tombol **Buka halaman penuh** / **Kelola akun** / **Tentukan pemantau** — tanpa memaksa pindah halaman setiap kali mengecek 1 orang.
4. **Kepatuhan Penuh PRD 3.2 untuk Peran Non-Admin:**
   - **Kepala Cabang:** Langsung terkunci pada cabangnya sendiri (tidak perlu kolom pilih cabang), melihat dirinya + para Leader + Agen Terafiliasi di bawah tiap Leader.
   - **Leader:** Hanya melihat **Agen Terafiliasi langsung di bawahnya**, tanpa kolom nominal uang dan tanpa nomor HP sesuai aturan batas privasi & visibilitas domain saat ini.
5. **Adaptasi Responsif HP (`390 px`) & Mode HP:**
   - Mode **Pohon Tabel** berubah menjadi **Kartu Cabang Akordeon** (bisa langsung di-tap untuk buka Leader & Agen tanpa gulir horizontal).
   - Mode **3 Kolom** berubah menjadi **Drill-Down 1 Layar** dengan jejak breadcrumb (`Semua Cabang › Solo › Amelia Rani`).
   - Laci profil di kanan otomatis menjadi **Panel Bawah (*Bottom Sheet*)** di layar sempit.

---

## 5. Cara Mencoba Prototipe & Pertanyaan Keputusan Pemilik

Buka berkas [`prototype/index.html`](./prototype/index.html) langsung di browser (atau melalui server statis lokal) lalu uji:
1. Bandingkan keempat tombol pola di kanan atas toolbar: **Pohon Tabel**, **3 Kolom**, **Direktori Tabel**, dan **Bagan Visual**.
2. Coba ketik nama di kotak pencarian (misalnya `"Dimas"` atau `"Indri"` atau `"Malang"`) untuk melihat fitur *auto-expand* dan sorotan hasil.
3. Klik salah satu cabang (mis. **Solo** atau **Malang**) atau salah satu mitra untuk membuka **Laci Profil Samping**.
4. Uji pengalih **Peran Simulasi** (`Admin Pusat`, `Kepala Cabang`, `Leader`), **Tema Gelap/Terang**, dan **Pratinjau HP 390 px**.

**Pertanyaan untuk keputusan pemilik sebelum berlanjut ke PRD/ERD integrasi:**
1. Dari 4 pola tampilan tersebut, mana yang paling nyaman dijadikan **tampilan bawaan (*default*)** untuk Admin Pusat: **Pohon Tabel** (semua cabang + angka terlihat sekaligus) atau **3 Kolom Explorer** (fokus `Cabang → Leader → Agen` berdampingan)?
2. Apakah **Bagan Visual** perlu dipertahankan sebagai tab opsional, atau cukup 2–3 mode (`Pohon Tabel` / `3 Kolom` + `Direktori Tabel`) agar kode dan navigasi tetap ramping?
3. Apakah **Laci Profil Samping** disetujui sebagai pratinjau cepat sebelum masuk halaman penuh `Detail Cabang` / `Profil Mitra`?
