// Mode pixel peta Jelajah — integrasi bertahap aset pixel serius
// (tilemap + props + sprite cewek/cowok/hijab/Magi/NPC).
//
// Bawaan AKTIF sejak persetujuan pengguna 20 Des 2026; rollback per
// kunjungan lewat ?pixel=0, aktif paksa ?pixel=1. Mode ini hanya
// mengganti cara menggambar peta/aktor di canvas Jelajah — logika
// misi, simpanan akun, arkade, ekonomi, dan lingkaran misi selesai
// tidak disentuh. Bila aset gagal dimuat, gambar vektor lama dipakai.

import { identitasTokoh } from './content/identitas-tokoh'

export type SpritePixel = 'cewek' | 'cowok' | 'hijab' | 'magi' | 'npc'

const BERKAS: Record<SpritePixel | 'tileset' | 'props', string> = {
  tileset: '/pixel-game/tileset.png',
  props: '/pixel-game/props.png',
  cewek: '/pixel-game/cewek.png',
  cowok: '/pixel-game/cowok.png',
  hijab: '/pixel-game/hijab.png',
  magi: '/pixel-game/magi.png',
  npc: '/pixel-game/npc.png',
}

const cache = new Map<string, HTMLImageElement>()
let mulaiDimuat = false

/** Mulai memuat semua aset pixel (sekali). Aman dipanggil berulang. */
export function muatAsetPixel(): void {
  if (mulaiDimuat || typeof window === 'undefined') return
  mulaiDimuat = true
  for (const [nama, src] of Object.entries(BERKAS)) {
    const img = new Image()
    img.src = src
    cache.set(nama, img)
  }
}

/** Gambar aset bila sudah termuat penuh, selain itu null (fallback vektor). */
export function asetPixel(nama: SpritePixel | 'tileset' | 'props'): HTMLImageElement | null {
  const img = cache.get(nama)
  return img && img.complete && img.naturalWidth > 0 ? img : null
}

/** true bila mode pixel aktif untuk kunjungan ini. */
export function pixelAktif(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const q = new URLSearchParams(window.location.search).get('pixel')
    if (q === '0') return false
    if (q === '1') return true
  } catch {
    // abaikan, pakai bawaan
  }
  return true
}

// Baris sheet sprite: 0 bawah, 1 kiri, 2 kanan, 3 atas.
// Kolom: langkah1, netral, langkah2, netral. Sel 64x80, kaki y=77-78.
const BARIS_ARAH: Record<string, number> = { bawah: 0, kiri: 1, kanan: 2, atas: 3 }

/**
 * Gambar sprite aktor pixel dengan alas kaki di (x, y).
 * tinggi = tinggi tampil px dunia. fase = fase langkah pemain/NPC;
 * bergerak=false menampilkan frame netral.
 * Mengembalikan false bila aset belum termuat (pemanggil fallback vektor).
 */
export function gambarSpritePixel(
  g: CanvasRenderingContext2D,
  nama: SpritePixel,
  x: number,
  y: number,
  tinggi: number,
  arah: string,
  bergerak: boolean,
  fase: number,
): boolean {
  const img = asetPixel(nama)
  if (!img) return false
  const baris = BARIS_ARAH[arah] ?? 0
  const kolom = bergerak ? Math.abs(Math.floor(fase / Math.PI)) % 4 : 1
  const lebar = (tinggi * 64) / 80
  // Idle hidup: napas naik-turun 1px dan sesekali frame netral bergeser,
  // tetap snap piksel bulat supaya tidak shimmer di A22.
  const napas = bergerak || fase === 1 ? 0 : Math.round(Math.sin(fase * 2.2))
  g.imageSmoothingEnabled = false
  g.drawImage(img, kolom * 64, baris * 80, 64, 80, Math.round(x - lebar / 2), Math.round(y - tinggi + napas), lebar, tinggi)
  return true
}

/** Lapisan item Ruang Ganti di atas sprite pixel pemain.
 * Satu keluarga bentuk blok tegas untuk semua slot: kepala, wajah,
 * leher, bahu, depan, belakang, pinggang, sepatu. Warna diturunkan
 * dari id item supaya item berbeda tetap terbaca berbeda. */
