'use client'

// Mini-game Misi Kader "Eco-Communication" (Kak Naya) — VERSI GESTUR.
// Tiap tahap: susun storyboard 3 frame ke urutan yang benar dengan mengetuk
// kartu sesuai urutan ceritanya (komponen SusunCerita), bukan seret kartu.
// Frame dibuat dari brief + teks konsep yang benar di KONTEN_TUGAS
// (hook → contoh → ajakan); tidak ada isi baru yang dikarang.
// B-16: dua konsep salah dari data yang sama ikut tampil sebagai kartu
// pengecoh (prop `pengecoh` SusunCerita) — pemain harus menyingkirkannya,
// jadi keputusan "pilih" tetap diuji di mode gestur.
// Mode satu-ketukan (prop modeSatuKetukan) menampilkan versi tombol lama
// sebagai alternatif aksesibilitas. Skor 0–100 per tahap; onStageComplete
// dipanggil TEPAT SATU KALI.
//
// Satu jalan SusunCerita = satu percobaan: selesai tanpa ketukan salah
// (skor internal 100) = berhasil (100 di percobaan pertama, 50 di kedua);
// bila ada ketukan salah, percobaan itu gagal dan bisa diulang sekali.
// Dua kali gagal = skor 0 dan urutan benar diungkap.

import { useMemo, useRef, useState } from 'react'
import { Check, Megaphone, RotateCcw, Volume2, VolumeX, X } from 'lucide-react'
import { KONTEN_TUGAS } from '@/lib/apa-itu-adiwiyata/content/tugas'
import type { TahapTugas } from '@/lib/apa-itu-adiwiyata/content/tugas'
import { INTERAKSI_MISI } from '@/lib/apa-itu-adiwiyata/content/interaksi'
import type { TugasKaderId } from '@/lib/apa-itu-adiwiyata/types'
import { benar, getar, klik, koin, salah, setSuaraMuted } from '../suara'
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
import { EfekSalah, SusunCerita, TanganPenunjuk, type FrameCerita } from '../interaksi'
import { TahapTidakTersedia } from '../tahap-tidak-tersedia'

export interface MiniGameTugasSlotProps {
  tugasId: TugasKaderId
  stageIndex: number
  onStageComplete: (score: number) => void
  /** Bila true, tampilkan versi tombol lama (alternatif aksesibilitas). */
  modeSatuKetukan?: boolean
  /** Bila true, permainan dijeda (timer dibekukan oleh komponen pustaka). */
  terjeda?: boolean
}

const MAKS_PERCOBAAN = 2

/** Bersihkan awalan 'Magi: "..."' agar tidak dobel dengan label Magi. */
function bersihkanPetunjuk(teks: string): string {
  return teks.replace(/^Magi:\s*"/, '').replace(/"$/, '').trim()
}

function kapital(teks: string): string {
  return teks.length > 0 ? teks.charAt(0).toUpperCase() + teks.slice(1) : teks
}

/** Brief tanpa awalan "Buat " dan titik akhir, untuk dipakai sebagai frame hook. */
function bersihBrief(brief: string): string {
  return kapital(brief.replace(/^Buat /, '').replace(/\.$/, '').trim())
}

