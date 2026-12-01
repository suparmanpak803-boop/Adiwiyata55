'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Coins, Info, ListChecks, LogOut, Pause, Play, Target, Timer } from 'lucide-react'
import { BINS, WASTE_ITEMS, type Bin } from '@/lib/waste-items'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { BATAS_KOIN_ARKADE_HARIAN, koinArkadeDiberikan, koinTrashketball, tanggalHariIni } from '@/lib/apa-itu-adiwiyata/arkade'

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
function useGameSound() {
  const ctxRef = useRef<AudioContext | null>(null)
  const mutedRef = useRef(false)
  const [muted, setMuted] = useState(false)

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
  const toggleMuted = useCallback(() => {
    const next = !mutedRef.current
    mutedRef.current = next
    setMuted(next)
  }, [])

  return { muted, toggleMuted, playBenar, playSalah, playMasuk, playStart, playEnd }
}

/**
 * Trashketball — game arkade di dunia kampanye, dibuka lewat NPC Kak Bimo.
 * 10 ronde: jawab bak sampah yang benar (+10 poin), lalu lempar bola kertas
 * ke bak itu dari garis Dekat (+10), Sedang (+20), atau Jauh (+30).
 * Skor diubah jadi Koin Hijau oleh runner lewat onFinished, dan skor
 * terbaik tersimpan di save kampanye.
 */
