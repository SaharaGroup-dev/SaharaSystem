# ARA · Sistem Penjualan Mitra dan Komisi

Paket kerja untuk proyek Pak Rezqi, 19 Desember 2026. Tahap saat dikemas adalah spesifikasi dan prototipe. Kode aplikasi akan dibuat saat setup lokal.

1. Ekstrak seluruh ZIP. Pilih **File → Open Folder → ARA** di VS Code. Pastikan folder tersembunyi `.agents` dan `.vscode` ikut terbawa.
2. Buka [PROMPT-SETUP.md](PROMPT-SETUP.md) dan kirim isinya ke agen yang punya akses file serta terminal.
3. Periksa laporan setup dan [status terakhir](second-brain/progress/SEKARANG.md). Untuk pindah akun, buka folder kerja terbaru atau salin seluruh perubahan termasuk catatan yang belum masuk Git. ZIP awal tidak ikut diperbarui.

| Kebutuhan | Buka |
| --- | --- |
| Spesifikasi kerja | [PRD.md](PRD.md) dan salinan Word di docs |
| Antarmuka | [desain.md](docs/desain.md) dan [demo lokal](docs/referensi/Prototipe-V1.html) |
| Aturan agen | [AGENTS.md](AGENTS.md) dan [26 workflow](.agents/skills/engineering-workflows/SKILL.md) |
| Konteks lintas sesi | [Panduan second brain](second-brain/README.md) |

Untuk melanjutkan setelah setup, kirim “Baca AGENTS.md, cocokkan status terakhir dengan file dan Git, lalu lanjutkan langkah pertama yang belum selesai dalam lingkup tugas saya.”

Node 24 menjalankan utilitas tanpa dependensi. Gunakan `node scripts/check.mjs` atau tugas VS Code **ARA · Periksa paket**. Tugas **ARA · Pantau perubahan** mencatat nama file secara lokal selama aktif. Jalankan ulang bila terminal berhenti. Jangan masukkan informasi rahasia ke nama file atau jurnal.

Gunakan engineering-workflows hanya dari .agents/skills/engineering-workflows/ di dalam proyek ARA. Jangan memasang, menyalin, menautkan atau mendaftarkan skill secara global maupun di profil pengguna. Jika agen tidak mendeteksi skill lokal, baca SKILL.md langsung dari folder tersebut setiap sesi.
