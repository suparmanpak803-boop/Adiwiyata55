'use client'

// Mini-game Misi Kader "Edu-Lingkungan" — Kak Lala. Versi gestur baru.
// Kuis mengajar: 4 soal per tahap dari KONTEN_TUGAS[tugasId].
// Tiap tahap: KartuMemori — 4 pasang soal-jawaban; balik 2 kartu,
// cocok = terkunci, penjelasan soal tampil setiap pasang ketemu.
// Gestur mengikuti INTERAKSI_MISI['edu-lingkungan'].
// Skor tiap tahap 0–100 dari KartuMemori (makin sedikit balik salah,
// makin tinggi). onStageComplete dipanggil tepat satu kali.
// Prop modeSatuKetukan menampilkan versi tombol lama (logika tombol yang
// sudah ada di file ini) sebagai alternatif aksesibilitas.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, GraduationCap, Sparkles, Volume2, VolumeX, X } from 'lucide-react'
import { INTERAKSI_MISI } from '@/lib/apa-itu-adiwiyata/content/interaksi'
import type { SpesifikasiInteraksi } from '@/lib/apa-itu-adiwiyata/content/interaksi'
import { KONTEN_TUGAS } from '@/lib/apa-itu-adiwiyata/content/tugas'
import type { TahapTugas } from '@/lib/apa-itu-adiwiyata/content/tugas'
import type { TugasKaderId } from '@/lib/apa-itu-adiwiyata/types'
import { EfekBenar, KartuMemori, TanganPenunjuk } from '../interaksi'
import { TahapTidakTersedia } from '../tahap-tidak-tersedia'
import { benar, koin, salah, setSuaraMuted } from '../suara'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'

