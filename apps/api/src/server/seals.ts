import { webcrypto } from 'node:crypto'
import { blocked, canDocument, ensure, type Account, type DocumentKind, type Order, type State } from '@ara/core/domain'
import { log } from '@ara/core/audit'
import { owner, type Session } from './access'
import { open, seal as lock } from './crypto'
import { query, type Row } from './db'
import { change, read } from './store'

/* Segel SHR1: isi ringkas nota, ditandatangani ECDSA P-256 oleh server. Kunci privat tidak pernah keluar dari sini. */
const { subtle } = webcrypto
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
function unpack(token: string) {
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
  return Buffer.from(out)
}
const text = (s: string) => Buffer.from(s, 'utf8')
const short = (n: number) => Buffer.from([n >> 8, n & 255])
const uint = (n: number) => Buffer.from([n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255])
function variable(n: bigint) {
  ensure(n > 0n && n < 1n << 64n, 'INVALID_AMOUNT')
  const bytes: number[] = []
  while (n) {
    bytes.push(Number(n & 127n) | (n > 127n ? 128 : 0))
    n >>= 7n
  }
  return Buffer.from(bytes)
}
function field(value: string, max: number) {
  const bytes = text(value)
  ensure(bytes.length > 0 && bytes.length <= max, 'INVALID_FIELD')
  return Buffer.concat([Buffer.from([bytes.length]), bytes])
}
class Reader {
  offset = 0
  constructor(readonly data: Buffer) {}
  take(n: number) {
    ensure(n >= 0 && this.offset + n <= this.data.length, 'MALFORMED_TOKEN')
    this.offset += n
    return this.data.subarray(this.offset - n, this.offset)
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
        ensure(value > 0n && variable(value).length === i + 1, 'MALFORMED_TOKEN')
        return value
      }
    }
    throw new Error('MALFORMED_TOKEN')
  }
  end() {
    ensure(this.offset === this.data.length, 'MALFORMED_TOKEN')
  }
}

const algo = { name: 'ECDSA', namedCurve: 'P-256' },
  suite = { name: 'ECDSA', hash: 'SHA-256' }
type Key = { id: number; publicKey: webcrypto.CryptoKey; sealed: string; revoked: boolean; retired: boolean }
async function keys(): Promise<Key[]> {
  const rows = await query<Row[]>('SELECT * FROM signing_keys ORDER BY id DESC')
  return Promise.all(
    rows.map(async (x) => ({
      id: Number(x.id),
      publicKey: await subtle.importKey('spki', Buffer.from(String(x.public_key), 'base64url'), algo, true, ['verify']),
      sealed: String(x.private_enc),
      revoked: x.revoked_at !== null,
      retired: x.retired_at !== null,
    })),
  )
}
async function create() {
  const pair = (await subtle.generateKey(algo, true, ['sign', 'verify'])) as webcrypto.CryptoKeyPair
  const publicKey = Buffer.from(await subtle.exportKey('spki', pair.publicKey)).toString('base64url'),
    privateKey = Buffer.from(await subtle.exportKey('pkcs8', pair.privateKey)).toString('base64url')
  await query('INSERT INTO signing_keys(public_key,private_enc) VALUES(?,?)', [publicKey, lock(privateKey, 'segel')])
}
async function active() {
  const find = async () => (await keys()).find((k) => !k.revoked && !k.retired)
  let key = await find()
  if (!key) {
    await create()
    key = await find()
  }
  return key!
}
const sign = async (key: Key, data: Buffer) =>
  Buffer.from(
    await subtle.sign(
      suite,
      await subtle.importKey('pkcs8', Buffer.from(open(key.sealed, 'segel'), 'base64url'), algo, false, ['sign']),
      new Uint8Array(data),
    ),
  )
const check = (key: Key, signature: Buffer, data: Buffer) =>
  subtle.verify(suite, key.publicKey, new Uint8Array(signature), new Uint8Array(data))
const hash = async (data: Buffer) => Buffer.from(await subtle.digest('SHA-256', new Uint8Array(data)))
const scoped = (type: string, kid: number, body: Buffer) => Buffer.concat([text('SHR1-' + type + '\0'), short(kid), body])

