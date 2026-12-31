import { SwitchView } from './admin'
import { available, currency, fmt, integer, key, price, reserved, rupiah, stock } from './domain'
import { isLow, issueStock, origins, reasons, receiveStock, releaseQuarantine, saveCount, toLimit, type Counted } from './stock'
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
  useFilter,
  useScreen,
} from './ui'
import './catalog.css'

export function Inventory() {
  const { a, p, tab } = useScreen()
  if (p === 'stock') return <StockPage />
  if (p === 'count' || tab === 2) return <CountSession />
  if (p === 'moves' || tab === 1) return <Movements />
  if (!a.role && tab === 3) return <Quarantined />
  if (tab === 4 || tab === 5) return <PickProduct kind={tab === 4 ? 'Masuk' : 'Keluar'} />
  return <StockList />
}
/** Barang masuk dan keluar di luar dokumen pesanan. */
function MoveSheet({ item, kind }: { item: number; kind: 'Masuk' | 'Keluar' }) {
  const { s, a, apply } = useScreen()
  const g = s.goods[item]!,
    cost = s.costs[key(a.id, item)] ?? 0n
  return (
    <Form
      submit={kind === 'Masuk' ? 'Tambah ke stok' : 'Keluarkan dari stok'}
      on={(d) => {
        apply(
          (draft, x) => {
            const qty = integer(d.qty)
            if (kind === 'Masuk')
              receiveStock(draft, x, item, { origin: d.origin!, qty, cost: rupiah(d.cost), note: d.note! })
            else issueStock(draft, x, item, { reason: d.reason!, qty, note: d.note! })
          },
          kind === 'Masuk' ? 'Stok bertambah.' : 'Stok berkurang.',
          undefined,
          { raise: true },
        )
      }}
    >
      <Row
        img={g.photo}
        name={g.name}
        sub={stock(s, a.id, item) + ' ' + g.unit + ' tercatat'}
        side={available(s, a.id, item) + ' tersedia'}
      />
      {kind === 'Masuk' ? (
        <Field
          name="origin"
          label="Asal barang"
          options={origins}
          hint="Barang dari pesanan dicatat lewat tombol terima pada pesanannya."
        />
      ) : (
        <Field name="reason" label="Sebab keluar" options={reasons} />
      )}
      <Field name="qty" type="number" label="Jumlah" min={1} />
      {kind === 'Masuk' && (
        <Field
          name="cost"
          type="money"
          min={1}
          label={'Biaya per ' + g.unit}
          value={cost || undefined}
        />
      )}
      <Field name="note" label="Alasan" placeholder="Minimal 5 karakter" />
    </Form>
  )
}
function PickProduct({ kind }: { kind: 'Masuk' | 'Keluar' }) {
  const { s, a, show } = useScreen(),
    [q, set] = useFilter('q')
  const goods = s.goods.filter((g) => (g.name + ' ' + g.sku).toLowerCase().includes(q.toLowerCase()))
  return (
    <Card title={kind === 'Masuk' ? 'Barang masuk' : 'Barang keluar'}>
      <Filter value={q} on={set} placeholder="Cari nama atau SKU" />
      {goods.map((g) => (
        <Row
          key={g.id}
          img={g.photo}
          name={g.name}
          sub={g.sku}
          side={available(s, a.id, g.id) + ' tersedia'}
          on={() =>
            show(kind === 'Masuk' ? 'Barang masuk' : 'Barang keluar', <MoveSheet item={g.id} kind={kind} />)
          }
        />
      ))}
      {!goods.length && <Empty kind="search">Produk tidak ditemukan.</Empty>}
    </Card>
  )
}
function StockList() {
  const { s, a, go, compact } = useScreen()
  const asked = new URLSearchParams(location.search).get('sku') ?? ''
  const [q, set] = useFilter('q' + asked, asked),
    [level, pick] = useFilter('stock-level', 'Semua'),
    [view, change] = useFilter('view', 'list')
  const levels = {
    Semua: s.goods,
    Menipis: s.goods.filter((g) => isLow(s, a.id, g) && available(s, a.id, g.id) > 0),
    Habis: s.goods.filter((g) => available(s, a.id, g.id) <= 0),
  }
  const goods = (levels[level as keyof typeof levels] ?? s.goods).filter((g) =>
    (g.name + ' ' + g.sku).toLowerCase().includes(q.toLowerCase()),
  )
  const tools = (
    <>
      <Filter value={q} on={set} placeholder="Cari SKU" />
      <SwitchView label="persediaan" view={view} change={change} />
    </>
  )
  return (
    <>
      {/* Di HP opname dan mutasi sudah ada di halaman Inventori sebelum daftar ini. */}
      {compact && <div className="head-row">{tools}</div>}
      {a.role > 0 && !compact && (
        <div className="inline">
          <Link primary to="count">
            Stok opname
          </Link>
          <Link to="moves">Mutasi stok</Link>
        </div>
      )}
      <Chips
        label="Keadaan stok"
        items={Object.entries(levels).map(([name, list]) => ({ name, count: name === 'Semua' ? 0 : list.length }))}
        value={level}
        on={pick}
      />
      <Card
        title={goods.length + ' produk'}
        extra={
          <Download
            name="Inventori"
            rows={goods.map((g) => [
              g.sku,
              g.name,
              stock(s, a.id, g.id),
              reserved(s, a.id, g.id),
              available(s, a.id, g.id),
            ])}
          />
        }
      >
        {!compact && <div className="d20-inventory-tools">{tools}</div>}
        <div className={'d20-stock ' + (view === 'grid' ? 'grid-view' : 'list-view')}>
          {goods.map((g) => {
            const v = available(s, a.id, g.id)
            return (
              <button className="stock-item" key={g.id} onClick={() => go('stock/' + g.id)}>
                <img alt="" src={g.photo} />
                <span>
                  <small>{g.sku}</small>
                  <strong>{g.name}</strong>
                </span>
                <span className={v < g.limit ? 'warn tag' : 'tag'}>
                  {v} tersedia{v <= 0 ? ' · Habis' : v < g.limit ? ' · Menipis' : ''}
                </span>
                <span className="stock-balance">
                  <small>
                    Fisik <b>{stock(s, a.id, g.id)}</b>
                  </small>
                  <small>
                    Tertahan <b>{reserved(s, a.id, g.id)}</b>
                  </small>
                  <small>
                    Karantina <b>{s.bad[key(a.id, g.id)] ?? 0}</b>
                  </small>
                </span>
              </button>
            )
          })}
        </div>
        {!goods.length && (
          <Empty kind={q ? 'search' : 'none'}>{q ? 'Produk tidak ditemukan.' : 'Tidak ada produk pada kelompok ini.'}</Empty>
        )}
      </Card>
    </>
  )
}
function StockPage() {
  const { s, a, id, show, apply } = useScreen()
  const g = s.goods[id]
  if (!g) return <Empty kind="search">Produk tidak ditemukan.</Empty>
  const free = available(s, a.id, id),
    bad = s.bad[key(a.id, id)] ?? 0,
    cost = s.costs[key(a.id, id)] ?? 0n,
    low = isLow(s, a.id, g),
    want = toLimit(s, a.id, g)
  const moves = s.moves.filter((m) => m.owner === a.id && m.product === id)
  function restock() {
    apply(
      (draft, x) => {
        x.cart[id] = {
          ...x.cart[id],
          qty: Math.max(x.cart[id]?.qty ?? 0, want),
          price: price(draft.goods[id]!, x.role),
        }
      },
      'Masuk keranjang.',
      'basket',
    )
  }
  return (
    <>
      <section className="card stock-page">
        <div className="stock-top">
          <img src={g.photo} alt="" />
          <span>
            <small>{g.sku}</small>
            <h2>{g.name}</h2>
            <span className={low ? 'warn tag' : 'tag'}>
              {free <= 0 ? 'Habis' : low ? 'Menipis' : 'Cukup'}
            </span>
          </span>
        </div>
        <dl className="stock-figures">
          <div>
            <dt>Tersedia</dt>
            <dd>{free}</dd>
          </div>
          <div>
            <dt>Fisik</dt>
            <dd>{stock(s, a.id, id)}</dd>
          </div>
          <div>
            <dt>Dipesan</dt>
            <dd>{reserved(s, a.id, id)}</dd>
          </div>
          <div>
            <dt>Karantina</dt>
            <dd>{bad}</dd>
          </div>
        </dl>
        <Row name={'Biaya rata-rata per ' + g.unit} side={cost ? currency(cost) : 'Belum ada'} />
        <Row name="Batas menipis" side={g.limit + ' ' + g.unit} />
        <div className="order-actions">
          {low &&
            (a.role ? (
              <button className="primary" onClick={restock}>
                Belanja {want} {g.unit}
              </button>
            ) : (
              <Link primary to="suppliers?tab=2">
                Buat Pesanan Pembelian
              </Link>
            ))}
          <button className="btn" onClick={() => show('Barang masuk', <MoveSheet item={id} kind="Masuk" />)}>
            Barang masuk
          </button>
          <button className="btn" onClick={() => show('Barang keluar', <MoveSheet item={id} kind="Keluar" />)}>
            Barang keluar
          </button>
          {bad > 0 && (
            <button className="btn" onClick={() => show(g.name, <Decide item={id} />)}>
              Periksa karantina
            </button>
          )}
        </div>
      </section>
      <Card title="Mutasi">
        {moves.slice(0, 30).map((m, i) => (
          <Row key={i} name={m.reason} sub={fmt(m.time)} side={<Change qty={m.qty} />} />
        ))}
        {!moves.length && <Empty>Belum ada mutasi untuk produk ini.</Empty>}
      </Card>
    </>
  )
}
const Change = ({ qty }: { qty: number }) => (
  <strong className={qty > 0 ? 'gain' : undefined}>{(qty > 0 ? '+' : '') + qty}</strong>
)
function Movements() {
  const { s, a } = useScreen(),
    [q, set] = useFilter('q'),
    [side, pick] = useFilter('side', 'Semua'),
    [size, grow] = useFilter('size', '30')
  const moves = s.moves.filter(
    (m) =>
      m.owner === a.id &&
      (side === 'Semua' || (side === 'Masuk' ? m.qty > 0 : m.qty < 0)) &&
      (s.goods[m.product]!.name + ' ' + m.reason).toLowerCase().includes(q.toLowerCase()),
  )
  return (
    <>
      <div className="inline">
        <Link primary to="inventory?tab=4">
          Catat masuk
        </Link>
        <Link to="inventory?tab=5">Catat keluar</Link>
      </div>
      <Card title="Riwayat mutasi">
        <Filter value={q} on={set} placeholder="Cari produk atau alasan" />
        <div className="pos-categories" role="group" aria-label="Arah mutasi">
          {['Semua', 'Masuk', 'Keluar'].map((x) => (
            <button key={x} className="btn" aria-pressed={side === x} onClick={() => pick(x)}>
              {x}
            </button>
          ))}
        </div>
        {moves.slice(0, +size).map((m, i) => (
          <Row
            key={i}
            img={s.goods[m.product]!.photo}
            name={s.goods[m.product]!.name}
            sub={fmt(m.time) + ' · ' + m.reason}
            side={<Change qty={m.qty} />}
            to={'stock/' + m.product}
          />
        ))}
        {moves.length > +size && (
          <button className="btn" onClick={() => grow(String(+size + 30))}>
            Tampilkan lagi
          </button>
        )}
        {!moves.length && <Empty kind="search">Belum ada mutasi yang cocok.</Empty>}
      </Card>
    </>
  )
}
function Decide({ item }: { item: number }) {
  const { s, a, apply } = useScreen()
  const g = s.goods[item]!,
    n = s.bad[key(a.id, item)] ?? 0
  return (
    <Form
      submit="Catat keputusan"
      on={(d) => {
        apply(
          (draft, x) => {
            releaseQuarantine(draft, x, item, {
              qty: integer(d.qty),
              sellable: d.action === 'Layak jual',
              note: d.note ?? '',
            })
          },
          'Keputusan dicatat.',
          undefined,
          { raise: true },
        )
      }}
    >
      <Row img={g.photo} name={g.name} side={n + ' unit di karantina'} />
      <Field label="Keputusan" name="action" options={['Layak jual', 'Rusak permanen']} />
      <Field name="qty" type="number" label="Jumlah" min={1} value={n} />
      <Field name="note" label="Alasan" />
    </Form>
  )
}
function Quarantined() {
  const { s, a, show } = useScreen(),
    [q, set] = useFilter('q')
  const bad = s.goods.filter(
    (g) => s.bad[key(a.id, g.id)] && (g.name + ' ' + g.sku).toLowerCase().includes(q.toLowerCase()),
  )
  return (
    <Card title="Karantina dan rusak" extra={<Filter value={q} on={set} placeholder="Cari nama atau SKU" />}>
      {bad.map((g) => (
        <Row
          key={g.id}
          name={g.name}
          sub={g.sku}
          img={g.photo}
          side={s.bad[key(a.id, g.id)] + ' unit'}
          on={() => show(g.name, <Decide item={g.id} />)}
        />
      ))}
      {!bad.length && <Empty>Tidak ada barang di karantina.</Empty>}
    </Card>
  )
}
type Sheet = Record<number, Counted>
/** Hitung semua barang dalam satu sesi. Hitungan disimpan di tab sampai selesai. */
function CountSession() {
  const { s, a, p, apply, go } = useScreen()
  const [raw, write] = useFilter('hitung', '{}', 'opname'),
    [q, set] = useFilter('q', '', 'opname')
  const sheet: Sheet = JSON.parse(raw)
  const params = new URLSearchParams(location.search),
    review = params.get('step') === 'tinjau'
  const base = p + (params.has('tab') ? '?tab=' + params.get('tab') : '')
  const goods = s.goods.filter((g) => (g.name + ' ' + g.sku).toLowerCase().includes(q.toLowerCase()))
  const lines = Object.values(sheet),
    wrong = lines.filter((l) => l.actual !== l.expected),
    left = s.goods.length - lines.length
  function record(product: number, value?: number) {
    const next = { ...sheet }
    if (value === undefined) delete next[product]
    // Stok tercatat dikunci saat barang dihitung, jadi penjualan sesudahnya terdeteksi.
    else next[product] = { product, expected: stock(s, a.id, product), actual: value }
    write(JSON.stringify(next))
  }
  function sale(product: number, on: boolean) {
    write(JSON.stringify({ ...sheet, [product]: { ...sheet[product], sale: on } }))
  }
  if (review && lines.length)
    return (
      <section className="card count">
        <h2>{wrong.length ? wrong.length + ' barang berbeda' : 'Semua hitungan sesuai'}</h2>
        <Form
          submit="Simpan hasil hitung"
          footer={left > 0 && <small>{left} barang belum dihitung dan tidak diubah.</small>}
          on={(d) => {
            let sold = 0
            apply(
              (draft, x) => {
                sold = saveCount(draft, x, lines, d.note ?? '').sold
              },
              'Hasil hitung disimpan.',
              undefined,
              { raise: true },
            )
            write('{}')
            go(sold ? 'pos' : 'inventory?tab=0')
          }}
        >
          {wrong.map((l) => {
            const g = s.goods[l.product]!,
              gap = l.actual - l.expected
            return (
              <div className="count-gap" key={l.product}>
                <Row
                  img={g.photo}
                  name={g.name}
                  sub={'Tercatat ' + l.expected + ', dihitung ' + l.actual}
                  side={<Change qty={gap} />}
                />
                {gap < 0 && (
                  <fieldset className="segment">
                    <legend className="hush">Penyelesaian {g.name}</legend>
                    {[
                      ['Koreksi stok', false],
                      ['Catat di POS', true],
                    ].map(([name, on]) => (
                      <button
                        key={String(name)}
                        type="button"
                        aria-pressed={!!l.sale === on}
                        onClick={() => sale(l.product, !!on)}
                      >
                        {name}
                      </button>
                    ))}
                  </fieldset>
                )}
              </div>
            )
          })}
          {wrong.some((l) => !l.sale) && (
            <Field name="note" label="Alasan koreksi" placeholder="Minimal 5 karakter" />
          )}
          <button type="button" className="link" onClick={() => go(base)}>
            Kembali menghitung
          </button>
        </Form>
      </section>
    )
  return (
    <section className="card count">
      <Filter value={q} on={set} placeholder="Cari nama atau SKU" />
      {goods.map((g) => {
        const line = sheet[g.id],
          now = stock(s, a.id, g.id)
        return (
          <div className="count-line" key={g.id}>
            <img className="thumb" alt="" src={g.photo} />
            <span>
              <strong>{g.name}</strong>
              <small>Tercatat {now}</small>
            </span>
            <button
              type="button"
              className="btn"
              aria-label={g.name + ' sesuai'}
              aria-pressed={line?.actual === now}
              onClick={() => record(g.id, line?.actual === now ? undefined : now)}
            >
              <Icon name="Check" />
              Sesuai
            </button>
            <input
              inputMode="numeric"
              autoComplete="off"
              aria-label={'Jumlah fisik ' + g.name}
              placeholder="Jumlah"
              value={line?.actual ?? ''}
              onFocus={(e) => e.target.select()}
              onChange={(e) => {
                const n = e.target.value.replace(/\D/g, '').slice(0, 8)
                record(g.id, n === '' ? undefined : Number(n))
              }}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return
                const all = [...document.querySelectorAll<HTMLInputElement>('.count-line input')]
                all[all.indexOf(e.currentTarget) + 1]?.focus()
              }}
            />
          </div>
        )
      })}
      {!goods.length && <Empty kind="search">Produk tidak ditemukan.</Empty>}
      <div className="form-bar">
        <div className="checkout-total">
          <span>
            {lines.length} dari {s.goods.length} dihitung
          </span>
          <strong>{wrong.length} selisih</strong>
        </div>
        <button
          className="primary"
          disabled={!lines.length}
          onClick={() => go(base + (base.includes('?') ? '&' : '?') + 'step=tinjau')}
        >
          Tinjau hasil hitung
        </button>
      </div>
    </section>
  )
}
