import { arrange, calm, cells, clouds, createCanvas, createSea, image, moods, narrow, productSheet, smooth, type Key, type Mood } from './canvas'
import { desert, table } from './shaders'

/** Bilangan dari atribut data. */
const number = (x: HTMLElement, name: string) => Number(x.dataset[name])
/** Jalankan `draw` setiap bingkai selama elemen terlihat. `once` menggambar satu kali saat muncul. */
function whileSeen(el: HTMLElement, draw: (now: number) => void, once = false) {
  let loop = 0
  const step = (now: number) => {
    loop = requestAnimationFrame(step)
    draw(now)
  }
  const sight = new IntersectionObserver((entries) => {
    cancelAnimationFrame(loop)
    if (!entries.at(-1)!.isIntersecting) return
    if (once) draw(performance.now())
    else loop = requestAnimationFrame(step)
  })
  sight.observe(el)
  return () => {
    cancelAnimationFrame(loop)
    sight.disconnect()
  }
}

const stay = 8000,
  travel = 2200
/** Pembuka: laut senja ARASS & Co dan pagi XANARA, berganti sendiri atau dipilih. */
export function installHero(hero: HTMLElement, change: (mood: Mood) => void) {
  const every = (selector: string) => [...hero.querySelectorAll<HTMLElement>(selector)]
  const canvas = hero.querySelector('canvas')!,
    stage = hero.querySelector<HTMLElement>('[data-stage]')!,
    layers = every('[data-lapis]'),
    groups = every('[data-g]'),
    bottles = every('[data-stage] img') as HTMLImageElement[]
  const media = matchMedia(calm),
    slim = matchMedia(narrow),
    listeners = new AbortController(),
    options = { signal: listeners.signal },
    began = performance.now()
  let now: Mood = 'ARASS',
    /** Letak perpindahan: 0 dunia laut, 1 dunia awan. */
    s = 0,
    settled = true,
    seen = true,
    hold = 0,
    since = began,
    last = began,
    loop = 0,
    timer = 0,
    fading = 0,
    size = '',
    mouse: [number, number] = [0, 0],
    aim: [number, number] = [0, 0],
    from: [number, number] | undefined
  const sea = createSea(canvas)
  const other = () => moods[1 - moods.indexOf(now)]!
  function wait(ms: number) {
    clearTimeout(timer)
    timer = window.setTimeout(() => {
      if (!document.hidden && seen) pick(other())
    }, ms)
  }
  function arrive() {
    settled = true
    wait(hold || Math.max(2500, stay - (performance.now() - since)))
  }
  function pick(mood: Mood, byHand = false) {
    hold = byHand ? 10_000 : 0
    since = performance.now()
    if (mood === now) return void (settled && wait(hold))
    now = mood
    settled = false
    clearTimeout(timer)
    change(mood)
    if (media.matches) fade()
    else kick()
  }
  /** Gerakan dikurangi: hanya memudar lalu muncul. */
  function fade() {
    const parts = [canvas, stage, ...layers],
      timing = { duration: 650, easing: 'ease-in-out', fill: 'both' } as const
    for (const x of parts) x.animate([{ opacity: 1 }, { opacity: 0 }], timing)
    clearTimeout(fading)
    fading = window.setTimeout(() => {
      s = moods.indexOf(now)
      kick()
      for (const x of parts) x.animate([{ opacity: 0 }, { opacity: 1 }], timing)
      arrive()
    }, 700)
  }
  function measure() {
    const next = stage.clientWidth + 'x' + stage.clientHeight
    if (next === size || !bottles.every((x) => x.offsetWidth)) return
    size = next
    if (!sea) return
    const items = (group: HTMLElement) =>
      bottles
        .filter((x) => group.contains(x))
        .sort((a, b) => Number(getComputedStyle(a).zIndex) - Number(getComputedStyle(b).zIndex))
        .map((x): [Key, number, number] => [x.dataset.key as Key, x.offsetLeft + x.offsetWidth / 2, x.offsetHeight])
    const [first, second] = groups.map(items),
      w = stage.clientWidth,
      h = stage.clientHeight
    void productSheet().then(
      (sheet) => {
        if (listeners.signal.aborted) return
        sea.mirror(0, arrange(sheet, first!, w, h))
        sea.mirror(1, arrange(sheet, second!, w, h))
        if (media.matches) kick()
      },
      () => undefined,
    )
  }
  function draw(t: number) {
    const still = media.matches,
      morning = smooth(0, 1, s),
      shown = [1 - smooth(0, 0.62, s), smooth(0.38, 1, s)] as const,
      bob = still ? 0 : Math.sin(t * 0.6) * 2
    mouse = mouse.map((v, i) => v + (aim[i]! - v) * 0.03) as [number, number]
    measure()
    for (const [i, x] of bottles.entries()) {
      const y = still ? 0 : bob + Math.sin(t * 0.55 + i * 1.3) * 1.4
      x.style.transform = `translate(${(mouse[0] * 12 * number(x, 'd')).toFixed(2)}px,${y.toFixed(2)}px)`
    }
    for (const [i, x] of groups.entries()) {
      x.style.opacity = shown[i]!.toFixed(3)
      x.style.visibility = shown[i] ? 'visible' : 'hidden'
    }
    const mood = moods[s < 0.5 ? 0 : 1]
    if (hero.dataset.mood !== mood) {
      hero.dataset.mood = mood
      hero.toggleAttribute('data-light', mood === 'XANARA')
    }
    hero.style.setProperty('--redup', (1 - morning).toFixed(3))
    clouds(layers, s, t)
    sea?.draw({
      time: t * 0.6,
      morning,
      first: shown[0],
      second: shown[1],
      sun: slim.matches ? 0.74 : 1,
      horizon: 0.42,
      mouse,
      box: {
        x: hero.clientWidth / 2 + mouse[0] * 12,
        y: stage.offsetTop + stage.offsetHeight * 0.99 + bob,
        w: stage.offsetWidth,
        h: stage.offsetHeight,
      },
    })
  }
  function kick() {
    cancelAnimationFrame(loop)
    loop = requestAnimationFrame(frame)
  }
  function frame(at: number) {
    if (!seen) return
    const passed = Math.min(100, Math.max(0, at - last))
    last = at
    if (media.matches) return draw(6)
    if (!settled) {
      const goal = moods.indexOf(now),
        most = passed / travel
      s = Math.abs(goal - s) <= most ? goal : s + Math.sign(goal - s) * most
      if (s === goal) arrive()
    }
    draw((at - began) / 1000 + 6)
    loop = requestAnimationFrame(frame)
  }
  hero.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse') aim = [e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5]
    },
    options,
  )
  stage.addEventListener('pointerdown', (e) => void (from = [e.clientX, e.clientY]), options)
  window.addEventListener(
    'pointerup',
    (e) => {
      const start = from
      from = undefined
      if (!start) return
      const across = Math.abs(e.clientX - start[0])
      if (across > 40 && across > Math.abs(e.clientY - start[1])) pick(other(), true)
    },
    options,
  )
  window.addEventListener('pointercancel', () => void (from = undefined), options)
  window.addEventListener('resize', kick, options)
  media.addEventListener('change', () => (arrive(), kick()), options)
  for (const x of bottles) x.addEventListener('load', () => ((size = ''), kick()), options)
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) return
      if (settled) wait(stay - travel)
      kick()
    },
    options,
  )
  const sight = new IntersectionObserver((entries) => {
    const shown = entries.at(-1)!.isIntersecting
    if (shown && !seen && settled) wait(stay - travel)
    seen = shown
    kick()
  })
  sight.observe(canvas)
  for (const x of groups) x.style.visibility = 'visible'
  arrive()
  kick()
  return {
    pick,
    remove() {
      listeners.abort()
      sight.disconnect()
      cancelAnimationFrame(loop)
      clearTimeout(timer)
      clearTimeout(fading)
      sea?.close()
    },
  }
}

