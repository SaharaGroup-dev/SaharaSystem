# Panduan Design Layout — Hierarki Mitra (Arah Visual Fleksibel)

> [!IMPORTANT]
> **STATUS: TIDAK DIPATENKAN (REFERENSI FLEKSIBEL).**  
> Sesuai arahan pemilik (31 Desember 2026), dokumen ini merangkum **arah tata letak, hierarki baca, dan prinsip interaksi** yang telah disetujui dari eksperimen `playground/HIERARKI-MITRA/`. **Tampilan, ukuran komponen, posisi navigasi, dan komposisi layar TIDAK boleh dikunci mati (*hard-patented*)** — seluruhnya **wajib disesuaikan kembali** saat diintegrasikan ke sistem utama SaharaSystem (menyesuaikan sidebar utama D24, menu induk HP D24, komponen V11 Nadia V3, dan pertumbuhan jumlah cabang).

> **Dokumen Pendamping:** [PRD-HIERARKI-MITRA.md](./PRD-HIERARKI-MITRA.md) · [ERD-HIERARKI-MITRA.md](./ERD-HIERARKI-MITRA.md)  
> **Rujukan Interaktif Playground:** [app/](./app/) (V4 · 2-Panel, V5 · Bagan Visual, Khusus HP 390px)

---

## 1. Enam Prinsip UX yang Wajib Dipertahankan (Walau Layout Disesuaikan)

Saat desain nanti diadaptasi ke `apps/web` sistem utama, detail piksel dan tata letak boleh berubah — namun **6 prinsip keterbacaan & interaksi** berikut adalah hasil validasi langsung pengguna dan perlu tetap dijaga:

1. **Tiga Tingkat Hierarki Langsung Terbaca & Semua Kartu Terlihat Bisa Diklik:**
   - **Tingkat 1 — Kepala Cabang:** Kartu dominan (aksen hijau emerald V11, atau amber bila `Dikelola Pusat`), jelas memiliki petunjuk buka profil (`Profil ›`).
   - **Tingkat 2 — Leader:** **Wajib berupa kartu penuh** (aksen biru lembut + bingkai + efek hover + petunjuk `Profil ›`). *Larangan:* jangan merender Leader hanya sebagai teks judul polos di atas daftar agen karena pengguna akan mengira data Leader tidak bisa dibuka.
   - **Tingkat 3 — Agen Terafiliasi:** Daftar tenang di bawah kartu Leader dengan indentasi ringan + garis kiri tipis sebagai penanda afiliasi ke Leader di atasnya.
2. **Permukaan Pohon Tenang (*Progressive Disclosure*):**
   - Permukaan pohon hierarki hanya menampilkan **Nama**, **Peran/Jumlah tim**, dan **penanda status pengecualian/ganda**.
   - Detail padat (nomor HP 12 digit, nominal `Rp`, jumlah pesanan, tanggal bergabung, pengundang, dan aksi operasional) dibuka di **Laci Profil** saat kartu diklik agar halaman utama tidak penuh angka.
3. **Semua Status Ganda Tampil Bersamaan:**
   - Jangan timpa status kedua dengan kondisi tunggal. Tampilkan berdampingan (mis. `Baru` + `Belum sandi`, `Ditangguhkan` + `Sanksi harga`, atau `Binaan [Nama]` / `Sudah jadi Leader` untuk kasus NET-01). Status `Aktif` normal tidak perlu diulang sebagai pil hijau di setiap baris pohon.
4. **Selalu Ada Jalur Kembali 1 Klik (*Predictable Back*):**
   - Saat menyelam ke satu cabang atau `Agen Independen` (pada Bagan V5 dan HP), selalu tampilkan tombol **`← Semua Cabang`** yang jelas.
   - Saat menyelam berantai di dalam Laci Profil (`Agen → Leader → KC → Cabang`), sediakan riwayat tumpukan dengan tombol **`← Kembali ke [Nama]`** berdampingan dengan `Tutup`.
5. **Pemisah Tegas Antar Cabang pada Mode Daftar `Seluruh Mitra`:**
   - Daftar seluruh mitra dikelompokkan dalam blok kartu tersendiri per cabang (dengan jarak vertikal antar blok + tajuk cabang + nama Kepala Cabang + jumlah mitra) dan blok terpisah `Agen Independen · Pusat` di bagian akhir.
