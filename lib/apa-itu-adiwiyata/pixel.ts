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
  /** Offset kepala rig (unit sprite) supaya wajah mengikuti angguk/geleng. */
  kepalaDx?: number
  kepalaDy?: number
}

export type SpritePixel = 'cewek' | 'cowok' | 'hijab' | 'magi' | 'npc'

// Karakter pixel serius sebagai bawaan (pengguna membatalkan chibi
// 20 Des 2026). Pilihan kunjungan: ?karakter=chibi-pixel (chibi pixel),
// ?karakter=chibi (chibi halus). Tileset/props tetap.
function folderKarakter(): string {
  try {
    const k = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('karakter') : null
    if (k === 'chibi-pixel') return '/chibi-pixel-game'
    if (k === 'chibi') return '/chibi-game'
  } catch { /* abaikan */ }
  return '/pixel-game'
}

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
  const folder = folderKarakter()
  for (const [nama, src] of Object.entries(BERKAS)) {
    const img = new Image()
    img.src = /\/(cewek|cowok|hijab|magi|npc)\.png$/.test(src) ? src.replace('/pixel-game', folder) : src
    cache.set(nama, img)
  }
  // Sheet badan tanpa lengan untuk rig emote (hanya gaya pixel bawaan).
  if (folder === '/pixel-game') {
    for (const nama of ['cewek', 'cowok', 'hijab', 'npc'] as const) {
      const img = new Image()
      img.src = `/pixel-game/${nama}-badan.png`
      cache.set(`${nama}-badan`, img)
    }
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
  const lebar = (tinggi * 64) / 80 * 1.12 // proporsional, tidak kurus tampak samping
  const selW = img.naturalWidth / 4
  const selH = img.naturalHeight / 4
  // Idle hidup: napas naik-turun 1px, snap bulat supaya tidak shimmer.
  const napas = bergerak || fase === 1 ? 0 : Math.round(Math.sin(fase * 2.2))
  // Sprite pixel digambar nearest-neighbor supaya pikselnya tegas.
  g.imageSmoothingEnabled = false
  g.drawImage(img, kolom * selW, baris * selH, selW, selH, Math.round(x - lebar / 2), Math.round(y - tinggi + napas), lebar, tinggi)
  return true
}

/** Overlay wajah pixel: mata tergambar di sprite, overlay blok
 * pixel untuk kedip (kelopak), alis emosi, mulut ekspresi/bicara,
 * blush, keringat. Grid 1,6 unit = 1 px native sprite. Hanya arah
 * bawah/samping; belakang tanpa wajah. Anatomi: mata y=24/80 dari
 * atas sel, mulut y=32,5/80. */
