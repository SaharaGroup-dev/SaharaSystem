import {
  matchesMemberFilter,
  type Branch,
  type Member,
  type Persona,
  type RoleFilter,
} from '../data/network'
import { FlatDirectory } from './FlatDirectory'
import { Icon } from './Icons'
import { EmptyState, ManagedBadge, MemberTagList, RoleScopeBanner, SearchField } from './UiPrimitives'

export type V4Scope =
  | { type: 'all' }
  | { type: 'ind' }
  | { type: 'branch'; id: string }

interface V4WorkspaceViewProps {
  branches: Branch[]
  scopedBranches: Branch[]
  members: Member[]
  scopedMembers: Member[]
  persona: Persona
  query: string
  roleFilter: RoleFilter
  scope: V4Scope
  onChangeScope: (next: V4Scope) => void
  onChangeQuery: (q: string) => void
  onChangeRole: (r: RoleFilter) => void
  onResetFilters: () => void
  onInspectBranch: (branchId: string) => void
  onInspectMember: (memberId: number) => void
  searchInputRef?: React.RefObject<HTMLInputElement | null>
}

/**
 * V4 · 2-PANEL WORKSPACE (DESKTOP) — DESAIN 2-PANEL SEBELUMNYA YANG DIPERHALUS
 * - Panel kiri ramping (228px) KHUSUS memilih cabang (Seluruh Mitra, Cabang, Agen Independen)
 *   tanpa menampilkan daftar nama Leader.
 * - Panel kanan utuh satu kolom vertikal tenang: Kepala Cabang (kartu hijau) ->
 *   Leader (kartu biru penuh jelas bisa diklik) -> daftar Agen di bawahnya.
 * - Semua double status terlihat utuh; detail HP/Rp & pindah jabatan 1-langkah ada di Laci Profil.
 */
