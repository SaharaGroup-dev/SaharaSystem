// Tekan setiap tombol dan isi setiap formulir, satu per satu, di semua halaman semua peran.
//   node tests/audit/tombol.mjs <hp|pc> [port] [peran,peran] [halaman]
// Perintah ke server dijawab "ditolak" oleh pemeriksa, jadi data tetap dan pesan galat ikut diuji.
import { enter, guestPages, launch, listen, names, pagesOf, pool, report, serve } from './bantu.mjs'

const [size = 'hp', port = size === 'hp' ? 5151 : 5152, only, match] = process.argv.slice(2)
const found = [],
  refusal = 'Ditolak oleh pemeriksa.',
  target = 'button,summary,[role=button],[role=tab],[role=switch],a[href]'
let pressed = 0,
  filled = 0

/** Dijalankan di halaman: daftar yang bisa ditekan, dengan ciri tetap supaya baris daftar yang sama cukup diuji sekali. */
function controls([target, shell, pick]) {
  const plain = (t) => t.replace(/\s+/g, ' ').trim().replace(/[\d.,]+/g, '#').slice(0, 60)
  const seen = {},
    // Di belakang jendela yang terbuka halaman memang terkunci.
    modal = document.querySelector('dialog:modal')
  return [...document.querySelectorAll(target)].flatMap((e) => {
    if (modal && !modal.contains(e)) return []
    const r = e.getBoundingClientRect()
    if (r.width < 2 || r.height < 2 || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return []
    if (e.disabled || e.getAttribute('aria-disabled') === 'true' || e.closest('.skip,svg,[inert]')) return []
    if (!e.closest('main,dialog') && !shell) return []
    // Tautan biasa sudah pasti berpindah. Yang diuji hanya tujuannya, lihat bawah.
    const kind = e.tagName + '.' + (typeof e.className === 'string' ? e.className : ''),
      name = plain(e.getAttribute('aria-label') || e.textContent || e.title)
    const row = /\b(row|card|tile|item|chip|product|person|thread)\b/.test(kind) || e.closest('li,tr,.row')
    const key = kind + '|' + (row ? '' : name)
    if ((seen[key] = (seen[key] ?? 0) + 1) > (row ? 1 : 2)) return []
    // Ditandai di elemennya. Nomor urut bisa bergeser saat isi lain baru tiba.
    if (pick === key + '#' + seen[key]) e.dataset.uji = '1'
    return [{ key: key + '#' + seen[key], name, link: e.tagName === 'A' ? e.getAttribute('href') : '', form: e.type === 'submit' && !!e.form, on: e.matches('[aria-current],[aria-selected=true],[aria-pressed=true],.on,.active,.selected') }]
  })
}
/** Pantau semua akibat sebuah ketukan. */
function watch() {
  const w = (window.__akibat = { n: 0, first: '' })
  const hit = (x) => (w.n++, (w.first ||= x))
  new MutationObserver((list) => {
    for (const m of list) {
      // Kelas tekan dan gelombang bukan akibat.
      if (m.type === 'attributes' && /^(style|class|data-press)$/.test(m.attributeName) && m.target.matches?.("button,a,summary")) continue
      hit(m.type)
    }
  }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true })
  for (const name of ['open', 'print']) {
    window[name] = () => (hit(name), null)
  }
  for (const proto of [[HTMLInputElement.prototype, 'showPicker'], [HTMLInputElement.prototype, 'click']]) {
    const old = proto[0][proto[1]]
    proto[0][proto[1]] = function (...x) {
      hit(proto[1])
      return old.apply(this, x)
    }
  }
  if (navigator.clipboard) navigator.clipboard.writeText = async () => hit('salin')
  navigator.share = async () => hit('bagikan')
  addEventListener('scroll', () => hit('gulir'), { capture: true, passive: true })
  document.addEventListener('focusin', (e) => e.target.matches('input,textarea,select') && hit('fokus'))
}

async function open(page, url) {
  await page.goto(url, { timeout: 20_000 })
  await page.waitForFunction(() => document.querySelector('h1') && !document.querySelector('.skeleton,[aria-busy=true]'), null, { timeout: 10_000 })
  await page.waitForTimeout(120)
}

/** Tunggu penolakan tampil di layar. */
const answered = (page) =>
  page.waitForFunction((t) => document.body.innerText.includes(t), refusal, { timeout: 5000 }).catch(() => undefined)

