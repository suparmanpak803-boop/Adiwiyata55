// TangkapJatuh — tangkap objek yang jatuh dengan keranjang.
// Objek jatuh satu per satu dari atas; keranjang digerakkan mengikuti
// pointer (mouse/sentuh) atau tombol panah keyboard. Objek benar yang
// tertangkap = poin; objek salah yang tertangkap = pengurang skor kecil
// (tanpa hukuman keras); objek benar yang jatuh ke tanah = terlewat.
// Mode satu-ketukan: jatuh lebih pelan + keranjang lebih lebar.
// Skor akhir 0–100 = persen objek benar yang tertangkap, dikurangi 5
// per tangkapan salah (minimal 0). Generik: tidak ada konten misi.

'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronLeft, ChevronRight, Coins, Wind, X } from 'lucide-react'
import { benar, getar, klik, koin, salah, tik } from '../suara'
import { clamp, useKurangiAnimasi } from './util'
import { EfekBenar, EfekSalah } from './umpan-balik'

export interface ObjekJatuh {
  id: string
  label: string
  benar: boolean
  ikon?: ReactNode
}

export interface TangkapJatuhProps {
  objek: ObjekJatuh[]
  /** Jeda (ms) sebelum objek berikutnya muncul. */
  intervalMs?: number
  modeSatuKetukan?: boolean
  disabled?: boolean
  /** Jeda: bekukan jatuhnya objek & kemunculan objek berikutnya. */
  terjeda?: boolean
  /** Latar adegan di dalam arena (rumah, pos maggot, dll). */
  latar?: ReactNode
  onSelesai: (skor: number) => void
}

interface JatuhAktif {
  objek: ObjekJatuh
  x: number
  y: number
}