function TombolBisukan() {
  const { save, dispatch } = useCampaign()
  return (
    <button
      type="button"
      className="aia-icon-btn"
      aria-label={save.muted ? 'Nyalakan suara' : 'Bisukan suara'}
      aria-pressed={save.muted}
      onClick={() => {
        const next = !save.muted
        dispatch({ type: 'SET_MUTED', muted: next })
        setSuaraMuted(next)
      }}
    >
      {save.muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
    </button>
  )
}

/** Props mini-game Misi Kader (bentuk sama seperti MiniGameSlotProps, dengan tugasId). */
export interface TugasMiniGameProps {
  tugasId: TugasKaderId
  stageIndex: number
  onStageComplete: (score: number) => void
  /** Bila true, tampilkan versi tombol lama (mode alternatif satu-ketukan). */
  modeSatuKetukan?: boolean
  /** True saat misi dijeda dari shell: mini-game membekukan timer/interval/rAF-nya. */
  terjeda?: boolean
}

type TahapKuis = Extract<TahapTugas, { jenis: 'kuis' }>

function acak<T>(daftar: T[]): T[] {
  const salin = [...daftar]
  for (let i = salin.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = salin[i]
    salin[i] = salin[j]
    salin[j] = tmp
  }
  return salin
}

/** Petunjuk Magi di data berbentuk 'Magi: "..."' — buang pembungkusnya karena
 *  komponen PetunjukMagi sudah memberi label Magi sendiri. */
function teksMagi(teks: string): string {
  return teks.replace(/^Magi:\s*"/, '').replace(/"$/, '')
}

// Adegan bergaya stiker (langit + matahari + awan + pohon + tanah) —
// hanya tampilan; tidak mengubah logika permainan.
function AdeganEduLingkungan() {
  return (
    <svg className="mg2-adegan" viewBox="0 0 360 120" role="img" aria-label="Gedung sekolah dengan pohon di sampingnya">
      <defs>
        <linearGradient id="mg2-langit-el" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b7e2ee" />
          <stop offset="1" stopColor="#eef7e6" />
        </linearGradient>
      </defs>
      <rect width="360" height="120" fill="url(#mg2-langit-el)" />
      <circle cx="312" cy="30" r="18" fill="#f2b705" />
      <circle cx="312" cy="30" r="24" fill="#f2b705" opacity=".25" />
      <g fill="#ffffff" opacity=".92">
        <ellipse cx="70" cy="30" rx="30" ry="10" />
        <ellipse cx="92" cy="24" rx="20" ry="8" />
        <ellipse cx="200" cy="20" rx="24" ry="8" />
      </g>
      <g>
        <rect x="52" y="72" width="6" height="24" fill="#7a5a3a" />
        <circle cx="55" cy="62" r="18" fill="#4d8a4f" />
      </g>
      <g>
        <rect x="96" y="48" width="150" height="48" fill="#fffdf6" stroke="#26301f" strokeWidth="2" />
        <path d="M88 50 L171 22 L254 50 Z" fill="#c96f3b" stroke="#26301f" strokeWidth="2" />
        <rect x="159" y="70" width="24" height="26" fill="#236b4d" stroke="#26301f" strokeWidth="2" />
        <rect x="110" y="60" width="20" height="16" fill="#b7e2ee" stroke="#26301f" strokeWidth="2" />
        <rect x="212" y="60" width="20" height="16" fill="#b7e2ee" stroke="#26301f" strokeWidth="2" />
      </g>
      <g>
        <rect x="296" y="66" width="6" height="30" fill="#7a5a3a" />
        <circle cx="299" cy="54" r="22" fill="#4d8a4f" />
        <circle cx="314" cy="64" r="14" fill="#5d9b52" />
      </g>
      <rect y="96" width="360" height="24" fill="#5d9b52" />
      <rect y="96" width="360" height="3" fill="#ffffff" opacity=".85" />
      <g fill="#ffffff">
        <circle cx="30" cy="106" r="3" />
        <circle cx="36" cy="103" r="3" />
        <circle cx="24" cy="103" r="3" />
        <circle cx="330" cy="108" r="3" />
        <circle cx="336" cy="105" r="3" />
        <circle cx="324" cy="105" r="3" />
      </g>
    </svg>
  )
}

// ------------------------------------------------------ Kuis (gestur) ----
// KartuMemori: 4 pasang per tahap — kartu soal dipasangkan dengan kartu
// jawaban yang benar. Balik 2 kartu; cocok = terkunci. Penjelasan soal
// tampil setiap kali sepasang cocok. Skor 0–100 dari KartuMemori
// (makin sedikit balik salah, makin tinggi skor).

function EduLingkunganGestur({
  tahap,
  spec,
  onStageComplete,
  tahapTerakhir = false,
  terjeda = false,
}: {
  tahap: TahapKuis
  spec: SpesifikasiInteraksi
  onStageComplete: (score: number) => void
  /** True bila ini tahap terakhir (stageIndex 2): tombol akhir berbunyi "Ke Pos Hijau". */
  tahapTerakhir?: boolean
  terjeda?: boolean
}) {
  const soal = tahap.soal
  const [skorAkhir, setSkorAkhir] = useState<number | null>(null)
  const [cocok, setCocok] = useState(0)
  const [tunjuk, setTunjuk] = useState(spec.tutorial)
  const [efekBenar, setEfekBenar] = useState(false)
  const [penjelasan, setPenjelasan] = useState<string | null>(null)

  const selesaiRef = useRef(false)
  const timerEfekRef = useRef<number | null>(null)

  // 8 kartu: tiap soal punya kartu soal (teks pertanyaan) dan kartu jawaban
  // (teks pilihan yang benar). KartuMemori mengacak posisinya sendiri.
  const kartu = useMemo(
    () =>
      soal.flatMap((s, i) => [
        {
          id: `soal-${i}`,
          pasanganId: `soal-${i}`,
          konten: <span className="aia-gi-memori-teks">{s.pertanyaan}</span>,
          label: 'Soal',
        },
        {
          id: `jawab-${i}`,
          pasanganId: `soal-${i}`,
          konten: <span className="aia-gi-memori-teks">{s.pilihan[s.jawaban] ?? ''}</span>,
          label: 'Jawaban',
        },
      ]),
    [soal],
  )

  useEffect(
    () => () => {
      if (timerEfekRef.current) window.clearTimeout(timerEfekRef.current)
    },
    [],
  )

  const selesaikan = (nilai: number) => {
    if (selesaiRef.current) return
    selesaiRef.current = true
    koin()
    onStageComplete(nilai)
  }

  const kilauBenar = () => {
    setEfekBenar(true)
    if (timerEfekRef.current) window.clearTimeout(timerEfekRef.current)
    timerEfekRef.current = window.setTimeout(() => setEfekBenar(false), 1500)
  }

  const onPasangan = (pasanganId: string) => {
    const idx = Number(pasanganId.replace('soal-', ''))
    const s = soal[idx]
    if (!s) return
    setCocok((c) => c + 1)
    setTunjuk(false)
    kilauBenar()
    setPenjelasan(s.penjelasan)
  }

  if (skorAkhir !== null) {
    return (
      <div className="aia-stack">
        <div className="aia-card mg2-kartu aia-pos-hijau">
          <h3 className="mg2-judul">
            <Sparkles aria-hidden="true" /> Tahap selesai!
          </h3>
          <p>
            Kamu memasangkan {cocok} dari {soal.length} soal dengan jawabannya — seperti mengajar teman di kelas.{' '}
            {spec.hasilBenar}
          </p>
          <p>
            Skor tahap ini: <strong>{skorAkhir}</strong>
          </p>
          <button type="button" className="aia-btn aia-btn-primary mg2-btn-utama" onClick={() => selesaikan(skorAkhir)}>
            {tahapTerakhir ? 'Ke Pos Hijau' : 'Level Selanjutnya'} · +{skorAkhir} Koin Hijau
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="aia-stack" style={{ position: 'relative' }}>
      <style>{`
        .aia-gi-memori-teks { font-size: 12px; line-height: 1.35; font-weight: 600; text-align: center; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
      `}</style>
      <EfekBenar tampil={efekBenar} />
      <div className="aia-card mg2-kartu">
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <span className="aia-kicker mg2-kicker">
            Edu-Lingkungan · Pasangan {cocok} dari {soal.length}
          </span>
          <TombolBisukan />
        </div>
        <h3 className="aia-section-title mg2-judul" style={{ marginTop: 4 }}>
          <GraduationCap aria-hidden="true" style={{ verticalAlign: '-3px' }} /> {tahap.judul}
        </h3>
        <p className="aia-muted" style={{ marginBottom: 0 }}>
          {tahap.instruksi}
        </p>
      </div>
      {tunjuk && (
        <div style={{ textAlign: 'center' }}>
          <TanganPenunjuk label="Balik dua kartu — cari soal dan jawabannya yang berpasangan" />
        </div>
      )}
      <AdeganEduLingkungan />
      <KartuMemori
        kartu={kartu}
        terjeda={terjeda}
        onPasangan={onPasangan}
        onSelesai={(skor) => {
          setTunjuk(false)
          setSkorAkhir(skor)
        }}
      />
      {penjelasan && (
        <div role="status" className="aia-umpan-benar" style={{ padding: 12, borderRadius: 12 }}>
          <strong>Benar!</strong> {penjelasan}
        </div>
      )}
    </div>
  )
}

// ------------------------------------------------------ Kuis (tombol) ----
// Versi tombol lama — dipakai sebagai mode alternatif satu-ketukan.

function EduLingkunganTombol({ tugasId, stageIndex, onStageComplete }: TugasMiniGameProps) {
  const tahap = KONTEN_TUGAS[tugasId].tahapan[stageIndex]
  const soal = useMemo(() => (tahap.jenis === 'kuis' ? tahap.soal : []), [tahap])
  const [fase, setFase] = useState<'main' | 'selesai'>('main')
  const [qIndex, setQIndex] = useState(0)
  const [dipilih, setDipilih] = useState<number | null>(null)
  const [dijawab, setDijawab] = useState(false)
  const [benarCount, setBenarCount] = useState(0)

  const selesaiRef = useRef(false)
  // B-15: acak urutan pilihan tiap soal sekali per daftar soal (memo) —
  // jawaban benar tidak selalu di posisi yang sama.
  const opsiPerSoal = useMemo(
    () =>
      soal.map((s) => {
        const urutan = acak(s.pilihan.map((_, i) => i))
        return { urutan, jawabanBaru: urutan.indexOf(s.jawaban) }
      }),
    [soal],
  )
  const pertanyaan = soal[qIndex]
  const opsi = pertanyaan ? opsiPerSoal[qIndex] : null
  const skor = benarCount * 25

  const selesai = () => {
    if (selesaiRef.current) return
    selesaiRef.current = true
    koin()
    onStageComplete(skor)
  }

  if (!tahap || tahap.jenis !== 'kuis' || !pertanyaan) {
    // Gelombang C: jalan buntu diganti TahapTidakTersedia (residu K-4) —
    // selesai() tanpa argumen mengirim skor saat itu (0, belum ada soal).
    return <TahapTidakTersedia onLewati={() => selesai()} pesan="Soal tahap ini belum tersedia." />
  }

  const jawab = (index: number) => {
    if (dijawab || fase !== 'main' || !opsi) return
    const isBenar = index === opsi.jawabanBaru
    setDipilih(index)
    setDijawab(true)
    if (isBenar) {
      setBenarCount((c) => c + 1)
      benar()
    } else {
      salah()
    }
  }

  const lanjut = () => {
    if (qIndex + 1 >= soal.length) {
      setFase('selesai')
      return
    }
    setQIndex((q) => q + 1)
    setDipilih(null)
    setDijawab(false)
  }

  return (
    <div className="aia-stack">
      {fase === 'main' && (
        <>
          <div className="aia-card mg2-kartu">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
              <span className="aia-kicker mg2-kicker">
                Edu-Lingkungan · Soal {qIndex + 1} dari {soal.length}
              </span>
              <TombolBisukan />
            </div>
            <h3 className="aia-section-title mg2-judul" style={{ marginTop: 4 }}>
              <GraduationCap aria-hidden="true" style={{ verticalAlign: '-3px' }} /> {tahap.judul}
            </h3>
            <p className="aia-muted" style={{ marginBottom: 0 }}>
              {tahap.instruksi}
            </p>
          </div>

          <AdeganEduLingkungan />
          <div className="aia-card mg2-kartu">
            <p style={{ margin: '0 0 4px', fontSize: 16, lineHeight: 1.5, fontWeight: 700 }}>
              {pertanyaan.pertanyaan}
            </p>
            <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
              {(opsi?.urutan ?? []).map((asli, i) => {
                const pilihan = pertanyaan.pilihan[asli] ?? ''
                const isJawaban = i === opsi?.jawabanBaru
                const isDipilih = i === dipilih
                let kelasUmpan: string | undefined
                let border: string | undefined
                if (dijawab && isJawaban) {
                  kelasUmpan = 'aia-umpan-benar'
                  border = '2px solid var(--aia-leaf)'
                } else if (dijawab && isDipilih) {
                  kelasUmpan = 'aia-umpan-salah'
                  border = '2px solid var(--aia-merah)'
                }
                return (
                  <button
                    key={i}
                    type="button"
                    className={`aia-btn aia-btn-block mg2-pil${kelasUmpan ? ` ${kelasUmpan}` : ''}`}
                    disabled={dijawab}
                    onClick={() => jawab(i)}
                    aria-label={`Pilihan ${String.fromCharCode(65 + i)}: ${pilihan}`}
                    style={{
                      justifyContent: 'flex-start',
                      textAlign: 'left',
                      minHeight: 48,
                      border,
                      whiteSpace: 'normal',
                      height: 'auto',
                      padding: '12px 16px',
                    }}
                  >
                    <span aria-hidden="true" style={{ fontWeight: 800 }}>
                      {String.fromCharCode(65 + i)}.
                    </span>
                    <span>{pilihan}</span>
                    {dijawab && isJawaban && <Check aria-hidden="true" />}
                    {dijawab && isDipilih && !isJawaban && <X aria-hidden="true" />}
                  </button>
                )
              })}
            </div>

            {dijawab && (
              <div
                role="status"
                className={dipilih === opsi?.jawabanBaru ? 'aia-umpan-benar' : 'aia-umpan-salah'}
                style={{
                  marginTop: 12,
                  padding: 12,
                  borderRadius: 12,
                }}
              >
                <strong>{dipilih === opsi?.jawabanBaru ? 'Benar!' : 'Belum tepat.'}</strong>{' '}
                {pertanyaan.penjelasan}
              </div>
            )}

            {dijawab && (
              <button
                type="button"
                className="aia-btn aia-btn-primary mg2-btn-utama aia-btn-block"
                style={{ marginTop: 12 }}
                onClick={lanjut}
              >
                {qIndex + 1 >= soal.length ? 'Lihat hasil' : 'Soal berikutnya'}
              </button>
            )}
          </div>
        </>
      )}

      {fase === 'selesai' && (
        <div className="aia-card mg2-kartu aia-pos-hijau">
          <h3 className="mg2-judul">
            <Sparkles aria-hidden="true" /> Tahap selesai!
          </h3>
          <p>
            Kamu menjawab {benarCount} dari {soal.length} soal dengan benar — seperti mengajar teman di kelas.
          </p>
          <p>
            Skor tahap ini: <strong>{skor}</strong>
          </p>
          <button type="button" className="aia-btn aia-btn-primary mg2-btn-utama" onClick={selesai}>
            {stageIndex === 2 ? 'Ke Pos Hijau' : 'Level Selanjutnya'} · +{skor} Koin Hijau
          </button>
        </div>
      )}
    </div>
  )
}

// ------------------------------------------------------------- Ekspor utama ----

/**
 * Mini-game Misi Kader "Edu-Lingkungan" — Kak Lala.
 * Menerima props bentuk TugasMiniGameProps; tahap dipilih dari
 * KONTEN_TUGAS[tugasId].tahapan[stageIndex] (ketiga tahap berjenis kuis).
 * modeSatuKetukan = true menampilkan versi tombol lama.
 * TIDAK disambungkan ke mana pun di sini — agen integrasi yang menyambung.
 */
export function EduLingkungan({ tugasId, stageIndex, onStageComplete, modeSatuKetukan = false, terjeda = false }: TugasMiniGameProps) {
  const konten = KONTEN_TUGAS[tugasId]
  const tahap = konten?.tahapan[stageIndex]
  const spec = INTERAKSI_MISI[tugasId]?.[stageIndex]
  if (!tahap || tahap.jenis !== 'kuis' || !spec) {
    return (
      <TahapTidakTersedia onLewati={() => onStageComplete(0)} />
    )
  }
  const kunci = `${tugasId}-${stageIndex}`
  if (modeSatuKetukan) {
    return <EduLingkunganTombol key={kunci} tugasId={tugasId} stageIndex={stageIndex} onStageComplete={onStageComplete} />
  }
  return <EduLingkunganGestur key={kunci} tahap={tahap} spec={spec} onStageComplete={onStageComplete} tahapTerakhir={stageIndex === 2} terjeda={terjeda} />
}
