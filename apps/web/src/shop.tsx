import { useState } from 'react'
import { Checkout } from './checkout'
import { Notice } from './readiness'
import { ProductPage } from './product-page'
import { OrderPage } from './order-page'
import { nextStep, reorder } from './orders'
import { Entrance } from './entrance'
import { SwitchView } from './admin'
import { Register } from './pos'
import { SharedDocument } from './transaction-documents'
import {
  available,
  centralReview,
  centralProof,
  pendingCentralRefund,
  canRead,
  currency,
  fmt,
  integer,
  price,
  sellerLabel,
  seller,
  type Order,
  type Product,
} from './domain'
import { tabs } from './navigation'
import {
  Card,
  Chips,
  Download,
  Empty,
  Field,
  Filter,
  Form,
  Icon,
  Link,
  Row,
  Quantity,
  Stepper,
  Tabs,
  useFilter,
  useScreen,
} from './ui'
import { tiers } from './fixtures'
import './ordering.css'

function Catalog() {
  const { s, a, p, id, tab, go, apply, say } = useScreen()
  const admin = p === 'products',
    cart = a.cart
  const [q, search] = useFilter('q'),
    [filter, set] = useFilter('category', 'Semua')
  const [view, change] = useFilter('product-view', 'list')
  const owner = seller(a)
  const count = Object.values(cart).reduce((n, c) => n + c.qty, 0)
  const last = s.orders.find((o) => o.buyer === a.id && !o.pos && !!o.paid && !o.refund)
  function repeat() {
    if (!last) return
    let missing: string[] = []
    const ok = apply(
      (draft, x) => {
        missing = reorder(draft, x, draft.orders.find((o) => o.id === last.id)!)
      },
      'Barang masuk ke keranjang dengan harga terbaru.',
      'basket',
    )
    if (ok && missing.length) say(missing.join(', ') + ' tidak dijual lagi, sisanya masuk ke keranjang.')
  }
  const goods = s.goods.filter(
    (g) =>
      (admin || g.active) &&
      (filter === 'Semua' || g.category === filter) &&
      (g.name + ' ' + g.sku).toLowerCase().includes(q.toLowerCase()),
  )
  // Jumlah pada kartu dan bilah keranjang sudah berubah, jadi tidak perlu pesan tambahan.
  function put(g: Product, qty: number) {
    apply(
      (_, x) => {
        const c = x.cart
        if (qty <= 0) {
          delete c[g.id]
          if (!Object.keys(c).length) x.cartRevision = (x.cartRevision ?? 0) + 1
        } else c[g.id] = { ...c[g.id], qty: integer(qty), price: price(g, x.role) }
      },
      '',
      undefined,
      { keep: true },
    )
  }
  function controls(g: Product) {
    return (
      <Quantity name={g.name} value={cart[g.id]?.qty} on={(n) => put(g, n)}>
        {p === 'detail' ? 'Tambah ke keranjang' : 'Tambah'}
      </Quantity>
    )
  }
  if (admin && tab === 1)
    return (
      <Card title="Riwayat harga">
        {s.goods.map((g) => (
          <details key={g.id}>
            <summary>{g.name}</summary>
            {[...g.history, g.prices].map((values, i) => (
              <div key={i}>
                <h3>{i === g.history.length ? 'Harga aktif' : 'Versi ' + (i + 1)}</h3>
                {values.map((n, j) => (
                  <Row key={j} name={tiers[j]} side={currency(n)} />
                ))}
              </div>
            ))}
            <Link to={'detail/' + g.id}>Detail produk</Link>
          </details>
        ))}
      </Card>
    )
  if (p === 'detail') {
    const g = s.goods[id]
    if (!g || (!g.active && a.role)) return <Empty kind="search">Produk tidak ditemukan.</Empty>
    const qty = available(s, owner, g.id)
    if (a.role)
      return (
        <section className="card">
          <div className="detail-product">
            <Entrance as="img" effect="media" className="product-photo" src={g.photo} alt={g.name} />
            <Entrance as="div" className="product-info">
              <h2>{g.name}</h2>
              <small>
                {g.category} · {g.sku}
              </small>
              <Row name="Harga" side={<strong>{currency(price(g, a.role))}</strong>} />
              {g.story && (
                <div className="story">
                  <p>{g.story.text}</p>
                  <dl>
                    {g.story.notes.map(([name, text]) => (
                      <div key={name}>
                        <dt>{name}</dt>
                        <dd>{text}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
              {a.role < 5 && <Row name="Harga standar" side={<strong>{currency(g.prices[0]!)}</strong>} />}
              <Row
                name="Ketersediaan"
                side={<strong>{a.role === 6 ? (qty ? 'Tersedia' : 'Habis') : qty}</strong>}
              />
              {controls(g)}
              {!!cart[g.id] && cart[g.id]!.qty > qty && a.role !== 6 && (
                <small className="warn-text">Stok cabang tinggal {qty}. Sisanya perlu pengalihan ke Pusat.</small>
              )}
              {!!count && (
                <Link primary to="basket">
                  Lihat keranjang
                </Link>
              )}
            </Entrance>
          </div>
        </section>
      )
    return (
      <section className="card">
        <Entrance as="div" className="spread">
          <h2>{g.name}</h2>
          <button className="btn" onClick={() => go('product?edit=' + g.id)}>
            Edit produk
          </button>
        </Entrance>
        <Entrance as="img" effect="media" className="product-photo" src={g.photo} alt={g.name} />
        <Entrance as="div">
          <Row name="SKU" side={g.sku} />
          <Row name="Kategori" side={g.category} />
          <Row name="Satuan" side={g.unit} />
          <Row name="Visibilitas" side={g.active ? 'Ditayangkan' : 'Draf'} />
          <Row name="Ambang cabang" side={g.limit + ' unit'} />
          {tiers.map((t, i) => (
            <Row key={t} name={t} side={currency(g.prices[i]!)} />
          ))}
          <Link to="products?tab=1">Riwayat harga</Link>
        </Entrance>
      </section>
    )
  }
  const categories = ['Semua', ...new Set(s.goods.map((g) => g.category))]
  const bar = (
    <div className="inline store-bar">
      <Filter value={q} on={search} placeholder="Cari produk atau SKU" />
      <Tabs items={categories} on={(i) => set(categories[i]!)} index={categories.indexOf(filter)} />
    </div>
  )
  if (admin)
    return (
      <>
        <div className="collection-tools">
          <Filter value={q} on={search} placeholder="Cari SKU atau produk" />
          <SwitchView label="produk" view={view} change={change} />
          <button
            className="primary"
            onClick={() => go('product')}
          >
            <Icon name="Plus" size={15} />
            Tambah produk
          </button>
        </div>
        <Entrance as="section" aria-label="Daftar produk" className={'product-collection ' + view}>
          {goods.map((g) => (
            <button className="product-entry" key={g.id} onClick={() => go('detail/' + g.id)}>
              <img alt="" src={g.photo} />
              <span>
                <strong>{g.name}</strong>
                <small>
                  {g.sku} · {g.category}
                  {!g.active && ' · Draf'}
                </small>
              </span>
              <b>{currency(g.prices[0]!)}</b>
            </button>
          ))}
          {!goods.length && <Empty kind="search">Produk tidak ditemukan.</Empty>}
        </Entrance>
      </>
    )
  const internal = a.role === 0
  return (
    <>
      {internal ? (
        bar
      ) : (
        <>
          <Filter value={q} on={search} placeholder="Cari produk" />
          <div className="pos-categories">
            {categories.map((c) => (
              <button key={c} className="btn" aria-pressed={c === filter} onClick={() => set(c)}>
                {c}
              </button>
            ))}
          </div>
          <small>Dilayani oleh {owner ? 'Cabang ' + a.branch : 'ARASS & Co Pusat'}</small>
          {last && !count && !q && filter === 'Semua' && (
            <section className="card last-order">
              <img className="thumb" alt="" src={s.goods[last.lines[0]!.product]?.photo} />
              <span>
                <strong>Pesanan terakhir</strong>
                <small>
                  {last.lines.reduce((n, l) => n + l.qty, 0)} barang · {fmt(last.time)}
                </small>
              </span>
              <button className="btn" onClick={repeat}>
                Pesan lagi
              </button>
            </section>
          )}
        </>
      )}
      <Entrance as="div" className={'catalog' + (internal ? ' wholesale' : '')}>
        {goods.map((g) => {
          const n = available(s, owner, g.id)
          return (
            <section className="card product" key={g.id}>
              <button onClick={() => go('detail/' + g.id)}>
                <img src={g.photo} alt="" />
                {internal && (
                  <small>
                    {g.category} · Stok {n}
                  </small>
                )}
                <strong>{g.name}</strong>
                {!internal && (
                  <small>{a.role === 6 ? (n > 0 ? 'Tersedia' : 'Habis') : n + ' tersedia'}</small>
                )}
                <b>{currency(price(g, a.role))}</b>
                {a.role > 0 && a.role < 5 && <small>Standar {currency(g.prices[0]!)}</small>}
              </button>
              {controls(g)}
              {!!cart[g.id] && cart[g.id]!.qty > n && a.role !== 6 && (
                <small className="warn-text">Stok tinggal {n}</small>
              )}
            </section>
          )
        })}
        {!goods.length && <Empty kind="search">Produk tidak ditemukan.</Empty>}
      </Entrance>
      {count > 0 && (
        <button className="tray" onClick={() => go('basket')}>
          <span>Keranjang · {count}</span>
          <strong>
            {currency(Object.values(cart).reduce((n, c) => n + c.price * BigInt(c.qty), 0n))}
          </strong>
        </button>
      )}
    </>
  )
}
function Basket() {
  const { a, s, apply, go } = useScreen()
  const lines = Object.entries(a.cart).map(([k, x]) => ({ id: +k, g: s.goods[+k]!, ...x }))
  const hidden = lines.some((x) => !x.g.active)
  const stale = lines.filter((x) => x.g.active && price(x.g, a.role) !== x.price)
  const owner = seller(a)
  const total = lines.reduce((n, x) => n + x.price * BigInt(x.qty), 0n)
  function put(ids: number[], n?: number) {
    apply(
      (draft, x) => {
        for (const k of ids) {
          if (n === 0) {
            delete x.cart[k]
            if (!Object.keys(x.cart).length) x.cartRevision = (x.cartRevision ?? 0) + 1
          } else
            x.cart[k] = {
              ...x.cart[k],
              price: price(draft.goods[k]!, a.role),
              qty: integer(n ?? x.cart[k]!.qty),
            }
        }
      },
      '',
      undefined,
      { keep: true },
    )
  }
  if (!lines.length)
    return (
      <Card title="Keranjang">
        <Empty>Keranjang masih kosong.</Empty>
        <Link primary to="catalog">
          Pilih produk
        </Link>
      </Card>
    )
  return (
    <section className="card basket">
      <h2>Keranjang</h2>
      {lines.map((x) => {
        const left = available(s, owner, x.id)
        return (
          <div key={x.id} className="basket-line">
            <img className="thumb" alt="" src={x.g.photo} />
            <span>
              <strong>{x.g.name}</strong>
              <small>{currency(x.price)} per unit</small>
              {!x.g.active ? (
                <small className="warn-text">Tidak dijual lagi</small>
              ) : (
                x.qty > left &&
                a.role !== 6 && <small className="warn-text">Stok {owner ? 'cabang' : 'Pusat'} tinggal {left}</small>
              )}
            </span>
            <b>{currency(x.price * BigInt(x.qty))}</b>
            {x.g.active && <Stepper name={x.g.name} value={x.qty} min={1} on={(n) => put([x.id], n)} />}
            <button className="link" aria-label={'Hapus ' + x.g.name} onClick={() => put([x.id], 0)}>
              Hapus
            </button>
          </div>
        )
      })}
      {hidden && <p role="alert">Hapus produk yang tidak tersedia sebelum checkout.</p>}
      {!hidden && !!stale.length && (
        <Notice action="Pakai harga baru" on={() => put(stale.map((x) => x.id))}>
          Harga {stale.map((x) => x.g.name + ' menjadi ' + currency(price(x.g, a.role))).join(', ')}.
        </Notice>
      )}
      <Link to="catalog">Tambah produk lain</Link>
      <div className="form-bar">
        <div className="checkout-total">
          <span>Subtotal, belum termasuk ongkir</span>
          <strong>{currency(total)}</strong>
        </div>
        <button className="primary" disabled={hidden || !!stale.length} onClick={() => go('checkout')}>
          Checkout
        </button>
      </div>
    </section>
  )
}
function Orders() {
  const { s, p, a, tab, go, show, compact } = useScreen(),
    admin = !a.role && p === 'orders'
  const [area, region] = useFilter('area' + location.search, 'Semua cabang'),
    [channel, source] = useFilter('source' + location.search, 'Semua kanal'),
    [q, set] = useFilter('q' + location.search),
    [filter, pick] = useFilter(
      'status' + location.search,
      new URLSearchParams(location.search).get('status') ?? 'Semua',
    ),
    [date, when] = useFilter('date' + location.search)

  const [seeking, seek] = useState(!!q)
  const queueType = new URLSearchParams(location.search).get('queue')
  const [group, sort] = useFilter('group' + location.search, 'Semua')
  const grouped = !admin && p !== 'history'
  const closed = (o: (typeof s.orders)[number]) =>
    ['Selesai', 'Batal', 'Refund selesai'].includes(o.stage) && !nextStep(s, o, a.id).mine
  const list = s.orders
    .filter((o) => canRead(a, o))
    .filter((o) => !admin || queueType !== 'refund' || pendingCentralRefund(o))
    .filter((o) => !admin || queueType !== 'review' || centralReview(o))
    .filter((o) =>
      p === 'history'
        ? o.pos && !!o.received && o.seller === a.id
        : p === 'incoming'
          ? o.seller === a.id && !o.pos
          : admin
            ? [
                true,
                !o.pos,
                s.accounts[o.buyer]?.role === 1,
                !!o.requested,
                o.stage.startsWith('Persetujuan'),
                centralProof(o),
                !!o.paid && !o.received && !['Menunggu refund', 'Refund selesai'].includes(o.stage),
                o.stage === 'Menunggu refund' || !!o.refunds?.length || !!o.latePayment,
                !!o.received || ['Batal', 'Refund selesai'].includes(o.stage),
              ][tab]
            : o.buyer === a.id,
    )
  const groups: Record<string, (o: (typeof s.orders)[number]) => boolean> = {
    Semua: () => true,
    'Giliran Anda': (o) => nextStep(s, o, a.id).mine,
    Berjalan: (o) => !closed(o) && !nextStep(s, o, a.id).mine,
    Ditutup: closed,
  }
  const rows = list.filter(
    (o) =>
      (!grouped || groups[group]?.(o)) &&
      (area === 'Semua cabang' || area === (o.seller ? s.accounts[o.seller]!.branch : 'Pusat')) &&
      (channel === 'Semua kanal' || channel === o.source) &&
      (filter === 'Semua' || o.stage === filter) &&
      (!date || new Date(o.time + 25200000).toISOString().startsWith(date)) &&
      [
        o.id,
        o.source,
        o.customerLabel,
        o.stage,
        s.accounts[o.buyer]?.name,
        s.accounts[o.buyer]?.phone,
        ...o.lines.map((l) => l.name),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q.toLowerCase()),
  )
  const own = (o: (typeof s.orders)[number]) => o.seller === a.id && !o.pos
  const review = rows.filter(
    (x) =>
      (x.seller === a.id &&
        !x.pos &&
        ['Perlu tarif', 'Tinjau pesanan', 'Persetujuan cabang', 'Verifikasi', 'Gagal antar'].includes(
          x.stage,
        )) ||
      (a.role === 0 && x.stage === 'Persetujuan pusat'),
  )
  const sides = a.role === 1 && p !== 'history' && (
    <Tabs
      items={['Pesanan Masuk', 'Pesanan Saya']}
      index={p === 'incoming' ? 0 : 1}
      on={(i) => go(i ? 'orders' : 'incoming', true)}
    />
  )
  const category = admin && (
    <select
      aria-label="Kategori pesanan"
      value={tab}
      onChange={(e) => go(e.target.value === '0' ? 'orders' : 'orders?tab=' + e.target.value)}
    >
      {['Semua pesanan', ...tabs.orders!.slice(1)].map((t, i) => (
        <option key={t} value={i}>
          {t}
        </option>
      ))}
    </select>
  )
  const branchPick = admin && (
    <select aria-label="Cabang" value={area} onChange={(e) => region(e.target.value)}>
      {['Semua cabang', ...s.accounts.filter((x) => x.role === 1).map((x) => x.branch), 'Pusat'].map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  )
  const search = <Filter placeholder={admin ? 'Nama, nomor HP, invoice' : 'Cari pesanan'} value={q} on={set} />
  const active = filter !== 'Semua' || !!date || channel !== 'Semua kanal'
  const openFilter = () =>
    show(
      'Filter pesanan',
      <Form
        submit="Terapkan"
        on={(d) => {
          pick(d.status!)
          source(d.channel ?? 'Semua kanal')
          when(d.date ?? '')
          go(p + location.search, true)
        }}
      >
        {admin && (
          <Field
            name="channel"
            value={channel}
            label="Kanal"
            options={['Semua kanal', ...new Set(list.map((x) => x.source))]}
          />
        )}
        <Field
          name="status"
          value={filter}
          label="Status"
          options={['Semua', ...new Set(list.map((x) => x.stage))]}
        />
        <Field name="date" type="date" value={date} optional label="Tanggal" />
      </Form>,
    )
  const startReview = () => {
    sessionStorage.setItem('review:' + a.id, JSON.stringify(review.map((x) => x.id)))
    go('order/' + review[0]!.id)
  }
  const chips = grouped && (
    <Chips
      label="Kelompok pesanan"
      items={Object.entries(groups).map(([name, test]) => ({
        name,
        count: name === 'Semua' ? 0 : list.filter(test).length,
      }))}
      value={group}
      on={sort}
    />
  )
  return (
    <>
      {/* HP: paling banyak dua baris kendali sebelum daftar. */}
      {compact && (
        <div className="list-head">
          <div className="head-row">
            {sides && !seeking ? sides : search}
            {sides && (
              <button
                className="square"
                aria-label={seeking ? 'Tutup pencarian' : 'Cari pesanan'}
                onClick={() => {
                  if (seeking) set('')
                  seek(!seeking)
                }}
              >
                <Icon name={seeking ? 'X' : 'Search'} size={19} />
              </button>
            )}
            <button
              className="square"
              aria-label={active ? 'Filter aktif' : 'Filter'}
              data-on={active || undefined}
              onClick={openFilter}
            >
              <Icon name="ListFilter" size={19} />
            </button>
          </div>
          {admin && (
            <div className="head-row">
              {category}
              {branchPick}
            </div>
          )}
          {chips}
        </div>
      )}
      {!compact && sides}
      {!compact && category && <div className="d20-orders">{category}</div>}
      {admin && queueType && (
        <div className="spread">
          <strong>
            {queueType === 'refund'
              ? 'Refund tertunda'
              : queueType === 'review'
                ? 'Pesanan Perlu Ditinjau'
                : 'Bukti Bayar Perlu Diverifikasi'}{' '}
            · {list.length}
          </strong>
          <Link to={'orders?tab=' + tab}>Lihat semua</Link>
        </div>
      )}
      {!compact && (
        <div className={'inline ' + (admin ? 'd20-order-filters' : 'order-tools')}>
          {search}
          {branchPick}
          <button className="btn" onClick={openFilter}>
            <Icon name="ListFilter" />
            Filter{active && ' aktif'}
          </button>
          {!!review.length && (
            <button className="primary" onClick={startReview}>
              <Icon name="ListChecks" />
              Tinjau beruntun · {review.length}
            </button>
          )}
        </div>
      )}
      {!compact && chips}
      <Card>
        {compact && !!review.length && (
          <button className="review-line" onClick={startReview}>
            <Icon name="ListChecks" size={18} />
            <span className="grow">Tinjau beruntun · {review.length}</span>
            <Icon name="ChevronRight" size={15} />
          </button>
        )}
        {admin && (
          <div className="order-head">
            <span>Pesanan</span>
            <span>Penjual / asal</span>
            <span>Total</span>
            <span>Status</span>
          </div>
        )}
        {rows.map((o) =>
          admin ? (
            <button className="order-line" key={o.id} onClick={() => go('order/' + o.id)}>
              <img className="thumb" src={s.goods[o.lines[0]!.product]!.photo} alt="" />
              <span>
                <strong>{s.accounts[o.buyer]?.name ?? 'Penjualan POS'}</strong>
                <small>
                  #{o.id} · {fmt(o.time)} ·{' '}
                  {o.stage === 'Refund selesai'
                    ? 'Dikembalikan'
                    : o.paid
                      ? 'Lunas'
                      : o.stage === 'Verifikasi'
                        ? 'Diperiksa'
                        : 'Belum bayar'}{' '}
                  · {o.source}
                  <span className="mobile-origin"> · {sellerLabel(s, o)}</span>
                </small>
              </span>
              <span className="source-name">
                {sellerLabel(s, o)}
                <small>{s.accounts[o.buyer]?.branch || 'Web'}</small>
              </span>
              <strong>{currency(o.total)}</strong>
              <span className={'tag' + (o.paid ? '' : ' warn')}>
                {o.latePayment && !o.latePayment.refundRef
                  ? 'Refund dana terlambat'
                  : o.cancelRequest
                    ? 'Periksa pembatalan'
                    : o.stage === 'Verifikasi'
                      ? 'Periksa bukti'
                      : o.stage}
              </span>
            </button>
          ) : compact ? (
            <OrderRow key={o.id} order={o} turn={grouped} />
          ) : (
            <Row
              key={o.id}
              name={
                '#' +
                o.id +
                ' · ' +
                (o.pos ? o.customerLabel || 'Penjualan POS' : own(o) ? s.accounts[o.buyer]?.name : sellerLabel(s, o))
              }
              sub={
                <>
                  {o.lines.reduce((n, l) => n + l.qty, 0)} barang · {fmt(o.time)}
                  {grouped && nextStep(s, o, a.id).mine && <span className="order-hint">{nextStep(s, o, a.id).text}</span>}
                </>
              }
              side={
                <span className="order-side">
                  <strong>{currency(o.total)}</strong>
                  <span className={'tag' + (nextStep(s, o, a.id).mine ? ' warn' : '')}>{o.stage}</span>
                </span>
              }
              img={s.goods[o.lines[0]!.product]!.photo}
              on={() => go((o.pos ? 'receipt/' : 'order/') + o.id)}
            />
          ),
        )}
        {!rows.length ? (
          <Empty>Tidak ada pesanan di daftar ini.</Empty>
        ) : (
          <Download name="Pesanan" rows={rows.map((o) => [o.id, o.stage, o.total.toString()])} />
        )}
      </Card>
    </>
  )
}
/** Satu pesanan di HP: nama dan nilai sejajar, lalu keterangan dan langkah berikutnya selebar baris. */
function OrderRow({ order: o, turn }: { order: Order; turn: boolean }) {
  const { s, a, go } = useScreen()
  const next = nextStep(s, o, a.id)
  const other = o.pos
    ? o.customerLabel || 'Penjualan POS'
    : o.seller === a.id
      ? s.accounts[o.buyer]?.name
      : sellerLabel(s, o)
  return (
    <button className="row order-card" onClick={() => go((o.pos ? 'receipt/' : 'order/') + o.id)}>
      <img className="thumb" alt="" src={s.goods[o.lines[0]!.product]!.photo} />
      <span className="grow">
        <span>
          <strong>{'#' + o.id + ' · ' + other}</strong>
          <strong>{currency(o.total)}</strong>
        </span>
        <span>
          <small>
            {o.lines.reduce((n, l) => n + l.qty, 0)} barang · {fmt(o.time)}
          </small>
          <span className={'tag' + (next.mine ? ' warn' : '')}>{o.stage}</span>
        </span>
        {turn && next.mine && <span className="order-hint">{next.text}</span>}
      </span>
    </button>
  )
}
export function Shop() {
  const { p, a, id } = useScreen()
  const ref = new URLSearchParams(location.search).get('salinan')
  if (location.pathname.startsWith('/dokumen/'))
    return <SharedDocument token={location.pathname.split('/')[2] ?? ''} />
  if (ref !== null) return <SharedDocument token={ref} id={id} />
  if (p === 'new' || p === 'pos' || p === 'sale' || (!a.role && ['basket', 'checkout'].includes(p)))
    return <Register />
  if (['catalog', 'products', 'detail'].includes(p)) return <Catalog />
  if (p === 'product') return <ProductPage />
  if (p === 'basket') return <Basket />
  if (p === 'checkout') return <Checkout />
  if (['orders', 'history', 'incoming'].includes(p)) return <Orders />
  return <OrderPage />
}
