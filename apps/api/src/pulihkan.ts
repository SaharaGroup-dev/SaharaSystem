import { installEffects, rescueAdmin } from './server/access'
import { environment, origin } from './server/config'
import { closeDb } from './server/db'

/** Dijalankan oleh scripts/pulihkan-admin.mjs. Tautannya tampil sekali di layar ini saja. */
async function main() {
  installEffects()
  const path = await rescueAdmin(process.argv[2] ?? '')
  if (!path) throw new Error('Tautan gagal dibuat.')
  console.log('Lingkungan: ' + environment())
  console.log('Buka tautan ini dalam 30 menit untuk membuat kata sandi baru Admin:')
  console.log(origin() + path)
  console.log('Semua sesi Admin yang lama sudah berakhir.')
}
void main()
  .catch((error: unknown) => {
    console.error((error as Error).message)
    process.exitCode = 1
  })
  .finally(() => closeDb())
