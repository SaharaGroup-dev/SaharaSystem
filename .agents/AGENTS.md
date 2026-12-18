# Instruksi agen ARA

Berlaku untuk seluruh workspace sistem Pak Rezqi. Gunakan bahasa Indonesia. Baca sebelum mengubah file, termasuk saat berganti akun atau model.

1. Baca `.agents/second-brain/progress/SEKARANG.md`, BACKLOG.md, entri terbaru JURNAL.md dan VERIFIKASI.md. Cek perubahan Git dan berkas aktual sebelum menyimpulkan progres. Baca core, pelajaran relevan, `.agents/PRD.md` dan `.agents/desain.md` untuk pekerjaan UI. Ikuti keputusan terbaru pemilik proyek. Bila berbeda dengan dokumen, catat perubahan beserta alasannya. Pisahkan usulan dari keputusan.
2. Gunakan engineering-workflows hanya dari .agents/skills/engineering-workflows/ di dalam proyek ARA. Jangan memasang, menyalin, menautkan atau mendaftarkan skill secara global maupun di profil pengguna. Jika agen tidak mendeteksi skill lokal, baca SKILL.md langsung dari folder tersebut setiap sesi. Pilih workflow yang relevan. HTML hanya referensi visual. Bangun ulang implementasi sesuai PRD.
3. Untuk setiap tugas, tanpa menunggu diminta, jalankan dari root dengan argumen satu baris yang spesifik. Ganti teks dalam tanda kutip.

```sh
node scripts/log.mjs mulai "Tujuan dan ruang lingkup" "Kondisi awal" "Langkah pertama"
node scripts/log.mjs lanjut "Perubahan dan lokasi file" "Perintah uji serta hasil" "Langkah berikut"
node scripts/log.mjs selesai "Hasil dan lokasi file" "Bukti verifikasi aktual" "Prioritas berikut"
```

Gunakan `terhambat` menggantikan `selesai` jika tertahan. Catat setelah setiap tahap bermakna, sebelum pindah konteks dan sebelum menjawab akhir. Jika Node belum ada, tulis manual ke tiga file yang sama. Jika hanya bisa membaca, berikan entri siap tempel. Hindari dua agen menulis status bersamaan. Satu koordinator menyatukan hasil.
4. Sesuaikan BACKLOG.md. Setiap keputusan baru masuk core/keputusan.md dan dokumen terkait. Setiap temuan yang dapat dipakai ulang masuk self-learning berikut bukti, batas dan cara uji ulang. Jangan menyimpan riwayat chat mentah, rahasia, data pelanggan, atau penalaran privat.
5. Uji bagian yang berubah, periksa diff dan batas akses. Jangan menganggap hasil demo atau pantauan file sebagai tes lulus. Jangan menghapus pekerjaan orang lain. Laporkan hasil, keterbatasan dan langkah berikutnya.
