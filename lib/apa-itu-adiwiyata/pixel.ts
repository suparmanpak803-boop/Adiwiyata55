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

// Karakter chibi (keputusan pengguna 20 Des 2026: pixel lama jelek,
// ganti chibi) di atas peta pixel yang dipertahankan. Rollback karakter
// pixel lama per kunjungan: ?karakter=pixel. Tileset/props tetap pixel.
function folderKarakter(): string {
  try {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('karakter') === 'pixel') {
      return '/pixel-game-lama'
    }
  } catch { /* abaikan */ }
  return '/chibi-game'
}

const BERKAS: Record<SpritePixel | 'tileset' | 'props', string> = {
  tileset: '/pixel-game/tileset.png',
  props: '/pixel-game/props.png',
  cewek: '/chibi-game/cewek.png',
  cowok: '/chibi-game/cowok.png',
  hijab: '/chibi-game/hijab.png',
  magi: '/chibi-game/magi.png',
  npc: '/chibi-game/npc.png',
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
    img.src = src.startsWith('/chibi-game/') ? src.replace('/chibi-game', folder) : src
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
  const selW = img.naturalWidth / 4
  const selH = img.naturalHeight / 4
  // Idle hidup: napas naik-turun 1px, snap bulat supaya tidak shimmer.
  const napas = bergerak || fase === 1 ? 0 : Math.round(Math.sin(fase * 2.2))
  // Chibi digambar halus (bukan pixelated); peta tetap pixel.
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.drawImage(img, kolom * selW, baris * selH, selW, selH, Math.round(x - lebar / 2), Math.round(y - tinggi + napas), lebar, tinggi)
  return true
}

/** Overlay wajah chibi: mata besar sudah tergambar di sprite, overlay
 * hanya kedip (kelopak), ekspresi mulut, blush, keringat. Halus membulat,
 * bukan blok pixel. Hanya arah bawah/samping; belakang tanpa wajah.
 * Koordinat anatomi chibi: mata y=24, mulut y=32,5 dari atas sel 80. */
