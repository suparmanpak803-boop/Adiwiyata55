'use client'

// Mini-game Misi Kader "Data Hijau" — Kak Fajar (GESTUR).
// Tiga tahap: gambar grafik batang dari tabel, lalu jawab 3 soal baca
// data dengan kuis kilat. Isi dari KONTEN_TUGAS['data-hijau']
// (tabel + soal baca data). Gestur tiap tahap dari
// INTERAKSI_MISI['data-hijau'].
// Skor 0–100 per tahap: 50/50 — 50% skor grafik (aturan GambarGrafik)
// + 50% skor kuis (aturan KuisKilat). onStageComplete dipanggil
// TEPAT SATU KALI saat tahap selesai.
// Prop modeSatuKetukan menampilkan versi tombol lama (aksesibilitas).

import { useMemo, useRef, useState } from 'react'
import { BarChart3, Check, Volume2, VolumeX, X } from 'lucide-react'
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
  GambarGrafik,
  KuisKilat,
  PetunjukMagi,
  TanganPenunjuk,
  type BatangGrafik,
  type SoalKilat,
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

/** "3,0" → 3 ; "12" → 12. */
function angka(teks: string | undefined): number {
  const n = parseFloat((teks ?? '').replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}

/** Ambil satuan dari label baris, mis. "Air (m³)" → "m³". */
function satuanDariLabel(label: string): string | undefined {
  const cocok = label.match(/\(([^)]+)\)/)
  return cocok ? cocok[1] : undefined
}

interface TabelData {
  judul: string
  kolom: string[]
  baris: string[][]
}

/**
 * Batang grafik dari tabel tahap itu (semua angka diambil dari data):
 * - Tahap 0 (Sampah Harian): 6 batang (3 kelas × Organik/Anorganik).
 *   Nilai tabel berkoma (3,0 kg), sedangkan GambarGrafik melangkah 1 —
 *   jadi 1 ketuk = 0,5 kg (nilaiBenar = kg × 2, maks 10).
 * - Tahap 1 (Air+Listrik): 3 batang = yang dihemat minggu ini
 *   (minggu lalu − minggu ini), karena nilai mentahnya sampai 180 dan
 *   tidak masuk akal diketuk satu per satu; hemat adalah isi soal tahap
 *   ini juga.
 * - Tahap 2 (Tanaman): 3 batang = jumlah tanaman per jenis.
 * C-10: tiap batang membawa `warna` jenis datanya (Organik hijau,
 * Anorganik biru, dst.) supaya batang tidak semuanya biru.
 */
function batangDariTabel(stageIndex: number, tabel: TabelData): BatangGrafik[] {
  if (stageIndex === 0) {
    const batang: BatangGrafik[] = []
    tabel.baris.forEach((baris, i) => {
      for (let j = 1; j < baris.length; j += 1) {
        batang.push({
          id: `batang-${i}-${j}`,
          label: `${baris[0] ?? ''} · ${tabel.kolom[j] ?? ''}`,
          nilaiBenar: Math.round(angka(baris[j]) * 2),
          maks: 10,
          // Kolom 1 = Organik, kolom 2 = Anorganik (lihat tabel tahap 0).
          warna: j === 1 ? '#4d8a4f' : '#3b7ea1',
        })
      }
    })
    return batang
  }
  if (stageIndex === 1) {
    return tabel.baris.map((baris, i) => {
      const hemat = angka(baris[1]) - angka(baris[2])
      const namaBaris = baris[0] ?? ''
      return {
        id: `batang-${i}`,
        label: namaBaris,
        nilaiBenar: Math.round(hemat),
        maks: 20,
        satuan: satuanDariLabel(namaBaris),
        warna: namaBaris.includes('Listrik')
          ? '#c98a2e'
          : namaBaris.includes('Sampah')
            ? '#4d8a4f'
            : '#3b7ea1',
      }
    })
  }
  const WARNA_TANAMAN = ['#2f7d4f', '#4d8a4f', '#8bc34a']
  return tabel.baris.map((baris, i) => ({
    id: `batang-${i}`,
    label: baris[0] ?? '',
    nilaiBenar: Math.round(angka(baris[1])),
    maks: 30,
    satuan: 'tanaman',
    warna: WARNA_TANAMAN[i % WARNA_TANAMAN.length],
  }))
}

