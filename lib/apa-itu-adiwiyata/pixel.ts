// Mode pixel peta Jelajah — integrasi bertahap aset pixel serius
// (tilemap + props + sprite cewek/cowok/hijab/Magi/NPC).
//
// Bawaan AKTIF sejak persetujuan pengguna 20 Des 2026; rollback per
// kunjungan lewat ?pixel=0, aktif paksa ?pixel=1. Mode ini hanya
// mengganti cara menggambar peta/aktor di canvas Jelajah — logika
// misi, simpanan akun, arkade, ekonomi, dan lingkaran misi selesai
// tidak disentuh. Bila aset gagal dimuat, gambar vektor lama dipakai.

export type SpritePixel = 'cewek' | 'cowok' | 'hijab' | 'magi' | 'npc'

const BERKAS: Record<SpritePixel | 'tileset' | 'props', string> = {
  tileset: '/game/pixel/tileset.png',
  props: '/game/pixel/props.png',
  cewek: '/game/pixel/cewek.png',
  cowok: '/game/pixel/cowok.png',
  hijab: '/game/pixel/hijab.png',
  magi: '/game/pixel/magi.png',
  npc: '/game/pixel/npc.png',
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
  g.imageSmoothingEnabled = false
  g.drawImage(img, kolom * 64, baris * 80, 64, 80, x - lebar / 2, y - tinggi, lebar, tinggi)
  return true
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
