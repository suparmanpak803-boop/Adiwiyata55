'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Backpack,
  Check,
  Coins,
  CupSoda,
  Cylinder,
  Flame,
  GlassWater,
  Hand,
  HelpCircle,
  Package,
  RotateCcw,
  Sandwich,
  ShoppingBag,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { TEBAK_DULU } from '@/lib/apa-itu-adiwiyata/content/fakta'
import { INTERAKSI_MISI } from '@/lib/apa-itu-adiwiyata/content/interaksi'
import { benar, getar, koin, lepas, salah, setSuaraMuted } from '../suara'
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
import type { MiniGameSlotProps } from '../misi-shell'
import { DragDrop, EfekBenar, EfekSalah, TanganPenunjuk, TangkapJatuh, ThrowAim } from '../interaksi'
import { GambarBenda } from '../misi-baru/gambar-sampah'
import type { ObjekJatuh } from '../interaksi'

type Zona = 'tas' | 'tinggalkan'
type Fase = 'tebak' | 'main' | 'selesai' | 'gagal'

interface BarangTas {
  id: string
  nama: string
  benar: boolean
  ikon: LucideIcon
  penjelasan: string
}

const BARANG: BarangTas[] = [
  {
    id: 'tumbler',
    nama: 'Tumbler',
    benar: true,
    ikon: CupSoda,
    penjelasan: 'Tumbler bisa dipakai ratusan kali. Isi ulang di sekolah, hemat dan tidak jadi sampah.',
  },
  {
    id: 'lunch-box',
    nama: 'Lunch box',
    benar: true,
    ikon: Sandwich,
    penjelasan: 'Bekal dari rumah dalam lunch box tidak butuh bungkus plastik sekali pakai.',
  },
  {
    id: 'tas-kain',
    nama: 'Tas kain',
    benar: true,
    ikon: ShoppingBag,
    penjelasan: 'Tas kain kuat dan bisa dipakai berkali-kali, gantinya kantong plastik.',
  },
  {
    id: 'botol-sekali-pakai',
    nama: 'Botol plastik sekali pakai',
    benar: false,
    ikon: GlassWater,
    penjelasan: 'Botol sekali pakai jadi sampah setelah sekali minum. Lebih baik bawa tumbler.',
  },
  {
    id: 'styrofoam',
    nama: 'Kotak styrofoam',
    benar: false,
    ikon: Package,
    penjelasan: 'Styrofoam sulit diurai dan tidak bisa didaur ulang. Tinggalkan di rumah saja.',
  },
  {
    id: 'sedotan',
    nama: 'Sedotan plastik',
    benar: false,
    ikon: Cylinder,
    penjelasan: 'Sedotan terlalu kecil untuk didaur ulang. Minum langsung dari gelas atau tumbler saja.',
  },
]

// Tahap 3 memakai lempar (bidik + tarik) sehingga waktunya lebih longgar.
const DURASI_MS = [12000, 9000, 10000]
const MAKS_SALAH = 5
const JUMLAH_BARANG = 10

// Jeda kemunculan barang di TangkapJatuh (ms): tahap 2 lebih cepat.
const INTERVAL_TANGKAP_MS = [1400, 900]
// TangkapJatuh hanya melaporkan skor akhir (0-100), bukan tiap tangkapan.
// Aturan lama "5 salah = gagal" dipetakan ke skor akhir: skor < 45 berarti
// setara dengan 5 kesalahan bersih atau lebih (barang guna ulang terlewat +
// barang sekali pakai tertangkap), sehingga meter sampah dianggap penuh.
const SKOR_MINIMAL_LOLOS = 45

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

/** Petunjuk Magi di data diawali "Magi: \"...\""; tampilkan kalimatnya saja. */
function bersihPetunjuk(teks: string): string {
  return teks.replace(/^Magi:\s*"/, '').replace(/"$/, '').trim()
}

/** Adegan pagi di rumah: latar arena penuh (langit, rumah, pohon, pagar,
 *  jalan setapak, rumput) atau spanduk ringkas untuk tahap bukan tangkap. */
