/**
 * Gulir halus web utama. Satu putaran roda, sapuan trackpad, geseran jari, atau tekan tombol selalu berarti satu
 * bagian, secepat dan selama apa pun. Bagian yang lebih tinggi dari layar dibaca dulu sampai ujungnya.
 * Satu gerakan hanya dipakai sekali. Roda harus sempat berhenti dan halaman harus sudah sampai sebelum bagian
 * berikutnya bisa diminta. Arah balik langsung dituruti.
 * Di layar sentuh halaman mengikuti jari. Dorongan bawaan browser tidak dipakai karena bisa melompati beberapa bagian.
 * Bila perangkat meminta gerakan dikurangi, aturannya sama tetapi pindahnya langsung tanpa animasi.
 */
export function installGlide(root: HTMLElement, media: MediaQueryList, visit: (hash: string) => void) {
  const listeners = new AbortController(),
    options = { signal: listeners.signal },
    page = document.documentElement,
    parts = [...root.querySelectorAll<HTMLElement>(':scope > section')],
    pull = 6.5
  let goal = 0,
    place = 0,
    speed = 0,
    last = 0,
    loop = 0,
    // Putaran roda yang sedang berjalan.
    way = 0,
    beat = 0,
    begun = 0,
    low = 0,
    sum = 0,
    late = 0,
    spent = false,
    // Geseran jari yang sedang berjalan.
    drag: Drag | undefined
  const stop = () => {
    cancelAnimationFrame(loop)
    loop = speed = 0
  }
  const clamp = (to: number) => Math.round(Math.max(0, Math.min(to, page.scrollHeight - window.innerHeight)))

  /** Rentang diam setiap bagian. Bagian yang lebih tinggi dari layar dibaca dulu sampai ujungnya. */
  const ranges = () =>
    parts.map((part) => {
      const box = part.getBoundingClientRect(),
        top = window.scrollY + box.top
      return [clamp(top), clamp(top + Math.max(0, box.height - window.innerHeight))] as const
    })
  /** Pindah satu bagian dari tempat yang sedang dilihat, tidak pernah lebih. */
  function advance(turn: number) {
    let from = loop ? place : window.scrollY
    if (loop && Math.sign(goal - place) === turn) {
      if (Math.abs(goal - place) > window.innerHeight * 0.02) return
      from = goal
    }
    const list = ranges(),
      view = window.innerHeight,
      inside = list.find(([top, end]) => from >= top - 2 && from <= end + 2),
      left = inside ? (inside[turn > 0 ? 1 : 0] - from) * turn : 0
    // Sisa yang tipis tidak meminta gerakan sendiri.
    if (left > view * 0.15) return glide(from + turn * Math.min(view * 0.85, left))
    const next =
      turn > 0
        ? list.find(([top]) => top > from + Math.max(2, left + 2))?.[0]
        : list.filter(([, end]) => end < from - Math.max(2, left + 2)).pop()?.[1]
    if (next !== undefined) glide(next)
    else if (left > 2) glide(from + turn * left)
  }
  // Pegas teredam: kecepatan selalu bersambung, jadi pergantian tujuan tidak pernah terasa menyentak.
  function step(now: number) {
    // Posisi berubah bukan karena kita, misalnya bilah gulir ditarik.
    if (Math.abs(window.scrollY - place) > 2) return stop()
    const t = Math.min(Math.max(now - last, 0), 200) / 1000,
      away = place - goal
    last = now
    // Tarikan dinaikkan bila perlu supaya tidak melewati tujuan lalu mundur.
    const force = away && speed / -away > pull ? Math.min(speed / -away, 40) : pull,
      drive = (speed + force * away) * t,
      fade = Math.exp(-force * t)
    speed = (speed - force * drive) * fade
    place = goal + (away + drive) * fade
    if (Math.abs(place - goal) < 0.4 && Math.abs(speed) < 8) {
      place = goal
      speed = 0
    }
    window.scrollTo(0, place)
    loop = place === goal ? 0 : requestAnimationFrame(step)
  }
  function glide(to: number, push = 0) {
    goal = clamp(to)
    if (media.matches) return window.scrollTo(0, goal)
    if (loop) return
    place = window.scrollY
    speed = push
    last = performance.now()
    loop = requestAnimationFrame(step)
  }

  root.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      e.preventDefault()
      const delta = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1)
      if (!delta) return
      const size = Math.abs(delta),
        turn = Math.sign(delta),
        now = e.timeStamp,
        // Roda mouse berputar per takik. Browser bisa menggabungkan beberapa takik, jadi besarnya naik turun.
        notched = e.deltaMode !== 0 || size % 100 === 0 || (e as { wheelDeltaY?: number }).wheelDeltaY! % 120 === 0,
        // Dorongan trackpad selalu mengecil setelah jari lepas, jadi yang membesar lagi adalah sapuan baru.
        swiped = !notched && now - begun > 300 && size >= 40 && size > low * 2.5
      // Saat perangkat sibuk, browser menggabungkan putaran dan mengirimnya terlambat, jadi jaraknya melebar.
      late = Math.min(Math.max(late, performance.now() - now), 400)
      if (turn !== way || now - beat > 200 + 2 * late || swiped) {
        way = turn
        begun = now
        low = size
        sum = late = 0
        spent = false
      }
      beat = now
      low = Math.min(low, size)
      sum += size
      if (spent || sum < 30) return
      // Terpakai walau halaman masih bergerak, jadi sisa putarannya tidak menjadi permintaan baru.
      spent = true
      advance(turn)
    },
    { ...options, passive: false },
  )
  window.addEventListener(
    'keydown',
    (e) => {
      const target = e.target as Element,
        turn = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': e.shiftKey ? -1 : 1 }[e.key]
      if (
        !turn ||
        e.defaultPrevented ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        target.closest('input, select, textarea, [role="dialog"]') ||
        (e.key === ' ' && target.closest('a, button, summary'))
      )
        return stop()
      e.preventDefault()
      if (!loop || !e.repeat) advance(turn)
    },
    options,
  )
  root.addEventListener(
    'click',
    (e) => {
      const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
      if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
      const target = document.getElementById(link.hash.slice(1))
      if (!target) return
      e.preventDefault()
      visit(link.hash)
      // Papan ketik melanjutkan dari bagian yang dituju, sama seperti tautan biasa.
      target.tabIndex = -1
      target.focus({ preventScroll: true })
      glide(window.scrollY + target.getBoundingClientRect().top)
    },
    options,
  )
  root.addEventListener(
    'touchstart',
    (e) => {
      const finger = e.touches[0],
        bound = loop ? goal : undefined
      stop()
      drag = undefined
      if (e.touches.length !== 1 || !finger) return
      const at = window.scrollY,
        list = ranges(),
        now = list.findIndex(([, end]) => at <= end + 2),
        here = list[now]
      if (here)
        drag = {
          x: finger.clientX,
          y: finger.clientY,
          at,
          bound,
          here,
          // Isi bagian yang tinggi dilihat sampai ujungnya dulu, baru boleh pindah bagian.
          low: at > here[0] + 24 ? here[0] : (list[now - 1]?.[1] ?? 0),
          high: at < here[1] - 24 ? here[1] : (list[now + 1]?.[0] ?? here[1]),
          own: false,
          trail: [],
        }
    },
    { ...options, passive: true },
  )
  root.addEventListener(
    'touchmove',
    (e) => {
      const finger = e.touches[0]
      if (!drag || !finger) return
      // Cubitan untuk memperbesar tetap milik browser.
      if (e.touches.length > 1 || !e.cancelable) return void (drag = undefined)
      const across = finger.clientX - drag.x,
        down = finger.clientY - drag.y
      if (!drag.own) {
        if (Math.hypot(across, down) < 8) return
        // Geseran mendatar mengganti botol, dan tarikan di paling atas memuat ulang halaman.
        if (Math.abs(across) > Math.abs(down) || (drag.at <= 0 && down > 0)) return void (drag = undefined)
        drag.own = true
      }
      e.preventDefault()
      const to = Math.max(drag.low, Math.min(drag.high, drag.at - down))
      drag.trail = [...drag.trail.filter((x) => e.timeStamp - x.t < 100), { t: e.timeStamp, y: finger.clientY }]
      window.scrollTo(0, to)
    },
    { ...options, passive: false },
  )
  for (const kind of ['touchend', 'touchcancel'] as const)
    root.addEventListener(
      kind,
      (e) => {
        const done = drag
        drag = undefined
        if (!done) return
        // Ketukan saat halaman bergerak tidak meninggalkannya di antara dua bagian.
        if (!done.own) return void (done.bound !== undefined && glide(done.bound))
        const at = window.scrollY,
          [top, end] = done.here,
          a = done.trail[0],
          b = done.trail.at(-1)
        // Kecepatan jari saat lepas, dalam px per detik. Jari yang diam dulu dianggap tidak mendorong.
        const push = a && b && b.t > a.t && e.timeStamp - b.t < 80 ? ((a.y - b.y) / (b.t - a.t)) * 1000 : 0,
          enough = 24
        let to = Math.max(top, Math.min(end, at + push * 0.35))
        if (at > end + enough && push > -200) to = done.high
        else if (at < top - enough && push < 200) to = done.low
        glide(to, push * (to - at) > 0 ? Math.sign(push) * Math.min(Math.abs(push), 4000) : 0)
      },
      { ...options, passive: true },
    )
  return () => {
    listeners.abort()
    stop()
  }
}
type Drag = {
  x: number
  y: number
  /** Letak halaman saat jari menyentuh, dan rentang bagian yang sedang dilihat. */
  at: number
  /** Tujuan yang sedang ditempuh saat jari menyentuh. */
  bound: number | undefined
  here: readonly [number, number]
  /** Batas geseran ini. */
  low: number
  high: number
  own: boolean
  trail: { t: number; y: number }[]
}
