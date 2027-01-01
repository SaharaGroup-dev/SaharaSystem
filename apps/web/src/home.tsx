import { useEffect, useState } from 'react'
import { MenuGrid } from './admin'
import { MailIssues } from './mail-issues'
import { BankForm, Notice } from './readiness'
import { ask } from './server'
import { financials, sale } from '@ara/core/finance'
import { Trends } from './directory'
import {
  canMonitor,
  reflectionIndex,
  religiousDays,
  available,
  centralReview,
  centralProof,
  clock,
  currency,
  fmt,
  potential,
  sellerLabel,
  voucherBalance,
} from '@ara/core/domain'
import { permittedPage, messagesFor } from '@ara/core/navigation'
import { Card, Icon, More, Row, Link, Empty, useScreen } from './ui'
type Stat = [path: string, value: number, label: string]
type Quote = {
  jenis: string
  rujukan: string
  teks: string
  arab: string
  sumber: string
  tautan: string
  derajat: string | null
}
let quotes: Promise<Quote[]> | undefined
/** Satu kutipan untuk tiap akun, berganti tiap lima jam. */
function Reflection() {
  const { s, a, show } = useScreen()
  const [list, fill] = useState<Quote[]>()
  const [now] = useState(() => Date.now())
  useEffect(() => {
    let live = true
    quotes ??= ask<Quote[]>('renungan')
    quotes.then((x) => live && fill(x)).catch(() => {
      quotes = undefined
      if (live) fill([])
    })
    return () => {
      live = false
    }
  }, [])
  // Tempatnya sudah disediakan, jadi isi beranda tidak bergeser saat kutipan tiba.
  if (!list)
    return (
      <div className="reflection" style={{ visibility: 'hidden' }} aria-hidden="true">
        <span>…</span>
        <b>
          …<br />…<br />…
        </b>
        <small>…</small>
      </div>
    )
  if (!list.length) return null
  const quote = list[reflectionIndex(now, a.id, list.length, new Set([...religiousDays, ...(s.holidays ?? [])]))]!
  return (
    <button
      className="reflection"
      onClick={() =>
        show(
          'Renungan hari ini',
          <>
            <p lang="ar" dir="rtl" className="arabic">
              {quote.arab}
            </p>
            <p>“{quote.teks}”</p>
            <strong>{quote.rujukan}</strong>
            {quote.derajat && <small>{quote.derajat}</small>}
            <a className="link" href={quote.tautan} target="_blank" rel="noopener noreferrer">
              {quote.sumber}
            </a>
          </>,
        )
      }
    >
      <span>
        <Icon name="BookOpen" size={17} />
        Renungan hari ini
      </span>
      <b>“{quote.teks}”</b>
      <small>{quote.rujukan}</small>
    </button>
  )
}
/** Kekurangan pengaturan yang membuat pembeli tidak bisa membayar, mengambil, atau membayar ongkir. Hanya tampil bila ada. */
function Missing() {
  const { s, a, show, go } = useScreen()
  if (a.role > 1) return null
  const list: [string, () => void][] = []
  if (!a.bank.trim())
    list.push(['Rekening belum diisi.', () => show('Rekening tujuan', <BankForm />)])
  if (!a.address.trim()) list.push(['Alamat pengambilan belum diisi.', () => go('profile')])
  if (!a.role && !s.goods.some((g) => g.active)) list.push(['Belum ada produk yang dijual.', () => go('product/new')])
  if (!a.role && !s.rate && !s.regional && !s.needsQuote)
    list.push(['Tarif kirim masih Rp0.', () => go('settings')])
  if (!a.role && !s.contact.trim()) list.push(['Kontak bantuan belum diisi.', () => go('settings')])
  if (!list.length) return null
  return (
    <div className="setup-list">
      {list.map(([text, on]) => (
        <Notice key={text} on={on}>
          {text}
        </Notice>
      ))}
    </div>
  )
}
export function Home() {
  const { s, a, go } = useScreen(),
    r = a.role
  const orders = s.orders.filter(
    (o) => permittedPage(a, 'orders') && (r === 1 ? o.seller === a.id && !o.pos : o.buyer === a.id),
  )
  const unpaid = s.orders.filter((o) => o.buyer === a.id && o.stage === 'Menunggu pembayaran').length
  const low = s.goods.filter((g) => available(s, a.id, g.id) < g.limit).length
  const todo = s.orders
  const pending = s.requests.filter((x) => x.kind === 'Pengajuan mitra' && x.status === 'Menunggu')
  const stats: Stat[] = !r
    ? [
        ['orders?tab=1&queue=review', todo.filter(centralReview).length, 'Tinjau pesanan'],
        ['members?tab=5&kind=Pengajuan+mitra', pending.length, 'Pengajuan mitra'],
        ['orders?tab=5&queue=proof', todo.filter(centralProof).length, 'Cek pembayaran'],
      ]
    : r === 5
      ? [
          ['po', s.purchases.filter((x) => x.supplier === a.id && !x.closed).length, 'Perlu dikirim'],
          ['offers', s.offers.filter((x) => s.supply[x.item]?.supplier === a.id).length, 'Penawaran'],
          ['supply', s.supply.filter((g) => g.supplier === a.id).length, 'Produk'],
        ]
      : [
          ...(r === 1
            ? ([
                [
                  'incoming',
                  orders.filter((o) => !o.shipped && !['Batal', 'Refund selesai'].includes(o.stage)).length,
                  'Pesanan Masuk',
                ],
              ] satisfies Stat[])
            : []),
          ['orders?status=Menunggu+pembayaran', unpaid, 'Perlu dibayar'],
          ...(r === 2
            ? ([
                [
                  'orders?status=Dikirim',
                  orders.filter((o) => o.stage === 'Dikirim').length,
                  'Perlu diterima',
                ],
              ] satisfies Stat[])
            : []),
          ['inventory', low, 'Stok menipis'],
          ...(r > 2
            ? ([
                [
                  'packs',
                  s.packs.filter(
                    (x) => x.to === a.id && x.status === 'Baru' && !x.viewed && x.expires > Date.now(),
                  ).length,
                  'Paket baru',
                ],
              ] satisfies Stat[])
            : []),
        ]
  return (
    <>
      <Reflection />
      <section className="attention">
        <div className="inline">
          <Icon name="ClipboardList" size={17} />
          <strong>Perlu perhatian</strong>
        </div>
        <img src="/aset/tray.webp" alt="" />
        <div className="counters">
          {stats
            .filter(([path]) => permittedPage(a, path))
            .map(([path, value, label]) => (
              <button key={path} onClick={() => go(path)}>
                <b>{value}</b>
                <span>
                  {label}
                  <Icon name="ChevronRight" size={14} />
                </span>
              </button>
            ))}
        </div>
      </section>
      <Missing />
      {!r && <MailIssues />}
      <MenuGrid />
      {!r ? (
        <>
          <Trends />
          <div className="desktop-latest">
            <Latest />
          </div>
        </>
      ) : r === 5 ? (
        <Card
          title="Stok pusat"
          extra={
            <Link primary to="newOffer">
              Ajukan Penawaran
            </Link>
          }
        >
          {s.supply
            .filter((g) => g.supplier === a.id && g.product >= 0)
            .sort((x, y) => x.product - y.product)
            .map((g) => (
              <Row key={g.id} name={g.name} side={String(s.stock['0:' + g.product] ?? 0) + ' ' + g.unit} />
            ))}
        </Card>
      ) : (
        <div className="columns">
          {permittedPage(a, 'orders') && (
            <Card
              title={r === 1 ? 'Pesanan Masuk terbaru' : 'Pesanan terbaru'}
              extra={<Link to={r === 1 ? 'incoming' : 'orders'}>Lihat semua</Link>}
            >
              {orders.slice(0, 3).map((o) => (
                <Row
                  key={o.id}
                  name={'#' + o.id + ' · ' + (r === 1 ? s.accounts[o.buyer]!.name : sellerLabel(s, o))}
                  img={s.goods[o.lines[0]!.product]!.photo}
                  sub={fmt(o.time) + ' · ' + o.stage}
                  side={<strong>{currency(o.total)}</strong>}
                  to={'order/' + o.id}
                />
              ))}
              {!orders.length && <Empty>Belum ada pesanan.</Empty>}
            </Card>
          )}
          <Figures />
        </div>
      )}
    </>
  )
}

