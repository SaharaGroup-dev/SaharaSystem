# PRD Teknis — Tampilan & Pengelolaan Hierarki Mitra (Cabang, Kepala Cabang, Leader & Agen)

> **Batas eksperimen & status desain.** Dokumen ini telah **di-ACC pemilik sebagai acuan PRD, ERD, dan arah Design Layout** dari eksplorasi `playground/HIERARKI-MITRA/`. **Desain visual dan tata letak sengaja TIDAK dipatenkan** — harus disesuaikan kembali saat implementasi ke sistem utama SaharaSystem (menyesuaikan navigasi induk D24, sidebar utama desktop, skala jumlah cabang, dan komponen V11 Nadia V3). PRD & ERD Final 3.2 tetap menjadi rujukan otoritas bisnis, hak akses, dan integritas data.

> **Target Sistem Utama:** SaharaSystem (`ara-innovation`, PRD & ERD Final 3.2, V11 Nadia V3, D24/D25)  
> **Dokumen Pendamping:** [ERD-HIERARKI-MITRA.md](./ERD-HIERARKI-MITRA.md) · [DESIGN-LAYOUT-HIERARKI-MITRA.md](./DESIGN-LAYOUT-HIERARKI-MITRA.md)  
> **Rujukan Prototipe & Riset:** [app/](./app/) · [RISET-PASCA-D23.md](./RISET-PASCA-D23.md) · [RISET-REFERENSI.md](./RISET-REFERENSI.md)  
> **Tanggal ACC:** 31 Desember 2026  
> **Stack Target:** Backend `@ara/api` (NestJS 11 + Prisma 7 + MariaDB), Frontend `@ara/web` (React 19 + TypeScript 5.9 + Vite 8 + Tailwind CSS 4)

---

## 1. Masalah & Tujuan Produk

### 1.1 Masalah yang Dipecahkan
Pada tampilan direktori mitra sebelum eksplorasi ini, melihat struktur jaringan secara utuh (**Cabang apa saja → siapa Kepala Cabangnya → siapa saja Leader di bawahnya → siapa saja Agen di bawah tiap Leader → serta Agen Independen langsung Pusat**) terasa berat dibaca karena:
1. Hubungan struktural tertimbun di dalam daftar datar atau teks padat sehingga pengguna sulit memindai struktur dalam sekali lihat.
2. Di layar HP, kombinasi terlalu banyak tab, chip, kartu bertumpuk, dan angka transaksi membuat pengguna bingung menentukan fokus baca pertama.
3. Elemen **Leader** yang hanya tampil sebagai judul teks polos membuat pengguna mengira data Leader tidak bisa dibuka (tertangkap langsung pada uji pengguna).
4. Ketika pengguna menyelam ke satu cabang atau membuka profil berantai (Agen → Leader → Kepala Cabang → Cabang), jalur kembali tidak cukup jelas.
5. Status ganda mitra (*multi-status*, termasuk kasus promosi **NET-01 Dua Sudut Pandang**) tidak muncul bersamaan.
6. Mekanisme perubahan jabatan dan penempatan pemantau tersebar dan berbelit.

### 1.2 Tujuan Utama
1. **Keterbacaan Instan 3 Tingkat + Jalur Independen:** Pengguna langsung memahami peta `Cabang → Kepala Cabang → Leader → Agen Terafiliasi` serta memisahkan `Agen Independen` (langsung Pusat) secara bersih di Desktop maupun HP.
2. **Progresif & Tidak Ramai (*Progressive Disclosure*):** Permukaan pohon/daftar hanya memuat identitas struktural dan penanda status penting; detail operasional (nomor HP, nominal transaksi, pesanan, riwayat, dan aksi ubah jabatan) dibuka rapi di Laci Profil saat kartu diklik.
3. **Kepatuhan Mutlak pada PRD Final 3.2:** Menjaga isolasi hak akses per peran, non-MLM (tanpa komisi pencairan/referral poin), aturan dua sudut pandang **NET-01**, pemisahan status **ID-01 #5** & **NET-02**, serta pengelolaan sementara cabang oleh Pusat.
4. **Mutasi Penempatan Ringkas & Aman:** Memungkinkan Admin Pusat memindahkan penempatan atau mengubah jabatan dalam 1 langkah fokus lengkap dengan pratinjau dampak sebelum simpan, alasan audit, dan jaminan **nol agen yatim**.

