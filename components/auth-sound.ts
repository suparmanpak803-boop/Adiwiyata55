// Bunyi antarmuka auth dibuat dengan Web Audio API, tanpa berkas.
// Bawaan MATI untuk situs sekolah; ubah SOUND menjadi true untuk
// menyalakannya. Bunyi hanya diputar dari handler input pengguna
// sendiri (ketik, ketuk tombol), tidak pernah saat halaman dimuat.
export const SOUND = false

let ctx: AudioContext | null = null

function audioContext(): AudioContext | null {
  if (!SOUND || typeof window === 'undefined') return null
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) return null
      ctx = new AC()
    }
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

/** Klik kering 18ms dari noise tersaring; `terang` 0..1 makin ringan. */
export function bunyiKlik(terang = 0.5) {
  const ac = audioContext()
  if (!ac) return
  const durasi = 0.018
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * durasi), ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
  }
  const sumber = ac.createBufferSource()
  sumber.buffer = buffer
  const saring = ac.createBiquadFilter()
  saring.type = 'bandpass'
  saring.frequency.value = 1400 + terang * 2200
  saring.Q.value = 0.9
  const gain = ac.createGain()
  gain.gain.value = 0.12
  sumber.connect(saring).connect(gain).connect(ac.destination)
  sumber.start()
}

function nada(frekuensi: number, mulai: number, durasi: number, tipe: OscillatorType, volume: number) {
  const ac = audioContext()
  if (!ac) return
  const osilator = ac.createOscillator()
  osilator.type = tipe
  osilator.frequency.value = frekuensi
  const gain = ac.createGain()
  const t = ac.currentTime + mulai
  gain.gain.setValueAtTime(0, t)
  gain.gain.linearRampToValueAtTime(volume, t + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + durasi)
  osilator.connect(gain).connect(ac.destination)
  osilator.start(t)
  osilator.stop(t + durasi + 0.02)
}

/** Dua nada naik 660 lalu 990 Hz (kode benar / berhasil). */
export function bunyiBerhasil() {
  nada(660, 0, 0.16, 'sine', 0.09)
  nada(990, 0.09, 0.22, 'sine', 0.09)
}

/** Dua nada segitiga rendah 220 lalu 196 Hz (salah / ditolak). */
export function bunyiDitolak() {
  nada(220, 0, 0.16, 'triangle', 0.1)
  nada(196, 0.11, 0.22, 'triangle', 0.1)
}
