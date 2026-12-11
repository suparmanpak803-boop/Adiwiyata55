// Gambar tokoh pemain di canvas — dipakai bersama oleh Jelajah (dunia
// sekolah), Rumah (peta rumah), dan pratinjau Ruang Ganti, supaya
// gambarnya tidak ditulis dua kali.
// Gender-aware: 'siswa' memakai celana panjang, 'siswi' memakai rok.
// null (belum memilih) dirender sebagai siswa — sama seperti default save
// lama yang dinormalisasi ke 'siswa' di normalisasiSave.
// Penampilan (Ruang Ganti): gaya + warna rambut, warna baju/celana-rok/
// sepatu, dan aksesoris 7 slot digambar mengikuti pratinjau yang
// disetujui pengguna (ruang-ganti-pratinjau). Tanpa penampilan, gambar
// persis seperti sebelumnya (warna dari kostum).

import type { GayaGambar } from './content/penampilan'
import type { WarnaKostum } from './content/toko'
import type { JenisKelamin } from './types'

export type Arah = 'atas' | 'bawah' | 'kiri' | 'kanan'

export interface PemainState {
  x: number
  y: number
  arah: Arah
  bergerak: boolean
  fase: number
}

/** Bayangan alas: elips gelap transparan di bawah tokoh atau benda, supaya
 * terlihat "menapak" di tanah, bukan tempelan. Dipakai pemain, NPC, pohon,
 * meja, dan bak di semua peta. */
export function gambarBayangan(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  g.fillStyle = 'rgba(0,0,0,0.25)'
  g.beginPath()
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  g.fill()
}

/** Persegi bersudut membulat (path saja, belum fill/stroke). */
export function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2)
  g.beginPath()
  g.moveTo(x + rad, y)
  g.arcTo(x + w, y, x + w, y + h, rad)
  g.arcTo(x + w, y + h, x, y + h, rad)
  g.arcTo(x, y + h, x, y, rad)
  g.arcTo(x, y, x + w, y, rad)
  g.closePath()
}

/** Gaya rambut Ruang Ganti (diadaptasi dari pratinjau). Siswi dengan gaya
 * pendek tetap mendapat helai panjang di sisi kepala, seperti gambar
 * siswi sebelumnya. */
