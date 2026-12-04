'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Coins, Info, ListChecks, LogOut, Pause, Play, Target, Timer, Volume2, VolumeX, Wind } from 'lucide-react'
import { BINS, WASTE_ITEMS, type Bin } from '@/lib/waste-items'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { BATAS_KOIN_ARKADE_HARIAN, koinArkadeDiberikan, koinTrashketball, tanggalHariIni } from '@/lib/apa-itu-adiwiyata/arkade'
import { setSuaraMuted } from './apa-itu-adiwiyata/suara'

const W = 360, H = 480, LANTAI_Y = 440, BOLA_R = 9, G = 980
const JUMLAH_RONDE = 10
const WAKTU_PER_SOAL = 15
const JARAK = {
  dekat: { label: 'Dekat', poin: 10, x: 212 },
  sedang: { label: 'Sedang', poin: 20, x: 148 },
  jauh: { label: 'Jauh', poin: 30, x: 78 },
} as const
type Jarak = keyof typeof JARAK
const BIN_X = 290, BIN_ATAS = 336, BIN_LEBAR = 58, BIN_TINGGI = 104
// Angin per ronde (px/dtk^2; positif mendorong bola ke kanan, ke arah bak).
// Kecil saja: cukup terasa, tapi lintasan di titik-titik bidik sudah
// memperhitungkannya, jadi pemain bisa mengimbanginya.
const ANGIN_PER_RONDE: number[] = [-45, 30, 60, -60, 15, -30, 50, -15, 40, -50]

// Gelapkan warna hex untuk bibir bak (SVG mini + kanvas).
function gelapkan(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  const r = Math.max(0, Math.round(((n >> 16) & 255) * 0.72))
  const g = Math.max(0, Math.round(((n >> 8) & 255) * 0.72))
  const b = Math.max(0, Math.round((n & 255) * 0.72))
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
}

type Ronde = { name: string; bin: Bin; icon: string }

function acakRonde(): Ronde[] {
  const salin = [...WASTE_ITEMS]
  for (let i = salin.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[salin[i], salin[j]] = [salin[j], salin[i]]
  }
  return salin.slice(0, JUMLAH_RONDE).map((item) => ({ name: item.name, bin: item.bin, icon: item.icon }))
}

// Suara dibuat dengan Web Audio API (tanpa file audio), pola yang sama
// seperti Tangkap Sampah: nada pendek untuk benar/masuk, bunyi rendah
// untuk salah/meleset, dan jingle saat mulai/selesai.
function useGameSound(mutedGlobal: boolean) {
  const ctxRef = useRef<AudioContext | null>(null)
  const mutedRef = useRef(mutedGlobal)
  mutedRef.current = mutedGlobal

  const beep = useCallback((freq: number, dur = 0.12, type: OscillatorType = 'sine', delay = 0, volume = 0.15) => {
    if (mutedRef.current) return
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) return
      ctxRef.current ??= new AC()
      const ac = ctxRef.current
      if (ac.state === 'suspended') void ac.resume()
      const t0 = ac.currentTime + delay
      const osc = ac.createOscillator()
      const gain = ac.createGain()
      osc.type = type
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, t0)
      gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
      osc.connect(gain)
      gain.connect(ac.destination)
      osc.start(t0)
      osc.stop(t0 + dur + 0.05)
    } catch {
      // Suara tidak tersedia di perangkat ini; permainan tetap jalan.
    }
  }, [])

  const playBenar = useCallback(() => { beep(660, 0.1); beep(880, 0.14, 'sine', 0.08) }, [beep])
  const playSalah = useCallback(() => { beep(180, 0.22, 'sawtooth', 0, 0.1) }, [beep])
  const playMasuk = useCallback(() => { beep(523, 0.1); beep(659, 0.1, 'sine', 0.09); beep(784, 0.18, 'sine', 0.18) }, [beep])
  const playStart = useCallback(() => { beep(523, 0.1); beep(659, 0.1, 'sine', 0.09); beep(784, 0.16, 'sine', 0.18) }, [beep])
  const playEnd = useCallback(() => { beep(392, 0.14); beep(330, 0.14, 'sine', 0.12); beep(262, 0.24, 'sine', 0.24) }, [beep])
  return { playBenar, playSalah, playMasuk, playStart, playEnd }
}

/**
 * Trashketball — game arkade di dunia kampanye, dibuka lewat NPC Kak Bimo.
 * 10 ronde: jawab bak sampah yang benar (+10 poin), lalu lempar bola kertas
 * ke bak itu dari garis Dekat (+10), Sedang (+20), atau Jauh (+30).
 * Skor diubah jadi Koin Hijau oleh runner lewat onFinished, dan skor
 * terbaik tersimpan di save kampanye.
 */
/**
 * Daftar cara main — dipakai APA ADANYA di layar judul dan di overlay
 * bantuan panel kanan, supaya isinya selalu sama (satu sumber, bukan
 * dua salinan teks).
 */
function CaraMainTrashketball() {
  return (
    <>
      <div className="game-fakta tb-fakta">
        <div className="game-fakta-chip"><ListChecks aria-hidden="true" />10<span>ronde</span></div>
        <div className="game-fakta-chip"><Timer aria-hidden="true" />15 dtk<span>per soal</span></div>
        <div className="game-fakta-chip"><Coins aria-hidden="true" />maks +30<span>koin per main</span></div>
      </div>
      <ul className="game-aturan">
        <li><Info aria-hidden="true" /><span>Jawaban benar +10 poin dan membuka satu lemparan. Garis Dekat +10, Sedang +20, Jauh +30 kalau sampahnya masuk.</span></li>
        <li><Target aria-hidden="true" /><span>Seret sampahnya ke arah bak lalu lepas untuk menembak. Titik-titik menunjukkan arah lemparanmu.</span></li>
        <li><Wind aria-hidden="true" /><span>Angin bertiup di tiap ronde — perhatikan arah dan kekuatannya sebelum melempar.</span></li>
      </ul>
    </>
  )
}