/** Kosong, terlalu panjang, nominal sangat besar, lalu benar tetapi dikirim dua kali dan ditolak server. */
async function forms(page, where, note, sent, seen, again) {
  const count = await page.locator('form:visible').count()
  for (let i = 0; i < count; i++) {
    const form = page.locator('form:visible').nth(i)
    if (!(await form.count())) return
    const about = await form.evaluate((f) => {
      const fields = [...f.elements].filter((e) => e.matches('input:not([type=hidden]),select,textarea') && e.name)
      return { key: fields.map((e) => e.name).join() + '|' + (f.querySelector('.primary')?.textContent ?? ''), fields: fields.length }
    })
    if (!about.fields || seen.has('form ' + about.key)) continue
    seen.add('form ' + about.key)
    filled++
    const at = where + ' [' + about.key.slice(0, 90) + ']'
    const submit = form.locator('button.primary, button[type=submit]').last()
    const fill = (mode) =>
      form.evaluate((f, mode) => {
        const set = (e, v) => {
          const proto = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement : e.tagName === 'SELECT' ? HTMLSelectElement : HTMLInputElement
          Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(e, v)
          e.dispatchEvent(new Event('input', { bubbles: true }))
          e.dispatchEvent(new Event('change', { bubbles: true }))
        }
        const long = []
        for (const e of f.elements) {
          if (!e.matches('input:not([type=hidden],[type=file],[type=radio]),select,textarea') || !e.name || e.disabled || e.readOnly) continue
          const digits = e.inputMode === 'numeric' || e.type === 'number' || e.hasAttribute('data-money')
          if (e.type === 'checkbox') {
            if (mode === 'benar' && !e.checked) e.click()
          } else if (e.tagName === 'SELECT') {
            if (mode === 'benar' && !e.value) set(e, [...e.options].find((o) => o.value && !o.disabled)?.value ?? '')
          } else if (mode === 'kosong') set(e, '')
          else if (mode === 'panjang') {
            // Tanggal hanya bisa dipilih dari kalender.
            if (['date', 'month', 'time', 'email', 'range'].includes(e.type) || e.closest('.date-box')) continue
            const v = digits ? '9'.repeat(30) : 'Panjang sekali '.repeat(400)
            set(e, e.maxLength > 0 ? v.slice(0, e.maxLength) : v)
            if (e.maxLength < 0 && !digits) long.push(e.name)
          } else {
            const n = e.name.toLowerCase()
            const v = e.type === 'email' || /email|identitas/.test(n) ? 'uji' + (Date.now() % 1e6) + '@toko.co.id'
              : e.type === 'date' ? '2026-12-01'
              : e.type === 'month' ? '2026-11'
              : /phone|hp|wa|telepon/.test(n) || e.type === 'tel' ? '0812' + String(Date.now()).slice(-8)
              : /postcode|kodepos/.test(n) ? '57148'
              : e.type === 'password' ? 'SandiAman12345'
              : digits ? (e.max && +e.max < 2 ? e.max : '2')
              : 'Isian uji coba'
            set(e, v)
          }
        }
        return long
      }, mode)
    const errors = () => form.evaluate((f) => {
      const box = f.closest('dialog') ?? document
      return [...box.querySelectorAll('[role=alert],[aria-invalid=true],.error')].filter((e) => e.checkVisibility({ visibilityProperty: true }) && (e.matches('[aria-invalid]') || e.textContent.trim())).map((e) => {
        const r = e.getBoundingClientRect()
        return { text: e.textContent.trim().slice(0, 100), seen: r.top < innerHeight && r.bottom > 0 }
      })
    })
    try {
      // Kosong
      await fill('kosong')
      const need = await form.evaluate((f) => [...f.elements].some((e) => e.willValidate && !e.validity.valid))
      sent.length = 0
      if (await submit.isEnabled()) {
        await submit.click({ timeout: 4000 })
        await page.waitForTimeout(250)
        if (sent.length) await answered(page)
        if (!(await form.count())) { if (need) note('formulir kosong diterima', at); await again(); continue }
        const list = await errors()
        if (need && sent.length) note('formulir kosong terkirim', at)
        if ((need || sent.length) && !list.length) note('kosong tanpa pesan', at)
        else if (list.length && !list.some((x) => x.seen)) note('pesan galat di luar layar', at)
      }
      // Sangat panjang
      const long = await fill('panjang')
      if (long.length) note('isian tanpa batas panjang', at + ' ' + long.join())
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      if (over > 1) note('isian panjang merusak tata letak', at + ' +' + over)
      sent.length = 0
      if (await submit.isEnabled()) {
        await submit.click({ timeout: 4000 }).catch(() => note('tombol simpan tertutup', at))
        await page.waitForTimeout(200)
        if (sent.length) await answered(page)
        // Hasil hitungan menggantikan formulirnya, misalnya potongan promo.
        if (!(await form.count())) { await again(); continue }
        const list = await errors()
        const bad = list.find((x) => /^Isian \w+ tidak valid|undefined|NaN|BigInt|is not|Cannot/.test(x.text))
        if (bad) note('pesan galat teknis', at + ' ' + bad.text)
        if (!list.length && !sent.length) note('panjang tanpa akibat', at)
      }
      // Benar, dua klik, lalu ditolak
      await fill('benar')
      const before = await form.evaluate((f) => JSON.stringify([...new FormData(f)].filter(([, v]) => typeof v === 'string' && v)))
      sent.length = 0
      if (await submit.isEnabled()) {
        await submit.dblclick({ timeout: 4000 })
        await page.waitForTimeout(250)
        if (sent.length) await answered(page)
        const work = sent.filter((x) => !/^(cart|pos\.(till|label)|message)/.test(x.name))
        if (work.length > 1 && new Set(work.map((x) => x.key)).size > 1) note('terkirim dua kali', at + ' ' + work.map((x) => x.name).join())
        if (work.length) {
          const shown = await page.evaluate((t) => document.body.innerText.includes(t), refusal)
          if (!shown) note('penolakan server tidak terlihat', at + ' ' + work[0].name)
          if (!(await form.count())) note('formulir hilang saat ditolak', at)
          else {
            const now = await form.evaluate((f) => JSON.stringify([...new FormData(f)].filter(([k, v]) => typeof v === 'string' && v && !f.querySelector('[data-secret][name="' + k + '"]'))))
            const was = Object.fromEntries(JSON.parse(before)),
              is = Object.fromEntries(JSON.parse(now)),
              lost = Object.keys(was).filter((k) => is[k] !== was[k] && !/^(pass|repeat|current|sandi)/.test(k))
            if (lost.length) note('isian hilang saat ditolak', at + ' ' + lost.map((k) => k + ': ' + was[k] + ' menjadi ' + is[k]).join())
          }
        }
      }
    } catch (e) {
      note('formulir tidak bisa diuji', at + ' ' + e.message.split('\n')[0].slice(0, 120))
    }
    await again()
  }
}