function AdeganPagi({ penuh = false }: { penuh?: boolean }) {
  const isi = (
    <>
      <defs>
        <linearGradient id="mg1-langit-tas" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fd0ec" />
          <stop offset="1" stopColor="#eef7e6" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="360" height="340" fill="url(#mg1-langit-tas)" />
      <circle cx="316" cy="44" r="26" fill="#f2b705" />
      <circle cx="316" cy="44" r="38" fill="#f2b705" opacity=".25" />
      <g fill="#ffffff" opacity=".94">
        <ellipse cx="66" cy="42" rx="38" ry="13" />
        <ellipse cx="92" cy="32" rx="24" ry="10" />
        <ellipse cx="196" cy="28" rx="30" ry="10" />
        <ellipse cx="252" cy="58" rx="26" ry="9" />
      </g>
      <path d="M0 236 Q90 196 190 228 T360 220 L360 340 L0 340 Z" fill="#9ccc8a" />
      <path d="M0 282 Q120 252 240 278 T360 272 L360 340 L0 340 Z" fill="#6db35f" />
      <g>
        <rect x="26" y="168" width="104" height="76" fill="#fffdf6" stroke="#26301f" strokeWidth="3" />
        <polygon points="14,172 78,124 142,172" fill="#c96f3b" stroke="#26301f" strokeWidth="3" strokeLinejoin="round" />
        <rect x="64" y="198" width="28" height="46" fill="#2e7fa8" stroke="#26301f" strokeWidth="3" />
        <circle cx="86" cy="222" r="3.5" fill="#f2b705" />
        <rect x="36" y="186" width="20" height="20" fill="#b7e2ee" stroke="#26301f" strokeWidth="3" />
        <path d="M46 186 L46 206 M36 196 L56 196" stroke="#26301f" strokeWidth="2" />
        <rect x="102" y="186" width="20" height="20" fill="#b7e2ee" stroke="#26301f" strokeWidth="3" />
      </g>
      <g>
        <rect x="300" y="196" width="10" height="52" fill="#7a5a3a" />
        <circle cx="305" cy="168" r="38" fill="#4d8a4f" />
        <circle cx="332" cy="188" r="24" fill="#5d9b52" />
        <circle cx="278" cy="190" r="22" fill="#7fb069" />
        <circle cx="296" cy="156" r="5" fill="#e76f51" />
        <circle cx="318" cy="178" r="5" fill="#e76f51" />
      </g>
      <g stroke="#8a5a2b" strokeWidth="5" strokeLinecap="round">
        <path d="M150 252 L286 252" />
        <path d="M150 268 L286 268" />
      </g>
      <g fill="#a96f35">
        {[158, 186, 214, 242, 270].map((x) => (
          <rect key={x} x={x} y="240" width="9" height="42" rx="4" />
        ))}
      </g>
      <path d="M120 340 L168 262 L206 262 L238 340 Z" fill="#e8d9b8" opacity=".9" />
      <g fill="#4d8a4f">
        {[30, 70, 250, 320, 180].map((x, i) => (
          <path key={x} d={`M${x} 322 q4 -18 10 -22 q2 12 -2 22 q8 -14 14 -16 q0 12 -6 16 Z`} opacity={0.75 + i * 0.05} />
        ))}
      </g>
      <g>
        <circle cx="52" cy="300" r="5" fill="#e76f51" />
        <circle cx="282" cy="306" r="5" fill="#f2b705" />
        <circle cx="330" cy="292" r="5" fill="#e76f51" />
      </g>
    </>
  )
  if (penuh) {
    return (
      <svg viewBox="0 0 360 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {isi}
        <rect x="118" y="10" width="124" height="24" rx="12" fill="rgba(255,253,246,.94)" />
        <text x="180" y="27" fontFamily="Nunito, sans-serif" fontSize="13" fontWeight="800" fill="#1d2b1d" textAnchor="middle">Pagi di rumah</text>
      </svg>
    )
  }
  return (
    <div className="mg1-scene" aria-hidden="true">
      <svg viewBox="0 0 360 150" preserveAspectRatio="xMidYMid slice">
        {isi}
        <rect x="118" y="112" width="124" height="24" rx="12" fill="#ffffff" />
        <text x="180" y="129" fontFamily="Nunito, sans-serif" fontSize="13" fontWeight="800" fill="#1d2b1d" textAnchor="middle">Pagi di rumah</text>
      </svg>
    </div>
  )
}

/**
 * Mini-game Misi 1 — Tas Pagi (Kader Budaya Lingkungan), versi gestur.
 * Tahap 1-2: tangkap barang yang jatuh (TangkapJatuh) — tangkap yang bisa
 * dipakai ulang, biarkan barang sekali pakai jatuh; tahap 2 lebih cepat.
 * Tahap 3: bidik zona lalu lempar (ThrowAim).
 * Tahap 1 dibuka "Tebak dulu": seret kartu jawaban ke pilihan yang benar.
 * Bila modeSatuKetukan = true, tampilkan versi tombol lama (ketuk barang,
 * lalu ketuk zona) sebagai alternatif aksesibilitas — termasuk seret
 * DragDrop tahap 1-2 versi lama.
 * Benar +10 (combo >= 3 jadi +15), salah menaikkan meter "sampah hari ini"
 * — aturan ini berlaku penuh di versi tombol; di versi tangkap, skor akhir
 * 0-100 dihitung pustaka TangkapJatuh (% benar tertangkap, -5 per tangkapan
 * salah) dan skor < 45 berarti tahap gagal (meter sampah penuh).
 * Mode mudah (setelah 2 gagal): barang jatuh lebih pelan + keranjang lebih
 * lebar + petunjuk barang mana yang ditangkap. Skor akhir dibatasi 0-100.
 */
