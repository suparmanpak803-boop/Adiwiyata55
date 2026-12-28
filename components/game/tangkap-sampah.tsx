'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Heart, LogOut, MoveHorizontal, Pause, Play, Target, Timer, Volume2, VolumeX, Zap } from 'lucide-react'
import { BINS, WASTE_ITEMS, type Bin } from '@/lib/waste-items'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { BATAS_KOIN_ARKADE_HARIAN, koinArkadeDiberikan, koinTangkapSampah, tanggalHariIni } from '@/lib/apa-itu-adiwiyata/arkade'
import { setSuaraMuted } from './apa-itu-adiwiyata/suara'

const W = 360, H = 480, BASKET_W = 84, BASKET_Y = H - 34
const DURASI_DETIK = 60
const IKON = 46
type Falling = { x: number; y: number; vy: number; name: string; bin: Bin; icon: string }

// Ikon sampah (PNG transparan di public/game/sampah/) dimuat sekali dan
// dipakai ulang tiap frame; kalau ada yang gagal dimuat, gambar jatuh
// kembali ke pil putih + teks seperti sebelumnya, jadi game tidak rusak.
const ikonCache = new Map<string, HTMLImageElement>()
function muatIkon(nama: string): HTMLImageElement | null {
  const siap = ikonCache.get(nama)
  if (siap) return siap
  if (typeof window === 'undefined') return null
  const img = new Image()
  img.src = `/game/sampah/${nama}.png`
  ikonCache.set(nama, img)
  return img
}

// Gelapkan warna hex untuk bibir bak (SVG mini + kanvas) — sama seperti
// trashketball.tsx.
function gelapkan(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  const r = Math.max(0, Math.round(((n >> 16) & 255) * 0.72))
  const g = Math.max(0, Math.round(((n >> 8) & 255) * 0.72))
  const b = Math.max(0, Math.round((n & 255) * 0.72))
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
}

// Bak mini (SVG): badan trapezoid + bibir lebih gelap + rusuk — dipakai
// di baris 5 bak layar judul dan pil target, mengikuti trashketball.
function BakMini({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 40 34" aria-hidden="true">
      <path d="M6 6h28l-3 24a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3L6 6z" fill={color} />
      <rect x="4" y="2" width="32" height="6" rx="3" fill={gelapkan(color)} />
      <path d="M14 12v16M20 12v16M26 12v16" stroke="rgba(255,255,255,.45)" strokeWidth="2" fill="none" />
    </svg>
  )
}

// Suara dibuat dengan Web Audio API (tanpa file audio): nada pendek untuk
// tangkapan benar, bunyi rendah untuk salah, dan jingle saat mulai/selesai.
// AudioContext dibuat malas (lazy) saat interaksi pertama pengguna, jadi
// tidak ada suara sebelum pengguna menekan tombol.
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

  const playCatch = useCallback(() => { beep(660, 0.1); beep(880, 0.14, 'sine', 0.08) }, [beep])
  const playFail = useCallback(() => { beep(180, 0.22, 'sawtooth', 0, 0.1) }, [beep])
  const playStart = useCallback(() => { beep(523, 0.1); beep(659, 0.1, 'sine', 0.09); beep(784, 0.16, 'sine', 0.18) }, [beep])
  const playEnd = useCallback(() => { beep(392, 0.14); beep(330, 0.14, 'sine', 0.12); beep(262, 0.24, 'sine', 0.24) }, [beep])
  return { playCatch, playFail, playStart, playEnd }
}

/**
 * Tangkap Sampah — game arkade di dunia kampanye, dibuka lewat NPC Kak Yoga.
 * Sesi sepenuhnya lokal (tanpa server): skor diubah jadi Koin Hijau oleh
 * runner lewat onFinished, dan skor terbaik tersimpan di save kampanye.
 */

/**
 * Daftar cara main — dipakai APA ADANYA di layar judul dan di overlay
 * bantuan panel kiri, supaya isinya selalu sama (satu sumber, bukan
 * dua salinan teks).
 */
