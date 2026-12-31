import { useEffect, useId, useLayoutEffect, useRef, useState, type ChangeEvent, type ComponentPropsWithoutRef } from 'react'
import { Icon } from './ui'

type InputProps = Omit<ComponentPropsWithoutRef<'input'>, 'type'>

/* Berkas */
const limit = 1500000
const size = (bytes: number) =>
  bytes < 1048576 ? Math.max(1, Math.round(bytes / 1024)) + ' KB' : (bytes / 1048576).toFixed(1).replace('.', ',') + ' MB'
function wanted(accept: string) {
  if (/xlsx/.test(accept)) return 'berkas Excel'
  return /pdf/.test(accept) ? 'foto atau PDF' : 'foto'
}
/**
 * Kotak unggah. Input asli tetap ada di atasnya tanpa terlihat, jadi seret dan lepas, papan ketik,
 * kamera HP, dan pembaca layar bekerja seperti biasa.
 */
export function FileInput({ accept = '', preview, onChange, ...props }: InputProps & { accept?: string; preview?: string }) {
  const input = useRef<HTMLInputElement>(null)
  const [file, set] = useState<File>()
  const [photo, show] = useState<string>()
  const [over, hover] = useState(false)
  useEffect(() => {
    if (!file?.type.startsWith('image/')) return show(undefined)
    const url = URL.createObjectURL(file)
    show(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  const picture = photo ?? (file ? undefined : preview)
  const large = !!file && file.size > limit && !/xlsx/.test(accept)
  return (
    <span className="file-box" data-filled={!!file || undefined} data-over={over || undefined}>
      {picture ? (
        <img src={picture} alt={photo ? 'Foto yang dipilih' : 'Foto saat ini'} />
      ) : (
        <span className="file-mark">
          <Icon name={file ? 'FileText' : 'Upload'} size={20} />
        </span>
      )}
      <span className="file-text">
        <b>{file ? file.name : (preview ? 'Ganti ' : 'Pilih ') + wanted(accept)}</b>
        <small className={large ? 'warn-text' : undefined}>
          {file
            ? size(file.size) + (large ? ' · Maksimal 1,5 MB' : ' · Ketuk untuk mengganti')
            : /xlsx/.test(accept)
              ? 'Ketuk atau seret berkas ke sini'
              : 'Ketuk atau seret ke sini, maksimal 1,5 MB'}
        </small>
      </span>
      <input
        {...props}
        ref={input}
        type="file"
        accept={accept}
        onDragEnter={() => hover(true)}
        onDragLeave={() => hover(false)}
        onDrop={() => hover(false)}
        onChange={(e) => {
          set(e.target.files?.[0])
          onChange?.(e)
        }}
      />
      {file && (
        <button
          type="button"
          aria-label={'Hapus ' + file.name}
          onClick={(e) => {
            e.preventDefault()
            input.current!.value = ''
            set(undefined)
            input.current!.dispatchEvent(new Event('change', { bubbles: true }))
          }}
        >
          <Icon name="X" size={17} />
        </button>
      )}
    </span>
  )
}

/* Tanggal dan bulan */
const months = 'Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember'.split(' ')
const short = months.map((m) => m.slice(0, 3))
const weekdays = 'Sen Sel Rab Kam Jum Sab Min'.split(' ')
const pad = (n: number) => String(n).padStart(2, '0')
/** Tanggal kalender tanpa zona waktu, supaya tanggal tidak bergeser sehari. */
const iso = (d: Date) => d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate())
const parse = (v: string) => new Date((v.length === 7 ? v + '-01' : v) + 'T00:00:00Z')
const today = () => new Date(Date.now() + 25200000).toISOString().slice(0, 10)
export function dateText(value: string, monthly = value.length === 7) {
  const [y, m, d] = value.split('-').map(Number)
  if (!y || !m) return ''
  return monthly ? months[m - 1] + ' ' + y : d + ' ' + short[m - 1] + ' ' + y
}
function move(from: string, days: number, monthsBy = 0) {
  const d = parse(from)
  if (monthsBy) {
    const day = d.getUTCDate()
    d.setUTCDate(1)
    d.setUTCMonth(d.getUTCMonth() + monthsBy)
    d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()))
  } else d.setUTCDate(d.getUTCDate() + days)
  return iso(d)
}
/** React mengenali perubahan hanya bila nilai diisi lewat penyetel aslinya. */
function fill(node: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(node, value)
  node.dispatchEvent(new Event('input', { bubbles: true }))
  node.dispatchEvent(new Event('change', { bubbles: true }))
}
/** Letakkan panel di bawah isian, atau di atasnya bila ruang bawah tidak cukup. */
function place(node: HTMLElement, box: DOMRect, width: number, height: number) {
  node.style.width = width + 'px'
  node.style.left = Math.max(12, Math.min(box.left, innerWidth - width - 12)) + 'px'
  const above = box.bottom + 6 + height > innerHeight && box.top > innerHeight - box.bottom
  node.style.top =
    Math.max(12, above ? box.top - height - 6 : Math.min(box.bottom + 6, innerHeight - height - 12)) + 'px'
}

