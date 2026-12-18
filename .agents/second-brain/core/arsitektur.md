# Baseline 19 Desember 2026

Lihat [PRD §8](../../PRD.md#8-keputusan-technology-stack) untuk daftar lengkap. Gunakan modular monolith TypeScript strict dengan pnpm Workspaces. Folder `apps/web` memakai React dan Vite. Folder `apps/api` memakai NestJS Express. Satu domain melayani aset build dan REST. Prisma memakai InnoDB di MySQL atau MariaDB.

- Backend menjadi otoritas harga, stok, status, izin dan komisi. Gunakan sesi server, cookie HttpOnly, CSRF, Guards, cakupan data dan audit.
- Uji transaksi bersamaan untuk stok terakhir. Uji pengulangan konfirmasi, transfer dan retur. Simpan versi tarif dan jaringan saat transaksi dikonfirmasi.
- Invoice menggunakan PDFKit. Impor atau ekspor menggunakan ExcelJS. Gunakan data sintetis untuk pengujian.
- Jest untuk logika dan integrasi, Playwright untuk alur pengguna, k6 untuk profil beban. Catat versi, skenario dan hasil aktual.
- Hosting sementara selama pengembangan. Verifikasi dukungan Node, database, cron, backup dan batas sumber daya sebelum memilih hosting akhir. Kandidat pada PRD belum merupakan pembelian. Pisahkan development, staging dan production.

Mode dev meneruskan `/api` melalui proxy Vite ke NestJS. Mode build menyajikan kerangka React kosong dari NestJS dan mempertahankan respons API untuk jalur `/api`. Endpoint health memeriksa proses HTTP. Koneksi database development diperiksa melalui Prisma dengan kueri baca tersendiri. Skema awal belum berisi model bisnis.
