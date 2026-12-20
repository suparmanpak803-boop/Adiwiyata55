// Gambar tokoh pemain di canvas — dipakai bersama oleh Jelajah (dunia
// sekolah) dan Rumah (peta rumah), supaya gambarnya tidak ditulis dua
// kali. Gender-aware: 'siswa' memakai celana panjang, 'siswi' memakai
// rok. null (belum memilih) dirender sebagai siswa — sama seperti
// default save lama yang dinormalisasi ke 'siswa' di normalisasiSave.
// Penampilan (Ruang Ganti chibi detail): warna kulit, gaya rambut
// Siswa/Siswi, hijab, mata/ekspresi/alis, tipe badan + tinggi, pakaian,
// dan aksesoris 56 item versi sederhana yang terbaca di ukuran peta.
// Tanpa penampilan, gambar persis seperti sebelumnya (warna kostum).

import { fontLabelCanvas } from './font-canvas'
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
  g.fillStyle = 'rgba(43,33,57,0.30)'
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

function lingkaran(g: CanvasRenderingContext2D, x: number, y: number, r: number, warna: string) {
  g.fillStyle = warna
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fill()
}

function elips(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  warna: string,
  putar = 0,
) {
  g.fillStyle = warna
  g.beginPath()
  g.ellipse(x, y, rx, ry, putar, 0, Math.PI * 2)
  g.fill()
}

function garis(
  g: CanvasRenderingContext2D,
  titik: [number, number][],
  warna: string,
  tebal: number,
) {
  g.strokeStyle = warna
  g.lineWidth = tebal
  g.lineCap = 'round'
  g.beginPath()
  titik.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)))
  g.stroke()
}

function daunKecil(g: CanvasRenderingContext2D, x: number, y: number, s: number, warna: string) {
  g.fillStyle = warna
  g.beginPath()
  g.moveTo(x, y - s)
  g.quadraticCurveTo(x + s, y, x, y + s)
  g.quadraticCurveTo(x - s, y, x, y - s)
  g.fill()
}

/** Gaya rambut Ruang Ganti di ukuran peta. Kepala berpusat (0,-13) r10. */
function gambarRambut(g: CanvasRenderingContext2D, gaya: string, warna: string) {
  g.fillStyle = warna
  const cap = () => {
    g.beginPath()
    g.arc(0, -14, 10, Math.PI, 0)
    g.fill()
  }
  const helai = (panjang: number) => {
    rr(g, -11, -17, 4, panjang, 2)
    g.fill()
    rr(g, 7, -17, 4, panjang, 2)
    g.fill()
  }
  if (gaya === 'botak') {
    elips(g, -3, -19, 3.4, 1.6, 'rgba(255,255,255,0.55)', -0.4)
  } else if (gaya === 'cepak') {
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
      lingkaran(g, x, y, r, warna)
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
  } else if (gaya === 'undercut') {
    g.beginPath()
    g.moveTo(-10, -13)
    g.quadraticCurveTo(-10, -23, 1, -23.5)
    g.quadraticCurveTo(10, -23, 10, -13)
    g.quadraticCurveTo(0, -16, -10, -13)
    g.fill()
    g.globalAlpha = 0.45
    rr(g, -10.5, -15, 2, 6, 1)
    g.fill()
    rr(g, 8.5, -15, 2, 6, 1)
    g.fill()
    g.globalAlpha = 1
  } else if (gaya === 'quiff') {
    cap()
    g.beginPath()
    g.moveTo(-8, -17)
    g.quadraticCurveTo(-6, -25, 3, -25)
    g.quadraticCurveTo(10, -24, 9, -17)
    g.quadraticCurveTo(0, -20, -8, -17)
    g.fill()
  } else if (gaya === 'panjang') {
    cap()
    helai(20)
  } else if (gaya === 'sebahu') {
    cap()
    helai(15)
  } else if (gaya === 'bob') {
    g.beginPath()
    g.arc(0, -13, 10.6, Math.PI * 0.95, Math.PI * 2.05)
    g.lineTo(10.6, -3)
    g.quadraticCurveTo(7, -5, 7.5, -11)
    g.quadraticCurveTo(0, -15, -7.5, -11)
    g.quadraticCurveTo(-7, -5, -10.6, -3)
    g.closePath()
    g.fill()
  } else if (gaya === 'poni') {
    g.beginPath()
    g.arc(0, -14, 10, Math.PI, 0)
    g.lineTo(10, -11.5)
    g.quadraticCurveTo(0, -13.5, -10, -11.5)
    g.closePath()
    g.fill()
    helai(20)
  } else if (gaya === 'bergelombang') {
    cap()
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) lingkaran(g, s * 10, -12 + i * 5.5, 2.8, warna)
    }
  } else if (gaya === 'kepang') {
    cap()
    rr(g, -11, -17, 4, 15, 2)
    g.fill()
    for (let i = 0; i < 4; i++) {
      elips(g, 11.5 + (i % 2 ? 1.2 : -1.2), -13 + i * 4.6, 2.4, 3, warna, i % 2 ? 0.4 : -0.4)
    }
    lingkaran(g, 11.5, 6.5, 1.4, '#e91e63')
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
    lingkaran(g, 8, -19, 2.2, '#e91e63')
  } else if (gaya === 'sanggul') {
    cap()
    helai(11)
    lingkaran(g, 0, -24.5, 4.5, warna)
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
      lingkaran(g, s * 8, -18, 2.2, '#e91e63')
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
}

/** Hijab di ukuran peta: drape ramping sampai dada atas, tidak full.
 * Digambar dua tahap: bentuk luar di belakang kepala, lalu bingkai
 * wajah di depan. */
function gambarHijabLuar(g: CanvasRenderingContext2D, warna: string, model = 'segi-empat') {
  g.fillStyle = warna
  g.beginPath()
  g.moveTo(-11, -8)
  g.quadraticCurveTo(-12, -24, 0, -24.5)
  g.quadraticCurveTo(12, -24, 11, -8)
  if (model === 'pashmina') {
    // Pashmina: drape diagonal, sisi kanan menjuntai lebih panjang.
    g.quadraticCurveTo(12.5, 3, 10, 7)
    g.quadraticCurveTo(2, 4, -9, 3)
    g.quadraticCurveTo(-12, 0, -11, -8)
  } else if (model === 'instan') {
    // Instan: lebih pendek dan membulat, berhenti di bahu.
    g.quadraticCurveTo(11.5, 0, 8.5, 2.5)
    g.quadraticCurveTo(0, 5, -8.5, 2.5)
    g.quadraticCurveTo(-11.5, 0, -11, -8)
  } else {
    // Segi empat: ramping mengikuti bahu, berhenti di dada atas.
    g.quadraticCurveTo(12, 2, 9, 5)
    g.quadraticCurveTo(0, 8, -9, 5)
    g.quadraticCurveTo(-12, 2, -11, -8)
  }
  g.fill()
  g.strokeStyle = 'rgba(38,48,31,0.2)'
  g.lineWidth = 1
  g.stroke()
  if (model === 'pashmina') {
    garis(g, [[-10, -2], [10.5, 4.5]], 'rgba(38,48,31,0.28)', 1.2)
  } else if (model === 'instan') {
    g.strokeStyle = 'rgba(38,48,31,0.28)'
    g.lineWidth = 1.2
    g.beginPath()
    g.arc(0, -4, 9.5, Math.PI * 0.2, Math.PI * 0.8)
    g.stroke()
  }
}

