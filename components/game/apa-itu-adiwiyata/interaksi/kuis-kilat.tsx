// KuisKilat — satu soal per layar dengan bar waktu; ketuk jawaban,
// lalu tampil penjelasan singkat sebelum soal berikutnya. Jawaban benar
// beruntun memberi bonus beruntun ("Beruntun xN"). Habis waktu = salah.
// Mode satu-ketukan: tanpa batas waktu.
// Urutan pilihan diacak tiap soal (di-memo per daftar soal, supaya
// pilihan tidak melompat saat render ulang) — jawaban benar tidak
// selalu di posisi yang sama.
// Skor 0–100: tiap jawaban benar bernilai 10 poin + 2 poin per tingkat
// beruntun (jawaban benar ke-2 beruntun +2, ke-3 +4, dst.), lalu
// dinormalisasi terhadap poin maksimum bila semua soal benar beruntun.
// Generik: tidak ada konten misi.

'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Flame } from 'lucide-react'
import { benar, getar, koin, salah } from '../suara'
import { acak, useKurangiAnimasi } from './util'
import { EfekBenar, EfekSalah } from './umpan-balik'

export interface SoalKilat {
  pertanyaan: string
  pilihan: string[]
  jawaban: number
  penjelasan?: string
}

export interface KuisKilatProps {
  soal: SoalKilat[]
  waktuPerSoalMs?: number
  modeSatuKetukan?: boolean
  disabled?: boolean
  /** Jeda: bekukan hitung mundur waktu per soal. */
  terjeda?: boolean
  onSelesai: (skor: number) => void
}

