// Alat bersama pemeriksa D34. Jalankan `pnpm build` lebih dulu. Database uji dibuat dan dihapus sendiri.
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { groupsFor, permittedPage, routes, tabs } from '../../packages/core/src/navigation.ts'
import { expand, view } from '../../packages/core/src/view.ts'
import { keadaan } from './keadaan.mjs'

export const names = ['Admin', 'Kepala Cabang', 'Leader', 'Agen Terafiliasi', 'Agen Independen', 'Supplier', 'Pelanggan']
export const sizes = {
  hp: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  pc: { viewport: { width: 1366, height: 768 } },
}

/** Server uji pada port sendiri, dengan pintu kendali di port + 1000. */
export async function serve(port, state = 'contoh') {
  const url = 'http://127.0.0.1:' + port,
    child = spawn(process.execPath, [fileURLToPath(new URL('../server.mjs', import.meta.url)), String(port)], { stdio: ['ignore', 'ignore', 'pipe'] })
  let said = '',
    ended = false
  child.stderr.on('data', (x) => (said = (said + x).slice(-4000)))
  child.on('exit', () => (ended = true))
  const control = async (path) => {
    const answer = await fetch('http://127.0.0.1:' + (port + 1000) + path)
    if (!answer.ok) throw new Error(await answer.text())
    return answer.json()
  }
  for (let i = 0; ; i++) {
    if (ended || i > 240) throw new Error('Server uji tidak menyala.\n' + said)
    if (await control('/jam?pada=' + Date.now()).then(() => true, () => false)) break
    await new Promise((done) => setTimeout(done, 500))
  }
  await control('/reset?keadaan=' + state)
  return { url, control, errors: () => said, stop: () => child.kill() }
}
/** Browser yang sudah masuk sebagai akun `who`. Nomor negatif berarti tamu. */
export async function enter(browser, site, who, size, more = {}) {
  const context = await browser.newContext({ ...sizes[size], locale: 'id-ID', timezoneId: 'Asia/Jakarta', reducedMotion: 'reduce', ...more })
  if (who >= 0)
    await context.addCookies([{ name: 'ara', value: await site.control('/masuk?akun=' + who), url: site.url, httpOnly: true, sameSite: 'Lax' }])
  return context
}
export const launch = () => chromium.launch()

/** Semua alamat satu akun, termasuk tab dan beberapa contoh rincian dalam keadaan berbeda. */
export function pagesOf(who, state = 'contoh') {
  const full = keadaan[state](),
    s = expand(view(full, full.accounts[who])),
    a = s.accounts[who],
    out = new Set()
  const each = (list, key, max = 1) => {
    const seen = {}
    return (list ?? []).filter((x) => x && (seen[key(x)] = (seen[key(x)] ?? 0) + 1) <= max).map((x) => x.id)
  }
  const orders = each(s.orders, (o) => [o.stage, !!o.pos, o.seller === who].join()),
    till = each(s.orders.filter((o) => o.pos), (o) => o.stage),
    people = each(s.accounts.filter((x) => x && x.id !== who), (x) => [x.role, x.active, !!x.archived].join()),
    goods = [0, 2].filter((x) => full.goods[x]),
    supply = each(s.supply, (x) => x.supplier).slice(0, 2)
  const details = {
    order: orders, invoice: orders.slice(0, 4), tracking: orders.slice(0, 4), proof: orders.slice(0, 4), return: orders.slice(0, 4),
    review: orders.slice(0, 4), send: orders.slice(0, 4), newReturn: orders.slice(0, 4), receipt: till, sale: till,
    detail: goods, product: goods, stock: goods, edit: supply, member: people, user: people, vendor: each(s.accounts.filter((x) => x?.role === 5), () => 1),
    move: people.slice(0, 2), pack: people.slice(0, 2), packdetail: each(s.packs, (x) => x.status), application: each(s.requests, (x) => x.kind + x.status),
    sdetail: each(s.offers, () => 1), podetail: each(s.purchases, (x) => !!x.closed), message: each(s.messages, (x) => x.route).slice(0, 4),
    branch: full.accounts.filter((x) => x.role === 1).slice(0, 2).map((x) => x.id),
  }
  for (const p of routes(a.role)) {
    if (!permittedPage(a, p)) continue
    if (details[p]) for (const id of details[p]) out.add(p + '/' + id)
    else out.add(p)
    if (!details[p]) for (const i of (tabs[p] ?? []).keys()) out.add(p + '?tab=' + i)
  }
  for (const list of Object.values(groupsFor(a.role))) for (const x of list) out.add(x.path)
  if (who === 0) for (const x of ['activity?tab=1', 'activity?tab=2', 'finance?tab=1', 'edit/new', 'product/new', 'communication?to=1', 'communication?compose=1', 'journal?tab=1', 'journal?tab=2']) out.add(x)
  if (who === 1) for (const x of ['journal?tab=1', 'journal?tab=2']) out.add(x)
  if (who === 5) out.add('edit/new')
  return [...out]
}
export const guestPages = ['/', '/keranjang', '/login', '/signup', '/forgot', '/reset', '/daftar-mitra', '/privasi', '/syarat', '/tidak-ada']

/** Kerjakan daftar bersamaan dengan beberapa pekerja. */
export async function pool(jobs, workers, work) {
  const queue = [...jobs]
  await Promise.all(Array.from({ length: workers }, async () => {
    for (let job; (job = queue.shift()); ) await work(job)
  }))
}
/** Catat galat konsol, galat tampilan, dan permintaan gagal. */
export function listen(page, note) {
  page.on('pageerror', (e) => note('galat tampilan', e.message.slice(0, 200)))
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && note('galat konsol', m.text().slice(0, 200)))
  page.on('response', (r) => r.status() >= 400 && note('permintaan gagal', r.status() + ' ' + r.request().method() + ' ' + new URL(r.url()).pathname))
  page.on('requestfailed', (r) => !/ERR_ABORTED/.test(r.failure()?.errorText ?? '') && note('permintaan gagal', r.failure()?.errorText + ' ' + new URL(r.url()).pathname))
}
/** Kelompokkan temuan yang sama, lalu tampilkan. Mengembalikan jumlahnya. */
export function report(found) {
  const groups = new Map()
  for (const { kind, text, where } of found) {
    const key = kind + ' | ' + text
    groups.set(key, (groups.get(key) ?? new Set()).add(where))
  }
  const rows = [...groups].sort((a, b) => a[0].localeCompare(b[0]) || b[1].size - a[1].size)
  for (const [key, places] of rows) console.log(key + ' | ' + places.size + ' tempat: ' + [...places].slice(0, 3).join(', '))
  return rows.length
}
