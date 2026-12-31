import {
  argon2,
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  hkdfSync,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto'
import { required } from './config'

const parameters = { parallelism: 1, memory: 19456, passes: 2, tagLength: 32 }
const blankSalt = Buffer.alloc(16)
export const token = () => randomBytes(32).toString('base64url')
export const digest = (value: string | Buffer) => createHash('sha256').update(value).digest('hex')

/**
 * Kunci utama ditulis `v2:rahasia,v1:rahasia-lama`. Yang pertama dipakai menulis, semuanya bisa membaca,
 * jadi kunci dapat diganti tanpa mengunci data lama.
 */
function masters() {
  const list = required('APP_KEY')
    .split(',')
    .map((x) => {
      const [, version, secret] = /^(v\d+):([\w-]{43,})$/.exec(x.trim()) ?? []
      if (!version || !secret) throw new Error('Format APP_KEY salah. Buat dengan pnpm kunci.')
      return [version, secret] as const
    })
  return new Map(list)
}
/** Setiap keperluan memakai turunan sendiri. */
const derived = new Map<string, Buffer>()
function key(secret: string, purpose: string) {
  const id = secret + '/' + purpose
  let value = derived.get(id)
  if (!value) derived.set(id, (value = Buffer.from(hkdfSync('sha256', secret, 'ara', purpose, 32))))
  return value
}
const current = () => [...masters()][0]!
export const version = () => current()[0]

export function seal(text: string, purpose: string) {
  const [version, secret] = current(),
    iv = randomBytes(12),
    cipher = createCipheriv('aes-256-gcm', key(secret, purpose), iv)
  cipher.setAAD(Buffer.from(version + purpose))
  const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  return [version, Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url')].join('.')
}
export function open(sealed: string, purpose: string) {
  const [version = '', body = ''] = sealed.split('.')
  const secret = masters().get(version)
  if (!secret) throw new Error('Kunci ' + version + ' tidak tersedia di APP_KEY.')
  const raw = Buffer.from(body, 'base64url'),
    decipher = createDecipheriv('aes-256-gcm', key(secret, purpose), raw.subarray(0, 12))
  decipher.setAAD(Buffer.from(version + purpose))
  decipher.setAuthTag(raw.subarray(12, 28))
  return decipher.update(raw.subarray(28), undefined, 'utf8') + decipher.final('utf8')
}
export function mac(text: string, purpose: string, version = current()[0]) {
  const secret = masters().get(version)
  if (!secret) throw new Error('Kunci ' + version + ' tidak tersedia di APP_KEY.')
  return createHmac('sha256', key(secret, purpose)).update(text).digest('hex')
}

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((done, fail) =>
    argon2('argon2id', { ...parameters, message: password, nonce: salt }, (e, x) => (e ? fail(e) : done(x))),
  )
export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  return `argon2id-v1:${salt.toString('base64url')}:${(await derive(password, salt)).toString('base64url')}`
}
/** Tetap menghitung walau akunnya tidak ada, supaya lama jawabannya sama. */
export async function verifyPassword(password: string, stored: string | null | undefined) {
  const [version, salt = '', expected = ''] = stored?.split(':') ?? []
  const known = version === 'argon2id-v1' && /^[\w-]{22}$/.test(salt) && /^[\w-]{43}$/.test(expected)
  const actual = await derive(password, known ? Buffer.from(salt, 'base64url') : blankSalt)
  return known && timingSafeEqual(actual, Buffer.from(expected, 'base64url'))
}
