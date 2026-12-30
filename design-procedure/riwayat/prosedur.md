# Cara memelihara keputusan visual

1. Pada awal pekerjaan baca register dan pedoman aktif. Cari revisi yang menyebut komponen, role, state dan viewport terkait. Bila dua revisi disetujui bertentangan, yang terbaru berlaku pada irisan cakupannya. Catat konflik yang belum dapat diputuskan, pertahankan bagian yang tidak diminta berubah.
2. Catat permintaan eksplisit pemilik sebagai DISETUJUI sesuai cakupannya. Pertanyaan, dugaan dan eksperimen tetap USULAN. Catat bug sebagai TEMUAN. Jangan menganggap implementasi yang terlanjur ada sebagai persetujuan.
3. Simpan referensi baru di lokasi privat terverifikasi. Catat asal, persetujuan, tanggal dan batas perubahan. Pertahankan sampel asli.
4. Perbarui register, bagian relevan design.md, peta halaman, komponen bersama dan tes pada pekerjaan yang sama. Jika aturan lama sepenuhnya diganti, tandai DIGANTIKAN dan tautkan penggantinya. Jika sebagian, tulis pengecualian secara spesifik.
5. Periksa dampak pada layar lain yang memakai komponen sama. Catat bukti sebelum dan sesudah, hasil pengujian dan lokasi perubahan. Simpan pelajaran yang dapat diuji ulang di self-learning/ux.md. Jangan menambah aturan dari selera agen.
6. Bila pemilik meminta kembali ke versi lama, buat entri baru yang merujuk keputusan semula dan batasi rollback pada aspek visual terkait. Jangan melakukan reset Git.

## Format entri baru

- ID unik, tanggal, status, sumber keputusan dan rujukan terdahulu
- Halaman, komponen, role, ukuran, state, pengecualian
- Tampilan sebelumnya, perubahan diminta, bagian yang harus tetap sama
- Sampel dan ukuran yang dibandingkan, kriteria penerimaan
- File terdampak, hasil tes, bukti, risiko, cara mengembalikan

Contoh hipotetis USULAN. Jika pemilik meminta jarak kartu katalog Agen HP menjadi 12 px, catat hanya grid Agen sampai 700 px. Jarak kartu desktop, tabel Admin dan dialog tetap mengikuti versi sebelumnya. Uji kedua sisi breakpoint. Contoh ini tidak mengubah aturan aktif.
