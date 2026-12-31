import { PrinterChip } from './local-printer'
import { CashDesk, useOnline, useShiftSheet } from './cash-desk'
import { Entrance } from './entrance'
import { useState } from 'react'
import {
  available,
  checkout,
  currency,
  ensure,
  fmt,
  holdSale,
  integer,
  price,
  takeSale,
  type Cart,
} from './domain'
import { QrisSettings } from './payments'
import { BankForm, BankLine, Notice, ReadyChip, StockSheet } from './readiness'
import { quickCash } from './sales'
import { Chips, Empty, Filter, Icon, Link, Modal, Row, useFilter, useScreen } from './ui'

function summary(cart: Cart) {
  return Object.values(cart).reduce(
    (acc, line) => ({
      count: acc.count + line.qty,
      total: acc.total + line.price * BigInt(line.qty),
    }),
    { count: 0, total: 0n },
  )
}

const titles = {
  clear: 'Kosongkan keranjang?',
  held: 'Transaksi Tertahan',
  cancel: 'Batalkan transaksi tertahan?',
  swap: 'Keranjang masih berisi barang',
  transfer: 'Menunggu verifikasi',
}

export function Register() {
  const online = useOnline()
  const { s, a, p, compact, apply, go, show, close } = useScreen()
  const openShift = useShiftSheet()
  const [q, search] = useFilter('pos-search')
  const [category, select] = useFilter('pos-category', 'Semua')
  const [panel, open] = useState<keyof typeof titles>()
  const [selected, pick] = useState(0)
  const [cash, receive] = useState('')
  const [method, choose] = useState('Tunai')
  const [key, identify] = useState(() => crypto.randomUUID())
  const [error, fail] = useState('')
  const held = (a.held ?? []).filter((x) => x.actor === a.id && x.role === a.role)
  const pending = s.orders.filter((o) => o.pos && o.seller === a.id && o.stage === 'Verifikasi')
  const { total, count } = summary(a.till)
  const lines = Object.entries(a.till)
  const catalog = s.goods.filter((g) => g.active)
  const filtered = catalog.filter(
    (g) =>
      (category === 'Semua' || category === g.category) &&
      (g.name + ' ' + g.sku).toLowerCase().includes(q.trim().toLowerCase()),
  )
  const invalid = Object.keys(a.tillInvalid ?? {}).length > 0
  const issues =
    invalid ||
    lines.some(([k, x]) => {
      const g = s.goods[+k]
      return !g?.active || !price(g, 0) || price(g, 0) !== x.price || available(s, a.id, +k) < x.qty
    })
  const wanted = new URLSearchParams(location.search).get('step')
  const step = count && (wanted === 'bayar' || (compact && wanted === 'tinjau')) ? wanted : 'pilih'
  // Uang diketik dalam Rupiah biasa. Titik pemisah hanya tampilan.
  const received = BigInt(cash.replace(/\D/g, '').slice(0, 15) || '0')
  const shift = a.shifts?.some((x) => !x.report)
  function change(next?: keyof typeof titles) {
    fail('')
    open(next)
  }
  function save(fn: Parameters<typeof apply>[0], message: string, next?: keyof typeof titles) {
    let reason = ''
    if (
      apply((draft, x) => {
        try {
          fn(draft, x)
        } catch (e) {
          reason = (e as Error).message
          throw e
        }
      }, message)
    ) {
      change(next)
      return true
    }
    fail(reason || 'Penyimpanan sesi penuh. Keranjang tetap tersedia.')
    return false
  }
  function quantity(id: number, qty: number, remove = false) {
    save(
      (draft, x) => {
        if (x.tillInvalid) delete x.tillInvalid[id]
        if (remove) {
          delete x.till[id]
          return
        }
        const g = draft.goods[id]
        ensure(g?.active && price(g, 0) > 0n, 'Produk tidak tersedia.')
        const left = available(draft, x.id, id)
        ensure(integer(qty) <= left, 'Stok ' + g.name + ' tersisa ' + left + '. Kurangi jumlahnya.')
        x.till[id] = { qty, price: price(g, 0) }
      },
      '',
      panel,
    )
  }
  function resume(id: number, mode: Parameters<typeof takeSale>[3]) {
    const done = save(
      (draft, x) => takeSale(draft, x, id, mode),
      mode === 'cancel' ? 'Transaksi dibatalkan.' : 'Tinjau harga dan jumlah sebelum membayar.',
      mode === 'cancel' ? 'held' : undefined,
    )
    if (done && mode !== 'cancel' && compact) go(p + '?step=tinjau')
  }
  function pay() {
    receive('')
    choose('Tunai')
    identify(crypto.randomUUID())
    change()
    go(p + '?step=bayar')
  }
  const setQris = () =>
    show(
      'Atur QRIS',
      <QrisSettings
        done={() => {
          close()
          choose('QRIS')
        }}
      />,
    )
  function finish() {
    let id = 0
    if (
      save(
        (draft, x) => {
          ensure(navigator.onLine || method === 'Tunai', 'Saat offline pilih tunai.')
          const o = checkout(draft, x, {
            pos: true,
            ship: 'Serah langsung',
            method,
            code: '',
            address: '',
            cash: method === 'Tunai' ? received : 0n,
            saleKey: key,
          })
          ensure(o.total === total, 'Total berubah. Tinjau kembali keranjang.')
          if (!navigator.onLine && !o.queue) o.queue = 'pending'
          id = o.id
        },
        method === 'Tunai' ? 'Transaksi selesai.' : 'Serahkan barang setelah dana masuk.',
      )
    )
      go('receipt/' + id)
  }
  const restock = (id: number) => show('Belanja stok', <StockSheet product={id} />)
  const cart = (
    <div className="pos-cart">
      <label>
        Nama pelanggan atau label (opsional)
        <input
          maxLength={80}
          value={a.tillLabel ?? ''}
          placeholder="Contoh, Ibu Rani"
          onChange={(e) =>
            apply((_, x) => {
              x.tillLabel = e.target.value
            }, '')
          }
        />
      </label>
      <div className="pos-lines">
        {!count && <Empty>Pilih produk dari katalog.</Empty>}
        {lines.map(([k, x]) => {
          const g = s.goods[+k],
            left = g?.active ? available(s, a.id, +k) : 0
          const stale = g?.active && price(g, 0) !== x.price
          return (
            <div className="pos-item" key={k}>
              <div className="spread">
                <strong>{g?.name ?? 'Produk tidak aktif'}</strong>
                <button
                  className="link"
                  aria-label={'Hapus ' + g?.name}
                  onClick={() => quantity(+k, 0, true)}
                >
                  Hapus
                </button>
              </div>
              <small>
                {currency(x.price)} per unit · {left} tersedia
              </small>
              <div className="spread">
                <div className="pos-step">
                  <button
                    aria-label={'Kurangi ' + g?.name}
                    disabled={x.qty <= 1 || a.tillInvalid?.[+k] !== undefined}
                    onClick={() => quantity(+k, x.qty - 1)}
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min="1"
                    max={left}
                    aria-label={'Jumlah ' + g?.name}
                    value={a.tillInvalid?.[+k] ?? x.qty}
                    aria-invalid={a.tillInvalid?.[+k] !== undefined}
                    aria-describedby={
                      a.tillInvalid?.[+k] !== undefined
                        ? 'qty-error-' + k
                        : undefined
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur()
                    }}
                    onChange={(e) => {
                      const n = e.target.valueAsNumber,
                        raw = e.target.value
                      if (Number.isSafeInteger(n) && n >= 1 && n <= left) quantity(+k, n)
                      else
                        save(
                          (_, actor) => {
                            ;(actor.tillInvalid ??= {})[+k] = raw
                          },
                          '',
                          panel,
                        )
                    }}
                  />
                  <button
                    aria-label={'Tambah satu ' + g?.name}
                    disabled={x.qty >= left || a.tillInvalid?.[+k] !== undefined}
                    onClick={() => quantity(+k, x.qty + 1)}
                  >
                    +
                  </button>
                </div>
                <b>{a.tillInvalid?.[+k] !== undefined ? '—' : currency(x.price * BigInt(x.qty))}</b>
              </div>
              {left < x.qty && (
                <p role="alert">
                  {left
                    ? 'Kurangi jumlah menjadi ' + left + ' atau kurang.'
                    : 'Stok habis. Hapus produk ini.'}
                  {!!a.role && g && (
                    <button className="link" onClick={() => restock(+k)}>
                      Belanja stok
                    </button>
                  )}
                </p>
              )}
              {a.tillInvalid?.[+k] !== undefined && (
                <div role="alert" id={'qty-error-' + k}>
                  <p>
                    {left
                      ? 'Masukkan 1 sampai ' + left + ' unit. Jumlah belum diterapkan.'
                      : 'Stok habis. Hapus produk ini.'}
                  </p>
                  {x.qty <= left && (
                    <button className="link" onClick={() => quantity(+k, x.qty)}>
                      Kembali ke {x.qty} unit
                    </button>
                  )}
                </div>
              )}
              {stale && (
                <button className="link" disabled={left < x.qty} onClick={() => quantity(+k, x.qty)}>
                  Gunakan harga baru {currency(price(g, 0))}
                </button>
              )}
            </div>
          )
        })}
      </div>
      <small>
        {invalid
          ? 'Perbaiki jumlah sebelum melanjutkan.'
          : 'Subtotal ' + count + ' barang · ' + currency(total)}
      </small>
      <div className="spread" aria-live="polite">
        <strong>Total</strong>
        <h2>{invalid ? '—' : currency(total)}</h2>
      </div>
      <div className="pos-tools">
        <button className="link" disabled={!count} onClick={() => change('clear')}>
          Kosongkan
        </button>
        <button
          className="btn"
          disabled={!count || invalid}
          onClick={() => {
            if (save(holdSale, 'Transaksi ditahan. Stok belum berkurang.') && step !== 'pilih') go(p, true)
          }}
        >
          Tahan
        </button>
        <button className="primary" disabled={!count || issues} onClick={pay}>
          Bayar
        </button>
      </div>
    </div>
  )
  const panels = {
    held: (
      <>
        {!held.length && <Empty>Belum ada transaksi tertahan.</Empty>}
        {held.map((h) => (
          <div className="pos-item" key={h.id}>
            <strong>
              #{h.id} · {h.label || 'Tanpa label'}
            </strong>
            <small>
              {fmt(h.time)} · {summary(h.cart).count} barang · {currency(summary(h.cart).total)}
            </small>
            <details>
              <summary>Lihat rincian</summary>
              {Object.entries(h.cart).map(([k, x]) => (
                <Row
                  key={k}
                  name={s.goods[+k]?.name ?? 'Produk tidak aktif'}
                  side={x.qty + ' × ' + currency(x.price)}
                />
              ))}
            </details>
            <div className="inline">
              <button
                className="primary"
                onClick={() => {
                  pick(h.id)
                  if (count) change('swap')
                  else resume(h.id, 'resume')
                }}
              >
                Lanjutkan
              </button>
              <button
                className="link"
                onClick={() => {
                  pick(h.id)
                  change('cancel')
                }}
              >
                Batalkan
              </button>
            </div>
          </div>
        ))}
      </>
    ),
    swap: (
      <>
        <p>
          Pilih tindakan untuk {count} barang di keranjang saat ini sebelum membuka #{selected}.
        </p>
        <button className="primary" disabled={invalid} onClick={() => resume(selected, 'swap')}>
          Tahan dan lanjutkan
        </button>
        <button className="btn" onClick={() => resume(selected, 'discard')}>
          Kosongkan dan lanjutkan
        </button>
      </>
    ),
    clear: (
      <>
        <p>{count} barang dan label aktif akan dihapus. Transaksi tertahan tetap tersedia.</p>
        <button
          className="btn"
          onClick={() =>
            save((_, x) => {
              x.tillInvalid = undefined
              x.till = {}
              x.tillLabel = undefined
            }, 'Keranjang dikosongkan.')
          }
        >
          Ya, kosongkan
        </button>
      </>
    ),
    cancel: (
      <>
        <p>Keranjang #{selected} akan dihapus. Stok tetap sama.</p>
        <button className="btn" onClick={() => resume(selected, 'cancel')}>
          Ya, batalkan
        </button>
      </>
    ),
    transfer: (
      <>
        {pending.map((o) => (
          <Row
            key={o.id}
            name={'#' + o.id + ' ' + (o.customerLabel ?? '')}
            side={currency(o.total)}
            to={'receipt/' + o.id}
          />
        ))}
      </>
    ),
  }
  const methods = [
    { name: 'Tunai', icon: 'Banknote', note: '' },
    { name: 'Transfer', icon: 'Landmark', note: a.bank ? '' : 'Rekening belum diisi' },
    { name: 'QRIS', icon: 'CreditCard', note: a.qris?.active ? '' : 'Belum diatur' },
  ]
  const ready = method === 'Tunai' ? received >= total : online && (method === 'QRIS' ? a.qris?.active : a.bank)
  const payment = (
    <form
      className="pos-check"
      onSubmit={(e) => {
        e.preventDefault()
        finish()
      }}
    >
      <div className="pos-due">
        <span>Total tagihan{a.tillLabel ? ' · ' + a.tillLabel : ''}</span>
        <strong>{currency(total)}</strong>
        <button type="button" className="link" onClick={() => go(compact ? p + '?step=tinjau' : p, true)}>
          Ubah {count} barang
        </button>
      </div>
      <div className="pay-methods" role="radiogroup" aria-label="Metode pembayaran">
        {methods.map((x) => (
          <button
            key={x.name}
            type="button"
            role="radio"
            aria-checked={method === x.name}
            disabled={!online && x.name !== 'Tunai'}
            onClick={() => {
              choose(x.name)
              fail('')
            }}
          >
            <Icon name={x.icon} size={22} />
            <b>{x.name}</b>
            {x.note && <small>{x.note}</small>}
          </button>
        ))}
      </div>
      {!online && <small>Sedang offline. Transfer dan QRIS tersedia lagi setelah internet tersambung.</small>}
      {method === 'Tunai' && (
        <>
          <label>
            Uang diterima
            <input
              required
              inputMode="numeric"
              autoComplete="off"
              placeholder="Rp0"
              value={cash ? currency(received) : ''}
              onChange={(e) => {
                receive(e.target.value.replace(/\D/g, ''))
                fail('')
              }}
            />
          </label>
          <div className="quick-cash">
            {quickCash(total).map((value, i) => (
              <button
                key={value}
                type="button"
                className="btn"
                aria-pressed={received === value}
                onClick={() => {
                  receive(String(value))
                  fail('')
                }}
              >
                {i ? currency(value) : 'Uang pas'}
              </button>
            ))}
          </div>
          <div className="pos-change" aria-live="polite">
            <span>{received && received < total ? 'Masih kurang' : 'Kembalian'}</span>
            <strong>{currency(received < total ? (received ? total - received : 0n) : received - total)}</strong>
          </div>
          {!shift && (
            <Notice action="Buka shift" on={openShift}>
              Shift belum dibuka. Nota ini akan ditandai tanpa shift.
            </Notice>
          )}
        </>
      )}
      {method === 'Transfer' &&
        (a.bank ? (
          <>
            <BankLine bank={a.bank} />
            <small>Tunjukkan rekening ini ke pembeli. Barang diserahkan setelah Anda memastikan dana masuk.</small>
          </>
        ) : (
          <Notice on={() => show('Rekening tujuan', <BankForm />)}>
            Isi rekening tujuan dulu agar pembeli bisa transfer.
          </Notice>
        ))}
      {method === 'QRIS' &&
        (a.qris?.active ? (
          <small>
            Kode QR atas nama {a.qris.name} berlaku 15 menit. Barang diserahkan setelah dana masuk.
          </small>
        ) : (
          <Notice on={setQris}>QRIS belum diatur untuk akun ini.</Notice>
        ))}
      {error && <p role="alert">{error}</p>}
      <div className="pos-bar">
        <button className="primary" disabled={issues || !count || !ready}>
          {method === 'Tunai'
            ? 'Terima ' + currency(total) + ' dan serahkan'
            : method === 'QRIS'
              ? 'Tampilkan QRIS ' + currency(total)
              : 'Tagih transfer ' + currency(total)}
        </button>
      </div>
    </form>
  )
  const verify = !!pending.length && (
    <button className="btn" onClick={() => change('transfer')}>
      Verifikasi · {pending.length}
    </button>
  )
  if (compact && step !== 'pilih')
    return (
      <section className="card pos-step-page">
        <h2>{step === 'bayar' ? 'Pembayaran' : 'Tinjau keranjang'}</h2>
        {step === 'bayar' ? payment : cart}
        {step === 'tinjau' && error && !panel && <p role="alert">{error}</p>}
        {modal()}
      </section>
    )
  return (
    <>
      {!compact && (
        <Entrance as="div" className="spread pos-head">
          <h2>{p === 'pos' ? 'Kasir' : 'POS'}</h2>
          <div className="inline">
            <button className="btn" onClick={() => change('held')}>
              Transaksi Tertahan · {held.length}
            </button>
            {verify}
            <Link to="history">Riwayat</Link>
          </div>
        </Entrance>
      )}
      {!panel && error && step === 'pilih' && <p role="alert">{error}</p>}
      <div className="desk-tools">
        <ReadyChip
          icon="CreditCard"
          name="QRIS"
          status={a.qris?.active ? 'aktif' : 'belum diatur'}
          ready={!!a.qris?.active}
          on={setQris}
        />
        <CashDesk />
        <PrinterChip />
        {compact && (
          <span className="desk-icons">
            <button
              className="square"
              aria-label={'Transaksi Tertahan · ' + held.length}
              onClick={() => change('held')}
            >
              <Icon name="ReceiptText" size={19} />
              {!!held.length && <i aria-hidden="true">{held.length}</i>}
            </button>
            <button className="square" aria-label="Riwayat" onClick={() => go('history')}>
              <Icon name="History" size={19} />
            </button>
          </span>
        )}
        {!online && <small>Offline · Hanya tunai</small>}
      </div>
      {compact && verify}
      <div className="pos-layout">
        <section>
          <Filter value={q} on={search} placeholder="Cari produk atau SKU" />
          <Chips
            label="Kategori produk"
            items={['Semua', ...new Set(catalog.map((g) => g.category))].map((name) => ({ name }))}
            value={category}
            on={select}
          />
          <Entrance as="div" className="pos-grid">
            {filtered.map((g) => {
              const left = available(s, a.id, g.id)
              const empty = left <= 0 && !!a.role
              return (
                <button
                  key={g.id}
                  className="card"
                  data-empty={empty || undefined}
                  aria-label={(empty ? 'Belanja stok ' : 'Tambah ') + g.name}
                  disabled={(left <= 0 && !empty) || !price(g, 0) || a.tillInvalid?.[g.id] !== undefined}
                  onClick={() => (empty ? restock(g.id) : quantity(g.id, (a.till[g.id]?.qty ?? 0) + 1))}
                >
                  <img src={g.photo} alt="" />
                  <strong>{g.name}</strong>
                  <b>{currency(price(g, 0))}</b>
                  <small>
                    {left > 0 ? left + ' tersedia' : empty ? 'Stok habis · Belanja stok' : 'Stok habis'}
                  </small>
                  {!!a.till[g.id] && (
                    <span key={a.till[g.id]!.qty} className="pos-in-cart" aria-hidden="true">
                      {a.till[g.id]!.qty}
                    </span>
                  )}
                </button>
              )
            })}
          </Entrance>
          {!filtered.length && <Empty kind="search">Produk tidak ditemukan.</Empty>}
        </section>
        <section className="card pos-side">
          <h2>{step === 'bayar' ? 'Pembayaran' : 'Keranjang'}</h2>
          {step === 'bayar' ? payment : cart}
        </section>
      </div>
      {!!count && (
        <button className="tray mobile-tray" onClick={() => go(p + '?step=tinjau')}>
          <span>{invalid ? 'Perbaiki jumlah' : count + ' barang · ' + currency(total)}</span>
          Lihat Keranjang
        </button>
      )}
      {modal()}
    </>
  )
  function modal() {
    return (
      panel && (
        <Modal
          key={panel}
          close={() => change()}
          panel={{
            title: titles[panel],
            body: (
              <>
                {panels[panel]}
                {error && <p role="alert">{error}</p>}
              </>
            ),
          }}
        />
      )
    )
  }
}
