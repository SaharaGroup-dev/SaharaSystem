import { get, set, update } from 'idb-keyval'
import {
  blocked,
  canDocument,
  ensure,
  type Account,
  type DocumentKind,
  type Order,
  type State,
} from './domain.ts'

const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:'
export function base45(data: Uint8Array) {
  let result = ''
  for (let i = 0; i < data.length; i += 2) {
    const full = i + 1 < data.length
    let n = full ? data[i]! * 256 + data[i + 1]! : data[i]!
    for (let j = 0; j < (full ? 3 : 2); j++) {
      result += alphabet[n % 45]
      n = Math.floor(n / 45)
    }
  }
  return result
}
function decode(token: string) {
  ensure(token.startsWith('SHR1:') && token.length < 1200, 'MALFORMED_TOKEN')
  const out: number[] = []
  for (let i = 5; i < token.length; i += 3) {
    const chunk = token.slice(i, i + 3)
    const value = [...chunk].reverse().reduce((n, c) => {
      ensure(alphabet.includes(c), 'MALFORMED_TOKEN')
      return n * 45 + alphabet.indexOf(c)
    }, 0)
    ensure(chunk.length === 3 ? value <= 65535 : chunk.length === 2 && value < 256, 'MALFORMED_TOKEN')
    if (chunk.length === 3) out.push(value >> 8)
    out.push(value & 255)
  }
  return Uint8Array.from(out)
}
export const utf = (s: string) => new TextEncoder().encode(s)
export function concat(...data: Uint8Array[]) {
  const bytes = new Uint8Array(data.reduce((n, p) => n + p.length, 0))
  let offset = 0
  for (const part of data) {
    bytes.set(part, offset)
    offset += part.length
  }
  return bytes
}
const short = (n: number) => Uint8Array.of(n >> 8, n)
export const uint = (n: number) => Uint8Array.of(n >>> 24, n >>> 16, n >>> 8, n)
function variable(n: bigint) {
  ensure(n > 0n && n < 1n << 64n, 'INVALID_AMOUNT')
  const bytes = []
  while (n) {
    bytes.push(Number(n & 127n) | (n > 127n ? 128 : 0))
    n >>= 7n
  }
  return Uint8Array.from(bytes)
}
function field(text: string, max: number) {
  const value = utf(text)
  ensure(value.length > 0 && value.length <= max, 'INVALID_FIELD')
  return concat(Uint8Array.of(value.length), value)
}
class Reader {
  offset = 0
  data: Uint8Array
  constructor(data: Uint8Array) {
    this.data = data
  }
  take(n: number) {
    ensure(n >= 0 && this.offset + n <= this.data.length, 'MALFORMED_TOKEN')
    const start = this.offset
    this.offset += n
    return this.data.slice(start, this.offset)
  }
  num(n = 1) {
    return this.take(n).reduce((a, b) => a * 256 + b, 0)
  }
  text(max: number) {
    const length = this.num()
    ensure(length > 0 && length <= max, 'MALFORMED_TOKEN')
    return new TextDecoder('utf-8', { fatal: true }).decode(this.take(length))
  }
  variable() {
    let value = 0n
    for (let i = 0; i < 10; i++) {
      const b = this.num()
      value |= BigInt(b & 127) << BigInt(7 * i)
      if (!(b & 128)) {
        ensure(variable(value).length === i + 1, 'MALFORMED_TOKEN')
        return value
      }
    }
    throw Error('MALFORMED_TOKEN')
  }
  end() {
    ensure(this.offset === this.data.length, 'MALFORMED_TOKEN')
  }
}
const algo = { name: 'ECDSA', namedCurve: 'P-256' }
const suite = { name: 'ECDSA', hash: 'SHA-256' }
export const hash = async (data: Uint8Array) =>
  new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(data)))
const sign = async (key: CryptoKey, data: Uint8Array) =>
  new Uint8Array(await crypto.subtle.sign(suite, key, new Uint8Array(data)))
