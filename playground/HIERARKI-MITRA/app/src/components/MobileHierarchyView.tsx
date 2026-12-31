import {
  ROLE_META,
  matchesMemberFilter,
  type Branch,
  type Member,
  type Persona,
} from '../data/network'
import { Icon } from './Icons'
import { EmptyState, HighlightText, ManagedBadge, MemberTagList, RoleScopeBanner } from './UiPrimitives'

export type MobileScope = 'all' | 'pusat' | string

interface MobileHierarchyViewProps {
  branches: Branch[]
  scopedBranches: Branch[]
  members: Member[]
  scopedMembers: Member[]
  persona: Persona
  query: string
  scope: MobileScope
  onChangeScope: (next: MobileScope) => void
  onChangeQuery: (q: string) => void
  onInspectBranch: (branchId: string) => void
  onInspectMember: (memberId: number) => void
  searchInputRef?: React.RefObject<HTMLInputElement | null>
}

/**
 * KHUSUS HP — TENANG, 1 DROPDOWN CABANG, KARTU LEADER JELAS, MUDAH KEMBALI
 * - Saat menyelam ke 1 cabang / Agen Independen, langsung tampil tombol besar "← Semua Cabang".
 * - Kepala Cabang, Leader, dan Agen semuanya tampil sebagai kartu/baris yang jelas bisa diketuk.
 * - Konten di permukaan daftar dijaga super bersih (tanpa Rp/HP/tanggal berulang); semua status ganda
 *   tampil utuh lewat MemberTagList.
 */
