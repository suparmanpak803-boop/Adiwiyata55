// ThrowAim — tarik dan lepas untuk melempar (Pointer Events: touch + mouse).
// Lintasan titik-titik tampil saat menarik; kekuatan sesuai panjang tarikan.
// Mode satu-ketukan: ketuk target untuk melempar.
// Generik: tidak ada konten misi di sini.

'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { getar, klik, lempar as sfxLempar } from '../suara'
import { clamp, useKurangiAnimasi } from './util'

export interface ThrowAimProps {
  label: string
  ikon?: ReactNode
  /** Label target untuk mode satu-ketukan (bila tidak diisi, tombol "Lempar!"). */
  targetLabel?: string
  /** Bila true, tarik diganti ketuk target untuk melempar. */
  modeSatuKetukan?: boolean
  disabled?: boolean
  /** Bila true, permainan dijeda. Komponen ini tidak punya jam sendiri,
   *  jadi prop diterima saja. */
  terjeda?: boolean
  /** Teks saat belum bisa melempar karena target belum dipilih
   *  (bila tidak diisi, dipakai teks umum). */
  petunjukPilih?: string
  /** Dipanggil saat seretan mulai/berakhir (untuk panduan langkah di misi). */
  onTarikChange?: (aktif: boolean) => void
  /** kekuatan 0..1, arah derajat (0 = kanan, -90 = lurus ke atas). */
  onLempar: (kekuatan: number, arahDerajat: number) => void
}

interface Titik {
  x: number
  y: number
}

const TARIK_MAKS = 120
const AREA_TINGGI = 280

