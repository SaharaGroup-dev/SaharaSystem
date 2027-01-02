import { ocean, vertex } from './shaders'

export const moods = ['ARASS', 'XANARA'] as const
export type Mood = (typeof moods)[number]
export type Key = 'MATARA' | 'MAJES' | 'SEVRA' | 'SERUM' | 'SOAP' | 'SUNSCREEN' | 'MIST'

export const image = (name: string) => '/aset/landing/' + name + '.webp'
/** Layar sempit atau HP yang dimiringkan. Kueri yang sama dipakai di landing.css. */
export const narrow = '(max-width: 860px), (max-width: 960px) and (max-height: 500px)'
export const calm = '(prefers-reduced-motion: reduce)'
/** Naik halus dari 0 ke 1 di antara a dan b. */
export function smooth(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Letak tiap produk di lembar.webp: kiri, atas, lebar, tinggi, lalu perbandingan lebar terhadap tinggi. */
export const cells: Record<Key, readonly [number, number, number, number, number]> = {
  MAJES: [0.0029296875, 0.01171875, 0.1630859375, 0.9765625, 0.668],
  MATARA: [0.171875, 0.01171875, 0.1630859375, 0.9765625, 0.668],
  SEVRA: [0.3408203125, 0.01171875, 0.16259765625, 0.9765625, 0.666],
  SERUM: [0.50927734375, 0.01171875, 0.087646484375, 0.9765625, 0.359],
  SOAP: [0.602783203125, 0.01171875, 0.084716796875, 0.9765625, 0.347],
  SUNSCREEN: [0.693359375, 0.01171875, 0.102783203125, 0.9765625, 0.421],
  MIST: [0.802001953125, 0.01171875, 0.0654296875, 0.9765625, 0.268],
}
const load = (src: string) =>
  new Promise<HTMLImageElement>((done, fail) => {
    const photo = new Image()
    photo.onload = () => done(photo)
    photo.onerror = fail
    photo.src = src
  })
let sheet: Promise<HTMLImageElement> | undefined
/** Satu lembar berisi ketujuh produk, dipakai bersama oleh laut, perjalanan geser, dan penutup. */
export const productSheet = () =>
  (sheet ??= load(image('lembar')).catch((error: unknown) => {
    sheet = undefined
    throw error
  }))

/** Nama penggambar yang memakai prosesor. Sebagian browser tidak menandainya sebagai lambat. */
const software = /swiftshader|llvmpipe|softpipe|basic render|software/i
let slow: boolean | undefined
/** Diperiksa di kanvas terpisah, karena kanvas yang batal dipakai tetap menutupi latarnya. */
function drawnByProcessor() {
  if (slow !== undefined) return slow
  const gl = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true })
  if (!gl) return (slow = true)
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  slow = software.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return slow
}
type Uniforms<N extends string> = Record<N, WebGLUniformLocation | null>
/** Kanvas WebGL satu bidang penuh. Kosong bila perangkat tidak mendukung, jadi latar CSS yang terlihat. */
export function createCanvas<N extends string>(canvas: HTMLCanvasElement, fragment: string, names: readonly N[]) {
  // Tanpa kartu grafis, browser menggambar lewat prosesor dan seluruh halaman ikut tersendat.
  if (drawnByProcessor()) return
  const gl = canvas.getContext('webgl', {
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  })
  const program = gl?.createProgram()
  if (!gl || !program) return
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program, 'a')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
  const at = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(program, n)])) as Uniforms<N>
  let closed = false
  return {
    gl,
    at,
    get closed() {
      return closed
    },
    /** `small` mengecilkan gambar dulu, `mip` untuk gambar berukuran pangkat dua yang dilihat dari jauh. */
    async texture(source: Promise<HTMLImageElement> | string, mip = false, small = 0) {
      const photo = await (typeof source === 'string' ? load(source) : source)
      if (closed) return false
      let pixels: HTMLImageElement | HTMLCanvasElement = photo
      if (small) {
        pixels = document.createElement('canvas')
        pixels.width = small
        pixels.height = Math.round((small * photo.height) / photo.width)
        const pen = pixels.getContext('2d')
        if (!pen) return false
        pen.imageSmoothingQuality = 'high'
        pen.drawImage(photo, 0, 0, pixels.width, pixels.height)
      }
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, mip)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      if (mip) gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
      return true
    },
    /** Samakan ukuran kanvas dengan kotaknya. `scale` piksel kanvas per piksel CSS. */
    fit(scale: number) {
      const w = Math.round(canvas.clientWidth * scale),
        h = Math.round(canvas.clientHeight * scale)
      if (canvas.width === w && canvas.height === h) return
      canvas.width = w
      canvas.height = h
      gl.viewport(0, 0, w, h)
    },
    /** Skala supaya jumlah piksel tidak melebihi `most`. Nol bila kanvasnya sedang tidak tampil. */
    scale(most: number) {
      const area = canvas.clientWidth * canvas.clientHeight
      return area && Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(most / area))
    },
    draw: () => gl.drawArrays(gl.TRIANGLES, 0, 3),
    /** Browser membatasi jumlah konteks WebGL, jadi dilepas saat keluar halaman. */
    close() {
      closed = true
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}

