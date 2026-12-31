# Riset Putaran 2 (Pasca-D23) — Evaluasi & Saran Lanjutan Tampilan Hierarki Mitra

> **Batas eksperimen.** Dokumen ini adalah riset lanjutan di `playground/` berdasarkan kondisi aktual implementasi **D23** (`apps/web/src/directory.tsx`, `navigation.ts`, `workspace.css` dan bukti layar `Mitra-D23-20261230-2146`). Tidak ada perubahan pada aplikasi utama, database, maupun keputusan produk.

> **Tanggal:** 30 Desember 2026  
> **Konteks Perubahan Pengguna:** Setelah D23 diterapkan (3 pintu seragam `Semua Mitra / Cabang / Pengajuan Masuk`, pil peran terlihat, tombol `Daftar | Hierarki` terpisah dari `Filter`, dan chip hapus filter).

---

## 1. Apa yang Sudah Jauh Membaik di D23

1. **Struktur menu Mitra lebih masuk akal:** Desktop dan HP kini seragam memakai 3 pintu (**Semua Mitra**, **Cabang**, **Pengajuan Masuk**) — tidak lagi 6 pintu setara yang membingungkan.
2. **Pilihan peran langsung terlihat:** `Semua`, `Kepala Cabang`, `Leader`, `Agen` (beserta sub-pilihan `Semua agen / Terafiliasi / Independen`) sudah muncul di permukaan tanpa harus membuka `Filter`.
3. **Masalah filter tersembunyi sudah ditutup:** Ada penanda kriteria aktif (`×`), tombol `Hapus filter`, dan pesan kosong yang jelas saat hasil 0 karena filter.
4. **Pengalih `Daftar | Hierarki` dan `Tindakan` sudah keluar dari `Filter`.**

---

## 2. Temuan Kritis pada Implementasi D23 Saat Ini (Bukti Kode & Layar)

Walau pintu masuk dan filternya jauh lebih baik, **masalah utama keterbacaan struktur `Cabang → Kepala Cabang → Leader → Agen` di D23 masih belum terselesaikan** — bahkan muncul 1 gejala baru di layar HP:

### Temuan A — Mode `Hierarki` di D23 Masih "Hierarki Palsu" (*Flat List Impersonation*)
Di `apps/web/src/directory.tsx`:
1. **Urutan anak terpotong Leader lain (baris 392):** Pengurutan hanya berdasarkan `branchIndex(x)`, belum berdasarkan pohon `KC → Leader → Agen di bawah Leader`. Hasil aktual di layar D23 (`Solo`):
   - `Nina Marlina` *(Kepala Cabang)*
   - `Amelia Rani` *(Leader 1)*
   - `Dimas Putra` *(Agen Amelia)*
   - **`Dian Sari` *(Leader 2 — menyela di tengah!)***
   - `Salma Putra` *(Agen Amelia — terpisah dari leadernya!)*
   - `Rahma Putra` *(Agen Amelia — terpisah dari leadernya!)*
2. **Relasi `Leader → Kepala Cabang` tidak muncul (baris 422):** Kode mencari atasan lewat `x.assigned ?? x.inviter`, padahal Leader di data terhubung ke Kepala Cabang melalui `branchOwner` / `branch`. Akibatnya di mode `Hierarki`, Leader tidak menampilkan atasan Kepala Cabang-nya, sedangkan pada Agen nama cabang (`Solo`) malah hilang saat teks diganti menjadi `"Di bawah Amelia Rani"`.
3. **Anti-pola *Pagination vs Hierarchy Paradox* (baris 395):** Mode `Hierarki` tetap dipotong 10 baris per halaman (`paged.slice(page * 10, page * 10 + 10)`). Karena Solo berisi 9 orang, halaman 1 memuat 9 orang Solo + **1 orang saja dari Semarang (`Arif Rahman`)**, lalu seluruh Leader & Agen Semarang terpotong ke halaman 2!

### Temuan B — Penumpukan 6–7 Lapis Kontrol di Atas Daftar (*Chrome / Filter Stacking*)
Terlihat jelas di layar HP D23 `390 × 844`: sebelum mencapai baris orang pertama, layar terisi oleh:
1. Header halaman (`← Semua Mitra · Ganti peran · NP`)
2. Tab Mitra (`Semua Mitra | Cabang | Pengajuan Masuk`)
3. Kolom pencarian + `+ Ajukan`
4. Deret pil peran (`Semua | Kepala Cabang | Leader | Agen`)
5. Dropdown cabang (+ `Semua agen` saat tab Agen aktif)
6. Baris `Filter ▾ | Tindakan ▾ | Hapus filter` *(+ 1 baris lagi saat `Filter` dibuka: `Semua status` & input bulan)*
7. Baris `55 mitra` + `Daftar | Hierarki`

