// Kelancaran di HP lambat: prosesor diperlambat 4 kali, 1.000 pesanan, 60 produk. Median tiga putaran.
//   node tests/audit/kecepatan.mjs [port] [contoh|besar]
import { enter, launch, serve } from './bantu.mjs'

const [port = 5143, state = 'besar'] = process.argv.slice(2),
  site = await serve(Number(port), state),
  browser = await launch(),
  median = (list) => list.toSorted((a, b) => a - b)[list.length >> 1]

/** Dijalankan di halaman: catat jarak antar bingkai, tugas panjang, dan pergeseran tata letak. */
const watch = () => {
  const w = (window.ukur = { frames: [], long: [], shift: 0, on: false })
  new PerformanceObserver((l) => w.on && l.getEntries().forEach((e) => w.long.push(e.duration))).observe({ type: 'longtask' })
  new PerformanceObserver((l) => w.on && l.getEntries().forEach((e) => !e.hadRecentInput && (w.shift += e.value))).observe({ type: 'layout-shift' })
  let last = 0
  const tick = (t) => {
    if (w.on && last) w.frames.push(t - last)
    last = t
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
async function round(who, steps) {
  const context = await enter(browser, site, who, 'hp', { reducedMotion: 'no-preference' }),
    page = await context.newPage()
  const { at, act } = steps
  await page.goto(site.url + '/app/' + at)
  await page.waitForTimeout(1500)
  const cdp = await context.newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await page.evaluate(watch)
  const result = {}
  await act(page, async (name, work) => {
    await page.evaluate(() => Object.assign(window.ukur, { frames: [], long: [], shift: 0, on: true }))
    await work()
    await page.waitForTimeout(500)
    result[name] = await page.evaluate(() => {
      const { frames, long, shift } = window.ukur
      window.ukur.on = false
      frames.sort((a, b) => a - b)
      return { p95: frames[Math.floor(frames.length * 0.95)] ?? 0, long: Math.max(0, ...long), shift }
    })
  })
  await context.close()
  return result
}
const work = {
  'Kasir Kepala Cabang': [1, { at: 'pos', act: async (page, step) => {
    const tiles = page.locator('.pos-tile button.card:not([data-empty], :disabled)')
    const count = Math.min(4, await tiles.count())
    await step('ketuk 8 produk', async () => {
      for (let i = 0; i < 8; i++) {
        await tiles.nth(i % count).tap()
        await page.waitForTimeout(250)
      }
    })
  } }],
  'Pindah halaman Admin': [0, { at: 'home', act: async (page, step) => {
    const bar = page.getByRole('navigation').last()
    for (const name of ['Aktivitas', 'Inventori', 'Akun', 'Beranda']) await step(name, () => bar.getByRole('button', { name }).first().tap())
  } }],
  'Pindah halaman Kepala Cabang': [1, { at: 'home', act: async (page, step) => {
    const bar = page.getByRole('navigation').last()
    for (const name of ['Pesanan', 'Inventori', 'Akun', 'Beranda']) await step(name, () => bar.getByRole('button', { name }).first().tap())
  } }],
}
let failed = 0
try {
  for (const [title, [who, steps]] of Object.entries(work)) {
    const rounds = []
    for (let i = 0; i < 3; i++) rounds.push(await round(who, steps))
    for (const name of Object.keys(rounds[0])) {
      const get = (key) => median(rounds.map((r) => r[name][key])),
        ok = get('p95') <= 34 && get('long') <= 100 && get('shift') < 0.01
      failed += !ok
      console.log((ok ? 'lolos ' : 'GAGAL ') + title + ' · ' + name, `p95 ${get('p95').toFixed(0)} ms, terlama ${rounds.map((r) => r[name].long.toFixed(0)).join('/')} ms, geser ${get('shift').toFixed(3)}`)
    }
  }
} finally {
  await browser.close()
  site.stop()
}
process.exitCode = failed ? 1 : 0