export function MobileHierarchyView({
  branches,
  scopedBranches,
  members,
  scopedMembers,
  persona,
  query,
  scope,
  onChangeScope,
  onChangeQuery,
  onInspectBranch,
  onInspectMember,
  searchInputRef,
}: MobileHierarchyViewProps) {
  const hasSearch = query.trim().length > 0

  // === MODE LEADER DI HP (PRD 3.2: binaan langsung + ex-agen yang sudah jadi Leader, tanpa Rp & HP) ===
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

        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
            Cabang Solo · Tim Anda
          </div>
          <h1 className="m-0 mt-0.5 text-[21px] font-bold tracking-tight">Amelia Rani</h1>
          <p className="m-0 mt-0.5 text-[13px]" style={{ color: 'var(--muted)' }}>
            {scopedMembers.length} anggota binaan langsung
          </p>
        </div>

        <div className="relative">
          <label htmlFor="mob-leader-find" className="sr-only">
            Cari binaan
          </label>
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }}>
            <Icon name="Search" size={16} />
          </span>
          <input
            ref={searchInputRef}
            id="mob-leader-find"
            type="search"
            value={query}
            onChange={(e) => onChangeQuery(e.target.value)}
            placeholder="Cari nama..."
            className="w-full min-h-[44px] rounded-[12px] pl-10 pr-10 text-[15px]"
            style={{ background: 'var(--paper)', border: '1px solid var(--line)' }}
          />
          {query && (
            <button
              type="button"
              aria-label="Hapus pencarian"
              onClick={() => onChangeQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-[8px] grid place-items-center"
              style={{ color: 'var(--muted)' }}
            >
              <Icon name="X" size={15} />
            </button>
          )}
        </div>

        <div
          className="rounded-[14px] overflow-hidden"
          style={{ background: 'var(--paper)', border: '1px solid var(--line)' }}
        >
          {list.length > 0 ? (
            list.map((ag, idx) => (
              <button
                key={ag.id}
                type="button"
                onClick={() => onInspectMember(ag.id)}
                className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 active:bg-[var(--tint)]"
                style={{ borderTop: idx > 0 ? '1px solid var(--line)' : undefined }}
              >
                <div className="min-w-0 flex flex-col gap-1">
                  <div className="font-semibold text-[15px] leading-snug truncate">
                    <HighlightText text={ag.name} query={query} />
                  </div>
                  <MemberTagList member={ag} allMembers={members} persona={persona} />
                </div>
                <Icon name="ChevronRight" size={16} style={{ color: 'var(--muted)' }} className="shrink-0" />
              </button>
            ))
          ) : (
            <EmptyState
              title="Binaan tidak ditemukan."
              detail="Ketik sebagian nama anggota binaan Anda."
              onReset={() => onChangeQuery('')}
            />
          )}
        </div>
      </div>
    )
  }

  const effectiveScope: MobileScope =
    persona === 'kc'
      ? 'solo'
      : scope === 'all' || scope === 'pusat' || scopedBranches.some((b) => b.id === scope)
        ? scope
        : 'all'

  const searchResults = hasSearch
    ? scopedMembers.filter((m) =>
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
    : []

  const totalInd = scopedMembers.filter((m) => m.role === 'AGEN_IND').length

  return (
    <div className="flex flex-col gap-4">
      <RoleScopeBanner persona={persona} />

      {/* === KONTROL ATAS BERSIH: 1 DROPDOWN CABANG + 1 CARI === */}
      <div className="flex flex-col gap-2.5">
        {persona === 'admin' ? (
          <div>
            <label
              htmlFor="mob-branch-select"
              className="block text-[11px] font-semibold uppercase tracking-wider mb-1 px-0.5"
              style={{ color: 'var(--muted)' }}
            >
              Cabang
            </label>
            <div className="relative">
              <select
                id="mob-branch-select"
                value={effectiveScope}
                onChange={(e) => {
                  onChangeQuery('')
                  onChangeScope(e.target.value)
                }}
                className="w-full min-h-[48px] rounded-[13px] pl-3.5 pr-10 text-[15.5px] font-bold appearance-none"
                style={{
                  background: 'var(--paper)',
                  border: '1.5px solid var(--line-strong)',
                  color: 'var(--ink)',
                  boxShadow: 'var(--shadow-xs)',
                }}
              >
                <option value="all">Semua Cabang ({scopedBranches.length} cabang)</option>
                {scopedBranches.map((b) => (
                  <option key={b.id} value={b.id}>
                    Cabang {b.name}{b.managedByHq ? ' · Pusat' : ''}
                  </option>
                ))}
                <option value="pusat">Agen Independen ({totalInd})</option>
              </select>
              <span
                className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--green)' }}
              >
                <Icon name="ChevronDown" size={18} />
              </span>
            </div>
          </div>
        ) : (
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
              Cabang Anda
            </div>
            <h1 className="m-0 mt-0.5 text-[22px] font-bold tracking-tight">Cabang Solo</h1>
          </div>
        )}

        <div className="relative">
          <label htmlFor="mob-global-search" className="sr-only">
            Cari nama mitra atau nomor HP
          </label>
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }}>
            <Icon name="Search" size={16} />
          </span>
          <input
            ref={searchInputRef}
            id="mob-global-search"
            type="search"
            value={query}
            onChange={(e) => onChangeQuery(e.target.value)}
            placeholder="Cari nama mitra..."
            autoComplete="off"
            className="w-full min-h-[44px] rounded-[12px] pl-10 pr-10 text-[15px]"
            style={{
              background: 'var(--paper-2)',
              border: '1px solid var(--line)',
            }}
          />
          {query && (
            <button
              type="button"
              aria-label="Hapus pencarian"
              onClick={() => onChangeQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-[8px] grid place-items-center"
              style={{ color: 'var(--muted)' }}
            >
              <Icon name="X" size={15} />
            </button>
          )}
        </div>
      </div>

      {/* =====================================================================
          KONDISI A: PENCARIAN AKTIF
          ===================================================================== */}
      {hasSearch ? (
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between px-0.5 text-[12.5px]" style={{ color: 'var(--muted)' }}>
            <span role="status" aria-atomic="true" className="num">
              Ditemukan <strong style={{ color: 'var(--ink)' }}>{searchResults.length}</strong> mitra untuk “{query.trim()}”
            </span>
            <button type="button" className="btn-ghost min-h-[36px] px-2 text-[12.5px]" onClick={() => onChangeQuery('')}>
              Tutup cari
            </button>
          </div>

          {searchResults.length > 0 ? (
            <div
              className="rounded-[14px] overflow-hidden"
              style={{ background: 'var(--paper)', border: '1px solid var(--line)' }}
            >
              {searchResults.map((m, idx) => {
                const b = branches.find((x) => x.id === m.branchId)
                const parent = members.find((x) => x.id === m.parentId)
                const pathLabel =
                  m.role === 'AGEN_IND'
                    ? 'Independen · Pusat'
                    : m.role === 'KC'
                      ? `Kepala Cabang · ${b?.name ?? ''}`
                      : m.role === 'LEADER'
                        ? `Cabang ${b?.name ?? ''} · KC ${parent?.name ?? ''}`
                        : `Cabang ${b?.name ?? ''} › ${parent?.name ?? ''}`

                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onInspectMember(m.id)}
                    className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 active:bg-[var(--tint)]"
                    style={{ borderTop: idx > 0 ? '1px solid var(--line)' : undefined }}
                  >
                    <div className="min-w-0 flex-1 flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <strong className="text-[15px] leading-snug">
                          <HighlightText text={m.name} query={query} />
                        </strong>
                        <MemberTagList member={m} allMembers={members} persona={persona} />
                      </div>
                      <div className="text-[12.5px] truncate" style={{ color: 'var(--muted)' }}>
                        {ROLE_META[m.role].short} · {pathLabel}
                      </div>
                    </div>
                    <Icon name="ChevronRight" size={16} style={{ color: 'var(--muted)' }} className="shrink-0" />
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="surface">
              <EmptyState
                title={`“${query.trim()}” tidak ditemukan.`}
                detail="Coba ketik nama mitra atau nama cabang."
                onReset={() => onChangeQuery('')}
              />
            </div>
          )}
        </section>
      ) : effectiveScope === 'all' ? (
        /* =====================================================================
           KONDISI B: SEMUA CABANG (DAFTAR TENANG — TANPA RP RAMAI)
           ===================================================================== */
        <section className="flex flex-col gap-5">
          <div>
            <div
              className="text-[11.5px] font-semibold uppercase tracking-wider mb-2 px-0.5"
              style={{ color: 'var(--muted)' }}
            >
              Daftar Cabang
            </div>

            <div
              className="rounded-[15px] overflow-hidden"
              style={{ background: 'var(--paper)', border: '1px solid var(--line)' }}
            >
              {scopedBranches.map((b, idx) => {
                const bm = scopedMembers.filter((m) => m.branchId === b.id)
                const kc = bm.find((m) => m.role === 'KC')
                const lCount = bm.filter((m) => m.role === 'LEADER').length
                const aCount = bm.filter((m) => m.role === 'AGEN_AFF').length

                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onChangeScope(b.id)}
                    className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 active:bg-[var(--tint)]"
                    style={{ borderTop: idx > 0 ? '1px solid var(--line)' : undefined }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-[15.5px] leading-snug">Cabang {b.name}</strong>
                        {b.managedByHq && <ManagedBadge compact />}
                      </div>
                      <div className="text-[13px] mt-0.5 truncate" style={{ color: 'var(--muted)' }}>
                        KC {kc?.name ?? '—'} ·{' '}
                        <span className="num">
                          {lCount} leader · {aCount} agen
                        </span>
                      </div>
                    </div>
                    <Icon name="ChevronRight" size={17} style={{ color: 'var(--muted)' }} className="shrink-0" />
                  </button>
                )
              })}
            </div>
          </div>

          {persona === 'admin' && (
            <div>
              <div
                className="text-[11.5px] font-semibold uppercase tracking-wider mb-2 px-0.5"
                style={{ color: 'var(--muted)' }}
              >
                Langsung di bawah Pusat
              </div>
              <button
                type="button"
                onClick={() => onChangeScope('pusat')}
                className="w-full rounded-[15px] px-4 py-3.5 text-left flex items-center justify-between gap-3 active:bg-[var(--tint)]"
                style={{ background: 'var(--paper)', border: '1px solid var(--line)' }}
              >
                <div>
                  <strong className="text-[15px] block">Agen Independen</strong>
                  <span className="text-[13px]" style={{ color: 'var(--muted)' }}>
                    {totalInd} agen tanpa cabang
                  </span>
                </div>
                <Icon name="ChevronRight" size={17} style={{ color: 'var(--muted)' }} />
              </button>
            </div>
          )}
        </section>
      ) : effectiveScope === 'pusat' ? (
        /* =====================================================================
           KONDISI C: AGEN INDEPENDEN (DENGAN TOMBOL KEMBALI LANGSUNG)
           ===================================================================== */
        <section className="flex flex-col gap-3.5">
          {persona === 'admin' && (
            <button
              type="button"
              onClick={() => onChangeScope('all')}
              className="btn self-start"
            >
              <Icon name="ArrowLeft" size={15} />
              <span>Semua Cabang</span>
            </button>
          )}

          <div
            className="rounded-[15px] overflow-hidden"
            style={{ background: 'var(--paper)', border: '1px solid var(--line)' }}
          >
            {scopedMembers
              .filter((m) => m.role === 'AGEN_IND')
              .map((ag, idx) => (
                <button
                  key={ag.id}
                  type="button"
                  onClick={() => onInspectMember(ag.id)}
                  className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 active:bg-[var(--tint)]"
                  style={{ borderTop: idx > 0 ? '1px solid var(--line)' : undefined }}
                >
                  <div className="min-w-0 flex flex-col gap-1">
                    <span className="font-semibold text-[15px] truncate">{ag.name}</span>
                    <MemberTagList member={ag} allMembers={members} persona={persona} />
                  </div>
                  <Icon name="ChevronRight" size={16} style={{ color: 'var(--muted)' }} className="shrink-0" />
                </button>
              ))}
          </div>
        </section>
      ) : (() => {
        /* =====================================================================
           KONDISI D: 1 CABANG TERPILIH
           - Tombol "← Semua Cabang" jelas di atas
           - Kartu Kepala Cabang (hijau, bisa diketuk)
           - Kartu Leader (biru, jelas berupa kartu bisa diketuk!)
           - Daftar Agen (putih, 1 baris bersih + semua double status terlihat)
           ===================================================================== */
        const b = branches.find((x) => x.id === effectiveScope)
        if (!b) return null
        const bm = scopedMembers.filter((m) => m.branchId === b.id)
        const kc = bm.find((m) => m.role === 'KC')
        const lds = bm.filter((m) => m.role === 'LEADER')
        const ags = bm.filter((m) => m.role === 'AGEN_AFF')

        return (
          <section className="flex flex-col gap-5">
            {/* TOMBOL KEMBALI LANGSUNG + INFO CABANG */}
            {persona === 'admin' && (
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onChangeScope('all')}
                  className="btn"
                >
                  <Icon name="ArrowLeft" size={15} />
                  <span>Semua Cabang</span>
                </button>
                <button
                  type="button"
                  onClick={() => onInspectBranch(b.id)}
                  className="btn-ghost min-h-[42px] px-2.5"
                >
                  Info Cabang
                </button>
              </div>
            )}

            {/* TINGKAT 1 (KARTU DOMINAN): KEPALA CABANG */}
            <button
              type="button"
              onClick={() => (kc ? onInspectMember(kc.id) : onInspectBranch(b.id))}
              className="w-full rounded-[16px] px-4 py-4 text-left flex items-center justify-between gap-3 active:opacity-95"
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
                <div className="text-[18.5px] font-bold tracking-tight leading-snug mt-0.5 truncate">
                  {kc?.name ?? 'Belum ditetapkan'}
                </div>
                <div className="text-[12.5px] num mt-0.5" style={{ color: 'var(--muted)' }}>
                  {lds.length} leader · {ags.length} agen
                </div>
              </div>
              <span
                className="text-[12px] font-semibold inline-flex items-center gap-0.5 shrink-0"
                style={{ color: b.managedByHq ? 'var(--warn-fg)' : 'var(--green)' }}
              >
                <span>Profil</span>
                <Icon name="ChevronRight" size={15} />
              </span>
            </button>

            {/* TINGKAT 2 (KARTU LEADER JELAS BISA DIKETUK) & TINGKAT 3 (AGEN TENANG) */}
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
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        <span className="text-[16px] font-bold leading-snug">{ld.name}</span>
                        <MemberTagList member={ld} allMembers={members} persona={persona} />
                      </div>
                    </div>
                    <span
                      className="text-[12px] font-semibold inline-flex items-center gap-0.5 shrink-0"
                      style={{ color: 'var(--ld-fg)' }}
                    >
                      <span>Profil</span>
                      <Icon name="ChevronRight" size={15} />
                    </span>
                  </button>

                  {/* DAFTAR AGEN — 1 BARIS TENANG, SEMUA DOUBLE STATUS KELIHATAN */}
                  <div
                    className="ml-3 rounded-[13px] overflow-hidden"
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
                          className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 active:bg-[var(--tint)]"
                          style={{ borderTop: idx > 0 ? '1px solid var(--line)' : undefined }}
                        >
                          <div className="min-w-0 flex-1 flex flex-col gap-1">
                            <span className="font-medium text-[14.5px] leading-snug truncate">
                              {ag.name}
                            </span>
                            <MemberTagList member={ag} allMembers={members} persona={persona} />
                          </div>
                          <Icon name="ChevronRight" size={15} style={{ color: 'var(--muted)' }} className="shrink-0" />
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
          </section>
        )
      })()}
    </div>
  )
}