function gambarRambut(g: CanvasRenderingContext2D, gaya: string, warna: string, siswi: boolean) {
  g.fillStyle = warna
  const cap = () => {
    g.beginPath()
    g.arc(0, -14, 10, Math.PI, 0)
    g.fill()
  }
  if (gaya === 'cepak') {
    g.beginPath()
    g.arc(0, -13.5, 10, Math.PI * 1.05, Math.PI * -0.05)
    g.lineTo(9.5, -15)
    g.quadraticCurveTo(0, -19.5, -9.5, -15)
    g.closePath()
    g.fill()
  } else if (gaya === 'belah-samping') {
    cap()
    g.beginPath()
    g.moveTo(-10, -15)
    g.quadraticCurveTo(2, -22, 10, -16)
    g.quadraticCurveTo(2, -13, -6, -13.5)
    g.quadraticCurveTo(-10, -13.8, -10, -15)
    g.fill()
  } else if (gaya === 'belah-tengah') {
    g.beginPath()
    g.arc(0, -14, 10, Math.PI, 0)
    g.quadraticCurveTo(5, -11, 1.5, -15.5)
    g.quadraticCurveTo(0, -16.5, -1.5, -15.5)
    g.quadraticCurveTo(-5, -11, -10, -14)
    g.fill()
  } else if (gaya === 'spiky') {
    g.beginPath()
    g.moveTo(-10, -13)
    const spikes: [number, number][] = [
      [-9, -20],
      [-5, -16],
      [-3, -23],
      [0, -17],
      [3, -24],
      [5, -17],
      [8, -21],
      [10, -13],
    ]
    for (const [x, y] of spikes) g.lineTo(x, y)
    g.quadraticCurveTo(0, -11, -10, -13)
    g.fill()
  } else if (gaya === 'keriting') {
    for (const [x, y, r] of [
      [-7, -17, 4.5],
      [-2.5, -20, 5],
      [2.5, -20, 5],
      [7, -17, 4.5],
      [-9, -13, 3.5],
      [9, -13, 3.5],
      [0, -16, 5],
    ] as const) {
      g.beginPath()
      g.arc(x, y, r, 0, Math.PI * 2)
      g.fill()
    }
  } else if (gaya === 'pompadour') {
    g.beginPath()
    g.moveTo(-10, -13)
    g.quadraticCurveTo(-11, -24, 0, -25)
    g.quadraticCurveTo(11, -24, 10, -13)
    g.quadraticCurveTo(0, -16, -10, -13)
    g.fill()
  } else if (gaya === 'mohawk') {
    g.beginPath()
    g.moveTo(-3, -14)
    g.quadraticCurveTo(-3.5, -26, 0, -27)
    g.quadraticCurveTo(3.5, -26, 3, -14)
    g.quadraticCurveTo(0, -16, -3, -14)
    g.fill()
  } else if (gaya === 'panjang') {
    cap()
    rr(g, -11, -17, 4, 20, 2)
    g.fill()
    rr(g, 7, -17, 4, 20, 2)
    g.fill()
  } else if (gaya === 'kuncir') {
    cap()
    rr(g, -11, -17, 3.5, 13, 1.5)
    g.fill()
    rr(g, 7.5, -17, 3.5, 13, 1.5)
    g.fill()
    g.beginPath()
    g.moveTo(8, -20)
    g.quadraticCurveTo(16, -14, 14, 2)
    g.quadraticCurveTo(11, 6, 9.5, 0)
    g.quadraticCurveTo(8, -8, 6, -16)
    g.closePath()
    g.fill()
    g.fillStyle = '#e91e63'
    g.beginPath()
    g.arc(8, -19, 2.2, 0, Math.PI * 2)
    g.fill()
  } else if (gaya === 'sanggul') {
    cap()
    rr(g, -11, -17, 3.5, 11, 1.5)
    g.fill()
    rr(g, 7.5, -17, 3.5, 11, 1.5)
    g.fill()
    g.fillStyle = warna
    g.beginPath()
    g.arc(0, -24.5, 4.5, 0, Math.PI * 2)
    g.fill()
  } else if (gaya === 'kuncir-dua') {
    cap()
    for (const s of [-1, 1]) {
      g.fillStyle = warna
      g.beginPath()
      g.moveTo(s * 8, -19)
      g.quadraticCurveTo(s * 16, -13, s * 14, 1)
      g.quadraticCurveTo(s * 11, 5, s * 9.5, -1)
      g.quadraticCurveTo(s * 8, -8, s * 6, -15)
      g.closePath()
      g.fill()
      g.fillStyle = '#e91e63'
      g.beginPath()
      g.arc(s * 8, -18, 2.2, 0, Math.PI * 2)
      g.fill()
    }
  } else {
    // 'rapi' (bawaan) dan gaya tak dikenal.
    cap()
    g.strokeStyle = 'rgba(38,48,31,0.2)'
    g.lineWidth = 1.2
    g.beginPath()
    g.arc(0, -14, 10, Math.PI, 0)
    g.stroke()
  }
  if (siswi && !['panjang', 'kuncir', 'sanggul', 'kuncir-dua'].includes(gaya)) {
    g.fillStyle = warna
    rr(g, -10, -17, 3.5, 13, 1.5)
    g.fill()
    rr(g, 6.5, -17, 3.5, 13, 1.5)
    g.fill()
  }
}