6. **Pindah Jabatan / Penempatan 1 Langkah Fokus:**
   - Klik `Ubah Jabatan / Pindah` di Laci Profil mengganti isi laci menjadi layar fokus 1 langkah (tanpa menggulir mencari form), menampilkan pratinjau dampak perubahan sebelum menekan `Simpan Perubahan`.

---

## 2. Tiga Komposisi Referensi yang Disetujui

### 2.1 Desktop — V4 · 2-Panel Workspace (Arah Utama Kerja Harian)

```text
+--------------------+------------------------------------------------------+
| Seluruh Mitra   51 | Cabang Solo                            [Info Cabang] |
|                    | 2 leader · 6 agen                                    |
| CABANG (6)         |                                                      |
| [ Solo         9 ] | +--------------------------------------------------+ |
|   Semarang     9   | | KEPALA CABANG                            Profil >| |
|   Yogyakarta   9   | | Nina Marlina                                     | |
|   Bandung      8   | +--------------------------------------------------+ |
|   Surabaya     7   |                                                      |
|   Malang Pusat 6   | +--------------------------------------------------+ |
|                    | | LEADER · 3 AGEN                          Profil >| |
| LANGSUNG PUSAT     | | Amelia Rani                                      | |
| Agen Independen 3  | +--------------------------------------------------+ |
|                    |   | Dimas Putra           [Baru] [Belum sandi]   > | |
|                    |   | Salma Putra                                  > | |
|                    |   | Rahma Putra                                  > | |
|                    |                                                      |
|                    | +--------------------------------------------------+ |
|                    | | LEADER · 3 AGEN                          Profil >| |
|                    | | Dian Sari  [Binaan Amelia]               Profil >| |
|                    | +--------------------------------------------------+ |
|                    |   | Bagas Kusuma                                 > | |
|                    |   | Citra Putri                                  > | |
|                    |   | Galih Pratama    [Ditangguhkan] [Sanksi...]  > | |
+--------------------+------------------------------------------------------+
```

- **Karakter panel kiri:** Ramping (`~220–240 px`), **khusus memilih lingkup** (`Seluruh Mitra`, daftar `Cabang`, `Agen Independen`) — **tanpa menampilkan daftar nama Leader** di panel kiri.
- **Catatan adaptasi anti *double-sidebar* saat integrasi ke sistem utama (Fleksibel):**
  - Karena web utama SaharaSystem sudah memiliki sidebar navigasi induk (D24), saat integrasi tim dapat memilih salah satu penyesuaian terbaik sesuai lebar layar nyata:
    1. **Opsi 1 (Disarankan jika mempertahankan 2-Panel):** Sidebar navigasi utama SaharaSystem dilipat otomatis ke mode ikon ramping (`64 px`) saat halaman Hierarki Mitra aktif sehingga rail pilih cabang `~220 px` tetap lega berdampingan.
    2. **Opsi 2 (Jika cabang tumbuh > 12 unit atau layar sempit):** Ganti rail kiri dengan pemilih cabang popover/dropdown pencarian cabang (sejalan PRD Final 3.2 §18.2) agar tetap hemat ruang dan tidak menumpuk dua sidebar penuh.

### 2.2 Desktop — V5 · Bagan Visual Jaringan (Arah Presentasi & Pemetaan Organisasi)

```text
[ ← Semua Cabang ]  [ Cabang Solo v ]                    [ Bagan | Seluruh Mitra (51) ]

                        +----------------------------+
                        | KEPALA CABANG · SOLO     > |
                        | Nina Marlina               |
                        | 2 leader · 6 agen          |
                        +-------------+--------------+
                                      |
               +----------------------+----------------------+
               |                                             |
   +-----------------------+                     +-----------------------+
   | LEADER · 3 AGEN     > |                     | LEADER · 3 AGEN     > |
   | Amelia Rani           |                     | Dian Sari             |
   +-----------------------+                     | [Binaan Amelia]       |
     |-- Dimas Putra       |                     +-----------------------+
     |   [Baru][Belum...]  |                       |-- Bagas Kusuma
     |-- Salma Putra       |                       |-- Citra Putri
     |-- Rahma Putra       |                       |-- Galih Pratama
                                                   |   [Ditangguhkan]...
```