export function ThrowAim({
  label,
  ikon,
  targetLabel,
  modeSatuKetukan = false,
  disabled = false,
  terjeda = false,
  petunjukPilih,
  onTarikChange,
  onLempar,
}: ThrowAimProps) {
  const kurangi = useKurangiAnimasi()
  const [tarik, setTarik] = useState<Titik | null>(null)
  const [titik, setTitik] = useState<Titik[]>([])
  const [terbang, setTerbang] = useState(false)

  // Kabari misi saat seretan mulai/berakhir, supaya panduan langkah di
  // atas bisa mengikuti aksi pemain. Disimpan di ref agar efek di bawah
  // tidak jalan ulang setiap render.
  const tarikCbRef = useRef(onTarikChange)
  tarikCbRef.current = onTarikChange
  useEffect(() => {
    tarikCbRef.current?.(tarik !== null)
  }, [tarik])

  const areaRef = useRef<HTMLDivElement | null>(null)
  const bendaRef = useRef<HTMLButtonElement | null>(null)
  const awalRef = useRef<Titik | null>(null)
  const tarikRef = useRef<Titik | null>(null)
  const asalRef = useRef<Titik>({ x: 48, y: 220 })
  const lebarRef = useRef(600)
  const animRef = useRef<Animation | null>(null)
  const timerRef = useRef<number | null>(null)
  // Kekuatan bidikan keyboard (0..1); arah tetap -60° (sama seperti
  // lemparan mode satu-ketukan). Bidik tong/zona dipilih lewat tombol
  // terpisah di misi, jadi keyboard hanya mengatur kekuatan.
  const bidikRef = useRef(0.7)

  useEffect(
    () => () => {
      if (animRef.current) animRef.current.cancel()
      if (timerRef.current) window.clearTimeout(timerRef.current)
    },
    [],
  )

  /** Titik lintasan parabola dari kecepatan awal (koordinat area). */
  const hitungLintasan = (asal: Titik, v: Titik): Titik[] => {
    const g = 1500
    const hasil: Titik[] = []
    for (let t = 0.05; t <= 0.5; t += 0.05) {
      const p = { x: asal.x + v.x * t, y: asal.y + v.y * t + 0.5 * g * t * t }
      if (p.x < 0 || p.x > lebarRef.current || p.y < 0 || p.y > AREA_TINGGI) break
      hasil.push(p)
    }
    return hasil
  }

  const lemparSekarang = (kekuatan: number, arahDerajat: number, v: Titik) => {
    const el = bendaRef.current
    setTerbang(true)
    sfxLempar()
    getar(15)
    const panggil = () => {
      setTerbang(false)
      setTarik(null)
      setTitik([])
      tarikRef.current = null
      onLempar(kekuatan, arahDerajat)
    }
    if (kurangi || !el || !el.animate) {
      panggil()
      return
    }
    const asal = asalRef.current
    const lintasan = hitungLintasan(asal, v)
    const bingkai = lintasan.map((p) => ({
      transform: `translate(${p.x - asal.x}px, ${p.y - asal.y}px)`,
    }))
    if (bingkai.length === 0) {
      panggil()
      return
    }
    try {
      const anim = el.animate(bingkai, { duration: 500, easing: 'cubic-bezier(.2,.6,.4,1)' })
      animRef.current = anim
      anim.onfinish = () => {
        anim.cancel()
        panggil()
      }
    } catch {
      panggil()
    }
  }

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || terbang || modeSatuKetukan) return
    klik()
    ukurAsal()
    awalRef.current = { x: e.clientX, y: e.clientY }
    tarikRef.current = { x: 0, y: 0 }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Abaikan: perangkat tidak mendukung pointer capture.
    }
  }

  /** Ukur posisi awal benda di dalam area (dipakai drag & keyboard). */
  const ukurAsal = () => {
    const area = areaRef.current
    const benda = bendaRef.current
    if (area && benda) {
      const ra = area.getBoundingClientRect()
      const rb = benda.getBoundingClientRect()
      lebarRef.current = ra.width
      asalRef.current = { x: rb.left + rb.width / 2 - ra.left, y: rb.top + rb.height / 2 - ra.top }
    }
  }

  /** Kecepatan awal dari kekuatan (0..1) dengan arah tetap -60°. */
  const kecepatanBidik = (kekuatan: number): Titik => {
    const mag = kekuatan * TARIK_MAKS * 5
    return { x: mag * 0.5, y: -mag * 0.866 }
  }

  // Keyboard: Panah Atas/Bawah = kekuatan ±0.1 (lintasan tampil),
  // Spasi/Enter = lempar dengan kekuatan itu.
  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || terbang || modeSatuKetukan) return
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      const k = clamp(bidikRef.current + (e.key === 'ArrowUp' ? 0.1 : -0.1), 0, 1)
      bidikRef.current = k
      ukurAsal()
      const v = kecepatanBidik(k)
      tarikRef.current = { x: -v.x / 5, y: -v.y / 5 }
      setTarik(tarikRef.current)
      setTitik(hitungLintasan(asalRef.current, v))
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      if (e.repeat) return
      ukurAsal()
      const k = bidikRef.current
      lemparSekarang(k, -60, kecepatanBidik(k))
    }
  }

  // Keyboard level-window (capture): Panah Atas/Bawah = kekuatan,
  // Spasi/Enter = lempar — jalan walau fokus tidak di tombol benda
  // (mis. pemain memakai mouse). Handler elemen di atas tetap ada
  // sebagai cadangan; capture + stopPropagation mencegah aksi ganda.
  // Listener hanya terpasang saat tahap aktif (tidak disabled, tidak
  // sedang terbang, bukan mode satu-ketukan, tidak terjeda). Handler
  // disimpan di ref supaya selalu memakai closure terbaru (mis.
  // onLempar dari parent) tanpa memasang-ulang listener tiap render.
  // Bila fokus di sebuah tombol, biarkan perilaku bawaan tombol itu —
  // jangan preventDefault, jangan aksi ganda.
  const onKeyDownWindow = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown' && e.key !== ' ' && e.key !== 'Enter') return
    const target = e.target as HTMLElement | null
    const tag = target?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return
    if (tag === 'BUTTON') return
    if (e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    e.stopPropagation()
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const k = clamp(bidikRef.current + (e.key === 'ArrowUp' ? 0.1 : -0.1), 0, 1)
      bidikRef.current = k
      ukurAsal()
      const v = kecepatanBidik(k)
      tarikRef.current = { x: -v.x / 5, y: -v.y / 5 }
      setTarik(tarikRef.current)
      setTitik(hitungLintasan(asalRef.current, v))
    } else {
      if (e.repeat) return
      ukurAsal()
      const k = bidikRef.current
      lemparSekarang(k, -60, kecepatanBidik(k))
    }
  }
  const onKeyDownWindowRef = useRef(onKeyDownWindow)
  onKeyDownWindowRef.current = onKeyDownWindow
  useEffect(() => {
    if (disabled || terbang || modeSatuKetukan || terjeda) return
    const h = (e: KeyboardEvent) => onKeyDownWindowRef.current(e)
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }, [disabled, terbang, modeSatuKetukan, terjeda])

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const awal = awalRef.current
    if (!awal || modeSatuKetukan) return
    let dx = e.clientX - awal.x
    let dy = e.clientY - awal.y
    const panjang = Math.hypot(dx, dy)
    if (panjang > TARIK_MAKS) {
      dx = (dx / panjang) * TARIK_MAKS
      dy = (dy / panjang) * TARIK_MAKS
    }
    const p = { x: dx, y: dy }
    tarikRef.current = p
    setTarik(p)
    const v = { x: -dx * 5, y: -dy * 5 }
    setTitik(hitungLintasan(asalRef.current, v))
  }

  const onPointerUp = () => {
    const p = tarikRef.current
    awalRef.current = null
    if (!p) return
    const panjang = Math.hypot(p.x, p.y)
    if (panjang < 14) {
      setTarik(null)
      setTitik([])
      tarikRef.current = null
      return
    }
    const kekuatan = clamp(panjang / TARIK_MAKS, 0, 1)
    const v = { x: -p.x * 5, y: -p.y * 5 }
    const arah = (Math.atan2(v.y, v.x) * 180) / Math.PI
    lemparSekarang(kekuatan, arah, v)
  }

  const onPointerCancel = () => {
    awalRef.current = null
    tarikRef.current = null
    setTarik(null)
    setTitik([])
  }

  const lemparSatuKetukan = () => {
    if (disabled || terbang) return
    const v = { x: 350, y: -450 }
    lemparSekarang(0.7, -60, v)
  }

  const kekuatan = tarik ? clamp(Math.hypot(tarik.x, tarik.y) / TARIK_MAKS, 0, 1) : 0

  return (
    <div className="aia-stack">

      <div
        ref={areaRef}
        className="ix-lempar-area"
        aria-label={`Area lempar: ${label}`}
      >
        {titik.map((p, i) => (
          <span key={i} className="ix-lempar-titik" style={{ left: p.x, top: p.y }} aria-hidden="true" />
        ))}
        {disabled && !terbang && (
          <span className="ix-lempar-tunggu">{petunjukPilih ?? 'Pilih dulu targetnya di atas.'}</span>
        )}
        {!terbang && (
          <span className="ix-lempar-nama" aria-hidden="true">{label}</span>
        )}
        {!disabled && !tarik && !terbang && (
          <span className="ix-lempar-seret" aria-hidden="true">↙ Tarik ke sini</span>
        )}
        <button
          type="button"
          ref={bendaRef}
          className={`ix-lempar-benda${!disabled && !tarik && !terbang ? ' ix-lempar-benda-siap' : ''}`}
          style={{
            transform: tarik ? `translate(${tarik.x}px, ${tarik.y}px)` : undefined,
            opacity: terbang ? 0.4 : 1,
            cursor: modeSatuKetukan ? 'default' : 'grab',
          }}
          disabled={disabled || terbang}
          aria-label={`${label}. ${modeSatuKetukan ? 'Ketuk target untuk melempar.' : 'Tahan lalu tarik ke belakang, lepas untuk melempar.'}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          onKeyDown={onKeyDown}
        >
          {ikon}
        </button>
      </div>

      <div className="ix-lempar-meter-wrap">
        <span className="ix-lempar-meter-label">Kekuatan</span>
        <div className="ix-lempar-meter" role="progressbar" aria-valuenow={Math.round(kekuatan * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Kekuatan lemparan">
          <span style={{ width: `${kekuatan * 100}%` }} />
        </div>
        <span className="ix-lempar-meter-angka" aria-hidden="true">{Math.round(kekuatan * 100)}%</span>
      </div>
      <div className="ix-lempar-petunjuk" role="status">
        {modeSatuKetukan ? (
          <><strong>Ketuk target untuk melempar {label}.</strong></>
        ) : disabled ? (
          <><strong>{petunjukPilih ?? 'Pilih dulu targetnya di atas.'}</strong></>
        ) : tarik ? (
          <><strong>Kekuatan {Math.round(kekuatan * 100)}% — lepas untuk melempar!</strong></>
        ) : (
          <><strong>Seret {label} ke belakang, lalu lepas.</strong> Makin jauh tarikannya, makin kuat lemparannya.</>
        )}
        {!modeSatuKetukan && (
          <span className="ix-lempar-kbd">
            Atau pakai keyboard: <kbd>↑</kbd> <kbd>↓</kbd> kekuatan · <kbd>Spasi</kbd> lempar
          </span>
        )}
      </div>

      {modeSatuKetukan && (
        <button
          type="button"
          className="ix-btn-utama ix-btn-block"
          disabled={disabled || terbang}
          onClick={lemparSatuKetukan}
        >
          {targetLabel ? `Lempar ke ${targetLabel}` : 'Lempar!'}
        </button>
      )}
    </div>
  )
}