export function TangkapJatuh({
  objek,
  intervalMs = 1400,
  modeSatuKetukan = false,
  disabled = false,
  terjeda = false,
  latar,
  onSelesai,
}: TangkapJatuhProps) {
  const kurangi = useKurangiAnimasi()
  const [keranjangX, setKeranjangX] = useState(50)
  const [jatuh, setJatuh] = useState<JatuhAktif | null>(null)
  const [hitung, setHitung] = useState({ benar: 0, salah: 0, terlewat: 0 })
  const [umpan, setUmpan] = useState<'benar' | 'salah' | null>(null)
  const [selesai, setSelesai] = useState(false)

  const areaRef = useRef<HTMLDivElement>(null)
  const keranjangRef = useRef(50)
  const jatuhRef = useRef<JatuhAktif | null>(null)
  const idxRef = useRef(0)
  const benarRef = useRef(0)
  const salahRef = useRef(0)
  const terlewatRef = useRef(0)
  const selesaiRef = useRef(false)
  const rafRef = useRef(0)
  const spawnTimerRef = useRef<number | null>(null)
  const umpanTimerRef = useRef<number | null>(null)
  const onSelesaiRef = useRef(onSelesai)
  onSelesaiRef.current = onSelesai
  const disabledRef = useRef(disabled)
  disabledRef.current = disabled
  const modeRef = useRef(modeSatuKetukan)
  modeRef.current = modeSatuKetukan
  const terjedaRef = useRef(terjeda)
  useEffect(() => {
    terjedaRef.current = terjeda
  }, [terjeda])

  const totalBenar = objek.filter((o) => o.benar).length
  const lebarKeranjang = modeSatuKetukan ? 34 : 22

  useEffect(
    () => () => {
      cancelAnimationFrame(rafRef.current)
      if (spawnTimerRef.current) window.clearTimeout(spawnTimerRef.current)
      if (umpanTimerRef.current) window.clearTimeout(umpanTimerRef.current)
    },
    [],
  )

  const tampilUmpan = (jenis: 'benar' | 'salah') => {
    setUmpan(jenis)
    if (umpanTimerRef.current) window.clearTimeout(umpanTimerRef.current)
    umpanTimerRef.current = window.setTimeout(() => setUmpan(null), 900)
  }

  const akhiri = () => {
    if (selesaiRef.current) return
    selesaiRef.current = true
    const dasar = totalBenar > 0 ? (benarRef.current / totalBenar) * 100 : 100
    const skor = clamp(Math.round(dasar - 5 * salahRef.current), 0, 100)
    koin()
    setSelesai(true)
    onSelesaiRef.current(skor)
  }

  const munculkan = (i: number) => {
    const o = objek[i]
    if (!o) return
    const aktif: JatuhAktif = { objek: o, x: 8 + Math.random() * 84, y: 0 }
    jatuhRef.current = aktif
    setJatuh({ ...aktif })
  }

  // Kemunculan objek berikutnya: bila sedang terjeda, tunda sampai jeda selesai.
  const munculTertunda = (i: number) => {
    if (terjedaRef.current) {
      spawnTimerRef.current = window.setTimeout(() => munculTertunda(i), 100)
      return
    }
    munculkan(i)
  }

  const lanjut = () => {
    const i = idxRef.current + 1
    idxRef.current = i
    if (i >= objek.length) {
      akhiri()
      return
    }
    spawnTimerRef.current = window.setTimeout(() => munculTertunda(i), intervalMs)
  }

  // Loop jatuh (rAF) + kemunculan objek pertama.
  useEffect(() => {
    if (objek.length === 0) {
      akhiri()
      return
    }
    idxRef.current = 0
    munculkan(0)
    let terakhir = performance.now()
    const langkah = (t: number) => {
      // Jeda: bekukan jatuhnya objek — buang dt selama jeda supaya
      // objek tidak melompat saat lanjut.
      if (terjedaRef.current) {
        terakhir = t
        rafRef.current = requestAnimationFrame(langkah)
        return
      }
      const dt = Math.min(100, t - terakhir)
      terakhir = t
      const j = jatuhRef.current
      if (j && !selesaiRef.current && !disabledRef.current) {
        const cepat = modeRef.current ? 0.028 : 0.045 // % tinggi area per ms
        j.y += cepat * dt
        const lebar = modeRef.current ? 34 : 22
        const garisTangkap = 84
        if (j.y >= garisTangkap && Math.abs(j.x - keranjangRef.current) <= lebar / 2 + 5) {
          jatuhRef.current = null
          setJatuh(null)
          if (j.objek.benar) {
            benarRef.current += 1
            benar()
            getar(20)
            tampilUmpan('benar')
          } else {
            salahRef.current += 1
            salah()
            getar([40, 40, 40])
            tampilUmpan('salah')
          }
          setHitung({
            benar: benarRef.current,
            salah: salahRef.current,
            terlewat: terlewatRef.current,
          })
          lanjut()
        } else if (j.y >= 100) {
          jatuhRef.current = null
          setJatuh(null)
          if (j.objek.benar) {
            terlewatRef.current += 1
            tik()
            setHitung({
              benar: benarRef.current,
              salah: salahRef.current,
              terlewat: terlewatRef.current,
            })
          }
          lanjut()
        } else {
          setJatuh({ ...j })
        }
      }
      rafRef.current = requestAnimationFrame(langkah)
    }
    rafRef.current = requestAnimationFrame(langkah)
    return () => {
      cancelAnimationFrame(rafRef.current)
      if (spawnTimerRef.current) window.clearTimeout(spawnTimerRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const geserKeranjangKe = (clientX: number) => {
    const el = areaRef.current
    if (!el || disabled || selesaiRef.current) return
    const r = el.getBoundingClientRect()
    const x = clamp(((clientX - r.left) / r.width) * 100, 6, 94)
    keranjangRef.current = x
    setKeranjangX(x)
  }

  const geserKeranjang = (arah: -1 | 1) => {
    if (disabled || selesaiRef.current) return
    klik()
    const x = clamp(keranjangRef.current + arah * 8, 6, 94)
    keranjangRef.current = x
    setKeranjangX(x)
  }

  // Keyboard level-window (capture): Panah Kiri/Kanan = geser
  // keranjang — jalan walau fokus tidak di area permainan (mis.
  // pemain memakai mouse). Handler elemen tetap ada sebagai cadangan;
  // capture + stopPropagation mencegah aksi ganda. Listener hanya
  // terpasang saat tahap aktif (tidak disabled, belum selesai, tidak
  // terjeda). Handler disimpan di ref supaya selalu memakai closure
  // terbaru.
  // Bila fokus di sebuah tombol, biarkan perilaku bawaan tombol itu —
  // jangan preventDefault, jangan aksi ganda.
  const onKeyDownWindow = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    const target = e.target as HTMLElement | null
    const tag = target?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return
    if (tag === 'BUTTON') return
    if (e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    e.stopPropagation()
    geserKeranjang(e.key === 'ArrowLeft' ? -1 : 1)
  }
  const onKeyDownWindowRef = useRef(onKeyDownWindow)
  onKeyDownWindowRef.current = onKeyDownWindow
  useEffect(() => {
    if (disabled || selesai || terjeda) return
    const h = (e: KeyboardEvent) => onKeyDownWindowRef.current(e)
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }, [disabled, selesai, terjeda])

  const skorSementara =
    totalBenar > 0
      ? clamp(Math.round((hitung.benar / totalBenar) * 100 - 5 * hitung.salah), 0, 100)
      : 100

  return (
    <div className="aia-stack">

      <div className="ix-tangkap-chip" aria-label={`Tertangkap ${hitung.benar} dari ${totalBenar} benar, salah tangkap ${hitung.salah}, terlewat ${hitung.terlewat}, skor ${skorSementara}`}>
        <span><Check aria-hidden="true" /> {hitung.benar}/{totalBenar}</span>
        <span><X aria-hidden="true" /> {hitung.salah}</span>
        <span><Wind aria-hidden="true" /> {hitung.terlewat}</span>
        <span><Coins aria-hidden="true" /> {skorSementara}</span>
      </div>

      <div
        ref={areaRef}
        className="ix-tangkap-area"
        role="application"
        tabIndex={0}
        aria-label="Area permainan: gerakkan keranjang dengan pointer atau tombol panah untuk menangkap objek yang jatuh"
        onPointerMove={(e) => geserKeranjangKe(e.clientX)}
        onPointerDown={(e) => geserKeranjangKe(e.clientX)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault()
            geserKeranjang(-1)
          } else if (e.key === 'ArrowRight') {
            e.preventDefault()
            geserKeranjang(1)
          }
        }}
      >
        <div className="ix-tangkap-latar" aria-hidden="true">{latar}</div>
        <EfekBenar tampil={umpan === 'benar'} label="Tertangkap!" />
        {jatuh && (
          <div
            className="ix-tangkap-objek"
            style={{ left: `${jatuh.x}%`, top: `${jatuh.y}%` }}
            aria-hidden="true"
          >
            {jatuh.objek.ikon ?? <span style={{ fontSize: 22 }}>●</span>}
            <span className="ix-tangkap-nama">{jatuh.objek.label}</span>
          </div>
        )}
        <div className="ix-tangkap-tanah" aria-hidden="true" />
        <div
          className="ix-tangkap-keranjang"
          style={{ left: `${keranjangX}%`, width: `${lebarKeranjang}%` }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 96 72" aria-hidden="true">
            <path d="M28 26 C28 6 68 6 68 26" stroke="#8a5a2b" strokeWidth="7" fill="none" strokeLinecap="round" />
            <path d="M10 26 L86 26 L78 64 Q77 70 70 70 L26 70 Q19 70 18 64 Z" fill="#c98a4e" stroke="#6e4420" strokeWidth="3" />
            <path d="M13 38 L83 38 M16 52 L80 52" stroke="#8a5a2b" strokeWidth="5" />
            <path d="M28 26 L32 70 M48 26 L48 70 M68 26 L64 70" stroke="rgba(110,68,32,.55)" strokeWidth="5" />
            <rect x="6" y="20" width="84" height="12" rx="6" fill="#a96f35" stroke="#6e4420" strokeWidth="3" />
            <path d="M18 26 L78 26" stroke="rgba(255,255,255,.45)" strokeWidth="3" />
          </svg>
        </div>
      </div>

      <p className="ix-tangkap-petunjuk">
        {selesai
          ? 'Selesai! Semua objek sudah jatuh.'
          : kurangi
            ? 'Gerakkan keranjang untuk menangkap objek yang benar.'
            : 'Geser di arena atau ketuk Kiri/Kanan mengikuti benda yang jatuh.'}
      </p>
      <div className="ix-tangkap-tombol">
        <button
          type="button"
          className="ix-btn ix-tangkap-panah"
          disabled={disabled || selesai}
          aria-label="Geser keranjang ke kiri"
          onClick={() => geserKeranjang(-1)}
        >
          <ChevronLeft aria-hidden="true" /> Kiri
        </button>
        <button
          type="button"
          className="ix-btn ix-tangkap-panah"
          disabled={disabled || selesai}
          aria-label="Geser keranjang ke kanan"
          onClick={() => geserKeranjang(1)}
        >
          Kanan <ChevronRight aria-hidden="true" />
        </button>
      </div>

      <EfekSalah tampil={umpan === 'salah'} petunjuk="Itu bukan yang dicari — biarkan jatuh saja." />
    </div>
  )
}