export function gambarWajahPixel(
  g: CanvasRenderingContext2D, x: number, y: number, tinggi: number,
  arah: string, ekspresi: EkspresiHidup, detik: number, benih: number,
  opsi: OpsiHidup = {},
): void {
  if (arah === 'atas') return
  const s = tinggi / 80
  const q = (v: number) => Math.round(v / 1.6) * 1.6
  const blok = (dx: number, dy: number, w: number, h: number, warna: string) => {
    g.fillStyle = warna
    g.fillRect(Math.round(x + q(dx + (opsi.kepalaDx ?? 0)) * s), Math.round(y + q(dy + (opsi.kepalaDy ?? 0)) * s),
      Math.max(1, Math.round(q(w) * s)), Math.max(1, Math.round(q(h) * s)))
  }
  const samping = arah === 'kiri' ? -1 : arah === 'kanan' ? 1 : 0
  const mataY = -66.5
  const buka = ekspresi === 'ngantuk' || ekspresi === 'lelah' ? 0.2 : keterbukaanMata(detik, benih)
  const mataCx = samping === 0 ? [-7.2, 7.2] : [samping * 6.5]
  if (buka < 0.35 || ekspresi === 'tertawa') {
    for (const cx of mataCx) {
      blok(cx - 3.2, mataY - 4.8, 6.4, 9.6, '#ffd6b2')
      blok(cx - 3.2, mataY - 0.8, 6.4, 1.6, '#40261a')
      blok(cx - 3.2, mataY - 2.4, 1.6, 1.6, '#40261a')
      blok(cx + 1.6, mataY - 2.4, 1.6, 1.6, '#40261a')
    }
  }
  // Alis emosi blok pixel di atas mata.
  const alis = (cx: number, miring: number) => {
    const naik = ekspresi === 'kaget' || ekspresi === 'takut' ? -1.6 : 0
    blok(cx - 3.2, -69.5 + naik + miring, 3.2, 1.6, '#4a3220')
    blok(cx, -69.5 + naik - miring, 3.2, 1.6, '#4a3220')
  }
  if (ekspresi === 'marah' || ekspresi === 'kesal' || ekspresi === 'fokus' || ekspresi === 'sedih') {
    const m = ekspresi === 'sedih' ? -1.6 : 1.6
    if (samping === 0) { alis(-7.2, -m); alis(7.2, m) } else alis(samping * 6.5, samping * m)
  } else if (ekspresi === 'kaget' || ekspresi === 'takut') {
    mataCx.forEach((cx) => alis(cx, 0))
  }
  // Mulut ekspresi blok pixel: tutup mulut tergambar, gambar ulang.
  const mx = samping === 0 ? 0 : samping * 6.5
  const my = -62.5
  blok(mx - 3.2, my - 1.6, 6.4, 4.8, '#ffd6b2')
  if (opsi.bicara) {
    const bukaMulut = Math.abs(Math.sin(detik * 11 + benih)) > 0.45
    blok(mx - 1.6, my - 1.6, 3.2, bukaMulut ? 4.8 : 1.6, '#8a4636')
  } else if (ekspresi === 'tertawa' || ekspresi === 'antusias' || ekspresi === 'berhasil') {
    blok(mx - 3.2, my - 1.6, 6.4, 3.2, '#8a4636')
    blok(mx - 3.2, my - 1.6, 6.4, 1.6, '#ffffff')
  } else if (ekspresi === 'kaget' || ekspresi === 'takut' || ekspresi === 'ngantuk') {
    blok(mx - 1.6, my - 1.6, 3.2, 4.8, '#8a4636')
  } else if (ekspresi === 'sedih' || ekspresi === 'gagal') {
    blok(mx - 3.2, my + 1.6, 1.6, 1.6, '#964a3a')
    blok(mx - 1.6, my, 3.2, 1.6, '#964a3a')
    blok(mx + 1.6, my + 1.6, 1.6, 1.6, '#964a3a')
  } else if (ekspresi === 'marah' || ekspresi === 'kesal') {
    blok(mx - 3.2, my, 6.4, 1.6, '#964a3a')
  } else if (ekspresi === 'usil' || ekspresi === 'bangga') {
    blok(mx - 3.2, my, 4.8, 1.6, '#964a3a')
    blok(mx + 1.6, my - 1.6, 1.6, 1.6, '#964a3a')
  } else {
    blok(mx - 3.2, my - 1.6, 1.6, 1.6, '#964a3a')
    blok(mx - 1.6, my, 3.2, 1.6, '#964a3a')
    blok(mx + 1.6, my - 1.6, 1.6, 1.6, '#964a3a')
  }
  if (ekspresi === 'malu' || ekspresi === 'senang' || ekspresi === 'tertawa') {
    for (const cx of samping === 0 ? [-4.2, 4.2] : [samping * 2.5]) {
      blok(cx - 1.6, -63.5, 3.2, 3.2, 'rgba(248,150,150,.25)')
    }
  }
  if (ekspresi === 'takut' || ekspresi === 'lelah' || opsi.lingkungan === 'basah') {
    const ty = -70 + ((detik * 14 + benih) % 9)
    blok(13.6, ty, 1.6, 3.2, '#7ec8e8')
  }
  if (opsi.lingkungan === 'silau') {
    for (const cx of mataCx) blok(cx - 3.2, mataY, 6.4, 1.6, 'rgba(38,50,56,.6)')
  }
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
  // Bentuk blok pixel bertangga (grid sprite 1,6 unit = 1 px native):
  // tas/aksesori menyatu dengan sprite chibi pixel, bukan membulat halus.
  const q = (v: number) => Math.round(v / 1.6) * 1.6
  const rr2 = (dx: number, dy: number, w: number, h: number, _r: number, warna: string, garis?: string) => {
    g.fillStyle = warna
    const X = Math.round(x + q(dx) * s), Y = Math.round(y + q(dy) * s)
    const Wd = Math.max(2, Math.round(q(w) * s)), Hd = Math.max(2, Math.round(q(h) * s))
    const potong = Math.max(1, Math.round(1.6 * s))
    g.fillRect(X + potong, Y, Wd - potong * 2, Hd)
    g.fillRect(X, Y + potong, Wd, Hd - potong * 2)
    if (garis) { g.fillStyle = garis; g.fillRect(X + potong, Y, Wd - potong * 2, potong); g.fillRect(X, Y + potong, potong, Hd - potong * 2); g.fillRect(X + Wd - potong, Y + potong, potong, Hd - potong * 2) }
  }
  const el2 = (cx: number, cy: number, rx: number, ry: number, warna: string) => {
    g.fillStyle = warna
    for (let dy = -ry; dy < ry; dy += 1.6) {
      const t = (dy + 0.8) / ry
      const setengah = rx * Math.sqrt(Math.max(0, 1 - t * t))
      g.fillRect(Math.round(x + q(cx - setengah) * s), Math.round(y + q(cy + dy) * s),
        Math.max(2, Math.round(q(setengah * 2) * s)), Math.max(1, Math.round(1.6 * s)))
    }
  }
  const garis2 = (titik: [number, number][], warna: string, lebar = 1.6) => {
    g.fillStyle = warna
    const tebal = Math.max(2, Math.round(q(lebar) * s))
    for (let i = 0; i + 1 < titik.length; i++) {
      const [x1, y1] = titik[i], [x2, y2] = titik[i + 1]
      const langkah = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 1.6))
      for (let j = 0; j <= langkah; j++) {
        g.fillRect(Math.round(x + q(x1 + ((x2 - x1) * j) / langkah) * s - tebal / 2),
          Math.round(y + q(y1 + ((y2 - y1) * j) / langkah) * s - tebal / 2), tebal, tebal)
      }
    }
  }
  const warnaDari = (id: string) => {
    if (/mahkota|emas|medali/.test(id)) return '#d9a514'
    if (/sayap-daun|jubah-hutan|ransel|syal|hasduk|rompi|lencana/.test(id)) return '#2e7d4f'
    if (/sayap-malaikat/.test(id)) return '#eef3f6'
    if (/jubah-pahlawan|selempang/.test(id)) return '#a13b3b'
    if (/ekor|kucing|beruang|boneka/.test(id)) return '#a9713f'
    if (/burung|pleci/.test(id)) return '#7cb342'
    if (/topi|peci|helm|caping/.test(id)) return '#16324f'
    if (/tas|ikat|sabuk|kotak/.test(id)) return '#6d4c41'
    if (/pita|hati/.test(id)) return '#e76f9a'
    return '#3b7ea1'
  }
  // Tas sekolah bawaan selalu terlihat dipakai (ransel di sisi badan +
  // tali bahu di dada), berayun saat jalan. Item belakang menggantikannya.
  if (!penampilan.belakang) {
    // Ransel sekolah menempel anatomi per arah: depan hanya tali bahu +
    // tepi tas mengintip di sisi badan; samping tas kecil di punggung;
    // belakang tas penuh di punggung. Tidak ada blok melayang di sisi.
    const ay = ayunLambat
    if (arah === 'atas') {
      rr2(-8.5 + ay, -43, 17, 18, 4.6, '#16324f', '#0d2038')
      rr2(-8.5 + ay, -43, 17, 6, 3.6, '#2e7fa8')
      rr2(-4.5 + ay, -32.5, 9, 6, 2.4, '#1d4568', '#0d2038')
      el2(ay, -40.5, 1.8, 1.8, '#f2b705')
    } else if (arah === 'kiri' || arah === 'kanan') {
      const belakang = arah === 'kiri' ? 1 : -1
      const tx = belakang * 8 + ay
      rr2(tx - 4.5, -43, 9, 16, 3.6, '#16324f', '#0d2038')
      rr2(tx - 4.5, -43, 9, 5.4, 3, '#2e7fa8')
      rr2(tx - 3, -33, 6, 5.4, 2, '#1d4568')
      garis2([[belakang * 4, -44], [belakang * 7, -36], [belakang * 5, -29]], '#16324f', 2.6)
    } else {
      garis2([[-9, -44], [-10.5, -36], [-9.5, -30]], '#16324f', 2.8)
      garis2([[9, -44], [10.5, -36], [9.5, -30]], '#16324f', 2.8)
      el2(12.5 + ay, -29, 1.6, 1.6, '#f2b705')
    }
  }
  // Belakang: sayap mengepak, jubah/ransel/ekor berayun, tanpa menembus badan.
  if (penampilan.belakang) {
    const w = warnaDari(penampilan.belakang)
    const idB = penampilan.belakang
    if (/sayap/.test(idB)) {
      const kepak = lod >= 1 ? 0 : Math.round(Math.abs(Math.sin(detikH * 7)) * 6)
      el2(-16 - kepak, -48 + kepak * 0.6, 7, 4.4, w); el2(16 + kepak, -48 + kepak * 0.6, 7, 4.4, w)
      el2(-15 - kepak, -40 + kepak * 0.6, 5.6, 3.6, w); el2(15 + kepak, -40 + kepak * 0.6, 5.6, 3.6, w)
    } else if (/ekor/.test(idB)) {
      const emosi = hidup.ekspresi === 'senang' || hidup.ekspresi === 'semangat' ? 5 : hidup.ekspresi === 'sedih' || hidup.ekspresi === 'takut' ? 0 : 2
      garis2([[9, -25 - emosi], [16, -27 - emosi + ayun], [20, -32 - emosi + ayun * 2]], w, 3.6)
      el2(20.5, -33 - emosi + ayun * 2, 2.8, 2.8, w)
      rr2(-14.5, -42, 4.5, 14, 2.2, w, 'rgba(0,0,0,.25)')
      rr2(10, -42, 4.5, 14, 2.2, w, 'rgba(0,0,0,.25)')
    } else {
      // Jubah/ransel/pedang menempel punggung per arah, bukan dua blok
      // besar di sisi badan. Depan: tepi + tali saja; samping: kecil di
      // punggung; belakang: penuh di punggung.
      if (arah === 'atas') {
        rr2(-8.5 + ayunLambat, -43, 17, 19 + Math.abs(ayun), 4.6, w, 'rgba(0,0,0,.25)')
        rr2(-8.5 + ayunLambat, -43, 17, 5.4, 3, 'rgba(255,255,255,.3)')
      } else if (arah === 'kiri' || arah === 'kanan') {
        const bl = arah === 'kiri' ? 1 : -1
        rr2(bl * 8 - 4.5 + ayunLambat, -43, 9, 17 + Math.abs(ayun), 3.6, w, 'rgba(0,0,0,.25)')
        rr2(bl * 8 - 4.5 + ayunLambat, -43, 9, 5, 3, 'rgba(255,255,255,.3)')
      } else {
        garis2([[-9, -44], [-10.5, -35]], w, 2.8)
        garis2([[9, -44], [10.5, -35]], w, 2.8)
      }
      if (/pedang/.test(idB) && arah !== 'bawah') { garis2([[13 + ayunLambat, -64], [11 + ayunLambat, -44]], '#c9d4dc', 3); px(8 + ayunLambat, -45, 8, 3.4, '#8a6a2f') }
    }
  }
  // Sepatu berwarna pilihan.
  if (penampilan.sepatu && penampilan.sepatu !== 'hitam') {
    const w = warnaDari(penampilan.sepatu)
    px(-13, -5, 11, 5, w); px(3, -5, 11, 5, w)
  }
  // Pinggang: ikat/sabuk.
  if (penampilan.pinggang) { rr2(-13.5, -34.5, 27, 4.6, 2.2, warnaDari(penampilan.pinggang)); rr2(9.5 + ayun, -32, 7, 6.4, 2.4, warnaDari(penampilan.pinggang), 'rgba(0,0,0,.3)'); garis2([[11 + ayun, -29.2], [15 + ayun, -29.2]], 'rgba(255,255,255,.65)', 1) } // tas pinggang berayun
  // Depan: pin/lencana/celemek kecil.
  if (penampilan.depan) { el2(8.5 + ayunLambat, -38.5, 4.6, 4.6, warnaDari(penampilan.depan)); el2(8.5 + ayunLambat, -38.5, 2.4, 2.4, '#fff7d6') } // lencana ikut napas/ayun
  // Leher: syal/kalung.
  if (penampilan.leher) { const wL = warnaDari(penampilan.leher); rr2(-8, -45.5, 16, 5, 2.6, wL); rr2(-2.6 + ayun, -41, 5.4, 9.5, 2.4, wL); if (/kalung/.test(penampilan.leher)) el2(ayun * 2, -34.5, 2.2, 2.2, '#f2b705') } // syal/dasi melambai, kalung berayun
  // Bahu: burung/boneka/bros di bahu kanan.
  if (penampilan.bahu) {
    const wB = warnaDari(penampilan.bahu)
    if (/burung|boneka|kucing|hamster/.test(penampilan.bahu)) {
      // Teman bahu hidup: menoleh, berkedip, memantul kecil mengikuti emosi.
      const toleh = lod >= 1 ? 0 : Math.round(Math.sin(detikH * 1.7) * 2)
      const pantul = lod >= 1 ? 0 : Math.round(Math.abs(Math.sin(detikH * (hidup.ekspresi === 'semangat' ? 9 : 3))) * 2)
      el2(15.5, -47 - pantul, 6, 5.6, wB); el2(15.5 + toleh, -52.5 - pantul, 4.4, 4.2, wB)
      if (keterbukaanMata(detikH, 77) > 0.35) el2(14.6 + toleh, -53 - pantul, 1.15, 1.5, '#263238')
      px(19 + toleh, -52 - pantul, 4, 2, '#f2b705')
    } else { rr2(10 + ayunLambat, -47, 8, 8, 3, wB, 'rgba(0,0,0,.3)'); rr2(10 + ayunLambat, -47, 8, 3.4, 2, 'rgba(255,255,255,.35)'); garis2([[12 + ayunLambat, -47], [8, -41]], wB, 2) } // tas bahu berayun
  }
  // Wajah: kacamata/masker.
  if (penampilan.wajah && arah !== 'atas') {
    const w = penampilan.wajah.includes('masker') ? '#bfe3d2' : '#16324f'
    if (penampilan.wajah.includes('masker')) rr2(-9.5, -52, 19, 8.5, 3.6, w, 'rgba(0,0,0,.18)')
    else {
      g.strokeStyle = w; g.lineWidth = Math.max(1, 1.5 * s)
      for (const cx of [-7.2, 7.2]) g.strokeRect(Math.round(x + (cx - 4.8) * s), Math.round(y - 61.6 * s), Math.round(9.6 * s), Math.round(11.2 * s))
      garis2([[-2.4, -57.5], [2.4, -57.5]], w, 1.4)
    }
  }
  // Kepala: topi/mahkota/pita menutupi puncak kepala.
  if (penampilan.kepala) {
    const w = warnaDari(penampilan.kepala)
    rr2(-10, -78, 20, 6.6, 3.6, w, 'rgba(0,0,0,.22)'); rr2(-11.5, -72.4, 23, 2.8, 1.6, w)
    if (penampilan.kepala.includes('mahkota')) { px(-14, -88, 6, 9, '#f2b705'); px(-3, -90, 6, 11, '#f2b705'); px(8, -88, 6, 9, '#f2b705') }
    if (penampilan.kepala.includes('pita')) { el2(11, -79, 5.4, 3.8, '#e76f9a'); el2(17.5, -79, 5.4, 3.8, '#e76f9a'); el2(14.2, -79, 2.4, 2.4, '#fff') }
    if (/telinga|kucing|kelinci|beruang/.test(penampilan.kepala)) {
      // Telinga hewan mengikuti emosi: tegak kaget, turun sedih, goyang senang.
      const tegak = hidup.ekspresi === 'kaget' || hidup.ekspresi === 'takut' ? -4 : hidup.ekspresi === 'sedih' || hidup.ekspresi === 'ngantuk' ? 4 : 0
      const goyang = hidup.ekspresi === 'senang' || hidup.ekspresi === 'semangat' ? ayun : 0
      el2(-11.5 + goyang, -82 + tegak, 4, 6.4, w); el2(11.5 - goyang, -82 + tegak, 4, 6.4, w)
      el2(-11.5 + goyang, -81.5 + tegak, 2, 3.6, '#f2a7c3'); el2(11.5 - goyang, -81.5 + tegak, 2, 3.6, '#f2a7c3')
    }
    if (/tanduk/.test(penampilan.kepala)) { garis2([[-13, -76], [-16, -88]], '#e8dcc0', 3.6); garis2([[13, -76], [16, -88]], '#e8dcc0', 3.6) }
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
  g.fillRect(Math.round(x + 11.2 * s), Math.round(y - 92.8 * s), Math.round(17.6 * s), Math.round(17.6 * s))
  g.fillStyle = '#ffd75e'
  g.fillText(tanda, x + 20 * s, y - 84 * s)
}


