import { installEffects } from './server/access'
import { environment } from './server/config'
import { closeDb } from './server/db'
import { renew } from './server/showcase'
import { change } from './server/store'

/** Dibatalkan di dalam transaksi, jadi mode lihat tidak pernah menulis. */
class Preview extends Error {
  constructor(readonly done: string[]) {
    super('Hanya dilihat')
  }
}
/** Dijalankan oleh scripts/perbarui-d36.mjs. */
async function main() {
  installEffects()
  const save = process.argv.includes('--simpan')
  let done: string[]
  try {
    done = await change((s) => {
      const list = renew(s, environment() === 'uji')
      if (!save) throw new Preview(list)
      return list
    })
  } catch (error) {
    if (!(error instanceof Preview)) throw error
    done = error.done
  }
  console.log('Lingkungan: ' + environment())
  console.log(done.length ? done.map((x) => '- ' + x).join('\n') : 'Tidak ada yang perlu diubah.')
  if (done.length) console.log(save ? 'Tersimpan.' : 'Belum disimpan. Jalankan lagi dengan --simpan.')
}
void main()
  .catch((error: unknown) => {
    console.error((error as Error).message)
    process.exitCode = 1
  })
  .finally(() => closeDb())
