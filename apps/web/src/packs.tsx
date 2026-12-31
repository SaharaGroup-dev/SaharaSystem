import { available, canRead, currency, ensure, fmt, integer, notify, offerPack, price, recipients } from './domain'
import { Notice } from './readiness'
import { Card, Empty, Filter, Form, Link, Quantity, Row, useFilter, useScreen } from './ui'
import './catalog.css'

export function Packs() {
  const { p } = useScreen()
  if (p === 'pack') return <Compose />
  if (p === 'packdetail') return <Detail />
  return <List />
}
type Draft = { to: number[]; items: Record<number, number> }
function Compose() {
  const { a, s, p, go, apply } = useScreen()
  const targets = recipients(s, a)
  const [raw, write] = useFilter('susun', '{"to":[],"items":{}}'),
    [title, name] = useFilter('nama'),
    [q, set] = useFilter('q')
  const draft: Draft = JSON.parse(raw)
  const update = (x: Partial<Draft>) => write(JSON.stringify({ ...draft, ...x }))
  const to = targets.filter((x) => draft.to.includes(x.id)),
    goods = s.goods.filter((g) => g.active),
    items = goods.filter((g) => draft.items[g.id]),
    review = new URLSearchParams(location.search).get('step') === 'tinjau' && !!to.length && !!items.length
  const units = items.reduce((n, g) => n + draft.items[g.id]!, 0)
  const totalFor = (role: (typeof a)['role']) =>
    items.reduce((n, g) => n + price(g, role) * BigInt(draft.items[g.id]!), 0n)
  if (!targets.length)
    return (
      <Card title="Susun paket">
        <Empty>
          {a.role
            ? 'Paket hanya untuk Agen cabang Anda yang bergabung kurang dari tujuh hari dan belum pernah berbelanja. Saat ini belum ada.'
            : 'Paket hanya untuk Agen Independen yang bergabung kurang dari tujuh hari dan belum pernah berbelanja. Saat ini belum ada.'}
        </Empty>
        <Link primary to="newInvite">
          Ajukan calon
        </Link>
      </Card>
    )
  if (review)
    return (
      <section className="card pack-form">
        <Form
          submit={'Kirim ke ' + to.length + ' penerima'}
          footer={<small>Berlaku tujuh hari</small>}
          on={(d) => {
            apply(
              (draftState, x) =>
                offerPack(
                  draftState,
                  x,
                  d.title!,
                  to.map((t) => t.id),
                  items.map((g) => [g.id, draft.items[g.id]!]),
                ),
              'Paket dikirim.',
              undefined,
              { raise: true },
            )
            write('{"to":[],"items":{}}')
            name('')
            go('packs')
          }}
        >
          <label>
            Nama paket
            <input
              name="title"
              required
              value={title}
              placeholder="Contoh, Paket mulai jualan"
              onChange={(e) => name(e.target.value)}
            />
          </label>
          {to.map((x) => (
            <section className="pack-to" key={x.id}>
              <Row avatar={x.name} name={x.name} side={<strong>{currency(totalFor(x.role))}</strong>} />
              {items.map((g) => (
                <Row
                  key={g.id}
                  img={g.photo}
                  name={g.name}
                  sub={draft.items[g.id] + ' × ' + currency(price(g, x.role))}
                  side={currency(price(g, x.role) * BigInt(draft.items[g.id]!))}
                />
              ))}
            </section>
          ))}
          <button type="button" className="link" onClick={() => go(p)}>
            Ubah isi paket
          </button>
        </Form>
      </section>
    )
  return (
    <section className="card pack-form">
      <h2>Penerima</h2>
      <div className="pack-people">
        {targets.map((x) => {
          const on = draft.to.includes(x.id)
          return (
            <button
              key={x.id}
              type="button"
              className="btn"
              aria-pressed={on}
              onClick={() => update({ to: on ? draft.to.filter((id) => id !== x.id) : [...draft.to, x.id] })}
            >
              {x.name}
            </button>
          )
        })}
      </div>
      <h2>Isi paket</h2>
      <Filter value={q} on={set} placeholder="Cari produk" />
      <div className="pack-goods">
        {goods
          .filter((g) => g.name.toLowerCase().includes(q.toLowerCase()))
          .map((g) => {
            const free = available(s, a.id, g.id),
              n = draft.items[g.id] ?? 0
            return (
              <div key={g.id} className="pack-item" data-on={n > 0 || undefined}>
                <img src={g.photo} alt="" />
                <span>
                  <strong>{g.name}</strong>
                  <small>
                    {currency(price(g, targets[0]!.role))} · {free} tersedia
                  </small>
                </span>
                <Quantity
                  name={g.name}
                  value={n}
                  max={free}
                  label={'Tambah ' + g.name}
                  disabled={free < 1}
                  on={(v) => update({ items: { ...draft.items, [g.id]: v } })}
                >
                  {free < 1 ? 'Habis' : 'Tambah'}
                </Quantity>
              </div>
            )
          })}
      </div>
      <div className="form-bar">
        <div className="checkout-total">
          <span>
            {to.length} penerima, {units} barang
          </span>
          <strong>{currency(totalFor(targets[0]!.role))}</strong>
        </div>
        <button className="primary" disabled={!to.length || !units} onClick={() => go(p + '?step=tinjau')}>
          {!to.length ? 'Pilih penerima' : !units ? 'Pilih isi paket' : 'Tinjau penawaran'}
        </button>
      </div>
    </section>
  )
}
function Detail() {
  const { a, s, id, apply } = useScreen()
  const item = s.packs.find((x) => x.id === id && (x.to === a.id || x.by === a.id))
  if (!item) return <Empty kind="denied">Penawaran ini tidak tersedia untuk akun Anda.</Empty>
  const open = item.to === a.id && item.status === 'Baru' && item.expires > Date.now()
  const lines = Object.entries(item.cart)
  const total = lines.reduce((n, [, c]) => n + c.price * BigInt(c.qty), 0n)
  const normal = lines.reduce((n, [i, c]) => n + s.goods[+i]!.prices[0]! * BigInt(c.qty), 0n)
  function answer(t: 'Terima' | 'Tolak') {
    apply(
      (d, x) => {
        const pack = d.packs.find((v) => v.id === id)!
        ensure(
          pack.to === x.id &&
            recipients(d, d.accounts[pack.by]!).includes(x) &&
            pack.status === 'Baru' &&
            pack.expires > Date.now(),
          'Penawaran sudah berakhir.',
        )
        pack.status = t
        if (t === 'Terima')
          for (const [product, line] of Object.entries(pack.cart)) {
            const old = x.cart[+product]
            x.cart[+product] = {
              qty: integer((old?.qty ?? 0) + line.qty),
              price: line.price,
              packs: [...(old?.packs ?? []), pack.id],
            }
          }
        notify(d, [pack.by], pack.title, t, pack.by === 0 ? 'members' : 'packs')
      },
      t === 'Terima' ? 'Isi paket masuk ke keranjang.' : 'Penawaran ditolak.',
      t === 'Terima' ? 'basket' : 'packs',
    )
  }
  return (
    <section className="card pack-form">
      <h2>{item.title}</h2>
      <small>
        {item.to === a.id
          ? 'Dari ' + s.accounts[item.by]!.name
          : 'Untuk ' + s.accounts[item.to]!.name + '. ' + status(item)}
        . Berlaku sampai {fmt(item.expires)}
      </small>
      {lines.map(([i, c]) => (
        <Row
          key={i}
          img={s.goods[+i]!.photo}
          name={s.goods[+i]!.name}
          sub={c.qty + ' × ' + currency(c.price)}
          side={currency(c.price * BigInt(c.qty))}
        />
      ))}
      <Row name="Total" sub={normal > total ? 'Harga standar ' + currency(normal) : ''} side={<strong>{currency(total)}</strong>} />
      {open && (
        <>
          <div className="order-actions has-main">
            <button className="primary" onClick={() => answer('Terima')}>
              Terima
            </button>
            <button className="link danger" onClick={() => answer('Tolak')}>
              Tolak
            </button>
          </div>
        </>
      )}
      {!open && item.to === a.id && item.status === 'Baru' && <Notice>Penawaran ini sudah berakhir.</Notice>}
    </section>
  )
}
const status = (x: { status: string; expires: number; viewed?: unknown }) =>
  x.status !== 'Baru' ? x.status : x.expires < Date.now() ? 'Berakhir' : x.viewed ? 'Dilihat' : 'Baru'
function List() {
  const { a, s } = useScreen()
  const mine = s.packs.filter((x) => x.to === a.id || x.by === a.id)
  return (
    <Card
      title="Penawaran paket"
      extra={
        a.role <= 1 && (
          <Link primary to="pack">
            Susun paket
          </Link>
        )
      }
    >
      {mine.map((x) => (
        <Row
          key={x.id}
          img={s.goods[+Object.keys(x.cart)[0]!]?.photo}
          name={x.title}
          sub={
            (x.by === a.id ? 'Untuk ' + s.accounts[x.to]!.name + ' · ' : '') + 'sampai ' + fmt(x.expires)
          }
          side={
            x.order ? '#' + x.order : <span className={'tag' + (status(x) === 'Baru' ? ' warn' : '')}>{status(x)}</span>
          }
          to={
            x.order && s.orders.some((o) => o.id === x.order && canRead(a, o))
              ? 'order/' + x.order
              : 'packdetail/' + x.id
          }
        />
      ))}
      {!mine.length && (
        <Empty>
          {a.role <= 1 ? 'Belum ada paket yang dikirim.' : 'Belum ada penawaran untuk Anda.'}
        </Empty>
      )}
    </Card>
  )
}
