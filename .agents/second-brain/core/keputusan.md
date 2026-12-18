# Riwayat keputusan

| ID | Status per 19 Desember 2026 | Keputusan dan alasan |
| --- | --- | --- |
| D01 | Disepakati | Lima role dan satu tipe akses Agen. Afiliasi menentukan pembagian komisi. Lihat peran.md. |
| D02 | Disepakati | Full-stack TypeScript sesuai PRD §8. Hindari perubahan stack tanpa alasan dan keputusan baru. |
| D03 | Disepakati | HTML contoh saja. Bangun UI baru berdasarkan kebutuhan aktual. |
| D04 | Disepakati | Skill engineering gabungan dan memori Markdown ikut berpindah antaragen. |
| D05 | Ditunda | Otomatisasi WhatsApp menunggu evaluasi alur dan biaya. |
| D06 | Usulan | Finance dan Gudang dipetakan ke izin Admin Pusat sesuai PRD. Rincian pemisahan tugas perlu konfirmasi. |
| T01 | Pilihan setup lokal | Node dan pnpm terkunci di repo, MariaDB portabel untuk Windows x64 memakai loopback dan database `ara_dev`. Pilihan ini mengikuti PRD §8. Uji ulang lewat perintah di README saat berpindah mesin. |
| D07 | Disepakati 19 Desember 2026 | Arahan pemilik proyek menempatkan dokumen setup, instruksi agen, PRD, desain dan Second Brain di `.agents`. Entry point agen bawaan tetap menunjuk ke instruksi kanonik. T01 berhenti pada kerangka React kosong, build, API dan database. Ketentuan halaman status pada prompt migrasi diganti dengan pemeriksaan endpoint health. |

## Keputusan terbuka

- Apa yang disuplai Suplier, siapa yang mengonfirmasi penerimaan, data dan harga apa yang boleh dilihat?
- Konfirmasi penjual resmi, paket, jalur agen mengundang agen, komisi penjualan Leader, promosi, perubahan tim, tarif dan periode retur. Gunakan seluruh daftar PRD §7.
- Tentukan format data lama, aturan rekonsiliasi, akun dan saldo awal sebelum migrasi data operasional. Konfirmasi hosting sesudah pengujian teknis.

Untuk keputusan baru, tambahkan ID, tanggal, sumber persetujuan, alasan, dampak, ID yang diganti dan pengujian yang perlu diperbarui.

Gunakan engineering-workflows hanya dari .agents/skills/engineering-workflows/ di dalam proyek ARA. Jangan memasang, menyalin, menautkan atau mendaftarkan skill secara global maupun di profil pengguna. Jika agen tidak mendeteksi skill lokal, baca SKILL.md langsung dari folder tersebut setiap sesi.
