// BalasCepat — pesan masuk satu per satu seperti chat; pemain mengetuk
// balasan terbaik sebelum waktu habis. Benar = +poin + alasan singkat.
// Mode satu-ketukan: tanpa batas waktu. Generik: tanpa konten misi.

'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Clock, MessageCircle, Send } from 'lucide-react'
import { benar, getar, koin, salah } from '../suara'
import { acak, clamp } from './util'
import { EfekSalah } from './umpan-balik'

export interface BalasanChat {
  teks: string
  benar: boolean
  alasan?: string
}

export interface PesanChat {
  id: string
  pengirim: string
  teks: string
  balasan: BalasanChat[]
}

export interface BalasCepatProps {
  pesan: PesanChat[]
  waktuPerPesanMs?: number
  modeSatuKetukan?: boolean
  disabled?: boolean
  /** Jeda: bekukan hitung mundur & tunda lanjut ke pesan berikutnya. */
  terjeda?: boolean
  onSelesai: (skor: number) => void
}

export function BalasCepat({
  pesan,
  waktuPerPesanMs = 15000,
  modeSatuKetukan = false,
  disabled = false,
  terjeda = false,
  onSelesai,
}: BalasCepatProps) {
  const tanpaWaktu = modeSatuKetukan
  const [idx, setIdx] = useState(0)
  const [sisaMs, setSisaMs] = useState(waktuPerPesanMs)
  const [benarHitung, setBenarHitung] = useState(0)
  const [jawaban, setJawaban] = useState<{ benar: boolean; alasan?: string } | null>(null)
  const [selesai, setSelesai] = useState(false)

  const selesaiRef = useRef(false)
  const idxRef = useRef(idx)
  idxRef.current = idx
  const benarRef = useRef(benarHitung)
  benarRef.current = benarHitung
  const jawabanRef = useRef(jawaban)
  jawabanRef.current = jawaban
  const jedaRef = useRef<number | null>(null)
  const terjedaRef = useRef(terjeda)
  useEffect(() => {
    terjedaRef.current = terjeda
  }, [terjeda])

  useEffect(
    () => () => {
      if (jedaRef.current) window.clearTimeout(jedaRef.current)
    },
    [],
  )

  // Daftar pesan berubah = mulai dari nol lagi.
  useEffect(() => {
    setIdx(0)
    setSisaMs(waktuPerPesanMs)
    setBenarHitung(0)
    setJawaban(null)
    setSelesai(false)
    selesaiRef.current = false
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pesan, waktuPerPesanMs])

  const selesaikan = () => {
    if (selesaiRef.current) return
    selesaiRef.current = true
    setSelesai(true)
    const skor = pesan.length > 0 ? clamp(Math.round((benarRef.current / pesan.length) * 100), 0, 100) : 0
    onSelesai(skor)
  }

  const lanjut = () => {
    if (selesaiRef.current) return
    const berikut = idxRef.current + 1
    if (berikut >= pesan.length) {
      selesaikan()
      return
    }
    setIdx(berikut)
    setSisaMs(waktuPerPesanMs)
    setJawaban(null)
  }

  // Lanjut ke pesan berikutnya: bila sedang terjeda, tunda sampai jeda selesai.
  const lanjutTertunda = () => {
    if (terjedaRef.current) {
      jedaRef.current = window.setTimeout(lanjutTertunda, 100)
      return
    }
    lanjut()
  }

  const jadwalkanLanjut = () => {
    if (jedaRef.current) window.clearTimeout(jedaRef.current)
    jedaRef.current = window.setTimeout(lanjutTertunda, 1400)
  }

  // Timer hitung mundur per pesan.
  useEffect(() => {
    if (tanpaWaktu || disabled || selesaiRef.current || jawaban) return
    const id = window.setInterval(() => {
      // Jeda: lewati tick supaya sisa waktu tidak berkurang selama jeda.
      if (terjedaRef.current) return
      setSisaMs((s) => Math.max(0, s - 100))
    }, 100)
    return () => window.clearInterval(id)
  }, [tanpaWaktu, disabled, jawaban, idx])

  // Waktu habis.
  useEffect(() => {
    if (tanpaWaktu || selesaiRef.current || jawabanRef.current) return
    if (sisaMs <= 0 && pesan.length > 0) {
      salah()
      getar([40, 40, 40])
      setJawaban({ benar: false, alasan: 'Waktu habis — pesan ini terlewat.' })
      jadwalkanLanjut()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sisaMs, tanpaWaktu])

  const jawab = (b: BalasanChat) => {
    if (disabled || selesaiRef.current || jawabanRef.current) return
    if (b.benar) {
      benar()
      koin()
      getar(15)
      setBenarHitung((n) => n + 1)
      setJawaban({ benar: true, alasan: b.alasan })
    } else {
      salah()
      getar([40, 40, 40])
      setJawaban({ benar: false, alasan: b.alasan ?? 'Balasan itu kurang tepat.' })
    }
    jadwalkanLanjut()
  }

  const aktif = pesan[idx]
  // Di-memo per pesan: mengacak di badan render membuat urutan tombol
  // berubah tiap tick timer (re-render tiap 100 ms) sehingga tidak bisa diketuk.
  const balasanAcak = useMemo(
    () => (aktif ? acak(aktif.balasan) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [idx],
  )
  const persenWaktu = waktuPerPesanMs > 0 ? (sisaMs / waktuPerPesanMs) * 100 : 100
  const detik = Math.ceil(sisaMs / 1000)
  const skorAkhir = pesan.length > 0 ? clamp(Math.round((benarHitung / pesan.length) * 100), 0, 100) : 0

  // Keyboard: tombol 1..n memilih balasan (Tab+Enter tetap bisa).
  const onKeyDownPilihan = (e: React.KeyboardEvent) => {
    const n = Number.parseInt(e.key, 10)
    if (Number.isNaN(n) || n < 1 || n > balasanAcak.length) return
    jawab(balasanAcak[n - 1])
  }

  // Keyboard level-window (capture): tombol 1..n memilih balasan —
  // jalan walau fokus tidak di dalam div (mis. pemain memakai mouse).
  // Handler elemen di atas tetap ada sebagai cadangan; capture +
  // stopPropagation mencegah aksi ganda. Listener hanya terpasang
  // saat tahap aktif (tidak disabled, belum selesai, tidak terjeda,
  // ada pesan aktif). e.repeat diabaikan supaya menahan tombol tidak
  // menjawab pesan berikutnya otomatis. Handler disimpan di ref
  // supaya selalu memakai closure terbaru (urutan balasan acak).
  // Bila fokus di sebuah tombol, biarkan perilaku bawaan tombol itu —
  // jangan preventDefault, jangan aksi ganda.
  const onKeyDownWindow = (e: KeyboardEvent) => {
    const n = Number.parseInt(e.key, 10)
    if (Number.isNaN(n) || n < 1 || n > balasanAcak.length) return
    const target = e.target as HTMLElement | null
    const tag = target?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return
    if (tag === 'BUTTON') return
    if (e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    e.stopPropagation()
    if (e.repeat) return
    jawab(balasanAcak[n - 1])
  }
  const onKeyDownWindowRef = useRef(onKeyDownWindow)
  onKeyDownWindowRef.current = onKeyDownWindow
  useEffect(() => {
    if (disabled || selesai || terjeda || !aktif) return
    const h = (e: KeyboardEvent) => onKeyDownWindowRef.current(e)
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }, [disabled, selesai, terjeda, aktif])

  if (!aktif) {
    return (
      <div className="aia-stack">
        <p style={{ textAlign: 'center', margin: 0 }}>Tidak ada pesan.</p>
      </div>
    )
  }

  return (
    <div className="aia-stack" onKeyDown={onKeyDownPilihan}>

      <div className="aia-stats" aria-label="Progres pesan">
        <span className="aia-stat">
          <MessageCircle aria-hidden="true" /> Pesan {idx + 1}/{pesan.length}
        </span>
        <span className="aia-stat">Benar: {benarHitung}</span>
        {!tanpaWaktu && (
          <span className="aia-stat" aria-label={`Sisa waktu ${detik} detik`}>
            <Clock aria-hidden="true" /> {detik} detik
          </span>
        )}
      </div>

      {!tanpaWaktu && (
        <div
          className="aia-progress"
          role="progressbar"
          aria-valuenow={detik}
          aria-valuemin={0}
          aria-valuemax={Math.ceil(waktuPerPesanMs / 1000)}
          aria-label="Sisa waktu menjawab"
        >
          <span style={{ width: `${persenWaktu}%` }} />
        </div>
      )}

      <div className="ix-chat-pesan" aria-live="polite">
        <strong className="ix-chat-pengirim">{aktif.pengirim}</strong>
        <p style={{ margin: '6px 0 0' }}>{aktif.teks}</p>
      </div>

      {jawaban && (
        <EfekSalah
          tampil={!jawaban.benar}
          petunjuk={jawaban.alasan}
        />
      )}
      {jawaban?.benar && jawaban.alasan && (
        <p className="ix-chat-benar" role="status" style={{ margin: 0 }}>
          Benar! {jawaban.alasan}
        </p>
      )}

      {selesai ? (
        <p style={{ textAlign: 'center', margin: 0 }}>
          <strong>Semua pesan terjawab!</strong> Skor: {skorAkhir}
        </p>
      ) : (
        <div className="aia-stack" role="group" aria-label="Pilihan balasan">
          {balasanAcak.map((b) => (
            <button
              key={b.teks}
              type="button"
              className={`ix-chat-balasan${jawaban && b.benar ? ' ix-benar' : ''}`}
              style={{ minHeight: modeSatuKetukan ? 64 : 56 }}
              disabled={disabled || jawaban !== null}
              aria-label={`Balas: ${b.teks}`}
              onClick={() => jawab(b)}
            >
              <Send aria-hidden="true" style={{ marginRight: 8, verticalAlign: '-3px' }} />
              {b.teks}
            </button>
          ))}
        </div>
      )}

      <p className="aia-muted" style={{ margin: 0 }}>
        {tanpaWaktu
          ? 'Ketuk balasan terbaik — tanpa batas waktu (tombol 1–3 juga bisa).'
          : 'Ketuk balasan terbaik sebelum waktu habis (tombol 1–3 juga bisa).'}
      </p>
    </div>
  )
}