/** Isian tanggal atau bulan dengan kalender Indonesia yang sama di semua perangkat. Nilainya tetap ISO. */
export function DateInput({
  type,
  empty,
  onChange,
  ...props
}: InputProps & { type: 'date' | 'month'; /** Tulisan saat belum diisi. */ empty?: string }) {
  const monthly = type === 'month'
  const popupId = useId()
  const input = useRef<HTMLInputElement>(null)
  const popup = useRef<HTMLSpanElement>(null)
  const grid = useRef<HTMLSpanElement>(null)
  const [typed, set] = useState(String(props.defaultValue ?? ''))
  const [cursor, point] = useState<string>()
  const value = props.value === undefined ? typed : String(props.value)
  const from = cursor ?? today()
  const [year, month] = from.split('-').map(Number) as [number, number]

  useEffect(() => {
    // Draf formulir mengisi input langsung, tanpa kejadian ketik.
    const node = input.current!
    const sync = () => set(node.value)
    node.addEventListener('restore', sync)
    return () => node.removeEventListener('restore', sync)
  }, [])
  useLayoutEffect(() => {
    if (cursor) grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true })
  }, [cursor])

  function open() {
    if (props.disabled) return
    const box = input.current!.parentElement!.getBoundingClientRect()
    place(popup.current!, box, Math.min(312, innerWidth - 24), monthly ? 300 : 398)
    popup.current!.showPopover()
    point(value ? iso(parse(value)) : today())
  }
  function choose(next: string) {
    fill(input.current!, next)
    popup.current!.hidePopover()
    input.current!.focus({ preventScroll: true })
  }
  const first = new Date(Date.UTC(year, month - 1, 1))
  const lead = (first.getUTCDay() + 6) % 7
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const cells = monthly
    ? short.map((label, i) => ({ label, full: months[i] + ' ' + year, value: year + '-' + pad(i + 1) }))
    : Array.from({ length: count }, (_, i) => ({
        label: String(i + 1),
        full: i + 1 + ' ' + months[month - 1] + ' ' + year,
        value: year + '-' + pad(month) + '-' + pad(i + 1),
      }))
  const now = monthly ? today().slice(0, 7) : today()
  const step = (n: number) => point(move(from, 0, monthly ? n * 12 : n))
  return (
    <span
      className="date-box"
      data-empty={!value || undefined}
      onClick={(e) => {
        // Label di sekitarnya tidak boleh meneruskan klik ke pemilih bawaan peramban.
        e.preventDefault()
        if (!popup.current!.contains(e.target as Node)) open()
      }}
    >
      <input
        {...props}
        ref={input}
        type="text"
        inputMode="none"
        autoComplete="off"
        role="combobox"
        aria-haspopup="dialog"
        aria-expanded={!!cursor}
        aria-controls={popupId}
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          set(e.target.value)
          onChange?.(e)
        }}
        onKeyDown={(e) => {
          // Nilai hanya dipilih dari kalender, jadi ketikan bebas tidak bisa membuat tanggal keliru.
          if (e.ctrlKey || e.metaKey || e.altKey) return
          const starts = ['Enter', ' ', 'ArrowDown'].includes(e.key)
          if (!starts && e.key.length > 1 && !['Backspace', 'Delete'].includes(e.key)) return
          e.preventDefault()
          if (starts) open()
        }}
      />
      <span className="date-text" aria-hidden="true">
        {dateText(value, monthly) || empty || (monthly ? 'Pilih bulan' : 'Pilih tanggal')}
      </span>
      <Icon name="CalendarDays" size={17} />
      <span
        ref={popup}
        id={popupId}
        popover="auto"
        role="dialog"
        aria-label={monthly ? 'Pilih bulan' : 'Pilih tanggal'}
        className="date-pop"
        onToggle={(e) => {
          if (e.newState === 'closed') point(undefined)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            // Hanya kalender yang tertutup, lembar di belakangnya tetap terbuka.
            e.preventDefault()
            e.stopPropagation()
            popup.current!.hidePopover()
            input.current!.focus({ preventScroll: true })
            return
          }
          const across = monthly ? { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 } : { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
          const by = across[e.key as keyof typeof across]
          if (!by || !grid.current!.contains(e.target as Node)) return
          e.preventDefault()
          point(monthly ? move(from, 0, by) : move(from, by))
        }}
      >
        {cursor && (
          <>
            <span className="date-head">
              <button type="button" aria-label={monthly ? 'Tahun sebelumnya' : 'Bulan sebelumnya'} onClick={() => step(-1)}>
                <Icon name="ChevronLeft" size={18} />
              </button>
              <b aria-live="polite">{monthly ? year : months[month - 1] + ' ' + year}</b>
              <button type="button" aria-label={monthly ? 'Tahun berikutnya' : 'Bulan berikutnya'} onClick={() => step(1)}>
                <Icon name="ChevronRight" size={18} />
              </button>
            </span>
            <span ref={grid} className={monthly ? 'date-grid monthly' : 'date-grid'}>
              {!monthly && weekdays.map((d) => <small key={d}>{d}</small>)}
              {cells.map((c, i) => (
                <button
                  key={c.value}
                  type="button"
                  style={!monthly && !i ? { gridColumnStart: lead + 1 } : undefined}
                  tabIndex={from.startsWith(c.value) ? 0 : -1}
                  aria-label={c.full}
                  aria-pressed={c.value === value}
                  data-now={c.value === now || undefined}
                  onClick={() => choose(c.value)}
                >
                  {c.label}
                </button>
              ))}
            </span>
            <span className="date-foot">
              {!props.required && value ? (
                <button type="button" className="link" onClick={() => choose('')}>
                  Kosongkan
                </button>
              ) : (
                <i />
              )}
              <button type="button" className="link" onClick={() => choose(now)}>
                {monthly ? 'Bulan ini' : 'Hari ini'}
              </button>
            </span>
          </>
        )}
      </span>
    </span>
  )
}

