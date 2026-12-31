import { useEffect, useState } from 'react'
import type { PO } from '@ara/core/domain'
import { useScreen, whatsapp } from './ui'

type Letter = { version: number; lines: string[] }
export function PurchaseLetter({ po }: { po: PO }) {
  const { s, a, show, run } = useScreen()
  const version = po.versions.length
  const selected = Number(new URLSearchParams(location.search).get('surat') ?? version)
  const saved = po.letters?.find((x) => x.version === selected)
  const supplier = s.accounts[po.supplier]!
  const [copy, setCopy] = useState('')
  if (a.role && po.supplier !== a.id) return null
  const link = location.origin + '/app/podetail/' + po.id + '?surat=' + selected
  async function create() {
    const done = await run('po.letter', { id: po.id, version }, 'Surat Pesanan disimpan.')
    if (done) preview(done.value)
  }
  function preview(letter: Letter) {
    show('Surat Pesanan v' + letter.version, <LetterPreview letter={letter} id={po.id} />)
  }
  return (
    <>
      <div className="inline">
        {!a.role && !po.letters?.some((x) => x.version === version) && (
          <button className="btn" onClick={() => void create()}>
            Buat Surat Pesanan
          </button>
        )}
        {po.letters?.map((letter) => (
          <button className="btn" key={letter.version} onClick={() => preview(letter)}>
            Surat Pesanan v{letter.version}
            {letter.version !== version ? ' · Tergantikan' : ''}
          </button>
        ))}
        {!a.role && saved && selected === version && (
          <>
            <button
              className="btn"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link)
                  setCopy('Tautan disalin.')
                } catch {
                  setCopy(link)
                }
              }}
            >
              Salin tautan
            </button>
            <button
              className="btn"
              onClick={() =>
                show(
                  'Kirim ke ' + supplier.name,
                  <DeliveryPreview
                    email={supplier.email}
                    phone={supplier.phone}
                    name={supplier.name}
                    id={po.id}
                    summary={saved.lines.join('\n')}
                    link={link}
                    account={supplier.id}
                  />,
                )
              }
            >
              Kirim ke {supplier.name}
            </button>
          </>
        )}
      </div>
      {copy && <p role="status">{copy}</p>}
      {saved && !!a.role && (
        <p>
          {saved.lines[1]} · {selected === version ? 'Berlaku' : 'Tergantikan'}
        </p>
      )}
    </>
  )
}
function DeliveryPreview({
  email,
  phone,
  name,
  id,
  summary,
  link,
  account,
}: {
  email: string
  phone: string
  name: string
  id: number
  summary: string
  link: string
  account: number
}) {
  const { go } = useScreen()
  const [result, feedback] = useState('')
  const wa =
    'Assalamualaikum, ' +
    name +
    '. ARASS & Co mengajukan pesanan PO #' +
    id +
    '. Mohon konfirmasi ketersediaan dan estimasi pengiriman. ' +
    link
  const mail = 'Pengajuan Pesanan PO #' + id + ' — ARASS & Co\n' + summary + '\n' + link
  return (
    <>
      {!email && !phone && (
        <button className="btn" onClick={() => go('vendor/' + account)}>
          Lengkapi Kontak
        </button>
      )}
      {[
        ['WhatsApp', phone, wa],
        ['Email', email, mail],
      ].map(([kind, to, text]) =>
        to ? (
          <details key={kind}>
            <summary>
              {kind} · {to}
            </summary>
            <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{text}</p>
            <a
              className="btn"
              target="_blank"
              rel="noopener"
              href={
                kind === 'WhatsApp'
                  ? whatsapp(phone, text!)
                  : 'mailto:' + email + '?subject=' + encodeURIComponent(text!.split('\n')[0]!) + '&body=' + encodeURIComponent(text!)
              }
            >
              Buka {kind}
            </a>
            <button
              className="btn"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(text!)
                  feedback('Isi disalin.')
                } catch {
                  feedback('Pilih teks di atas dan salin secara manual.')
                }
              }}
            >
              Salin isi
            </button>
          </details>
        ) : null,
      )}
      <small role="status">{result}</small>
    </>
  )
}
function LetterPreview({ letter, id }: { letter: Letter; id: number }) {
  const [url, set] = useState('')
  const [failed, fail] = useState(false)
  useEffect(() => {
    let active = true
    let object = ''
    async function render() {
      const { default: Document } = await import('pdfkit/js/pdfkit.standalone.js')
      if (!active) return
      const doc = new Document({ size: 'A4', margin: 48 })
      const chunks: ArrayBuffer[] = []
      doc.on('data', (b) => chunks.push(new Uint8Array(b).buffer))
      doc.on('error', () => {
        if (active) fail(true)
      })
      doc.on('end', () => {
        if (!active) return
        object = URL.createObjectURL(new Blob(chunks, { type: 'application/pdf' }))
        set(object)
      })
      letter.lines.forEach((line, i) =>
        doc
          .fontSize(i < 2 ? 17 : 11)
          .text(line)
          .moveDown(),
      )
      doc.end()
    }
    void render().catch(() => {
      if (active) fail(true)
    })
    return () => {
      active = false
      if (object) URL.revokeObjectURL(object)
    }
  }, [letter])
  return (
    <>
      {letter.lines.map((line, i) => (
        <p key={i}>{line}</p>
      ))}
      {url ? (
        <>
          <a className="btn" href={url} download={'PO-' + id + '-v' + letter.version + '.pdf'}>
            Unduh PDF
          </a>
          <object type="application/pdf" data={url} aria-label="Pratinjau PDF" width="100%" height="350">
            Gunakan Unduh PDF untuk membuka dokumen.
          </object>
        </>
      ) : (
        <p role="status">
          {failed ? 'PDF gagal dibuat. Buka kembali surat untuk mencoba lagi.' : 'Menyiapkan PDF…'}
        </p>
      )}
    </>
  )
}