### 1.3 Batasan Ruang Lingkup (*Scope & Non-Goals*)

| Kategori | Cakupan |
| :--- | :--- |
| **In-Scope** | Tampilan hierarki jaringan (`V4 · 2-Panel` & `V5 · Bagan Visual` pada Desktop, tampilan khusus pada HP), daftar `Seluruh Mitra` berpemisah cabang, pencarian berjejak hierarki, tampilan status ganda (*multi-status* & NET-01), Laci Profil ber-riwayat kembali (`← Kembali`), dan alur 1-langkah `Ubah Jabatan / Pindah` khusus Admin Pusat. |
| **Fleksibel saat Integrasi** | Detail tata letak visual, lebar/perilaku sidebar (auto-collapse sidebar utama vs dropdown bila cabang bertambah banyak), penempatan pintu masuk dari menu D24, serta penyesuaian komponen V11 Nadia V3. |
| **Out-of-Scope** | Skema komisi/bonus jaringan, pohon multi-level lebih dari 3 tingkat operasional, reset sandi langsung oleh Admin, serta penggabungan akun pelanggan/supplier ke pohon distribusi mitra. |

---

## 2. Aturan Bisnis & Matriks Hak Akses (PRD Final 3.2)

### 2.1 Struktur Operasional & Jalur Independen
1. **Pohon Operasional Maksimal 3 Tingkat:**
   - **Tingkat 1:** `Cabang` dipimpin tepat satu `Kepala Cabang` (`KC`) aktif, atau berstatus `Dikelola Pusat` sementara bila KC nonaktif/berhenti.
   - **Tingkat 2:** `Leader` berada di bawah `Kepala Cabang` cabangnya.
   - **Tingkat 3:** `Agen Terafiliasi` berada di bawah satu `Leader` pemantau di cabang yang sama.
2. **Agen Independen Dipisah Tegas:**
   - `Agen Independen` berada langsung di bawah `Kantor Pusat`, tidak memiliki cabang maupun Leader, tidak muncul di dalam cabang mana pun, dan tidak dapat mengundang calon mitra sebelum berafiliasi.
3. **Hitungan Unik (*Single Counting*):**
   - Setiap akun dihitung **tepat satu kali** pada total jaringan (tidak ada simpul ganda pada pohon utama).

### 2.2 Aturan Dua Sudut Pandang (PRD §6 NET-01)
- Jika **Leader B** pernah mengundang **A**, lalu **A** merekrut anggota aktif pertamanya sehingga **A** otomatis naik menjadi **Leader A**:
  1. Pada **pohon operasional cabang**, **Leader A** sejajar dengan **Leader B** di bawah Kepala Cabang (tidak bersarang sebagai bawahan di bawah B).
  2. **Status ganda jaringan** tetap ditampilkan sebagai informasi profil & penanda ringkas pada Leader A (mis. `Binaan [Nama B]`) agar Admin Pusat dan Kepala Cabang mengetahui hubungan pengundang asalnya.
  3. Pada sudut pandang **Leader B**, **Leader A tetap muncul** dalam daftar binaan langsung Leader B dengan penanda eksplisit **`Sudah jadi Leader`** — Leader B hanya melihat aktivitas non-moneter pribadi A (**tanpa nominal Rupiah, tanpa nomor HP, dan dilarang melihat agen-agen yang dibina oleh A**).

### 2.3 Matriks Hak Akses per Peran (*RBAC Server-Enforced*)

| Peran | Cakupan Data | Nominal Transaksi (`Rp`) | Nomor HP | Aksi `Ubah Jabatan / Pindah` & `Kelola Sementara Pusat` |
| :--- | :--- | :---: | :---: | :---: |
| **Admin Pusat** (`P`, izin berwenang) | Seluruh cabang, seluruh mitra, dan `Agen Independen` | Ya | Ya | **Ya** (wajib alasan audit & verifikasi versi objek) |
| **Kepala Cabang** (`K`) | Hanya cabang yang dipimpinnya (tidak melihat cabang lain maupun `Agen Independen`) | Ya (nilai tim cabangnya) | Ya (dalam cabangnya) | **Tidak** (hanya baca, pantau, dan penawaran paket sesuai PRD) |
| **Leader** (`L`) | Hanya binaan langsungnya (`placements.supervisor_id = L` **dan** `invitations.mentor_id = L` yang sudah naik jadi Leader) | **Tidak** (0 nominal) | **Tidak** (disembunyikan) | **Tidak** (juga dilarang melihat sub-agen milik binaan yang sudah jadi Leader) |
| **Agen / Supplier / Pelanggan** | Tidak memiliki akses halaman direktori jaringan ini (`403 FORBIDDEN`) | — | — | **Tidak** |

