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
  duduk?: boolean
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

/** Overlay wajah pixel sesuai anatomi sprite asli (sel 64x80):
 * mata y≈11 dari atas, alis y≈8,5, mulut y≈14, dagu y≈16.
 * V lama menaruh mata di y13,5 x±7,2 dan mulut y17,5 sehingga
 * overlay jatuh di pipi/leher dan terlihat seperti bug wajah.
 * Hanya arah bawah/samping; belakang tanpa wajah. */
export function gambarWajahPixel(
  g: CanvasRenderingContext2D, x: number, y: number, tinggi: number,
  arah: string, ekspresi: EkspresiHidup, detik: number, benih: number,
  opsi: OpsiHidup & { kulit?: string } = {},
): void {
  if (arah === 'atas') return
  const s = tinggi / 80
  const kulit = opsi.kulit ?? '#fbd0a8'
  const blok = (dx: number, dy: number, w: number, h: number, warna: string) => {
    g.fillStyle = warna
    g.fillRect(Math.round(x + (dx + (opsi.kepalaDx ?? 0)) * s),
      Math.round(y + (dy + (opsi.kepalaDy ?? 0)) * s),
      Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)))
  }
  const samping = arah === 'kiri' ? -1 : arah === 'kanan' ? 1 : 0
  const mataY = -69.2
  const buka = ekspresi === 'ngantuk' || ekspresi === 'lelah' || ekspresi === 'lega'
    ? 0.18 : keterbukaanMata(detik, benih)
  const mataCx = samping === 0 ? [-3.1, 3.1] : [samping * 3.1]
  // Mata anime pixel aset sendiri: iris tegak cokelat gelap,
  // garis mata atas, dan kilau kecil. Digambar ulang di posisi
  // mata sprite supaya jelas di peta maupun potret setengah badan.
  for (const cx of mataCx) {
    blok(cx - 1.25, mataY - 1.65, 2.5, 3.6, kulit)
    if (buka < 0.35 || ekspresi === 'tertawa' || ekspresi === 'lega') {
      blok(cx - 1.3, mataY + 0.45, 2.6, 0.85, '#3a2418')
    } else {
      const tinggiMata = ekspresi === 'kaget' || ekspresi === 'takut' ? 3.7 : 3.25
      blok(cx - 1.0, mataY - 1.5, 2.0, 0.7, '#2d1b12')
      blok(cx - 0.8, mataY - 0.85, 1.6, tinggiMata - 0.8, '#4a2c1c')
      blok(cx - 0.55, mataY - 0.35, 0.75, 0.95, '#ffffff')
      if (ekspresi === 'sedih' || ekspresi === 'lelah' || ekspresi === 'kesal') {
        blok(cx - 1.15, mataY - 1.55, 2.3, 0.95, kulit)
        blok(cx - 1.15, mataY - 0.75, 2.3, 0.7, '#2d1b12')
      }
    }
  }
  // Alis emosi tepat di atas mata sprite, tidak di rambut/dahi atas.
  const alis = (cx: number, miring: number, naik = 0) => {
    blok(cx - 1.7, -71.7 + naik + miring, 1.7, 0.8, '#4a3220')
    blok(cx, -71.7 + naik - miring, 1.7, 0.8, '#4a3220')
  }
  if (ekspresi === 'marah' || ekspresi === 'kesal' || ekspresi === 'tegas' || ekspresi === 'fokus') {
    if (samping === 0) { alis(-3.1, -0.75); alis(3.1, 0.75) } else alis(samping * 3.1, -samping * 0.75) // profil: sisi hidung alis marah turun
  } else if (ekspresi === 'sedih' || ekspresi === 'bingung') {
    if (samping === 0) { alis(-3.1, 0.75); alis(3.1, ekspresi === 'bingung' ? -0.9 : -0.75, ekspresi === 'bingung' ? -0.7 : 0) }
    else alis(samping * 3.1, samping * 0.75) // profil: sisi hidung alis sedih naik
  } else if (ekspresi === 'kaget' || ekspresi === 'takut') {
    mataCx.forEach((cx) => alis(cx, 0, -0.9))
  } else if (ekspresi === 'senang' || ekspresi === 'lega' || ekspresi === 'malu') {
    mataCx.forEach((cx) => alis(cx, 0, -0.25))
  }
  // Mulut di y14 dari atas; tambalan kulit hanya selebar mulut.
  const mx = samping === 0 ? 0 : samping * 3.2
  const my = -66.2
  const mw = samping === 0 ? 1 : 0.6 // mulut profil tidak selebar tampak depan
  blok(mx - (samping === 0 ? 1.9 : 1.3), my - 0.9, samping === 0 ? 3.8 : 2.6, 2.5, kulit)
  if (opsi.bicara) {
    const bukaMulut = Math.abs(Math.sin(detik * 11 + benih)) > 0.45
    blok(mx - 0.95 * mw, my - 0.75, 1.9 * mw, bukaMulut ? (tinggi > 140 ? 1.7 : 2.3) : 0.8, '#8a4636')
  } else if (ekspresi === 'tertawa' || ekspresi === 'antusias' || ekspresi === 'berhasil') {
    blok(mx - 1.8 * mw, my - 0.75, 3.6 * mw, 1.9, '#8a4636')
    blok(mx - 1.8 * mw, my - 0.75, 3.6 * mw, 0.75, '#ffffff')
  } else if (ekspresi === 'kaget' || ekspresi === 'takut' || ekspresi === 'ngantuk' || ekspresi === 'bingung') {
    blok(mx - 0.85, my - 0.85, 1.7, 2.4, '#8a4636')
  } else if (ekspresi === 'sedih' || ekspresi === 'gagal') {
    blok(mx - 1.7 * mw, my + 0.75, 0.85 * mw, 0.8, '#964a3a')
    blok(mx - 0.85 * mw, my, 1.7 * mw, 0.8, '#964a3a')
    blok(mx + 0.85 * mw, my + 0.75, 0.85 * mw, 0.8, '#964a3a')
  } else if (ekspresi === 'marah' || ekspresi === 'kesal' || ekspresi === 'tegas') {
    blok(mx - 1.7 * mw, my + 0.1, 3.4 * mw, 0.85, '#964a3a')
  } else if (ekspresi === 'usil' || ekspresi === 'bangga' || ekspresi === 'malu') {
    blok(mx - 1.7 * mw, my, 2.55 * mw, 0.8, '#964a3a')
    blok(mx + 0.85 * mw, my - 0.75, 0.85 * mw, 0.8, '#964a3a')
  } else {
    blok(mx - 1.7 * mw, my - 0.55, 0.85 * mw, 0.8, '#964a3a')
    blok(mx - 0.85 * mw, my + 0.2, 1.7 * mw, 0.8, '#964a3a')
    blok(mx + 0.85 * mw, my - 0.55, 0.85 * mw, 0.8, '#964a3a')
  }
  if (ekspresi === 'malu' || ekspresi === 'senang' || ekspresi === 'tertawa' || ekspresi === 'lega') {
    for (const cx of samping === 0 ? [-4.7, 4.7] : [samping * 1.8]) {
      blok(cx - 1.1, -67.3, 2.2, 1.7, 'rgba(248,150,150,.32)')
    }
  }
  if (ekspresi === 'takut' || ekspresi === 'lelah' || opsi.lingkungan === 'basah') {
    const ty = -72.5 + ((detik * 14 + benih) % 7)
    blok(samping === 0 ? 6.7 : samping * 5.4, ty, 0.95, 2.1, '#7ec8e8')
  }
  if (opsi.lingkungan === 'silau') {
    for (const cx of mataCx) blok(cx - 1.7, mataY - 0.4, 3.4, 0.9, 'rgba(38,50,56,.6)')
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
  hidup: { detik?: number; bergerak?: boolean; ekspresi?: EkspresiHidup; angin?: boolean; lod?: 0 | 1 | 2; kepalaDx?: number; kepalaDy?: number } = {},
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
    if (id.startsWith('#')) return id
    if (id === 'putih') return '#eceff1'
    if (id === 'merah') return '#c62828'
    if (id === 'biru') return '#1565c0'
    if (id === 'hijau') return '#2e7d32'
    if (id === 'cokelat') return '#5d4037'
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
  const sampingItem = arah === 'kiri' || arah === 'kanan'
  const hadapItem = arah === 'kiri' ? -1 : 1
  // Warna baju pilihan terlihat sebagai rompi/kerah, bukan diabaikan.
  if (penampilan.baju && !/putih|seragam|biasa/.test(penampilan.baju)) {
    const wBaju = warnaDari(penampilan.baju)
    if (sampingItem) rr2(hadapItem > 0 ? -4.8 : -3.2, -52, 8, 15, 2.4, wBaju)
    else { rr2(-8.4, -52, 3.4, 16, 2.2, wBaju); rr2(5, -52, 3.4, 16, 2.2, wBaju); rr2(-8.4, -52, 16.8, 3, 2, wBaju) }
  }
  // Tas sekolah bawaan selalu terlihat dipakai (ransel di sisi badan +
  // tali bahu di dada), berayun saat jalan. Item belakang menggantikannya.
  if (!penampilan.belakang) {
    // Ransel sekolah menempel anatomi per arah: depan hanya tali bahu +
    // tepi tas mengintip di sisi badan; samping tas kecil di punggung;
    // belakang tas penuh di punggung. Tidak ada blok melayang di sisi.
    const ay = ayunLambat
    if (arah === 'atas') {
      rr2(-7.6 + ay, -50, 15.2, 16, 4.2, '#16324f', '#0d2038')
      rr2(-7.6 + ay, -50, 15.2, 5.2, 3.2, '#2e7fa8')
      rr2(-4 + ay, -40.5, 8, 5.4, 2.2, '#1d4568', '#0d2038')
      el2(ay, -47.2, 1.45, 1.45, '#f2b705')
    } else if (arah === 'kiri' || arah === 'kanan') {
      const belakang = arah === 'kiri' ? 1 : -1
      const tx = belakang * 6.8 + ay
      rr2(tx - 3.6, -50, 7.2, 15, 3.2, '#16324f', '#0d2038')
      rr2(tx - 3.6, -50, 7.2, 4.8, 2.8, '#2e7fa8')
      rr2(tx - 2.5, -41, 5, 4.8, 1.8, '#1d4568')
      garis2([[belakang * 2.8, -51], [belakang * 5.8, -43], [belakang * 4.2, -36]], '#16324f', 2.15)
    } else {
      rr2(-10.4 + ay, -47, 2.2, 10.5, 2.4, '#16324f', '#0d2038')
      rr2(8.2 + ay, -47, 2.2, 10.5, 2.4, '#16324f', '#0d2038')
      garis2([[-8.1, -51.5], [-9.2, -44], [-8.4, -37]], '#16324f', 2.25)
      garis2([[8.1, -51.5], [9.2, -44], [8.4, -37]], '#16324f', 2.25)
      el2(9.6 + ay, -36.5, 1.25, 1.25, '#f2b705')
    }
  }
  // Belakang: sayap mengepak, jubah/ransel/ekor berayun, tanpa menembus badan.
  if (penampilan.belakang) {
    const w = warnaDari(penampilan.belakang)
    const idB = penampilan.belakang
    if (/sayap/.test(idB)) {
      const kepak = lod >= 1 ? 0 : Math.round(Math.abs(Math.sin(detikH * 7)) * 6)
      if (sampingItem) { // profil: dua sayap di punggung, bukan satu di dada
        el2(-hadapItem * (13 + kepak), -48 + kepak * 0.6, 6.4, 4.4, w)
        el2(-hadapItem * (12 + kepak), -40 + kepak * 0.6, 5.2, 3.6, w)
      } else {
        el2(-16 - kepak, -48 + kepak * 0.6, 7, 4.4, w); el2(16 + kepak, -48 + kepak * 0.6, 7, 4.4, w)
        el2(-15 - kepak, -40 + kepak * 0.6, 5.6, 3.6, w); el2(15 + kepak, -40 + kepak * 0.6, 5.6, 3.6, w)
      }
    } else if (/ekor/.test(idB)) {
      const emosi = hidup.ekspresi === 'senang' || hidup.ekspresi === 'semangat' ? 5 : hidup.ekspresi === 'sedih' || hidup.ekspresi === 'takut' ? 0 : 2
      const ekorSisi = sampingItem ? -hadapItem : 1 // ekor selalu di belakang badan
      garis2([[ekorSisi * 9, -25 - emosi], [ekorSisi * 16, -27 - emosi + ayun], [ekorSisi * 20, -32 - emosi + ayun * 2]], w, 3.6)
      el2(ekorSisi * 20.5, -33 - emosi + ayun * 2, 2.8, 2.8, w)
      if (!sampingItem) { rr2(-14.5, -42, 4.5, 14, 2.2, w, 'rgba(0,0,0,.25)'); rr2(10, -42, 4.5, 14, 2.2, w, 'rgba(0,0,0,.25)') }
    } else {
      // Jubah/ransel/pedang menempel punggung per arah, bukan dua blok
      // besar di sisi badan. Depan: tepi + tali saja; samping: kecil di
      // punggung; belakang: penuh di punggung.
      if (arah === 'atas') {
        rr2(-7.6 + ayunLambat, -50, 15.2, 16.5 + Math.abs(ayun) * 0.5, 4.2, w, 'rgba(0,0,0,.25)')
        rr2(-7.6 + ayunLambat, -50, 15.2, 5, 3, 'rgba(255,255,255,.3)')
      } else if (arah === 'kiri' || arah === 'kanan') {
        const bl = arah === 'kiri' ? 1 : -1
        rr2(bl * 6.8 - 3.6 + ayunLambat, -50, 7.2, 15.5 + Math.abs(ayun) * 0.5, 3.2, w, 'rgba(0,0,0,.25)')
        rr2(bl * 6.8 - 3.6 + ayunLambat, -50, 7.2, 4.6, 2.8, 'rgba(255,255,255,.3)')
      } else {
        garis2([[-8.1, -51.5], [-9.2, -44], [-8.4, -37]], w, 2.25)
        garis2([[8.1, -51.5], [9.2, -44], [8.4, -37]], w, 2.25)
      }
      if (/pedang/.test(idB) && arah !== 'bawah') { const pxPedang = sampingItem ? -hadapItem : 1; garis2([[pxPedang * 13 + ayunLambat, -64], [pxPedang * 11 + ayunLambat, -44]], '#c9d4dc', 3); px(pxPedang * 11 + ayunLambat - 4, -45, 8, 3.4, '#8a6a2f') }
    }
  }
  // Sepatu berwarna pilihan.
  if (penampilan.sepatu && penampilan.sepatu !== 'hitam') {
    const w = warnaDari(penampilan.sepatu)
    if (sampingItem) { px(hadapItem > 0 ? -3 : -10.5, -4.6, 9.5, 4.6, w); px(hadapItem > 0 ? -9.5 : 3, -4.6, 6, 3.6, w) }
    else { px(-10.5, -4.6, 8.5, 4.6, w); px(2, -4.6, 8.5, 4.6, w) }
  }
  // Pinggang: ikat/sabuk.
  if (penampilan.pinggang) { const wP = warnaDari(penampilan.pinggang); const pouchX = sampingItem ? -hadapItem * 9.5 - 3.1 : 8.2; rr2(sampingItem ? -8.5 : -10.5, -35.2, sampingItem ? 17 : 21, 3.8, 1.9, wP); rr2(pouchX + ayun, -33.4, 6.2, 5.6, 2.2, wP, 'rgba(0,0,0,.3)'); garis2([[pouchX + 1.2 + ayun, -30.8], [pouchX + 5 + ayun, -30.8]], 'rgba(255,255,255,.65)', 1) } // tas pinggang di sisi belakang profil
  // Depan: pin/lencana/celemek kecil.
  if (penampilan.depan && arah !== 'atas') { const bx = sampingItem ? hadapItem * 4.8 : 6.2; el2(bx + ayunLambat, -44.5, 3.2, 3.2, warnaDari(penampilan.depan)); el2(bx + ayunLambat, -44.5, 1.7, 1.7, '#fff7d6') } // badge dada tidak muncul di punggung
  // Leher: syal/kalung.
  if (penampilan.leher) { const wL = warnaDari(penampilan.leher); rr2(sampingItem ? -6.5 : -8, -45.5, sampingItem ? 13 : 16, 5, 2.6, wL); if (arah !== 'atas') { const ekorSyalX = sampingItem ? hadapItem * 3.4 - 2.7 : -2.6; rr2(ekorSyalX + ayun, -41, 5.4, 9.5, 2.4, wL); if (/kalung/.test(penampilan.leher)) el2((sampingItem ? hadapItem * 4.4 : 0) + ayun * 2, -34.5, 2.2, 2.2, '#f2b705') } } // belakang: lingkar leher saja
  // Bahu: burung/boneka/bros di bahu kanan.
  if (penampilan.bahu) {
    const wB = warnaDari(penampilan.bahu)
    if (/burung|boneka|kucing|hamster/.test(penampilan.bahu)) {
      // Teman bahu hidup: menoleh, berkedip, memantul kecil mengikuti emosi.
      const toleh = lod >= 1 ? 0 : Math.round(Math.sin(detikH * 1.7) * 2)
      const pantul = lod >= 1 ? 0 : Math.round(Math.abs(Math.sin(detikH * (hidup.ekspresi === 'semangat' ? 9 : 3))) * 2)
      const bahuCx = sampingItem ? hadapItem * 2.2 : 13.2
      el2(bahuCx, -50.5 - pantul, 4.3, 4, wB); el2(bahuCx + toleh, -55 - pantul, 3.2, 3.1, wB)
      if (keterbukaanMata(detikH, 77) > 0.35) el2(bahuCx - 0.7 + toleh, -55.4 - pantul, 0.9, 1.2, '#263238')
      px(bahuCx + (sampingItem ? hadapItem * 2.6 - 1.6 : 2.6) + toleh, -54.8 - pantul, 3.2, 1.7, '#f2b705')
    } else { const tasBahuX = sampingItem ? -hadapItem * 10.5 - 3.4 : 9.2; rr2(tasBahuX + ayunLambat, -43.5, 6.8, 7.2, 2.8, wB, 'rgba(0,0,0,.3)'); rr2(tasBahuX + ayunLambat, -43.5, 6.8, 2.8, 2, 'rgba(255,255,255,.35)'); garis2([[tasBahuX + 1.8 + ayunLambat, -43.5], [sampingItem ? -hadapItem * 3 : 7.6, -50.5]], wB, 1.9) } // tas bahu di pinggul belakang profil
  }
  // Wajah dan kepala mengikuti pose (membungkuk/tidur tidak melayang).
  g.save()
  g.translate((hidup.kepalaDx ?? 0) * s, (hidup.kepalaDy ?? 0) * s)
  // Wajah: kacamata/masker.
  if (penampilan.wajah && arah !== 'atas') {
    const w = penampilan.wajah.includes('masker') ? '#bfe3d2' : '#16324f'
    if (penampilan.wajah.includes('masker')) rr2(sampingItem ? (hadapItem > 0 ? 0.2 : -6.4) : -6.2, -67.4, sampingItem ? 6.2 : 12.4, 5.2, 2.2, w, 'rgba(0,0,0,.18)')
    else {
      g.strokeStyle = w; g.lineWidth = Math.max(1, 1.5 * s)
      for (const cx of sampingItem ? [hadapItem * 3.1] : [-3.2, 3.2]) g.strokeRect(Math.round(x + (cx - 2.45) * s), Math.round(y - 70.9 * s), Math.round(4.9 * s), Math.round(4.7 * s))
      if (!sampingItem) garis2([[-0.5, -69], [0.5, -69]], w, 1.1)
    }
  }
  // Kepala: topi/mahkota/pita menutupi puncak kepala.
  if (penampilan.kepala) {
    const w = warnaDari(penampilan.kepala)
    rr2(-7.8, -78.5, 15.6, 6.2, 3.2, w, 'rgba(0,0,0,.22)'); rr2(-9.2, -73.2, 18.4, 2.4, 1.4, w)
    if (penampilan.kepala.includes('mahkota')) { px(-14, -88, 6, 9, '#f2b705'); px(-3, -90, 6, 11, '#f2b705'); px(8, -88, 6, 9, '#f2b705') }
    if (penampilan.kepala.includes('pita')) { const pitaX = sampingItem ? -hadapItem * 7.5 : 14.2; el2(pitaX - 3.2, -79, 5.4, 3.8, '#e76f9a'); el2(pitaX + 3.3, -79, 5.4, 3.8, '#e76f9a'); el2(pitaX, -79, 2.4, 2.4, '#fff') }
    if (/telinga|kucing|kelinci|beruang/.test(penampilan.kepala)) {
      // Telinga hewan mengikuti emosi: tegak kaget, turun sedih, goyang senang.
      const tegak = hidup.ekspresi === 'kaget' || hidup.ekspresi === 'takut' ? -4 : hidup.ekspresi === 'sedih' || hidup.ekspresi === 'ngantuk' ? 4 : 0
      const goyang = hidup.ekspresi === 'senang' || hidup.ekspresi === 'semangat' ? ayun : 0
      el2(-11.5 + goyang, -82 + tegak, 4, 6.4, w); el2(11.5 - goyang, -82 + tegak, 4, 6.4, w)
      el2(-11.5 + goyang, -81.5 + tegak, 2, 3.6, '#f2a7c3'); el2(11.5 - goyang, -81.5 + tegak, 2, 3.6, '#f2a7c3')
    }
    if (/tanduk/.test(penampilan.kepala)) { garis2([[-13, -76], [-16, -88]], '#e8dcc0', 3.6); garis2([[13, -76], [16, -88]], '#e8dcc0', 3.6) }
  }
  g.restore()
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


// ── Rig tubuh emote v3 ───────────────────────────────────────────────
// QA v1 dinilai jelek banget: lengan garis stroke kulit panjang dari
// dada, tangan garis tak terbaca, siku menekuk ke arah salah sehingga
// tepuk tak bertemu dan tangan menangis jatuh di pinggang.
// V3: lengan disesuaikan lagi ke sprite jalan asli (bahu y≈28,
// siku y≈38, pergelangan y≈48, tebal ±3,2 unit, tangan memanjang),
// karena v2 masih terlalu pendek/tebal. Pose
// penting memakai target posisi tangan + IK dua tulang supaya telapak
// benar-benar bertemu / menutup wajah / memegang perut.
export type BentukTangan = 'biasa' | 'telapak' | 'jempol' | 'tunjuk'
export interface PoseLengan {
  sudut: number; siku: number
  /** Target pergelangan [x dari tengah, y dari atas] unit sprite 64x80. */
  target?: [number, number]
  bentuk?: BentukTangan
}
export interface PoseRig {
  kepalaDx: number; kepalaDy: number; kepalaMiring: number
  badanMiring: number; badanDy: number; badanSkalaY: number
  /** Geser sabuk bahu (torso+kepala+bahu) tanpa menggerakkan kaki. */
  bahuDy: number
  lenganKiri: PoseLengan; lenganKanan: PoseLengan
  kakiKiri: number; kakiKanan: number
}
const TANGAN_NETRAL_KIRI: [number, number] = [-10.8, 48]
const TANGAN_NETRAL_KANAN: [number, number] = [10.8, 48]
const POSE_NETRAL: PoseRig = {
  kepalaDx: 0, kepalaDy: 0, kepalaMiring: 0, badanMiring: 0, badanDy: 0,
  badanSkalaY: 1, bahuDy: 0,
  lenganKiri: { sudut: 8, siku: 6, target: TANGAN_NETRAL_KIRI },
  lenganKanan: { sudut: 8, siku: 6, target: TANGAN_NETRAL_KANAN },
  kakiKiri: 0, kakiKanan: 0,
}
function poseGabung(a: Partial<PoseRig>, k: number): PoseRig {
  const lerp = (u: number, v: number) => u + (v - u) * k
  const lengan = (u: PoseLengan, v?: PoseLengan): PoseLengan => {
    if (!v) return u
    const hasil: PoseLengan = { sudut: lerp(u.sudut, v.sudut), siku: lerp(u.siku, v.siku), bentuk: v.bentuk }
    if (v.target && u.target) hasil.target = [lerp(u.target[0], v.target[0]), lerp(u.target[1], v.target[1])]
    else if (v.target) hasil.target = v.target
    return hasil
  }
  return {
    kepalaDx: lerp(0, a.kepalaDx ?? 0),
    kepalaDy: lerp(0, a.kepalaDy ?? 0),
    kepalaMiring: lerp(0, a.kepalaMiring ?? 0),
    badanMiring: lerp(0, a.badanMiring ?? 0),
    badanDy: lerp(0, a.badanDy ?? 0),
    badanSkalaY: lerp(1, a.badanSkalaY ?? 1),
    bahuDy: lerp(0, a.bahuDy ?? 0),
    lenganKiri: lengan(POSE_NETRAL.lenganKiri, a.lenganKiri),
    lenganKanan: lengan(POSE_NETRAL.lenganKanan, a.lenganKanan),
    kakiKiri: lerp(0, a.kakiKiri ?? 0),
    kakiKanan: lerp(0, a.kakiKanan ?? 0),
  }
}
const D2R = Math.PI / 180
const T = (x: number, y: number, bentuk: BentukTangan = 'biasa'): PoseLengan =>
  ({ sudut: 0, siku: 0, target: [x, y], bentuk })

/** Pose emote pemain. Target tangan dalam unit sprite supaya telapak
 * bertemu (tepuk), menutup wajah (menangis/facepalm), dan memegang
 * perut (tertawa) secara persis, bukan tebakan sudut. */
export function poseEmote(id: EmoteId, t: number, detik: number, durasi: number): PoseRig {
  const masuk = Math.min(1, t / 0.18)
  const keluar = durasi > 100 ? 1 : Math.min(1, Math.max(0, (durasi - t) / 0.25))
  const e = masuk * keluar
  const os = (f: number, amp: number, fase = 0) => Math.sin(detik * f + fase) * amp * e
  switch (id) {
    case 'lambai': // tangan kanan di atas kepala, telapak melambai
      return poseGabung({ lenganKanan: T(13.8 + os(11, 2.6), 8, 'telapak'),
        lenganKiri: T(-10.8, 48), kepalaMiring: -0.07, bahuDy: -Math.abs(os(5.5, 1.2)) }, e)
    case 'angguk':
      return poseGabung({ kepalaDy: 1.6 + Math.abs(os(7, 2.2)), bahuDy: Math.abs(os(7, 0.8)),
        lenganKiri: T(-10.8, 48), lenganKanan: T(10.8, 48) }, e)
    case 'tepuk': { // telapak bertemu di tengah dada, lalu membuka
      const buka = 2.2 + Math.abs(os(9, 4.2))
      return poseGabung({ lenganKiri: T(-buka, 34.5, 'telapak'), lenganKanan: T(buka, 34.5, 'telapak'),
        kepalaDy: -0.5, bahuDy: -Math.abs(os(9, 1)) }, e)
    }
    case 'tertawa': // tangan memegang perut, bahu berguncang, kepala mendongak
      return poseGabung({ badanMiring: os(9, 0.045), kepalaDy: -1.4 + os(9, 0.9), kepalaMiring: os(9, 0.05),
        lenganKiri: T(-4.2, 42.5, 'telapak'), lenganKanan: T(4.2, 42.5, 'telapak'),
        bahuDy: os(9, 0.9) }, e)
    case 'menangis': // dua telapak menutup wajah, kepala tunduk, bahu bergetar
      return poseGabung({ kepalaDy: 3.6, bahuDy: 2 + os(13, 0.55), badanSkalaY: 0.97,
        lenganKiri: T(-2.7, 14.8, 'telapak'), lenganKanan: T(2.7, 14.8, 'telapak') }, e)
    case 'menari': { // tangan bergantian ke atas, pinggul goyang, kaki melangkah
      const naik = os(6.4, 1)
      return poseGabung({
        lenganKiri: T(-14, 25 - naik * 14, 'telapak'), lenganKanan: T(14, 25 + naik * 14, 'telapak'),
        badanMiring: os(6.4, 0.06), kepalaMiring: os(6.4, 0.08), kepalaDy: -Math.abs(os(12.8, 1.2)),
        kakiKiri: os(6.4, 12), kakiKanan: -os(6.4, 12), badanDy: -Math.abs(os(6.4, 1.8)) }, e)
    }
    case 'bersorak': // lompat, dua tangan V ke atas
      return poseGabung({ lenganKiri: T(-15, 7.5, 'telapak'), lenganKanan: T(15, 7.5, 'telapak'),
        kepalaDy: -1.2, badanDy: -Math.abs(os(7.5, 4.6)), kakiKiri: 14, kakiKanan: -14 }, e)
    case 'angkat-bahu': // sabuk bahu naik sungguhan, telapak terbuka ke samping
      return poseGabung({ bahuDy: -3.4, kepalaMiring: 0.11, kepalaDy: 2.4,
        lenganKiri: T(-15.5, 41.5, 'telapak'), lenganKanan: T(15.5, 41.5, 'telapak') }, e)
    case 'menunjuk': // lengan kanan lurus menunjuk, badan condong mengikuti
      return poseGabung({ lenganKanan: T(24, 28.5, 'tunjuk'), lenganKiri: T(-10.8, 48),
        badanMiring: 0.04, kepalaMiring: 0.035 }, e)
    case 'membungkuk': // torso+kepala turun, lengan menggantung lurus ke bawah
      return poseGabung({ badanSkalaY: 0.82, bahuDy: 5, kepalaDy: 7, kepalaMiring: 0.03,
        lenganKiri: T(-10.8, 56), lenganKanan: T(10.8, 56) }, e)
    case 'jempol': // kepalan di depan dada, jempol tegak
      return poseGabung({ lenganKanan: T(8.6, 36, 'jempol'), lenganKiri: T(-10.8, 48),
        kepalaMiring: -0.05, bahuDy: -Math.abs(os(6, 0.9)) }, e)
    case 'facepalm': // telapak menutup dahi-wajah, kepala tunduk menggeleng
      return poseGabung({ lenganKanan: T(1.4, 13.8, 'telapak'), lenganKiri: T(-10.8, 48),
        kepalaDy: 3.2, kepalaDx: os(4.5, 1.4), bahuDy: 1.6 }, e)
    case 'tidur': // kepala terkulai miring, badan bergoyang sangat pelan
      return poseGabung({ kepalaMiring: 0.19 + os(1.1, 0.03), kepalaDy: 2.4, bahuDy: 2.6,
        badanMiring: os(1.1, 0.018), lenganKiri: T(-10.8, 49), lenganKanan: T(10.8, 49) }, e)
  }
}

/** Pose idle berlapis dengan target tangan yang masuk akal. */
export function poseIdle(id: string, detik: number): PoseRig {
  const os = (f: number, amp: number) => Math.sin(detik * f) * amp
  switch (id) {
    case 'garuk': return poseGabung({ lenganKanan: T(8.5 + os(13, 1.6), 11.5), kepalaMiring: 0.08 }, 1)
    case 'regang': return poseGabung({ lenganKiri: T(-12.5, 6.5, 'telapak'), lenganKanan: T(12.5, 6.5, 'telapak'),
      bahuDy: -2.2, kepalaDy: -1.6, kakiKiri: 5, kakiKanan: -5 }, 1)
    case 'lihat-jam': return poseGabung({ lenganKiri: T(-7.5, 41.5), kepalaDy: 2, kepalaMiring: 0.06 }, 1)
    case 'cek-aksesori': return poseGabung({ lenganKanan: T(8, 42 + os(3, 1.2)), kepalaDy: 1.4 }, 1)
    case 'rapikan-baju': return poseGabung({ lenganKiri: T(-6.5, 44 + os(6, 1.2)),
      lenganKanan: T(6.5, 44 - os(6, 1.2)), kepalaDy: 1.8 }, 1)
    case 'nguap': return poseGabung({ lenganKanan: T(3.5, 18.5, 'telapak'), kepalaDy: -1.2, bahuDy: os(2, 0.7) }, 1)
    case 'main-aksesori': return poseGabung({ lenganKanan: T(8.5, 43 + os(7, 1.6)), kepalaMiring: os(3.5, 0.05) }, 1)
    case 'tari-kecil': return poseGabung({ lenganKiri: T(-14, 31 + os(5, 8), 'telapak'),
      lenganKanan: T(14, 31 - os(5, 8), 'telapak'), badanMiring: os(5, 0.045),
      kakiKiri: os(5, 8), kakiKanan: -os(5, 8) }, 1)
    case 'lihat-sekitar': return poseGabung({ kepalaDx: os(1.4, 2), kepalaMiring: os(1.4, 0.05) }, 1)
    case 'duduk': return poseGabung({ badanDy: 5, kakiKiri: 32, kakiKanan: -32,
      lenganKiri: T(-11.5, 48, 'telapak'), lenganKanan: T(11.5, 48, 'telapak') }, 1)
    default: return poseGabung({ bahuDy: Math.round(Math.sin(detik * 2.2)) * 0.6,
      lenganKiri: T(-10.8, 48 + os(2.2, 0.7)), lenganKanan: T(10.8, 48 - os(2.2, 0.7)) }, 1)
  }
}

interface WarnaLengan {
  lengan: string; lenganGelap: string; lenganTerang: string; manset: string
  kulit: string; kulitGelap: string; panjang: boolean
}
function warnaLengan(nama: SpritePixel, warnaBaju?: string): WarnaLengan {
  // Warna disampel dari sprite asli supaya rig idle/emote tidak terasa
  // ditempel: kulit siswa terang hangat, NPC dewasa lebih cokelat.
  if (nama === 'npc') return { lengan: warnaBaju ?? '#5c7a3a', lenganGelap: 'rgba(24,30,16,.42)',
    lenganTerang: 'rgba(255,255,240,.22)', manset: 'rgba(24,30,16,.55)',
    kulit: '#e29266', kulitGelap: '#b96f4b', panjang: true }
  if (nama === 'hijab') return { lengan: '#f4f2ea', lenganGelap: '#b9beb2', lenganTerang: '#ffffff',
    manset: '#8b9784', kulit: '#fbd0a8', kulitGelap: '#d99a76', panjang: true }
  return { lengan: '#f7f4ec', lenganGelap: '#c3c8ba', lenganTerang: '#ffffff', manset: '#8b9784',
    kulit: '#fbd0a8', kulitGelap: '#d99a76', panjang: false }
}
const GARIS_LENGAN = '#3a2a26'

/** Gambar rig tubuh v3: kaki, pinggang, badan, kepala, lengan jauh.
 * Mengembalikan penggambar lengan dekat (sesudah item/wajah) + posisi
 * tangan, atau null bila sheet badan belum termuat. */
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
  const dyBahu = pose.badanDy + pose.bahuDy
  // Kaki berengsel pinggul, pinggang/rok, badan, kepala. Irisan
  // tumpang-tindih kecil supaya kepala bergerak tidak menduplikasi bahu.
  potong(14, 54, 18, 26, 27, 58, pose.kakiKiri * D2R * (samping ? hadap : 1), 0, pose.badanDy)
  potong(32, 54, 18, 26, 36, 58, pose.kakiKanan * D2R * (samping ? hadap : -1), 0, pose.badanDy)
  potong(8, 40, 48, 20, 31.5, 44, pose.badanMiring * 0.5, 0, pose.badanDy, pose.badanSkalaY)
  potong(8, 22, 48, 24, 31.5, 44, pose.badanMiring, 0, dyBahu, pose.badanSkalaY)
  potong(8, 0, 48, 26, 31.5, 24, pose.kepalaMiring + pose.badanMiring,
    pose.kepalaDx, pose.kepalaDy + dyBahu)

  const w = warnaLengan(nama, warnaBaju)
  // Lengan v3 disesuaikan ke sprite jalan asli (sel 64x80): bahu
  // y≈28, siku y≈38, pergelangan y≈48, tebal lengan ±3,2 unit dan
  // tangan ±3,4 unit. V2 terlalu pendek (17,4) dan tebal (5,3 +
  // outline) sehingga idle/emote terlihat beda tokoh dari jalan.
  const cap = (cx: number, cy: number, lebarU: number, tinggiU: number, warna: string) => {
    g.fillStyle = warna
    g.fillRect(Math.round(X(cx - lebarU / 2)), Math.round(Y(cy - tinggiU / 2)),
      Math.max(1, Math.round(lebarU * sx)), Math.max(1, Math.round(tinggiU * s)))
  }
  // Segmen pixel bertangga: cap persegi kecil sepanjang tulang,
  // outline tipis, isi, lalu bayangan satu sisi. Bukan bola-bola
  // membulat yang membuat lengan terlihat seperti sosis.
  const segmen = (x1: number, y1: number, x2: number, y2: number,
    tebal1: number, tebal2: number, warna: string, gelap: string, terang?: string) => {
    const panjang = Math.hypot(x2 - x1, y2 - y1)
    const langkah = Math.max(2, Math.ceil(panjang / 0.72))
    const nx = panjang ? -(y2 - y1) / panjang : 0
    const ny = panjang ? (x2 - x1) / panjang : 1
    // Bayangan selalu di sisi bawah segmen, sorotan di sisi atas.
    const sisiGelap = ny >= 0 ? 1 : -1
    for (let i = 0; i <= langkah; i++) {
      const t = i / langkah
      const tebal = tebal1 + (tebal2 - tebal1) * t
      cap(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, tebal + 0.75, tebal + 0.75, GARIS_LENGAN)
    }
    for (let i = 0; i <= langkah; i++) {
      const t = i / langkah
      const cx = x1 + (x2 - x1) * t, cy = y1 + (y2 - y1) * t
      const tebal = tebal1 + (tebal2 - tebal1) * t
      cap(cx, cy, tebal, tebal, warna)
      cap(cx + nx * sisiGelap * tebal * 0.3, cy + ny * sisiGelap * tebal * 0.3,
        tebal * 0.42, tebal * 0.42, gelap)
      if (terang) cap(cx - nx * sisiGelap * tebal * 0.32, cy - ny * sisiGelap * tebal * 0.32,
        tebal * 0.34, tebal * 0.34, terang)
    }
  }
  // Panjang tulang sprite asli: lengan atas dan bawah hampir sama.
  const L1 = 10.1, L2 = 10.3
  const lengan = (sisi: -1 | 1, p: PoseLengan, jauh: boolean): [number, number] => {
    // Bahu anatomi: depan/belakang di tepi torso, samping di tengah
    // torso sedikit ke arah hadap. Lengan jauh samping digeser ke
    // belakang badan dan digelapkan, bukan hilang atau menembus.
    const bahuX = samping ? hadap * (jauh ? -1.7 : 1.35) : sisi * 7.55
    const bahuY = 28.1 + dyBahu
    let sikuX: number, sikuY: number, tanganX: number, tanganY: number
    if (p.target) {
      let tx = p.target[0], ty = p.target[1] + dyBahu
      if (arah === 'atas') {
        // Pose didefinisikan hadap depan; dari belakang tangan kontak
        // depan (wajah/dada/perut) tidak boleh menempel di tas atau
        // belakang kepala sampai terbaca wajah. Tangan dijepit halus
        // ke sisi kepala/badan, lengan tetap terbaca bergerak.
        if (Math.abs(tx) < 8.5 && ty - dyBahu < 24) {
          tx = sisi * Math.max(Math.abs(tx), 11.8 - Math.max(0, Math.abs(tx) - 3) * 1.2)
          ty = Math.max(ty, 17 + dyBahu)
        } else if (Math.abs(tx) <= 8.5 && ty - dyBahu <= 47) {
          tx = sisi * Math.max(Math.abs(tx), 11.4 - Math.max(0, Math.abs(tx) - 4.5) * 0.9)
          ty += 3
        }
      } else if (samping) {
        // Target depan diterjemahkan ke bidang profil: kontak wajah/
        // dada/perut (|x| kecil) menjadi tangan DI DEPAN torso/wajah
        // profil, bukan di belakang kepala. Tangan ke samping/atas
        // menjadi jarak maju yang lebih kecil; osilasi lambai tetap
        // terbaca karena tidak lagi kena cap keras.
        let maju: number
        if (Math.abs(tx) <= 8.5) maju = ty - dyBahu < 24 ? 6.8 : 7.6
        else if (ty - dyBahu >= 38 && ty - dyBahu <= 45 && Math.abs(tx) > 13) maju = 6.5 // angkat bahu profil, bukan zombie
        else maju = Math.max(2.5, Math.abs(tx) - 6.2)
        if (jauh) { maju -= 2.6; ty += 1.1 }
        tx = hadap * maju
      }
      const dx = tx - bahuX, dy = ty - bahuY
      const jarakMentah = Math.hypot(dx, dy) || 0.001
      const jarak = Math.min(jarakMentah, L1 + L2 - 0.35)
      const ux = dx / jarakMentah, uy = dy / jarakMentah
      const a = (L1 * L1 - L2 * L2 + jarak * jarak) / (2 * jarak)
      const h = Math.min(samping ? 2.8 : 3.6, Math.sqrt(Math.max(0, L1 * L1 - a * a))) // siku tidak menyembul jadi sayap
      // Dua calon siku; pilih yang paling dekat kutub siku alami:
      // bawah-luar untuk depan/belakang, belakang-bawah untuk samping.
      const kutubX = samping ? bahuX - hadap * 5.5 : bahuX + sisi * 2.4
      const kutubY = bahuY + 11
      const calon = [1, -1].map((tanda) => ({
        x: bahuX + ux * a + -uy * h * tanda,
        y: bahuY + uy * a + ux * h * tanda,
      }))
      const siku = calon.sort((m, n) =>
        Math.hypot(m.x - kutubX, m.y - kutubY) - Math.hypot(n.x - kutubX, n.y - kutubY))[0]
      sikuX = siku.x; sikuY = siku.y
      tanganX = bahuX + ux * jarak
      tanganY = bahuY + uy * jarak
    } else {
      const arahSisi = samping ? hadap : sisi
      const a1 = p.sudut * D2R, a2 = (p.sudut + p.siku) * D2R
      sikuX = bahuX + arahSisi * Math.sin(a1) * L1
      sikuY = bahuY + Math.cos(a1) * L1
      tanganX = sikuX + arahSisi * Math.sin(a2) * L2
      tanganY = sikuY + Math.cos(a2) * L2
    }
    g.save()
    if (jauh) g.globalAlpha = arah === 'atas' ? 0.96 : samping ? 0.72 : 0.88
    const bx = 31.5 + bahuX, sxu = 31.5 + sikuX, txu = 31.5 + tanganX
    // Cap bahu mengikuti potongan lengan baju sprite: melebar di
    // pangkal, menyempit ke lengan atas, tidak bola terpisah.
    const arahBahu = samping ? hadap : sisi
    segmen(bx - arahBahu * 0.75, bahuY - 0.65, bx + arahBahu * 0.55, bahuY + 0.45,
      3.15, 2.95, w.lengan, w.lenganGelap, w.lenganTerang)
    if (w.panjang) {
      segmen(bx, bahuY, sxu, sikuY, 3.25, 2.85, w.lengan, w.lenganGelap, w.lenganTerang)
    } else {
      // Lengan baju pendek berhenti di pertengahan lengan atas
      // seperti seragam sprite, lalu kulit sampai siku.
      const tSleeve = 0.46
      const mx = bahuX + (sikuX - bahuX) * tSleeve
      const my = bahuY + (sikuY - bahuY) * tSleeve
      segmen(bx, bahuY, 31.5 + mx, my, 3.4, 3.15, w.lengan, w.lenganGelap, w.lenganTerang)
      segmen(31.5 + mx, my, sxu, sikuY, 2.75, 2.55, w.kulit, w.kulitGelap)
      // Ujung lengan baju: pita tipis tegak lurus tulang.
      const ux = sikuX - bahuX, uy = sikuY - bahuY, ul = Math.hypot(ux, uy) || 1
      segmen(31.5 + mx - (uy / ul) * 1.75, my + (ux / ul) * 1.75,
        31.5 + mx + (uy / ul) * 1.75, my - (ux / ul) * 1.75,
        0.95, 0.95, w.lenganGelap, w.lenganGelap)
    }
    // Siku kecil menyatu, bukan sendi bola.
    cap(sxu, sikuY, 2.85, 2.85, GARIS_LENGAN)
    cap(sxu, sikuY - 0.18, 2.3, 2.3, w.panjang ? w.lengan : w.kulit)
    if (w.panjang) {
      segmen(sxu, sikuY, txu, tanganY, 2.85, 2.55, w.lengan, w.lenganGelap, w.lenganTerang)
      const mx = sikuX + (tanganX - sikuX) * 0.88
      const my = sikuY + (tanganY - sikuY) * 0.88
      const ux = tanganX - sikuX, uy = tanganY - sikuY, ul = Math.hypot(ux, uy) || 1
      segmen(31.5 + mx - (uy / ul) * 1.55, my + (ux / ul) * 1.55,
        31.5 + mx + (uy / ul) * 1.55, my - (ux / ul) * 1.55,
        1.05, 1.05, w.manset, w.manset)
    } else {
      segmen(sxu, sikuY, txu, tanganY, 2.6, 2.35, w.kulit, w.kulitGelap)
    }
    // Tangan memanjang searah lengan bawah, ukuran sprite asli.
    // Jari menyatu dengan satu alur, terbaca tanpa jadi bola besar.
    const ux = tanganX - sikuX, uy = tanganY - sikuY
    const ul = Math.hypot(ux, uy) || 1
    const vx = ux / ul, vy = uy / ul
    const hx = txu + vx * 1.55, hy = tanganY + vy * 1.55
    const bentuk = p.bentuk ?? 'biasa'
    const tanganSegmen = (panjangT: number, tebalT: number) => {
      segmen(txu, tanganY, txu + vx * panjangT, tanganY + vy * panjangT,
        tebalT, tebalT * 0.88, w.kulit, w.kulitGelap)
    }
    if (bentuk === 'telapak') {
      tanganSegmen(3.45, 3.1)
      // Alur jari dan ibu jari kecil di sisi dalam telapak.
      cap(hx + vx * 1.55 - vy * 0.55, hy + vy * 1.55 + vx * 0.55, 1.05, 1.05, GARIS_LENGAN)
      cap(hx - (samping ? hadap : sisi) * 1.55, hy + 0.4, 1.55, 1.55, w.kulit)
    } else if (bentuk === 'jempol') {
      tanganSegmen(2.9, 3.25)
      segmen(hx - 0.35, hy - 0.5, hx - 0.35, hy - 4.15, 1.75, 1.55, w.kulit, w.kulitGelap)
    } else if (bentuk === 'tunjuk') {
      tanganSegmen(3.0, 3.15)
      segmen(hx, hy, hx + vx * 3.9, hy + vy * 3.9, 1.45, 1.25, w.kulit, w.kulitGelap)
    } else {
      tanganSegmen(3.3, 2.95)
      cap(hx + vx * 1.35, hy + vy * 1.35, 1.0, 1.0, w.kulitGelap)
    }
    g.restore()
    return [X(hx), Y(hy)]
  }
  let tanganKiri: [number, number], tanganKanan: [number, number]
  if (samping) {
    // Dekat/jauh ditentukan arah hadap, bukan nama lengan: hadap kanan
    // lengan kanan dekat, hadap kiri lengan kiri dekat. Lengan jauh
    // terlihat sedikit di belakang badan; lengan dekat digambar
    // pemanggil sesudah tas/item supaya tidak tertutup.
    if (hadap > 0) {
      tanganKiri = lengan(-1, pose.lenganKiri, true)
      tanganKanan = [0, 0]
      const hasilKanan = { tanganKiri, tanganKanan,
        lenganDepan: () => (hasilKanan.tanganKanan = lengan(1, pose.lenganKanan, false)) }
      return hasilKanan
    }
    tanganKanan = lengan(1, pose.lenganKanan, true)
    tanganKiri = [0, 0]
    const hasilKiri = { tanganKiri, tanganKanan,
      lenganDepan: () => (hasilKiri.tanganKiri = lengan(-1, pose.lenganKiri, false)) }
    return hasilKiri
  }
  tanganKiri = lengan(-1, pose.lenganKiri, arah === 'atas')
  tanganKanan = [0, 0]
  const hasilDepan = { tanganKiri, tanganKanan,
    lenganDepan: () => (hasilDepan.tanganKanan = lengan(1, pose.lenganKanan, false)) }
  return hasilDepan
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
  let yy = y
  // Pose tubuh NPC: membalas lambai / menyapa dekat / rutinitas / idle.
  // Tubuh NPC sendiri yang bergerak, bukan garis tangan terpisah.
  const melambai = !reduced && lod < 2 && !bergerakJalan && !!opsi.balasLambai && dekat
  const poseNpc: PoseRig = reduced || bergerakJalan ? POSE_NETRAL
    : melambai ? poseEmote('lambai', 1, detik + benih * 0.13, 999)
    : dekat ? poseGabung({
        lenganKanan: Math.sin(detik * 2.6 + benih) > 0 ? T(6, 41.5 - Math.sin(detik * 2.6 + benih) * 2.5, 'telapak') : T(10.8, 47),
        lenganKiri: Math.sin(detik * 2.6 + benih) <= 0 ? T(-6, 41.5 + Math.sin(detik * 2.6 + benih) * 2.5, 'telapak') : T(-10.8, 47),
        kepalaMiring: Math.sin(detik * 1.8 + benih) * 0.04 }, 1)
    : rutinitas === 'menyiram' ? poseGabung({ lenganKanan: T(12.8, 41 + Math.sin(detik * 3.4 + benih) * 1.8),
        lenganKiri: T(-10.8, 47), badanMiring: 0.03, kepalaDy: 1.2, bahuDy: 0.8 }, 1)
    : rutinitas === 'menyapu' ? poseGabung({ lenganKanan: T(11 + Math.sin(detik * 3.4 + benih) * 3.4, 43),
        lenganKiri: T(1 + Math.sin(detik * 3.4 + benih) * 3.4, 40.5),
        badanSkalaY: 0.96, bahuDy: 2.2, kepalaDy: 2.4 }, 1)
    : rutinitas === 'ngobrol' ? poseGabung({
        lenganKanan: Math.sin(detik * 2.2 + benih) > 0 ? T(6, 41.5 - Math.sin(detik * 2.2 + benih) * 2.5, 'telapak') : T(10.8, 47),
        lenganKiri: Math.sin(detik * 2.2 + benih) <= 0 ? T(-6, 41.5 + Math.sin(detik * 2.2 + benih) * 2.5, 'telapak') : T(-10.8, 47),
        kepalaMiring: Math.sin(detik * 1.8 + benih) * 0.05, kepalaDy: Math.sin(detik * 3.6 + benih) * 0.8 }, 1)
    : ekspresi === 'semangat' || ekspresi === 'tertawa' ? poseEmote('bersorak', 1, detik + benih * 0.13, 999)
    : poseIdle(idle.id, detik + benih * 0.13)
  // Menoleh ke pemain saat dekat (mata/kepala), selain itu arah jalan/rutinitas.
  const arah = dekat && opsi.pandangX !== undefined
    ? (Math.abs(opsi.pandangX) >= Math.abs(opsi.pandangY ?? 0)
      ? (opsi.pandangX < 0 ? 'kiri' : 'kanan')
      : (opsi.pandangY ?? 0) < 0 ? 'atas' : 'bawah')
    : arahJalan
  const identitasAwal = identitasTokoh(nama)
  const PALET_AWAL = ['#2e7d4f', '#16324f', '#8a5a3b', '#7a5a3b', '#c98a2e', '#105666', '#839958', '#335141']
  const rig = !bergerakJalan && !reduced
    ? gambarRigPixel(g, jenisNpcPixel(nama), x, yy, tinggi, arah, poseNpc,
        identitasAwal?.baju ?? PALET_AWAL[benih % PALET_AWAL.length])
    : null
  if (!rig) {
    const berhasil = gambarSpritePixel(g, jenisNpcPixel(nama), x, yy, tinggi, arah, bergerakJalan && !reduced, bergerakJalan ? faseJalan : reduced ? 1 : detik + benih * 0.01)
    if (!berhasil) return false
  }
  const s = tinggi / 80
  yy = y + (poseNpc.badanDy + poseNpc.bahuDy) * s // aksesori mengikuti pose torso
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
  const tanganAwal = rig && arah === 'atas' ? rig.lenganDepan() : null
  const identitas = identitasTokoh(nama)
  // Palet terkurasi sekolah Indonesia sore hari: hijau, navy, cokelat,
  // bata, kunyit, teal. Tanpa hue acak yang menghasilkan ungu mencolok.
  const PALET_NPC = ['#2e7d4f', '#16324f', '#8a5a3b', '#7a5a3b', '#c98a2e', '#105666', '#839958', '#335141']
  const warnaBaju = identitas?.baju ?? PALET_NPC[benih % PALET_NPC.length]
  // Aksesori NPC pixel art bertangga: grid 0,8 unit, outline gelap,
  // bentuk sesuai peran dan terbaca di ukuran peta HP.
  const garisTepi = 'rgba(38,32,24,.72)'
  const blokPx = (dx: number, dy: number, w: number, h: number, warna: string) => {
    px(Math.round(dx / 0.8) * 0.8, Math.round(dy / 0.8) * 0.8,
      Math.max(0.8, Math.round(w / 0.8) * 0.8), Math.max(0.8, Math.round(h / 0.8) * 0.8), warna)
  }
  const bentukPx = (dx: number, dy: number, w: number, h: number, warna: string) => {
    blokPx(dx - 0.8, dy, w + 1.6, h, garisTepi)
    blokPx(dx, dy - 0.8, w, h + 1.6, garisTepi)
    blokPx(dx, dy, w, h, warna)
  }
  const kacamataPx = () => {
    if (arah === 'atas') return
    const pusatLensa = arah === 'kiri' ? [-3.1] : arah === 'kanan' ? [3.1] : [-3.2, 3.2]
    for (const cx of pusatLensa) {
      blokPx(cx - 2.4, -70.8, 4.8, 0.7, '#263238')
      blokPx(cx - 2.4, -66.4, 4.8, 0.7, '#263238')
      blokPx(cx - 2.4, -70.8, 0.7, 5.1, '#263238')
      blokPx(cx + 1.7, -70.8, 0.7, 5.1, '#263238')
    }
    if (pusatLensa.length === 2) blokPx(-0.7, -69.4, 1.4, 0.9, '#263238')
  }
  const topiPx = (warna: string, badge = '#f2b705') => {
    bentukPx(-6.4, -78.6 + poseNpc.kepalaDy, 12.8, 4.8, warna)
    bentukPx(-8, -74.4 + poseNpc.kepalaDy, 16, 2.2, warna)
    if (arah === 'bawah') blokPx(-1.2, -77.4 + poseNpc.kepalaDy, 2.4, 2.4, badge)
    else if (arah === 'kiri' || arah === 'kanan') blokPx((arah === 'kiri' ? -6.4 : 4), -77.4 + poseNpc.kepalaDy, 2.4, 2.4, badge)
  }
  const capingPx = () => {
    bentukPx(-3.6, -80.2, 7.2, 3.2, '#e0aa4e')
    bentukPx(-6.4, -77.4, 12.8, 2.4, '#d69a3d')
    bentukPx(-8.8, -75.2, 17.6, 2.4, '#c98a2e')
    blokPx(-7.2, -73.8, 14.4, 0.8, '#8a5a1d')
    for (const dx of [-6.4, -2.4, 1.6, 5.6]) blokPx(dx, -76.8, 0.8, 3.2, 'rgba(138,90,29,.55)')
  }
  const celemekPx = (aksen: string) => {
    if (arah === 'atas') return
    if (arah === 'kiri' || arah === 'kanan') { // profil: panel depan sempit saja
      const dx = arah === 'kanan' ? 0.8 : -7.2
      blokPx(arah === 'kanan' ? 1.6 : -3.6, -52.4, 2, 5.6, aksen)
      bentukPx(dx, -48, 6.4, 15.2, '#fdf6e3')
      blokPx(dx, -48, 6.4, 3.2, aksen)
      bentukPx(dx + 0.8, -39.2, 4.8, 4.8, '#f3e5c3')
      blokPx(dx, -34.4, 6.4, 1.6, aksen)
      return
    }
    blokPx(-5.6, -52.4, 2, 5.6, aksen)
    blokPx(3.6, -52.4, 2, 5.6, aksen)
    bentukPx(-5.6, -48, 11.2, 7.2, '#fdf6e3')
    bentukPx(-6.4, -41.6, 12.8, 8.8, '#fdf6e3')
    blokPx(-5.6, -48, 11.2, 2.4, aksen)
    bentukPx(-2.8, -39.2, 5.6, 4.4, '#f3e5c3')
    blokPx(-2.8, -39.2, 5.6, 0.8, aksen)
    blokPx(-6.4, -34.4, 12.8, 1.4, aksen)
  }
  const peluitPx = () => {
    if (arah === 'atas') return
    if (arah === 'kiri' || arah === 'kanan') {
      const hd = arah === 'kanan' ? 1 : -1
      garis2([[hd * 1.6, -51.2], [hd * 4.8, -45.6]], '#263238', 1.1)
      bentukPx(hd > 0 ? 3.2 : -6.4, -45.6, 3.2, 2.4, '#cfd8dc')
      return
    }
    garis2([[-3.2, -51.2], [0, -45.6], [3.2, -51.2]], '#263238', 1.1)
    bentukPx(-1.6, -45.6, 3.2, 2.4, '#cfd8dc')
  }
  const bukuPx = (warna: string) => {
    if (arah === 'atas') return
    const bxBuku = arah === 'kiri' ? -12.8 : 7.2
    bentukPx(bxBuku, -43.2, 5.6, 7.6, warna)
    blokPx(bxBuku + 0.8, -41.6, 4, 0.8, '#ffffff')
    blokPx(bxBuku + 0.8, -40, 4, 0.8, 'rgba(255,255,255,.72)')
  }
  const hijabPx = (warna: string, terang: string) => {
    const dy = poseNpc.kepalaDy
    if (arah === 'atas') {
      // Belakang hijab meruncing ke bawah, bukan persegi biru/kuning.
      bentukPx(-5.6, -78.4 + dy, 11.2, 5.6, terang)
      bentukPx(-6.4, -73.6 + dy, 12.8, 8.8, warna)
      bentukPx(-4.8, -65.6 + dy, 9.6, 6.4, warna)
      blokPx(-0.8, -73.6 + dy, 1.6, 12.8, 'rgba(0,0,0,.14)')
      blokPx(-5.6, -60.8 + dy, 11.2, 1.6, 'rgba(0,0,0,.16)')
    } else if (arah === 'kiri' || arah === 'kanan') {
      const belakang = arah === 'kanan' ? -1 : 1
      bentukPx(-5.6, -79.2 + dy, 11.2, 4, terang)
      bentukPx(belakang > 0 ? 2.4 : -7.2, -76 + dy, 4.8, 15.2, warna)
      bentukPx(belakang > 0 ? 0.8 : -5.6, -62.4 + dy, 4.8, 4.8, warna)
    } else {
      bentukPx(-5.6, -79.2 + dy, 11.2, 4, terang)
      bentukPx(-7.2, -76 + dy, 3.2, 14.4, warna)
      bentukPx(4, -76 + dy, 3.2, 14.4, warna)
      bentukPx(-5.6, -63.2 + dy, 11.2, 4, warna)
      blokPx(-5.6, -60.8 + dy, 11.2, 1.4, 'rgba(0,0,0,.16)')
    }
  }
  if (arah !== 'atas') {
    blokPx(-7.2, -52.4, 14.4, 3.2, warnaBaju)
    blokPx(4, -48.8, 2.4, 2.4, '#f2b705')
  }
  if (/Kebun|Jaka/.test(nama)) {
    capingPx()
    if (arah !== 'atas') {
      blokPx(-8, -36, 16, 2.4, '#6d4c41')
      bentukPx(6.4, -38.4, 4, 5.6, '#8a5a3b')
    }
  } else if (/Kantin/.test(nama)) {
    topiPx('#a13b3b', '#fdf6e3')
    celemekPx('#a13b3b')
  } else if (/Sari|Dewi/.test(nama)) {
    blokPx(-2, -79 + poseNpc.kepalaDy, 4, 2.4, identitas?.rambut ?? '#26301f')
    celemekPx('#a13b3b')
    if (arah !== 'atas') {
      garis2([[7.2, -51.2], [10.4, -44], [9.6, -37.6]], '#8a5a3b', 1.5)
      bentukPx(7.2, -38.4, 6.4, 7.2, '#d8b98a')
    }
  } else if (/Ibu/.test(nama)) {
    blokPx(-2, -79 + poseNpc.kepalaDy, 4, 2.4, identitas?.rambut ?? '#4a3226')
    celemekPx('#c96f3b')
  } else if (/Satpam|Jaga|Sehat/.test(nama)) {
    topiPx('#16324f')
    if (arah !== 'atas') {
      blokPx(-9.6, -52.8, 4, 2.4, '#f2b705')
      blokPx(5.6, -52.8, 4, 2.4, '#f2b705')
      blokPx(-8.8, -36.8, 17.6, 3.2, '#263238')
      blokPx(-1.6, -36.8, 3.2, 3.2, '#f2b705')
      peluitPx()
    }
  } else if (/Penilai/.test(nama)) {
    kacamataPx()
    if (arah !== 'atas') {
      const bxPapan = arah === 'kiri' ? -13.6 : 6.4
      bentukPx(bxPapan, -45.6, 7.2, 10.4, '#8a5a3b')
      blokPx(bxPapan + 0.8, -44, 5.6, 7.6, '#ffffff')
      blokPx(bxPapan + 2.4, -46.4, 2.4, 1.6, '#cfd8dc')
      for (const dy of [-41.6, -39.2, -36.8]) blokPx(bxPapan + 1.6, dy, 4, 0.8, '#90a4ae')
    }
  } else if (/Plastik/.test(nama)) {
    const bxBotol = arah === 'kiri' ? 6.4 : arah === 'kanan' ? -12.8 : 9.6
    bentukPx(bxBotol + 0.8, -48.8, 4.8, 15.2, '#bfe3f2')
    blokPx(bxBotol + 1.6, -52, 3.2, 3.2, '#2e7fa8')
    if (arah === 'bawah') blokPx(bxBotol + 0.8, -42.4, 4.8, 4, '#2e7fa8')
    blokPx(bxBotol + 0.8, -47.2, 1.6, 11.2, 'rgba(255,255,255,.72)')
  } else if (/Sinta/.test(nama)) {
    hijabPx('#5aa7c9', '#7ec8e8')
    kacamataPx()
    bukuPx('#2e7fa8')
  } else if (/Rani/.test(nama)) {
    hijabPx('#e0a83e', '#f6bd60')
    bukuPx('#c96f3b')
  } else if (/Naya|Yoga/.test(nama)) {
    topiPx('#2e7fa8')
    peluitPx()
  } else if (/Bimo/.test(nama)) {
    topiPx('#2e7d4f')
    peluitPx()
  } else if (/Raka/.test(nama)) {
    topiPx('#16324f', '#a13b3b')
  } else if (/Dara/.test(nama)) {
    kacamataPx()
    bukuPx('#839958')
  } else if (/Lala/.test(nama)) {
    blokPx(4.8, -79.2, 4, 3.2, '#e76f9a')
    blokPx(8, -79.2, 4, 3.2, '#e76f9a')
    blokPx(7.2, -78.4, 1.6, 1.6, '#ffffff')
  }
  // NPC sekolah terlihat membawa tas ransel sungguhan: badan membulat,
  // tutup, kantong, tali bahu melengkung, berayun saat jalan.
  if (!/Kebun|Kantin|Satpam|Jaka|Sari|Dewi|Ibu|Penilai|Plastik/.test(nama)) {
    const ayunTas = bergerakJalan && !reduced ? Math.round(Math.sin(detik * 9 + benih) * 1.2) : 0
    const PALET_TAS = ['#16324f', '#105666', '#335141', '#6d4c41', '#7a3b3b']
    const warnaTas = PALET_TAS[benih % PALET_TAS.length]
    const warnaTasTerang = '#2e7fa8'
    if (arah === 'atas') {
      rr2(-7.6 + ayunTas, -50, 15.2, 16, 4.2, warnaTas, 'rgba(0,0,0,.3)')
      rr2(-7.6 + ayunTas, -50, 15.2, 5.2, 3.2, warnaTasTerang)
      rr2(-4 + ayunTas, -40.5, 8, 5.4, 2.2, 'rgba(0,0,0,.18)')
    } else if (arah === 'kiri' || arah === 'kanan') {
      const bl = arah === 'kiri' ? 1 : -1
      rr2(bl * 6.8 - 3.6 + ayunTas, -50, 7.2, 15, 3.2, warnaTas, 'rgba(0,0,0,.3)')
      rr2(bl * 6.8 - 3.6 + ayunTas, -50, 7.2, 4.8, 2.8, warnaTasTerang)
      garis2([[bl * 2.8, -51], [bl * 5.8, -43], [bl * 4.2, -36]], warnaTas, 2.15)
    } else {
      rr2(-11.2, -48, 3.2, 12.5, 2.4, warnaTas, 'rgba(0,0,0,.3)')
      rr2(8, -48, 3.2, 12.5, 2.4, warnaTas, 'rgba(0,0,0,.3)')
      garis2([[-8.1, -51.5], [-9.2, -44], [-8.4, -37]], warnaTas, 2.1)
      garis2([[8.1, -51.5], [9.2, -44], [8.4, -37]], warnaTas, 2.1)
    }
  }
  // Lengan dekat digambar sesudah tas/identitas; alat rutinitas
  // menempel di tangan hasil rig, bukan melayang sendiri.
  const tanganDekat = tanganAwal ?? (rig ? rig.lenganDepan() : null)
  const tangan = tanganDekat ?? (rig ? rig.tanganKanan : null)
  if (!reduced && lod < 2 && !bergerakJalan && !dekat && tangan && tangan[0] !== 0 && !melambai) {
    const s2 = tinggi / 80
    const tx = (tangan[0] - x) / s2, ty = (tangan[1] - yy) / s2 // rr2/px berbasis yy bergeser pose
    if (rutinitas === 'menyiram') {
      const hdSiram = arah === 'kiri' ? -1 : 1
      rr2(tx - 6.4, ty - 1.6, 9.4, 7.2, 2.6, '#3b7ea1', '#256b8c')
      garis2([[tx + hdSiram * 2.2, ty + 1.2], [tx + hdSiram * 7.6, ty + 3.8]], '#3b7ea1', 2.4)
      px(tx + hdSiram * 7.6 - 1.4, ty + 2.8, 2.8, 2.4, '#256b8c')
      for (let i = 0; i < 3; i++) px(tx + hdSiram * (7 + i * 2.2) - 0.8, ty + 6 + ((detik * 22 + i * 5 + benih) % 9), 1.6, 3.2, '#7ec8e8')
    } else if (rutinitas === 'menyapu') {
      garis2([[tx, ty], [tx + 4, -13]], '#8a6a2f', 2.4)
      rr2(tx - 2.5, -13.5, 13, 5.4, 2.4, '#c98a2e')
    }
  }
  if (lod === 0 && nama !== 'Magi') gambarWajahPixel(g, x, y, tinggi, arah, ekspresi, detik, benih,
    { ...opsi, kepalaDx: poseNpc.kepalaDx, kepalaDy: poseNpc.kepalaDy + poseNpc.badanDy + poseNpc.bahuDy,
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
        kepalaDy: 2.4, bahuDy: 1.6, lenganKiri: T(-10.5, 43), lenganKanan: T(10.5, 43) }, 1)
    : opsi.lingkungan === 'panas' && !bergerak ? poseGabung({
        lenganKanan: T(14.5 + Math.sin(detik * 10) * 3.4, 15, 'telapak'),
        kepalaDy: 1.4, bahuDy: 1 }, 1)
    : opsi.duduk && !bergerak ? poseGabung({ // duduk di bangku: badan turun, tangan di pangkuan
        badanDy: 7, badanSkalaY: 0.9, bahuDy: 2, kepalaDy: 2,
        kakiKiri: 38, kakiKanan: -38,
        lenganKiri: T(-6.5, 45), lenganKanan: T(6.5, 45),
        kepalaMiring: Math.sin(detik * 1.4) * 0.03 }, 1)
    : dekatNpc && !bergerak ? poseGabung({ // dekat NPC: gestur bicara kecil, bukan lambai terus-menerus
        lenganKanan: Math.sin(detik * 2.6) > 0 ? T(6, 41.5 - Math.sin(detik * 2.6) * 2.5, 'telapak') : T(10.8, 47),
        lenganKiri: Math.sin(detik * 2.6) <= 0 ? T(-6, 41.5 + Math.sin(detik * 2.6) * 2.5, 'telapak') : T(-10.8, 47),
        kepalaMiring: Math.sin(detik * 1.8) * 0.04 }, 1)
    : !bergerak ? poseIdle(idle.id, detik)
    : POSE_NETRAL
  const rig = !bergerak && !reduced ? gambarRigPixel(g, nama, x, y, tinggi, arah, pose) : null
  if (!rig) {
    const berhasil = gambarSpritePixel(g, nama, x, y, tinggi, arah, bergerak && !reduced, bergerak ? fase : detik)
    if (!berhasil) return false
  }
  const lod = opsi.kurangiEfek ? 1 : 0
  // Membelakangi kamera: lengan dekat di bawah tas/item belakang.
  // Hadap depan/samping: lengan dekat di atas item, tangan karakter.
  if (rig && arah === 'atas') rig.lenganDepan()
  gambarLapisanItemPixel(g, x, y + (pose.badanDy + pose.bahuDy) * (tinggi / 80) * 0.85, tinggi, penampilan, arah, { kepalaDx: pose.kepalaDx, kepalaDy: pose.kepalaDy,
    detik, bergerak, ekspresi, angin: opsi.lingkungan === 'angin', lod,
  })
  if (!opsi.kurangiEfek) gambarWajahPixel(g, x, y, tinggi, arah, ekspresi, detik, 42,
    { ...opsi, kepalaDx: pose.kepalaDx, kepalaDy: pose.kepalaDy + pose.badanDy + pose.bahuDy })
  if (rig && arah !== 'atas') rig.lenganDepan()
  return true
}

