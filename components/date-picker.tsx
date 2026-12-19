'use client'

import { useEffect, useRef, useState } from 'react'
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { bunyiDitolak, bunyiKlik } from '@/components/auth-sound'
import './date-picker.css'

// Pemilih tanggal kustom gaya kartu gelap hijau Adiwiyata, menggantikan
// input tanggal native. Nilai tetap format YYYY-MM-DD (dan
// YYYY-MM-DDTHH:mm untuk tanggal+waktu, YYYY-MM untuk bulan), sama
// seperti input native sebelumnya, jadi logika form tidak berubah.

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]
const NAMA_BULAN_SINGKAT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const HURUF_HARI = ['S', 'S', 'R', 'K', 'J', 'S', 'M'] // Senin dulu

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function formatTanggal(y: number, m: number, d: number) {
  return `${y}-${pad(m + 1)}-${pad(d)}`
}

function parseTanggal(value: string): { y: number; m: number; d: number } | null {
  const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!cocok) return null
  return { y: Number(cocok[1]), m: Number(cocok[2]) - 1, d: Number(cocok[3]) }
}

export function hariIniJakarta(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
}

function tanggalPanjang(value: string): string {
  const p = parseTanggal(value)
  if (!p) return ''
  const hari = NAMA_HARI[new Date(p.y, p.m, p.d).getDay()]
  return `${hari}, ${p.d} ${NAMA_BULAN[p.m]} ${p.y}`
}

function tanggalSingkat(value: string): string {
  const p = parseTanggal(value)
  if (!p) return ''
  const hari = NAMA_HARI[new Date(p.y, p.m, p.d).getDay()].slice(0, 3)
  return `${hari}, ${p.d} ${NAMA_BULAN_SINGKAT[p.m]} ${p.y}`
}

function geserHari(value: string, delta: number): string {
  const p = parseTanggal(value)
  if (!p) return value
  const t = new Date(p.y, p.m, p.d + delta)
  return formatTanggal(t.getFullYear(), t.getMonth(), t.getDate())
}

function geserBulan(value: string, delta: number): string {
  const p = parseTanggal(value)
  if (!p) return value
  const target = new Date(p.y, p.m + delta, 1)
  const hariTerakhir = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  return formatTanggal(target.getFullYear(), target.getMonth(), Math.min(p.d, hariTerakhir))
}

type PanelPosisi = { top: number; left: number }

function usePanelPosisi(open: boolean, triggerRef: React.RefObject<HTMLButtonElement | null>, panelRef: React.RefObject<HTMLDivElement | null>) {
  const [posisi, setPosisi] = useState<PanelPosisi | null>(null)
  useEffect(() => {
    if (!open) return
    const hitung = () => {
      const trigger = triggerRef.current
      const panel = panelRef.current
      if (!trigger || !panel) return
      const rect = trigger.getBoundingClientRect()
      const lebarPanel = panel.offsetWidth
      const tinggiPanel = panel.offsetHeight
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - lebarPanel - 8))
      let top = rect.bottom + 8
      if (top + tinggiPanel > window.innerHeight - 8 && rect.top - tinggiPanel - 8 >= 8) {
        top = rect.top - tinggiPanel - 8
      }
      // Panel tidak pernah keluar layar: bila ruang bawah dan atas
      // sama-sama kurang (layar pendek), panel dijepit ke tepi
      // viewport dan isinya bergulir (max-height di CSS).
      top = Math.max(8, Math.min(top, window.innerHeight - tinggiPanel - 8))
      setPosisi({ top, left })
    }
    hitung()
    window.addEventListener('resize', hitung)
    window.addEventListener('scroll', hitung, true)
    return () => {
      setPosisi(null)
      window.removeEventListener('resize', hitung)
      window.removeEventListener('scroll', hitung, true)
    }
  }, [open, triggerRef, panelRef])
  return posisi
}

