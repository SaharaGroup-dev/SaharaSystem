import './catalog.css'
import {
  createContext,
  createElement,
  useContext,
  useId,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
  type FormEvent,
} from 'react'
import { ikon } from './ikon'
import type { CommandInput, CommandName, CommandResult } from '@ara/core/commands'
import { normalizedPhone, type Account, type Product, type State } from '@ara/core/domain'
import { authPages } from '@ara/core/access'
import { DateInput, FileInput, Suggest } from './controls'
import { clearLeaving, leave } from './leave'
import { upload } from './server'

export type Data = Record<string, string>
export type Panel = { title: string; body: ReactNode }
export type Screen = {
  s: State
  a: Account
  p: string
  compact: boolean
  id: number
  tab: number
  go: (path: string, replace?: boolean) => void
  back: () => void
  /**
   * Kirim perintah ke server. Kosong bila ditolak. `keep` membiarkan lembar tetap terbuka,
   * `raise` melempar galat agar tampil di formulir.
   */
  run: <K extends CommandName>(
    name: K,
    input: CommandInput<K>,
    text?: string,
    path?: string | ((value: CommandResult<K>) => string),
    mode?: { keep?: boolean; raise?: boolean },
  ) => Promise<{ value: CommandResult<K> } | undefined>
  show: (title: string, body: ReactNode) => void
  close: () => void
  say: (text: string, bad?: boolean) => void
  /** Keluar dari akun ini. */
  leave: () => Promise<void>
}
export const Context = createContext<Screen>(null!)
export const useScreen = () => useContext(Context)
export function Icon({ name, size = 19 }: { name: string; size?: number }) {
  const shapes = ikon[name] ?? ikon.LayoutGrid!
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      data-icon={name}
    >
      {shapes.map(([t, props], i) => createElement(t, { ...props, key: i }))}
    </svg>
  )
}
export function Face({ name }: { name: string }) {
  return (
    <span className="face">
      {name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((x) => x[0])
        .join('')
        .toUpperCase()}
    </span>
  )
}
export function Row({
  avatar,
  name,
  sub,
  side,
  icon,
  img,
  to,
  on,
  current,
}: {
  avatar?: string
  name: ReactNode
  sub?: ReactNode
  side?: ReactNode
  icon?: string
  img?: string
  to?: string
  on?: () => void
  current?: boolean
}) {
  const { go } = useScreen()
  const inner = (
    <>
      {avatar && <Face name={avatar} />}
      {img && <img className="thumb" alt="" src={img} />}
      {icon && <Icon name={icon} />}
      <span className="grow">
        <strong>{name}</strong>
        {sub && <small>{sub}</small>}
      </span>
      {typeof side === 'string' || typeof side === 'number' ? <span>{side}</span> : side}
      {(on || to) && <Icon name="ChevronRight" size={15} />}
    </>
  )
  return on || to ? (
    <button className="row" aria-current={current || undefined} onClick={on ?? (() => go(to!))}>
      {inner}
    </button>
  ) : (
    <div className="row">{inner}</div>
  )
}
export function Card({
  title,
  children,
  extra,
}: {
  title?: ReactNode
  children: ReactNode
  extra?: ReactNode
}) {
  return (
    <section className="card">
      {(title || extra) && (
        <div className="spread">
          <h2>{title}</h2>
          {extra}
        </div>
      )}
      {children}
    </section>
  )
}
export function Link({
  to,
  children,
  primary = false,
}: {
  to: string
  children: ReactNode
  primary?: boolean
}) {
  const { go } = useScreen()
  return (
    <button className={primary ? 'primary' : 'link'} onClick={() => go(to)}>
      {children}
    </button>
  )
}
export function Tabs({ items, index, on }: { items: string[]; index: number; on: (n: number) => void }) {
  const current = useStrip(index, items.length)
  return (
    <div className="tabs" ref={current}>
      {items.map((x, i) => (
        <button key={x} aria-pressed={i === index} onClick={() => on(i)}>
          {x}
        </button>
      ))}
    </div>
  )
}
/** Pilihan pendek dalam satu baris yang bisa digeser. `count` hanya untuk kelompok yang perlu dilihat. */
export function Chips({
  label,
  items,
  value,
  on,
}: {
  label: string
  items: { name: string; count?: number }[]
  value: string
  on: (name: string) => void
}) {
  const index = items.findIndex((x) => x.name === value)
  const strip = useStrip(index, items.length)
  return (
    <div className="pos-categories" role="group" aria-label={label} ref={strip}>
      {items.map(({ name, count }) => (
        <button key={name} type="button" className="btn" aria-pressed={name === value} onClick={() => on(name)}>
          {name}
          {!!count && ' · ' + count}
        </button>
      ))}
    </div>
  )
}
/** Rak tempat produk dicari: brand-nya, atau kategorinya bila tanpa brand. */
export const shelf = (g: Product) => g.brand ?? g.category
export const shelves = (goods: Product[]) => ['Semua', ...new Set(goods.map(shelf))]
/** Baris yang bisa digeser: pilihan aktif selalu terlihat dan tepinya memudar bila masih ada isi. */
/** Penanda di body untuk gaya selebar halaman. `body:has(…)` memeriksa ulang seluruh halaman di setiap ketukan. */
export function useMark(name: 'work' | 'member', on = true) {
  useLayoutEffect(() => {
    if (!on) return
    document.body.dataset[name] = ''
    return () => void delete document.body.dataset[name]
  }, [name, on])
}
export function Workspace() {
  useMark('work')
  return null
}
function useStrip(index: number, length: number) {
  const current = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const strip = current.current,
      active = strip?.querySelector<HTMLElement>('button[aria-pressed=true]')
    if (!strip || !active) return
    function edges() {
      if (!strip) return
      strip.classList.toggle('more-left', strip.scrollLeft > 2)
      strip.classList.toggle('more-right', strip.scrollWidth - strip.clientWidth - strip.scrollLeft > 2)
    }
    const reveal = () => {
      const left = active.getBoundingClientRect().left - strip.getBoundingClientRect().left
      if (left < 12 || left + active.offsetWidth > strip.clientWidth - 12)
        strip.scrollLeft += left - Math.max(12, Math.min(44, strip.clientWidth - active.offsetWidth - 12))
      edges()
    }
    // Pengamat ini juga berjalan sekali sebelum layar digambar, jadi tidak perlu mengukur dua kali.
    const observer = new ResizeObserver(reveal)
    observer.observe(strip)
    observer.observe(active)
    strip.addEventListener('scroll', edges)
    return () => {
      observer.disconnect()
      strip.removeEventListener('scroll', edges)
    }
  }, [index, length])
  return current
}
const emptyIcons = { none: 'Inbox', search: 'Search', denied: 'LockKeyhole' } as const
/** Belum ada isi, pencarian tanpa hasil, atau halaman yang bukan hak akun ini. */
/** Isi `details` yang mengambang menutup sendiri saat pengguna menekan tempat lain atau Esc. */
export function dropdown(box: HTMLDetailsElement | null) {
  if (!box) return
  const outside = (e: Event) => {
    const at = e.target as Element
    // Kalender dan pilihan berada di lapisan atas, di luar kotak ini.
    if (box.open && !box.contains(at) && !at.closest('[popover],dialog')) box.open = false
  }
  const escape = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !box.open || box.querySelector(':popover-open')) return
    box.open = false
    box.querySelector('summary')?.focus()
  }
  document.addEventListener('pointerdown', outside)
  box.addEventListener('keydown', escape)
  return () => {
    document.removeEventListener('pointerdown', outside)
    box.removeEventListener('keydown', escape)
  }
}
export function Empty({
  kind = 'none',
  children = 'Belum ada data.',
}: {
  kind?: keyof typeof emptyIcons
  children?: ReactNode
}) {
  return (
    <div className="empty" data-kind={kind}>
      <Icon name={emptyIcons[kind]} size={24} />
      {children}
    </div>
  )
}
/** Bedakan produk yang tidak cocok dengan pencarian dari sistem yang memang belum punya produk. */
export function NoGoods() {
  const { s, a } = useScreen()
  if (s.goods.length) return <Empty kind="search">Produk tidak ditemukan.</Empty>
  return (
    <Empty>
      Belum ada produk.
      {!a.role && <Link to="product/new">Tambah produk</Link>}
    </Empty>
  )
}
export function Modal({ panel, close }: { panel: Panel; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const d = ref.current!
    const trigger = document.activeElement
    clearLeaving()
    d.showModal()
    function position() {
      if (!d.classList.contains('notification-popup')) return
      const bell = document.querySelector('header button[aria-label="Notifikasi"]')?.getBoundingClientRect()
      const right = bell?.right ?? window.innerWidth - 12
      const top = bell && bell.bottom > 0 && bell.bottom < window.innerHeight * 0.45 ? bell.bottom + 8 : 12
      d.style.left =
        Math.max(12, Math.min(right - d.offsetWidth, window.innerWidth - d.offsetWidth - 12)) + 'px'
      d.style.setProperty('--notification-top', top + 'px')
    }
    position()
    window.addEventListener('resize', position)
    return () => {
      window.removeEventListener('resize', position)
      leave(d)
      // Tutup sebelum React melepas dialog agar fokus kembali ke pemicu.
      d.close()
      if (trigger instanceof HTMLElement && trigger.isConnected && trigger !== document.body)
        trigger.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={panel.title === 'Notifikasi' ? 'notification-popup' : undefined}
      aria-labelledby="modal-title"
      onCancel={close}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          close()
        }
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="sheet">
        <div className="spread">
          <h2 id="modal-title">{panel.title}</h2>
          <button aria-label="Tutup" className="square" onClick={close}>
            <Icon name="X" />
          </button>
        </div>
        {panel.body}
      </div>
    </dialog>
  )
}
function SearchChoices({
  label,
  select,
}: {
  label: string
  select: React.RefObject<HTMLSelectElement | null>
}) {
  const id = useId()
  const [query, find] = useState('')
  const [choices, load] = useState<string[]>([])
  const trigger = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const matches = choices
    .map((text, index) => ({ text, index }))
    .filter((o) => o.text.toLowerCase().includes(query.trim().toLowerCase()))
  function choose(index: number) {
    const node = select.current!
    node.selectedIndex = index
    node.dispatchEvent(new Event('input', { bubbles: true }))
    node.dispatchEvent(new Event('change', { bubbles: true }))
    popup.current?.hidePopover()
    node.focus()
  }
  return (
    <div className="d20-options">
      <button type="button" className="link" ref={trigger} popoverTarget={id}>
        <Icon name="Search" size={16} />
        Cari {label.toLowerCase()}
      </button>
      <div
        popover="auto"
        id={id}
        ref={popup}
        onBeforeToggle={(e) => {
          if (e.newState !== 'open') return
          const rect = trigger.current!.getBoundingClientRect()
          e.currentTarget.style.left = Math.max(12, Math.min(rect.left, innerWidth - 364)) + 'px'
          e.currentTarget.style.top = Math.max(12, Math.min(rect.bottom + 4, innerHeight - 362)) + 'px'
          load(Array.from(select.current!.options, (o) => o.text))
          find('')
        }}
        onToggle={(e) => {
          if (e.newState === 'open') e.currentTarget.querySelector('input')?.focus()
        }}
      >
        <input
          type="search"
          value={query}
          onChange={(e) => find(e.target.value)}
          aria-label={'Cari ' + label.toLowerCase()}
          placeholder={'Cari ' + label.toLowerCase()}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return
            if (e.key === 'Escape') {
              e.preventDefault()
              e.stopPropagation()
              popup.current?.hidePopover()
              trigger.current?.focus()
            }
            if (e.key === 'Enter') {
              e.preventDefault()
              if (matches.length === 1) choose(matches[0]!.index)
            }
          }}
        />
        <div>
          {matches.map(({ text, index }) => (
            <button key={index} type="button" onClick={() => choose(index)}>
              {text}
            </button>
          ))}
          {!matches.length && <p>Pilihan tidak ditemukan.</p>}
        </div>
      </div>
    </div>
  )
}

