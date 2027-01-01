import { useEffect, useState, type ComponentType } from 'react'
import { Skeleton } from './turn'

/** Modul besar dimuat terpisah. Kerangka dan halaman yang diminta tampil lebih dulu. */
const sources = {
  shop: () => import('./shop'),
  office: () => import('./office'),
  people: () => import('./people'),
  books: () => import('./books'),
  landing: () => import('./landing/landing'),
}
type Name = keyof typeof sources
type Loaded = { [K in Name]?: Awaited<ReturnType<(typeof sources)[K]>> }
const loaded: Loaded = {}
async function load<K extends Name>(name: K) {
  loaded[name] ??= (await sources[name]()) as Loaded[K]
}
const pages: Record<'shop' | 'office', string> = {
  shop: 'new catalog products product detail basket checkout orders incoming order review proof return sale pos receipt history invoice tracking send newReturn',
  office:
    'inventory count moves stock finance potential cost reports margin reconcile voucher liability ledger journal suppliers supply offers po sdetail podetail vendor newOffer edit import promo promolog',
}
/** Modul yang memuat halaman ini. Beranda dan Semua Menu ada di kerangka. */
export function moduleOf(page: string): 'shop' | 'office' | 'people' | undefined {
  if (page === 'home' || page === 'all') return
  if (pages.shop.split(' ').includes(page)) return 'shop'
  return pages.office.split(' ').includes(page) ? 'office' : 'people'
}
function part<K extends Name, P extends object>(
  name: K,
  pick: (m: NonNullable<Loaded[K]>) => ComponentType<P>,
) {
  return function Part(props: P) {
    const [state, set] = useState<'wait' | 'ready' | 'failed'>(loaded[name] ? 'ready' : 'wait')
    useEffect(() => {
      let alive = true
      if (state === 'wait')
        load(name).then(
          () => alive && set('ready'),
          () => alive && set('failed'),
        )
      return () => {
        alive = false
      }
    }, [state])
    const module = loaded[name]
    if (module) {
      const View = pick(module as NonNullable<Loaded[K]>)
      return <View {...props} />
    }
    return state === 'failed' ? (
      <div className="part-state" role="alert">
        <p>Halaman ini gagal dimuat. Periksa koneksi, lalu muat ulang. Datanya tetap tersimpan.</p>
        <button className="btn" onClick={() => location.reload()}>
          Muat ulang
        </button>
      </div>
    ) : (
      <Skeleton />
    )
  }
}
export const Shop = part('shop', (m) => m.Shop)
export const Office = part('office', (m) => m.Office)
export const People = part('people', (m) => m.People)
export const Notifications = part<'people', { popup?: boolean }>('people', (m) => m.Notifications)
export const AuditTrail = part('books', (m) => m.AuditTrail)
export const Landing = part('landing', (m) => m.Landing)

/** Web utama ditunggu sebentar sebelum tampil, supaya perpindahannya tidak melewati kerangka. */
export async function ready(path: string) {
  if (path !== '/' || loaded.landing) return
  await Promise.race([load('landing').catch(() => {}), new Promise((done) => setTimeout(done, 1500))])
}
/** Siapkan web kerja di latar. Dipanggil dari halaman masuk, supaya pengunjung landing tidak mengunduhnya. */
export async function preload() {
  for (const name of ['shop', 'office', 'people', 'books'] as const) await load(name).catch(() => {})
}

/** Halaman pertama ditunggu supaya posisi gulir kembali tepat. Sisanya diambil sesudahnya. */
export async function boot(page: string | undefined, render: () => void) {
  const first = page === 'landing' ? page : page && moduleOf(page)
  if (first) await load(first).catch(() => {})
  render()
  if (first !== 'landing') await preload()
}
