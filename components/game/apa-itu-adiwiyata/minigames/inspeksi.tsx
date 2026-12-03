'use client'

// Mini-game Bab 6 "Inspeksi Tim Adiwiyata" — bos akhir kampanye.
// Versi utama: KuisKilat — satu soal per layar, bar waktu 10 detik per
// soal, bonus beruntun. 12 soal dari SOAL_INSPEKSI, 4 soal per tahap
// sesuai stageIndex. Versi tombol lama (kuis pilihan + timer + nyawa)
// disimpan sebagai mode alternatif satu-ketukan (prop modeSatuKetukan).
// Tiap tahap memanggil onStageComplete(score) TEPAT SATU KALI.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Check, Clock, Heart, Lightbulb, RotateCcw, Volume2, VolumeX, X } from 'lucide-react'
import { SOAL_INSPEKSI } from '@/lib/apa-itu-adiwiyata/content/pertanyaan'
import { INTERAKSI_MISI } from '@/lib/apa-itu-adiwiyata/content/interaksi'
import type { MiniGameSlotProps } from '../misi-shell'
import { KuisKilat, PetunjukMagi, TanganPenunjuk } from '../interaksi'
import { TahapTidakTersedia } from '../tahap-tidak-tersedia'
import { benar, getar, koin, nyawa, salah, tik, setSuaraMuted } from '../suara'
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

/** Petunjuk di data diawali 'Magi: "..."' — komponen PetunjukMagi sudah
 *  memberi label Magi sendiri, jadi awalan dan tanda kutipnya dibuang. */
function teksMagi(s: string): string {
  return s.replace(/^Magi:\s*/, '').replace(/^"|"$/g, '')
}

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

// ------------------------------------------------- Versi tombol (lama) ----

const WAKTU_NORMAL = 15
const WAKTU_MUDAH = 25
const NYAWA_AWAL = 3

const LABEL_MEKANIK: Record<string, string> = {
  tas: 'barang bawaan',
  pilah: 'memilah sampah',
  maggot: 'maggot',
  kompos: 'kompos',
  air: 'air dan energi',
}