export function gambarLapisanItemPixel(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  tinggi: number,
  penampilan: {
    kepala: string | null; wajah: string | null; leher: string | null
    bahu: string | null; depan: string | null; belakang: string | null
    pinggang: string | null; sepatu: string; baju: string
  },
  arah = 'bawah',
): void {
  const s = tinggi / 80
  const px = (dx: number, dy: number, w: number, h: number, warna: string) => {
    g.fillStyle = warna
    g.fillRect(Math.round(x + dx * s), Math.round(y + dy * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)))
  }
  const warnaDari = (id: string) => {
    let n = 0
    for (const c of id) n = (n * 31 + c.charCodeAt(0)) % 360
    return `hsl(${n} 62% 46%)`
  }
  // Belakang: tas/ransel/sayap di sisi badan.
  if (penampilan.belakang) {
    const w = warnaDari(penampilan.belakang)
    px(-24, -52, 10, 30, w); px(14, -52, 10, 30, w); px(-24, -52, 48, 6, 'rgba(0,0,0,.18)')
  }
  // Sepatu berwarna pilihan.
  if (penampilan.sepatu && penampilan.sepatu !== 'hitam') {
    const w = warnaDari(penampilan.sepatu)
    px(-13, -5, 11, 5, w); px(3, -5, 11, 5, w)
  }
  // Pinggang: ikat/sabuk.
  if (penampilan.pinggang) px(-15, -28, 30, 5, warnaDari(penampilan.pinggang))
  // Depan: pin/lencana/celemek kecil.
  if (penampilan.depan) { px(6, -48, 9, 9, warnaDari(penampilan.depan)); px(8, -46, 5, 5, '#fff7d6') }
  // Leher: syal/kalung.
  if (penampilan.leher) { px(-11, -56, 22, 6, warnaDari(penampilan.leher)); px(-3, -50, 6, 12, warnaDari(penampilan.leher)) }
  // Bahu: burung/boneka/bros di bahu kanan.
  if (penampilan.bahu) { px(13, -62, 11, 11, warnaDari(penampilan.bahu)); px(16, -65, 5, 5, '#fff7d6') }
  // Wajah: kacamata/masker.
  if (penampilan.wajah && arah !== 'atas') {
    const w = penampilan.wajah.includes('masker') ? '#bfe3d2' : '#16324f'
    if (penampilan.wajah.includes('masker')) px(-10, -66, 20, 8, w)
    else { px(-13, -70, 10, 3, w); px(3, -70, 10, 3, w); px(-3, -69, 6, 2, w) }
  }
  // Kepala: topi/mahkota/pita menutupi puncak kepala.
  if (penampilan.kepala) {
    const w = warnaDari(penampilan.kepala)
    px(-16, -82, 32, 8, w); px(-19, -75, 38, 4, w)
    if (penampilan.kepala.includes('mahkota')) { px(-14, -90, 6, 9, '#f2b705'); px(-3, -92, 6, 11, '#f2b705'); px(8, -90, 6, 9, '#f2b705') }
    if (penampilan.kepala.includes('pita')) { px(8, -86, 12, 8, '#e76f9a'); px(12, -84, 4, 4, '#fff') }
  }
}

/** Kilau lingkungan pixel di dalam viewport: air, panel, rumput/bunga.
 * Deterministik dari posisi dunia + waktu, jumlah dibatasi, snap bulat. */
export function gambarKilauLingkunganPixel(
  g: CanvasRenderingContext2D,
  jendelaX: number, jendelaY: number, vw: number, vh: number,
  detik: number, reduced: boolean,
): void {
  if (reduced) return
  const langkah = 72
  const mulaiX = Math.floor(jendelaX / langkah) * langkah
  const mulaiY = Math.floor(jendelaY / langkah) * langkah
  let digambar = 0
  for (let wy = mulaiY; wy < jendelaY + vh && digambar < 42; wy += langkah) {
    for (let wx = mulaiX; wx < jendelaX + vw && digambar < 42; wx += langkah) {
      const benih = Math.abs(Math.sin(wx * 12.9898 + wy * 78.233) * 43758.5453) % 1
      const fase = (detik * 0.7 + benih * 6.28) % 6.28
      if (fase > 1.15) continue
      const x = Math.round(wx + benih * 44)
      const y = Math.round(wy + ((benih * 97) % 44))
      const a = Math.sin((fase / 1.15) * Math.PI)
      g.globalAlpha = 0.16 + a * 0.5
      g.fillStyle = benih > 0.72 ? '#fff3a6' : '#dff6ff'
      g.fillRect(x - 4, y, 9, 2); g.fillRect(x, y - 4, 2, 9)
      digambar += 1
    }
  }
  g.globalAlpha = 1
}