// Adegan bergaya stiker (langit + matahari + awan + pohon + tanah) —
// hanya tampilan; tidak mengubah logika permainan.
function AdeganEcoCommunication() {
  return (
    <svg className="mg2-adegan" viewBox="0 0 360 120" role="img" aria-label="Tiga frame storyboard: hook, contoh, ajakan">
      <defs>
        <linearGradient id="mg2-langit-ec" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b7e2ee" />
          <stop offset="1" stopColor="#eef7e6" />
        </linearGradient>
      </defs>
      <rect width="360" height="120" fill="url(#mg2-langit-ec)" />
      <circle cx="312" cy="30" r="18" fill="#f2b705" />
      <circle cx="312" cy="30" r="24" fill="#f2b705" opacity=".25" />
      <g fill="#ffffff" opacity=".92">
        <ellipse cx="70" cy="30" rx="30" ry="10" />
        <ellipse cx="92" cy="24" rx="20" ry="8" />
        <ellipse cx="200" cy="20" rx="24" ry="8" />
      </g>
      <g>
        <rect x="48" y="34" width="80" height="52" rx="6" fill="#fffdf6" stroke="#26301f" strokeWidth="2" />
        <rect x="58" y="44" width="60" height="8" rx="4" fill="#236b4d" />
        <rect x="58" y="58" width="60" height="4" rx="2" fill="#5c6b52" />
        <rect x="58" y="67" width="44" height="4" rx="2" fill="#5c6b52" />
        <rect x="140" y="34" width="80" height="52" rx="6" fill="#fffdf6" stroke="#26301f" strokeWidth="2" />
        <rect x="150" y="44" width="60" height="8" rx="4" fill="#c98a2e" />
        <rect x="150" y="58" width="60" height="4" rx="2" fill="#5c6b52" />
        <rect x="150" y="67" width="44" height="4" rx="2" fill="#5c6b52" />
        <rect x="232" y="34" width="80" height="52" rx="6" fill="#fffdf6" stroke="#26301f" strokeWidth="2" />
        <rect x="242" y="44" width="60" height="8" rx="4" fill="#3b7ea1" />
        <rect x="242" y="58" width="60" height="4" rx="2" fill="#5c6b52" />
        <rect x="242" y="67" width="44" height="4" rx="2" fill="#5c6b52" />
        <path d="M130 56 l6 4 -6 4 M222 56 l6 4 -6 4" stroke="#26301f" strokeWidth="2" fill="none" />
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
 * Susun 3 frame storyboard dari brief + teks konsep yang benar.
 * Tiap tahap memecah teks konsep benar menjadi ketukan cerita
 * (hook dari brief, lalu 2 ketukan dari teks konsep itu sendiri).
 * Bila pola teks data berubah, cadangan: storyboard 2 frame.
 */
function buatFrame(tahap: Extract<TahapTugas, { jenis: 'pilih' }>, stageIndex: number): FrameCerita[] {
  const benar = tahap.pilihan.find((p) => p.benar)
  if (!benar) return []
  const hook = bersihBrief(tahap.brief)
  const teks = benar.teks
  if (stageIndex === 0) {
    // 'Video: siswa bawa tumbler dan tas kain, diakhiri ajakan "Coba ...".'
    const m = teks.match(/^Video: (.+), diakhiri ajakan (.+?)\.?$/)
    if (m) {
      return [
        { id: 'f1', teks: `Hook: ${hook}` },
        { id: 'f2', teks: `Contoh: ${kapital(m[1])}` },
        { id: 'f3', teks: `Ajakan: ${m[2]}` },
      ]
    }
  }
  if (stageIndex === 1) {
    // 'Infografis: "3 Hal yang Sering Lupa Dimatikan" dengan ikon lampu, ... .'
    const m = teks.match(/^Infografis: ("[^"]+") dengan ikon (.+?)\.?$/)
    if (m) {
      return [
        { id: 'f1', teks: `Hook: ${hook}` },
        { id: 'f2', teks: `Judul: ${m[1]}` },
        { id: 'f3', teks: `Isi: Ikon ${m[2]}` },
      ]
    }
  }
  if (stageIndex === 2) {
    // 'Seri postingan "Pilah 10 Detik": tiap hari satu jenis sampah dan tongnya.'
    const m = teks.match(/^(.+?): (.+?)\.?$/)
    if (m) {
      return [
        { id: 'f1', teks: `Hook: ${hook}` },
        { id: 'f2', teks: `Konsep: ${m[1]}` },
        { id: 'f3', teks: `Rutinitas: ${kapital(m[2])}` },
      ]
    }
  }
  return [
    { id: 'f1', teks: `Hook: ${hook}` },
    { id: 'f2', teks: `Konsep: ${teks}` },
  ]
}

export function EcoCommunication({
  tugasId,
  stageIndex,
  onStageComplete,
  modeSatuKetukan = false,
  terjeda = false,
}: MiniGameTugasSlotProps) {
  if (modeSatuKetukan) {
    return <EcoCommunicationTombol tugasId={tugasId} stageIndex={stageIndex} onStageComplete={onStageComplete} />
  }
  return <EcoCommunicationGestur tugasId={tugasId} stageIndex={stageIndex} onStageComplete={onStageComplete} terjeda={terjeda} />
}

// ---------------------------------------------------------------------------
// Mode gestur: susun storyboard (SusunCerita)
// ---------------------------------------------------------------------------

function EcoCommunicationGestur({ tugasId, stageIndex, onStageComplete, terjeda = false }: MiniGameTugasSlotProps) {
  const tahap = KONTEN_TUGAS[tugasId]?.tahapan[stageIndex]
  const spec = INTERAKSI_MISI[tugasId]?.[stageIndex]
  const frame = useMemo(() => {
    if (!tahap || tahap.jenis !== 'pilih') return []
    return buatFrame(tahap, stageIndex)
  }, [tahap, stageIndex])
  // B-16: kartu pengecoh dari konsep salah yang sudah ada di data tahap —
  // mengetuknya di SusunCerita dihitung salah (id pengecoh tidak pernah
  // sama dengan frame benar berikutnya).
  const pengecoh = useMemo<FrameCerita[]>(() => {
    if (!tahap || tahap.jenis !== 'pilih') return []
    return tahap.pilihan
      .filter((p) => !p.benar)
      .map((p, i) => ({ id: `pengecoh-${i}`, teks: p.teks }))
  }, [tahap])
  const [percobaan, setPercobaan] = useState(0)
  const [kunciUlang, setKunciUlang] = useState(0)
  const [gagal, setGagal] = useState(false)
  const [selesai, setSelesai] = useState(false)
  const [berhasil, setBerhasil] = useState(false)
  const [skor, setSkor] = useState(0)

  const selesaiRef = useRef(false)

  if (!tahap || tahap.jenis !== 'pilih' || frame.length === 0) {
    return (
      <TahapTidakTersedia onLewati={() => onStageComplete(0)} />
    )
  }

  const jawabanBenar = tahap.pilihan.findIndex((p) => p.benar)
  const opsiBenar = jawabanBenar >= 0 ? tahap.pilihan[jawabanBenar] : undefined
  const opsiSalah = tahap.pilihan.filter((p) => !p.benar)
  const tutorial = spec?.tutorial ?? stageIndex === 0
  const petunjuk = spec ? bersihkanPetunjuk(spec.petunjukMagi) : undefined

  /** Satu jalan SusunCerita selesai: 100 = tanpa ketukan salah. */
  const susunSelesai = (skorInternal: number) => {
    if (selesai || gagal) return
    if (skorInternal >= 100) {
      setSkor(percobaan === 0 ? 100 : 50)
      setBerhasil(true)
      setSelesai(true)
    } else {
      const p = percobaan + 1
      setPercobaan(p)
      if (p >= MAKS_PERCOBAAN) {
        setSkor(0)
        setBerhasil(false)
        setSelesai(true)
      } else {
        setGagal(true)
      }
    }
  }

  const cobaLagi = () => {
    klik()
    setGagal(false)
    setKunciUlang((k) => k + 1)
  }

  const lanjutkan = () => {
    if (selesaiRef.current) return
    selesaiRef.current = true
    onStageComplete(skor)
  }

  return (
    <div className="aia-stack">
      <div className="aia-card mg2-kartu">
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <span className="aia-kicker mg2-kicker">Misi Tambahan · Eco-Communication · Tahap {stageIndex + 1} dari 3</span>
          <TombolBisukan />
        </div>
        <h3 className="aia-section-title mg2-judul" style={{ marginTop: 4 }}>
          {tahap.judul}
        </h3>
        <p className="aia-muted" style={{ marginBottom: 0 }}>
          {tahap.instruksi}
        </p>
        {!selesai && (
          <p className="aia-muted" style={{ margin: '8px 0 0' }}>
            Kesempatan tersisa: {MAKS_PERCOBAAN - percobaan}
          </p>
        )}
      </div>

      <div className="aia-dialog" aria-label="Brief konten">
        <strong>
          <Megaphone aria-hidden="true" style={{ width: 18, height: 18, verticalAlign: -3 }} /> Brief konten
        </strong>
        <p>{tahap.brief}</p>
      </div>

      {tutorial && !selesai && !gagal && (
        <div style={{ textAlign: 'center' }}>
          <TanganPenunjuk label="Ketuk frame sesuai urutan ceritanya" />
        </div>
      )}

      <AdeganEcoCommunication />
      {!gagal && (
        <SusunCerita key={kunciUlang} frame={frame} pengecoh={pengecoh} onSelesai={susunSelesai} terjeda={terjeda} />
      )}

      {gagal && !selesai && (
        <div>
          <EfekSalah tampil petunjuk={petunjuk} />
          <div style={{ marginTop: 8 }}>
            <p className="aia-muted" style={{ fontSize: 13, margin: '0 0 4px' }}>
              Kenapa konsep lain kurang tepat:
            </p>
            <ul className="aia-muted" style={{ fontSize: 13, margin: 0, paddingLeft: 18 }}>
              {opsiSalah.map((o) => (
                <li key={o.teks}>
                  {o.teks} — {o.alasan}
                </li>
              ))}
            </ul>
          </div>
          <div className="aia-actions" style={{ marginTop: 12 }}>
            <button type="button" className="aia-btn aia-btn-primary mg2-btn-utama" style={{ minHeight: 44 }} onClick={cobaLagi}>
              <RotateCcw aria-hidden="true" /> Coba lagi · 1 kesempatan tersisa
            </button>
          </div>
        </div>
      )}

      {selesai && berhasil && (
        <div role="status" className="aia-umpan-benar" style={{ padding: 12, borderRadius: 12 }}>
          <strong>Benar!</strong> {spec?.hasilBenar ?? ''} {opsiBenar?.alasan ?? ''}
        </div>
      )}

      {selesai && !berhasil && opsiBenar && (
        <div role="status" className="aia-umpan-salah" style={{ padding: 12, borderRadius: 12 }}>
          <strong>Belum berhasil.</strong> Urutan storyboard yang benar:
          <ol style={{ margin: '8px 0', paddingLeft: 20 }}>
            {frame.map((f) => (
              <li key={f.id}>{f.teks}</li>
            ))}
          </ol>
          Pilihan yang tepat: <strong>{opsiBenar.teks}</strong> — {opsiBenar.alasan}
        </div>
      )}

      {selesai && (
        <div className="aia-card mg2-kartu" style={{ textAlign: 'center' }}>
          <p className="aia-muted" style={{ marginTop: 0 }}>
            Skor tahap ini: <strong>{skor}</strong>
          </p>
          <div className="aia-actions" style={{ justifyContent: 'center' }}>
            <button type="button" className="aia-btn aia-btn-primary mg2-btn-utama" onClick={lanjutkan}>
              <Check aria-hidden="true" /> {stageIndex === 2 ? 'Ke Pos Hijau' : 'Level Selanjutnya'} · +{skor} Koin Hijau
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Mode satu-ketukan: versi tombol lama (alternatif aksesibilitas)
// ---------------------------------------------------------------------------

function EcoCommunicationTombol({ tugasId, stageIndex, onStageComplete }: MiniGameTugasSlotProps) {
  const tahap = KONTEN_TUGAS[tugasId]?.tahapan[stageIndex]
  const [dipilih, setDipilih] = useState<number | null>(null)
  const [percobaan, setPercobaan] = useState(0)
  const [salahPilihan, setSalahPilihan] = useState<number[]>([])
  const [selesai, setSelesai] = useState(false)
  const [skor, setSkor] = useState(0)

  const selesaiRef = useRef(false)

  if (!tahap || tahap.jenis !== 'pilih') {
    return (
      <TahapTidakTersedia onLewati={() => onStageComplete(0)} />
    )
  }

  const jawabanBenar = tahap.pilihan.findIndex((p) => p.benar)
  const opsiBenar = jawabanBenar >= 0 ? tahap.pilihan[jawabanBenar] : undefined
  const opsiDipilih = dipilih !== null ? tahap.pilihan[dipilih] : undefined
  const berhasil = selesai && skor > 0

  const pilih = (index: number) => {
    if (selesai || salahPilihan.includes(index)) return
    const opsi = tahap.pilihan[index]
    if (!opsi) return
    setDipilih(index)
    if (opsi.benar) {
      benar()
      koin()
      setSkor(percobaan === 0 ? 100 : 50)
      setSelesai(true)
    } else {
      salah()
      getar([40, 40, 40])
      const percobaanBaru = percobaan + 1
      setPercobaan(percobaanBaru)
      setSalahPilihan((daftar) => [...daftar, index])
      if (percobaanBaru >= MAKS_PERCOBAAN) {
        setSkor(0)
        setSelesai(true)
      }
    }
  }

  const lanjutkan = () => {
    if (selesaiRef.current) return
    selesaiRef.current = true
    onStageComplete(skor)
  }

  return (
    <div className="aia-stack">
      <div className="aia-card mg2-kartu">
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <span className="aia-kicker mg2-kicker">Misi Tambahan · Eco-Communication · Tahap {stageIndex + 1} dari 3</span>
          <TombolBisukan />
        </div>
        <h3 className="aia-section-title mg2-judul" style={{ marginTop: 4 }}>
          {tahap.judul}
        </h3>
        <p className="aia-muted" style={{ marginBottom: 0 }}>
          {tahap.instruksi}
        </p>
        {!selesai && (
          <p className="aia-muted" style={{ margin: '8px 0 0' }}>
            Kesempatan tersisa: {MAKS_PERCOBAAN - percobaan}
          </p>
        )}
      </div>

      <div className="aia-dialog" aria-label="Brief konten">
        <strong>
          <Megaphone aria-hidden="true" style={{ width: 18, height: 18, verticalAlign: -3 }} /> Brief konten
        </strong>
        <p>{tahap.brief}</p>
      </div>

      <AdeganEcoCommunication />
      <div style={{ display: 'grid', gap: 8 }}>
        {tahap.pilihan.map((opsi, i) => {
          const isJawaban = i === jawabanBenar
          const isSalah = salahPilihan.includes(i)
          let kelasUmpan: string | undefined
          let border: string | undefined
          if (selesai && isJawaban) {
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
              disabled={selesai || isSalah}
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
              {selesai && isJawaban && <Check aria-hidden="true" />}
              {isSalah && <X aria-hidden="true" />}
            </button>
          )
        })}
      </div>

      {dipilih !== null && opsiDipilih && !berhasil && !selesai && (
        <div role="status" className="aia-umpan-salah" style={{ padding: 12, borderRadius: 12 }}>
          <strong>Belum tepat.</strong> {opsiDipilih.alasan} Coba sekali lagi — masih ada{' '}
          {MAKS_PERCOBAAN - percobaan} kesempatan.
        </div>
      )}

      {selesai && berhasil && opsiBenar && (
        <div role="status" className="aia-umpan-benar" style={{ padding: 12, borderRadius: 12 }}>
          <strong>Benar!</strong> {opsiBenar.alasan}
        </div>
      )}

      {selesai && !berhasil && opsiBenar && (
        <div role="status" className="aia-umpan-salah" style={{ padding: 12, borderRadius: 12 }}>
          <strong>Belum berhasil.</strong> {opsiDipilih?.alasan ?? ''} Pilihan yang tepat:{' '}
          <strong>{opsiBenar.teks}</strong> — {opsiBenar.alasan}
        </div>
      )}

      {selesai && (
        <div className="aia-card mg2-kartu" style={{ textAlign: 'center' }}>
          <p className="aia-muted" style={{ marginTop: 0 }}>
            Skor tahap ini: <strong>{skor}</strong>
          </p>
          <div className="aia-actions" style={{ justifyContent: 'center' }}>
            <button type="button" className="aia-btn aia-btn-primary mg2-btn-utama" onClick={lanjutkan}>
              <Check aria-hidden="true" /> {stageIndex === 2 ? 'Ke Pos Hijau' : 'Level Selanjutnya'} · +{skor} Koin Hijau
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