function gambarHijabBingkai(g: CanvasRenderingContext2D, warna: string, model = 'segi-empat') {
  g.strokeStyle = warna
  g.lineWidth = model === 'instan' ? 4 : 3.4
  g.beginPath()
  g.arc(0, -13, 9.2, Math.PI * 0.95, Math.PI * 2.05)
  g.stroke()
  if (model === 'pashmina') {
    // Lipatan diagonal pashmina melintasi dada.
    garis(g, [[-9.5, -3.5], [10, 3.5]], warna, 2.6)
    garis(g, [[-9.5, -3.5], [10, 3.5]], 'rgba(38,48,31,0.25)', 0.9)
  }
}

/** Mata + alis + ekspresi sederhana di ukuran peta. */
function gambarWajah(
  g: CanvasRenderingContext2D,
  mata: string,
  ekspresi: string,
  alis: string,
  warnaRambut: string,
  ex: number,
  siswi = false,
) {
  const gelap = '#2b1d12'
  // Alis (mata tegas menggambar alisnya sendiri).
  if (mata !== 'tegas') {
    const tebal = alis === 'tebal' ? 1.8 : alis === 'tipis' ? 0.8 : 1.2
    for (const s of [-1, 1]) {
      const cx = s * 3.8 + ex
      if (alis === 'tegas') garis(g, [[cx - s * 2.4, -17.5], [cx + s * 2.4, -15.8]], gelap, 1.5)
      else if (alis === 'sedih') garis(g, [[cx - s * 2.4, -15.6], [cx + s * 2.4, -17.4]], gelap, tebal)
      else if (alis === 'lurus') garis(g, [[cx - 2.4, -16.4], [cx + 2.4, -16.4]], gelap, tebal)
      else if (alis === 'terkejut' || alis === 'melengkung') {
        g.strokeStyle = gelap
        g.lineWidth = tebal
        g.beginPath()
        g.arc(cx, -15.4, 2.4, Math.PI * 1.15, Math.PI * 1.85)
        g.stroke()
      } else {
        g.strokeStyle = gelap
        g.lineWidth = tebal
        g.beginPath()
        g.arc(cx, -14.8, 2.4, Math.PI * 1.2, Math.PI * 1.8)
        g.stroke()
      }
    }
  }
  void warnaRambut
  // Mata.
  for (const s of [-1, 1]) {
    const cx = s * 3.8 + ex
    if (mata === 'senang' || (mata === 'kedip' && s === 1)) {
      g.strokeStyle = gelap
      g.lineWidth = 1.5
      g.beginPath()
      g.arc(cx, -11, 2.2, Math.PI * 1.1, Math.PI * 1.9)
      g.stroke()
    } else if (mata === 'mengantuk') {
      g.strokeStyle = gelap
      g.lineWidth = 1.5
      g.beginPath()
      g.arc(cx, -13.4, 2.2, Math.PI * 0.15, Math.PI * 0.85)
      g.stroke()
    } else if (mata === 'bintang') {
      g.fillStyle = '#ffb300'
      g.beginPath()
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5
        const r = i % 2 ? 1.1 : 2.5
        const x = cx + Math.cos(a) * r
        const y = -12 + Math.sin(a) * r
        if (i === 0) g.moveTo(x, y)
        else g.lineTo(x, y)
      }
      g.closePath()
      g.fill()
    } else if (mata === 'hati') {
      g.fillStyle = '#ec407a'
      g.beginPath()
      g.moveTo(cx, -9.6)
      g.quadraticCurveTo(cx - 3, -12.4, cx - 1.6, -14.2)
      g.quadraticCurveTo(cx - 0.6, -15, cx, -13.8)
      g.quadraticCurveTo(cx + 0.6, -15, cx + 1.6, -14.2)
      g.quadraticCurveTo(cx + 3, -12.4, cx, -9.6)
      g.fill()
    } else {
      lingkaran(g, cx, -12, mata === 'tegas' ? 1.5 : 1.7, gelap)
      lingkaran(g, cx - 0.5, -12.6, 0.55, '#ffffff')
      if (mata === 'tegas') garis(g, [[cx - s * 2.6, -16.6], [cx + s * 2.6, -15.2]], gelap, 1.6)
    }
  }
  // Pipi merona.
  elips(g, -6.5 + ex, -9, 1.9, 1.4, 'rgba(255,130,115,0.5)')
  elips(g, 6.5 + ex, -9, 1.9, 1.4, 'rgba(255,130,115,0.5)')
  // Mulut / ekspresi.
  g.strokeStyle = '#8d5a44'
  g.lineWidth = 1.2
  g.lineCap = 'round'
  if (ekspresi === 'tertawa') {
    elips(g, ex, -7.6, 2.6, 2, '#7b1f1f')
    elips(g, ex, -6.8, 1.4, 0.8, '#ef9a9a')
  } else if (ekspresi === 'datar') {
    garis(g, [[-2 + ex, -8], [2 + ex, -8]], '#8d5a44', 1.2)
  } else if (ekspresi === 'kaget') {
    elips(g, ex, -7.8, 1.6, 2.1, '#7b1f1f')
  } else if (ekspresi === 'sedih') {
    g.beginPath()
    g.arc(ex, -5.6, 2.4, Math.PI * 1.2, Math.PI * 1.8)
    g.stroke()
  } else if (ekspresi === 'lidah') {
    g.beginPath()
    g.arc(ex, -8.8, 2.5, Math.PI * 0.15, Math.PI * 0.85)
    g.stroke()
    g.fillStyle = '#f48fb1'
    rr(g, -1.2 + ex, -7.4, 2.4, 3, 1.2)
    g.fill()
  } else if (ekspresi === 'cemberut') {
    garis(g, [[0.4 + ex, -7.8], [3 + ex, -8.6]], '#8d5a44', 1.2)
  } else if (siswi) {
    // Bibir lembut siswi, sama seperti pratinjau SVG; siswa senyum
    // sederhana satu garis.
    g.fillStyle = '#d98a7d'
    g.beginPath()
    g.moveTo(-2.4 + ex, -8.2)
    g.quadraticCurveTo(-1.2 + ex, -9.2, ex, -8.4)
    g.quadraticCurveTo(1.2 + ex, -9.2, 2.4 + ex, -8.2)
    g.quadraticCurveTo(1.2 + ex, -6.4, ex, -6.4)
    g.quadraticCurveTo(-1.2 + ex, -6.4, -2.4 + ex, -8.2)
    g.fill()
  } else {
    g.beginPath()
    g.arc(ex, -8.8, 2.5, Math.PI * 0.15, Math.PI * 0.85)
    g.stroke()
  }
}

/** Id lama Ruang Ganti v1 -> id katalog baru (jaga-jaga bila ada
 * pemanggil yang masih memberi id lama). */