async function snapshot(o: Order, kind: DocumentKind) {
  const r = o.paymentRecord!
  ensure(r.total > 0n, 'ZERO_TOTAL_NOT_ALLOWED')
  const items = r.lines.map((l, i) => [o.lines[i]?.product, l.name, l.qty, l.price].join('|') + '\n').join('')
  const digest = (await hash(text(items))).subarray(0, 8)
  let name = r.seller
  while (text(name).length > 28) name = Array.from(name).slice(0, -1).join('')
  const body = Buffer.concat([
    Buffer.from([((kind === 'invoice' ? 2 : o.pos ? 1 : 3) << 5) | 4, ['Tunai', 'Transfer', 'QRIS', 'Nonkas'].indexOf(r.method) + 1]),
    variable(BigInt(r.revision)),
    uint(Math.floor(r.paid / 1000)),
    variable(r.total),
    variable(BigInt(r.lines.length)),
    variable(BigInt(r.lines.reduce((n, l) => n + l.qty, 0))),
    field((kind === 'invoice' ? 'I' : 'S') + r.id, 24),
    field('P' + o.seller, 16),
    field(name, 28),
    digest,
  ])
  return { body, digest: digest.toString('hex'), fingerprint: base45(await hash(body)) }
}
const docOf = (o: Pick<Order, 'seller' | 'id' | 'revision'>, kind: DocumentKind) => [o.seller, kind, o.id, o.revision].join('/')
const copy = (o: Order) => structuredClone(o)