// Adegan bergaya stiker (langit + matahari + awan + pohon + tanah) —
// hanya tampilan; tidak mengubah logika permainan.
function AdeganInspeksi() {
  return (
    <svg className="mg2-adegan" viewBox="0 0 360 120" role="img" aria-label="Papan klip inspeksi, kaca pembesar, dan pohon">
      <defs>
        <linearGradient id="mg2-langit-in" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b7e2ee" />
          <stop offset="1" stopColor="#eef7e6" />
        </linearGradient>
      </defs>
      <rect width="360" height="120" fill="url(#mg2-langit-in)" />
      <circle cx="312" cy="30" r="18" fill="#f2b705" />
      <circle cx="312" cy="30" r="24" fill="#f2b705" opacity=".25" />
      <g fill="#ffffff" opacity=".92">
        <ellipse cx="70" cy="30" rx="30" ry="10" />
        <ellipse cx="92" cy="24" rx="20" ry="8" />
        <ellipse cx="200" cy="20" rx="24" ry="8" />
      </g>
      <g>
        <rect x="96" y="24" width="84" height="68" rx="8" fill="#fffdf6" stroke="#26301f" strokeWidth="2" />
        <rect x="124" y="18" width="28" height="12" rx="6" fill="#c98a2e" stroke="#26301f" strokeWidth="2" />
        <path d="M110 46 l6 6 l12 -12" stroke="#236b4d" strokeWidth="3" fill="none" strokeLinecap="round" />
        <rect x="110" y="62" width="56" height="4" rx="2" fill="#5c6b52" />
        <rect x="110" y="72" width="42" height="4" rx="2" fill="#5c6b52" />
      </g>
      <g>
        <circle cx="240" cy="56" r="18" fill="rgba(183,226,238,.55)" stroke="#26301f" strokeWidth="3" />
        <path d="M253 69 L268 84" stroke="#26301f" strokeWidth="4" strokeLinecap="round" />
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

function InspeksiTombol({ stageIndex, onStageComplete, terjeda = false }: MiniGameSlotProps) {
  const soal = useMemo(
    () => SOAL_INSPEKSI.slice(stageIndex * 4, stageIndex * 4 + 4),
    [stageIndex],
  )
  const [fase, setFase] = useState<'main' | 'gagal' | 'selesai'>('main')
  const [mudah, setMudah] = useState(false)
  const [gagal, setGagal] = useState(0)
  const [qIndex, setQIndex] = useState(0)
  const [nyawaSisa, setNyawaSisa] = useState(NYAWA_AWAL)
  const [skor, setSkor] = useState(0)
  const [benarCount, setBenarCount] = useState(0)
  const [dipilih, setDipilih] = useState<number | null>(null)
  const [dijawab, setDijawab] = useState(false)
  const [waktuHabis, setWaktuHabis] = useState(false)
  const [waktu, setWaktu] = useState(WAKTU_NORMAL)
  const [habis, setHabis] = useState(false)

  const selesaiRef = useRef(false)
  const totalWaktu = mudah ? WAKTU_MUDAH : WAKTU_NORMAL
  // B-15: acak urutan pilihan tiap soal sekali per daftar soal (memo) —
  // jawaban benar tidak selalu di posisi yang sama.
  const opsiPerSoal = useMemo(
    () =>
      soal.map((s) => {
        const urutan = acak(s.pilihan.map((_, i) => i))
        return { urutan, jawabanBaru: urutan.indexOf(s.jawabanIndex) }
      }),
    [soal],
  )
  const pertanyaan = soal[qIndex]
  const opsi = pertanyaan ? opsiPerSoal[qIndex] : null
  // B-9 (Gelombang C): skor mentah maks 60 (4 soal × (10 + 5 bonus
  // cepat)), tapi persen dihitung dari 40 (4 × 10) — semua benar =
  // 100 walau lambat, seperti mode gestur (KuisKilat); bonus cepat
  // hanya mempercepat ke 100 (dijepit), bukan syarat untuk 100.
  const skorPersen = Math.min(100, Math.round((skor / 40) * 100))

  const selesai = (nilai: number) => {
    if (selesaiRef.current) return
    selesaiRef.current = true
    onStageComplete(nilai)
  }

  // Timer: tiap detik berkurang; 5 detik terakhir bunyi tik
  // (makin cepat di 3 detik terakhir). Berhenti saat sudah dijawab.
  // Saat terjeda, timeout yang tertunda dibersihkan (cleanup efek) dan
  // tidak ada timeout baru yang dijadwalkan — hitung mundur membeku.
  // Saat lanjut, efek jalan lagi dan menjadwalkan 1 detik penuh yang baru
  // (hitung mundur diskret per detik, jadi tidak ada baseline yang
  // perlu digeser).
  useEffect(() => {
    if (fase !== 'main' || dijawab) return
    if (terjeda) return
    if (waktu <= 0) return
    if (waktu <= 5) tik(waktu <= 3)
    const id = setTimeout(() => setWaktu((w) => Math.max(0, w - 1)), 1000)
    return () => clearTimeout(id)
  }, [waktu, fase, dijawab, terjeda])

  // Waktu habis: dianggap salah, nyawa berkurang, penjelasan tampil.
  useEffect(() => {
    if (fase !== 'main' || dijawab || waktu > 0) return
    setWaktuHabis(true)
    setDijawab(true)
    nyawa()
    if (nyawaSisa - 1 <= 0) setHabis(true)
    setNyawaSisa((n) => n - 1)
  }, [waktu, fase, dijawab, nyawaSisa])

  if (!pertanyaan) {
    // Gelombang C: jalan buntu diganti TahapTidakTersedia (residu K-4).
    return <TahapTidakTersedia onLewati={() => selesai(0)} pesan="Soal tahap ini belum tersedia." />
  }

  const jawab = (index: number) => {
    if (dijawab || fase !== 'main' || !opsi) return
    const elapsed = totalWaktu - waktu
    const isBenar = index === opsi.jawabanBaru
    setDipilih(index)
    setDijawab(true)
    if (isBenar) {
      const bonus = elapsed <= 5 ? 5 : 0
      setSkor((s) => s + 10 + bonus)
      setBenarCount((c) => c + 1)
      benar()
      koin()
    } else {
      salah()
      nyawa()
      if (nyawaSisa - 1 <= 0) setHabis(true)
      setNyawaSisa((n) => n - 1)
    }
  }

  const lanjut = () => {
    if (habis) {
      setFase('gagal')
      setGagal((g) => g + 1)
      getar([60, 40, 60])
      return
    }
    if (qIndex + 1 >= soal.length) {
      setFase('selesai')
      return
    }
    setQIndex((q) => q + 1)
    setDipilih(null)
    setDijawab(false)
    setWaktuHabis(false)
    setWaktu(totalWaktu)
  }

  const ulangi = (pakaiMudah: boolean) => {
    setMudah(pakaiMudah)
    setQIndex(0)
    setNyawaSisa(NYAWA_AWAL)
    setSkor(0)
    setBenarCount(0)
    setDipilih(null)
    setDijawab(false)
    setWaktuHabis(false)
    setHabis(false)
    setWaktu(pakaiMudah ? WAKTU_MUDAH : WAKTU_NORMAL)
    setFase('main')
  }

  return (
    <div className="aia-stack">
      {fase === 'main' && (
        <>
          <div className="aia-card mg2-kartu">
            <span className="aia-kicker mg2-kicker">
              Inspeksi Tim Adiwiyata · Soal {qIndex + 1} dari {soal.length}
            </span>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                marginTop: 8,
              }}
              role="status"
              aria-label={`Nyawa tersisa ${Math.max(0, nyawaSisa)} dari ${NYAWA_AWAL}`}
            >
              {Array.from({ length: NYAWA_AWAL }).map((_, i) => (
                <Heart
                  key={i}
                  aria-hidden="true"
                  size={20}
                  // Gelombang B: hati terisi memakai merah tema (#e11d48
                  // hanya 3,02:1 di gelap; hati kosong #cbd5ce hanya
                  // 1,48:1 di terang) — var(--ink-soft) untuk kosong.
                  color={i < nyawaSisa ? 'var(--aia-merah)' : 'var(--ink-soft)'}
                  fill={i < nyawaSisa ? 'var(--aia-merah)' : 'transparent'}
                />
              ))}
              <span style={{ marginLeft: 8, fontSize: 13, fontWeight: 700 }}>Skor: {skorPersen}</span>
            </div>
            <div className="aia-progress-row" style={{ marginTop: 10 }}>
              <div
                className="aia-progress"
                role="progressbar"
                aria-valuenow={waktu}
                aria-valuemin={0}
                aria-valuemax={totalWaktu}
                aria-label="Sisa waktu menjawab"
              >
                <span
                  style={{
                    width: `${(waktu / totalWaktu) * 100}%`,
                    // Gelombang B: isi bar memakai variabel tema — '#236b4d'
                    // di atas trek gelap hanya ~2,1:1, '#b83232' ~2,5:1.
                    background: waktu <= 5 ? 'var(--aia-merah)' : 'var(--aia-leaf)',
                  }}
                />
              </div>
              <span style={{ color: waktu <= 5 ? 'var(--aia-merah)' : undefined, fontWeight: waktu <= 5 ? 700 : undefined }}>
                <Clock aria-hidden="true" style={{ verticalAlign: '-3px' }} /> {waktu} dtk
                {waktu <= 5 && waktu > 0 ? ' · Cepat!' : ''}
              </span>
            </div>
              <TombolBisukan />
          </div>

          <AdeganInspeksi />
          <div className="aia-card mg2-kartu">
            <p style={{ margin: '0 0 4px', fontSize: 16, lineHeight: 1.5, fontWeight: 700 }}>
              {pertanyaan.pertanyaan}
            </p>
            {mudah && (
              <p className="aia-muted" style={{ margin: '0 0 12px', color: 'var(--green)' }}>
                <Lightbulb aria-hidden="true" style={{ verticalAlign: '-3px' }} /> Petunjuk: soal tentang{' '}
                {LABEL_MEKANIK[pertanyaan.mekanik] ?? 'lingkungan'}.
              </p>
            )}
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
                className={
                  waktuHabis
                    ? 'aia-umpan-waktu'
                    : dipilih === opsi?.jawabanBaru
                      ? 'aia-umpan-benar'
                      : 'aia-umpan-salah'
                }
                style={{
                  marginTop: 12,
                  padding: 12,
                  borderRadius: 12,
                }}
              >
                <strong>
                  {waktuHabis
                    ? 'Waktu habis!'
                    : dipilih === opsi?.jawabanBaru
                      ? 'Benar!'
                      : 'Belum tepat.'}
                </strong>{' '}
                {pertanyaan.penjelasan}
                {dijawab && dipilih === opsi?.jawabanBaru && totalWaktu - waktu <= 5 && (
                  <span> Bonus kecepatan +5!</span>
                )}
              </div>
            )}

            {dijawab && (
              <button
                type="button"
                className="aia-btn aia-btn-primary mg2-btn-utama aia-btn-block"
                style={{ marginTop: 12 }}
                onClick={lanjut}
              >
                {habis
                  ? 'Lihat hasil'
                  : qIndex + 1 >= soal.length
                    ? 'Lihat hasil'
                    : 'Soal berikutnya'}
              </button>
            )}
          </div>
        </>
      )}

      {fase === 'selesai' && (
        <div className="aia-card mg2-kartu aia-pos-hijau">
          <h3 className="mg2-judul">
            <Check aria-hidden="true" /> Inspeksi selesai!
          </h3>
          <p>
            Kamu menjawab {benarCount} dari {soal.length} soal dengan benar. Tim Adiwiyata terkesan dengan
            pengetahuanmu!
          </p>
          <p>
            Skor tahap ini: <strong>{skorPersen}</strong>
          </p>
          <button type="button" className="aia-btn aia-btn-primary mg2-btn-utama" onClick={() => selesai(skorPersen)}>
            {stageIndex === 2 ? 'Ke Pos Hijau' : 'Level Selanjutnya'} · +{skorPersen} Koin Hijau
          </button>
        </div>
      )}

      {fase === 'gagal' && (
        <div className="aia-card mg2-kartu">
          <h3 className="mg2-judul">
            <X aria-hidden="true" /> Nyawa habis
          </h3>
          <p>
            Tim inspeksi masih menunggu — jangan menyerah! Kamu bisa mengulang tahap ini dari awal. Skor
            sementara {skor} tidak disimpan, tapi tenang, jawaban yang sudah kamu pelajari tetap ingat.
          </p>
          <div className="aia-actions">
            <button type="button" className="aia-btn aia-btn-primary mg2-btn-utama" onClick={() => ulangi(mudah)}>
              <RotateCcw aria-hidden="true" /> Coba lagi
            </button>
            {gagal >= 2 && !mudah && (
              <button type="button" className="aia-btn aia-btn-ghost mg2-btn-hantu" onClick={() => ulangi(true)}>
                Mode mudah: {WAKTU_MUDAH} detik per soal + petunjuk
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ------------------------------------------------- Versi gestur --------
// KuisKilat: 4 soal per tahap, bar waktu 10 detik per soal, bonus beruntun.
// Aturan skor (0–100, dinormalisasi oleh KuisKilat): tiap jawaban benar
// bernilai 10 poin + 2 poin per tingkat beruntun (jawaban benar ke-2
// beruntun +2, ke-3 +4, dst.), lalu dinormalisasi terhadap poin maksimum
// bila semua soal benar beruntun — jadi 100 hanya bila semua benar.
// KuisKilat sendiri menampilkan penjelasan soal setelah tiap jawaban,
// menyorot jawaban benar bila salah, dan memberi EfekBenar/EfekSalah;
// petunjuk Magi dari data tampil di kartu atas. TanganPenunjuk hanya di
// tahap 1 (tutorial: true di INTERAKSI_MISI['biodiversitas'][0]).

function InspeksiGestur({
  stageIndex,
  onSelesai,
  terjeda = false,
}: {
  stageIndex: number
  onSelesai: (score: number) => void
  terjeda?: boolean
}) {
  const soal = useMemo(
    () =>
      SOAL_INSPEKSI.slice(stageIndex * 4, stageIndex * 4 + 4).map((s) => ({
        pertanyaan: s.pertanyaan,
        pilihan: s.pilihan,
        jawaban: s.jawabanIndex,
        penjelasan: s.penjelasan,
      })),
    [stageIndex],
  )
  const spec = INTERAKSI_MISI['biodiversitas'][Math.min(stageIndex, 2)]
  const [fase, setFase] = useState<'main' | 'selesai'>('main')
  const [skor, setSkor] = useState(0)

  const kuisSelesai = useCallback((nilai: number) => {
    setSkor(nilai)
    setFase('selesai')
  }, [])

  if (soal.length === 0) {
    // Gelombang C: jalan buntu diganti TahapTidakTersedia (residu K-4).
    return <TahapTidakTersedia onLewati={() => onSelesai(0)} pesan="Soal tahap ini belum tersedia." />
  }

  return (
    <div className="aia-stack">
      <div className="aia-card mg2-kartu">
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <span className="aia-kicker mg2-kicker">
            Inspeksi Tim Adiwiyata · {soal.length} soal, 10 detik per soal
          </span>
          <TombolBisukan />
        </div>
        <p className="aia-muted" style={{ margin: '8px 0 0' }}>
          Jawab sebelum waktu habis! Jawaban benar beruntun memberi bonus — jawaban salah menampilkan
          jawaban benar dan penjelasannya.
        </p>
        <PetunjukMagi teks={teksMagi(spec.petunjukMagi)} />
      </div>

      {spec.tutorial && (
        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <TanganPenunjuk label="Ketuk jawaban sebelum waktu habis!" />
        </div>
      )}

      <AdeganInspeksi />
      {fase === 'main' && (
        <KuisKilat soal={soal} waktuPerSoalMs={10000} terjeda={terjeda} onSelesai={kuisSelesai} />
      )}

      {fase === 'selesai' && (
        <div className="aia-card mg2-kartu aia-pos-hijau">
          <h3 className="mg2-judul">
            <Check aria-hidden="true" /> Inspeksi selesai!
          </h3>
          <p>{spec.hasilBenar}</p>
          <p>
            Skor tahap ini: <strong>{skor}</strong>
          </p>
          <button type="button" className="aia-btn aia-btn-primary mg2-btn-utama" onClick={() => onSelesai(skor)}>
            {stageIndex === 2 ? 'Ke Pos Hijau' : 'Level Selanjutnya'} · +{skor} Koin Hijau
          </button>
        </div>
      )}
    </div>
  )
}

// ------------------------------------------------------------------ Utama ----

export function Inspeksi({
  chapterId,
  stageIndex,
  onStageComplete,
  modeSatuKetukan = false,
  terjeda = false,
}: MiniGameSlotProps & { modeSatuKetukan?: boolean }) {
  const selesaiRef = useRef(false)
  const selesai = useCallback(
    (score: number) => {
      if (selesaiRef.current) return
      selesaiRef.current = true
      onStageComplete(score)
    },
    [onStageComplete],
  )

  if (modeSatuKetukan) {
    return (
      <InspeksiTombol
        chapterId={chapterId}
        stageIndex={stageIndex}
        onStageComplete={selesai}
        terjeda={terjeda}
      />
    )
  }
  return <InspeksiGestur stageIndex={stageIndex} onSelesai={selesai} terjeda={terjeda} />
}
