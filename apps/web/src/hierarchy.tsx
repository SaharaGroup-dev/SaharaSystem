import { useState } from 'react'
import { branchNames } from '@ara/core/catalog'
import { canMonitor, personas, type Account } from '@ara/core/domain'
import { group, parent } from '@ara/core/placement'
import { Marks, marks } from './member-panel'
import { Face, Icon, useScreen, useFilter } from './ui'

export function Hierarchy({
  members,
  chart,
  current,
  select,
}: {
  members: Account[]
  chart: boolean
  current?: number
  select: (x: Account) => void
}) {
  const { s, a, go, compact: preview } = useScreen()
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
    const tags = marks(x).filter((tag) => tag !== 'Aktif')
    const team = scope.filter((m) => m.role === 3 && m.branch === x.branch && parent(m) === x.id).length
    const about = [
      personas[x.role],
      x.role === 2 && a.role !== 2 && team + ' agen',
      promoted && (a.role === 2 ? 'Sudah jadi Leader' : 'Binaan ' + s.accounts[x.inviter!]!.name),
    ].filter(Boolean)
    return (
      <button
        key={x.id}
        className="org-person"
        aria-current={x.id === current || undefined}
        onClick={() => select(x)}
      >
        <Face name={x.name} />
        <span className="org-name">
          <strong>{x.name}</strong>
          <small>{about.join(' · ')}</small>
        </span>
        <span className="org-tags">
          <Marks list={tags} />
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
              {!a.role && branchNames(s).includes(active) && (
                <button className="link" onClick={() => go('branch/' + branchNames(s).indexOf(active))}>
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