const check = (key: CryptoKey, sig: Uint8Array, data: Uint8Array) =>
  crypto.subtle.verify(suite, key, new Uint8Array(sig), new Uint8Array(data))
const generate = () => crypto.subtle.generateKey(algo, false, ['sign', 'verify']) as Promise<CryptoKeyPair>
const now = () => Math.floor(Date.now() / 1000)
type Device = {
  owner: number
  id: string
  expires: number
  cert: Uint8Array
  sig: Uint8Array
  key: CryptoKeyPair
  revoked?: boolean
}
type Root = { kid: number; key: CryptoKeyPair; devices: Device[]; revoked?: boolean }
export type Seal = {
  token: string
  kid: number
  owner: number
  key: string
  digest: string
  fingerprint: string
}
const scope = () => {
  const name = 'sahara-seal-session'
  const id = sessionStorage.getItem(name) ?? crypto.randomUUID()
  sessionStorage.setItem(name, id)
  return 'sahara/seals/' + id + '/'
}
function exclusive<T>(work: () => Promise<T>): Promise<T> {
  return navigator.locks.request(scope(), work) as Promise<T>
}
async function roots() {
  const list = await get<Root[]>(scope() + 'trust')
  if (list) return list
  const first: Root = { kid: 1, key: await generate(), devices: [] }
  await set(scope() + 'trust', [first])
  return [first]
}
export function trustSummary(actor: Account) {
  return exclusive(async () => {
    ensure(actor.active && !actor.archived && actor.role <= 4, 'Akses ditolak.')
    return (await roots()).map((r) => ({
      kid: r.kid,
      revoked: r.revoked,
      devices: r.devices
        .filter((d) => !actor.role || actor.id === d.owner)
        .map(({ id, owner, revoked, expires }) => ({ id, owner, revoked, expires })),
    }))
  })
}
export function manageTrust(
  actor: Account,
  kid: number,
  operation: 'rotate' | 'revoke' | 'device',
  id?: string,
) {
  return exclusive(async () => {
    const list = await roots(),
      root = list.find((r) => r.kid === kid)
    ensure(actor.active && !actor.archived && root && !root.revoked, 'Kunci tidak tersedia.')
    if (operation === 'device') {
      const device = root.devices.find((d) => d.id === id)
      ensure(device && (!actor.role || device.owner === actor.id), 'Akses ditolak.')
      device.revoked = true
    } else {
      ensure(actor.role === 0, 'Hanya Admin Pusat.')
      if (operation === 'revoke') root.revoked = true
      if (root === list[0]) list.unshift({ kid: root.kid + 1, key: await generate(), devices: [] })
      else ensure(operation === 'revoke', 'Kunci sudah diganti.')
    }
    await set(scope() + 'trust', list)
    await update<string[]>(scope() + 'events', (old) => [
      new Date().toISOString() + ' · ' + operation + ' · ' + (id ?? kid) + ' · ' + actor.id,
      ...(old ?? []),
    ])
  })
}
const domain = (type: string, kid: number, body: Uint8Array) =>
  concat(utf('SHR1-' + type + '\0'), short(kid), body)
