/**
 * Gulir halus web utama. Satu putaran roda, sapuan trackpad, atau tekan tombol meluncur ke bagian berikutnya.
 * Putaran yang cepat dan panjang memindahkan tujuannya lebih jauh, jadi beberapa bagian terlewati sekaligus.
 * Gerakannya satu pegas yang tidak pernah menahan tangan: arah baru langsung dituruti.
 * Di layar sentuh jari menggulir bebas. Saat hampir berhenti, halaman meluncur searah geseran ke bagian berikutnya.
 * Henti bawaan browser (scroll-snap) tidak dipakai karena menarik geseran pendek kembali ke tempat semula.
 */
export function installGlide(root: HTMLElement, media: MediaQueryList, visit: (hash: string) => void) {
  const listeners = new AbortController(),
    options = { signal: listeners.signal },
    page = document.documentElement,
    parts = [...root.querySelectorAll<HTMLElement>(':scope > section')],
    pull = 6.5,
    /** Dorongan tambahan dalam satu putaran yang dianggap meminta satu bagian lagi. */
    further = 480
  let goal = 0,
    place = 0,
    speed = 0,
    last = 0,
    loop = 0,
    // Putaran roda yang sedang berjalan.
    way = 0,
    beat = 0,
    begun = 0,
    force = 0,
    low = 0,
    sum = 0,
    first = false,
    // Geseran jari: arah, posisi, dan waktu gulir terakhir.
    fingers = 0,
    swiped = false,
    toward = 0,
    spot = 0,
    seen = 0,
    quiet = 0
  const stop = () => {
    cancelAnimationFrame(loop)
    window.clearTimeout(quiet)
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
  function advance(turn: number, from = loop ? goal : window.scrollY) {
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
  /** Setelah geseran jari: lanjutkan ke bagian yang dituju bila halaman berhenti di antara dua bagian. */
  function land() {
    if (!swiped || fingers || loop || media.matches) return
    swiped = false
    const at = window.scrollY,
      list = ranges()
    if (list.some(([top, end]) => at >= top - 2 && at <= end + 2)) return
    const before = list.filter(([, end]) => end < at).pop()?.[1],
      after = list.find(([top]) => top > at)?.[0]
    if (before === undefined || after === undefined) return
    // Geseran yang sangat pendek dianggap tidak sengaja.
    const enough = Math.min(24, (after - before) * 0.06),
      moved = toward > 0 ? at - before : after - at
    glide(toward > 0 === moved > enough ? after : before)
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
  function glide(to: number) {
    window.clearTimeout(quiet)
    goal = clamp(to)
    if (media.matches) return window.scrollTo(0, goal)
    if (loop) return
    place = window.scrollY
    speed = 0
    last = performance.now()
    loop = requestAnimationFrame(step)
  }

  root.addEventListener(
    'wheel',
    (e) => {
      if (media.matches || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      e.preventDefault()
      const delta = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1)
      if (!delta) return
      swiped = false
      window.clearTimeout(quiet)
      const size = Math.abs(delta),
        turn = Math.sign(delta),
        now = e.timeStamp,
        turned = turn !== way
      // Dorongan trackpad selalu mengecil setelah jari lepas, jadi yang membesar lagi adalah sapuan baru.
      const fresh = turned || now - beat > 180 || (now - begun > 300 && size >= 40 && size > low * 2.5)
      if (fresh) {
        way = turn
        begun = now
        low = size
        sum = force = 0
        first = true
      }
      // Sisa dorongan yang mengecil tidak dihitung, kecuali memang masih cepat.
      if (size >= force || size >= 80) sum += size
      beat = now
      force = size
      low = Math.min(low, size)
      if (first) {
        if (sum < 30) return
        first = false
        sum = 0
        advance(turn, turned || !loop ? (loop ? place : window.scrollY) : goal)
      } else if (sum >= further) {
        sum = 0
        begun = now
        advance(turn)
      }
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
        media.matches ||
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
      swiped = false
      glide(window.scrollY + target.getBoundingClientRect().top)
    },
    options,
  )
  for (const kind of ['pointerdown', 'touchstart'] as const)
    window.addEventListener(kind, stop, { ...options, passive: true })
  window.addEventListener(
    'touchstart',
    (e) => {
      fingers = e.touches.length
      swiped = false
      spot = window.scrollY
    },
    { ...options, passive: true },
  )
  for (const kind of ['touchend', 'touchcancel'] as const)
    window.addEventListener(
      kind,
      (e) => {
        fingers = e.touches.length
        if (fingers || !toward) return
        swiped = true
        quiet = window.setTimeout(land, 90)
      },
      { ...options, passive: true },
    )
  window.addEventListener(
    'scroll',
    () => {
      if (loop) return
      const gap = window.scrollY - spot,
        now = performance.now(),
        pace = Math.abs(gap) / Math.max(1, now - seen)
      if (gap) toward = Math.sign(gap)
      spot = window.scrollY
      seen = now
      if (!swiped || fingers) return
      window.clearTimeout(quiet)
      // Dorongan jari hampir habis: ambil alih sebelum benar-benar diam, supaya gerakannya menyambung.
      quiet = window.setTimeout(land, pace < 0.12 ? 0 : 90)
    },
    { ...options, passive: true },
  )
  return () => {
    listeners.abort()
    stop()
  }
}