// ── Rig tubuh emote ──────────────────────────────────────────────────
// Sebab lama emote terasa bukan karakternya: sprite diam, lalu persegi
// lengan digambar TERPISAH di luar badan + kotak simbol melayang.
// Sekarang badan dipotong dari sheet *-badan.png (lengan asli dihapus)
// menjadi kepala/badan/pinggang/kaki, dan lengan digambar berengsel
// dari bahu karakter sendiri. Emote = tubuh yang bergerak.
export interface PoseLengan { sudut: number; siku: number }
export interface PoseRig {
  kepalaDx: number; kepalaDy: number; kepalaMiring: number
  badanMiring: number; badanDy: number; badanSkalaY: number
  lenganKiri: PoseLengan; lenganKanan: PoseLengan
  kakiKiri: number; kakiKanan: number
}
const POSE_NETRAL: PoseRig = {
  kepalaDx: 0, kepalaDy: 0, kepalaMiring: 0, badanMiring: 0, badanDy: 0,
  badanSkalaY: 1, lenganKiri: { sudut: 6, siku: 4 }, lenganKanan: { sudut: 6, siku: 4 },
  kakiKiri: 0, kakiKanan: 0,
}
function poseGabung(a: Partial<PoseRig>, k: number): PoseRig {
  const lerp = (u: number, v: number) => u + (v - u) * k
  const lengan = (u: PoseLengan, v?: PoseLengan): PoseLengan =>
    v ? { sudut: lerp(u.sudut, v.sudut), siku: lerp(u.siku, v.siku) } : u
  return {
    kepalaDx: lerp(POSE_NETRAL.kepalaDx, a.kepalaDx ?? 0),
    kepalaDy: lerp(POSE_NETRAL.kepalaDy, a.kepalaDy ?? 0),
    kepalaMiring: lerp(0, a.kepalaMiring ?? 0),
    badanMiring: lerp(0, a.badanMiring ?? 0),
    badanDy: lerp(0, a.badanDy ?? 0),
    badanSkalaY: lerp(1, a.badanSkalaY ?? 1),
    lenganKiri: lengan(POSE_NETRAL.lenganKiri, a.lenganKiri),
    lenganKanan: lengan(POSE_NETRAL.lenganKanan, a.lenganKanan),
    kakiKiri: lerp(0, a.kakiKiri ?? 0),
    kakiKanan: lerp(0, a.kakiKanan ?? 0),
  }
}
const D2R = Math.PI / 180

