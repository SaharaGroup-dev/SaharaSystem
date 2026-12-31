/**
 * Gulir halus web utama. Halaman selalu mengikuti roda, trackpad, dan tombol tanpa ditahan.
 * Setelah tangan berhenti, gerakannya melambat lembut ke bagian terdekat.
 * Layar sentuh memakai gulir bawaan browser dengan henti yang ringan (landing.css).
 */
export function installGlide(root: HTMLElement, media: MediaQueryList, visit: (hash: string) => void) {
  const listeners = new AbortController(),
    options = { signal: listeners.signal },
    page = document.documentElement,
    touch = matchMedia('(hover: none) and (pointer: coarse)'),
    parts = [...root.querySelectorAll<HTMLElement>(':scope > section')],
    follow = 13,
    rest = 5.5
  let goal = 0,
    place = 0,
    speed = 0,
    pull = follow,
    last = 0,
    loop = 0,
    way = 0,
    settling = false,
    idle = 0
  const stop = () => {
    cancelAnimationFrame(loop)
    window.clearTimeout(idle)
    loop = speed = 0
    settling = false
  }
  const clamp = (to: number) => Math.round(Math.max(0, Math.min(to, page.scrollHeight - window.innerHeight)))

  /** Rentang diam setiap bagian. Bagian yang lebih tinggi dari layar boleh berhenti di mana saja di dalamnya. */
  const ranges = () =>
    parts.map((part) => {
      const box = part.getBoundingClientRect(),
        top = window.scrollY + box.top
      return [clamp(top), clamp(top + Math.max(0, box.height - window.innerHeight))] as const
    })
  /** Tempat berhenti yang wajar untuk posisi `at`, searah dengan gerakan terakhir. */
  function resting(at: number) {
    const list = ranges()
    if (list.some(([top, end]) => at >= top && at <= end)) return at
    const before = list.filter(([, end]) => end < at).pop()?.[1] ?? 0,
      after = list.find(([top]) => top > at)?.[0] ?? at,
      enough = Math.min(50, (after - before) * 0.1)
    if (way > 0) return at - before > enough ? after : before
    return after - at > enough ? before : after
  }
  function settle() {
    const to = resting(goal)
    if (to !== goal || !settling) glide(to, rest)
    settling = true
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
  function glide(to: number, strength: number) {
    goal = clamp(to)
    pull = strength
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
      const now = loop ? place : window.scrollY,
        same = Math.sign(delta) === way
      way = Math.sign(delta)
      window.clearTimeout(idle)
      idle = window.setTimeout(settle, 110)
      // Sedang melambat ke bagian berikutnya: putaran searah melanjutkan, putaran balik langsung dituruti.
      if (loop && settling && same && (goal - now - delta) * way > 0) return
      const base = loop && !settling && same ? goal : now
      settling = false
      glide(base + delta, follow)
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
      if (loop && e.repeat) return
      window.clearTimeout(idle)
      way = turn
      settling = true
      const from = loop ? goal : window.scrollY,
        list = ranges(),
        read = window.innerHeight * 0.85,
        inside = list.find(([top, end]) => from >= top - 2 && from <= end + 2),
        edge = inside?.[turn > 0 ? 1 : 0]
      // Di dalam bagian yang tinggi, baca dulu sampai ujungnya.
      if (edge !== undefined && (edge - from) * turn > 2) glide(from + turn * Math.min(read, (edge - from) * turn), rest)
      else {
        const next = turn > 0 ? list.find(([top]) => top > from + 2)?.[0] : list.filter(([, end]) => end < from - 2).pop()?.[1]
        if (next !== undefined) glide(next, rest)
      }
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
      window.clearTimeout(idle)
      settling = true
      // Layar sentuh memakai gerakan bawaan supaya tidak berebut dengan henti bawaannya.
      if (touch.matches && !media.matches) target.scrollIntoView({ behavior: 'smooth' })
      else glide(window.scrollY + target.getBoundingClientRect().top, rest)
    },
    options,
  )
  for (const kind of ['pointerdown', 'touchstart'] as const)
    window.addEventListener(kind, stop, { ...options, passive: true })
  page.classList.add('ar-stops')
  return () => {
    page.classList.remove('ar-stops')
    listeners.abort()
    stop()
  }
}
