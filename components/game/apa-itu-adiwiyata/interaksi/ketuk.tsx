// TapSpam — ketuk berulang, mis. mencangkul atau mengaduk (Pointer Events).
// Selesai setelah jumlah ketukan tercapai; tiap ketukan langsung memberi
// animasi + bunyi. Mode satu-ketukan: jumlah ketukan yang dibutuhkan
// menjadi setengah (dibulatkan ke atas). Generik: tanpa konten misi.

'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { benar, getar, klik, koin } from '../suara'
import { useKurangiAnimasi } from './util'

export interface TapSpamProps {
  label: string
  jumlahKetukan: number
  ikon?: ReactNode
  /** Bila true, jumlah ketukan yang dibutuhkan menjadi setengah. */
  modeSatuKetukan?: boolean
  disabled?: boolean
  /** Bila true, permainan dijeda. Komponen ini tidak punya jam sendiri,
   *  jadi prop diterima saja. */
  terjeda?: boolean
  onSelesai: () => void
  onKetuk?: (sisa: number) => void
}

export function TapSpam({
  label,
  jumlahKetukan,
  ikon,
  modeSatuKetukan = false,
  disabled = false,
  terjeda = false,
  onSelesai,
  onKetuk,
}: TapSpamProps) {
  const kurangi = useKurangiAnimasi()
  const target = Math.max(1, modeSatuKetukan ? Math.ceil(jumlahKetukan / 2) : jumlahKetukan)
  const [hitung, setHitung] = useState(0)
  const selesaiRef = useRef(false)

  // Tahap baru (jumlah ketukan atau label berubah) = mulai dari nol lagi.
  // Label masuk dep supaya dua TapSpam berurutan di posisi yang sama
  // (mis. perbaiki kompos: cokelat lalu aduk) tidak memakai instance
  // lama yang sudah selesai — tanpa ini, langkah kedua tampil 5/5
  // dan tombolnya mati total.
  useEffect(() => {
    setHitung(0)
    selesaiRef.current = false
  }, [jumlahKetukan, label])

  const ketuk = () => {
    if (disabled || selesaiRef.current) return
    const baru = hitung + 1
    setHitung(baru)
    klik()
    getar(10)
    onKetuk?.(Math.max(0, target - baru))
    if (baru >= target) {
      selesaiRef.current = true
      benar()
      koin()
      onSelesai()
    }
  }

  const persen = Math.min(100, (hitung / target) * 100)

  // Keyboard: Enter/Spasi = satu ketukan. (onPointerDown tidak dipicu
  // keyboard, jadi tanpa ini tombol tidak bisa dipakai dari keyboard.
  // e.repeat diabaikan supaya menahan Spasi tidak jadi ketukan otomatis.)
  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    if (e.repeat) return
    ketuk()
  }

  // Keyboard level-window (capture): Enter/Spasi = satu ketukan —
  // jalan walau fokus tidak di tombol (mis. pemain memakai mouse).
  // Handler elemen di atas tetap ada sebagai cadangan; capture +
  // stopPropagation mencegah aksi ganda. Listener hanya terpasang
  // saat tahap aktif (tidak disabled, tidak terjeda); ketuk() sendiri
  // menjaga supaya tidak jalan setelah selesai. Handler disimpan di
  // ref supaya selalu memakai closure terbaru (hitungan ketukan).
  // Bila fokus di sebuah tombol, biarkan perilaku bawaan tombol itu —
  // jangan preventDefault, jangan aksi ganda.
  const onKeyDownWindow = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    const target = e.target as HTMLElement | null
    const tag = target?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return
    if (tag === 'BUTTON') return
    if (e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    e.stopPropagation()
    if (e.repeat) return
    ketuk()
  }
  const onKeyDownWindowRef = useRef(onKeyDownWindow)
  onKeyDownWindowRef.current = onKeyDownWindow
  useEffect(() => {
    if (disabled || terjeda) return
    const h = (e: KeyboardEvent) => onKeyDownWindowRef.current(e)
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }, [disabled, terjeda])

  return (
    <div className="aia-stack">

      <button
        type="button"
        className="ix-ketuk"
        disabled={disabled || selesaiRef.current}
        aria-label={`${label}. Ketuk ${target} kali. Sudah ${hitung} dari ${target}.`}
        onPointerDown={ketuk}
        onKeyDown={onKeyDown}
      >
        <span key={hitung} className="ix-ketuk-ikon" aria-hidden="true">
          {ikon}
        </span>
        <strong className="ix-ketuk-label">{label}</strong>
        <small className="ix-ketuk-hitung">
          {hitung} / {target} ketukan
          {modeSatuKetukan ? ' (mode mudah)' : ''}
        </small>
      </button>

      <div
        className="aia-progress"
        role="progressbar"
        aria-valuenow={hitung}
        aria-valuemin={0}
        aria-valuemax={target}
        aria-label={`Progres ${label}`}
      >
        <span style={{ width: `${persen}%` }} />
      </div>
      <p className="aia-muted" style={{ textAlign: 'center', margin: 0 }}>
        {kurangi ? 'Ketuk tombol di atas.' : 'Ketuk berulang kali sampai penuh!'}
      </p>
    </div>
  )
}
