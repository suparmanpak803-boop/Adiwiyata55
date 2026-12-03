'use client'

// Mini-game Misi Kader "Inovasi Hijau" — Kak Raka (GESTUR).
// Tiap tahap: pilih dulu desain kampanye yang paling efektif (dari
// 3 desain di KONTEN_TUGAS['inovasi-hijau'], 1 benar + alasan),
// baru susun 9 potongan posternya dengan puzzle geser.
// Gestur tiap tahap dari INTERAKSI_MISI['inovasi-hijau'].
// Skor 0–100: aturan PuzzleGeser — mulai 100, dikurangi 5 poin untuk
// setiap pertukaran di atas jumlah minimal. onStageComplete dipanggil
// TEPAT SATU KALI saat tahap selesai.
// Prop modeSatuKetukan menampilkan versi tombol lama (aksesibilitas).

import { useMemo, useRef, useState } from 'react'
import { Check, Lightbulb, Megaphone, Sparkles, Volume2, VolumeX, X } from 'lucide-react'
import { KONTEN_TUGAS } from '@/lib/apa-itu-adiwiyata/content/tugas'
import { INTERAKSI_MISI } from '@/lib/apa-itu-adiwiyata/content/interaksi'
import type { TugasKaderId } from '@/lib/apa-itu-adiwiyata/types'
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
import {
  EfekBenar,
  PetunjukMagi,
  PuzzleGeser,
  TanganPenunjuk,
  type PotonganPuzzle,
} from '../interaksi'
import { TahapTidakTersedia } from '../tahap-tidak-tersedia'

export interface TugasMiniGameSlotProps {
  tugasId: TugasKaderId
  stageIndex: number
  onStageComplete: (score: number) => void
  modeSatuKetukan?: boolean
  terjeda?: boolean
}

