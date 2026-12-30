import { financials, sale } from './finance'
import { Trends } from './directory'
import { Latest } from './home'
import { useState } from 'react'
import {
  addSupplier,
  normalizedPhone,
  countToSale,
  allocate,
  available,
  closePO,
  currency,
  day,
  ensure,
  fmt,
  integer,
  key,
  move,
  notify,
  personas,
  poDue,
  potentialEntries,
  revisePO,
  settlePO,
  receivePO,
  reserved,
  rupiah,
  stock,
  voucherBalance,
  type Role,
  type PO,
} from './domain'
import {
  Card,
  Download,
  Empty,
  Field,
  Filter,
  Form,
  Link,
  Print,
  Row,
  Tabs,
  useFilter,
  useScreen,
  type Data,
} from './ui'
import { tabs } from './navigation'
import { tiers } from './fixtures'

function Inventory() {
  const { s, a, p, tab, show, apply, go } = useScreen(),
    [q, set] = useFilter('q')
  const admin = a.role === 0
  const goods = s.goods.filter((g) => (g.name + ' ' + g.sku).toLowerCase().includes(q.toLowerCase()))
  const counting = p === 'count' || tab === 2
  function adjust(i: number) {
    const g = s.goods[i]!,
      expected = stock(s, a.id, i)
    show(
      counting ? 'Stok opname' : g.name,
      <Form
        submit="Simpan mutasi"
        on={(d) => {
          apply(
            (draft, x) => {
              ensure(stock(draft, x.id, i) === expected, 'Stok berubah. Muat ulang sebelum opname.')
              const n = integer(d.qty, counting ? 0 : 1),
                delta = counting ? n - expected : d.kind === 'Pengeluaran' ? -n : n
              if (counting && d.resolve === 'POS WhatsApp') {
                countToSale(draft, x, i, expected, n)
                return
              }
              ensure(delta + available(draft, x.id, i) >= 0, 'Stok sedang direservasi.')
              if (counting) x.opname = Date.now()
              move(draft, x.id, i, delta, (counting ? 'Opname' : d.kind) + ' · ' + d.note)
            },
            d.resolve === 'POS WhatsApp'
              ? 'Selisih masuk ke POS. Stok berubah setelah pembayaran.'
              : 'Mutasi dicatat.',
            d.resolve === 'POS WhatsApp' ? 'sale?source=wa' : undefined,
          )
        }}
      >
        <Row name={g.name} side={expected + ' ' + g.unit} />
        {!counting && (
          <Field
            label="Jenis"
            name="kind"
            options={['Penerimaan', 'Pengeluaran']}
            value={tab === 5 ? 'Pengeluaran' : 'Penerimaan'}
          />
        )}
        <Field
          type="number"
          name="qty"
          label={counting ? 'Jumlah fisik' : 'Jumlah'}
          value={counting ? expected : 1}
        />
        <Field name="note" label="Alasan mutasi" />
        {counting && (
          <>
            <Field label="Penyelesaian" name="resolve" options={['Koreksi stok', 'POS WhatsApp']} />
            <small>Untuk penjualan yang belum dicatat, pilih POS WhatsApp. Jangan kurangi stok lagi.</small>
          </>
        )}
      </Form>,
    )
  }
  const moves = s.moves.filter((x) => x.owner === a.id)
  const strip =
    admin && p === 'inventory' ? (
      <Tabs items={tabs.inventory!} index={tab} on={(n) => go('inventory?tab=' + n)} />
    ) : null
  if (admin && p === 'inventory' && tab === 2)
    return (
      <>
        {strip}
        <Card title="Stok opname">
          <Form
            submit="Simpan hasil hitung"
            on={(d) => {
              const i = integer(d.product, 0),
                expected = stock(s, a.id, i),
                n = integer(d.qty, 0)
              apply(
                (draft, x) => {
                  ensure(stock(draft, x.id, i) === expected, 'Stok berubah. Ulangi hitungan.')
                  if (d.resolve === 'POS WhatsApp') {
                    countToSale(draft, x, i, expected, n)
                    return
                  }
                  ensure(n >= reserved(draft, x.id, i), 'Stok sedang direservasi.')
                  if (n !== expected) move(draft, x.id, i, n - expected, 'Opname · ' + (d.note ?? ''))
                  x.opname = Date.now()
                },
                d.resolve === 'POS WhatsApp' ? 'Selisih siap dibayar.' : 'Opname disimpan.',
                d.resolve === 'POS WhatsApp' ? 'sale?source=wa' : 'inventory',
              )
            }}
          >
            <Field name="product" label="Produk" options={s.goods.map((g) => [String(g.id), g.name])} />
            <Field name="qty" type="number" label="Jumlah fisik" min={0} />
            <Field name="note" label="Catatan" optional />
            <Field name="resolve" label="Penyelesaian" options={['Koreksi stok', 'POS WhatsApp']} />
          </Form>
        </Card>
      </>
    )
  if (admin && p === 'inventory' && tab === 3) {
    const bad = goods.filter((g) => s.bad[key(a.id, g.id)])
    return (
      <>
        {strip}
        <Card
          title="Karantina dan rusak"
          extra={<Filter value={q} on={set} placeholder="Cari nama atau SKU" />}
        >
          {bad.map((g) => (
            <Row
              key={g.id}
              name={g.name}
              sub={g.sku}
              img={g.photo}
              side={s.bad[key(a.id, g.id)] + ' unit'}
              on={() =>
                show(
                  g.name,
                  <Form
                    submit="Catat keputusan"
                    on={(d) => {
                      apply((draft, x) => {
                        const n = integer(d.qty),
                          k = key(x.id, g.id)
                        ensure(n <= (draft.bad[k] ?? 0), 'Jumlah karantina tidak mencukupi.')
                        draft.bad[k]! -= n
                        if (d.action === 'Layak jual')
                          move(draft, x.id, g.id, n, 'Keluar karantina · ' + d.note)
                        draft.audit.unshift(g.name + ' · ' + d.action + ' · ' + n + ' · ' + d.note)
                      })
                    }}
                  >
                    <Field label="Keputusan" name="action" options={['Layak jual', 'Rusak permanen']} />
                    <Field name="qty" type="number" label="Jumlah" min={1} />
                    <Field name="note" label="Alasan" />
                  </Form>,
                )
              }
            />
          ))}
          {!bad.length && <Empty>Tidak ada barang yang cocok</Empty>}
        </Card>
      </>
    )
  }
  if (admin && p === 'inventory' && (tab === 4 || tab === 5))
    return (
      <>
        {strip}
        <Card
          title={tabs.inventory![tab]}
          extra={
            <button
              className="btn"
              onClick={() =>
                show(
                  'Pilih produk',
                  <>
                    {goods.map((g) => (
                      <Row key={g.id} name={g.name} sub={g.sku} on={() => adjust(g.id)} />
                    ))}
                  </>,
                )
              }
            >
              Catat mutasi
            </button>
          }
        >
          {goods.map((g) => (
            <Row
              key={g.id}
              img={g.photo}
              name={g.name}
              sub={g.sku}
              side={available(s, a.id, g.id) + ' tersedia'}
              on={() => adjust(g.id)}
            />
          ))}
        </Card>
      </>
    )
  return (
    <>
      {strip}
      {!strip && (
        <div className="inline">
          <Link to="moves">Mutasi stok</Link>
          <Link to="count">Stok opname</Link>
          <Link to="pos">Buka POS</Link>
        </div>
      )}
      {p === 'moves' || tab === 1 ? (
        <Card title="Mutasi stok">
          {moves.map((x, i) => (
            <Row
              key={i}
              name={s.goods[x.product]!.name}
              sub={fmt(x.time) + ' · ' + x.reason}
              side={x.qty}
            />
          ))}
          {!moves.length && <Empty>Belum ada mutasi stok</Empty>}
        </Card>
      ) : (
        <Card
          title={counting ? 'Hitung stok' : 'Persediaan'}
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
          <Filter value={q} on={set} placeholder="Cari SKU" />
          {goods.map((g) => {
            const v = available(s, a.id, g.id),
              held = reserved(s, a.id, g.id)
            return (
              <Row
                key={g.id}
                img={g.photo}
                name={g.name}
                sub={
                  'Fisik ' +
                  stock(s, a.id, g.id) +
                  ' · Tertahan ' +
                  held +
                  ' · Karantina ' +
                  (s.bad[key(a.id, g.id)] ?? 0)
                }
                side={<span className={v < g.limit ? 'warn tag' : 'tag'}>{v} tersedia</span>}
                on={() => adjust(g.id)}
              />
            )
          })}
          {!goods.length && <Empty />}
        </Card>
      )}
    </>
  )
}
function Vouchers() {
  const { s, a, show, apply } = useScreen()
  const lots = s.vouchers.filter((v) => !a.role || v.owner === a.id)
  const usage = s.allocations.filter((v) => lots.some((l) => l.source === v.source))
  const invoices = s.orders.filter(
    (o) => s.accounts[o.buyer]?.role === 1 && o.seller === 0 && o.stage === 'Tinjau pesanan',
  )
  return (
    <>
      <Card title="Voucher restok cabang">
        <b className="big">{currency(voucherBalance(s, a.role ? a.id : undefined))}</b>
        <small>Tanpa kedaluwarsa. Pusat menentukan invoice dan nominal potongan.</small>
        {s.orders
          .filter(
            (o) =>
              o.paid &&
              !o.received &&
              o.discount &&
              s.accounts[o.seller]?.role === 1 &&
              (!a.role || o.seller === a.id) &&
              !o.refund,
          )
          .map((o) => (
            <Row
              key={o.id}
              name={'Kompensasi menunggu #' + o.id}
              sub="Diterbitkan setelah barang diterima"
              side={currency(o.discount)}
              to={'order/' + o.id}
            />
          ))}
        {lots.map((v) => {
          const held = usage
            .filter(
              (x) => !x.released && x.source === v.source && !s.orders.find((o) => o.id === x.order)?.paid,
            )
            .reduce((n, x) => n + x.value, 0n)
          const initial = s.orders.find((o) => o.id === v.source)?.discount ?? v.amount
          return (
            <details key={v.source}>
              <summary>
                {s.accounts[v.owner]!.branch} · #{v.source} ·{' '}
                {currency(v.amount > v.used ? v.amount - v.used : 0n)}
              </summary>
              <Row name="Hak awal" side={currency(initial)} to={'order/' + v.source} />
              <Row name="Ditahan" side={currency(held)} />
              <Row name="Terpakai" side={currency(v.used - held)} />
              <Row name="Dibalik" side={currency(initial - v.amount)} />
              {s.accounts[v.owner]!.replacedBy && <small>Pemakaian dibekukan selama serah terima.</small>}
            </details>
          )
        })}
        {lots
          .filter((v) => v.amount < v.used)
          .map((v) => (
            <Row
              key={v.source}
              name={'Selisih perlu ditinjau pusat #' + v.source}
              side={currency(v.used - v.amount)}
              to={'order/' + v.source}
            />
          ))}
        {!lots.length && <Empty />}
      </Card>
      {!a.role && (
        <Card title="Pilih invoice restok">
          {invoices.map((o) => (
            <Row
              key={o.id}
              name={'#' + o.id}
              sub={s.accounts[o.buyer]!.branch + ' · ' + currency(voucherBalance(s, o.buyer))}
              side={currency(o.total)}
              on={() =>
                show(
                  'Alokasikan voucher',
                  <Form
                    submit="Terapkan"
                    on={(d) => {
                      apply((draft, x) =>
                        allocate(draft, x, draft.orders.find((z) => z.id === o.id)!, rupiah(d.amount)),
                      )
                    }}
                  >
                    <Field name="amount" label="Nominal" type="number" min={1} />
                  </Form>,
                )
              }
            />
          ))}
          {!invoices.length && <Empty />}
        </Card>
      )}
      <Card title="Riwayat pemakaian">
        {usage.map((v, i) => (
          <Row
            key={i}
            name={'Restok #' + v.order}
            sub={
              'Sumber #' +
              v.source +
              ' · ' +
              (v.released
                ? 'Dilepas'
                : s.orders.find((o) => o.id === v.order)?.paid
                  ? 'Terpakai'
                  : 'Ditahan')
            }
            side={currency(v.value)}
            to={'order/' + v.order}
          />
        ))}
        {!usage.length && <Empty />}
      </Card>
    </>
  )
}
function Money() {
  const { s, a, p, tab, go, apply } = useScreen()
  const [period, select] = useFilter('period', a.role ? day().slice(0, 7) : ''),
    valid = (v: number) => !period || day(v).startsWith(period)
  const sells = s.orders.filter((o) => o.seller === a.id && o.paid && valid(o.paid))
  const buys = s.orders.filter((o) => o.buyer === a.id && o.paid && valid(o.paid))
  const costs = s.expenses.filter((x) => x.owner === a.id && valid(x.time))
  const expenses = costs.reduce((n, x) => n + x.amount, 0n)
  const values = financials(s, a.id, period)
  if (p === 'ledger') return <Latest full />
  if (p === 'reports' || p === 'margin') {
    const margin = p === 'margin'
    const docs = s.orders.filter((o) => (!o.pos || o.seller === a.id) && valid(o.paid ?? o.time))
    const summary: [string, bigint][] = margin
      ? [
          ['Penjualan neto', values.net],
          ['HPP', values.cost],
          ['Margin kotor', values.gross],
          ['Pengeluaran', expenses],
        ]
      : [
          ['Produk diserahkan', values.net],
          ['Kas masuk neto', values.cash],
          ['Biaya dicatat', expenses],
          ['Belum diserahkan', values.advance],
        ]
    return (
      <>
        {!margin && (
          <>
            <div className="inline">
              <Download
                name="Laporan"
                rows={[
                  [
                    'Pesanan',
                    'Kanal',
                    'Penjual',
                    'Status',
                    'Nilai produk diserahkan',
                    'Ongkir',
                    'Total invoice',
                  ],
                  ...docs.map((o) => [
                    o.id,
                    o.source,
                    s.accounts[o.seller]!.name,
                    o.stage,
                    sale(o).net.toString(),
                    o.fee.toString(),
                    o.total.toString(),
                  ]),
                  [],
                  ...summary.map(([t, x]) => [t, x.toString()]),
                ]}
              />
              <Link primary to="margin">
                HPP dan margin
              </Link>
              <Print />
            </div>
            <h2>Keuangan simulasi</h2>
          </>
        )}
        <section className="branch-summary">
          {summary.map(([t, v]) => (
            <div key={t}>
              {t}
              <b>{currency(v)}</b>
            </div>
          ))}
        </section>
        {margin ? (
          <Card title="Biaya rata-rata per unit" extra={<Print />}>
            {s.goods.map((g) => (
              <Row key={g.id} name={g.name} side={currency(s.costs[key(a.id, g.id)] ?? 0n)} />
            ))}
            <small>
              HPP menggunakan rata-rata tertimbang nilai persediaan. Biaya per unit diperbarui saat stok
              baru diterima.
            </small>
          </Card>
        ) : (
          <>
            <Trends report />
            <Card title="Pesanan">
              {docs.map((o) => (
                <Row
                  key={o.id}
                  name={'#' + o.id + ' · ' + (s.accounts[o.buyer]?.name ?? 'POS')}
                  sub={o.stage}
                  side={currency(o.total)}
                  img={s.goods[o.lines[0]!.product]?.photo}
                  to={'order/' + o.id}
                />
              ))}
              {!docs.length && <Empty />}
            </Card>
          </>
        )}
      </>
    )
  }
  const proofs = s.orders.filter((o) => o.seller === a.id && o.stage === 'Verifikasi')
  if (p === 'cost')
    return (
      <Card title="Pengeluaran">
        <Form
          submit="Simpan biaya"
          on={(d) => {
            apply(
              (draft, x) => {
                draft.expenses.unshift({
                  owner: x.id,
                  note: d.note!,
                  time: Date.now(),
                  amount: rupiah(d.amount),
                })
              },
              'Biaya dicatat.',
              'finance',
            )
          }}
        >
          <Field name="note" label="Keterangan" />
          <Field name="amount" type="number" min={1} label="Nominal" />
        </Form>
      </Card>
    )
  if (p === 'reconcile') {
    const entries =
      tab === 2
        ? sells.filter((o) => o.method === 'Transfer')
        : proofs.filter((o) => Boolean(o.amount !== o.total) === (tab === 1))
    return (
      <>
        <Tabs items={tabs.reconcile!} index={tab} on={(i) => go('reconcile?tab=' + i)} />
        <Card title="Mutasi pusat">
          {entries.map((o) => (
            <Row
              key={o.id}
              icon="Landmark"
              name={'INV-' + o.id + ' · ' + (s.accounts[o.buyer]?.name ?? 'POS')}
              to={'order/' + o.id}
              side={currency(o.amount ?? o.total)}
              sub={
                o.reference ?? (tab === 1 ? 'Selisih · Tagihan ' + currency(o.total) : 'Belum diperiksa')
              }
            />
          ))}
          {!entries.length && <Empty />}
        </Card>
      </>
    )
  }
  if (a.role === 5 || p === 'liability') {
    const invoices = s.purchases.filter((x) => !a.role || x.supplier === a.id)
    return (
      <>
        <Card title={a.role ? 'Pasokan saya' : 'Tagihan dan pembayaran'}>
          {a.role === 5 && (
            <Row name="Pembayaran diterima" side={currency(invoices.reduce((n, x) => n + x.paid, 0n))} />
          )}
          {invoices.map((po) => (
            <Row
              key={po.id}
              name={'PO #' + po.id + (a.role ? '' : ' · ' + s.accounts[po.supplier]!.name)}
              img={s.goods[s.supply[po.item]!.product]?.photo}
              side={currency(poDue(po))}
              sub={
                po.refund
                  ? 'Refund tertunda ' + currency(po.refund)
                  : 'Diterima ' +
                    po.got +
                    ' dari ' +
                    po.qty +
                    ' · ' +
                    (po.paid >= poDue(po) ? 'Lunas' : 'Sisa ' + currency(poDue(po) - po.paid))
              }
              to={'podetail/' + po.id}
            />
          ))}
          {!invoices.length && <Empty />}
        </Card>
        {!a.role && (
          <Card title="Rekam jejak internal">
            {s.accounts
              .filter((x) => x.role === 5)
              .map((x) => (
                <Row
                  key={x.id}
                  name={x.name}
                  sub={
                    invoices.filter((po) => po.supplier === x.id).flatMap((po) => po.reviews ?? []).length +
                    ' catatan'
                  }
                  to={'vendor/' + x.id}
                />
              ))}
          </Card>
        )}
      </>
    )
  }
  if (p === 'potential') {
    const month = period || day().slice(0, 7)
    const delivered = potentialEntries(s, a.id, month)
    const total = delivered.reduce((n, x) => n + x.amount, 0n)
    return (
      <Card
        title={month === day().slice(0, 7) ? 'Potensi bulan ini' : 'Riwayat potensi'}
        extra={
          <button
            className="link"
            onClick={() =>
              apply((_, x) => {
                x.hide = !x.hide
              })
            }
          >
            {a.hide ? 'Tampilkan' : 'Sembunyikan'}
          </button>
        }
      >
        <Row name="Harga standar dikurangi biaya produk" side={a.hide ? '••••' : currency(total)} />
        <small>
          Dihitung dari selisih harga beli stok dan harga jual standar. Nilai ini tidak dapat dicairkan.
        </small>
        <input aria-label="Periode" type="month" value={month} onChange={(e) => select(e.target.value)} />
        {total < 0n && !a.hide && (
          <p>Koreksi retur melebihi potensi stok yang diterima pada periode ini.</p>
        )}
        {delivered.map((entry, i) => (
          <Row
            name={entry.label + ' #' + entry.order}
            key={i}
            sub={fmt(entry.at) + (month !== entry.origin ? ' · Pembelian ' + entry.origin : '')}
            to={'order/' + entry.order}
            side={a.hide ? '••••' : currency(entry.amount)}
          />
        ))}
        {!delivered.length && <Empty />}
      </Card>
    )
  }
  const rows: [string, bigint][] = [
    ['Penerimaan', sells.reduce((n, x) => n + x.total - (x.refunded ?? 0n), 0n)],
    ['Pembelian', buys.reduce((n, x) => n + x.total - (x.refunded ?? 0n), 0n)],
    ['Pengeluaran', expenses],
    ['Produk diserahkan', values.net],
    ['HPP', values.cost],
    ['Ongkir pelanggan', values.freight],
    ['Belum diserahkan', values.advance],
    ...(a.role === 1 ? [['Kompensasi promo', values.credit] as [string, bigint]] : []),
    ['Margin penjualan pribadi', values.personal],
    ...(a.role <= 1
      ? [[a.role ? 'Margin distribusi' : 'Margin restok', values.distribution] as [string, bigint]]
      : []),
  ]
  const utilities = (
    <div className="inline">
      <input type="month" aria-label="Periode" value={period} onChange={(e) => select(e.target.value)} />
      <Download name="Keuangan" rows={[['Metrik', 'Rupiah'], ...rows.map(([t, v]) => [t, v.toString()])]} />
      <Print />
    </div>
  )
  const outlays = (
    <Card
      title={a.role ? 'Biaya operasional' : 'Pengeluaran'}
      extra={
        <Link primary to="cost">
          Catat biaya
        </Link>
      }
    >
      {costs.map((x, i) => (
        <Row key={i} name={x.note} sub={fmt(x.time)} side={currency(x.amount)} />
      ))}
      {!costs.length && !!a.role && <Empty />}
    </Card>
  )
  const detail = (
    <details className="finance-details">
      <summary>Rincian dan ekspor</summary>
      {!a.role && <Link to="margin">HPP dan margin</Link>}
      {utilities}
      <Card title="Ringkasan">
        {rows.map(([t, v]) => (
          <Row name={t} key={t} side={currency(v)} />
        ))}
      </Card>
      <Card title="Riwayat transaksi">
        {[...sells, ...buys]
          .sort((a, b) => b.paid! - a.paid!)
          .map((o) => (
            <Row
              key={o.id}
              name={'#' + o.id}
              sub={fmt(o.paid!) + ' · ' + o.source}
              side={currency(o.total - (o.refunded ?? 0n))}
              to={'order/' + o.id}
            />
          ))}
        {!sells.length && !buys.length && <Empty />}
      </Card>
    </details>
  )
  if (!a.role)
    return (
      <>
        <div className="inline finance-shortcuts">
          <Link to="reconcile">Rekonsiliasi bank</Link>
          <Link to="liability">Kewajiban Supplier</Link>
          <Link to="orders?tab=7">Refund</Link>
        </div>
        <Card>
          <Row
            name="Voucher restok cabang"
            img="/aset/icon0.webp"
            sub="Pilih invoice dan nominal · Tanpa kedaluwarsa"
            to="voucher"
            side={currency(voucherBalance(s))}
          />
        </Card>
        <section className="branch-summary">
          <div>
            Periksa bank<b>{proofs.length}</b>
          </div>
          <div>
            Dana terverifikasi<b>{currency(values.cash)}</b>
          </div>
          <div>
            Pengeluaran<b>{currency(expenses)}</b>
          </div>
          <div>
            Refund tertunda
            <b>
              {currency(
                s.orders
                  .filter((o) => o.seller === a.id && o.stage === 'Menunggu refund')
                  .reduce((n, o) => n + (o.refund ?? 0n), 0n),
              )}
            </b>
          </div>
        </section>
        <Card>
          <Row name="Verifikasi pembayaran" sub="Bukti dan mutasi" to="reconcile" img="/aset/icon0.webp" />
          <Row
            name="Retur dan refund"
            sub="Tindak lanjut pengembalian"
            to="orders?tab=3"
            img="/aset/icon10.webp"
          />
          <Row
            name="Pembelian Supplier"
            sub="Penerimaan dan kewajiban"
            to="liability"
            img="/aset/icon4.webp"
          />
          <Row name="Laporan" to="reports" sub="Transaksi dan ekspor" img="/aset/icon14.webp" />
        </Card>
        {outlays}
        {detail}
      </>
    )
  const personal = sells.filter((o) => o.pos).reduce((n, o) => n + o.total - (o.refunded ?? 0n), 0n)
  return (
    <>
      <Card title={period === day().slice(0, 7) ? 'Bulan ini' : period || 'Semua periode'}>
        <Row name="Penerimaan POS" side={currency(personal)} />
        <Row name="Pembelian" side={currency(rows[1]![1])} />
        <Row name="Biaya" side={currency(expenses)} />
        <Row name="Margin pribadi setelah biaya" side={currency(values.personal - expenses)} />
        {a.role === 1 && (
          <>
            <Row name="Penerimaan tim" side={currency(values.cash - personal)} />
            <Row name="Margin distribusi" side={currency(values.distribution)} />
          </>
        )}
        <Row name="Potensi keuntungan" icon="ReceiptText" to="potential" />
        <Row name="Riwayat POS" icon="ReceiptText" to="history" />
        {a.role === 1 && <Row name="Voucher restok" icon="ReceiptText" to="voucher" />}
      </Card>
      {outlays}
      {detail}
    </>
  )
}
function Promos() {
  const { s, p, show, apply } = useScreen()
  return (
    <Card
      title="Promo pusat"
      extra={
        <button
          className="primary"
          onClick={() =>
            show(
              'Buat promo',
              <Form
                submit="Simpan promo"
                on={(d) => {
                  apply((draft) => {
                    const code = d.code!.trim().toUpperCase(),
                      pct = integer(d.pct)
                    ensure(
                      code &&
                        pct <= 100 &&
                        d.start! <= d.end! &&
                        !draft.promos.some((v) => v.code === code),
                      'Periksa kode, periode, atau persentase.',
                    )
                    draft.promos.unshift({
                      code,
                      pct,
                      min: rupiah(d.min),
                      cap: rupiah(d.cap),
                      quota: integer(d.quota),
                      active: true,
                      role: Number(d.role) as Role,
                      start: d.start!,
                      end: d.end!,
                      sku: d.sku === 'all' ? undefined : Number(d.sku),
                    })
                  })
                }}
              >
                <p>
                  Agen membayar harga setelah promo dan transfer nominal tersebut ke rekening cabang.
                  Setelah barang diterima, cabang memperoleh voucher kompensasi senilai potongan untuk
                  restok ke pusat. Voucher kompensasi cabang tidak kedaluwarsa.
                </p>
                <Field name="code" label="Kode" />
                <Field
                  name="role"
                  label="Penerima"
                  options={[1, 2, 3, 4, 6].map((i) => [String(i), personas[i]!])}
                />
                <Field
                  name="sku"
                  label="Produk"
                  options={[
                    ['all', 'Semua produk'] as [string, string],
                    ...s.goods.map((g) => [String(g.id), g.name] as [string, string]),
                  ]}
                  value="all"
                />
                <Field name="pct" type="number" label="Persentase" value={10} />
                <Field name="min" type="number" label="Minimum" value={0} />
                <Field name="cap" type="number" label="Batas potongan (0 tanpa batas)" value={0} />
                <Field name="quota" type="number" label="Kuota" value={100} />
                <Field name="start" type="date" label="Mulai" value={day()} />
                <Field name="end" type="date" label="Berakhir" />
              </Form>,
            )
          }
        >
          Buat promo
        </button>
      }
    >
      {p === 'promo' && <Link to="promolog">Riwayat promo</Link>}
      {s.promos.map((x) => (
        <Row
          key={x.code}
          name={x.code + ' · ' + x.pct + '%'}
          sub={personas[x.role] + ' · ' + x.start + ' – ' + x.end}
          side={
            x.active ? (x.end < day() ? 'Berakhir' : x.start > day() ? 'Terjadwal' : 'Aktif') : 'Nonaktif'
          }
          on={() =>
            show(
              x.code,
              <>
                <Row
                  name="Sisa kuota"
                  side={x.quota - s.orders.filter((o) => o.promo === x.code && o.stage !== 'Batal').length}
                />
                <Row name="Minimum" side={currency(x.min)} />
                <Form
                  submit="Simulasikan"
                  on={(d) => {
                    const base = rupiah(d.base)
                    ensure(base >= x.min, 'Belum mencapai minimum pembelian.')
                    const raw = (base * BigInt(x.pct)) / 100n,
                      part = x.cap > 0n && raw > x.cap ? x.cap : raw
                    show(
                      'Simulasi ' + x.code,
                      <>
                        <Row name="Potongan" side={currency(part)} />
                        <Row name="Setelah promo" side={currency(base - part)} />
                        <small>
                          Simulasi subtotal produk yang memenuhi syarat. Kuota dan modal diperiksa saat
                          checkout.
                        </small>
                      </>,
                    )
                  }}
                >
                  <Field name="base" type="number" label="Subtotal produk yang memenuhi syarat" min={1} />
                </Form>
                {x.active && (
                  <button
                    className="btn"
                    onClick={() =>
                      apply((draft) => {
                        draft.promos.find((v) => v.code === x.code)!.active = false
                      })
                    }
                  >
                    Nonaktifkan
                  </button>
                )}
              </>,
            )
          }
        />
      ))}
    </Card>
  )
}
function Import() {
  const { s, a, apply, say } = useScreen(),
    [rows, set] = useState<string[][]>([])
  const headers = ['SKU', 'Nama', 'Satuan', ...(a.role ? ['Harga pasokan'] : tiers)]
  const valid = (r: string[]) =>
    r.length === headers.length &&
    r.every((x) => x.trim()) &&
    r.slice(3).every((x) => /^\d{1,15}$/.test(x) && BigInt(x) > 0n) &&
    !rows.some((x) => x !== r && x[0]?.toLowerCase() === r[0]?.toLowerCase()) &&
    !(a.role ? s.supply.filter((g) => g.supplier === a.id) : s.goods).some(
      (g) => g.sku.toLowerCase() === r[0]?.toLowerCase(),
    )
  async function read(file?: File) {
    set([])
    if (!file) return
    try {
      ensure(file.size < 4000000, 'Berkas terlalu besar.')
      const { Workbook } = await import('exceljs'),
        book = new Workbook()
      await book.xlsx.load(await file.arrayBuffer())
      const sheet = book.worksheets[0]!
      ensure(
        sheet.rowCount <= 1001 && sheet.columnCount === headers.length,
        'Periksa jumlah kolom atau baris.',
      )
      const values: string[][] = []
      sheet.eachRow((row) => {
        values.push(headers.map((_, i) => row.getCell(i + 1).text.trim()))
      })
      ensure(
        values.shift()?.join('|') === headers.join('|') && values.length,
        'Gunakan template yang tersedia.',
      )
      set(values)
    } catch {
      say('Berkas gagal dibaca. Gunakan template Excel hingga 1.000 baris.')
    }
  }
  return (
    <Card title="Impor Excel" extra={<Download name="Template" rows={[headers]} />}>
      <input
        aria-label="Pilih berkas Excel"
        type="file"
        accept=".xlsx"
        onChange={(e) => void read(e.target.files?.[0])}
      />
      {rows.map((r, i) => (
        <Row key={i} name={r[0] + ' · ' + r[1]} side={valid(r) ? 'Valid' : 'Periksa SKU atau harga'} />
      ))}
      <button
        className="primary"
        disabled={!rows.length || !rows.every(valid)}
        onClick={() =>
          apply(
            (d, x) => {
              for (const row of rows) {
                const [sku, name, unit, ...amounts] = row as [string, string, string, ...string[]]
                if (x.role)
                  d.supply.push({
                    supplier: x.id,
                    sku,
                    name,
                    unit,
                    id: d.supply.length,
                    price: rupiah(amounts[0]),
                    product: -1,
                  })
                else
                  d.goods.push({
                    sku,
                    name,
                    unit,
                    id: d.goods.length,
                    photo: '/aset/p0.webp',
                    active: true,
                    category: 'Lainnya',
                    limit: 20,
                    prices: amounts.map(rupiah),
                    history: [],
                  })
              }
            },
            'Impor berhasil.',
            a.role ? 'supply' : 'products',
          )
        }
      >
        Terapkan impor
      </button>
    </Card>
  )
}
function Procurement() {
  const { s, a, p, tab, id, go, show, apply, say } = useScreen()
  const central = !a.role,
    vendor = central ? s.accounts[id || 5]! : a,
    items = s.supply
      .filter((x) => central || x.supplier === a.id)
      .map(
        (x) =>
          [String(x.id), (central ? s.accounts[x.supplier]!.name + ' · ' : '') + x.name] as [
            string,
            string,
          ],
      )
  const create = (data: Data, offerId?: number, reviewed = false) => {
    const selected = s.offers.find((v) => v.id === offerId)?.item ?? Number(data.item)
    const supplier = s.supply[selected]?.supplier
    const warnings = s.purchases.filter((o) => o.supplier === supplier).flatMap((o) => o.reviews ?? [])
    if (!reviewed && warnings.length) {
      show(
        'Periksa catatan Supplier',
        <>
          {warnings.map((w, i) => (
            <Row key={i} name={w.reason} sub={w.note} />
          ))}
          <button className="primary" onClick={() => create(data, offerId, true)}>
            Lanjutkan dan buat PO
          </button>
        </>,
      )
      return
    }
    apply(
      (d, x) => {
        ensure(!x.role, 'Hanya pusat.')
        const offer = d.offers.find((v) => v.id === offerId)
        ensure(!offer || offer.status === 'Menunggu', 'Penawaran sudah ditinjau.')
        const item = offer?.item ?? Number(data.item),
          qty = offer?.qty ?? integer(data.qty),
          g = d.supply[item]!
        ensure(
          g &&
            d.accounts[g.supplier]?.active &&
            !d.accounts[g.supplier]?.archived &&
            d.accounts[g.supplier]?.verified !== false,
          'Pilih Supplier aktif.',
        )
        if (g.product < 0) g.product = integer(data.link, 0)
        ensure(d.goods[g.product], 'Pilih padanan SKU pusat.')
        const po: PO = {
          anchor: Date.now(),
          id: ++d.seq,
          item,
          qty,
          cost: offer?.price ?? g.price,
          got: 0,
          closed: false,
          paid: 0n,
          refund: 0n,
          versions: ['Versi 1 · ' + qty + ' ' + g.unit],
          events: [],
          supplier: g.supplier,
        }
        if (offer) offer.status = 'Diterima'
        d.purchases.unshift(po)
        notify(d, [po.supplier], 'PO #' + po.id, g.name, 'podetail/' + po.id)
      },
      'PO dibuat.',
      'suppliers?tab=3',
    )
  }
  const link = (
    <Field
      name="link"
      label="Padanan untuk produk baru"
      options={s.goods.map((g) => [String(g.id), g.name])}
    />
  )
  if (p === 'podetail') {
    const po = s.purchases.find((v) => v.id === id && (central || v.supplier === a.id))
    if (!po) return <Empty />
    const good = s.supply[po.item]!,
      due = poDue(po) - po.paid
    function operation(label: string) {
      return (
        <button
          key={label}
          className="btn"
          onClick={() =>
            show(
              label,
              <Form
                submit={label}
                on={(data) => {
                  apply((d, x) => {
                    const v = d.purchases.find((y) => y.id === id)!
                    ensure(!x.role, 'Hanya pusat.')
                    if (label === 'Terima barang')
                      return receivePO(d, x, v, integer(data.qty), rupiah(data.fee), data.event!)
                    if (label === 'Tutup sisa') closePO(x, v, data.note!)
                    if (label === 'Revisi PO')
                      revisePO(x, v, integer(data.qty), rupiah(data.price), data.note!)
                    if (label === 'Catat pembayaran') {
                      const n = rupiah(data.amount)
                      ensure(n > 0n && n <= poDue(v) - v.paid, 'Periksa nilai pembayaran.')
                      v.paid += n
                    }
                    if (label === 'Terima refund') settlePO(x, v, data.note!)
                    notify(d, [po!.supplier], 'PO #' + id, label, 'podetail/' + id)
                  })
                }}
              >
                {['Terima barang', 'Revisi PO'].includes(label) && (
                  <Field
                    name="qty"
                    type="number"
                    min={1}
                    label="Jumlah"
                    value={label === 'Revisi PO' ? po!.qty : po!.qty - po!.got}
                  />
                )}
                {label === 'Revisi PO' && (
                  <Field name="price" type="number" label="Harga satuan" value={po!.cost} />
                )}
                {label === 'Terima barang' && (
                  <>
                    <Field name="event" label="Referensi penerimaan" />
                    <Field name="fee" type="number" label="Biaya angkut pembelian" value={0} />
                  </>
                )}
                {label === 'Catat pembayaran' && (
                  <Field name="amount" type="number" label="Dibayar" value={due} />
                )}
                {['Tutup sisa', 'Revisi PO', 'Terima refund'].includes(label) && (
                  <Field label="Alasan atau referensi" name="note" />
                )}
              </Form>,
            )
          }
        >
          {label}
        </button>
      )
    }
    return (
      <Card title={'PO #' + po.id} extra={<Print />}>
        <Row
          name={good.name}
          sub={po.got + ' dari ' + po.qty + ' diterima'}
          side={
            po.closed
              ? po.got === po.qty
                ? 'Selesai'
                : po.got
                  ? 'Selesai Sebagian'
                  : 'Dibatalkan'
              : 'Terbuka'
          }
        />
        <Row name="Sisa terbuka" side={po.closed ? 0 : po.qty - po.got} />
        <Row name="Nilai pesanan" side={currency(poDue(po))} />
        <Row name="Sudah dibayar" side={currency(po.paid)} />
        <Row name="Refund tertunda" side={currency(po.refund)} />
        <div className="inline">
          {central && (
            <>
              {!po.closed && ['Terima barang', 'Revisi PO', 'Tutup sisa'].map(operation)}
              {due > 0n && operation('Catat pembayaran')}
              {po.refund > 0n && operation('Terima refund')}
            </>
          )}
        </div>
        {central && (
          <>
            <div className="inline">
              {['Email', 'WhatsApp', 'Salin PO']
                .filter(
                  (t) =>
                    t === 'Salin PO' ||
                    (t === 'Email' ? s.accounts[po.supplier]?.email : s.accounts[po.supplier]?.phone),
                )
                .map((t) => (
                  <button
                    key={t}
                    className="btn"
                    onClick={() => {
                      const text =
                        'PO #' +
                        po.id +
                        ' · ' +
                        good.name +
                        ' · ' +
                        po.qty +
                        ' ' +
                        good.unit +
                        ' · ' +
                        currency(poDue(po))
                      show(
                        t + ' · Simulasi',
                        <>
                          <p>{text}</p>
                          <small>Tidak ada pesan yang dikirim.</small>
                          <button
                            className="btn"
                            onClick={() => {
                              if (!navigator.clipboard) {
                                say('Pilih dan salin ringkasan di atas.')
                                return
                              }
                              void navigator.clipboard.writeText(text).then(
                                () => say('PO disalin.'),
                                () => say('Pilih dan salin ringkasan di atas.'),
                              )
                            }}
                          >
                            Salin ringkasan
                          </button>
                        </>,
                      )
                    }}
                  >
                    {t}
                  </button>
                ))}
            </div>
            <details>
              <summary>Catatan internal Supplier</summary>
              {po.reviews?.map((r, i) => (
                <Row name={r.reason} key={i} sub={r.note} side={fmt(r.at)} />
              ))}
              <Form
                submit="Catat evaluasi"
                on={(data) => {
                  apply((d) => {
                    const v = d.purchases.find((x) => x.id === id)!
                    ;(v.reviews ??= []).unshift({ reason: data.reason!, note: data.note!, at: Date.now() })
                    d.audit.unshift('Evaluasi pasokan #' + id + ' · ' + data.reason)
                  })
                }}
              >
                <Field
                  name="reason"
                  label="Kategori"
                  options={['Komunikasi', 'Keterlambatan', 'Kondisi barang', 'Lainnya']}
                />
                <Field label="Catatan khusus pusat" name="note" type="textarea" />
              </Form>
            </details>
          </>
        )}
        <details>
          <summary>Riwayat versi</summary>
          {po.history?.map((h, i) => (
            <Row
              key={i}
              name={h.event}
              sub={fmt(h.at) + ' · ' + h.qty + ' × ' + currency(h.unit)}
              side={central ? 'Angkut ' + currency(h.freight) : currency(BigInt(h.qty) * h.unit)}
            />
          ))}
          {po.settlements?.map((t) => (
            <Row
              key={t.reference}
              name="Refund diterima"
              sub={fmt(t.at) + (central ? ' · ' + t.reference : '')}
              side={currency(t.amount)}
            />
          ))}
          {[...po.versions, ...(po.history?.length ? [] : po.events)].map((t, i) => (
            <p key={i}>{t}</p>
          ))}
        </details>
      </Card>
    )
  }
  if (p === 'edit' && !central) {
    const g = s.supply[id]
    if (g && g.supplier !== a.id) return <Empty>Akses ditolak.</Empty>
    return (
      <Card title="Produk pasokan">
        <Form
          submit="Simpan"
          on={(data) => {
            apply(
              (d) => {
                ensure(
                  !d.supply.some(
                    (v) =>
                      v.supplier === a.id && v.id !== id && v.sku.toLowerCase() === data.sku!.toLowerCase(),
                  ),
                  'SKU sudah ada.',
                )
                const i = g?.id ?? d.supply.length
                if (!g || g.price !== rupiah(data.price))
                  notify(d, [0], 'Katalog Supplier', data.name!, 'vendor/' + a.id)
                d.supply[i] = {
                  supplier: a.id,
                  id: i,
                  sku: data.sku!,
                  name: data.name!,
                  unit: data.unit!,
                  price: rupiah(data.price),
                  product: g?.product ?? -1,
                  photo: data.file ?? g?.photo,
                }
              },
              'Produk disimpan.',
              location.search.includes('return=offer') ? 'newOffer' : 'supply',
            )
          }}
        >
          <Field name="sku" label="SKU" value={g?.sku} />
          <Field name="name" label="Nama" value={g?.name} />
          <Field name="unit" label="Satuan" value={g?.unit} />
          <Field name="price" type="number" label="Harga pasokan" min={1} value={g?.price} />
          <Field type="file" name="file" accept="image/*" label="Foto produk" optional />
        </Form>
      </Card>
    )
  }
  if (p === 'newOffer')
    return (
      <Card extra={<Link to="edit/new?return=offer">Tambah produk</Link>}>
        <Form
          submit="Kirim penawaran"
          on={(data) => {
            apply(
              (d) => {
                const item = Number(data.item)
                ensure(d.supply[item]?.supplier === a.id, 'Pilih produk sendiri.')
                d.offers.unshift({
                  id: ++d.seq,
                  item,
                  qty: integer(data.qty),
                  price: d.supply[item]!.price,
                  note: data.note ?? '',
                  status: 'Menunggu',
                })
                notify(d, [0], 'Penawaran Supplier', d.supply[item]!.name, 'sdetail/' + d.seq)
              },
              'Penawaran dikirim.',
              'offers',
            )
          }}
        >
          <Field name="item" label="Produk" options={items} />
          <Field name="qty" type="number" label="Jumlah" min={1} />
          <Field name="note" label="Catatan" optional />
        </Form>
      </Card>
    )
  if (p === 'sdetail') {
    const v = s.offers.find((x) => x.id === id && (central || s.supply[x.item]?.supplier === a.id))
    if (!v) return <Empty />
    return (
      <Card title={s.supply[v.item]!.name}>
        <Row name={v.qty + ' × ' + currency(v.price)} sub={v.note} side={v.status} />
        {central && v.status === 'Menunggu' && (
          <>
            <Form
              submit="Terima dan buat PO"
              on={(d) => {
                create(d, id)
              }}
            >
              {s.supply[v.item]!.product < 0 && link}
            </Form>
            <button
              className="btn"
              onClick={() =>
                apply((d) => {
                  d.offers.find((x) => x.id === id)!.status = 'Ditolak'
                  notify(d, [d.supply[v.item]!.supplier], 'Penawaran ditolak', v.note, 'sdetail/' + id)
                })
              }
            >
              Tolak
            </button>
          </>
        )}
      </Card>
    )
  }
  if (p === 'vendor' && vendor?.role !== 5) return <Empty />
  const area = p === 'suppliers' ? ['list', 'offers', 'create', 'po', 'po'][tab] : p
  return (
    <>
      {central && p === 'suppliers' && (
        <Tabs items={tabs.suppliers!} index={tab} on={(i) => go('suppliers?tab=' + i)} />
      )}
      {area === 'list' ? (
        <Card
          title="Daftar Supplier"
          extra={
            <button
              className="primary"
              onClick={() =>
                show(
                  'Tambah Supplier',
                  <Form
                    submit="Buat akun Supplier"
                    on={(d) => {
                      apply((draft, x) => {
                        addSupplier(draft, x, {
                          name: d.name!,
                          email: d.email!,
                          address: d.address!,
                          bank: d.bank!,
                          phone: d.phone ?? '',
                        })
                      }, 'Akun dibuat. Buka email simulasi di halaman login untuk aktivasi.')
                    }}
                  >
                    <Field label="Nama Supplier" name="name" />
                    <Field label="Email simulasi" name="email" type="email" />
                    <Field label="Nomor WhatsApp" name="phone" optional />
                    <Field label="Alamat" name="address" />
                    <Field label="Rekening simulasi" name="bank" />
                  </Form>,
                )
              }
            >
              Tambah Supplier
            </button>
          }
        >
          {s.accounts
            .filter((x) => x.role === 5)
            .map((x) => (
              <Row key={x.id} name={x.name} sub="Supplier" to={'vendor/' + x.id} />
            ))}
        </Card>
      ) : area === 'offers' ? (
        <Card
          title="Penawaran"
          extra={
            !central && (
              <Link primary to="newOffer">
                Ajukan Penawaran
              </Link>
            )
          }
        >
          {s.offers
            .filter((o) => central || s.supply[o.item]?.supplier === a.id)
            .map((o) => (
              <Row
                key={o.id}
                name={s.supply[o.item]!.name}
                side={o.status}
                sub={
                  (central ? s.accounts[s.supply[o.item]!.supplier]!.name + ' · ' : '') + o.qty + ' unit'
                }
                to={'sdetail/' + o.id}
              />
            ))}
        </Card>
      ) : area === 'create' ? (
        <Card title="Buat Pesanan">
          <Form
            submit="Buat PO"
            on={(data) => {
              create(data)
            }}
          >
            <Field name="item" label="Produk Supplier" options={items} />
            <Field name="qty" label="Jumlah" type="number" min={1} />
            {s.supply.some((x) => x.product < 0) && link}
          </Form>
        </Card>
      ) : area === 'po' ? (
        <Card title="Pesanan pembelian">
          {s.purchases
            .filter((o) => (central ? o.closed === (tab === 4) : o.supplier === a.id))
            .map((o) => (
              <Row
                key={o.id}
                name={'PO #' + o.id}
                sub={s.supply[o.item]!.name}
                side={o.got + ' / ' + o.qty}
                to={'podetail/' + o.id}
              />
            ))}
        </Card>
      ) : (
        <Card title={vendor.name}>
          {central ? (
            <>
              <Row name="Kontak" side={vendor.email} to={'member/' + vendor.id} />
              <Row name="Alamat" side={vendor.address} />
              <Row
                name="WhatsApp"
                side={vendor.phone || 'Belum tersedia'}
                on={() =>
                  show(
                    'Kontak Supplier',
                    <Form
                      submit="Simpan kontak"
                      on={(d) => {
                        apply((draft, x) => {
                          const phone = d.phone ?? ''
                          ensure(
                            !x.role &&
                              (!phone ||
                                (/^62\d{8,13}$/.test(normalizedPhone(phone)) &&
                                  !draft.accounts.some(
                                    (v) =>
                                      v.id !== vendor.id &&
                                      normalizedPhone(v.phone) === normalizedPhone(phone),
                                  ))),
                            'Periksa nomor WhatsApp.',
                          )
                          draft.accounts[vendor.id]!.phone = phone
                          draft.audit.unshift('Kontak Supplier · ' + vendor.name)
                        })
                      }}
                    >
                      <Field label="Nomor WhatsApp" name="phone" value={vendor.phone} optional />
                      <small>Kosongkan nomor untuk menonaktifkan pratinjau WhatsApp.</small>
                    </Form>,
                  )
                }
              />
              <Row name="Rekening" side={vendor.bank} />
              <details>
                <summary>Rekam Jejak</summary>
                {s.purchases
                  .filter((x) => x.supplier === vendor.id)
                  .map((x) => (
                    <Row
                      key={x.id}
                      name={'PO #' + x.id}
                      sub={[...x.versions, ...(x.reviews ?? []).map((r) => r.reason + ' · ' + r.note)].join(
                        ' · ',
                      )}
                      side={x.closed ? 'Ditutup' : 'Aktif'}
                      to={'podetail/' + x.id}
                    />
                  ))}
              </details>
            </>
          ) : (
            <div className="inline">
              <Link primary to="edit/new">
                Tambah produk
              </Link>
              <Link to="import">Impor katalog</Link>
            </div>
          )}
          {s.supply
            .filter((g) => g.supplier === vendor.id)
            .map((g) => (
              <Row
                key={g.id}
                img={g.photo}
                name={g.name}
                sub={g.sku + ' · ' + g.unit}
                side={currency(g.price)}
                to={central ? undefined : 'edit/' + g.id}
              />
            ))}
        </Card>
      )}
    </>
  )
}
export function Office() {
  const { p } = useScreen()
  if (['inventory', 'moves', 'count'].includes(p)) return <Inventory />
  if (p === 'voucher') return <Vouchers />
  if (p === 'import') return <Import />
  if (['promo', 'promolog'].includes(p)) return <Promos />
  if (['finance', 'cost', 'margin', 'reconcile', 'reports', 'ledger', 'liability', 'potential'].includes(p))
    return <Money />
  return <Procurement />
}