function CaraMainTangkapSampah() {
  return (
    <>
      <div className="tg-bak-row" aria-label="Lima bak sampah">
        {BINS.map((b) => (
          <span key={b.id} className="tg-bak-chip" style={{ borderColor: b.color }}><BakMini color={b.color} />{b.label}</span>
        ))}
      </div>
      <div className="game-fakta tg-fakta">
        <div className="game-fakta-chip"><Target aria-hidden="true" />Tangkap<span>jenis di keranjang</span></div>
        <div className="game-fakta-chip"><Heart aria-hidden="true" />3<span>nyawa</span></div>
        <div className="game-fakta-chip"><Timer aria-hidden="true" />60 dtk<span>waktu main</span></div>
      </div>
      <ul className="game-aturan">
        <li><MoveHorizontal aria-hidden="true" /><span>Geser keranjang dengan mouse, sentuhan, atau tombol panah kiri dan kanan.</span></li>
        <li><Zap aria-hidden="true" /><span>Tangkapan beruntun menambah skor makin besar. Salah tangkap atau sampah yang diminta lolos mengurangi 1 nyawa.</span></li>
      </ul>
    </>
  )
}
export function TangkapSampah({ onExit, onFinished }: { onExit: () => void; onFinished: (score: number) => void }) {
  const { save, dispatch } = useCampaign()
  const canvas = useRef<HTMLCanvasElement>(null)
  const [hud, setHud] = useState({ score: 0, lives: 3, bin: BINS[0].label, left: DURASI_DETIK })
  const [stage, setStage] = useState<'judul' | 'main' | 'selesai'>('judul')
  const [paused, setPaused] = useState(false)
  // Overlay bantuan panel kiri: game dijeda selama overlay terbuka
  // (jeda()/lanjut() yang sama); bantuanSaatJeda mengingat apakah game
  // memang sudah dijeda sebelum bantuan dibuka, supaya menutup bantuan
  // tidak malah melanjutkan game yang tadinya dijeda.
  const [bantuan, setBantuan] = useState(false)
  const [bantuanSaatJeda, setBantuanSaatJeda] = useState(false)
  const [skorAkhir, setSkorAkhir] = useState(0)
  const [terbaikLama, setTerbaikLama] = useState(0)
  // F13: koin yang benar-benar diberikan (dijepit batas harian) + yang
  // diminta — dijepret saat selesai dari save SEBELUM hadiah runner,
  // supaya angka di layar hasil sama dengan yang masuk ke saldo.
  const [koinHasil, setKoinHasil] = useState<{ diminta: number; diberikan: number } | null>(null)
  const pausedRef = useRef(false)
  const rondeRef = useRef(0)
  const [ronde, setRonde] = useState(0)
  const selesaiRef = useRef(false)
  const onFinishedRef = useRef(onFinished)
  onFinishedRef.current = onFinished
  const saveRef = useRef(save)
  saveRef.current = save
  const sound = useGameSound(save.muted)
  // Bak aktif untuk pil target di area main (dicari dari label HUD).
  const binAktif = BINS.find((b) => b.label === hud.bin) ?? BINS[0]

  // Panaskan cache ikon begitu layar game dibuka, supaya ronde pertama
  // sudah menampilkan gambar, bukan pil teks.
  useEffect(() => {
    for (const item of WASTE_ITEMS) muatIkon(item.icon)
    for (const b of BINS) muatIkon(b.contoh)
  }, [])

  // Selesai lokal: dipanggil tepat satu kali per ronde — simpan skor akhir,
  // tampilkan layar hasil, dan beri tahu runner (koin + rekor terbaik).
  const finishLocal = useCallback((score: number) => {
    if (selesaiRef.current) return
    selesaiRef.current = true
    setTerbaikLama(saveRef.current.arkade?.tangkap ?? 0)
    const koinDiminta = koinTangkapSampah(score)
    setKoinHasil({
      diminta: koinDiminta,
      diberikan: koinArkadeDiberikan(
        koinDiminta,
        saveRef.current.arkadeTanggal ?? null,
        saveRef.current.arkadeKoinHariIni ?? 0,
        tanggalHariIni(),
      ),
    })
    setSkorAkhir(score)
    sound.playEnd()
    setStage('selesai')
    onFinishedRef.current(score)
  }, [sound.playEnd])

  const mulaiMain = () => {
    sound.playStart()
    selesaiRef.current = false
    pausedRef.current = false
    setPaused(false)
    rondeRef.current += 1
    setRonde(rondeRef.current)
    setStage('main')
  }
  const jeda = () => { pausedRef.current = true; setPaused(true) }
  const lanjut = () => { pausedRef.current = false; setPaused(false) }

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
    mulaiMain()
  }
  const onKeyDownJudulRef = useRef(onKeyDownJudul)
  onKeyDownJudulRef.current = onKeyDownJudul
  useEffect(() => {
    if (stage !== 'judul') return
    const h = (e: KeyboardEvent) => onKeyDownJudulRef.current(e)
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }, [stage])

  useEffect(() => {
    if (stage !== 'main') return
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return
    let startTime = Date.now()
    let basketX = W / 2, direction = 0, activeIndex = Math.floor(Math.random() * BINS.length)
    let nextBinAt = 15, nextSpawn = 0.6, lastFrame = performance.now()
    let score = 0, streak = 0, lives = 3, ended = false, raf = 0
    const items: Falling[] = []
    setHud({ score: 0, lives: 3, bin: BINS[activeIndex].label, left: DURASI_DETIK })

    const fail = () => {
      sound.playFail()
      streak = 0; lives -= 1
      setHud((h) => ({ ...h, lives }))
      if (lives <= 0) end()
    }
    const end = () => { if (ended) return; ended = true; cancelAnimationFrame(raf); finishLocal(score) }

    const move = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect()
      basketX = Math.min(W - BASKET_W / 2, Math.max(BASKET_W / 2, ((event.clientX - rect.left) * W) / rect.width))
    }
    const keyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') { direction = -1; event.preventDefault() }
      if (event.key === 'ArrowRight') { direction = 1; event.preventDefault() }
    }
    const keyUp = (event: KeyboardEvent) => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') direction = 0 }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerdown', move)
    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)

    const draw = () => {
      const active = BINS[activeIndex]
      ctx.clearRect(0, 0, W, H)
      // Adegan luar ruangan (langit + matahari + awan + pohon + rumput),
      // bukan latar hijau datar. Strip warna target 6px di atas tetap.
      const langit = ctx.createLinearGradient(0, 0, 0, 440)
      langit.addColorStop(0, '#b7e2ee')
      langit.addColorStop(1, '#eef7e6')
      ctx.fillStyle = langit
      ctx.fillRect(0, 0, W, 440)
      ctx.fillStyle = 'rgba(242,183,5,0.25)'
      ctx.beginPath(); ctx.arc(312, 52, 34, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#f2b705'
      ctx.beginPath(); ctx.arc(312, 52, 26, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.92)'
      ctx.beginPath(); ctx.ellipse(70, 62, 34, 12, 0, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.ellipse(92, 54, 24, 10, 0, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.ellipse(200, 40, 28, 10, 0, 0, Math.PI * 2); ctx.fill()
      // Pohon di tepi kiri.
      ctx.fillStyle = '#7a5a3a'
      ctx.fillRect(14, 408, 6, 32)
      ctx.fillStyle = '#4d8a4f'
      ctx.beginPath(); ctx.arc(17, 392, 26, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#5d9b52'
      ctx.beginPath(); ctx.arc(34, 402, 18, 0, Math.PI * 2); ctx.fill()
      // Rumput di bawah + bunga kecil.
      ctx.fillStyle = '#5d9b52'
      ctx.fillRect(0, 440, W, H - 440)
      ctx.fillStyle = 'rgba(255,255,255,0.85)'
      ctx.fillRect(0, 440, W, 4)
      ctx.fillStyle = '#ffffff'
      for (const [fx, fy] of [[30, 462], [36, 459], [24, 459], [330, 465], [336, 462], [324, 462]] as const) {
        ctx.beginPath(); ctx.arc(fx, fy, 3, 0, Math.PI * 2); ctx.fill()
      }
      ctx.fillStyle = active.color; ctx.fillRect(0, 0, W, 6)
      ctx.font = '600 11px sans-serif'; ctx.textAlign = 'center'
      for (const item of items) {
        const color = BINS.find((b) => b.id === item.bin)?.color ?? '#555'
        const img = muatIkon(item.icon)
        if (img && img.complete && img.naturalWidth > 0) {
          // Gambar ikon + nama kecil di bawahnya di atas pil putih
          // (zona tangkap tetap di tengah ikon, sama seperti sebelumnya).
          ctx.drawImage(img, item.x - IKON / 2, item.y - IKON / 2, IKON, IKON)
          ctx.font = '700 10px sans-serif'
          const namaW = ctx.measureText(item.name).width + 16
          ctx.fillStyle = '#ffffff'
          ctx.beginPath(); ctx.roundRect(item.x - namaW / 2, item.y + IKON / 2 + 4, namaW, 16, 8); ctx.fill()
          ctx.fillStyle = '#1d2b1d'
          ctx.fillText(item.name, item.x, item.y + IKON / 2 + 15)
          ctx.font = '600 11px sans-serif'
          continue
        }
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = color; ctx.lineWidth = 2
        ctx.beginPath(); ctx.roundRect(item.x - 50, item.y - 12, 100, 24, 8); ctx.fill(); ctx.stroke()
        ctx.fillStyle = '#1d2b1d'; ctx.fillText(item.name, item.x, item.y + 4)
      }
      // Keranjang sebagai bak berlabel (bukan bilah datar): mulut bak di
      // BASKET_Y dan lebar BASKET_W TIDAK berubah, jadi zona tangkap
      // (BASKET_Y - 12 s.d. BASKET_Y + 10) tetap sama persis.
      ctx.fillStyle = 'rgba(0,0,0,0.12)'
      ctx.beginPath(); ctx.ellipse(basketX, BASKET_Y + 30, 52, 6, 0, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = active.color
      ctx.beginPath()
      ctx.moveTo(basketX - BASKET_W / 2, BASKET_Y)
      ctx.lineTo(basketX + BASKET_W / 2, BASKET_Y)
      ctx.lineTo(basketX + BASKET_W / 2 - 6, H - 6)
      ctx.lineTo(basketX - BASKET_W / 2 + 6, H - 6)
      ctx.closePath()
      ctx.fill()
      // Rusuk bak.
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'
      ctx.lineWidth = 3
      for (const dx of [-21, 0, 21]) {
        ctx.beginPath()
        ctx.moveTo(basketX + dx, BASKET_Y + 8)
        ctx.lineTo(basketX + dx - 2, H - 12)
        ctx.stroke()
      }
      // Bibir bak lebih gelap dari badannya.
      ctx.fillStyle = gelapkan(active.color)
      ctx.beginPath(); ctx.roundRect(basketX - BASKET_W / 2 - 4, BASKET_Y - 6, BASKET_W + 8, 10, 5); ctx.fill()
      // Label bak di atas pil putih + teks gelap (seperti item jatuh):
      // teks putih 11px di atas warna bak gagal AA (mis. Kertas 2,93:1).
      ctx.font = '700 10px sans-serif'
      const labelW = ctx.measureText(active.label.toUpperCase()).width + 14
      ctx.fillStyle = '#ffffff'
      ctx.beginPath(); ctx.roundRect(basketX - labelW / 2, BASKET_Y + 8, labelW, 16, 8); ctx.fill()
      ctx.fillStyle = '#1d2b1d'; ctx.fillText(active.label.toUpperCase(), basketX, BASKET_Y + 20)
    }

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastFrame) / 1000)
      lastFrame = now
      if (pausedRef.current) {
        // Jeda: bekukan jam permainan (geser startTime sebesar waktu yang
        // berlalu) lalu gambar ulang tanpa mengubah apa pun.
        startTime += dt * 1000
        draw()
        raf = requestAnimationFrame(frame)
        return
      }
      const elapsed = (Date.now() - startTime) / 1000
      if (elapsed >= DURASI_DETIK) return end()
      if (elapsed >= nextBinAt) {
        let next = activeIndex
        while (next === activeIndex) next = Math.floor(Math.random() * BINS.length)
        activeIndex = next; nextBinAt += 15
        setHud((h) => ({ ...h, bin: BINS[activeIndex].label }))
      }
      const active = BINS[activeIndex]
      if (elapsed >= nextSpawn) {
        const matching = WASTE_ITEMS.filter((i) => i.bin === active.id), other = WASTE_ITEMS.filter((i) => i.bin !== active.id)
        const pool = Math.random() < 0.5 ? matching : other
        const item = pool[Math.floor(Math.random() * pool.length)]
        items.push({ x: 50 + Math.random() * (W - 100), y: -30, vy: Math.min(300, 110 + elapsed * 3), name: item.name, bin: item.bin, icon: item.icon })
        nextSpawn = elapsed + Math.max(0.9, 1.5 - elapsed / 90)
      }
      basketX = Math.min(W - BASKET_W / 2, Math.max(BASKET_W / 2, basketX + direction * 300 * dt))

      for (let i = items.length - 1; i >= 0; i -= 1) {
        const item = items[i]
        item.y += item.vy * dt
        const caught = item.y >= BASKET_Y - 12 && item.y <= BASKET_Y + 10 && Math.abs(item.x - basketX) < BASKET_W / 2 + 28
        if (caught) {
          items.splice(i, 1)
          if (item.bin === active.id) {
            streak += 1; score += 10 + Math.min(streak - 1, 5) * 2
            sound.playCatch()
            setHud((h) => ({ ...h, score }))
          } else fail()
        } else if (item.y > H + 46) {
          items.splice(i, 1)
          if (item.bin === active.id) fail()
        }
        if (ended) return
      }

      draw()
      setHud((h) => { const left = Math.max(0, Math.ceil(DURASI_DETIK - elapsed)); return h.left === left ? h : { ...h, left } })
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      ended = true; cancelAnimationFrame(raf)
      el.removeEventListener('pointermove', move); el.removeEventListener('pointerdown', move)
      window.removeEventListener('keydown', keyDown); window.removeEventListener('keyup', keyUp)
    }
  }, [stage, ronde, finishLocal, sound.playCatch, sound.playFail])

  if (stage === 'judul') {
    return (
      <section className="game-stage tg-stage" aria-labelledby="tangkap-judul">
        <span className="tg-kicker">ARKADE · SEKOLAH HIJAU NUSANTARA</span>
        <h2 id="tangkap-judul" className="tg-judul">TANGKAP<br /><em>SAMPAH</em></h2>
        <p className="game-hint">Tangkap sampah yang jatuh dan masukkan ke bak yang tepat sebelum waktu habis.</p>
        <CaraMainTangkapSampah />
        <div className="game-actions game-actions--tumpuk">
          <button type="button" className="game-play tg-btn" onClick={mulaiMain}><Play aria-hidden="true" /> Mulai main</button>
          <button type="button" className="game-ghost tg-btn" onClick={onExit}><ArrowLeft aria-hidden="true" /> Kembali ke dunia</button>
        </div>
      </section>
    )
  }

  if (stage === 'selesai') {
    const rekorBaru = skorAkhir > terbaikLama
    return (
      <section className="game-stage" aria-labelledby="tangkap-selesai">
        <h2 id="tangkap-selesai">Permainan selesai</h2>
        <p className="game-big">Skor {skorAkhir}</p>
        <p className="game-hint">Kamu mendapat <b>+{koinHasil?.diberikan ?? 0} Koin Hijau</b>.</p>
        {koinHasil && koinHasil.diberikan < koinHasil.diminta && (
          <p className="game-hint">Batas harian arkade tercapai ({BATAS_KOIN_ARKADE_HARIAN} Koin Hijau/hari). Coba lagi besok.</p>
        )}
        <p className="game-hint">
          Rekor terbaik: <b>{Math.max(terbaikLama, skorAkhir)}</b>
          {rekorBaru && ' — Rekor baru!'}
        </p>
        <div className="game-actions game-actions--tumpuk">
          <button type="button" className="game-play" style={{ minHeight: 44 }} onClick={mulaiMain}><Play aria-hidden="true" /> Main lagi</button>
          <button type="button" className="game-ghost" style={{ minHeight: 44 }} onClick={onExit}><ArrowLeft aria-hidden="true" /> Kembali ke dunia</button>
        </div>
      </section>
    )
  }

  return (
    <div className="ark-bingkai">
      {/* Layar main dua kotak: panel kiri berisi ubin gambar (bak sampah
          yang sedang jadi target) + judul + 4 tombol (Jeda, Tanya, Suara,
          Keluar) — handler/state sama persis seperti di .game-controls.
          Panel dirender SEBELUM stage supaya urutan tab keyboard sama
          dengan urutan visual (kiri ke kanan di desktop, atas ke bawah
          di HP). Tombol .game-controls disembunyikan di semua lebar (CSS
          .ark-tombol-kontrol, termasuk tombol bisu) dan panel yang tampil;
          di HP panel jadi strip horizontal di atas stage. Overlay Jeda
          tetap di dalam .game-canvas-wrap, menempel kanvas. */}
      <aside className="ark-panel" aria-label="Panel permainan">
        <div className="ark-panel-gambar" aria-hidden="true">
          <BakMini color={binAktif.color} />
        </div>
        <h2 className="ark-panel-judul">Tangkap Sampah</h2>
        <div className="ark-panel-tombol">
          {paused
            ? <button type="button" className="tg-mini tg-mini-utama ark-panel-btn" onClick={lanjut}><Play aria-hidden="true" /> Lanjutkan</button>
            : <button type="button" className="tg-mini tg-mini-utama ark-panel-btn" onClick={jeda}><Pause aria-hidden="true" /> Jeda</button>}
          <button
            type="button"
            className="tg-mini ark-panel-btn"
            onClick={() => {
              setBantuanSaatJeda(paused)
              if (!paused) jeda()
              setBantuan(true)
            }}
            aria-label="Cara bermain"
          >
            <span aria-hidden="true" className="ark-panel-tanya">?</span> Tanya
          </button>
          <button
            type="button"
            className="tg-mini ark-panel-btn"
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
          <button type="button" className="tg-mini ark-panel-btn" onClick={onExit} aria-label="Keluar dari permainan"><LogOut aria-hidden="true" /> Keluar</button>
        </div>
      </aside>
      {bantuan && (
        <div className="ark-bantuan" role="dialog" aria-modal="true" aria-label="Cara bermain">
          <section className="game-stage ark-bantuan-kartu" aria-labelledby="tangkap-bantuan-judul">
            <h2 id="tangkap-bantuan-judul" className="game-judul">Cara bermain</h2>
            <CaraMainTangkapSampah />
            <div className="game-actions">
              <button
                type="button"
                className="game-play"
                onClick={() => {
                  setBantuan(false)
                  if (!bantuanSaatJeda) lanjut()
                }}
              >
                Lanjutkan
              </button>
            </div>
          </section>
        </div>
      )}
    <section className="game-stage tg-stage">
      <div className="game-hud tg-hud">
        <span className="skor">Skor <b>{hud.score}</b></span>
        <span className="nyawa">Nyawa <b>{hud.lives}</b></span>
        <span>Waktu <b>{hud.left} dtk</b></span>
      </div>
      <p className="tg-target" style={{ borderColor: binAktif.color, background: `color-mix(in srgb, ${binAktif.color} 16%, #ffffff)` }}>
        <BakMini color={binAktif.color} /> Tangkap: {binAktif.label}
      </p>
      <div className="game-controls">
        {paused
          ? <button type="button" className="tg-mini tg-mini-utama ark-tombol-kontrol" onClick={lanjut}><Play aria-hidden="true" /> Lanjutkan</button>
          : <button type="button" className="tg-mini tg-mini-utama ark-tombol-kontrol" onClick={jeda}><Pause aria-hidden="true" /> Jeda</button>}
        <button type="button" className="tg-mini ark-tombol-kontrol" onClick={onExit}><LogOut aria-hidden="true" /> Keluar</button>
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
      <div className="game-canvas-wrap">
        <canvas ref={canvas} width={W} height={H} className="game-canvas tg-canvas" aria-label="Area permainan Tangkap Sampah" />
        {paused && <div className="game-paused-overlay" role="status"><strong>Jeda</strong><span>Ketuk Lanjutkan untuk bermain lagi.</span></div>}
      </div>
    </section>
    </div>
  )
}