export function Trashketball({ onExit, onFinished }: { onExit: () => void; onFinished: (score: number) => void }) {
  const { save, dispatch } = useCampaign()
  const canvas = useRef<HTMLCanvasElement>(null)
  const [stage, setStage] = useState<'judul' | 'main' | 'selesai'>('judul')
  const [fase, setFase] = useState<'soal' | 'lempar'>('soal')
  const [ronde, setRonde] = useState<Ronde[]>([])
  const [idx, setIdx] = useState(0)
  const [pilihan, setPilihan] = useState<number | null>(null)
  const [terjawab, setTerjawab] = useState(false)
  const [sisaWaktu, setSisaWaktu] = useState(WAKTU_PER_SOAL)
  const [jarak, setJarak] = useState<Jarak>('sedang')
  const [lempar, setLempar] = useState<'siap' | 'terbang' | 'masuk' | 'meleset'>('siap')
  const [skor, setSkor] = useState(0)
  const [benar, setBenar] = useState(0)
  const [masuk, setMasuk] = useState(0)
  const [jeda, setJeda] = useState(false)
  // Overlay bantuan panel kanan: hitung mundur dibekukan selama overlay
  // terbuka (penjaga `bantuan` di kedua effect timer di bawah); tombol
  // Lanjutkan hanya menutup overlay, game tidak pernah dijeda di sini.
  const [bantuan, setBantuan] = useState(false)
  const [skorAkhir, setSkorAkhir] = useState(0)
  const [terbaikLama, setTerbaikLama] = useState(0)
  // F13: koin yang benar-benar diberikan (dijepit batas harian) + yang
  // diminta — dijepret saat selesai dari save SEBELUM hadiah runner,
  // supaya angka di layar hasil sama dengan yang masuk ke saldo.
  const [koinHasil, setKoinHasil] = useState<{ diminta: number; diberikan: number } | null>(null)
  const selesaiRef = useRef(false)
  const onFinishedRef = useRef(onFinished)
  onFinishedRef.current = onFinished
  const saveRef = useRef(save)
  saveRef.current = save
  const skorRef = useRef(0)
  const benarRef = useRef(0)
  const masukRef = useRef(0)
  const sound = useGameSound(save.muted)

  const rondeAktif = ronde[idx]
  const binAktif = rondeAktif ? BINS.find((b) => b.id === rondeAktif.bin) : undefined
  const angin = ANGIN_PER_RONDE[idx % ANGIN_PER_RONDE.length]

  // Selesai lokal: dipanggil tepat satu kali per permainan.
  const finishLocal = useCallback((skorTotal: number) => {
    if (selesaiRef.current) return
    selesaiRef.current = true
    setTerbaikLama(saveRef.current.arkade?.trashketball ?? 0)
    const koinDiminta = koinTrashketball(skorTotal)
    setKoinHasil({
      diminta: koinDiminta,
      diberikan: koinArkadeDiberikan(
        koinDiminta,
        saveRef.current.arkadeTanggal ?? null,
        saveRef.current.arkadeKoinHariIni ?? 0,
        tanggalHariIni(),
      ),
    })
    setSkorAkhir(skorTotal)
    sound.playEnd()
    setStage('selesai')
    onFinishedRef.current(skorTotal)
  }, [sound.playEnd])

  const mulai = () => {
    sound.playStart()
    selesaiRef.current = false
    skorRef.current = 0
    benarRef.current = 0
    masukRef.current = 0
    setSkor(0); setBenar(0); setMasuk(0)
    setRonde(acakRonde())
    setIdx(0); setPilihan(null); setTerjawab(false); setSisaWaktu(WAKTU_PER_SOAL)
    setFase('soal'); setJarak('sedang'); setLempar('siap'); setJeda(false)
    setStage('main')
  }

  // Enter/Spasi di layar judul: mulai main. Guard sama seperti keyboard
  // mini-game (abaikan bila target INPUT/TEXTAREA/SELECT/contentEditable,
  // abaikan Ctrl/Cmd/Alt, abaikan e.repeat); bila fokus sudah di sebuah
  // tombol, biarkan perilaku bawaan tombol itu — jangan preventDefault,
  // jangan mulai ganda (Enter di tombol "Mulai main" tetap memicu klik
  // bawaannya). Listener capture phase, aktif hanya saat stage === 'judul'.
  const onKeyDownJudul = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    const target = e.target as HTMLElement | null
    const tag = target?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return
    if (tag === 'BUTTON') return
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.repeat) return
    e.preventDefault()
    mulai()
  }
  const onKeyDownJudulRef = useRef(onKeyDownJudul)
  onKeyDownJudulRef.current = onKeyDownJudul
  useEffect(() => {
    if (stage !== 'judul') return
    const h = (e: KeyboardEvent) => onKeyDownJudulRef.current(e)
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }, [stage])

  const jawab = useCallback((binIdx: number | null) => {
    if (terjawab || !rondeAktif) return
    setPilihan(binIdx)
    setTerjawab(true)
    const binDipilih = binIdx === null ? null : BINS[binIdx]
    if (binDipilih && binDipilih.id === rondeAktif.bin) {
      benarRef.current += 1
      skorRef.current += 10
      setBenar(benarRef.current)
      setSkor(skorRef.current)
      sound.playBenar()
    } else {
      sound.playSalah()
    }
  }, [terjawab, rondeAktif, sound.playBenar, sound.playSalah])

  // Hitung mundur soal; habis -> dianggap salah. Berhenti juga saat
  // overlay bantuan terbuka.
  useEffect(() => {
    if (stage !== 'main' || fase !== 'soal' || terjawab || jeda || bantuan || !ronde.length) return
    const timer = window.setInterval(() => {
      setSisaWaktu((sisa) => Math.max(0, sisa - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [stage, fase, terjawab, jeda, bantuan, idx, ronde.length])

  useEffect(() => {
    if (stage === 'main' && fase === 'soal' && !terjawab && !jeda && !bantuan && ronde.length && sisaWaktu <= 0) jawab(null)
  }, [stage, fase, terjawab, jeda, bantuan, ronde.length, sisaWaktu, jawab])

  const lanjutDariSoal = () => {
    if (!rondeAktif) return
    const benarJawab = pilihan !== null && BINS[pilihan]?.id === rondeAktif.bin
    if (benarJawab) {
      setLempar('siap')
      setFase('lempar')
      return
    }
    if (idx >= ronde.length - 1) { finishLocal(skorRef.current); return }
    setIdx(idx + 1); setPilihan(null); setTerjawab(false); setSisaWaktu(WAKTU_PER_SOAL)
  }

  const lanjutDariLempar = () => {
    if (idx >= ronde.length - 1) { finishLocal(skorRef.current); return }
    setIdx(idx + 1); setPilihan(null); setTerjawab(false); setSisaWaktu(WAKTU_PER_SOAL)
    setFase('soal'); setJarak('sedang'); setLempar('siap')
  }

  // Animasi lemparan: kanvas + fisika bola kertas (gravitasi, pantul bak
  // dan lantai) + garis bidik saat menyeret. Jalan hanya di fase lempar.
  useEffect(() => {
    if (stage !== 'main' || fase !== 'lempar' || !rondeAktif || !binAktif) return
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return
    // Ikon sampah ronde itu untuk proyektil (umumnya sudah termuat dari
    // fase soal, jadi langsung tampil; kalau belum, gambarBola yang jalan).
    const imgProyektil = new Image()
    imgProyektil.src = `/game/sampah/${rondeAktif.icon}.png`
    const mulaiX = JARAK[jarak].x
    // Bola istirahat di tanah (dulu 396, melayang 35px di atas lantai).
    const mulaiY = LANTAI_Y - BOLA_R // 431
    const bola: { x: number; y: number; vx: number; vy: number } = { x: mulaiX, y: mulaiY, vx: 0, vy: 0 }
    // Flick (gaya reels @pixelsinprocess): item mengikuti pointer saat
    // diseret, lalu dilempar seperti bola basket ke ring. Kecepatan lempar
    // dihitung dari sampel posisi pointer ~120 mdtk terakhir (bukan dari
    // jarak seret seperti ketapel dulu): lepas pelan = batal, item kembali.
    const FLICK_JENDELA = 120 // mdtk sampel posisi pointer
    const FLICK_PENGALI = 0.55 // lempar = gerak pointer x 0,55
    const FLICK_CAP = 1050 // cap kecepatan lempar (sama seperti dulu)
    const FLICK_BATAL = 150 // di bawah ini lepas = batal, lemparan utuh
    const FLICK_BIDIK_MIN = 120 // di bawah ini titik bidik tidak digambar
    const seret = { aktif: false }
    const sampel: { x: number; y: number; t: number }[] = []
    let status: 'siap' | 'terbang' | 'masuk' | 'meleset' = 'siap'
    let raf = 0
    let lastFrame = performance.now()
    let waktuTerbang = 0
    // Animasi pelempar & sekitar (visual saja, tidak menyentuh fisika).
    let waktuLepas = -10000 // performance.now() saat pointerup
    let waktuHasil = -10000 // performance.now() saat masuk/meleset
    let sudutBola = 0 // putaran proyektil saat terbang
    const jejak: { x: number; y: number }[] = [] // ~12 posisi terakhir bola

    const keKanavas = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect()
      return { x: ((event.clientX - rect.left) * W) / rect.width, y: ((event.clientY - rect.top) * H) / rect.height }
    }
    // Kecepatan flick dari sampel pointer: (posisi sekarang - posisi
    // ~120 mdtk lalu) / waktu x 0,55. Bila seretan lebih pendek dari
    // jendela, pakai sampel tertua yang ada; bila tidak ada gerak, 0.
    // Simulasi headless (trash-reel-sim.mjs) membuktikan ketiga garis
    // masih bisa masuk dengan flick wajar: pengali 0,55 cukup, Jauh tidak
    // mustahil (33-39% flick mungkin masuk di angin 0; termurah cuma
    // ~330 px/dtk gerak pointer).
    const kecepatanFlick = (sekarang: { x: number; y: number }, waktuSekarang: number) => {
      if (sampel.length === 0) return { vx: 0, vy: 0 }
      let lama = sampel[0]
      for (const s of sampel) {
        if (waktuSekarang - s.t <= FLICK_JENDELA) { lama = s; break }
        lama = s
      }
      const dt = Math.max(0.001, (waktuSekarang - lama.t) / 1000)
      const vx = ((sekarang.x - lama.x) / dt) * FLICK_PENGALI
      const vy = ((sekarang.y - lama.y) / dt) * FLICK_PENGALI
      const besar = Math.hypot(vx, vy)
      if (besar > FLICK_CAP) return { vx: (vx / besar) * FLICK_CAP, vy: (vy / besar) * FLICK_CAP }
      return { vx, vy }
    }

    const selesaikanLemparan = (hasil: 'masuk' | 'meleset') => {
      status = hasil
      waktuHasil = performance.now()
      setLempar(hasil)
      if (hasil === 'masuk') {
        masukRef.current += 1
        skorRef.current += JARAK[jarak].poin
        setMasuk(masukRef.current)
        setSkor(skorRef.current)
        sound.playMasuk()
      } else {
        sound.playSalah()
      }
    }

    // Item dijepit ke dalam kanvas saat mengikuti pointer.
    const jepitItem = (p: { x: number; y: number }) => ({
      x: Math.min(W - BOLA_R, Math.max(BOLA_R, p.x)),
      y: Math.min(LANTAI_Y - BOLA_R, Math.max(40, p.y)),
    })

    const down = (event: PointerEvent) => {
      if (status !== 'siap') return
      const p = keKanavas(event)
      if (Math.hypot(p.x - bola.x, p.y - bola.y) > 48) return
      seret.aktif = true
      sampel.length = 0
      sampel.push({ x: p.x, y: p.y, t: performance.now() })
      const jepit = jepitItem(p)
      bola.x = jepit.x
      bola.y = jepit.y
      el.setPointerCapture(event.pointerId)
    }
    const move = (event: PointerEvent) => {
      if (!seret.aktif) return
      const p = keKanavas(event)
      const jepit = jepitItem(p)
      bola.x = jepit.x
      bola.y = jepit.y
      const sekarang = performance.now()
      sampel.push({ x: bola.x, y: bola.y, t: sekarang })
      while (sampel.length > 0 && sekarang - sampel[0].t > 200) sampel.shift()
    }
    // Lepas pelan (bukan flick): item kembali ke posisi istirahat, status
    // tetap 'siap', lemparan TIDAK terpakai.
    const batalkanSeret = () => {
      seret.aktif = false
      bola.x = mulaiX
      bola.y = mulaiY
      bola.vx = 0
      bola.vy = 0
    }
    const up = (event: PointerEvent) => {
      if (!seret.aktif) return
      seret.aktif = false
      if (status !== 'siap') return
      const p = keKanavas(event)
      const jepit = jepitItem(p)
      bola.x = jepit.x
      bola.y = jepit.y
      // Kecepatan dari posisi item (sudah dijepit kanvas), BUKAN posisi
      // mentah pointer: sampel menyimpan posisi item, jadi pembandingnya
      // harus posisi item juga — kalau tidak, pointer yang sempat keluar
      // kanvas (mis. di bawah lantai) mengarang kecepatan palsu.
      const v = kecepatanFlick(jepit, performance.now())
      if (Math.hypot(v.vx, v.vy) < FLICK_BATAL) { batalkanSeret(); return }
      bola.vx = v.vx
      bola.vy = v.vy
      status = 'terbang'
      waktuLepas = performance.now()
      setLempar('terbang')
      waktuTerbang = 0
    }
    // Pointer dibatalkan (mis. browser mengambil alih gestur): jangan
    // sampai item tertinggal di tengah kanvas — kembalikan ke istirahat.
    const cancel = () => {
      if (!seret.aktif) return
      batalkanSeret()
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', cancel)

    const gambarBak = (waktu: number) => {
      ctx.fillStyle = binAktif.color
      ctx.beginPath()
      ctx.moveTo(BIN_X + 2, BIN_ATAS)
      ctx.lineTo(BIN_X + BIN_LEBAR - 2, BIN_ATAS)
      ctx.lineTo(BIN_X + BIN_LEBAR - 8, BIN_ATAS + BIN_TINGGI)
      ctx.lineTo(BIN_X + 8, BIN_ATAS + BIN_TINGGI)
      ctx.closePath()
      ctx.fill()
      // Rusuk bak.
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'
      ctx.lineWidth = 3
      for (const dx of [14, 29, 44]) {
        ctx.beginPath()
        ctx.moveTo(BIN_X + dx, BIN_ATAS + 8)
        ctx.lineTo(BIN_X + dx - 2, BIN_ATAS + BIN_TINGGI - 6)
        ctx.stroke()
      }
      // Bibir bak lebih gelap dari badannya; bergoyang ~2 dtk setelah
      // sampah masuk (rotasi meluruh di sekitar tengah bibir).
      const sejakHasil = (waktu - waktuHasil) / 1000
      const goyangTutup = status === 'masuk' && sejakHasil < 2
        ? 0.22 * Math.exp(-sejakHasil / 0.7) * Math.sin(sejakHasil * 11)
        : 0
      ctx.save()
      ctx.translate(BIN_X + BIN_LEBAR / 2, BIN_ATAS - 3)
      ctx.rotate(goyangTutup)
      ctx.fillStyle = gelapkan(binAktif.color)
      ctx.beginPath()
      ctx.roundRect(-BIN_LEBAR / 2 - 4, -5, BIN_LEBAR + 8, 10, 5)
      ctx.fill()
      ctx.restore()
      // Rim oren (gaya reels) tepat di garis mulut + jaring tipis yang
      // menggantung sedikit di dalam mulut bak. Badan bak tetap warna bak.
      const sejakHasilJaring = (waktu - waktuHasil) / 1000
      // Jaring beriak saat masuk: goyangan horizontal meluruh ~1 dtk.
      const riak = status === 'masuk' && sejakHasilJaring < 1
        ? 3 * Math.exp(-sejakHasilJaring / 0.35) * Math.sin(sejakHasilJaring * 14)
        : 0
      const tengahMulutX = BIN_X + BIN_LEBAR / 2
      // Jaring: helai-helai tipis dari rim ke bawah (~18px ke dalam bak).
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'
      ctx.lineWidth = 1
      const jaringAtas = BIN_ATAS + 1
      const jaringBawah = BIN_ATAS + 18
      for (const [xA, xB] of [
        [BIN_X + 6, tengahMulutX - 8],
        [BIN_X + 18, tengahMulutX - 2],
        [tengahMulutX, tengahMulutX + 2],
        [BIN_X + BIN_LEBAR - 18, tengahMulutX + 4],
        [BIN_X + BIN_LEBAR - 6, tengahMulutX + 8],
      ] as const) {
        ctx.beginPath()
        ctx.moveTo(xA, jaringAtas)
        ctx.lineTo(xB + riak, jaringBawah)
        ctx.stroke()
      }
      // Silang jaring: dua garis diagonal yang mengikat helai-helai itu.
      ctx.beginPath()
      ctx.moveTo(BIN_X + 8, jaringAtas + 8)
      ctx.lineTo(BIN_X + BIN_LEBAR - 8, jaringBawah - 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(BIN_X + BIN_LEBAR - 8, jaringAtas + 8)
      ctx.lineTo(BIN_X + 8, jaringBawah - 2)
      ctx.stroke()
      // Rim: cincin elips oren di garis mulut, di atas bibir.
      ctx.strokeStyle = '#E8730C'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.ellipse(tengahMulutX, BIN_ATAS, BIN_LEBAR / 2 + 4, 5, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.strokeStyle = '#B85A08'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.ellipse(tengahMulutX, BIN_ATAS, BIN_LEBAR / 2 + 4, 5, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.font = '700 11px sans-serif'
      const labelW = ctx.measureText(binAktif.label).width + 14
      ctx.fillStyle = '#ffffff'
      ctx.beginPath(); ctx.roundRect(BIN_X + BIN_LEBAR / 2 - labelW / 2, BIN_ATAS + 34, labelW, 16, 8); ctx.fill()
      ctx.fillStyle = '#1d2b1d'
      ctx.textAlign = 'center'
      ctx.fillText(binAktif.label, BIN_X + BIN_LEBAR / 2, BIN_ATAS + 46)
    }
    const gambarBola = (x: number, y: number) => {
      ctx.fillStyle = '#ffffff'
      ctx.strokeStyle = '#9aa5b1'
      ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.arc(x, y, BOLA_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.beginPath(); ctx.arc(x - 3, y - 2, 4, 0.4, 2.4); ctx.stroke()
      ctx.beginPath(); ctx.arc(x + 3, y + 3, 3, 3.4, 5.6); ctx.stroke()
    }
    // Pelempar chibi: kepala, rambut, badan hijau, kaki dua segmen
    // (paha-betis, lutut menekuk saat menarik), dan lengan yang menjangkau
    // sampah di tangan. Sepatu SELALU menapak di LANTAI_Y (440) saat diam
    // — hanya lepas dari tanah selama busur lompat selebrasi.
    const gambarPelempar = (waktu: number) => {
      const t = waktu / 1000
      const sejakLepas = (waktu - waktuLepas) / 1000
      const sejakHasil = (waktu - waktuHasil) / 1000
      const napas = Math.sin(t * 2.2) * 1.5 // naik-turun halus badan/kepala
      const kedip = (t % 3) < 0.12 // mata jadi garis 0,12 dtk tiap ~3 dtk
      // Kekuatan tarikan (0–1) dari jauh item diseret dari titik istirahat.
      const jarakSeret = seret.aktif ? Math.hypot(bola.x - mulaiX, bola.y - mulaiY) : 0
      const tarikan = Math.min(1, jarakSeret / 80)
      // Follow-through setelah lepas: meluruh ~0,45 dtk.
      const susulan = sejakLepas < 0.45 ? 1 - sejakLepas / 0.45 : 0
      // Lompat senang saat masuk: busur parabola ~0,8 dtk, puncak ~30px.
      const melompat = status === 'masuk' && sejakHasil < 0.8
      const pLompat = melompat ? sejakHasil / 0.8 : 0
      const lompatY = melompat ? -30 * 4 * pLompat * (1 - pLompat) : 0
      const lesu = status === 'meleset' // badan merunduk + mulut sedih
      // Condong badan di sekitar jangkar kaki (rotasi, bukan translasi):
      // ke belakang saat menarik, ke depan saat follow-through.
      const condong = seret.aktif ? -0.1 * tarikan : 0.16 * susulan

      // Bayangan di tanah (mengecil saat melompat).
      const lebarBayangan = 20 - (melompat ? 6 * Math.sin(pLompat * Math.PI) : 0)
      ctx.fillStyle = 'rgba(0,0,0,0.12)'
      ctx.beginPath(); ctx.ellipse(mulaiX, LANTAI_Y + 4, lebarBayangan, 5, 0, 0, Math.PI * 2); ctx.fill()

      ctx.save()
      ctx.translate(mulaiX, LANTAI_Y)
      ctx.rotate(condong)
      ctx.translate(-mulaiX, -LANTAI_Y)
      ctx.translate(0, lompatY)
      const turun = (lesu ? 4 : 0) + napas // badan/kepala (kaki tidak ikut napas)
      const tekuk = seret.aktif ? 5 * tarikan : 1 // lutut bergeser ke depan
      const pinggulY = 404 + turun
      const lututY = 422
      // Kaki dua segmen: pinggul -> lutut -> sepatu di tanah (y 438-440).
      ctx.strokeStyle = '#26301f'
      ctx.lineWidth = 7
      ctx.lineCap = 'round'
      for (const sisi of [-1, 1]) {
        const px = mulaiX + sisi * 5
        ctx.beginPath()
        ctx.moveTo(px, pinggulY)
        ctx.lineTo(px + tekuk, lututY)
        ctx.lineTo(px, LANTAI_Y - 2)
        ctx.stroke()
      }
      // Sepatu menapak: alasnya di LANTAI_Y.
      ctx.fillStyle = '#1d2b1d'
      for (const sisi of [-1, 1]) {
        ctx.beginPath()
        ctx.ellipse(mulaiX + sisi * 5, LANTAI_Y - 3, 7, 3.5, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      // Badan hijau.
      ctx.fillStyle = '#236b4d'
      ctx.beginPath(); ctx.roundRect(mulaiX - 12, 378 + turun, 24, 28, 8); ctx.fill()
      // Lengan kiri (ayunan idle berlawanan dengan napas).
      const ayun = Math.sin(t * 2.2) * 3
      ctx.strokeStyle = '#f2c9a0'; ctx.lineWidth = 6; ctx.lineCap = 'round'
      const bahuKiri = { x: mulaiX - 10, y: 384 + turun }
      const tanganKiri = melompat
        ? { x: mulaiX - 22, y: 352 + turun }
        : lesu
          ? { x: mulaiX - 13, y: 412 + turun }
          : { x: mulaiX - 13, y: 398 + turun + ayun }
      ctx.beginPath(); ctx.moveTo(bahuKiri.x, bahuKiri.y); ctx.lineTo(tanganKiri.x, tanganKiri.y); ctx.stroke()
      // Lengan kanan: menjangkau item yang sedang diseret, mengayun ke
      // depan saat follow-through, terangkat saat lompat.
      const bahuKanan = { x: mulaiX + 10, y: 384 + turun }
      let tanganKanan: { x: number; y: number }
      if (melompat) {
        tanganKanan = { x: mulaiX + 22, y: 352 + turun }
      } else if (lesu) {
        tanganKanan = { x: mulaiX + 13, y: 412 + turun }
      } else if (seret.aktif) {
        const dx = bola.x - bahuKanan.x
        const dy = bola.y - bahuKanan.y
        const pj = Math.hypot(dx, dy) || 1
        const jangkau = Math.min(36, pj)
        tanganKanan = { x: bahuKanan.x + (dx / pj) * jangkau, y: bahuKanan.y + (dy / pj) * jangkau }
      } else if (susulan > 0) {
        tanganKanan = {
          x: mulaiX + 4 + (26 - 4) * susulan,
          y: 424 + (388 - 424) * susulan,
        }
      } else {
        tanganKanan = { x: mulaiX + 4, y: 424 + Math.sin(t * 2.2) * 1.5 }
      }
      ctx.beginPath(); ctx.moveTo(bahuKanan.x, bahuKanan.y); ctx.lineTo(tanganKanan.x, tanganKanan.y); ctx.stroke()
      // Kepala + rambut (y ~360, duduk di atas badan yang digeser turun).
      const kepalaY = 366 + turun
      ctx.fillStyle = '#f2c9a0'
      ctx.beginPath(); ctx.arc(mulaiX, kepalaY, 12, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#4e342e'
      ctx.beginPath(); ctx.arc(mulaiX, kepalaY - 2, 12, Math.PI, 0); ctx.fill()
      // Mata: berkedip jadi garis 0,12 dtk; menunduk lesu saat meleset.
      ctx.strokeStyle = '#26301f'; ctx.lineWidth = 1.5
      const mataY = kepalaY + (lesu ? 2 : 0)
      for (const sisi of [-1, 1]) {
        if (kedip) {
          ctx.beginPath()
          ctx.moveTo(mulaiX + sisi * 4 - 2, mataY)
          ctx.lineTo(mulaiX + sisi * 4 + 2, mataY)
          ctx.stroke()
        } else {
          ctx.fillStyle = '#26301f'
          ctx.beginPath(); ctx.arc(mulaiX + sisi * 4, mataY, 1.6, 0, Math.PI * 2); ctx.fill()
        }
      }
      // Mulut: senyum biasa, senyum lebar saat lompat, sedih saat meleset.
      ctx.strokeStyle = '#26301f'; ctx.lineWidth = 1.5
      ctx.beginPath()
      if (lesu) ctx.arc(mulaiX, kepalaY + 9, 4, 1.15 * Math.PI, 1.85 * Math.PI)
      else if (melompat) ctx.arc(mulaiX, kepalaY + 3, 5, 0.15 * Math.PI, 0.85 * Math.PI)
      else ctx.arc(mulaiX, kepalaY + 4, 4, 0.15 * Math.PI, 0.85 * Math.PI)
      ctx.stroke()
      ctx.restore()
    }
    // Yang dilempar adalah sampah ronde itu (ikon aslinya); kalau ikon
    // belum termuat, kembali ke bola kertas. Ikon berputar mengikuti vx
    // saat terbang (sudutBola diakumulasi di frame()).
    const gambarProyektil = (x: number, y: number) => {
      if (imgProyektil.complete && imgProyektil.naturalWidth > 0) {
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(sudutBola)
        ctx.drawImage(imgProyektil, -13, -13, 26, 26)
        ctx.restore()
        return
      }
      gambarBola(x, y)
    }
    const gambar = (waktu: number) => {
      const t = waktu / 1000
      ctx.clearRect(0, 0, W, H)
      // Langit + matahari berdenyut halus + awan bergerak pelan melingkar.
      const langit = ctx.createLinearGradient(0, 0, 0, LANTAI_Y)
      langit.addColorStop(0, '#b7e2ee')
      langit.addColorStop(1, '#eef7e6')
      ctx.fillStyle = langit
      ctx.fillRect(0, 0, W, LANTAI_Y)
      const denyut = 26 + Math.sin(t * 1.2) * 2
      ctx.fillStyle = 'rgba(242,183,5,0.25)'
      ctx.beginPath(); ctx.arc(312, 52, denyut + 8, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#f2b705'
      ctx.beginPath(); ctx.arc(312, 52, denyut, 0, Math.PI * 2); ctx.fill()
      // Awan melayang ke kanan pelan, melingkar (wrap) di tepi kanvas.
      const awan = (dasarX: number, kecepatan: number, lebar: number) =>
        ((dasarX + t * kecepatan) % (W + lebar * 2)) - lebar
      ctx.fillStyle = 'rgba(255,255,255,0.92)'
      const awan1X = awan(70, 6, 60)
      ctx.beginPath(); ctx.ellipse(awan1X, 62, 34, 12, 0, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.ellipse(awan1X + 22, 54, 24, 10, 0, 0, Math.PI * 2); ctx.fill()
      const awan2X = awan(200, 4, 50)
      ctx.beginPath(); ctx.ellipse(awan2X, 40, 28, 10, 0, 0, Math.PI * 2); ctx.fill()
      // Garis angin di dalam kanvas: bergerak mengikuti arah + kecepatan
      // angin ronde itu (panjang/secepat |angin|); angin 0 = tidak digambar.
      if (angin !== 0) {
        const arah = Math.sign(angin)
        const laju = 30 + Math.abs(angin) * 1.2
        const panjang = 14 + Math.abs(angin) * 0.35
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'
        ctx.lineWidth = 2
        ctx.lineCap = 'round'
        for (let i = 0; i < 5; i += 1) {
          const gy = 90 + i * 52
          const span = W + panjang * 2 + 80
          const gx = (((i * 97 + t * laju * arah) % span) + span) % span - panjang - 40
          ctx.beginPath()
          ctx.moveTo(gx, gy)
          ctx.lineTo(gx + panjang * arah, gy)
          ctx.stroke()
        }
      }
      // Pohon di tepi lapangan bergoyang halus.
      const goyangPohon = Math.sin(t * 1.4) * 0.03
      ctx.save()
      ctx.translate(17, LANTAI_Y)
      ctx.rotate(goyangPohon)
      ctx.fillStyle = '#7a5a3a'
      ctx.fillRect(-3, -32, 6, 32)
      ctx.fillStyle = '#4d8a4f'
      ctx.beginPath(); ctx.arc(0, -48, 26, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#5d9b52'
      ctx.beginPath(); ctx.arc(17, -38, 18, 0, Math.PI * 2); ctx.fill()
      ctx.restore()
      // Lapangan hijau dengan garis ala basket.
      ctx.fillStyle = '#5d9b52'
      ctx.fillRect(0, LANTAI_Y, W, H - LANTAI_Y)
      // Rumput bergoyang di strip lapangan.
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'
      ctx.lineWidth = 1.5
      for (let i = 0; i < 9; i += 1) {
        const rx = 12 + i * 42
        const goyang = Math.sin(t * 2 + i * 1.3) * 2
        ctx.beginPath()
        ctx.moveTo(rx, LANTAI_Y + 30)
        ctx.quadraticCurveTo(rx + goyang, LANTAI_Y + 24, rx + goyang * 2, LANTAI_Y + 18)
        ctx.stroke()
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'
      ctx.lineWidth = 3
      ctx.beginPath(); ctx.moveTo(0, LANTAI_Y); ctx.lineTo(W, LANTAI_Y); ctx.stroke()
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'
      ctx.beginPath(); ctx.arc(180, LANTAI_Y, 40, Math.PI / 2, Math.PI * 1.5); ctx.stroke()
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'
      ctx.beginPath(); ctx.arc(252, LANTAI_Y, 40, -Math.PI / 2, Math.PI / 2); ctx.stroke()
      // Penanda garis lempar: Dekat +10, Sedang +20, Jauh +30.
      ctx.font = '700 11px sans-serif'
      ctx.textAlign = 'center'
      for (const [kunci, info] of Object.entries(JARAK) as [Jarak, (typeof JARAK)[Jarak]][]) {
        ctx.strokeStyle = kunci === jarak ? '#26301f' : '#8aa184'
        ctx.lineWidth = kunci === jarak ? 2.5 : 1.5
        ctx.setLineDash([4, 4])
        ctx.beginPath(); ctx.moveTo(info.x, LANTAI_Y - 52); ctx.lineTo(info.x, LANTAI_Y); ctx.stroke()
        ctx.setLineDash([])
        ctx.fillStyle = kunci === jarak ? '#26301f' : '#5c7052'
        ctx.fillText(`+${info.poin}`, info.x, LANTAI_Y - 58)
      }
      // Bayangan bak di lantai.
      ctx.fillStyle = 'rgba(0,0,0,0.12)'
      ctx.beginPath(); ctx.ellipse(BIN_X + BIN_LEBAR / 2, LANTAI_Y + 4, 46, 7, 0, 0, Math.PI * 2); ctx.fill()
      gambarBak(waktu)
      gambarPelempar(waktu)
      if (seret.aktif && status === 'siap') {
        // Garis bidik: prediksi lintasan dari kecepatan flick SAAT INI
        // (dari sampel pointer); titik-titik hanya bila perkiraan
        // kecepatan >= 120 px/dtk — kalau item diam, jangan gambar
        // gumpalan titik di tempat.
        const v = kecepatanFlick({ x: bola.x, y: bola.y }, waktu)
        if (Math.hypot(v.vx, v.vy) >= FLICK_BIDIK_MIN) {
          let px = bola.x, py = bola.y, pvx = v.vx, pvy = v.vy
          ctx.fillStyle = 'rgba(38,48,31,0.55)'
          for (let i = 0; i < 26; i += 1) {
            pvx += angin / 30
            pvy += G / 30
            // Tarikan magnet yang sama seperti di fisika lemparan, supaya
            // titik-titik tetap jujur menunjukkan ke mana bola akan pergi.
            if (pvy > 0 && py > BIN_ATAS - 60 && py < BIN_ATAS) {
              const selisih = BIN_X + BIN_LEBAR / 2 - px
              if (Math.abs(selisih) < 70) pvx += Math.sign(selisih) * 150 / 30
            }
            px += pvx / 30
            py += pvy / 30
            if (py > LANTAI_Y || px < 0 || px > W) break
            if (i % 2 === 0) { ctx.beginPath(); ctx.arc(px, py, 2.5, 0, Math.PI * 2); ctx.fill() }
          }
        }
      }
      // Jejak gerak memudar di belakang proyektil yang terbang.
      if (status === 'terbang') {
        jejak.forEach((jejakPos, i) => {
          ctx.fillStyle = `rgba(38,48,31,${0.05 + (0.3 * i) / Math.max(1, jejak.length)})`
          ctx.beginPath()
          ctx.arc(jejakPos.x, jejakPos.y, 3 + (5 * i) / Math.max(1, jejak.length), 0, Math.PI * 2)
          ctx.fill()
        })
      }
      // Sampah yang masuk digambar mengintip dari bibir bak, bukan menimpa
      // badan bak (bak digambar sebelum proyektil).
      if (status === 'masuk') gambarProyektil(BIN_X + BIN_LEBAR / 2, BIN_ATAS - 2)
      else gambarProyektil(bola.x, bola.y)
      // Teks mengambang "+X poin" (gaya reels): naik + memudar ~1 dtk
      // setelah masuk, di atas ring.
      if (status === 'masuk') {
        const sejakHasil = (waktu - waktuHasil) / 1000
        if (sejakHasil < 1) {
          ctx.save()
          ctx.globalAlpha = Math.max(0, 1 - sejakHasil)
          ctx.font = '700 16px sans-serif'
          ctx.textAlign = 'center'
          ctx.fillStyle = '#26301f'
          ctx.fillText(`+${JARAK[jarak].poin} poin`, BIN_X + BIN_LEBAR / 2, BIN_ATAS - 18 - sejakHasil * 24)
          ctx.restore()
        }
      }
    }

    // Pantul dari satu TITIK bibir bak (sudut kiri/kanan mulut): bola yang
    // lingkarannya menyentuh titik itu dibelokkan menjauhi titik tersebut
    // (pantul terhadap garis normal titik->pusat bola, redaman 0,35 seperti
    // pantul dinding), bukan diteleport ke atas bak. Mengembalikan true bila
    // bola menyentuh titik itu. Anti-seimbang: bola yang mendarat tepat di
    // ujung bibir (vx hampir 0) bisa "duduk" di titik itu — tiap sub-langkah
    // gravitasi dihapus pantulan sehingga bola bergetar di tempat; dorong
    // kecil mengikuti arah condong bola supaya langsung menggelinding jatuh
    // ke satu sisi, kecuali bila arah itu tertutup tepi kanvas (bibir kanan
    // hanya 3px dari jepit tepi kanvas, jadi dorongan ke kanan langsung
    // dipantulkan tepi kanvas kembali ke bibir dan bola terjebak pinball di
    // celah itu; dalam hal itu dorong ke kiri, kembali ke atas mulut bak).
    // Hanya saat |vx| kecil; lemparan kencang yang menyerempet bibir tidak
    // disentuh.
    const pantulTitik = (b: { x: number; y: number; vx: number; vy: number }, lx: number, ly: number) => {
      const dx = b.x - lx, dy = b.y - ly
      const d2 = dx * dx + dy * dy
      if (d2 >= BOLA_R * BOLA_R || d2 < 1e-6) return false
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d
      b.x = lx + nx * BOLA_R
      b.y = ly + ny * BOLA_R
      const vn = b.vx * nx + b.vy * ny
      if (vn < 0) { b.vx -= 1.35 * vn * nx; b.vy -= 1.35 * vn * ny }
      if (Math.abs(b.vx) < 50) {
        const terjepitKanan = b.x >= W - BOLA_R - 1
        const terjepitKiri = b.x <= BOLA_R + 1
        const keKiri = dx < 0 ? !terjepitKiri : terjepitKanan
        b.vx += keKiri ? -50 : 50
      }
      return true
    }

    const frame = (now: number) => {
      const dt = Math.min(0.033, (now - lastFrame) / 1000)
      lastFrame = now
      if (status === 'terbang') {
        waktuTerbang += dt
        // Bagi satu frame menjadi sub-langkah kecil (maks 1/120 dtk):
        // dulu bola dicek sekali per frame di jendela masuk setinggi 16px —
        // di laptop lama yang frame-nya lambat, bola bisa melompati mulut
        // bak dalam satu langkah lalu mental dari bibirnya.
        const sub = Math.max(1, Math.ceil(dt / (1 / 120)))
        const sdt = dt / sub
        for (let i = 0; i < sub && status === 'terbang'; i += 1) {
          const sebelumX = bola.x
          const sebelumY = bola.y
          bola.vy += G * sdt
          bola.vx += angin * sdt
          // Tarikan lembut ke tengah mulut bak saat bola sudah jatuh di
          // dekat mulutnya — lemparan yang hampir masuk jadi masuk.
          if (bola.vy > 0 && bola.y > BIN_ATAS - 60 && bola.y < BIN_ATAS) {
            const tengahMulut = BIN_X + BIN_LEBAR / 2
            const selisih = tengahMulut - bola.x
            if (Math.abs(selisih) < 70) bola.vx += Math.sign(selisih) * 150 * sdt
          }
          bola.x += bola.vx * sdt
          bola.y += bola.vy * sdt
          // Putaran + jejak gerak proyektil (visual saja).
          sudutBola += (bola.vx / BOLA_R) * sdt
          jejak.push({ x: bola.x, y: bola.y })
          if (jejak.length > 12) jejak.shift()
          // Mulut bak: pusat bola MENYEBERANG garis mulut dari atas sambil
          // jatuh -> gol. Menyeberang tidak bisa dilompati, berapa pun
          // kecepatan bola dan selambat apa pun frame-nya. Rentang mulut
          // kini lebar penuh (dulu BIN_X+2 .. BIN_X+BIN_LEBAR-2): strip
          // bibir 2px itu membuat bola yang pusatnya tepat di bibir malah
          // memantul dari atas bak.
          if (
            bola.vy > 0 &&
            sebelumY < BIN_ATAS && bola.y >= BIN_ATAS &&
            bola.x > BIN_X && bola.x < BIN_X + BIN_LEBAR
          ) {
            bola.x = BIN_X + BIN_LEBAR / 2
            bola.y = BIN_ATAS + 30
            selesaikanLemparan('masuk')
          }
          // Bak sebagai wadah BERBUKA ATAS: garis mulut (y=BIN_ATAS) TIDAK
          // PERNAH memantulkan — cabang lama yang menteleport bola ke atas
          // bak lalu memantulkannya ke atas sudah dihapus. Yang padat hanya
          // bibir (dua titik sudut), dinding kiri/kanan di bawah garis
          // mulut, dan dasar bak. Cek-cek di bawah berurutan (bukan rantai
          // else-if) supaya lantai tetap dicek walau bola sedang bersentuhan
          // dengan bak tapi tidak memantul.
          if (status === 'terbang') {
            // Bibir: hanya bila pusat bola DI LUAR rentang mulut. Bola yang
            // pusatnya di dalam rentang mulut diatur cek mulut di atas,
            // bukan bibir — kalau tidak, bola yang seharusnya masuk malah
            // dibelokkan duluan saat masih 2px di atas garis mulut.
            if (bola.x <= BIN_X || bola.x >= BIN_X + BIN_LEBAR) {
              pantulTitik(bola, BIN_X, BIN_ATAS)
              pantulTitik(bola, BIN_X + BIN_LEBAR, BIN_ATAS)
            }
            // Dinding kiri: tumbukan lingkaran-ruas garis; penjaga
            // terowongan (sebelumX) memastikan bola yang pusatnya
            // menyeberang garis dinding dalam satu sub-langkah — misalnya
            // menyelinap lewat sudut bibir — tetap dipantulkan keluar,
            // bukan lolos ke dalam bak tanpa lewat mulut.
            if (Math.abs(bola.x - BIN_X) < BOLA_R && bola.y > BIN_ATAS && bola.y < BIN_ATAS + BIN_TINGGI && sebelumX <= BIN_X) {
              if (bola.vx > 0) { bola.x = BIN_X - BOLA_R; bola.vx = -bola.vx * 0.35 }
            }
            // Dinding kanan (sama, cermin). Jepit: dinding kanan (x=348)
            // hanya 12px dari tepi kanvas (360) sementara bola berdiameter
            // 18px — bola tidak muat di celah itu. Dorong-keluar normal
            // (x=357) justru di luar kanvas, lalu kanvas melemparnya
            // kembali sehingga bola bergetar di tempat. Bila posisi
            // dorong-keluar yang dijepit tepi kanvas masih menabrak dinding,
            // tahan bola di tepi kanvas dan matikan kecepatan mendatarnya:
            // bola meluncur lurus ke bawah di sisi bak lalu mendarat.
            if (Math.abs(bola.x - (BIN_X + BIN_LEBAR)) < BOLA_R && bola.y > BIN_ATAS && bola.y < BIN_ATAS + BIN_TINGGI && sebelumX >= BIN_X + BIN_LEBAR) {
              if (bola.vx < 0) {
                const targetX = Math.min(BIN_X + BIN_LEBAR + BOLA_R, W - BOLA_R)
                bola.x = targetX
                if (targetX - BOLA_R < BIN_X + BIN_LEBAR) bola.vx = 0
                else bola.vx = -bola.vx * 0.35
              }
            }
            // Dasar bak (jaring pengaman; bola normalnya tidak pernah sampai
            // ke sini tanpa lewat mulut, karena mulut sudah mengakhiri
            // lemparan).
            if (bola.y + BOLA_R > BIN_ATAS + BIN_TINGGI && bola.y < BIN_ATAS + BIN_TINGGI && bola.x > BIN_X && bola.x < BIN_X + BIN_LEBAR) {
              if (bola.vy > 0) { bola.y = BIN_ATAS + BIN_TINGGI - BOLA_R; bola.vy = -bola.vy * 0.35 }
            }
          }
          if (status === 'terbang' && bola.y + BOLA_R >= LANTAI_Y) {
            bola.y = LANTAI_Y - BOLA_R
            if (Math.abs(bola.vy) < 60) selesaikanLemparan('meleset')
            else { bola.vy = -bola.vy * 0.45; bola.vx *= 0.7 }
          }
          if (status === 'terbang' && (bola.x < BOLA_R || bola.x > W - BOLA_R || bola.y < BOLA_R)) {
            if (bola.x < BOLA_R) { bola.x = BOLA_R; bola.vx = -bola.vx * 0.4 }
            if (bola.x > W - BOLA_R) { bola.x = W - BOLA_R; bola.vx = -bola.vx * 0.4 }
            if (bola.y < BOLA_R) { bola.y = BOLA_R; bola.vy = Math.abs(bola.vy) * 0.4 }
          }
        }
        if (status === 'terbang' && waktuTerbang > 6) selesaikanLemparan('meleset')
      }
      gambar(now)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', cancel)
    }
  }, [stage, fase, idx, jarak, rondeAktif, binAktif, angin, sound.playMasuk, sound.playSalah])

  if (stage === 'judul') {
    return (
      <section className="game-stage tb-stage" aria-labelledby="trashketball-judul">
        <span className="tb-kicker">ARKADE · SMAN 55</span>
        <h2 id="trashketball-judul" className="tb-judul">TRASH<br /><em>KET</em><span className="tb-judul-bola">BALL</span></h2>
        <p className="game-hint">Jawab bak sampah yang benar, lalu lempar sampah itu ke baknya. Makin jauh garis lemparnya, makin besar poinnya.</p>
        <CaraMainTrashketball />
        <div className="game-actions game-actions--tumpuk">
          <button type="button" className="game-play tb-btn" onClick={mulai}><Play aria-hidden="true" /> Mulai main</button>
          <button type="button" className="game-ghost tb-btn" onClick={onExit}><LogOut aria-hidden="true" /> Kembali ke dunia</button>
        </div>
      </section>
    )
  }

  if (stage === 'selesai') {
    const rekorBaru = skorAkhir > terbaikLama
    return (
      <section className="game-stage" aria-labelledby="trashketball-selesai">
        <h2 id="trashketball-selesai">Permainan selesai</h2>
        <p className="game-big">Skor {skorAkhir}</p>
        <p className="game-hint">Jawaban benar {benar} dari {JUMLAH_RONDE}, lemparan masuk {masuk}.</p>
        <p className="game-hint">Kamu mendapat <b>+{koinHasil?.diberikan ?? 0} Koin Hijau</b>.</p>
        {koinHasil && koinHasil.diberikan < koinHasil.diminta && (
          <p className="game-hint">Batas harian arkade tercapai ({BATAS_KOIN_ARKADE_HARIAN} Koin Hijau/hari). Coba lagi besok.</p>
        )}
        <p className="game-hint">
          Rekor terbaik: <b>{Math.max(terbaikLama, skorAkhir)}</b>
          {rekorBaru && ' — Rekor baru!'}
        </p>
        <div className="game-actions game-actions--tumpuk">
          <button type="button" className="game-play" style={{ minHeight: 44 }} onClick={mulai}><Play aria-hidden="true" /> Main lagi</button>
          <button type="button" className="game-ghost" style={{ minHeight: 44 }} onClick={onExit}><LogOut aria-hidden="true" /> Kembali ke dunia</button>
        </div>
      </section>
    )
  }

  if (!rondeAktif || !binAktif) {
    return (
      <section className="game-stage" role="alert">
        <p>Ronde belum dapat dimuat. Coba lagi.</p>
        <button className="game-ghost" type="button" style={{ minHeight: 44 }} onClick={onExit}>Kembali ke dunia</button>
      </section>
    )
  }

  if (jeda) {
    return (
      <section className="game-stage" role="dialog" aria-modal="true" aria-label="Jeda">
        <h2>Jeda</h2>
        <p className="game-hint">Hitungan waktu berhenti. Progres kampanye (Koin Hijau) tetap tersimpan.</p>
        <div className="game-actions">
          <button type="button" className="game-play" style={{ minHeight: 44 }} onClick={() => setJeda(false)}><Play aria-hidden="true" /> Lanjutkan</button>
          <button type="button" className="game-ghost" style={{ minHeight: 44 }} onClick={onExit}><LogOut aria-hidden="true" /> Keluar</button>
        </div>
      </section>
    )
  }

  const jawabanBenar = pilihan !== null && BINS[pilihan]?.id === rondeAktif.bin

  return (
    <div className="ark-bingkai">
    <section className="game-stage">
      <div className="game-hud tb-hud">
        <span>Ronde <b>{idx + 1}/{JUMLAH_RONDE}</b></span>
        <span className="skor">Skor <b key={skor} className="tb-skor-pop">{skor}</b></span>
        <span>Benar <b>{benar}</b></span>
        <span>Masuk <b>{masuk}</b></span>
      </div>
      <div className="game-controls">
        <button type="button" className="game-play ark-tombol-kontrol" style={{ minHeight: 44 }} onClick={() => setJeda(true)}><Pause aria-hidden="true" /> Jeda</button>
        <button type="button" className="game-ghost ark-tombol-kontrol" style={{ minHeight: 44 }} onClick={onExit}><LogOut aria-hidden="true" /> Keluar</button>
<button
          type="button"
          className="aia-icon-btn ark-tombol-kontrol"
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
      </div>

      {fase === 'soal' ? (
        <>
          <p className="game-hint">Ronde {idx + 1}: sampah ini masuk bak apa? <b>{terjawab ? '' : `${sisaWaktu} dtk`}</b></p>
          <div className="tb-soal-item" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, margin: '8px 0' }}>
            <img src={`/game/sampah/${rondeAktif.icon}.png`} alt={rondeAktif.name} width={96} height={96} draggable={false} />
            <strong>{rondeAktif.name}</strong>
          </div>
          <div className="game-options tb-bins" role="group" aria-label="Pilihan bak sampah">
            {BINS.map((bin, i) => {
              const state = terjawab ? (bin.id === rondeAktif.bin ? 'right' : i === pilihan ? 'wrong' : '') : ''
              return (
                <button
                  key={bin.id}
                  type="button"
                  className={`game-option tb-bin ${state}`}
                  style={{ borderColor: bin.color, borderWidth: 2 }}
                  disabled={terjawab}
                  onClick={() => jawab(i)}
                >
                  <svg viewBox="0 0 40 34" aria-hidden="true">
                    <path d="M6 6h28l-3 24a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3L6 6z" fill={bin.color} />
                    <rect x="4" y="2" width="32" height="6" rx="3" fill={gelapkan(bin.color)} />
                    <path d="M14 12v16M20 12v16M26 12v16" stroke="rgba(255,255,255,.45)" strokeWidth="2" fill="none" />
                  </svg>
                  <span>{bin.label}</span>
                </button>
              )
            })}
          </div>
          {terjawab && (
            <div className="game-explain" aria-live="polite">
              <p>
                <b>{jawabanBenar ? 'Benar! +10 poin.' : pilihan === null ? 'Waktu habis.' : 'Kurang tepat.'}</b>{' '}
                {rondeAktif.name} masuk bak {binAktif.label}.
                {jawabanBenar ? ' Kamu dapat satu lemparan.' : ' Tidak ada lemparan ronde ini.'}
              </p>
              <button className="game-play" type="button" style={{ minHeight: 44 }} onClick={lanjutDariSoal}>
                {jawabanBenar ? 'Lanjut lempar' : idx >= ronde.length - 1 ? 'Lihat hasil' : 'Soal berikutnya'}
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <p className="game-hint">Lempar <b>{rondeAktif.name}</b> ke bak <b>{binAktif.label}</b>. Pilih garis, seret sampahnya ke arah bak, lalu lepas untuk menembak.</p>
          <p className="tb-angin"><Wind aria-hidden="true" /> Angin: {angin === 0 ? 'tidak ada' : `ke ${angin > 0 ? 'kanan' : 'kiri'}, ${Math.abs(angin) >= 50 ? 'kencang' : Math.abs(angin) >= 25 ? 'sedang' : 'lemah'}`}</p>
          <div className="game-options tb-jarak-row" role="group" aria-label="Pilih garis lempar">
            {(Object.keys(JARAK) as Jarak[]).map((kunci) => (
              <button
                key={kunci}
                type="button"
                className={`game-option tb-jarak ${jarak === kunci ? 'aktif' : ''}`}
                disabled={lempar !== 'siap'}
                aria-pressed={jarak === kunci}
                onClick={() => setJarak(kunci)}
              >
                <b>{JARAK[kunci].label}</b><small>+{JARAK[kunci].poin} poin</small>
              </button>
            ))}
          </div>
          <div className="game-canvas-wrap">
            <canvas ref={canvas} width={W} height={H} className="game-canvas" aria-label="Area lemparan Trashketball" />
          </div>
          {lempar === 'masuk' && (
            <div className="game-explain" aria-live="polite">
              <p><b>Masuk! +{JARAK[jarak].poin} poin.</b></p>
              <button className="game-play" type="button" style={{ minHeight: 44 }} onClick={lanjutDariLempar}>
                {idx >= ronde.length - 1 ? 'Lihat hasil' : 'Soal berikutnya'}
              </button>
            </div>
          )}
          {lempar === 'meleset' && (
            <div className="game-explain" aria-live="polite">
              <p><b>Meleset.</b> Tidak ada poin tambahan ronde ini.</p>
              <button className="game-play" type="button" style={{ minHeight: 44 }} onClick={lanjutDariLempar}>
                {idx >= ronde.length - 1 ? 'Lihat hasil' : 'Soal berikutnya'}
              </button>
            </div>
          )}
          {lempar === 'siap' && (
            <p className="game-hint">Seret sampahnya ke arah bak, lalu lepas untuk menembak.</p>
          )}
        </>
      )}
    </section>
      {/* Layar main dua kotak: panel kanan berisi ubin gambar + judul +
          4 tombol (Jeda, Tanya, Suara, Keluar) — handler/state sama persis
          seperti di .game-controls; di desktop tombol .game-controls
          disembunyikan (CSS .ark-tombol-kontrol, termasuk tombol bisu) dan
          panel yang tampil; di HP panel disembunyikan dan tombol
          .game-controls yang tampil. Saat jeda, komponen ini diganti dialog
          Jeda (return terpisah) yang punya tombol Lanjutkan/Keluar sendiri. */}
      <aside className="ark-panel" aria-label="Panel permainan">
        <div className="ark-panel-gambar" aria-hidden="true">
          <Target />
        </div>
        <h2 className="ark-panel-judul">Trashketball</h2>
        <div className="ark-panel-tombol">
          <button type="button" className="game-play ark-panel-btn" onClick={() => setJeda(true)}><Pause aria-hidden="true" /> Jeda</button>
          <button type="button" className="game-ghost ark-panel-btn" onClick={() => setBantuan(true)} aria-label="Cara bermain">
            <span aria-hidden="true" className="ark-panel-tanya">?</span> Tanya
          </button>
          <button
            type="button"
            className="game-ghost ark-panel-btn"
            aria-label={save.muted ? 'Nyalakan suara' : 'Bisukan suara'}
            aria-pressed={save.muted}
            onClick={() => {
              const next = !save.muted
              dispatch({ type: 'SET_MUTED', muted: next })
              setSuaraMuted(next)
            }}
          >
            {save.muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />} Suara
          </button>
          <button type="button" className="game-ghost ark-panel-btn" onClick={onExit} aria-label="Keluar dari permainan"><LogOut aria-hidden="true" /> Keluar</button>
        </div>
      </aside>
      {bantuan && (
        <div className="ark-bantuan" role="dialog" aria-modal="true" aria-label="Cara bermain">
          <section className="game-stage ark-bantuan-kartu" aria-labelledby="trashketball-bantuan-judul">
            <h2 id="trashketball-bantuan-judul" className="game-judul">Cara bermain</h2>
            <CaraMainTrashketball />
            <div className="game-actions">
              <button type="button" className="game-play" onClick={() => setBantuan(false)}>Lanjutkan</button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