/** Pose emote pemain dari waktu sejak mulai (detik). Sudut lengan:
 * 0 = turun di sisi badan, positif = terangkat keluar/ke depan,
 * siku positif = lengan bawah menekuk ke atas/ke wajah. */
export function poseEmote(id: EmoteId, t: number, detik: number, durasi: number): PoseRig {
  const masuk = Math.min(1, t / 0.18)
  const keluar = durasi > 100 ? 1 : Math.min(1, Math.max(0, (durasi - t) / 0.25))
  const e = masuk * keluar
  const os = (f: number, amp: number, fase = 0) => Math.sin(detik * f + fase) * amp * e
  switch (id) {
    case 'lambai': // lengan kanan terangkat penuh, lengan bawah melambai
      return poseGabung({ lenganKanan: { sudut: 158, siku: os(11, 26) },
        lenganKiri: { sudut: 10, siku: 8 }, kepalaMiring: -0.07, badanDy: -Math.abs(os(5.5, 1.6)) }, e)
    case 'angguk':
      return poseGabung({ kepalaDy: 2.6 + os(7, 1.8), badanDy: 1 + os(7, 0.7),
        lenganKiri: { sudut: 8, siku: 10 }, lenganKanan: { sudut: 8, siku: 10 } }, e)
    case 'tepuk': // dua lengan ke depan dada, telapak bertemu berulang
      return poseGabung({ lenganKiri: { sudut: 30 + os(10, 8), siku: 102 - os(10, 16) },
        lenganKanan: { sudut: 30 - os(10, 8), siku: 102 + os(10, 16) },
        kepalaDy: -0.6 + os(10, 0.6), badanDy: -Math.abs(os(10, 1.2)) }, e)
    case 'tertawa': // badan berguncang, tangan memegang perut, kepala mendongak
      return poseGabung({ badanMiring: os(9, 0.055), kepalaDy: -2 + os(9, 1.1), kepalaMiring: os(9, 0.06),
        lenganKiri: { sudut: 26, siku: 74 }, lenganKanan: { sudut: 26, siku: 74 }, badanDy: os(9, 1) }, e)
    case 'menangis': // kepala tunduk, bahu bergetar, tangan menutup wajah
      return poseGabung({ kepalaDy: 4.2, badanDy: 2.4 + os(13, 0.7), badanSkalaY: 0.965,
        lenganKiri: { sudut: 45, siku: 142 }, lenganKanan: { sudut: 45, siku: 142 } }, e)
    case 'menari': // lengan bergantian naik, pinggul goyang, kaki melangkah
      return poseGabung({ lenganKiri: { sudut: 95 + os(6.4, 62), siku: 24 + os(6.4, 18) },
        lenganKanan: { sudut: 95 - os(6.4, 62), siku: 24 - os(6.4, 18) },
        badanMiring: os(6.4, 0.07), kepalaMiring: os(6.4, 0.09), kepalaDy: -Math.abs(os(12.8, 1.4)),
        kakiKiri: os(6.4, 13), kakiKanan: -os(6.4, 13), badanDy: -Math.abs(os(6.4, 2)) }, e)
    case 'bersorak': // lompat, dua lengan V ke atas, kaki menekuk
      return poseGabung({ lenganKiri: { sudut: 152, siku: 8 }, lenganKanan: { sudut: 152, siku: 8 },
        kepalaDy: -1.6, badanDy: -Math.abs(os(7.5, 5)), kakiKiri: 16, kakiKanan: -16 }, e)
    case 'angkat-bahu': // bahu naik, telapak terbuka ke samping, kepala miring
      return poseGabung({ badanDy: -2.2, kepalaMiring: 0.1, kepalaDy: 0.8,
        lenganKiri: { sudut: 58, siku: 66 }, lenganKanan: { sudut: 58, siku: 66 } }, e)
    case 'menunjuk': // lengan kanan lurus menunjuk, badan condong mengikuti
      return poseGabung({ lenganKanan: { sudut: 88, siku: 2 }, lenganKiri: { sudut: 14, siku: 22 },
        badanMiring: 0.045, kepalaMiring: 0.04 }, e)
    case 'membungkuk': // badan + kepala membungkuk, lengan menggantung
      return poseGabung({ badanSkalaY: 0.86, badanDy: 6, kepalaDy: 8.4,
        lenganKiri: { sudut: 2, siku: 2 }, lenganKanan: { sudut: 2, siku: 2 } }, e)
    case 'jempol': // siku menekuk, jempol ke atas di depan dada
      return poseGabung({ lenganKanan: { sudut: 34, siku: 106 }, lenganKiri: { sudut: 12, siku: 18 },
        kepalaMiring: -0.05, badanDy: -Math.abs(os(6, 1)) }, e)
    case 'facepalm': // telapak menutup dahi, kepala tunduk menggeleng pelan
      return poseGabung({ lenganKanan: { sudut: 75, siku: 138 }, lenganKiri: { sudut: 8, siku: 14 },
        kepalaDy: 3.4, kepalaDx: os(4.5, 1.6), badanDy: 1.6 }, e)
    case 'tidur': // kepala miring terkulai, badan bergoyang sangat pelan
      return poseGabung({ kepalaMiring: 0.16 + os(1.1, 0.03), kepalaDy: 2.6, badanDy: 3.4,
        badanMiring: os(1.1, 0.02), lenganKiri: { sudut: 4, siku: 6 }, lenganKanan: { sudut: 4, siku: 6 } }, e)
  }
}