> **Penegakan Mutlak Server:** Seluruh penyaringan lingkup, penghilangan kolom sensitif (`phone`, `sales`), dan pemeriksaan hak saat membuka detail, URL langsung, pencarian, serta mutasi **wajib dievaluasi ulang di backend** berdasarkan sesi terkini (PRD §4 Batas Mutlak & §5 ID-01 #3).

---

## 3. Spesifikasi Fungsional

### 3.1 Keterbacaan & Interaksi Semua Tingkat
1. **Setiap entitas yang memiliki detail wajib tampak dapat diklik:**
   - **Kepala Cabang**, **Leader**, dan **Agen** sama-sama berupa kartu/baris interaktif dengan indikator klik jelas (mis. label `Profil ›` atau chevron). Khusus **Leader**, dilarang merendernya sebagai teks judul biasa tanpa wadah kartu.
2. **Pemilih Cabang Bersih (Tanpa Daftar Leader di Navigasi Pemilih):**
   - Navigasi pemilih cabang (panel kiri V4, dropdown V5, maupun dropdown HP) hanya berisi `Seluruh Mitra`, daftar `Cabang`, dan `Agen Independen` — tidak menampilkan anak-anak Leader di dalam daftar pemilih agar tetap ringkas.
3. **Mode Daftar / Tabel `Seluruh Mitra` Berpemisah Antar Cabang:**
   - Ketika melihat `Seluruh Mitra` dalam bentuk daftar/tabel, data **wajib dikelompokkan per cabang** (diikuti blok `Agen Independen · Pusat` di bagian akhir) dengan **pemisah visual blok yang tegas** (jarak antar blok + tajuk cabang + nama Kepala Cabang + jumlah mitra).
4. **Kartu Cabang pada Peta `Semua Cabang` (V5):**
   - Seluruh area kartu cabang dan kartu `Agen Independen` langsung dapat diklik untuk membuka bagan/daftar di dalamnya (tidak bergantung pada tombol kecil di pojok kartu).

### 3.2 Status Ganda (*Multi-Status Display*)
Sistem **dilarang** memakai logika tunggal `if / else if` yang hanya menampilkan satu label status. Semua status aktif yang relevan harus muncul berdampingan (sumber data terpisah sesuai PRD §5 ID-01 #5 & §6 NET-01/NET-02):
- **Status Akun Normal:** Status `Aktif` normal tanpa pengecualian **tidak perlu diulang** sebagai pil hijau di setiap baris pohon (cukup tampil di profil/tabel kolom status) agar layar tetap tenang.
- **Status Pengecualian & Ganda (tampil bersamaan bila aktif):**
  1. `Ditangguhkan` atau `Arsip` (dari `accounts.state`)
  2. `Baru` (agen dalam masa baru: `< 7 hari` sejak aktivasi dan belum ada pembayaran restok terverifikasi pertama — PRD §6 NET-02)
  3. `Belum sandi` (akun aktif namun `accounts.password_set_at IS NULL` — PRD §5 ID-01 #5)
  4. Penanda sanksi aktif bila ada pembatasan (`sanctions` aktif — PRD §5 ID-03)
  5. Status ganda jaringan NET-01: `Binaan [Nama Pengundang]` (untuk Admin/KC pada Leader hasil undangan Leader lain) atau `Sudah jadi Leader` (untuk sudut pandang Leader pengundangnya)
  6. Penanda unit cabang: `Dikelola Pusat` (ketika `branch_terms` aktif bermode pengelolaan sementara Pusat).

### 3.3 Navigasi Kembali yang Terprediksi (*Predictable Back*)
Untuk memastikan pengguna tidak pernah tersesat setelah menyelam dalam:
1. **Level Halaman (V5 & HP):** Setiap kali pengguna berada di dalam satu cabang atau `Agen Independen`, wajib tersedia tombol kembali eksplisit **`← Semua Cabang`** (target sentuh minimal `44×44 px` di HP) selain pemilih dropdown.
2. **Level Laci Profil (*Inspector History Stack*):** Setiap loncatan antar profil di dalam laci (mis. `Dimas Putra → Amelia Rani → Nina Marlina → Cabang Solo`) dicatat dalam tumpukan riwayat sesi laci dan menampilkan tombol **`← Kembali ke [Nama Sebelumnya]`** di kiri atas laci, berdampingan dengan tombol `Tutup` (dan tombol `Esc`) di kanan atas yang langsung menutup laci tanpa menghilangkan posisi scroll halaman belakang.

### 3.4 Mekanisme `Ubah Jabatan / Pindah` (1 Langkah Fokus, Khusus Admin Pusat)
Dari Laci Profil anggota/cabang, tombol **`Ubah Jabatan / Pindah`** mengganti isi laci menjadi layar fokus 1 langkah (tanpa harus menggulir mencari formulir tersembunyi). Sebelum menekan **`Simpan Perubahan`**, sistem wajib menampilkan **Pratinjau Dampak Perubahan** (jumlah tim asal dan tujuan atau pihak penerima pengalihan).

| Peran Saat Ini | Aksi yang Didukung | Aturan Bisnis & Integritas Wajib |
| :--- | :--- | :--- |
| **Agen Terafiliasi** | 1) Pindah ke Leader lain (cabang sama atau lintas cabang)<br>2) Jadikan `Agen Independen` (Pusat) | Tampilkan perubahan jumlah agen pada Leader lama dan baru (`X → X-1`, `Y → Y+1`). Bila lintas cabang, izin lama putus dan histori transaksi tetap di cabang asal (PRD U07). Evaluasi ulang apakah Leader asal masih punya binaan aktif (PRD U06). |
| **Agen Independen** | Afiliasikan ke Cabang & Leader | Pilih cabang dan Leader aktif; harga serta hak baru berlaku untuk transaksi baru saja (PRD §6 NET-01). |
| **Leader** | 1) Angkat jadi `Kepala Cabang` cabangnya<br>2) Pindahkan ke Cabang lain | **Aturan Anti-Agen-Yatim (Wajib):** Saat Leader diangkat jadi KC, seluruh agen terafiliasi miliknya **wajib dialihkan otomatis atau eksplisit** ke Leader aktif lain di cabang tersebut, atau ke mantan KC bila mantan KC bertukar peran menjadi Leader, sehingga **tidak pernah ada agen yang menunjuk ke KC dan hilang dari pohon**. Saat Leader pindah cabang, sediakan ketetapan nasib setiap agen (`move_choices`). |
| **Kepala Cabang** | 1) Alihkan sementara ke `Dikelola Pusat` / kembalikan aktif<br>2) Tunjuk Leader pengganti menjadi KC | Rekening, barang, stok, dan dokumen lama tetap pada pemiliknya; akses KC dinonaktifkan selama dalam pengelolaan Pusat (PRD §6 NET-01). Penunjukan pengganti menerapkan aturan anti-agen-yatim yang sama. |