/** Kisah Bunda Ara: satu layar, dari malam berbintang ke matahari terbit di gurun. */
export function installStory(
  el: HTMLElement,
  show: (state: { scene: number; playing: boolean; ended: boolean }) => void,
) {
  const scenes = [...el.querySelectorAll<HTMLElement>('[data-adegan]')],
    marks = [...el.querySelectorAll<HTMLElement>('[data-garis] i')],
    slim = matchMedia(narrow),
    listeners = new AbortController(),
    options = { signal: listeners.signal },
    length = scenes.map((x) => 2600 + x.textContent.trim().split(/\s+/).length * 330)
  let scene = 0,
    filled = 0,
    dawn = 0,
    playing = true,
    ended = false,
    watched = false,
    met = false,
    held = false,
    last = 0,
    timer = 0,
    from: [number, number] | undefined
  const sand = createCanvas(el.querySelector('canvas')!, desert, ['r', 'c', 't', 'p', 'sx', 'hz', 'sk', 'g'])
  let painted = false
  void sand?.texture(image('gurun')).then(
    (ready) => (painted = ready),
    () => undefined,
  )
  const tell = () => show({ scene, playing, ended })
  function go(next: number) {
    scene = Math.max(0, Math.min(scenes.length - 1, next))
    filled = 0
    ended = false
    for (const [i, x] of scenes.entries()) {
      x.classList.remove('ar-kini')
      if (i !== scene) continue
      // Kata-katanya masuk lagi dari awal.
      void x.offsetWidth
      x.classList.add('ar-kini')
    }
    el.style.setProperty('--terang', (0.76 + 0.26 * (scene / (scenes.length - 1))).toFixed(2))
    tell()
  }
  function step(now: number) {
    const passed = Math.min(100, now - last)
    last = now
    if (playing && !held && watched && !document.hidden && !ended) {
      filled = Math.min(1, filled + passed / length[scene]!)
      if (filled === 1) {
        if (scene < scenes.length - 1) go(scene + 1)
        else {
          ended = true
          tell()
        }
      }
    }
    for (const [i, x] of marks.entries())
      x.style.setProperty('--isi', i < scene ? '1' : i > scene ? '0' : filled.toFixed(3))
    const goal = Math.min(1, (scene + filled) / (scenes.length - 0.6))
    dawn += (goal - dawn) * Math.min(1, passed / 900)
    if (!sand || !painted) return
    const small = slim.matches,
      scale = sand.scale(small ? 420_000 : 1_150_000)
    if (!scale) return
    sand.fit(scale)
    const { gl, at } = sand,
      wide = el.clientWidth
    gl.uniform2f(at.r, gl.drawingBufferWidth, gl.drawingBufferHeight)
    gl.uniform1f(at.t, now / 1000)
    gl.uniform1f(at.p, dawn)
    gl.uniform2f(at.c, small ? 0.6 : 0.5, 0)
    gl.uniform1f(at.sx, small ? 0.84 : 0.5 - 0.105 * Math.min(1, 1440 / wide))
    gl.uniform1f(at.hz, small ? 0.33 : 0.52)
    gl.uniform1f(at.sk, small ? 0.8 : Math.min(1, (1.96 * el.clientHeight) / wide))
    sand.draw()
  }
  const own = (e: Event) => !!(e.target as Element).closest('[data-kendali]')
  function release() {
    clearTimeout(timer)
    const was = held
    held = false
    return was
  }
  el.addEventListener(
    'pointerdown',
    (e) => {
      if (own(e) || e.button) return
      from = [e.clientX, e.clientY]
      clearTimeout(timer)
      timer = window.setTimeout(() => (held = true), 280)
    },
    options,
  )
  window.addEventListener('pointercancel', () => ((from = undefined), release()), options)
  window.addEventListener(
    'pointerup',
    (e) => {
      const start = from,
        was = release()
      from = undefined
      // Menahan hanya menjeda. Ceritanya lanjut saat dilepas.
      if (!start || was) return
      const across = e.clientX - start[0],
        down = Math.abs(e.clientY - start[1])
      if (Math.abs(across) > 40 && Math.abs(across) > down) go(scene + (across < 0 ? 1 : -1))
      else if (Math.abs(across) < 8 && down < 8 && !String(getSelection()))
        go(scene + (e.clientX < el.clientWidth * 0.34 ? -1 : 1))
    },
    options,
  )
  el.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'ArrowRight') go(scene + 1)
      else if (e.key === 'ArrowLeft') go(scene - 1)
    },
    options,
  )
  const stop = whileSeen(el, step)
  const sight = new IntersectionObserver(
    (entries) => {
      watched = entries.at(-1)!.intersectionRatio >= 0.55
      if (!watched || met) return
      met = true
      go(0)
    },
    { threshold: [0, 0.55, 0.8] },
  )
  sight.observe(el)
  go(0)
  return {
    go,
    toggle() {
      if (ended) {
        playing = true
        go(0)
      } else {
        playing = !playing
        tell()
      }
    },
    /** Label kursor di titik ini. */
    hint(e: PointerEvent) {
      if (own(e)) return ''
      if (e.clientX < el.clientWidth * 0.34) return scene ? 'Kembali' : ''
      return scene < scenes.length - 1 ? 'Lanjut' : ''
    },
    remove() {
      listeners.abort()
      stop()
      sight.disconnect()
      clearTimeout(timer)
      sand?.close()
    },
  }
}

