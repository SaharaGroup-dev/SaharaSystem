import { useEffect, useRef, useState } from 'react'
import {
  canSeeMoney,
  canSeePhone,
  formatRp,
  type Branch,
  type Member,
  type Persona,
} from '../data/network'
import { Icon } from './Icons'
import { Avatar, ManagedBadge, MemberTagList, RoleBadge } from './UiPrimitives'

export type InspectorTarget =
  | { type: 'branch'; id: string }
  | { type: 'member'; id: number }

export type RoleMovePayload =
  | { kind: 'agent_leader'; memberId: number; targetBranchId: string; targetLeaderId: number }
  | { kind: 'agent_to_ind'; memberId: number }
  | { kind: 'leader_to_kc'; memberId: number }
  | { kind: 'leader_branch'; memberId: number; targetBranchId: string }
  | { kind: 'kc_toggle_hq'; branchId: string }
  | { kind: 'kc_replace'; branchId: string; newLeaderId: number }

interface InspectorDrawerProps {
  target: InspectorTarget | null
  canGoBack: boolean
  backLabel?: string
  branches: Branch[]
  members: Member[]
  persona: Persona
  onBack: () => void
  onClose: () => void
  onJump: (next: InspectorTarget) => void
  onApplyRoleMove: (payload: RoleMovePayload) => void
  onToast: (message: string) => void
}

/**
 * LACI PROFIL & PENEMPATAN — MUDAH KEMBALI & PINDAH JABATAN 1-LANGKAH
 * - Tumpukan riwayat (canGoBack -> tombol "← Kembali") agar user tidak tersesat saat menyelam.
 * - Tampilan profil tenang (HP, transaksi, pengundang, double status, binaan langsung).
 * - Tombol "Ubah Jabatan / Pindah" membuka mode fokus ringkas di dalam laci (1–2 klik, tanpa scroll cari form)
 *   untuk memindahkan Leader pemantau, afiliasi/independen, naik jadi KC, pindah cabang, atau alih ke Pusat.
 */
