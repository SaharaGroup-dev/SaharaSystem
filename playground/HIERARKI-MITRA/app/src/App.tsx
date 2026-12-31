import { useCallback, useEffect, useRef, useState } from 'react'
import {
  INITIAL_BRANCHES,
  INITIAL_MEMBERS,
  getScopedBranches,
  getScopedMembers,
  type Branch,
  type DesignVersion,
  type Member,
  type Persona,
  type RoleFilter,
  type UndoRecord,
} from './data/network'
import { Icon } from './components/Icons'
import { InspectorDrawer, type InspectorTarget, type RoleMovePayload } from './components/InspectorDrawer'
import { MobileHierarchyView, type MobileScope } from './components/MobileHierarchyView'
import { StudioBar } from './components/StudioBar'
import { V4WorkspaceView, type V4Scope } from './components/V4WorkspaceView'
import { V5OrgChartView, type V5Scope } from './components/V5OrgChartView'

export function App() {
  const [isNarrowViewport, setIsNarrowViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 920 : false,
  )
  const [version, setVersion] = useState<DesignVersion>('v4')
  const [persona, setPersona] = useState<Persona>('admin')
  const [dark, setDark] = useState(false)

  // Live editable network state (isolated playground simulation with Undo)
  const [branches, setBranches] = useState<Branch[]>(() => INITIAL_BRANCHES)
  const [members, setMembers] = useState<Member[]>(() => INITIAL_MEMBERS)
  const [undoRecord, setUndoRecord] = useState<UndoRecord | null>(null)

  // Shared subject continuity across V4 <-> V5 <-> Khusus HP
  const [v4Scope, setV4Scope] = useState<V4Scope>({ type: 'branch', id: 'solo' })
  const [v5Scope, setV5Scope] = useState<V5Scope>('all')
  const [mobileScope, setMobileScope] = useState<MobileScope>('all')

  // Shared filters
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('')

  // Inspector drawer + navigation history stack (agar mudah "← Kembali" saat menyelam)
  const [inspectorStack, setInspectorStack] = useState<InspectorTarget[]>([])
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  const inspector = inspectorStack.length > 0 ? inspectorStack[inspectorStack.length - 1] ?? null : null
  const prevInspector = inspectorStack.length > 1 ? inspectorStack[inspectorStack.length - 2] : undefined

  const searchRef = useRef<HTMLInputElement | null>(null)
  const lastFocusRef = useRef<HTMLElement | null>(null)
  const toastTimerRef = useRef<number | null>(null)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 920px)')
    const sync = () => setIsNarrowViewport(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  const effectiveVersion: DesignVersion = isNarrowViewport ? 'mobile' : version
  const mobileFrameOnDesktop = !isNarrowViewport && version === 'mobile'

  const showToast = useCallback((msg: string, withUndo = false) => {
    setToastMsg(msg)
    if (!withUndo) setUndoRecord(null)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null)
    }, withUndo ? 6500 : 2800)
  }, [])

  useEffect(() => {
    document.body.classList.add('theme-snap')
    document.body.classList.toggle('night', dark)
    const f1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => document.body.classList.remove('theme-snap'))
    })
    return () => cancelAnimationFrame(f1)
  }, [dark])

  useEffect(() => {
    document.body.classList.toggle('preview-mobile', mobileFrameOnDesktop)
    return () => document.body.classList.remove('preview-mobile')
  }, [mobileFrameOnDesktop])

  const closeOverlays = useCallback(() => {
    setInspectorStack([])
    window.setTimeout(() => lastFocusRef.current?.focus(), 20)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && inspector) {
        e.preventDefault()
        closeOverlays()
        return
      }
      if (
        e.key === '/' &&
        !inspector &&
        !(
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement ||
          e.target instanceof HTMLSelectElement
        )
      ) {
        if (searchRef.current) {
          e.preventDefault()
          searchRef.current.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [inspector, closeOverlays])

  const openInspector = (next: InspectorTarget) => {
    if (!inspector && document.activeElement instanceof HTMLElement) {
      lastFocusRef.current = document.activeElement
    }
    setInspectorStack([next])
  }

  const jumpInspector = (next: InspectorTarget) => {
    setInspectorStack((prev) => [...prev, next])
  }

  const backInspector = () => {
    setInspectorStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : []))
  }

  const backLabel = prevInspector
    ? prevInspector.type === 'branch'
      ? `Cabang ${branches.find((b) => b.id === prevInspector.id)?.name ?? ''}`
      : members.find((m) => m.id === prevInspector.id)?.name
    : undefined

  const resetFilters = () => {
    setQuery('')
    setRoleFilter('')
  }

  const handleV4ScopeChange = (next: V4Scope) => {
    setV4Scope(next)
    if (next.type === 'branch') {
      setV5Scope(next.id)
      setMobileScope(next.id)
    } else if (next.type === 'ind') {
      setV5Scope('pusat')
      setMobileScope('pusat')
    } else {
      setV5Scope('all')
      setMobileScope('all')
    }
  }

  const handleV5ScopeChange = (next: V5Scope) => {
    setV5Scope(next)
    if (next === 'all') {
      setV4Scope({ type: 'all' })
      setMobileScope('all')
    } else if (next === 'pusat') {
      setV4Scope({ type: 'ind' })
      setMobileScope('pusat')
    } else {
      setV4Scope({ type: 'branch', id: next })
      setMobileScope(next)
    }
  }

  const handleMobileScopeChange = (next: MobileScope) => {
    setMobileScope(next)
    if (next === 'all') {
      setV4Scope({ type: 'all' })
      setV5Scope('all')
    } else if (next === 'pusat') {
      setV4Scope({ type: 'ind' })
      setV5Scope('pusat')
    } else {
      setV4Scope({ type: 'branch', id: next })
      setV5Scope(next)
    }
  }

  // Unified 1-step Role & Placement transfer with instant Undo
  const handleApplyRoleMove = (payload: RoleMovePayload) => {
    const prevSnapshot = { branches, members }

    if (payload.kind === 'agent_leader') {
      const m = members.find((x) => x.id === payload.memberId)
      const ld = members.find((x) => x.id === payload.targetLeaderId)
      const br = branches.find((x) => x.id === payload.targetBranchId)
      if (!m || !ld || !br) return
      setMembers(
        members.map((x) =>
          x.id === m.id
            ? { ...x, role: 'AGEN_AFF', branchId: br.id, parentId: ld.id }
            : x,
        ),
      )
      const summary = `${m.name} kini di bawah ${ld.name} (Cabang ${br.name}).`
      setUndoRecord({ id: Date.now(), summary, prev: prevSnapshot })
      showToast(summary, true)
      return
    }

    if (payload.kind === 'agent_to_ind') {
      const m = members.find((x) => x.id === payload.memberId)
      if (!m) return
      setMembers(
        members.map((x) =>
          x.id === m.id ? { ...x, role: 'AGEN_IND', branchId: 'pusat', parentId: null } : x,
        ),
      )
      const summary = `${m.name} dipindahkan menjadi Agen Independen (Pusat).`
      setUndoRecord({ id: Date.now(), summary, prev: prevSnapshot })
      showToast(summary, true)
      return
    }

    if (payload.kind === 'leader_to_kc') {
      const ld = members.find((x) => x.id === payload.memberId)
      const br = branches.find((x) => x.id === ld?.branchId)
      if (!ld || !br) return
      const oldKc = members.find((x) => x.branchId === br.id && x.role === 'KC')
      // Penerima agen lama milik Leader yang naik jadi KC:
      // 1) Leader aktif lain di cabang sama, atau 2) mantan KC yang turun jadi Leader, atau 3) Leader lain di cabang sama
      const activePeerLeader = members.find(
        (x) => x.branchId === br.id && x.role === 'LEADER' && x.id !== ld.id && x.status === 'Aktif',
      )
      const anyPeerLeader = members.find(
        (x) => x.branchId === br.id && x.role === 'LEADER' && x.id !== ld.id,
      )
      const receiverLeaderId = activePeerLeader?.id ?? oldKc?.id ?? anyPeerLeader?.id ?? null

      setBranches(branches.map((b) => (b.id === br.id ? { ...b, managedByHq: false } : b)))
      setMembers(
        members.map((x) => {
          if (x.id === ld.id) return { ...x, role: 'KC', parentId: null, status: 'Aktif' }
          if (oldKc && x.id === oldKc.id) {
            return { ...x, role: 'LEADER', parentId: ld.id, status: 'Aktif', lastActive: 'Penugasan Leader' }
          }
          if (x.role === 'LEADER' && x.branchId === br.id && x.id !== ld.id) {
            return { ...x, parentId: ld.id }
          }
          if (x.role === 'AGEN_AFF' && x.parentId === ld.id && receiverLeaderId !== null) {
            return { ...x, parentId: receiverLeaderId }
          }
          return x
        }),
      )
      const summary = `${ld.name} kini menjadi Kepala Cabang ${br.name}.`
      setUndoRecord({ id: Date.now(), summary, prev: prevSnapshot })
      showToast(summary, true)
      return
    }

    if (payload.kind === 'leader_branch') {
      const ld = members.find((x) => x.id === payload.memberId)
      const targetBr = branches.find((x) => x.id === payload.targetBranchId)
      const targetKc = members.find((x) => x.branchId === payload.targetBranchId && x.role === 'KC')
      if (!ld || !targetBr) return
      setMembers(
        members.map((x) => {
          if (x.id === ld.id) return { ...x, branchId: targetBr.id, parentId: targetKc?.id ?? null }
          if (x.parentId === ld.id && x.role === 'AGEN_AFF') return { ...x, branchId: targetBr.id }
          return x
        }),
      )
      const summary = `${ld.name} dan tim binaannya dipindahkan ke Cabang ${targetBr.name}.`
      setUndoRecord({ id: Date.now(), summary, prev: prevSnapshot })
      showToast(summary, true)
      return
    }

    if (payload.kind === 'kc_toggle_hq') {
      const target = branches.find((b) => b.id === payload.branchId)
      if (!target) return
      const nextManaged = !target.managedByHq
      setBranches(branches.map((b) => (b.id === target.id ? { ...b, managedByHq: nextManaged } : b)))
      setMembers(
        members.map((m) =>
          m.branchId === target.id && m.role === 'KC'
            ? {
                ...m,
                status: nextManaged ? 'Ditangguhkan' : 'Aktif',
                lastActive: nextManaged ? 'Dialihkan ke Pusat' : 'Penugasan aktif',
              }
            : m,
        ),
      )
      const summary = nextManaged
        ? `Cabang ${target.name} dialihkan sementara ke Pusat.`
        : `Cabang ${target.name} dikembalikan ke Kepala Cabang.`
      setUndoRecord({ id: Date.now(), summary, prev: prevSnapshot })
      showToast(summary, true)
      return
    }

    if (payload.kind === 'kc_replace') {
      handleApplyRoleMove({ kind: 'leader_to_kc', memberId: payload.newLeaderId })
    }
  }

  const handleUndo = () => {
    if (!undoRecord) return
    setBranches(undoRecord.prev.branches)
    setMembers(undoRecord.prev.members)
    setUndoRecord(null)
    showToast('Perubahan dibatalkan.')
  }

  const scopedBranches = getScopedBranches(branches, persona)
  const scopedMembers = getScopedMembers(members, persona)

  return (
    <>
      <a href="#main-content" className="skip-link">
        Lewati ke konten utama
      </a>

      <StudioBar
        version={version}
        persona={persona}
        dark={dark}
        isNarrowViewport={isNarrowViewport}
        onChangeVersion={(v) => {
          setVersion(v)
          setInspectorStack([])
        }}
        onChangePersona={(p) => {
          setPersona(p)
          resetFilters()
          setInspectorStack([])
          if (p !== 'admin') {
            setV4Scope({ type: 'branch', id: 'solo' })
            setV5Scope('solo')
            setMobileScope('solo')
          } else {
            setV4Scope({ type: 'branch', id: 'solo' })
            setV5Scope('all')
            setMobileScope('all')
          }
        }}
        onChangeDark={setDark}
      />

      <div className="stage">
        <div className="canvas-frame">
          <main id="main-content" tabIndex={-1}>
            {effectiveVersion === 'v4' && (
              <V4WorkspaceView
                branches={branches}
                scopedBranches={scopedBranches}
                members={members}
                scopedMembers={scopedMembers}
                persona={persona}
                query={query}
                roleFilter={roleFilter}
                scope={v4Scope}
                onChangeScope={handleV4ScopeChange}
                onChangeQuery={setQuery}
                onChangeRole={setRoleFilter}
                onResetFilters={resetFilters}
                onInspectBranch={(id) => openInspector({ type: 'branch', id })}
                onInspectMember={(id) => openInspector({ type: 'member', id })}
                searchInputRef={searchRef}
              />
            )}

            {effectiveVersion === 'v5' && (
              <V5OrgChartView
                branches={branches}
                scopedBranches={scopedBranches}
                members={members}
                scopedMembers={scopedMembers}
                persona={persona}
                query={query}
                roleFilter={roleFilter}
                scope={v5Scope}
                onChangeScope={handleV5ScopeChange}
                onChangeQuery={setQuery}
                onInspectBranch={(id) => openInspector({ type: 'branch', id })}
                onInspectMember={(id) => openInspector({ type: 'member', id })}
                onResetFilters={resetFilters}
                searchInputRef={searchRef}
              />
            )}

            {effectiveVersion === 'mobile' && (
              <MobileHierarchyView
                branches={branches}
                scopedBranches={scopedBranches}
                members={members}
                scopedMembers={scopedMembers}
                persona={persona}
                query={query}
                scope={mobileScope}
                onChangeScope={handleMobileScopeChange}
                onChangeQuery={setQuery}
                onInspectBranch={(id) => openInspector({ type: 'branch', id })}
                onInspectMember={(id) => openInspector({ type: 'member', id })}
                searchInputRef={searchRef}
              />
            )}
          </main>
        </div>
      </div>

      <InspectorDrawer
        target={inspector}
        canGoBack={inspectorStack.length > 1}
        backLabel={backLabel}
        branches={branches}
        members={members}
        persona={persona}
        onBack={backInspector}
        onClose={closeOverlays}
        onJump={jumpInspector}
        onApplyRoleMove={handleApplyRoleMove}
        onToast={(msg) => showToast(msg)}
      />

      <div className={`toast ${toastMsg ? 'show' : ''}`} role="status" aria-live="polite">
        <span>{toastMsg}</span>
        {undoRecord && (
          <button
            type="button"
            onClick={handleUndo}
            className="inline-flex items-center gap-1 rounded-[7px] px-2 py-1 text-[12px] font-bold"
            style={{ background: '#7ee3c4', color: '#062119' }}
          >
            <Icon name="Undo2" size={13} />
            <span>Urungkan</span>
          </button>
        )}
      </div>
    </>
  )
}
