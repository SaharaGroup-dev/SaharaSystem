import QRCode from 'qrcode'
import { log } from './audit'
import { thermalFile } from './thermal'
import { useEffect, useState } from 'react'
import { useScreen, Row, Field, Form, Icon } from './ui'
import { BankForm, Notice } from './readiness'
import { bankParts, reopenSale, returnSale } from './sales'
import { charge, cancelQr, ensure, currency, change, voidSale, type Order } from './domain'
import { parseQr, sample, dynamicQr } from './qris'
function QR({ text }: { text: string }) {
  const [src, set] = useState('')
  useEffect(() => {
    let active = true
    QRCode.toDataURL(text, { width: 248, margin: 4 }).then((url) => {
      if (active) set(url)
    })
    return () => {
      active = false
    }
  }, [text])
  return (
    <img
      alt="Kode QR simulasi"
      width="248"
      style={{ maxWidth: '100%', margin: 'auto' }}
      src={src || undefined}
    />
  )
}
/** Pengaturan QRIS. Dengan `done`, tampil sebagai lembar lalu kembali ke pekerjaan semula. */
export function QrisSettings({ done }: { done?: () => void }) {
  const { a, apply, go } = useScreen()
  const [step, stage] = useState<'start' | 'setup' | 'sample' | 'bank' | 'success'>(
    !done || a.qris ? 'start' : a.bank ? 'setup' : 'bank',
  )
  const [returnTo, remember] = useState<'start' | 'setup'>(done && !a.qris ? 'setup' : 'start')
  function ready() {
    set('')
    fail('')
    if (done) {
      done()
      return
    }
    stage('success')
    window.scrollTo(0, 0)
  }
  const [raw, set] = useState(''),
    [error, fail] = useState('')
  const profile = a.qris
  let parsed
  try {
    parsed = parseQr(raw)
    dynamicQr(raw, 10000n)
  } catch {
    parsed = undefined
  }
  async function scan(file: File) {
    set('')
    try {
      ensure(
        file.size <= 6000000 && /^image\/(png|jpeg|webp)$/.test(file.type),
        'Pilih PNG, JPG atau WebP maksimal 6 MB.',
      )
      const img = await createImageBitmap(file)
      const c = document.createElement('canvas'),
        scale = Math.min(1, 1800 / Math.max(img.width, img.height))
      c.width = img.width * scale
      c.height = img.height * scale
      const ctx = c.getContext('2d')!
      ctx.drawImage(img, 0, 0, c.width, c.height)
      img.close()
      const read = (await import('jsqr')).default
      const data = read(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height)
      ensure(data, 'QR tidak terbaca. Gunakan gambar yang lebih jelas.')
      set(data.data)
      fail('')
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Gambar tidak terbaca.')
    }
  }
  if (step === 'success' && profile?.active)
    return (
      <section className="bank-flow success">
        <div className="bank-emblem">
          <Icon name="CircleCheck" size={44} />
        </div>
        <h2 role="status">QRIS berhasil terhubung!</h2>
        <p>
          Kasir kini bisa menerima pembayaran simulasi atas nama <strong>{profile.name}</strong>.
        </p>
        <button className="primary" onClick={() => go('pos')}>
          Buka POS
        </button>
        <button className="link" onClick={() => stage('start')}>
          Lihat rekening tujuan
        </button>
      </section>
    )
  const bank = bankParts(a.bank)
  if (step === 'bank')
    return (
      <section className={'bank-flow' + (done ? ' in-sheet' : '')}>
        <h2>Rekening penerima</h2>
        <BankForm keep done={() => stage(returnTo)} />
        {a.bank && (
          <button className="link" onClick={() => stage(returnTo)}>
            Batal
          </button>
        )}
      </section>
    )
  return (
    <section className={'bank-flow' + (done ? ' in-sheet' : '')}>
      <div className="bank-line">
        <span className="bank-symbol">
          <Icon name="Landmark" size={23} />
        </span>
        <span>
          <small>Rekening penerima · {a.role ? a.name : 'Pusat'}</small>
          <strong>
            {a.bank ? bank.name + ' · ' + bank.number.replace(/\d(?=\d{4})/g, '•') : 'Belum diatur'}
          </strong>
        </span>
        <button
          className="link"
          onClick={() => {
            remember(step === 'setup' || step === 'sample' ? 'setup' : 'start')
            stage('bank')
          }}
        >
          {a.bank ? 'Ubah' : 'Isi rekening'}
        </button>
      </div>
      <section className="bank-connect">
        <div className="bank-emblem" aria-hidden="true">
          <Icon name="Wallet" size={26} />
          <i />
          <b>QRIS</b>
        </div>
        <h2>
          {step === 'setup'
            ? 'Hubungkan QRIS'
            : step === 'sample'
              ? 'Contoh QRIS'
            : profile?.active
              ? 'QRIS terhubung'
              : 'Terima pembayaran QRIS'}
        </h2>
        {step === 'start' ? (
          <>
            <p>
              {profile
                ? profile.name + ' · ' + profile.provider
                : 'Hubungkan QRIS toko sekali. Nominal pembayaran akan mengikuti total transaksi di kasir.'}
            </p>
            <small>Simulasi lokal · Tidak ada uang yang dipindahkan.</small>
            {!profile && (
              <button
                className="primary"
                onClick={() => {
                  remember('setup')
                  stage(a.bank ? 'setup' : 'bank')
                }}
              >
                Hubungkan QRIS
              </button>
            )}
            {profile && (
              <>
                <button
                  className={profile.active ? 'btn' : 'primary'}
                  onClick={() => {
                    if (
                      apply(
                        (s, x) => {
                          ensure(x.qris && x.bank, 'Periksa profil dan rekening.')
                          x.qris.active = !x.qris.active
                          log(s, x, x.qris.active ? 'Aktifkan QRIS' : 'Matikan QRIS', x.name)
                        },
                        profile.active ? 'QRIS dinonaktifkan.' : 'QRIS aktif.',
                        undefined,
                        { keep: profile.active },
                      ) &&
                      !profile.active
                    )
                      ready()
                  }}
                >
                  {profile.active ? 'Nonaktifkan QRIS' : 'Aktifkan QRIS'}
                </button>
                <button className="link" onClick={() => stage('setup')}>
                  Ganti QRIS
                </button>
              </>
            )}
          </>
        ) : step === 'sample' ? (
          <>
            <QR text={sample} />
            <p>QR statis tanpa nominal · ARASS & Co Demo</p>
            <button
              className="primary"
              onClick={() => {
                set(sample)
                fail('')
                stage('setup')
              }}
            >
              Gunakan contoh
            </button>
            <button className="link" onClick={() => stage('setup')}>
              Batal
            </button>
          </>
        ) : (
          <>
            <p>Pilih gambar QRIS statis tanpa nominal.</p>
            <button className="link" onClick={() => stage('sample')}>
              Lihat contoh QRIS
            </button>
            <label className="bank-upload">
              <Icon name="Upload" /> Pilih gambar QRIS statis
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) void scan(f)
                }}
              />
            </label>
            <details>
              <summary>Tempel kode merchant</summary>
              <label>
                Kode merchant
                <textarea
                  rows={2}
                  value={raw}
                  onChange={(e) => {
                    set(e.target.value)
                    fail('')
                  }}
                />
              </label>
            </details>
            {parsed && (
              <Row name={parsed.name} sub={[parsed.provider, parsed.nmid].filter(Boolean).join(' · ')} />
            )}
            {error && <p role="alert">{error}</p>}
            <button
              className="primary"
              disabled={!raw.trim()}
              onClick={() => {
                try {
                  const data = parseQr(raw)
                  dynamicQr(raw, 10000n)
                  if (
                    apply((s, x) => {
                      ensure(x.role <= 4 && !!x.bank, 'Simpan rekening terlebih dahulu.')
                      log(s, x, 'Ubah QRIS', x.name, { before: x.qris?.name, after: data.name })
                      x.qris = { ...data, active: true }
                    }, 'QRIS aktif.')
                  )
                    ready()
                } catch (e) {
                  fail((e as Error).message)
                }
              }}
            >
              Simpan QRIS
            </button>
            {(!done || a.qris) && (
              <button
                className="link"
                onClick={() => {
                  set('')
                  fail('')
                  stage('start')
                }}
              >
                Batal
              </button>
            )}
          </>
        )}
      </section>
    </section>
  )
}
/** Hitung mundur QR. Penutupan tagihan tetap dikerjakan oleh pengawas sesi kasir. */
function Countdown({ until }: { until: number }) {
  const [now, tick] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const left = Math.max(0, Math.ceil((until - now) / 1000))
  return (
    <p className="qr-left" role="timer">
      Sisa waktu{' '}
      <b>
        {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
      </b>
    </p>
  )
}
function ReturnForm({ o }: { o: Order }) {
  const { apply } = useScreen()
  const [qty, pick] = useState<Record<number, number>>({})
  const [damaged, mark] = useState<Record<number, boolean>>({})
  const [resolution, resolve] = useState<'Refund' | 'Tukar'>('Refund')
  const [via, choose] = useState<'Tunai' | 'Transfer'>('Tunai')
  const amount = o.lines.reduce((n, l, i) => n + l.price * BigInt(qty[i] ?? 0), 0n)
  const count = Object.values(qty).reduce((n, x) => n + x, 0)
  return (
    <Form
      submit={
        !count
          ? 'Pilih barang yang diretur'
          : resolution === 'Tukar'
            ? 'Tukar ' + count + ' barang'
            : 'Kembalikan ' + currency(amount)
      }
      on={(d) => {
        apply(
          (s, x) =>
            returnSale(s, x, s.orders.find((i) => i.id === o.id)!, {
              items: o.lines.map((_, index) => ({ index, qty: qty[index] ?? 0, damaged: !!damaged[index] })),
              reason: d.reason!,
              resolution,
              via,
              reference: d.reference,
            }),
          resolution === 'Tukar' ? 'Penukaran dicatat.' : 'Retur dicatat dan stok diperbarui.',
          undefined,
          { raise: true },
        )
      }}
    >
      {o.lines.map((l, i) => {
        const left = l.qty - l.returned,
          now = qty[i] ?? 0
        if (!left) return null
        return (
          <div className="return-line" key={l.product}>
            <span>
              <strong>{l.name}</strong>
              <small>
                {left} bisa diretur · {currency(l.price)}
              </small>
            </span>
            <div className="pos-step">
              <button
                type="button"
                aria-label={'Kurangi retur ' + l.name}
                disabled={!now}
                onClick={() => pick({ ...qty, [i]: now - 1 })}
              >
                −
              </button>
              <output aria-label={'Jumlah retur ' + l.name}>{now}</output>
              <button
                type="button"
                aria-label={'Tambah retur ' + l.name}
                disabled={now >= left}
                onClick={() => pick({ ...qty, [i]: now + 1 })}
              >
                +
              </button>
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={!!damaged[i]}
                disabled={!now}
                onChange={(e) => mark({ ...damaged, [i]: e.target.checked })}
              />
              Rusak, simpan di karantina
            </label>
          </div>
        )
      })}
      <fieldset className="segment">
        <legend>Penyelesaian</legend>
        {(['Refund', 'Tukar'] as const).map((x) => (
          <button key={x} type="button" aria-pressed={resolution === x} onClick={() => resolve(x)}>
            {x === 'Refund' ? 'Uang kembali' : 'Tukar barang sama'}
          </button>
        ))}
      </fieldset>
      {resolution === 'Tukar' ? (
        <small>Untuk barang lain, pilih Uang kembali lalu buat transaksi baru.</small>
      ) : (
        o.method !== 'Tunai' && (
          <>
            <fieldset className="segment">
              <legend>Uang dikembalikan lewat</legend>
              {(['Tunai', 'Transfer'] as const).map((x) => (
                <button key={x} type="button" aria-pressed={via === x} onClick={() => choose(x)}>
                  {x}
                </button>
              ))}
            </fieldset>
            {via === 'Transfer' && <Field name="reference" label="Referensi transfer" />}
          </>
        )
      )}
      <Field
        name="reason"
        label="Alasan"
        suggestions={['Barang rusak', 'Salah barang', 'Kedaluwarsa', 'Berubah pikiran']}
      />
    </Form>
  )
}
export function PaymentTools({ o }: { o: Order }) {
  const { s, a, apply, show } = useScreen()
  const own = o.seller === a.id
  const [opened] = useState(() => Date.now())
  const fresh = !!o.received && opened - o.received <= 7 * 86400000
  if (!own && o.buyer !== a.id) return null
  if (o.voidReason)
    return (
      <>
        <p className="warn">VOID · {o.voidReason}</p>
        {own && o.paymentRecord && (
          <button
            className="link"
            onClick={() =>
              show(
                'Salinan VOID',
                <div className="inline">
                  <button className="btn" onClick={() => thermalFile(o, 32)}>
                    ESC/POS 58 mm
                  </button>
                  <button className="btn" onClick={() => thermalFile(o, 48)}>
                    ESC/POS 80 mm
                  </button>
                </div>,
              )
            }
          >
            Salinan VOID
          </button>
        )}
      </>
    )
  if (own && o.pos && o.stage === 'Batal' && !o.paid) {
    if (o.reopened) return <p className="warn">Barang nota ini sudah kembali ke keranjang kasir.</p>
    const back = (step: 'bayar' | 'tinjau') =>
      apply(
        (draft, x) => reopenSale(draft, x, draft.orders.find((i) => i.id === o.id)!, 'cart'),
        'Barang kembali ke keranjang.',
        'pos?step=' + step,
      )
    return (
      <section className="ops reopen">
        <Notice>Pembayaran belum diterima dan stok sudah dilepas. Pembeli masih di sini?</Notice>
        <div className="inline">
          {a.qris?.active && o.method === 'QRIS' && (
            <button
              className="primary"
              onClick={() =>
                apply(
                  (draft, x) => reopenSale(draft, x, draft.orders.find((i) => i.id === o.id)!, 'qris'),
                  'QR baru berlaku 15 menit.',
                )
              }
            >
              Buat QR baru
            </button>
          )}
          <button className="btn" onClick={() => back('bayar')}>
            Ganti cara bayar
          </button>
          <button className="btn" onClick={() => back('tinjau')}>
            Ubah barang
          </button>
        </div>
      </section>
    )
  }
  const canReturn =
    own &&
    o.pos &&
    o.stage === 'Selesai' &&
    fresh &&
    o.lines.some((l) => l.returned < l.qty)
  const returning = canReturn && (
    <button className="link" onClick={() => show('Retur nota #' + o.id, <ReturnForm o={o} />)}>
      Retur barang
    </button>
  )
  if (own && o.pos && o.stage === 'Selesai' && (o.returnLog?.length || o.refunded)) return returning || null
  if (own && o.pos && o.stage === 'Selesai')
    return (
      <div className="inline">
        {returning}
        <button
          className="link"
          onClick={() =>
            show(
              'Batalkan nota #' + o.id,
              <Form
                submit="Konfirmasi pembatalan"
                on={(d) => {
                  apply(
                    (s, x) => voidSale(s, x, s.orders.find((i) => i.id === o.id)!, d.reason!),
                    'Stok dikembalikan dan penerimaan dibalik.',
                  )
                }}
              >
                <p>Pastikan uang {currency(o.total)} sudah dikembalikan dan barang diterima kembali.</p>
                <Field name="reason" label="Alasan pembatalan (minimal 5 karakter)" />
              </Form>,
            )
          }
        >
          Batalkan nota
        </button>
      </div>
    )
  if (
    !o.pos &&
    o.issued &&
    o.method === 'Transfer' &&
    o.stage === 'Menunggu pembayaran' &&
    s.accounts[o.seller]?.qris?.active
  )
    return (
      <button
        className="btn"
        onClick={() =>
          apply((s) => {
            ensure(navigator.onLine, 'Hubungkan internet.')
            charge(s, s.orders.find((i) => i.id === o.id)!)
          })
        }
      >
        Bayar dengan QRIS
      </button>
    )
  if (!o.charge || o.stage !== 'Verifikasi') return null
  return (
    <section className="ops qr-pay">
      <span>{o.charge.name}</span>
      <strong>{currency(o.total)}</strong>
      <QR text={o.charge.payload} />
      <Countdown key={o.charge.expires} until={o.charge.expires} />
      <small>QR simulasi · Berlaku sampai {new Date(o.charge.expires).toLocaleTimeString('id-ID')}</small>
      <div className="inline">
        {own && (
          <button
            className="primary"
            onClick={() =>
              show(
                'Verifikasi QRIS',
                <Form
                  submit={'Dana ' + currency(o.total) + ' masuk' + (o.pos ? ', serahkan barang' : '')}
                  on={(d) => {
                    apply((s, x) => {
                      ensure(navigator.onLine, 'Hubungkan internet.')
                      const order = s.orders.find((i) => i.id === o.id)!
                      ensure(order.charge?.expires === o.charge?.expires, 'Tagihan berubah.')
                      change(s, x, order, 'Verifikasi transfer', d)
                    }, 'Pembayaran QRIS tercatat.', undefined, { raise: true })
                  }}
                >
                  <Field
                    label="Nominal diterima (Rp)"
                    name="amount"
                    inputMode="numeric"
                    value={o.pos ? o.total : undefined}
                  />
                  <Field
                    label="Referensi mutasi"
                    name="reference"
                    hint="Nomor referensi pada notifikasi atau mutasi bank Anda."
                  />
                </Form>,
              )
            }
          >
            Verifikasi QRIS
          </button>
        )}
        <button
          className="btn"
          onClick={() => apply((s) => cancelQr(s, s.orders.find((i) => i.id === o.id)!), 'QRIS dibatalkan.')}
        >
          Batalkan QRIS
        </button>
      </div>
    </section>
  )
}
