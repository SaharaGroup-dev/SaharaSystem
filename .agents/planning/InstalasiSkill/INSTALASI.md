# Instalasi skill lokal SaharaSystem

## PM dan PDev pada 30 Desember 2026

| Sumber | Pemasangan di ARA | Verifikasi |
| --- | --- | --- |
| [Product Manager Skills oleh Dean Peters](https://github.com/deanpeters/Product-Manager-Skills/tree/222e27f4101d38146583874a92720593679dd809/skills) | Gunakan [`$pm`](../../skills/pm/SKILL.md) untuk seluruh [97 metode](../../skills/pm/references/catalog/skills-by-bundle.md). | Sebelum konsolidasi, SHA-256 semua 312 berkas cocok. Sesudahnya seluruh berkas cocok dengan sumber setelah menyesuaikan nama panduan, tautan dan contoh tautan generik. Dua skrip Python lulus pemeriksaan sintaks tanpa dieksekusi. |
| [Agent Skills 0.6.22 oleh Addy Osmani](https://github.com/addyosmani/agent-skills/tree/abeb209c43eb9fff62ab078d48c16d8d11d6257c/skills) | Gunakan `$engineering-workflows` untuk PDev. [Indeks](../../skills/engineering-workflows/references/modules.md) memuat 26 modul Addy. | Teks seluruh modul dan 34 bagian lampiran cocok setelah normalisasi akhir baris dan spasi luar. Seluruh 65 referensi dalam indeks tersedia. |

Sebelum pembaruan, versi lokal berlabel `702dac3` sudah memuat 26 nama modul PDev. Dibandingkan dengan arsip `abeb209`, 19 teks modul sama. Tujuh revisi mencakup CI/CD, penyederhanaan kode, kriteria kualitas, debugging, frontend, keamanan dan TDD. Enam bagian lampiran juga berubah, termasuk empat salinan daftar periksa performa. Pembandingan memakai berkas proyek yang cocok dengan Git HEAD karena unduhan ulang arsip lama gagal saat resolusi DNS. Manifest ZIP 29 Desember di bawah berlaku untuk versi awal.

Engineering Workflows mengoordinasikan PDev. Semua 26 modul Addy dan 39 modul Matt berada dalam paket yang sama. Tiga skrip pendukung, lima panduan peran dan sepuluh templat perintah Addy tersimpan sebagai teks di `engineering-workflows/references/pdev/`. Seluruh 18 salinan cocok dengan sumber. [Lisensi MIT Addy](../../skills/engineering-workflows/references/addy-license.md) tetap tersedia. Tidak ada pemasangan global atau aktivasi hook.

Paket PM menyertakan [lisensi dan izin Dean Peters](../../skills/pm/LICENSING.md) serta [panduan konteks](../../skills/pm/references/docs/guided-context-capture.md). Tiap metode disimpan di `pm/references/skills/<nama>/guide.md` beserta contoh dan templatnya. Seluruh 946 tautan lokal PM mengarah ke berkas atau folder yang ada.

### Pemakaian dan pengujian

- `$pm Susun user story pemesanan dan usulkan pengujian izin API.` Dalam uji sintetis, agen memilih panduan user story dan pengujian engineering dari satu tag. Uji ini memeriksa pemilihan metode tanpa memanggil API.
- `$engineering-workflows Tinjau ERD dan usulkan pengujian untuk mencegah pesanan ganda.` Agen memilih panduan teknis berdasarkan hasil yang diminta.

Validator `quick_validate.py` lulus untuk kedua paket. Pemanggilan `skills/list` dengan `forceReload` pada Codex lokal menemukan enam skill proyek aktif tanpa galat. Daftar berisi PM, Engineering Workflows dan empat skill UI dalam [instruksi proyek](../../../AGENTS.md#project-local-skills). Saat memperbarui paket, pertahankan satu `SKILL.md` per paket dan verifikasi ulang tautan internal setelah mengganti panduan.

## Instalasi awal empat skill pada 29 Desember 2026

Pada 29 Desember 2026, empat folder dari `FULL-RENOVASI/SaharaSystem-4-Skills.zip` dipasang utuh di `.agents/skills/`. [Instruksi proyek](../../../AGENTS.md#project-local-skills) menetapkan peran setiap skill. Instalasi hanya berlaku di proyek ARA.

## Bukti verifikasi

| Folder | SHA-256 sesuai manifest | Pemeriksaan tambahan |
| --- | ---: | --- |
| `engineering-workflows` | 74/74 | 26 workflow dan 65/65 dokumen unik pada indeks tersedia |
| `design-taste-frontend` | 16/16 | 10 panduan gaya dan tautan Markdown lokal tersedia |
| `ui-ux-pro-max` | 96/96 | 38 CSV, 15 JSON dan 37 berkas Python dapat dibaca |
| `sites` | 1/1 | Sites Portable lokal, tanpa konektor atau hosting |

Semua 190 entri ZIP lolos pemeriksaan path, tipe berkas dan CRC. Manifest mencakup 187 berkas skill. Tiga berkas lainnya adalah manifest, README dan prompt instalasi. SHA-256 ZIP sumber adalah `4c7670a558228089bfd2755311783f9ffebce3c0a98a815e9d1d5c8540167082`.

Lima nama skill lokal unik dan sesuai nama folder, termasuk `taste-copywriting` yang isinya tetap sama. Setiap folder target hanya memiliki satu `SKILL.md`. Referensi Engineering Workflows tidak terdaftar sebagai skill tambahan.

Jalankan dari root proyek dengan Python 3.12.10 untuk mengulang pengujian.

```powershell
python -B .agents/skills/ui-ux-pro-max/scripts/validate_data.py
python -B .agents/skills/ui-ux-pro-max/scripts/search.py "ERP dashboard operations" --design-system
```

Kedua perintah selesai dengan kode 0. Validator memeriksa 12 domain, 23 stack dan `ui-reasoning.csv`. Pencarian menghasilkan pola App Shell dengan sidebar, tabel yang bisa difilter dan panel detail.

## Cadangan dan batasan

- Cadangan `FULL-RENOVASI/SaharaSystem-skills-sebelum-20261229-a9d1.zip` memuat 3.532 berkas versi lama yang diverifikasi, termasuk 15 subskill Design Taste. Untuk pemulihan, ganti kedua folder terkait secara utuh dari cadangan setelah menyimpan perubahan terbaru.
- Entri Design Taste di `skills-lock.json` masih merujuk versi GitHub lama. Gunakan manifest ZIP untuk verifikasi versi ini. Edisi panduan menyebut `rates.mjs` tetapi paket tidak menyertakan skrip itu.
- Mulai sesi Codex baru untuk memuat ulang daftar skill. Jika penemuan otomatis belum tersedia, baca tautan lokal pada instruksi proyek. Audit memeriksa konflik nama dan pembagian peran. Pemilihan otomatis oleh sesi baru belum diuji.