/** Penjelasan skala batang per tahap (ditampilkan di atas grafik). */
function penjelasanSkala(stageIndex: number): string {
  if (stageIndex === 0) return 'Tiap ketuk = 0,5 kg. Atur tiap batang sesuai angka di tabel.'
  if (stageIndex === 1)
    return 'Batang = jumlah yang dihemat minggu ini (minggu lalu − minggu ini).'
  return 'Atur tiap batang sesuai jumlah tanaman di tabel.'
}

// Adegan bergaya stiker (langit + matahari + awan + pohon + tanah) —
// hanya tampilan; tidak mengubah logika permainan.
function AdeganDataHijau() {
  return (
    <svg className="mg2-adegan" viewBox="0 0 360 120" role="img" aria-label="Grafik batang hijau, biru, dan cokelat di taman">
      <defs>
        <linearGradient id="mg2-langit-dh" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b7e2ee" />
          <stop offset="1" stopColor="#eef7e6" />
        </linearGradient>
      </defs>
      <rect width="360" height="120" fill="url(#mg2-langit-dh)" />
      <circle cx="312" cy="30" r="18" fill="#f2b705" />
      <circle cx="312" cy="30" r="24" fill="#f2b705" opacity=".25" />
      <g fill="#ffffff" opacity=".92">
        <ellipse cx="70" cy="30" rx="30" ry="10" />
        <ellipse cx="92" cy="24" rx="20" ry="8" />
        <ellipse cx="200" cy="20" rx="24" ry="8" />
      </g>
      <g>
        <rect x="24" y="72" width="6" height="24" fill="#7a5a3a" />
        <circle cx="27" cy="62" r="16" fill="#4d8a4f" />
      </g>
      <g>
        <rect x="76" y="56" width="36" height="40" fill="#4d8a4f" stroke="#26301f" strokeWidth="2" />
        <rect x="140" y="40" width="36" height="56" fill="#3b7ea1" stroke="#26301f" strokeWidth="2" />
        <rect x="204" y="66" width="36" height="30" fill="#c98a2e" stroke="#26301f" strokeWidth="2" />
        <rect x="268" y="50" width="36" height="46" fill="#236b4d" stroke="#26301f" strokeWidth="2" />
        <rect x="56" y="94" width="268" height="2" fill="#26301f" />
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

export function DataHijau(props: TugasMiniGameSlotProps) {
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
  const isCatat = !!tahap && tahap.jenis === 'catat'
  const tabel = isCatat && tahap.jenis === 'catat' ? tahap.tabel : null
  const soal = isCatat && tahap.jenis === 'catat' ? (tahap.soal ?? []) : []
  const judul = tahap?.judul ?? ''
  const instruksi = tahap?.instruksi ?? ''
  const petunjuk = spek ? bersihkanPetunjuk(spek.petunjukMagi) : 'Coba pikirkan lagi.'
  const hasilBenar = spek?.hasilBenar ?? ''
  const tutorial = spek?.tutorial ?? false
  const langkah = spek?.langkah ?? []

  // Batang grafik dari tabel (sekali per tahap).
  const batang = useMemo(
    () => (tabel ? batangDariTabel(stageIndex, tabel) : []),
    [tabel, stageIndex],
  )

  // Soal kuis kilat dari soal baca data (sekali per tahap).
  const soalKilat = useMemo<SoalKilat[]>(
    () =>
      soal.map((s) => ({
        pertanyaan: s.pertanyaan,
        pilihan: s.pilihan,
        jawaban: s.jawaban,
        penjelasan: s.penjelasan,
      })),
    [soal],
  )

  const [bagian, setBagian] = useState<'grafik' | 'kuis' | 'selesai'>('grafik')
  const [skorGrafik, setSkorGrafik] = useState(0)
  const [skorKuis, setSkorKuis] = useState(0)
  const [tampilPetunjuk, setTampilPetunjuk] = useState(false)

  const selesaiRef = useRef(false)

  // Skor tahap = 50% grafik + 50% kuis.
  const skorAkhir = Math.round((skorGrafik + skorKuis) / 2)

  const selesai = (nilai: number) => {
    if (selesaiRef.current) return
    selesaiRef.current = true
    koin()
    onStageComplete(nilai)
  }

  if (!tahap || !isCatat || !tabel) {
    return (
      <TahapTidakTersedia onLewati={() => selesai(0)} />
    )
  }

  /** Grafik selesai — lanjut ke kuis soal tabel. */
  const grafikSelesai = (nilai: number) => {
    setSkorGrafik(nilai)
    setBagian('kuis')
  }

  /** Kuis selesai — hitung skor akhir 50/50. */
  const kuisSelesai = (nilai: number) => {
    setSkorKuis(nilai)
    setBagian('selesai')
  }

  return (
    <div className="aia-stack">
      {bagian !== 'selesai' && (
        <div className="aia-card mg2-kartu">
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <span className="aia-kicker mg2-kicker">
              Data Hijau · {judul} ·{' '}
              {bagian === 'grafik' ? 'Gambar grafik' : `Kuis · ${soal.length} soal`}
            </span>
            <TombolBisukan />
          </div>
          <p className="aia-muted" style={{ margin: '8px 0 0' }}>
            {instruksi}
          </p>
          {langkah.length > 0 && (
            <ol style={{ margin: '10px 0 0', paddingLeft: 20, fontSize: 14, lineHeight: 1.6 }}>
              {langkah.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ol>
          )}
          {bagian === 'kuis' && (
            <p style={{ margin: '8px 0 0', fontSize: 13, fontWeight: 700 }}>
              Skor grafik: {skorGrafik}
            </p>
          )}
        </div>
      )}

      {bagian === 'grafik' && (
        <>
          <AdeganDataHijau />

          {tutorial && (
            <div style={{ textAlign: 'center' }}>
              <TanganPenunjuk label="Ketuk naik/turun sampai batangnya sesuai tabel" />
            </div>
          )}

          <div className="mg2-dh-dua">
            <div className="mg2-dh-kolom">
              <TabelReferensi tabel={tabel} />
            </div>
            <div className="mg2-dh-kolom">
              <div className="aia-card mg2-kartu">
                <p style={{ margin: '0 0 12px', fontSize: 16, lineHeight: 1.5, fontWeight: 700 }}>
                  {penjelasanSkala(stageIndex)}
                </p>
                <GambarGrafik
                  key={stageIndex}
                  batang={batang}
                  modeSatuKetukan={modeSatuKetukan}
                  terjeda={terjeda}
                  onSelesai={grafikSelesai}
                />
              </div>
            </div>
          </div>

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

      {bagian === 'kuis' && (
        <>
          <AdeganDataHijau />
          <TabelReferensi tabel={tabel} />
          <div className="aia-card mg2-kartu">
            <p style={{ margin: '0 0 12px', fontSize: 16, lineHeight: 1.5, fontWeight: 700 }}>
              Sekarang jawab soal dari tabelnya — cepat!
            </p>
            <KuisKilat
              key={stageIndex}
              soal={soalKilat}
              modeSatuKetukan={modeSatuKetukan}
              terjeda={terjeda}
              onSelesai={kuisSelesai}
            />
          </div>
        </>
      )}

      {bagian === 'selesai' && (
        <div className="aia-card mg2-kartu aia-pos-hijau" style={{ position: 'relative' }}>
          <EfekBenar tampil />
          <h3 className="mg2-judul">
            <Check aria-hidden="true" /> Pencatatan selesai!
          </h3>
          <p>{hasilBenar}</p>
          <p>
            Skor grafik: <strong>{skorGrafik}</strong> · Skor kuis: <strong>{skorKuis}</strong>
          </p>
          <p>
            Data yang rapi bikin kerja tim Adiwiyata tidak asal tebak!
          </p>
          <p>
            Skor tahap ini: <strong>{skorAkhir}</strong>
          </p>
          <button
            type="button"
            className="aia-btn aia-btn-primary mg2-btn-utama"
            onClick={() => selesai(skorAkhir)}
          >
            {stageIndex === 2 ? 'Ke Pos Hijau' : 'Level Selanjutnya'} · +{skorAkhir} Koin Hijau
          </button>
        </div>
      )}
    </div>
  )
}

/** Tabel data tahap itu, tampil sebagai referensi saat menggambar grafik dan kuis. */
function TabelReferensi({ tabel }: { tabel: TabelData }) {
  return (
    <div className="aia-card mg2-kartu" aria-label="Tabel data">
      <p style={{ margin: '0 0 10px', fontWeight: 700 }}>
        <BarChart3 aria-hidden="true" style={{ verticalAlign: '-3px' }} /> {tabel.judul}
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead>
            <tr>
              {tabel.kolom.map((kolom) => (
                <th
                  key={kolom}
                  scope="col"
                  style={{
                    border: '1px solid #cbd5ce',
                    padding: '8px 10px',
                    textAlign: 'left',
                    background: 'var(--sage)',
                  }}
                >
                  {kolom}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tabel.baris.map((baris, i) => (
              <tr key={i}>
                {baris.map((sel, j) => (
                  <td
                    key={j}
                    style={{ border: '1px solid #cbd5ce', padding: '8px 10px' }}
                  >
                    {sel}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/** Versi tombol lama — dipakai sebagai alternatif satu-ketukan. */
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

function VersiTombol({ stageIndex, onStageComplete }: TugasMiniGameSlotProps) {
  const tahap = KONTEN_TUGAS['data-hijau'].tahapan[stageIndex]

  const [fase, setFase] = useState<'main' | 'selesai'>('main')
  const [qIndex, setQIndex] = useState(0)
  const [dipilih, setDipilih] = useState<number | null>(null)
  const [dijawab, setDijawab] = useState(false)
  const [benarCount, setBenarCount] = useState(0)
  // C-34: mode tombol kini juga menggambar grafik dulu (50/50 seperti
  // mode gestur) — sebelumnya hanya kuis, jadi skornya tidak sebanding.
  const [bagian, setBagian] = useState<'grafik' | 'kuis'>('grafik')
  const [skorGrafik, setSkorGrafik] = useState(0)

  const selesaiRef = useRef(false)

  const selesai = (nilai: number) => {
    if (selesaiRef.current) return
    selesaiRef.current = true
    onStageComplete(nilai)
  }

  if (!tahap || tahap.jenis !== 'catat' || !tahap.soal || tahap.soal.length === 0) {
    return (
      <TahapTidakTersedia onLewati={() => selesai(0)} />
    )
  }

  const tabel = tahap.tabel
  const soal = tahap.soal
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
  // C-34: skor tahap = 50% grafik + 50% kuis, sama seperti mode gestur.
  const batang = useMemo(() => batangDariTabel(stageIndex, tabel), [stageIndex, tabel])
  const skorKuis = Math.round((benarCount / soal.length) * 100)
  const skorAkhir = Math.round((skorGrafik + skorKuis) / 2)

  /** Grafik selesai — lanjut ke kuis soal tabel. */
  const grafikSelesai = (nilai: number) => {
    setSkorGrafik(nilai)
    setBagian('kuis')
  }

  const jawab = (index: number) => {
    if (dijawab || fase !== 'main' || !opsi) return
    const isBenar = index === opsi.jawabanBaru
    setDipilih(index)
    setDijawab(true)
    if (isBenar) {
      setBenarCount((c) => c + 1)
      benar()
      koin()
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
      {fase === 'main' && bagian === 'grafik' && (
        <>
          <div className="aia-card mg2-kartu">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
              <span className="aia-kicker mg2-kicker">Data Hijau · {tahap.judul} · Gambar grafik</span>
              <TombolBisukan />
            </div>
            <p className="aia-muted" style={{ margin: '8px 0 0' }}>
              {tahap.instruksi}
            </p>
          </div>

          <AdeganDataHijau />
          <TabelReferensi tabel={tabel} />

          <div className="aia-card mg2-kartu">
            <p style={{ margin: '0 0 12px', fontSize: 16, lineHeight: 1.5, fontWeight: 700 }}>
              {penjelasanSkala(stageIndex)}
            </p>
            <GambarGrafik
              key={stageIndex}
              batang={batang}
              onSelesai={grafikSelesai}
            />
          </div>
        </>
      )}

      {fase === 'main' && bagian === 'kuis' && (
        <>
          <div className="aia-card mg2-kartu">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
              <span className="aia-kicker mg2-kicker">
                Data Hijau · {tahap.judul} · Soal {qIndex + 1} dari {soal.length}
              </span>
              <TombolBisukan />
            </div>
            <p className="aia-muted" style={{ margin: '8px 0 0' }}>
              {tahap.instruksi}
            </p>
            <p style={{ margin: '8px 0 0', fontSize: 13, fontWeight: 700 }}>
              Jawaban benar: {benarCount}/{soal.length} · Skor grafik: {skorGrafik}
            </p>
          </div>

          <div className="aia-card mg2-kartu" aria-label="Tabel data">
            <p style={{ margin: '0 0 10px', fontWeight: 700 }}>
              <BarChart3 aria-hidden="true" style={{ verticalAlign: '-3px' }} /> {tabel.judul}
            </p>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead>
                  <tr>
                    {tabel.kolom.map((kolom) => (
                      <th
                        key={kolom}
                        scope="col"
                        style={{
                          border: '1px solid #cbd5ce',
                          padding: '8px 10px',
                          textAlign: 'left',
                          background: 'var(--sage)',
                        }}
                      >
                        {kolom}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tabel.baris.map((baris, i) => (
                    <tr key={i}>
                      {baris.map((sel, j) => (
                        <td
                          key={j}
                          style={{ border: '1px solid #cbd5ce', padding: '8px 10px' }}
                        >
                          {sel}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="aia-card mg2-kartu">
            <p style={{ margin: '0 0 12px', fontSize: 16, lineHeight: 1.5, fontWeight: 700 }}>
              {pertanyaan.pertanyaan}
            </p>
            <div style={{ display: 'grid', gap: 8 }}>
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
            <Check aria-hidden="true" /> Pencatatan selesai!
          </h3>
          <p>
            Kamu menjawab {benarCount} dari {soal.length} soal baca data dengan benar. Data yang
            rapi bikin kerja tim Adiwiyata tidak asal tebak!
          </p>
          <p>
            Skor grafik: <strong>{skorGrafik}</strong> · Skor kuis: <strong>{skorKuis}</strong>
          </p>
          <p>
            Skor tahap ini: <strong>{skorAkhir}</strong>
          </p>
          <button type="button" className="aia-btn aia-btn-primary mg2-btn-utama" onClick={() => selesai(skorAkhir)}>
            {stageIndex === 2 ? 'Ke Pos Hijau' : 'Level Selanjutnya'} · +{skorAkhir} Koin Hijau
          </button>
        </div>
      )}
    </div>
  )
}