/** Nama, x, z, dan tinggi. Parfum di depan, XANARA lebih tinggi di sela-selanya supaya labelnya terbaca. */
const seats: [Key, number, number, number][] = [
  ['MAJES', -1.25, 0, 1],
  ['MATARA', 0, -0.12, 1.05],
  ['SEVRA', 1.3, 0, 1],
  ['SERUM', -2.03, 0.62, 1.3],
  ['SOAP', -0.68, 0.74, 1.34],
  ['SUNSCREEN', 0.69, 0.74, 1.47],
  ['MIST', 2.05, 0.62, 1.5],
]
/** Penutup: tujuh produk di atas meja batu, dengan cahaya hangat yang lewat pelan. */
export function installTable(el: HTMLElement) {
  const base = createCanvas(el.querySelector('canvas')!, table, ['r', 't', 'S', 'lx', 'cx', 'R', 'O', 'a'])
  if (!base) return () => undefined
  const slim = matchMedia(narrow),
    still = matchMedia(calm).matches,
    listeners = new AbortController(),
    { gl, at } = base
  let ready = false,
    tall = '',
    latest = 0
  function draw(t: number) {
    if (!ready) return
    latest = t
    const small = slim.matches,
      wide = el.clientWidth,
      unit = small
        ? Math.min(wide * 0.5, window.innerHeight * 0.44, 260)
        : Math.min((wide * 0.93) / 4.45, window.innerHeight * 0.42, 350),
      next = Math.round(unit * 2.36) + 'px'
    if (tall !== next) el.style.setProperty('--meja', (tall = next))
    const scale = base!.scale(small ? 760_000 : 2_000_000)
    if (!scale) return
    base!.fit(scale)
    const sway = Math.sin(t * 0.17 - 0.5),
      room = Math.max(0, (4.5 - wide / unit) / 2)
    gl.uniform2f(at.r, gl.drawingBufferWidth, gl.drawingBufferHeight)
    gl.uniform1f(at.t, t)
    gl.uniform1f(at.S, unit * scale)
    gl.uniform1f(at.cx, still ? 0 : sway * (room + 0.05))
    gl.uniform1f(at.lx, still ? -0.7 : sway * 1.7)
    gl.uniform4fv(at.R, seats.flatMap(([n]) => cells[n].slice(0, 4)))
    gl.uniform4fv(at.O, seats.flatMap(([n, x, z, h]) => [x, z, h * cells[n][4], h]))
    base!.draw()
  }
  void base.texture(productSheet(), true, slim.matches ? 2048 : 0).then(
    (done) => {
      ready = done
      if (!done) return
      el.classList.add('ar-nyata')
      draw(0)
    },
    () => undefined,
  )
  window.addEventListener('resize', () => draw(latest), { signal: listeners.signal })
  const stop = whileSeen(el, (now) => draw(still ? 0 : now / 1000), still)
  return () => {
    listeners.abort()
    stop()
    base.close()
  }
}