export function TasPagi({
  stageIndex,
  onStageComplete,
  modeSatuKetukan = false,
  terjeda = false,
}: MiniGameSlotProps & { modeSatuKetukan?: boolean }) {
  const tahap = Math.min(stageIndex, 2)
  const spec = INTERAKSI_MISI['gerbang'][tahap]
  const petunjuk = bersihPetunjuk(spec.petunjukMagi)
  // Mode gestur baru hanya untuk tahap 1-2; tahap 3 tetap ThrowAim dan
  // modeSatuKetukan memakai versi tombol lama untuk semua tahap.
  const gestur = !modeSatuKetukan && tahap < 2

  const [fase, setFase] = useState<Fase>(stageIndex === 0 ? 'tebak' : 'main')
  const [soalIdx] = useState(() => Math.floor(Math.random() * TEBAK_DULU.length))
  const [pilihan, setPilihan] = useState<number | null>(null)
  const [ronde, setRonde] = useState(0)
  const [idx, setIdx] = useState(0)
  const [skor, setSkor] = useState(0)
  const [combo, setCombo] = useState(0)
  const [comboTerbaik, setComboTerbaik] = useState(0)
  const [benarHitung, setBenarHitung] = useState(0)
  const [salahHitung, setSalahHitung] = useState(0)
  const [gagalHitung, setGagalHitung] = useState(0)
  const [modeMudah, setModeMudah] = useState(false)
  const [dipilih, setDipilih] = useState(false)
  const [resolving, setResolving] = useState(false)
  const [umpan, setUmpan] = useState<{ jenis: 'benar' | 'salah'; teks: string; poin?: number } | null>(null)
  const [timerKey, setTimerKey] = useState(0)
  const [aim, setAim] = useState<Zona | null>(null)
  // True saat pemain sedang menyeret barang (dari ThrowAim) — dipakai
  // panduan langkah supaya mengikuti aksi pemain secara langsung.
  const [sedangTarik, setSedangTarik] = useState(false)

  const selesaiRef = useRef(false)
  const lanjutRef = useRef(false)
  const dijawabRef = useRef(-1)
  const advanceTimer = useRef<number | null>(null)
  const hasilRef = useRef<{ salahBaru: number; benarPilihan: boolean } | null>(null)
  // Jeda: bekukan jam. Tiap setTimeout dicatat deadline-nya (Date.now() +
  // durasi); saat terjeda, timeout dibersihkan dan sisa waktunya disimpan,
  // lalu dijadwalkan ulang dengan sisa itu saat lanjut — jam tidak maju
  // selama jeda. File ini tidak punya setInterval/rAF sendiri.
  const terjedaRef = useRef(terjeda)
  const advanceDeadlineRef = useRef<number | null>(null)
  const advanceSisaRef = useRef<number | null>(null)
  const itemTimerRef = useRef<number | null>(null)
  const itemDeadlineRef = useRef<number | null>(null)
  const itemSisaRef = useRef<number | null>(null)

  const deck = useMemo(
    () =>
      acak([...BARANG, ...BARANG])
        .slice(0, JUMLAH_BARANG)
        .map((barang, i) => ({ barang, kunci: `${barang.id}-${i}` })),
    [ronde],
  )
  const saatIni = deck[idx] ?? null
  const durasi = DURASI_MS[tahap] + (modeMudah ? 6000 : 0)
  const soal = TEBAK_DULU[soalIdx]

  // Deck yang sama, dipetakan ke objek jatuh TangkapJatuh.
  const deckTangkap: ObjekJatuh[] = useMemo(
    () =>
      deck.map(({ barang, kunci }) => ({
        id: kunci,
        label: barang.nama,
        benar: barang.benar,
        ikon: <GambarBenda id={barang.nama} />,
      })),
    [deck],
  )

  // Bersihkan timer saat komponen dilepas.
  useEffect(
    () => () => {
      if (advanceTimer.current) window.clearTimeout(advanceTimer.current)
    },
    [],
  )

  // Lanjut ke barang berikutnya (dipakai timer umpan balik + tombol "Lanjut").
  const lanjutkan = () => {
    if (lanjutRef.current) return
    lanjutRef.current = true
    if (advanceTimer.current) window.clearTimeout(advanceTimer.current)
    advanceTimer.current = null
    advanceDeadlineRef.current = null
    advanceSisaRef.current = null
    const hasil = hasilRef.current
    setUmpan(null)
    setDipilih(false)
    setAim(null)
    if (hasil && !hasil.benarPilihan && hasil.salahBaru >= MAKS_SALAH) {
      setGagalHitung((g) => g + 1)
      setResolving(false)
      setFase('gagal')
      return
    }
    if (idx + 1 >= deck.length) {
      setResolving(false)
      setFase('selesai')
      koin()
      return
    }
    dijawabRef.current = -1
    setIdx((i) => i + 1)
    setTimerKey((k) => k + 1)
    setResolving(false)
  }

  /** Jadwalkan lanjutkan setelah ms, sambil mencatat deadline untuk jeda. */
  const jadwalkanLanjut = (ms: number) => {
    if (advanceTimer.current) window.clearTimeout(advanceTimer.current)
    advanceDeadlineRef.current = Date.now() + ms
    advanceSisaRef.current = null
    advanceTimer.current = window.setTimeout(() => {
      advanceTimer.current = null
      advanceDeadlineRef.current = null
      lanjutkan()
    }, ms)
  }

  /** Penilaian benar — tanpa SFX (komponen gestur sudah memutarnya sendiri). */
  const resolveBenar = () => {
    if (dijawabRef.current === idx) return
    dijawabRef.current = idx
    const barang = saatIni?.barang
    if (!barang) return
    const comboBaru = combo + 1
    const poin = comboBaru >= 3 ? 15 : 10
    setCombo(comboBaru)
    setComboTerbaik((t) => Math.max(t, comboBaru))
    setSkor((s) => s + poin)
    setBenarHitung((b) => b + 1)
    setResolving(true)
    lanjutRef.current = false
    hasilRef.current = { salahBaru: salahHitung, benarPilihan: true }
    setUmpan({ jenis: 'benar', teks: barang.penjelasan, poin })
    jadwalkanLanjut(1600)
  }

  /** Penilaian salah — tanpa SFX (pemanggil yang memutarnya). */
  const resolveSalah = (teks: string) => {
    if (dijawabRef.current === idx) return
    dijawabRef.current = idx
    const salahBaru = salahHitung + 1
    setSalahHitung(salahBaru)
    setCombo(0)
    setResolving(true)
    lanjutRef.current = false
    hasilRef.current = { salahBaru, benarPilihan: false }
    setUmpan({ jenis: 'salah', teks })
    jadwalkanLanjut(3200)
  }

  /** Hasil lari TangkapJatuh (tahap 1-2 gestur): skor akhir 0-100 dari pustaka. */
  const tangkapSelesai = (skorAkhir: number) => {
    setSkor(skorAkhir)
    if (skorAkhir < SKOR_MINIMAL_LOLOS) {
      setGagalHitung((g) => g + 1)
      setFase('gagal')
      return
    }
    setFase('selesai')
  }

  /** Versi tombol (mode satu-ketukan): ketuk zona setelah memilih barang. */
  const resolveDrop = (zona: Zona) => {
    const barang = saatIni?.barang
    if (!barang || resolving || fase !== 'main') return
    const benarPilihan = (zona === 'tas') === barang.benar
    if (benarPilihan) {
      benar(combo + 1)
      resolveBenar()
    } else {
      salah()
      getar([40, 40, 40])
      resolveSalah(barang.penjelasan)
    }
  }

  /** Hasil lemparan tahap 3: butuh bidikan benar + kekuatan cukup. */
  const lemparHasil = (kekuatan: number) => {
    const barang = saatIni?.barang
    if (!barang || resolving || fase !== 'main') return
    const zonaBenar: Zona = barang.benar ? 'tas' : 'tinggalkan'
    if (kekuatan < 0.5) {
      salah()
      getar([40, 40, 40])
      resolveSalah('Lemparan tidak sampai! Barang jatuh ke lantai. Tarik lebih panjang.')
      return
    }
    if (aim === zonaBenar) {
      benar(combo + 1)
      resolveBenar()
    } else {
      salah()
      getar([40, 40, 40])
      resolveSalah(barang.penjelasan)
    }
  }

  /** Batas waktu tiap barang habis = dianggap salah (meter naik). */
  const waktuHabis = () => {
    itemTimerRef.current = null
    itemDeadlineRef.current = null
    const barang = saatIni?.barang
    if (!barang) return
    salah()
    getar([40, 40, 40])
    resolveSalah(
      `Waktu habis! ${barang.nama} seharusnya masuk ${barang.benar ? 'Tas' : 'Tinggalkan'}. ${barang.penjelasan}`,
    )
  }

  // Batas waktu tiap barang.
  // Tidak berlaku di tahap 1-2 gestur — TangkapJatuh mengatur waktunya sendiri.
  useEffect(() => {
    if (gestur) return
    if (fase !== 'main' || resolving || !saatIni) return
    itemDeadlineRef.current = Date.now() + durasi
    itemSisaRef.current = null
    const id = window.setTimeout(waktuHabis, durasi)
    itemTimerRef.current = id
    return () => {
      window.clearTimeout(id)
      if (itemTimerRef.current === id) itemTimerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, resolving, idx, timerKey, durasi, gestur])

  // Bekukan jam saat terjeda: bersihkan timeout yang sedang berjalan dan
  // simpan sisa waktunya; saat lanjut, jadwalkan ulang dengan sisa itu.
  // Jam internal TangkapJatuh/ThrowAim/DragDrop dibekukan lewat prop terjeda
  // yang diteruskan ke mereka.
  useEffect(() => {
    terjedaRef.current = terjeda
    if (terjeda) {
      if (advanceTimer.current !== null && advanceDeadlineRef.current !== null) {
        window.clearTimeout(advanceTimer.current)
        advanceTimer.current = null
        advanceSisaRef.current = Math.max(0, advanceDeadlineRef.current - Date.now())
      }
      if (itemTimerRef.current !== null && itemDeadlineRef.current !== null) {
        window.clearTimeout(itemTimerRef.current)
        itemTimerRef.current = null
        itemSisaRef.current = Math.max(0, itemDeadlineRef.current - Date.now())
      }
      return
    }
    if (advanceSisaRef.current !== null && advanceTimer.current === null) {
      const sisa = advanceSisaRef.current
      advanceSisaRef.current = null
      advanceDeadlineRef.current = Date.now() + sisa
      advanceTimer.current = window.setTimeout(() => {
        advanceTimer.current = null
        advanceDeadlineRef.current = null
        lanjutkan()
      }, sisa)
    }
    if (itemSisaRef.current !== null && itemTimerRef.current === null) {
      const sisa = itemSisaRef.current
      itemSisaRef.current = null
      itemDeadlineRef.current = Date.now() + sisa
      itemTimerRef.current = window.setTimeout(waktuHabis, sisa)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terjeda])

  const cobaLagi = (mudah: boolean) => {
    if (mudah) setModeMudah(true)
    setRonde((r) => r + 1)
    setIdx(0)
    setSkor(0)
    setCombo(0)
    setComboTerbaik(0)
    setBenarHitung(0)
    setSalahHitung(0)
    setDipilih(false)
    setUmpan(null)
    setResolving(false)
    setAim(null)
    dijawabRef.current = -1
    lanjutRef.current = false
    hasilRef.current = null
    advanceSisaRef.current = null
    itemSisaRef.current = null
    setTimerKey((k) => k + 1)
    setFase('main')
  }

  // B-9: skor persen 0–100. Mode gestur (TangkapJatuh) sudah persen;
  // mode tombol/lempar memberi +10 per jawaban benar (+5 bonus combo),
  // jadi dinormalkan lewat jumlah jawaban benar (maks 10 barang).
  const skorPersen = gestur
    ? Math.min(100, skor)
    : Math.min(100, Math.round((benarHitung / JUMLAH_BARANG) * 100))

  const selesaikan = () => {
    if (selesaiRef.current) return
    selesaiRef.current = true
    koin()
    onStageComplete(skorPersen)
  }

  const jawabTebak = (i: number, mainkanSuara = true) => {
    if (pilihan !== null) return
    setPilihan(i)
    if (!mainkanSuara) return
    if (i === soal.jawabanIndex) benar(0)
    else salah()
  }

  const IkonBarang = saatIni?.barang.ikon ?? Package

  return (
    <div className="aia-stack">
      <div className="aia-progress-row">
        <span className="aia-kicker mg1-kicker" style={{ marginBottom: 0 }}>
          Tas Pagi
        </span>
        <TombolBisukan />
      </div>
      <style>{`
        @keyframes aia-tp-goyang { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
        @keyframes aia-tp-muncul { from { opacity: 0; transform: translateY(6px) scale(.96); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes aia-tp-timer { from { width: 100%; } to { width: 0%; } }
        .aia-tp-goyang { animation: aia-tp-goyang .4s ease; }
        .aia-tp-muncul { animation: aia-tp-muncul .25s ease; }
        .aia-tp-timer-fill { display: block; height: 100%; border-radius: inherit; background: var(--green); animation-name: aia-tp-timer; animation-timing-function: linear; animation-fill-mode: forwards; }
        @media (prefers-reduced-motion: reduce) {
          .aia-tp-goyang, .aia-tp-muncul { animation: none !important; }
          .aia-tp-timer-fill { animation: none !important; }
        }
      `}</style>

      {fase === 'tebak' && !modeSatuKetukan && (
        <section className="aia-card mg1-stage" aria-labelledby="aia-tp-tebak-title">
          <span className="aia-kicker mg1-kicker">Tebak dulu</span>
          <h3 id="aia-tp-tebak-title" className="aia-section-title" style={{ marginTop: 4 }}>
            {soal.pertanyaan}
          </h3>
          <p className="aia-muted">Seret kartu jawaban ke pilihanmu.</p>
          {spec.tutorial && (
            <div style={{ textAlign: 'center', marginBottom: 8 }}>
              <TanganPenunjuk label="Seret ke jawabanmu" />
            </div>
          )}
          <DragDrop
            key={`tebak-${soalIdx}`}
            benda={{
              id: 'kartu-jawaban',
              label: 'Kartu jawaban',
              konten: <HelpCircle aria-hidden="true" style={{ width: 44, height: 44, color: 'var(--green)' }} />,
            }}
            target={{ id: `opsi-${soal.jawabanIndex}`, label: soal.pilihan[soal.jawabanIndex] }}
            targetLain={soal.pilihan
              .map((teks, i) => ({ id: `opsi-${i}`, label: teks }))
              .filter((_, i) => i !== soal.jawabanIndex)}
            disabled={pilihan !== null}
            terjeda={terjeda}
            onBenar={() => jawabTebak(soal.jawabanIndex, false)}
            onSalah={(_bendaId, targetId) => {
              const i = targetId ? Number(targetId.replace('opsi-', '')) : -1
              if (i >= 0) jawabTebak(i, false)
            }}
          />
          {pilihan !== null && (
            <div className="aia-dialog" style={{ marginTop: 12 }}>
              <strong>{pilihan === soal.jawabanIndex ? 'Tepat!' : 'Belum tepat, tidak apa-apa.'}</strong>
              <p>{soal.fakta}</p>
              <div className="aia-actions">
                <button
                  type="button"
                  className="aia-btn aia-btn-block mg1-btn-utama"
                  onClick={() => setFase('main')}
                >
                  Mulai bermain
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {fase === 'tebak' && modeSatuKetukan && (
        <section className="aia-card mg1-stage" aria-labelledby="aia-tp-tebak-title">
          <span className="aia-kicker mg1-kicker">Tebak dulu</span>
          <h3 id="aia-tp-tebak-title" className="aia-section-title" style={{ marginTop: 4 }}>
            {soal.pertanyaan}
          </h3>
          <div className="aia-stack">
            {soal.pilihan.map((teks, i) => {
              const terpilih = pilihan === i
              const benarSoal = i === soal.jawabanIndex
              return (
                <button
                  key={teks}
                  type="button"
                  className="aia-btn aia-btn-block mg1-pil"
                  disabled={pilihan !== null}
                  onClick={() => jawabTebak(i)}
                  style={
                    pilihan !== null
                      ? benarSoal
                        ? { borderColor: '#2f7d4f', background: '#2f7d4f', color: '#fff' }
                        : terpilih
                          ? { borderColor: '#b83232', background: '#b83232', color: '#fff' }
                          : undefined
                      : undefined
                  }
                >
                  {pilihan !== null && benarSoal ? <Check aria-hidden="true" /> : null}
                  {pilihan !== null && terpilih && !benarSoal ? <X aria-hidden="true" /> : null}
                  {teks}
                </button>
              )
            })}
          </div>
          {pilihan !== null && (
            <div className="aia-dialog" style={{ marginTop: 12 }}>
              <strong>{pilihan === soal.jawabanIndex ? 'Tepat!' : 'Belum tepat, tidak apa-apa.'}</strong>
              <p>{soal.fakta}</p>
              <div className="aia-actions">
                <button
                  type="button"
                  className="aia-btn aia-btn-block mg1-btn-utama"
                  onClick={() => setFase('main')}
                >
                  Mulai bermain
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {fase === 'main' && gestur && (
        <>
          {spec.tutorial && (
            <div style={{ textAlign: 'center', marginBottom: 8 }}>
              <TanganPenunjuk label="Gerakkan keranjang, tangkap yang bisa dipakai ulang!" />
            </div>
          )}
          <TangkapJatuh
            latar={<AdeganPagi penuh />}
            key={`tangkap-${ronde}`}
            objek={deckTangkap}
            intervalMs={INTERVAL_TANGKAP_MS[tahap] + (modeMudah ? 600 : 0)}
            // Di TangkapJatuh, prop ini berarti jatuh lebih pelan + keranjang
            // lebih lebar — dipakai sebagai mode mudah, bukan mode satu-ketukan.
            modeSatuKetukan={modeMudah}
            terjeda={terjeda}
            onSelesai={tangkapSelesai}
          />
          {modeMudah && (
            <p className="aia-muted mg1-hint" style={{ textAlign: 'center', margin: 0 }}>
              Petunjuk: tangkap tumbler, lunch box, dan tas kain. Biarkan botol sekali pakai, styrofoam, dan sedotan
              jatuh.
            </p>
          )}
        </>
      )}

      {fase === 'main' && saatIni && !gestur && (
        <>
          <AdeganPagi />
          <div className="aia-stats" aria-label="Skor tahap ini">
            <span className="aia-stat">
              <Coins aria-hidden="true" /> Skor {skorPersen}
            </span>
            {combo >= 2 && (
              <span className="aia-stat">
                <Flame aria-hidden="true" /> Combo x{combo}
                {combo >= 3 ? ' · +5 bonus' : ''}
              </span>
            )}
            <span className="aia-stat">
              Barang {Math.min(idx + 1, JUMLAH_BARANG)}/{JUMLAH_BARANG}
            </span>
          </div>

          <div aria-label={`Meter sampah hari ini: ${salahHitung} dari ${MAKS_SALAH}`}>
            <div className="aia-progress-row">
              <span>Sampah hari ini</span>
              <span aria-hidden="true">
                {Array.from({ length: MAKS_SALAH }, (_, i) => (
                  <span
                    key={i}
                    style={{
                      display: 'inline-block',
                      width: 12,
                      height: 12,
                      marginLeft: 4,
                      borderRadius: '50%',
                      background: i < salahHitung ? 'var(--aia-merah)' : 'var(--muted)',
                    }}
                  />
                ))}
              </span>
            </div>
            <div className="aia-progress" style={{ marginTop: 6 }}>
              <span style={{ width: `${(salahHitung / MAKS_SALAH) * 100}%`, background: 'var(--aia-merah)' }} />
            </div>
          </div>

          <div
            className="aia-progress"
            role="progressbar"
            aria-label={`Batas waktu barang ini: ${durasi / 1000} detik`}
          >
            <span
              key={timerKey}
              className="aia-tp-timer-fill"
              style={{
                animationDuration: `${durasi}ms`,
                animationPlayState: resolving || terjeda ? 'paused' : 'running',
              }}
            />
          </div>

          <div style={{ position: 'relative' }}>
            <EfekBenar
              tampil={umpan?.jenis === 'benar'}
              label={umpan?.poin ? `+${umpan.poin} poin` : 'Benar!'}
            />
            {spec.tutorial && (
              <div style={{ textAlign: 'center', marginBottom: 8 }}>
                <TanganPenunjuk label={tahap === 2 ? 'Bidik dulu, lalu lempar!' : 'Seret barang ke Tas atau Tinggalkan'} />
              </div>
            )}

            {!modeSatuKetukan && tahap === 2 && (
              <>
                {/* Panduan 3 langkah (remake Des 2026): alur main yang tadinya
                    tersebar di kalimat-kalimat kecil kini terlihat sekaligus
                    dan mengikuti aksi pemain — langkah aktif menyala. */}
                <ol className="tp-langkah" aria-label="Cara main: tiga langkah">
                  <li className={aim === null ? 'tp-langkah-aktif' : 'tp-langkah-selesai'}>
                    <span className="tp-langkah-nomor" aria-hidden="true">
                      {aim === null ? '1' : <Check style={{ width: 14, height: 14 }} />}
                    </span>
                    <span className="tp-langkah-teks">
                      <strong>Pilih zona</strong>
                      <small>Ketuk Tas / Tinggalkan</small>
                    </span>
                  </li>
                  <li
                    className={
                      aim !== null && !sedangTarik
                        ? 'tp-langkah-aktif'
                        : sedangTarik
                          ? 'tp-langkah-selesai'
                          : ''
                    }
                  >
                    <span className="tp-langkah-nomor" aria-hidden="true">
                      {sedangTarik ? <Check style={{ width: 14, height: 14 }} /> : '2'}
                    </span>
                    <span className="tp-langkah-teks">
                      <strong>Seret barangnya</strong>
                      <small>Tahan lalu tarik ke belakang</small>
                    </span>
                  </li>
                  <li className={sedangTarik ? 'tp-langkah-aktif' : ''}>
                    <span className="tp-langkah-nomor" aria-hidden="true">3</span>
                    <span className="tp-langkah-teks">
                      <strong>Lepas untuk melempar</strong>
                      <small>Makin jauh, makin kuat</small>
                    </span>
                  </li>
                </ol>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {(['tas', 'tinggalkan'] as Zona[]).map((zona) => (
                    <button
                      key={zona}
                      type="button"
                      className={`aia-btn aia-btn-block mg1-zona${aim === null ? ' mg1-zona-tunggu' : ''}`}
                      disabled={resolving}
                      aria-pressed={aim === zona}
                      onClick={() => setAim(zona)}
                      style={{
                        flexDirection: 'column',
                        gap: 4,
                        minHeight: 64,
                        borderColor: aim === zona ? 'var(--green)' : undefined,
                        boxShadow: aim === zona ? '0 0 0 3px var(--green)' : undefined,
                        background: zona === 'tas' ? '#2f7d4f' : 'var(--muted)',
                        color: zona === 'tas' ? '#fff' : 'var(--foreground)',
                      }}
                    >
                      <GambarBenda id={zona === 'tas' ? 'ransel' : 'bak sampah'} kelas="gambar-benda-kecil" />
                      <strong>{zona === 'tas' ? 'Tas' : 'Tinggalkan'}</strong>
                      <small style={{ fontWeight: 400 }}>
                        {aim === zona ? 'Sudah dibidik — lempar sekarang!' : 'Ketuk untuk membidik'}
                      </small>
                    </button>
                  ))}
                </div>
                <ThrowAim
                  key={saatIni.kunci}
                  label={saatIni.barang.nama}
                  ikon={<GambarBenda id={saatIni.barang.nama} kelas="gambar-benda" />}
                  targetLabel={aim === 'tinggalkan' ? 'Tinggalkan' : 'Tas'}
                  disabled={aim === null || resolving}
                  petunjukPilih="Pilih dulu: Tas atau Tinggalkan di atas."
                  onTarikChange={setSedangTarik}
                  terjeda={terjeda}
                  onLempar={(kekuatan) => lemparHasil(kekuatan)}
                />
              </>
            )}

            {modeSatuKetukan && (
              <>
                <div style={{ textAlign: 'center' }}>
                  <button
                    type="button"
                    className={`aia-card mg1-kartu-barang aia-tp-muncul${umpan?.jenis === 'salah' ? ' aia-tp-goyang' : ''}`}
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: 20,
                      cursor: resolving ? 'default' : 'pointer',
                      outline: dipilih ? '3px solid var(--green)' : undefined,
                      outlineOffset: 2,
                      pointerEvents: resolving ? 'none' : undefined,
                    }}
                    aria-pressed={dipilih}
                    aria-label={`${saatIni.barang.nama}. Ketuk untuk memilih, lalu ketuk Tas atau Tinggalkan.`}
                    onClick={() => {
                      if (resolving) return
                      setDipilih((v) => !v)
                    }}
                  >
                    <GambarBenda id={saatIni.barang.nama} kelas="gambar-benda-besar" />
                    <strong style={{ display: 'block', marginTop: 8, fontSize: 18 }}>{saatIni.barang.nama}</strong>
                    <small className="aia-muted">
                      {dipilih ? 'Sudah dipilih — ketuk Tas atau Tinggalkan' : 'Ketuk untuk memilih'}
                    </small>
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <button
                    type="button"
                    className="aia-btn aia-btn-block mg1-zona"
                    disabled={resolving}
                    onClick={() => {
                      if (dipilih) {
                        lepas()
                        resolveDrop('tas')
                      }
                    }}
                    style={{
                      flexDirection: 'column',
                      gap: 4,
                      minHeight: 88,
                      borderColor: dipilih ? 'var(--green)' : undefined,
                      boxShadow: dipilih ? '0 0 0 2px var(--green)' : undefined,
                      background: '#2f7d4f',
                      color: '#fff',
                    }}
                  >
                    <GambarBenda id="ransel" kelas="gambar-benda-kecil" />
                    <strong>Tas</strong>
                    <small style={{ fontWeight: 400 }}>Bawa ke sekolah</small>
                  </button>
                  <button
                    type="button"
                    className="aia-btn aia-btn-block mg1-zona"
                    disabled={resolving}
                    onClick={() => {
                      if (dipilih) {
                        lepas()
                        resolveDrop('tinggalkan')
                      }
                    }}
                    style={{
                      flexDirection: 'column',
                      gap: 4,
                      minHeight: 88,
                      borderColor: dipilih ? 'var(--green)' : undefined,
                      boxShadow: dipilih ? '0 0 0 2px var(--green)' : undefined,
                      background: 'var(--muted)',
                      color: 'var(--foreground)',
                    }}
                  >
                    <GambarBenda id="bak sampah" kelas="gambar-benda-kecil" />
                    <strong>Tinggalkan</strong>
                    <small style={{ fontWeight: 400 }}>Sekali pakai</small>
                  </button>
                </div>
              </>
            )}

            {modeMudah && (
              <p className="aia-muted" style={{ marginTop: 8, textAlign: 'center' }}>
                Petunjuk: {saatIni.barang.benar ? 'Bawa ini, masukkan ke Tas.' : 'Sekali pakai, masukkan ke Tinggalkan.'}
              </p>
            )}

            {/* Petunjuk bawah lama: untuk tahap 2 mode seret sudah diganti
                panduan 3 langkah di atas + kotak petunjuk di ThrowAim,
                jadi kalimat kecil ini disembunyikan di tahap itu saja. */}
            {!(tahap === 2 && !modeSatuKetukan) && (
              <p className="aia-muted mg1-hint" style={{ textAlign: 'center', margin: 0 }}>
                <Hand aria-hidden="true" style={{ width: 14, height: 14, verticalAlign: -2 }} />{' '}
                {modeSatuKetukan
                  ? 'Ketuk barang untuk memilih, lalu ketuk zona.'
                  : 'Seret barang ke zona, atau ketuk barang lalu ketuk zona.'}
              </p>
            )}
          </div>

          {umpan?.jenis === 'salah' && <EfekSalah tampil petunjuk={petunjuk} />}
          {umpan && (
            <div
              className="aia-dialog"
              aria-live="polite"
              style={umpan.jenis === 'salah' ? { borderLeftColor: 'var(--aia-merah)' } : undefined}
            >
              <p>{umpan.teks}</p>
              <div className="aia-actions">
                <button type="button" className="aia-btn aia-btn-ghost mg1-btn-ghost" onClick={lanjutkan}>
                  Lanjut
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {fase === 'selesai' && (
        <section className="aia-card mg1-stage" style={{ textAlign: 'center' }} aria-labelledby="aia-tp-selesai-title">
          <Sparkles aria-hidden="true" style={{ width: 36, height: 36, color: 'var(--green)' }} />
          <h3 id="aia-tp-selesai-title" className="aia-section-title mg1-judul">
            Tahap selesai!
          </h3>
          <p className="aia-muted">
            {gestur ? (
              <>
                Skor tangkapanmu {skor} dari 100. {spec.hasilBenar}
              </>
            ) : (
              <>
                Kamu berhasil membawa {benarHitung} dari {JUMLAH_BARANG} barang dengan benar. Skor tahap ini{' '}
                {skorPersen} dari 100.
                {comboTerbaik >= 3 ? ` Combo terbaikmu x${comboTerbaik}. Hebat!` : ''}
              </>
            )}
          </p>
          <div className="aia-actions" style={{ justifyContent: 'center' }}>
            <button type="button" className="aia-btn mg1-btn-utama" onClick={selesaikan}>
              <Check aria-hidden="true" /> {stageIndex === 2 ? 'Ke Pos Hijau' : 'Level Selanjutnya'}
            </button>
          </div>
        </section>
      )}

      {fase === 'gagal' && (
        <section className="aia-card mg1-stage" style={{ textAlign: 'center' }} aria-labelledby="aia-tp-gagal-title">
          <X aria-hidden="true" style={{ width: 36, height: 36, color: 'var(--aia-merah)' }} />
          <h3 id="aia-tp-gagal-title" className="aia-section-title mg1-judul">
            Meter sampah penuh
          </h3>
          {gestur ? (
            <>
              <EfekSalah tampil petunjuk={petunjuk} />
              <p className="aia-muted" style={{ marginTop: 12 }}>
                Skor tangkapanmu {skor} — terlalu banyak barang guna ulang terlewat atau barang sekali pakai
                tertangkap. Tidak apa-apa, coba lagi dari awal tahap ini — barangnya diacak ulang.
              </p>
            </>
          ) : (
            <p className="aia-muted">
              Sampah hari ini sudah terlalu banyak. Tidak apa-apa, coba lagi dari awal tahap ini — barangnya diacak
              ulang.
            </p>
          )}
          <div className="aia-actions" style={{ justifyContent: 'center' }}>
            <button type="button" className="aia-btn mg1-btn-utama" onClick={() => cobaLagi(false)}>
              <RotateCcw aria-hidden="true" /> Coba lagi
            </button>
            {gagalHitung >= 2 && !modeMudah && (
              <button type="button" className="aia-btn aia-btn-ghost mg1-btn-ghost" onClick={() => cobaLagi(true)}>
                Mode mudah: lebih lambat + petunjuk
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