export const grouped = (text: string) =>
  text
    .replace(/\D/g, '')
    .replace(/^0+(?=\d)/, '')
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')
/** Titik ribuan sambil mengetik. Kursor dihitung dari kanan supaya tidak meloncat. */
export function group(e: FormEvent<HTMLInputElement>) {
  const input = e.currentTarget,
    tail = input.value.length - (input.selectionEnd ?? input.value.length)
  input.value = grouped(input.value)
  const at = Math.max(0, input.value.length - tail)
  input.setSelectionRange(at, at)
}
/** Galat dari pemeriksaan formulir, dibagikan ke isian bernama sama. */
const Problems = createContext<Data>({})
/** Batas panjang isian yang lebih pendek daripada umumnya. Sama dengan yang diterima server. */
const lengths: Record<string, number> = {
  phone: 30, referral: 30, unit: 30, number: 40, code: 40, nickname: 60, sku: 60, branch: 60, category: 60, address: 500,
}
export function Field({
  label,
  name,
  options,
  value,
  type = 'text',
  optional = false,
  min,
  max,
  placeholder,
  accept,
  issue: given,
  autoComplete,
  hint,
  inputMode,
  suggestions,
  preview,
}: {
  label: string
  name: string
  options?: (string | [string, string])[]
  value?: string | number | bigint
  type?: string
  optional?: boolean
  min?: number
  /** Angka terbesar, atau panjang teks bila berbeda dari batas umum. */
  max?: number
  placeholder?: string
  accept?: string
  issue?: string
  /** Mengizinkan pengelola sandi dan isi otomatis mengenali isian ini. */
  autoComplete?: string
  hint?: string
  inputMode?: 'numeric' | 'decimal' | 'tel'
  /** Pilihan umum yang tetap boleh diganti dengan isian sendiri. */
  suggestions?: string[]
  /** Foto yang sudah tersimpan, ditampilkan sebelum pengguna memilih foto baru. */
  preview?: string
}) {
  const [shown, reveal] = useState(false)
  const problems = useContext(Problems)
  const issue = given ?? problems[name]
  const money = type === 'money'
  const secret = type === 'password'
  const select = useRef<HTMLSelectElement>(null)
  const length =
    ['number', 'date', 'month', 'file'].includes(type) || options
      ? undefined
      : money
        ? 18
        : (max ?? lengths[name] ?? (type === 'textarea' ? 500 : secret ? 200 : type === 'email' ? 190 : 120))
  const props = {
    name,
    'aria-invalid': !!issue,
    'aria-describedby': issue ? 'issue-' + name : hint ? 'hint-' + name : undefined,
    required: !optional,
    'data-field': true,
    autoComplete,
    defaultValue: value === undefined ? undefined : money ? grouped(String(value)) : String(value),
  }
  const control = (
    <label className={money ? 'money' : undefined}>
      <span className={optional ? 'optional' : undefined}>{label}</span>
      {options ? (
        <select ref={select} {...props}>
          {options.map((op) =>
            typeof op === 'string' ? (
              <option key={op}>{op}</option>
            ) : (
              <option key={op[0]} value={op[0]}>
                {op[1]}
              </option>
            ),
          )}
        </select>
      ) : type === 'textarea' ? (
        <textarea {...props} maxLength={length} />
      ) : type === 'file' ? (
        <FileInput
          {...props}
          aria-label={label}
          accept={accept ?? 'image/png,image/jpeg,image/webp,application/pdf'}
          preview={preview}
        />
      ) : type === 'date' || type === 'month' ? (
        <DateInput {...props} aria-label={label} type={type} />
      ) : suggestions ? (
        <Suggest {...props} aria-label={label} options={suggestions} placeholder={placeholder} maxLength={length} />
      ) : (
        <input
          {...props}
          type={(secret && shown) || money ? 'text' : type}
          data-money={money || undefined}
          pattern={money && min ? '[1-9][0-9.]*' : undefined}
          title={money && min ? 'Isi lebih dari nol' : undefined}
          onInput={money ? group : undefined}
          data-secret={secret || undefined}
          spellCheck={secret || autoComplete === 'username' ? false : undefined}
          autoCapitalize={secret || autoComplete === 'username' ? 'none' : undefined}
          min={type === 'number' ? (min ?? 0) : undefined}
          max={type === 'number' ? (max ?? 1e8) : undefined}
          maxLength={length}
          placeholder={placeholder}
          inputMode={money ? 'numeric' : inputMode}
        />
      )}
    </label>
  )
  return (
    <>
      {secret ? (
        <div className="secret">
          {control}
          <button
            type="button"
            aria-label={(shown ? 'Sembunyikan ' : 'Lihat ') + label.toLowerCase()}
            onClick={() => reveal(!shown)}
          >
            <Icon name={shown ? 'EyeOff' : 'Eye'} />
          </button>
        </div>
      ) : (
        control
      )}
      {hint && !issue && <small id={'hint-' + name}>{hint}</small>}
      {options && options.length > 8 && <SearchChoices label={label} select={select} />}
      {issue && (
        <small id={'issue-' + name} role="alert">
          {issue}
        </small>
      )}
    </>
  )
}
/** Isian yang boleh masuk draf. Kata sandi tidak ikut walau sedang ditampilkan. */
const keeps = (input: HTMLInputElement) =>
  !['file', 'password', 'checkbox', 'hidden'].includes(input.type) && !input.hasAttribute('data-secret')
