# Memori proyek ARA

Mulai dari [SEKARANG](progress/SEKARANG.md), lalu baca [backlog](progress/BACKLOG.md), [jurnal](progress/JURNAL.md) dan [verifikasi](progress/VERIFIKASI.md). Status terakhir boleh diganti. Jurnal dan hasil pemeriksaan ditambah secara kronologis.

Untuk pekerjaan antarmuka, mulai dari [pedoman V11](../../design-procedure/design.md), [keputusan visual](../../design-procedure/riwayat/keputusan.md), dan [pemeriksaan UI](../../design-procedure/qa/pemeriksaan.md).

- **core** memuat [produk](core/produk.md), [peran](core/peran.md), [arsitektur](core/arsitektur.md) serta [keputusan](core/keputusan.md). Jika keputusan berubah, simpan alasan dan rujukan keputusan sebelumnya.
- **self-learning** memuat [pelajaran bisnis](self-learning/bisnis.md), [teknis](self-learning/teknis.md) dan [UX](self-learning/ux.md). Tambahkan tanggal, masalah, bukti, pelajaran, batas penerapan, dan cara menguji lagi. Tandai temuan usang saat ada bukti baru. Ini memori berbasis file yang dibaca agen, bukan pelatihan model.
- **progress** mencatat apa yang terjadi. Log tugas dibuat agen melalui scripts/log.mjs sesuai AGENTS.md. Untuk jejak otomatis, jalankan **Terminal → Run Task → ARA · Pantau perubahan** sekali per workspace atau jalankan `node scripts/watch.mjs` di terminal khusus dari root. Hentikan dengan Ctrl+C. Pemantau memeriksa perubahan lokal tiap dua detik dan menambah nama file ke progress/PERUBAHAN.md. Perubahan saat mati, file yang dikecualikan atau perubahan singkat antar-pemeriksaan bisa terlewat. Tidak merekam isi, alasan atau hasil pengujian.
- Saat pindah akun, bawa folder lengkap termasuk file tersembunyi. Jika memakai Git privat, pastikan catatan sudah disertakan dan pindahkan konfigurasi rahasia melalui jalur terpisah. Jangan mengandalkan ingatan akun lama.
