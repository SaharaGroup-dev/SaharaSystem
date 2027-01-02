import QRCode from 'qrcode'
import { ensure } from '@ara/core/domain'
import { concat, utf, uint, pixelSignature, pixelCheck, type Seal } from './seal'
import { logoImage, type PaperData } from './paper'

const keyword = 'sahara.crypto.receipt\0'
function crc(data: Uint8Array) {
  let n = 0xffffffff
  for (const b of data) {
    n ^= b
    for (let i = 0; i < 8; i++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0)
  }
  return (n ^ 0xffffffff) >>> 0
}
function metadata(data: Uint8Array) {
  const view = new DataView(data.buffer, data.byteOffset, data.length)
  if (data.length < 8 || view.getUint32(0) !== 0x89504e47) return ''
  let token = ''
  for (let i = 8; i + 12 <= data.length; ) {
    const n = view.getUint32(i),
      end = i + n + 8
    ensure(end + 4 <= data.length, 'INVALID_IMAGE')
    if (view.getUint32(i + 4) === 0x74455874) {
      const text = new TextDecoder().decode(data.slice(i + 8, end))
      if (text.startsWith(keyword)) {
        ensure(!token && crc(data.subarray(i + 4, end)) === view.getUint32(end), 'INVALID_IMAGE')
        token = text.slice(keyword.length)
      }
    }
    i = end + 4
  }
  return token
}
const pixels = (image: ImageData, token: string) =>
  concat(
    utf('SAHARA-PNG-LSB-V1'),
    uint(image.width),
    uint(image.height),
    utf(token),
    new Uint8Array(image.data.buffer, image.width * 4),
  )
const bitIndex = (i: number) => Math.floor(i / 3) * 4 + (i % 3)
export async function signedPng(seal: Seal, p: PaperData) {
  const canvas = document.createElement('canvas')
  const rows = [...p.meta, ...p.items.map((i) => [i.name + ' · ' + i.detail, i.amount]), ...p.totals]
  ensure(rows.length < 225, 'Terlalu banyak baris. Gunakan PDF.')
  const logo = await logoImage(p.company),
    top = logo ? 104 : 0
  canvas.width = 800
  canvas.height = rows.length * 48 + 720 + top
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#3d2b1f'
  ctx.font = 'bold 34px sans-serif'
  if (logo) ctx.drawImage(logo, 40, 28, 190, 96)
  ctx.fillText(p.company, 40, 62 + top, 720)
  ctx.fillStyle = '#2a1712'
  ctx.font = 'bold 25px sans-serif'
  ctx.fillText(p.number + ' · LUNAS', 40, 112 + top, 720)
  let y = 174 + top
  for (const [left, right] of rows) {
    ctx.font = (left === 'Total' ? 'bold ' : '') + '23px sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(left!, 40, y, 423)
    ctx.textAlign = 'right'
    ctx.fillText(right!, 760, y, 280)
    y += 48
  }
  const qr = document.createElement('canvas')
  await QRCode.toCanvas(qr, seal.token, { margin: 4, scale: 6, errorCorrectionLevel: 'M' })
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(qr, 200, y, 400, 400)
  ctx.textAlign = 'center'
  ctx.font = '21px sans-serif'
  ctx.fillText('Scan via Verifier ARA Innovation (Petugas)', 400, y + 434)
  ctx.fillText(p.note, 400, y + 478)
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const packet = await pixelSignature(seal, pixels(image, seal.token))
  for (let i = 0; i < 560; i++) {
    const k = bitIndex(i)
    image.data[k] = (image.data[k]! & 254) | ((packet[i >> 3]! >> (7 - (i % 8))) & 1)
  }
  ctx.putImageData(image, 0, 0)
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(Error('INVALID_IMAGE')))),
  )
  const data = new Uint8Array(await blob.arrayBuffer())
  const chunk = concat(utf('tEXt' + keyword + seal.token))
  return new Blob(
    [concat(data.slice(0, -12), uint(chunk.length - 4), chunk, uint(crc(chunk)), data.slice(-12))],
    { type: 'image/png' },
  )
}
export async function scanImage(file: File) {
  ensure(file.size <= 12000000, 'INVALID_IMAGE')
  const meta = metadata(new Uint8Array(await file.arrayBuffer()))
  const bitmap = await createImageBitmap(file, { colorSpaceConversion: 'none' }).catch(() => {
    throw Error('INVALID_IMAGE')
  })
  const c = document.createElement('canvas')
  try {
    ensure(bitmap.width * bitmap.height <= 18000000, 'INVALID_IMAGE')
    c.width = bitmap.width
    c.height = bitmap.height
    c.getContext('2d')!.drawImage(bitmap, 0, 0)
  } finally {
    bitmap.close()
  }
  const image = c.getContext('2d')!.getImageData(0, 0, c.width, c.height)
  const packet = new Uint8Array(70)
  for (let i = 0; i < 560; i++)
    packet[i >> 3] = packet[i >> 3]! | ((image.data[bitIndex(i)]! & 1) << (7 - (i % 8)))
  const magic = new TextDecoder().decode(packet.slice(0, 4)) === 'SHST'
  const read = (await import('jsqr')).default
  const qr = read(image.data, c.width, c.height)?.data
  const token = meta || qr
  ensure(token, 'INVALID_IMAGE')
  const status =
    (meta && qr && meta !== qr) ||
    ((magic || meta) && (!magic || !(await pixelCheck(packet, pixels(image, token)))))
      ? 'PIXEL_TAMPERED'
      : magic
        ? 'INTACT'
        : 'RECOMPRESSED_OR_NONE'
  return { token, status }
}
