import { clearLeaving, leave } from './leave'
import QRCode from 'qrcode'
import { issueSeal, type Seal } from './seal'
import { localNumber, Unreachable } from './server'
import { signedPng } from './seal-image'
import { LocalPrinter, PaperWidth, PrinterStatus, usePrinter } from './local-printer'
import { thermalFile, defaultStyle, type PrintStyle } from './thermal'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router'
import {
  canDocument,
  currency,
  latestDocumentLink,
  sharedDocument,
  type DocumentKind,
  type DocumentLink,
  type Order,
} from '@ara/core/domain'
import { documentName, documentTime, paperData, paperLogo, makePdf, type PaperData } from './paper'
import { Empty, Icon, useScreen, whatsapp } from './ui'
import './transaction-documents.css'

function useDeadline(deadline?: number) {
  const [, refresh] = useState(0)
  useEffect(() => {
    if (!deadline || deadline <= Date.now()) return
    const timer = setTimeout(() => refresh((v) => v + 1), deadline - Date.now() + 1)
    return () => clearTimeout(timer)
  }, [deadline])
  return deadline !== undefined && Date.now() >= deadline
}

function Paper({ data }: { data: PaperData }) {
  return (
    <article className={'paper ' + (data.receipt ? 'slip' : 'invoice')}>
      <div className="paper-head">
        <div>
          {paperLogo(data.company) && <img src={paperLogo(data.company)} alt="" width={420} height={212} />}
          <strong>{data.company}</strong>
          <h3>{data.number}</h3>
        </div>
        <b>LUNAS</b>
      </div>
      <dl>
        {data.meta.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="paper-items">
        {data.items.map((item, i) => (
          <div key={i}>
            <span>
              <strong>{item.name}</strong>
              <small>{item.detail}</small>
            </span>
            <strong>{item.amount}</strong>
          </div>
        ))}
      </div>
      <dl>
        {data.totals.map(([label, value]) => (
          <div key={label} className={label === 'Total' ? 'paper-total' : ''}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="paper-foot">
        {data.note}
        <br />
        {data.footer}
      </div>
    </article>
  )
}
type Step = 'preview' | 'share' | 'WhatsApp' | 'Email' | 'copy' | 'printer' | 'expired'
const urlOf = (link: DocumentLink) => location.origin + '/dokumen/' + link.ref
function Preview({
  order,
  kind,
  close,
  shared,
  renew,
  printNow,
  onHistory,
}: {
  order: Order
  kind: DocumentKind
  close: () => void
  shared?: DocumentLink
  renew?: boolean
  printNow?: boolean
  onHistory?: () => void
}) {
  const { s, run, a: actor } = useScreen()
  const [stamp, setStamp] = useState<{ seal: Seal; qr: string }>()
  const [issueError, fail] = useState(''),
    [offline, later] = useState(false)
  useEffect(() => {
    let live = true
    issueSeal(order, kind)
      .then(async (seal) => {
        const qr = await QRCode.toDataURL(seal.token, { scale: 6, margin: 4, errorCorrectionLevel: 'M' })
        if (live) setStamp({ seal, qr })
      })
      .catch((e) => {
        if (live) {
          setStamp(undefined)
          later(e instanceof Unreachable || order.id >= localNumber)
          fail(e instanceof Unreachable || order.id >= localNumber ? 'Segel terbit setelah nota terkirim.' : (e as Error).message)
        }
      })
    return () => {
      live = false
    }
  }, [order, kind])
  // Nota offline tetap boleh dicetak, segelnya menyusul.
  const waiting = !stamp && !offline
  const dialog = useRef<HTMLDialogElement>(null)
  const [requested, change] = useState<Step>(printNow ? 'printer' : 'preview')
  const [notice, report] = useState('')
  const [busy, working] = useState(false)
  const [style, setStyle] = useState(defaultStyle)
  const { width } = usePrinter().memory
  const existing = shared?.kind ? shared : latestDocumentLink(s, order, kind)
  const expired = useDeadline(existing?.deadline)
  const step = expired && ['share', 'copy', 'WhatsApp', 'Email'].includes(requested) ? 'expired' : requested
  const [created] = useState(() => Date.now())
  const data = paperData(order.paymentRecord!, kind, shared?.created ?? created)
  const label = documentName(kind)
  const href = existing ? urlOf(existing) : ''
  const titles: Record<Step, string> = {
    preview: 'Pratinjau ' + label,
    printer: 'Cetak ' + label,
    expired: 'Tautan kedaluwarsa',
    share: 'Bagikan ' + label,
    copy: 'Salin Link',
    WhatsApp: 'WhatsApp',
    Email: 'Email',
  }
  const title = titles[step]
  const previous: Step = step === 'WhatsApp' || step === 'Email' ? 'share' : 'preview'
  function move(next: Step) {
    report('')
    change(next)
  }
  useLayoutEffect(() => {
    const el = dialog.current!
    const trigger = document.activeElement
    clearLeaving()
    el.showModal()
    return () => {
      leave(el)
      el.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [])
  useLayoutEffect(() => {
    dialog.current?.querySelector<HTMLElement>('.doc-title')?.focus({ preventScroll: true })
    const frame = dialog.current?.querySelector('.doc-scroll')
    if (frame) frame.scrollTop = 0
  }, [step])
  const saveLink = async (replace = false) => {
    if (!replace && existing) {
      if (existing.deadline <= Date.now()) {
        move('expired')
        return
      }
      return existing
    }
    try {
      const done = await run(
        'document.share',
        { order: order.id, revision: order.revision, kind, renew: replace },
        '',
        undefined,
        { keep: true, raise: true },
      )
      return done?.value
    } catch (e) {
      report((e as Error).message)
    }
  }
  async function png() {
    if (!stamp) return
    working(true)
    try {
      const file = await signedPng(stamp.seal, data)
      if (!dialog.current?.open || (shared && Date.now() >= shared.deadline)) return
      const a = document.createElement('a'),
        url = URL.createObjectURL(file)
      a.href = url
      a.download = data.filename.replace('.pdf', '.png')
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 15000)
    } catch (e) {
      report(e instanceof Error ? e.message : 'PNG tidak tersedia.')
    } finally {
      working(false)
    }
  }
  async function download() {
    working(true)
    try {
      const file = await makePdf(data, stamp?.qr)
      if (!dialog.current?.open || (shared && Date.now() >= shared.deadline)) return
      const url = URL.createObjectURL(file)
      const a = document.createElement('a')
      a.href = url
      a.download = data.filename
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 15000)
      report(label + ' siap diunduh.')
    } catch {
      report('PDF gagal dibuat. Coba unduh kembali atau gunakan tombol cetak.')
    } finally {
      working(false)
    }
  }
  async function reissue() {
    working(true)
    try {
      await makePdf(data, stamp?.qr)
      if (!dialog.current?.open) return
      const result = await saveLink(true)
      if (result) {
        move('copy')
        report('PDF dan tautan baru sudah dibuat.')
      }
    } catch {
      report('PDF gagal dibuat. Tautan belum diterbitkan ulang.')
    } finally {
      working(false)
    }
  }
  async function copy() {
    const link = await saveLink()
    if (!link) return
    move('copy')
    try {
      await navigator.clipboard.writeText(urlOf(link))
      report('Tautan disalin.')
    } catch {
      dialog.current?.querySelector('input')?.select()
      report('Pilih tautan dan salin secara manual.')
    }
  }
  function print(thermal: boolean) {
    const el = dialog.current!
    el.classList.toggle('thermal-slip', thermal)
    el.classList.toggle('narrow', thermal && width === 32)
    try {
      window.print()
    } catch {
      report('Cetak gagal. Unduh PDF untuk mencetak dari perangkat.')
    } finally {
      el.classList.remove('thermal-slip')
    }
  }
  // Pembeli kasir tidak punya akun, jadi penerimanya dipilih di WhatsApp atau email.
  const other = order.pos ? undefined : s.accounts[actor.id === order.buyer ? order.seller : order.buyer]
  const contact = { phone: other?.phone ?? '', email: other?.email ?? '' }
  const message =
    'Berikut ' +
    data.number +
    ' senilai ' +
    currency(order.paymentRecord!.total) +
    '. Pembayaran sudah lunas. Silakan buka dokumen melalui tautan ini.\n' +
    href
  return createPortal(
    <dialog
      ref={dialog}
      className={
        'doc-sheet ' +
        (data.receipt ? 'receipt-sheet' : 'invoice-sheet')
      }
      aria-labelledby="document-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="doc-body">
        <div className="doc-bar">
          {step !== 'preview' && (
            <button aria-label="Kembali ke pilihan sebelumnya" onClick={() => move(previous)}>
              <Icon name="ChevronLeft" />
            </button>
          )}
          <h2 className="doc-title" id="document-title" tabIndex={-1}>
            {title}
          </h2>
          <button aria-label="Tutup" onClick={close}>
            <Icon name="X" size={21} />
          </button>
        </div>
        <div className="doc-scroll" tabIndex={step === 'preview' ? 0 : undefined}>
          <div className="doc-preview" hidden={step !== 'preview'}>
            {order.refund || order.refunded || order.refunds?.length ? (
              <p className="doc-refund">
                Dokumen pembayaran asli. Periksa detail pesanan untuk status refund.
              </p>
            ) : null}
            <PrinterStatus />
            <Paper data={data} />
            {stamp && (
              <div className="seal-print">
                <img src={stamp.qr} alt="QR segel dokumen" />
                <small>Scan via Verifier ARA Innovation (Petugas)</small>
                <div className="seal-controls">
                  <button disabled={busy} onClick={png}>
                    Unduh PNG bersegel
                  </button>
                  {actor.role <= 4 && (
                    <details>
                      <summary>Kode verifikasi</summary>
                      <textarea
                        aria-label="Token SHR1"
                        readOnly
                        value={stamp.seal.token}
                        onFocus={(e) => e.target.select()}
                      />
                    </details>
                  )}
                </div>
              </div>
            )}
          </div>
          {!stamp && (
            <p className="seal-note" role="status">
              {issueError || 'Menyiapkan segel dokumen…'}
            </p>
          )}
          {step !== 'preview' && !(waiting && step === 'printer') && (
            <div key={step} className="doc-options">
              {step === 'printer' && (
                <>
                  {data.receipt && (
                    <>
                      <LocalPrinter order={order} style={style} token={stamp?.seal.token} />
                      <PaperWidth />
                      <button onClick={() => print(true)}>
                        <Icon name="ReceiptText" />
                        Cetak thermal
                      </button>
                    </>
                  )}
                  <button onClick={() => print(false)}>
                    <Icon name="Printer" />
                    Cetak biasa
                  </button>
                  {data.receipt && (
                    <>
                      <details>
                        <summary>Format ESC/POS</summary>
                        <button onClick={() => thermalFile(order, width, style, stamp?.seal.token)}>
                          Unduh ESC/POS
                        </button>
                        <label>
                          QR nomor nota
                          <select
                            value={style.qr}
                            onChange={(e) => setStyle({ ...style, qr: e.target.value as PrintStyle['qr'] })}
                          >
                            <option value="raster">Gambar</option>
                            <option value="native">Bawaan printer</option>
                            <option value="none">Tanpa QR</option>
                          </select>
                        </label>
                        {(['header', 'body', 'total', 'footer'] as const).map((field, i) => (
                          <label key={field}>
                            {['Judul', 'Isi', 'Total', 'Penutup'][i]}
                            <select
                              value={style[field]}
                              onChange={(e) => setStyle({ ...style, [field]: Number(e.target.value) })}
                            >
                              <option value={0}>1 × 1</option>
                              <option value={1}>1 × 2</option>
                              <option value={17}>2 × 2</option>
                            </select>
                          </label>
                        ))}
                      </details>
                    </>
                  )}
                </>
              )}
              {step === 'share' && (
                <>
                  {(['WhatsApp', 'Email'] as const).map((channel) => (
                    <button key={channel} onClick={() => move(channel)}>
                      <Icon name={channel === 'WhatsApp' ? 'Chat' : 'Mail'} />
                      {channel}
                      <Icon name="ChevronRight" />
                    </button>
                  ))}
                </>
              )}
              {(step === 'WhatsApp' || step === 'Email') && (
                <>
                  {step === 'Email' && <p>Subjek · {data.number} lunas</p>}
                  <p className="doc-message">{message}</p>
                  <a
                    className="primary"
                    target="_blank"
                    rel="noopener"
                    href={
                      step === 'WhatsApp'
                        ? whatsapp(contact.phone, message)
                        : 'mailto:' +
                          contact.email +
                          '?subject=' +
                          encodeURIComponent(data.number + ' lunas') +
                          '&body=' +
                          encodeURIComponent(message)
                    }
                  >
                    Buka {step}
                  </a>
                </>
              )}
              {step === 'copy' && (
                <>
                  <label>
                    Tautan salinan
                    <input readOnly value={href} onFocus={(e) => e.target.select()} />
                  </label>
                  <button onClick={() => void copy()}>
                    <Icon name="Link" />
                    Salin Link
                  </button>
                </>
              )}
              {step === 'expired' && (
                <>
                  <p>Tautan ini sudah tidak berlaku. Terbitkan ulang dari riwayat pesanan.</p>
                  {onHistory && (
                    <button className="primary" onClick={onHistory}>
                      Buka riwayat pesanan
                    </button>
                  )}
                </>
              )}
              {['copy', 'WhatsApp', 'Email'].includes(step) && existing && (
                <small>
                  Berlaku sampai {documentTime(existing.deadline)}. Hanya penjual dan pembeli terkait yang
                  dapat membukanya.
                </small>
              )}
            </div>
          )}
        </div>
        {notice && step !== 'expired' && (
          <div role="status" className="doc-status">
            {notice}
          </div>
        )}
        {step === 'preview' &&
          (renew && expired ? (
            <div className="doc-renew">
              <p>Tautan berlaku tujuh hari.</p>
              <button className="primary" disabled={busy || waiting} onClick={() => void reissue()}>
                Terbitkan ulang
              </button>
            </div>
          ) : (
            <div className="doc-actions">
              <button onClick={() => move('printer')}>
                <Icon name="Printer" />
                Cetak
              </button>
              <button disabled={busy || waiting} onClick={() => void download()}>
                <Icon name="Download" />
                {busy ? 'Menyiapkan…' : 'Unduh ' + label}
              </button>
              <button
                onClick={async () => {
                  if (await saveLink()) move('share')
                }}
              >
                <Icon name="Share" />
                Bagikan
              </button>
              <button onClick={() => void copy()}>
                <Icon name="Link" />
                Salin Link
              </button>
            </div>
          ))}
      </div>
    </dialog>,
    document.body,
  )
}

export function DocumentActions({ order, history }: { order: Order; history: boolean }) {
  const { a, s } = useScreen()
  const loc = useLocation(),
    navigate = useNavigate()
  const kinds: DocumentKind[] = order.pos ? ['receipt'] : ['invoice', 'receipt']
  const valid = kinds.filter((kind) => canDocument(a, order, kind))
  const renew = !!loc.state?.reissue

  const chosen = valid.find((kind) => loc.hash === '#' + kind && loc.state?.documentOwner === a.id)
  const nextDeadline = Math.min(
    ...valid
      .map((kind) => latestDocumentLink(s, order, kind)?.deadline ?? Infinity)
      .filter((d) => d > Date.now()),
  )
  useDeadline(isFinite(nextDeadline) ? nextDeadline : undefined)
  const expired = valid.filter(
    (kind) => (latestDocumentLink(s, order, kind)?.deadline ?? Infinity) <= Date.now(),
  )
  const key = 'print-offer/' + a.id + '/' + order.id + '/' + order.paid
  const [later, dismiss] = useState(() => !!sessionStorage.getItem(key))
  // Register both authorized formats while the issuing seller is present.
  useEffect(() => {
    if (history || a.id !== order.seller || !order.paymentRecord || !order.offerPrint) return
    const types: DocumentKind[] = order.pos ? ['receipt'] : ['receipt', 'invoice']
    for (const kind of types)
      void issueSeal(order, kind).catch(() => {
        /* Preview surfaces any failure and blocks printing. */
      })
  }, [a, history, order])
  function decline() {
    sessionStorage.setItem(key, '1')
    dismiss(true)
  }
  function open(kind: DocumentKind, reissue = false, printNow = false) {
    decline()
    navigate(
      { hash: '#' + kind, search: loc.search },
      { state: { ...loc.state, documentOwner: a.id, reissue, printNow }, preventScrollReset: true },
    )
  }
  if (!order.paymentRecord || !valid.length) return null
  if (history)
    return (
      <>
        {expired.map((kind) => (
          <button key={kind} className="btn" onClick={() => open(kind, true)}>
            Terbitkan ulang {documentName(kind)}
          </button>
        ))}
      </>
    )
  return (
    <>
      {order.offerPrint && a.id === order.seller && !later && (
        <div className="print-question" role="status">
          <Icon name="CircleCheck" />
          <strong>
            {order.pos
              ? 'Transaksi selesai. Mau cetak struk?'
              : 'Pembayaran lunas. Mau cetak invoice atau struk?'}
          </strong>
          <div className="print-answers">
            {valid.map((kind) => (
              <button key={kind} className="link" onClick={() => open(kind, false, true)}>
                Cetak {documentName(kind)}
              </button>
            ))}
            <button className="link" onClick={decline}>
              Nanti saja
            </button>
          </div>
        </div>
      )}
      {valid.map((kind) => (
        <button
          key={kind}
          className="btn"
          onClick={() => open(kind)}
        >
          <Icon name={kind === 'receipt' ? 'ReceiptText' : 'FileText'} size={17} />
          Buat {documentName(kind)}
        </button>
      ))}
      {chosen && (
        <Preview
          order={order}
          kind={chosen}
          renew={renew}
          printNow={!!loc.state?.printNow}
          close={() => navigate(-1)}
          onHistory={() => {
            const history = document.querySelector<HTMLDetailsElement>('.order-history')
            if (history) history.open = true
            navigate(-1)
            requestAnimationFrame(() => history?.querySelector('button')?.focus())
          }}
        />
      )}
    </>
  )
}
export function SharedDocument({ token, id }: { token: string; id?: number }) {
  const { s, a, go } = useScreen()
  const result = sharedDocument(s, a, token)
  useDeadline(result?.link.deadline)
  if (!result || (id !== undefined && id !== result.order.id) || !result.order.paymentRecord)
    return (
      <Empty>
        Tautan kedaluwarsa, revisi berubah, atau akun ini tidak memiliki akses. Masuk dengan akun penjual
        atau pembeli terkait.
      </Empty>
    )
  const { order, kind, link } = result
  return (
    <Preview
      key={link.ref}
      order={order}
      kind={kind}
      shared={link}
      close={() => go((order.pos ? 'receipt/' : 'order/') + order.id, true)}
    />
  )
}