/** Pose idle berlapis: tangan benar-benar bergerak (garuk, regang, jam). */
export function poseIdle(id: string, detik: number): PoseRig {
  const os = (f: number, amp: number) => Math.sin(detik * f) * amp
  switch (id) {
    case 'garuk': return poseGabung({ lenganKanan: { sudut: 128, siku: 42 + os(13, 14) }, kepalaMiring: 0.08 }, 1)
    case 'regang': return poseGabung({ lenganKiri: { sudut: 168, siku: 6 }, lenganKanan: { sudut: 168, siku: 6 },
      badanDy: -2.4, kepalaDy: -1.8, kakiKiri: 5, kakiKanan: -5 }, 1)
    case 'lihat-jam': return poseGabung({ lenganKiri: { sudut: 34, siku: 88 }, kepalaDy: 2.2, kepalaMiring: 0.06 }, 1)
    case 'cek-aksesori': return poseGabung({ lenganKanan: { sudut: 30, siku: 82 + os(3, 8) }, kepalaDy: 1.6 }, 1)
    case 'rapikan-baju': return poseGabung({ lenganKiri: { sudut: 22, siku: 58 + os(6, 10) },
      lenganKanan: { sudut: 22, siku: 58 - os(6, 10) }, kepalaDy: 2 }, 1)
    case 'nguap': return poseGabung({ lenganKanan: { sudut: 40, siku: 128 }, kepalaDy: -1.4, badanDy: os(2, 0.8) }, 1)
    case 'main-aksesori': return poseGabung({ lenganKanan: { sudut: 28, siku: 76 + os(7, 16) }, kepalaMiring: os(3.5, 0.05) }, 1)
    case 'tari-kecil': return poseGabung({ lenganKiri: { sudut: 58 + os(5, 30), siku: 30 },
      lenganKanan: { sudut: 58 - os(5, 30), siku: 30 }, badanMiring: os(5, 0.05),
      kakiKiri: os(5, 8), kakiKanan: -os(5, 8) }, 1)
    case 'lihat-sekitar': return poseGabung({ kepalaDx: os(1.4, 2.2), kepalaMiring: os(1.4, 0.05) }, 1)
    case 'duduk': return poseGabung({ badanDy: 5.5, kakiKiri: 34, kakiKanan: -34,
      lenganKiri: { sudut: 24, siku: 40 }, lenganKanan: { sudut: 24, siku: 40 } }, 1)
    default: return poseGabung({ badanDy: Math.round(Math.sin(detik * 2.2)) * 0.7,
      lenganKiri: { sudut: 6 + os(2.2, 2), siku: 4 }, lenganKanan: { sudut: 6 - os(2.2, 2), siku: 4 } }, 1)
  }
}