Ketika `Filter` dibuka di HP, **~75% tinggi layar habis oleh kontrol** dan hanya tersisa 1 baris mitra yang terlihat.

### Temuan C — Visual Baris & Detail Cabang Belum Membedakan Jenjang
- Di `Semua Mitra` (desktop `1366 px`), semua jenjang tetap seragam (avatar abu-abu identik, teks peran kecil abu-abu, ruang kosong ±700 px di tengah sebelum pill `Aktif` di kanan, dan kotak centang massal terus memakan tempat di HP walau admin hanya membaca).
- Di **`Detail Cabang → Tim`** (`Branches()` pane 1), dua banner hijau besar (`branch-overview` + `module-stats`) masih bertumpuk dan daftar tim di bawahnya tetap 100% datar (tidak dikelompokkan per Leader).
- Di dropdown **`Semua cabang`** pada `Semua Mitra`, belum ada pilihan **`Pusat (Agen Independen)`** sehingga admin tidak bisa menyaring jalur independen dari pemilih cabang.

---

## 3. Referensi Industri Putaran 2 (Khusus Menyelesaikan Masalah Pasca-D23)

| Masalah di D23 | Referensi Sistem Terbaik | Pola Solusi Konkret |
| :--- | :--- | :--- |
| **Tumpukan 6–7 baris kontrol (terutama di HP `390 px`)** | **Shopify Polaris (`IndexFilters`)**, **Stripe Dashboard (`Chips`)**, **Linear**, **GoBiz / GrabMerchant Mobile** | **Desktop:** Padatkan jadi **maksimal 2 baris** (Baris 1: Pil Peran + Pengalih `Daftar / Pohon` + `Tindakan`; Baris 2: Cari + Chip Filter sejajar `Cabang`, `Status`, `Bulan` yang berubah warna + `×` saat aktif tanpa menambah baris baru).<br>**HP `390 px`:** Gunakan **1 baris Cari + tombol `Filter (N)`** yang membuka **Bottom Sheet** (bukan accordion inline yang mendorong daftar ke bawah!) + **1 baris pil peran geser horizontal**. Menghemat ~180–240 px layar HP. |
| **Mode `Hierarki` terpotong paginasi 10 baris & anak terbelah** | **Salesforce Account Hierarchy**, **ERPNext Territory Tree**, **Airtable Grouped View**, **Notion Sub-items** | Terapkan **pemisahan perilaku nyata antara `Daftar` dan `Hierarki`**:<br>• **`Daftar`** = tetap datar + paginasi (cocok untuk cari cepat & aksi massal), tetapi tambahkan lencana warna peran & kolom `Cabang · Pemantau`.<br>• **`Hierarki`** = **matikan paginasi 10 baris!** Render pohon lipat-buka sejati (`Cabang → Kepala Cabang → Leader → Agen di bawah Leader` + grup terpisah `Agen Independen Pusat`) dengan urutan topologis dan tombol `Buka Semua / Lipat Semua`. |
| **Daftar tim datar di HP sempit & kotak centang menyita ruang** | **Mekari Talenta Mobile**, **GoBiz Multi-Outlet**, **Gmail / Linear Selection Mode** | • Di HP `390 px`, pohon memakai **indentasi ringkas `12–16 px` + garis vertikal halus (`↳`)** atau **Drill-Down ber-breadcrumb** (`Semua Cabang › Solo › Amelia Rani`).<br>• **Sembunyikan checkbox massal secara default**; munculkan hanya ketika admin menekan **`Pilih massal`** di `Tindakan`. |
| **Bolak-balik halaman saat mengecek beberapa agen/leader** | **Rippling Directory**, **HubSpot**, **Notion Split Preview** | Di desktop (`≥1024 px`), sediakan **Laci Profil Samping (*Inspector Drawer*)** saat klik baris agar posisi pohon cabang yang sedang dibuka tidak hilang; di HP tetap halaman detail / *bottom sheet*. |

---

## 4. Saran Peta Jalan Bertahap di Atas D23 (Tanpa Merombak Navigasi D23)

Kabar baiknya: **kerangka 3 pintu D23 (`Semua Mitra`, `Cabang`, `Pengajuan Masuk`) sudah sangat tepat dan TIDAK perlu dibongkar lagi!** Perbaikan keterbacaan bisa dilakukan secara fokus dalam 4 langkah presisi:

### Saran 1 (Dampak Tertinggi) — Jadikan Tombol `Hierarki` di `Semua Mitra` Sebagai Pohon Cabang Sejati
Alih-alih mengganti subteks pada daftar datar berpaginasi, saat tombol **`Hierarki`** aktif (atau bahkan dijadikan tampilan bawaan saat `Semua` dipilih):
1. **Kelompokkan level 0 per Cabang** (`Cabang Solo · KC: Nina Marlina · 2 Leader · 6 Agen`) + 1 grup khusus paling bawah: **`Agen Independen · Langsung di bawah Pusat`**.
2. Di dalam tiap cabang, susun urut secara topologis:
   - **Kepala Cabang** (disorot sebagai kepala unit; bila nonaktif tampilkan lencana **`Dikelola Pusat`**).
   - **Setiap Leader** (terkait via `branchOwner` / cabang, menampilkan jumlah agen binaannya, bisa dilipat/dibuka).
   - **Agen Terafiliasi** tepat di bawah Leader masing-masing (`assigned ?? inviter`), bukan tercampur oleh Leader lain.
3. **Hapus paginasi 10 baris di mode `Hierarki`** (gunakan lipat/buka per cabang; cukup 6–20 cabang di level 0 sudah sangat ringan) + tambahkan tombol **`Cabang saja` / `Sampai Leader` / `Buka semua`**.
4. Saat ada kata kunci pencarian, **otomatis buka cabang & leader yang cocok** agar admin langsung melihat konteks *"Dimas Putra ada di Cabang Solo, di bawah Leader Amelia Rani"*.

### Saran 2 — Rapikan `Detail Cabang → Tim` Menjadi Struktur `KC → Leader → Agen`
Di tab `Tim` pada `Detail Cabang`:
- Jangan menumpuk dua blok banner hijau gelap (`branch-overview` + `module-stats`). Ubah ringkasan `1 Kepala Cabang · 2 Leader · 6 Agen` menjadi **1 baris ringkas** di atas daftar tim.
- Kelompokkan daftar tim langsung menjadi: **Kartu Kepala Cabang** di atas, diikuti **bagian per Leader** dengan seluruh **Agen Terafiliasi** tepat di bawah masing-masing Leader.
- Pada daftar **`Cabang`** (`members?tab=0`), tambahkan info jumlah tim kecil di baris cabang (mis. `Nina Marlina · 2 Leader · 6 Agen`) agar dari daftar cabang sudah langsung tergambar ukuran timnya.

### Saran 3 — Pangkas Tumpukan Kontrol D23 dari 6–7 Baris Menjadi 2–3 Baris
- **Desktop:**
  - Baris 1: `[Semua] [Kepala Cabang] [Leader] [Agen]` di kiri · `[Daftar | Hierarki]` + `[Tindakan ▾]` di kanan.
  - Baris 2: `[🔍 Cari...]` + `[Semua cabang + Pusat ▾]` + `[Status ▾]` + `[Bulan ▾]` (+ `[Afiliasi ▾]` saat `Agen` aktif).
- **HP (`390 px`):**
  - Baris 1: `[🔍 Cari...]` + `[Filter (N)]` *(buka Bottom Sheet, bukan `<details>` inline!)* + ikon/toggle `[Daftar | Hierarki]`.
  - Baris 2: Pil peran 1 baris geser horizontal (`Semua · Kepala Cabang · Leader · Agen`).
  - Tambahkan opsi **`Pusat (Independen)`** di pemilih cabang agar agen independen mudah disaring langsung.

### Saran 4 — Perbaiki Keterbacaan Baris di Mode `Daftar`
- Bedakan jenjang secara instan dengan **4 warna lencana lembut yang konsisten** (Emerald untuk Kepala Cabang, Biru Teal untuk Leader, Abu-Hijau untuk Agen Terafiliasi, Amber lembut untuk Agen Independen).
- Di desktop (`≥900 px`), gunakan **kolom terstruktur** (`Mitra & HP` | `Peran` | `Cabang & Pemantau` | `Tim / Aktivitas` | `Status`) agar tidak ada ruang kosong ±700 px di tengah.
- Ubah **checkbox aksi massal** menjadi *opt-in* (muncul hanya saat menekan **`Pilih massal`** di `Tindakan`), sehingga layar baca sehari-hari—terutama di HP `390 px`—jauh lebih lega.

---

## 5. Rujukan Prototipe Interaktif

Seluruh konsep **Pohon Cabang Sejati**, **3 Kolom Bertingkat (Drill-Down HP)**, **Tabel Berkolom Berwarna per Jenjang**, **Bagan Struktur**, dan **Checkbox Massal Opt-in** sudah dapat langsung dibandingkan secara interaktif pada prototipe mandiri:
- [`prototype/index.html`](./prototype/index.html)
- [`RISET-REFERENSI.md`](./RISET-REFERENSI.md) *(Riset Putaran 1)*