/** Perjalanan geser khusus HP: satu produk besar per geseran, dari laut parfum ke pagi XANARA. */
export function installJourney(el: HTMLElement, show: (i: number) => void) {
  const every = (selector: string) => [...el.querySelectorAll<HTMLElement>(selector)]
  const rail = el.querySelector<HTMLElement>('[data-rel]')!,
    slides = every('[data-slide]'),
    bottles = slides.map((x) => x.querySelector('img')!),
    texts = every('[data-teks] article'),
    layers = every('[data-lapis]'),
    /** Produk pertama brand kedua. */
    turn = texts.findIndex((x) => x.dataset.mood === 'XANARA'),
    still = matchMedia(calm).matches,
    listeners = new AbortController(),
    options = { signal: listeners.signal }
  let width = 0,
    height = 0,
    view = 0,
    pace = 0,
    feet = 0,
    tall = 0,
    size = '',
    at = -1,
    aimed = 0,
    until = 0,
    swing = 0,
    swings = 0,
    timer = 0,
    known = false
  const places = slides.map(() => ({ x: 0, w: 0, h: 0 }))
  const sea = createSea(el.querySelector('canvas')!)
  function learn() {
    if (known) return
    known = true
    swing = 0
    clearTimeout(timer)
    el.classList.add('ar-tahu')
  }
  function measure() {
    width = el.clientWidth
    height = el.clientHeight
    view = rail.clientWidth
    pace = slides[0]!.offsetWidth
    if (!width || !pace) return
    for (const [i, x] of bottles.entries()) {
      places[i]!.w = x.offsetWidth
      places[i]!.h = x.offsetHeight
    }
    feet = slides[0]!.offsetTop + slides[0]!.offsetHeight
    const next = [width, height, places[0]!.h].join('x')
    if (sea && next !== size && places.every((x) => x.h)) {
      size = next
      tall = Math.max(...places.map((x) => x.h))
      const row = (from: number, to: number) => {
        const list = bottles.slice(from, to)
        return [
          list.map((x, i): [Key, number, number] => [x.dataset.key as Key, width * (i + 0.5), places[from + i]!.h]),
          width * list.length,
          tall,
        ] as const
      }
      void productSheet().then(
        (sheet) => {
          if (listeners.signal.aborted) return
          sea.mirror(0, arrange(sheet, ...row(0, turn)))
          sea.mirror(1, arrange(sheet, ...row(turn, slides.length)))
          if (still) draw(6)
        },
        () => undefined,
      )
    }
    if (still) draw(6)
  }
  /** Letak tengah produk berjarak d dari yang sedang dilihat. Tetangganya mengintip di tepi layar. */
  function place(d: number, w: number) {
    const away = Math.abs(d),
      edge = view / 2 - view * 0.085 + w * 0.41
    return Math.sign(d) * (away <= 1 ? away * edge : edge + (away - 1) * view)
  }
  function draw(t: number) {
    if (!pace) return
    const real = Math.max(0, Math.min(slides.length - 1, rail.scrollLeft / pace))
    let p = real
    if (swing) {
      const u = (performance.now() - swing) / 1900
      if (u >= 1) swing = 0
      else p += 0.26 * Math.sin(Math.PI * u) ** 2
    }
    const s = Math.max(0, Math.min(1, p - turn + 1)),
      morning = smooth(0, 1, s),
      near = Math.round(real),
      second = near >= turn
    for (const [i, x] of bottles.entries()) {
      const d = i - p,
        away = Math.min(1, Math.abs(d)),
        shown = Math.abs(d) < 1.6,
        text = texts[i]!,
        side = i - real,
        clear = Math.max(0, 1 - Math.abs(side) * 2.3)
      x.style.visibility = shown ? 'visible' : 'hidden'
      text.style.opacity = clear.toFixed(3)
      text.style.visibility = clear ? 'visible' : 'hidden'
      text.style.transform = `translateX(${(side * 46).toFixed(1)}px)`
      text.inert = i !== near
      if (!shown) continue
      const own = places[i]!,
        y = still ? 0 : Math.sin(t * 0.9 + i) * 3
      own.x = place(d, own.w)
      x.style.transform = `translate(calc(-50% + ${(own.x - d * pace).toFixed(1)}px),${y.toFixed(1)}px) scale(${(1 - 0.18 * away).toFixed(3)})`
      slides[i]!.style.zIndex = away < 0.5 ? '2' : '1'
    }
    if (near !== at) {
      at = near
      el.dataset.dunia = moods[second ? 1 : 0]
      el.toggleAttribute('data-light', second)
      show(near)
    }
    el.style.setProperty('--s', morning.toFixed(3))
    clouds(layers, s, t)
    const first = second ? turn : 0,
      count = second ? slides.length - turn : turn,
      clear = 1 - 0.9 * Math.min(1, Math.abs(near - p) * 2)
    sea?.draw({
      time: t * 0.6 + 6,
      morning,
      first: second ? 0 : clear,
      second: second ? clear : 0,
      sun: 0.74,
      horizon: height < 500 ? 0.31 : 1 - feet / height + 0.045,
      center: view / 2 / width,
      mouse: [0, 0],
      box: {
        x: view / 2 + places[near]!.x + ((count - 1) / 2 - (near - first)) * width,
        y: feet - 1,
        w: width * count,
        h: tall || 1,
      },
    })
  }
  /** Tujuan geseran yang masih berjalan, supaya panah yang ditekan beruntun tetap maju. */
  const aim = () => (performance.now() < until ? aimed : Math.max(at, 0))
  function go(i: number) {
    aimed = Math.max(0, Math.min(slides.length - 1, i))
    until = performance.now() + 500
    if (aimed) learn()
    rail.style.scrollSnapType = ''
    rail.scrollTo({ left: aimed * pace, behavior: still ? 'auto' : 'smooth' })
  }
  /** Geser dengan mouse di mana saja, atau dengan jari yang mulai dari tulisan dan tombol. */
  function drag(box: HTMLElement, mouseOnly = false) {
    let start: { x: number; left: number; i: number; t: number; id: number } | undefined,
      moved = false
    box.addEventListener(
      'pointerdown',
      (e) => {
        moved = false
        if (e.button || (mouseOnly && e.pointerType !== 'mouse')) return
        start = { x: e.clientX, left: rail.scrollLeft, i: Math.max(at, 0), t: e.timeStamp, id: e.pointerId }
      },
      options,
    )
    window.addEventListener(
      'pointermove',
      (e) => {
        if (!start || e.pointerId !== start.id) return
        const across = e.clientX - start.x
        if (!moved && Math.abs(across) < 7) return
        if (!moved) {
          moved = true
          el.classList.add('ar-seret')
          rail.style.scrollSnapType = 'none'
        }
        rail.scrollLeft = start.left - (across * pace) / (view * 0.62)
      },
      options,
    )
    const release = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return
      const { x, i, t } = start,
        across = e.clientX - x
      start = undefined
      if (!moved) return
      el.classList.remove('ar-seret')
      const fast = Math.abs(across) > 24 && Math.abs(across) / Math.max(1, e.timeStamp - t) > 0.35,
        near = Math.round(rail.scrollLeft / pace)
      go(fast && near === i ? i - Math.sign(across) : near)
    }
    window.addEventListener('pointerup', release, options)
    window.addEventListener('pointercancel', release, options)
    box.addEventListener(
      'click',
      (e) => {
        if (!moved) return
        moved = false
        e.preventDefault()
        e.stopImmediatePropagation()
      },
      { ...options, capture: true },
    )
    box.addEventListener('dragstart', (e) => e.preventDefault(), options)
  }
  drag(rail, true)
  for (const x of every('[data-teks],[data-bawah]')) drag(x)
  rail.addEventListener(
    'scroll',
    () => {
      if (rail.scrollLeft > pace * 0.5) learn()
      if (still) draw(6)
    },
    { ...options, passive: true },
  )
  window.addEventListener('resize', measure, options)
  for (const x of bottles) x.addEventListener('load', measure, options)
  const stop = whileSeen(el, (now) => draw(still ? 6 : now / 1000), still)
  // Produk berikutnya melongok masuk, paling banyak tiga kali, sampai orang menggeser sendiri.
  function invite() {
    if (known || swings >= 3) return
    if (rail.scrollLeft < 4) {
      swing = performance.now()
      swings++
    }
    timer = window.setTimeout(invite, 5200)
  }
  const sight = new IntersectionObserver(
    (entries) => {
      clearTimeout(timer)
      if (entries.at(-1)!.isIntersecting && !still) timer = window.setTimeout(invite, 900)
    },
    { threshold: 0.7 },
  )
  sight.observe(el)
  measure()
  draw(6)
  return {
    go,
    step: (by: 1 | -1) => go(aim() + by),
    /** Ketukan di samping produk yang sedang dilihat berarti produk tetangganya. Nol berarti produk ini sendiri. */
    side(x: number): -1 | 0 | 1 {
      const half = places[Math.max(at, 0)]!.w / 2 + 12,
        from = x - rail.getBoundingClientRect().left - view / 2
      return from > half ? 1 : from < -half ? -1 : 0
    },
    remove() {
      listeners.abort()
      stop()
      sight.disconnect()
      clearTimeout(timer)
      sea?.close()
    },
  }
}

