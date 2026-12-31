function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw Error(message)
}
function fields(text: string) {
  const map = new Map<number, string>()
  for (let i = 0; i < text.length; ) {
    const header = text.slice(i, i + 4),
      tag = Number(header.slice(0, 2)),
      len = Number(header.slice(2))
    check(
      /^\d{4}$/.test(header) && len && i + 4 + len <= text.length && !map.has(tag),
      'Format QR rusak. Pindai ulang gambar utuh.',
    )
    map.set(tag, text.slice(i + 4, i + 4 + len))
    i += 4 + len
  }
  return map
}
function crc(text: string) {
  let n = 65535
  for (const c of new TextEncoder().encode(text)) {
    n ^= c << 8
    for (let i = 0; i < 8; i++) n = ((n << 1) ^ (n & 32768 ? 4129 : 0)) & 65535
  }
  return n.toString(16).padStart(4, '0').toUpperCase()
}
function encode(map: Map<number, string>) {
  const body =
    [...map]
      .filter(([k]) => k !== 63)
      .sort(([a], [b]) => a - b)
      .map(([k, v]) => String(k).padStart(2, '0') + String(v.length).padStart(2, '0') + v)
      .join('') + '6304'
  return body + crc(body)
}
export const sample = encode(
  new Map([
    [0, '01'],
    [1, '11'],
    [26, '0012ID.DEMO.TEST010812345678'],
    [52, '5411'],
    [53, '360'],
    [58, 'ID'],
    [59, 'ARASS & CO DEMO'],
    [60, 'BANDUNG'],
  ]),
)
export function parseQr(raw: string) {
  const text = raw.trim()
  check(text, 'Pilih gambar QRIS atau tempel kode.')
  check(!/^(https?:|tel:|\+?62|08)/i.test(text), 'Gunakan QRIS merchant, bukan tautan atau nomor HP.')
  check(text.startsWith('000201'), 'Kode bukan QRIS merchant.')
  check(text.length <= 500, 'Kode melebihi 500 karakter.')
  const m = fields(text)
  check(
    text.slice(-8, -4) === '6304' && crc(text.slice(0, -4)) === m.get(63),
    'Checksum QRIS tidak cocok. Gunakan gambar asli.',
  )
  check((!m.has(1) || m.get(1) === '11') && !m.has(54), 'Gunakan QRIS statis tanpa nominal.')
  const accounts = [...m].filter(([k]) => k >= 26 && k <= 51).map(([, v]) => fields(v))
  const provider = accounts.find((a) => a.get(0)?.trim())?.get(0)
  check(provider, 'Identitas penyedia tidak ditemukan.')
  check(/^\d{4}$/.test(m.get(52) ?? '') && m.get(52) !== '0000', 'Kategori merchant tidak valid.')
  check(m.get(58) === 'ID', 'Gunakan QRIS Indonesia.')
  check(!m.has(53) || m.get(53) === '360', 'Gunakan mata uang rupiah.')
  const name = m.get(59)?.trim()
  check(name, 'Nama merchant kosong.')
  const nmid = accounts.find((a) => a.get(0) === 'ID.CO.QRIS.WWW')?.get(2) ?? accounts[0]?.get(2)
  const label = [
    'BCA',
    'BRI',
    'BNI',
    'Mandiri',
    'BSI',
    'CIMB',
    'Permata',
    'Nobu',
    'BTPN',
    'Jago',
    'SeaBank',
    'Danamon',
    'Maybank',
    'OCBC',
    'BTN',
    'Mega',
    'Sinarmas',
    'DANA',
    'GoPay',
    'ShopeePay',
    'OVO',
    'LinkAja',
    'Midtrans',
    'Xendit',
    'DOKU',
    'Finpay',
    'Alto',
    'Artajasa',
    'Jalin',
    'Rintis',
  ].find((v) => provider.split('.').some((part) => part.toUpperCase() === v.toUpperCase()))
  return { text, name, provider: label ?? (provider === 'ID.CO.QRIS.WWW' ? 'QRIS Nasional' : provider), nmid }
}
export function dynamicQr(text: string, total: bigint) {
  const m = fields(parseQr(text).text)
  check(total > 0n && String(total).length <= 13, 'Nominal QRIS tidak valid.')
  const code = encode(m.set(1, '12').set(53, '360').set(54, String(total)))
  check(fields(code).get(54) === String(total) && code.length <= 512, 'Kode dinamis terlalu panjang.')
  return code
}