export type EkspresiDialog =
  | 'senang' | 'bingung' | 'kesal' | 'sedih' | 'kaget' | 'berpikir'
  | 'lelah' | 'malu' | 'tegas' | 'lega' | 'biasa' | 'tertawa'
  | 'semangat' | 'berhasil' | 'gagal'

/** Ekspresi potret dari isi baris dialog, supaya wajah dan pose
 * berubah mengikuti kalimat yang sedang dibaca. */
export function ekspresiDariTeks(teks: string, cadangan: EkspresiDialog = 'senang'): EkspresiDialog {
  const t = teks.toLowerCase()
  if (/maaf|sedih|kehilangan|meninggal|tenggelam|menangis|sakit hati|kecewa/.test(t)) return 'sedih'
  if (/jangan|dilarang|berhenti|tidak boleh|harus|wajib|awas|perhatikan|dengarkan/.test(t)) return 'tegas'
  if (/kesal|marah|jengkel|menyebalkan|berantakan|kotor sekali|bau sekali/.test(t)) return 'kesal'
  if (/lelah|capek|ngantuk|mengantuk|istirahat dulu/.test(t)) return 'lelah'
  if (/malu|tersipu|aduh, aku|eh, aku/.test(t)) return 'malu'
  if (/lega|syukurlah|akhirnya|selamat|berhasil|bagus sekali|hebat|bangga/.test(t)) return 'lega'
  if (/wah|astaga|kaget|tidak percaya|benarkah|serius\?|apa\?!/.test(t)) return 'kaget'
  if (/hmm|mungkin|kira-kira|menurutmu|bagaimana kalau|sebaiknya/.test(t)) return 'berpikir'
  if (/\?|kenapa|mengapa|bagaimana|apa itu|di mana|kapan/.test(t)) return 'bingung'
  if (/haha|tertawa|lucu/.test(t)) return 'tertawa'
  if (/ayo|semangat|cepat|kita bisa/.test(t)) return 'semangat'
  return cadangan
}