/** Aksesoris slot Belakang: digambar sebelum badan (di belakang tokoh). */
function gambarAksesorisBelakang(g: CanvasRenderingContext2D, id: string) {
  if (id === 'sayap') {
    for (const s of [-1, 1]) {
      g.fillStyle = 'rgba(179,229,252,0.9)'
      g.strokeStyle = 'rgba(2,119,189,0.5)'
      g.lineWidth = 1
      g.beginPath()
      g.moveTo(s * 6, -4)
      g.quadraticCurveTo(s * 26, -18, s * 24, -2)
      g.quadraticCurveTo(s * 18, 2, s * 20, 8)
      g.quadraticCurveTo(s * 12, 8, s * 7, 4)
      g.closePath()
      g.fill()
      g.stroke()
    }
  } else if (id === 'ekor') {
    g.strokeStyle = '#8d6e63'
    g.lineWidth = 3.5
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(8, 10)
    g.quadraticCurveTo(20, 12, 19, 0)
    g.stroke()
    g.fillStyle = '#6d4c41'
    g.beginPath()
    g.arc(19, -1, 3, 0, Math.PI * 2)
    g.fill()
  } else if (id === 'ransel') {
    g.fillStyle = '#c62828'
    rr(g, -14, -6, 5, 16, 2.5)
    g.fill()
    rr(g, 9, -6, 5, 16, 2.5)
    g.fill()
    g.fillStyle = '#ef5350'
    rr(g, -14, -6, 5, 5, 2.5)
    g.fill()
    rr(g, 9, -6, 5, 5, 2.5)
    g.fill()
  } else if (id === 'jubah') {
    g.fillStyle = '#4527a0'
    g.beginPath()
    g.moveTo(-9, -5)
    g.lineTo(9, -5)
    g.lineTo(13, 17)
    g.quadraticCurveTo(0, 20, -13, 17)
    g.closePath()
    g.fill()
  }
}

/** Aksesoris slot depan (pinggang/depan/leher/bahu/wajah/kepala):
 * digambar setelah badan + kepala + rambut + wajah. */