/* Saran */
/** Isian bebas dengan daftar pilihan umum di bawahnya. */
export function Suggest({ options, ...props }: InputProps & { options: string[] }) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLSpanElement>(null)
  const [found, show] = useState<string[]>([])
  const [at, move] = useState(-1)
  function look(all = false) {
    const text = input.current!.value.trim().toLowerCase()
    const next = options.filter((x) => all || x.toLowerCase().includes(text))
    // Isian yang sudah tepat tidak perlu disarankan lagi.
    const items = !all && next.length === 1 && next[0]!.toLowerCase() === text ? [] : next
    show(items)
    move(-1)
    if (!items.length) return list.current!.hidePopover()
    const box = input.current!.getBoundingClientRect()
    place(list.current!, box, box.width, Math.min(items.length * 44 + 14, 236))
    list.current!.showPopover()
  }
  function choose(value: string) {
    fill(input.current!, value)
    list.current!.hidePopover()
    show([])
  }
  return (
    <span className="suggest" onClick={(e) => e.target !== input.current && e.preventDefault()}>
      <input
        {...props}
        ref={input}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={!!found.length}
        aria-controls={id}
        aria-activedescendant={at < 0 ? undefined : id + at}
        onClick={() => look(true)}
        onInput={() => look()}
        onBlur={() => {
          list.current?.hidePopover()
          show([])
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            if (!found.length) return look(true)
            move((at + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length)
          }
          if (!found.length) return
          if (e.key === 'Enter' && at >= 0) {
            e.preventDefault()
            choose(found[at]!)
          }
          if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            list.current!.hidePopover()
            show([])
          }
        }}
      />
      <Icon name="ChevronDown" size={16} />
      <span ref={list} id={id} popover="manual" role="listbox" aria-label="Saran" className="suggest-list">
        {found.map((x, i) => (
          <span
            key={x}
            id={id + i}
            role="option"
            aria-selected={i === at}
            // Isian tidak kehilangan fokus sebelum pilihannya tersimpan.
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => choose(x)}
          >
            {x}
          </span>
        ))}
      </span>
    </span>
  )
}