export function gambarWajahPixel(
  g: CanvasRenderingContext2D, x: number, y: number, tinggi: number,
  arah: string, ekspresi: EkspresiHidup, detik: number, benih: number,
  opsi: OpsiHidup = {},
): void {
  if (arah === 'atas') return
  const s = tinggi / 80
  const X = (dx: number) => x + dx * s
  const Y = (dy: number) => y + dy * s
  const samping = arah === 'kiri' ? -1 : arah === 'kanan' ? 1 : 0
  const mataY = -56
  const buka = ekspresi === 'ngantuk' || ekspresi === 'lelah' ? 0.2 : keterbukaanMata(detik, benih)
  const kelopak = (cx: number) => {
    // Tutup mata tergambar dengan kelopak warna kulit + garis bulu mata.
    g.fillStyle = '#ffd6b2'
    g.beginPath(); g.ellipse(X(cx), Y(mataY), 3.6 * s, 4.8 * s, 0, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#40261a'; g.lineWidth = Math.max(1, 1.15 * s); g.lineCap = 'round'
    g.beginPath(); g.arc(X(cx), Y(mataY - 1.6), 3.1 * s, Math.PI * 0.18, Math.PI * 0.82); g.stroke()
  }
  const mataCx = samping === 0 ? [-7.2, 7.2] : [samping * 6.5]
  if (buka < 0.35 || ekspresi === 'tertawa' || ekspresi === 'senang') mataCx.forEach(kelopak)
  // Alis emosi: garis miring lembut di atas mata.
  g.strokeStyle = '#4a3220'; g.lineWidth = Math.max(1, 1.05 * s); g.lineCap = 'round'
  const alis = (cx: number, miring: number) => {
    const naik = ekspresi === 'kaget' || ekspresi === 'takut' ? -1.6 : 0
    g.beginPath()
    g.moveTo(X(cx - 3.4), Y(-62.5 + naik + miring))
    g.quadraticCurveTo(X(cx), Y(-64 + naik), X(cx + 3.4), Y(-62.5 + naik - miring))
    g.stroke()
  }
  if (ekspresi === 'marah' || ekspresi === 'kesal' || ekspresi === 'fokus' || ekspresi === 'sedih') {
    const m = ekspresi === 'sedih' ? -1.5 : 1.5
    if (samping === 0) { alis(-7.2, -m); alis(7.2, m) } else alis(samping * 6.5, samping * m)
  } else if (ekspresi === 'kaget' || ekspresi === 'takut') {
    mataCx.forEach((cx) => alis(cx, 0))
  }
  // Mulut ekspresi: tutup mulut tergambar, gambar ulang membulat.
  const mx = samping === 0 ? 0 : samping * 10.5
  const my = -47.5
  g.fillStyle = '#ffd6b2'
  g.beginPath(); g.ellipse(X(mx), Y(my), 4.4 * s, 3.2 * s, 0, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#964a3a'; g.fillStyle = '#8a4636'
  g.lineWidth = Math.max(1, 1.1 * s); g.lineCap = 'round'
  const busurMulut = (r: number, dari: number, ke: number, dy = 0) => {
    g.beginPath(); g.arc(X(mx), Y(my + dy), r * s, dari, ke); g.stroke()
  }
  if (opsi.bicara) {
    const bukaMulut = Math.abs(Math.sin(detik * 11 + benih)) > 0.45
    g.beginPath(); g.ellipse(X(mx), Y(my + 0.6), 2.1 * s, (bukaMulut ? 2.7 : 1.1) * s, 0, 0, Math.PI * 2); g.fill()
  } else if (ekspresi === 'tertawa' || ekspresi === 'antusias' || ekspresi === 'berhasil') {
    g.beginPath(); g.ellipse(X(mx), Y(my + 0.8), 3.4 * s, 2.9 * s, 0, 0, Math.PI); g.fill()
    g.fillStyle = '#ffffff'; g.fillRect(X(mx - 3.4), Y(my + 0.4), 6.8 * s, 1.5 * s)
  } else if (ekspresi === 'kaget' || ekspresi === 'takut') {
    g.beginPath(); g.ellipse(X(mx), Y(my + 0.8), 2.2 * s, 2.9 * s, 0, 0, Math.PI * 2); g.fill()
  } else if (ekspresi === 'sedih' || ekspresi === 'gagal') {
    busurMulut(3.1, Math.PI * 1.18, Math.PI * 1.82, 3.4)
  } else if (ekspresi === 'marah' || ekspresi === 'kesal') {
    g.beginPath(); g.moveTo(X(mx - 3), Y(my + 0.8)); g.lineTo(X(mx + 3), Y(my + 0.8)); g.stroke()
  } else if (ekspresi === 'usil' || ekspresi === 'bangga') {
    busurMulut(3.2, Math.PI * 0.08, Math.PI * 0.72, -0.8)
  } else if (ekspresi === 'ngantuk') {
    g.beginPath(); g.ellipse(X(mx), Y(my + 0.8), 2.4 * s, 2.2 * s, 0, 0, Math.PI * 2); g.fill()
  } else {
    busurMulut(3.2, Math.PI * 0.16, Math.PI * 0.84, -1.2)
  }
  if (ekspresi === 'malu' || ekspresi === 'senang' || ekspresi === 'tertawa') {
    g.fillStyle = 'rgba(248,150,150,.55)'
    for (const cx of samping === 0 ? [-11, 11] : [samping * 3]) {
      g.beginPath(); g.ellipse(X(cx), Y(-50.5), 3.4 * s, 2.1 * s, 0, 0, Math.PI * 2); g.fill()
    }
  }
  if (ekspresi === 'takut' || ekspresi === 'lelah' || opsi.lingkungan === 'basah') {
    g.fillStyle = '#7ec8e8'
    const ty = -64 + ((detik * 14 + benih) % 9)
    g.beginPath(); g.ellipse(X(14.5), Y(ty), 1.7 * s, 2.8 * s, 0, 0, Math.PI * 2); g.fill()
  }
  if (opsi.lingkungan === 'silau') {
    g.strokeStyle = 'rgba(38,50,56,.6)'; g.lineWidth = Math.max(1, 1.4 * s)
    for (const cx of mataCx) {
      g.beginPath(); g.moveTo(X(cx - 3.4), Y(mataY + 0.6)); g.lineTo(X(cx + 3.4), Y(mataY + 0.6)); g.stroke()
    }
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
  // Bentuk membulat chibi: tas/aksesori bukan blok warna lagi.
  const rr2 = (dx: number, dy: number, w: number, h: number, r: number, warna: string, garis?: string) => {
    g.fillStyle = warna
    g.beginPath(); g.roundRect(x + dx * s, y + dy * s, w * s, h * s, r * s); g.fill()
    if (garis) { g.strokeStyle = garis; g.lineWidth = Math.max(1, 0.9 * s); g.stroke() }
  }
  const el2 = (cx: number, cy: number, rx: number, ry: number, warna: string) => {
    g.fillStyle = warna
    g.beginPath(); g.ellipse(x + cx * s, y + cy * s, rx * s, ry * s, 0, 0, Math.PI * 2); g.fill()
  }
  const garis2 = (titik: [number, number][], warna: string, lebar = 1.6) => {
    g.strokeStyle = warna; g.lineWidth = Math.max(1, lebar * s); g.lineCap = 'round'; g.lineJoin = 'round'
    g.beginPath()
    titik.forEach(([dx, dy], i) => i === 0 ? g.moveTo(x + dx * s, y + dy * s) : g.lineTo(x + dx * s, y + dy * s))
    g.stroke()
  }
  const warnaDari = (id: string) => {
    let n = 0
    for (const c of id) n = (n * 31 + c.charCodeAt(0)) % 360
    return `hsl(${n} 62% 46%)`
  }
  // Tas sekolah bawaan selalu terlihat dipakai (ransel di sisi badan +
  // tali bahu di dada), berayun saat jalan. Item belakang menggantikannya.
  if (!penampilan.belakang) {
    // Ransel sekolah sungguhan di sisi badan: badan membulat, tutup,
    // kantong depan, ritsleting, gantungan kunci; tali bahu melengkung
    // di dada. Berayun pelan saat jalan.
    const sisi = arah === 'kiri' ? 1 : -1
    const tx = sisi * 17 + ayunLambat
    rr2(tx - 7.5, -43, 15, 22, 5, '#16324f', '#0d2038')
    rr2(tx - 7.5, -43, 15, 8, 4, '#2e7fa8')
    rr2(tx - 4.6, -31.5, 9.2, 8.5, 2.6, '#1d4568', '#0d2038')
    garis2([[tx - 5.5, -35.6], [tx + 5.5, -35.6]], '#9fd3e8', 1)
    el2(tx + 4.6, -27.4, 1.9, 1.9, '#f2b705')
    garis2([[tx + 5.6, -23], [tx + 7, -19.6]], '#f2b705', 1.1)
    el2(tx + 7.2, -18.6, 1.7, 1.7, '#e76f9a')
    if (arah !== 'atas') {
      garis2([[-10.5, -43], [-12.5, -36], [-11.5, -30]], '#16324f', 3.1)
      garis2([[10.5, -43], [12.5, -36], [11.5, -30]], '#16324f', 3.1)
    }
  }
  // Belakang: sayap mengepak, jubah/ransel/ekor berayun, tanpa menembus badan.
  if (penampilan.belakang) {
    const w = warnaDari(penampilan.belakang)
    const idB = penampilan.belakang
    if (/sayap/.test(idB)) {
      const kepak = lod >= 1 ? 0 : Math.round(Math.abs(Math.sin(detikH * 7)) * 6)
      el2(-21 - kepak, -48 + kepak * 0.6, 10, 5.5, w); el2(21 + kepak, -48 + kepak * 0.6, 10, 5.5, w)
      el2(-19 - kepak, -39 + kepak * 0.6, 8, 4.6, w); el2(19 + kepak, -39 + kepak * 0.6, 8, 4.6, w)
    } else if (/ekor/.test(idB)) {
      const emosi = hidup.ekspresi === 'senang' || hidup.ekspresi === 'semangat' ? 5 : hidup.ekspresi === 'sedih' || hidup.ekspresi === 'takut' ? 0 : 2
      garis2([[12, -24 - emosi], [22, -26 - emosi + ayun], [28, -32 - emosi + ayun * 2]], w, 4.4)
      el2(28.5, -33 - emosi + ayun * 2, 3.4, 3.4, w)
      rr2(-25, -42, 10, 21, 4.4, w, 'rgba(0,0,0,.25)')
      rr2(-25, -42, 10, 7, 3.4, 'rgba(255,255,255,.35)')
    } else {
      // Jubah/ransel/pedang punggung: ayun mengikuti kecepatan + angin.
      rr2(-25 + ayunLambat, -42, 11, 24 + Math.abs(ayun), 5, w, 'rgba(0,0,0,.25)')
      rr2(14 + ayunLambat, -42, 11, 24 + Math.abs(ayun), 5, w, 'rgba(0,0,0,.25)')
      rr2(-25, -42, 50, 6, 3, 'rgba(0,0,0,.16)')
      if (/pedang/.test(idB)) { garis2([[19 + ayunLambat, -66], [17 + ayunLambat, -42]], '#c9d4dc', 3.4); px(14 + ayunLambat, -43, 9, 3.6, '#8a6a2f') }
    }
  }
  // Sepatu berwarna pilihan.
  if (penampilan.sepatu && penampilan.sepatu !== 'hitam') {
    const w = warnaDari(penampilan.sepatu)
    px(-13, -5, 11, 5, w); px(3, -5, 11, 5, w)
  }
  // Pinggang: ikat/sabuk.
  if (penampilan.pinggang) { rr2(-13.5, -34.5, 27, 4.6, 2.2, warnaDari(penampilan.pinggang)); rr2(11 + ayun, -31, 9.5, 8, 3, warnaDari(penampilan.pinggang), 'rgba(0,0,0,.3)'); garis2([[12.5 + ayun, -27.4], [19 + ayun, -27.4]], 'rgba(255,255,255,.65)', 1) } // tas pinggang berayun
  // Depan: pin/lencana/celemek kecil.
  if (penampilan.depan) { el2(8.5 + ayunLambat, -38.5, 4.6, 4.6, warnaDari(penampilan.depan)); el2(8.5 + ayunLambat, -38.5, 2.4, 2.4, '#fff7d6') } // lencana ikut napas/ayun
  // Leher: syal/kalung.
  if (penampilan.leher) { const wL = warnaDari(penampilan.leher); rr2(-10, -45.5, 20, 5.6, 2.8, wL); rr2(-3 + ayun, -41, 6.4, 11, 2.6, wL); if (/kalung/.test(penampilan.leher)) el2(ayun * 2, -34.5, 2.2, 2.2, '#f2b705') } // syal/dasi melambai, kalung berayun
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
    } else { rr2(11 + ayunLambat, -50, 11, 10, 4, wB, 'rgba(0,0,0,.3)'); rr2(11 + ayunLambat, -50, 11, 4.4, 2.4, 'rgba(255,255,255,.35)'); garis2([[13 + ayunLambat, -50], [9, -42]], wB, 2.2) } // tas bahu berayun
  }
  // Wajah: kacamata/masker.
  if (penampilan.wajah && arah !== 'atas') {
    const w = penampilan.wajah.includes('masker') ? '#bfe3d2' : '#16324f'
    if (penampilan.wajah.includes('masker')) rr2(-9.5, -52, 19, 8.5, 3.6, w, 'rgba(0,0,0,.18)')
    else {
      g.strokeStyle = w; g.lineWidth = Math.max(1, 1.5 * s)
      for (const cx of [-7.2, 7.2]) { g.beginPath(); g.ellipse(x + cx * s, y - 56 * s, 4.9 * s, 5.6 * s, 0, 0, Math.PI * 2); g.stroke() }
      garis2([[-2.4, -57.5], [2.4, -57.5]], w, 1.4)
    }
  }
  // Kepala: topi/mahkota/pita menutupi puncak kepala.
  if (penampilan.kepala) {
    const w = warnaDari(penampilan.kepala)
    rr2(-15.5, -80, 31, 9, 4.4, w, 'rgba(0,0,0,.22)'); rr2(-18.5, -73.5, 37, 4, 2, w)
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
  g.beginPath(); g.arc(x + 20 * s, y - 84 * s, 9.5 * s, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#ffd75e'
  g.fillText(tanda, x + 20 * s, y - 84 * s)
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
  const rr2 = (dx: number, dy: number, w: number, h: number, r: number, warna: string, garis?: string) => {
    g.fillStyle = warna
    g.beginPath(); g.roundRect(x + dx * s, yy + dy * s, w * s, h * s, r * s); g.fill()
    if (garis) { g.strokeStyle = garis; g.lineWidth = Math.max(1, 0.9 * s); g.stroke() }
  }
  const garis2 = (titik: [number, number][], warna: string, lebar = 1.6) => {
    g.strokeStyle = warna; g.lineWidth = Math.max(1, lebar * s); g.lineCap = 'round'; g.lineJoin = 'round'
    g.beginPath()
    titik.forEach(([dx, dy], i) => i === 0 ? g.moveTo(x + dx * s, yy + dy * s) : g.lineTo(x + dx * s, yy + dy * s))
    g.stroke()
  }
  const hue = benih % 360
  const identitas = identitasTokoh(nama)
  const warnaBaju = identitas?.baju ?? `hsl(${hue} 58% 42%)`
  // Identitas warna NPC sebagai rompi/slempang membulat di dada, BUKAN
  // blok raksasa menutupi badan (keluhan screenshot pengguna).
  // Slempang diagonal + kerah warna identitas: terbaca beda tiap NPC
  // tanpa menutupi badan seperti blok.
  garis2([[-10.5, -42.5], [10.5, -32.8]], warnaBaju, 5.2)
  garis2([[-10.5, -44.6], [10.5, -34.9]], identitas?.rambut ?? `hsl(${hue} 65% 58%)`, 1.6)
  rr2(-8.5, -45.2, 17, 4.2, 2.1, warnaBaju)
  if (/Kebun|Jaka/.test(nama)) { rr2(-18.5, -72.5, 37, 4.6, 2.3, '#c98a2e'); rr2(-11.5, -80, 23, 8.5, 4, '#e0aa4e') }
  else if (/Kantin|Sari|Dewi/.test(nama)) { rr2(-10.5, -41, 21, 17, 4.4, '#fdf6e3', 'rgba(0,0,0,.2)'); rr2(-10.5, -41, 21, 5, 2.6, '#a13b3b'); garis2([[-7, -31], [7, -31]], '#d8c9a8', 1.1) }
  else if (/Satpam|Jaga|Sehat/.test(nama)) { rr2(-15.5, -79, 31, 8, 4, '#16324f'); rr2(-18, -72.5, 36, 3.6, 1.8, '#16324f'); rr2(-12.5, -38.5, 25, 4.6, 2.2, '#f2b705') }
  else if (/Plastik/.test(nama)) { rr2(14.5, -40, 8.5, 17, 3.4, '#bfe3f2', '#2e7fa8'); rr2(16.8, -45.5, 4, 6, 1.6, '#2e7fa8'); garis2([[16, -33], [21.5, -33]], '#ffffff', 1.1) }
  else if (benih % 3 === 1) { rr2(-15.5, -79.5, 31, 7.5, 3.8, `hsl(${(hue + 90) % 360} 55% 40%)`); rr2(-17.5, -73.5, 35, 3.4, 1.7, `hsl(${(hue + 90) % 360} 55% 34%)`) }
  // NPC sekolah terlihat membawa tas ransel sungguhan: badan membulat,
  // tutup, kantong, tali bahu melengkung, berayun saat jalan.
  if (!/Kebun|Kantin|Satpam|Jaka|Sari|Dewi/.test(nama)) {
    const ayunTas = bergerakJalan && !reduced ? Math.round(Math.sin(detik * 9 + benih) * 1.6) : 0
    const warnaTas = `hsl(${(hue + 140) % 360} 55% 38%)`
    const warnaTasTerang = `hsl(${(hue + 140) % 360} 65% 52%)`
    rr2(-25 + ayunTas, -42, 13.5, 20, 5, warnaTas, 'rgba(0,0,0,.3)')
    rr2(-25 + ayunTas, -42, 13.5, 7.4, 3.6, warnaTasTerang)
    rr2(-22.4 + ayunTas, -31.5, 8.4, 7.6, 2.6, 'rgba(0,0,0,.18)')
    garis2([[-23.6 + ayunTas, -34.8], [-13 + ayunTas, -34.8]], 'rgba(255,255,255,.7)', 1)
    if (arah !== 'atas') garis2([[-10.5, -43], [-12.5, -36], [-11.5, -30]], warnaTas, 3)
  }
  // Rutinitas: alat + gestur, hanya LOD penuh/sedang dan tidak dekat dialog.
  if (!reduced && lod < 2 && !bergerakJalan) {
    const ayun = Math.round(Math.sin(detik * 3.4 + benih) * 5)
    if (rutinitas === 'menyiram') {
      rr2(14, -36 + ayun, 12, 9, 3, '#3b7ea1', '#256b8c'); garis2([[25, -33 + ayun], [32, -29 + ayun]], '#3b7ea1', 2.6)
      for (let i = 0; i < 3; i++) px(30 + i * 3, -25 + ayun + ((detik * 22 + i * 5 + benih) % 12), 2, 4, '#7ec8e8')
    } else if (rutinitas === 'menyapu') {
      garis2([[15 + ayun, -42], [11 + ayun, -12]], '#8a6a2f', 2.8)
      rr2(3 + ayun, -13, 17, 6.4, 2.6, '#c98a2e')
    } else if (rutinitas === 'ngobrol') {
      // Gestur tangan bergantian seperti mengobrol.
      const sisi = Math.sin(detik * 2.2 + benih) > 0 ? 1 : -1
      garis2([[sisi * 12, -40], [sisi * 16, -48 + ayun]], warnaBaju, 4.6)
      g.fillStyle = identitas?.kulit ?? '#f2c79b'
      g.beginPath(); g.ellipse(x + sisi * 16.5 * s, yy + (-50 + ayun) * s, 3.4 * s, 3.4 * s, 0, 0, Math.PI * 2); g.fill()
    }
  }
  if (lod === 0) gambarWajahPixel(g, x, yy, tinggi, arah, ekspresi, detik, benih, { ...opsi, bicara: opsi.bicara || (rutinitas === 'ngobrol' && !dekat && Math.sin(detik * 0.9 + benih) > 0.2) })
  // Melambai: dekat, semangat, atau membalas lambaian pemain.
  if (!reduced && lod < 2 && (dekat || ekspresi === 'semangat' || opsi.balasLambai)) {
    const ayun = Math.round(Math.sin(detik * 8 + benih) * 4)
    garis2([[12, -41], [17, -52 + ayun]], warnaBaju, 5)
    g.fillStyle = identitas?.kulit ?? '#f2c79b'
    g.beginPath(); g.ellipse(x + 17.5 * s, yy + (-55 + ayun) * s, 3.8 * s, 3.8 * s, 0, 0, Math.PI * 2); g.fill()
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
    if (emoteAktif?.id === 'lambai' || dekatNpc || ekspresi === 'semangat' || ekspresi === 'berhasil') lengan(15, -58 + ayun)
    else if (emoteAktif?.id === 'tepuk') { lengan(13, -50 + ayun, 6, 12); lengan(-19, -50 - ayun, 6, 12) }
    else if (emoteAktif?.id === 'menunjuk' || emoteAktif?.id === 'jempol') lengan(17, -50, 14, 6)
    else if (emoteAktif?.id === 'facepalm') lengan(5, -62, 8, 10)
    else if (idle.id === 'garuk' && !bergerak) lengan(11, -70 + ayun, 6, 12)
    else if (idle.id === 'regang' && !bergerak) { lengan(15, -76 + ayun, 6, 16); lengan(-21, -76 - ayun, 6, 16) }
    else if (idle.id === 'lihat-jam' && !bergerak) lengan(13, -44, 10, 6)
    else if (opsi.lingkungan === 'panas' && !bergerak) lengan(15, -58 + ayun, 6, 12)
  }
  if (!reduced && ekspresi !== 'biasa') {
    const tanda = emoteAktif?.tanda ?? idle.tanda
      ?? (ekspresi === 'berhasil' || ekspresi === 'bangga' ? '★' : ekspresi === 'gagal' || ekspresi === 'kesal' || ekspresi === 'marah' ? 'x' : ekspresi === 'kaget' || ekspresi === 'takut' ? '!' : ekspresi === 'berpikir' || ekspresi === 'bingung' ? '?' : ekspresi === 'lelah' || ekspresi === 'ngantuk' ? 'Z' : ekspresi === 'sedih' ? '…' : '♪')
    tandaEkspresi(g, xx, yy, s, tanda || '♪', ekspresi === 'gagal')
  }
  return true
}
