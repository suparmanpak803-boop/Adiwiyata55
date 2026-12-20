'use client'
// Audio sintetis WebAudio Sekolahku Hijau (PDF Bagian 15): tanpa file
// audio eksternal. SFX dan BGM loop gelombang kotak/segitiga.
// Aktif setelah gestur pertama; bila AudioContext tidak tersedia,
// audio mati diam-diam tanpa error.
export interface PengaturanAudio {
  master: number // 0..1
  musik: number
  efek: number
  bisu: boolean
}
export const AUDIO_BAWAAN: PengaturanAudio = { master: 0.8, musik: 0.5, efek: 0.9, bisu: false }

export type SfxId =
  | 'klik' | 'ok' | 'batal' | 'beli' | 'jual' | 'error' | 'ambil' | 'langkah'
  | 'blip' | 'sukses' | 'gagal' | 'naik' | 'bel' | 'siram' | 'tanam' | 'panen'
  | 'timbang' | 'pintu' | 'lonceng' | 'hujan'
export type BgmId = 'judul' | 'rumah' | 'sekolah' | 'kebun' | 'malam' | 'event' | 'ending'

let ctx: AudioContext | null = null
let gainMaster: GainNode | null = null
let gainMusik: GainNode | null = null
let gainEfek: GainNode | null = null
let setelan: PengaturanAudio = { ...AUDIO_BAWAAN }
let bgmAktif: BgmId | null = null
let bgmTimer: number | null = null
let bgmLangkah = 0

function pastikanCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) return null
      ctx = new AC()
      gainMaster = ctx.createGain()
      gainMusik = ctx.createGain()
      gainEfek = ctx.createGain()
      gainMusik.connect(gainMaster)
      gainEfek.connect(gainMaster)
      gainMaster.connect(ctx.destination)
      terapkanVolume()
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
    return ctx
  } catch {
    return null
  }
}

function terapkanVolume() {
  if (!ctx || !gainMaster || !gainMusik || !gainEfek) return
  const t = ctx.currentTime
  gainMaster.gain.setTargetAtTime(setelan.bisu ? 0 : setelan.master, t, 0.03)
  gainMusik.gain.setTargetAtTime(setelan.musik * 0.5, t, 0.03)
  gainEfek.gain.setTargetAtTime(setelan.efek, t, 0.03)
}

/** Perbarui volume dari panel Pengaturan. */
export function aturAudio(p: PengaturanAudio) {
  setelan = { ...p }
  terapkanVolume()
}

function nada(freq: number, mulai: number, durasi: number, tipe: OscillatorType, volume: number, tujuan: GainNode | null) {
  if (!ctx || !tujuan) return
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = tipe
  osc.frequency.setValueAtTime(freq, mulai)
  g.gain.setValueAtTime(0, mulai)
  g.gain.linearRampToValueAtTime(volume, mulai + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, mulai + durasi)
  osc.connect(g)
  g.connect(tujuan)
  osc.start(mulai)
  osc.stop(mulai + durasi + 0.05)
}

function derau(mulai: number, durasi: number, volume: number, frekSaring: number) {
  if (!ctx || !gainEfek) return
  const panjang = Math.max(1, Math.floor(ctx.sampleRate * durasi))
  const buffer = ctx.createBuffer(1, panjang, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < panjang; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / panjang)
  const sumber = ctx.createBufferSource()
  sumber.buffer = buffer
  const saring = ctx.createBiquadFilter()
  saring.type = 'lowpass'
  saring.frequency.value = frekSaring
  const g = ctx.createGain()
  g.gain.value = volume
  sumber.connect(saring)
  saring.connect(g)
  g.connect(gainEfek)
  sumber.start(mulai)
}