> **Catatan Implementasi Sistem Utama (Audit vs Undo):** Di prototipe playground digunakan tombol *Urungkan (Undo)* instan untuk kemudahan simulasi. Pada sistem produksi SaharaSystem 3.2, setiap mutasi penempatan/jabatan **wajib menyertakan kolom `Alasan` (audit trail)**, `Idempotency-Key`, dan `version` (*optimistic locking*), serta tidak menghapus catatan historis (memakai penutupan periode `ends_at` + baris periode baru pada `role_periods`, `placements`, `branch_terms`, dan `move_requests`).

---

## 4. Kontrak API Usulan (Integrasi `@ara/api`)

Seluruh endpoint berada di bawah `/api/v1/network` dengan otorisasi sesi server-side:

| Metode & Endpoint | Fungsi | Catatan Keamanan & Respons |
| :--- | :--- | :--- |
| `GET /api/v1/network/branches` | Daftar cabang berizin beserta ringkasan KC, jumlah Leader, jumlah Agen, dan status `managedByHq`. | `KC` hanya menerima 1 cabang miliknya; `Leader` mendapat `403` atau lingkup timnya sendiri via endpoint tim. |
| `GET /api/v1/network/branches/:branchId/hierarchy` | Mengembalikan pohon 3 tingkat 1 cabang (`branch`, `kc`, `leaders[]` beserta `agents[]`) + array `statusTags[]` per anggota. | `statusTags[]` dihitung di server dari `accounts`, `members`, `sanctions`, dan `invitations` (NET-01). |
| `GET /api/v1/network/members` | Daftar datar `Seluruh Mitra` terurut per cabang (mendukung `q`, `branchId`, `role`, `status`, pagination stabil). | Untuk peran `LEADER`: mengembalikan binaan langsung + binaan yang sudah jadi Leader (`promotedToLeader: true`), **tanpa field `phone` dan `sales`**. |
| `GET /api/v1/network/members/:memberId` | Detail profil untuk Laci Profil (identitas, jejak hierarki, `inviterNote` NET-01, kontak/transaksi sesuai izin, daftar binaan langsung sesuai izin). | Bila `LEADER` membuka profil binaan yang sudah jadi Leader, `children[]` **wajib kosong** dan field uang/HP tidak dikirim di JSON respons. |
| `POST /api/v1/network/transfers` | Menjalankan mutasi `Ubah Jabatan / Pindah` secara atomik (ACID) sesuai `kind` (`agent_leader`, `agent_to_ind`, `ind_to_agent`, `leader_to_kc`, `leader_branch`, `kc_toggle_hq`, `kc_replace`). | Khusus `ADMIN_PUSAT` berizin; wajib header `Idempotency-Key`, field `expectedVersion`, dan `reason`; mengembalikan dampak terbaru untuk menyegarkan UI. |