const ALIAS_LAMA: Record<string, string> = {
  topi: 'topi-osis',
  mahkota: 'mahkota-daun-emas',
  tanduk: 'tanduk-rusa-berdaun',
  kacamata: 'kacamata-bulat',
  masker: 'masker-kain-daun',
  syal: 'syal-hijau-adiwiyata',
  kalung: 'kalung-liontin-daun',
  burung: 'burung-pleci',
  boneka: 'beruang-mini',
  selempang: 'selempang-diagonal',
  sayap: 'sayap-daun',
  jubah: 'jubah-pahlawan',
  ransel: 'ransel-daur-ulang',
  ekor: 'ekor-rubah',
  'ikat-pinggang': 'ikat-pinggang-sekolah',
}
const idBaru = (id: string) => ALIAS_LAMA[id] ?? id

/** Aksesoris slot Belakang: digambar sebelum badan (di belakang tokoh),
 * kecuali dari belakang ransel/jubah/pedang/gitar menimpa punggung. */
function gambarAksesorisBelakang(g: CanvasRenderingContext2D, idMentah: string, dariBelakang: boolean) {
  const id = idBaru(idMentah)
  if (id === 'sayap-daun' || id === 'sayap-malaikat') {
    const isi = id === 'sayap-daun' ? 'rgba(165,214,167,0.85)' : 'rgba(245,245,245,0.95)'
    const tepi = id === 'sayap-daun' ? 'rgba(46,125,50,0.6)' : 'rgba(120,144,156,0.7)'
    for (const s of [-1, 1]) {
      g.fillStyle = isi
      g.strokeStyle = tepi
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
  } else if (id === 'ekor-rubah') {
    g.fillStyle = '#fb8c00'
    g.beginPath()
    g.moveTo(8, 8)
    g.quadraticCurveTo(22, 10, 21, -4)
    g.quadraticCurveTo(20, -12, 15, -10)
    g.quadraticCurveTo(11, -2, 10, 6)
    g.closePath()
    g.fill()
    elips(g, 18.5, -8, 3.4, 4.4, '#ffffff', 0.4)
  } else if (id === 'ransel-daur-ulang') {
    if (dariBelakang) {
      g.fillStyle = '#1b5e20'
      rr(g, -10, -5, 20, 17, 5)
      g.fill()
      g.fillStyle = '#2e7d32'
      rr(g, -6.5, -1, 13, 11, 3.5)
      g.fill()
      daunKecil(g, 0, 4.5, 3, '#a5d6a7')
    } else {
      g.fillStyle = '#1b5e20'
      rr(g, -14, -6, 5, 16, 2.5)
      g.fill()
      rr(g, 9, -6, 5, 16, 2.5)
      g.fill()
      g.fillStyle = '#43a047'
      rr(g, -14, -6, 5, 5, 2.5)
      g.fill()
      rr(g, 9, -6, 5, 5, 2.5)
      g.fill()
    }
  } else if (id === 'jubah-pahlawan' || id === 'jubah-hutan') {
    g.fillStyle = id === 'jubah-pahlawan' ? '#c62828' : '#33691e'
    g.beginPath()
    g.moveTo(-9, -5)
    g.lineTo(9, -5)
    g.lineTo(13, 17)
    g.quadraticCurveTo(0, 20, -13, 17)
    g.closePath()
    g.fill()
    if (id === 'jubah-hutan') {
      garis(g, [[-6, -3], [-8, 15]], '#558b2f', 1.6)
      garis(g, [[6, -3], [8, 15]], '#558b2f', 1.6)
    }
  } else if (id === 'pedang-kayu' || id === 'pedang-cahaya-hijau') {
    const cahaya = id === 'pedang-cahaya-hijau'
    if (cahaya) {
      g.save()
      g.shadowColor = '#00e676'
      g.shadowBlur = 6
    }
    g.fillStyle = cahaya ? '#69f0ae' : '#bcaaa4'
    g.beginPath()
    g.moveTo(6, -12)
    g.lineTo(16, 8)
    g.lineTo(12.5, 10)
    g.lineTo(3, -9)
    g.closePath()
    g.fill()
    if (cahaya) g.restore()
    g.save()
    g.translate(4, -12)
    g.rotate(0.42)
    g.fillStyle = cahaya ? '#37474f' : '#6d4c41'
    rr(g, -1.8, -6, 3.6, 8, 1.6)
    g.fill()
    g.restore()
    if (cahaya) lingkaran(g, 5.5, -9, 1.8, '#00e676')
  } else if (id === 'gitar-akustik') {
    g.save()
    g.translate(11, 4)
    g.rotate(-0.42)
    elips(g, 0, 0, 8, 7, '#a1887f')
    lingkaran(g, -1, -1, 2.8, '#4e342e')
    daunKecil(g, -4.5, 3.5, 2, '#66bb6a')
    g.restore()
    g.save()
    g.translate(15, -7)
    g.rotate(0.42)
    g.fillStyle = '#6d4c41'
    rr(g, -1.8, -8, 3.6, 15, 1.6)
    g.fill()
    g.restore()
  }
}

/** Aksesoris slot depan (pinggang/depan/leher/bahu/wajah/kepala):
 * digambar setelah badan + kepala + rambut + wajah. */
function gambarAksesorisDepan(g: CanvasRenderingContext2D, idMentah: string, dariBelakang = false) {
  const id = idBaru(idMentah)
  if (id === 'topi-osis') {
    g.fillStyle = '#f5f5f0'
    g.beginPath()
    g.arc(0, -15, 10.4, Math.PI, 0)
    g.fill()
    g.strokeStyle = 'rgba(38,48,31,0.3)'
    g.lineWidth = 1
    g.stroke()
    if (dariBelakang) {
      // Tampak belakang: tali pengatur, tanpa lidah dan lambang depan.
      g.fillStyle = '#78909c'
      rr(g, -6, -16.5, 12, 3, 1.5)
      g.fill()
    } else {
      elips(g, 0, -15, 13, 2.8, '#78909c')
      daunKecil(g, 0, -20, 2.6, '#2e7d32')
    }
  } else if (id === 'peci-hitam') {
    g.fillStyle = '#212121'
    g.beginPath()
    g.moveTo(-8.5, -16)
    g.lineTo(-7, -24)
    g.quadraticCurveTo(0, -25.5, 7, -24)
    g.lineTo(8.5, -16)
    g.quadraticCurveTo(0, -14.2, -8.5, -16)
    g.fill()
    if (!dariBelakang) garis(g, [[-8.2, -17.4], [0, -15.8], [8.2, -17.4]], '#ffd54a', 1.2)
  } else if (id === 'caping-petani') {
    g.fillStyle = '#d7b98a'
    g.strokeStyle = '#b08d57'
    g.lineWidth = 1
    g.beginPath()
    g.moveTo(0, -27)
    g.lineTo(16, -15)
    g.quadraticCurveTo(0, -11, -16, -15)
    g.closePath()
    g.fill()
    g.stroke()
    garis(g, [[0, -27], [-8, -13.6]], '#b08d57', 1)
    garis(g, [[0, -27], [8, -13.6]], '#b08d57', 1)
    if (!dariBelakang) {
      g.strokeStyle = '#c62828'
      g.lineWidth = 1.2
      g.beginPath()
      g.arc(0, -14, 8.5, Math.PI * 0.1, Math.PI * 0.9)
      g.stroke()
    }
  } else if (id === 'helm-sepeda') {
    g.fillStyle = '#76ff03'
    g.beginPath()
    g.arc(0, -15, 10.6, Math.PI, 0)
    g.lineTo(10.6, -14)
    g.quadraticCurveTo(0, -17.5, -10.6, -14)
    g.closePath()
    g.fill()
    g.fillStyle = '#33691e'
    for (const x of [-6, -3, 0, 3, 6]) {
      rr(g, x - 0.9, -23.5, 1.8, 5.5, 0.9)
      g.fill()
    }
    if (dariBelakang) {
      g.fillStyle = '#cfd8dc'
      rr(g, -5, -16, 10, 2.2, 1.1)
      g.fill()
    } else {
      garis(g, [[-9, -14.5], [-3.5, -6.5]], '#37474f', 1.2)
      garis(g, [[9, -14.5], [3.5, -6.5]], '#37474f', 1.2)
      g.fillStyle = '#90a4ae'
      rr(g, -2, -7.4, 4, 2.4, 1)
      g.fill()
    }
  } else if (id === 'telinga-kucing') {
    garis(g, [[-9, -18], [0, -23.5], [9, -18]], '#5d4037', 2)
    for (const s of [-1, 1]) {
      g.fillStyle = '#8d6e63'
      g.beginPath()
      g.moveTo(s * 9, -18)
      g.lineTo(s * 11, -27)
      g.lineTo(s * 3.5, -22)
      g.closePath()
      g.fill()
      if (dariBelakang) continue
      g.fillStyle = '#f8bbd0'
      g.beginPath()
      g.moveTo(s * 8.4, -19.5)
      g.lineTo(s * 9.6, -24.5)
      g.lineTo(s * 5, -21.5)
      g.closePath()
      g.fill()
    }
  } else if (id === 'telinga-kelinci') {
    garis(g, [[-9, -18], [0, -23.5], [9, -18]], '#b0bec5', 2)
    for (const s of [-1, 1]) {
      elips(g, s * 6.5, -28, 3, 8.5, '#ffffff', s * 0.12)
      if (!dariBelakang) elips(g, s * 6.5, -28, 1.5, 6, '#f8bbd0', s * 0.12)
    }
  } else if (id === 'tanduk-rusa-berdaun') {
    for (const s of [-1, 1]) {
      garis(g, [[s * 6, -20], [s * 11, -26], [s * 10.5, -31]], '#8d6e63', 2.2)
      garis(g, [[s * 9, -24], [s * 13.5, -26]], '#8d6e63', 1.8)
      lingkaran(g, s * 10.5, -31.5, 1.6, '#66bb6a')
    }
  } else if (id === 'mahkota-daun-emas') {
    for (const a of [-50, -32, -16, 0, 16, 32, 50]) {
      const rad = (a * Math.PI) / 180
      elips(g, Math.sin(rad) * 9.5, -19 - Math.cos(rad) * 4.5, 1.9, 3.6, '#ffd54a', rad)
    }
    if (!dariBelakang) lingkaran(g, 0, -21.5, 2, '#2e7d32')
  } else if (id === 'kacamata-bulat') {
    g.strokeStyle = '#212121'
    g.lineWidth = 1.5
    for (const s of [-1, 1]) {
      g.beginPath()
      g.arc(s * 3.8, -12, 3.4, 0, Math.PI * 2)
      g.stroke()
      garis(g, [[s * 7.2, -12.5], [s * 10, -13.5]], '#212121', 1.4)
    }
    garis(g, [[-0.4, -12.5], [0.4, -12.5]], '#212121', 1.4)
  } else if (id === 'kacamata-aviator') {
    for (const s of [-1, 1]) {
      g.fillStyle = 'rgba(141,110,99,0.65)'
      g.strokeStyle = '#c49002'
      g.lineWidth = 1.2
      rr(g, s * 3.8 - 3.4, -15, 6.8, 6, 2.4)
      g.fill()
      g.stroke()
    }
    garis(g, [[-0.4, -14], [0.4, -14]], '#c49002', 1.4)
  } else if (id === 'kacamata-lab') {
    g.fillStyle = 'rgba(200,230,255,0.45)'
    g.strokeStyle = '#43a047'
    g.lineWidth = 1.8
    rr(g, -9, -15.5, 18, 7, 3)
    g.fill()
    g.stroke()
    elips(g, -4, -11.5, 2.6, 1.2, 'rgba(255,255,255,0.6)')
  } else if (id === 'masker-kain-daun') {
    g.fillStyle = '#43a047'
    rr(g, -6.5, -11, 13, 7, 3)
    g.fill()
    daunKecil(g, -3, -7.5, 1.8, '#a5d6a7')
    daunKecil(g, 3, -7.5, 1.8, '#a5d6a7')
    garis(g, [[-6.5, -9.5], [-10, -11.5]], '#2e7d32', 1.2)
    garis(g, [[6.5, -9.5], [10, -11.5]], '#2e7d32', 1.2)
  } else if (id === 'hidung-badut') {
    lingkaran(g, 0, -9.5, 2.8, '#e53935')
    lingkaran(g, -1, -10.5, 0.9, '#ffffff')
  } else if (id === 'plester-stiker-pipi') {
    garis(g, [[-8.5, -9.5], [-5, -6.5]], '#ffe0b2', 2.2)
    garis(g, [[-5, -9.5], [-8.5, -6.5]], '#ffe0b2', 2.2)
    g.fillStyle = '#ffd54a'
    g.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5
      const r = i % 2 ? 1 : 2.2
      const x = 7 + Math.cos(a) * r
      const y = -8 + Math.sin(a) * r
      if (i === 0) g.moveTo(x, y)
      else g.lineTo(x, y)
    }
    g.closePath()
    g.fill()
  } else if (id === 'kumis-kucing') {
    for (const s of [-1, 1]) {
      garis(g, [[s * 5, -9], [s * 11, -10]], '#5d4037', 1)
      garis(g, [[s * 5, -7.6], [s * 11, -7.4]], '#5d4037', 1)
      garis(g, [[s * 5, -6.2], [s * 10.5, -4.8]], '#5d4037', 1)
    }
  } else if (id === 'kacamata-hati') {
    for (const s of [-1, 1]) {
      const cx = s * 3.9
      g.fillStyle = 'rgba(248,187,217,0.6)'
      g.strokeStyle = '#ec407a'
      g.lineWidth = 1.3
      g.beginPath()
      g.moveTo(cx, -8.6)
      g.quadraticCurveTo(cx - 4.4, -12, cx - 2.2, -14.6)
      g.quadraticCurveTo(cx - 0.8, -15.8, cx, -14.2)
      g.quadraticCurveTo(cx + 0.8, -15.8, cx + 2.2, -14.6)
      g.quadraticCurveTo(cx + 4.4, -12, cx, -8.6)
      g.fill()
      g.stroke()
    }
  } else if (id === 'syal-hijau-adiwiyata') {
    g.fillStyle = '#2e7d32'
    rr(g, -8, -5.5, 16, 5, 2.5)
    g.fill()
    rr(g, 3, -2, 5, 11, 2)
    g.fill()
    g.fillStyle = '#a5d6a7'
    g.fillRect(3, 6, 5, 1.6)
  } else if (id === 'hasduk-pramuka') {
    g.fillStyle = '#ffffff'
    g.beginPath()
    g.moveTo(-7, -4)
    g.lineTo(7, -4)
    g.lineTo(0, 7)
    g.closePath()
    g.fill()
    g.fillStyle = '#c62828'
    g.beginPath()
    g.moveTo(-7, -4)
    g.lineTo(0, 7)
    g.lineTo(-3.5, -4)
    g.closePath()
    g.fill()
    lingkaran(g, 0, -1.5, 1.7, '#5d4037')
  } else if (id === 'dasi-sekolah') {
    g.fillStyle = '#78909c'
    g.beginPath()
    g.moveTo(-2, -2)
    g.lineTo(2, -2)
    g.lineTo(2.5, 5)
    g.lineTo(0, 7.5)
    g.lineTo(-2.5, 5)
    g.closePath()
    g.fill()
    g.fillStyle = '#546e7a'
    rr(g, -2.2, -4.4, 4.4, 3, 1)
    g.fill()
  } else if (id === 'kerah-pelaut') {
    g.fillStyle = '#1a237e'
    g.beginPath()
    g.moveTo(-10, -4)
    g.lineTo(10, -4)
    g.lineTo(11.5, 2)
    g.lineTo(0, -1)
    g.lineTo(-11.5, 2)
    g.closePath()
    g.fill()
    garis(g, [[-10.4, 0.4], [0, -2.4], [10.4, 0.4]], '#ffffff', 1)
    g.fillStyle = '#c62828'
    g.beginPath()
    g.moveTo(0, -1)
    g.lineTo(-3.6, -3)
    g.lineTo(-3.6, 1.4)
    g.closePath()
    g.moveTo(0, -1)
    g.lineTo(3.6, -3)
    g.lineTo(3.6, 1.4)
    g.closePath()
    g.fill()
    lingkaran(g, 0, -1, 1.3, '#8e1414')
  } else if (id === 'kalung-liontin-daun') {
    g.strokeStyle = '#c49002'
    g.lineWidth = 1.2
    g.beginPath()
    g.arc(0, -5, 6, Math.PI * 0.15, Math.PI * 0.85)
    g.stroke()
    daunKecil(g, 0, 3.6, 2.6, '#ffd54a')
  } else if (id === 'choker-manik') {
    g.strokeStyle = '#212121'
    g.lineWidth = 1.6
    g.beginPath()
    g.arc(0, -7, 6.4, Math.PI * 0.2, Math.PI * 0.8)
    g.stroke()
    const warnaManik = ['#ff8a65', '#ffd54a', '#81d4fa', '#a5d6a7', '#f48fb1']
    warnaManik.forEach((w, i) => {
      const a = Math.PI * (0.28 + i * 0.11)
      lingkaran(g, Math.cos(a) * 6.4, -7 + Math.sin(a) * 6.4, 1.15, w)
    })
  } else if (id === 'headphone-leher') {
    g.strokeStyle = '#263238'
    g.lineWidth = 2.4
    g.beginPath()
    g.arc(0, -8, 9.6, Math.PI * 0.12, Math.PI * 0.88)
    g.stroke()
    for (const s of [-1, 1]) {
      g.fillStyle = '#2e7d32'
      rr(g, s * 11.5 - 2.6, -11, 5.2, 7.5, 2.4)
      g.fill()
    }
    lingkaran(g, 11.5, -6, 1, '#69f0ae')
  } else if (id === 'medali-juara') {
    g.fillStyle = '#2e7d32'
    g.beginPath()
    g.moveTo(-4.5, -4)
    g.lineTo(0, 5)
    g.lineTo(4.5, -4)
    g.lineTo(7, -2.6)
    g.lineTo(0, 8.6)
    g.lineTo(-7, -2.6)
    g.closePath()
    g.fill()
    g.fillStyle = '#ffffff'
    g.beginPath()
    g.moveTo(-2.2, -4)
    g.lineTo(0, 5)
    g.lineTo(2.2, -4)
    g.lineTo(3.6, -3.4)
    g.lineTo(0, 6.8)
    g.lineTo(-3.6, -3.4)
    g.closePath()
    g.fill()
    lingkaran(g, 0, 9.6, 3.8, '#ffd54a')
    daunKecil(g, 0, 9.6, 2, '#8d6e00')
  } else if (id === 'burung-pleci') {
    const x = 13
    const y = -9
    elips(g, x, y, 4.5, 3.6, '#9ccc65', -0.4)
    lingkaran(g, x + 3.4, y - 3, 2.8, '#aed581')
    if (!dariBelakang) {
      lingkaran(g, x + 4, y - 3.6, 1.2, '#ffffff')
      lingkaran(g, x + 4.2, y - 3.6, 0.65, '#212121')
      g.fillStyle = '#ffb300'
      g.beginPath()
      g.moveTo(x + 5.8, y - 3.4)
      g.lineTo(x + 8.4, y - 2.4)
      g.lineTo(x + 5.8, y - 1.4)
      g.closePath()
      g.fill()
    }
    g.fillStyle = '#7cb342'
    g.beginPath()
    g.moveTo(x - 3.4, y + 1)
    g.quadraticCurveTo(x - 8, y + 3, x - 8.6, y + 6.4)
    g.quadraticCurveTo(x - 4, y + 5.4, x - 1.6, y + 2.6)
    g.closePath()
    g.fill()
  } else if (id === 'kucing-tidur') {
    elips(g, -12.5, -4.5, 6, 3.6, '#fb8c00')
    lingkaran(g, -16.5, -6.5, 3.4, '#ffa726')
    g.fillStyle = '#fb8c00'
    for (const dx of [-2.4, 1.6]) {
      g.beginPath()
      g.moveTo(-16.5 + dx, -9)
      g.lineTo(-17 + dx, -12)
      g.lineTo(-14.6 + dx, -9.6)
      g.closePath()
      g.fill()
    }
    if (!dariBelakang) {
      g.strokeStyle = '#6d4c00'
      g.lineWidth = 1
      g.beginPath()
      g.arc(-16.5, -7.4, 1.4, Math.PI * 0.15, Math.PI * 0.85)
      g.stroke()
    }
    g.strokeStyle = '#fb8c00'
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(-7, -3)
    g.quadraticCurveTo(-3.5, 0, -5, 4.5)
    g.stroke()
  } else if (id === 'beruang-mini') {
    const x = -13.5
    const y = -7
    lingkaran(g, x - 3.4, y - 3.6, 1.9, '#a1887f')
    lingkaran(g, x + 3.4, y - 3.6, 1.9, '#a1887f')
    lingkaran(g, x, y, 4.2, '#a1887f')
    elips(g, x, y + 5.4, 3.8, 4.2, '#a1887f')
    elips(g, x, y + 5.8, 2.1, 2.6, '#d7ccc8')
    if (!dariBelakang) {
      lingkaran(g, x - 1.5, y - 0.6, 0.8, '#212121')
      lingkaran(g, x + 1.5, y - 0.6, 0.8, '#212121')
    }
    g.fillStyle = '#ffcc80'
    rr(g, x + 1.8, y + 0.8, 3, 2.4, 0.8)
    g.fill()
  } else if (id === 'kupu-kupu') {
    elips(g, 11.5, -10.5, 4.4, 3, '#64b5f6', -0.5)
    elips(g, 17.5, -10.5, 4.4, 3, '#64b5f6', 0.5)
    elips(g, 12.4, -6.6, 3.2, 2.3, '#90caf9', 0.4)
    elips(g, 16.6, -6.6, 3.2, 2.3, '#90caf9', -0.4)
    g.fillStyle = '#37474f'
    rr(g, 13.7, -12.6, 1.7, 7.4, 0.85)
    g.fill()
  } else if (id === 'tote-bag-daur-ulang') {
    g.strokeStyle = '#8d6e63'
    g.lineWidth = 1.4
    g.beginPath()
    g.arc(14.5, -1, 4.4, Math.PI, 0)
    g.stroke()
    g.fillStyle = '#efe3c8'
    g.strokeStyle = 'rgba(38,48,31,0.3)'
    g.lineWidth = 1
    g.beginPath()
    g.moveTo(8.5, -1)
    g.lineTo(20.5, -1)
    g.lineTo(19, 12)
    g.lineTo(10, 12)
    g.closePath()
    g.fill()
    g.stroke()
    if (!dariBelakang) daunKecil(g, 14.5, 4.6, 2.6, '#43a047')
  } else if (id === 'bibit-mini') {
    g.fillStyle = 'rgba(179,229,252,0.9)'
    g.beginPath()
    g.moveTo(10.5, -6)
    g.lineTo(18.5, -6)
    g.lineTo(17, 1.5)
    g.lineTo(12, 1.5)
    g.closePath()
    g.fill()
    g.fillStyle = '#6d4c41'
    g.beginPath()
    g.moveTo(11.2, -2.6)
    g.lineTo(17.8, -2.6)
    g.lineTo(17, 1.5)
    g.lineTo(12, 1.5)
    g.closePath()
    g.fill()
    daunKecil(g, 12.6, -8.6, 2.4, '#43a047')
    daunKecil(g, 16.4, -8.6, 2.4, '#43a047')
  } else if (id === 'burung-hantu-mini') {
    elips(g, 13.5, -8, 4.6, 5.4, '#efebe9')
    if (!dariBelakang) {
      lingkaran(g, 11.8, -9.4, 1.9, '#ffffff')
      lingkaran(g, 15.2, -9.4, 1.9, '#ffffff')
      lingkaran(g, 11.8, -9.4, 0.9, '#212121')
      lingkaran(g, 15.2, -9.4, 0.9, '#212121')
      g.fillStyle = '#ffb300'
      g.beginPath()
      g.moveTo(12.6, -7)
      g.lineTo(14.4, -7)
      g.lineTo(13.5, -5.6)
      g.closePath()
      g.fill()
    }
  } else if (id === 'epaulet-emas') {
    for (const s of [-1, 1]) {
      elips(g, s * 10.5, -3.4, 4.6, 2.2, '#ffd54a', s * 0.25)
      for (let i = 0; i < 4; i++) {
        garis(g, [[s * (8 + i * 1.8), -1.8], [s * (8 + i * 1.8), 1.4]], '#ffb300', 1.2)
      }
    }
  } else if (id === 'lencana-adiwiyata') {
    lingkaran(g, 6, 3.5, 3.2, '#2e7d32')
    daunKecil(g, 6, 3.5, 2, '#ffffff')
  } else if (id === 'lencana-pahlawan-sampah') {
    g.fillStyle = '#43a047'
    g.strokeStyle = '#ffd54a'
    g.lineWidth = 1
    g.beginPath()
    g.moveTo(6, -0.6)
    g.lineTo(9.6, 0.8)
    g.lineTo(9.6, 4.6)
    g.quadraticCurveTo(9.6, 7.4, 6, 8.6)
    g.quadraticCurveTo(2.4, 7.4, 2.4, 4.6)
    g.lineTo(2.4, 0.8)
    g.closePath()
    g.fill()
    g.stroke()
    g.strokeStyle = '#ffffff'
    g.lineWidth = 1.2
    g.beginPath()
    g.arc(6, 4.2, 2, Math.PI * 0.4, Math.PI * 1.9)
    g.stroke()
  } else if (id === 'lencana-streak-30') {
    lingkaran(g, 6, 3.5, 4, '#fff8e1')
    g.strokeStyle = '#ffb300'
    g.lineWidth = 1.2
    g.beginPath()
    g.arc(6, 3.5, 4, 0, Math.PI * 2)
    g.stroke()
    g.fillStyle = '#e65100'
    g.font = fontLabelCanvas(4.6, 700)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('30', 6, 3.7)
  } else if (id === 'selempang-diagonal') {
    g.save()
    rr(g, -10, -4, 20, 15, 7)
    g.clip()
    g.fillStyle = '#2e7d32'
    g.strokeStyle = '#ffd54a'
    g.lineWidth = 1.2
    g.beginPath()
    g.moveTo(-10, -1)
    g.lineTo(-3, -4)
    g.lineTo(10, 8)
    g.lineTo(10, 11)
    g.lineTo(3, 11)
    g.lineTo(-10, 2)
    g.closePath()
    g.fill()
    g.stroke()
    g.restore()
  } else if (id === 'tali-id-card') {
    garis(g, [[-3.6, -3.5], [0, 4.6], [3.6, -3.5]], '#2e7d32', 1.8)
    g.fillStyle = '#ffffff'
    g.strokeStyle = 'rgba(38,48,31,0.35)'
    g.lineWidth = 0.9
    rr(g, -3.4, 4.6, 6.8, 9, 1.2)
    g.fill()
    g.stroke()
    lingkaran(g, 0, 7.6, 1.7, '#ffd9b3')
    g.fillStyle = '#2e7d32'
    g.fillRect(-2.2, 10.6, 4.4, 2)
  } else if (id === 'tas-dada') {
    garis(g, [[-8, -3.5], [8, 9.5]], '#37474f', 2)
    garis(g, [[8, -3.5], [-8, 9.5]], '#37474f', 2)
    g.fillStyle = '#263238'
    rr(g, -5.4, 1.6, 10.8, 8, 2.4)
    g.fill()
    daunKecil(g, 0, 6.4, 2, '#66bb6a')
  } else if (id === 'rompi-relawan-hijau') {
    g.fillStyle = '#43a047'
    rr(g, -10, -4, 20, 15, 6)
    g.fill()
    g.fillStyle = '#f5f5f0'
    g.beginPath()
    g.moveTo(-4.4, -4)
    g.lineTo(0, 3.4)
    g.lineTo(4.4, -4)
    g.lineTo(6.4, -2.8)
    g.lineTo(0, 6.6)
    g.lineTo(-6.4, -2.8)
    g.closePath()
    g.fill()
    g.fillStyle = '#cfd8dc'
    g.fillRect(-10, 6.4, 20, 2.4)
  } else if (id === 'ikat-pinggang-sekolah' || id === 'tumbler-gantung') {
    g.fillStyle = '#212121'
    g.fillRect(-10, 7.5, 20, 3.4)
    if (!dariBelakang) {
      g.strokeStyle = '#cfd8dc'
      g.lineWidth = 1.2
      rr(g, -2.6, 7.7, 5.2, 3, 0.8)
      g.stroke()
    }
    if (id === 'tumbler-gantung') {
      g.fillStyle = '#2e7d32'
      rr(g, 10.5, 11, 5, 9, 2)
      g.fill()
      g.fillStyle = '#1b5e20'
      rr(g, 11.2, 9.2, 3.6, 2.4, 1)
      g.fill()
    }
  } else if (id === 'kotak-bekal-kain') {
    g.fillStyle = '#ef9a9a'
    rr(g, 8.5, 10.5, 9, 7.5, 1.6)
    g.fill()
    garis(g, [[8.5, 13.4], [17.5, 13.4]], '#ffffff', 1.1)
    garis(g, [[12.5, 10.5], [12.5, 18]], '#ffffff', 1.1)
    lingkaran(g, 13, 9.6, 1.5, '#c62828')
  } else if (id === 'tas-pinggang') {
    g.fillStyle = '#37474f'
    g.fillRect(-10, 7.5, 20, 3)
    if (!dariBelakang) {
      g.fillStyle = '#2e7d32'
      rr(g, -6, 9.6, 12, 6.4, 2.6)
      g.fill()
      daunKecil(g, 0, 13, 1.9, '#c8e6c9')
    }
  } else if (id === 'sabuk-perkakas-kebun') {
    g.fillStyle = '#6d4c41'
    g.fillRect(-10.5, 7.2, 21, 3.6)
    g.fillStyle = '#8d6e63'
    rr(g, -9.5, 10.4, 5.6, 6, 1.2)
    g.fill()
    rr(g, 3.9, 10.4, 5.6, 6, 1.2)
    g.fill()
    garis(g, [[-7.6, 10.4], [-6.6, 6.4]], '#90a4ae', 1.3)
  } else if (id === 'sarung-pedang-kayu') {
    g.fillStyle = '#6d4c41'
    g.beginPath()
    g.moveTo(-8, 8)
    g.lineTo(-14.5, 17.5)
    g.lineTo(-11.4, 19)
    g.lineTo(-5.4, 10.4)
    g.closePath()
    g.fill()
    g.save()
    g.translate(-6.8, 6.6)
    g.rotate(0.42)
    g.fillStyle = '#a1887f'
    rr(g, -1.4, -3.4, 2.8, 5.4, 1.2)
    g.fill()
    g.restore()
  } else if (id === 'kain-tenun-nusantara') {
    g.fillStyle = '#8e24aa'
    g.fillRect(-10.5, 7.2, 21, 3.8)
    g.fillStyle = '#ffd54a'
    for (let i = 0; i < 5; i++) {
      const x = -8 + i * 4
      g.beginPath()
      g.moveTo(x, 11)
      g.lineTo(x + 2, 14)
      g.lineTo(x + 4, 11)
      g.closePath()
      g.fill()
    }
    g.fillStyle = '#8e24aa'
    g.beginPath()
    g.moveTo(6.5, 11)
    g.lineTo(10.5, 11)
    g.lineTo(9, 19)
    g.lineTo(5.6, 17.4)
    g.closePath()
    g.fill()
  } else if (id === 'rantai-gantungan-kunci') {
    g.strokeStyle = '#90a4ae'
    g.lineWidth = 1
    g.beginPath()
    g.arc(11.5, 10.5, 3.4, Math.PI * 0.9, Math.PI * 2.1)
    g.stroke()
    daunKecil(g, 11.5, 15.6, 2.1, '#66bb6a')
    lingkaran(g, 8.4, 15.4, 1.7, '#ffd54a')
    lingkaran(g, 14.8, 16.8, 1.7, '#42a5f5')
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
  const warnaKulit = penampilan?.kulit ?? '#ffd9b3'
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
  // Tipe badan + tinggi: skala halus mengelilingi titik kaki (0,16).
  const skalaX = penampilan?.tipeBadan === 'ramping' ? 0.93 : penampilan?.tipeBadan === 'berisi' ? 1.12 : 1
  const skalaY = penampilan?.tinggi === 'pendek' ? 0.94 : penampilan?.tinggi === 'tinggi' ? 1.05 : 1
  if (skalaX !== 1 || skalaY !== 1) {
    g.translate(0, 16)
    g.scale(skalaX, skalaY)
    g.translate(0, -16)
  }
  const langkah = p.bergerak && !reduced ? Math.sin(p.fase) * 3 : 0
  const dariBelakang = p.arah === 'atas'
  // Aksesoris belakang di belakang badan (sayap/jubah/ransel/ekor/dll);
  // dari belakang, ransel/jubah/pedang/gitar menimpa punggung.
  const belakangDiPunggung = ['ransel-daur-ulang', 'jubah-pahlawan', 'jubah-hutan', 'pedang-kayu', 'pedang-cahaya-hijau', 'gitar-akustik']
  const idBelakang = penampilan?.aksesoris.belakang ? idBaru(penampilan.aksesoris.belakang) : null
  if (idBelakang && !(dariBelakang && belakangDiPunggung.includes(idBelakang))) {
    gambarAksesorisBelakang(g, idBelakang, false)
  }
  // Bagian bawah: celana panjang (siswa) atau rok trapesium (siswi,
  // bergoyang sedikit saat berjalan) + sepatu dua membulat terpisah.
  if (siswi) {
    const goyang = langkah * 0.3
    g.fillStyle = warnaKulit
    rr(g, -6.5, 13, 4.4, 4, 1.6)
    g.fill()
    rr(g, 2.1, 13, 4.4, 4, 1.6)
    g.fill()
    g.fillStyle = warnaBawah
    g.beginPath()
    g.moveTo(-8, 7)
    g.lineTo(8, 7)
    g.lineTo(11 + goyang, 16)
    g.lineTo(-11 + goyang, 16)
    g.closePath()
    g.fill()
    g.strokeStyle = 'rgba(38,48,31,0.25)'
    g.lineWidth = 1.2
    g.beginPath()
    g.moveTo(-11 + goyang, 16)
    g.lineTo(11 + goyang, 16)
    g.stroke()
    g.fillStyle = warnaSepatu
    rr(g, -7.4, 15.4, 5.6, 2.6, 1.3)
    g.fill()
    rr(g, 1.8, 15.4, 5.6, 2.6, 1.3)
    g.fill()
  } else {
    g.fillStyle = warnaBawah
    rr(g, -7, 8 + langkah * 0.3, 5, 8, 2)
    g.fill()
    rr(g, 2, 8 - langkah * 0.3, 5, 8, 2)
    g.fill()
    g.fillStyle = warnaSepatu
    rr(g, -7.8, 14.6 + langkah * 0.3, 6.4, 2.8, 1.4)
    g.fill()
    rr(g, 1.4, 14.6 - langkah * 0.3, 6.4, 2.8, 1.4)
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
  if (!penampilan?.tanpaDasi) {
    g.fillStyle = warnaKerah
    g.fillRect(-10, -4, 20, 4)
  }
  // Detail pakaian non-seragam.
  if (penampilan && !dariBelakang) {
    if (penampilan.bajuId === 'kaos') {
      lingkaran(g, 0, 4, 3.2, 'rgba(255,255,255,0.9)')
      daunKecil(g, 0, 4, 2, '#2e7d32')
    } else if (penampilan.bajuId === 'hoodie') {
      garis(g, [[-2, -1], [-2.8, 4]], '#ffffff', 1.3)
      garis(g, [[2, -1], [2.8, 4]], '#ffffff', 1.3)
      g.fillStyle = '#43a047'
      rr(g, -5, 6.4, 10, 4.4, 1.6)
      g.fill()
    } else if (penampilan.bajuId === 'almamater') {
      g.fillStyle = '#f5f5f0'
      g.beginPath()
      g.moveTo(-4.4, -4)
      g.lineTo(0, 3.4)
      g.lineTo(4.4, -4)
      g.lineTo(6.4, -2.6)
      g.lineTo(0, 6.4)
      g.lineTo(-6.4, -2.6)
      g.closePath()
      g.fill()
      lingkaran(g, 6.4, 3.4, 1.9, '#ffd54a')
    } else if (penampilan.bajuId === 'batik') {
      for (const [x, y] of [
        [-5.5, 0.5],
        [0, 0.5],
        [5.5, 0.5],
        [-2.8, 5],
        [2.8, 5],
        [-5.5, 9.4],
        [0, 9.4],
        [5.5, 9.4],
      ] as const) {
        g.strokeStyle = '#ffcc80'
        g.lineWidth = 1.1
        g.beginPath()
        g.arc(x, y, 1.5, 0, Math.PI * 2)
        g.stroke()
      }
    } else if (penampilan.bajuId === 'pramuka') {
      g.fillStyle = '#ffffff'
      g.beginPath()
      g.moveTo(-7, -3.6)
      g.lineTo(7, -3.6)
      g.lineTo(0, 6.6)
      g.closePath()
      g.fill()
      g.fillStyle = '#c62828'
      g.beginPath()
      g.moveTo(-7, -3.6)
      g.lineTo(0, 6.6)
      g.lineTo(-3.5, -3.6)
      g.closePath()
      g.fill()
      lingkaran(g, 0, -1, 1.6, '#5d4037')
    }
  }
  // Lengan mengayun tipis berlawanan arah dengan langkah kaki + tangan.
  g.fillStyle = warnaBaju
  rr(g, -13, -2 - langkah * 0.3, 4, 10, 2)
  g.fill()
  rr(g, 9, -2 + langkah * 0.3, 4, 10, 2)
  g.fill()
  lingkaran(g, -11, 8.6 - langkah * 0.3, 2, warnaKulit)
  lingkaran(g, 11, 8.6 + langkah * 0.3, 2, warnaKulit)
  // Dasi abu-abu + badge OSIS di dada (baju santai tanpa dasi; dasi
  // bawaan disembunyikan bila slot Leher terisi, badge bila slot
  // Depan terisi — aturan bentrok katalog).
  if (!penampilan?.tanpaDasi && !dariBelakang) {
    if (!penampilan?.aksesoris.leher) {
      g.fillStyle = '#78909c'
      g.beginPath()
      g.moveTo(-2, 0)
      g.lineTo(2, 0)
      g.lineTo(2.5, 6)
      g.lineTo(0, 8.5)
      g.lineTo(-2.5, 6)
      g.closePath()
      g.fill()
    }
    if (!penampilan?.aksesoris.depan) lingkaran(g, 6, 4, 2, '#ffd54a')
  }
  if (idBelakang && dariBelakang && belakangDiPunggung.includes(idBelakang)) {
    gambarAksesorisBelakang(g, idBelakang, true)
  }
  // Kepala + hijab/rambut.
  if (penampilan?.hijab) gambarHijabLuar(g, penampilan.hijab.warna, penampilan.hijab.model)
  lingkaran(g, 0, -13, 10, warnaKulit)
  g.strokeStyle = 'rgba(38,48,31,0.25)'
  g.lineWidth = 1.2
  g.beginPath()
  g.arc(0, -13, 10, 0, Math.PI * 2)
  g.stroke()
  if (dariBelakang) {
    if (penampilan?.hijab) {
      gambarHijabLuar(g, penampilan.hijab.warna, penampilan.hijab.model)
    } else if (penampilan?.rambut !== 'botak') {
      lingkaran(g, 0, -13.4, 10.4, warnaRambut)
      if (siswi && ['panjang', 'poni', 'bergelombang', 'kepang'].includes(penampilan?.rambut ?? '')) {
        g.fillStyle = warnaRambut
        rr(g, -10.5, -16, 21, 20, 6)
        g.fill()
      }
    }
  } else if (!penampilan?.hijab) {
    gambarRambut(g, penampilan?.rambut ?? 'rapi', warnaRambut)
  }
  // Wajah (tidak terlihat saat menghadap ke atas).
  if (!dariBelakang) {
    const ex = p.arah === 'kiri' ? -2 : p.arah === 'kanan' ? 2 : 0
    gambarWajah(
      g,
      penampilan?.mata ?? 'bulat',
      penampilan?.ekspresi ?? 'senyum',
      penampilan?.alis ?? 'natural',
      warnaRambut,
      ex,
      siswi,
    )
    if (penampilan?.hijab) gambarHijabBingkai(g, penampilan.hijab.warna, penampilan.hijab.model)
  }
  // Aksesoris depan berurutan lapisan: pinggang, depan, leher, bahu,
  // wajah (tidak tampil dari belakang), kepala (di atas hijab/rambut).
  if (penampilan) {
    const aks = penampilan.aksesoris
    if (aks.pinggang) gambarAksesorisDepan(g, aks.pinggang, dariBelakang)
    if (!dariBelakang) {
      if (aks.depan) gambarAksesorisDepan(g, aks.depan)
      if (aks.leher) gambarAksesorisDepan(g, aks.leher)
    }
    if (aks.bahu) gambarAksesorisDepan(g, aks.bahu, dariBelakang)
    if (aks.wajah && !dariBelakang) gambarAksesorisDepan(g, aks.wajah)
    if (aks.kepala) gambarAksesorisDepan(g, aks.kepala, dariBelakang)
  }
  // Partikel set bonus di peta: kilau emas sederhana mengelilingi
  // tokoh bila 3+ item satu set dipakai bersamaan.
  if (penampilan?.partikelSet) {
    const kilau: [number, number, number][] = [
      [-19, -18, 2.6],
      [19, -22, 3],
      [-22, 2, 2.2],
      [22, 6, 2.6],
      [0, -30, 2.2],
    ]
    g.fillStyle = '#ffd54a'
    for (const [x, y, r] of kilau) {
      g.beginPath()
      g.moveTo(x, y - r)
      g.lineTo(x + r * 0.35, y - r * 0.35)
      g.lineTo(x + r, y)
      g.lineTo(x + r * 0.35, y + r * 0.35)
      g.lineTo(x, y + r)
      g.lineTo(x - r * 0.35, y + r * 0.35)
      g.lineTo(x - r, y)
      g.lineTo(x - r * 0.35, y - r * 0.35)
      g.closePath()
      g.fill()
    }
  }
  g.restore()
}