/** Bersihkan 'Magi: "..."' menjadi kalimat petunjuk saja. */
function bersihkanPetunjuk(teks: string): string {
  return teks.replace(/^Magi:\s*"/, '').replace(/"$/, '').trim()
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

// Adegan bergaya stiker (langit + matahari + awan + pohon + tanah) —
// hanya tampilan; tidak mengubah logika permainan.
function AdeganInovasiHijau() {
  return (
    <svg className="mg2-adegan" viewBox="0 0 360 120" role="img" aria-label="Papan poster kampanye di atas easel, megafon, dan pohon">
      <defs>
        <linearGradient id="mg2-langit-ih" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b7e2ee" />
          <stop offset="1" stopColor="#eef7e6" />
        </linearGradient>
      </defs>
      <rect width="360" height="120" fill="url(#mg2-langit-ih)" />
      <circle cx="312" cy="30" r="18" fill="#f2b705" />
      <circle cx="312" cy="30" r="24" fill="#f2b705" opacity=".25" />
      <g fill="#ffffff" opacity=".92">
        <ellipse cx="70" cy="30" rx="30" ry="10" />
        <ellipse cx="92" cy="24" rx="20" ry="8" />
        <ellipse cx="200" cy="20" rx="24" ry="8" />
      </g>
      <g>
        <path d="M60 58 L88 50 L88 78 L60 70 Z" fill="#f2b705" stroke="#26301f" strokeWidth="2" />
        <rect x="52" y="58" width="10" height="12" rx="2" fill="#c96f3b" stroke="#26301f" strokeWidth="2" />
      </g>
      <g>
        <rect x="140" y="26" width="84" height="62" rx="4" fill="#fffdf6" stroke="#26301f" strokeWidth="2" />
        <rect x="150" y="36" width="64" height="9" rx="4" fill="#236b4d" />
        <rect x="150" y="52" width="64" height="4" rx="2" fill="#c98a2e" />
        <rect x="150" y="61" width="46" height="4" rx="2" fill="#3b7ea1" />
        <rect x="150" y="70" width="54" height="4" rx="2" fill="#5c6b52" />
        <path d="M152 88 L142 96 M212 88 L222 96 M182 88 L182 96" stroke="#26301f" strokeWidth="3" />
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

/**
 * Potongan poster 3×3 dari teks data tahap itu saja (tanpa gambar baru):
 * judul + brief + teks desain yang benar, dibagi menjadi 9 kelompok kata.
 * Urutan benar = urutan baca poster dari atas ke bawah.
 * C-13: pembagian lama (ceil(n/9) kata per kelompok) menghasilkan 8
 * potong untuk 24 dan 29 kata — kelompok dibagi rata (selisih maks 1
 * kata) sehingga SELALU tepat 9 potong berisi.
 */
function potonganPoster(judul: string, brief: string, teksBenar: string): PotonganPuzzle[] {
  const kata = `${judul} ${brief} ${teksBenar}`.split(/\s+/).filter(Boolean)
  const jumlah = 9
  // Bila kata lebih sedikit dari 9, tiap kata jadi satu potong (grid
  // tidak berlubang karena PuzzleGeser memakai panjang array apa adanya).
  const target = Math.min(jumlah, Math.max(1, kata.length))
  const dasar = Math.floor(kata.length / target)
  const sisa = kata.length % target
  const potongan: PotonganPuzzle[] = []
  let awal = 0
  for (let i = 0; i < target; i += 1) {
    const ukuranKelompok = dasar + (i < sisa ? 1 : 0)
    const kelompok = kata.slice(awal, awal + ukuranKelompok)
    awal += ukuranKelompok
    if (kelompok.length === 0) break
    potongan.push({
      id: `potongan-${i}`,
      label: kelompok.join(' '),
      konten: null,
    })
  }
  return potongan
}

export function InovasiHijau(props: TugasMiniGameSlotProps) {
  if (props.modeSatuKetukan) return <VersiTombol {...props} />
  return <VersiGestur {...props} />
}

function VersiGestur({
  tugasId,
  stageIndex,
  onStageComplete,
  modeSatuKetukan = false,
  terjeda = false,
}: TugasMiniGameSlotProps) {
  const tahap = KONTEN_TUGAS[tugasId].tahapan[stageIndex]
  const spek = INTERAKSI_MISI[tugasId]?.[stageIndex]
  const pilihan = tahap && tahap.jenis === 'pilih' ? tahap.pilihan : []
  const brief = tahap && tahap.jenis === 'pilih' ? tahap.brief : ''
  const judul = tahap?.judul ?? ''
  const instruksi = tahap?.instruksi ?? ''
  const petunjuk = spek ? bersihkanPetunjuk(spek.petunjukMagi) : 'Coba pikirkan lagi.'
  const hasilBenar = spek?.hasilBenar ?? ''
  const tutorial = spek?.tutorial ?? false
  const langkah = spek?.langkah ?? []

  const opsiBenar = pilihan.find((p) => p.benar)

  // 9 potongan poster dari desain yang benar (sekali per tahap).
  const potongan = useMemo(
    () => (opsiBenar ? potonganPoster(judul, brief, opsiBenar.teks) : []),
    [opsiBenar, judul, brief],
  )

  const [fase, setFase] = useState<'main' | 'selesai'>('main')
  const [skor, setSkor] = useState(0)
  const [tampilPetunjuk, setTampilPetunjuk] = useState(false)
  // B-16: langkah "pilih desain" sebelum puzzle — keputusan "pilih"
  // tetap diuji di mode gestur; pilihan salah hanya ditegur (tampil
  // alasan), tanpa penalti skor puzzle.
  const [desainDipilih, setDesainDipilih] = useState(false)
  const [salahDipilih, setSalahDipilih] = useState<number[]>([])
  const [umpanPilih, setUmpanPilih] = useState<string | null>(null)
  const opsiAcak = useMemo(() => acak(pilihan), [pilihan])

  const selesaiRef = useRef(false)

  const selesai = (nilai: number) => {
    if (selesaiRef.current) return
    selesaiRef.current = true
    koin()
    onStageComplete(nilai)
  }

  if (!tahap || tahap.jenis !== 'pilih' || pilihan.length === 0 || !opsiBenar) {
    return (
      <TahapTidakTersedia onLewati={() => selesai(0)} />
    )
  }

  const pilihDesain = (index: number) => {
    if (desainDipilih || salahDipilih.includes(index)) return
    const opsi = opsiAcak[index]
    if (!opsi) return
    if (opsi.benar) {
      benar()
      setDesainDipilih(true)
      setUmpanPilih(null)
    } else {
      salah()
      setSalahDipilih((d) => [...d, index])
      setUmpanPilih(opsi.alasan.trim() ? opsi.alasan : 'Coba pikirkan lagi.')
    }
  }

  /** Puzzle selesai — komponen sudah menghitung skor 0–100. */
  const puzzleSelesai = (nilai: number) => {
    setSkor(nilai)
    setFase('selesai')
  }

  return (
    <div className="aia-stack">
      {fase === 'main' && (
        <>
          <div className="aia-card mg2-kartu">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
              <span className="aia-kicker mg2-kicker">Inovasi Hijau</span>
              <TombolBisukan />
            </div>
            <h3 className="aia-section-title mg2-judul" style={{ marginTop: 4 }}>
              <Lightbulb aria-hidden="true" style={{ verticalAlign: '-3px' }} /> {judul}
            </h3>
            <p className="aia-muted" style={{ marginBottom: 0 }}>
              {instruksi}
            </p>
            {langkah.length > 0 && (
              <ol style={{ margin: '10px 0 0', paddingLeft: 20, fontSize: 14, lineHeight: 1.6 }}>
                {langkah.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ol>
            )}
          </div>

          <div className="aia-dialog" aria-label="Brief kampanye">
            <strong>
              <Megaphone aria-hidden="true" style={{ verticalAlign: '-3px' }} /> Brief:
            </strong>
            <p>{brief}</p>
          </div>

          <AdeganInovasiHijau />
          {!desainDipilih && (
            <div className="aia-card mg2-kartu">
              <p style={{ margin: '0 0 4px', fontSize: 16, lineHeight: 1.5, fontWeight: 700 }}>
                Mana desain yang paling efektif?
              </p>
              <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
                {opsiAcak.map((opsi, i) => {
                  const isSalah = salahDipilih.includes(i)
                  return (
                    <button
                      key={i}
                      type="button"
                      className={isSalah ? 'aia-btn aia-btn-block mg2-pil aia-umpan-salah' : 'aia-btn aia-btn-block mg2-pil'}
                      disabled={isSalah}
                      onClick={() => pilihDesain(i)}
                      aria-label={`Pilihan ${String.fromCharCode(65 + i)}: ${opsi.teks}`}
                      style={{
                        justifyContent: 'flex-start',
                        textAlign: 'left',
                        minHeight: 48,
                        border: isSalah ? '2px solid var(--aia-merah)' : undefined,
                        whiteSpace: 'normal',
                        height: 'auto',
                        padding: '12px 16px',
                      }}
                    >
                      <span aria-hidden="true" style={{ fontWeight: 800 }}>
                        {String.fromCharCode(65 + i)}.
                      </span>
                      <span>{opsi.teks}</span>
                      {isSalah && <X aria-hidden="true" />}
                    </button>
                  )
                })}
              </div>
              {umpanPilih && (
                <div role="status" className="aia-umpan-salah" style={{ marginTop: 12, padding: 12, borderRadius: 12 }}>
                  <strong>Belum tepat.</strong> {umpanPilih}
                </div>
              )}
            </div>
          )}

          {desainDipilih && (
            <div className="aia-card mg2-kartu">
              <p style={{ margin: '0 0 12px', fontSize: 16, lineHeight: 1.5, fontWeight: 700 }}>
                Susun posternya: ketuk dua petak untuk menukar isinya sampai urut.
              </p>
              {tutorial && (
                <div style={{ textAlign: 'center', marginBottom: 10 }}>
                  <TanganPenunjuk label="Ketuk dua petak untuk menukar isinya" />
                </div>
              )}
              <PuzzleGeser
                key={stageIndex}
                potongan={potongan}
                modeSatuKetukan={modeSatuKetukan}
                terjeda={terjeda}
                onSelesai={puzzleSelesai}
              />
            </div>
          )}

          {!tampilPetunjuk ? (
            <button
              type="button"
              className="aia-btn aia-btn-ghost mg2-btn-hantu"
              style={{ minHeight: 44, alignSelf: 'center' }}
              onClick={() => setTampilPetunjuk(true)}
            >
              Minta petunjuk Magi
            </button>
          ) : (
            <PetunjukMagi teks={petunjuk} />
          )}
        </>
      )}

      {fase === 'selesai' && (
        <div className="aia-card mg2-kartu aia-pos-hijau" style={{ position: 'relative' }}>
          <EfekBenar tampil />
          <h3 className="mg2-judul">
            <Sparkles aria-hidden="true" /> Tahap selesai!
          </h3>
          <p>{hasilBenar}</p>
          <p>
            <strong>Kenapa ini yang terbaik:</strong> {opsiBenar.alasan}
          </p>
          <p>
            Desain yang benar: <strong>{opsiBenar.teks}</strong>
          </p>
          <p>
            Skor tahap ini: <strong>{skor}</strong>
          </p>
          <button type="button" className="aia-btn aia-btn-primary mg2-btn-utama" onClick={() => selesai(skor)}>
            {stageIndex === 2 ? 'Ke Pos Hijau' : 'Level Selanjutnya'} · +{skor} Koin Hijau
          </button>
        </div>
      )}
    </div>
  )
}

/** Versi tombol lama — dipakai sebagai alternatif satu-ketukan. */
function VersiTombol({ tugasId, stageIndex, onStageComplete }: TugasMiniGameSlotProps) {
  const tahap = KONTEN_TUGAS[tugasId].tahapan[stageIndex]
  const pilihan = useMemo(() => (tahap && tahap.jenis === 'pilih' ? tahap.pilihan : []), [tahap])
  const [fase, setFase] = useState<'main' | 'selesai'>('main')
  const [dipilihBenar, setDipilihBenar] = useState(false)
  const [salahDipilih, setSalahDipilih] = useState<number[]>([])
  const [percobaan, setPercobaan] = useState(0)
  const [skor, setSkor] = useState(0)
  const [umpan, setUmpan] = useState<{ jenis: 'benar' | 'salah'; teks: string } | null>(null)

  const selesaiRef = useRef(false)

  const selesai = () => {
    if (selesaiRef.current) return
    selesaiRef.current = true
    koin()
    onStageComplete(skor)
  }

  if (!tahap || tahap.jenis !== 'pilih') {
    return (
      <TahapTidakTersedia onLewati={() => onStageComplete(0)} />
    )
  }

  const pilih = (index: number) => {
    if (fase !== 'main' || dipilihBenar || salahDipilih.includes(index)) return
    const opsi = pilihan[index]
    if (!opsi) return
    const percobaanBaru = percobaan + 1
    setPercobaan(percobaanBaru)
    if (opsi.benar) {
      setDipilihBenar(true)
      setSkor(percobaanBaru === 1 ? 100 : percobaanBaru === 2 ? 60 : 30)
      setUmpan({ jenis: 'benar', teks: opsi.alasan })
      benar()
    } else {
      setSalahDipilih((d) => [...d, index])
      setUmpan({
        jenis: 'salah',
        teks: opsi.alasan.trim() ? opsi.alasan : 'Coba pikirkan lagi.',
      })
      salah()
    }
  }

  return (
    <div className="aia-stack">
      {fase === 'main' && (
        <>
          <div className="aia-card mg2-kartu">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
              <span className="aia-kicker mg2-kicker">Inovasi Hijau</span>
              <TombolBisukan />
            </div>
            <h3 className="aia-section-title mg2-judul" style={{ marginTop: 4 }}>
              <Lightbulb aria-hidden="true" style={{ verticalAlign: '-3px' }} /> {tahap.judul}
            </h3>
            <p className="aia-muted" style={{ marginBottom: 0 }}>
              {tahap.instruksi}
            </p>
          </div>

          <div className="aia-dialog" aria-label="Brief kampanye">
            <strong>
              <Megaphone aria-hidden="true" style={{ verticalAlign: '-3px' }} /> Brief:
            </strong>
            <p>{tahap.brief}</p>
          </div>

          <AdeganInovasiHijau />
          <div className="aia-card mg2-kartu">
            <p style={{ margin: '0 0 4px', fontSize: 16, lineHeight: 1.5, fontWeight: 700 }}>
              Mana desain yang paling efektif?
            </p>
            <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
              {pilihan.map((opsi, i) => {
                const isSalah = salahDipilih.includes(i)
                const isBenarDipilih = dipilihBenar && opsi.benar
                let kelasUmpan: string | undefined
                let border: string | undefined
                if (isBenarDipilih) {
                  kelasUmpan = 'aia-umpan-benar'
                  border = '2px solid var(--aia-leaf)'
                } else if (isSalah) {
                  kelasUmpan = 'aia-umpan-salah'
                  border = '2px solid var(--aia-merah)'
                }
                return (
                  <button
                    key={i}
                    type="button"
                    className={`aia-btn aia-btn-block mg2-pil${kelasUmpan ? ` ${kelasUmpan}` : ''}`}
                    disabled={dipilihBenar || isSalah}
                    onClick={() => pilih(i)}
                    aria-label={`Pilihan ${String.fromCharCode(65 + i)}: ${opsi.teks}`}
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
                    <span>{opsi.teks}</span>
                    {isBenarDipilih && <Check aria-hidden="true" />}
                    {isSalah && <X aria-hidden="true" />}
                  </button>
                )
              })}
            </div>

            {umpan && (
              <div
                role="status"
                className={umpan.jenis === 'benar' ? 'aia-umpan-benar' : 'aia-umpan-salah'}
                style={{
                  marginTop: 12,
                  padding: 12,
                  borderRadius: 12,
                }}
              >
                <strong>{umpan.jenis === 'benar' ? 'Tepat!' : 'Belum tepat.'}</strong> {umpan.teks}
              </div>
            )}

            {dipilihBenar && (
              <button
                type="button"
                className="aia-btn aia-btn-primary mg2-btn-utama aia-btn-block"
                style={{ marginTop: 12 }}
                onClick={() => setFase('selesai')}
              >
                Lihat hasil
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
            Kamu menemukan desain yang paling efektif
            {percobaan > 1 ? ` setelah ${percobaan} percobaan` : ' di percobaan pertama'}.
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