function posePotret(ekspresi: EkspresiDialog, detik: number): PoseRig {
  const os = (f: number, amp: number) => Math.sin(detik * f) * amp
  switch (ekspresi) {
    case 'bingung':
      return poseGabung({ kepalaMiring: 0.13, kepalaDy: 0.8,
        lenganKanan: T(8.8 + os(7, 1.1), 15.5), lenganKiri: T(-12.5, 44, 'telapak'),
        bahuDy: -1.4 }, 1)
    case 'kesal':
      // Lengan menyilang di dada, badan condong, kepala miring tegas.
      return poseGabung({ kepalaMiring: -0.06, kepalaDy: 1.4, badanMiring: 0.035,
        lenganKiri: T(6.5, 40.5), lenganKanan: T(-6.5, 43.5), bahuDy: 0.8 }, 1)
    case 'sedih':
      return poseGabung({ kepalaDy: 4.2, kepalaMiring: 0.07, bahuDy: 2.6, badanSkalaY: 0.97,
        lenganKiri: T(-3.2, 45.5, 'telapak'), lenganKanan: T(3.2, 45.5, 'telapak') }, 1)
    case 'kaget':
      return poseGabung({ kepalaDy: -1.6, bahuDy: -2.2,
        lenganKiri: T(-13.5, 28, 'telapak'), lenganKanan: T(13.5, 28, 'telapak') }, 1)
    case 'berpikir':
      return poseGabung({ kepalaMiring: 0.09, kepalaDy: 1.2,
        lenganKanan: T(3.8, 19.5), lenganKiri: T(5.5, 40.5), bahuDy: 0.5 }, 1)
    case 'lelah':
      return poseGabung({ kepalaMiring: 0.16 + os(1.2, 0.025), kepalaDy: 3.4, bahuDy: 2.8,
        lenganKanan: T(3.6, 18.8, 'telapak'), lenganKiri: T(-10.8, 49) }, 1)
    case 'malu':
      return poseGabung({ kepalaMiring: -0.1, kepalaDy: 2,
        lenganKiri: T(-5.4, 20.5, 'telapak'), lenganKanan: T(5.4, 20.5, 'telapak'),
        bahuDy: 1.2 }, 1)
    case 'tegas':
      return poseGabung({ kepalaDy: 0.6, badanMiring: 0.045, bahuDy: -0.6,
        lenganKanan: T(15.5, 31, 'tunjuk'), lenganKiri: T(-8.5, 43) }, 1)
    case 'lega':
      return poseGabung({ kepalaDy: -0.8 + os(2, 0.5), kepalaMiring: -0.05, bahuDy: 1.6,
        lenganKanan: T(2.8, 38.5, 'telapak'), lenganKiri: T(-10.8, 48) }, 1)
    case 'tertawa':
      return poseEmote('tertawa', 1, detik, 999)
    case 'semangat':
    case 'berhasil':
      return poseEmote('bersorak', 1, detik, 999)
    case 'gagal':
      return poseGabung({ kepalaDy: 3.2, bahuDy: 2,
        lenganKiri: T(-10.5, 48), lenganKanan: T(10.5, 48) }, 1)
    case 'biasa':
      return poseIdle('napas', detik)
    default:
      // Senang: satu tangan gestur bicara, bukan lambai terus-menerus.
      return poseGabung({ kepalaMiring: -0.045 + os(2.4, 0.02), kepalaDy: os(3.2, 0.55),
        lenganKanan: T(13.2, 42.5 + os(4.4, 2.2), 'telapak'),
        lenganKiri: T(-10.8, 48), bahuDy: os(3.2, 0.45) }, 1)
  }
}