export function KuisKilat({
  soal,
  waktuPerSoalMs = 10000,
  modeSatuKetukan = false,
  disabled = false,
  terjeda = false,
  onSelesai,
}: KuisKilatProps) {
  const kurangi = useKurangiAnimasi()
  const tanpaWaktu = modeSatuKetukan
  // B-15: acak urutan pilihan tiap soal sekali per daftar soal (memo),
  // supaya jawaban benar tidak terpola di satu posisi.
  const soalAcak = useMemo(
    () =>
      soal.map((s) => {
        const urutan = acak(s.pilihan.map((_, i) => i))
        return {
          ...s,
          pilihan: urutan.map((i) => s.pilihan[i] ?? ''),
          jawaban: urutan.indexOf(s.jawaban),
        }
      }),
    [soal],
  )
  const [idx, setIdx] = useState(0)
  const [sisaMs, setSisaMs] = useState(waktuPerSoalMs)
  const [dipilih, setDipilih] = useState<number | null>(null)
  const [dijawab, setDijawab] = useState(false)
  const [beruntun, setBeruntun] = useState(0)
  const [benarHitung, setBenarHitung] = useState(0)
  const [umpan, setUmpan] = useState<'benar' | 'salah' | null>(null)
  const [selesai, setSelesai] = useState(false)

  const selesaiRef = useRef(false)
  const poinRef = useRef(0)
  const beruntunRef = useRef(0)
  const benarRef = useRef(0)
  const idxRef = useRef(0)
  idxRef.current = idx
  const dijawabRef = useRef(false)
  const onSelesaiRef = useRef(onSelesai)
  onSelesaiRef.current = onSelesai
  const terjedaRef = useRef(terjeda)
  useEffect(() => {
    terjedaRef.current = terjeda
  }, [terjeda])

  const poinMaks = soalAcak.reduce((total, _, i) => total + 10 + 2 * i, 0)

  // Reset waktu + status jawaban tiap soal baru.
  useEffect(() => {
    setSisaMs(waktuPerSoalMs)
    setDipilih(null)
    setDijawab(false)
    setUmpan(null)
    dijawabRef.current = false
  }, [idx, waktuPerSoalMs])

  const akhiri = () => {
    if (selesaiRef.current) return
    selesaiRef.current = true
    const skor = poinMaks > 0 ? Math.round((poinRef.current / poinMaks) * 100) : 100
    koin()
    setSelesai(true)
    onSelesaiRef.current(skor)
  }

  const lanjut = () => {
    const berikutnya = idxRef.current + 1
    if (berikutnya >= soalAcak.length) {
      akhiri()
      return
    }
    setIdx(berikutnya)
  }

  const nilaiJawaban = (pilihanIdx: number | null) => {
    if (dijawabRef.current || selesaiRef.current) return
    dijawabRef.current = true
    const kini = soalAcak[idxRef.current]
    if (!kini) return
    setDipilih(pilihanIdx)
    setDijawab(true)
    if (pilihanIdx !== null && pilihanIdx === kini.jawaban) {
      const streakBaru = beruntunRef.current + 1
      beruntunRef.current = streakBaru
      setBeruntun(streakBaru)
      poinRef.current += 10 + 2 * (streakBaru - 1)
      const baru = benarRef.current + 1
      benarRef.current = baru
      setBenarHitung(baru)
      benar()
      getar(20)
      setUmpan('benar')
    } else {
      beruntunRef.current = 0
      setBeruntun(0)
      salah()
      getar([40, 40, 40])
      setUmpan('salah')
    }
  }

  // Hitung mundur per soal (tidak jalan di mode satu-ketukan).
  useEffect(() => {
    if (tanpaWaktu || selesai || soalAcak.length === 0) return
    const id = window.setInterval(() => {
      // Jeda: lewati tick supaya sisa waktu tidak berkurang selama jeda.
      if (terjedaRef.current) return
      setSisaMs((s) => Math.max(0, s - 100))
    }, 100)
    return () => window.clearInterval(id)
  }, [idx, selesai, tanpaWaktu, soalAcak.length])

  // Waktu habis = salah.
  useEffect(() => {
    if (tanpaWaktu || selesai || sisaMs > 0) return
    nilaiJawaban(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sisaMs, selesai, tanpaWaktu])

  const kini = soalAcak[idx]
  const persenWaktu = tanpaWaktu ? 100 : (sisaMs / waktuPerSoalMs) * 100
  const detik = Math.ceil(sisaMs / 1000)

  // Keyboard: tombol 1–4 atau A–D memilih jawaban (Tab+Enter tetap bisa).
  const onKeyDownPilihan = (e: React.KeyboardEvent) => {
    if (!kini || dijawabRef.current) return
    const k = e.key.toUpperCase()
    let i = -1
    if (/^[1-9]$/.test(k)) i = Number.parseInt(k, 10) - 1
    else if (/^[A-D]$/.test(k)) i = k.charCodeAt(0) - 65
    if (i >= 0 && i < kini.pilihan.length) nilaiJawaban(i)
  }

  // Keyboard level-window (capture): tombol 1–4 atau A–D memilih
  // jawaban — jalan walau fokus tidak di dalam div (mis. pemain
  // memakai mouse). Handler elemen di atas tetap ada sebagai cadangan;
  // capture + stopPropagation mencegah aksi ganda. Listener hanya
  // terpasang saat tahap aktif (tidak disabled, belum selesai, tidak
  // terjeda, ada soal aktif). e.repeat diabaikan supaya menahan tombol
  // tidak menjawab soal berikutnya otomatis. Handler disimpan di ref
  // supaya selalu memakai closure terbaru (soal aktif).
  // Bila fokus di sebuah tombol, biarkan perilaku bawaan tombol itu —
  // jangan preventDefault, jangan aksi ganda.
  const onKeyDownWindow = (e: KeyboardEvent) => {
    if (!kini || dijawabRef.current) return
    const k = e.key.toUpperCase()
    let i = -1
    if (/^[1-9]$/.test(k)) i = Number.parseInt(k, 10) - 1
    else if (/^[A-D]$/.test(k)) i = k.charCodeAt(0) - 65
    if (i < 0 || i >= kini.pilihan.length) return
    const target = e.target as HTMLElement | null
    const tag = target?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return
    if (tag === 'BUTTON') return
    if (e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    e.stopPropagation()
    if (e.repeat) return
    nilaiJawaban(i)
  }
  const onKeyDownWindowRef = useRef(onKeyDownWindow)
  onKeyDownWindowRef.current = onKeyDownWindow
  useEffect(() => {
    if (disabled || selesai || terjeda || !kini) return
    const h = (e: KeyboardEvent) => onKeyDownWindowRef.current(e)
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }, [disabled, selesai, terjeda, kini])

  return (
    <div className="aia-stack" onKeyDown={onKeyDownPilihan}>

      <div className="aia-stats" aria-label="Progres kuis">
        <span className="aia-stat">
          Soal {Math.min(idx + 1, soalAcak.length)}/{soalAcak.length}
        </span>
        <span className="aia-stat">Benar {benarHitung}</span>
        {beruntun >= 2 && (
          <span className="aia-stat ix-kuis-beruntun">
            <Flame aria-hidden="true" /> Beruntun x{beruntun}
          </span>
        )}
        {!tanpaWaktu && (
          <span className="aia-stat" aria-label={`Sisa waktu ${detik} detik`}>
            {detik} detik
          </span>
        )}
      </div>

      {!tanpaWaktu && (
        <div
          className="aia-progress"
          role="progressbar"
          aria-valuenow={detik}
          aria-valuemin={0}
          aria-valuemax={Math.ceil(waktuPerSoalMs / 1000)}
          aria-label="Sisa waktu soal ini"
        >
          <span style={{ width: `${persenWaktu}%` }} />
        </div>
      )}

      {kini && !selesai ? (
        <>
          <div className="ix-kuis-soal">{kini.pertanyaan}</div>

          <div className="aia-stack" style={{ gap: 10 }}>
            {kini.pilihan.map((p, i) => {
              const sudahDijawab = dijawab
              const kelas =
                sudahDijawab && i === kini.jawaban
                  ? ' ix-benar'
                  : sudahDijawab && i === dipilih
                    ? i === kini.jawaban
                      ? ' ix-benar'
                      : ' ix-salah'
                    : ''
              return (
                <button
                  key={i}
                  type="button"
                  className={`ix-kuis-pilihan${kelas}`}
                  disabled={disabled || sudahDijawab}
                  aria-label={`Pilihan ${String.fromCharCode(65 + i)}: ${p}`}
                  onClick={() => nilaiJawaban(i)}
                >
                  <strong>{String.fromCharCode(65 + i)}.</strong> {p}
                </button>
              )
            })}
          </div>

          <EfekBenar tampil={umpan === 'benar'} label="Benar!" />
          <EfekSalah tampil={umpan === 'salah'} petunjuk="Belum tepat — baca penjelasannya." />

          {dijawab && (
            <div className="aia-stack">
              {kini.penjelasan && (
                <p className="ix-kuis-penjelasan">
                  {kini.penjelasan}
                </p>
              )}
              <div className="aia-actions" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="ix-btn-utama"
                  onClick={lanjut}
                >
                  {idx + 1 >= soalAcak.length ? 'Lihat hasil' : 'Soal berikutnya'}
                </button>
              </div>
            </div>
          )}
          {!dijawab && (
            <p className="aia-muted" style={{ margin: 0, textAlign: 'center' }}>
              {kurangi || tanpaWaktu
                ? 'Ketuk satu jawaban (tombol 1–4 atau A–D juga bisa).'
                : 'Ketuk jawaban sebelum waktu habis! (tombol 1–4 atau A–D juga bisa)'}
            </p>
          )}
        </>
      ) : (
        <p style={{ margin: 0, textAlign: 'center', fontWeight: 700, fontSize: 18 }}>
          Selesai! Kamu menjawab {benarHitung} dari {soalAcak.length} soal dengan benar.
        </p>
      )}
    </div>
  )
}
