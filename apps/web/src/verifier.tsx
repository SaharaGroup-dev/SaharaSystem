import { useEffect, useRef, useState } from 'react'
import { currency } from './domain'
import { Icon, Row, useScreen } from './ui'
import { manageTrust, trustSummary, verifySeal, sealEvents } from './seal'
import { scanImage } from './seal-image'
type Result = Awaited<ReturnType<typeof verifySeal>>
const reason = (e: unknown) => (e instanceof Error ? e.message : 'INVALID_IMAGE')
const labels: Record<string, string> = {
  REGISTERED_OK: 'Asli dan terdaftar dalam sesi ini',
  VOID: 'Nota sudah dibatalkan',
  REFUND: 'Dana sudah dikembalikan',
  SUPERSEDED: 'Dokumen sudah diganti',
  PIXEL_TAMPERED: 'Gambar PNG telah diedit. Jangan percaya teks pada gambar.',
  NOT_FOUND_IN_SYSTEM: 'Dokumen tidak tercatat dalam sesi ini.',
  DATA_MISMATCH: 'Data berbeda dari transaksi.',
  UNSYNCED_OFFLINE_POS: 'Kasir offline belum sinkron',
  BELUM_LUNAS: 'Belum lunas. Jangan serahkan barang.',
  DOCUMENT_EXPIRED: 'Dokumen kedaluwarsa',
  INVALID_IMAGE: 'Gambar tidak terbaca. Gunakan PNG asli atau foto QR yang jelas.',
  CERT_REVOKED: 'Sertifikat perangkat sudah dicabut.',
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
  const { a, s } = useScreen()
  const [text, input] = useState(''),
    [result, set] = useState<Result>(),
    [error, fail] = useState(''),
    [pixel, seal] = useState(''),
    [camera, toggle] = useState(false),
    [busy, lock] = useState(false),
    [asked, ask] = useState<[kid: number, action: 'rotate' | 'device' | 'revoke', id?: string]>()
  const [trust, refresh] = useState<Awaited<ReturnType<typeof trustSummary>>>([]),
    [events, log] = useState<string[]>([])
  const video = useRef<HTMLVideoElement>(null),
    output = useRef<HTMLDivElement>(null)
  const [version, bump] = useState(0)
  useEffect(() => {
    let live = true
    Promise.all([trustSummary(a), sealEvents(a)])
      .then(([items, entries]) => {
        if (live) {
          refresh(items)
          log(entries)
        }
      })
      .catch(() => fail('Penyimpanan lokal tidak tersedia.'))
    return () => {
      live = false
    }
  }, [a, version])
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
      set(await verifySeal(token, s, a, status))
      bump((v) => v + 1)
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
  async function manage([kid, action, id]: NonNullable<typeof asked>) {
    ask(undefined)
    try {
      await manageTrust(a, kid, action, id)
      set(undefined)
      fail('')
      bump((v) => v + 1)
    } catch (e) {
      fail(reason(e))
    }
  }
  const code = pixel === 'PIXEL_TAMPERED' ? pixel : error || result?.code || ''
  const warn = ['UNSYNCED_OFFLINE_POS', 'BELUM_LUNAS', 'DOCUMENT_EXPIRED'].includes(code)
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
                Sidik barang ·{' '}
                {Array.from(result.info.digest, (n) => n.toString(16).padStart(2, '0')).join('')}
              </small>
            )}
          </>
        )}
      </div>
      <details>
        <summary>Kunci dan perangkat demo</summary>
        {trust.map((root, i) => (
          <div key={root.kid}>
            <Row
              name={'Kunci #' + root.kid}
              sub={root.revoked ? 'Dicabut' : i ? 'Hanya verifikasi' : 'Aktif'}
            />
            {!a.role && !root.revoked && (
              <div className="inline">
                {!i && (
                  <button className="btn" onClick={() => ask([root.kid, 'rotate'])}>
                    Rotasi kunci
                  </button>
                )}
                <button className="link" onClick={() => ask([root.kid, 'revoke'])}>
                  Cabut kunci
                </button>
              </div>
            )}
            {root.devices.map((d) => (
              <Row
                key={d.id}
                name={'Kasir ' + d.id}
                sub={d.revoked ? 'Dicabut' : s.accounts[d.owner]?.name}
                side={
                  !d.revoked &&
                  !root.revoked && (
                    <button className="link" onClick={() => ask([root.kid, 'device', d.id])}>
                      Cabut perangkat
                    </button>
                  )
                }
              />
            ))}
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
        {events.map((event, i) => (
          <p key={i}>{event}</p>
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