function gambarAksesorisDepan(g: CanvasRenderingContext2D, id: string) {
  if (id === 'topi') {
    g.fillStyle = '#2e7d32'
    g.beginPath()
    g.arc(0, -16, 10, Math.PI, 0)
    g.fill()
    g.fillStyle = '#1b5e20'
    g.beginPath()
    g.ellipse(0, -16, 13, 3, 0, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#a5d6a7'
    g.beginPath()
    g.ellipse(4, -21, 3, 1.6, -0.6, 0, Math.PI * 2)
    g.fill()
  } else if (id === 'mahkota') {
    g.fillStyle = '#ffd54a'
    g.strokeStyle = '#c49000'
    g.lineWidth = 1
    g.beginPath()
    g.moveTo(-8, -19)
    g.lineTo(-8, -26)
    g.lineTo(-4, -21.5)
    g.lineTo(0, -27.5)
    g.lineTo(4, -21.5)
    g.lineTo(8, -26)
    g.lineTo(8, -19)
    g.closePath()
    g.fill()
    g.stroke()
    g.fillStyle = '#e91e63'
    g.beginPath()
    g.arc(0, -21, 1.8, 0, Math.PI * 2)
    g.fill()
  } else if (id === 'telinga-kucing') {
    for (const s of [-1, 1]) {
      g.fillStyle = '#4e342e'
      g.beginPath()
      g.moveTo(s * 9, -18)
      g.lineTo(s * 11, -27)
      g.lineTo(s * 3.5, -22)
      g.closePath()
      g.fill()
      g.fillStyle = '#f8bbd0'
      g.beginPath()
      g.moveTo(s * 8.4, -19.5)
      g.lineTo(s * 9.6, -24.5)
      g.lineTo(s * 5, -21.5)
      g.closePath()
      g.fill()
    }
  } else if (id === 'tanduk') {
    for (const s of [-1, 1]) {
      g.fillStyle = '#d7ccc8'
      g.strokeStyle = '#a1887f'
      g.lineWidth = 1
      g.beginPath()
      g.moveTo(s * 6, -20)
      g.quadraticCurveTo(s * 12, -24, s * 11, -30)
      g.quadraticCurveTo(s * 7, -26, s * 3.5, -22)
      g.closePath()
      g.fill()
      g.stroke()
    }
  } else if (id === 'kacamata') {
    g.strokeStyle = '#212121'
    g.lineWidth = 1.6
    g.beginPath()
    g.arc(-3.8, -12, 3.4, 0, Math.PI * 2)
    g.stroke()
    g.beginPath()
    g.arc(3.8, -12, 3.4, 0, Math.PI * 2)
    g.stroke()
    g.beginPath()
    g.moveTo(-0.4, -12.5)
    g.lineTo(0.4, -12.5)
    g.stroke()
    g.beginPath()
    g.moveTo(-7.2, -12.5)
    g.lineTo(-10, -13.5)
    g.moveTo(7.2, -12.5)
    g.lineTo(10, -13.5)
    g.stroke()
  } else if (id === 'masker') {
    g.fillStyle = '#b3e5fc'
    rr(g, -6.5, -11, 13, 7, 3)
    g.fill()
    g.strokeStyle = 'rgba(2,119,189,0.6)'
    g.lineWidth = 1
    rr(g, -6.5, -11, 13, 7, 3)
    g.stroke()
    g.beginPath()
    g.moveTo(-6.5, -9)
    g.lineTo(-10, -11)
    g.moveTo(6.5, -9)
    g.lineTo(10, -11)
    g.stroke()
  } else if (id === 'syal') {
    g.fillStyle = '#c62828'
    rr(g, -8, -5.5, 16, 5, 2.5)
    g.fill()
    rr(g, 3, -2, 5, 11, 2)
    g.fill()
    g.fillStyle = '#ef9a9a'
    g.fillRect(3, 6, 5, 1.6)
  } else if (id === 'kalung') {
    g.strokeStyle = '#c49000'
    g.lineWidth = 1.4
    g.beginPath()
    g.arc(0, -5, 6, Math.PI * 0.15, Math.PI * 0.85)
    g.stroke()
    g.fillStyle = '#26a69a'
    g.beginPath()
    g.moveTo(0, 2.5)
    g.lineTo(2.6, 5.5)
    g.lineTo(0, 9)
    g.lineTo(-2.6, 5.5)
    g.closePath()
    g.fill()
  } else if (id === 'burung') {
    const x = 13
    const y = -9
    g.fillStyle = '#42a5f5'
    g.beginPath()
    g.ellipse(x, y, 4.5, 3.6, -0.4, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.arc(x + 3.4, y - 3, 2.8, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#ffb300'
    g.beginPath()
    g.moveTo(x + 5.8, y - 3.4)
    g.lineTo(x + 8.4, y - 2.4)
    g.lineTo(x + 5.8, y - 1.4)
    g.closePath()
    g.fill()
    g.fillStyle = '#212121'
    g.beginPath()
    g.arc(x + 4, y - 3.6, 0.8, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = '#fb8c00'
    g.lineWidth = 1
    g.beginPath()
    g.moveTo(x - 1, y + 3.4)
    g.lineTo(x - 1, y + 5.4)
    g.moveTo(x + 1.6, y + 3.2)
    g.lineTo(x + 1.6, y + 5.2)
    g.stroke()
  } else if (id === 'boneka') {
    const x = -13.5
    const y = -7
    g.fillStyle = '#f48fb1'
    g.beginPath()
    g.arc(x, y, 4, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.arc(x - 3.4, y - 3.6, 1.9, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.arc(x + 3.4, y - 3.6, 1.9, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#212121'
    g.beginPath()
    g.arc(x - 1.5, y - 0.6, 0.8, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.arc(x + 1.5, y - 0.6, 0.8, 0, Math.PI * 2)
    g.fill()
  } else if (id === 'selempang') {
    g.save()
    rr(g, -10, -4, 20, 15, 7)
    g.clip()
    g.fillStyle = '#ffd54a'
    g.beginPath()
    g.moveTo(-10, -1)
    g.lineTo(-3, -4)
    g.lineTo(10, 8)
    g.lineTo(10, 11)
    g.lineTo(3, 11)
    g.lineTo(-10, 2)
    g.closePath()
    g.fill()
    g.fillStyle = '#c62828'
    g.beginPath()
    g.arc(2.5, 4.5, 2.6, 0, Math.PI * 2)
    g.fill()
    g.restore()
  } else if (id === 'ikat-pinggang') {
    g.fillStyle = '#5d4037'
    g.fillRect(-10, 7.5, 20, 3.6)
    g.fillStyle = '#ffd54a'
    rr(g, -2.6, 7.2, 5.2, 4.2, 1)
    g.fill()
    g.fillStyle = '#5d4037'
    rr(g, -1.4, 8.2, 2.8, 2.2, 0.6)
    g.fill()
  } else if (id === 'tas-pinggang') {
    g.fillStyle = '#00838f'
    rr(g, 4, 7, 11, 7.5, 3)
    g.fill()
    g.strokeStyle = '#004d40'
    g.lineWidth = 1
    rr(g, 4, 7, 11, 7.5, 3)
    g.stroke()
    g.fillStyle = '#4dd0e1'
    g.fillRect(4, 9.6, 11, 1.6)
  }
}

export function gambarPemain(
  g: CanvasRenderingContext2D,
  p: PemainState,
  reduced: boolean,
  warna: WarnaKostum,
  jenisKelamin: JenisKelamin | null,
  /** Bila true (punya Pin Duta Adiwiyata): lingkaran glow hijau di
   * sekitar tokoh — digambar sebelum bayangan supaya tetap di belakang. */
  pinDuta = false,
  /** Kecepatan gerak pemain saat ini (unit dunia/detik, 0 bila diam).
   * Bayangan alas mengecil sedikit saat bergerak cepat, supaya tokoh
   * terasa menapak dan tidak melayang. */
  kecepatanGerak = 0,
  /** Penampilan Ruang Ganti siap gambar (gayaGambarPenampilan). Bila
   * ada, warna/gaya/aksesorisnya yang dipakai; bila tidak, gambar
   * persis seperti sebelumnya dari warna kostum. */
  penampilan?: GayaGambar | null,
) {
  const siswi = jenisKelamin === 'siswi'
  const bob = p.bergerak && !reduced ? Math.sin(p.fase) * 2 : 0
  const warnaBaju = penampilan?.baju ?? warna.baju
  const warnaKerah = penampilan?.kerah ?? warna.kerah
  const warnaRambut = penampilan?.warnaRambut ?? warna.rambut
  const warnaBawah = penampilan?.bawah ?? (siswi ? '#78909c' : '#37474f')
  const warnaSepatu = penampilan?.sepatu ?? '#37474f'
  if (pinDuta) {
    const grad = g.createRadialGradient(p.x, p.y, 4, p.x, p.y, 32)
    grad.addColorStop(0, 'rgba(102,187,106,0.5)')
    grad.addColorStop(1, 'rgba(102,187,106,0)')
    g.fillStyle = grad
    g.beginPath()
    g.arc(p.x, p.y, 32, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = 'rgba(46,125,50,0.85)'
    g.lineWidth = 2
    g.beginPath()
    g.arc(p.x, p.y, 26, 0, Math.PI * 2)
    g.stroke()
  }
  // Bayangan alas: mengecil sampai ~15% pada kecepatan penuh (216 unit/detik
  // dengan Sepatu Eco-Runner), kembali penuh saat diam.
  const skalaBayang = 1 - 0.15 * Math.min(1, Math.max(0, kecepatanGerak) / 216)
  gambarBayangan(g, p.x, p.y + 13, 12 * skalaBayang, 4 * skalaBayang)
  g.save()
  g.translate(p.x, p.y + bob)
  const langkah = p.bergerak && !reduced ? Math.sin(p.fase) * 3 : 0
  // Aksesoris belakang di belakang badan (sayap/jubah/ransel/ekor).
  if (penampilan?.aksesoris.belakang) gambarAksesorisBelakang(g, penampilan.aksesoris.belakang)
  // Bagian bawah: celana panjang (siswa) atau rok trapesium (siswi,
  // bergoyang sedikit saat berjalan) + sepatu.
  if (siswi) {
    const goyang = langkah * 0.3
    g.fillStyle = warnaBawah
    g.beginPath()
    g.moveTo(-8, 7)
    g.lineTo(8, 7)
    g.lineTo(11 + goyang, 16)
    g.lineTo(-11 + goyang, 16)
    g.closePath()
    g.fill()
    // Garis tepi halus di ujung rok.
    g.strokeStyle = 'rgba(38,48,31,0.25)'
    g.lineWidth = 1.2
    g.beginPath()
    g.moveTo(-11 + goyang, 16)
    g.lineTo(11 + goyang, 16)
    g.stroke()
    g.fillStyle = warnaSepatu
    rr(g, -7, 15, 5, 2.4, 1)
    g.fill()
    rr(g, 2, 15, 5, 2.4, 1)
    g.fill()
  } else {
    // Ujung celana membulat (tetap di dalam jejak kaki sampai y+16) + sepatu.
    g.fillStyle = warnaBawah
    rr(g, -7, 8 + langkah * 0.3, 5, 8, 2)
    g.fill()
    rr(g, 2, 8 - langkah * 0.3, 5, 8, 2)
    g.fill()
    g.fillStyle = warnaSepatu
    rr(g, -7.6, 14.6 + langkah * 0.3, 6, 2.6, 1.2)
    g.fill()
    rr(g, 1.6, 14.6 - langkah * 0.3, 6, 2.6, 1.2)
    g.fill()
  }
  // Badan (warna baju/kerah mengikuti kostum/penampilan yang dipakai):
  // sudut lebih membulat + garis tepi halus supaya chibi terasa lembut.
  g.fillStyle = warnaBaju
  rr(g, -10, -4, 20, 15, 7)
  g.fill()
  g.strokeStyle = 'rgba(38,48,31,0.28)'
  g.lineWidth = 1.2
  rr(g, -10, -4, 20, 15, 7)
  g.stroke()
  g.fillStyle = warnaKerah
  g.fillRect(-10, -4, 20, 4)
  g.fillStyle = warnaBaju
  // Lengan mengayun tipis berlawanan arah dengan langkah kaki + tangan.
  rr(g, -13, -2 - langkah * 0.3, 4, 10, 2)
  g.fill()
  rr(g, 9, -2 + langkah * 0.3, 4, 10, 2)
  g.fill()
  g.fillStyle = '#ffd9b3'
  g.beginPath()
  g.arc(-11, 8.6 - langkah * 0.3, 2, 0, Math.PI * 2)
  g.fill()
  g.beginPath()
  g.arc(11, 8.6 + langkah * 0.3, 2, 0, Math.PI * 2)
  g.fill()
  // Dasi abu-abu + badge OSIS di dada (sama untuk siswa dan siswi;
  // baju santai Ruang Ganti tanpa dasi).
  if (!penampilan?.tanpaDasi) {
    g.fillStyle = '#78909c'
    g.beginPath()
    g.moveTo(-2, 0)
    g.lineTo(2, 0)
    g.lineTo(2.5, 6)
    g.lineTo(0, 8.5)
    g.lineTo(-2.5, 6)
    g.closePath()
    g.fill()
    g.fillStyle = '#ffd54a'
    g.beginPath()
    g.arc(6, 4, 2, 0, Math.PI * 2)
    g.fill()
  }
  // Kepala + rambut (gaya/warna dari Ruang Ganti; bawaan rapi).
  g.fillStyle = '#ffd9b3'
  g.beginPath()
  g.arc(0, -13, 10, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = 'rgba(38,48,31,0.25)'
  g.lineWidth = 1.2
  g.beginPath()
  g.arc(0, -13, 10, 0, Math.PI * 2)
  g.stroke()
  gambarRambut(g, penampilan?.rambut ?? 'rapi', warnaRambut, siswi)
  // Mata, pipi merona, dan senyum tipis (tidak terlihat saat menghadap
  // ke atas — sama seperti mata sebelumnya).
  if (p.arah !== 'atas') {
    const ex = p.arah === 'kiri' ? -2 : p.arah === 'kanan' ? 2 : 0
    g.fillStyle = '#212121'
    g.beginPath()
    g.arc(-3.5 + ex, -12, 1.4, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.arc(3.5 + ex, -12, 1.4, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = 'rgba(255,130,115,0.5)'
    g.beginPath()
    g.arc(-6.5 + ex, -9, 1.9, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.arc(6.5 + ex, -9, 1.9, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = '#212121'
    g.lineWidth = 1.2
    g.beginPath()
    g.arc(0 + ex, -8.5, 2.5, Math.PI * 0.15, Math.PI * 0.85)
    g.stroke()
  }
  // Aksesoris depan berurutan lapisan: pinggang, depan, leher, bahu,
  // wajah (tidak tampil dari belakang), kepala.
  if (penampilan) {
    const aks = penampilan.aksesoris
    if (aks.pinggang) gambarAksesorisDepan(g, aks.pinggang)
    if (aks.depan) gambarAksesorisDepan(g, aks.depan)
    if (aks.leher) gambarAksesorisDepan(g, aks.leher)
    if (aks.bahu) gambarAksesorisDepan(g, aks.bahu)
    if (aks.wajah && p.arah !== 'atas') gambarAksesorisDepan(g, aks.wajah)
    if (aks.kepala) gambarAksesorisDepan(g, aks.kepala)
  }
  g.restore()
}
