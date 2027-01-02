import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon, useScreen } from './ui'
import type { Order } from '@ara/core/domain'
import { testBytes, thermalBytes, thermalLogo, type PrintStyle } from './thermal'
import { Notice, ReadyChip } from './readiness'

type Characteristic = {
  properties: { write: boolean; writeWithoutResponse: boolean }
  writeValueWithResponse: (data: Uint8Array) => Promise<void>
  writeValueWithoutResponse: (data: Uint8Array) => Promise<void>
}
type Service = { getCharacteristics: () => Promise<Characteristic[]> }
type Device = EventTarget & {
  name?: string
  gatt?: {
    connect: () => Promise<{
      getPrimaryService: (id: string) => Promise<Service>
      getPrimaryServices: () => Promise<Service[]>
    }>
    disconnect: () => void
  }
}
type Port = EventTarget & {
  open: (options: { baudRate: number }) => Promise<void>
  writable: WritableStream<Uint8Array>
  close: () => Promise<void>
}
type Drivers = {
  bluetooth?: {
    requestDevice: (
      options: { optionalServices: string[] } & ({ acceptAllDevices: true } | { filters: { name: string }[] }),
    ) => Promise<Device>
  }
  serial?: { requestPort: () => Promise<Port> }
}
const services = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  '0000ff00-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
]