function useTutupDiLuar(open: boolean, tutup: () => void, refs: React.RefObject<HTMLElement | null>[]) {
  useEffect(() => {
    if (!open) return
    const handler = (event: MouseEvent) => {
      const target = event.target as Node
      if (refs.some((ref) => ref.current?.contains(target))) return
      tutup()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
}

export type DatePickerProps = {
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  min?: string
  max?: string
  disabled?: boolean
  /** Nama field untuk FormData (input tersembunyi). */
  name?: string
  /** Label untuk pembaca layar, mis. "Tanggal" atau "Dari tanggal". */
  label: string
  placeholder?: string
  /** Boleh dikosongkan lewat tombol Hapus di panel. */
  clearable?: boolean
  /** Tanggal yang ditandai coret, mis. hari libur yang sudah tercatat. */
  markedDates?: ReadonlySet<string>
  markedLabel?: string
}

export function DatePicker({
  value: valueProp,
  defaultValue = '',
  onChange,
  min,
  max,
  disabled = false,
  name,
  label,
  placeholder = 'Pilih tanggal',
  clearable = false,
  markedDates,
  markedLabel = 'hari libur tercatat',
}: DatePickerProps) {
  const [internal, setInternal] = useState(defaultValue)
  const value = valueProp ?? internal
  const [open, setOpen] = useState(false)
  const [fokus, setFokus] = useState('')
  const [arah, setArah] = useState<1 | -1>(1)
  const [liveText, setLiveText] = useState('')
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const posisi = usePanelPosisi(open, triggerRef, panelRef)
  useTutupDiLuar(open, () => setOpen(false), [triggerRef, panelRef])

  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => {
      panelRef.current?.querySelector<HTMLButtonElement>(`[data-date="${fokus}"]`)?.focus({ preventScroll: true })
    }, 30)
    return () => clearTimeout(timer)
    // Hanya saat panel dibuka, bukan tiap fokus berpindah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const hariIni = hariIniJakarta()
  const fokusParsed = parseTanggal(fokus) ?? parseTanggal(value) ?? parseTanggal(hariIni)!
  const viewY = fokusParsed.y
  const viewM = fokusParsed.m

  function ubahValue(next: string) {
    if (valueProp === undefined) setInternal(next)
    onChange?.(next)
  }

  function buka() {
    if (disabled) return
    let awal = value || hariIni
    if (min && awal < min) awal = min
    if (max && awal > max) awal = max
    setFokus(awal)
    setOpen(true)
    bunyiKlik(0.5)
  }

  function tutup(fokusKeTrigger = false) {
    setOpen(false)
    if (fokusKeTrigger) triggerRef.current?.focus()
  }

  function pilih(tanggal: string) {
    if ((min && tanggal < min) || (max && tanggal > max)) {
      bunyiDitolak()
      setLiveText(
        min && tanggal < min
          ? `${tanggalPanjang(tanggal)} tidak bisa dipilih, sebelum tanggal paling awal ${tanggalPanjang(min)}.`
          : `${tanggalPanjang(tanggal)} tidak bisa dipilih, sesudah tanggal paling akhir ${tanggalPanjang(max ?? tanggal)}.`,
      )
      return
    }
    ubahValue(tanggal)
    setLiveText(`Tanggal dipilih: ${tanggalPanjang(tanggal)}.`)
    bunyiKlik(0.6)
    tutup(true)
  }

  function pindahFokus(tanggal: string, fokusDom = true) {
    setFokus(tanggal)
    if (fokusDom) {
      requestAnimationFrame(() => {
        panelRef.current?.querySelector<HTMLButtonElement>(`[data-date="${tanggal}"]`)?.focus()
      })
    }
  }

  function gantiBulan(delta: number) {
    setArah(delta > 0 ? 1 : -1)
    bunyiKlik(0.4)
    pindahFokus(geserBulan(fokus || hariIni, delta), false)
  }

  // Chevron mundur rata/memudar bila bulan sebelumnya seluruhnya
  // sebelum min; maju bila bulan berikutnya seluruhnya sesudah max.
  const bulanSebelumnyaTerakhir = formatTanggal(
    new Date(viewY, viewM, 0).getFullYear(),
    new Date(viewY, viewM, 0).getMonth(),
    new Date(viewY, viewM, 0).getDate(),
  )
  const bulanBerikutnyaPertama = formatTanggal(
    new Date(viewY, viewM + 1, 1).getFullYear(),
    new Date(viewY, viewM + 1, 1).getMonth(),
    1,
  )
  const mundurMati = Boolean(min && bulanSebelumnyaTerakhir < min)
  const majuMati = Boolean(max && bulanBerikutnyaPertama > max)

  const offsetAwal = (new Date(viewY, viewM, 1).getDay() + 6) % 7
  const jumlahHari = new Date(viewY, viewM + 1, 0).getDate()
  const jumlahBaris = Math.ceil((offsetAwal + jumlahHari) / 7)
  const sel: (string | null)[] = [
    ...Array.from({ length: offsetAwal }, () => null),
    ...Array.from({ length: jumlahHari }, (_, i) => formatTanggal(viewY, viewM, i + 1)),
  ]
  while (sel.length < jumlahBaris * 7) sel.push(null)

  function onGridKeyDown(event: React.KeyboardEvent) {
    const sekarang = fokus || hariIni
    let target: string | null = null
    if (event.key === 'ArrowLeft') target = geserHari(sekarang, -1)
    else if (event.key === 'ArrowRight') target = geserHari(sekarang, 1)
    else if (event.key === 'ArrowUp') target = geserHari(sekarang, -7)
    else if (event.key === 'ArrowDown') target = geserHari(sekarang, 7)
    else if (event.key === 'Home') target = geserHari(sekarang, -((new Date(parseTanggal(sekarang)!.y, parseTanggal(sekarang)!.m, parseTanggal(sekarang)!.d).getDay() + 6) % 7))
    else if (event.key === 'End') target = geserHari(sekarang, 6 - ((new Date(parseTanggal(sekarang)!.y, parseTanggal(sekarang)!.m, parseTanggal(sekarang)!.d).getDay() + 6) % 7))
    else if (event.key === 'PageUp') { event.preventDefault(); setArah(-1); pindahFokus(geserBulan(sekarang, -1)); return }
    else if (event.key === 'PageDown') { event.preventDefault(); setArah(1); pindahFokus(geserBulan(sekarang, 1)); return }
    else if (event.key === 'Escape') { event.preventDefault(); tutup(true); return }
    else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pilih(sekarang); return }
    else return
    event.preventDefault()
    const p = parseTanggal(target)!
    if (p.y !== viewY || p.m !== viewM) setArah(target > sekarang ? 1 : -1)
    bunyiKlik(0.25)
    pindahFokus(target)
  }

  return (
    <span className="dp-wrap">
      {name && <input name={name} type="hidden" value={value} />}
      <button
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={value ? `${label}: ${tanggalPanjang(value)}` : `${label}: belum dipilih`}
        className="dp-trigger"
        disabled={disabled}
        onClick={() => (open ? tutup() : buka())}
        ref={triggerRef}
        type="button"
      >
        <Calendar aria-hidden="true" />
        <span className={value ? undefined : 'dp-placeholder'}>{value ? tanggalSingkat(value) : placeholder}</span>
        <ChevronDown aria-hidden="true" className="dp-chevron" />
      </button>
      {open && (
        <div
          aria-label={`Pilih tanggal ${label}`}
          className="dp-panel"
          onKeyDown={(event) => {
            if (event.key === 'Escape') { event.preventDefault(); tutup(true) }
          }}
          ref={panelRef}
          role="dialog"
          style={{ top: posisi?.top ?? 0, left: posisi?.left ?? 0, visibility: posisi ? 'visible' : 'hidden' }}
        >
          <div className="dp-month-row">
            <span className="dp-month-name" key={`${viewY}-${viewM}`}>{NAMA_BULAN[viewM]} {viewY}</span>
            <span className="dp-month-nav">
              <button
                aria-label="Bulan sebelumnya"
                className={`dp-nav${mundurMati ? ' is-flat' : ''}`}
                disabled={mundurMati}
                onClick={() => gantiBulan(-1)}
                type="button"
              >
                <ChevronLeft aria-hidden="true" />
              </button>
              <button
                aria-label="Bulan berikutnya"
                className={`dp-nav${majuMati ? ' is-flat' : ''}`}
                disabled={majuMati}
                onClick={() => gantiBulan(1)}
                type="button"
              >
                <ChevronRight aria-hidden="true" />
              </button>
            </span>
          </div>
          <div aria-hidden="true" className="dp-weekdays">
            {HURUF_HARI.map((huruf, i) => <span key={i}>{huruf}</span>)}
          </div>
          <div className="dp-grid-height" style={{ height: jumlahBaris * 44 }}>
            <div
              aria-label={`${NAMA_BULAN[viewM]} ${viewY}`}
              className={`dp-grid ${arah > 0 ? 'dp-slide-next' : 'dp-slide-prev'}`}
              key={`${viewY}-${viewM}`}
              onKeyDown={onGridKeyDown}
              role="grid"
            >
              {Array.from({ length: jumlahBaris }, (_, baris) => (
                <div className="dp-row" key={baris} role="row">
                  {sel.slice(baris * 7, baris * 7 + 7).map((tanggal, kolom) => {
                    if (!tanggal) return <span className="dp-cell-empty" key={kolom} role="gridcell" />
                    const p = parseTanggal(tanggal)!
                    const terlarang = Boolean((min && tanggal < min) || (max && tanggal > max))
                    const ditandai = markedDates?.has(tanggal)
                    const terpilih = tanggal === value
                    return (
                      <span aria-selected={terpilih} className="dp-cell" key={tanggal} role="gridcell">
                        <button
                          aria-label={`${tanggalPanjang(tanggal)}${ditandai ? `, ${markedLabel}` : ''}${terpilih ? ', terpilih' : ''}${terlarang ? ', tidak tersedia' : ''}`}
                          className={[
                            'dp-day',
                            tanggal < hariIni ? 'is-past' : '',
                            terlarang ? 'is-disabled' : '',
                            ditandai ? 'is-marked' : '',
                            terpilih ? 'is-selected' : '',
                          ].filter(Boolean).join(' ')}
                          data-date={tanggal}
                          onClick={() => pilih(tanggal)}
                          onFocus={() => setFokus(tanggal)}
                          tabIndex={tanggal === fokus ? 0 : -1}
                          type="button"
                        >
                          <span className="dp-day-number">{p.d}</span>
                          {tanggal === hariIni && <span aria-hidden="true" className="dp-today-dot" />}
                        </button>
                      </span>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
          <div className="dp-footer">
            <span className="dp-footer-text">{value ? tanggalPanjang(value) : 'Belum dipilih'}</span>
            <span className="dp-footer-actions">
              {clearable && value && (
                <button
                  className="dp-clear"
                  onClick={() => {
                    ubahValue('')
                    setLiveText('Tanggal dikosongkan.')
                    bunyiKlik(0.2)
                    tutup(true)
                  }}
                  type="button"
                >
                  Hapus
                </button>
              )}
              {value !== hariIni && !(min && hariIni < min) && !(max && hariIni > max) && (
                <button className="dp-today" onClick={() => pilih(hariIni)} type="button">
                  Hari ini
                </button>
              )}
            </span>
          </div>
        </div>
      )}
      <span aria-live="polite" className="auth-sr-only">{liveText}</span>
    </span>
  )
}

function BagianWaktu({
  label,
  value,
  maks,
  onCommit,
  onKoreksi,
  disabled,
}: {
  label: string
  value: string
  maks: number
  onCommit: (value: string) => void
  onKoreksi?: (pesan: string) => void
  disabled?: boolean
}) {
  const [teks, setTeks] = useState<string | null>(null)
  const tampil = teks ?? value
  // Nilai di luar rentang tidak lagi dijepit diam-diam: koreksinya
  // diumumkan lewat live region pemanggil.
  function commit(digits: string) {
    const mentah = Number.parseInt(digits, 10)
    const angka = Math.max(0, Math.min(maks, Number.isNaN(mentah) ? 0 : mentah))
    if (digits !== '' && angka !== mentah) {
      onKoreksi?.(`${label} ${digits} di luar rentang, disesuaikan menjadi ${pad(angka)}.`)
    } else if (digits === '') {
      onKoreksi?.(`${label} kosong, diisi ${pad(angka)}.`)
    }
    onCommit(pad(angka))
  }
  return (
    <input
      aria-label={label}
      className="dp-time-part"
      disabled={disabled}
      inputMode="numeric"
      maxLength={2}
      onBlur={() => {
        if (teks === null) return
        commit(teks)
        setTeks(null)
      }}
      onChange={(event) => {
        const digits = event.target.value.replace(/\D/g, '').slice(0, 2)
        setTeks(digits)
        if (digits.length === 2) commit(digits)
      }}
      onFocus={(event) => event.target.select()}
      placeholder="00"
      type="text"
      value={tampil}
    />
  )
}

export function TimeField({
  value,
  onChange,
  label,
  disabled = false,
}: {
  value: string
  onChange: (value: string) => void
  label: string
  disabled?: boolean
}) {
  const [jam = '', menit = ''] = value.split(':')
  const [koreksi, setKoreksi] = useState('')
  return (
    <span className="dp-time" role="group" aria-label={label}>
      <BagianWaktu disabled={disabled} label={`${label}, jam`} maks={23} onCommit={(v) => onChange(`${v}:${menit || '00'}`)} onKoreksi={setKoreksi} value={jam} />
      <span aria-hidden="true" className="dp-time-colon">:</span>
      <BagianWaktu disabled={disabled} label={`${label}, menit`} maks={59} onCommit={(v) => onChange(`${jam || '00'}:${v}`)} onKoreksi={setKoreksi} value={menit} />
      <span aria-live="polite" className="auth-sr-only">{koreksi}</span>
    </span>
  )
}

export function DateTimePicker({
  value,
  onChange,
  label,
  disabled = false,
}: {
  value: string
  onChange: (value: string) => void
  label: string
  disabled?: boolean
}) {
  const [tanggal = '', waktu = ''] = value.split('T')
  // Jam yang diisi sebelum tanggal dipilih disimpan dulu di sini,
  // tidak dibuang; begitu tanggal dipilih jam itu langsung dipakai.
  const [waktuTersimpan, setWaktuTersimpan] = useState('')
  const waktuEfektif = waktu || waktuTersimpan
  return (
    <span className="dp-datetime">
      <DatePicker
        disabled={disabled}
        label={label}
        onChange={(next) => onChange(next ? `${next}T${waktuEfektif || '00:00'}` : '')}
        value={tanggal}
      />
      <TimeField
        disabled={disabled}
        label={label}
        onChange={(next) => {
          setWaktuTersimpan(next)
          if (tanggal) onChange(`${tanggal}T${next}`)
        }}
        value={waktuEfektif}
      />
    </span>
  )
}

export function MonthPicker({
  value,
  onChange,
  label,
  disabled = false,
}: {
  value: string
  onChange: (value: string) => void
  label: string
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const cocok = /^(\d{4})-(\d{2})$/.exec(value)
  const [tahun, setTahun] = useState(cocok ? Number(cocok[1]) : Number(hariIniJakarta().slice(0, 4)))
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const posisi = usePanelPosisi(open, triggerRef, panelRef)
  useTutupDiLuar(open, () => setOpen(false), [triggerRef, panelRef])

  const tampil = cocok ? `${NAMA_BULAN[Number(cocok[2]) - 1]} ${cocok[1]}` : 'Pilih bulan'

  return (
    <span className="dp-wrap">
      <button
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`${label}: ${tampil}`}
        className="dp-trigger"
        disabled={disabled}
        onClick={() => {
          if (cocok) setTahun(Number(cocok[1]))
          setOpen((current) => !current)
          bunyiKlik(0.5)
        }}
        ref={triggerRef}
        type="button"
      >
        <Calendar aria-hidden="true" />
        <span>{tampil}</span>
        <ChevronDown aria-hidden="true" className="dp-chevron" />
      </button>
      {open && (
        <div
          aria-label={`Pilih bulan ${label}`}
          className="dp-panel dp-panel-month"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              setOpen(false)
              triggerRef.current?.focus()
            }
          }}
          ref={panelRef}
          role="dialog"
          style={{ top: posisi?.top ?? 0, left: posisi?.left ?? 0, visibility: posisi ? 'visible' : 'hidden' }}
        >
          <div className="dp-month-row">
            <span className="dp-month-name">{tahun}</span>
            <span className="dp-month-nav">
              <button aria-label="Tahun sebelumnya" className="dp-nav" onClick={() => { setTahun((t) => t - 1); bunyiKlik(0.4) }} type="button">
                <ChevronLeft aria-hidden="true" />
              </button>
              <button aria-label="Tahun berikutnya" className="dp-nav" onClick={() => { setTahun((t) => t + 1); bunyiKlik(0.4) }} type="button">
                <ChevronRight aria-hidden="true" />
              </button>
            </span>
          </div>
          <div className="dp-months">
            {NAMA_BULAN.map((nama, i) => {
              const nilai = `${tahun}-${pad(i + 1)}`
              const terpilih = nilai === value
              return (
                <button
                  aria-pressed={terpilih}
                  className={`dp-month-button${terpilih ? ' is-selected' : ''}`}
                  key={nama}
                  onClick={() => {
                    onChange(nilai)
                    bunyiKlik(0.6)
                    setOpen(false)
                    triggerRef.current?.focus()
                  }}
                  type="button"
                >
                  {NAMA_BULAN_SINGKAT[i]}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </span>
  )
}
