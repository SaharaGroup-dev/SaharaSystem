import { useState } from 'react'
import { log } from './audit'
import {
  appoint,
  canMonitor,
  ensure,
  personas,
  place,
  recomputeLeader,
  type Account,
  type State,
} from './domain'
import { Face, Field, Form, Icon, useScreen, useFilter } from './ui'
import { branches } from './fixtures'

const parent = (x: Account) => x.assigned ?? x.inviter
const available = (x: Account) => x.active && !x.archived
const team = (s: State, x: Account) =>
  s.accounts.filter(
    (m) => !m.archived && parent(m) === x.id && m.branch === x.branch && [2, 3].includes(m.role),
  )
const group = (x: Account) => (x.role === 4 ? 'Independen' : x.branch || 'Belum ditempatkan')
function choices(s: State, x: Account) {
  const options: {
    title: string
    impact: string
    run: (s: State, a: Account, m: Account, note: string) => void
  }[] = []
  const prev = s.accounts[parent(x) ?? 0]
  const loss =
    prev?.role === 2
      ? prev.name + ' · ' + team(s, prev).length + ' → ' + (team(s, prev).length - 1) + '. '
      : ''
  if (x.archived || x.replacedBy) return options
  if (x.role === 1)
    options.push({
      title: x.active ? 'Kelola sementara di pusat' : 'Kembalikan penugasan',
      impact: x.active
        ? 'Akses kepala cabang ditangguhkan. Stok dan rekening tetap pada pemiliknya.'
        : 'Akses kepala cabang dipulihkan.',
      run: (_s, _a, m) => {
        m.active = !m.active
        m.epoch++
      },
    })
  if (!available(x) && x.role !== 1) return options
  if (x.role === 3)
    options.push({
      title: 'Jadikan agen independen',
      impact: loss + 'Pesanan baru dilayani pusat. Keranjang dikosongkan.',
      run: (d, _a, m) => {
        const old = parent(m)
        ensure(!team(d, m).length, 'Alihkan anggota terlebih dahulu.')
        m.role = 4
        m.branch = ''
        m.branchOwner = undefined
        m.assigned = 0
        m.placed = Date.now()
        m.epoch++
        m.cart = {}
        for (const pack of d.packs) if (pack.to === m.id && pack.status === 'Baru') pack.status = 'Dibatalkan'
        recomputeLeader(d, old)
      },
    })
  for (const h of s.accounts.filter((y) => y.role === 1 && !y.replacedBy && !y.archived)) {
    const leaders = s.accounts.filter((y) => y.role === 2 && available(y) && y.branch === h.branch)
    if (h.active && x.role >= 3)
      for (const leader of leaders.filter((y) => y.id !== parent(x))) {
        const n = team(s, leader).length
        options.push({
          title: h.branch + ' · ' + leader.name,
          impact: loss + leader.name + ' · ' + n + ' → ' + (n + 1) + '. Keranjang dikosongkan.',
          run: (d, a, m) => place(d, a, m, h.branch, leader.id),
        })
      }
    if (x.role === 2 && h.active && h.branch !== x.branch) {
      const followers = team(s, x).filter((y) => y.role === 3)
      options.push({
        title: 'Pindahkan ke ' + h.branch,
        impact:
          followers.length +
          ' agen ikut pindah. Leader binaan tetap di cabang asal. Keranjang pihak yang pindah dikosongkan.',
        run: (d, a, m) =>
          place(
            d,
            a,
            m,
            h.branch,
            0,
            followers.map((y) => y.id),
          ),
      })
    }
    if (h.branch !== x.branch || !(x.id === h.id || x.role === 2)) continue
    for (const leader of leaders.filter((y) => y.bank && (x.role === 1 || x.id === y.id))) {
      const next = leaders.find((y) => y.id !== leader.id && parent(y) !== leader.id)
      options.push({
        title: 'Angkat ' + leader.name + ' sebagai Kepala Cabang',
        impact:
          h.name +
          ' dinonaktifkan. ' +
          team(s, leader).length +
          ' anggota dialihkan ke ' +
          (next?.name ?? 'pemantauan pusat') +
          '. Stok dan dokumen lama tetap di akun asal.',
        run: (d, a, _m, note) => {
          const old = d.accounts[h.id]!,
            head = d.accounts[leader.id]!,
            children = team(d, head)
          old.active = false
          appoint(d, a, old, head, note)
          for (const child of children) child.assigned = child.role === 2 ? 0 : (next?.id ?? 0)
          if (next) recomputeLeader(d, next.id)
        },
      })
    }
  }
  return options
}
function Profile({ member }: { member: Account }) {
  const { a, s, apply, go } = useScreen()
  const [path, set] = useState([member.id]),
    [edit, toggle] = useState(false),
    [index, choose] = useState(0)
  const x = s.accounts[path.at(-1)!]!
  if (!canMonitor(a, x)) return null
  const previous = s.accounts[path.at(-2) ?? -1]
  const options = a.role === 0 ? choices(s, x) : []
  const current = options[index]
  if (edit && current)
    return (
      <Form
        submit="Simpan perubahan"
        on={(data) => {
          apply((d, actor) => {
            const m = d.accounts[x.id]!
            ensure(
              actor.role === 0 &&
                canMonitor(actor, m) &&
                m.epoch === x.epoch &&
                m.role === x.role &&
                data.reason?.trim(),
              'Periksa akses, alasan dan versi profil.',
            )
            const action = choices(d, m)[index]
            ensure(
              action && action.title === current.title && action.impact === current.impact,
              'Penempatan berubah. Tinjau ulang.',
            )
            action.run(d, actor, m, data.reason!.trim())
            log(d, actor, action.title, m.name, { to: 'member/' + m.id, reason: data.reason })
          }, 'Penempatan diperbarui.')
        }}
      >
        <button type="button" className="link" onClick={() => toggle(false)}>
          Kembali ke profil
        </button>
        <label>
          Penugasan {x.name}
          <select value={index} onChange={(e) => choose(Number(e.target.value))}>
            {options.map((o, i) => (
              <option key={i} value={i}>
                {o.title}
              </option>
            ))}
          </select>
        </label>
        <p>{current.impact}</p>
        <Field name="reason" label="Alasan perubahan" />
      </Form>
    )
  const linked = s.accounts.filter(
    (m) =>
      m.id !== x.id &&
      canMonitor(a, m) &&
      !m.archived &&
      (m.id === parent(x) || parent(m) === x.id || (x.role === 1 && m.role === 2 && m.branch === x.branch)) &&
      m.role > 0 &&
      m.role <= 4,
  )
  return (
    <div className="org-profile">
      {previous && (
        <button className="link" onClick={() => set(path.slice(0, -1))}>
          Kembali ke {previous.name}
        </button>
      )}
      <h3>{x.name}</h3>
      <p>
        {personas[x.role]} · {group(x)}
      </p>
      {!!options.length && (
        <button
          className="primary"
          onClick={() => {
            choose(0)
            toggle(true)
          }}
        >
          Ubah jabatan / pindah
        </button>
      )}
      {linked.map((m) => (
        <button className="row" key={m.id} onClick={() => set([...path, m.id])}>
          {m.name} · {personas[m.role]}
        </button>
      ))}
      <button className="link" onClick={() => go('member/' + x.id)}>
        Profil lengkap
      </button>
    </div>
  )
}
export function Hierarchy({ members, chart }: { members: Account[]; chart: boolean }) {
  const { s, a, show, go, compact: preview } = useScreen()
  const compact = preview || window.matchMedia('(max-width:899px)').matches
  const [selected, pick] = useFilter(chart ? 'chart-scope' : 'network-scope')
  const [expanded, expand] = useState(!compact)
  const scope = members.filter((x) => x.role >= 1 && x.role <= 4 && canMonitor(a, x) && !x.replacedBy)
  const groups = [...new Set(scope.map(group))].sort(
    (x, y) => Number(x === 'Independen') - Number(y === 'Independen') || x.localeCompare(y),
  )
  const active = groups.includes(selected)
    ? selected
    : a.role
      ? groups[0]
      : !compact && !chart && !selected
        ? scope.find((x) => x.role === 1)?.branch || groups[0]
        : ''
  const rows = scope.filter((x) => group(x) === active)
  function node(x: Account) {
    const promoted = x.role === 2 && x.inviter !== undefined && s.accounts[x.inviter]?.role === 2
    const tags = [
      x.archived ? 'Arsip' : x.active ? 'Aktif' : x.role === 1 ? 'Dikelola pusat' : 'Ditangguhkan',
      x.verified === false && 'Belum buat sandi',
      x.joined && Date.now() - x.joined < 604800000 && 'Baru',
      promoted && (a.role === 2 ? 'Sudah jadi Leader' : 'Binaan ' + s.accounts[x.inviter!]!.name),
      x.restrictions?.some(
        (r) =>
          !r.revoked &&
          r.from <= new Date().toISOString().slice(0, 10) &&
          r.until >= new Date().toISOString().slice(0, 10),
      ) && 'Sanksi aktif',
    ].filter(Boolean)
    return (
      <button key={x.id} className="org-person" onClick={() => show('Profil mitra', <Profile member={x} />)}>
        <Face name={x.name} />
        <span className="org-name">
          <small>
            {personas[x.role]}
            {x.role === 2 && a.role !== 2
              ? ' · ' +
                scope.filter((m) => m.role === 3 && m.branch === x.branch && parent(m) === x.id).length +
                ' agen'
              : ''}
          </small>
          <strong>{x.name}</strong>
          <span className="org-tags">
            {tags
              .filter((tag) => tag !== 'Aktif')
              .map((tag) => (
                <small key={String(tag)}>{tag}</small>
              ))}
          </span>
        </span>
        <Icon name="ChevronRight" size={16} />
      </button>
    )
  }
  const visual = chart && !compact
  const leaders = rows.filter((x) => x.role === 2)
  const loose = rows.filter((x) => x.role === 4 || (x.role === 3 && !leaders.some((l) => l.id === parent(x))))

  const panels = !compact && !chart && !a.role
  const count = (g: string) => scope.filter((x) => group(x) === g).length
  const rail = (
    <div className="org-branches">
      {panels && (
        <button className="row" aria-pressed={!active} onClick={() => pick('*')}>
          <strong>Seluruh mitra</strong>
          <span>{scope.length}</span>
        </button>
      )}
      {groups.map((g) => (
        <button className="row" aria-pressed={active === g} key={g} onClick={() => pick(g)}>
          <span>{g === 'Independen' ? 'Agen independen' : g}</span>
          <strong>{count(g)}</strong>
        </button>
      ))}
    </div>
  )
  const picker = (
    <select aria-label="Lingkup cabang" value={active || ''} onChange={(e) => pick(e.target.value || '*')}>
      <option value="">Semua cabang</option>
      {groups.map((g) => (
        <option key={g} value={g}>
          {g === 'Independen' ? 'Agen independen' : 'Cabang ' + g}
        </option>
      ))}
    </select>
  )
  return (
    <div className={'org-layout ' + (panels ? 'panels' : '') + (visual ? ' visual' : '')}>
      {panels && rail}
      <section>
        {!a.role && !panels && (
          <div className="org-switch">
            {!!active && (
              <button className="link" onClick={() => pick('*')}>
                ← Semua cabang
              </button>
            )}
            {picker}
          </div>
        )}
        {!groups.length ? (
          <p>Belum ada mitra yang sesuai.</p>
        ) : !active ? (
          <>
            <div className="org-heading">
              <h3>Seluruh mitra</h3>
              <button className="link" onClick={() => expand(!expanded)}>
                {expanded ? 'Ringkas semua' : 'Buka semua'}
              </button>
            </div>
            <div className="org-root">
              <strong>Pusat</strong>
              <small>
                {groups.filter((g) => g !== 'Independen').length} cabang · {scope.length} mitra
              </small>
            </div>
            <div className="network-tree">
              {groups.map((g) => {
                const list = scope.filter((x) => group(x) === g)
                const heads = list.filter((x) => x.role === 1)
                const leads = list.filter((x) => x.role === 2)
                const unassigned = list.filter(
                  (x) => x.role === 4 || (x.role === 3 && !leads.some((l) => l.id === parent(x))),
                )
                return (
                  <section key={g} className="network-branch">
                    <button className="org-unit" onClick={() => pick(g)}>
                      <strong>{g === 'Independen' ? 'Agen independen' : g}</strong>
                      <small>
                        {leads.length} leader · {list.filter((m) => m.role >= 3).length} agen
                      </small>
                      <Icon name="ChevronRight" size={16} />
                    </button>
                    {expanded && (
                      <div className="network-people">
                        {heads.map(node)}
                        {leads.map((l) => (
                          <div key={l.id}>
                            {node(l)}
                            <div className="org-children">
                              {list.filter((x) => x.role === 3 && parent(x) === l.id).map(node)}
                            </div>
                          </div>
                        ))}
                        {unassigned.map(node)}
                      </div>
                    )}
                  </section>
                )
              })}
            </div>
          </>
        ) : (
          <>
            <div className="org-heading">
              <div>
                <h3>{active === 'Independen' ? 'Agen independen' : active}</h3>
                <small>
                  {active !== 'Independen' && a.role !== 2 ? leaders.length + ' leader · ' : ''}
                  {rows.filter((x) => x.role >= 3).length} agen
                </small>
              </div>
              {!a.role && branches.includes(active) && (
                <button className="link" onClick={() => go('branch/' + branches.indexOf(active))}>
                  Info cabang
                </button>
              )}
            </div>
            <div className="org-head">{rows.filter((x) => x.role === 1).map(node)}</div>
            <div className={visual ? 'org-chart' : 'org-teams'}>
              {leaders.map((x) => {
                const children = scope.filter(
                  (m) => m.role === 3 && m.branch === x.branch && parent(m) === x.id,
                )
                return (
                  <div key={x.id} className="org-team">
                    {node(x)}
                    {!!children.length &&
                      (compact ? (
                        <details className="org-agents">
                          <summary>Lihat {children.length} agen</summary>
                          <div className="org-children">{children.map(node)}</div>
                        </details>
                      ) : (
                        <div className="org-children">{children.map(node)}</div>
                      ))}
                  </div>
                )
              })}
            </div>
            {!!loose.length && (
              <div className="org-loose">
                {active !== 'Independen' && <h3>{a.role === 2 ? 'Binaan langsung' : 'Agen lainnya'}</h3>}
                {loose.map(node)}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}