// Angka usaha dipisah dari Perlu perhatian supaya antrean kerja tidak bercampur dengan nominal.
function Figures() {
  const { s, a, run, go } = useScreen()
  const sales = s.orders.filter((o) => o.seller === a.id && o.shipped && !o.pos)
  const tills = s.orders.filter((o) => o.seller === a.id && o.pos && o.paid).length
  return (
    <Card
      title="Ringkasan usaha"
      extra={
        <button
          className="square"
          aria-label="Sembunyikan nominal"
          aria-pressed={!!a.hide}
          onClick={() => void run('profile.hide', { hide: !a.hide }, a.hide ? 'Nominal ditampilkan.' : 'Nominal disembunyikan.')}
        >
          <Icon name="Eye" />
        </button>
      }
    >
      <button className="figure-main" onClick={() => go('potential')}>
        <span>Potensi bulan ini</span>
        <b>{a.hide ? '••••••' : currency(potential(s, a.id))}</b>
      </button>
      {a.role === 1 && (
        <>
          <Row name="Transaksi tim" side={currency(sales.reduce((n, o) => n + sale(o).net, 0n))} />
          <Row name="Margin distribusi" side={currency(financials(s, a.id).distribution)} />
          <Row name="Voucher restok" to="voucher" side={currency(voucherBalance(s, a.id))} />
        </>
      )}
      <Row name="Penjualan POS" to="history" side={tills + ' transaksi'} />
      {a.role === 2 && permittedPage(a, 'team') && (
        <Row
          name="Anggota langsung"
          to="team"
          side={s.accounts.filter((x) => canMonitor(a, x)).length + ' orang'}
        />
      )}
    </Card>
  )
}

