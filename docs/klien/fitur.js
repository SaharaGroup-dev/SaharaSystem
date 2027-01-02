/* Isi PDF daftar fitur. Ubah teks di sini, lalu jalankan: node scripts/pdf-fitur.mjs
   Satu objek = satu halaman. Baris berupa [fitur, penjelasan]. Baris berupa teks menjadi judul kelompok. */
const halaman = [
  {
    judul: 'Spesifikasi dan keunggulan',
    teks: 'Kemampuan utama yang dipakai bersama oleh seluruh sistem.',
    tabel: [
      {
        kepala: ['Keunggulan', 'Penjelasan'],
        baris: [
          'Pembayaran dan kasir',
          ['QRIS dinamis otomatis', 'QRIS toko cukup dihubungkan sekali. Setiap transaksi mendapat QR baru yang nominalnya sudah terisi, berlaku 15 menit. Penjual memeriksa dana masuk, lalu menandai lunas.'],
          ['Printer thermal', 'Mendukung kertas 58 mm dan 80 mm lewat Bluetooth atau USB. Dari iPhone, struk dicetak lewat menu cetak HP atau PDF.'],
          ['Kasir saat internet putus', 'Penjualan tunai tetap berjalan. Nota tersimpan di perangkat dan terkirim sendiri setelah internet kembali.'],
          ['Struk dan invoice digital', 'Bisa dicetak, diunduh sebagai PDF, atau dibagikan lewat tautan.'],
          'Keamanan',
          ['Pengamanan kriptografi', 'Kriptografi adalah cara mengunci data dengan kode rahasia. Ibarat segel pada surat, struk dan invoice yang lunas diberi segel digital yang hanya bisa dibuat sistem ini. Saat diperiksa, data aslinya muncul, jadi struk palsu atau yang diubah bisa ketahuan.'],
          ['Pemeriksa keaslian', 'Petugas memindai QR, memilih gambar, atau menempel kode dokumen. Hasilnya langsung terlihat: asli, sudah dibatalkan, belum lunas, atau tidak tercatat.'],
          ['Perlindungan data', 'Kata sandi disimpan dalam bentuk acak yang tidak bisa dibaca siapa pun, termasuk Admin. Nomor rekening disimpan terkunci.'],
          ['Akses sesuai role', 'Setiap akun hanya bisa membuka data dan tombol yang menjadi haknya.'],
          ['Jejak audit', 'Perubahan penting pada uang, stok, harga, dan akun tercatat lengkap dengan pelaku, waktu, dan alasannya.'],
          'Otomatis setiap hari',
          ['Stok terjaga', 'Barang yang sudah dipesan langsung disisihkan, sehingga tidak terjual dua kali.'],
          ['Batas waktu bayar', 'Pesanan yang belum dibayar batal sendiri setelah 72 jam dan stoknya kembali. Lamanya bisa diubah.'],
          ['Jurnal keuangan', 'Transaksi Pusat dan Cabang langsung menjadi catatan debit dan kredit.'],
          ['HP dan komputer', 'Tampilan menyesuaikan ukuran layar, dengan tema terang dan gelap.'],
        ],
      },
    ],
  },
  {
    judul: 'Web utama dan Pelanggan',
    teks: 'Halaman untuk umum dan pembeli langsung.',
    tabel: [
      {
        judul: 'Web utama',
        baris: [
          ['Dua brand', 'Profil perusahaan, kisah pendiri, galeri, serta tiga parfum ARASS & Co dan empat produk XANARA.'],
          ['Rincian produk', 'Foto, cerita, notes atau kandungan, harga, dan stok. Tautannya bisa dibagikan.'],
          ['Pesan langsung', 'Keranjang bisa diisi sebelum punya akun, dan isinya ikut setelah masuk.'],
          ['WhatsApp CS', 'Tombol chat muncul setelah Admin mengisi nomornya.'],
          ['Daftar sebagai mitra', 'Calon mitra mengisi data sendiri, lalu Admin Pusat yang memutuskan.'],
        ],
      },
      {
        judul: 'Pelanggan',
        baris: [
          ['Daftar dan masuk', 'Pakai email atau akun Google.'],
          ['Checkout', 'Pilih alamat tersimpan dan promo, lalu bayar lewat transfer atau QRIS.'],
          ['Pesanan', 'Lihat tahap pesanan, kurir, dan nomor resi, lalu konfirmasi saat barang diterima.'],
          ['Batal dan retur', 'Batalkan pesanan atau ajukan retur, lalu pantau penyelesaiannya.'],
          ['Invoice dan pesan lagi', 'Unduh invoice dan struk, atau ulangi pesanan lama.'],
        ],
      },
      {
        judul: 'Produk yang dijual',
        kepala: ['Produk', 'Keterangan'],
        baris: [
          ['MATARA, MAJES, SEVRA', 'Parfum ARASS & Co, 50 ml. Harga umum Rp399.000.'],
          ['Serum', 'XANARA, 20 ml. Harga umum Rp299.000.'],
          ['Face and Body Soap', 'XANARA, 50 ml. Harga umum Rp299.000.'],
          ['Sunscreen', 'XANARA, 50 gr. Harga umum Rp299.000.'],
          ['Face Mist', 'XANARA, 60 ml. Harga umum Rp299.000.'],
        ],
      },
    ],
  },
  {
    judul: 'Admin Pusat',
    teks: 'Mengelola produk, pesanan, mitra, dan keuangan seluruh usaha.',
    tabel: [
      {
        baris: [
          'Penjualan',
          ['Beranda', 'Pekerjaan yang menunggu, tren transaksi, dan performa cabang.'],
          ['Pesanan', 'Tinjau pesanan, tentukan ongkir, terbitkan invoice, periksa pembayaran, dan kirim barang. Pesanan mitra bisa dialihkan ke Pusat saat stok cabang kurang.'],
          ['Retur dan refund', 'Setujui atau tolak retur, kirim pengganti, atau kembalikan dana dengan bukti.'],
          ['POS dan shift kasir', 'Terima tunai, transfer, atau QRIS, tahan transaksi, cetak struk, lalu tutup shift dengan hitungan uang di laci.'],
          'Produk, stok, dan supplier',
          ['Produk', 'Kelola produk per brand, atur foto dan harga tiap role, lihat riwayat harga, atau impor dari Excel.'],
          ['Inventori', 'Pantau stok dan mutasi, lakukan stok opname, dan pisahkan barang bermasalah.'],
          ['Supplier dan pembelian', 'Terima penawaran supplier, buat pesanan pembelian, lalu catat barang datang, kerusakan, tagihan, dan pembayaran.'],
          'Mitra dan komunikasi',
          ['Mitra dan cabang', 'Lihat jaringan sebagai hierarki, bagan, atau daftar. Tambah cabang dan tunjuk Kepala Cabang.'],
          ['Pengajuan dan akun', 'Setujui calon mitra, afiliasi, dan perpindahan. Aktifkan, batasi, atau buat banyak akun dari Excel.'],
          ['Paket mitra', 'Tawarkan paket stok ke Agen Independen yang baru bergabung.'],
          ['Pesan dan siaran', 'Berbalas pesan dengan mitra, atau kirim pengumuman ke banyak mitra sekaligus.'],
          ['Promo', 'Buat kode promo per role atau produk, dengan kuota dan masa berlaku.'],
          'Keuangan dan pengaturan',
          ['Keuangan', 'Pantau dana masuk, biaya, refund, dan tagihan supplier. Cocokkan pembayaran dengan mutasi bank.'],
          ['Voucher restok', 'Potong tagihan belanja stok cabang dengan vouchernya.'],
          ['Jurnal dan laporan', 'Jurnal otomatis, neraca saldo, tutup bulan, margin, dan laporan transaksi yang bisa diekspor ke Excel.'],
          ['Pengaturan', 'Data usaha, rekening, QRIS, ongkir, pemulihan akun, dan jejak audit.'],
        ],
      },
    ],
  },
  {
    judul: 'Mitra',
    teks: 'Kepala Cabang, Leader, Agen Terafiliasi, dan Agen Independen.',
    tabel: [
      {
        judul: 'Dimiliki semua mitra',
        baris: [
          ['Beranda', 'Tagihan, stok menipis, ringkasan usaha, dan renungan harian.'],
          ['Belanja stok', 'Pilih produk per brand dengan harga khusus role, pakai promo, bayar lewat transfer atau QRIS, lalu pilih kirim atau ambil sendiri.'],
          ['Pesanan saya', 'Pantau kiriman, konfirmasi barang diterima, dan ajukan retur.'],
          ['POS dan shift kasir', 'Terima tunai, transfer, atau QRIS, tahan transaksi, lalu tutup shift dengan hitungan uang di laci.'],
          ['Struk dan nota', 'Cetak ke printer thermal, unduh PDF, atau bagikan tautannya. Nota bisa dibatalkan atau diretur dengan alasan.'],
          ['Verifikasi dokumen', 'Pindai QR pada struk atau invoice untuk memastikan dokumennya asli.'],
          ['Inventori', 'Pantau stok, catat barang masuk, keluar, dan rusak, serta lakukan stok opname.'],
          ['Keuangan', 'Ringkasan penjualan, pembelian, biaya, dan margin. Catat biaya dan ekspor ke Excel.'],
          ['Potensi keuntungan', 'Selisih harga standar dengan harga beli dari stok yang sudah diterima tiap bulan.'],
          ['Pesan dan notifikasi', 'Berbalas pesan dengan Admin Pusat dan terima siaran.'],
          ['Akun', 'Ubah kontak dan kata sandi, simpan rekening, dan hubungkan QRIS sendiri.'],
        ],
      },
      {
        judul: 'Kepala Cabang',
        teks: 'Mengelola satu cabang dan belanja stok ke Pusat. Tambahan fiturnya:',
        baris: [
          ['Pesanan masuk', 'Layani pesanan Leader dan Agen Terafiliasi, dari tinjauan, invoice, dan pembayaran sampai pengiriman dan retur.'],
          ['Tim saya', 'Lihat anggota cabang dan aktivitasnya, lalu kirim pengingat restok.'],
          ['Ajukan calon', 'Ajukan mitra baru dan pantau statusnya.'],
          ['Penawaran paket', 'Susun paket stok untuk Agen Terafiliasi yang baru bergabung.'],
          ['Voucher restok', 'Potongan promo yang diberikan cabang kembali sebagai voucher untuk belanja stok ke Pusat.'],
          ['Jurnal', 'Jurnal otomatis, neraca saldo, dan tutup bulan untuk cabang sendiri.'],
        ],
      },
    ],
  },
  {
    judul: 'Leader dan Agen',
    teks: 'Memakai semua fitur mitra di halaman sebelumnya, ditambah fitur berikut.',
    tabel: [
      {
        judul: 'Leader',
        teks: 'Berjualan sambil membina anggota. Belanja stok ke cabang.',
        baris: [
          ['Tim saya', 'Lihat anggota langsung dan aktivitasnya, lalu kirim pengingat restok. Nominal transaksi anggota tidak ditampilkan.'],
          ['Ajukan calon', 'Ajukan mitra baru dan pantau statusnya.'],
          ['Pengalihan pesanan', 'Ajukan pesanan ke Pusat saat stok cabang kurang.'],
          ['Perpindahan', 'Ajukan pindah ke cabang lain. Admin Pusat yang memutuskan.'],
        ],
      },
      {
        judul: 'Agen Terafiliasi',
        teks: 'Berjualan di bawah cabang dan belanja stok ke cabang. Naik menjadi Leader saat sudah punya anggota.',
        baris: [
          ['Ajukan calon', 'Ajukan mitra baru dan pantau statusnya.'],
          ['Penawaran paket', 'Terima atau tolak paket stok dari Kepala Cabang.'],
          ['Pengalihan pesanan', 'Ajukan pesanan ke Pusat saat stok cabang kurang.'],
          ['Perpindahan', 'Ajukan pindah ke cabang lain. Admin Pusat yang memutuskan.'],
        ],
      },
      {
        judul: 'Agen Independen',
        teks: 'Berjualan mandiri tanpa cabang. Belanja stok langsung ke Pusat.',
        baris: [
          ['Penawaran paket', 'Terima atau tolak paket stok dari Admin Pusat.'],
          ['Ajukan afiliasi', 'Minta bergabung ke salah satu cabang. Admin Pusat yang memutuskan.'],
        ],
      },
    ],
  },
  {
    judul: 'Supplier',
    teks: 'Memasok barang ke Pusat.',
    tabel: [
      {
        baris: [
          ['Katalog saya', 'Tambah barang pasokan dengan foto dan harga, atau impor dari Excel.'],
          ['Penawaran', 'Ajukan barang ke Pusat, lalu pantau diterima atau ditolak.'],
          ['Pesanan masuk', 'Lihat pesanan dari Pusat, jumlah yang sudah diterima, dan barang yang rusak.'],
          ['Keuangan dan akun', 'Pantau tagihan dan pembayaran, serta ubah kontak dan rekening.'],
        ],
      },
      {
        judul: 'Sebelum mulai berjualan',
        teks: 'Fiturnya sudah ada. Hal berikut masih perlu diselesaikan bersama.',
        kepala: ['Langkah', 'Keterangan'],
        baris: [
          ['Lengkapi data', 'Harga tiap role (sekarang masih contoh), modal, stok awal, rekening, QRIS, ongkir, alamat, dan nomor WhatsApp CS.'],
          ['Periksa aturan', 'Teks Privasi serta Syarat dan Ketentuan masih draf. Aturan pajak ditentukan bagian keuangan.'],
          ['Coba di perangkat asli', 'Printer thermal, kamera HP, email, dan masuk dengan Google.'],
        ],
      },
    ],
  },
]