type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
/** Pesan pemeriksaan dalam bahasa Indonesia, menggantikan gelembung bawaan peramban. */
function complaint(el: Control) {
  const v = el.validity,
    limits = el as HTMLInputElement
  if (v.valueMissing)
    return el.type === 'file' ? 'Pilih berkas dulu.' : el.type === 'select-one' || el.role === 'combobox' ? 'Pilih dulu.' : 'Wajib diisi.'
  if (v.typeMismatch) return el.type === 'email' ? 'Tulis email lengkap, misalnya nama@contoh.id.' : 'Format belum sesuai.'
  if (v.badInput) return 'Isi dengan angka.'
  if (v.rangeUnderflow) return 'Paling sedikit ' + limits.min + '.'
  if (v.rangeOverflow) return 'Paling banyak ' + limits.max + '.'
  if (v.stepMismatch) return 'Gunakan angka bulat.'
  if (v.tooShort) return 'Paling sedikit ' + limits.minLength + ' karakter.'
  return el.title ? el.title + '.' : el.validationMessage || 'Format belum sesuai.'
}
export function Form({
  children,
  submit,
  draftScope,
  keepDraft = false,
  footer,
  noValidate,
  on,
}: {
  children: ReactNode
  /** Ringkasan yang menempel bersama tombol simpan. */
  footer?: ReactNode
  /** Pemeriksaan dilakukan oleh `on`, dengan galat di setiap isian. */
  noValidate?: boolean
  draftScope?: string
  keepDraft?: boolean
  submit: string
  on: (data: Data) => unknown
}) {
  const [err, error] = useState(''),
    [busy, setBusy] = useState(false),
    [problems, mark] = useState<Data>({})
  const form = useRef<HTMLFormElement>(null)
  const { a } = useScreen()
  // Langkah pada formulir bertahap memakai satu draf.
  const query = location.search.replace(/[?&]step=[^&]*/, '')
  const draftKey = ['draft', a.id, location.pathname + query, draftScope ?? submit].join(':')
  const remember = a.id >= 0 && !authPages.includes(location.pathname.split('/')[1] ?? '')
  useEffect(() => {
    if (!remember || !form.current) return
    const draft: Data = JSON.parse(sessionStorage.getItem(draftKey) ?? '{}')
    for (const input of form.current.querySelectorAll<HTMLInputElement>(
      'input[name],textarea[name],select[name]',
    )) {
      // Hanya pilihan penerima dan preferensi. Jangan pulihkan persetujuan transaksi.
      if (input.type === 'checkbox' && input.hasAttribute('data-draft-choice'))
        input.checked = draft[input.name] === undefined ? input.defaultChecked : draft[input.name] === '1'
      if (keeps(input) && draft[input.name] !== undefined)
        input.value = draft[input.name]!
      // Isian dengan tampilan sendiri ikut menyesuaikan.
      input.dispatchEvent(new Event('restore'))
    }
  }, [draftKey, remember])
  function storeDraft() {
    if (!remember || !form.current) return
    const draft: Data = {}
    for (const el of form.current.querySelectorAll<HTMLInputElement>(
      'input[name],textarea[name],select[name]',
    )) {
      if (el.type === 'checkbox' && el.hasAttribute('data-draft-choice'))
        draft[el.name] = el.checked ? '1' : '0'
      if (keeps(el)) draft[el.name] = el.value
    }
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(draft))
    } catch {
      error('Draf tidak dapat disimpan.')
    }
  }
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    mark({})
    if (!noValidate) {
      const wrong = Array.from(e.currentTarget.elements as HTMLCollectionOf<Control>).filter(
        (el) => el.willValidate && !el.validity.valid,
      )
      if (wrong.length) {
        error('')
        const other = wrong.find((el) => !el.hasAttribute('data-field'))
        mark(Object.fromEntries(wrong.map((el) => [el.name, complaint(el)])))
        if (other)
          error(
            other.type === 'checkbox'
              ? 'Centang “' + (other.labels?.[0]?.textContent?.trim() ?? 'persetujuan') + '” untuk melanjutkan.'
              : (other.getAttribute('aria-label') ?? other.labels?.[0]?.textContent?.trim() ?? 'Isian') + ': ' + complaint(other),
          )
        wrong[0]!.focus()
        return
      }
    }
    setBusy(true)
    try {
      const values: Data = {}
      for (const [k, v] of new FormData(e.currentTarget)) {
        if (typeof v === 'string') {
          // Spasi pada kata sandi adalah bagian dari kata sandi.
          values[k] = form.current?.querySelector('[data-secret][name="' + k + '"]')
            ? v
            : form.current?.querySelector('[data-money][name="' + k + '"]')
              ? v.replace(/\D/g, '')
              : v.trim()
          continue
        }
        if (!v.size) continue
        values[k] = await upload(v)
      }
      await on(values)
      form.current?.querySelectorAll<HTMLInputElement>('[data-secret]').forEach((el) => (el.value = ''))
      if (!keepDraft) sessionStorage.removeItem(draftKey)
      error('')
    } catch (e) {
      error(e instanceof Error ? e.message : 'Periksa isian.')
    } finally {
      setBusy(false)
    }
  }
  // Tempat galat lama dipertahankan selama menunggu, supaya tombol tidak bergeser di bawah jari saat dicoba lagi.
  const problem = err && (
    <p role="alert" style={busy ? { visibility: 'hidden' } : undefined}>
      {err}
    </p>
  )
  const finish = (
    <>
      {/* Bilah menempel di bawah layar, jadi galat di atas tombol tidak menggesernya. */}
      {footer && problem}
      <button
        className="primary"
        disabled={busy}
        onClick={(event) => {
          if (!event.detail || !event.currentTarget.closest('dialog')) return
          // Cegah klik kedua mengenai baris lain setelah dialog transaksi tertutup.
          const { clientX, clientY, currentTarget } = event
          document.addEventListener(
            'click',
            (next) => {
              if (
                !currentTarget.isConnected &&
                next.detail > 0 &&
                Math.abs(next.clientX - clientX) < 5 &&
                Math.abs(next.clientY - clientY) < 5
              ) {
                next.preventDefault()
                next.stopPropagation()
              }
            },
            { capture: true, once: true, signal: AbortSignal.timeout(350) },
          )
        }}
      >
        {busy ? 'Memproses…' : submit}
      </button>
      {/* Tanpa bilah, galat di bawah tombol supaya tombol tidak bergeser. */}
      {!footer && problem}
    </>
  )
  return (
    <form
      ref={form}
      onInput={(e) => {
        const { name } = e.target as HTMLInputElement
        if (problems[name]) mark(Object.fromEntries(Object.entries(problems).filter(([key]) => key !== name)))
        storeDraft()
      }}
      autoComplete="off"
      onSubmit={send}
      noValidate
    >
      <Problems value={problems}>{children}</Problems>
      {footer ? (
        <div className="form-bar">
          {footer}
          {finish}
        </div>
      ) : (
        finish
      )}
    </form>
  )
}
/** Jumlah yang bisa diketuk atau diketik. Ketikan dipakai setelah Enter atau pindah isian. */
export function Stepper({
  name,
  value,
  min = 0,
  max = 99999,
  on,
  plus,
}: {
  name: string
  value: number
  min?: number
  max?: number
  on: (value: number) => void
  plus?: Ref<HTMLButtonElement>
}) {
  const [text, type] = useState<string>()
  function commit() {
    if (text !== undefined && /^\d+$/.test(text)) {
      const next = Math.min(max, Math.max(min, Number(text)))
      if (next !== value) on(next)
    }
    type(undefined)
  }
  return (
    <div className="stepper">
      <button type="button" aria-label={'Kurangi ' + name} disabled={value <= min} onClick={() => on(value - 1)}>
        −
      </button>
      <input
        inputMode="numeric"
        autoComplete="off"
        aria-label={'Jumlah ' + name}
        value={text ?? value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => type(e.target.value.replace(/\D/g, ''))}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return
          e.preventDefault()
          commit()
        }}
      />
      <button ref={plus} type="button" aria-label={'Tambah ' + name} disabled={value >= max} onClick={() => on(value + 1)}>
        +
      </button>
    </div>
  )
}
/** Tombol Tambah yang berubah menjadi pengatur jumlah. Fokus ikut pindah, jadi papan ketik tidak kembali ke awal halaman. */
export function Quantity({
  name,
  value = 0,
  max,
  on,
  label,
  disabled,
  children,
}: {
  name: string
  value?: number
  max?: number
  on: (value: number) => void
  label?: string
  disabled?: boolean
  children: ReactNode
}) {
  const el = useRef<HTMLButtonElement>(null),
    follow = useRef(false),
    filled = value > 0
  useLayoutEffect(() => {
    if (follow.current) el.current?.focus({ preventScroll: true })
    follow.current = false
  }, [filled])
  function put(next: number) {
    follow.current = next > 0 !== filled
    on(next)
  }
  return filled ? (
    <Stepper name={name} value={value} max={max} on={put} plus={el} />
  ) : (
    <button ref={el} type="button" className="btn" aria-label={label} disabled={disabled} onClick={() => put(1)}>
      {children}
    </button>
  )
}
/** Nomor HP pertama di dalam teks kontak. */
export const phoneIn = (contact: string) => contact.match(/(?:\+?62|0)8[\d\s-]{7,14}/)?.[0]
/** Buka WhatsApp dengan pesan siap kirim. Pengguna sendiri yang menekan kirim. */
export const whatsapp = (phone: string, text: string) =>
  'https://wa.me/' + normalizedPhone(phone) + '?text=' + encodeURIComponent(text)
