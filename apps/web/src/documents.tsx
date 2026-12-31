import { useEffect, useState } from 'react'
import { currency, fmt, ensure } from './domain'
import { poDue, poLines } from './purchasing'
import { useScreen } from './ui'

type Letter = { version: number; lines: string[] }
export function PurchaseLetter({ po }: { po: import('./domain').PO }) {
  const { s, a, show, apply } = useScreen()
  const version = po.versions.length
  const selected = Number(new URLSearchParams(location.search).get('surat') ?? version)
  const saved = po.letters?.find((x) => x.version === selected)
  const supplier = s.accounts[po.supplier]!
  const [copy, setCopy] = useState('')
  if (a.role && po.supplier !== a.id) return null
  const link = location.origin + '/demo/' + po.supplier + '/podetail/' + po.id + '?surat=' + selected
  function create() {
    const lines = [
      s.company,
      'Surat Pesanan PO #' + po.id + ' / v' + version,
      fmt(Date.now()),
      'Kepada ' + supplier.name,
      ...poLines(po).flatMap((l) => {
        const item = s.supply[l.item]!
        return [item.name, l.qty + ' ' + item.unit + ' | Harga satuan saat ini ' + currency(l.cost)]
      }),
      ...(po.history ?? []).map((x) => 'Diterima ' + x.qty + ' x ' + currency(x.unit)),
      'Total ' + currency(poDue(po)),
      po.versions.at(-1) ?? '',
      'Mohon konfirmasi ketersediaan dan estimasi pengiriman.',
      'Simulasi lokal',
    ]
    const letter = { version, lines }
    if (
      apply((draft, actor) => {
        const current = draft.purchases.find((x) => x.id === po.id)
        ensure(
          !actor.role && current && current.versions.length === version,
          'PO berubah. Buka kembali pesanan.',
        )
        current.letters ??= []
        if (!current.letters.some((x) => x.version === version)) current.letters.push(letter)
      }, 'Surat Pesanan disimpan.')
    )
      preview(letter)
  }
  function preview(letter: Letter) {
    show('Surat Pesanan v' + letter.version, <LetterPreview letter={letter} id={po.id} />)
  }
  return (
    <>
      <div className="inline">
        {!a.role && !po.letters?.some((x) => x.version === version) && (
          <button className="btn" onClick={create}>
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
                  setCopy('Tautan disalin. Buka sebagai Supplier di sesi demo ini.')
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
      <small>Simulasi. Pesan tidak dikirim.</small>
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
