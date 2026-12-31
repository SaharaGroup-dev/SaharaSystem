import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icons'
import {
  ROLE_META,
  getInitials,
  getMemberExceptionTags,
  type Member,
  type Persona,
  type RoleCode,
  type StatusTagTone,
} from '../data/network'

const ROLE_ICONS: Record<RoleCode, IconName> = {
  KC: 'ShieldCheck',
  LEADER: 'Users',
  AGEN_AFF: 'UserCheck',
  AGEN_IND: 'Sparkles',
}

export function RoleBadge({ role, short = false, suffix }: { role: RoleCode; short?: boolean; suffix?: string }) {
  const meta = ROLE_META[role]
  return (
    <span className={`badge badge-${meta.tone}`}>
      <Icon name={ROLE_ICONS[role]} size={12} />
      <span>
        {short ? meta.short : meta.label}
        {suffix ? ` · ${suffix}` : ''}
      </span>
    </span>
  )
}

const TAG_STYLE: Record<StatusTagTone, { bg: string; fg: string; bd?: string }> = {
  new: { bg: 'var(--new-bg)', fg: 'var(--new-fg)' },
  off: { bg: 'var(--off-bg)', fg: 'var(--off-fg)' },
  warn: { bg: 'var(--warn-bg)', fg: 'var(--warn-fg)', bd: 'var(--warn-bd)' },
  arch: { bg: 'var(--paper-3)', fg: 'var(--muted)' },
  ld: { bg: 'var(--ld-bg)', fg: 'var(--ld-fg)', bd: 'var(--ld-bd)' },
}

/**
 * Menampilkan SELURUH status aktif / pengecualian / double status secara bersamaan
 * (mis. "Baru" + "Belum sandi", "Baru" + "Ditangguhkan", atau "Binaan Amelia" pada Leader).
 */
export function MemberTagList({
  member,
  allMembers,
  persona,
  showNormalActive = false,
}: {
  member: Member
  allMembers: Member[]
  persona?: Persona
  showNormalActive?: boolean
}) {
  const tags = getMemberExceptionTags(member, allMembers, persona)
  if (tags.length === 0) {
    if (!showNormalActive) return null
    return (
      <span className="text-[11.5px] font-medium" style={{ color: 'var(--muted)' }}>
        Aktif
      </span>
    )
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {tags.map((t) => {
        const st = TAG_STYLE[t.tone]
        return (
          <span
            key={t.label}
            className="text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap"
            style={{
              background: st.bg,
              color: st.fg,
              border: st.bd ? `1px solid ${st.bd}` : undefined,
            }}
          >
            {t.label}
          </span>
        )
      })}
    </span>
  )
}

export function ManagedBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className="text-[11px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap inline-flex items-center gap-1"
      style={{ background: 'var(--warn-bg)', color: 'var(--warn-fg)', border: '1px solid var(--warn-bd)' }}
    >
      <Icon name="AlertTriangle" size={11} />
      <span>{compact ? 'Pusat' : 'Dikelola Pusat'}</span>
    </span>
  )
}

export function Avatar({
  name,
  tone,
  size = 34,
}: {
  name: string
  tone: 'br' | 'kc' | 'ld' | 'ag' | 'ind'
  size?: number
}) {
  const label = tone === 'br' ? name.slice(0, 2).toUpperCase() : getInitials(name)
  return (
    <div
      className={`avatar avatar-${tone}`}
      style={{ width: size, height: size, fontSize: size >= 40 ? 13.5 : size <= 30 ? 10.5 : 11.5 }}
      aria-hidden="true"
    >
      {label}
    </div>
  )
}

export function HighlightText({ text, query }: { text: string; query: string }) {
  const q = query.trim()
  if (!q) return <>{text}</>
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const parts = text.split(new RegExp(`(${escaped})`, 'ig'))
  return (
    <>
      {parts.map((part, idx) =>
        part.toLowerCase() === q.toLowerCase() ? <mark key={idx}>{part}</mark> : <span key={idx}>{part}</span>,
      )}
    </>
  )
}

export function SearchField({
  id,
  label,
  value,
  placeholder,
  onChange,
  inputRef,
}: {
  id: string
  label: string
  value: string
  placeholder: string
  onChange: (next: string) => void
  inputRef?: React.RefObject<HTMLInputElement | null>
}) {
  return (
    <div className="relative flex-1 min-w-[160px]">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <span
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
        style={{ color: 'var(--muted)' }}
      >
        <Icon name="Search" size={15} />
      </span>
      <input
        ref={inputRef}
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className="w-full min-h-[38px] rounded-[10px] pl-9 pr-9 py-1.5 text-[13.5px]"
        style={{
          background: 'var(--paper)',
          border: '1px solid var(--line-strong)',
        }}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Hapus pencarian"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-[7px] inline-flex items-center justify-center"
          style={{ color: 'var(--muted)' }}
        >
          <Icon name="X" size={14} />
        </button>
      )}
    </div>
  )
}

export function RoleScopeBanner({ persona }: { persona: Persona }) {
  if (persona === 'admin') return null
  return (
    <div
      role="note"
      className="mb-4 flex items-center gap-2.5 rounded-[12px] px-3.5 py-2.5 text-[12.5px]"
      style={{
        background: 'var(--tint)',
        border: '1px solid var(--kc-bd)',
        color: 'var(--kc-fg)',
      }}
    >
      <Icon name="ShieldCheck" size={16} />
      <span>
        {persona === 'kc' ? (
          <>
            <strong>Mode Kepala Cabang (Nina Marlina · Solo):</strong> Hanya menampilkan jaringan Cabang Solo.
          </>
        ) : (
          <>
            <strong>Mode Leader (Amelia Rani · Solo):</strong> Hanya anggota binaan langsung (termasuk yang sudah naik jadi Leader). Nominal &amp; nomor HP disembunyikan.
          </>
        )}
      </span>
    </div>
  )
}

export function EmptyState({
  title = 'Tidak ada mitra yang cocok.',
  detail = 'Coba ubah kata kunci atau pilih cabang lain.',
  onReset,
  extra,
}: {
  title?: string
  detail?: string
  onReset?: () => void
  extra?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 px-5 py-10 text-center">
      <div
        className="w-10 h-10 rounded-full grid place-items-center"
        style={{ background: 'var(--paper-3)', color: 'var(--muted)' }}
      >
        <Icon name="Search" size={18} />
      </div>
      <strong className="text-[14px]">{title}</strong>
      <p className="m-0 text-[12.5px] max-w-[44ch]" style={{ color: 'var(--muted)' }}>
        {detail}
      </p>
      {onReset && (
        <button type="button" onClick={onReset} className="btn mt-1">
          Reset pencarian
        </button>
      )}
      {extra}
    </div>
  )
}