const tones = {
  ARASS: { cTop: [0.055, 0.026, 0.016], cLow: [0.7, 0.36, 0.1], cSun: [1, 0.76, 0.4], cDeep: [0.085, 0.035, 0.012] },
  XANARA: { cTop: [0.76, 0.8, 0.84], cLow: [1.08, 0.95, 0.8], cSun: [0.7, 0.55, 0.34], cDeep: [0.46, 0.47, 0.46] },
}
const lights = ['cTop', 'cLow', 'cSun', 'cDeep'] as const
/** Semua ukuran dalam piksel CSS. `first` dan `second` adalah terlihatnya pantulan tiap brand. */
type View = {
  time: number
  morning: number
  first: number
  second: number
  sun: number
  horizon: number
  center?: number
  mouse: [number, number]
  box: { x: number; y: number; w: number; h: number }
}
/** Laut dengan pantulan produk. */
export function createSea(canvas: HTMLCanvasElement) {
  const base = createCanvas(canvas, ocean, [
    'r', 't', 'hz', 'cx', 'hasTex', 'sr', 'e', 'da', 'db', 'cTop', 'cLow', 'cSun', 'cDeep', 'bt', 'mo', 'ta', 'tb',
  ])
  if (!base) return
  const { gl, at } = base
  const mirrors: [WebGLTexture?, WebGLTexture?] = []
  return {
    close: base.close,
    /** Gambar pantulan untuk brand ke-`i`. */
    mirror(i: 0 | 1, pixels: HTMLCanvasElement) {
      if (base.closed) return
      if (mirrors[i]) gl.deleteTexture(mirrors[i])
      const texture = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      mirrors[i] = texture
    },
    draw({ time, morning, first, second, sun, horizon, center = 0.5, mouse, box }: View) {
      const width = canvas.clientWidth,
        height = canvas.clientHeight,
        dense = window.devicePixelRatio || 1
      if (base.closed || !width || !height) return
      const q = width < 861 ? Math.min(dense, 1.15) : Math.min(dense, 1.5) * (width > 1500 ? 0.72 : 0.85)
      base.fit(q)
      gl.uniform2f(at.r, canvas.width, canvas.height)
      gl.uniform1f(at.t, time)
      gl.uniform1f(at.e, morning)
      gl.uniform1f(at.da, first)
      gl.uniform1f(at.db, second)
      gl.uniform1f(at.sr, sun)
      gl.uniform1f(at.hz, horizon)
      gl.uniform1f(at.cx, center)
      for (const n of lights)
        gl.uniform3fv(at[n], tones.ARASS[n].map((v, i) => v + (tones.XANARA[n][i]! - v) * morning))
      gl.uniform2fv(at.mo, mouse)
      gl.uniform4f(at.bt, box.x * q, canvas.height - box.y * q, box.w * q, box.h * q)
      gl.uniform1f(at.hasTex, mirrors[0] && mirrors[1] ? 1 : 0)
      for (const [i, place] of [at.ta, at.tb].entries()) {
        gl.activeTexture(gl.TEXTURE0 + i)
        gl.bindTexture(gl.TEXTURE_2D, mirrors[i] ?? null)
        gl.uniform1i(place, i)
      }
      base.draw()
    },
  }
}
/** Susun produk berjajar untuk pantulannya. `items`: nama, x tengah, dan tinggi, dengan kaki di tepi bawah bidang. */
export function arrange(sheet: HTMLImageElement, items: [Key, number, number][], width: number, height: number) {
  const canvas = document.createElement('canvas'),
    k = Math.min(2, 1400 / width)
  canvas.width = Math.round(width * k)
  canvas.height = Math.round(height * k)
  const pen = canvas.getContext('2d')
  for (const [name, x, h] of items) {
    const [left, top, wide, tall, ratio] = cells[name],
      w = h * ratio
    pen?.drawImage(
      sheet,
      left * sheet.width, top * sheet.height, wide * sheet.width, tall * sheet.height,
      (x - w / 2) * k, (height - h) * k, w * k, h * k,
    )
  }
  return canvas
}
/** Dua awan tipis di tepi kiri dan kanan, masuk sedikit lalu hampir diam. */
export function clouds(layers: HTMLElement[], s: number, t: number) {
  const shown = smooth(0.1, 1, s)
  for (const [i, x] of layers.entries()) {
    x.style.visibility = shown ? 'visible' : 'hidden'
    if (!shown) continue
    const side = i ? 1 : -1
    x.style.opacity = shown.toFixed(3)
    x.style.transform = `translate3d(${(side * (1 - shown) * 9 + Math.sin(t * 0.045 + side) * 0.5).toFixed(3)}vw,0,0)`
  }
}