export function InspectorDrawer({
  target,
  canGoBack,
  backLabel,
  branches,
  members,
  persona,
  onBack,
  onClose,
  onJump,
  onApplyRoleMove,
  onToast,
}: InspectorDrawerProps) {
  const [moveMode, setMoveMode] = useState(false)
  const [moveKind, setMoveKind] = useState<string>('')
  const [pickedBranchId, setPickedBranchId] = useState<string>('')
  const [pickedLeaderId, setPickedLeaderId] = useState<number | ''>('')
  const closeBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    setMoveMode(false)
    setMoveKind('')
    setPickedBranchId('')
    setPickedLeaderId('')
    if (target) {
      const t = window.setTimeout(() => closeBtnRef.current?.focus(), 40)
      return () => window.clearTimeout(t)
    }
    return undefined
  }, [target])

  const open = target !== null
  const showMoney = canSeeMoney(persona)
  const showPhone = canSeePhone(persona)

  const branch = target?.type === 'branch' ? branches.find((b) => b.id === target.id) : undefined
  const member = target?.type === 'member' ? members.find((m) => m.id === target.id) : undefined

  const renderTopNav = () => (
    <div
      className="px-4 py-2.5 flex items-center justify-between gap-2"
      style={{ background: 'var(--paper-2)', borderBottom: '1px solid var(--line)' }}
    >
      {moveMode ? (
        <button type="button" className="btn-ghost min-h-[34px] px-1.5" onClick={() => setMoveMode(false)}>
          <Icon name="ArrowLeft" size={15} />
          <span>Kembali ke Profil</span>
        </button>
      ) : canGoBack ? (
        <button type="button" className="btn-ghost min-h-[34px] px-1.5 truncate" onClick={onBack}>
          <Icon name="ArrowLeft" size={15} />
          <span className="truncate">{backLabel ? `Kembali ke ${backLabel}` : 'Kembali'}</span>
        </button>
      ) : (
        <span className="text-[12px] font-semibold" style={{ color: 'var(--muted)' }}>
          {branch ? 'Info Cabang' : 'Profil Mitra'}
        </span>
      )}

      <button ref={closeBtnRef} type="button" className="btn btn-sm" onClick={onClose} aria-label="Tutup panel">
        <Icon name="X" size={14} />
        <span>Tutup</span>
      </button>
    </div>
  )

  const renderBranchContent = (b: Branch) => {
    const bm = members.filter((m) => m.branchId === b.id)
    const kc = bm.find((m) => m.role === 'KC')
    const lds = bm.filter((m) => m.role === 'LEADER')
    const ags = bm.filter((m) => m.role === 'AGEN_AFF')

    return (
      <>
        {renderTopNav()}

        <div className="px-4 py-3.5 flex items-center gap-3" style={{ borderBottom: '1px solid var(--line)' }}>
          <Avatar name={b.name} tone="br" size={38} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-[17px]">Cabang {b.name}</strong>
              {b.managedByHq && <ManagedBadge />}
            </div>
            <div className="text-[12.5px]" style={{ color: 'var(--muted)' }}>
              {b.city}
            </div>
          </div>
        </div>

        <div className="p-4 flex-1 overflow-y-auto flex flex-col gap-4">
          {showMoney && (
            <div className="grid grid-cols-2 gap-2.5 num">
              <div className="rounded-[12px] p-3" style={{ background: 'var(--paper-2)', border: '1px solid var(--line)' }}>
                <div className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
                  Distribusi Bulan Ini
                </div>
                <strong className="text-[15.5px] block mt-0.5">{formatRp(b.revenue)}</strong>
              </div>
              <div className="rounded-[12px] p-3" style={{ background: 'var(--paper-2)', border: '1px solid var(--line)' }}>
                <div className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
                  Tim &amp; Pemenuhan
                </div>
                <strong className="text-[15.5px] block mt-0.5">
                  {lds.length} Ld · {ags.length} Ag ({b.fulfillment}%)
                </strong>
              </div>
            </div>
          )}

          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--muted)' }}>
              Kepala Cabang
            </div>
            {kc ? (
              <button
                type="button"
                onClick={() => onJump({ type: 'member', id: kc.id })}
                className="w-full rounded-[11px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[var(--tint)]"
                style={{ background: 'var(--paper-2)', border: '1px solid var(--line)' }}
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[14px]">{kc.name}</div>
                  {showPhone && (
                    <div className="text-[12px] num" style={{ color: 'var(--muted)' }}>
                      {kc.phone}
                    </div>
                  )}
                </div>
                <Icon name="ChevronRight" size={15} style={{ color: 'var(--muted)' }} />
              </button>
            ) : (
              <span className="text-[12.5px]" style={{ color: 'var(--muted)' }}>
                Belum ditetapkan.
              </span>
            )}
          </div>

          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--muted)' }}>
              Leader ({lds.length})
            </div>
            <div className="flex flex-col gap-1.5">
              {lds.map((ld) => {
                const cnt = bm.filter((x) => x.parentId === ld.id).length
                return (
                  <button
                    key={ld.id}
                    type="button"
                    onClick={() => onJump({ type: 'member', id: ld.id })}
                    className="w-full rounded-[11px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[var(--tint)]"
                    style={{ background: 'var(--paper-2)', border: '1px solid var(--line)' }}
                  >
                    <span className="font-semibold text-[13.5px]">{ld.name}</span>
                    <span className="num text-[12px] inline-flex items-center gap-1" style={{ color: 'var(--muted)' }}>
                      <span>{cnt} agen</span>
                      <Icon name="ChevronRight" size={14} />
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {persona === 'admin' && (
          <div
            className="px-4 py-3 flex flex-wrap gap-2"
            style={{ borderTop: '1px solid var(--line)', background: 'var(--paper-2)' }}
          >
            <button
              type="button"
              className="btn-primary flex-1"
              onClick={() => onApplyRoleMove({ kind: 'kc_toggle_hq', branchId: b.id })}
            >
              <Icon name="ArrowLeftRight" size={14} />
              <span>{b.managedByHq ? 'Kembalikan ke Kepala Cabang' : 'Kelola Sementara oleh Pusat'}</span>
            </button>
          </div>
        )}
      </>
    )
  }

  const startMoveForMember = (m: Member) => {
    setMoveMode(true)
    if (m.role === 'AGEN_AFF') {
      setMoveKind('agent_leader')
      setPickedBranchId(m.branchId)
      const firstPeer = members.find(
        (x) => x.role === 'LEADER' && x.branchId === m.branchId && x.id !== m.parentId && x.status === 'Aktif',
      )
      setPickedLeaderId(firstPeer?.id ?? '')
    } else if (m.role === 'AGEN_IND') {
      setMoveKind('agent_leader')
      const defaultBr = branches[0]?.id ?? 'solo'
      setPickedBranchId(defaultBr)
      const firstLd = members.find((x) => x.role === 'LEADER' && x.branchId === defaultBr && x.status === 'Aktif')
      setPickedLeaderId(firstLd?.id ?? '')
    } else if (m.role === 'LEADER') {
      setMoveKind('leader_to_kc')
      const otherBr = branches.find((x) => x.id !== m.branchId)?.id ?? ''
      setPickedBranchId(otherBr)
      setPickedLeaderId('')
    } else if (m.role === 'KC') {
      setMoveKind('kc_toggle_hq')
      setPickedBranchId(m.branchId)
      const firstLd = members.find((x) => x.role === 'LEADER' && x.branchId === m.branchId && x.status === 'Aktif')
      setPickedLeaderId(firstLd?.id ?? '')
    }
  }

  const renderMoveScreen = (m: Member) => {
    const currentBranch = branches.find((x) => x.id === m.branchId)
    const currentParent = members.find((x) => x.id === m.parentId)

    const leadersInPickedBranch = members.filter(
      (x) =>
        x.role === 'LEADER' &&
        x.branchId === pickedBranchId &&
        x.id !== m.id &&
        x.id !== m.parentId &&
        x.status === 'Aktif',
    )

    const activeLeadersInOwnBranch = members.filter(
      (x) => x.role === 'LEADER' && x.branchId === m.branchId && x.status === 'Aktif',
    )

    const chosenLeader = typeof pickedLeaderId === 'number' ? members.find((x) => x.id === pickedLeaderId) : undefined
    const chosenBranch = branches.find((x) => x.id === pickedBranchId)
    const currentKC = members.find((x) => x.branchId === m.branchId && x.role === 'KC')

    const canSubmit =
      (moveKind === 'agent_leader' && Boolean(chosenLeader)) ||
      moveKind === 'agent_to_ind' ||
      moveKind === 'leader_to_kc' ||
      (moveKind === 'leader_branch' && Boolean(chosenBranch && chosenBranch.id !== m.branchId)) ||
      moveKind === 'kc_toggle_hq' ||
      (moveKind === 'kc_replace' && Boolean(chosenLeader))

    const submit = () => {
      if (!canSubmit) return
      if (moveKind === 'agent_leader' && chosenLeader) {
        onApplyRoleMove({
          kind: 'agent_leader',
          memberId: m.id,
          targetBranchId: pickedBranchId,
          targetLeaderId: chosenLeader.id,
        })
      } else if (moveKind === 'agent_to_ind') {
        onApplyRoleMove({ kind: 'agent_to_ind', memberId: m.id })
      } else if (moveKind === 'leader_to_kc') {
        onApplyRoleMove({ kind: 'leader_to_kc', memberId: m.id })
      } else if (moveKind === 'leader_branch' && chosenBranch) {
        onApplyRoleMove({ kind: 'leader_branch', memberId: m.id, targetBranchId: chosenBranch.id })
      } else if (moveKind === 'kc_toggle_hq' && currentBranch) {
        onApplyRoleMove({ kind: 'kc_toggle_hq', branchId: currentBranch.id })
      } else if (moveKind === 'kc_replace' && currentBranch && chosenLeader) {
        onApplyRoleMove({ kind: 'kc_replace', branchId: currentBranch.id, newLeaderId: chosenLeader.id })
      }
      setMoveMode(false)
    }

    // Dampak singkat 1 baris
    let impactText = ''
    if (moveKind === 'agent_leader' && chosenLeader) {
      const fromCnt = currentParent ? members.filter((x) => x.parentId === currentParent.id).length : 0
      const toCnt = members.filter((x) => x.parentId === chosenLeader.id).length
      impactText = currentParent
        ? `${currentParent.name}: ${fromCnt} → ${fromCnt - 1} Agen · ${chosenLeader.name}: ${toCnt} → ${toCnt + 1} Agen`
        : `${m.name} bergabung ke Cabang ${chosenBranch?.name ?? ''} di bawah ${chosenLeader.name} (${toCnt} → ${toCnt + 1} Agen)`
    } else if (moveKind === 'agent_to_ind') {
      impactText = `${m.name} dilepas dari Cabang ${currentBranch?.name ?? ''} dan bertransaksi langsung ke Pusat.`
    } else if (moveKind === 'leader_to_kc') {
      const ownAgentsCount = members.filter((x) => x.role === 'AGEN_AFF' && x.parentId === m.id).length
      const activePeer = members.find(
        (x) => x.branchId === m.branchId && x.role === 'LEADER' && x.id !== m.id && x.status === 'Aktif',
      )
      const receiverName = activePeer?.name ?? currentKC?.name
      impactText = `${m.name} memimpin Cabang ${currentBranch?.name ?? ''}${currentKC ? ` menggantikan ${currentKC.name}` : ''}${ownAgentsCount > 0 && receiverName ? ` · ${ownAgentsCount} agen dialihkan ke ${receiverName}` : ''}.`
    } else if (moveKind === 'leader_branch' && chosenBranch) {
      impactText = `${m.name} beserta tim binaannya dipindahkan ke Cabang ${chosenBranch.name}.`
    } else if (moveKind === 'kc_toggle_hq' && currentBranch) {
      impactText = currentBranch.managedByHq
        ? `Cabang ${currentBranch.name} dikembalikan aktif ke ${m.name}.`
        : `Cabang ${currentBranch.name} dikelola sementara oleh Pusat; akses ${m.name} ditangguhkan.`
    } else if (moveKind === 'kc_replace' && chosenLeader) {
      impactText = `${chosenLeader.name} diangkat menjadi Kepala Cabang ${currentBranch?.name ?? ''} menggantikan ${m.name}.`
    }

    const optionBtnStyle = (selected: boolean) => ({
      background: selected ? 'var(--tint)' : 'var(--paper)',
      border: `1.5px solid ${selected ? 'var(--green)' : 'var(--line-strong)'}`,
    })

    return (
      <>
        {renderTopNav()}

        <div className="p-4 flex-1 overflow-y-auto flex flex-col gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--green)' }}>
              Ubah Jabatan &amp; Penempatan
            </div>
            <h2 className="m-0 mt-0.5 text-[18px] font-bold">{m.name}</h2>
            <div className="text-[12.5px] mt-0.5" style={{ color: 'var(--muted)' }}>
              Saat ini: <strong style={{ color: 'var(--ink)' }}>{m.role === 'KC' ? 'Kepala Cabang' : m.role === 'LEADER' ? 'Leader' : m.role === 'AGEN_IND' ? 'Agen Independen' : 'Agen Terafiliasi'}</strong>
              {currentBranch ? ` · Cabang ${currentBranch.name}` : ' · Pusat'}
            </div>
          </div>

          {/* === PILIHAN 1-LANGKAH SESUAI PERAN === */}
          {(m.role === 'AGEN_AFF' || m.role === 'AGEN_IND') && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => setMoveKind('agent_leader')}
                  className="rounded-[12px] p-3.5 text-left"
                  style={optionBtnStyle(moveKind === 'agent_leader')}
                >
                  <strong className="text-[14px] block">
                    {m.role === 'AGEN_IND' ? 'Afiliasikan ke Cabang & Leader' : 'Pindahkan ke Leader / Cabang lain'}
                  </strong>
                  <span className="text-[12px]" style={{ color: 'var(--muted)' }}>
                    Pilih langsung tujuan penempatan di bawah.
                  </span>
                </button>

                {m.role === 'AGEN_AFF' && (
                  <button
                    type="button"
                    onClick={() => setMoveKind('agent_to_ind')}
                    className="rounded-[12px] p-3.5 text-left"
                    style={optionBtnStyle(moveKind === 'agent_to_ind')}
                  >
                    <strong className="text-[14px] block">Jadikan Agen Independen (Pusat)</strong>
                    <span className="text-[12px]" style={{ color: 'var(--muted)' }}>
                      Lepas dari cabang &amp; leader, transaksi langsung ke Pusat.
                    </span>
                  </button>
                )}
              </div>

              {moveKind === 'agent_leader' && (
                <div className="flex flex-col gap-3 pt-1">
                  <div>
                    <label htmlFor="move-branch-select" className="block text-[12px] font-semibold mb-1">
                      Cabang tujuan
                    </label>
                    <select
                      id="move-branch-select"
                      className="sel w-full"
                      value={pickedBranchId}
                      onChange={(e) => {
                        const nextBr = e.target.value
                        setPickedBranchId(nextBr)
                        const firstLd = members.find(
                          (x) => x.role === 'LEADER' && x.branchId === nextBr && x.id !== m.parentId && x.status === 'Aktif',
                        )
                        setPickedLeaderId(firstLd?.id ?? '')
                      }}
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          Cabang {b.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="text-[12px] font-semibold mb-1.5">Pilih Leader pemantau</div>
                    <div className="flex flex-col gap-1.5">
                      {leadersInPickedBranch.length > 0 ? (
                        leadersInPickedBranch.map((ld) => {
                          const cnt = members.filter((x) => x.parentId === ld.id).length
                          const selected = pickedLeaderId === ld.id
                          return (
                            <button
                              key={ld.id}
                              type="button"
                              onClick={() => setPickedLeaderId(ld.id)}
                              className="w-full rounded-[11px] px-3.5 py-2.5 text-left flex items-center justify-between gap-2"
                              style={optionBtnStyle(selected)}
                            >
                              <span className="font-semibold text-[13.5px]">{ld.name}</span>
                              <span className="num text-[12px]" style={{ color: 'var(--muted)' }}>
                                {cnt} agen
                              </span>
                            </button>
                          )
                        })
                      ) : (
                        <div className="text-[12.5px]" style={{ color: 'var(--muted)' }}>
                          Tidak ada Leader aktif lain di cabang ini.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {m.role === 'LEADER' && (
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setMoveKind('leader_to_kc')}
                className="rounded-[12px] p-3.5 text-left"
                style={optionBtnStyle(moveKind === 'leader_to_kc')}
              >
                <strong className="text-[14px] block">Angkat jadi Kepala Cabang {currentBranch?.name}</strong>
                <span className="text-[12px]" style={{ color: 'var(--muted)' }}>
                  Menggantikan {currentKC?.name ?? 'Kepala Cabang saat ini'} memimpin cabang.
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMoveKind('leader_branch')}
                className="rounded-[12px] p-3.5 text-left"
                style={optionBtnStyle(moveKind === 'leader_branch')}
              >
                <strong className="text-[14px] block">Pindahkan ke Cabang Lain</strong>
                <span className="text-[12px]" style={{ color: 'var(--muted)' }}>
                  Pindah penempatan operasional bersama tim binaan.
                </span>
              </button>

              {moveKind === 'leader_branch' && (
                <div>
                  <label htmlFor="move-leader-branch" className="block text-[12px] font-semibold mb-1">
                    Cabang tujuan
                  </label>
                  <select
                    id="move-leader-branch"
                    className="sel w-full"
                    value={pickedBranchId}
                    onChange={(e) => setPickedBranchId(e.target.value)}
                  >
                    {branches
                      .filter((b) => b.id !== m.branchId)
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          Cabang {b.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {m.role === 'KC' && currentBranch && (
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setMoveKind('kc_toggle_hq')}
                className="rounded-[12px] p-3.5 text-left"
                style={optionBtnStyle(moveKind === 'kc_toggle_hq')}
              >
                <strong className="text-[14px] block">
                  {currentBranch.managedByHq ? 'Aktifkan Kembali sebagai Kepala Cabang' : 'Alihkan Sementara ke Pusat'}
                </strong>
                <span className="text-[12px]" style={{ color: 'var(--muted)' }}>
                  {currentBranch.managedByHq
                    ? 'Cabang keluar dari pengelolaan Pusat dan kembali aktif.'
                    : 'Akses Kepala Cabang ditangguhkan sementara sampai pengganti ditunjuk.'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMoveKind('kc_replace')}
                className="rounded-[12px] p-3.5 text-left"
                style={optionBtnStyle(moveKind === 'kc_replace')}
              >
                <strong className="text-[14px] block">Tunjuk Leader Pengganti</strong>
                <span className="text-[12px]" style={{ color: 'var(--muted)' }}>
                  Angkat salah satu Leader aktif di Cabang {currentBranch.name}.
                </span>
              </button>

              {moveKind === 'kc_replace' && (
                <div className="flex flex-col gap-1.5">
                  <div className="text-[12px] font-semibold">Pilih Leader pengganti</div>
                  {activeLeadersInOwnBranch.map((ld) => (
                    <button
                      key={ld.id}
                      type="button"
                      onClick={() => setPickedLeaderId(ld.id)}
                      className="w-full rounded-[11px] px-3.5 py-2.5 text-left flex items-center justify-between"
                      style={optionBtnStyle(pickedLeaderId === ld.id)}
                    >
                      <span className="font-semibold text-[13.5px]">{ld.name}</span>
                      <span className="num text-[12px]" style={{ color: 'var(--muted)' }}>
                        {members.filter((x) => x.parentId === ld.id).length} agen
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PRATINJAU DAMPAK 1 BARIS */}
          {impactText && (
            <div
              className="rounded-[11px] px-3.5 py-2.5 text-[12.5px]"
              style={{ background: 'var(--paper-2)', border: '1px solid var(--line-strong)' }}
            >
              <strong className="block text-[11px] uppercase tracking-wider mb-0.5" style={{ color: 'var(--muted)' }}>
                Dampak Perubahan
              </strong>
              <span className="num">{impactText}</span>
            </div>
          )}
        </div>

        <div
          className="px-4 py-3 flex items-center gap-2"
          style={{ borderTop: '1px solid var(--line)', background: 'var(--paper-2)' }}
        >
          <button type="button" className="btn" onClick={() => setMoveMode(false)}>
            Batal
          </button>
          <button
            type="button"
            className="btn-primary flex-1"
            disabled={!canSubmit}
            style={{ opacity: canSubmit ? 1 : 0.45 }}
            onClick={submit}
          >
            <Icon name="Check" size={15} />
            <span>Simpan Perubahan</span>
          </button>
        </div>
      </>
    )
  }

  const renderMemberContent = (m: Member) => {
    if (moveMode && persona === 'admin') {
      return renderMoveScreen(m)
    }

    const b = branches.find((x) => x.id === m.branchId)
    const kc = b ? members.find((x) => x.branchId === b.id && x.role === 'KC') : undefined
    const parent = members.find((x) => x.id === m.parentId)
    const inviter = m.inviterId ? members.find((x) => x.id === m.inviterId) : undefined
    const showInviterNote = Boolean(m.role === 'LEADER' && inviter && inviter.role === 'LEADER')

    // Jika Leader sedang melihat profil Dian Sari (yang sudah jadi Leader), jangan tampilkan agen milik Dian Sari (PRD NET-01!)
    const children =
      persona === 'leader' ? [] : members.filter((x) => x.parentId === m.id)

    const tone = m.role === 'KC' ? 'kc' : m.role === 'LEADER' ? 'ld' : m.role === 'AGEN_IND' ? 'ind' : 'ag'

    return (
      <>
        {renderTopNav()}

        <div className="px-4 py-3.5 flex items-start gap-3" style={{ borderBottom: '1px solid var(--line)' }}>
          <Avatar name={m.name} tone={tone} size={40} />
          <div className="min-w-0 flex-1">
            <div className="font-bold text-[17px] leading-snug">{m.name}</div>
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
              <RoleBadge role={m.role} />
              <MemberTagList member={m} allMembers={members} persona={persona} showNormalActive />
            </div>
          </div>
        </div>

        <div className="p-4 flex-1 overflow-y-auto flex flex-col gap-4">
          {/* JEJAK HIERARKI BISA DIKLIK */}
          {persona !== 'leader' && (
            <nav
              aria-label="Jejak hierarki mitra"
              className="flex flex-wrap items-center gap-1 rounded-[10px] px-3 py-2 text-[12px]"
              style={{ background: 'var(--paper-2)', border: '1px solid var(--line)' }}
            >
              <span style={{ color: 'var(--muted)' }}>Pusat</span>
              {b && (
                <>
                  <Icon name="ChevronRight" size={12} style={{ color: 'var(--muted)' }} />
                  <button
                    type="button"
                    className="btn-ghost min-h-[24px] px-1 text-[12px]"
                    onClick={() => onJump({ type: 'branch', id: b.id })}
                  >
                    Cabang {b.name}
                  </button>
                </>
              )}
              {(m.role === 'LEADER' || m.role === 'AGEN_AFF') && kc && kc.id !== m.id && (
                <>
                  <Icon name="ChevronRight" size={12} style={{ color: 'var(--muted)' }} />
                  <button
                    type="button"
                    className="btn-ghost min-h-[24px] px-1 text-[12px]"
                    onClick={() => onJump({ type: 'member', id: kc.id })}
                  >
                    {kc.name}
                  </button>
                </>
              )}
              {m.role === 'AGEN_AFF' && parent && (
                <>
                  <Icon name="ChevronRight" size={12} style={{ color: 'var(--muted)' }} />
                  <button
                    type="button"
                    className="btn-ghost min-h-[24px] px-1 text-[12px]"
                    onClick={() => onJump({ type: 'member', id: parent.id })}
                  >
                    {parent.name}
                  </button>
                </>
              )}
              <Icon name="ChevronRight" size={12} style={{ color: 'var(--muted)' }} />
              <strong>{m.name}</strong>
            </nav>
          )}

          {/* PENJELASAN STATUS GANDA NET-01 (BILA LEADER JUGA DIPANTAU PENGUNDANGNYA) */}
          {showInviterNote && inviter && (
            <div
              className="rounded-[12px] p-3 text-[12.5px] flex items-center justify-between gap-2"
              style={{ background: 'var(--ld-bg)', border: '1px solid var(--ld-bd)', color: 'var(--ld-fg)' }}
            >
              <div>
                <strong>Status ganda jaringan:</strong> Sudah naik menjadi Leader, namun tetap dipantau oleh pengundangnya (<strong>{inviter.name}</strong>) tanpa nominal.
              </div>
              {persona !== 'leader' && (
                <button
                  type="button"
                  className="btn btn-sm shrink-0"
                  onClick={() => onJump({ type: 'member', id: inviter.id })}
                >
                  Lihat
                </button>
              )}
            </div>
          )}

          {/* DETAIL INTI */}
          <div className="flex flex-col">
            {[
              ['Cabang', b ? `Cabang ${b.name}` : 'Independen (Pusat)'],
              ['Pemantau', parent ? parent.name : m.role === 'KC' || m.role === 'AGEN_IND' ? 'Admin Pusat' : '—'],
              ...(showPhone ? [['Nomor HP', m.phone]] : []),
              [showMoney ? 'Transaksi Bulan Ini' : 'Pesanan Terverifikasi', showMoney ? formatRp(m.sales) : `${m.orders} pesanan`],
              ['Aktivitas Terakhir', m.lastActive],
              ['Bergabung', m.joined],
            ].map(([k, v]) => (
              <div
                key={k}
                className="flex items-center justify-between gap-3 py-2 text-[13px]"
                style={{ borderBottom: '1px solid var(--line)' }}
              >
                <span style={{ color: 'var(--muted)' }}>{k}</span>
                <strong className="num text-right">{v}</strong>
              </div>
            ))}
          </div>

          {/* ANGGOTA LANGSUNG */}
          {children.length > 0 && (
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--muted)' }}>
                {m.role === 'KC' ? `Leader di bawah ${m.name}` : `Agen di bawah ${m.name}`} ({children.length})
              </div>
              <div className="flex flex-col gap-1.5">
                {children.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onJump({ type: 'member', id: c.id })}
                    className="w-full rounded-[10px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[var(--tint)]"
                    style={{ background: 'var(--paper-2)', border: '1px solid var(--line)' }}
                  >
                    <span className="font-medium text-[13.5px] truncate">{c.name}</span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      <MemberTagList member={c} allMembers={members} persona={persona} />
                      <Icon name="ChevronRight" size={14} style={{ color: 'var(--muted)' }} />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div
          className="px-4 py-3 flex flex-wrap gap-2"
          style={{ borderTop: '1px solid var(--line)', background: 'var(--paper-2)' }}
        >
          {persona === 'admin' && (
            <button
              type="button"
              className="btn-primary flex-1"
              onClick={() => startMoveForMember(m)}
            >
              <Icon name="ArrowLeftRight" size={14} />
              <span>Ubah Jabatan / Pindah</span>
            </button>
          )}
          <button
            type="button"
            className="btn"
            onClick={() => onToast(`Simulasi: membuka profil lengkap ${m.name}.`)}
          >
            Profil Penuh
          </button>
        </div>
      </>
    )
  }

  return (
    <>
      <div className={`backdrop ${open ? 'open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Detail cepat mitra atau cabang"
        aria-hidden={!open}
        className={`drawer ${open ? 'open' : ''}`}
      >
        {branch && renderBranchContent(branch)}
        {member && renderMemberContent(member)}
      </aside>
    </>
  )
}
