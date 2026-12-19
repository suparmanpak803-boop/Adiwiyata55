// Mode pixel peta Jelajah — integrasi bertahap aset pixel serius
// (tilemap + props + sprite cewek/cowok/hijab/Magi/NPC).
//
// Bawaan AKTIF sejak persetujuan pengguna 20 Des 2026; rollback per
// kunjungan lewat ?pixel=0, aktif paksa ?pixel=1. Mode ini hanya
// mengganti cara menggambar peta/aktor di canvas Jelajah — logika
// misi, simpanan akun, arkade, ekonomi, dan lingkaran misi selesai
// tidak disentuh. Bila aset gagal dimuat, gambar vektor lama dipakai.

import { identitasTokoh } from './content/identitas-tokoh'
import { EMOTE, idleBerlapis, keterbukaanMata, lodAnimasi, rutinitasNpc, type EmoteId, type EkspresiHidup } from './karakter-hidup'

export interface OpsiHidup {
  /** Detik sejak pemain/NPC diam (idle berlapis). */
  detikIdle?: number
  emote?: EmoteId | null
  emoteMulai?: number
  /** Arah pandang -1..1 (look-at mata dulu, kepala menyusul lewat offset). */
  pandangX?: number
  pandangY?: number
  bicara?: boolean
  /** Pemain sedang melambai: NPC dekat membalas. */
  balasLambai?: boolean
  /** Reaksi lingkungan: basah/angin/panas/silau. */
  lingkungan?: 'basah' | 'angin' | 'panas' | 'silau' | null
  /** Jarak ke pemain untuk LOD animasi. */
  jarak?: number
  kurangiEfek?: boolean
}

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

/** Overlay wajah pixel: mata (kedip acak + look-at), alis, mulut per
 * ekspresi, mulut bicara. Hanya arah bawah/samping; belakang tanpa wajah.
 * Aksesori wajah digambar sesudah ini dan tidak menutupi mata/alis. */
