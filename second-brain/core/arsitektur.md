# Baseline 19 Desember 2026

Lihat PRD §8 untuk daftar lengkap. Gunakan modular monolith TypeScript strict dengan pnpm Workspaces. Rencana folder saat setup adalah apps/web untuk React dan Vite serta apps/api untuk NestJS Express. Satu domain melayani aset build dan REST. Prisma memakai InnoDB di MySQL atau MariaDB. Verifikasi versi sebelum mengunci dependensi.

- Backend menjadi otoritas harga, stok, status, izin dan komisi. Gunakan sesi server, cookie HttpOnly, CSRF, Guards, cakupan data dan audit.
- Uji transaksi bersamaan untuk stok terakhir. Uji pengulangan konfirmasi, transfer dan retur. Simpan versi tarif dan jaringan saat transaksi dikonfirmasi.
- Invoice menggunakan PDFKit. Impor atau ekspor menggunakan ExcelJS. Gunakan data sintetis untuk pengujian.
- Jest untuk logika dan integrasi, Playwright untuk alur pengguna, k6 untuk profil beban. Catat versi, skenario dan hasil aktual.
- Hosting sementara selama pengembangan. Verifikasi dukungan Node, database, cron, backup dan batas sumber daya sebelum memilih hosting akhir. Kandidat pada PRD belum merupakan pembelian. Pisahkan development, staging dan production.
