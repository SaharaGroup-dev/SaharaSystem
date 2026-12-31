import {
  type Branch,
  type Member,
  type Persona,
} from '../data/network'
import { Icon } from './Icons'
import { EmptyState, HighlightText, ManagedBadge, MemberTagList, RoleBadge } from './UiPrimitives'

interface FlatDirectoryProps {
  members: Member[]
  allMembers: Member[]
  branches: Branch[]
  persona: Persona
  query: string
  grouped?: boolean
  onSelectMember: (id: number) => void
  onReset?: () => void
}

const ROLE_ORDER: Record<Member['role'], number> = {
  KC: 1,
  LEADER: 2,
  AGEN_AFF: 3,
  AGEN_IND: 4,
}

/**
 * TABEL SELURUH MITRA — PEMISAH ANTAR CABANG TEGAS & KONTEN TENANG
 * - Setiap cabang dipisahkan menjadi blok tersendiri berjarak (gap-5) dengan tajuk cabang beraksen kiri.
 * - Tanpa avatar bulat berulang di 51 baris, tanpa nomor HP / nominal Rp berdesakan di tabel ringkas.
 * - Semua status pengecualian & double status ditampilkan utuh lewat MemberTagList.
 */
export function FlatDirectory({
  members,
  allMembers,
  branches,
  persona,
  query,
  grouped = true,
  onSelectMember,
  onReset,
}: FlatDirectoryProps) {
  if (!members.length) {
    return (
      <div className="surface">
        <EmptyState onReset={onReset} />
      </div>
    )
  }

  const branchOrder = (bid: string) => {
    if (bid === 'pusat') return branches.length + 1
    const idx = branches.findIndex((b) => b.id === bid)
    return idx === -1 ? branches.length : idx
  }

  const sorted = [...members].sort((a, b) => {
    if (grouped && a.branchId !== b.branchId) {
      return branchOrder(a.branchId) - branchOrder(b.branchId)
    }
    return ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || a.name.localeCompare(b.name)
  })

  const buckets = new Map<string, Member[]>()
  if (grouped && persona === 'admin') {
    for (const m of sorted) {
      const arr = buckets.get(m.branchId) ?? []
      arr.push(m)
      buckets.set(m.branchId, arr)
    }
  } else {
    buckets.set('__all', sorted)
  }

  return (
    <div className="flex flex-col gap-5">
      {Array.from(buckets.entries()).map(([bucketKey, items]) => {
        const b = branches.find((x) => x.id === bucketKey)
        const kc = allMembers.find((x) => x.branchId === bucketKey && x.role === 'KC')
        const accentColor =
          bucketKey === 'pusat'
            ? '#c87b16'
            : b?.managedByHq
              ? '#d96b1f'
              : 'var(--green)'

        return (
          <section key={bucketKey} className="surface">
            {/* TAJUK PEMISAH ANTAR CABANG YANG TEGAS */}
            {bucketKey !== '__all' && (
              <div
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-3"
                style={{
                  background: 'var(--paper-2)',
                  borderBottom: '1px solid var(--line)',
                  borderLeft: `4px solid ${accentColor}`,
                }}
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <strong className="text-[14.5px]">
                    {b ? `Cabang ${b.name}` : 'Agen Independen · Pusat'}
                  </strong>
                  {b && kc && (
                    <span className="text-[12.5px]" style={{ color: 'var(--muted)' }}>
                      KC: {kc.name}
                    </span>
                  )}
                  {b?.managedByHq && <ManagedBadge />}
                </div>
                <span className="num text-[12px] font-semibold" style={{ color: 'var(--muted)' }}>
                  {items.length} mitra
                </span>
              </div>
            )}

            {/* HEADER KOLOM RINGKAS (DESKTOP) */}
            <div
              className="dir-grid-clean d-only px-5 py-2 text-[11px] font-bold uppercase tracking-wider"
              style={{
                background: 'var(--paper)',
                borderBottom: '1px solid var(--line)',
                color: 'var(--muted)',
              }}
            >
              <span>Nama</span>
              <span>Peran</span>
              <span>Pemantau</span>
              <span>Status</span>
              <span className="sr-only">Aksi</span>
            </div>

            {/* BARIS MITRA SUPER BERSIH */}
            {items.map((m, idx) => {
              const parent = allMembers.find((x) => x.id === m.parentId)
              const supervisorLabel =
                m.role === 'KC'
                  ? 'Admin Pusat'
                  : m.role === 'AGEN_IND'
                    ? 'Langsung Pusat'
                    : parent
                      ? parent.name
                      : '—'

              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMember(m.id)}
                  className="dir-grid-clean w-full text-left px-5 py-3 transition-colors hover:bg-[var(--paper-2)]"
                  style={{ borderTop: idx > 0 ? '1px solid var(--line)' : undefined }}
                >
                  <div className="min-w-0 flex flex-wrap items-center gap-2">
                    <span className="font-medium text-[14px] truncate">
                      <HighlightText text={m.name} query={query} />
                    </span>
                    <span className="m-only">
                      <RoleBadge role={m.role} short />
                    </span>
                  </div>

                  <div className="d-only">
                    <RoleBadge role={m.role} short />
                  </div>

                  <div className="d-only text-[13px] truncate" style={{ color: 'var(--muted)' }}>
                    {supervisorLabel}
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    <MemberTagList member={m} allMembers={allMembers} persona={persona} showNormalActive />
                  </div>

                  <div className="justify-self-end" style={{ color: 'var(--muted)' }}>
                    <Icon name="ChevronRight" size={15} />
                  </div>
                </button>
              )
            })}
          </section>
        )
      })}
    </div>
  )
}