// Tile tileset.png: tile 32px, sheet 256x64.
export const TILE = {
  rumput: [0, 32, 64],
  paving: [96, 128, 160],
  tanah: 192,
  air: [0, 32, 64],
} as const

/** Isi persegi dengan tile berulang (varian bergiliran supaya tidak monoton). */
export function isiTilePixel(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  varianX: readonly number[],
  barisY: number,
  ukuran = 48,
): boolean {
  const img = asetPixel('tileset')
  if (!img) return false
  g.imageSmoothingEnabled = false
  let i = 0
  for (let ty = y; ty < y + h; ty += ukuran) {
    let j = 0
    for (let tx = x; tx < x + w; tx += ukuran) {
      const sx = varianX[(i + j) % varianX.length]
      g.drawImage(img, sx, barisY, 32, 32, tx, ty, Math.min(ukuran, x + w - tx), Math.min(ukuran, y + h - ty))
      j += 1
    }
    i += 1
  }
  return true
}

// Props props.png (manifest pixel-serius): anchor bottom-center.
export const PROP = {
  pohonBesar: { x: 4, y: 4, w: 96, h: 128 },
  pohonKecil: { x: 104, y: 4, w: 64, h: 96 },
  semak: { x: 172, y: 4, w: 64, h: 48 },
  bunga: { x: 240, y: 4, w: 48, h: 48 },
  bangku: { x: 292, y: 4, w: 96, h: 48 },
  panelSurya: { x: 392, y: 4, w: 96, h: 80 },
  bedeng: { x: 492, y: 4, w: 128, h: 64 },
  gerbang: { x: 624, y: 4, w: 160, h: 128 },
  gedung: { x: 4, y: 136, w: 256, h: 192 },
  bakOrganik: { x: 264, y: 136, w: 48, h: 64 },
  bakAnorganik: { x: 316, y: 136, w: 48, h: 64 },
  bakKertas: { x: 368, y: 136, w: 48, h: 64 },
  bakResidu: { x: 420, y: 136, w: 48, h: 64 },
  bakB3: { x: 472, y: 136, w: 48, h: 64 },
  lampu: { x: 552, y: 136, w: 32, h: 96 },
  papan: { x: 588, y: 136, w: 96, h: 80 },
} as const

export type NamaProp = keyof typeof PROP

/** Gambar prop pixel, alas bawah-tengah di (x, y), skala terhadap ukuran asli. */
export function gambarPropPixel(
  g: CanvasRenderingContext2D,
  nama: NamaProp,
  x: number,
  y: number,
  skala = 1,
): boolean {
  const img = asetPixel('props')
  if (!img) return false
  const p = PROP[nama]
  g.imageSmoothingEnabled = false
  g.drawImage(img, p.x, p.y, p.w, p.h, x - (p.w * skala) / 2, y - p.h * skala, p.w * skala, p.h * skala)
  return true
}

export type EkspresiNpc = 'senang' | 'kaget' | 'sedih' | 'kesal' | 'berpikir' | 'tertawa' | 'lelah' | 'semangat' | 'biasa'

const EKSPRESI: EkspresiNpc[] = ['senang', 'berpikir', 'semangat', 'tertawa', 'biasa', 'kaget', 'lelah', 'senang']

function benihNama(nama: string): number {
  let n = 0
  for (const c of nama) n = (n * 33 + c.charCodeAt(0)) >>> 0
  return n
}

/** Jenis NPC dari nama/peran: siluet dasar berbeda-beda. */
export function jenisNpcPixel(nama: string): SpritePixel {
  if (nama === 'Magi') return 'magi'
  if (/Sinta|Rani|Dara|Lala|Naya|Dewi|Bu |Ibu|Mbak/.test(nama)) return nama === 'Sinta' || nama === 'Mbak Rani' ? 'hijab' : 'cewek'
  if (/Kak|Dimas|Bimo|Yoga|Raka|Fajar/.test(nama)) return 'cowok'
  return 'npc'
}

/** NPC pixel bervariasi dan ekspresif.
 * Variasi: sheet dasar per jenis, warna pakaian/kulit/rambut dari benih
 * nama, aksesori peran (topi kebun, celemek kantin, rompi satpam,
 * kacamata, tas, payung kecil). Ekspresi berganti halus mengikuti
 * waktu: simbol pikiran, keringat, bintang semangat, Z lelah, lompat
 * kecil, melambai, mengangguk/geleng lewat offset piksel bulat. */
