import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { loadEnvFile } from 'node:process'

const file = resolve(__dirname, '../../../../.env')
if (!process.env.VERCEL && existsSync(file)) loadEnvFile(file)

/** `uji` memuat akun bersandi 123123. `produksi` menolak menyala bila akun itu ditemukan. */
export type Environment = 'uji' | 'produksi'
export function environment(): Environment {
  const value = process.env.APP_ENV || (process.env.VERCEL || process.env.NODE_ENV === 'production' ? '' : 'uji')
  if (value !== 'uji' && value !== 'produksi') throw new Error('Isi APP_ENV dengan "uji" atau "produksi".')
  return value
}
/** Server lokal memakai http, jadi cookie `__Host-` hanya dipakai saat alamatnya https. */
export const origin = () =>
  (process.env.PUBLIC_ORIGIN || `http://127.0.0.1:${process.env.WEB_PORT || 5173}`).replace(/\/$/, '')
export const secure = () => origin().startsWith('https://')
export const required = (name: string) => {
  const value = process.env[name]
  if (!value) throw new Error(`Pengaturan ${name} belum diisi.`)
  return value
}