interface WarnaLengan { lengan: string; lenganGelap: string; kulit: string; kulitGelap: string; panjang: boolean }
function warnaLengan(nama: SpritePixel, warnaBaju?: string): WarnaLengan {
  if (nama === 'npc') return { lengan: warnaBaju ?? '#5c7a3a', lenganGelap: 'rgba(20,32,16,.55)', kulit: '#f2c79b', kulitGelap: '#c98d5f', panjang: true }
  return { lengan: '#f4f1e6', lenganGelap: 'rgba(90,90,80,.5)', kulit: '#ffd6b2', kulitGelap: '#d99e72', panjang: false }
}

/** Gambar rig tubuh: kaki, pinggang, badan, kepala, lengan jauh.
 * Mengembalikan fungsi menggambar lengan dekat (sesudah item/wajah)
 * + posisi tangan, atau null bila sheet badan belum termuat. */
export function gambarRigPixel(
  g: CanvasRenderingContext2D, nama: SpritePixel,
  x: number, y: number, tinggi: number, arah: string, pose: PoseRig,
  warnaBaju?: string,
): { lenganDepan: () => [number, number]; tanganKiri: [number, number]; tanganKanan: [number, number] } | null {
  const img = cache.get(`${nama}-badan`)
  if (!img || !img.complete || img.naturalWidth === 0) return null
  const baris = BARIS_ARAH[arah] ?? 0
  const s = tinggi / 80
  const lebar = (tinggi * 64) / 80 * 1.12
  const sx = lebar / 64
  const X = (cx: number) => x + (cx - 31.5) * sx
  const Y = (cy: number) => y + (cy - 80) * s
  g.imageSmoothingEnabled = false
  const potong = (cx: number, cy: number, w: number, h: number,
    pivotCx: number, pivotCy: number, miring: number, dx = 0, dy = 0, skalaY = 1) => {
    g.save()
    g.translate(X(pivotCx) + dx * s, Y(pivotCy) + dy * s)
    if (miring) g.rotate(miring)
    if (skalaY !== 1) g.scale(1, skalaY)
    g.drawImage(img, cx, baris * 80 + cy, w, h,
      (cx - pivotCx) * sx, (cy - pivotCy) * s, w * sx, h * s)
    g.restore()
  }
  const samping = arah === 'kiri' || arah === 'kanan'
  const hadap = arah === 'kiri' ? -1 : 1
  // Kaki berengsel di pinggul, lalu pinggang/rok, badan, kepala.
  potong(14, 56, 18, 24, 27, 58, pose.kakiKiri * D2R * (samping ? hadap : 1), 0, pose.badanDy)
  potong(32, 56, 18, 24, 36, 58, pose.kakiKanan * D2R * (samping ? hadap : -1), 0, pose.badanDy)
  potong(8, 42, 48, 18, 31.5, 46, pose.badanMiring * 0.5, 0, pose.badanDy, pose.badanSkalaY)
  potong(8, 20, 48, 26, 31.5, 45, pose.badanMiring, 0, pose.badanDy, pose.badanSkalaY)
  potong(8, 0, 48, 25, 31.5, 23, pose.kepalaMiring + pose.badanMiring,
    pose.kepalaDx, pose.kepalaDy + pose.badanDy)

  const w = warnaLengan(nama, warnaBaju)
  const segmen = (x1: number, y1: number, x2: number, y2: number, tebal: number, warna: string) => {
    g.strokeStyle = warna
    g.lineWidth = Math.max(2, tebal * s)
    g.lineCap = 'square'
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke()
  }
  // Lengan berengsel bahu -> siku -> tangan. sudut positif keluar/depan.
  const lengan = (sisi: -1 | 1, p: PoseLengan, jauh: boolean): [number, number] => {
    const bahuCx = samping ? 31.5 : 31.5 + sisi * 6.4
    const bx = X(bahuCx), by = Y(28.5) + pose.badanDy * s
    const arahPutar = samping ? -hadap : -sisi
    const a1 = arahPutar * p.sudut * D2R
    const a2 = arahPutar * (p.sudut - p.siku) * D2R
    const L1 = 9.5 * s, L2 = 8.5 * s
    const ex = bx - Math.sin(a1) * L1, ey = by + Math.cos(a1) * L1
    const hx = ex - Math.sin(a2) * L2, hy = ey + Math.cos(a2) * L2
    const gelap = jauh ? 0.82 : 1
    g.save()
    if (jauh) g.globalAlpha = 0.9
    segmen(bx, by, ex, ey, 5.4, w.lenganGelap)
    segmen(bx, by, ex, ey, 4.3, w.lengan)
    if (w.panjang) {
      segmen(ex, ey, hx, hy, 4.8, w.lenganGelap)
      segmen(ex, ey, hx, hy, 3.8, w.lengan)
    } else {
      segmen(ex, ey, hx, hy, 4.4, w.kulitGelap)
      segmen(ex, ey, hx, hy, 3.4, w.kulit)
    }
    // Tangan dengan jari sederhana mengikuti arah lengan bawah.
    const ux = (hx - ex) / L2, uy = (hy - ey) / L2
    segmen(hx, hy, hx + ux * 3.2 * s, hy + uy * 3.2 * s, 4, w.kulitGelap)
    segmen(hx, hy, hx + ux * 3.2 * s, hy + uy * 3.2 * s, 3.1, w.kulit)
    g.restore()
    void gelap
    return [hx + ux * 3.4 * s, hy + uy * 3.4 * s]
  }
  let tanganKiri: [number, number], tanganKanan: [number, number]
  if (samping) {
    tanganKiri = [x, y]
    tanganKanan = [0, 0]
    return { tanganKiri, tanganKanan,
      lenganDepan: () => (tanganKanan = lengan(1, pose.lenganKanan, false)) }
  }
  tanganKiri = lengan(-1, pose.lenganKiri, arah === 'atas')
  tanganKanan = [0, 0]
  return { tanganKiri, tanganKanan,
    lenganDepan: () => (tanganKanan = lengan(1, pose.lenganKanan, false)) }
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
  const yy = y
  // Pose tubuh NPC: membalas lambai / menyapa dekat / rutinitas / idle.
  // Tubuh NPC sendiri yang bergerak, bukan garis tangan terpisah.
  const melambai = !reduced && lod < 2 && !bergerakJalan && (opsi.balasLambai || dekat)
  const poseNpc: PoseRig = reduced || bergerakJalan ? POSE_NETRAL
    : melambai ? poseEmote('lambai', 1, detik + benih * 0.13, 999)
    : rutinitas === 'menyiram' ? poseGabung({ lenganKanan: { sudut: 62 + Math.sin(detik * 3.4 + benih) * 9, siku: 18 },
        lenganKiri: { sudut: 18, siku: 30 }, badanMiring: 0.03, kepalaDy: 1.2 }, 1)
    : rutinitas === 'menyapu' ? poseGabung({ lenganKanan: { sudut: 48 + Math.sin(detik * 3.4 + benih) * 14, siku: 12 },
        lenganKiri: { sudut: 40 + Math.sin(detik * 3.4 + benih) * 14, siku: 34 },
        badanSkalaY: 0.96, badanDy: 2, kepalaDy: 2.6 }, 1)
    : rutinitas === 'ngobrol' ? poseGabung({
        lenganKanan: { sudut: 34 + Math.max(0, Math.sin(detik * 2.2 + benih)) * 30, siku: 46 + Math.sin(detik * 4.4 + benih) * 16 },
        lenganKiri: { sudut: 34 + Math.max(0, -Math.sin(detik * 2.2 + benih)) * 30, siku: 46 - Math.sin(detik * 4.4 + benih) * 16 },
        kepalaMiring: Math.sin(detik * 1.8 + benih) * 0.05, kepalaDy: Math.sin(detik * 3.6 + benih) * 0.8 }, 1)
    : ekspresi === 'semangat' || ekspresi === 'tertawa' ? poseEmote('bersorak', 1, detik + benih * 0.13, 999)
    : poseIdle(idle.id, detik + benih * 0.13)
  // Menoleh ke pemain saat dekat (mata/kepala), selain itu arah jalan/rutinitas.
  const arah = dekat && opsi.pandangX !== undefined
    ? (Math.abs(opsi.pandangX) > 0.55 ? (opsi.pandangX < 0 ? 'kiri' : 'kanan') : (opsi.pandangY ?? 0) < -0.55 ? 'atas' : 'bawah')
    : arahJalan
  const identitasAwal = identitasTokoh(nama)
  const PALET_AWAL = ['#2e7d4f', '#16324f', '#8a5a3b', '#a13b3b', '#c98a2e', '#105666', '#839958', '#335141']
  const rig = !bergerakJalan && !reduced
    ? gambarRigPixel(g, jenisNpcPixel(nama), x, yy, tinggi, arah, poseNpc,
        identitasAwal?.baju ?? PALET_AWAL[benih % PALET_AWAL.length])
    : null
  if (!rig) {
    const berhasil = gambarSpritePixel(g, jenisNpcPixel(nama), x, yy, tinggi, arah, bergerakJalan && !reduced, bergerakJalan ? faseJalan : reduced ? 1 : detik + benih * 0.01)
    if (!berhasil) return false
  }
  const s = tinggi / 80
  const px = (dx: number, dy: number, w: number, h: number, warna: string) => {
    g.fillStyle = warna
    g.fillRect(Math.round(x + dx * s), Math.round(yy + dy * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)))
  }
  const q = (v: number) => Math.round(v / 1.6) * 1.6
  const rr2 = (dx: number, dy: number, w: number, h: number, _r: number, warna: string, garis?: string) => {
    g.fillStyle = warna
    const X = Math.round(x + q(dx) * s), Y = Math.round(yy + q(dy) * s)
    const Wd = Math.max(2, Math.round(q(w) * s)), Hd = Math.max(2, Math.round(q(h) * s))
    const potong = Math.max(1, Math.round(1.6 * s))
    g.fillRect(X + potong, Y, Wd - potong * 2, Hd)
    g.fillRect(X, Y + potong, Wd, Hd - potong * 2)
    if (garis) { g.fillStyle = garis; g.fillRect(X + potong, Y, Wd - potong * 2, potong); g.fillRect(X, Y + potong, potong, Hd - potong * 2); g.fillRect(X + Wd - potong, Y + potong, potong, Hd - potong * 2) }
  }
  const garis2 = (titik: [number, number][], warna: string, lebar = 1.6) => {
    g.fillStyle = warna
    const tebal = Math.max(2, Math.round(q(lebar) * s))
    for (let i = 0; i + 1 < titik.length; i++) {
      const [x1, y1] = titik[i], [x2, y2] = titik[i + 1]
      const langkah = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 1.6))
      for (let j = 0; j <= langkah; j++) {
        g.fillRect(Math.round(x + q(x1 + ((x2 - x1) * j) / langkah) * s - tebal / 2),
          Math.round(yy + q(y1 + ((y2 - y1) * j) / langkah) * s - tebal / 2), tebal, tebal)
      }
    }
  }
  const identitas = identitasTokoh(nama)
  // Palet terkurasi sekolah Indonesia sore hari: hijau, navy, cokelat,
  // bata, kunyit, teal. Tanpa hue acak yang menghasilkan ungu mencolok.
  const PALET_NPC = ['#2e7d4f', '#16324f', '#8a5a3b', '#a13b3b', '#c98a2e', '#105666', '#839958', '#335141']
  const warnaBaju = identitas?.baju ?? PALET_NPC[benih % PALET_NPC.length]
  // Identitas warna NPC sebagai rompi/slempang membulat di dada, BUKAN
  // blok raksasa menutupi badan (keluhan screenshot pengguna).
  // Slempang diagonal + kerah warna identitas: terbaca beda tiap NPC
  // tanpa menutupi badan seperti blok.
  if (arah !== 'atas') { rr2(-7.5, -44.8, 15, 3.4, 1.7, warnaBaju) }
  if (/Kebun|Jaka/.test(nama)) { rr2(-12.5, -71.5, 25, 3.4, 1.7, '#c98a2e'); rr2(-8.5, -78, 17, 7, 3.4, '#e0aa4e') }
  else if (/Kantin|Sari|Dewi/.test(nama)) { if (arah !== 'atas') { rr2(-8.5, -41, 17, 15, 4, '#fdf6e3', 'rgba(0,0,0,.2)'); rr2(-8.5, -41, 17, 4.4, 2.4, '#a13b3b'); garis2([[-5.5, -31], [5.5, -31]], '#d8c9a8', 1.1) } }
  else if (/Satpam|Jaga|Sehat/.test(nama)) { rr2(-10.5, -78, 21, 6.8, 3.4, '#16324f'); rr2(-12, -72.2, 24, 3, 1.5, '#16324f'); if (arah !== 'atas') rr2(-9, -38.5, 18, 3.6, 1.8, '#f2b705') }
  else if (/Plastik/.test(nama)) { rr2(11.5, -38, 6.4, 13, 2.6, '#bfe3f2', '#2e7fa8'); rr2(13.2, -42.5, 3, 5, 1.4, '#2e7fa8'); garis2([[12.6, -32], [16.8, -32]], '#ffffff', 1.1) }
  else if (benih % 3 === 1) { rr2(-12.5, -78.5, 25, 7, 3.4, PALET_NPC[(benih + 3) % PALET_NPC.length]); rr2(-14, -72.5, 28, 3.2, 1.6, PALET_NPC[(benih + 5) % PALET_NPC.length]) }
  // NPC sekolah terlihat membawa tas ransel sungguhan: badan membulat,
  // tutup, kantong, tali bahu melengkung, berayun saat jalan.
  if (!/Kebun|Kantin|Satpam|Jaka|Sari|Dewi/.test(nama)) {
    const ayunTas = bergerakJalan && !reduced ? Math.round(Math.sin(detik * 9 + benih) * 1.2) : 0
    const warnaTas = PALET_NPC[(benih + 2) % PALET_NPC.length]
    const warnaTasTerang = PALET_NPC[(benih + 4) % PALET_NPC.length]
    if (arah === 'atas') {
      rr2(-8.5 + ayunTas, -42, 17, 17, 4.4, warnaTas, 'rgba(0,0,0,.3)')
      rr2(-8.5 + ayunTas, -42, 17, 5.6, 3.2, warnaTasTerang)
      rr2(-4.5 + ayunTas, -32, 9, 5.6, 2.2, 'rgba(0,0,0,.18)')
    } else if (arah === 'kiri' || arah === 'kanan') {
      const bl = arah === 'kiri' ? 1 : -1
      rr2(bl * 8 - 4.5 + ayunTas, -42, 9, 15, 3.6, warnaTas, 'rgba(0,0,0,.3)')
      rr2(bl * 8 - 4.5 + ayunTas, -42, 9, 4.8, 2.8, warnaTasTerang)
      garis2([[bl * 4, -43], [bl * 6.5, -35], [bl * 4.5, -29]], warnaTas, 2.4)
    } else {
      garis2([[-8.5, -43], [-9.5, -35], [-8.5, -29.5]], warnaTas, 2)
      garis2([[8.5, -43], [9.5, -35], [8.5, -29.5]], warnaTas, 2)
    }
  }
  // Lengan dekat digambar sesudah tas/identitas; alat rutinitas
  // menempel di tangan hasil rig, bukan melayang sendiri.
  const tangan = rig ? rig.lenganDepan() : null
  if (!reduced && lod < 2 && !bergerakJalan && tangan && !melambai) {
    const s2 = tinggi / 80
    const tx = (tangan[0] - x) / s2, ty = (tangan[1] - yy) / s2
    if (rutinitas === 'menyiram') {
      rr2(tx - 2, ty - 3, 10, 7.4, 2.6, '#3b7ea1', '#256b8c')
      garis2([[tx + 7, ty], [tx + 13, ty + 3.4]], '#3b7ea1', 2.2)
      for (let i = 0; i < 3; i++) px(tx + 11.5 + i * 2.6, ty + 5 + ((detik * 22 + i * 5 + benih) % 10), 1.8, 3.6, '#7ec8e8')
    } else if (rutinitas === 'menyapu') {
      garis2([[tx, ty], [tx + 4, -13]], '#8a6a2f', 2.4)
      rr2(tx - 2.5, -13.5, 13, 5.4, 2.4, '#c98a2e')
    }
  }
  if (lod === 0) gambarWajahPixel(g, x, yy, tinggi, arah, ekspresi, detik, benih,
    { ...opsi, kepalaDx: poseNpc.kepalaDx, kepalaDy: poseNpc.kepalaDy + poseNpc.badanDy,
      bicara: opsi.bicara || (rutinitas === 'ngobrol' && !dekat && Math.sin(detik * 0.9 + benih) > 0.2) })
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
  // Pose tubuh: emote > reaksi > idle > napas. Input gerak membatalkan
  // emote pada frame yang sama (emoteAktif gugur saat bergerak).
  const tEmote = detik - (opsi.emoteMulai ?? detik)
  const pose: PoseRig = reduced ? POSE_NETRAL
    : emoteAktif ? poseEmote(emoteAktif.id, tEmote, detik, emoteAktif.durasi)
    : reaksi === 'berhasil' || reaksi === 'semangat' ? poseEmote('bersorak', 1, detik, 999)
    : reaksi === 'gagal' || reaksi === 'kesal' ? poseGabung({ kepalaDx: Math.sin(detik * 5) * 2.4,
        kepalaDy: 2.4, lenganKiri: { sudut: 16, siku: 30 }, lenganKanan: { sudut: 16, siku: 30 } }, 1)
    : opsi.lingkungan === 'panas' && !bergerak ? poseGabung({
        lenganKanan: { sudut: 122, siku: Math.sin(detik * 10) * 24 },
        kepalaDy: 1.4, badanDy: 1 }, 1)
    : dekatNpc && !bergerak ? poseEmote('lambai', 1, detik, 999)
    : !bergerak ? poseIdle(idle.id, detik)
    : POSE_NETRAL
  const rig = !bergerak && !reduced ? gambarRigPixel(g, nama, x, y, tinggi, arah, pose) : null
  if (!rig) {
    const berhasil = gambarSpritePixel(g, nama, x, y, tinggi, arah, bergerak && !reduced, bergerak ? fase : detik)
    if (!berhasil) return false
  }
  const lod = opsi.kurangiEfek ? 1 : 0
  gambarLapisanItemPixel(g, x, y + pose.badanDy * (tinggi / 80) * 0.6, tinggi, penampilan, arah, {
    detik, bergerak, ekspresi, angin: opsi.lingkungan === 'angin', lod,
  })
  if (!opsi.kurangiEfek) gambarWajahPixel(g, x, y, tinggi, arah, ekspresi, detik, 42,
    { ...opsi, kepalaDx: pose.kepalaDx, kepalaDy: pose.kepalaDy + pose.badanDy })
  // Lengan dekat di atas item: tangan yang melambai adalah tangan karakter.
  if (rig) rig.lenganDepan()
  // Hanya tidur yang menyisakan tanda kecil; emote lain cukup tubuhnya.
  if (!reduced && emoteAktif?.id === 'tidur') {
    tandaEkspresi(g, x, y + pose.badanDy * (tinggi / 80), tinggi / 80, 'Z')
  }
  return true
}