/** Potret dialog setengah badan besar. Pemanggil memotong canvas di
 * pinggang (baseline sprite di bawah canvas), jadi kepala, bahu,
 * lengan, tas/tali, dan ekspresi terbaca jauh lebih besar daripada
 * avatar seluruh badan kecil. */
export function gambarPotretDialogPixel(
  g: CanvasRenderingContext2D,
  nama: SpritePixel,
  namaTokoh: string,
  x: number, y: number, tinggi: number,
  ekspresi: EkspresiDialog,
  detik: number,
  penampilan?: Parameters<typeof gambarLapisanItemPixel>[4],
): boolean {
  const identitas = identitasTokoh(namaTokoh)
  const warnaBaju = identitas?.baju
  const pose = posePotret(ekspresi, detik)
  if (nama === 'magi') {
    // Sprite Magi sudah berwajah krem/mint seperti web; overlay wajah
    // manusia di atasnya adalah bug, jadi tidak digambar lagi.
    return gambarSpritePixel(g, 'magi', x, y - tinggi * 0.18, tinggi * 0.72, 'bawah', false, detik)
  }
  const rig = gambarRigPixel(g, nama, x, y, tinggi, 'bawah', pose, warnaBaju)
  if (!rig) return gambarSpritePixel(g, nama, x, y, tinggi, 'bawah', false, detik)
  const s = tinggi / 80
  const px = (dx: number, dy: number, w: number, h: number, warna: string) => {
    g.fillStyle = warna
    g.fillRect(Math.round(x + dx * s), Math.round(y + dy * s),
      Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)))
  }
  const rr = (dx: number, dy: number, w: number, h: number, warna: string) => {
    const potong = Math.max(1, Math.round(1.4 * s))
    g.fillStyle = warna
    const X = Math.round(x + dx * s), Y = Math.round(y + dy * s)
    const W = Math.round(w * s), H = Math.round(h * s)
    g.fillRect(X + potong, Y, W - potong * 2, H)
    g.fillRect(X, Y + potong, W, H - potong * 2)
  }
  // Identitas peran di potret: dewasa tidak memakai seragam siswa
  // polos, siswa tidak memakai celemek/topi kerja.
  const dewasa = /Ibu|Sari|Kantin|Kebun|Jaka|Satpam|Penilai|Plastik|Dewi/.test(namaTokoh)
  if (dewasa && warnaBaju) {
    // Rompi/baju dewasa sebagai panel sisi + kerah, bukan blok penuh
    // yang menelan celemek dan torso sprite.
    rr(-7.8, -56.5, 15.6, 3.2, warnaBaju)
    rr(-8.2, -56.5, 16.4, 1.2, 'rgba(255,255,255,.22)')
  } else if (warnaBaju && nama === 'npc') {
    rr(-7.4, -52.2, 14.8, 3.2, warnaBaju)
  }
  if (/Ibu|Sari/.test(namaTokoh)) {
    // Sanggul + celemek; tanpa ransel sekolah.
    g.fillStyle = identitas?.rambut ?? '#26301f'
    rr(-5.6, -47.5, 11.2, 15.5, /Sari/.test(namaTokoh) ? '#fdf6e3' : '#f7ead2')
    rr(-5.6, -47.5, 11.2, 3.2, /Sari/.test(namaTokoh) ? '#a13b3b' : '#c96f3b')
    px(-3.2, -39.2, 6.4, 4.8, '#f3e5c3')
    px(-3.2, -39.2, 6.4, 0.9, /Sari/.test(namaTokoh) ? '#a13b3b' : '#c96f3b')
    px(-5.6, -33.6, 11.2, 1.4, /Sari/.test(namaTokoh) ? '#a13b3b' : '#c96f3b')
  } else if (/Kantin/.test(namaTokoh)) {
    rr(-5.6, -47.5, 11.2, 15.5, '#fdf6e3')
    rr(-5.6, -47.5, 11.2, 3.2, '#a13b3b')
    px(-3.2, -39.2, 6.4, 4.8, '#f3e5c3')
    rr(-8.2, -79, 16.4, 5.4, '#a13b3b')
  } else if (/Kebun|Jaka/.test(namaTokoh)) {
    rr(-11.5, -72.2, 23, 3, '#c98a2e')
    rr(-7.8, -78.2, 15.6, 6.4, '#e0aa4e')
  } else if (/Satpam/.test(namaTokoh)) {
    rr(-8.2, -78.4, 16.4, 6.2, '#16324f')
    rr(-9.6, -72.8, 19.2, 2.6, '#16324f')
  } else if (/Bimo|Naya|Yoga|Raka/.test(namaTokoh)) {
    const warnaTopi = /Bimo/.test(namaTokoh) ? '#2e7d4f' : /Raka/.test(namaTokoh) ? '#16324f' : '#2e7fa8'
    rr(-7.6, -78.6, 15.2, 5.2, warnaTopi)
    rr(-9.2, -73.8, 18.4, 2.4, warnaTopi)
    px(-1.2, -77.4, 2.4, 2.4, '#f2b705')
    if (!/Raka/.test(namaTokoh)) { px(-0.8, -46.4, 1.6, 2.6, '#cfd8dc') }
  } else if (/Sinta|Rani/.test(namaTokoh)) {
    const warnaHijab = /Sinta/.test(namaTokoh) ? '#5aa7c9' : '#e0a83e'
    const terangHijab = /Sinta/.test(namaTokoh) ? '#7ec8e8' : '#f6bd60'
    rr(-5.6, -79.2, 11.2, 4, terangHijab)
    rr(-7.2, -76, 3.2, 14.4, warnaHijab)
    rr(4, -76, 3.2, 14.4, warnaHijab)
    rr(-5.6, -63.2, 11.2, 4, warnaHijab)
    if (/Sinta/.test(namaTokoh)) {
      g.strokeStyle = '#263238'; g.lineWidth = Math.max(1.2, 0.45 * s)
      for (const cx of [-3.2, 3.2]) g.strokeRect(Math.round(x + (cx - 2.45) * s), Math.round(y - 70.9 * s), Math.round(4.9 * s), Math.round(4.7 * s))
    }
  } else if (/Penilai/.test(namaTokoh)) {
    g.strokeStyle = '#263238'; g.lineWidth = Math.max(1.4, 0.55 * s)
    for (const cx of [-3.2, 3.2]) {
      g.strokeRect(Math.round(x + (cx - 2.45) * s), Math.round(y - 70.9 * s),
        Math.round(4.9 * s), Math.round(4.7 * s))
    }
  }
  // Tas: pemain dan NPC siswa memakai ransel kecil di belakang badan;
  // di potret depan hanya tepi tas + tali bahu yang terlihat.
  // NPC dewasa memakai celemek/peran, bukan ransel siswa.
  if (penampilan) {
    gambarLapisanItemPixel(g, x, y + pose.bahuDy * s, tinggi, penampilan, 'bawah', {
      detik, bergerak: false,
      ekspresi: ekspresi === 'tegas' ? 'fokus' : ekspresi === 'lega' ? 'senang' : ekspresi,
    })
  } else if (!dewasa) {
    const warnaTas = '#16324f'
    rr(-10.8, -46, 1.7, 8, warnaTas)
    rr(9.1, -46, 1.7, 8, warnaTas)
    px(-8.6, -51.5, 1.5, 13.5, warnaTas)
    px(7.1, -51.5, 1.5, 13.5, warnaTas)
  }
  gambarWajahPixel(g, x, y, tinggi, 'bawah',
    ekspresi === 'tegas' ? 'fokus' : ekspresi === 'lega' ? 'senang' : ekspresi,
    detik, benihNama(namaTokoh), {
      bicara: true,
      kepalaDx: pose.kepalaDx,
      kepalaDy: pose.kepalaDy + pose.badanDy + pose.bahuDy,
      kulit: nama === 'npc' ? '#e29266' : '#fbd0a8',
    })
  rig.lenganDepan()
  return true
}