async function deviceFor(root: Root, owner: number) {
  const saved = root.devices.find((d) => d.owner === owner && !d.revoked && d.expires > now())
  if (saved) return saved
  const key = await generate()
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', key.publicKey))
  const id = crypto.randomUUID().slice(0, 12),
    expires = now() + 30 * 86400
  const cert = concat(
    field('P' + owner, 16),
    field(id, 16),
    uint(now()),
    uint(expires),
    Uint8Array.of(2 + (raw[64]! & 1)),
    raw.slice(1, 33),
  )
  const device = {
    owner,
    id,
    expires,
    key,
    cert,
    sig: await sign(root.key.privateKey, domain('CERT', root.kid, cert)),
  }
  root.devices.push(device)
  return device
}
function docKey(owner: number, kind: DocumentKind, id: number, revision: number) {
  return [owner, kind, id, revision].join('/')
}
async function snapshot(o: Order, kind: DocumentKind) {
  const r = o.paymentRecord!
  ensure(r.total > 0n, 'ZERO_TOTAL_NOT_ALLOWED')
  const items = r.lines.map((l, i) => [o.lines[i]?.product, l.name, l.qty, l.price].join('|') + '\n').join('')
  const digest = (await hash(utf(items))).slice(0, 8)
  const method = ['Tunai', 'Transfer', 'QRIS', 'Nonkas'].indexOf(r.method) + 1
  const type = kind === 'invoice' ? 2 : o.pos ? 1 : 3
  let name = r.seller
  while (utf(name).length > 28) name = Array.from(name).slice(0, -1).join('')
  const body = concat(
    Uint8Array.of((type << 5) | 4, method),
    variable(BigInt(r.revision)),
    uint(Math.floor(r.paid / 1000)),
    variable(r.total),
    variable(BigInt(r.lines.length)),
    variable(BigInt(r.lines.reduce((n, l) => n + l.qty, 0))),
    field((kind === 'invoice' ? 'I' : 'S') + r.id, 24),
    field('P' + o.seller, 16),
    field(name, 28),
    digest,
  )
  return {
    body,
    digest: Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join(''),
    fingerprint: base45(await hash(body)),
  }
}
export function issueSeal(a: Account, o: Order, kind: DocumentKind) {
  return exclusive(async () => {
    ensure(
      canDocument(a, o, kind) && o.paymentRecord && o.paymentRecord.revision === o.revision,
      'Dokumen tidak tersedia.',
    )
    const { body, digest, fingerprint } = await snapshot(o, kind)
    const key = docKey(o.seller, kind, o.id, o.revision)
    const prior = await get<Seal>(scope() + key)
    if (prior) {
      ensure(prior.fingerprint === fingerprint, 'DUPLICATE_DOC_REV')
      await authenticate(prior.token)
      return prior
    }
    ensure(a.id === o.seller && a.role <= 4 && !blocked(a, 'pos'), 'Penjual belum menerbitkan segel.')
    const list = await roots(),
      root = list[0]!
    const device = o.pos && (o.queue || !navigator.onLine) ? await deviceFor(root, o.seller) : undefined
    if (device) await set(scope() + 'trust', list)
    const sig = await sign((device ?? root).key.privateKey, domain('DOC', root.kid, body))
    const token =
      'SHR1:' +
      base45(
        concat(
          Uint8Array.of(device ? 17 : 16),
          short(root.kid),
          short(body.length),
          body,
          device ? concat(short(device.cert.length), device.cert, device.sig) : new Uint8Array(),
          sig,
        ),
      )
    const seal = { token, kid: root.kid, owner: o.seller, key, digest, fingerprint }
    await set(scope() + key, seal)
    return seal
  })
}
async function authenticate(token: string) {
  const reader = new Reader(decode(token))
  const mode = reader.num(),
    kid = reader.num(2),
    body = reader.take(reader.num(2))
  ensure(mode === 16 || mode === 17, 'MALFORMED_TOKEN')
  const root = (await roots()).find((r) => r.kid === kid)
  ensure(root, 'UNTRUSTED_KEY')
  ensure(!root.revoked, 'ROOT_KEY_REVOKED')
  let key = root.key.publicKey,
    branch = ''
  if (mode === 17) {
    const cert = reader.take(reader.num(2)),
      signature = reader.take(64)
    ensure(await check(key, signature, domain('CERT', kid, cert)), 'INVALID_CERT_SIGNATURE')
    const r = new Reader(cert)
    branch = r.text(16)
    const readDevice = r.text(16),
      device = root.devices.find((d) => d.id === readDevice)
    const issued = r.num(4),
      expires = r.num(4)
    ensure(device && !device.revoked, 'CERT_REVOKED')
    ensure(issued <= now() && expires > now(), 'CERT_EXPIRED')
    const pub = r.take(33)
    r.end()
    const full = new Uint8Array(await crypto.subtle.exportKey('raw', device.key.publicKey))
    ensure(
      base45(pub) === base45(concat(Uint8Array.of(2 + (full[64]! & 1)), full.slice(1, 33))),
      'INVALID_CERT_SIGNATURE',
    )
    key = device.key.publicKey
  }
  const sig = reader.take(64)
  reader.end()
  ensure(await check(key, sig, domain('DOC', kid, body)), 'INVALID_SIGNATURE')
  const r = new Reader(body),
    flags = r.num(),
    method = r.num(),
    revision = Number(r.variable()),
    issued = r.num(4)
  const expiry = flags & 2 ? r.num(4) : 0
  const total = r.variable(),
    count = Number(r.variable()),
    qty = Number(r.variable()),
    number = r.text(24),
    seller = r.text(16),
    label = r.text(28),
    digest = r.take(8)
  r.end()
  ensure(!branch || branch === seller, 'INVALID_CERT_SIGNATURE')
  return {
    kid,
    mode,
    flags,
    method,
    revision,
    issued,
    expiry,
    total,
    count,
    qty,
    number,
    seller,
    label,
    digest,
    body,
  }
}
export async function pixelSignature(seal: Seal, data: Uint8Array) {
  const list = await roots()
  const root = list[0]!
  ensure(list.some((r) => r.kid === seal.kid && !r.revoked) && !root.revoked, 'ROOT_KEY_REVOKED')
  return concat(utf('SHST'), short(root.kid), await sign(root.key.privateKey, data))
}
export async function pixelCheck(packet: Uint8Array, data: Uint8Array) {
  const root = (await roots()).find((r) => r.kid === packet[4]! * 256 + packet[5]!)
  return !!root && (await check(root.key.publicKey, packet.slice(6), data))
}
export async function verifySeal(token: string, s: State, a: Account, pixels = '') {
  ensure(a.active && !a.archived && a.role <= 4 && !blocked(a, 'pos'), 'Akses ditolak.')
  const info = await authenticate(token)
  const id = Number(info.number.slice(1)),
    owner = Number(info.seller.slice(1))
  const kind = info.number.startsWith('I') ? 'invoice' : 'receipt'
  const o = s.orders.find((x) => x.id === id && x.seller === owner)
  ensure(!a.role || a.id === owner || o?.buyer === a.id, 'Dokumen di luar akses akun.')
  const registered = await get<Seal>(scope() + docKey(owner, kind, id, info.revision))
  let code = 'REGISTERED_OK'
  if (pixels === 'PIXEL_TAMPERED') code = pixels
  else if (o?.voidReason || o?.stage === 'Batal') code = 'VOID'
  else if (o?.refunded || o?.refunds?.length) code = 'REFUND'
  else if (o && o.revision !== info.revision) code = 'SUPERSEDED'
  else if (!registered || !o?.paymentRecord) code = 'NOT_FOUND_IN_SYSTEM'
  else if (
    registered.token !== token ||
    (await snapshot(o, kind)).fingerprint !== registered.fingerprint ||
    o.total !== info.total
  )
    code = 'DATA_MISMATCH'
  else if (info.expiry && info.expiry <= now()) code = 'DOCUMENT_EXPIRED'
  else if (o.queue === 'pending' || o.queue === 'conflict') code = 'UNSYNCED_OFFLINE_POS'
  else if (!o.paid || ((info.flags >> 2) & 7) !== 1) code = 'BELUM_LUNAS'
  if (['NOT_FOUND_IN_SYSTEM', 'DATA_MISMATCH', 'PIXEL_TAMPERED'].includes(code))
    await update<string[]>(scope() + 'events', (old) => [
      new Date().toISOString() + ' · ' + code + ' · ' + info.number,
      ...(old ?? []),
    ])
  return {
    code,
    info,
    items: registered && navigator.onLine && code === 'REGISTERED_OK' ? o?.paymentRecord?.lines : undefined,
  }
}
export const sealEvents = async (a: Account) =>
  a.role === 0 ? ((await get<string[]>(scope() + 'events')) ?? []) : []