export function Latest({ full = false }: { full?: boolean }) {
  const { s, a } = useScreen()
  if (a.role !== 0) return null
  const activity = [
    ...messagesFor(s, a)
      .filter((m) => /^(order|application|member|podetail|sdetail|review)\//.test(m.route))
      .map((m) => ({
        name:
          m.text === 'Verifikasi' ? 'Bukti diterima · #' + m.route.split('/')[1] : m.title + ' · ' + m.text,
        at: m.time,
        to: m.route,
      })),
    ...s.moves
      .filter((m) => m.owner === a.id && permittedPage(a, 'inventory'))
      .map((m) => ({
        name: m.reason + ' · ' + s.goods[m.product]!.name + ' (' + (m.qty > 0 ? '+' : '') + m.qty + ')',
        at: m.time,
        to: 'inventory?tab=1',
      })),
    ...s.expenses
      .filter((e) => e.owner === a.id && permittedPage(a, 'finance'))
      .map((e) => ({ name: 'Pengeluaran · ' + e.note + (e.void ? ' (dibatalkan)' : ''), at: e.time, to: 'finance' })),
    ...s.purchases.flatMap((o) =>
      permittedPage(a, 'podetail')
        ? (o.history ?? []).map((h) => ({
            name: 'PO #' + o.id + ' · ' + h.event,
            at: h.at,
            to: 'podetail/' + o.id,
          }))
        : [],
    ),
  ].sort((a, b) => b.at - a.at)
  return (
    <Card
      title={full ? undefined : 'Aktivitas terbaru'}
      extra={full ? undefined : <Link to="ledger">Riwayat</Link>}
    >
      <More name="aktivitas" list={full ? activity : activity.slice(0, 3)}>
        {(entry, i) => (
          <Row
            key={i}
            icon={full ? 'History' : undefined}
            name={entry.name}
            to={entry.to}
            sub={fmt(entry.at) + ' · ' + clock(entry.at) + ' WIB'}
          />
        )}
      </More>
      {!activity.length && <Empty>Belum ada aktivitas.</Empty>}
    </Card>
  )
}
