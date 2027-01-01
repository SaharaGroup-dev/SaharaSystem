import { DateInput, dateText } from './controls'
import { Hierarchy } from './hierarchy'
import { newcomer, useMember } from './member-panel'
import { permittedPage } from '@ara/core/navigation'
import { SwitchView } from './admin'
import { sale, trend } from '@ara/core/finance'
import { useState } from 'react'
import { branchNames } from '@ara/core/catalog'
import {
  monitored,
  currency,
  day,
  ensure,
  fmt,
  lastPurchase,
  personas,
  stock,
  type Account,
} from '@ara/core/domain'
import { Card, dropdown, Face, Download, Empty, Field, Filter, Form, Icon, More, Row, Link, Tabs, useFilter, useScreen } from './ui'

const noHead = 'Belum ada Kepala Cabang'
export function SelectBranches({ initial, on }: { initial: string; on: (ids: string) => void }) {
  const { s } = useScreen()
  const [q, find] = useState(''),
    [ids, set] = useState(initial ? initial.split(',') : [])
  const branches = branchNames(s)
  const results = branches
    .map((name, i) => ({
      name,
      id: String(i),
      head: s.accounts.find((x) => x.role === 1 && x.branch === name && !x.replacedBy)?.name ?? noHead,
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
      {!results.length && <Empty kind="search">Cabang tidak ditemukan.</Empty>}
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
function NewBranch() {
  const { run } = useScreen()
  return (
    <Form
      submit="Buat cabang"
      on={(d) =>
        run(
          'branch.create',
          { branch: d.branch!, name: d.name!, phone: d.phone!, email: d.email!, address: d.address! },
          'Cabang dibuat. Tautan aktivasi dikirim ke email Kepala Cabang.',
          (id) => 'member/' + id,
          { raise: true },
        )
      }
    >
      <Field name="branch" label="Nama cabang" placeholder="Contoh: Solo" autoComplete="off" />
      <Field name="address" label="Alamat cabang" autoComplete="off" />
      <Field name="name" label="Nama Kepala Cabang" autoComplete="off" />
      <Field name="phone" label="Nomor WhatsApp" type="tel" inputMode="tel" autoComplete="off" />
      <Field name="email" label="Email" type="email" autoComplete="off" />
    </Form>
  )
}
export function Branches() {
  const { s, p, id, show, run } = useScreen()
  const member = useMember()
  const branches = branchNames(s)
  const [period, select] = useFilter('periode', day().slice(0, 7))
  const [section, switchPane] = useFilter('pane-' + id, '0')
  const pane = Number(section)
  if (p !== 'branch') return <Trends directory />
  const ids = [id]
  if (!branches[id]) return <Empty kind="search">Cabang tidak ditemukan.</Empty>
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
      k && (o.origin ?? o.seller) === k.id && !o.pos && day(o.time).startsWith(period) && o.stage !== 'Batal',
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
  const handled = branchOrders.filter((o) => o.shipped && o.seller === k?.id).length
  const growth = prev ? String(((total - prev) * 100n) / prev) + '%' : null
  const active = members.filter((x) => x.active && !x.archived)
  const redirected = s.orders.filter((o) => k && o.redirected && (o.origin ?? o.seller) === k.id)
  const max = Math.max(...points, 1)
  return (
    <>
      {member.panel}
      <section className="branch-head">
        <Face name={branches[id]!} />
        <div>
          <h2>{branches[id]}</h2>
          <small>
            {k?.name ?? noHead} · {active.length} mitra aktif
          </small>
        </div>
        <DateInput
          type="month"
          required
          aria-label="Periode cabang"
          value={period}
          onChange={(e) => select(e.target.value || day().slice(0, 7))}
        />
      </section>
      <section className="branch-overview">
        <div>
          <span>Distribusi ke tim</span>
          <strong>{currency(total)}</strong>
          <small>{growth ? growth + ' dari bulan lalu' : 'Belum ada pembanding'}</small>
        </div>
        <div>
          <span>Pesanan</span>
          <strong>{count.length}</strong>
          <small>{count.reduce((n, o) => n + sale(o).units, 0)} unit distribusi</small>
        </div>
        <div>
          <span>Terpenuhi oleh cabang</span>
          <strong>
            {branchOrders.length ? Math.round((100 * handled) / branchOrders.length) + '%' : '—'}
          </strong>
          <small>
            {branchOrders.length
              ? handled + ' dari ' + branchOrders.length + ' pesanan'
              : 'Belum ada pesanan'}
          </small>
        </div>
      </section>
      <Tabs
        items={['Ringkasan', 'Tim', 'Stok', 'Pengalihan']}
        index={pane}
        on={(i) => switchPane(String(i))}
      />
      {pane === 0 && (
        <>
          <section className="branch-pair">
            <div>
              <h2>Pesanan per minggu</h2>
              <div className="week-trend">
                {points.map((n, i) => (
                  <div key={i}>
                    <b>{n}</b>
                    <i style={{ height: Math.max(3, Math.round((72 * n) / max)) }} />
                    <small>Mg {i + 1}</small>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h2>Aktivitas bulan ini</h2>
              <Row name="Pembelian ke pusat" side={currency(channel(true))} />
              <Row name="Penjualan pribadi" side={currency(channel(false))} />
              <Row
                name="Pengalihan"
                side={branchOrders.filter((o) => o.redirected && o.seller === 0).length}
              />
              <Row
                name="Anggota baru"
                side={
                  members.filter((x) => x.joined && day(x.joined).startsWith(period) && x.role !== 1).length
                }
              />
            </div>
          </section>
          <Card title={k && !k.active ? 'Dalam pengelolaan pusat' : 'Kepala Cabang'}>
            <Row
              name={k?.name ?? noHead}
              sub={k?.address}
              side={k?.phone}
              current={k && k.id === member.current}
              on={k && (() => member.select(k))}
            />
            {k && (
              <button
                className="btn"
                onClick={() =>
                  show(
                    'Alih pengelolaan',
                    <Form
                      submit={k.active ? 'Kelola sementara' : 'Kembalikan penugasan'}
                      on={(d) => run('branch.toggle', { id: k.id, active: !k.active, note: d.note! }, undefined, undefined, { raise: true })}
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
                      on={(d) => run('branch.appoint', { former: k.id, head: Number(d.head), note: d.note! }, undefined, undefined, { raise: true })}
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
        </>
      )}
      {pane === 1 && (
        <>
          <dl className="module-stats">
            {[1, 2, 3].map((n) => (
              <div key={n}>
                <dt>{personas[n]}</dt>
                <dd>{members.filter((x) => x.role === n).length}</dd>
              </div>
            ))}
          </dl>
          <section className="branch-team">
            {members.map((x) => (
              <Row
                key={x.id}
                name={x.name}
                sub={personas[x.role]}
                current={x.id === member.current}
                on={() => member.select(x)}
              />
            ))}
            {!members.length && <Empty>Belum ada mitra di cabang ini.</Empty>}
          </section>
        </>
      )}
      {pane === 2 &&
        (k ? (
          <section className="branch-team">
            <h2>Stok cabang</h2>
            {s.goods.map((g) => (
              <Row key={g.id} img={g.photo} name={g.name} side={stock(s, k.id, g.id) + ' ' + g.unit} />
            ))}
          </section>
        ) : (
          <Empty>Belum ada kepala cabang.</Empty>
        ))}
      {pane === 3 && (
        <section className="branch-team">
          <More name="alih" list={redirected}>
            {(o) => (
              <Row key={o.id} name={'#' + o.id} sub={fmt(o.time)} side={o.stage} to={'order/' + o.id} />
            )}
          </More>
          {!redirected.length && <Empty>Belum ada pengalihan.</Empty>}
        </section>
      )}
    </>
  )
}
export function Directory({ members }: { members: Account[] }) {
  const { a, s, show, run, tab, compact, go } = useScreen()
  const { current, select: pick, panel } = useMember()
  const legacy = !a.role && tab >= 1 && tab <= 3
  const defaults = ['', '1', '2', 'agents'] as const
  const legacyRole = new URLSearchParams(location.search).get('role') ?? defaults[tab]
  const [q, search] = useFilter('q'),
    [branch, setBranch] = useFilter('branch'),
    [savedRole, choose] = useFilter('role'),
    [status, narrow] = useFilter('status'),
    // Semua Mitra dibuka sebagai hierarki. Halaman per peran dan Tim Saya tetap daftar.
    [mode, toggle] = useFilter('layout', !a.role && !legacy ? 'tree' : ''),
    [period, when] = useFilter('since')
  const [selection, select] = useState<number[]>([])
  const [group, view] = useFilter('team-tab', '0')
  const [pg, turn] = useFilter('page', '0')
  const batch = !a.role
  const role = legacy ? legacyRole : savedRole
  const agents = role === 'agents' || role === '3' || role === '4'
  const activeRole = agents ? 'agents' : role
  const unit = role === '1' ? 'kepala cabang' : role === '2' ? 'leader' : agents ? 'agen' : 'mitra'
  const constrained = !!(role || branch || status || period)
  const network = !!mode && !a.role && !q && !constrained
  function setRole(value: string) {
    turn('0')
    select([])
    if (legacy) go('members?tab=' + tab + '&role=' + value, true)
    else choose(value)
  }
  function reset() {
    setBranch('')
    narrow('')
    when('')
    setRole('')
  }
  const money = (x: Account) =>
    monitored(s, a, x).reduce(
      (n, o) => n + (o.paid && o.stage !== 'Batal' ? o.total - (o.refunded ?? 0n) : 0n),
      0n,
    )
  const fresh = (x: Account) => [3, 4].includes(x.role) && !lastPurchase(s, x) && newcomer(x)
  const filtered = members.filter(
    (x) =>
      [x.name, x.id, a.role === 2 ? '' : x.phone].join(' ').toLowerCase().includes(q.toLowerCase()) &&
      (!branch || x.branch === branch) &&
      (a.role !== 1 ||
        group === '0' ||
        (group === '1' && x.role === 2) ||
        (group === '2' && x.role === 3) ||
        (group === '3' && fresh(x))) &&
      (role === 'agents' ? x.role === 3 || x.role === 4 : !role || String(x.role) === role) &&
      (!status || status === (x.archived ? 'Arsip' : x.active ? 'Aktif' : 'Ditangguhkan')) &&
      (!period || (x.joined && day(x.joined).startsWith(period))),
  )
  const split = !a.role && agents
  const branches = branchNames(s)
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
        on={async (d) => {
          ensure(list.length, 'Pilih akun lebih dulu.')
          if (await run('account.active', { ids: list.map((x) => x.id), active, note: d.note! }, undefined, undefined, { raise: true })) select([])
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
  // Mengganti peran membuka tab lain, jadi keadaan panel disimpan supaya tidak menutup sendiri.
  const [filtering, openFilters] = useFilter('panel', '', 'members')
  const directoryFilters = (
    <>
      {!a.role && agents && (
        <select aria-label="Afiliasi agen" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="agents">Semua agen</option>
          <option value="3">Terafiliasi</option>
          <option value="4">Independen</option>
        </select>
      )}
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
    </>
  )
  const memberFilters = (
    <>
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
      <DateInput
        type="month"
        empty="Bulan bergabung"
        aria-label="Bulan bergabung"
        value={period}
        onChange={(e) => {
          turn('0')
          when(e.target.value)
        }}
      />
    </>
  )
  const exports = (
    <>
      <Download name="Tim" rows={filtered.map((x) => [x.name, personas[x.role], x.branch])} />
      {a.role === 1 && (
        <button className="link" onClick={() => toggle(mode ? '' : 'tree')}>
          {mode ? 'Tabel' : 'Hierarki'}
        </button>
      )}
    </>
  )
  const rows = (list: Account[]) =>
    list.map((x) => {
      const parent = s.accounts.find((m) => m.id === (x.assigned ?? x.inviter))
      const paid = a.role ? Math.max(0, ...monitored(s, a, x).map((o) => o.paid ?? 0)) : lastPurchase(s, x)
      return (
        <div className="member-select" key={x.id}>
          {batch && !x.archived && (
            <label className="pick">
              <input
                type="checkbox"
                aria-label={'Pilih ' + x.name}
                checked={selection.includes(x.id)}
                onChange={(e) =>
                  select(e.target.checked ? [...selection, x.id] : selection.filter((n) => n !== x.id))
                }
              />
            </label>
          )}
          <Row
            name={x.name}
            avatar={x.name}
            sub={
              mode && parent && parent.role !== 0
                ? (a.role ? '' : personas[x.role] + ' · ') + 'Di bawah ' + parent.name
                : [
                    personas[x.role],
                    !a.role ? x.branch || 'Pusat' : paid ? fmt(paid) : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')
            }
            side={
              <span className="side-tags">
                {newcomer(x) && <span className="tag">Baru</span>}
                {a.role === 1 ? (
                  currency(money(x))
                ) : (
                  <span className={'tag' + (x.active && !x.archived ? '' : ' warn')}>
                    {x.archived ? 'Arsip' : x.active ? 'Aktif' : 'Ditangguhkan'}
                  </span>
                )}
              </span>
            }
            current={x.id === current}
            on={() => pick(x)}
          />
        </div>
      )
    })
  return (
    <>
      {panel}
      <div className="team-search">
        <Filter
          value={q}
          on={(v) => {
            turn('0')
            search(v)
          }}
          placeholder={a.role ? 'Cari anggota' : 'Nama, HP, atau kode'}
        />
        {compact && !network && (
          <button
            className="square"
            aria-label="Filter"
            aria-expanded={!!filtering}
            data-on={!!(status || period || branch || role === '3' || role === '4') || undefined}
            onClick={() => openFilters(filtering ? '' : '1')}
          >
            <Icon name="ListFilter" size={19} />
          </button>
        )}
        {compact && (
          <button
            className="link"
            aria-label={a.role ? 'Ajukan calon' : 'Ajukan Mitra'}
            onClick={() => go('newInvite')}
          >
            + Ajukan
          </button>
        )}
        {!!a.role && !compact && (
          <Link primary to="newInvite">
            Ajukan calon
          </Link>
        )}
      </div>
      {compact && filtering && !network && (
        <div className="directory-panel">
          {directoryFilters}
          {memberFilters}
          {exports}
        </div>
      )}
      {!a.role && (
        <div className="directory-total">
          <h2 role="status">
            {filtered.length} {unit}
          </h2>
          {compact ? (
            <select
              className="member-view"
              aria-label="Tampilan mitra"
              value={mode ? 'tree' : ''}
              onChange={(e) => toggle(e.target.value)}
            >
              <option value="">Daftar</option>
              <option value="tree">Hierarki</option>
            </select>
          ) : (
            <div className="member-choices" role="group" aria-label="Tampilan mitra">
              <button aria-pressed={!mode} onClick={() => toggle('')}>
                Daftar
              </button>
              <button aria-label="Hierarki" aria-pressed={mode === 'tree'} onClick={() => toggle('tree')}>
                Hierarki · 2 panel
              </button>
              <button aria-pressed={mode === 'chart'} onClick={() => toggle('chart')}>
                Bagan
              </button>
            </div>
          )}
        </div>
      )}
      {a.role === 1 && (
        <Tabs
          items={['Semua', 'Leader', 'Agen terafiliasi', 'Baru bergabung']}
          index={Number(group)}
          on={(i) => {
            turn('0')
            view(String(i))
          }}
        />
      )}
      {!a.role && !network && (
        <div className="directory-roles">
          <div className="member-choices" role="group" aria-label="Peran mitra">
            {['Semua', 'Kepala Cabang', 'Leader', 'Agen'].map((label, i) => (
              <button
                key={label}
                aria-pressed={activeRole === defaults[i]}
                onClick={() => setRole(defaults[i]!)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      {!network && (
        <div className="directory-filter">
          {!compact && directoryFilters}
          {!compact && (
            <details name="member-tools" ref={dropdown}>
              <summary className="btn">Filter</summary>
              <div className="inline">
                {memberFilters}
                {a.role === 1 && exports}
              </div>
            </details>
          )}
          {!a.role && !compact && (
            <details className="package-actions" name="member-tools" ref={dropdown}>
              <summary className="btn">Tindakan</summary>
              <div className="inline">
                {permittedPage(a, 'pack') && <Link to="pack">Tawarkan paket</Link>}
                {permittedPage(a, 'packs') && <Link to="packs">Pantau paket</Link>}
                <Download name="Tim" rows={filtered.map((x) => [x.name, personas[x.role], x.branch])} />
              </div>
            </details>
          )}
          {!a.role &&
            constrained &&
            (filtered.length > 0 || status || period || branch || role === '3' || role === '4') && (
              <div className="active-criteria">
                {compact && branch && (
                  <button
                    onClick={() => {
                      setBranch('')
                      turn('0')
                    }}
                  >
                    {branch} ×
                  </button>
                )}
                {compact && (role === '3' || role === '4') && (
                  <button onClick={() => setRole('agents')}>
                    {role === '3' ? 'Terafiliasi' : 'Independen'} ×
                  </button>
                )}
                {status && (
                  <button
                    onClick={() => {
                      narrow('')
                      turn('0')
                    }}
                  >
                    {status} ×
                  </button>
                )}
                {period && (
                  <button
                    onClick={() => {
                      when('')
                      turn('0')
                    }}
                  >
                    Bergabung {dateText(period)} ×
                  </button>
                )}
                {!!filtered.length && (
                  <button className="link" onClick={reset}>
                    Hapus filter
                  </button>
                )}
              </div>
            )}
        </div>
      )}
      {a.role === 2 && (
        <button className="link" onClick={() => toggle(mode ? '' : 'tree')}>
          {mode ? 'Daftar' : 'Hierarki'}
        </button>
      )}
      {mode && !q ? (
        <Hierarchy
          members={filtered}
          chart={mode === 'chart' && !compact}
          current={current}
          select={pick}
        />
      ) : (
        <>
          {recent.length > 0 && page === 0 && (
            <>
              <div className="agent-subset">
                <h3>Baru bergabung</h3>
                <span>{recent.length} agen</span>
              </div>
              <Card>{rows(recent)}</Card>
            </>
          )}
          {recent.length > 0 && paged.length > 0 && page === 0 && (
            <div className="agent-subset">
              <h3>Agen lainnya</h3>
              <span>{paged.length} agen</span>
            </div>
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
              {!filtered.length &&
                (!a.role && (q || constrained) ? (
                  <div className="directory-empty" role="status">
                    {constrained
                      ? 'Tidak ada mitra yang cocok dengan filter ini.'
                      : 'Nama, nomor HP, atau kode tidak ditemukan.'}
                    {constrained ? (
                      <button className="link" onClick={reset}>
                        Hapus filter
                      </button>
                    ) : (
                      <button className="link" onClick={() => search('')}>
                        Hapus pencarian
                      </button>
                    )}
                  </div>
                ) : (
                  <Empty kind={q || constrained ? 'search' : 'none'}>
                    {q || constrained ? 'Tidak ada anggota yang cocok.' : 'Belum ada anggota.'}
                  </Empty>
                ))}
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
      )}
    </>
  )
}
export function Trends({ directory = false, report = false }: { directory?: boolean; report?: boolean }) {
  const [query, search] = useFilter('branch-name')
  const [view, change] = useFilter('branch-view', 'list')
  const [key, choose] = useFilter('metric', '0'),
    // Di awal bulan, "Bulan ini" baru berisi satu dua titik dan belum bisa dibaca sebagai tren.
    [range, pick] = useFilter('period', Number(day().slice(8)) < 7 ? '1' : '0'),
    [selected, select] = useFilter('branches'),
    { show, s, a, close, go } = useScreen()
  const metric = key === '1' ? 1 : 0,
    period = Number(range)
  const branches = branchNames(s)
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
    s.accounts.find((x) => x.role === 1 && x.branch === branches[i] && !x.replacedBy)?.name ?? noHead
  const growth = (i: number) => {
    const previous = scope.reduce((n, x) => n + metrics.data[x.i]!.previous[i]!, 0)
    return previous ? ((aggregate(i) / previous - 1) * 100).toFixed(1).replace('.', ',') + '%' : 'Belum ada pembanding'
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
  const [hover, setHover] = useState<number>()
  const activePoint = hover === undefined ? undefined : points[hover]
  function showDay(i: number) {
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
  const periodSelect = (
    <select aria-label="Periode" value={period} onChange={(e) => pick(e.target.value)}>
      {['Bulan ini', '7 hari terakhir', '14 hari terakhir'].map((x, i) => (
        <option key={x} value={i}>
          {x}
        </option>
      ))}
    </select>
  )
  const span = 604 / Math.max(1, points.length - 1)
  return (
    <>
      {directory && (
        <>
          <div className="spread">
            <h2>Performa cabang</h2>
            {periodSelect}
          </div>
          <div className="spread">
            {selector}
            {!a.role && (
              <button className="primary" onClick={() => show('Tambah cabang', <NewBranch />)}>
                Tambah cabang
              </button>
            )}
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
      {directory && (
        <>
          <div className="collection-tools">
            <Filter value={query} on={search} placeholder="Cari cabang atau nama" />
            <SwitchView label="cabang" view={view} change={change} />
          </div>
          <section aria-label="Daftar cabang" className={'branch-collection ' + view}>
            {visible.map(({ name, i }) => {
              const head = leader(i)
              const managed = !s.accounts.some(
                (a) => a.role === 1 && a.branch === name && a.active && !a.archived,
              )
              const value = metrics.data[i]!.totals[metric]!
              return (
                <button key={i} className="branch-entry" onClick={() => go('branch/' + i)}>
                  <Face name={name} />
                  <span>
                    <strong>{name}</strong>
                    <small>{managed ? 'Dalam pengelolaan pusat' : head}</small>
                  </span>
                  <span>
                    <b>{label(value)}</b>
                    <small>
                      {((100 * value) / (total || 1)).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%
                      dari total
                    </small>
                  </span>
                  <progress aria-label={'Kontribusi ' + name} max={total || 1} value={value} />
                </button>
              )
            })}
            {!visible.length &&
              (branches.length ? (
                <Empty kind="search">Cabang tidak ditemukan.</Empty>
              ) : (
                <Empty>Belum ada cabang.</Empty>
              ))}
          </section>
        </>
      )}
      <div className={report || directory ? '' : 'columns'}>
        <Card title="Tren transaksi" extra={!directory && periodSelect}>
          <div className="inline">
            <b className="big">{label(total)}</b>
            <span className="tag">{growth(metric).replace('%', '% dari sebelumnya')}</span>
          </div>
          <Tabs items={['Nilai', 'Pesanan']} index={metric} on={(n) => choose(String(n))} />
          <div className="plot" onPointerLeave={() => setHover(undefined)}>
            <svg
              className="chart"
              aria-label="Tren transaksi per hari"
              viewBox="0 0 624 150"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="area" x2="0" y2="1">
                  <stop stopColor="var(--accent)" stopOpacity=".28" />
                  <stop offset="1" stopColor="var(--accent)" stopOpacity=".02" />
                </linearGradient>
              </defs>
              {[20, 60, 100, 140].map((y) => (
                <path key={y} d={'M0 ' + y + 'h624'} stroke="var(--line)" strokeDasharray="4 5" />
              ))}
              <path d={line + 'V140 H10Z'} fill="url(#area)" />
              <path
                d={line}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="3.5"
                vectorEffect="non-scaling-stroke"
              />
              {activePoint && (
                <g
                  className="chart-pin"
                  style={{ transform: 'translate(' + activePoint[0] + 'px,' + activePoint[1] + 'px)' }}
                >
                  <line
                    y1={-activePoint[1]}
                    y2={140 - activePoint[1]}
                    stroke="var(--accent)"
                    strokeDasharray="3 3"
                  />
                  <circle r="5" fill="var(--paper)" stroke="var(--accent)" strokeWidth="3" />
                </g>
              )}
              {points.map(([x], i) => (
                <rect
                  key={x}
                  role="button"
                  tabIndex={0}
                  aria-label={dates[i] + ' · ' + label(data[i]!)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(undefined)}
                  onPointerEnter={() => setHover(i)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      showDay(i)
                    }
                    if (e.key === 'Escape') setHover(undefined)
                    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                      e.preventDefault()
                      const target =
                        e.key === 'ArrowRight'
                          ? e.currentTarget.nextElementSibling
                          : e.currentTarget.previousElementSibling
                      if (target instanceof SVGRectElement) target.focus()
                    }
                  }}
                  fill="transparent"
                  x={i ? x - span / 2 : 0}
                  width={
                    points.length === 1 ? 624 : i === 0 || i === points.length - 1 ? span / 2 + 10 : span
                  }
                  height={150}
                  onClick={() => showDay(i)}
                />
              ))}
            </svg>
            {hover !== undefined && activePoint && (
              <div
                className="chart-tip"
                role="tooltip"
                style={{
                  left: 'clamp(78px,' + (activePoint[0] / 624) * 100 + '%,calc(100% - 78px))',
                  top: (activePoint[1] / 150) * 100 + '%',
                }}
              >
                {dates[hover]}
                <strong>
                  {label(data[hover]!)}
                  {metric === 1 ? ' pesanan' : ''}
                </strong>
              </div>
            )}
          </div>
          <small className="spread">
            <span>{dates[0]}</span>
            {dates.length > 2 && dates[Math.floor(data.length / 2)]}
            {dates.length > 1 && <span>{dates.at(-1)}</span>}
          </small>
          {(report || directory) && (
            <details>
              <summary>Rincian angka</summary>
              <Row name="Total periode" side={label(total)} to="ledger" />
              {dates.map((date, i) => (
                <Row key={date} name={date} side={label(data[i]!)} />
              ))}
            </details>
          )}
        </Card>
        {report || directory ? null : (
          <Card title="Performa cabang" extra={<Link to="members?tab=0">Lihat cabang</Link>}>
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
    </>
  )
}
