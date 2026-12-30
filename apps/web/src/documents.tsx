import { useEffect, useState } from 'react'
import { currency, fmt, type Order } from './domain'
import { useScreen } from './ui'

async function invoiceDocument(order: Order, company: string) {
  const { default: Document } = await import('pdfkit/js/pdfkit.standalone.js')
  const doc = new Document({ size: 'A4', margin: 48 })
  return new Promise<Blob>((resolve, reject) => {
    const chunks: ArrayBuffer[] = []
    doc.on('data', (b) => chunks.push(new Uint8Array(b).buffer))
    doc.on('error', reject)
    doc.on('end', () => resolve(new Blob(chunks, { type: 'application/pdf' })))
    doc.fontSize(20).text(company).moveDown()
    doc
      .fontSize(14)
      .text((order.pos ? 'Struk ' : 'Invoice ') + '#' + order.id + ' / v' + order.revision)
      .moveDown()
    doc.fontSize(11).text(fmt(order.time) + ' | ' + order.source + ' | ' + order.stage)
    doc
      .text(
        'Penjual ' +
          (order.sellerLabel ??
            (order.seller === 0 ? 'Pusat' : order.seller === 1 ? 'Cabang Solo' : 'Mitra')),
      )
      .moveDown()
    order.lines.forEach((l) =>
      doc.text(
        l.name + '    ' + l.qty + ' x ' + currency(l.price) + '    ' + currency(l.price * BigInt(l.qty)),
      ),
    )
    doc
      .moveDown()
      .text('Potongan ' + currency(order.discount + order.credit))
      .text('Ongkir ' + currency(order.fee))
    doc
      .fontSize(15)
      .text('Total ' + currency(order.total))
      .moveDown()
    doc.fontSize(11).text(order.method)
    if (order.method === 'Transfer') doc.text(order.bank)
    if (order.address) doc.text(order.address)
    doc.moveDown().text('Simulasi lokal. Jangan melakukan transfer nyata.')
    doc.end()
  })
}
async function renderCopy(order: Order, company: string) {
  const lines = [
    company,
    (order.pos ? 'Struk ' : 'Invoice ') + '#' + order.id + ' · v' + order.revision,
    fmt(order.issued ?? order.time) + ' · ' + order.method + ' · ' + order.stage,
    order.sellerLabel ?? (order.seller ? 'Mitra' : 'Pusat'),
    ...order.lines.flatMap((x) => [
      x.name,
      x.qty + ' × ' + currency(x.price) + '     ' + currency(x.price * BigInt(x.qty)),
    ]),
    'Ongkir ' + currency(order.fee),
    'Potongan ' + currency(order.discount + order.credit),
    'Total ' + currency(order.total),
    order.method === 'Transfer'
      ? order.bank
      : order.method === 'Nonkas'
        ? 'Pelunasan nonkas'
        : 'Pembayaran tunai',
    'Simulasi lokal · Jangan melakukan transfer nyata',
  ]
  await document.fonts.ready
  const canvas = document.createElement('canvas')
  canvas.width = 900
  canvas.height = lines.length * 52 + 92
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Gambar tidak tersedia.')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  lines.forEach((t, i) => {
    ctx.fillStyle = i < 2 ? '#00664d' : '#172d27'
    ctx.font = (i < 2 ? 'bold 33px' : '24px') + ' Inter, sans-serif'
    ctx.fillText(t, 48, 76 + i * 52, 802)
  })
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(Error('Gambar gagal.'))), 'image/png'),
  )
}
export function InvoiceActions({ order }: { order: Order }) {
  const { s, show, say } = useScreen()
  const [url, setUrl] = useState('')
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )
  const file = (order.pos ? 'Struk' : 'Invoice') + '-' + order.id + '-v' + order.revision + '.pdf'
  async function open(download: boolean) {
    try {
      const u = url || URL.createObjectURL(await invoiceDocument(order, s.company))
      setUrl(u)
      if (download) {
        const link = document.createElement('a')
        link.href = u
        link.download = file
        link.click()
      } else
        show(
          'Pratinjau dokumen',
          <>
            <object type="application/pdf" data={u} width="100%" height="440">
              <p>Pratinjau PDF tidak tersedia di perangkat ini.</p>
            </object>
            <a href={u} download={file}>
              Unduh PDF
            </a>
          </>,
        )
    } catch {
      say('PDF gagal dibuat. Coba lagi atau pilih Cetak / PDF.')
    }
  }
  async function copy() {
    try {
      const image = renderCopy(order, s.company)
      if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': image })])
          say('Gambar disalin.')
          return
        } catch {
          /* Sediakan unduhan ketika izin tidak tersedia. */
        }
      }
      const link = document.createElement('a')
      link.href = URL.createObjectURL(await image)
      link.download = file.replace('.pdf', '.png')
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 10000)
      say('Salin tidak tersedia. Gambar diunduh.')
    } catch {
      say('Gambar gagal dibuat. Gunakan PDF.')
    }
  }
  return (
    <>
      <button className="btn" onClick={() => void copy()}>
        Salin gambar
      </button>
      <button className="btn" onClick={() => void open(false)}>
        Pratinjau PDF
      </button>
      <button className="btn" onClick={() => void open(true)}>
        Unduh PDF
      </button>
    </>
  )
}
