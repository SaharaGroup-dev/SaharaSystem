import { InvoiceActions } from './documents'
import { useState } from 'react'
import {
  shareInvoice,
  sharedInvoice,
  available,
  centralReview,
  centralProof,
  basket,
  canRead,
  change,
  checkout,
  currency,
  ensure,
  fmt,
  integer,
  price,
  quote,
  rupiah,
  sellerLabel,
  shippingRate,
  seller,
  subtotal,
  type Order,
  type Product,
} from './domain'
import { permittedPage, tabs } from './navigation'
import {
  Card,
  Download,
  Empty,
  Field,
  FilePreview,
  Filter,
  Form,
  Icon,
  Link,
  Print,
  Row,
  Tabs,
  useFilter,
  useScreen,
  type Data,
} from './ui'
import { tiers } from './fixtures'

export function ProductForm({ g }: { g?: Product }) {
  const { apply } = useScreen()
  return (
    <Form
      submit="Simpan produk"
      on={(d) => {
        apply(
          (s) => {
            const prices = tiers.map((_, i) => rupiah(d['t' + i]))
            ensure(
              prices.every((x) => x > 0n),
              'Lengkapi lima harga SKU.',
            )
            ensure(
              d.sku &&
                d.name &&
                !s.goods.some((x) => x.id !== g?.id && x.sku.toUpperCase() === d.sku!.toUpperCase()),
              'SKU sudah ada atau nama kosong.',
            )
            const id = g?.id ?? s.goods.length
            s.goods[id] = {
              id,
              sku: d.sku,
              name: d.name,
              category: d.category!,
              unit: d.unit!,
              photo: d.file || g?.photo || '/aset/p0.webp',
              active: d.visibility === 'Tayang',
              limit: integer(d.limit, 0),
              prices,
              history: g ? [...g.history, g.prices] : [],
            }
          },
          'Produk disimpan.',
          'products',
        )
      }}
    >
      <Field label="SKU" name="sku" value={g?.sku} />
      <Field label="Nama produk" name="name" value={g?.name} />
      <Field label="Kategori" name="category" value={g?.category} />
      <Field label="Satuan" name="unit" value={g?.unit ?? 'pcs'} />
      <Field type="file" name="file" label="Foto" accept="image/*" optional />
      <Field name="limit" type="number" label="Ambang stok cabang" value={g?.limit ?? 20} />
      {tiers.map((t, i) => (
        <Field type="number" min={1} key={t} name={'t' + i} label={'Harga ' + t} value={g?.prices[i]} />
      ))}
      <Field
        label="Publikasi"
        name="visibility"
        options={['Tayang', 'Draf']}
        value={g && !g.active ? 'Draf' : 'Tayang'}
      />
    </Form>
  )
}
function Catalog() {
  const { s, a, p, id, tab, go, show, apply } = useScreen()
  const admin = p === 'products',
    pos = p === 'pos' || p === 'new' || (p === 'orders' && !a.role && tab === 0),
    cart = pos ? a.till : a.cart
  const [q, search] = useFilter('q'),
    [filter, set] = useFilter('category', 'Semua')
  const owner = pos ? a.id : seller(a)
  const goods = s.goods.filter(
    (g) =>
      (admin || g.active) &&
      (filter === 'Semua' || g.category === filter) &&
      (g.name + ' ' + g.sku).toLowerCase().includes(q.toLowerCase()),
  )
  function add(g: Product, step = 1) {
    apply(
      (_, x) => {
        const c = pos ? x.till : x.cart
        const next = (c[g.id]?.qty ?? 0) + step
        if (next <= 0) delete c[g.id]
        else c[g.id] = { ...c[g.id], qty: next, price: price(g, x.role, pos) }
      },
      step < 0 ? 'Keranjang diperbarui.' : pos ? 'Masuk ke keranjang POS.' : 'Ditambahkan ke keranjang.',
    )
  }
  function controls(g: Product) {
    const slot = cart[g.id]
    return slot ? (
      <div className="qty-control">
        <button className="btn" aria-label={'Kurangi ' + g.name} onClick={() => add(g, -1)}>
          −
        </button>
        <output>{slot.qty}</output>
        <button className="btn" aria-label={'Tambah ' + g.name} onClick={() => add(g)}>
          +
        </button>
      </div>
    ) : (
      <button className="btn" onClick={() => add(g)}>
        {pos ? 'Pilih' : p === 'detail' ? 'Tambah ke keranjang' : 'Tambah'}
      </button>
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
    if (!g || (!g.active && a.role)) return <Empty />
    const qty = available(s, owner, g.id)
    if (a.role)
      return (
        <Card>
          <div className="detail-product">
            <img className="product-photo" src={g.photo} alt={g.name} />
            <h2>{g.name}</h2>
            <small>
              {g.category} · {g.sku}
            </small>
            <Row name="Harga" side={<strong>{currency(price(g, a.role))}</strong>} />
            {a.role < 5 && <Row name="Harga standar" side={<strong>{currency(g.prices[0]!)}</strong>} />}
            <Row
              name="Ketersediaan"
              side={<strong>{a.role === 6 ? (qty ? 'Tersedia' : 'Habis') : qty}</strong>}
            />
            {controls(g)}
            <Link primary to="basket">
              Keranjang
            </Link>
          </div>
        </Card>
      )
    return (
      <Card
        title={g.name}
        extra={
          <button className="btn" onClick={() => show('Edit produk', <ProductForm g={g} />)}>
            Edit produk
          </button>
        }
      >
        <img className="product-photo" src={g.photo} alt={g.name} />
        <Row name="SKU" side={g.sku} />
        <Row name="Kategori" side={g.category} />
        <Row name="Satuan" side={g.unit} />
        <Row name="Visibilitas" side={g.active ? 'Ditayangkan' : 'Draf'} />
        <Row name="Ambang cabang" side={g.limit + ' unit'} />
        {tiers.map((t, i) => (
          <Row key={t} name={t} side={currency(g.prices[i]!)} />
        ))}
        <Link to="products?tab=1">Riwayat harga</Link>
      </Card>
    )
  }
  const categories = ['Semua', ...new Set(s.goods.map((g) => g.category))]
  const count = Object.values(cart).reduce((n, c) => n + c.qty, 0)
  const bar = (
    <div className="inline store-bar">
      <Filter value={q} on={search} placeholder="Cari produk atau SKU" />
      <Tabs items={categories} on={(i) => set(categories[i]!)} index={categories.indexOf(filter)} />
    </div>
  )
  if (admin)
    return (
      <>
        <div className="inline">
          <Link to="import">Impor produk</Link>
          <button
            className="link"
            onClick={() =>
              show(
                'Riwayat harga',
                <>
                  {s.goods.map((g) => (
                    <Row
                      key={g.id}
                      name={g.name}
                      sub={g.history.length + ' revisi'}
                      to={'detail/' + g.id}
                    />
                  ))}
                </>,
              )
            }
          >
            Riwayat harga
          </button>
        </div>
        <div className="inline store-bar">
          <Filter value={q} on={search} placeholder="Cari SKU atau produk" />
          <button className="primary" onClick={() => show('Tambah produk', <ProductForm />)}>
            <Icon name="Plus" size={15} />
            Tambah produk
          </button>
        </div>
        <Card>
          {goods.map((g) => (
            <Row
              key={g.id}
              img={g.photo}
              name={g.name}
              sub={g.sku + ' · ' + g.category + (g.active ? '' : ' · Draf')}
              side={currency(g.prices[0]!)}
              to={'detail/' + g.id}
            />
          ))}
          {!goods.length && <Empty>Produk tidak ditemukan.</Empty>}
        </Card>
      </>
    )
  if (pos && a.role === 0)
    return (
      <div className="cashier">
        <div>
          {bar}
          <div className="catalog">
            {goods.map((g) => (
              <button
                className="card till-product"
                aria-label={'Tambah ' + g.name}
                key={g.id}
                onClick={() => add(g)}
              >
                <img src={g.photo} alt="" />
                <strong>{g.name}</strong>
                <b>{currency(g.prices[0]!)}</b>
                <small>{available(s, a.id, g.id)} tersedia</small>
                <span>Tambah</span>
              </button>
            ))}
            {!goods.length && <Empty>Produk tidak ditemukan.</Empty>}
          </div>
        </div>
        <Basket pos />
        {count > 0 && (
          <button className="tray mobile-tray" onClick={() => go('sale')}>
            <span>{count} produk</span>Bayar
          </button>
        )}
      </div>
    )
  const internal = a.role === 0
  return (
    <>
      {internal ? (
        bar
      ) : (
        <>
          <div className="inline store-bar">
            <Filter value={q} on={search} placeholder="Cari produk" />
            <Link primary to={pos ? 'sale' : 'basket'}>
              {pos ? 'Bayar' : 'Keranjang'} · {count}
            </Link>
          </div>
          {pos ? (
            <div className="inline">
              <Link to="history">Riwayat POS</Link>
              <Link to="inventory">Lihat stok</Link>
            </div>
          ) : (
            <small>Dilayani oleh {owner ? 'Cabang ' + a.branch : 'ARA Pusat'}</small>
          )}
        </>
      )}
      <div className={'catalog' + (internal ? ' wholesale' : '')}>
        {goods.map((g) => {
          const n = available(s, owner, g.id)
          return (
            <section className="card product" key={g.id}>
              <button onClick={() => (pos ? add(g) : go('detail/' + g.id))}>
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
                <b>{currency(price(g, a.role, pos))}</b>
                {!pos && a.role > 0 && a.role < 5 && <small>Standar {currency(g.prices[0]!)}</small>}
              </button>
              {controls(g)}
            </section>
          )
        })}
        {!goods.length && <Empty>Produk tidak ditemukan.</Empty>}
      </div>
      {internal && count > 0 && (
        <button className="tray" onClick={() => go('basket')}>
          <span>
            {count} produk ·{' '}
            {currency(Object.values(cart).reduce((n, c) => n + c.price * BigInt(c.qty), 0n))}
          </span>
          Lihat keranjang
        </button>
      )}
    </>
  )
}
function Basket({ pos = false }: { pos?: boolean }) {
  const { a, s, apply } = useScreen()
  const lines = Object.entries(pos ? a.till : a.cart)
  const hidden = lines.some(([k]) => !s.goods[+k]?.active)
  const stale = lines.some(([k, x]) => price(s.goods[+k]!, a.role, pos) !== x.price)
  function qty(k: number, n: number) {
    apply((draft, x) => {
      const c = pos ? x.till : x.cart
      if (!n) delete c[k]
      else c[k] = { ...c[k], price: price(draft.goods[k]!, a.role, pos), qty: integer(n) }
    }, 'Keranjang diperbarui.')
  }
  return (
    <Card title="Keranjang" extra={pos && <Link to="history">Riwayat POS</Link>}>
      {lines.map(([k, x]) => (
        <div key={k} className="row">
          <img className="thumb" alt="" src={s.goods[+k]!.photo} />
          <div className="grow">
            <strong>{s.goods[+k]!.name}</strong>
            <small>{currency(x.price * BigInt(x.qty))}</small>
          </div>
          <button aria-label="Kurangi" onClick={() => qty(+k, x.qty - 1)}>
            <Icon name="CircleMinus" />
          </button>
          <output>{x.qty}</output>
          <button aria-label="Tambah" onClick={() => qty(+k, x.qty + 1)}>
            <Icon name="CirclePlus" />
          </button>
        </div>
      ))}
      {!lines.length ? (
        <Empty>Keranjang masih kosong.</Empty>
      ) : hidden ? (
        <p role="alert">Hapus produk yang tidak tersedia sebelum checkout.</p>
      ) : stale ? (
        <>
          <p>Harga berubah. Tinjau harga terbaru sebelum checkout.</p>
          <button className="btn" onClick={() => lines.forEach(([k, x]) => qty(+k, x.qty))}>
            Perbarui harga
          </button>
        </>
      ) : (
        <>
          <Row name="Subtotal" side={currency(subtotal(basket(s, a, pos)))} />
          <Link primary to={pos ? 'sale' : 'checkout'}>
            {pos ? 'Bayar' : 'Checkout'}
          </Link>
        </>
      )}
      {!pos && <Link to={a.role ? 'catalog' : 'new'}>Pilih produk</Link>}
    </Card>
  )
}
function Checkout() {
  const { a, s, p, apply, go: navigateTo } = useScreen(),
    pos = p === 'sale' || !a.role
  const [region, setRegion] = useFilter('region', Object.keys(s.zoneRates ?? {})[0] ?? 'Lainnya')
  const [ship, setShip] = useState('Kirim'),
    [payment, setPayment] = useState('Tunai'),
    [code, setCode] = useState(''),
    [cash, receive] = useState('')
  let lines: ReturnType<typeof basket> = [],
    discount = 0n,
    error = ''
  try {
    lines = basket(s, a, pos)
    discount = quote(s, a, lines, code)
  } catch (e) {
    error = (e as Error).message
  }
  if (!lines?.length)
    return (
      <Card>
        <p>{error || 'Keranjang kosong.'}</p>
        <Link to={pos ? 'pos' : 'basket'}>Kembali ke keranjang</Link>
      </Card>
    )
  const tariff = shippingRate(s, region)
  const fee = !pos && ship === 'Kirim' ? (tariff ?? 0n) : 0n,
    total = subtotal(lines) - discount + fee
  const shortage = !pos && seller(a) !== 0 && lines.some((l) => l.qty > available(s, seller(a), l.product))
  return (
    <Card title={pos ? 'Pembayaran POS' : 'Ringkasan pesanan'}>
      {lines.map((l) => (
        <Row
          key={l.product}
          name={l.name}
          sub={l.qty + ' × ' + currency(l.price)}
          side={currency(l.price * BigInt(l.qty))}
        />
      ))}
      <Form
        submit={shortage ? 'Ajukan pengalihan' : pos ? 'Simpan transaksi' : 'Buat pesanan'}
        on={(d) => {
          let dest = ''
          if (
            apply((draft, x) => {
              const o = checkout(draft, x, {
                ship: pos ? 'Serah langsung' : ship,
                pos,
                method: pos ? payment : 'Transfer',
                code,
                region,
                address: pos
                  ? ''
                  : ship === 'Kirim'
                    ? [
                        d.recipient,
                        d.phone,
                        d.address,
                        s.regional && region !== 'Lainnya' ? region : d.district,
                        d.postcode,
                        d.extra,
                        d.deliveryNote,
                      ]
                        .filter(Boolean)
                        .join(' · ')
                    : s.accounts[seller(a)]!.address,
                cash: rupiah(cash || 0),
                source: d.source ?? (a.role === 6 ? 'Web' : 'Restok'),
                redirect: shortage,
                acceptedFee: d.feeOK ? fee : undefined,
              })
              dest = (pos ? 'receipt/' : 'order/') + o.id
            }, 'Transaksi simulasi disimpan.')
          )
            navigateTo(dest)
        }}
      >
        {pos ? (
          <>
            <Field
              name="source"
              value={new URLSearchParams(location.search).get('source') === 'wa' ? 'WhatsApp' : 'Kasir'}
              label="Sumber penjualan"
              options={['Kasir', 'WhatsApp', 'Event', 'Offline']}
            />
            <label>
              Metode
              <select value={payment} onChange={(e) => setPayment(e.target.value)}>
                <option>Tunai</option>
                <option>Transfer</option>
              </select>
            </label>
            {payment === 'Tunai' ? (
              <>
                <label>
                  Diterima
                  <input
                    type="number"
                    required
                    min="0"
                    value={cash}
                    onChange={(e) => receive(e.target.value)}
                  />
                </label>
                <small>
                  Kembalian{' '}
                  {currency(/^\d+$/.test(cash) && BigInt(cash) > total ? BigInt(cash) - total : 0n)}
                </small>
              </>
            ) : (
              <small>Transfer harus diverifikasi sebelum struk final tersedia.</small>
            )}
          </>
        ) : (
          <>
            <Row name="Penjual" side={seller(a) ? 'Cabang ' + a.branch : 'Pusat'} />
            <label>
              Metode penerimaan
              <select value={ship} onChange={(e) => setShip(e.target.value)}>
                <option>Kirim</option>
                {a.role !== 6 && <option>Ambil sendiri</option>}
              </select>
            </label>
            {ship === 'Kirim' ? (
              <>
                <Field label="Nama penerima" name="recipient" value={a.name} />
                <Field label="Nomor kontak" name="phone" value={a.phone} />
                <Field label="Alamat" name="address" value={a.address} />
                {s.regional && (
                  <label>
                    Wilayah kirim
                    <select value={region} onChange={(e) => setRegion(e.target.value)}>
                      {[...Object.keys(s.zoneRates ?? {}), 'Lainnya'].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                )}
                {(!s.regional || region === 'Lainnya') && (
                  <Field name="district" label="Kota dan kecamatan" />
                )}
                <Field name="postcode" label="Kode pos" />
                <Field name="extra" label="Detail alamat" optional />
                <Field name="deliveryNote" label="Catatan pengiriman" optional />
              </>
            ) : (
              <p>{s.accounts[seller(a)]!.address}</p>
            )}
            <label>
              Kode promo
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Opsional" />
            </label>
            <small>
              {s.promos
                .filter((x) => x.role === a.role && x.active)
                .map((x) => x.code + ' · ' + x.pct + '%')
                .join(', ')}
            </small>
            {error && <p role="alert">{error}</p>}
            <Row name="Potongan" side={currency(discount)} />
            <Row
              name="Ongkir"
              side={
                ship === 'Kirim' && (tariff === undefined || shortage) ? 'Menunggu penjual' : currency(fee)
              }
            />
            {ship === 'Kirim' && !shortage && tariff !== undefined && (
              <label className="check">
                <input key={region + total.toString() + code} name="feeOK" required type="checkbox" />
                Saya menyetujui ongkir dan total pesanan.
              </label>
            )}
            {shortage && (
              <p>Stok cabang tidak cukup. Seluruh pesanan perlu persetujuan cabang dan pusat.</p>
            )}
          </>
        )}
        <Row name="Total" side={<b>{currency(total)}</b>} />
      </Form>
    </Card>
  )
}
function Orders() {
  const { s, p, a, tab, go, show } = useScreen(),
    admin = !a.role && p === 'orders'
  const [area, region] = useFilter('area' + location.search, 'Semua cabang'),
    [channel, source] = useFilter('source' + location.search, 'Semua kanal'),
    [q, set] = useFilter('q' + location.search),
    [filter, pick] = useFilter('status' + location.search, 'Semua'),
    [date, when] = useFilter('date' + location.search)

  const queueType = new URLSearchParams(location.search).get('queue')
  const list = s.orders
    .filter((o) => canRead(a, o))
    .filter((o) => !admin || queueType !== 'review' || centralReview(o))
    .filter((o) =>
      p === 'history'
        ? o.pos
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
                o.stage === 'Menunggu refund' || !!o.refunds?.length,
                !!o.received || ['Batal', 'Refund selesai'].includes(o.stage),
              ][tab]
            : o.buyer === a.id,
    )
  const rows = list.filter(
    (o) =>
      (area === 'Semua cabang' || area === (o.seller ? s.accounts[o.seller]!.branch : 'Pusat')) &&
      (channel === 'Semua kanal' || channel === o.source) &&
      (filter === 'Semua' || o.stage === filter) &&
      (!date || new Date(o.time + 25200000).toISOString().startsWith(date)) &&
      [
        o.id,
        o.source,
        o.stage,
        s.accounts[o.buyer]?.name,
        s.accounts[o.buyer]?.phone,
        ...o.lines.map((l) => l.name),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q.toLowerCase()),
  )
  const options = (
    <>
      <select aria-label="Status" value={filter} onChange={(e) => pick(e.target.value)}>
        {['Semua', ...new Set(list.map((o) => o.stage))].map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
      <input type="date" aria-label="Tanggal" value={date} onChange={(e) => when(e.target.value)} />
    </>
  )
  const review = rows.filter(
    (x) =>
      (x.seller === a.id && ['Perlu tarif', 'Tinjau pesanan', 'Verifikasi'].includes(x.stage)) ||
      (a.role === 0 && x.stage === 'Persetujuan pusat'),
  )
  return (
    <>
      {admin && queueType && (
        <div className="spread">
          <strong>
            {queueType === 'review' ? 'Pesanan Perlu Ditinjau' : 'Bukti Bayar Perlu Diverifikasi'} ·{' '}
            {list.length}
          </strong>
          <Link to={'orders?tab=' + tab}>Lihat semua</Link>
        </div>
      )}
      <div className="inline">
        <Filter placeholder={admin ? 'Nama, nomor HP, invoice' : 'Cari pesanan'} value={q} on={set} />
        {admin ? (
          <>
            <select aria-label="Cabang" value={area} onChange={(e) => region(e.target.value)}>
              {[
                'Semua cabang',
                ...s.accounts.filter((x) => x.role === 1).map((x) => x.branch),
                'Pusat',
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <button
              className="btn"
              onClick={() =>
                show(
                  'Filter pesanan',
                  <Form
                    submit="Terapkan"
                    on={(d) => {
                      pick(d.status!)
                      source(d.channel!)
                      when(d.date ?? '')
                      go('orders' + location.search, true)
                    }}
                  >
                    <Field
                      name="channel"
                      value={channel}
                      label="Kanal"
                      options={['Semua kanal', ...new Set(list.map((x) => x.source))]}
                    />
                    <Field
                      name="status"
                      value={filter}
                      label="Status"
                      options={['Semua', ...new Set(list.map((x) => x.stage))]}
                    />
                    <Field name="date" type="date" value={date} optional label="Tanggal" />
                  </Form>,
                )
              }
            >
              <Icon name="ListFilter" />
              Filter
            </button>
            {!!review.length && (
              <button
                className="primary"
                onClick={() => {
                  sessionStorage.setItem('review:' + a.id, JSON.stringify(review.map((x) => x.id)))
                  go('order/' + review[0]!.id)
                }}
              >
                <Icon name="ListChecks" />
                Tinjau beruntun · {review.length}
              </button>
            )}
          </>
        ) : (
          options
        )}
      </div>
      <Card>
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
                {o.stage === 'Verifikasi' ? 'Periksa bukti' : o.stage}
              </span>
            </button>
          ) : (
            <Row
              key={o.id}
              name={'#' + o.id + ' · ' + o.source}
              sub={fmt(o.time) + ' · ' + o.stage}
              side={currency(o.total)}
              img={s.goods[o.lines[0]!.product]!.photo}
              on={() => go((o.pos ? 'receipt/' : 'order/') + o.id)}
            />
          ),
        )}
        {!rows.length ? (
          <Empty />
        ) : (
          <Download name="Pesanan" rows={rows.map((o) => [o.id, o.stage, o.total.toString()])} />
        )}
      </Card>
    </>
  )
}
function OrderPage() {
  const { s, a, id, p, apply, show, say, go } = useScreen(),
    o = s.orders.find((x) => x.id === id && canRead(a, x))
  if (!o) return <Empty>Pesanan tidak tersedia untuk akun ini.</Empty>
  const token = new URLSearchParams(location.search).get('salinan')
  if (token && sharedInvoice(s, a, token)?.id !== o.id)
    return <Empty>Tautan sudah kedaluwarsa atau revisi berubah.</Empty>
  const own = o.seller === a.id,
    buyer = o.buyer === a.id
  function share() {
    let ref = ''
    const ok = apply((d, x) => {
      ref = shareInvoice(d, x, d.orders.find((v) => v.id === id)!)
    }, 'Salinan tersedia di sesi demo.')
    if (!ok) return
    const url = location.origin + '/demo/' + a.id + '/invoice/' + id + '?salinan=' + ref
    show(
      'Bagikan · Simulasi',
      <>
        <p>
          Pesanan #{id} · {currency(o!.total)}
        </p>
        <p>Tautan untuk akun ini berlaku selama 24 jam di tab yang sama.</p>
        <input aria-label="Tautan salinan" readOnly value={url} onFocus={(e) => e.target.select()} />
        {['Salin tautan', 'Salin ringkasan'].map((t) => (
          <button
            key={t}
            className="btn"
            onClick={() => {
              if (!navigator.clipboard) {
                say('Pilih teks dan salin secara manual.')
                return
              }
              void navigator.clipboard
                .writeText(t === 'Salin tautan' ? url : 'Pesanan #' + id + ' · ' + currency(o!.total))
                .then(
                  () => say('Disalin.'),
                  () => say('Salin teks secara manual.'),
                )
            }}
          >
            {t}
          </button>
        ))}
        <small>Pesan WhatsApp tidak dikirim.</small>
      </>,
    )
  }
  const queue: number[] = JSON.parse(sessionStorage.getItem('review:' + a.id) ?? '[]'),
    at = queue.indexOf(id)
  const next = () => {
    if (at + 1 >= queue.length) {
      sessionStorage.removeItem('review:' + a.id)
      go('orders?tab=1')
    } else go('order/' + queue[at + 1])
  }
  const perform = (label: string, d: Data = {}) =>
    apply(
      (draft, x) => {
        change(draft, x, draft.orders.find((v) => v.id === id)!, label, d)
      },
      'Status pesanan diperbarui.',
      'order/' + id,
    )
  if (p === 'proof' && buyer && ['Menunggu pembayaran', 'Verifikasi'].includes(o.stage)) {
    return (
      <Card title={'Pesanan #' + id}>
        <Row name="Total" side={<strong>{currency(o.total)}</strong>} />
        <Form
          submit="Simpan"
          on={(d) => {
            perform('Kirim bukti', d)
          }}
        >
          <Field name="file" type="file" label="Foto bukti transfer" />
          <Field name="amount" type="number" label="Nominal transfer" value={o.total} />
        </Form>
      </Card>
    )
  }
  function panel(label: string) {
    return (
      <Form
        submit={label}
        on={(d) => {
          perform(label, d)
        }}
      >
        {label === 'Kirim bukti' && <Field label="Foto atau PDF bukti" type="file" name="file" />}
        {['Verifikasi transfer', 'Kirim bukti'].includes(label) && (
          <Field type="number" label="Nominal transfer" name="amount" value={o!.total} />
        )}
        {label === 'Verifikasi transfer' && <Field label="Referensi mutasi" name="reference" />}
        {label === 'Kirim barang' && <Field label="Nomor resi" name="tracking" />}
        {['Setujui pengalihan', 'Ajukan ongkir'].includes(label) && (
          <>
            <Field label="Ongkir baru" name="fee" type="number" value={o!.fee} />
            {o!.stage === 'Tinjau pesanan' && <Field label="Alasan koreksi" name="note" />}
          </>
        )}
        {['Selesaikan refund', 'Minta perbaikan', 'Tolak retur', 'Batalkan'].includes(label) && (
          <Field label="Catatan" name="note" />
        )}
        {label === 'Selesaikan refund' && (
          <>
            <p>Nilai refund {currency(o!.refund ?? 0n)}</p>
            <Field label="Bukti refund simulasi" type="file" name="file" optional={!o!.refund} />
          </>
        )}
        {label === 'Ajukan retur' && (
          <>
            <Field label="Produk" name="index" options={o!.lines.map((l, i) => [String(i), l.name])} />
            <Field label="Jumlah" name="qty" type="number" min={1} />
            <Field label="Alasan" name="reason" options={['Rusak', 'Salah kirim']} />
            <Field label="Bukti" type="file" name="file" />
          </>
        )}
        {label === 'Setujui retur' && (
          <>
            <p>Ongkir retur ditanggung penjual.</p>
            <Field label="Penyelesaian" name="resolution" options={['Refund', 'Penggantian']} />
          </>
        )}
        <small>
          Simulasi pesanan #{id} · {currency(o!.total)}
        </small>
      </Form>
    )
  }
  function action(label: string) {
    return (
      <button className="btn" key={label} onClick={() => show(label, panel(label))}>
        {label}
      </button>
    )
  }
  const commands: Partial<Record<Order['stage'], string[]>> = own
    ? {
        'Persetujuan cabang': ['Teruskan ke pusat'],
        'Perlu tarif': ['Ajukan ongkir'],
        'Tinjau pesanan':
          o.ship === 'Kirim' ? ['Terbitkan invoice', 'Ajukan ongkir'] : ['Terbitkan invoice'],
        Verifikasi: o.pos ? ['Verifikasi transfer'] : ['Verifikasi transfer', 'Minta perbaikan'],
        Lunas: [o.ship === 'Kirim' ? 'Kirim barang' : 'Siap diambil'],
        'Retur diajukan': ['Setujui retur', 'Tolak retur'],
        'Menunggu refund': ['Selesaikan refund'],
        Penggantian: ['Kirim pengganti'],
      }
    : buyer
      ? {
          Verifikasi: ['Kirim bukti'],
          'Menunggu pembayaran': ['Kirim bukti'],
          'Konfirmasi ongkir': ['Setujui ongkir'],
          Dikirim: ['Terima barang'],
          'Siap diambil': ['Terima barang'],
          Selesai: ['Ajukan retur'],
          'Pengganti dikirim': ['Terima pengganti'],
        }
      : { 'Persetujuan pusat': ['Setujui pengalihan'] }
  return (
    <Card
      title={(o.pos ? 'Struk ' : 'Invoice ') + '#' + id + ' · v' + o.revision}
      extra={<span className="tag">{o.stage}</span>}
    >
      {at >= 0 && (
        <div className="inline">
          <span>
            Pesanan {at + 1} dari {queue.length}
          </span>
          <button className="link" onClick={next}>
            {['Verifikasi', 'Tinjau pesanan'].includes(o.stage) ? 'Lewati' : 'Berikutnya'}
          </button>
          <button
            className="link"
            onClick={() => {
              sessionStorage.removeItem('review:' + a.id)
              go('orders?tab=1')
            }}
          >
            Akhiri tinjauan
          </button>
        </div>
      )}
      <Row name={sellerLabel(s, o)} sub={fmt(o.time) + ' · ' + o.source} side={o.method} />
      {o.lines.map((l) => (
        <Row
          name={l.name}
          key={l.product}
          sub={l.qty + ' × ' + currency(l.price)}
          side={currency(l.price * BigInt(l.qty))}
        />
      ))}
      <Row name="Subtotal" side={currency(subtotal(o.lines))} />
      <Row name="Potongan" side={currency(o.discount + o.credit)} />
      {!o.pos && <Row name={o.ship} sub={buyer || own ? o.address : ''} side={currency(o.fee)} />}
      <Row name="Total" side={<b>{currency(o.total)}</b>} />
      {o.method === 'Tunai' && <Row name="Kembalian" side={currency((o.cash ?? 0n) - o.total)} />}
      {(buyer || own) &&
        o.method === 'Transfer' &&
        o.stage !== 'Perlu tarif' &&
        o.stage !== 'Tinjau pesanan' &&
        !o.stage.startsWith('Persetujuan') &&
        o.stage !== 'Konfirmasi ongkir' && <Row name="Rekening tujuan" side={o.bank} />}
      {o.tracking && <Row name="Resi" side={o.tracking} />}
      {(buyer || own) && o.proof && (
        <Row
          name="Bukti pembayaran"
          side={currency(o.amount ?? 0n)}
          on={() => show('Bukti pembayaran', <FilePreview src={o.proof} />)}
        />
      )}
      {(buyer || own) && o.requested && (
        <Row
          name={o.requested.reason}
          side={o.requested.qty + ' pcs'}
          on={() => show('Bukti retur', <FilePreview src={o.requested?.proof} />)}
        />
      )}
      {o.stage === 'Menunggu refund' && <Row name="Refund tertunda" side={currency(o.refund ?? 0n)} />}
      {(buyer || own) &&
        o.refunds?.map((r) => (
          <Row
            key={r.reference}
            name="Refund selesai"
            sub={fmt(r.at) + ' · ' + r.reference}
            side={currency(r.amount)}
            on={r.proof ? () => show('Bukti refund', <FilePreview src={r.proof} />) : undefined}
          />
        ))}
      <div className="inline">
        {commands[o.stage]?.map(action)}
        {(own || buyer || o.stage === 'Persetujuan pusat') &&
          [
            'Perlu tarif',
            'Tinjau pesanan',
            'Menunggu pembayaran',
            'Verifikasi',
            'Lunas',
            'Persetujuan cabang',
            'Persetujuan pusat',
            'Konfirmasi ongkir',
          ].includes(o.stage) &&
          action('Batalkan')}
        {(buyer || own) &&
          (!o.pos || o.received) &&
          ![
            'Perlu tarif',
            'Persetujuan pusat',
            'Persetujuan cabang',
            'Konfirmasi ongkir',
            'Tinjau pesanan',
          ].includes(o.stage) && (
            <>
              <InvoiceActions key={o.id + o.stage + o.revision} order={o} />
              <Print />
              {o.pos && <Print thermal />}
              <button className="btn" onClick={share}>
                Bagikan
              </button>
            </>
          )}
      </div>

      <details>
        <summary>Riwayat pesanan</summary>
        {o.notes.map((x, i) => (
          <p key={i}>{x}</p>
        ))}
      </details>
    </Card>
  )
}
export function Shop() {
  const { p, a, tab, go } = useScreen()
  if (p === 'new' || (!a.role && p === 'orders' && tab === 0)) {
    if (!permittedPage(a, 'new'))
      return <Empty>Akses ditolak. Pilih menu yang tersedia untuk akun ini.</Empty>
    return (
      <>
        <Tabs items={tabs.orders!} index={0} on={(i) => go(i ? 'orders?tab=' + i : 'new')} />
        <Catalog />
      </>
    )
  }
  if (['catalog', 'products', 'pos', 'detail'].includes(p)) return <Catalog />
  if (p === 'basket') return <Basket pos={!a.role} />
  if (['checkout', 'sale'].includes(p)) return <Checkout />
  if (['orders', 'history', 'incoming'].includes(p))
    return (
      <>
        {p === 'orders' && !a.role && (
          <Tabs items={tabs.orders!} index={tab} on={(i) => go(i ? 'orders?tab=' + i : 'new')} />
        )}
        <Orders />
      </>
    )
  return <OrderPage />
}