const el = (tag, cls, text) => {
  const x = document.createElement(tag)
  if (cls) x.className = cls
  if (text !== undefined) x.textContent = text
  return x
}
function baris(isi) {
  const kelompok = typeof isi === 'string',
    tr = el('tr', kelompok ? 'group' : '')
  for (const x of kelompok ? [isi] : isi) tr.append(el('td', '', x))
  if (kelompok) tr.firstChild.colSpan = 2
  return tr
}
// Akun uji dikirim oleh scripts/pdf-fitur.mjs dari .ara-local. Jangan tulis sandi di berkas ini.
const { alamat, akun } = window.akunUji
const kotak = document.getElementById('akun'),
  ajakan = el('p', '', 'Buka '),
  tautan = el('a', '', alamat.replace('https://', '')),
  tabelAkun = el('table'),
  kepalaAkun = el('thead'),
  judulAkun = el('tr'),
  isiAkun = el('tbody')
tautan.href = alamat
ajakan.append(tautan, ', tekan Masuk, lalu pakai salah satu akun ini. Semua data di dalamnya hanya contoh.')
judulAkun.append(...['Role', 'Username', 'Kata sandi'].map((x) => el('th', '', x)))
kepalaAkun.append(judulAkun)
for (const kolom of akun) {
  const tr = el('tr')
  tr.append(...kolom.map((x) => el('td', '', x)))
  isiAkun.append(tr)
}
tabelAkun.append(kepalaAkun, isiAkun)
kotak.append(el('h2', '', 'Akun untuk mencoba'), ajakan, tabelAkun)
halaman.forEach((h, i) => {
  const page = el('section', 'page'),
    band = el('div', 'band'),
    kiri = el('div'),
    logo = el('img'),
    body = el('div', 'body'),
    foot = el('footer')
  kiri.append(el('h1', '', h.judul), el('p', '', h.teks))
  logo.src = '../../apps/web/public/aset/landing/logo-emas.webp'
  logo.alt = ''
  band.append(kiri, logo)
  for (const t of h.tabel) {
    if (t.judul) body.append(el('h2', '', t.judul))
    if (t.teks) body.append(el('p', 'intro', t.teks))
    const table = el('table'),
      head = el('thead'),
      tr = el('tr'),
      rows = el('tbody')
    tr.append(...(t.kepala ?? ['Fitur', 'Yang bisa dilakukan']).map((x) => el('th', '', x)))
    head.append(tr)
    rows.append(...t.baris.map(baris))
    table.append(head, rows)
    body.append(table)
  }
  foot.append(el('span', '', 'Daftar fitur ARA Innovation'), el('span', '', String(i + 2)))
  page.append(band, body, foot)
  document.body.append(page)
})
document.fonts.ready.then(() => (document.body.dataset.siap = '1'))
