import { ensure, normalizedPhone, personas, type State } from './domain'
import { memberHeaders, memberKinds } from './accounts'

/** Baca lembar pertama sebagai teks. Judul kolom harus sama supaya isian tidak tertukar. */
export async function readRows(file: File, headers: readonly string[], empty: string) {
  ensure(file.size < 4000000, 'Berkas lebih dari 4 MB.')
  const { Workbook } = await import('exceljs'),
    book = new Workbook()
  await book.xlsx.load(await file.arrayBuffer()).catch(() => {
    throw Error('Berkas tidak terbaca. Simpan ulang sebagai .xlsx.')
  })
  const sheet = book.worksheets[0]!
  ensure(sheet.rowCount <= 1001, 'Paling banyak 1.000 baris sekali impor.')
  const values: string[][] = []
  sheet.eachRow((row) => {
    const cells = headers.map((_, i) => row.getCell(i + 1).text.trim())
    if (cells.some(Boolean)) values.push(cells)
  })
  ensure(
    sheet.columnCount === headers.length && values.shift()?.join('|') === headers.join('|'),
    'Judul kolom berbeda. Kolom yang dibutuhkan: ' + headers.join(', ') + '.',
  )
  ensure(values.length, empty)
  return values
}
export function saveFile(name: string, content: BlobPart) {
  const url = URL.createObjectURL(new Blob([content]))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 15000)
}
/** Template dengan pilihan jenis mitra, kolom nomor bertipe teks, petunjuk, dan daftar pengundang. */
export async function memberTemplate(s: State) {
  const { Workbook } = await import('exceljs')
  const book = new Workbook()
  const head = (sheet: ReturnType<typeof book.addWorksheet>) => {
    const row = sheet.getRow(1)
    row.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF00664D' } }
    row.height = 22
    sheet.views = [{ state: 'frozen', ySplit: 1 }]
  }
  const main = book.addWorksheet('Mitra')
  main.addRow([...memberHeaders])
  ;[26, 20, 30, 16, 20, 40].forEach((width, i) => (main.getColumn(i + 1).width = width))
  head(main)
  // Teks menjaga angka nol di depan nomor.
  for (const i of [2, 5]) main.getColumn(i).numFmt = '@'
  for (let row = 2; row <= 501; row++)
    main.getCell(row, 4).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: ['"' + memberKinds.join(',') + '"'],
      showErrorMessage: true,
      errorTitle: 'Jenis mitra',
      error: 'Pilih Terafiliasi atau Independen.',
    }
  const guide = book.addWorksheet('Petunjuk')
  guide.addRows([
    ['Kolom', 'Cara mengisi', 'Contoh'],
    ['Nama lengkap', 'Sesuai identitas.', 'Sinta Ayu'],
    ['Nomor WhatsApp', 'Satu nomor untuk satu akun.', '081234567890'],
    ['Email', 'Dipakai untuk membuat kata sandi. Selama simulasi harus berakhiran .test atau .invalid.', 'sinta@contoh.test'],
    ['Jenis mitra', 'Terafiliasi berada di bawah cabang. Independen langsung ke pusat.', 'Terafiliasi'],
    [
      'Nomor pengundang',
      'Wajib untuk Terafiliasi. Ambil dari lembar Pengundang, atau nomor mitra lain di berkas ini. Kosongkan untuk Independen.',
      '081200001002',
    ],
    ['Alamat', 'Alamat lengkap untuk pengiriman.', 'Jl. Melati 12, Solo'],
    [],
    ['Isi data di lembar Mitra mulai baris 2. Jangan mengubah judul kolom. Paling banyak 1.000 baris.'],
    ['Jangan menulis kata sandi. Setiap pemilik membuatnya sendiri lewat tautan aktivasi.'],
    ['Agen otomatis menjadi Leader setelah punya anggota.'],
  ])
  ;[22, 80, 24].forEach((width, i) => (guide.getColumn(i + 1).width = width))
  guide.getColumn(2).alignment = { wrapText: true, vertical: 'top' }
  guide.getColumn(3).numFmt = '@'
  head(guide)
  const list = book.addWorksheet('Pengundang')
  list.addRow(['Nomor WhatsApp', 'Nama', 'Peran', 'Cabang'])
  for (const x of s.accounts.filter((x) => [2, 3].includes(x.role) && x.active && !x.archived))
    list.addRow([normalizedPhone(x.phone).replace(/^62/, '0'), x.name, personas[x.role], x.branch])
  ;[20, 28, 20, 18].forEach((width, i) => (list.getColumn(i + 1).width = width))
  list.getColumn(1).numFmt = '@'
  head(list)
  return book.xlsx.writeBuffer()
}
