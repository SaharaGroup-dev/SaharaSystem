import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type FormEvent,
} from 'react'
import { ikon } from './ikon'
import { ensure, type Account, type State } from './domain'

export type Data = Record<string, string>
export type Action = (s: State, a: Account) => void
export type Panel = { title: string; body: ReactNode }
export type Screen = {
  s: State
  a: Account
  p: string
  id: number
  tab: number
  go: (path: string, replace?: boolean) => void
  back: () => void
  apply: (fn: Action, text?: string, path?: string) => boolean
  show: (title: string, body: ReactNode) => void
  close: () => void
  say: (text: string) => void
  switchTo: (id: number) => void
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
}: {
  avatar?: string
  name: ReactNode
  sub?: ReactNode
  side?: ReactNode
  icon?: string
  img?: string
  to?: string
  on?: () => void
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
    <button className="row" onClick={on ?? (() => go(to!))}>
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
  const current = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const strip = current.current,
      active = strip?.querySelector<HTMLElement>('button[aria-pressed=true]')
    if (strip && active && strip.scrollWidth > strip.clientWidth)
      strip.scrollLeft = Math.max(0, active.offsetLeft - strip.offsetLeft - 44)
  }, [index])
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
export function Empty({ children = 'Belum ada data.' }: { children?: ReactNode }) {
  return (
    <div className="empty">
      <img src="/aset/hero3.webp" alt="" />
      {children}
    </div>
  )
}
export function Modal({ panel, close }: { panel: Panel; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const d = ref.current!
    const trigger = document.activeElement
    d.showModal()
    return () => {
      // Tutup sebelum React melepas dialog agar fokus kembali ke pemicu.
      d.close()
      if (trigger instanceof HTMLElement && trigger.isConnected && trigger !== document.body)
        trigger.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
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
export function Field({
  label,
  name,
  options,
  value,
  type = 'text',
  optional = false,
  min,
  placeholder,
  accept,
}: {
  label: string
  name: string
  options?: (string | [string, string])[]
  value?: string | number | bigint
  type?: string
  optional?: boolean
  min?: number
  placeholder?: string
  accept?: string
}) {
  const props = { name, required: !optional, defaultValue: value === undefined ? undefined : String(value) }
  return (
    <label>
      {label}
      {options ? (
        <select {...props}>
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
        <textarea {...props} />
      ) : (
        <input
          {...props}
          type={type}
          min={type === 'number' ? (min ?? 0) : undefined}
          placeholder={placeholder}
          accept={
            type === 'file' ? (accept ?? 'image/png,image/jpeg,image/webp,application/pdf') : undefined
          }
        />
      )}
    </label>
  )
}
export function Form({
  children,
  submit,
  on,
}: {
  children: ReactNode
  submit: string
  on: (data: Data) => void | Promise<void>
}) {
  const [err, error] = useState(''),
    [busy, setBusy] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const { a } = useScreen()
  const draftKey = ['draft', a.id, location.pathname + location.search, submit].join(':')
  const remember = !/^\/(?:login|forgot|signup)/.test(location.pathname)
  useEffect(() => {
    if (!remember || !form.current) return
    const draft: Data = JSON.parse(sessionStorage.getItem(draftKey) ?? '{}')
    for (const input of form.current.querySelectorAll<HTMLInputElement>(
      'input[name],textarea[name],select[name]',
    )) {
      // Hanya pilihan penerima dan preferensi. Jangan pulihkan persetujuan transaksi.
      if (input.type === 'checkbox' && input.hasAttribute('data-draft-choice'))
        input.checked = draft[input.name] === '1'
      if (!['file', 'password', 'checkbox'].includes(input.type) && draft[input.name] !== undefined)
        input.value = draft[input.name]!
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
      if (!['file', 'password', 'checkbox'].includes(el.type)) draft[el.name] = el.value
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
    error('')
    setBusy(true)
    try {
      const values: Data = {}
      for (const [k, v] of new FormData(e.currentTarget)) {
        if (typeof v === 'string') {
          values[k] = v.trim()
          continue
        }
        if (!v.size) continue
        ensure(
          v.size <= 1500000 &&
            ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(v.type),
          'Pilih gambar atau PDF hingga 1,5 MB.',
        )
        values[k] = await new Promise<string>((resolve, reject) => {
          const r = new FileReader()
          r.onload = () => resolve(String(r.result))
          r.onerror = () => reject(Error('Berkas gagal dibaca.'))
          r.readAsDataURL(v)
        })
      }
      await on(values)
      sessionStorage.removeItem(draftKey)
    } catch (e) {
      error(e instanceof Error ? e.message : 'Periksa isian.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <form ref={form} onInput={storeDraft} autoComplete="off" onSubmit={send}>
      {children}
      {err && <p role="alert">{err}</p>}
      <button className="primary" disabled={busy}>
        {busy ? 'Memproses…' : submit}
      </button>
    </form>
  )
}
export function FilePreview({ src }: { src?: string }) {
  return src?.startsWith('data:application/pdf') ? (
    <a href={src} download="lampiran.pdf">
      Unduh PDF
    </a>
  ) : src ? (
    <img className="preview" src={src} alt="Pratinjau lampiran" />
  ) : null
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
  const { say } = useScreen()
  async function save() {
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
      say('Ekspor gagal. Coba lagi.')
    }
  }
  return (
    <button className="btn" onClick={save}>
      {name === 'Template' ? 'Unduh template' : 'Ekspor Excel'}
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

export function useFilter(name: string, initial = '') {
  const { a, p, tab } = useScreen()
  const key = 'filter:' + a.id + ':' + p + ':' + tab + ':' + name
  const [value, set] = useState(() => sessionStorage.getItem(key) ?? initial)
  return [
    value,
    (v: string) => {
      sessionStorage.setItem(key, v)
      set(v)
    },
  ] as const
}
