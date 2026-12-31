# Standar D29

Sertifikat ISO 9001, 14001 dan 27001 diberikan kepada organisasi setelah diaudit lembaga independen, bukan kepada kode ([ISO](https://www.iso.org/management-system-standards.html)). Dokumen ini mencatat kontrol dan bukti yang bisa disediakan sistem. Isinya bukan pernyataan lulus.

Status: **Ada** berarti sudah diuji di web simulasi, **Produksi** berarti menunggu backend, **Perusahaan** berarti di luar sistem.

## ISO/IEC 25010:2023

| Karakteristik | Keadaan sekarang | Status |
|---|---|---|
| Kesesuaian fungsi | Celah empat siklus bisnis di [audit](AUDIT.md) sudah ditutup di web simulasi, dengan uji unit dan E2E | Ada, Produksi |
| Efisiensi kinerja | JS utama 480 kB, 160 kB setelah gzip. Sebelum dipecah per modul 685 kB dan 223 kB. Belum diuji beban | Ada, Produksi |
| Kompatibilitas | Chrome desktop dan ukuran HP diuji otomatis. Safari belum | Ada, perangkat fisik terbuka |
| Kemampuan interaksi | 0 kontrol di bawah 44 px dari 89 layar HP yang diukur, semula 958 dari 2.643 kontrol. Belum diuji dengan pengguna nyata | Ada |
| Keandalan | Data hilang saat tab ditutup | Produksi |
| Keamanan | Sandi diperiksa di web simulasi, percobaan dijeda, tautan reset sekali pakai. API login belum tersambung | Ada, Produksi |
| Kemudahan pemeliharaan | Lint, tipe, 122 uji unit dan E2E tersedia. Belum ada CI | Ada, Produksi |
| Fleksibilitas | Menu semua role berasal dari satu tabel di `navigation.ts` | Ada |
| Keselamatan | Risiko utama berupa salah uang dan stok, dicegah dengan konfirmasi, alasan, jurnal seimbang dan jejak audit | Ada, Produksi |

## WCAG 2.2 AA

Hasil skrip Playwright proyek di 113 pemeriksaan layar, lebar 320 px, tema terang dan gelap, ditambah login desktop. Ini bukan hasil axe dan bukan pernyataan sesuai WCAG.

| Kriteria | Hasil | Status |
|---|---|---|
| 1.1.1 Teks alternatif | Lulus | Ada |
| 1.4.3 Kontras teks | Lulus. Teks di atas gambar belum dinilai | Ada |
| 1.4.10 Tanpa gulir menyamping | Lulus | Ada |
| 1.4.11 Kontras garis isian | Lulus, minimal 3:1. Semula 1,2 sampai 1,8 | Ada |
| 2.4.7 dan 2.4.11 Fokus terlihat dan tidak tertutup | Lulus pada login, POS tunai dan checkout. Layar lain belum | Ada, sebagian |
| 2.5.8 Ukuran target 24 px | Lulus. Target proyek 44 px terpenuhi di 89 layar HP | Ada |
| 3.3.7 Tidak mengisi ulang | Alamat checkout tersimpan dan bisa dipilih lagi | Ada |
| 3.3.8 Login tanpa hafalan | Pengelola sandi dan tempel diizinkan | Ada |
| 4.1.2 Nama kontrol | Lulus | Ada |
| 2.1.1 Papan ketik saja | Login, POS tunai dan checkout selesai tanpa tetikus di desktop | Ada, sebagian |
| Pembaca layar | Belum diperiksa | Perangkat fisik |

## ISO/IEC 27001, OWASP dan NIST

| Kontrol | Keadaan | Status |
|---|---|---|
| Sandi Argon2id, token sebagai digest, cookie HttpOnly, pemeriksaan asal | Ada di API | Ada, belum tersambung ke web |
| Sandi minimal 15 karakter tanpa faktor kedua ([NIST](https://pages.nist.gov/800-63-4/sp800-63b.html)) | API dan web 15 | Ada |
| Pesan login seragam ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)) | Pesan sama untuk akun yang ada dan tidak ada | Ada |
| Pembatasan percobaan | Web menjeda setelah lima kali salah. API menyimpannya di memori satu proses | Produksi |
| Hak akses diperiksa server | Baru di browser | Produksi |
| Jejak audit sebelum dan sesudah | Pelaku, waktu, objek, tindakan, nilai lama, nilai baru dan alasan. Tersimpan di browser, jadi belum tahan ubah | Ada, Produksi |
| CSP, cadangan, pemantauan, tanggap insiden | Belum ada | Produksi |
| Kebijakan, penanggung jawab, penilaian risiko | | Perusahaan |

## IEEE, ISO 9001, ISO 14001 dan SOP

| Standar | Yang disediakan D29 | Tugas perusahaan |
|---|---|---|
| IEEE 29148 dan 29119 | Temuan bernomor di audit, tertaut ke tahap dan uji | |
| ISO 9001 | Catatan keputusan, penanganan retur, data untuk evaluasi supplier | Sasaran mutu, audit internal |
| ISO 14001 | Struk digital mengurangi kertas. Tidak ada fitur khusus | Seluruhnya |
| SOP | [Draf delapan SOP](../../../docs/sop/README.md) sesuai label dan alur sistem | Pengesahan dan pelatihan |