const site = await serve(Number(port)),
  browser = await launch()
/** Langkah terakhir tiap pekerja. Yang diam lebih dari 90 detik dilaporkan, bukan ditunggu selamanya. */
const steps = new Map()
const guard = setInterval(() => {
  const stuck = [...steps.values()].filter((x) => Date.now() - x.time > 90_000)
  if (!stuck.length) return
  for (const x of stuck) console.log('pemeriksaan macet | ' + x.text)
  report(found)
  site.stop()
  process.exit(2)
}, 5000)
try {
  const roles = only ? only.split(',').map(Number) : [-1, 0, 1, 2, 3, 4, 5, 6],
    jobs = []
  for (const who of roles) {
    const seen = new Set(),
      pages = (who < 0 ? guestPages : pagesOf(who).map((p) => '/app/' + p)).filter((p) => !match || p.includes(match))
    for (let i = 0; i < pages.length; i += 8) jobs.push({ who, seen, pages: pages.slice(i, i + 8), shell: i === 0 })
  }
  await pool(jobs, 3, async ({ who, seen, pages, shell }) => {
    const context = await enter(browser, site, who, size, { acceptDownloads: true, permissions: ['clipboard-write'] })
    const page = await context.newPage(),
      sent = [],
      calls = []
    let where = ''
    const step = (text) => steps.set(page, { text: where + ' ' + text, time: Date.now() })
    const note = (kind, text) => found.push({ kind, text, where })
    listen(page, (kind, text) => {
      if (text === '401 POST /api/v1/data' || /^400 /.test(text)) return
      note(kind, text)
    })
    page.on('dialog', (d) => (calls.push('dialog'), note('dialog bawaan browser', d.message()), d.dismiss()))
    page.on('filechooser', () => calls.push('berkas'))
    page.on('download', () => calls.push('unduh'))
    context.on('page', (p) => (calls.push('tab baru'), p.close().catch(() => undefined)))
    const refuse = async (route) => {
      const body = route.request().postData() ?? '{}'
      let d = {}
      try { d = JSON.parse(body) } catch { /* unggahan */ }
      sent.push({ name: d.nama ?? new URL(route.request().url()).pathname, key: d.kunci ?? route.request().headers()['idempotency-key'] ?? body })
      calls.push('perintah')
      await new Promise((r) => setTimeout(r, 400))
      await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ pesan: refusal }) }).catch(() => undefined)
    }
    for (const x of ['perintah', 'public/mitra', 'auth/daftar', 'auth/lupa', 'auth/bantuan', 'auth/sandi', 'auth/ganti', 'auth/masuk', 'auth/keluar', 'surat', 'segel/kunci', 'renungan/semua'])
      await page.route('**/api/v1/' + x, (route) => (route.request().method() === 'POST' ? refuse(route) : route.continue()))
    await page.addInitScript(watch)
    for (const [n, path] of pages.entries()) {
      where = (who < 0 ? 'Tamu' : names[who]) + ' ' + path
      const again = () => open(page, site.url + path)
      step('dibuka')
      try {
        await again()
        const base = path.split('?')[0].replace(/\/\d+$/, '/#')
        await forms(page, where, note, sent, seen, again)
        for (const c of await page.evaluate(controls, [target, (shell && n === 0) || who < 0])) {
          const key = base + ' ' + c.key
          if (seen.has(key) || c.form) continue
          seen.add(key)
          step('"' + c.name + '"')
          if (c.link && !/^(\/|#)/.test(c.link)) continue
          // Urutan elemen bisa bergeser setelah halaman dibuka ulang, jadi cari lagi lewat cirinya.
          const choose = async () => {
            const now = (await page.evaluate(controls, [target, true, c.key])).find((x) => x.key === c.key)
            return now && page.locator('[data-uji]')
          }
          const e = await choose()
          if (!e) continue
          const box = await e.boundingBox().catch(() => null)
          if (!box) continue
          // Letakkan di tengah layar supaya gulir otomatis pemeriksa tidak terbaca sebagai tombol yang berpindah.
          await e.evaluate((x) => x.scrollIntoView({ block: 'center', behavior: 'instant' }))
          await page.waitForTimeout(60)
          const from = await e.boundingBox()
          const scrolled = await page.evaluate(() => scrollY)
          const url = page.url()
          await page.evaluate(() => { window.__akibat = Object.assign(window.__akibat ?? {}, { n: 0, first: '' }) })
          calls.length = sent.length = 0
          pressed++
          const handle = await e.elementHandle()
          step('"' + c.name + '" ditekan')
          try {
            await e.click({ timeout: 3000 })
          } catch (x) {
            note('tidak bisa ditekan', '"' + c.name + '" ' + x.message.match(/<[^>]+> (?:from <[^>]+> subtree )?intercepts/)?.[0]?.slice(0, 110))
            await again()
            continue
          }
          await page.waitForTimeout(180)
          const same = page.url() === url
          const effect = same ? await page.evaluate(() => window.__akibat?.n ?? 1).catch(() => 1) : 1
          if (!effect && !calls.length && !c.on) {
            await page.waitForTimeout(500)
            const late = await page.evaluate(() => window.__akibat?.n ?? 1).catch(() => 1)
            if (!late && !calls.length && page.url() === url) note('tombol mati', '"' + c.name + '"')
          }
          if (same && from) {
            // Isi yang memendek membuat halaman tergulir balik. Letak tombol di halamannya sendiri tetap sama.
            const to = await handle.evaluate((x, was) => {
              if (!x.isConnected || !x.checkVisibility()) return null
              const r = x.getBoundingClientRect()
              // Bilah yang menempel di layar tidak ikut tergulir.
              let fixed = false
              for (let n = x; n; n = n.parentElement) fixed ||= getComputedStyle(n).position === 'fixed'
              return { x: r.x, right: r.right, y: fixed ? r.y : r.y + scrollY - was }
            }, scrolled).catch(() => null)
            const dialog = await page.locator('dialog[open]').count()
            if (to && !dialog && (Math.min(Math.abs(to.x - from.x), Math.abs(to.right - from.x - from.width)) > 6 || Math.abs(to.y - from.y) > 6))
              note('tombol berpindah', '"' + c.name + '" ' + Math.round(to.x - from.x) + ',' + Math.round(to.y - from.y))
          }
          if (await page.locator('.part-state').count()) note('gagal tampil', '"' + c.name + '"')
          if (same) await forms(page, where + ' > ' + c.name, note, sent, seen, async () => {
            await again()
            await (await choose())?.click({ timeout: 3000 }).catch(() => undefined)
            await page.waitForTimeout(200)
          })
          // Isi dialog ikut ditekan pada giliran ini lewat formulirnya. Halaman dibuka ulang supaya keadaan bersih.
          await again()
        }
      } catch (e) {
        note('pemeriksaan terhenti', e.message.split('\n')[0].slice(0, 160))
      }
    }
    step('ditutup')
    await context.close()
    steps.delete(page)
  })
} finally {
  clearInterval(guard)
  await browser.close()
  site.stop()
}
const total = report(found)
console.log(`${size}: ${pressed} tombol ditekan, ${filled} formulir diisi, ${total} jenis temuan`)
if (/Galat server/.test(site.errors())) console.log(site.errors())
process.exitCode = total ? 1 : 0
