import { useState } from 'react'
import {
  matchesMemberFilter,
  type Branch,
  type Member,
  type Persona,
  type RoleFilter,
} from '../data/network'
import { FlatDirectory } from './FlatDirectory'
import { Icon } from './Icons'
import { ManagedBadge, MemberTagList, RoleScopeBanner, SearchField } from './UiPrimitives'

export type V5Scope = 'all' | 'pusat' | string

interface V5OrgChartViewProps {
  branches: Branch[]
  scopedBranches: Branch[]
  members: Member[]
  scopedMembers: Member[]
  persona: Persona
  query: string
  roleFilter: RoleFilter
  scope: V5Scope
  onChangeScope: (next: V5Scope) => void
  onChangeQuery: (q: string) => void
  onInspectBranch: (branchId: string) => void
  onInspectMember: (memberId: number) => void
  onResetFilters: () => void
  searchInputRef?: React.RefObject<HTMLInputElement | null>
}

/**
 * V5 · BAGAN VISUAL JARINGAN (DESKTOP)
 * - Seluruh kartu cabang (dan Agen Independen) di tampilan Semua Cabang bisa diklik langsung.
 * - Saat menyelam ke 1 cabang atau Independen, tersedia tombol jelas "← Semua Cabang" agar mudah balik.
 * - Mode daftar "Seluruh Mitra" menampilkan pemisah tegas antar cabang (lewat FlatDirectory baru).
 * - Kartu bersih tanpa nomor HP/Rp ramai; semua double status tampil utuh lewat MemberTagList.
 */
