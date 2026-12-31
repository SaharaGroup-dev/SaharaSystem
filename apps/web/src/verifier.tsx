import { useEffect, useRef, useState } from 'react'
import { currency } from '@ara/core/domain'
import { Icon, Row, useScreen } from './ui'
import { manageTrust, trustKeys, verifySeal, type TrustKey, type Verdict } from './seal'
import { scanImage } from './seal-image'
const reason = (e: unknown) => (e instanceof Error ? e.message : 'INVALID_IMAGE')
const labels: Record<string, string> = {
  REGISTERED_OK: 'Asli dan terdaftar',
  VOID: 'Nota sudah dibatalkan',
  REFUND: 'Dana sudah dikembalikan',
  SUPERSEDED: 'Dokumen sudah diganti',
  PIXEL_TAMPERED: 'Gambar PNG telah diedit. Jangan percaya teks pada gambar.',
  NOT_FOUND_IN_SYSTEM: 'Dokumen tidak tercatat di sistem.',
  DATA_MISMATCH: 'Data berbeda dari transaksi.',
  BELUM_LUNAS: 'Belum lunas. Jangan serahkan barang.',
  INVALID_IMAGE: 'Gambar tidak terbaca. Gunakan PNG asli atau foto QR yang jelas.',
  ROOT_KEY_REVOKED: 'Kunci penerbit sudah dicabut.',
  INVALID_SIGNATURE: 'Tanda tangan tidak sesuai.',
  MALFORMED_TOKEN: 'Kode dokumen tidak terbaca.',
  UNTRUSTED_KEY: 'Kunci penerbit tidak dikenali.',
}
/** Sebab kamera gagal dan cara memulihkannya. Kode selalu bisa diperiksa tanpa kamera. */
function cameraProblem(e: unknown) {
  const other = ' Anda juga bisa memilih gambar atau menempel kode.'
  switch (e instanceof DOMException ? e.name : '') {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Izin kamera ditolak. Izinkan kamera di pengaturan situs pada browser, lalu pindai lagi.' + other
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'Kamera tidak ditemukan di perangkat ini.' + other
    case 'NotReadableError':
      return 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu pindai lagi.' + other
    default:
      return 'Kamera tidak bisa dipakai di browser ini.' + other
  }
}
export function Verifier() {
  const { a } = useScreen()
  const [text, input] = useState(''),
    [result, set] = useState<Verdict>(),
    [error, fail] = useState(''),
    [pixel, seal] = useState(''),
    [camera, toggle] = useState(false),
    [busy, lock] = useState(false),
    [asked, ask] = useState<[kid: number, action: 'rotate' | 'revoke']>()
  const [trust, refresh] = useState<TrustKey[]>([])
  const video = useRef<HTMLVideoElement>(null),
    output = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let live = true
    trustKeys()
      .then((keys) => live && refresh(keys))
      .catch((e: unknown) => live && fail(reason(e)))
    return () => {
      live = false
    }
  }, [])
  useEffect(() => {
    if (result || error) output.current?.scrollIntoView({ block: 'nearest' })
  }, [result, error])
  async function verify(source: string | File) {
    if (busy) return
    lock(true)
    toggle(false)
    fail('')
    set(undefined)
    seal('')
    try {
      const { token, status } =
        typeof source === 'string' ? { token: source, status: '' } : await scanImage(source)
      seal(status)
      set(await verifySeal(token, status === 'PIXEL_TAMPERED'))
    } catch (e) {
      fail(reason(e))
    } finally {
      lock(false)
    }
  }
  const onScan = useRef(verify)
  useEffect(() => {
    onScan.current = verify
  })
  useEffect(() => {
    if (!camera) return
    let end = false,
      stream: MediaStream | undefined,
      timer = 0
    async function start() {
      const read = (await import('jsqr')).default
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      if (end) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      const el = video.current!
      el.srcObject = stream
      await el.play()
      const canvas = document.createElement('canvas'),
        ctx = canvas.getContext('2d', { willReadFrequently: true })!
      let crop = false
      function loop() {
        if (end) return
        const w = el.videoWidth,
          h = el.videoHeight
        if (w && h) {
          const factor = crop ? 0.6 : 1
          crop = !crop
          canvas.width = Math.round(w * factor)
          canvas.height = Math.round(h * factor)
          ctx.drawImage(el, -(w - canvas.width) / 2, -(h - canvas.height) / 2)
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
          const code = read(data.data, data.width, data.height)
          if (code) {
            void onScan.current(code.data)
            return
          }
        }
        timer = window.setTimeout(loop, 220)
      }
      loop()
    }
    void start().catch((e: unknown) => {
      if (!end) {
        toggle(false)
        fail(cameraProblem(e))
      }
    })
    return () => {
      end = true
      clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [camera])
  async function manage([kid, action]: NonNullable<typeof asked>) {
    ask(undefined)
    try {
      refresh(await manageTrust(kid, action))
      set(undefined)
      fail('')
    } catch (e) {
      fail(reason(e))
    }
  }
  const code = pixel === 'PIXEL_TAMPERED' ? pixel : error || result?.code || ''
  const warn = code === 'BELUM_LUNAS'
  return (
    <section
      className="verifier"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        const file = e.dataTransfer.files[0]
        if (file) void verify(file)
      }}
    >
      <div className="inline">
        <button className="btn" disabled={busy} onClick={() => toggle(!camera)}>
          {camera ? 'Matikan kamera' : 'Pindai QR'}
        </button>
        <label className="btn seal-upload">
          Pilih gambar
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void verify(f)
              e.target.value = ''
            }}
          />
        </label>
      </div>
      {camera && <video ref={video} playsInline muted />}
      <label>
        Kode dokumen
        <textarea rows={2} placeholder="SHR1:…" value={text} onChange={(e) => input(e.target.value)} />
      </label>
      <button className="primary" disabled={busy || !text} onClick={() => verify(text)}>
        {busy ? 'Memeriksa…' : 'Periksa kode'}
      </button>
      <div
        ref={output}
        role="status"
        className={
          code ? 'seal-result ' + (code === 'REGISTERED_OK' ? 'verified' : warn ? 'pending' : 'invalid') : ''
        }
      >
        {code && (
          <>
            <strong>{labels[code] ?? 'Ditolak'}</strong>
            <small>
              {code}
              {pixel && pixel !== code ? ' · ' + pixel : ''}
            </small>
          </>
        )}
        {pixel === 'RECOMPRESSED_OR_NONE' && (
          <p>Yang diperiksa hanya QR. Keutuhan gambar tidak dapat dipastikan.</p>
        )}
        {result && (
          <>
            <Row name={result.info.number + ' · ' + result.info.label} side={currency(result.info.total)} />
            {result.items?.map((l, i) => (
              <Row key={i} name={l.qty + ' × ' + l.name} side={currency(l.price * BigInt(l.qty))} />
            )) ?? (
              <small>
                Sidik barang · {result.info.digest}
              </small>
            )}
          </>
        )}
      </div>
      <details>
        <summary>Kunci segel</summary>
        {trust.map((root) => (
          <div key={root.kid}>
            <Row
              name={'Kunci #' + root.kid}
              sub={root.revoked ? 'Dicabut' : root.retired ? 'Hanya verifikasi' : 'Aktif'}
            />
            {!a.role && !root.revoked && (
              <div className="inline">
                {!root.retired && (
                  <button className="btn" onClick={() => ask([root.kid, 'rotate'])}>
                    Rotasi kunci
                  </button>
                )}
                <button className="link" onClick={() => ask([root.kid, 'revoke'])}>
                  Cabut kunci
                </button>
              </div>
            )}
            {asked?.[0] === root.kid && (
              <div className="sure" role="alertdialog" aria-labelledby="yakin">
                <p id="yakin">
                  {asked[1] === 'rotate'
                    ? 'Ganti kunci untuk dokumen baru? Dokumen lama tetap dapat diperiksa.'
                    : 'Cabut kepercayaan? Dokumen terkait akan ditolak.'}
                </p>
                <div className="inline">
                  <button className="primary" autoFocus onClick={() => void manage(asked)}>
                    {asked[1] === 'rotate' ? 'Ya, ganti kunci' : 'Ya, cabut'}
                  </button>
                  <button className="link" onClick={() => ask(undefined)}>
                    Batal
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </details>
    </section>
  )
}
export function VerifyLink() {
  const { show, a } = useScreen()
  if (a.role > 4) return null
  return (
    <button className="device-link" onClick={() => show('Verifier ARASS & Co', <Verifier />)}>
      <Icon name="ShieldCheck" size={17} />
      Verifikasi dokumen
    </button>
  )
}