export function V4WorkspaceView({
  branches,
  scopedBranches,
  members,
  scopedMembers,
  persona,
  query,
  roleFilter,
  scope,
  onChangeScope,
  onChangeQuery,
  onChangeRole,
  onResetFilters,
  onInspectBranch,
  onInspectMember,
  searchInputRef,
}: V4WorkspaceViewProps) {
  // === MODE LEADER (PRD 3.2: binaan langsung termasuk ex-agen yang sudah jadi Leader) ===
  if (persona === 'leader') {
    const list = scopedMembers.filter((m) =>
      matchesMemberFilter(m, {
        query,
        branchFilter: '',
        roleFilter: '',
        statusFilter: '',
        persona,
        branches,
        allMembers: members,
      }),
    )
    return (
      <div className="flex flex-col gap-4">
        <RoleScopeBanner persona={persona} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--ld-fg)' }}>
              Leader · Cabang Solo
            </div>
            <h1 className="m-0 mt-0.5 text-[20px] font-bold">Tim Langsung · Amelia Rani ({scopedMembers.length})</h1>
          </div>
          <div className="w-[240px]">
            <SearchField
              id="v4-leader-search"
              label="Cari binaan"
              value={query}
              placeholder="Cari nama..."
              onChange={onChangeQuery}
              inputRef={searchInputRef}
            />
          </div>
        </div>
        <FlatDirectory
          members={list}
          allMembers={members}
          branches={branches}
          persona={persona}
          query={query}
          grouped={false}
          onSelectMember={onInspectMember}
          onReset={onResetFilters}
        />
      </div>
    )
  }

  const effectiveScope: V4Scope =
    persona === 'kc' ? { type: 'branch', id: 'solo' } : scope

  const filteredAll = scopedMembers.filter((m) =>
    matchesMemberFilter(m, {
      query,
      branchFilter: '',
      roleFilter,
      statusFilter: '',
      persona,
      branches,
      allMembers: members,
    }),
  )

  return (
    <div>
      <RoleScopeBanner persona={persona} />

      <div className={persona === 'admin' ? 'v4-shell' : ''}>
        {/* PANEL KIRI RAMPING: KHUSUS PILIH CABANG (TANPA NAMA LEADER) */}
        {persona === 'admin' && (
          <aside className="v4-rail" aria-label="Pilih cabang">
            <button
              type="button"
              aria-current={effectiveScope.type === 'all' ? 'page' : undefined}
              onClick={() => onChangeScope({ type: 'all' })}
              className="v4-rail-item"
            >
              <span>Seluruh Mitra</span>
              <span className="num text-[12px]" style={{ color: 'var(--muted)' }}>
                {scopedMembers.length}
              </span>
            </button>

            <div
              className="px-3 pt-4 pb-1.5 text-[10.5px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--muted)' }}
            >
              Cabang ({scopedBranches.length})
            </div>

            <div className="flex flex-col gap-0.5">
              {scopedBranches.map((b) => {
                const cnt = scopedMembers.filter((m) => m.branchId === b.id).length
                const isCurrent = effectiveScope.type === 'branch' && effectiveScope.id === b.id

                return (
                  <button
                    key={b.id}
                    type="button"
                    aria-current={isCurrent ? 'page' : undefined}
                    onClick={() => onChangeScope({ type: 'branch', id: b.id })}
                    className="v4-rail-item"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <span>{b.name}</span>
                      {b.managedByHq && (
                        <span
                          className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                          style={{ background: 'var(--warn-bg)', color: 'var(--warn-fg)' }}
                        >
                          Pusat
                        </span>
                      )}
                    </span>
                    <span className="num text-[12px]" style={{ color: 'var(--muted)' }}>
                      {cnt}
                    </span>
                  </button>
                )
              })}
            </div>

            <div
              className="px-3 pt-4 pb-1.5 text-[10.5px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--muted)' }}
            >
              Langsung Pusat
            </div>
            <button
              type="button"
              aria-current={effectiveScope.type === 'ind' ? 'page' : undefined}
              onClick={() => onChangeScope({ type: 'ind' })}
              className="v4-rail-item"
            >
              <span>Agen Independen</span>
              <span className="num text-[12px]" style={{ color: 'var(--muted)' }}>
                {scopedMembers.filter((m) => m.role === 'AGEN_IND').length}
              </span>
            </button>
          </aside>
        )}

        {/* PANEL KANAN: RUANG BACA TENANG & BERHIERARKI JELAS */}
        <div className="min-w-0">
          {effectiveScope.type === 'all' && (
            <div className="flex flex-col gap-4">
              <div
                className="surface px-5 py-4 flex flex-col gap-3"
                style={{ background: 'var(--paper)' }}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h1 className="m-0 text-[20px] font-bold tracking-tight">
                    Seluruh Mitra ({scopedMembers.length})
                  </h1>
                  <div className="w-[260px]">
                    <SearchField
                      id="v4-all-search"
                      label="Cari di seluruh mitra"
                      value={query}
                      placeholder="Cari nama atau cabang..."
                      onChange={onChangeQuery}
                      inputRef={searchInputRef}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(
                    [
                      ['', `Semua (${scopedMembers.length})`],
                      ['KC', `Kepala Cabang (${scopedMembers.filter((m) => m.role === 'KC').length})`],
                      ['LEADER', `Leader (${scopedMembers.filter((m) => m.role === 'LEADER').length})`],
                      ['AGEN_AFF', `Agen (${scopedMembers.filter((m) => m.role === 'AGEN_AFF').length})`],
                      ['AGEN_IND', `Independen (${scopedMembers.filter((m) => m.role === 'AGEN_IND').length})`],
                    ] as [RoleFilter, string][]
                  ).map(([val, label]) => (
                    <button
                      key={val || 'all'}
                      type="button"
                      className="chip"
                      aria-pressed={roleFilter === val}
                      onClick={() => onChangeRole(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <FlatDirectory
                members={filteredAll}
                allMembers={members}
                branches={branches}
                persona={persona}
                query={query}
                onSelectMember={onInspectMember}
                onReset={onResetFilters}
              />
            </div>
          )}

          {effectiveScope.type === 'ind' && (
            <div className="flex flex-col gap-4">
              <div className="surface px-6 py-4">
                <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--ind-fg)' }}>
                  Langsung di bawah Pusat
                </div>
                <h1 className="m-0 mt-0.5 text-[20px] font-bold">
                  Agen Independen ({scopedMembers.filter((m) => m.role === 'AGEN_IND').length})
                </h1>
              </div>
              <FlatDirectory
                members={scopedMembers.filter((m) => m.role === 'AGEN_IND')}
                allMembers={members}
                branches={branches}
                persona={persona}
                query={query}
                grouped={false}
                onSelectMember={onInspectMember}
              />
            </div>
          )}

          {effectiveScope.type === 'branch' && (() => {
            const b = branches.find((x) => x.id === effectiveScope.id)
            if (!b) return <div className="surface"><EmptyState title="Cabang tidak ditemukan." /></div>
            const bm = scopedMembers.filter((m) => m.branchId === b.id)
            const kc = bm.find((m) => m.role === 'KC')
            const lds = bm.filter((m) => m.role === 'LEADER')
            const ags = bm.filter((m) => m.role === 'AGEN_AFF')

            return (
              <section className="surface p-6 flex flex-col gap-6">
                {/* HEADER CABANG: RINGKAS & TENANG */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h1 className="m-0 text-[22px] font-bold tracking-tight">Cabang {b.name}</h1>
                      {b.managedByHq && <ManagedBadge />}
                    </div>
                    <p className="m-0 mt-0.5 text-[13px] num" style={{ color: 'var(--muted)' }}>
                      {lds.length} leader · {ags.length} agen
                    </p>
                  </div>

                  <button type="button" className="btn" onClick={() => onInspectBranch(b.id)}>
                    Info Cabang
                  </button>
                </div>

                {/* TINGKAT 1 (DOMINAN): KARTU KEPALA CABANG */}
                {kc && (
                  <button
                    type="button"
                    onClick={() => onInspectMember(kc.id)}
                    className="w-full rounded-[15px] px-5 py-4 text-left flex items-center justify-between gap-4 hover:shadow-[var(--shadow-sm)]"
                    style={{
                      background: b.managedByHq ? 'var(--warn-bg)' : 'var(--tint)',
                      border: `1.5px solid ${b.managedByHq ? 'var(--warn-bd)' : 'var(--kc-bd)'}`,
                    }}
                  >
                    <div className="min-w-0">
                      <div
                        className="text-[11px] font-bold uppercase tracking-wider"
                        style={{ color: b.managedByHq ? 'var(--warn-fg)' : 'var(--kc-fg)' }}
                      >
                        {b.managedByHq ? 'Kepala Cabang · Dikelola Pusat' : 'Kepala Cabang'}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5">
                        <span className="text-[18px] font-bold">{kc.name}</span>
                        <MemberTagList member={kc} allMembers={members} persona={persona} />
                      </div>
                    </div>
                    <span
                      className="text-[12.5px] font-semibold inline-flex items-center gap-1 shrink-0"
                      style={{ color: b.managedByHq ? 'var(--warn-fg)' : 'var(--green)' }}
                    >
                      <span>Profil</span>
                      <Icon name="ChevronRight" size={16} />
                    </span>
                  </button>
                )}

                {/* TINGKAT 2 (KARTU LEADER JELAS BISA DIKLIK) & TINGKAT 3 (DAFTAR AGEN VERTIKAL RAPI) */}
                <div className="flex flex-col gap-5">
                  {lds.map((ld) => {
                    const ldAgs = ags.filter((a) => a.parentId === ld.id)
                    return (
                      <div key={ld.id} className="flex flex-col gap-2">
                        {/* KARTU LEADER PENUH */}
                        <button
                          type="button"
                          onClick={() => onInspectMember(ld.id)}
                          className="leader-card w-full rounded-[14px] px-4 py-3.5 text-left flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div
                              className="text-[11px] font-bold uppercase tracking-wider"
                              style={{ color: 'var(--ld-fg)' }}
                            >
                              Leader · {ldAgs.length} agen
                            </div>
                            <div className="flex flex-wrap items-center gap-2 mt-0.5">
                              <span className="text-[16px] font-bold">{ld.name}</span>
                              <MemberTagList member={ld} allMembers={members} persona={persona} />
                            </div>
                          </div>
                          <span
                            className="text-[12.5px] font-semibold inline-flex items-center gap-0.5 shrink-0"
                            style={{ color: 'var(--ld-fg)' }}
                          >
                            <span>Profil</span>
                            <Icon name="ChevronRight" size={15} />
                          </span>
                        </button>

                        {/* DAFTAR AGEN DI BAWAH LEADER */}
                        <div
                          className="ml-4 rounded-[13px] overflow-hidden"
                          style={{
                            background: 'var(--paper)',
                            border: '1px solid var(--line)',
                            borderLeftWidth: 3,
                            borderLeftColor: 'var(--ld-bd)',
                          }}
                        >
                          {ldAgs.length > 0 ? (
                            ldAgs.map((ag, idx) => (
                              <button
                                key={ag.id}
                                type="button"
                                onClick={() => onInspectMember(ag.id)}
                                className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-[var(--paper-2)]"
                                style={{ borderTop: idx > 0 ? '1px solid var(--line)' : undefined }}
                              >
                                <span className="font-medium text-[14.2px] truncate">{ag.name}</span>
                                <span className="flex items-center gap-2 shrink-0">
                                  <MemberTagList member={ag} allMembers={members} persona={persona} />
                                  <Icon name="ChevronRight" size={15} style={{ color: 'var(--muted)' }} />
                                </span>
                              </button>
                            ))
                          ) : (
                            <div className="px-4 py-3 text-[13px]" style={{ color: 'var(--muted)' }}>
                              Belum ada agen di bawah {ld.name}.
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            )
          })()}
        </div>
      </div>
    </div>
  )
}
