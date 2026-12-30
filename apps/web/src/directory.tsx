import { sale, trend } from './finance'
import { useState } from 'react'
import { branches, heads } from './fixtures'
import {
  appoint,
  monitored,
  currency,
  day,
  ensure,
  fmt,
  lastPurchase,
  personas,
  stock,
  notify,
  type Account,
} from './domain'
import { Card, Download, Empty, Field, Filter, Form, Row, Link, Tabs, useFilter, useScreen } from './ui'

export function SelectBranches({ initial, on }: { initial: string; on: (ids: string) => void }) {
  const { s } = useScreen()
  const [q, find] = useState(''),
    [ids, set] = useState(initial ? initial.split(',') : [])
  const results = branches
    .map((name, i) => ({
      name,
      id: String(i),
      head: s.accounts.find((x) => x.role === 1 && x.branch === name && !x.replacedBy)?.name ?? heads[i],
    }))
    .filter((x) => (x.name + ' ' + x.head).toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <Filter value={q} on={find} placeholder="Nama cabang atau penanggung jawab" />
      <p>{ids.length ? ids.length + ' dipilih' : 'Semua cabang'}</p>
      {results.map((x) => (
        <label key={x.id} className="check">
          <input
            type="checkbox"
            checked={ids.includes(x.id)}
            onChange={(e) => set(e.target.checked ? [...ids, x.id] : ids.filter((v) => v !== x.id))}
          />
          {x.name} · {x.head}
        </label>
      ))}
      {!results.length && <Empty>Cabang tidak ditemukan.</Empty>}
      <div className="inline">
        <button
          className="btn"
          onClick={() => {
            set([])
            find('')
          }}
        >
          Hapus Pilihan
        </button>
        <button className="primary" onClick={() => on(ids.length === branches.length ? '' : ids.join(','))}>
          Terapkan
        </button>
      </div>
    </>
  )
}
export function Branches() {
  const { s, p, id, show, apply } = useScreen()
  const [period, select] = useFilter('periode', day().slice(0, 7))
  if (p !== 'branch') return <Trends directory />
  const ids = [id]
  if (!branches[id]) return <Empty />
  const members = s.accounts.filter(
    (x) => x.role > 0 && x.role < 4 && ids.includes(branches.indexOf(x.branch)),
  )
  const headsInScope = members.filter((x) => x.role === 1)
  const orders = s.orders.filter(
    (x) => headsInScope.some((h) => x.seller === h.id) && x.paid && !x.pos && x.shipped,
  )
  const amount = (month: string) =>
    orders.filter((x) => day(x.paid!).startsWith(month)).reduce((n, x) => n + sale(x).net, 0n)
  const time = new Date((period || day().slice(0, 7)) + '-01T00:00:00Z')
  time.setUTCMonth(time.getUTCMonth() - 1)
  const prev = amount(day(time.getTime()).slice(0, 7)),
    total = amount(period)
  const count = orders.filter((x) => day(x.paid!).startsWith(period))
  const points = Array.from(
    { length: 5 },
    (_, i) => count.filter((o) => Math.floor((Number(day(o.paid!).slice(-2)) - 1) / 7) === i).length,
  )
  const k = headsInScope.find((x) => !x.replacedBy)
  const branchOrders = s.orders.filter(
    (o) =>
      k &&
      (o.origin ?? o.seller) === k.id &&
      !o.pos &&
      day(o.time).startsWith(period) &&
      o.stage !== 'Batal',
  )
  const channel = (buy: boolean) =>
    s.orders
      .filter(
        (o) =>
          k &&
          o.paid &&
          day(o.paid).startsWith(period) &&
          (buy ? o.buyer === k.id && o.seller === 0 : o.pos && o.seller === k.id),
      )
      .reduce((v, o) => v + sale(o).net, 0n)
  return (
    <>
      <div className="inline">
        <input
          type="month"
          aria-label="Periode cabang"
          value={period}
          onChange={(e) => select(e.target.value)}
        />
      </div>
      <Card title={branches[id]}>
        <Row name="Transaksi" side={currency(total)} />
        <Row name="Pembelian ke pusat" side={currency(channel(true))} />
        <Row name="Distribusi ke tim" side={currency(total)} />
        <Row name="Penjualan pribadi" side={currency(channel(false))} />
        <Row name="Unit distribusi" side={count.reduce((n, o) => n + sale(o).units, 0)} />
        <Row name="Pesanan" side={count.length} />
        <Row name="Pengalihan" side={branchOrders.filter((o) => o.redirected && o.seller === 0).length} />
        <Row
          name="Terpenuhi oleh cabang"
          side={
            branchOrders.length
              ? Math.round(
                  (100 * branchOrders.filter((o) => o.shipped && o.seller === k?.id).length) /
                    branchOrders.length,
                ) + '%'
              : 'Belum ada pesanan'
          }
        />
        <Row
          name="Anggota baru"
          side={members.filter((x) => x.joined && day(x.joined).startsWith(period) && x.role !== 1).length}
        />
        <Row name="Mitra aktif" side={members.filter((x) => x.active && !x.archived).length} />
        <Row
          name="Pertumbuhan"
          side={prev ? String(((total - prev) * 100n) / prev) + '%' : 'Belum ada pembanding'}
        />
        <details>
          <summary>Tren dan komposisi</summary>
          {points.map((v, i) => (
            <Row
              key={i}
              name={'Minggu ' + (i + 1)}
              side={
                <meter value={v} max={Math.max(...points, 1)}>
                  {v}
                </meter>
              }
            />
          ))}
          {[1, 2, 3].map((n) => (
            <Row key={n} name={personas[n]} side={members.filter((x) => x.role === n).length} />
          ))}
        </details>
      </Card>
      <Card title={k && !k.active ? 'Dalam pengelolaan pusat' : 'Kepala Cabang'}>
        <Row
          name={k?.name ?? heads[id]}
          sub={k?.address}
          side={k?.phone}
          to={k ? 'member/' + k.id : undefined}
        />
        {k && (
          <button
            className="btn"
            onClick={() =>
              show(
                'Alih pengelolaan',
                <Form
                  submit={k.active ? 'Kelola sementara' : 'Kembalikan penugasan'}
                  on={(d) => {
                    apply((draft, admin) => {
                      const h = draft.accounts[k.id]!
                      ensure(
                        admin.role === 0 && h.active === k.active && !h.archived && d.note,
                        'Periksa alasan dan status penugasan.',
                      )
                      h.active = !h.active
                      h.epoch++
                      draft.audit.unshift(
                        fmt(Date.now()) +
                          ' · ' +
                          h.name +
                          ' · ' +
                          (h.active ? 'Penugasan aktif' : 'Dikelola pusat') +
                          ' · ' +
                          d.note,
                      )
                      notify(draft, [admin.id], 'Perubahan penugasan', h.name, 'branch/' + id)
                    })
                  }}
                >
                  <p>
                    Rekening, barang dan dokumen lama tetap pada pemiliknya. Akses Kepala Cabang
                    dinonaktifkan selama peralihan.
                  </p>
                  <Field label="Alasan" name="note" />
                </Form>,
              )
            }
          >
            Alih pengelolaan
          </button>
        )}
        {k && !k.active && (
          <button
            className="btn"
            onClick={() =>
              show(
                'Tunjuk Kepala Cabang',
                <Form
                  submit="Tetapkan pengganti"
                  on={(d) => {
                    apply((draft, x) =>
                      appoint(draft, x, draft.accounts[k.id]!, draft.accounts[Number(d.head)]!, d.note!),
                    )
                  }}
                >
                  <Field
                    name="head"
                    label="Leader pengganti"
                    options={members
                      .filter((x) => x.role === 2 && x.active && !x.archived)
                      .map((x) => [String(x.id), x.name])}
                  />
                  <Field name="note" label="Catatan serah terima" />
                  <p>
                    Pesanan, stok pribadi, rekening dan voucher yang sudah terbit tetap pada pemiliknya.
                  </p>
                </Form>,
              )
            }
          >
            Tunjuk pengganti
          </button>
        )}
      </Card>
      <Card title="Leader dan Agen">
        {members
          .filter((x) => x.role !== 1)
          .map((x) => (
            <Row key={x.id} name={x.name} sub={personas[x.role]} to={'member/' + x.id} />
          ))}
        {!members.some((x) => x.role !== 1) && <Empty />}
      </Card>
      {k && (
        <>
          <Card title="Stok cabang">
            {s.goods.map((g) => (
              <Row key={g.id} name={g.name} side={stock(s, k.id, g.id)} />
            ))}
          </Card>
          <Card title="Pengalihan">
            {s.orders
              .filter((o) => o.redirected && (o.origin ?? o.seller) === k.id)
              .map((o) => (
                <Row key={o.id} name={'#' + o.id} side={o.stage} to={'order/' + o.id} />
              ))}
            {!s.orders.some((o) => o.redirected && (o.origin ?? o.seller) === k.id) && <Empty />}
          </Card>
        </>
      )}
    </>
  )
}
export function Directory({ members }: { members: Account[] }) {
  const { a, s, show, apply, tab } = useScreen()
  const [q, search] = useFilter('q'),
    [branch, setBranch] = useFilter('branch'),
    [role, choose] = useFilter('role'),
    [status, narrow] = useFilter('status'),
    [mode, toggle] = useFilter('mode'),
    [period, when] = useFilter('since')
  const [selection, select] = useState<number[]>([])
  const batch = !a.role && tab === 4
  const [group, view] = useFilter('team-tab', '0')
  const [pg, turn] = useFilter('page', '0')
  const money = (x: Account) =>
    monitored(s, a, x).reduce(
      (n, o) => n + (o.paid && o.stage !== 'Batal' ? o.total - (o.refunded ?? 0n) : 0n),
      0n,
    )
  const fresh = (x: Account) =>
    [3, 4].includes(x.role) && !lastPurchase(s, x) && !!x.joined && Date.now() - x.joined < 604800000
  const filtered = members.filter(
    (x) =>
      [x.name, x.id, a.role === 2 ? '' : x.phone].join(' ').toLowerCase().includes(q.toLowerCase()) &&
      (!branch || x.branch === branch) &&
      (a.role !== 1 ||
        group === '0' ||
        (group === '1' && x.role === 2) ||
        (group === '2' && x.role === 3) ||
        (group === '3' && fresh(x))) &&
      (!role || String(x.role) === role) &&
      (!status || status === (x.archived ? 'Arsip' : x.active ? 'Aktif' : 'Ditangguhkan')) &&
      (!period || (x.joined && day(x.joined).startsWith(period))),
  )
  const split = !a.role && tab === 3
  const branchIndex = (x: Account) => (x.branch ? branches.indexOf(x.branch) : branches.length)
  if (a.role === 1) filtered.sort((x, y) => Number(money(y) - money(x)))
  else if (!a.role) filtered.sort((x, y) => branchIndex(x) - branchIndex(y))
  const recent = split ? filtered.filter(fresh) : []
  const paged = split ? filtered.filter((x) => !fresh(x)) : filtered
  const page = Math.min(Number(pg) || 0, Math.max(0, Math.ceil(paged.length / 10) - 1))
  const visible = paged.slice(page * 10, page * 10 + 10)
  const chosen = filtered.filter((x) => selection.includes(x.id) && !x.archived)
  function update(active: boolean) {
    const list = chosen.filter((x) => x.active !== active)
    show(
      'Dampak perubahan',
      <Form
        submit="Terapkan"
        on={(d) => {
          if (
            apply((draft, admin) => {
              ensure(!admin.role && list.length && d.note, 'Periksa penerima dan alasan.')
              for (const x of list) {
                const current = draft.accounts[x.id]!
                ensure(
                  current.active === x.active &&
                    !current.replacedBy &&
                    !current.archived &&
                    current.id !== admin.id,
                  'Daftar berubah. Periksa ulang.',
                )
                current.active = active
                current.epoch++
                draft.audit.unshift(
                  current.name + ' · ' + (active ? 'Aktif' : 'Ditangguhkan') + ' · ' + d.note,
                )
              }
            })
          )
            select([])
        }}
      >
        <p>
          {list.length} akun akan {active ? 'diaktifkan' : 'ditangguhkan'}.{' '}
          {list.map((x) => x.name).join(', ')}
        </p>
        <Field name="note" label="Alasan" />
      </Form>,
    )
  }
  const rows = (list: Account[]) =>
    list.map((x) => {
      const parent = s.accounts.find((m) => m.id === (x.assigned ?? x.inviter))
      const paid = a.role ? Math.max(0, ...monitored(s, a, x).map((o) => o.paid ?? 0)) : lastPurchase(s, x)
      return (
        <div className="member-select" key={x.id}>
          {batch && !x.archived && (
            <input
              type="checkbox"
              aria-label={'Pilih ' + x.name}
              checked={selection.includes(x.id)}
              onChange={(e) =>
                select(e.target.checked ? [...selection, x.id] : selection.filter((n) => n !== x.id))
              }
            />
          )}
          <Row
            name={x.name}
            avatar={x.name}
            sub={
              mode && parent && parent.role !== 0
                ? 'Di bawah ' + parent.name
                : [
                    personas[x.role],
                    !a.role ? x.branch || 'Pusat' : paid ? fmt(paid) : fresh(x) ? 'Baru bergabung' : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')
            }
            side={
              a.role === 1 ? (
                currency(money(x))
              ) : (
                <span className="tag">{x.archived ? 'Arsip' : x.active ? 'Aktif' : 'Ditangguhkan'}</span>
              )
            }
            to={'member/' + x.id}
          />
        </div>
      )
    })
  return (
    <>
      <div className="team-search">
        <Filter
          value={q}
          on={(v) => {
            turn('0')
            search(v)
          }}
          placeholder={a.role ? 'Cari anggota' : 'Nama, HP, atau kode'}
        />
        {!!a.role && (
          <Link primary to="newInvite">
            Ajukan calon
          </Link>
        )}
      </div>
      {a.role === 1 && (
        <div className="tabs team-tabs">
          {['Semua', 'Leader', 'Agen terafiliasi', 'Baru bergabung'].map((name, i) => (
            <button
              key={name}
              aria-pressed={Number(group) === i}
              onClick={() => {
                turn('0')
                view(String(i))
              }}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      <div className="directory-filter">
        {!a.role && (
          <select
            aria-label="Cabang"
            value={branch}
            onChange={(e) => {
              setBranch(e.target.value)
              turn('0')
            }}
          >
            <option value="">Semua cabang</option>
            {branches.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        )}
        <details>
          <summary className="btn">Filter</summary>
          {!a.role && (tab === 3 || tab === 4) && (
            <div className="inline">
              <Link to="pack">Tawarkan paket</Link>
              <Link to="packs">Pantau paket</Link>
            </div>
          )}
          <div className="inline">
            {batch && (
              <select
                aria-label="Peran"
                value={role}
                onChange={(e) => {
                  turn('0')
                  choose(e.target.value)
                }}
              >
                <option value="">Semua peran</option>
                {personas.slice(1, 5).map((r, i) => (
                  <option value={i + 1} key={r}>
                    {r}
                  </option>
                ))}
              </select>
            )}
            <select
              aria-label="Status"
              value={status}
              onChange={(e) => {
                turn('0')
                narrow(e.target.value)
              }}
            >
              <option value="">Semua status</option>
              {['Aktif', 'Ditangguhkan', 'Arsip'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <input
              type="month"
              aria-label="Bulan bergabung"
              value={period}
              onChange={(e) => {
                turn('0')
                when(e.target.value)
              }}
            />
            {a.role !== 2 && (
              <Download name="Tim" rows={filtered.map((x) => [x.name, personas[x.role], x.branch])} />
            )}
            {a.role !== 2 && (
              <button className="link" onClick={() => toggle(mode ? '' : 'tree')}>
                {mode ? 'Tabel' : 'Hierarki'}
              </button>
            )}
          </div>
        </details>
      </div>
      {recent.length > 0 && page === 0 && (
        <>
          <h3>Baru bergabung</h3>
          <Card>{rows(recent)}</Card>
        </>
      )}
      {!a.role && (paged.length > 0 || !recent.length) && (
        <h3>
          {['Cabang', 'Kepala Cabang', 'Leader', 'Agen', 'Semua Mitra'][tab]} · {paged.length}
        </h3>
      )}
      {(paged.length > 0 || !recent.length) && (
        <Card
          title={
            a.role === 1 ? 'Peringkat cabang ' + a.branch : a.role === 2 ? 'Anggota langsung' : undefined
          }
        >
          {batch && chosen.length > 0 && (
            <div className="inline">
              <button className="btn" onClick={() => update(true)}>
                Aktifkan
              </button>
              <button className="btn" onClick={() => update(false)}>
                Tangguhkan
              </button>
            </div>
          )}
          {rows(visible)}
          {!filtered.length && <Empty />}
        </Card>
      )}
      {paged.length > 10 && (
        <div className="member-pages">
          {page > 0 && (
            <button className="btn" onClick={() => turn(String(page - 1))}>
              Sebelumnya
            </button>
          )}
          {(page + 1) * 10 < paged.length && (
            <button className="btn" onClick={() => turn(String(page + 1))}>
              Berikutnya
            </button>
          )}
        </div>
      )}
    </>
  )
}
export function Trends({ directory = false, report = false }: { directory?: boolean; report?: boolean }) {
  const [query, search] = useFilter('branch-name')
  const [key, choose] = useFilter('metric', '0'),
    [range, pick] = useFilter('period', '0'),
    [selected, select] = useFilter('branches'),
    { show, s, close } = useScreen()
  const metric = Number(key),
    period = Number(range)
  const scope = branches
    .map((name, i) => ({ name, i }))
    .filter((x) => !selected || selected.split(',').includes(String(x.i)))
  const metrics = trend(s, branches, period)
  const aggregate = (i: number) => scope.reduce((n, x) => n + metrics.data[x.i]!.totals[i]!, 0)
  const data = metrics.dates.map((_, i) =>
    scope.reduce((n, x) => n + metrics.data[x.i]!.daily[i]![metric]!, 0),
  )
  const active = s.accounts.filter(
    (a) => [2, 3].includes(a.role) && a.active && !a.archived && scope.some((b) => b.name === a.branch),
  ).length
  const leader = (i: number) =>
    s.accounts.find((x) => x.role === 1 && x.branch === branches[i] && !x.replacedBy)?.name ?? heads[i]
  const growth = (i: number) => {
    const previous = scope.reduce((n, x) => n + metrics.data[x.i]!.previous[i]!, 0)
    return previous ? ((aggregate(i) / previous - 1) * 100).toFixed(1) + '%' : 'Belum ada pembanding'
  }
  const total = aggregate(metric)
  const visible = scope.filter((x) =>
    (x.name + ' ' + leader(x.i)).toLowerCase().includes(query.toLowerCase()),
  )
  const selector = (
    <button
      className={directory ? 'btn' : 'highlight'}
      onClick={() =>
        show(
          'Pilih cabang',
          <SelectBranches
            initial={selected}
            on={(x) => {
              select(x)
              close()
            }}
          />,
        )
      }
    >
      {selected ? scope.length + ' cabang' : 'Semua cabang'}{' '}
      {!directory && <strong>{metric ? total.toLocaleString('id-ID') : currency(total)}</strong>}
    </button>
  )
  const rank = scope
    .map((x) => ({ ...x, value: metrics.data[x.i]!.totals[metric]! }))
    .sort((a, b) => b.value - a.value)
  const label = (x: number) => (metric ? x.toLocaleString('id-ID') : currency(x))
  const points = data.map(
    (v, i) =>
      [10 + (i * 604) / Math.max(1, data.length - 1), 140 - (121 * v) / Math.max(1, ...data)] as const,
  )
  const line = points.reduce((d, [x, y], i) => {
    if (!i) return 'M' + x + ' ' + y
    const [u, v] = points[i - 1]!,
      mid = (u + x) / 2
    return d + ' C' + mid + ' ' + v + ',' + mid + ' ' + y + ',' + x + ' ' + y
  }, '')
  const dates = metrics.dates.map((x) => fmt(x))
  return (
    <>
      {directory && (
        <>
          <div className="spread">
            <h2>Performa cabang</h2>
            {selector}
          </div>
          <section className="branch-summary">
            {['Nilai transaksi', 'Pesanan', 'Mitra aktif', 'Pertumbuhan'].map((name, i) => (
              <div key={i}>
                {name}
                <b>{[currency(aggregate(0)), aggregate(1), active, growth(0)][i]}</b>
              </div>
            ))}
          </section>
        </>
      )}
      <div className={report ? '' : 'columns'}>
        <Card
          title="Tren transaksi"
          extra={
            <select aria-label="Periode" value={period} onChange={(e) => pick(e.target.value)}>
              {['Bulan ini', '7 hari terakhir', '14 hari terakhir'].map((x, i) => (
                <option key={x} value={i}>
                  {x}
                </option>
              ))}
            </select>
          }
        >
          <div className="inline">
            <b className="big">{label(total)}</b>
            <span className="tag">{growth(metric)} vs sebelumnya</span>
          </div>
          <Tabs items={['Nilai', 'Pesanan', 'Unit']} index={metric} on={(n) => choose(String(n))} />
          <svg
            className="chart"
            aria-label="Tren transaksi per hari"
            viewBox="0 0 624 150"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="area" x2="0" y2="1">
                <stop stopColor="#68cfb1" stopOpacity=".43" />
                <stop offset="1" stopColor="#68cfb1" stopOpacity=".02" />
              </linearGradient>
            </defs>
            {[20, 60, 100, 140].map((y) => (
              <path key={y} d={'M0 ' + y + 'h624'} stroke="var(--line)" strokeDasharray="4 5" />
            ))}
            <path d={line + 'V140 H10Z'} fill="url(#area)" />
            <path
              d={line}
              fill="none"
              stroke="#008769"
              strokeWidth="3.5"
              vectorEffect="non-scaling-stroke"
            />
            {points.map(([x], i) => (
              <rect
                key={x}
                role="button"
                tabIndex={0}
                aria-label={dates[i]}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    show(
                      dates[i]!,
                      <>
                        {rank.map((x) => (
                          <Row
                            key={x.i}
                            name={x.name}
                            side={label(metrics.data[x.i]!.daily[i]![metric]!)}
                            to={'branch/' + x.i}
                          />
                        ))}
                      </>,
                    )
                  }
                }}
                fill="transparent"
                x={x - 10}
                width={21}
                height={150}
                onClick={() =>
                  show(
                    dates[i]!,
                    <>
                      {rank.map((x) => (
                        <Row
                          key={x.i}
                          name={x.name}
                          side={label(metrics.data[x.i]!.daily[i]![metric]!)}
                          to={'branch/' + x.i}
                        />
                      ))}
                    </>,
                  )
                }
              >
                <title>{dates[i]}</title>
              </rect>
            ))}
          </svg>
          <small className="spread">
            <span>{dates[0]}</span>
            {dates[Math.floor(data.length / 2)]}
            <span>{dates.at(-1)}</span>
          </small>
          <details>
            <summary>Rincian angka</summary>
            <Row name="Total periode" side={label(total)} to="ledger" />
            <small>
              Termasuk riwayat simulasi awal. Transaksi baru dihitung dari nilai produk neto yang diserahkan
              cabang.
            </small>
            {dates.map((date, i) => (
              <Row key={date} name={date} side={label(data[i]!)} />
            ))}
          </details>
        </Card>
        {report ? null : directory ? (
          <Card title="Kontribusi cabang">
            {rank.map((x) => (
              <Row
                key={x.i}
                name={x.name}
                side={
                  <>
                    <progress max={total || 1} value={x.value} />
                    <span>{((100 * x.value) / (total || 1)).toFixed(1)}%</span>
                  </>
                }
                to={'branch/' + x.i}
              />
            ))}
          </Card>
        ) : (
          <Card title="Performa cabang" extra={<Link to="members">Lihat cabang</Link>}>
            {selector}
            <small>{Math.min(3, rank.length)} cabang teratas</small>
            {rank.slice(0, 3).map(({ name, i, value }, index) => (
              <Row
                key={name}
                name={
                  <>
                    <span className="rank">{index + 1}</span>
                    {name}
                  </>
                }
                sub={leader(i)}
                side={<strong>{label(value)}</strong>}
                to={'branch/' + i}
              />
            ))}
          </Card>
        )}
      </div>
      {directory && (
        <>
          <div className="inline">
            <h2>Daftar cabang</h2>
            <Filter value={query} on={search} placeholder="Cari cabang atau Kepala Cabang" />
          </div>
          <div className="branch-grid">
            {visible.map((x) => (
              <Card key={x.i}>
                <Row
                  name={x.name}
                  sub={
                    !s.accounts.some((a) => a.role === 1 && a.branch === x.name && a.active && !a.archived)
                      ? 'Dalam pengelolaan pusat'
                      : leader(x.i)
                  }
                  to={'branch/' + x.i}
                />
              </Card>
            ))}
          </div>
          {!visible.length && <Empty>Cabang tidak ditemukan.</Empty>}
        </>
      )}
    </>
  )
}