/** Mainkan efek suara. nadaDasar untuk blip dialog per tokoh. */
export function sfx(id: SfxId, nadaDasar = 660) {
  const c = pastikanCtx()
  if (!c || !gainEfek || setelan.bisu) return
  const t = c.currentTime + 0.01
  const seq = (freqs: number[], jeda: number, durasi: number, tipe: OscillatorType = 'square', vol = 0.12) =>
    freqs.forEach((f, i) => nada(f, t + i * jeda, durasi, tipe, vol, gainEfek))
  switch (id) {
    case 'klik': seq([880], 0, 0.06, 'square', 0.07); break
    case 'ok': seq([660, 880], 0.07, 0.12); break
    case 'batal': seq([440, 330], 0.07, 0.12); break
    case 'beli': seq([990, 1320, 1760], 0.06, 0.14, 'triangle', 0.16); break
    case 'jual': seq([1320, 990, 1320], 0.06, 0.14, 'triangle', 0.16); break
    case 'error': seq([220, 196], 0.1, 0.18, 'sawtooth', 0.08); break
    case 'ambil': seq([523, 784], 0.05, 0.1, 'triangle', 0.14); break
    case 'langkah': derau(t, 0.05, 0.05, 900); break
    case 'blip': seq([nadaDasar], 0, 0.07, 'square', 0.06); break
    case 'sukses': seq([523, 659, 784, 1047], 0.09, 0.22, 'triangle', 0.16); break
    case 'gagal': seq([392, 330, 262], 0.11, 0.2, 'triangle', 0.12); break
    case 'naik': seq([784, 1047, 1319], 0.07, 0.18, 'square', 0.1); break
    case 'bel': seq([1568, 1568], 0.28, 0.5, 'sine', 0.18); break
    case 'siram': derau(t, 0.45, 0.12, 2400); break
    case 'tanam': seq([330, 262], 0.08, 0.14, 'triangle', 0.14); break
    case 'panen': seq([659, 880, 1109], 0.07, 0.16, 'triangle', 0.15); break
    case 'timbang': seq([440, 440, 880], 0.12, 0.12, 'sine', 0.14); break
    case 'pintu': derau(t, 0.16, 0.08, 700); seq([262], 0.05, 0.12, 'triangle', 0.1); break
    case 'lonceng': seq([1319, 1568, 1319], 0.14, 0.3, 'sine', 0.14); break
    case 'hujan': derau(t, 1.2, 0.05, 1600); break
  }
}

// Pola BGM: tangga nada pentatonik cerah, tempo 100-120 BPM.
const POLA: Record<BgmId, { bpm: number; nada: number[]; bass: number[]; tipe: OscillatorType }> = {
  judul: { bpm: 104, nada: [523, 659, 784, 659, 587, 659, 523, 440], bass: [262, 196, 220, 262], tipe: 'triangle' },
  rumah: { bpm: 100, nada: [440, 523, 659, 523, 494, 587, 659, 587], bass: [220, 175, 196, 220], tipe: 'triangle' },
  sekolah: { bpm: 116, nada: [523, 587, 659, 784, 659, 587, 523, 587], bass: [262, 220, 247, 262], tipe: 'square' },
  kebun: { bpm: 108, nada: [659, 784, 880, 784, 659, 587, 659, 523], bass: [330, 262, 294, 330], tipe: 'triangle' },
  malam: { bpm: 96, nada: [392, 440, 523, 440, 349, 440, 392, 330], bass: [196, 175, 165, 196], tipe: 'sine' },
  event: { bpm: 120, nada: [784, 880, 1047, 880, 784, 659, 784, 880], bass: [392, 330, 349, 392], tipe: 'square' },
  ending: { bpm: 100, nada: [523, 659, 784, 1047, 880, 784, 659, 587], bass: [262, 220, 196, 262], tipe: 'triangle' },
}

/** Ganti musik latar (null untuk berhenti). Aman dipanggil berulang. */
export function bgm(id: BgmId | null) {
  if (id === bgmAktif && (id === null || bgmTimer !== null)) return
  bgmAktif = id
  if (bgmTimer !== null) { window.clearInterval(bgmTimer); bgmTimer = null }
  if (!id) return
  const c = pastikanCtx()
  if (!c) { bgmAktif = null; return }
  const pola = POLA[id]
  const jedaMs = Math.round(60000 / pola.bpm / 2)
  bgmLangkah = 0
  const mainkan = () => {
    if (!ctx || !gainMusik || document.hidden) return
    const t = ctx.currentTime + 0.02
    const i = bgmLangkah % pola.nada.length
    nada(pola.nada[i], t, jedaMs / 1000 * 1.8, pola.tipe, 0.05, gainMusik)
    if (bgmLangkah % 2 === 0) {
      const b = pola.bass[Math.floor(bgmLangkah / 2) % pola.bass.length]
      nada(b, t, jedaMs / 1000 * 3.6, 'triangle', 0.06, gainMusik)
    }
    bgmLangkah++
  }
  mainkan()
  bgmTimer = window.setInterval(mainkan, jedaMs)
}

/** Hentikan musik saat tab disembunyikan; pemanggil menyalakan lagi. */
export function audioBerhenti() {
  if (bgmTimer !== null) { window.clearInterval(bgmTimer); bgmTimer = null }
  bgmAktif = null
}