/** Foto ditampilkan, selain itu dibuka sebagai dokumen. Jenisnya hanya diketahui server. */
export function FilePreview({ src }: { src?: string }) {
  const [document, plain] = useState('')
  if (!src) return null
  return document === src ? (
    <a href={src} target="_blank" rel="noopener">
      Buka dokumen
    </a>
  ) : (
    <img className="preview" src={src} alt="Pratinjau lampiran" onError={() => plain(src)} />
  )
}
export function Filter({
  value,
  on,
  placeholder = 'Cari',
}: {
  value: string
  on: (v: string) => void
  placeholder?: string
}) {
  return (
    <input
      type="search"
      aria-label={placeholder}
      value={value}
      placeholder={placeholder}
      onChange={(e) => on(e.target.value)}
    />
  )
}
export function Download({ name, rows }: { name: string; rows: (string | number)[][] }) {
  const { say } = useScreen(),
    [busy, wait] = useState(false)
  async function save() {
    // Pustaka Excel baru dimuat saat dipakai, jadi klik pertama bisa beberapa detik di sinyal lemah.
    wait(true)
    try {
      const { Workbook } = await import('exceljs')
      const book = new Workbook(),
        page = book.addWorksheet('Data')
      page.addRows(rows)
      page.columns.forEach((c) => (c.width = 24))
      page.getRow(1).font = { bold: true }
      const blob = new Blob([await book.xlsx.writeBuffer()])
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = name + '.xlsx'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 15000)
    } catch {
      say('Ekspor gagal. Coba lagi.', true)
    } finally {
      wait(false)
    }
  }
  return (
    <button className="btn" disabled={busy} onClick={save}>
      {busy ? 'Menyiapkan…' : name === 'Template' ? 'Unduh template' : 'Ekspor Excel'}
    </button>
  )
}
export function Print({ thermal = false }: { thermal?: boolean }) {
  return (
    <button
      className="btn"
      onClick={() => {
        document.body.classList.toggle('thermal', thermal)
        window.print()
        document.body.classList.remove('thermal')
      }}
    >
      {thermal ? 'Cetak thermal' : 'Cetak / PDF'}
    </button>
  )
}

/** Daftar panjang dibuka bertahap. Jumlah yang sudah dibuka tetap saat kembali dari rincian. */
export function More<T>({ name, list, step = 20, children }: {
  name: string
  list: T[]
  step?: number
  children: (item: T, index: number) => ReactNode
}) {
  const [size, grow] = useFilter('lagi:' + name, String(step))
  return (
    <>
      {list.slice(0, +size).map(children)}
      {list.length > +size && (
        <button className="btn" onClick={() => grow(String(+size + step))}>
          Tampilkan lagi
        </button>
      )}
    </>
  )
}
export function useFilter(name: string, initial = '', scope?: string) {
  const { a, p, tab } = useScreen()
  const key = 'filter:' + a.id + ':' + (scope ?? p + ':' + tab) + ':' + name
  const [value, set] = useState(() => sessionStorage.getItem(key) ?? initial)
  return [
    value,
    (v: string) => {
      sessionStorage.setItem(key, v)
      set(v)
    },
  ] as const
}