type Connection = {
  name: string
  serial: boolean
  target: EventTarget
  event: string
  close: () => void
  send: (bytes: Uint8Array, size: number, delay: number) => Promise<void>
}
async function pair(drivers: Drivers, serial: boolean, known?: string): Promise<Connection> {
  if (serial && drivers.serial) {
    const port = await drivers.serial.requestPort()
    await port.open({ baudRate: 9600 })
    return {
      name: 'Printer USB',
      serial: true,
      target: port,
      event: 'disconnect',
      close: () => void port.close().catch(() => {}),
      send: async (bytes) => {
        const writer = port.writable.getWriter()
        try {
          await writer.write(bytes)
        } finally {
          writer.releaseLock()
        }
      },
    }
  }
  if (!drivers.bluetooth) throw Error('Gunakan Chrome dengan Bluetooth LE atau pilih cetak biasa.')
  const device = await drivers.bluetooth.requestDevice(
    known
      ? { filters: [{ name: known }], optionalServices: services }
      : { acceptAllDevices: true, optionalServices: services },
  )
  const gatt = device.gatt
  if (!gatt) throw Error('Printer ini tidak mendukung Bluetooth LE.')
  try {
    const server = await gatt.connect()
    for (const uuid of services) {
      const service = await server.getPrimaryService(uuid).catch(() => null)
      if (!service) continue
      const channels = await service.getCharacteristics()
      const channel = channels.find((c) => c.properties.writeWithoutResponse || c.properties.write)
      if (!channel) continue
      return {
        name: device.name || 'Printer Bluetooth LE',
        serial: false,
        target: device,
        event: 'gattserverdisconnected',
        close: () => gatt.disconnect(),
        send: async (bytes, size, delay) => {
          for (let i = 0; i < bytes.length; i += size) {
            const packet = bytes.slice(i, i + size)
            if (channel.properties.writeWithoutResponse) await channel.writeValueWithoutResponse(packet)
            else await channel.writeValueWithResponse(packet)
            await new Promise((resolve) => setTimeout(resolve, delay))
          }
        },
      }
    }
    throw Error('Kanal cetak tidak ditemukan. Pilih printer ESC/POS Bluetooth LE.')
  } catch (e) {
    gatt.disconnect()
    throw e
  }
}
type Memory = { name?: string; serial?: boolean; width: 32 | 48; size: number; delay: number }
const fallback: Memory = { width: 32, size: 100, delay: 25 }
function recall(owner: string): Memory {
  try {
    return { ...fallback, ...JSON.parse(localStorage.getItem('printer:' + owner) ?? '{}') }
  } catch {
    return fallback
  }
}
function useDevice(owner: string) {
  const [memory, remember] = useState(() => recall(owner))
  function keep(next: Partial<Memory>) {
    const value = { ...memory, ...next }
    remember(value)
    try {
      localStorage.setItem('printer:' + owner, JSON.stringify(value))
    } catch {
      /* Pilihan tetap berlaku sampai halaman ditutup. */
    }
  }
  const [device, setDevice] = useState<Connection>(),
    [busy, lock] = useState(false),
    [message, report] = useState('')
  const live = useRef(true),
    connection = useRef<Connection | undefined>(undefined),
    dispose = useRef(() => {})
  useEffect(() => {
    live.current = true
    return () => {
      live.current = false
      dispose.current()
    }
  }, [])
  function release() {
    dispose.current()
    setDevice(undefined)
    report('Printer terputus.')
  }
  async function connect(serial = false, known?: string) {
    if (busy) return
    lock(true)
    report('')
    try {
      const printer = await pair(navigator as Drivers, serial, known)
      if (!live.current) {
        printer.close()
        return
      }
      // Printer lama baru dilepas setelah penggantinya tersambung.
      dispose.current()
      connection.current = printer
      function lost() {
        if (connection.current === printer) release()
      }
      printer.target.addEventListener(printer.event, lost)
      dispose.current = () => {
        printer.target.removeEventListener(printer.event, lost)
        connection.current = undefined
        dispose.current = () => {}
        printer.close()
      }
      setDevice(printer)
      keep({ name: printer.name, serial: printer.serial })
      report('Printer tersambung. Lakukan uji cetak sebelum dipakai.')
    } catch (e) {
      report(
        e instanceof DOMException
          ? e.name === 'NotFoundError'
            ? 'Pemilihan printer dibatalkan.'
            : 'Periksa izin perangkat dan pastikan printer menyala.'
          : e instanceof Error
            ? e.message
            : 'Printer belum tersambung.',
      )
    } finally {
      lock(false)
    }
  }
  async function send(bytes: Uint8Array) {
    if (!device || busy) return
    lock(true)
    report('Mengirim ke printer…')
    try {
      await device.send(bytes, memory.size, memory.delay)
      if (connection.current === device) report('Data terkirim. Periksa hasil cetak.')
    } catch {
      release()
      report('Cetak terhenti. Periksa kertas dan sambungkan kembali.')
    } finally {
      lock(false)
    }
  }
  return { device, busy, message, memory, keep, connect, release, send }
}
const PrinterContext = createContext<ReturnType<typeof useDevice> | null>(null)
export const usePrinter = () => useContext(PrinterContext)!
export function PrinterScope({ owner, children }: { owner: string; children: ReactNode }) {
  const value = useDevice(owner)
  return <PrinterContext.Provider value={value}>{children}</PrinterContext.Provider>
}
const drivers = navigator as Drivers
/** iPhone dan peramban lain tanpa Bluetooth atau serial tetap bisa mencetak lewat dialog sistem. */
export const directPrint = () => !!(drivers.bluetooth || drivers.serial)
export function PrinterChip() {
  const { show } = useScreen()
  const { device, busy, memory } = usePrinter()
  const direct = directPrint()
  return (
    <ReadyChip
      icon="Printer"
      name={device?.name ?? 'Printer'}
      status={
        busy
          ? 'sedang dipakai'
          : device
            ? 'tersambung'
            : !direct
              ? 'memakai dialog cetak'
              : memory.name
                ? 'terputus, sambungkan lagi'
                : 'belum terhubung'
      }
      ready={!!device || !direct}
      on={() => show('Printer struk', <PrinterSheet />)}
    />
  )
}
export function PrinterStatus() {
  const { device } = usePrinter()
  if (!device) return null
  return (
    <small className="printer-linked">
      <Icon name="Printer" size={16} />
      Terhubung · {device.name}
    </small>
  )
}
export function PaperWidth() {
  const { memory, keep } = usePrinter()
  return (
    <fieldset className="segment">
      <legend>Lebar kertas</legend>
      {([32, 48] as const).map((width) => (
        <button
          key={width}
          type="button"
          aria-pressed={memory.width === width}
          onClick={() => keep({ width })}
        >
          {width === 32 ? '58 mm' : '80 mm'}
        </button>
      ))}
    </fieldset>
  )
}
function PrinterSheet() {
  const { device, busy, message, memory, keep, connect, release, send } = usePrinter()
  const bluetooth = !!drivers.bluetooth,
    serial = !!drivers.serial
  if (!directPrint())
    return (
      <div className="printer-sheet">
        <p>
          <strong>Peramban ini tidak bisa tersambung langsung ke printer thermal.</strong>
        </p>
        <p>
          Ini berlaku untuk semua peramban di iPhone. Setelah transaksi, buka struk lalu pilih Cetak biasa untuk
          dialog cetak sistem, Unduh untuk PDF, atau Bagikan.
        </p>
        <PaperWidth />
        <small>Untuk sambungan langsung, gunakan Chrome di Android atau komputer.</small>
      </div>
    )
  return (
    <div className="printer-sheet">
      {device ? (
        <>
          <div className="printer-now">
            <Icon name="Printer" size={24} />
            <span>
              <strong>{device.name}</strong>
              <small>Tersambung lewat {device.serial ? 'USB' : 'Bluetooth'}</small>
            </span>
          </div>
          <PaperWidth />
          <button
            className="primary"
            disabled={busy}
            onClick={() => void send(testBytes(memory.width, device.name))}
          >
            Uji cetak
          </button>
        </>
      ) : (
        <>
          <p>
            {memory.name
              ? 'Terakhir dipakai: ' + memory.name + '. Sambungan terputus setiap kali halaman dimuat ulang.'
              : 'Nyalakan printer, dekatkan, dan pastikan tidak sedang dipakai perangkat lain.'}
          </p>
          <PaperWidth />
          {memory.name && (memory.serial ? serial : bluetooth) && (
            <button
              className="primary"
              disabled={busy}
              onClick={() => void connect(memory.serial, memory.serial ? undefined : memory.name)}
            >
              Sambungkan lagi ke {memory.name}
            </button>
          )}
        </>
      )}
      {bluetooth && (
        <button
          className={device || memory.name ? 'btn' : 'primary'}
          disabled={busy}
          onClick={() => void connect(false)}
        >
          {device || memory.name ? 'Pilih printer Bluetooth lain' : 'Cari printer Bluetooth'}
        </button>
      )}
      {serial && (
        <button
          className={bluetooth || device || memory.name ? 'btn' : 'primary'}
          disabled={busy}
          onClick={() => void connect(true)}
        >
          Pakai printer USB
        </button>
      )}
      {device && (
        <button className="link" disabled={busy} onClick={release}>
          Putuskan printer
        </button>
      )}
      <p role="status" className="printer-message">
        {busy && !message ? 'Menyambungkan…' : message}
      </p>
      {device && (
        <details>
          <summary>Hasil cetak terpotong atau acak?</summary>
          <label>
            Paket {memory.size} byte
            <input
              type="range"
              min="20"
              max="240"
              step="10"
              value={memory.size}
              onChange={(e) => keep({ size: +e.target.value })}
            />
          </label>
          <label>
            Jeda {memory.delay} ms
            <input
              type="range"
              min="0"
              max="200"
              step="5"
              value={memory.delay}
              onChange={(e) => keep({ delay: +e.target.value })}
            />
          </label>
        </details>
      )}
    </div>
  )
}
/** Cetak langsung ke printer yang tersambung, atau jalan pintas untuk menyambungkannya. */
export function LocalPrinter({ order, style, token }: { order: Order; style: PrintStyle; token?: string }) {
  const { show } = useScreen()
  const { device, busy, message, memory, send } = usePrinter()
  if (!directPrint()) return null
  return (
    <>
      {device ? (
        <button
          className="primary"
          disabled={busy}
          onClick={async () =>
            void send(thermalBytes(order, memory.width, style, token, await thermalLogo(order, style)))
          }
        >
          Cetak ke {device.name}
        </button>
      ) : (
        <Notice action="Hubungkan" on={() => show('Printer struk', <PrinterSheet />)}>
          Printer thermal belum tersambung.
        </Notice>
      )}
      {message && <small role="status">{message}</small>}
    </>
  )
}