---

## 5. Kriteria Penerimaan & Uji Wajib (Mengacu U04–U08, U32)

Seluruh skenario berikut telah diverifikasi lulus (`24/24` pada uji Playwright live playground) dan **wajib menjadi tes regresi otomatis** saat implementasi ke sistem utama:

1. **Hierarki & Keterbacaan:**
   - [ ] Cabang → Kepala Cabang → Leader → Agen terbaca dalam ≤ 3 detik pada Desktop maupun HP (`390px` & `320px`, 0 *horizontal overflow*).
   - [ ] Kartu **Leader** dapat diklik langsung membuka profil Leader pada seluruh tampilan (V4, V5, dan HP).
   - [ ] Mode daftar `Seluruh Mitra` memisahkan tiap cabang + grup `Agen Independen` dengan pemisah visual yang tegas.
   - [ ] Seluruh kartu cabang pada peta `Semua Cabang` (V5) dapat diklik langsung tanpa harus membidik tombol kecil.
2. **Status Ganda & NET-01:**
   - [ ] Mitra dengan lebih dari satu status (mis. `Baru` + `Belum sandi`, `Baru` + `Ditangguhkan`, `Ditangguhkan` + `Sanksi`) menampilkan **semua** status secara bersamaan.
   - [ ] Leader yang diundang oleh Leader lain tampil **sekali** pada pohon cabang dengan penanda status ganda, dan tampil pada daftar binaan pengundangnya dengan penanda `Sudah jadi Leader` tanpa membocorkan agen bawahannya, nominal, maupun nomor HP.
3. **Navigasi Kembali:**
   - [ ] Tombol `← Semua Cabang` tampil dan mengembalikan pengguna ke daftar/peta semua cabang pada V5 dan HP.
   - [ ] Laci Profil menyimpan riwayat loncatan dan tombol `← Kembali ke [Nama]` mundur tepat satu langkah.
4. **Mutasi Jabatan & Integritas Data:**
   - [ ] Keenam jenis perpindahan jabatan/penempatan berhasil memperbarui posisi dan hitungan tim secara konsisten.
   - [ ] **Kasus Anti-Yatim (Terbukti dari Kasus Bandung):** Promosi satu-satunya Leader aktif menjadi Kepala Cabang tetap mengalihkan seluruh agennya ke pemantau sah (0 agen hilang dari pohon).
   - [ ] Batas akses `Kepala Cabang` dan `Leader` terisolasi ketat baik di UI maupun respons API (0 kebocoran `Rp`, nomor HP, cabang lain, maupun tombol mutasi Admin).