export async function issueSeal(who: Session, order: number, kind: DocumentKind) {
  const o = await read((s) => {
    const a = owner(s, who),
      x = s.orders.find((v) => v.id === order)
    ensure(x && canDocument(a, x, kind) && x.paymentRecord?.revision === x.revision, 'Dokumen tidak tersedia.')
    return copy(x)
  })
  const doc = docOf(o, kind),
    { body, digest, fingerprint } = await snapshot(o, kind)
  const saved = async () => (await query<Row[]>('SELECT token,kid,digest,fingerprint FROM seals WHERE doc=?', [doc]))[0]
  if (!(await saved())) {
    const key = await active()
    const token =
      'SHR1:' + base45(Buffer.concat([Buffer.from([16]), short(key.id), short(body.length), body, await sign(key, scoped('DOC', key.id, body))]))
    await query('INSERT IGNORE INTO seals(doc,token,kid,digest,fingerprint) VALUES(?,?,?,?,?)', [doc, token, key.id, digest, fingerprint])
  }
  const x = (await saved())!
  ensure(x.fingerprint === fingerprint, 'DUPLICATE_DOC_REV')
  await authenticate(String(x.token))
  return { token: String(x.token), kid: Number(x.kid), owner: o.seller, key: doc, digest, fingerprint }
}
async function authenticate(token: string) {
  const reader = new Reader(unpack(token))
  const mode = reader.num(),
    kid = reader.num(2),
    body = reader.take(reader.num(2)),
    signature = reader.take(64)
  reader.end()
  ensure(mode === 16, 'MALFORMED_TOKEN')
  const key = (await keys()).find((k) => k.id === kid)
  ensure(key, 'UNTRUSTED_KEY')
  ensure(!key.revoked, 'ROOT_KEY_REVOKED')
  ensure(await check(key, signature, scoped('DOC', kid, body)), 'INVALID_SIGNATURE')
  const r = new Reader(body)
  const info = {
    kid, mode, flags: r.num(), method: r.num(), revision: Number(r.variable()), issued: r.num(4), expiry: 0, total: r.variable(),
    count: Number(r.variable()), qty: Number(r.variable()), number: r.text(24), seller: r.text(16), label: r.text(28),
    digest: r.take(8).toString('hex'),
  }
  r.end()
  return info
}
const mayVerify = (a: Account) => ensure(a.role <= 4 && !blocked(a, 'pos'), 'Akses ditolak.')
export async function verifySeal(who: Session, token: string, tampered: boolean) {
  await read((s) => mayVerify(owner(s, who)))
  const info = await authenticate(token),
    id = Number(info.number.slice(1)),
    seller = Number(info.seller.slice(1)),
    kind = info.number.startsWith('I') ? 'invoice' : 'receipt'
  const o = await read((s: State) => {
    const a = owner(s, who),
      x = s.orders.find((v) => v.id === id && v.seller === seller)
    ensure(!a.role || a.id === seller || x?.buyer === a.id, 'Dokumen di luar akses akun.')
    return x && copy(x)
  })
  const [registered] = await query<Row[]>('SELECT token,fingerprint FROM seals WHERE doc=?', [
    docOf({ seller, id, revision: info.revision }, kind),
  ])
  let code = 'REGISTERED_OK'
  if (tampered) code = 'PIXEL_TAMPERED'
  else if (o?.voidReason || o?.stage === 'Batal') code = 'VOID'
  else if (o?.refunded || o?.refunds?.length) code = 'REFUND'
  else if (o && o.revision !== info.revision) code = 'SUPERSEDED'
  else if (!registered || !o?.paymentRecord) code = 'NOT_FOUND_IN_SYSTEM'
  else if (registered.token !== token || (await snapshot(o, kind)).fingerprint !== registered.fingerprint || o.total !== info.total)
    code = 'DATA_MISMATCH'
  else if (!o.paid || ((info.flags >> 2) & 7) !== 1) code = 'BELUM_LUNAS'
  if (['NOT_FOUND_IN_SYSTEM', 'DATA_MISMATCH', 'PIXEL_TAMPERED'].includes(code))
    await change((s) => log(s, s.accounts[who.id], 'Segel bermasalah', info.number, { after: code }))
  return { code, info, items: code === 'REGISTERED_OK' ? o?.paymentRecord?.lines : undefined }
}
export async function trust(who: Session) {
  await read((s) => mayVerify(owner(s, who)))
  return (await keys()).map(({ id, revoked, retired }) => ({ kid: id, revoked, retired }))
}
export async function manageTrust(who: Session, kid: number, action: 'rotate' | 'revoke') {
  await change(async (s, link) => {
    const a = owner(s, who)
    ensure(a.role === 0, 'Hanya Admin Pusat.')
    const { affectedRows } = await link.query(
      action === 'revoke'
        ? 'UPDATE signing_keys SET revoked_at=CURRENT_TIMESTAMP(3) WHERE id=? AND revoked_at IS NULL'
        : 'UPDATE signing_keys SET retired_at=CURRENT_TIMESTAMP(3) WHERE id=? AND revoked_at IS NULL AND retired_at IS NULL',
      [kid],
    )
    ensure(affectedRows, 'Kunci sudah diganti.')
    log(s, a, action === 'revoke' ? 'Cabut kunci segel' : 'Ganti kunci segel', 'Kunci ' + kid)
  })
  await active()
  return trust(who)
}
/** Gambar struk ditandatangani lewat sidiknya, dengan awalan sendiri supaya tidak bisa menjadi segel dokumen. */
const picture = /^[a-f0-9]{64}$/
export async function signPicture(who: Session, doc: string, digest: string) {
  ensure(picture.test(digest), 'INVALID_IMAGE')
  const [kind, id] = [doc.split('/')[1], Number(doc.split('/')[2])]
  await read((s) => {
    const a = owner(s, who),
      o = s.orders.find((x) => x.id === id)
    ensure(o && (kind === 'invoice' || kind === 'receipt') && canDocument(a, o, kind), 'Dokumen tidak tersedia.')
  })
  const key = await active()
  return { kid: key.id, tanda: (await sign(key, scoped('PIXEL', key.id, Buffer.from(digest, 'hex')))).toString('base64url') }
}
export async function checkPicture(who: Session, kid: number, signature: string, digest: string) {
  await read((s) => mayVerify(owner(s, who)))
  const key = (await keys()).find((k) => k.id === kid),
    raw = Buffer.from(signature, 'base64url')
  return Boolean(
    key && !key.revoked && picture.test(digest) && raw.length === 64 &&
      (await check(key, raw, scoped('PIXEL', kid, Buffer.from(digest, 'hex')))),
  )
}
