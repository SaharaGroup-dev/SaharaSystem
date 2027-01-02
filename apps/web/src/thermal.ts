import QRCode from 'qrcode'
import type { Order } from '@ara/core/domain'
import { logoImage } from './paper'
export function thermalLines(o: Order, width: 32 | 48) {
  const r = o.paymentRecord!
  const lines: string[] = []
  function line(value: string) {
    const text = value
      .replace(/[—–]/g, '-')
      .replace(/•/g, '*')
      .replace(/×/g, 'x')
      .replace(/[’‘]/g, "'")
      .replace(/[”“]/g, '"')
      .replace(/✓/g, '[OK]')
      .replace(/✗/g, '[X]')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^ -~]/g, ' ')
      .trim()
    for (let i = 0; i < text.length; i += width) lines.push(text.slice(i, i + width))
  }
  function pair(label: string, amount: bigint) {
    const money = 'Rp' + amount.toLocaleString('id-ID')
    if (label.length + money.length >= width) {
      line(label)
      line(money)
    } else line(label + money.padStart(width - label.length))
  }
  line(o.voidReason ? '*** VOID ***' : '*** SALINAN ***')
  line(r.company)
  line(r.seller)
  line('Struk #' + r.id + ' / ' + r.method)
  line(new Date(r.paid).toLocaleString('id-ID'))
  line('-'.repeat(width))
  for (const l of r.lines) {
    line(l.name)
    pair(l.qty + ' x ' + l.price, l.price * BigInt(l.qty))
  }
  line('-'.repeat(width))
  if (r.discount) pair('Potongan', -r.discount)
  if (r.fee) pair('Ongkir', r.fee)
  if (r.credit) pair('Voucher', -r.credit)
  pair('Total', r.total)
  if (r.method === 'Tunai' && r.cash) {
    pair('Tunai', r.cash)
    pair('Kembali', r.cash - r.total)
  }
  if (o.voidReason) line('Dibatalkan: ' + o.voidReason)
  return lines
}
export type PrintStyle = {
  qr: 'raster' | 'native' | 'none'
  header: number
  body: number
  total: number
  footer: number
}
export const defaultStyle: PrintStyle = { qr: 'raster', header: 1, body: 0, total: 1, footer: 0 }
function qrBytes(text: string, scale: number, native: boolean) {
  if (native) {
    const bytes = new TextEncoder().encode(text)
    return [
      29,
      40,
      107,
      4,
      0,
      49,
      65,
      50,
      0,
      29,
      40,
      107,
      3,
      0,
      49,
      67,
      scale,
      29,
      40,
      107,
      (bytes.length + 3) & 255,
      (bytes.length + 3) >> 8,
      49,
      80,
      48,
      ...bytes,
      29,
      40,
      107,
      3,
      0,
      49,
      81,
      48,
    ]
  }
  const matrix = QRCode.create(text).modules
  scale = Math.min(scale, Math.floor((scale === 4 ? 384 : 576) / (matrix.size + 8)))
  const dots = (matrix.size + 8) * scale,
    stride = Math.ceil(dots / 8)
  const raster = new Uint8Array(dots * stride)
  for (let y = 0; y < dots; y++)
    for (let x = 0; x < dots; x++) {
      const row = Math.floor(y / scale) - 4,
        col = Math.floor(x / scale) - 4
      if (row >= 0 && row < matrix.size && col >= 0 && col < matrix.size && matrix.get(row, col)) {
        const i = y * stride + (x >> 3)
        raster[i] = raster[i]! | (128 >> x % 8)
      }
    }
  return [29, 118, 48, 0, stride, 0, dots % 256, dots >> 8, ...raster]
}
/** Logo sebagai titik hitam putih. Printer yang tidak bisa mencetak gambar tidak menerimanya. */
export async function thermalLogo(o: Order, style: PrintStyle) {
  const image = style.qr === 'raster' && (await logoImage(o.paymentRecord?.company ?? ''))
  if (!image) return
  const wide = 192,
    high = 97,
    canvas = document.createElement('canvas')
  canvas.width = wide
  canvas.height = high
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(image, 0, 0, wide, high)
  const { data } = ctx.getImageData(0, 0, wide, high),
    raster = new Uint8Array((wide / 8) * high)
  for (let i = 0; i < wide * high; i++) if (data[i * 4]! < 150) raster[i >> 3] = raster[i >> 3]! | (128 >> i % 8)
  return [27, 97, 1, 29, 118, 48, 0, wide / 8, 0, high, 0, ...raster, 10, 27, 97, 0]
}
export function thermalBytes(o: Order, width: 32 | 48, style = defaultStyle, token?: string, logo: number[] = []) {
  const stream = [27, 64, ...logo]
  const encoder = new TextEncoder()
  const lines = thermalLines(o, width)
  for (const [index, line] of lines.entries()) {
    const size =
      index < 2
        ? style.header
        : line.startsWith('Total')
          ? style.total
          : index === lines.length - 1
            ? style.footer
            : style.body
    const cols = size === 17 ? width / 2 : width
    stream.push(29, 33, size)
    const text = line.trim().replace(/ +Rp/, ' Rp')
    const value = cols === width ? line : /^-+$/.test(line) ? '-'.repeat(cols) : text
    for (let i = 0; i < value.length; i += cols) stream.push(...encoder.encode(value.slice(i, i + cols)), 10)
  }
  stream.push(29, 33, 0)
  if (token && style.qr !== 'none') {
    stream.push(
      27,
      97,
      1,
      ...qrBytes(token, width === 32 ? 4 : 5, style.qr === 'native'),
      10,
      27,
      97,
      0,
    )
    stream.push(...encoder.encode('Scan via Verifier ARA Innovation\n(Petugas)\n'))
  }
  return Uint8Array.from([...stream, 10, 10, 10, 29, 86, 0])
}
/** Slip uji: memastikan lebar kertas, huruf, dan pemotong sebelum dipakai berjualan. */
export function testBytes(width: 32 | 48, name: string) {
  const text = [
    '*** UJI CETAK ***',
    name.normalize('NFKD').replace(/[^ -~]/g, ''),
    'Kertas ' + (width === 32 ? 58 : 80) + ' mm',
    '-'.repeat(width),
    'Garis di atas harus satu baris penuh.',
  ]
  const lines = text.flatMap((x) => x.match(new RegExp('.{1,' + width + '}', 'g')) ?? [])
  return Uint8Array.from([27, 64, ...new TextEncoder().encode(lines.join('\n')), 10, 10, 10, 10, 29, 86, 0])
}
export async function thermalFile(o: Order, width: 32 | 48, style = defaultStyle, token?: string) {
  const data = thermalBytes(o, width, style, token, await thermalLogo(o, style))
  const url = URL.createObjectURL(new Blob([data], { type: 'application/octet-stream' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'struk-' + o.id + '-' + (width === 32 ? 58 : 80) + 'mm.bin'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