export function Trashketball({ onExit, onFinished }: { onExit: () => void; onFinished: (score: number) => void }) {
  const { save } = useCampaign()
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
  const sound = useGameSound()

  const rondeAktif = ronde[idx]
  const binAktif = rondeAktif ? BINS.find((b) => b.id === rondeAktif.bin) : undefined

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

  // Hitung mundur soal; habis -> dianggap salah.
  useEffect(() => {
    if (stage !== 'main' || fase !== 'soal' || terjawab || jeda || !ronde.length) return
    const timer = window.setInterval(() => {
      setSisaWaktu((sisa) => Math.max(0, sisa - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [stage, fase, terjawab, jeda, idx, ronde.length])

  useEffect(() => {
    if (stage === 'main' && fase === 'soal' && !terjawab && !jeda && ronde.length && sisaWaktu <= 0) jawab(null)
  }, [stage, fase, terjawab, jeda, ronde.length, sisaWaktu, jawab])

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
    const mulaiX = JARAK[jarak].x
    const mulaiY = 396
    const bola: { x: number; y: number; vx: number; vy: number } = { x: mulaiX, y: mulaiY, vx: 0, vy: 0 }
    const seret = { aktif: false, x: 0, y: 0 }
    let status: 'siap' | 'terbang' | 'masuk' | 'meleset' = 'siap'
    let raf = 0
    let lastFrame = performance.now()
    let waktuTerbang = 0

    const keKanavas = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect()
      return { x: ((event.clientX - rect.left) * W) / rect.width, y: ((event.clientY - rect.top) * H) / rect.height }
    }
    const kecepatanSeret = () => {
      // Pengali 5,5 (bukan 4,5): simulasi menunjukkan garis Jauh tidak
      // mungkin tercapai dengan 4,5 walau seretan maksimal.
      const vx = (bola.x - seret.x) * 5.5
      const vy = (bola.y - seret.y) * 5.5
      const besar = Math.hypot(vx, vy)
      if (besar > 1050) return { vx: (vx / besar) * 1050, vy: (vy / besar) * 1050 }
      return { vx, vy }
    }

    const selesaikanLemparan = (hasil: 'masuk' | 'meleset') => {
      status = hasil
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

    const down = (event: PointerEvent) => {
      if (status !== 'siap') return
      const p = keKanavas(event)
      if (Math.hypot(p.x - bola.x, p.y - bola.y) > 48) return
      seret.aktif = true
      seret.x = p.x
      seret.y = p.y
      el.setPointerCapture(event.pointerId)
    }
    const move = (event: PointerEvent) => {
      if (!seret.aktif) return
      const p = keKanavas(event)
      seret.x = p.x
      seret.y = p.y
    }
    const up = (event: PointerEvent) => {
      if (!seret.aktif) return
      seret.aktif = false
      if (status !== 'siap') return
      const p = keKanavas(event)
      if (Math.hypot(p.x - bola.x, p.y - bola.y) < 12) return
      const v = kecepatanSeret()
      bola.vx = v.vx
      bola.vy = v.vy
      status = 'terbang'
      setLempar('terbang')
      waktuTerbang = 0
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)

    const gambarBak = () => {
      ctx.fillStyle = binAktif.color
      ctx.beginPath()
      ctx.moveTo(BIN_X + 2, BIN_ATAS)
      ctx.lineTo(BIN_X + BIN_LEBAR - 2, BIN_ATAS)
      ctx.lineTo(BIN_X + BIN_LEBAR - 8, BIN_ATAS + BIN_TINGGI)
      ctx.lineTo(BIN_X + 8, BIN_ATAS + BIN_TINGGI)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.35)'
      ctx.fillRect(BIN_X, BIN_ATAS - 6, BIN_LEBAR, 8)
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
    const gambar = () => {
      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = '#e8f1e3'; ctx.fillRect(0, 0, W, H)
      ctx.fillStyle = '#c4d6b4'; ctx.fillRect(0, LANTAI_Y, W, H - LANTAI_Y)
      // Penanda garis lempar: 1 dekat, 2 sedang, 3 jauh.
      ctx.font = '700 11px sans-serif'
      ctx.textAlign = 'center'
      for (const [kunci, info] of Object.entries(JARAK) as [Jarak, (typeof JARAK)[Jarak]][]) {
        ctx.strokeStyle = kunci === jarak ? '#26301f' : '#8aa184'
        ctx.lineWidth = kunci === jarak ? 2.5 : 1.5
        ctx.setLineDash([4, 4])
        ctx.beginPath(); ctx.moveTo(info.x, LANTAI_Y - 52); ctx.lineTo(info.x, LANTAI_Y); ctx.stroke()
        ctx.setLineDash([])
        ctx.fillStyle = kunci === jarak ? '#26301f' : '#5c7052'
        ctx.fillText(`${info.poin / 10}`, info.x, LANTAI_Y - 58)
      }
      gambarBak()
      // Sosok pelempar sederhana di garis lempar.
      ctx.fillStyle = '#26301f'
      ctx.beginPath(); ctx.arc(mulaiX, 386, 7, 0, Math.PI * 2); ctx.fill()
      ctx.fillRect(mulaiX - 3, 393, 6, 26)
      if (seret.aktif && status === 'siap') {
        // Garis bidik + prediksi lintasan (titik-titik).
        ctx.strokeStyle = '#26301f'
        ctx.lineWidth = 1.5
        ctx.setLineDash([3, 4])
        ctx.beginPath(); ctx.moveTo(bola.x, bola.y); ctx.lineTo(seret.x, seret.y); ctx.stroke()
        ctx.setLineDash([])
        const v = kecepatanSeret()
        let px = bola.x, py = bola.y, pvx = v.vx, pvy = v.vy
        ctx.fillStyle = 'rgba(38,48,31,0.55)'
        for (let i = 0; i < 26; i += 1) {
          pvx += 0
          pvy += G / 30
          px += pvx / 30
          py += pvy / 30
          if (py > LANTAI_Y || px < 0 || px > W) break
          if (i % 2 === 0) { ctx.beginPath(); ctx.arc(px, py, 2.5, 0, Math.PI * 2); ctx.fill() }
        }
      }
      // Bola yang masuk digambar mengintip dari bibir bak, bukan menimpa
      // badan bak (bak digambar sebelum bola).
      if (status === 'masuk') gambarBola(BIN_X + BIN_LEBAR / 2, BIN_ATAS - 2)
      else gambarBola(bola.x, bola.y)
    }

    const frame = (now: number) => {
      const dt = Math.min(0.033, (now - lastFrame) / 1000)
      lastFrame = now
      if (status === 'terbang') {
        waktuTerbang += dt
        const sebelumX = bola.x
        bola.vy += G * dt
        bola.x += bola.vx * dt
        bola.y += bola.vy * dt
        // Mulut bak: masuk dari atas dengan kecepatan turun -> gol.
        if (
          bola.vy > 0 &&
          bola.x > BIN_X + 4 && bola.x < BIN_X + BIN_LEBAR - 4 &&
          bola.y > BIN_ATAS - 4 && bola.y < BIN_ATAS + 12
        ) {
          bola.x = BIN_X + BIN_LEBAR / 2
          bola.y = BIN_ATAS + 30
          selesaikanLemparan('masuk')
        } else if (
          bola.x + BOLA_R > BIN_X && bola.x - BOLA_R < BIN_X + BIN_LEBAR &&
          bola.y + BOLA_R > BIN_ATAS && bola.y - BOLA_R < BIN_ATAS + BIN_TINGGI
        ) {
          // Pantul sisi bak.
          if (sebelumX + BOLA_R <= BIN_X) { bola.x = BIN_X - BOLA_R; bola.vx = -bola.vx * 0.35 }
          else if (sebelumX - BOLA_R >= BIN_X + BIN_LEBAR) { bola.x = BIN_X + BIN_LEBAR + BOLA_R; bola.vx = -bola.vx * 0.35 }
          else { bola.y = BIN_ATAS - BOLA_R; bola.vy = -Math.abs(bola.vy) * 0.3 }
        } else if (bola.y + BOLA_R >= LANTAI_Y) {
          bola.y = LANTAI_Y - BOLA_R
          if (Math.abs(bola.vy) < 60) selesaikanLemparan('meleset')
          else { bola.vy = -bola.vy * 0.45; bola.vx *= 0.7 }
        } else if (bola.x < BOLA_R || bola.x > W - BOLA_R || bola.y < BOLA_R) {
          if (bola.x < BOLA_R) { bola.x = BOLA_R; bola.vx = -bola.vx * 0.4 }
          if (bola.x > W - BOLA_R) { bola.x = W - BOLA_R; bola.vx = -bola.vx * 0.4 }
          if (bola.y < BOLA_R) { bola.y = BOLA_R; bola.vy = Math.abs(bola.vy) * 0.4 }
        }
        if (status === 'terbang' && waktuTerbang > 6) selesaikanLemparan('meleset')
      }
      gambar()
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
    }
  }, [stage, fase, idx, jarak, rondeAktif, binAktif, sound.playMasuk, sound.playSalah])

  if (stage === 'judul') {
    return (
      <section className="game-stage" aria-labelledby="trashketball-judul">
        <div className="game-ikon-judul" aria-hidden="true"><Target /></div>
        <h2 id="trashketball-judul" className="game-judul">Trashketball</h2>
        <p className="game-hint">Jawab bak sampah yang benar, lalu lempar bola kertas ke bak itu. Makin jauh garis lemparnya, makin besar poinnya.</p>
        <div className="game-fakta">
          <div className="game-fakta-chip"><ListChecks aria-hidden="true" />10<span>ronde</span></div>
          <div className="game-fakta-chip"><Timer aria-hidden="true" />15 dtk<span>per soal</span></div>
          <div className="game-fakta-chip"><Coins aria-hidden="true" />maks +30<span>koin per main</span></div>
        </div>
        <ul className="game-aturan">
          <li><Info aria-hidden="true" /><span>Jawaban benar +10 poin dan membuka satu lemparan. Garis Dekat +10, Sedang +20, Jauh +30 kalau bola masuk.</span></li>
          <li><Target aria-hidden="true" /><span>Seret bola kertas ke belakang lalu lepas untuk melempar. Titik-titik menunjukkan arah lemparanmu.</span></li>
        </ul>
        <div className="game-actions game-actions--tumpuk">
          <button type="button" className="game-play" style={{ minHeight: 44 }} onClick={mulai}><Play aria-hidden="true" /> Mulai main</button>
          <button type="button" className="game-ghost" style={{ minHeight: 44 }} onClick={onExit}><LogOut aria-hidden="true" /> Kembali ke dunia</button>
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
    <section className="game-stage">
      <div className="game-hud">
        <span>Ronde <b>{idx + 1}/{JUMLAH_RONDE}</b></span>
        <span>Skor <b>{skor}</b></span>
        <span>Benar <b>{benar}</b></span>
        <span>Masuk <b>{masuk}</b></span>
      </div>
      <div className="game-controls">
        <button type="button" className="game-play" style={{ minHeight: 44 }} onClick={() => setJeda(true)}><Pause aria-hidden="true" /> Jeda</button>
        <button type="button" className="game-ghost" style={{ minHeight: 44 }} onClick={onExit}><LogOut aria-hidden="true" /> Keluar</button>
        <button type="button" className="game-ghost" style={{ minHeight: 44 }} onClick={sound.toggleMuted} aria-pressed={sound.muted}>{sound.muted ? 'Suara mati' : 'Suara nyala'}</button>
      </div>

      {fase === 'soal' ? (
        <>
          <p className="game-hint">Ronde {idx + 1}: sampah ini masuk bak apa? <b>{terjawab ? '' : `${sisaWaktu} dtk`}</b></p>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, margin: '8px 0' }}>
            <img src={`/game/sampah/${rondeAktif.icon}.png`} alt={rondeAktif.name} width={96} height={96} draggable={false} />
            <strong>{rondeAktif.name}</strong>
          </div>
          <div className="game-options" role="group" aria-label="Pilihan bak sampah">
            {BINS.map((bin, i) => {
              const state = terjawab ? (bin.id === rondeAktif.bin ? 'right' : i === pilihan ? 'wrong' : '') : ''
              return (
                <button
                  key={bin.id}
                  type="button"
                  className={`game-option ${state}`}
                  style={{ borderColor: bin.color, borderWidth: 2 }}
                  disabled={terjawab}
                  onClick={() => jawab(i)}
                >
                  {bin.label}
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
          <p className="game-hint">Pilih garis lempar, lalu seret bola kertas ke belakang dan lepas. Bak target: <b>{binAktif.label}</b>.</p>
          <div className="game-options" role="group" aria-label="Pilih garis lempar" style={{ display: 'flex', flexDirection: 'row', gap: 8 }}>
            {(Object.keys(JARAK) as Jarak[]).map((kunci) => (
              <button
                key={kunci}
                type="button"
                className="game-option"
                style={{ flex: 1, borderWidth: 2, borderColor: jarak === kunci ? '#26301f' : '#c8d2c0', background: jarak === kunci ? '#fff8e1' : undefined }}
                disabled={lempar !== 'siap'}
                aria-pressed={jarak === kunci}
                onClick={() => setJarak(kunci)}
              >
                {JARAK[kunci].label} +{JARAK[kunci].poin}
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
            <p className="game-hint">Seret bola kertasnya, lalu lepas untuk melempar.</p>
          )}
        </>
      )}
    </section>
  )
}