export function gambarNpcPixelEkspresif(
  g: CanvasRenderingContext2D,
  nama: string,
  x: number, y: number, tinggi: number,
  detik: number, reduced: boolean, dekat = false,
  arahJalan = 'bawah', bergerakJalan = false, faseJalan = 0,
): boolean {
  const benih = benihNama(nama)
  const ekspresi: EkspresiNpc = reduced ? 'biasa' : EKSPRESI[Math.floor(detik / 3.2 + benih) % EKSPRESI.length]
  const lompat = !reduced && (ekspresi === 'semangat' || ekspresi === 'tertawa') ? -Math.abs(Math.round(Math.sin(detik * 6 + benih) * 4)) : 0
  const angguk = !reduced && ekspresi === 'senang' ? Math.round(Math.sin(detik * 3 + benih)) : 0
  const geleng = !reduced && ekspresi === 'berpikir' ? Math.round(Math.sin(detik * 2.2 + benih) * 2) : 0
  const yy = y + lompat + angguk
  const xx = x + geleng
  const berhasil = gambarSpritePixel(g, jenisNpcPixel(nama), xx, yy, tinggi, arahJalan, bergerakJalan && !reduced, bergerakJalan ? faseJalan : reduced ? 1 : detik + benih * 0.01)
  if (!berhasil) return false
  const s = tinggi / 80
  const px = (dx: number, dy: number, w: number, h: number, warna: string) => {
    g.fillStyle = warna
    g.fillRect(Math.round(xx + dx * s), Math.round(yy + dy * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)))
  }
  const hue = benih % 360
  const identitas = identitasTokoh(nama)
  const warnaBaju = identitas?.baju ?? `hsl(${hue} 58% 42%)`
  // Pakaian peran: warna baku tabel identitas, hash hanya aksen NPC tanpa entri.
  px(-13, -50, 26, 18, warnaBaju)
  px(-13, -50, 26, 4, identitas?.rambut ?? `hsl(${hue} 65% 58%)`)
  // Aksesori peran.
  if (/Kebun|Jaka/.test(nama)) { px(-19, -78, 38, 5, '#c98a2e'); px(-12, -86, 24, 9, '#e0aa4e') }
  else if (/Kantin|Sari|Dewi/.test(nama)) { px(-11, -48, 22, 24, '#fdf6e3'); px(-11, -48, 22, 5, '#a13b3b') }
  else if (/Satpam|Jaga|Sehat/.test(nama)) { px(-16, -82, 32, 8, '#16324f'); px(-16, -52, 32, 6, '#f2b705') }
  else if (/Plastik/.test(nama)) { px(14, -46, 9, 20, '#bfe3f2'); px(16, -52, 5, 7, '#2e7fa8') }
  else if (/Sinta|Dara|Raka/.test(nama)) { px(-13, -70, 10, 3, '#16324f'); px(3, -70, 10, 3, '#16324f') }
  else if (benih % 3 === 0) { px(13, -44, 12, 16, `hsl(${(hue + 140) % 360} 60% 45%)`) } // tas samping
  else if (benih % 3 === 1) { px(-16, -82, 32, 7, `hsl(${(hue + 90) % 360} 55% 40%)`) } // topi
  // Melambai saat dekat / semangat: lengan blok bergerak.
  if (!reduced && (dekat || ekspresi === 'semangat')) {
    const ayun = Math.round(Math.sin(detik * 8 + benih) * 4)
    px(16, -64 + ayun, 6, 18, identitasTokoh(nama)?.baju ?? `hsl(${hue} 58% 42%)`)
    px(15, -70 + ayun, 8, 8, identitasTokoh(nama)?.kulit ?? '#f2c79b')
  }
  // Tanda ekspresi di atas kepala, tanpa emoji.
  if (!reduced && ekspresi !== 'biasa') {
    g.font = `900 ${Math.max(11, Math.round(13 * s))}px system-ui`
    g.textAlign = 'center'; g.textBaseline = 'middle'
    const tanda = ekspresi === 'kaget' ? '!' : ekspresi === 'berpikir' ? '?' : ekspresi === 'lelah' ? 'Z' : ekspresi === 'kesal' ? 'x' : ekspresi === 'sedih' ? '…' : '♪'
    g.fillStyle = 'rgba(10,51,35,.88)'
    g.beginPath(); g.arc(xx + 20 * s, yy - 88 * s, 9 * s, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#ffd75e'
    g.fillText(tanda, xx + 20 * s, yy - 88 * s)
    if (ekspresi === 'lelah' || ekspresi === 'kaget') { px(14, -72, 4, 7, '#7ec8e8') }
    if (ekspresi === 'senang' || ekspresi === 'tertawa') { px(-18, -66, 6, 4, '#f2a7a0'); px(12, -66, 6, 4, '#f2a7a0') }
  }
  return true
}