export function gambarWajahPixel(
  g: CanvasRenderingContext2D, x: number, y: number, tinggi: number,
  arah: string, ekspresi: EkspresiHidup, detik: number, benih: number,
  opsi: OpsiHidup = {},
): void {
  if (arah === 'atas') return
  const s = tinggi / 80
  const px = (dx: number, dy: number, w: number, h: number, warna: string) => {
    g.fillStyle = warna
    g.fillRect(Math.round(x + dx * s), Math.round(y + dy * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)))
  }
  const samping = arah === 'kiri' ? -1 : arah === 'kanan' ? 1 : 0
  const lihatX = Math.max(-1, Math.min(1, (opsi.pandangX ?? samping) )) * 2
  const lihatY = Math.max(-1, Math.min(1, opsi.pandangY ?? 0)) * 1.5
  const buka = ekspresi === 'ngantuk' || ekspresi === 'lelah' ? 0.35 : keterbukaanMata(detik, benih)
  const mataY = -68 + lihatY
  const mata = (cx: number) => {
    if (buka < 0.35 || ekspresi === 'tertawa' || ekspresi === 'senang') px(cx - 3, mataY + 1, 6, 2, '#263238')
    else {
      px(cx - 3 + lihatX, mataY, 5, ekspresi === 'kaget' || ekspresi === 'takut' ? 7 : 5, '#263238')
      px(cx - 1 + lihatX, mataY + 1, 2, 2, '#ffffff')
    }
  }
  if (samping === 0) { mata(-8); mata(8) } else mata(samping * 7)
  // Alis mengikuti emosi.
  const alisY = ekspresi === 'kaget' || ekspresi === 'takut' ? -76 : ekspresi === 'marah' || ekspresi === 'kesal' || ekspresi === 'fokus' ? -73 : -74
  if (samping === 0) {
    px(-12, alisY + (ekspresi === 'sedih' ? 1 : 0), 8, 2, '#4a3220')
    px(4, alisY + (ekspresi === 'sedih' ? 1 : 0), 8, 2, '#4a3220')
  } else px(samping * 7 - 4, alisY, 8, 2, '#4a3220')
  // Mulut: bicara membuka-menutup, selain itu per ekspresi.
  const mx = samping * 5
  if (opsi.bicara) {
    const bukaMulut = Math.abs(Math.sin(detik * 11 + benih)) > 0.45
    px(mx - 3, -59, 6, bukaMulut ? 5 : 2, '#7a3b2e')
  } else if (ekspresi === 'tertawa' || ekspresi === 'antusias' || ekspresi === 'berhasil') {
    px(mx - 5, -60, 10, 5, '#7a3b2e'); px(mx - 5, -60, 10, 2, '#ffffff')
  } else if (ekspresi === 'kaget' || ekspresi === 'takut') px(mx - 2, -60, 5, 6, '#7a3b2e')
  else if (ekspresi === 'sedih' || ekspresi === 'gagal' || false) { px(mx - 4, -57, 8, 2, '#7a3b2e'); px(mx - 5, -59, 2, 2, '#7a3b2e'); px(mx + 3, -59, 2, 2, '#7a3b2e') }
  else if (ekspresi === 'marah' || ekspresi === 'kesal') px(mx - 4, -58, 8, 2, '#5d2a1e')
  else if (ekspresi === 'usil' || ekspresi === 'bangga') { px(mx - 4, -59, 7, 2, '#7a3b2e'); px(mx + 3, -61, 2, 2, '#7a3b2e') }
  else if (ekspresi === 'ngantuk') px(mx - 3, -60, 6, 4, '#8a4a3a')
  else { px(mx - 4, -59, 8, 2, '#7a3b2e'); px(mx - 5, -61, 2, 2, '#7a3b2e'); px(mx + 3, -61, 2, 2, '#7a3b2e') }
  if (ekspresi === 'malu' || ekspresi === 'senang' || ekspresi === 'tertawa') {
    px(-17, -63, 6, 3, 'rgba(242,140,140,.75)'); px(11, -63, 6, 3, 'rgba(242,140,140,.75)')
  }
  if (ekspresi === 'takut' || ekspresi === 'lelah' || opsi.lingkungan === 'basah') px(14, -72 + Math.round((detik * 14 + benih) % 8), 3, 6, '#7ec8e8')
  if (opsi.lingkungan === 'silau') { px(-13, mataY + 2, 26, 2, 'rgba(38,50,56,.55)') }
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
  hidup: { detik?: number; bergerak?: boolean; ekspresi?: EkspresiHidup; angin?: boolean; lod?: 0 | 1 | 2 } = {},
): void {
  const detikH = hidup.detik ?? 0
  const lod = hidup.lod ?? 0
  // Gerak sekunder ringan (spring sederhana, snap piksel): ayun dari
  // gerak badan + angin. LOD jauh mematikannya.
  const ayun = lod >= 1 ? 0 : Math.round(Math.sin(detikH * (hidup.bergerak ? 9 : 2.6)) * (hidup.angin ? 4 : hidup.bergerak ? 3 : 1))
  const ayunLambat = lod >= 1 ? 0 : Math.round(Math.sin(detikH * 2.1 + 1.3) * (hidup.angin ? 3 : 1))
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
  // Tas sekolah bawaan selalu terlihat dipakai (ransel di sisi badan +
  // tali bahu di dada), berayun saat jalan. Item belakang menggantikannya.
  if (!penampilan.belakang) {
    const sisi = arah === 'kiri' ? 1 : -1
    px(sisi * 16 + ayunLambat - 6, -54, 13, 28, '#16324f')
    px(sisi * 16 + ayunLambat - 6, -54, 13, 8, '#2e7fa8')
    px(sisi * 16 + ayunLambat - 2, -44, 5, 5, '#f2b705')
    if (arah !== 'atas') { px(-13, -56, 5, 20, '#16324f'); px(8, -56, 5, 20, '#16324f') }
  }
  // Belakang: sayap mengepak, jubah/ransel/ekor berayun, tanpa menembus badan.
  if (penampilan.belakang) {
    const w = warnaDari(penampilan.belakang)
    const idB = penampilan.belakang
    if (/sayap/.test(idB)) {
      const kepak = lod >= 1 ? 0 : Math.round(Math.abs(Math.sin(detikH * 7)) * 7)
      px(-30 - kepak, -64 + kepak, 16, 8, w); px(14 + kepak, -64 + kepak, 16, 8, w)
      px(-26 - kepak, -54 + kepak, 12, 7, w); px(14 + kepak, -54 + kepak, 12, 7, w)
    } else if (/ekor/.test(idB)) {
      const emosi = hidup.ekspresi === 'senang' || hidup.ekspresi === 'semangat' ? 5 : hidup.ekspresi === 'sedih' || hidup.ekspresi === 'takut' ? 0 : 2
      px(14, -26 - emosi + ayun, 14, 5, w); px(26, -30 - emosi + ayun * 2, 6, 5, w)
      px(-24, -52, 9, 26, w)
    } else {
      // Jubah/ransel/pedang punggung: ayun mengikuti kecepatan + angin.
      px(-24 + ayunLambat, -52, 10, 30 + Math.abs(ayun), w); px(14 + ayunLambat, -52, 10, 30 + Math.abs(ayun), w)
      px(-24, -52, 48, 6, 'rgba(0,0,0,.18)')
      if (/pedang/.test(idB)) { px(18 + ayunLambat, -78, 5, 30, '#c9d4dc'); px(16 + ayunLambat, -50, 9, 4, '#8a6a2f') }
    }
  }
  // Sepatu berwarna pilihan.
  if (penampilan.sepatu && penampilan.sepatu !== 'hitam') {
    const w = warnaDari(penampilan.sepatu)
    px(-13, -5, 11, 5, w); px(3, -5, 11, 5, w)
  }
  // Pinggang: ikat/sabuk.
  if (penampilan.pinggang) { px(-15, -28, 30, 5, warnaDari(penampilan.pinggang)); px(12 + ayun, -23, 8, 10, warnaDari(penampilan.pinggang)) } // tas pinggang berayun
  // Depan: pin/lencana/celemek kecil.
  if (penampilan.depan) { px(6 + ayunLambat, -48, 9, 9, warnaDari(penampilan.depan)); px(8 + ayunLambat, -46, 5, 5, '#fff7d6') } // lencana ikut napas/ayun
  // Leher: syal/kalung.
  if (penampilan.leher) { const wL = warnaDari(penampilan.leher); px(-11, -56, 22, 6, wL); px(-3 + ayun, -50, 6, 12, wL); if (/kalung/.test(penampilan.leher)) px(-2 + ayun * 2, -42, 4, 4, '#f2b705') } // syal/dasi melambai, kalung berayun
  // Bahu: burung/boneka/bros di bahu kanan.
  if (penampilan.bahu) {
    const wB = warnaDari(penampilan.bahu)
    if (/burung|boneka|kucing|hamster/.test(penampilan.bahu)) {
      // Teman bahu hidup: menoleh, berkedip, memantul kecil mengikuti emosi.
      const toleh = lod >= 1 ? 0 : Math.round(Math.sin(detikH * 1.7) * 2)
      const pantul = lod >= 1 ? 0 : Math.round(Math.abs(Math.sin(detikH * (hidup.ekspresi === 'semangat' ? 9 : 3))) * 2)
      px(13, -62 - pantul, 11, 11, wB); px(15 + toleh, -67 - pantul, 7, 6, wB)
      if (keterbukaanMata(detikH, 77) > 0.35) px(17 + toleh, -65 - pantul, 2, 2, '#263238')
      px(22 + toleh, -63 - pantul, 4, 2, '#f2b705')
    } else { px(13 + ayunLambat, -62, 11, 11, wB); px(16 + ayunLambat, -65, 5, 5, '#fff7d6') } // tas bahu berayun
  }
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
    if (/telinga|kucing|kelinci|beruang/.test(penampilan.kepala)) {
      // Telinga hewan mengikuti emosi: tegak kaget, turun sedih, goyang senang.
      const tegak = hidup.ekspresi === 'kaget' || hidup.ekspresi === 'takut' ? -4 : hidup.ekspresi === 'sedih' || hidup.ekspresi === 'ngantuk' ? 4 : 0
      const goyang = hidup.ekspresi === 'senang' || hidup.ekspresi === 'semangat' ? ayun : 0
      px(-15 + goyang, -92 + tegak, 7, 12, w); px(8 - goyang, -92 + tegak, 7, 12, w)
      px(-13 + goyang, -89 + tegak, 3, 6, '#f2a7c3'); px(10 - goyang, -89 + tegak, 3, 6, '#f2a7c3')
    }
    if (/tanduk/.test(penampilan.kepala)) { px(-17, -90, 6, 12, '#e8dcc0'); px(11, -90, 6, 12, '#e8dcc0') }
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

const EKSPRESI: EkspresiHidup[] = ['senang', 'berpikir', 'semangat', 'tertawa', 'biasa', 'kaget', 'lelah', 'senang', 'antusias', 'usil', 'bangga', 'malu']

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

function tandaEkspresi(g: CanvasRenderingContext2D, x: number, y: number, s: number, tanda: string, gagal = false) {
  if (!tanda) return
  g.font = `900 ${Math.max(11, Math.round(13 * s))}px system-ui`
  g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillStyle = gagal ? '#a13b3b' : 'rgba(10,51,35,.9)'
  g.beginPath(); g.arc(x + 21 * s, y - 89 * s, 10 * s, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#ffd75e'
  g.fillText(tanda, x + 21 * s, y - 89 * s)
}

/** NPC pixel hidup: rutinitas kontekstual (menyiram/menyapu/ngobrol/
 * duduk/patroli), menoleh ke pemain saat dekat, membalas lambaian,
 * ekspresi overlay wajah + kedip acak, idle berlapis, LOD jauh. */
export function gambarNpcPixelEkspresif(
  g: CanvasRenderingContext2D,
  nama: string,
  x: number, y: number, tinggi: number,
  detik: number, reduced: boolean, dekat = false,
  arahJalan = 'bawah', bergerakJalan = false, faseJalan = 0,
  opsi: OpsiHidup = {},
): boolean {
  const benih = benihNama(nama)
  const lod = opsi.kurangiEfek ? 1 : lodAnimasi(opsi.jarak ?? (dekat ? 0 : 300))
  const rutinitas = rutinitasNpc(nama, bergerakJalan)
  const idle = idleBerlapis(opsi.detikIdle ?? (detik + benih) % 24, benih)
  const ekspresi: EkspresiHidup = reduced ? 'biasa'
    : opsi.balasLambai && dekat ? 'senang'
    : dekat ? 'senang'
    : idle.lapisan > 0 && !bergerakJalan ? idle.ekspresi
    : EKSPRESI[Math.floor(detik / 3.2 + benih) % EKSPRESI.length]
  const lompat = !reduced && lod < 2 && (ekspresi === 'semangat' || ekspresi === 'tertawa') ? -Math.abs(Math.round(Math.sin(detik * 6 + benih) * 4)) : 0
  const duduk = !reduced && rutinitas === 'duduk' ? 7 : !reduced && idle.id === 'duduk' && !bergerakJalan ? 7 : 0
  const yy = y + lompat + duduk
  // Menoleh ke pemain saat dekat (mata/kepala), selain itu arah jalan/rutinitas.
  const arah = dekat && opsi.pandangX !== undefined
    ? (Math.abs(opsi.pandangX) > 0.55 ? (opsi.pandangX < 0 ? 'kiri' : 'kanan') : (opsi.pandangY ?? 0) < -0.55 ? 'atas' : 'bawah')
    : arahJalan
  const berhasil = gambarSpritePixel(g, jenisNpcPixel(nama), x, yy, tinggi, arah, bergerakJalan && !reduced, bergerakJalan ? faseJalan : reduced ? 1 : detik + benih * 0.01)
  if (!berhasil) return false
  const s = tinggi / 80
  const px = (dx: number, dy: number, w: number, h: number, warna: string) => {
    g.fillStyle = warna
    g.fillRect(Math.round(x + dx * s), Math.round(yy + dy * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)))
  }
  const hue = benih % 360
  const identitas = identitasTokoh(nama)
  const warnaBaju = identitas?.baju ?? `hsl(${hue} 58% 42%)`
  px(-13, -50, 26, 18, warnaBaju)
  px(-13, -50, 26, 4, identitas?.rambut ?? `hsl(${hue} 65% 58%)`)
  if (/Kebun|Jaka/.test(nama)) { px(-19, -78, 38, 5, '#c98a2e'); px(-12, -86, 24, 9, '#e0aa4e') }
  else if (/Kantin|Sari|Dewi/.test(nama)) { px(-11, -48, 22, 24, '#fdf6e3'); px(-11, -48, 22, 5, '#a13b3b') }
  else if (/Satpam|Jaga|Sehat/.test(nama)) { px(-16, -82, 32, 8, '#16324f'); px(-16, -52, 32, 6, '#f2b705') }
  else if (/Plastik/.test(nama)) { px(14, -46, 9, 20, '#bfe3f2'); px(16, -52, 5, 7, '#2e7fa8') }
  else if (benih % 3 === 1) { px(-16, -82, 32, 7, `hsl(${(hue + 90) % 360} 55% 40%)`) }
  // NPC sekolah terlihat membawa tas: ransel/tas bahu berayun saat jalan.
  if (!/Kebun|Kantin|Satpam|Jaka|Sari|Dewi/.test(nama)) {
    const ayunTas = bergerakJalan && !reduced ? Math.round(Math.sin(detik * 9 + benih) * 2) : 0
    px(-24 + ayunTas, -52, 11, 26, `hsl(${(hue + 140) % 360} 55% 38%)`)
    px(-24 + ayunTas, -52, 11, 7, `hsl(${(hue + 140) % 360} 65% 52%)`)
    if (arah !== 'atas') px(-13, -56, 4, 18, `hsl(${(hue + 140) % 360} 55% 38%)`)
  }
  // Rutinitas: alat + gestur, hanya LOD penuh/sedang dan tidak dekat dialog.
  if (!reduced && lod < 2 && !bergerakJalan) {
    const ayun = Math.round(Math.sin(detik * 3.4 + benih) * 5)
    if (rutinitas === 'menyiram') {
      px(15, -42 + ayun, 12, 9, '#3b7ea1'); px(25, -38 + ayun, 8, 3, '#3b7ea1')
      for (let i = 0; i < 3; i++) px(30 + i * 3, -30 + ayun + ((detik * 22 + i * 5 + benih) % 12), 2, 4, '#7ec8e8')
    } else if (rutinitas === 'menyapu') {
      px(14 + ayun, -48, 4, 34, '#8a6a2f'); px(8 + ayun, -14, 16, 6, '#c98a2e')
    } else if (rutinitas === 'ngobrol') {
      // Gestur tangan bergantian seperti mengobrol.
      const sisi = Math.sin(detik * 2.2 + benih) > 0 ? 1 : -1
      px(sisi * 16 - 3, -56 + ayun, 6, 14, warnaBaju)
      px(sisi * 16 - 4, -62 + ayun, 8, 7, identitas?.kulit ?? '#f2c79b')
    }
  }
  if (lod === 0) gambarWajahPixel(g, x, yy, tinggi, arah, ekspresi, detik, benih, { ...opsi, bicara: opsi.bicara || (rutinitas === 'ngobrol' && !dekat && Math.sin(detik * 0.9 + benih) > 0.2) })
  // Melambai: dekat, semangat, atau membalas lambaian pemain.
  if (!reduced && lod < 2 && (dekat || ekspresi === 'semangat' || opsi.balasLambai)) {
    const ayun = Math.round(Math.sin(detik * 8 + benih) * 4)
    px(16, -64 + ayun, 6, 18, warnaBaju)
    px(15, -70 + ayun, 8, 8, identitas?.kulit ?? '#f2c79b')
  }
  if (!reduced && lod < 2) {
    const tanda = ekspresi === 'kaget' || ekspresi === 'takut' ? '!' : ekspresi === 'berpikir' || ekspresi === 'bingung' ? '?' : ekspresi === 'lelah' || ekspresi === 'ngantuk' ? 'Z' : ekspresi === 'kesal' || ekspresi === 'marah' ? 'x' : ekspresi === 'sedih' ? '…' : ekspresi === 'biasa' ? '' : '♪'
    tandaEkspresi(g, x, yy, s, tanda)
  }
  return true
}

export type EkspresiPemain = EkspresiHidup

/** Karakter utama pixel hidup: lokomosi, idle berlapis bervariasi,
 * emote badan atas yang bisa dibatalkan input, ekspresi overlay,
 * look-at NPC dekat, reaksi lingkungan, aksesori sekunder, LOD. */
export function gambarPemainPixelEkspresif(
  g: CanvasRenderingContext2D,
  nama: SpritePixel,
  x: number, y: number, tinggi: number,
  arah: string, bergerak: boolean, fase: number, detik: number, reduced: boolean,
  penampilan: Parameters<typeof gambarLapisanItemPixel>[4],
  reaksi: EkspresiPemain | null = null,
  dekatNpc = false,
  opsi: OpsiHidup = {},
): boolean {
  const emote = opsi.emote ? EMOTE.find((e) => e.id === opsi.emote) : undefined
  const emoteAktif = !reduced && !bergerak && emote && detik - (opsi.emoteMulai ?? detik) < emote.durasi ? emote : undefined
  const idle = idleBerlapis(opsi.detikIdle ?? 0, 42)
  const ekspresi: EkspresiHidup = reaksi ?? emoteAktif?.ekspresi
    ?? (bergerak || reduced ? 'biasa' : idle.lapisan > 0 ? idle.ekspresi : 'senang')
  const gerakEmote = emoteAktif?.gerak
  const lompat = !reduced && (ekspresi === 'berhasil' || ekspresi === 'semangat' || ekspresi === 'tertawa' || gerakEmote === 'lompat')
    ? -Math.abs(Math.round(Math.sin(detik * 7) * 5)) : 0
  const geleng = !reduced && (ekspresi === 'gagal' || ekspresi === 'kesal' || ekspresi === 'berpikir' || gerakEmote === 'geleng')
    ? Math.round(Math.sin(detik * 5) * 3) : 0
  const goyang = !reduced && (gerakEmote === 'goyang' || idle.id === 'tari-kecil')
    ? Math.round(Math.sin(detik * 8) * 4) : 0
  const tunduk = !reduced && gerakEmote === 'tunduk' ? 4 : 0
  const duduk = !reduced && !bergerak && (idle.id === 'duduk' || emoteAktif?.id === 'tidur') ? 7 : 0
  const angguk = !reduced && (ekspresi === 'senang' || gerakEmote === 'angguk') ? Math.round(Math.sin(detik * 3.4)) : 0
  const xx = x + geleng + goyang
  const yy = y + lompat + angguk + tunduk + duduk
  const berhasil = gambarSpritePixel(g, nama, xx, yy, tinggi, arah, bergerak && !reduced, bergerak ? fase : detik)
  if (!berhasil) return false
  const lod = opsi.kurangiEfek ? 1 : 0
  gambarLapisanItemPixel(g, xx, yy, tinggi, penampilan, arah, {
    detik, bergerak, ekspresi, angin: opsi.lingkungan === 'angin', lod,
  })
  const s = tinggi / 80
  if (!opsi.kurangiEfek) gambarWajahPixel(g, xx, yy, tinggi, arah, ekspresi, detik, 42, opsi)
  // Lengan emote/idle: lambai, tepuk, menunjuk, jempol, garuk, regang, kipas panas.
  const lengan = (dx: number, dy: number, w = 6, h = 18) => {
    g.fillStyle = '#2e7d4f'
    g.fillRect(Math.round(xx + dx * s), Math.round(yy + dy * s), Math.max(2, Math.round(w * s)), Math.max(2, Math.round(h * s)))
    g.fillStyle = '#f2c79b'
    g.fillRect(Math.round(xx + (dx - 1) * s), Math.round(yy + (dy - 6) * s), Math.max(2, Math.round(8 * s)), Math.max(2, Math.round(8 * s)))
  }
  if (!reduced) {
    const ayun = Math.round(Math.sin(detik * 9) * 4)
    if (emoteAktif?.id === 'lambai' || dekatNpc || ekspresi === 'semangat' || ekspresi === 'berhasil') lengan(16, -64 + ayun)
    else if (emoteAktif?.id === 'tepuk') { lengan(14, -58 + ayun, 6, 12); lengan(-20, -58 - ayun, 6, 12) }
    else if (emoteAktif?.id === 'menunjuk' || emoteAktif?.id === 'jempol') lengan(18, -60, 14, 6)
    else if (emoteAktif?.id === 'facepalm') lengan(6, -72, 8, 10)
    else if (idle.id === 'garuk' && !bergerak) lengan(12, -78 + ayun, 6, 12)
    else if (idle.id === 'regang' && !bergerak) { lengan(16, -84 + ayun, 6, 16); lengan(-22, -84 - ayun, 6, 16) }
    else if (idle.id === 'lihat-jam' && !bergerak) lengan(14, -52, 10, 6)
    else if (opsi.lingkungan === 'panas' && !bergerak) lengan(16, -66 + ayun, 6, 12)
  }
  if (!reduced && ekspresi !== 'biasa') {
    const tanda = emoteAktif?.tanda ?? idle.tanda
      ?? (ekspresi === 'berhasil' || ekspresi === 'bangga' ? '★' : ekspresi === 'gagal' || ekspresi === 'kesal' || ekspresi === 'marah' ? 'x' : ekspresi === 'kaget' || ekspresi === 'takut' ? '!' : ekspresi === 'berpikir' || ekspresi === 'bingung' ? '?' : ekspresi === 'lelah' || ekspresi === 'ngantuk' ? 'Z' : ekspresi === 'sedih' ? '…' : '♪')
    tandaEkspresi(g, xx, yy, s, tanda || '♪', ekspresi === 'gagal')
  }
  return true
}