export function V5OrgChartView({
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
  onInspectBranch,
  onInspectMember,
  onResetFilters,
  searchInputRef,
}: V5OrgChartViewProps) {
  const [showDir, setShowDir] = useState(false)
  const [hoveredLeaderId, setHoveredLeaderId] = useState<number | null>(null)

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
            <h1 className="m-0 mt-0.5 text-[20px] font-bold">Tim Langsung · Amelia Rani ({list.length})</h1>
          </div>
          <div className="w-[240px]">
            <SearchField
              id="v5-leader-search"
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

  const effectiveScope: V5Scope =
    persona === 'kc'
      ? 'solo'
      : scope === 'all' || scope === 'pusat' || scopedBranches.some((b) => b.id === scope)
        ? scope
        : 'all'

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

  const pickScope = (next: V5Scope) => {
    onChangeScope(next)
    setShowDir(false)
    setHoveredLeaderId(null)
  }

  const currentBranch =
    effectiveScope !== 'all' && effectiveScope !== 'pusat'
      ? branches.find((b) => b.id === effectiveScope)
      : undefined

  return (
    <div className="flex flex-col gap-4">
      <RoleScopeBanner persona={persona} />

      {/* 1 BARIS KONTROL ATAS: TOMBOL BALIK / DROPDOWN CABANG + PENGALIH BAGAN/TABEL */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {!showDir && persona === 'admin' && effectiveScope !== 'all' && (
            <button
              type="button"
              onClick={() => pickScope('all')}
              className="btn"
            >
              <Icon name="ArrowLeft" size={15} />
              <span>Semua Cabang</span>
            </button>
          )}

          {showDir ? (
            <h1 className="m-0 text-[21px] font-bold tracking-tight">Seluruh Mitra</h1>
          ) : persona === 'admin' ? (
            <div className="relative">
              <label htmlFor="v5-branch-select" className="sr-only">
                Pilih cabang untuk ditampilkan pada bagan
              </label>
              <select
                id="v5-branch-select"
                value={effectiveScope}
                onChange={(e) => pickScope(e.target.value)}
                className="sel min-w-[230px] pr-9 font-semibold appearance-none"
              >
                <option value="all">Semua Cabang ({scopedBranches.length} cabang)</option>
                {scopedBranches.map((b) => (
                  <option key={b.id} value={b.id}>
                    Cabang {b.name}
                    {b.managedByHq ? ' · Dikelola Pusat' : ''}
                  </option>
                ))}
                <option value="pusat">Agen Independen · Pusat</option>
              </select>
              <span
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--green)' }}
              >
                <Icon name="ChevronDown" size={16} />
              </span>
            </div>
          ) : (
            <h1 className="m-0 text-[21px] font-bold tracking-tight">Bagan Cabang Solo</h1>
          )}
        </div>

        <div className="seg" role="group" aria-label="Mode tampilan">
          <button type="button" aria-pressed={!showDir} onClick={() => setShowDir(false)}>
            <Icon name="Network" size={14} />
            <span>Bagan</span>
          </button>
          <button type="button" aria-pressed={showDir} onClick={() => setShowDir(true)}>
            <Icon name="LayoutList" size={14} />
            <span className="num">Seluruh Mitra ({scopedMembers.length})</span>
          </button>
        </div>
      </div>

      {/* MODE TABEL SELURUH MITRA — TERPISAH TEGAS PER CABANG */}
      {showDir ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="w-full max-w-[320px]">
              <SearchField
                id="v5-dir-search"
                label="Cari di seluruh mitra"
                value={query}
                placeholder="Cari nama atau cabang..."
                onChange={onChangeQuery}
                inputRef={searchInputRef}
              />
            </div>
            <span className="text-[12.5px] num" style={{ color: 'var(--muted)' }}>
              {filteredAll.length} mitra
            </span>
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
      ) : effectiveScope === 'pusat' ? (
        /* MODE AGEN INDEPENDEN DI V5 */
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="m-0 text-[20px] font-bold">Agen Independen</h2>
              <p className="m-0 mt-0.5 text-[13px]" style={{ color: 'var(--muted)' }}>
                Langsung di bawah Kantor Pusat tanpa Kepala Cabang atau Leader.
              </p>
            </div>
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
      ) : (
        /* MODE BAGAN VISUAL */
        <section className="surface">
          <div className="org-canvas">
            {effectiveScope === 'all' ? (
              <div className="flex flex-col items-center">
                {/* NODE PUSAT */}
                <div
                  className="rounded-[14px] px-5 py-3 text-center"
                  style={{
                    background: 'var(--green)',
                    color: 'var(--on-green)',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <div className="text-[10.5px] uppercase tracking-wider opacity-85 font-semibold">
                    Kantor Pusat
                  </div>
                  <div className="font-bold text-[15.5px] mt-0.5">Admin Pusat · Nadia Putri</div>
                </div>

                <div className="w-[2px] h-6" style={{ background: 'var(--line-strong)' }} />
                <div className="w-[70%] max-w-[820px] h-[2px] mb-5" style={{ background: 'var(--line-strong)' }} />

                {/* GRID KARTU CABANG — SELURUH KARTU BISA DIKLIK & BERSIH TIDAK RAME */}
                <div className="w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {scopedBranches.map((b) => {
                    const bm = scopedMembers.filter((m) => m.branchId === b.id)
                    const kc = bm.find((m) => m.role === 'KC')
                    const lds = bm.filter((m) => m.role === 'LEADER')
                    const ags = bm.filter((m) => m.role === 'AGEN_AFF')

                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => pickScope(b.id)}
                        className="branch-hub-card rounded-[15px] p-5 text-left flex flex-col gap-3"
                        style={{
                          borderTopColor: b.managedByHq ? '#d96b1f' : 'var(--green)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="text-[16.5px]">Cabang {b.name}</strong>
                            {b.managedByHq && <ManagedBadge compact />}
                          </div>
                          <Icon name="ChevronRight" size={17} style={{ color: 'var(--muted)' }} />
                        </div>

                        <div className="text-[13.5px]" style={{ color: 'var(--muted)' }}>
                          KC: <strong style={{ color: 'var(--ink)' }}>{kc?.name ?? '—'}</strong>
                        </div>

                        <div className="text-[12.5px] num pt-2.5 flex items-center justify-between" style={{ borderTop: '1px solid var(--line)', color: 'var(--muted)' }}>
                          <span>
                            {lds.length} leader · {ags.length} agen
                          </span>
                          <span className="font-semibold" style={{ color: 'var(--green)' }}>
                            Lihat bagan
                          </span>
                        </div>
                      </button>
                    )
                  })}

                  {/* KARTU AGEN INDEPENDEN — SELURUH KARTU BISA DIKLIK */}
                  <button
                    type="button"
                    onClick={() => pickScope('pusat')}
                    className="branch-hub-card rounded-[15px] p-5 text-left flex flex-col gap-3"
                    style={{ borderTopColor: '#c87b16' }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <strong className="text-[16.5px]">Agen Independen</strong>
                      <Icon name="ChevronRight" size={17} style={{ color: 'var(--muted)' }} />
                    </div>
                    <div className="text-[13.5px]" style={{ color: 'var(--muted)' }}>
                      Langsung di bawah Pusat
                    </div>
                    <div className="text-[12.5px] num pt-2.5 flex items-center justify-between" style={{ borderTop: '1px solid var(--line)', color: 'var(--muted)' }}>
                      <span>{scopedMembers.filter((m) => m.role === 'AGEN_IND').length} agen</span>
                      <span className="font-semibold" style={{ color: 'var(--ind-fg)' }}>
                        Lihat daftar
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            ) : currentBranch ? (() => {
              const b = currentBranch
              const bm = scopedMembers.filter((m) => m.branchId === b.id)
              const kc = bm.find((m) => m.role === 'KC')
              const lds = bm.filter((m) => m.role === 'LEADER')
              const ags = bm.filter((m) => m.role === 'AGEN_AFF')

              return (
                <div className="org-tree">
                  {/* TINGKAT 1: KEPALA CABANG (BERSIH & JELAS BISA DIKLIK) */}
                  <button
                    type="button"
                    onClick={() => (kc ? onInspectMember(kc.id) : onInspectBranch(b.id))}
                    className="org-card-adapt rounded-[16px] px-5 py-4 text-left flex flex-col gap-1.5 min-w-[300px] max-w-[360px] hover:shadow-[var(--shadow-md)]"
                    style={{
                      background: b.managedByHq ? 'var(--warn-bg)' : 'var(--tint)',
                      border: `1.5px solid ${b.managedByHq ? '#d96b1f' : 'var(--green)'}`,
                      boxShadow: 'var(--shadow-sm)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[11px] font-bold uppercase tracking-wider"
                        style={{ color: b.managedByHq ? 'var(--warn-fg)' : 'var(--kc-fg)' }}
                      >
                        {b.managedByHq ? 'Dikelola Pusat' : 'Kepala Cabang'} · {b.name}
                      </span>
                      <Icon name="ChevronRight" size={15} style={{ color: 'var(--muted)' }} />
                    </div>
                    <div className="text-[18px] font-bold tracking-tight">
                      {kc?.name ?? 'Belum ditetapkan'}
                    </div>
                    <div className="text-[12.5px] num" style={{ color: 'var(--muted)' }}>
                      {lds.length} leader · {ags.length} agen
                    </div>
                  </button>

                  <div className="w-[2px] h-7" style={{ background: 'var(--line-strong)' }} />

                  {/* TINGKAT 2: LEADER -> TINGKAT 3: AGEN (BERSIH, DOUBLE STATUS TERLIHAT) */}
                  <div className={`org-row ${lds.length <= 1 ? 'single' : ''}`}>
                    {lds.map((ld) => {
                      const ldAgs = ags.filter((a) => a.parentId === ld.id)
                      const dimmed = hoveredLeaderId !== null && hoveredLeaderId !== ld.id
                      return (
                        <div
                          key={ld.id}
                          className="org-col transition-opacity"
                          style={{ opacity: dimmed ? 0.48 : 1 }}
                          onMouseEnter={() => setHoveredLeaderId(ld.id)}
                          onMouseLeave={() => setHoveredLeaderId(null)}
                        >
                          <button
                            type="button"
                            onFocus={() => setHoveredLeaderId(ld.id)}
                            onBlur={() => setHoveredLeaderId(null)}
                            onClick={() => onInspectMember(ld.id)}
                            className="org-card-adapt leader-card rounded-[14px] px-4 py-3.5 text-left flex flex-col gap-1.5 min-w-[265px] max-w-[300px]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--ld-fg)' }}>
                                Leader · {ldAgs.length} agen
                              </span>
                              <Icon name="ChevronRight" size={15} style={{ color: 'var(--ld-fg)' }} />
                            </div>
                            <div className="text-[16px] font-bold">{ld.name}</div>
                            <MemberTagList member={ld} allMembers={members} persona={persona} />
                          </button>

                          <div className="org-ags">
                            {ldAgs.map((ag) => (
                              <button
                                key={ag.id}
                                type="button"
                                onClick={() => onInspectMember(ag.id)}
                                className="org-ag w-full rounded-[11px] px-3.5 py-2.5 text-left flex flex-col gap-1 hover:border-[var(--green)] hover:bg-[var(--tint)]"
                                style={{
                                  background: 'var(--paper)',
                                  border: '1px solid var(--line)',
                                  boxShadow: 'var(--shadow-xs)',
                                }}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-medium text-[13.8px] truncate">{ag.name}</span>
                                  <Icon name="ChevronRight" size={14} style={{ color: 'var(--muted)' }} />
                                </div>
                                <MemberTagList member={ag} allMembers={members} persona={persona} />
                              </button>
                            ))}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })() : null}
          </div>
        </section>
      )}
    </div>
  )
}