export type EkspresiPemain = EkspresiNpc | 'berhasil' | 'gagal'

/** Karakter utama pixel ekspresif, konsisten cowok/cewek/hijab.
 * Reaksi: berhasil lompat + bintang, gagal geleng + tanda x, dekat NPC
 * melambai, idle napas/angguk/berpikir berganti halus. Item berlapis
 * digambar sesudah sprite supaya tetap terbaca. */
export function gambarPemainPixelEkspresif(
  g: CanvasRenderingContext2D,
  nama: SpritePixel,
  x: number, y: number, tinggi: number,
  arah: string, bergerak: boolean, fase: number, detik: number, reduced: boolean,
  penampilan: Parameters<typeof gambarLapisanItemPixel>[4],
  reaksi: EkspresiPemain | null = null,
  dekatNpc = false,
): boolean {
  const siklus: EkspresiPemain[] = ['senang', 'berpikir', 'semangat', 'biasa', 'tertawa', 'lelah']
  const ekspresi: EkspresiPemain = reaksi ?? (bergerak || reduced ? 'biasa' : siklus[Math.floor(detik / 3.6) % siklus.length])
  const lompat = !reduced && (ekspresi === 'berhasil' || ekspresi === 'semangat' || ekspresi === 'tertawa')
    ? -Math.abs(Math.round(Math.sin(detik * 7) * 5)) : 0
  const geleng = !reduced && (ekspresi === 'gagal' || ekspresi === 'kesal' || ekspresi === 'berpikir')
    ? Math.round(Math.sin(detik * 5) * 3) : 0
  const angguk = !reduced && ekspresi === 'senang' ? Math.round(Math.sin(detik * 3.4)) : 0
  const xx = x + geleng
  const yy = y + lompat + angguk
  const berhasil = gambarSpritePixel(g, nama, xx, yy, tinggi, arah, bergerak && !reduced, bergerak ? fase : detik)
  if (!berhasil) return false
  gambarLapisanItemPixel(g, xx, yy, tinggi, penampilan, arah)
  const s = tinggi / 80
  if (!reduced && (dekatNpc || ekspresi === 'semangat' || ekspresi === 'berhasil')) {
    const ayun = Math.round(Math.sin(detik * 9) * 4)
    g.fillStyle = '#2e7d4f'
    g.fillRect(Math.round(xx + 16 * s), Math.round(yy + (-64 + ayun) * s), Math.max(2, Math.round(6 * s)), Math.max(2, Math.round(18 * s)))
    g.fillStyle = '#f2c79b'
    g.fillRect(Math.round(xx + 15 * s), Math.round(yy + (-70 + ayun) * s), Math.max(2, Math.round(8 * s)), Math.max(2, Math.round(8 * s)))
  }
  if (!reduced && ekspresi !== 'biasa') {
    const tanda = ekspresi === 'berhasil' ? '★' : ekspresi === 'gagal' || ekspresi === 'kesal' ? 'x' : ekspresi === 'kaget' ? '!' : ekspresi === 'berpikir' ? '?' : ekspresi === 'lelah' ? 'Z' : ekspresi === 'sedih' ? '…' : '♪'
    g.font = `900 ${Math.max(11, Math.round(13 * s))}px system-ui`
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillStyle = ekspresi === 'gagal' ? '#a13b3b' : 'rgba(10,51,35,.9)'
    g.beginPath(); g.arc(xx + 22 * s, yy - 90 * s, 10 * s, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#ffd75e'
    g.fillText(tanda, xx + 22 * s, yy - 90 * s)
    if (ekspresi === 'senang' || ekspresi === 'tertawa' || ekspresi === 'berhasil') {
      g.fillStyle = '#f2a7a0'
      g.fillRect(Math.round(xx - 18 * s), Math.round(yy - 66 * s), Math.max(2, Math.round(6 * s)), Math.max(2, Math.round(4 * s)))
      g.fillRect(Math.round(xx + 12 * s), Math.round(yy - 66 * s), Math.max(2, Math.round(6 * s)), Math.max(2, Math.round(4 * s)))
    }
  }
  return true
}