/** Parallax dan isi yang masuk saat pertama terlihat. */
export function installReveal(root: HTMLElement) {
  const media = matchMedia(calm),
    listeners = new AbortController(),
    options = { signal: listeners.signal, passive: true }
  let waiting = 0
  function shift() {
    waiting = 0
    for (const x of root.querySelectorAll<HTMLElement>('[data-par]')) {
      const box = x.getBoundingClientRect(),
        tall = window.innerHeight
      if (box.bottom < -200 || box.top > tall + 200) continue
      const k = (box.top + box.height / 2 - tall / 2) / tall
      x.style.translate = media.matches ? '' : `0 ${(-k * number(x, 'par')).toFixed(1)}px`
    }
  }
  const plan = () => void (waiting ||= requestAnimationFrame(shift))
  window.addEventListener('scroll', plan, options)
  window.addEventListener('resize', plan, options)
  plan()
  const easing = 'cubic-bezier(.16,.8,.24,1)'
  const sight = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue
        sight.unobserve(target)
        if (media.matches) continue
        if (target.hasAttribute('data-words'))
          for (const [i, word] of [...target.children].entries())
            word.animate([{ opacity: 0, transform: 'translateY(.4em)' }, { opacity: 1, transform: 'none' }], {
              duration: 1500, delay: i * 190, easing, fill: 'backwards',
            })
        else
          target.animate([{ opacity: 0, transform: 'translateY(38px)' }, { opacity: 1, transform: 'none' }], {
            duration: 1200, easing,
          })
      }
    },
    { threshold: 0.12 },
  )
  for (const x of root.querySelectorAll('[data-in],[data-words]')) sight.observe(x)
  return () => {
    listeners.abort()
    sight.disconnect()
    cancelAnimationFrame(waiting)
  }
}

/** Label kecil di dekat kursor, hanya untuk mouse. `text` kosong menyembunyikannya. */
export function followCursor(label: HTMLElement, el: HTMLElement, text: (e: PointerEvent) => string, dark = false) {
  const listeners = new AbortController(),
    options = { signal: listeners.signal }
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return () => undefined
  const hide = () => label.classList.remove('ar-ada')
  const move = (e: PointerEvent) => {
    const next = e.pointerType === 'mouse' ? text(e) : ''
    label.classList.toggle('ar-ada', !!next)
    if (!next) return
    if (label.textContent !== next) label.textContent = next
    label.classList.toggle('ar-tua', dark)
    const x = Math.min(window.innerWidth - label.offsetWidth - 12, e.clientX + 18),
      y = Math.min(window.innerHeight - 52, e.clientY + 20)
    label.style.transform = `translate(${x}px,${y}px)`
  }
  el.addEventListener('pointermove', move, options)
  el.addEventListener('pointerup', (e) => requestAnimationFrame(() => move(e)), options)
  el.addEventListener('pointerleave', hide, options)
  window.addEventListener('scroll', hide, { ...options, passive: true })
  return () => {
    listeners.abort()
    hide()
  }
}