- **Tampilan awal (`Semua Cabang`):** Node `Kantor Pusat` di puncak bercabang ke grid kartu cabang + kartu `Agen Independen`. **Seluruh area kartu cabang langsung dapat diklik** untuk membuka bagan cabang tersebut.
- **Mode cabang tunggal:** Dilengkapi tombol **`← Semua Cabang`** + dropdown lompat cepat antar cabang. Hover/fokus pada satu kolom Leader meredupkan kolom lain secara halus agar mata fokus pada satu tim.
- **Mode `Seluruh Mitra`:** Menggunakan tabel berpemisah blok tegas per cabang (bukan satu daftar datar menyatu).

### 2.3 Layar HP (`≤ 920 px`, Diuji pada `390 px` & `320 px`)

```text
CABANG
[ Cabang Solo                                 v ]
[ Cari nama mitra...                            ]

[ <- Semua Cabang ]                  Info Cabang

+-----------------------------------------------+
| KEPALA CABANG                         Profil >|
| Nina Marlina                                  |
| 2 leader · 6 agen                             |
+-----------------------------------------------+

+-----------------------------------------------+
| LEADER · 3 AGEN                       Profil >|
| Amelia Rani                                   |
+-----------------------------------------------+
  | Dimas Putra                               > |
  | [Baru] [Belum sandi]                        |
  +---------------------------------------------+
  | Salma Putra                               > |
  +---------------------------------------------+
  | Rahma Putra                               > |
  +---------------------------------------------+
```

- **Hanya 1 pemilih lingkup:** Dropdown `Cabang` (`Semua Cabang`, daftar cabang, `Agen Independen`) + 1 kotak pencarian — tanpa deretan chip geser horizontal yang menyita ruang.
- **Navigasi balik ramah ibu jari:** Tombol **`← Semua Cabang`** berdimensi minimal `44×44 px` langsung muncul saat masuk ke satu cabang atau `Agen Independen`.
- **Laci Profil di HP:** Muncul sebagai *bottom sheet* (`max-height ~82–85 dvh`, sudut atas membulat, tombol `← Kembali` & `Tutup` mudah dijangkau).

---

## 3. Daftar Bagian yang Sengaja Dibuka untuk Penyesuaian Sistem Utama

Agar tim bebas menyelaraskan tanpa terasa terkunci oleh prototipe playground:

| Aspek | Kondisi di Playground | Penyesuaian yang Diharapkan di Sistem Utama (`apps/web`) |
| :--- | :--- | :--- |
| **Pintu Masuk & Navigasi D24** | Menggunakan `StudioBar` pembanding (`V4` / `V5` / `Khusus HP`) + pemilih persona demo. | Hapus `StudioBar`; integrasikan ke menu induk **Mitra** D24 (di Desktop sebagai tab/toggle tampilan pada `Semua Mitra` / `Cabang`, di HP mengikuti alur induk `Mitra` D24 tanpa menggandakan bar bawah). |
| **Interaksi dengan Sidebar Utama** | Panel kiri `228 px` berdiri sendiri di kanvas playground. | Pilih pola anti *double-sidebar* terbaik bersama pemilik saat integrasi (auto-collapse sidebar utama ke `64 px`, drawer filter cabang, atau dropdown cabang). |
| **Skala Cabang & Leader Besar** | Data simulasi 6 cabang, 2 Leader/cabang, 51 mitra. | Jika cabang > 12 atau Leader per cabang > 4, tambahkan pencarian dalam pemilih cabang, pagination/virtualisasi di `Seluruh Mitra`, dan pan/scroll halus pada Bagan V5. |
| **Ringkasan Angka Operasional** | Nominal `Rp` & kontak dipindah penuh ke Laci Profil demi ketenangan visual. | Boleh menambahkan kembali ringkasan angka terpilih (mis. periode bulan aktif atau metrik cabang) pada header cabang bila dibutuhkan Admin Pusat/KC, selama tidak kembali mengotori setiap baris agen. |
| **Aksi Operasional & Audit** | Memakai `Urungkan` (*Undo*) instan di memori. | Ganti dengan konfirmasi + isian **`Alasan`** wajib (audit trail PRD Final 3.2), `Idempotency-Key`, dan integrasi formulir pengajuan/mutasi eksisting (`move_requests`). |
| **Gerak & Aksesibilitas (D25)** | Transisi CSS ringan + dukungan `prefers-reduced-motion`. | Selaraskan animasi masuk/keluar laci dan perpindahan tampilan dengan konfigurasi **Motion for React (D25)** dan token tema V11 Nadia V3 di `apps/web`. |
