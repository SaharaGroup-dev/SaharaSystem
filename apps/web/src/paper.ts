import { currency, type PaymentRecord, type DocumentKind } from './domain'

export const documentName = (kind: DocumentKind) => (kind === 'receipt' ? 'Struk' : 'Invoice')
export const documentTime = (t: number) =>
  new Date(t).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }) + ' WIB'

export function paperData(record: PaymentRecord, kind: DocumentKind, created: number) {
  const r = record,
    receipt = kind === 'receipt'
  const meta: [string, string][] = [
    ['Penjual', r.seller],
    ['Pembeli', r.customer],
  ]
  if (!receipt) {
    meta.push(['Tanggal terbit', documentTime(r.issued)])
    if (r.address) meta.push(['Alamat', r.address])
    if (r.method === 'Transfer' && r.bank) meta.push(['Rekening', r.bank])
  }
  meta.push(['Pembayaran', r.method], ['Lunas pada', documentTime(r.paid)])
  const totals: [string, string][] = [
    ['Subtotal', currency(r.lines.reduce((sum, l) => sum + BigInt(l.qty) * l.price, 0n))],
  ]
  if (r.discount) totals.push(['Potongan', '-' + currency(r.discount)])
  if (r.credit) totals.push(['Voucher', '-' + currency(r.credit)])
  if (r.fee) totals.push(['Ongkir', currency(r.fee)])
  totals.push(['Total', currency(r.total)])
  if (receipt && r.method === 'Tunai' && r.cash != null)
    totals.push(['Tunai', currency(r.cash)], ['Kembalian', currency(r.cash - r.total)])
  return {
    receipt,
    company: r.company,
    number: documentName(kind) + ' #' + r.id + ' · v' + r.revision,
    filename: documentName(kind) + '-' + r.id + '-v' + r.revision + '.pdf',
    meta,
    totals,
    items: r.lines.map((l) => ({
      name: l.name,
      detail: l.qty + ' × ' + currency(l.price),
      amount: currency(l.price * BigInt(l.qty)),
    })),
    footer: 'PDF dibuat ' + documentTime(created),
    note: 'Simulasi lokal · ' + r.source,
  }
}
export type PaperData = ReturnType<typeof paperData>

export async function makePdf(p: PaperData, qr?: string) {
  const { default: Document } = await import('pdfkit/js/pdfkit.standalone.js')
  const narrow = p.receipt
  const [width, height] = narrow ? ([227, 640] as const) : ([595.28, 841.89] as const)
  const margin = narrow ? 14 : 42,
    content = width - 2 * margin
  const font = narrow ? 9 : 11
  const pdf = new Document({ size: [width, height], margin: 0 })
  return new Promise<Blob>((resolve, reject) => {
    const chunks: ArrayBuffer[] = []
    pdf.on('data', (b) => chunks.push(new Uint8Array(b).buffer))
    pdf.on('error', reject)
    pdf.on('end', () => resolve(new Blob(chunks, { type: 'application/pdf' })))
    let y = margin
    const style = (size: number, bold = false, color = '#2a1712') =>
      pdf
        .font(bold ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(size)
        .fillColor(color)
    function room(h: number) {
      if (y + h <= height - margin) return
      pdf.addPage()
      y = margin
      style(font, true).text(p.number + ' · Lanjutan', margin, y, { width: content })
      y += font + 12
    }
    function line(value: string, size = font, bold = false, color = '#2a1712') {
      const h = style(size, bold).heightOfString(value, { width: content }) + 4
      room(h)
      style(size, bold, color).text(value, margin, y, { width: content, align: narrow ? 'center' : 'left' })
      y += h
    }
    function rule() {
      room(12)
      pdf.rect(margin, y + 3, content, 0.6).fill('#e0d3c4')
      y += 12
    }
    function pair(left: string, right: string, bold = false, meta = false) {
      const size = bold ? font + 2 : font
      const leftWidth = content * (meta ? 0.37 : 0.58) - 4,
        rightWidth = content - leftWidth - 8
      const h =
        Math.max(
          style(size, bold).heightOfString(left, { width: leftWidth }),
          pdf.heightOfString(right, { width: rightWidth }),
        ) + 7
      room(h)
      style(size, bold).text(left, margin, y, { width: leftWidth })
      pdf.text(right, width - margin - rightWidth, y, { width: rightWidth, align: 'right' })
      y += h
    }
    line(p.company, font + 3, true)
    line(p.number, font + (narrow ? 2 : 9), true)
    line('LUNAS', font, true, '#1f6b45')
    rule()
    for (const [label, value] of p.meta) pair(label, value, false, true)
    rule()
    for (const item of p.items) pair(item.name + '\n' + item.detail, item.amount)
    rule()
    for (const [label, value] of p.totals) pair(label, value, label === 'Total')
    room(55)
    if (!narrow) y = height - margin - 46
    rule()
    line(p.note, font - 1)
    line(p.footer, font - 1)
    if (qr) {
      room(155)
      pdf.image(qr, (width - 124) / 2, y, { width: 124 })
      y += 128
      style(8, false).text('Scan via Verifier ARASS & Co (Petugas)', margin, y, {
        width: content,
        align: 'center',
      })
    }
    pdf.end()
  })
}
