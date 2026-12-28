'use client'

// Explorer "Jelajah" — peta sekolah top-down di Canvas 2D.
// Tokoh siswa chibi berjalan dengan joystick virtual melayang (sentuh
// di separuh kiri layar, hanya di perangkat sentuh), WASD/panah
// (keyboard), atau ketuk/klik peta (ketuk-tujuan mencari jalan
// mengelilingi dinding), bicara dengan NPC, dan memungut sampah.
// Dialog dan HUD memakai DOM supaya terbaca pembaca layar.
// Data peta (PETA, NPCS) dan dialog NPC (DIALOG_NPC) dibuat agen lain
// mengikuti kontrak di lib/apa-itu-adiwiyata/content/peta.ts dan content/npc.ts.

import { useEffect, useRef, useState } from 'react'
import { Banknote, ChevronDown, DoorOpen, Laugh, MessageCircle, Smile, Store, Trash2, X } from 'lucide-react'
import { CHAPTERS } from '@/lib/apa-itu-adiwiyata/chapters'
import { TUGAS } from '@/lib/apa-itu-adiwiyata/tugas'
import { BAK, HADIAH_PILAH_KOIN, HADIAH_PILAH_UANG, NAMA_BAK, warnaTombolBak } from '@/lib/apa-itu-adiwiyata/content/bak'
import { WASTE_ITEMS } from '@/lib/waste-items'
import { HADIAH_BANK_KOIN, HADIAH_BANK_UANG, hitungSetoran } from '@/lib/apa-itu-adiwiyata/content/bank-sampah'
import { selectChapterUnlocked, useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { kunciCerita, PILIHAN_CERITA } from '@/lib/apa-itu-adiwiyata/content/cerita'
import { dialogDenganIngatan, sapaanProgres } from '@/lib/apa-itu-adiwiyata/content/npc'
import { buffAktif, warnaKostum } from '@/lib/apa-itu-adiwiyata/content/toko'
import { gayaGambarPenampilan, normalisasiPenampilan } from '@/lib/apa-itu-adiwiyata/content/penampilan'
import { gambarBayangan, gambarPemain, rr, type PemainState } from '@/lib/apa-itu-adiwiyata/gambar-pemain'
import { PotretDialog } from './pixel-avatar'
import { EMOTE, type EmoteId } from '@/lib/apa-itu-adiwiyata/karakter-hidup'
import { asetPixel, gambarKilauLingkunganPixel, gambarLapisanItemPixel, gambarNpcPixelEkspresif, gambarPemainPixelEkspresif, gambarPropPixel, gambarSpritePixel, isiTilePixel, muatAsetPixel, pixelAktif, TILE } from '@/lib/apa-itu-adiwiyata/pixel'
import { buatKamera, offsetPusat, perbaruiKamera, resetKamera, skalaTutup } from '@/lib/apa-itu-adiwiyata/kamera'
import {
  buatAwan,
  buatPartikel,
  feedback,
  gambarAwan,
  gambarLangitPagi,
  gambarPartikel,
  perbaruiAwan,
  perbaruiPartikel,
  resetPartikel,
  spawnDaun,
} from '@/lib/apa-itu-adiwiyata/partikel'
import { type NpcDunia } from '@/lib/apa-itu-adiwiyata/dunia'
import { PETA, cariTitik, itemSampahHarian, type PetaDunia, type PetaId, type PortalPeta } from '@/lib/apa-itu-adiwiyata/content/peta'
import { tanggalHariIni } from '@/lib/apa-itu-adiwiyata/arkade'
import {
  beriMakanMaggot,
  NAMA_TANAMAN,
  panenKasgot,
  panenTanaman,
  siramTanaman,
  type Maggot,
  type PetakKebun,
} from '@/lib/apa-itu-adiwiyata/dunia-hidup'
import { hasProgress } from '@/lib/apa-itu-adiwiyata/storage'
import type { ChapterId, TongSampah, TugasKaderId } from '@/lib/apa-itu-adiwiyata/types'
import { PilihanCerita } from './pilihan-cerita'
import { npcPunyaPilihan, pecahBarisDialog, PilihanDialogNpc } from './pilihan-dialog-npc'
import { PILIHAN_DIALOG_NPC } from '@/lib/apa-itu-adiwiyata/content/dialog-pilihan-npc'
import { hentikanSuaraDialog, useSuaraDialog } from './suara-dialog'
import {
  INFO_ASPEK,
  KEJADIAN_DADAKAN,
  keadaanMagi,
  petunjukKejadian,
  selesaiKejadian,
  kondisiAspek,
  titikBaruDiPeta,
  type KejadianDadakan,
  type TingkatMagi,
  type TitikBaru,
} from '@/lib/apa-itu-adiwiyata/misi-baru/titik-baru'
import { benar, duckMusik, getar, hentikanAmbience, klik, koin, langkah, maggot as sfxMaggot, mulaiAmbience, panen, pindah, playMumble, salah, siram, unduckMusik } from './suara'
import { insetAman } from '@/lib/apa-itu-adiwiyata/safe-area'
import { identitasTokoh, NAVY_PIL, WARNA_MAGI } from '@/lib/apa-itu-adiwiyata/content/identitas-tokoh'
import { fontLabelCanvas } from '@/lib/apa-itu-adiwiyata/font-canvas'
import { KUCING_SEKOLAH, sebabNpc, TUTUP_BOTOL } from '@/lib/apa-itu-adiwiyata/referensi-unbound'

const KECEPATAN = 205 // unit dunia per detik (audit rasa main 4: naik dari 160)
const JARAK_BICARA = 56

/** Interaksi dunia bebas (duduk, baca papan, minum, siram, lihat):
 * murni kosmetik, tidak mengubah misi/ekonomi/simpanan. Posisi
 * mengikuti prop yang digambar gambarDetailIndonesia per peta. */
interface InteraksiDunia {
  id: string
  peta: string
  x: number
  y: number
  label: string
  aksi: 'duduk' | 'baca' | 'minum' | 'siram' | 'lihat' | 'makan'
  toast: string
}
const INTERAKSI_DUNIA: InteraksiDunia[] = [
  { id: 'bangku-gerbang', peta: 'gerbang', x: 590, y: 300, label: 'Duduk di bangku', aksi: 'duduk', toast: 'Duduk sebentar, lihat gerbang sekolah.' },
  { id: 'papan-piket', peta: 'gerbang', x: 642, y: 406, label: 'Baca papan piket', aksi: 'baca', toast: 'Jadwal piket: sapu dan siram tanaman.' },
  { id: 'papan-sman55', peta: 'gerbang', x: 104, y: 452, label: 'Baca papan sekolah', aksi: 'baca', toast: 'Sekolah Hijau Nusantara, sekolah Adiwiyata.' },
  { id: 'pot-gerbang', peta: 'gerbang', x: 250, y: 162, label: 'Siram pot bunga', aksi: 'siram', toast: 'Pot bunga disiram, segar lagi.' },
  { id: 'sepeda-gerbang', peta: 'gerbang', x: 96, y: 162, label: 'Lihat sepeda', aksi: 'lihat', toast: 'Sepeda parkir rapi di dekat gerbang.' },
  { id: 'bangku-kantin-1', peta: 'kantin', x: 180, y: 370, label: 'Duduk makan', aksi: 'makan', toast: 'Duduk makan di bangku kantin.' },
  { id: 'bangku-kantin-2', peta: 'kantin', x: 360, y: 370, label: 'Duduk makan', aksi: 'makan', toast: 'Duduk makan di bangku kantin.' },
  { id: 'bangku-kantin-3', peta: 'kantin', x: 540, y: 370, label: 'Duduk makan', aksi: 'makan', toast: 'Duduk makan di bangku kantin.' },
  { id: 'kursi-kantin', peta: 'kantin', x: 109, y: 366, label: 'Duduk di kursi', aksi: 'duduk', toast: 'Duduk di kursi plastik warung.' },
  { id: 'menu-kantin', peta: 'kantin', x: 104, y: 330, label: 'Baca menu', aksi: 'baca', toast: 'Menu hari ini: nasi, es teh, buah.' },
  { id: 'dispenser-kantin', peta: 'kantin', x: 569, y: 240, label: 'Minum air', aksi: 'minum', toast: 'Minum air putih, isi ulang tumbler.' },
  { id: 'pot-kantin', peta: 'kantin', x: 96, y: 312, label: 'Siram pot', aksi: 'siram', toast: 'Tanaman kantin disiram.' },
  { id: 'bangku-kebun', peta: 'kebun', x: 360, y: 418, label: 'Duduk di bangku', aksi: 'duduk', toast: 'Duduk lihat kebun sekolah.' },
  { id: 'papan-kebun', peta: 'kebun', x: 110, y: 314, label: 'Baca papan kebun', aksi: 'baca', toast: 'Jadwal kebun: siram dan pupuk.' },
  { id: 'pot-kebun', peta: 'kebun', x: 90, y: 404, label: 'Siram pot', aksi: 'siram', toast: 'Pot kebun disiram.' },
  { id: 'ember-kebun', peta: 'kebun', x: 250, y: 342, label: 'Ambil air siram', aksi: 'siram', toast: 'Ember diisi, siap menyiram bedeng.' },
  { id: 'bangku-taman', peta: 'taman', x: 150, y: 314, label: 'Duduk di bangku kolam', aksi: 'duduk', toast: 'Duduk di bangku, lihat kolam teratai.' },
  { id: 'papan-taman', peta: 'taman', x: 620, y: 314, label: 'Baca papan taman', aksi: 'baca', toast: 'Jaga air, jaga taman tetap hijau.' },
  { id: 'keran-taman', peta: 'taman', x: 340, y: 412, label: 'Cuci tangan', aksi: 'minum', toast: 'Cuci tangan di keran taman.' },
  { id: 'pot-taman', peta: 'taman', x: 96, y: 162, label: 'Siram pot', aksi: 'siram', toast: 'Pot taman disiram.' },
  { id: 'sepeda-taman', peta: 'taman', x: 646, y: 162, label: 'Lihat sepeda', aksi: 'lihat', toast: 'Sepeda bersandar di tepi taman.' },
  { id: 'bangku-maggot', peta: 'maggot', x: 360, y: 418, label: 'Duduk di bangku', aksi: 'duduk', toast: 'Duduk sebentar di dekat kompos.' },
  { id: 'papan-kompos', peta: 'maggot', x: 120, y: 394, label: 'Baca papan kompos', aksi: 'baca', toast: 'Sisa daun dan makanan jadi kompos.' },
  { id: 'papan-jadwal', peta: 'maggot', x: 560, y: 134, label: 'Baca jadwal', aksi: 'baca', toast: 'Jadwal pakan dan panen maggot.' },
  { id: 'pot-maggot', peta: 'maggot', x: 640, y: 404, label: 'Siram pot', aksi: 'siram', toast: 'Pot dekat kompos disiram.' },
]
const RADIUS_PEMAIN = 14
const JARI_JOYSTICK = 52
/** Deadzone joystick: geseran jempol di bawah 12% jari-jari diabaikan
 * supaya tokoh tidak merayap sendiri (audit rasa main 2). */
const DEADZONE_JOYSTICK = 0.12
/** Percepatan gerak: kecepatan penuh tercapai dalam ~0,12 detik, dan
 * berhenti meluncur halus dalam ~0,08 detik — bukan saklar (temuan 2). */
const WAKTU_NAIK = 0.12
const WAKTU_TURUN = 0.08

/** Target click-to-move (mouse): titik dunia + NPC yang dituju (bila ada). */
interface TujuanJalan {
  x: number
  y: number
  npcId?: string
  /** Titik-titik jalan hasil pencarian jalan (cariJalur) mengelilingi
   * dinding; tokoh mengikuti titik ini satu per satu (temuan 3). */
  jalur: { x: number; y: number }[]
  /** Indeks titik jalan yang sedang dituju di `jalur`. */
  idxJalur: number
  /** true bila jalur sudah pernah dicari ulang sesudah macet sekali. */
  cobaUlang: boolean
  /** Detik pemain diam padahal sedang berjalan ke target (macet di dinding). */
  macet: number
  terakhirX: number
  terakhirY: number
}

interface NpcJalan extends NpcDunia {
  homeX: number
  homeY: number
  sudut: number
  timer: number
  fase: number
}

// ---------------------------------------------------------- util & gambar ----

function mulberry32(benih: number): () => number {
  let a = benih
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function tabrakan(peta: PetaDunia, x: number, y: number, r: number): boolean {
  if (x < r || y < r || x > peta.lebar - r || y > peta.tinggi - r) return true
  for (const d of peta.dinding) {
    if (x + r > d.x && x - r < d.x + d.w && y + r > d.y && y - r < d.y + d.h) return true
  }
  return false
}

/** true bila segmen lurus (x1,y1)-(x2,y2) bebas dinding untuk radius
 * pemain (disampel tiap 6 unit) — dipakai meluruskan jalur A*. */
function garisBebas(peta: PetaDunia, x1: number, y1: number, x2: number, y2: number): boolean {
  const jarak = Math.hypot(x2 - x1, y2 - y1)
  const sampel = Math.max(1, Math.ceil(jarak / 6))
  for (let i = 0; i <= sampel; i++) {
    const k = i / sampel
    if (tabrakan(peta, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, RADIUS_PEMAIN)) return false
  }
  return true
}

const SEL_JALUR = 16 // ukuran sel grid pencarian jalan (unit dunia)

/** Cari jalan ketuk-tujuan mengelilingi dinding (audit rasa main 3):
 * A* kecil di grid SEL_JALUR memakai data dinding yang sama dengan
 * tabrakan(), 8 arah tanpa memotong sudut dinding, lalu diluruskan
 * (shortcut garis pandang) supaya tokoh tidak berjalan zig-zag per sel.
 * Mengembalikan titik-titik jalan (tanpa titik awal; titik akhir =
 * tujuan persis bila terjangkau lurus dari titik jalan terakhir), atau
 * null bila tujuan benar-benar tidak terjangkau. Tujuan yang menempel
 * di dalam dinding (mis. ketuk gedung) diarahkan ke sel bebas terdekat
 * bila dekat (<= 56 unit); lebih jauh dari itu dianggap terhalang. */
function cariJalur(
  peta: PetaDunia,
  sx: number,
  sy: number,
  tx: number,
  ty: number,
): { x: number; y: number }[] | null {
  const tujuanX = Math.max(RADIUS_PEMAIN, Math.min(peta.lebar - RADIUS_PEMAIN, tx))
  const tujuanY = Math.max(RADIUS_PEMAIN, Math.min(peta.tinggi - RADIUS_PEMAIN, ty))
  if (garisBebas(peta, sx, sy, tujuanX, tujuanY)) return [{ x: tujuanX, y: tujuanY }]
  const kolom = Math.ceil(peta.lebar / SEL_JALUR)
  const baris = Math.ceil(peta.tinggi / SEL_JALUR)
  const pusatX = (c: number) => Math.min(peta.lebar - SEL_JALUR / 2, c * SEL_JALUR + SEL_JALUR / 2)
  const pusatY = (r: number) => Math.min(peta.tinggi - SEL_JALUR / 2, r * SEL_JALUR + SEL_JALUR / 2)
  const bebas: boolean[] = new Array(kolom * baris)
  for (let r = 0; r < baris; r++) {
    for (let c = 0; c < kolom; c++) {
      bebas[r * kolom + c] = !tabrakan(peta, pusatX(c), pusatY(r), RADIUS_PEMAIN)
    }
  }
  const selTerdekat = (x: number, y: number): number => {
    let terbaik = -1
    let jarakTerbaik = Infinity
    for (let r = 0; r < baris; r++) {
      for (let c = 0; c < kolom; c++) {
        if (!bebas[r * kolom + c]) continue
        const d = Math.hypot(pusatX(c) - x, pusatY(r) - y)
        if (d < jarakTerbaik) {
          jarakTerbaik = d
          terbaik = r * kolom + c
        }
      }
    }
    return terbaik
  }
  const awal = selTerdekat(sx, sy)
  const akhir = selTerdekat(tujuanX, tujuanY)
  if (awal < 0 || akhir < 0) return null
  if (tabrakan(peta, tujuanX, tujuanY, RADIUS_PEMAIN)) {
    const cAkhir = akhir % kolom
    const rAkhir = Math.floor(akhir / kolom)
    if (Math.hypot(pusatX(cAkhir) - tujuanX, pusatY(rAkhir) - tujuanY) > 56) return null
  }
  // A* dengan heap biner sederhana (grid maks 45x30 sel, sangat ringan).
  const gSkor = new Float64Array(kolom * baris).fill(Infinity)
  const fSkor = new Float64Array(kolom * baris).fill(Infinity)
  const dari = new Int32Array(kolom * baris).fill(-1)
  const tutup = new Uint8Array(kolom * baris)
  const heur = (i: number) =>
    Math.hypot(
      pusatX(i % kolom) - pusatX(akhir % kolom),
      pusatY(Math.floor(i / kolom)) - pusatY(Math.floor(akhir / kolom)),
    )
  const heap: number[] = []
  const tukar = (a: number, b: number) => {
    const tmp = heap[a]
    heap[a] = heap[b]
    heap[b] = tmp
  }
  const dorong = (i: number) => {
    heap.push(i)
    let a = heap.length - 1
    while (a > 0) {
      const induk = (a - 1) >> 1
      if (fSkor[heap[induk]] <= fSkor[heap[a]]) break
      tukar(induk, a)
      a = induk
    }
  }
  const ambil = (): number => {
    const atas = heap[0]
    const terakhir = heap.pop() as number
    if (heap.length > 0) {
      heap[0] = terakhir
      let a = 0
      for (;;) {
        const l = a * 2 + 1
        const r = l + 1
        let terkecil = a
        if (l < heap.length && fSkor[heap[l]] < fSkor[heap[terkecil]]) terkecil = l
        if (r < heap.length && fSkor[heap[r]] < fSkor[heap[terkecil]]) terkecil = r
        if (terkecil === a) break
        tukar(terkecil, a)
        a = terkecil
      }
    }
    return atas
  }
  gSkor[awal] = 0
  fSkor[awal] = heur(awal)
  dorong(awal)
  let ketemu = false
  while (heap.length > 0) {
    const kini = ambil()
    if (tutup[kini]) continue
    tutup[kini] = 1
    if (kini === akhir) {
      ketemu = true
      break
    }
    const cx = kini % kolom
    const cy = Math.floor(kini / kolom)
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue
        const nx = cx + dx
        const ny = cy + dy
        if (nx < 0 || ny < 0 || nx >= kolom || ny >= baris) continue
        const ni = ny * kolom + nx
        if (!bebas[ni] || tutup[ni]) continue
        // Diagonal tidak boleh memotong sudut dinding.
        if (dx !== 0 && dy !== 0 && (!bebas[cy * kolom + nx] || !bebas[ny * kolom + cx])) continue
        const biaya = gSkor[kini] + Math.hypot(dx, dy) * SEL_JALUR
        if (biaya < gSkor[ni]) {
          gSkor[ni] = biaya
          dari[ni] = kini
          fSkor[ni] = biaya + heur(ni)
          dorong(ni)
        }
      }
    }
  }
  if (!ketemu) return null
  const selJalur: number[] = []
  for (let i = akhir; i >= 0; i = dari[i]) {
    selJalur.push(i)
    if (i === awal) break
  }
  selJalur.reverse()
  const titik = selJalur.map((i) => ({
    x: pusatX(i % kolom),
    y: pusatY(Math.floor(i / kolom)),
  }))
  // Titik akhir persis bila terlihat lurus dari titik jalan terakhir.
  const titikTerakhir = titik[titik.length - 1]
  if (garisBebas(peta, titikTerakhir.x, titikTerakhir.y, tujuanX, tujuanY)) {
    titik.push({ x: tujuanX, y: tujuanY })
  }
  // Luruskan: dari posisi pemain, lompat ke titik terjauh yang terlihat
  // lurus, supaya geraknya mulus mengikuti koridor, bukan tangga grid.
  const lurus: { x: number; y: number }[] = []
  let dariX = sx
  let dariY = sy
  let idx = 0
  while (idx < titik.length) {
    let terjauh = idx
    for (let j = titik.length - 1; j > idx; j--) {
      if (garisBebas(peta, dariX, dariY, titik[j].x, titik[j].y)) {
        terjauh = j
        break
      }
    }
    lurus.push(titik[terjauh])
    dariX = titik[terjauh].x
    dariY = titik[terjauh].y
    idx = terjauh + 1
  }
  return lurus
}

function posisiPohon(peta: PetaDunia, benih: number): { x: number; y: number; r: number }[] {
  const acak = mulberry32(benih)
  const pohon: { x: number; y: number; r: number }[] = []
  const kandidat: { x: number; y: number }[] = []
  for (let x = 50; x < peta.lebar - 40; x += 120) {
    kandidat.push({ x: x + acak() * 50, y: 34 + acak() * 16 })
    kandidat.push({ x: x + acak() * 50, y: peta.tinggi - 34 - acak() * 16 })
  }
  for (let y = 120; y < peta.tinggi - 100; y += 170) {
    kandidat.push({ x: 34 + acak() * 16, y })
    kandidat.push({ x: peta.lebar - 34 - acak() * 16, y })
  }
  for (const k of kandidat) {
    const diZona = peta.zona.some(
      (z) => k.x > z.x - 26 && k.x < z.x + z.w + 26 && k.y > z.y - 26 && k.y < z.y + z.h + 26,
    )
    const diDinding = peta.dinding.some(
      (d) => k.x > d.x - 26 && k.x < d.x + d.w + 26 && k.y > d.y - 26 && k.y < d.y + d.h + 26,
    )
    const dekatSpawn = Math.hypot(k.x - peta.spawn.x, k.y - peta.spawn.y) < 110
    if (!diZona && !diDinding && !dekatSpawn) pohon.push({ ...k, r: 16 + acak() * 8 })
  }
  return pohon
}

/** true bila lebar pandang canvas < 480px (HP sempit) — dipakai untuk
 * mengecilkan / menyembunyikan label canvas supaya tidak bertumpuk. */
function pandangSempit(viewW: number): boolean {
  const w = viewW > 0 ? viewW : typeof window !== 'undefined' ? window.innerWidth : 1024
  return w < 480
}

/** Bangunan/permukaan beridentitas per area (aset digambar sendiri):
 * warung kantin berkanopi, meja makan, bedeng kebun, kolam teratai,
 * rumah maggot, bak kompos, pagar gerbang, pohon sudut, pagar tanaman
 * tepi. Mengembalikan true bila rect ini sudah digambar di sini;
 * rect lain jatuh ke gambar dinding generik. Rect tabrakan tidak berubah. */
function gambarBangunanArea(
  g: CanvasRenderingContext2D,
  peta: PetaDunia,
  d: { x: number; y: number; w: number; h: number },
): boolean {
  const px = (x: number, y: number, w: number, h: number, warna: string) => {
    g.fillStyle = warna
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  const bayang = (x: number, y: number, w: number, h: number) => {
    g.fillStyle = 'rgba(59,42,74,0.20)'
    g.beginPath()
    g.ellipse(x + w / 2 + 14, y + h + 6, w / 2, Math.max(6, h * 0.14), -0.05, 0, Math.PI * 2)
    g.fill()
  }
  // Pagar tanaman tepi peta: bingkai hijau hidup, bukan garis cokelat.
  const tepi = (d.w === peta.lebar && d.h <= 12) || (d.h === peta.tinggi && d.w <= 12)
  if (tepi && peta.luarRuang) {
    px(d.x, d.y, d.w, d.h, '#2e6b3e')
    const acak = mulberry32(d.x * 31 + d.y * 17 + peta.lebar)
    const langkah = 14
    for (let t = 6; t < (d.w > d.h ? d.w : d.h); t += langkah) {
      const lx = d.w > d.h ? d.x + t : d.x + 6
      const ly = d.w > d.h ? d.y + 6 : d.y + t
      g.fillStyle = acak() > 0.5 ? '#3f8a52' : '#57a863'
      g.beginPath(); g.arc(lx, ly, 5 + acak() * 3, 0, Math.PI * 2); g.fill()
      if (acak() > 0.82) { g.fillStyle = '#e76f9a'; g.beginPath(); g.arc(lx + 2, ly - 2, 2, 0, Math.PI * 2); g.fill() }
    }
    return true
  }
  // Pohon sudut (rect tabrakan 24x24): tajuk sungguhan.
  if (d.w === 24 && d.h === 24) {
    if (!(pixelAktif() && gambarPropPixel(g, 'pohonKecil', d.x + 12, d.y + 26, 0.62))) {
      gambarPohon(g, d.x + 12, d.y + 4, 21)
    }
    return true
  }
  if (peta.id === 'gerbang' && d.y === 360 && d.h === 16) {
    // Pagar besi gerbang sekolah + pilar bata di ujung.
    bayang(d.x, d.y, d.w, d.h)
    px(d.x, d.y + 6, d.w, 3, '#37474f')
    px(d.x, d.y + 12, d.w, 3, '#37474f')
    for (let bx = d.x + 6; bx < d.x + d.w - 4; bx += 10) px(bx, d.y - 4, 3, 22, '#455a64')
    for (const ujungX of [d.x - 2, d.x + d.w - 12]) {
      px(ujungX, d.y - 12, 14, 30, '#b06a4a')
      px(ujungX - 2, d.y - 16, 18, 6, '#8a4f36')
      px(ujungX + 2, d.y - 4, 10, 3, 'rgba(255,255,255,0.35)')
      px(ujungX + 2, d.y + 4, 10, 3, 'rgba(0,0,0,0.18)')
    }
    return true
  }
  if (peta.id === 'kantin' && d.x === 120 && d.y === 90) {
    // Warung kantin: dinding krem, atap genting, kanopi belang, jendela
    // saji gelap hangat dengan toples, papan nama, lampu gantung.
    bayang(d.x, d.y, d.w, d.h)
    px(d.x, d.y + 18, d.w, d.h - 18, '#f3e5c3')
    px(d.x, d.y + d.h - 14, d.w, 14, '#2e7d4f')
    px(d.x - 6, d.y, d.w + 12, 20, '#a85b3a')
    for (let tx = d.x - 2; tx < d.x + d.w + 4; tx += 14) px(tx, d.y + 2, 3, 16, 'rgba(0,0,0,0.16)')
    px(d.x - 6, d.y + 18, d.w + 12, 4, '#7a3f28')
    // Kanopi belang hijau-krem di atas jendela saji.
    for (let i = 0; i < 10; i += 1) px(d.x + 12 + i * 14, d.y + 26, 14, 12, i % 2 ? '#fdf6e3' : '#2e7d4f')
    px(d.x + 12, d.y + 38, 140, 34, '#4a3428')
    px(d.x + 16, d.y + 42, 132, 26, '#6b4a33')
    for (let i = 0; i < 4; i += 1) {
      px(d.x + 24 + i * 34, d.y + 46, 20, 20, 'rgba(191,227,242,0.9)')
      px(d.x + 24 + i * 34, d.y + 42, 20, 5, '#a13b3b')
      px(d.x + 29 + i * 34, d.y + 54, 10, 8, '#e8c98a')
    }
    px(d.x + 8, d.y + 72, 144, 6, '#8a5a3b')
    g.fillStyle = '#ffffff'; g.font = fontLabelCanvas(11); g.textAlign = 'center'; g.textBaseline = 'middle'
    px(d.x + d.w / 2 - 34, d.y + 22, 68, 0, '#000000')
    g.fillStyle = '#ffffff'
    g.fillText('KANTIN SEHAT', d.x + d.w / 2, d.y + d.h - 7)
    for (const lx of [d.x + 26, d.x + d.w - 26]) {
      px(lx, d.y + 20, 2, 10, '#37474f')
      g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(lx + 1, d.y + 34, 5, 0, Math.PI * 2); g.fill()
      g.fillStyle = 'rgba(255,217,138,0.30)'; g.beginPath(); g.arc(lx + 1, d.y + 34, 11, 0, Math.PI * 2); g.fill()
    }
    return true
  }
  if (peta.id === 'kantin' && d.w === 120 && d.h === 40) {
    // Meja makan panjang tampak atas: taplak, piring, gelas, bangku.
    bayang(d.x, d.y, d.w, d.h)
    px(d.x, d.y - 8, d.w, 7, '#8a5a3b'); px(d.x, d.y + d.h + 1, d.w, 7, '#8a5a3b')
    px(d.x, d.y, d.w, d.h, '#fdf6e3')
    px(d.x, d.y, d.w, 6, '#2e7d4f'); px(d.x, d.y + d.h - 6, d.w, 6, '#2e7d4f')
    for (let i = 0; i < 4; i += 1) {
      const cx = d.x + 18 + i * 30
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, d.y + 20, 9, 0, Math.PI * 2); g.fill()
      g.strokeStyle = '#b8a888'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, d.y + 20, 9, 0, Math.PI * 2); g.stroke()
      g.fillStyle = i % 2 ? '#e8a34b' : '#7fb95c'; g.beginPath(); g.arc(cx, d.y + 20, 5, 0, Math.PI * 2); g.fill()
      px(cx + 11, d.y + 12, 6, 9, 'rgba(126,200,232,0.85)')
    }
    return true
  }
  if (peta.id === 'kebun' && d.w === 120 && d.h === 40) {
    // Bedeng tanah: alur tanah cokelat, baris bibit hijau, ajir bambu.
    bayang(d.x, d.y, d.w, d.h)
    px(d.x, d.y, d.w, d.h, '#6b4a33')
    for (let r = 0; r < 3; r += 1) {
      px(d.x + 4, d.y + 5 + r * 12, d.w - 8, 7, '#7d5a3e')
      for (let i = 0; i < 8; i += 1) {
        const sx = d.x + 12 + i * 14
        const sy = d.y + 8 + r * 12
        px(sx, sy - 4, 3, 6, '#4d8a4f')
        px(sx - 4, sy - 7, 5, 4, '#6fbf5e'); px(sx + 2, sy - 8, 5, 4, '#57a863')
      }
    }
    for (const ax of [d.x + 16, d.x + 58, d.x + 100]) px(ax, d.y - 12, 3, 20, '#c9a86a')
    g.strokeStyle = 'rgba(201,168,106,0.8)'; g.lineWidth = 1.6
    g.beginPath(); g.moveTo(d.x + 16, d.y - 8); g.lineTo(d.x + 102, d.y - 8); g.stroke()
    return true
  }
  if (peta.id === 'maggot' && d.x === 140 && d.y === 90) {
    // Rumah maggot: gudang seng miring, pintu, jendela kawat, papan.
    bayang(d.x, d.y, d.w, d.h)
    px(d.x, d.y + 16, d.w, d.h - 16, '#d9c9a3')
    px(d.x - 6, d.y, d.w + 12, 18, '#7d8a94')
    for (let tx = d.x - 2; tx < d.x + d.w + 4; tx += 12) px(tx, d.y + 1, 3, 16, 'rgba(0,0,0,0.18)')
    px(d.x + 14, d.y + 30, 34, 42, '#5d4037')
    px(d.x + 18, d.y + 34, 26, 16, 'rgba(191,227,242,0.75)')
    px(d.x + 66, d.y + 30, 40, 30, '#8a9aa5')
    for (let i = 0; i < 4; i += 1) px(d.x + 70 + i * 9, d.y + 32, 2, 26, 'rgba(38,50,56,0.5)')
    g.fillStyle = '#0A3323'; g.font = fontLabelCanvas(10); g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText('POS MAGGOT', d.x + d.w / 2, d.y + d.h - 7)
    return true
  }
  if (peta.id === 'maggot' && d.x === 120 && d.y === 330) {
    // Bak kompos tiga petak: tanah gelap, daun kering, cacing tanah kecil.
    bayang(d.x, d.y, d.w, d.h)
    px(d.x, d.y, d.w, d.h, '#8a5a3b')
    for (let i = 0; i < 3; i += 1) {
      px(d.x + 5 + i * 32, d.y + 5, 27, d.h - 10, i === 1 ? '#4e342e' : '#5d4037')
      const acak = mulberry32(900 + i * 13)
      for (let j = 0; j < 9; j += 1) {
        g.fillStyle = j % 2 ? '#c98a2e' : '#7fb95c'
        g.beginPath()
        g.ellipse(d.x + 10 + i * 32 + acak() * 18, d.y + 10 + acak() * (d.h - 20), 4, 2, acak() * 3, 0, Math.PI * 2)
        g.fill()
      }
    }
    return true
  }
  if (peta.id === 'taman' && d.x === 90 && d.y === 70) {
    // Kolam teratai: air gradasi, batu tepi, daun teratai, bunga, pantulan.
    bayang(d.x, d.y, d.w, d.h)
    const grad = g.createLinearGradient(d.x, d.y, d.x + d.w, d.y + d.h)
    grad.addColorStop(0, '#5aa7c4'); grad.addColorStop(0.55, '#3b7ea1'); grad.addColorStop(1, '#2e6b8c')
    g.fillStyle = grad
    rr(g, d.x, d.y, d.w, d.h, 18); g.fill()
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2
    rr(g, d.x + 3, d.y + 3, d.w - 6, d.h - 6, 15); g.stroke()
    const acak = mulberry32(4242)
    for (let i = 0; i < 14; i += 1) {
      const sudut = (i / 14) * Math.PI * 2
      const bx = d.x + d.w / 2 + Math.cos(sudut) * (d.w / 2 - 2)
      const by = d.y + d.h / 2 + Math.sin(sudut) * (d.h / 2 - 2)
      g.fillStyle = i % 2 ? '#b8b0a0' : '#9a927f'
      g.beginPath(); g.ellipse(bx, by, 8 + acak() * 4, 5 + acak() * 2, sudut, 0, Math.PI * 2); g.fill()
    }
    const teratai: [number, number, number][] = [[0.28, 0.36, 13], [0.62, 0.58, 16], [0.8, 0.3, 10], [0.42, 0.74, 11]]
    for (const [fx, fy, r] of teratai) {
      const cx = d.x + d.w * fx
      const cy = d.y + d.h * fy
      g.fillStyle = '#2e7d4f'
      g.beginPath(); g.arc(cx, cy, r, 0.35, Math.PI * 2 - 0.35); g.lineTo(cx, cy); g.closePath(); g.fill()
      g.fillStyle = 'rgba(255,255,255,0.22)'
      g.beginPath(); g.arc(cx - r * 0.3, cy - r * 0.3, r * 0.45, 0, Math.PI * 2); g.fill()
    }
    for (const [fx, fy] of [[0.62, 0.5], [0.3, 0.62]] as const) {
      const cx = d.x + d.w * fx
      const cy = d.y + d.h * fy
      for (let i = 0; i < 5; i += 1) {
        const sudut = (i / 5) * Math.PI * 2 - Math.PI / 2
        g.fillStyle = '#f2a7c3'
        g.beginPath(); g.ellipse(cx + Math.cos(sudut) * 4, cy + Math.sin(sudut) * 4, 4.4, 3, sudut, 0, Math.PI * 2); g.fill()
      }
      g.fillStyle = '#f2b705'; g.beginPath(); g.arc(cx, cy, 3, 0, Math.PI * 2); g.fill()
    }
    g.strokeStyle = 'rgba(255,233,168,0.55)'; g.lineWidth = 3; g.lineCap = 'round'
    g.beginPath(); g.moveTo(d.x + 16, d.y + 14); g.lineTo(d.x + 44, d.y + 10); g.stroke()
    g.beginPath(); g.moveTo(d.x + 58, d.y + d.h - 12); g.lineTo(d.x + 84, d.y + d.h - 16); g.stroke()
    return true
  }
  if (peta.id === 'taman' && d.x === 360 && d.y === 60) {
    // Lahan panel surya: kerikil + rangka dudukan; panel biru menyusul
    // digambar gambarPanelSurya bila sudah dibeli.
    bayang(d.x, d.y, d.w, d.h)
    px(d.x, d.y, d.w, d.h, '#cbb98a')
    const acak = mulberry32(777)
    g.fillStyle = 'rgba(141,110,99,0.55)'
    for (let i = 0; i < 40; i += 1) {
      g.beginPath(); g.ellipse(d.x + 6 + acak() * (d.w - 12), d.y + 6 + acak() * (d.h - 12), 2.6, 1.8, 0, 0, Math.PI * 2); g.fill()
    }
    for (let i = 0; i < 4; i += 1) {
      const rx = d.x + 12 + i * 44
      px(rx, d.y + 12, 36, 30, 'rgba(69,90,100,0.28)')
      g.strokeStyle = '#455a64'; g.lineWidth = 2.5; g.strokeRect(rx, d.y + 12, 36, 30)
      px(rx + 15, d.y + 42, 6, 12, '#37474f')
    }
    return true
  }
  return false
}

/** Lapisan statis satu peta (P2) — digambar SEKALI ke offscreen canvas
 * saat peta dibuka, lalu tiap frame tinggal `drawImage` (lihat draw()).
 *
 * STATIS (masuk prerender): rumput, jalan, zona, dinding/bangunan, portal,
 * pohon hias (+ bayangannya), Panel Surya bila sudah dibeli
 * (`panelSurya` — panel biru di atap zona Panel Surya, Taman), dan pohon
 * hasil tanam (`pohonDitanam` — C-41, hanya di Taman, maks 8 posisi).
 * DINAMIS (tetap digambar tiap frame, TIDAK masuk prerender): pemain, NPC,
 * sampah liar (+ kilau berdenyut), petak kebun + kotak maggot (tahap/lapar
 * berubah), Tempat Pilah / Bank Sampah / Booth Eco-Shop (sorot emas saat
 * pemain dekat), overlay zona "Terkunci" (ikut status buka bab), tint waktu
 * (ikut jam nyata), awan + daun (bergerak), langit pagi, partikel + angka
 * melayang.
 *
 * `sempit` = lebar pandang < 480px: label zona dekoratif (tanpa misi)
 * disembunyikan supaya peta terasa lega, label lain diperkecil.
 * Prerender dibangun ulang bila isi statis berubah: pindah peta, Panel
 * Surya baru dibeli (dirty-flag di update(), via panelStatisRef), pohon
 * baru ditanam (dirty-flag yang sama, via pohonStatisRef), atau
 * lebar pandang melewati ambang 480px (di atur()). */
function bangunStatis(peta: PetaDunia, sempit = false, panelSurya = false, pohonDitanam = 0, pixel = false, babSelesai = 0): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = peta.lebar
  c.height = peta.tinggi
  const g = c.getContext('2d')
  if (!g) return c

  // Tanah per area (rasa digambar tangan, aset sendiri): tiap peta punya
  // warna dasar, bercak organik, dan cahaya belang (dapple) sendiri,
  // bukan tile seragam yang sama di semua tempat. Semua di prerender,
  // tanpa biaya per frame dan tanpa mengubah tabrakan/mekanik.
  const TANAH: Record<string, string> = {
    gerbang: '#8fc96b', kantin: '#e9d9b4', kebun: '#84ba60', maggot: '#90b768', taman: '#7dbd6a',
  }
  g.fillStyle = TANAH[peta.id] ?? '#93cc6f'
  g.fillRect(0, 0, peta.lebar, peta.tinggi)
  const dalamRuang = !peta.luarRuang
  const pixelSiap = !dalamRuang && pixel && isiTilePixel(g, 0, 0, peta.lebar, peta.tinggi, TILE.rumput, 0, 48)
  const benihTanah = 20261220 + [...peta.id].reduce((a, ch) => a + ch.charCodeAt(0) * 7, 0)
  const acakTanah = mulberry32(benihTanah)
  // Bercak warna besar lembut: tanah tidak rata satu warna.
  const warnaBercak = dalamRuang
    ? ['rgba(196,154,92,0.10)', 'rgba(255,246,220,0.12)', 'rgba(168,120,72,0.08)']
    : ['rgba(46,125,50,0.10)', 'rgba(255,224,130,0.10)', 'rgba(90,160,70,0.12)', 'rgba(59,42,74,0.06)']
  for (let i = 0; i < 30; i += 1) {
    g.fillStyle = warnaBercak[i % warnaBercak.length]
    g.beginPath()
    g.ellipse(acakTanah() * peta.lebar, acakTanah() * peta.tinggi, 34 + acakTanah() * 74, 16 + acakTanah() * 34, acakTanah() * 0.9 - 0.45, 0, Math.PI * 2)
    g.fill()
  }
  if (dalamRuang) {
    // Lantai kantin: ubin krem hangat + garis nat, bukan rumput.
    const ubin = 40
    for (let y = 0; y < peta.tinggi; y += ubin) {
      for (let x = 0; x < peta.lebar; x += ubin) {
        if (((x / ubin) + (y / ubin)) % 2 === 0) {
          g.fillStyle = 'rgba(255,248,225,0.20)'
          g.fillRect(x, y, ubin, ubin)
        }
      }
    }
    g.strokeStyle = 'rgba(141,110,99,0.17)'
    g.lineWidth = 1.5
    for (let x = 0; x <= peta.lebar; x += ubin) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, peta.tinggi); g.stroke() }
    for (let y = 0; y <= peta.tinggi; y += ubin) { g.beginPath(); g.moveTo(0, y); g.lineTo(peta.lebar, y); g.stroke() }
    // Karpet jalur tengah warung, merah bata pudar.
    g.fillStyle = 'rgba(161,59,59,0.10)'
    rr(g, peta.lebar / 2 - 54, 36, 108, peta.tinggi - 72, 18); g.fill()
  } else {
    // Cahaya belang sore menembus tajuk: bintik emas miring searah
    // bayangan pohon (ke kanan-bawah), bukan kilau acak.
    for (let i = 0; i < 26; i += 1) {
      const lx = acakTanah() * peta.lebar
      const ly = acakTanah() * peta.tinggi
      g.fillStyle = 'rgba(255,233,168,0.13)'
      g.beginPath()
      g.ellipse(lx, ly, 12 + acakTanah() * 22, 5 + acakTanah() * 7, -0.35, 0, Math.PI * 2)
      g.fill()
    }
    // Daun gugur berkelompok di tepi dan bawah pohon.
    const warnaDaun = ['#d98e4a', '#c46a42', '#e8b34b', '#a85b3a']
    for (let i = 0; i < 46; i += 1) {
      const tepi = acakTanah()
      const dx = tepi < 0.5 ? acakTanah() * peta.lebar : (acakTanah() < 0.5 ? 18 + acakTanah() * 70 : peta.lebar - 88 + acakTanah() * 70)
      const dy = tepi < 0.5 ? (acakTanah() < 0.5 ? 18 + acakTanah() * 60 : peta.tinggi - 78 + acakTanah() * 60) : acakTanah() * peta.tinggi
      g.fillStyle = warnaDaun[i % warnaDaun.length]
      g.save(); g.translate(dx, dy); g.rotate(acakTanah() * Math.PI)
      g.beginPath(); g.ellipse(0, 0, 4.5, 2.2, 0, 0, Math.PI * 2); g.fill(); g.restore()
    }
  }
  // Tekstur rumput (benih dari id peta supaya tiap peta stabil):
  // rumpun rumput kecil, bercak hijau gelap, dan bunga-bunga kecil.
  // Digambar sebelum jalan/zona/bangunan, jadi yang tertutup tetap rapi.
  if (!dalamRuang) {
    const acakRumput = mulberry32(20261202 + [...peta.id].reduce((a, ch) => a + ch.charCodeAt(0), 0))
    for (let i = 0; i < 150; i += 1) {
      const tx = acakRumput() * peta.lebar
      const ty = acakRumput() * peta.tinggi
      g.strokeStyle = i % 3 === 0 ? '#a8d97e' : i % 3 === 1 ? '#7fb95c' : '#5da24e'
      g.lineWidth = 1.6
      g.beginPath()
      g.moveTo(tx - 3, ty); g.lineTo(tx - 5, ty - 6)
      g.moveTo(tx, ty); g.lineTo(tx - 1, ty - 7)
      g.moveTo(tx + 3, ty); g.lineTo(tx + 5, ty - 5)
      g.stroke()
    }
    // Bunga berkelompok, bukan tersebar rata seperti pola.
    for (let kelompok = 0; kelompok < 7; kelompok += 1) {
      const kx = 40 + acakRumput() * (peta.lebar - 80)
      const ky = 40 + acakRumput() * (peta.tinggi - 80)
      for (let i = 0; i < 6; i += 1) {
        const fx = kx + (acakRumput() - 0.5) * 44
        const fy = ky + (acakRumput() - 0.5) * 30
        g.fillStyle = i % 2 === 0 ? '#ffffff' : '#ffd54a'
        for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3]] as const) {
          g.beginPath(); g.arc(fx + dx, fy + dy, 2, 0, Math.PI * 2); g.fill()
        }
        g.fillStyle = i % 2 === 0 ? '#f2b705' : '#ef6c00'
        g.beginPath(); g.arc(fx, fy, 2, 0, Math.PI * 2); g.fill()
      }
    }
  }

  if (!dalamRuang) {
    // Jalan paving utama + jalan setapak melengkung (desire path) ke
    // sudut area, supaya peta tidak terasa grid lurus semata.
    g.fillStyle = 'rgba(233,212,166,0.6)'
    g.fillRect(0, peta.tinggi / 2 - 26, peta.lebar, 52)
    g.fillRect(peta.lebar / 2 - 26, 0, 52, peta.tinggi)
    if (pixelSiap) {
      isiTilePixel(g, 0, peta.tinggi / 2 - 26, peta.lebar, 52, TILE.paving, 0, 48)
      isiTilePixel(g, peta.lebar / 2 - 26, 0, 52, peta.tinggi, TILE.paving, 0, 48)
      g.fillStyle = 'rgba(233,201,150,0.34)'
      g.fillRect(0, peta.tinggi / 2 - 26, peta.lebar, 52)
      g.fillRect(peta.lebar / 2 - 26, 0, 52, peta.tinggi)
    }
    g.strokeStyle = 'rgba(233,212,166,0.42)'
    g.lineCap = 'round'
    const setapak: [number, number, number, number, number, number][] = [
      [peta.lebar / 2, peta.tinggi / 2, peta.lebar * 0.28, peta.tinggi * 0.34, 70, 80],
      [peta.lebar / 2, peta.tinggi / 2, peta.lebar * 0.72, peta.tinggi * 0.66, peta.lebar - 70, peta.tinggi - 80],
      [peta.lebar / 2, peta.tinggi / 2, peta.lebar * 0.74, peta.tinggi * 0.3, peta.lebar - 80, 76],
    ]
    const cermin = peta.id === 'kebun' || peta.id === 'maggot'
    for (const [ax1, ay1, acx, acy, ax2, ay2] of setapak) {
      const [x1, y1, cx, cy, x2, y2] = cermin
        ? [peta.lebar - ax1, ay1, peta.lebar - acx, acy, peta.lebar - ax2, ay2]
        : [ax1, ay1, acx, acy, ax2, ay2]
      g.lineWidth = 30
      g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke()
      g.strokeStyle = 'rgba(184,155,94,0.35)'; g.lineWidth = 2
      g.beginPath(); g.moveTo(x1, y1 - 15); g.quadraticCurveTo(cx, cy - 15, x2, y2 - 12); g.stroke()
      g.strokeStyle = 'rgba(233,212,166,0.42)'
    }
    // Batu pijakan di setapak taman/kebun.
    if (peta.id === 'taman' || peta.id === 'kebun') {
      for (let i = 0; i < 7; i += 1) {
        const bx = 110 + i * 82 + (i % 2) * 16
        const by = peta.tinggi - 96 - (i % 3) * 14
        g.fillStyle = 'rgba(59,42,74,0.18)'
        g.beginPath(); g.ellipse(bx + 3, by + 4, 12, 4.5, 0, 0, Math.PI * 2); g.fill()
        g.fillStyle = 'rgba(207,196,168,0.85)'
        g.beginPath(); g.ellipse(bx, by, 12, 6, 0.08, 0, Math.PI * 2); g.fill()
        g.fillStyle = 'rgba(255,255,255,0.35)'
        g.beginPath(); g.ellipse(bx - 4, by - 2, 6, 2.4, 0.08, 0, Math.PI * 2); g.fill()
      }
    }
    const acakJalan = mulberry32(20261203 + [...peta.id].reduce((a, ch) => a + ch.charCodeAt(0), 0))
    g.fillStyle = 'rgba(141,110,99,0.32)'
    for (let i = 0; i < 34; i += 1) {
      g.beginPath()
      g.ellipse(acakJalan() * peta.lebar, peta.tinggi / 2 - 22 + acakJalan() * 44, 2.5, 1.8, 0, 0, Math.PI * 2)
      g.fill()
    }
    for (let i = 0; i < 34; i += 1) {
      g.beginPath()
      g.ellipse(peta.lebar / 2 - 22 + acakJalan() * 44, acakJalan() * peta.tinggi, 2.5, 1.8, 0, 0, Math.PI * 2)
      g.fill()
    }
    // Retak paving halus + genangan memantulkan langit sore.
    g.strokeStyle = 'rgba(110,88,70,0.4)'; g.lineWidth = 1.4
    for (let i = 0; i < 8; i += 1) {
      const rx = 60 + acakJalan() * (peta.lebar - 120)
      const ry = peta.tinggi / 2 - 18 + acakJalan() * 36
      g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx + 14, ry + 4); g.lineTo(rx + 24, ry - 3); g.stroke()
    }
    const genangan: [number, number, number][] = peta.id === 'gerbang'
      ? [[300, 332, 34], [452, 404, 26], [168, 252, 22]]
      : peta.id === 'taman' ? [[420, 392, 26]] : peta.id === 'kebun' ? [[470, 330, 24]] : []
    for (const [gx, gy, gr] of genangan) {
      const grad = g.createLinearGradient(gx - gr, gy, gx + gr, gy)
      grad.addColorStop(0, 'rgba(126,200,232,0.55)')
      grad.addColorStop(0.55, 'rgba(255,214,150,0.55)')
      grad.addColorStop(1, 'rgba(126,200,232,0.45)')
      g.fillStyle = grad
      g.beginPath(); g.ellipse(gx, gy, gr, gr * 0.30, -0.06, 0, Math.PI * 2); g.fill()
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.6
      g.beginPath(); g.ellipse(gx - gr * 0.25, gy - 2, gr * 0.42, gr * 0.13, -0.06, Math.PI * 1.05, Math.PI * 1.75); g.stroke()
      g.strokeStyle = 'rgba(255,255,255,0.35)'
      g.beginPath(); g.ellipse(gx + gr * 0.3, gy + 2, gr * 0.3, gr * 0.1, -0.06, 0, Math.PI * 2); g.stroke()
    }
    g.strokeStyle = 'rgba(184,155,94,0.55)'
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(0, peta.tinggi / 2 - 26); g.lineTo(peta.lebar, peta.tinggi / 2 - 26)
    g.moveTo(0, peta.tinggi / 2 + 26); g.lineTo(peta.lebar, peta.tinggi / 2 + 26)
    g.moveTo(peta.lebar / 2 - 26, 0); g.lineTo(peta.lebar / 2 - 26, peta.tinggi)
    g.moveTo(peta.lebar / 2 + 26, 0); g.lineTo(peta.lebar / 2 + 26, peta.tinggi)
    g.stroke()
  }

  // Zona: area berwarna + label. Di layar sempit, label zona dekoratif
  // (tanpa misi, mis. Plaza / Teras / Taman & Toilet / Pos Data)
  // disembunyikan — warnanya tetap terlihat, hanya teksnya yang hilang.
  for (const z of peta.zona) {
    g.globalAlpha = 0.11
    g.fillStyle = z.warna
    rr(g, z.x, z.y, z.w, z.h, 14)
    g.fill()
    g.globalAlpha = 0.26
    g.strokeStyle = z.warna
    g.lineWidth = 2
    rr(g, z.x, z.y, z.w, z.h, 14)
    g.stroke()
    g.globalAlpha = 1
    if (sempit) continue // HP: label zona diganti HUD lokasi + label NPC/misi dekat
    // Label zona yang sama dengan nama peta (Gerbang/Kantin) tidak digambar:
    // pil titik bab ("Bab 1 · Gerbang") sudah menyebutnya, dua label sama
    // bertumpuk dan saling menutup (audit 18 Des sore).
    if (z.nama === peta.nama) continue
    g.font = sempit ? fontLabelCanvas(12) : fontLabelCanvas(14)
    const lebarTeks = g.measureText(z.nama).width
    const cx = z.x + z.w / 2
    const cy = z.y + 22
    g.fillStyle = NAVY_PIL
    rr(g, cx - lebarTeks / 2 - 10, cy - 13, lebarTeks + 20, 24, 12)
    g.fill()
    g.strokeStyle = 'rgba(255,255,255,0.35)'
    g.lineWidth = 1
    rr(g, cx - lebarTeks / 2 - 10, cy - 13, lebarTeks + 20, 24, 12)
    g.stroke()
    g.fillStyle = '#ffffff'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(z.nama, cx, cy + 1)
  }

  // Bangunan (dinding): badan + atap + detail rapi, tetap di dalam
  // rect d.x/d.y/d.w/d.h yang sama. Rect besar (gedung) dapat atap
  // genting + jendela + pintu; rect sedang (bedeng/meja/kolam) hanya
  // garis dalam + garis papan; dinding tepi tipis hanya kilau tepi.
  for (const d of peta.dinding) {
    if (gambarBangunanArea(g, peta, d)) continue
    g.fillStyle = '#8d6e63'
    rr(g, d.x, d.y, d.w, d.h, 6)
    g.fill()
    g.fillStyle = '#a1887f'
    g.fillRect(d.x + 4, d.y + 4, d.w - 8, 10)
    if (d.w >= 120 && d.h >= 70) {
      // Atap genting: pita gelap + garis-garis genting.
      g.fillStyle = '#6d4c41'
      g.fillRect(d.x + 4, d.y + 4, d.w - 8, 12)
      g.strokeStyle = 'rgba(255,255,255,0.25)'
      g.lineWidth = 1
      for (let tx = d.x + 14; tx < d.x + d.w - 8; tx += 14) {
        g.beginPath()
        g.moveTo(tx, d.y + 4)
        g.lineTo(tx, d.y + 16)
        g.stroke()
      }
      // Jendela berbingkai putih + pintu di tengah bawah.
      const jendela = (jx: number, jy: number) => {
        g.fillStyle = '#b7e2ee'
        g.fillRect(jx, jy, 22, 18)
        g.strokeStyle = '#ffffff'
        g.lineWidth = 2
        g.strokeRect(jx, jy, 22, 18)
        g.lineWidth = 1.5
        g.beginPath()
        g.moveTo(jx + 11, jy)
        g.lineTo(jx + 11, jy + 18)
        g.moveTo(jx, jy + 9)
        g.lineTo(jx + 22, jy + 9)
        g.stroke()
      }
      jendela(d.x + 14, d.y + 28)
      jendela(d.x + d.w - 36, d.y + 28)
      g.fillStyle = '#5d4037'
      rr(g, d.x + d.w / 2 - 11, d.y + d.h - 30, 22, 30, 4)
      g.fill()
      g.strokeStyle = '#4e342e'
      g.lineWidth = 1.5
      rr(g, d.x + d.w / 2 - 11, d.y + d.h - 30, 22, 30, 4)
      g.stroke()
      g.fillStyle = '#ffd54a'
      g.beginPath()
      g.arc(d.x + d.w / 2 + 6, d.y + d.h - 15, 2, 0, Math.PI * 2)
      g.fill()
    } else if (d.w >= 40 && d.h >= 30) {
      // Garis dalam + garis papan supaya permukaan tidak polos.
      g.strokeStyle = 'rgba(255,255,255,0.25)'
      g.lineWidth = 1.5
      rr(g, d.x + 4, d.y + 18, d.w - 8, d.h - 22, 4)
      g.stroke()
      g.strokeStyle = 'rgba(0,0,0,0.15)'
      g.lineWidth = 1
      g.beginPath()
      g.moveTo(d.x + 6, d.y + d.h / 2)
      g.lineTo(d.x + d.w - 6, d.y + d.h / 2)
      g.stroke()
    } else {
      // Dinding tepi tipis: kilau tipis di sisi dalam.
      g.fillStyle = 'rgba(255,255,255,0.25)'
      if (d.h <= 12) g.fillRect(d.x, d.y + d.h - 2, d.w, 2)
      else g.fillRect(d.x + d.w - 2, d.y, 2, d.h)
    }
    g.strokeStyle = '#6d4c41'
    g.lineWidth = 2
    rr(g, d.x, d.y, d.w, d.h, 6)
    g.stroke()
  }

  // Panel Surya (statis setelah dibeli): panel biru di atap gedung zona
  // Panel Surya (Taman), di atas dinding deret panel. Masuk prerender
  // supaya tidak digambar ulang tiap frame; dibangun ulang bila
  // `panelSurya` berubah (lihat panelStatisRef). Di peta selain Taman
  // titik 'panel-surya' tidak ada, jadi tidak terjadi apa-apa.
  if (panelSurya) {
    const panel = cariTitik(peta, 'panel-surya')
    if (panel) gambarPanelSurya(g, panel)
  }

  // Portal: rect putus-putus + label. Jalan Pulang (tujuan 'rumah') tetap
  // berwarna tanah; portal antar peta berwarna kuning. Label ditaruh di
  // dalam rect bila muat, kalau tidak di samping rect (portal di tepi).
  for (const portal of peta.portal) {
    const jalanPulang = portal.tujuan === 'rumah'
    g.fillStyle = jalanPulang ? '#d9c49a' : 'rgba(255,213,74,0.35)'
    rr(g, portal.x, portal.y, portal.w, portal.h, 8)
    g.fill()
    g.strokeStyle = jalanPulang ? '#8d6e63' : '#8d6e00'
    g.lineWidth = 2
    g.setLineDash([6, 4])
    rr(g, portal.x, portal.y, portal.w, portal.h, 8)
    g.stroke()
    g.setLineDash([])
    // Bingkai dalam padat supaya penanda portal terbaca jelas.
    g.strokeStyle = jalanPulang ? 'rgba(141,110,99,0.7)' : 'rgba(255,255,255,0.7)'
    g.lineWidth = 1.5
    rr(g, portal.x + 4, portal.y + 4, portal.w - 8, portal.h - 8, 5)
    g.stroke()
    if (sempit) continue // HP: label portal dinamis hanya saat dekat
    g.font = fontLabelCanvas(12)
    const lebarLabel = g.measureText(portal.label).width
    const cyLabel = portal.y + portal.h / 2
    let lx = portal.x + portal.w / 2
    let align: CanvasTextAlign = 'center'
    if (portal.w < lebarLabel + 16) {
      if (portal.x < 60) {
        lx = portal.x + portal.w + 6
        align = 'left'
      } else if (portal.x + portal.w > peta.lebar - 60) {
        lx = portal.x - 6
        align = 'right'
      }
    }
    const x0Label =
      align === 'center' ? lx - lebarLabel / 2 - 8 : align === 'left' ? lx : lx - lebarLabel - 16
    g.fillStyle = NAVY_PIL
    rr(g, x0Label, cyLabel - 11, lebarLabel + 16, 22, 11)
    g.fill()
    g.strokeStyle = 'rgba(255,255,255,0.35)'
    g.lineWidth = 1
    rr(g, x0Label, cyLabel - 11, lebarLabel + 16, 22, 11)
    g.stroke()
    g.fillStyle = '#ffffff'
    g.textAlign = align
    g.textBaseline = 'middle'
    g.fillText(portal.label, align === 'center' ? lx : align === 'left' ? lx + 8 : lx - 8, cyLabel + 1)
  }

  gambarDetailIndonesia(g, peta, babSelesai)

  // Pohon hias di tepi peta (benih dari id peta supaya tiap peta beda).
  const benihPohon = 20261124 + [...peta.id].reduce((a, ch) => a + ch.charCodeAt(0), 0)
  for (const t of dalamRuang ? [] : posisiPohon(peta, benihPohon)) {
    if (!(pixelSiap && gambarPropPixel(g, t.r > 20 ? 'pohonBesar' : 'pohonKecil', t.x, t.y + 16, t.r / 22))) {
      gambarPohon(g, t.x, t.y, t.r)
    }
  }

  // C-41: pohon hasil tanam (TANAM_POHON) — hanya di Taman, di zona
  // Pohon, maks 8 posisi (POHON_DITANAM_POSISI). Bila pemain menanam
  // lebih dari 8, hanya 8 pertama yang digambar; jumlah lengkapnya
  // tetap terlihat di Profil dan Toko. R3 (Gelombang 3): pohon yang
  // ditanam lebih dulu digambar lebih besar (22 → 15) — pohon terlihat
  // membesar menurut urutan tanam, bukan seragam.
  if (peta.id === 'taman' && pohonDitanam > 0) {
    const jumlah = Math.min(pohonDitanam, POHON_DITANAM_POSISI.length)
    for (let i = 0; i < jumlah; i += 1) {
      const t = POHON_DITANAM_POSISI[i]
      if (!(pixelSiap && gambarPropPixel(g, 'pohonKecil', t.x, t.y + 16, (22 - i) / 22))) {
        gambarPohon(g, t.x, t.y, 22 - i)
      }
    }
  }

  return c
}


/** Detail slice-of-life sekolah Indonesia (inspirasi gaya umum pixel
 * hangat, aset digambar sendiri): bayangan sore panjang, pot tanaman,
 * sepeda, bangku, papan menu kantin, jemuran gang, gerobak, tiang
 * bendera, dan benda kecil lain. Statis di prerender, di bawah aktor,
 * tidak mengubah tabrakan/mekanik. */
function gambarDetailIndonesia(g: CanvasRenderingContext2D, peta: PetaDunia, babSelesai = 0): void {
  const px = (x: number, y: number, w: number, h: number, warna: string) => {
    g.fillStyle = warna
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  const bayangan = (x: number, y: number, w: number) => {
    g.fillStyle = 'rgba(59,42,74,0.22)'
    g.beginPath()
    g.ellipse(x + w * 0.55, y, w, w * 0.16, -0.12, 0, Math.PI * 2)
    g.fill()
  }
  const pot = (x: number, y: number, bunga = '#e76f9a') => {
    bayangan(x, y + 10, 16)
    px(x - 7, y, 14, 10, '#a85b3a'); px(x - 8, y - 3, 16, 4, '#c46a42')
    px(x - 6, y - 12, 4, 9, '#2e7d4f'); px(x + 2, y - 14, 4, 11, '#4d8a4f')
    px(x - 7, y - 15, 4, 4, bunga); px(x + 3, y - 17, 4, 4, '#f2b705')
  }
  const bangku = (x: number, y: number) => {
    bayangan(x, y + 16, 34)
    px(x - 24, y, 48, 5, '#8a5a3b'); px(x - 24, y + 8, 48, 5, '#a9713f')
    px(x - 20, y + 13, 5, 9, '#5d4037'); px(x + 15, y + 13, 5, 9, '#5d4037')
    px(x - 24, y - 12, 48, 4, '#8a5a3b'); px(x - 22, y - 12, 4, 12, '#6d4c41'); px(x + 18, y - 12, 4, 12, '#6d4c41')
  }
  const sepeda = (x: number, y: number) => {
    bayangan(x, y + 12, 30)
    g.strokeStyle = '#263238'; g.lineWidth = 3
    for (const dx of [-16, 16]) { g.beginPath(); g.arc(x + dx, y + 6, 9, 0, Math.PI * 2); g.stroke() }
    g.strokeStyle = '#a13b3b'; g.lineWidth = 3
    g.beginPath(); g.moveTo(x - 16, y + 6); g.lineTo(x - 2, y - 8); g.lineTo(x + 14, y - 6); g.lineTo(x + 16, y + 6); g.lineTo(x - 2, y + 6); g.closePath(); g.stroke()
    px(x - 8, y - 13, 12, 3, '#263238'); px(x + 11, y - 13, 8, 3, '#263238')
    px(x + 18, y - 5, 10, 8, '#c98a2e')
  }
  const papan = (x: number, y: number, judul: string, baris: string[]) => {
    bayangan(x, y + 34, 28)
    px(x - 3, y + 12, 6, 24, '#6d4c41')
    px(x - 30, y - 24, 60, 38, '#fdf6e3'); px(x - 30, y - 24, 60, 9, '#2e7d4f')
    g.fillStyle = '#ffffff'; g.font = fontLabelCanvas(9); g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText(judul, x, y - 19)
    g.fillStyle = '#335141'; g.font = fontLabelCanvas(8)
    baris.forEach((b, i) => g.fillText(b, x, y - 6 + i * 9))
  }
  const kucingTidur = (x: number, y: number, warna = '#e8a34b') => {
    // Kucing kampung melingkar tidur di tempat hangat (gambar sendiri).
    bayangan(x, y + 8, 22)
    g.fillStyle = warna
    g.beginPath(); g.ellipse(x, y, 17, 9, 0, 0, Math.PI * 2); g.fill()
    g.beginPath(); g.arc(x + 13, y - 3, 7, 0, Math.PI * 2); g.fill()
    px(x + 8, y - 12, 4, 5, warna); px(x + 15, y - 12, 4, 5, warna)
    g.strokeStyle = warna; g.lineWidth = 4; g.lineCap = 'round'
    g.beginPath(); g.arc(x - 4, y + 2, 14, Math.PI * 0.15, Math.PI * 0.95); g.stroke()
    g.strokeStyle = 'rgba(90,55,25,0.55)'; g.lineWidth = 1.8
    for (const dx of [-8, -2, 4]) { g.beginPath(); g.moveTo(x + dx, y - 7); g.lineTo(x + dx + 2, y - 1); g.stroke() }
    g.strokeStyle = '#5a3720'; g.lineWidth = 1.6
    g.beginPath(); g.moveTo(x + 10, y - 3); g.lineTo(x + 14, y - 3); g.stroke()
  }
  const motor = (x: number, y: number, warna = '#3b7ea1') => {
    bayangan(x, y + 12, 34)
    g.strokeStyle = '#263238'; g.lineWidth = 4
    for (const dx of [-20, 20]) { g.beginPath(); g.arc(x + dx, y + 6, 9, 0, Math.PI * 2); g.stroke() }
    px(x - 16, y - 8, 30, 9, warna)
    px(x - 20, y - 13, 18, 6, '#263238')
    px(x + 12, y - 16, 5, 14, warna)
    px(x + 16, y - 19, 10, 4, '#263238')
    px(x - 4, y + 1, 14, 5, '#455a64')
  }
  const gerobak = (x: number, y: number) => {
    bayangan(x, y + 26, 40)
    px(x - 30, y - 6, 60, 30, '#8a5a3b')
    px(x - 30, y - 6, 60, 7, '#a9713f')
    px(x - 24, y - 30, 48, 24, 'rgba(191,227,242,0.75)')
    px(x - 28, y - 36, 56, 7, '#2e7d4f')
    for (const dx of [-18, 18]) { g.fillStyle = '#263238'; g.beginPath(); g.arc(x + dx, y + 28, 8, 0, Math.PI * 2); g.fill() }
    px(x - 16, y - 20, 10, 12, '#e8c98a'); px(x + 2, y - 20, 10, 12, '#e76f9a')
    g.strokeStyle = '#6d4c41'; g.lineWidth = 3
    g.beginPath(); g.moveTo(x + 30, y + 8); g.lineTo(x + 46, y + 18); g.stroke()
  }
  const lampuTaman = (x: number, y: number) => {
    bayangan(x, y + 30, 14)
    px(x - 2, y, 4, 30, '#37474f')
    g.fillStyle = 'rgba(255,217,138,0.30)'; g.beginPath(); g.arc(x, y - 6, 15, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(x, y - 6, 6, 0, Math.PI * 2); g.fill()
    px(x - 8, y - 15, 16, 4, '#37474f')
  }
  const semak = (x: number, y: number, r = 20) => {
    bayangan(x, y + r * 0.55, r)
    for (const [dx, dy, rr2, warna] of [[-r * 0.55, 2, r * 0.62, '#2e7d4f'], [r * 0.5, 3, r * 0.58, '#3f8a52'], [0, -r * 0.32, r * 0.72, '#57a863']] as const) {
      g.fillStyle = warna; g.beginPath(); g.arc(x + dx, y + dy, rr2, 0, Math.PI * 2); g.fill()
    }
    const acak = mulberry32(Math.round(x * 3 + y))
    for (let i = 0; i < 7; i += 1) {
      g.fillStyle = i % 2 ? '#e76f9a' : '#ffd54a'
      g.beginPath(); g.arc(x + (acak() - 0.5) * r * 1.5, y + (acak() - 0.5) * r, 2.4, 0, Math.PI * 2); g.fill()
    }
  }
  const ember = (x: number, y: number, warna = '#3b7ea1') => {
    bayangan(x, y + 12, 15)
    px(x - 9, y - 8, 18, 18, warna); px(x - 11, y - 12, 22, 5, warna)
    px(x - 7, y - 10, 14, 3, 'rgba(191,227,242,0.9)')
  }
  const karung = (x: number, y: number, warna = '#c9b189') => {
    bayangan(x, y + 14, 18)
    g.fillStyle = warna
    g.beginPath(); g.ellipse(x, y, 15, 16, 0, 0, Math.PI * 2); g.fill()
    px(x - 6, y - 20, 12, 7, warna)
    px(x - 9, y - 4, 18, 4, 'rgba(90,65,40,0.35)')
  }
  if (peta.id === 'gerbang') {
    // Tiang bendera + umbul-umbul sore, sepeda parkir, pot, bangku.
    bayangan(612, 150, 42); px(610, 54, 4, 96, '#e8e0cc')
    px(614, 54, 30, 9, '#c62828'); px(614, 63, 30, 9, '#ffffff')
    sepeda(96, 150); bangku(590, 286); pot(250, 150); pot(474, 150, '#f2b705'); pot(128, 392)
    papan(642, 392, 'PIKET', ['Sapu', 'Siram'])
    // Sapu lidi + pengki bersandar, sepatu berjejer di luar kelas.
    g.strokeStyle = '#8a6a2f'; g.lineWidth = 3
    g.beginPath(); g.moveTo(560, 392); g.lineTo(572, 356); g.stroke()
    px(552, 390, 18, 6, '#c98a2e'); px(578, 386, 16, 10, '#105666')
    px(184, 140, 124, 4, '#8a5a3b'); px(184, 144, 124, 2, 'rgba(38,50,56,.25)') // rak sepatu
    for (let i = 0; i < 4; i++) {
      const sxSepatu = 186 + i * 30
      const warnaSepatu = ['#263238', '#37474f', '#4e342e', '#263238'][i]
      for (const dxSepatu of [0, 13]) {
        px(sxSepatu + dxSepatu, 136, 12, 3.4, '#eceff1') // sol putih
        px(sxSepatu + dxSepatu + 1, 128, 9, 8, warnaSepatu) // badan sepatu
        px(sxSepatu + dxSepatu + 8, 131, 4, 5, warnaSepatu) // ujung depan
        px(sxSepatu + dxSepatu + 2, 124, 6, 4, '#ffffff') // kaus kaki mengintip
        px(sxSepatu + dxSepatu + 3, 130, 5, 1.8, '#cfd8dc') // tali
        px(sxSepatu + dxSepatu + 3, 133, 5, 1.8, '#cfd8dc')
      }
    }
    // Gang sebelah: pagar rumah, jemuran, pot di mulut gang kiri bawah.
    for (let i = 0; i < 5; i++) px(28 + i * 18, 348, 5, 34, '#8a5a3b')
    px(24, 360, 92, 4, '#a9713f')
    g.strokeStyle = 'rgba(38,50,56,.65)'; g.lineWidth = 2
    g.beginPath(); g.moveTo(30, 330); g.quadraticCurveTo(72, 342, 116, 330); g.stroke()
    px(42, 334, 14, 18, '#fdf6e3'); px(62, 337, 14, 16, '#7ec8e8'); px(82, 334, 14, 18, '#e76f9a')
    // Parkir motor guru, gerobak jajanan di luar pagar, kucing tidur
    // di bawah bangku, semak bunga sudut, lampu halaman.
    motor(96, 84); motor(158, 84, '#a13b3b')
    gerobak(648, 330)
    kucingTidur(548, 318)
    semak(56, 250, 22); semak(668, 118, 20); semak(452, 96, 18)
    lampuTaman(216, 330); lampuTaman(512, 330)
    papan(104, 438, 'SEKOLAH', ['Hijau', 'Adiwiyata'])
    g.strokeStyle = 'rgba(38,50,56,0.55)'; g.lineWidth = 2
    g.beginPath(); g.moveTo(16, 296); g.lineTo(64, 308); g.lineTo(112, 294); g.lineTo(158, 306); g.stroke()
    g.beginPath(); g.moveTo(16, 308); g.lineTo(64, 320); g.lineTo(112, 306); g.lineTo(158, 318); g.stroke()
    // Garis kuning-hitam tepi jalan masuk gerbang.
    for (let i = 0; i < 8; i += 1) px(292 + i * 18, 452, 18, 7, i % 2 ? '#263238' : '#f2b705')
  } else if (peta.id === 'kantin') {
    papan(104, 316, 'MENU', ['Nasi', 'Es teh', 'Buah'])
    bangku(180, 356); bangku(360, 356); bangku(540, 356)
    pot(96, 300); pot(624, 300, '#f2b705')
    sepeda(646, 150)
    // Termos es teh + kursi plastik warung.
    px(606, 330, 16, 26, '#a13b3b'); px(609, 324, 10, 7, '#7a2a2a'); px(610, 340, 8, 8, '#fdf6e3')
    px(96, 352, 26, 6, '#3b7ea1'); px(100, 358, 5, 14, '#2e6b8c'); px(113, 358, 5, 14, '#2e6b8c'); px(96, 338, 26, 5, '#3b7ea1')
    // Galon + dispenser, rak piring, jam dinding, kipas, tanaman gantung.
    px(560, 196, 18, 30, '#7ec8e8'); px(564, 188, 10, 9, '#3b7ea1')
    px(556, 226, 26, 20, '#fdf6e3'); px(562, 232, 6, 6, '#a13b3b'); px(572, 232, 6, 6, '#3b7ea1')
    for (let i = 0; i < 3; i += 1) px(88, 196 + i * 14, 44, 4, '#8a5a3b')
    for (let i = 0; i < 4; i += 1) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(98 + i * 11, 192, 5, 0, Math.PI * 2); g.fill() }
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(320, 66, 15, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#37474f'; g.lineWidth = 2.5; g.beginPath(); g.arc(320, 66, 15, 0, Math.PI * 2); g.stroke()
    g.lineWidth = 2; g.beginPath(); g.moveTo(320, 66); g.lineTo(320, 56); g.moveTo(320, 66); g.lineTo(328, 70); g.stroke()
    for (const gx of [150, 490]) {
      px(gx, 36, 3, 22, '#6d4c41')
      semak(gx + 2, 66, 14)
    }
    kucingTidur(556, 420, '#b8b0a0')
  } else if (peta.id === 'kebun') {
    papan(110, 300, 'KEBUN', ['Siram', 'Pupuk'])
    pot(90, 392); pot(650, 392); bangku(360, 404)
    // Gerobak tanah + cangkul bersandar.
    bayangan(610, 310, 36); px(584, 286, 52, 18, '#6d4c41'); px(590, 278, 40, 10, '#4e342e')
    g.fillStyle = '#263238'; g.beginPath(); g.arc(610, 312, 9, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#8a6a2f'; g.lineWidth = 3; g.beginPath(); g.moveTo(560, 316); g.lineTo(574, 282); g.stroke()
    // Polybag bibit berbaris, ember siram, selang melingkar, karung
    // pupuk, orang-orangan kebun kecil, semak sudut.
    for (let i = 0; i < 6; i += 1) {
      const bx = 452 + i * 26
      px(bx, 262, 16, 14, '#263238'); px(bx + 5, 252, 4, 10, '#4d8a4f')
      px(bx + 1, 248, 6, 5, '#6fbf5e'); px(bx + 9, 249, 6, 5, '#57a863')
    }
    ember(250, 330); ember(282, 338, '#e8a34b')
    g.strokeStyle = '#2e7d4f'; g.lineWidth = 4
    g.beginPath(); g.arc(120, 350, 20, 0, Math.PI * 2); g.stroke()
    g.beginPath(); g.arc(120, 350, 12, 0, Math.PI * 2); g.stroke()
    karung(660, 150); karung(628, 164, '#b89b6e')
    px(382, 118, 4, 52, '#8a6a2f')
    px(356, 132, 56, 5, '#8a6a2f')
    px(368, 122, 32, 26, '#7ec8e8')
    g.fillStyle = '#e8c98a'; g.beginPath(); g.arc(384, 108, 11, 0, Math.PI * 2); g.fill()
    px(368, 94, 32, 6, '#c98a2e')
    semak(56, 250, 20); semak(676, 330, 20)
    kucingTidur(600, 300, '#c9a86a')
  } else if (peta.id === 'taman') {
    bangku(150, 300); pot(96, 150); pot(624, 392, '#f2b705'); sepeda(646, 150)
    papan(620, 300, 'TAMAN', ['Jaga', 'air'])
    // Lampu taman, semak bunga, keran air + ember, kucing di bangku,
    // batu besar dan rumpun pakis tepi kolam.
    lampuTaman(300, 300); lampuTaman(560, 150); lampuTaman(120, 440)
    semak(250, 120, 20); semak(668, 440, 22); semak(420, 452, 18)
    px(332, 394, 6, 24, '#7d8a94'); px(332, 390, 18, 5, '#8a9aa5'); px(346, 395, 5, 8, '#5d6d77')
    px(338, 382, 4, 9, '#5d6d77'); px(332, 380, 16, 4, '#a13b3b')
    px(347, 406, 3, 6, 'rgba(126,200,232,0.9)')
    ember(356, 424)
    kucingTidur(150, 316, '#8a7a68')
    g.fillStyle = '#9a927f'; g.beginPath(); g.ellipse(214, 196, 20, 11, 0.1, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.ellipse(206, 192, 10, 5, 0.1, 0, Math.PI * 2); g.fill()
  } else if (peta.id === 'maggot') {
    papan(120, 380, 'KOMPOS', ['Sisa', 'daun'])
    pot(640, 392); bangku(360, 404)
    // Ember sisa makanan, karung daun kering, timbangan, papan jadwal,
    // semak dan lampu pos.
    ember(300, 300, '#e8a34b'); ember(336, 312, '#4d8a4f')
    karung(560, 300); karung(594, 316, '#a8b87a'); karung(528, 320, '#c9b189')
    px(452, 356, 30, 8, '#37474f'); px(464, 330, 6, 28, '#37474f')
    g.fillStyle = '#fdf6e3'; g.beginPath(); g.arc(467, 322, 13, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#37474f'; g.lineWidth = 2; g.beginPath(); g.arc(467, 322, 13, 0, Math.PI * 2); g.stroke()
    g.beginPath(); g.moveTo(467, 322); g.lineTo(475, 314); g.stroke()
    papan(560, 120, 'JADWAL', ['Pakan', 'Panen'])
    semak(64, 180, 20); semak(596, 440, 20)
    lampuTaman(250, 180)
    kucingTidur(180, 440)
    for (let i = 0; i < 3; i += 1) {
      const bx = 376 + i * 44
      bayangan(bx + 18, 352, 24)
      px(bx, 322, 38, 26, '#263238'); px(bx + 3, 325, 32, 20, '#37474f')
      px(bx + 6, 328, 26, 6, 'rgba(232,201,138,0.7)')
    }
  }
  // Hub berubah tiap bab (referensi slice-of-life): sekolah yang sama,
  // tetapi bekas perbuatan pemain menumpuk pelan-pelan. Semua prerender
  // statis dari jumlah bab cerita baru yang selesai, tanpa biaya frame.
  if (babSelesai >= 1 && peta.id === 'gerbang') {
    // Spanduk kecil + pot bunga baru sesudah Bab 1.
    px(300, 96, 120, 16, '#fdf6e3'); px(300, 96, 120, 4, '#4d8a4f')
    g.fillStyle = '#335141'; g.font = fontLabelCanvas(10); g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText('GERBANG BERSIH', 360, 105)
    pot(250, 392); pot(470, 392)
  }
  if (babSelesai >= 2 && peta.id === 'kantin') {
    // Kaleng biskuit teratai penampung tutup botol di meja kantin.
    px(452, 318, 22, 18, '#2e7d4f'); px(452, 318, 22, 4, '#f2b705')
    g.fillStyle = '#f7c8d8'; g.beginPath(); g.arc(463, 329, 4, 0, Math.PI * 2); g.fill()
  }
  if (babSelesai >= 3 && peta.id === 'kebun') {
    // Kaleng yang sama jadi pot semai; bibitnya makin tinggi per bab.
    px(596, 332, 22, 18, '#2e7d4f'); px(596, 332, 22, 4, '#f2b705')
    px(605, 332 - Math.min(18, babSelesai * 3), 3, Math.min(18, babSelesai * 3), '#4d8a4f')
    g.fillStyle = '#6fbf5e'; g.beginPath(); g.arc(607, 330 - Math.min(18, babSelesai * 3), 6, 0, Math.PI * 2); g.fill()
  }
  if (babSelesai >= 4 && peta.id === 'taman') {
    // Bunga teratai kolam mekar bertambah, motif sekolah sendiri.
    for (let i = 0; i < Math.min(5, babSelesai); i += 1) {
      const bx = 116 + i * 18
      g.fillStyle = '#f7c8d8'; g.beginPath(); g.arc(bx, 104 + (i % 2) * 12, 5, 0, Math.PI * 2); g.fill()
      g.fillStyle = '#f2b705'; g.beginPath(); g.arc(bx, 104 + (i % 2) * 12, 2, 0, Math.PI * 2); g.fill()
    }
  }
  if (babSelesai >= 5 && peta.id === 'maggot') {
    papan(452, 140, 'PANEN', ['Sudah', 'rutin'])
  }
  if (babSelesai >= 6 && peta.id === 'gerbang') {
    // Hari Penilaian lewat: bendera kecil di pot gerbang.
    px(252, 360, 3, 26, '#8a6a2f'); px(255, 360, 18, 10, '#4d8a4f')
    px(472, 360, 3, 26, '#8a6a2f'); px(475, 360, 18, 10, '#f2b705')
  }
}

/**
 * Satu pohon (batang + tajuk 3 lingkaran + bayangan alas). Dipakai pohon
 * hias di tepi peta dan pohon hasil tanam di Taman.
 */
function gambarPohon(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  // Bayangan alas di bawah pohon supaya pohon "menapak" di rumput.
  // Bayangan pohon panjang ke kanan-bawah khas cahaya sore.
  g.fillStyle = 'rgba(59,42,74,0.22)'
  g.beginPath()
  g.ellipse(x + r * 1.15, y + 18, r * 1.55, r * 0.30, -0.10, 0, Math.PI * 2)
  g.fill()
  gambarBayangan(g, x, y + 16, r * 0.9, r * 0.28)
  g.fillStyle = '#6d4c41'
  g.fillRect(x - 3, y + 4, 6, 12)
  g.strokeStyle = '#4e342e'
  g.lineWidth = 1
  g.strokeRect(x - 3, y + 4, 6, 12)
  g.beginPath()
  g.moveTo(x, y + 4)
  g.lineTo(x - 5, y - 4)
  g.moveTo(x, y + 4)
  g.lineTo(x + 5, y - 4)
  g.stroke()
  // Tajuk berlapis: gelap di belakang, terang di depan, garis tepi halus.
  const lapis = (lx: number, ly: number, lr: number, warna: string) => {
    g.fillStyle = warna
    g.beginPath()
    g.arc(lx, ly, lr, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = 'rgba(38,48,31,0.35)'
    g.lineWidth = 1.5
    g.stroke()
  }
  lapis(x - 7, y - 2, r * 0.7, '#3e8e41')
  lapis(x + 7, y - 2, r * 0.7, '#4e9a3d')
  lapis(x, y - 10, r * 0.75, '#5cb85c')
  lapis(x - 3, y - 13, r * 0.4, '#7cc46a')
}

/**
 * C-41: posisi pohon hasil tanam di Taman (zona Pohon: x 60–340,
 * y 240–420). Dipilih supaya TIDAK menutupi jalur atau portal/NPC:
 * - di bawah jalan horizontal (y 214–266) dan di kiri jalan vertikal
 *   (x 334–386) — tajuk tidak menyentuh jalan;
 * - ≥38 unit dari Kak Raka (200,330), dari pohon hias sudut zona, dan
 *   dari spawn (360,420); portal Kembali ada di (572,70), jauh.
 * Aktor (pemain/NPC) digambar di atas lapisan statis, jadi kalaupun
 * pemain berjalan di dekat pohon, tokohnya tetap terlihat.
 */
const POHON_DITANAM_POSISI: { x: number; y: number }[] = [
  { x: 110, y: 290 },
  { x: 160, y: 290 },
  { x: 250, y: 290 },
  { x: 300, y: 290 },
  { x: 110, y: 385 },
  { x: 150, y: 385 },
  { x: 230, y: 385 },
  { x: 270, y: 385 },
]

function gambarSampah(g: CanvasRenderingContext2D, x: number, y: number, i: number) {
  g.save()
  g.translate(x, y)
  // Bayangan kecil di bawah sampah supaya "menapak" di rumput.
  g.fillStyle = 'rgba(0,0,0,0.15)'
  g.beginPath()
  g.ellipse(0, 8, 7, 2.5, 0, 0, Math.PI * 2)
  g.fill()
  if (i % 3 === 0) {
    // Botol plastik hijau.
    g.fillStyle = '#66bb6a'
    rr(g, -4, -6, 8, 12, 3)
    g.fill()
    g.strokeStyle = '#2e7d32'
    g.lineWidth = 1.5
    rr(g, -4, -6, 8, 12, 3)
    g.stroke()
    g.fillStyle = '#2e7d32'
    g.fillRect(-1.5, -10, 3, 5)
    g.fillStyle = '#bfe3ec'
    g.fillRect(-4, -1, 8, 4)
    g.fillStyle = 'rgba(255,255,255,0.6)'
    g.fillRect(-3, -5, 2, 10)
  } else if (i % 3 === 1) {
    // Kaleng.
    g.fillStyle = '#b0bec5'
    rr(g, -5, -6, 10, 12, 2)
    g.fill()
    g.strokeStyle = '#546e7a'
    g.lineWidth = 1.5
    rr(g, -5, -6, 10, 12, 2)
    g.stroke()
    g.fillStyle = '#78909c'
    g.fillRect(-5, -6, 10, 3)
    g.fillStyle = '#eceff1'
    g.beginPath()
    g.ellipse(0, -6, 5, 2, 0, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#e53935'
    g.fillRect(-5, 0, 10, 3)
  } else {
    // Bungkus.
    g.fillStyle = '#ff7043'
    g.beginPath()
    g.moveTo(0, -8)
    g.lineTo(7, 6)
    g.lineTo(-7, 6)
    g.closePath()
    g.fill()
    g.strokeStyle = '#bf360c'
    g.lineWidth = 1.5
    g.stroke()
    g.strokeStyle = 'rgba(255,255,255,0.6)'
    g.lineWidth = 1
    g.beginPath()
    g.moveTo(-3, -4)
    g.lineTo(3, -4)
    g.moveTo(-5, 1)
    g.lineTo(5, 1)
    g.stroke()
  }
  g.restore()
}

// ------------------------------------------------------- Dunia Hidup ----

/** Satu petak kebun: bedeng tanah + tanaman sesuai tahap + label nama. */
function gambarPetak(g: CanvasRenderingContext2D, petak: PetakKebun, pos: { x: number; y: number }, kecil = false, hanyaLabel = false) {
  const cx = pos.x
  const cy = pos.y - 2
  if (!hanyaLabel) {
  // Bayangan alas di bawah bedeng.
  gambarBayangan(g, pos.x, pos.y + 12, 22, 5)
  // Bedeng tanah.
  g.fillStyle = '#8b5a2b'
  rr(g, pos.x - 20, pos.y - 10, 40, 22, 6)
  g.fill()
  g.strokeStyle = '#6d4c41'
  g.lineWidth = 2
  rr(g, pos.x - 20, pos.y - 10, 40, 22, 6)
  g.stroke()
  // Garis dalam + butir tanah supaya bedeng tidak polos.
  g.strokeStyle = 'rgba(255,255,255,0.25)'
  g.lineWidth = 1
  rr(g, pos.x - 17, pos.y - 7, 34, 16, 4)
  g.stroke()
  g.fillStyle = 'rgba(0,0,0,0.18)'
  for (const [sx, sy] of [[-14, -4], [12, -5], [-12, 7], [14, 6], [0, -6]] as const) {
    g.beginPath()
    g.arc(pos.x + sx, pos.y + sy, 1.5, 0, Math.PI * 2)
    g.fill()
  }
  // Tanaman: hijau bila segar, cokelat bila layu.
  const daun = petak.layu ? '#a1887f' : '#4e9a3d'
  const daunTerang = petak.layu ? '#8d6e63' : '#66bb6a'
  if (petak.tahap === 0) {
    // Benih: titik-titik di tanah.
    g.fillStyle = petak.layu ? '#8d6e63' : '#5d4037'
    for (const dx of [-8, 0, 8]) {
      g.beginPath()
      g.arc(cx + dx, cy + 4, 2.5, 0, Math.PI * 2)
      g.fill()
    }
  } else if (petak.tahap === 1) {
    // Tunas: 2 daun kecil.
    g.fillStyle = daunTerang
    g.beginPath()
    g.ellipse(cx - 4, cy, 4, 6, -0.5, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = '#2e7d32'
    g.lineWidth = 1
    g.stroke()
    g.beginPath()
    g.ellipse(cx + 4, cy, 4, 6, 0.5, 0, Math.PI * 2)
    g.fill()
    g.stroke()
  } else if (petak.tahap === 2) {
    // Semak hijau.
    g.fillStyle = daun
    g.beginPath()
    g.arc(cx - 6, cy, 6, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.arc(cx + 6, cy, 6, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = daunTerang
    g.beginPath()
    g.arc(cx, cy - 5, 7, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = '#2e7d32'
    g.lineWidth = 1
    g.stroke()
  } else {
    // Berbunga: batang + bunga kuning.
    g.strokeStyle = daun
    g.lineWidth = 2.5
    g.beginPath()
    g.moveTo(cx, cy + 6)
    g.lineTo(cx, cy - 8)
    g.stroke()
    g.fillStyle = daunTerang
    g.beginPath()
    g.ellipse(cx - 5, cy + 2, 4, 3, -0.6, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.ellipse(cx + 5, cy + 2, 4, 3, 0.6, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#ffd54a'
    for (const [fx, fy] of [
      [-6, -8],
      [6, -8],
      [0, -13],
    ] as const) {
      g.beginPath()
      g.arc(cx + fx, cy + fy, 3.5, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = '#d9a91f'
      g.lineWidth = 1
      g.stroke()
    }
    g.fillStyle = '#ef6c00'
    for (const [fx, fy] of [
      [-6, -8],
      [6, -8],
      [0, -13],
    ] as const) {
      g.beginPath()
      g.arc(cx + fx, cy + fy, 1.5, 0, Math.PI * 2)
      g.fill()
    }
  }
  // Tanda layu: tetes air di atas tanaman (tanda butuh disiram).
  if (petak.layu) {
    g.fillStyle = '#2e7fa8'
    g.beginPath()
    g.moveTo(cx, cy - 22)
    g.quadraticCurveTo(cx + 5, cy - 14, cx, cy - 11)
    g.quadraticCurveTo(cx - 5, cy - 14, cx, cy - 22)
    g.fill()
  }
  }
  // Label nama tanaman di bawah petak (digambar ulang di lapisan label
  // sesudah aktor supaya tidak tertutup tokoh/semak).
  const nama = NAMA_TANAMAN[petak.jenis]
  g.font = kecil ? fontLabelCanvas(11.5) : fontLabelCanvas(12)
  const lebarTeks = g.measureText(nama).width
  g.fillStyle = NAVY_PIL
  rr(g, cx - lebarTeks / 2 - 7, pos.y + 16, lebarTeks + 14, 18, 9)
  g.fill()
  g.strokeStyle = 'rgba(255,255,255,0.35)'
  g.lineWidth = 1
  rr(g, cx - lebarTeks / 2 - 7, pos.y + 16, lebarTeks + 14, 18, 9)
  g.stroke()
  g.fillStyle = '#ffffff'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(nama, cx, pos.y + 25)
}

/** Kotak maggot: kotak cokelat + larva + bar lapar + "!" bila sangat lapar. */
function gambarKotakMaggot(g: CanvasRenderingContext2D, maggot: Maggot, pos: { x: number; y: number }) {
  // Bayangan alas di bawah kotak.
  gambarBayangan(g, pos.x, pos.y + 14, 22, 5)
  // Kotak.
  g.fillStyle = '#8d6e63'
  rr(g, pos.x - 20, pos.y - 12, 40, 26, 5)
  g.fill()
  g.strokeStyle = '#6d4c41'
  g.lineWidth = 2
  rr(g, pos.x - 20, pos.y - 12, 40, 26, 5)
  g.stroke()
  g.fillStyle = '#a1887f'
  g.fillRect(pos.x - 16, pos.y - 9, 32, 4)
  g.strokeStyle = '#5d4037'
  g.lineWidth = 1
  g.strokeRect(pos.x - 16, pos.y - 9, 32, 4)
  // Garis papan di bawah larva.
  g.beginPath()
  g.moveTo(pos.x - 18, pos.y + 11)
  g.lineTo(pos.x + 18, pos.y + 11)
  g.stroke()
  // Larva hijau sebanyak tahap+1.
  const jumlah = maggot.tahap + 1
  for (let i = 0; i < jumlah; i += 1) {
    const lx = pos.x - 10 + i * 10
    g.fillStyle = WARNA_MAGI.badan
    g.beginPath()
    g.ellipse(lx, pos.y + 5, 5, 3.5, 0, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = WARNA_MAGI.daun
    g.lineWidth = 1
    g.stroke()
    g.fillStyle = '#212121'
    g.beginPath()
    g.arc(lx + 2, pos.y + 4, 1, 0, Math.PI * 2)
    g.fill()
  }
  // Bar lapar di atas kotak: hijau -> kuning -> merah.
  const warnaBar = maggot.lapar < 50 ? '#66bb6a' : maggot.lapar < 75 ? '#ffb300' : '#e53935'
  g.fillStyle = NAVY_PIL
  rr(g, pos.x - 18, pos.y - 22, 36, 6, 3)
  g.fill()
  g.strokeStyle = 'rgba(255,255,255,0.3)'
  g.lineWidth = 1
  rr(g, pos.x - 18, pos.y - 22, 36, 6, 3)
  g.stroke()
  g.fillStyle = warnaBar
  const lebarIsi = Math.max(0, Math.min(1, maggot.lapar / 100)) * 32
  if (lebarIsi > 0) {
    rr(g, pos.x - 16, pos.y - 20, lebarIsi, 2, 1)
    g.fill()
  }
  // Ikon "!" bila sangat lapar.
  if (maggot.lapar >= 75) {
    g.fillStyle = '#ffd54a'
    g.beginPath()
    g.arc(pos.x + 22, pos.y - 24, 8, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = '#8d6e00'
    g.lineWidth = 1.5
    g.stroke()
    g.fillStyle = '#4e342e'
    g.font = fontLabelCanvas(12)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('!', pos.x + 22, pos.y - 24)
  }
}

/** Tempat Sampah Terpilah: papan nama + 5 bak warna-warni (sistem SMAN 55).
 * Digambar tiap frame di draw() supaya bisa disorot saat pemain dekat. */
function gambarTempatPilah(g: CanvasRenderingContext2D, disorot: boolean, pos: { x: number; y: number }, kecil = false, hanyaLabel = false, opsi: { pixel?: boolean; pemainX?: number; pemainY?: number; jendelaX?: number; vw?: number } = {}) {
  const cx = pos.x
  const cy = pos.y
  const lebarBak = 32
  const gap = 6
  const total = BAK.length * lebarBak + (BAK.length - 1) * gap
  const x0 = cx - total / 2
  // Papan nama di atas barisan bak.
  g.font = kecil ? fontLabelCanvas(12) : fontLabelCanvas(12)
  const label = 'Tempat Sampah Terpilah'
  const lw = g.measureText(label).width
  const cxPapan = opsi.jendelaX !== undefined && opsi.vw !== undefined
    ? Math.max(opsi.jendelaX + lw / 2 + 12, Math.min(opsi.jendelaX + opsi.vw - lw / 2 - 12, cx)) : cx
  const tampilPapan = !opsi.pixel || disorot
  if (tampilPapan) {
  g.fillStyle = NAVY_PIL
  rr(g, cxPapan - lw / 2 - 10, cy - 46, lw + 20, 22, 11)
  g.fill()
  g.strokeStyle = 'rgba(255,255,255,0.35)'
  g.lineWidth = 1
  rr(g, cxPapan - lw / 2 - 10, cy - 46, lw + 20, 22, 11)
  g.stroke()
  g.fillStyle = '#ffffff'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(label, cxPapan, cy - 35)
  }
  // Sorot emas bila pemain dekat (tanda bisa dibuka).
  if (disorot && !hanyaLabel) {
    g.strokeStyle = '#ffd54a'
    g.lineWidth = 3
    g.setLineDash([8, 5])
    rr(g, x0 - 8, cy - 52, total + 16, 112, 12)
    g.stroke()
    g.setLineDash([])
  }
  // 5 bak + nama utuh di bawah tiap bak, dua baris berselang-seling
  // (Organik/Kertas/B3 di baris atas, Anorganik/Residu di bawahnya)
  // supaya nama utuh tidak saling menimpa di layar 360px — singkatan
  // lama terbaca "Org"/"Anorg" menimpa "Kertas" (audit 18 Des sore).
  let x = x0
  let idxBak = 0
  for (const bak of BAK) {
    const barisBawah = idxBak % 2 === 1
    idxBak += 1
    if (!hanyaLabel && opsi.pixel) {
      const namaProp = (['bakOrganik','bakAnorganik','bakKertas','bakResidu','bakB3'] as const)[idxBak - 1]
      gambarBayangan(g, x + lebarBak / 2, cy + 15, 14, 4)
      if (!gambarPropPixel(g, namaProp, x + lebarBak / 2, cy + 16, 0.72)) {
        g.fillStyle = bak.warna; g.fillRect(x, cy - 16, lebarBak, 30)
      }
    } else if (!hanyaLabel) {
    // Bayangan alas di bawah tiap bak supaya bak "menapak".
    gambarBayangan(g, x + lebarBak / 2, cy + 15, 14, 4)
    g.fillStyle = bak.warna
    rr(g, x, cy - 16, lebarBak, 30, 5)
    g.fill()
    g.strokeStyle = 'rgba(0,0,0,0.35)'
    g.lineWidth = 2
    rr(g, x, cy - 16, lebarBak, 30, 5)
    g.stroke()
    // Alur vertikal + kilau supaya bak terbaca sebagai benda berbingkai.
    g.strokeStyle = 'rgba(255,255,255,0.3)'
    g.lineWidth = 1.5
    g.beginPath()
    g.moveTo(x + lebarBak / 2 - 6, cy - 8)
    g.lineTo(x + lebarBak / 2 - 6, cy + 10)
    g.moveTo(x + lebarBak / 2 + 6, cy - 8)
    g.lineTo(x + lebarBak / 2 + 6, cy + 10)
    g.stroke()
    g.fillStyle = 'rgba(255,255,255,0.35)'
    g.fillRect(x + 3, cy - 13, 3, 24)
    // Tutup bak membulat di atas badan.
    g.fillStyle = 'rgba(0,0,0,0.25)'
    rr(g, x + 1, cy - 19, lebarBak - 2, 7, 3)
    g.fill()
    g.strokeStyle = 'rgba(0,0,0,0.35)'
    g.lineWidth = 1.5
    rr(g, x + 1, cy - 19, lebarBak - 2, 7, 3)
    g.stroke()
    }
    // Nama utuh bak di pil gelap; baris bawah dihubungkan garis kecil
    // ke baknya supaya jelas bak mana yang dimaksud.
    // Label bak kontekstual: mode pixel hanya bak terdekat saat pemain dekat.
    const bakTerdekat = opsi.pemainX === undefined ? true
      : Math.abs((x + lebarBak / 2) - opsi.pemainX) === Math.min(...BAK.map((_, i) => Math.abs((x0 + i * (lebarBak + gap) + lebarBak / 2) - (opsi.pemainX ?? 0))))
    if (opsi.pixel && (!disorot || !bakTerdekat)) { x += lebarBak + gap; continue }
    g.font = fontLabelCanvas(11)
    const lebarNamaBak = g.measureText(bak.nama).width
    const labelBakY = barisBawah ? cy + 46 : cy + 26
    if (barisBawah) {
      g.strokeStyle = 'rgba(22,50,79,0.55)'
      g.lineWidth = 1.5
      g.beginPath()
      g.moveTo(x + lebarBak / 2, cy + 15)
      g.lineTo(x + lebarBak / 2, labelBakY - 9)
      g.stroke()
    }
    g.fillStyle = NAVY_PIL
    rr(g, x + lebarBak / 2 - lebarNamaBak / 2 - 4, labelBakY - 8, lebarNamaBak + 8, 16, 8)
    g.fill()
    g.strokeStyle = bak.warna
    g.lineWidth = 1.5
    rr(g, x + lebarBak / 2 - lebarNamaBak / 2 - 4, labelBakY - 8, lebarNamaBak + 8, 16, 8)
    g.stroke()
    g.fillStyle = '#ffffff'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(bak.nama, x + lebarBak / 2, labelBakY)
    x += lebarBak + gap
  }
}

/** Bank Sampah di Kebun: meja hijau berlabel "Bank Sampah" + koin di atasnya.
 * Digambar tiap frame di draw() supaya bisa disorot saat pemain dekat
 * (pola yang sama dengan gambarTempatPilah). Meja 96x30 di titik
 * 'bank-sampah' registry (PETA.kebun). */
function gambarBankSampah(g: CanvasRenderingContext2D, disorot: boolean, pos: { x: number; y: number }, kecil = false) {
  const cx = pos.x
  const cy = pos.y
  const w = 96
  const h = 30
  // Sorot emas bila pemain dekat (tanda bisa dibuka).
  if (disorot) {
    g.strokeStyle = '#ffd54a'
    g.lineWidth = 3
    g.setLineDash([8, 5])
    rr(g, cx - w / 2 - 8, cy - h / 2 - 14, w + 16, h + 28, 12)
    g.stroke()
    g.setLineDash([])
  }
  // Koin di atas meja.
  for (const dx of [-18, 18]) {
    g.fillStyle = '#ffd54a'
    g.strokeStyle = '#8d6e00'
    g.lineWidth = 1.5
    g.beginPath()
    g.arc(cx + dx, cy - h / 2 - 4, 7, 0, Math.PI * 2)
    g.fill()
    g.stroke()
    g.strokeStyle = '#b58900'
    g.lineWidth = 1
    g.beginPath()
    g.arc(cx + dx, cy - h / 2 - 4, 4, 0, Math.PI * 2)
    g.stroke()
    g.fillStyle = 'rgba(255,255,255,0.7)'
    g.beginPath()
    g.arc(cx + dx - 2, cy - h / 2 - 6, 1.5, 0, Math.PI * 2)
    g.fill()
  }
  // Bayangan alas di bawah meja.
  gambarBayangan(g, cx, cy + h / 2 + 3, w / 2, 7)
  // Meja hijau + label.
  g.fillStyle = '#236b4d'
  rr(g, cx - w / 2, cy - h / 2, w, h, 6)
  g.fill()
  g.strokeStyle = 'rgba(0,0,0,0.35)'
  g.lineWidth = 2
  rr(g, cx - w / 2, cy - h / 2, w, h, 6)
  g.stroke()
  // Kilau atas + garis laci supaya meja tidak polos.
  g.fillStyle = 'rgba(255,255,255,0.25)'
  g.fillRect(cx - w / 2 + 4, cy - h / 2 + 3, w - 8, 3)
  g.strokeStyle = 'rgba(0,0,0,0.25)'
  g.lineWidth = 1
  g.beginPath()
  g.moveTo(cx - w / 2 + 6, cy + h / 2 - 7)
  g.lineTo(cx + w / 2 - 6, cy + h / 2 - 7)
  g.stroke()
  g.fillStyle = '#ffffff'
  g.font = kecil ? fontLabelCanvas(12) : fontLabelCanvas(12)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('Bank Sampah', cx, cy + 1)
}

/** Booth Eco-Shop di Kebun: stan hijau berlabel "Eco-Shop" di celah
 * antara kedua bedeng. Digambar tiap frame di draw() supaya bisa disorot
 * saat pemain dekat (pola yang sama dengan gambarBankSampah). Stan
 * 96x24 di titik 'eco-shop' registry (PETA.kebun). */
function gambarBoothEco(g: CanvasRenderingContext2D, disorot: boolean, pos: { x: number; y: number }, kecil = false) {
  const cx = pos.x
  const cy = pos.y
  const w = 96
  const h = 24
  // Sorot emas bila pemain dekat (tanda bisa dibuka).
  if (disorot) {
    g.strokeStyle = '#ffd54a'
    g.lineWidth = 3
    g.setLineDash([8, 5])
    rr(g, cx - w / 2 - 8, cy - h / 2 - 12, w + 16, h + 24, 12)
    g.stroke()
    g.setLineDash([])
  }
  // Atap bergaris hijau-putih di atas stan.
  g.fillStyle = '#236b4d'
  rr(g, cx - w / 2, cy - h / 2 - 10, w, 10, 5)
  g.fill()
  g.fillStyle = '#ffffff'
  for (const dx of [-36, -12, 12, 36]) {
    g.fillRect(cx + dx - 6, cy - h / 2 - 10, 12, 10)
  }
  g.strokeStyle = 'rgba(0,0,0,0.35)'
  g.lineWidth = 2
  rr(g, cx - w / 2, cy - h / 2 - 10, w, 10, 5)
  g.stroke()
  // Bayangan alas di bawah stan.
  gambarBayangan(g, cx, cy + h / 2 + 3, w / 2, 6)
  // Stan hijau + label.
  // Gelombang B: teks putih di atas stan #66bb6a hanya ~2,3:1. Teks gelap
  // #1c2b12 di atas #66bb6a = 6,33:1; warna stan tidak diubah.
  g.fillStyle = '#66bb6a'
  rr(g, cx - w / 2, cy - h / 2, w, h, 6)
  g.fill()
  g.strokeStyle = 'rgba(0,0,0,0.35)'
  g.lineWidth = 2
  rr(g, cx - w / 2, cy - h / 2, w, h, 6)
  g.stroke()
  // Garis papan + kilau atas supaya stan tidak polos.
  g.strokeStyle = 'rgba(0,0,0,0.15)'
  g.lineWidth = 1
  g.beginPath()
  g.moveTo(cx - 32, cy - h / 2 + 4)
  g.lineTo(cx - 32, cy + h / 2 - 4)
  g.moveTo(cx + 32, cy - h / 2 + 4)
  g.lineTo(cx + 32, cy + h / 2 - 4)
  g.stroke()
  g.fillStyle = 'rgba(255,255,255,0.3)'
  g.fillRect(cx - w / 2 + 4, cy - h / 2 + 2, w - 8, 2)
  g.fillStyle = '#1c2b12'
  g.font = kecil ? fontLabelCanvas(12) : fontLabelCanvas(12)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('Eco-Shop', cx, cy + 1)
}

/** Panel Surya di atap gedung zona Panel Surya (peta Taman): deret panel
 * biru dengan garis grid. Digambar ke LAPISAN STATIS (bangunStatis) bila
 * pemain sudah membeli Panel Surya di Eco-Shop — bukan tiap frame di
 * draw(). `pos` = titik 'panel-surya' registry (sudut strip panel,
 * 168x20 di atas dinding deret panel). */
function gambarPanelSurya(g: CanvasRenderingContext2D, pos: { x: number; y: number }) {
  const x = pos.x
  const y = pos.y
  const w = 168
  const h = 20
  g.fillStyle = '#2e7fa8'
  rr(g, x, y, w, h, 4)
  g.fill()
  // Selang-seling sel terang supaya panel terbaca sebagai deret sel.
  g.fillStyle = 'rgba(255,255,255,0.12)'
  for (let i = 0; i < 4; i += 2) {
    g.fillRect(x + (w / 4) * i + 1, y + 1, w / 4 - 2, h - 2)
  }
  g.strokeStyle = '#1f5f7d'
  g.lineWidth = 1.5
  rr(g, x, y, w, h, 4)
  g.stroke()
  g.strokeStyle = 'rgba(255,255,255,0.7)'
  g.lineWidth = 1
  for (let i = 1; i < 4; i++) {
    g.beginPath()
    g.moveTo(x + (w / 4) * i, y + 2)
    g.lineTo(x + (w / 4) * i, y + h - 2)
    g.stroke()
  }
  g.beginPath()
  g.moveTo(x + 2, y + h / 2)
  g.lineTo(x + w - 2, y + h / 2)
  g.stroke()
  // Kilau diagonal di dalam panel.
  g.save()
  rr(g, x, y, w, h, 4)
  g.clip()
  g.strokeStyle = 'rgba(255,255,255,0.35)'
  g.lineWidth = 5
  g.beginPath()
  g.moveTo(x + 28, y + h + 4)
  g.lineTo(x + 52, y - 4)
  g.stroke()
  g.restore()
}

/** Warna tint waktu nyata: pagi hangat, siang netral, sore jingga, malam biru gelap. */
function warnaTintWaktu(): string {
  // Grade sore hangat slice-of-life: emas lembut selalu terasa, lebih
  // kuat pagi/sore, malam tetap biru supaya waktu nyata terbaca.
  const jam = new Date().getHours()
  if (jam >= 5 && jam < 10) return 'rgba(255,196,96,0.16)'
  if (jam >= 10 && jam < 15) return 'rgba(255,214,140,0.09)'
  if (jam >= 15 && jam < 18) return 'rgba(255,140,60,0.18)'
  return 'rgba(20,40,90,0.18)'
}

/** Lapisan latar depan + grade cahaya (kedalaman seperti adegan
 * slice-of-life): tajuk daun menggantung di sudut atas layar, rumput
 * siluet di tepi bawah, gradasi emas diagonal dan vinyet hangat.
 * Digambar sesudah aktor, sebelum label, jadi label tetap terbaca dan
 * HUD/joystick DOM tidak tertutup. Koordinat jendela kamera. */
function gambarLatarDepanSore(
  g: CanvasRenderingContext2D,
  jx: number,
  jy: number,
  vw: number,
  vh: number,
  detik: number,
  reduced: boolean,
  luarRuang: boolean,
): void {
  const jam = new Date().getHours()
  const malam = jam < 5 || jam >= 18
  // Grade menyatu di atas aktor juga (tint lama hanya di bawah aktor).
  const grad = g.createLinearGradient(jx, jy, jx + vw, jy + vh)
  if (malam) {
    grad.addColorStop(0, 'rgba(24,42,92,0.10)')
    grad.addColorStop(1, 'rgba(10,18,48,0.16)')
  } else if (jam >= 15) {
    grad.addColorStop(0, 'rgba(255,196,96,0.10)')
    grad.addColorStop(0.55, 'rgba(255,150,70,0.05)')
    grad.addColorStop(1, 'rgba(120,60,90,0.08)')
  } else {
    grad.addColorStop(0, 'rgba(255,230,160,0.07)')
    grad.addColorStop(1, 'rgba(90,140,90,0.05)')
  }
  g.fillStyle = grad
  g.fillRect(jx, jy, vw, vh)
  // Vinyet hangat lembut di tepi.
  const vinyet = g.createRadialGradient(jx + vw / 2, jy + vh / 2, Math.min(vw, vh) * 0.42, jx + vw / 2, jy + vh / 2, Math.max(vw, vh) * 0.78)
  vinyet.addColorStop(0, 'rgba(40,24,40,0)')
  vinyet.addColorStop(1, malam ? 'rgba(8,12,36,0.30)' : 'rgba(59,42,74,0.20)')
  g.fillStyle = vinyet
  g.fillRect(jx, jy, vw, vh)
  if (!luarRuang) return
  const goyang = reduced ? 0 : Math.sin(detik * 0.7) * 2
  // Tajuk daun sudut atas kiri/kanan, sebagian keluar layar.
  const tajuk = (cx: number, cy: number, arah: number) => {
    const daun: [number, number, number, string][] = [
      [0, 0, 25, 'rgba(30,77,46,0.92)'], [arah * 22, 6, 20, 'rgba(46,107,62,0.92)'], [arah * 9, 18, 18, 'rgba(36,92,54,0.92)'],
      [arah * 39, -5, 16, 'rgba(46,107,62,0.9)'], [arah * 28, 19, 14, 'rgba(63,138,82,0.9)'], [arah * 48, 12, 11, 'rgba(36,92,54,0.88)'],
      [arah * 15, 31, 10, 'rgba(46,107,62,0.88)'],
    ]
    for (const [dx, dy, r, warna] of daun) {
      g.fillStyle = warna
      g.beginPath(); g.arc(cx + dx + goyang * (r / 25), cy + dy, r, 0, Math.PI * 2); g.fill()
    }
    g.fillStyle = 'rgba(255,217,138,0.20)'
    g.beginPath(); g.arc(cx + arah * 26 + goyang, cy + 16, 13, 0, Math.PI * 2); g.fill()
    // Daun menjuntai.
    g.strokeStyle = '#245c36'; g.lineWidth = 3; g.lineCap = 'round'
    for (const dx of [8, 30, 52]) {
      g.beginPath()
      g.moveTo(cx + arah * dx, cy + 22)
      g.quadraticCurveTo(cx + arah * (dx + 3) + goyang, cy + 36, cx + arah * dx + goyang * 1.4, cy + 46)
      g.stroke()
      g.fillStyle = '#3f8a52'
      for (const [ly, lr] of [[30, 4], [38, 4.6], [46, 3.6]] as const) {
        g.beginPath(); g.ellipse(cx + arah * (dx + 3) + goyang * 1.2, cy + ly, lr, lr * 1.5, arah * 0.5, 0, Math.PI * 2); g.fill()
        g.beginPath(); g.ellipse(cx + arah * (dx - 3) + goyang * 1.2, cy + ly + 3, lr * 0.85, lr * 1.3, arah * -0.5, 0, Math.PI * 2); g.fill()
      }
    }
  }
  tajuk(jx - 6, jy - 14, 1)
  tajuk(jx + vw + 6, jy - 18, -1)
  // Rumput siluet tepi bawah, jarang dan pendek supaya joystick bersih.
  g.strokeStyle = malam ? 'rgba(16,40,30,0.6)' : 'rgba(30,77,46,0.38)'
  g.lineWidth = 2.4; g.lineCap = 'round'
  const acak = mulberry32(20261221)
  for (let i = 0; i < 26; i += 1) {
    const gx = jx + acak() * vw
    const tinggi = 6 + acak() * 8
    const miring = (acak() - 0.5) * 7 + goyang * 0.7
    g.beginPath()
    g.moveTo(gx, jy + vh + 2)
    g.quadraticCurveTo(gx + miring * 0.4, jy + vh - tinggi * 0.6, gx + miring, jy + vh - tinggi)
    g.stroke()
  }
}

function gambarNpc(
  g: CanvasRenderingContext2D,
  n: NpcJalan,
  disorot: boolean,
  reduced: boolean,
  adaMisi = false,
  kecil = false,
  senyum = false,
  // Keadaan Magi dari cerita baru (hanya flag aktif): gambarnya berubah,
  // bukan hanya labelnya (D5). null = gambar Magi bawaan.
  tingkatMagi: TingkatMagi | null = null,
  // Jendela dunia yang terlihat kamera: label nama dijepit ke dalamnya
  // supaya tidak terpotong tepi layar HP (audit visual P4).
  jendela?: { x: number; y: number; w: number; h: number },
) {
  const bob = reduced ? 0 : Math.sin(n.fase) * 1.5
  gambarBayangan(g, n.x, n.y + 13, 12, 4)
  if (disorot) {
    g.strokeStyle = '#ffd54a'
    g.lineWidth = 3
    g.beginPath()
    g.arc(n.x, n.y, 22, 0, Math.PI * 2)
    g.stroke()
  }
  g.save()
  g.translate(n.x, n.y + bob)
  if (n.nama === 'Magi') {
    // Larva maggot hijau bulat. Bentuknya mengikuti aspek inovasi
    // cerita baru: lemas = gepeng dan pucat, antena terkulai, mata
    // setengah tertutup; biasa = tunas kecil di kepala; sehat = lebih
    // gemuk, pipi merona, bunga mekar dan kilau di sekelilingnya.
    const lemas = tingkatMagi === 'lemas'
    const sehat = tingkatMagi === 'sehat'
    const skalaX = sehat ? 1.22 : lemas ? 1.08 : 1
    const skalaY = sehat ? 1.14 : lemas ? 0.74 : 1
    g.save()
    g.scale(skalaX, skalaY)
    g.fillStyle = lemas ? WARNA_MAGI.lemas : sehat ? WARNA_MAGI.terang : WARNA_MAGI.badan
    g.beginPath()
    g.ellipse(0, 2, 13, 10, 0, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = lemas ? 'rgba(96,110,60,0.6)' : 'rgba(51,105,30,0.55)'
    g.lineWidth = 1.5
    g.beginPath()
    g.ellipse(0, 2, 13, 10, 0, 0, Math.PI * 2)
    g.stroke()
    // Kilau lembut di sisi kiri.
    g.fillStyle = 'rgba(255,255,255,0.35)'
    g.beginPath()
    g.ellipse(-5, -2, 3, 2, -0.5, 0, Math.PI * 2)
    g.fill()
    // Segmen larva tipis, sama seperti Magi adegan.
    g.strokeStyle = WARNA_MAGI.segmen
    g.lineWidth = 1.6
    g.beginPath()
    g.arc(0, -4, 9, Math.PI * 0.2, Math.PI * 0.8)
    g.stroke()
    g.beginPath()
    g.arc(0, 1, 11, Math.PI * 0.2, Math.PI * 0.8)
    g.stroke()
    // Antena: tegak ceria, terkulai saat lemas.
    const ujungAntenaY = lemas ? -8 : -13
    g.strokeStyle = lemas ? WARNA_MAGI.daunLemas : WARNA_MAGI.daun
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(-4, -6)
    g.quadraticCurveTo(-8, -10, -8, ujungAntenaY)
    g.moveTo(4, -6)
    g.quadraticCurveTo(8, -10, 8, ujungAntenaY)
    g.stroke()
    g.fillStyle = lemas ? WARNA_MAGI.daunLemas : WARNA_MAGI.daun
    g.beginPath()
    g.arc(-8, ujungAntenaY - 1, 2, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.arc(8, ujungAntenaY - 1, 2, 0, Math.PI * 2)
    g.fill()
    // Mata: titik cerah, atau garis setengah tertutup saat lemas.
    if (lemas) {
      g.strokeStyle = '#37474f'
      g.lineWidth = 1.6
      g.beginPath()
      g.moveTo(-6, 0)
      g.lineTo(-2, 0)
      g.moveTo(2, 0)
      g.lineTo(6, 0)
      g.stroke()
    } else {
      g.fillStyle = '#212121'
      g.beginPath()
      g.arc(-4, 0, sehat ? 2.1 : 1.8, 0, Math.PI * 2)
      g.fill()
      g.beginPath()
      g.arc(4, 0, sehat ? 2.1 : 1.8, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = 'rgba(255,255,255,0.9)'
      g.beginPath()
      g.arc(-4.6, -0.7, 0.6, 0, Math.PI * 2)
      g.fill()
      g.beginPath()
      g.arc(3.4, -0.7, 0.6, 0, Math.PI * 2)
      g.fill()
    }
    if (sehat) {
      // Pipi merona + bunga mekar di kepala.
      g.fillStyle = 'rgba(255,130,115,0.55)'
      g.beginPath()
      g.arc(-8, 3.5, 2.4, 0, Math.PI * 2)
      g.fill()
      g.beginPath()
      g.arc(8, 3.5, 2.4, 0, Math.PI * 2)
      g.fill()
      for (let i = 0; i < 5; i++) {
        const sudut = (i / 5) * Math.PI * 2 - Math.PI / 2
        g.fillStyle = '#f8bbd0'
        g.beginPath()
        g.ellipse(Math.cos(sudut) * 4.4, -13 + Math.sin(sudut) * 4.4, 3.4, 2.4, sudut, 0, Math.PI * 2)
        g.fill()
      }
      g.fillStyle = '#f2b705'
      g.beginPath()
      g.arc(0, -13, 2.8, 0, Math.PI * 2)
      g.fill()
    } else if (tingkatMagi === 'biasa') {
      // Tunas kecil: batang + dua daun.
      g.strokeStyle = WARNA_MAGI.daun
      g.lineWidth = 1.8
      g.beginPath()
      g.moveTo(0, -8)
      g.lineTo(0, -13)
      g.stroke()
      g.fillStyle = WARNA_MAGI.terang
      g.beginPath()
      g.ellipse(-3.4, -14, 3.6, 2, -0.6, 0, Math.PI * 2)
      g.fill()
      g.beginPath()
      g.ellipse(3.4, -14, 3.6, 2, 0.6, 0, Math.PI * 2)
      g.fill()
    }
    g.restore()
    if (sehat && !reduced) {
      // Kilau bintang kecil mengelilingi Magi sehat.
      g.fillStyle = '#ffd54a'
      for (const [dx, dy] of [[-19, -8], [19, -12], [16, 6]] as const) {
        g.beginPath()
        g.moveTo(dx, dy - 4)
        g.lineTo(dx + 1.4, dy - 1.4)
        g.lineTo(dx + 4, dy)
        g.lineTo(dx + 1.4, dy + 1.4)
        g.lineTo(dx, dy + 4)
        g.lineTo(dx - 1.4, dy + 1.4)
        g.lineTo(dx - 4, dy)
        g.lineTo(dx - 1.4, dy - 1.4)
        g.closePath()
        g.fill()
      }
    }
  } else if (n.nama === 'Pak Plastik') {
    // Botol plastik putih.
    g.fillStyle = 'rgba(255,255,255,0.92)'
    rr(g, -8, -12, 16, 24, 6)
    g.fill()
    g.strokeStyle = '#90a4ae'
    g.lineWidth = 1.5
    rr(g, -8, -12, 16, 24, 6)
    g.stroke()
    // Kilau vertikal di sisi kiri botol (terpotong pita label biru di
    // tengah — seperti pantulan pada botol sungguhan).
    g.fillStyle = 'rgba(255,255,255,0.55)'
    rr(g, -6, -10, 3, 18, 1.5)
    g.fill()
    g.fillStyle = '#2e7fa8'
    g.fillRect(-3.5, -19, 7, 7)
    g.fillRect(-8, -1, 16, 6)
    g.fillStyle = '#37474f'
    g.beginPath()
    g.arc(-3, -7, 1.5, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.arc(3, -7, 1.5, 0, Math.PI * 2)
    g.fill()
  } else {
    // Orang: kaki celana + sepatu, badan warna khas, lengan bergoyang
    // halus mengikuti fase jalan, lalu kepala (sudut membulat + garis
    // tepi halus, seperti chibi pemain). Ciri khas tiap NPC tetap.
    const ayun = reduced ? 0 : Math.sin(n.fase) * 2.2
    // Identitas tokoh bernama dari tabel bersama (sama dengan adegan):
    // kulit/rambut/hijab tidak diacak benih nama lagi. NPC tanpa entri
    // tabel tetap memakai variasi palet benih nama.
    const idTokoh = identitasTokoh(n.nama)
    const npcPerempuan = ['Kak Dara', 'Kak Lala', 'Kak Naya', 'Mbak Dewi'].includes(n.nama)
    const PALET_KULIT_NPC = ['#ffe0bd', '#ffd9b3', '#f1c27d', '#e0ac69', '#c68642']
    const PALET_RAMBUT_NPC = ['#4e342e', '#212121', '#6d4c41', '#37474f', '#8d6e63']
    let benihNpc = 0
    for (const ch of n.nama) benihNpc = (benihNpc * 31 + ch.charCodeAt(0)) % 997
    const kulitNpc = idTokoh?.kulit ?? PALET_KULIT_NPC[benihNpc % PALET_KULIT_NPC.length]
    const rambutNpc = idTokoh?.rambut ?? PALET_RAMBUT_NPC[benihNpc % PALET_RAMBUT_NPC.length]
    // Kaki celana + sepatu (digambar sebelum badan). Warna celana sama
    // dengan adegan untuk semua NPC.
    g.fillStyle = '#33475e'
    rr(g, -7, 8 + ayun * 0.35, 5, 8, 2)
    g.fill()
    rr(g, 2, 8 - ayun * 0.35, 5, 8, 2)
    g.fill()
    g.fillStyle = '#26301f'
    rr(g, -7.6, 14.6 + ayun * 0.35, 6, 2.6, 1.2)
    g.fill()
    rr(g, 1.6, 14.6 - ayun * 0.35, 6, 2.6, 1.2)
    g.fill()
    g.fillStyle = n.warna
    rr(g, -10, -4, 20, 16, 8)
    g.fill()
    g.strokeStyle = 'rgba(38,48,31,0.3)'
    g.lineWidth = 1.5
    rr(g, -10, -4, 20, 16, 8)
    g.stroke()
    // Ciri badan per tokoh, sama dengan adegan.
    if (n.nama === 'Kang Kantin') {
      // Celemek krem (bukan putih persegi lagi).
      g.fillStyle = '#fdf6e3'
      g.beginPath()
      g.moveTo(-6, -1)
      g.lineTo(6, -1)
      g.lineTo(7.5, 11)
      g.lineTo(-7.5, 11)
      g.closePath()
      g.fill()
    }
    if (n.nama === 'Bu Sari') {
      // Celemek biru bermedalion emas.
      g.fillStyle = '#2e7fa8'
      g.beginPath()
      g.moveTo(-6, -1)
      g.lineTo(6, -1)
      g.lineTo(7.5, 11)
      g.lineTo(-7.5, 11)
      g.closePath()
      g.fill()
      g.fillStyle = '#ffd75e'
      g.beginPath()
      g.arc(0, 4, 2.2, 0, Math.PI * 2)
      g.fill()
    }
    if (n.nama === 'Dimas') {
      // Selempang cokelat + tas biru.
      g.strokeStyle = '#8a5a3b'
      g.lineWidth = 3.2
      g.lineCap = 'round'
      g.beginPath()
      g.moveTo(-7, -2)
      g.lineTo(7, 9)
      g.stroke()
      g.fillStyle = '#2e7fa8'
      rr(g, 4.5, 6, 7.5, 6.5, 2)
      g.fill()
    }
    // Lengan warna baju NPC mengayun berlawanan + tangan kulit.
    g.fillStyle = n.warna
    rr(g, -13, -2 - ayun * 0.4, 4, 10, 2)
    g.fill()
    rr(g, 9, -2 + ayun * 0.4, 4, 10, 2)
    g.fill()
    g.fillStyle = kulitNpc
    g.beginPath()
    g.arc(-11, 8.6 - ayun * 0.4, 2, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.arc(11, 8.6 + ayun * 0.4, 2, 0, Math.PI * 2)
    g.fill()
    if (n.nama === 'Kak Naya') {
      // Senter kuning di tangan kanan.
      g.fillStyle = '#f2b705'
      rr(g, 9.5, 6.5 + ayun * 0.4, 3.4, 6, 1.4)
      g.fill()
      g.fillStyle = '#ffe89a'
      g.beginPath()
      g.arc(11.2, 5.8 + ayun * 0.4, 1.9, 0, Math.PI * 2)
      g.fill()
    }
    // Kepala + garis tepi hangat tipis.
    g.fillStyle = kulitNpc
    g.beginPath()
    g.arc(0, -13, 10, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = 'rgba(90,70,50,0.4)'
    g.lineWidth = 1.2
    g.beginPath()
    g.arc(0, -13, 10, 0, Math.PI * 2)
    g.stroke()
    if (idTokoh?.hijab) {
      // Hijab ramping sampai dada, warna dari tabel identitas (Sinta
      // biru muda, Mbak Rani kuning) — sama dengan adegan.
      g.fillStyle = idTokoh.hijab
      g.beginPath()
      g.arc(0, -13, 11.5, Math.PI, 0)
      g.lineTo(8, 7)
      g.lineTo(-8, 7)
      g.closePath()
      g.fill()
      // Wajah di dalam hijab.
      g.fillStyle = kulitNpc
      g.beginPath()
      g.arc(0, -12, 8.4, 0, Math.PI * 2)
      g.fill()
    } else if (n.nama === 'Pak Kebun') {
      // Caping anyaman + janggut abu, sama dengan adegan.
      g.fillStyle = '#9a9a9a'
      g.beginPath()
      g.arc(0, -9.5, 7, Math.PI * 0.12, Math.PI * 0.88)
      g.closePath()
      g.fill()
      g.fillStyle = '#c98a2e'
      g.beginPath()
      g.ellipse(0, -18, 14.5, 4, 0, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#e0aa4e'
      g.beginPath()
      g.arc(0, -19, 7.5, Math.PI, 0)
      g.fill()
    } else {
      g.fillStyle = rambutNpc
      g.beginPath()
      g.arc(0, -14, 10, Math.PI, 0)
      g.fill()
      // Rambut panjang di sisi kepala (Kak Naya dan NPC perempuan lain
      // tanpa hijab/sanggul).
      if (npcPerempuan) {
        rr(g, -10.5, -17, 3.5, 14, 1.5)
        g.fill()
        rr(g, 7, -17, 3.5, 14, 1.5)
        g.fill()
      }
      // Sanggul Ibu/Bu Sari.
      if (n.nama === 'Ibu' || n.nama === 'Bu Sari') {
        g.beginPath()
        g.arc(0, -23.5, 4.4, 0, Math.PI * 2)
        g.fill()
      }
    }
    // Ciri kepala tambahan di atas rambut/hijab.
    if (n.nama === 'Kang Kantin') {
      // Ikat kepala merah.
      g.fillStyle = '#a13b3b'
      rr(g, -10, -22.5, 20, 5, 2.5)
      g.fill()
      g.beginPath()
      g.arc(10, -20, 2.6, 0, Math.PI * 2)
      g.fill()
    }
    if (n.nama === 'Kak Raka' || n.nama === 'Raka') {
      // Topi navy miring, sama dengan Raka Bab 1.
      g.save()
      g.translate(0, -17)
      g.rotate(-0.16)
      g.fillStyle = '#16324f'
      g.beginPath()
      g.arc(0, 0, 10.5, Math.PI, 0)
      g.fill()
      rr(g, 4, -1.5, 11, 3.4, 1.7)
      g.fill()
      g.restore()
    }
    g.fillStyle = '#26301f'
    g.beginPath()
    g.arc(-3.5, -12, 1.4, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.arc(3.5, -12, 1.4, 0, Math.PI * 2)
    g.fill()
    // Kilau mata (gaya chibi detail).
    g.fillStyle = 'rgba(255,255,255,0.9)'
    g.beginPath()
    g.arc(-3.9, -12.5, 0.55, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.arc(3.1, -12.5, 0.55, 0, Math.PI * 2)
    g.fill()
    if (n.nama === 'Sinta') {
      // Kacamata, sama dengan adegan Bab 5.
      g.strokeStyle = '#16324f'
      g.lineWidth = 1.3
      g.beginPath()
      g.arc(-3.5, -12, 3.4, 0, Math.PI * 2)
      g.stroke()
      g.beginPath()
      g.arc(3.5, -12, 3.4, 0, Math.PI * 2)
      g.stroke()
    }
    // Pipi merona tipis.
    g.fillStyle = 'rgba(255,130,115,0.5)'
    g.beginPath()
    g.arc(-6.5, -9, 1.8, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.arc(6.5, -9, 1.8, 0, Math.PI * 2)
    g.fill()
  }
  // Senyum tipis permanen saat tidak diajak bicara; saat diajak bicara,
  // blok R7 di bawah menggambar senyum yang lebih lebar.
  if (!senyum) {
    const mulutKecilY = n.nama === 'Magi' ? 4 : n.nama === 'Pak Plastik' ? -2 : -8
    g.strokeStyle = '#212121'
    g.lineWidth = 1.2
    g.beginPath()
    if (n.nama === 'Magi' && tingkatMagi === 'lemas') {
      g.moveTo(-2.5, mulutKecilY + 2)
      g.lineTo(2.5, mulutKecilY + 2)
    } else {
      g.arc(0, mulutKecilY, 2.5, Math.PI * 0.15, Math.PI * 0.85)
    }
    g.stroke()
  }
  // R7: NPC yang sedang diajak bicara tersenyum — mulut melengkung di
  // bawah mata (posisi mulut mengikuti bentuk tokoh: Magi di y 4, Pak
  // Plastik di y -2, manusia di y -7).
  if (senyum) {
    const mulutY = n.nama === 'Magi' ? 4 : n.nama === 'Pak Plastik' ? -2 : -7
    g.strokeStyle = '#212121'
    g.lineWidth = 1.5
    g.beginPath()
    g.arc(0, mulutY, 4, Math.PI * 0.15, Math.PI * 0.85)
    g.stroke()
  }
  // Badan NPC di luar jendela kamera: labelnya ikut disembunyikan,
  // bukan dijepit ke tepi tanpa badan (membingungkan).
  if (
    jendela &&
    (n.x < jendela.x - 20 ||
      n.x > jendela.x + jendela.w + 20 ||
      n.y < jendela.y - 30 ||
      n.y > jendela.y + jendela.h + 20)
  ) {
    g.restore()
    return
  }
  // Label nama di pil navy (terbaca di atas rumput, jalan, dan elemen
  // Sekolah Hidup; halo saja kalah oleh latar ramai). Pusat pil
  // dijepit ke jendela kamera supaya label NPC di tepi peta tidak
  // terpotong layar; tanda "!" ikut bergeser bersamanya.
  g.font = fontLabelCanvas(kecil ? 12 : 12.5)
  const lebarNama = g.measureText(n.nama).width
  const setengahPil = lebarNama / 2 + 7
  let geserLabelX = 0
  let geserLabelY = 0
  if (jendela) {
    const pusatMin = jendela.x + setengahPil + 4
    const pusatMaks = jendela.x + jendela.w - setengahPil - 4
    geserLabelX = Math.max(pusatMin, Math.min(pusatMaks, n.x)) - n.x
    geserLabelY = Math.max(0, jendela.y + 4 - (n.y + bob - 40))
  }
  g.fillStyle = NAVY_PIL
  rr(g, geserLabelX - setengahPil, -40 + geserLabelY, lebarNama + 14, 18, 9)
  g.fill()
  g.strokeStyle = 'rgba(255,255,255,0.4)'
  g.lineWidth = 1
  rr(g, geserLabelX - setengahPil, -40 + geserLabelY, lebarNama + 14, 18, 9)
  g.stroke()
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = '#ffffff'
  g.fillText(n.nama, geserLabelX, -30.5 + geserLabelY)
  // Tanda "!" di atas NPC yang punya misi tersedia.
  if (adaMisi) {
    g.fillStyle = '#ffd54a'
    g.beginPath()
    g.arc(geserLabelX, -52 + geserLabelY, 9, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = '#8d6e00'
    g.lineWidth = 1.5
    g.stroke()
    g.fillStyle = '#4e342e'
    g.font = fontLabelCanvas(12.5)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('!', geserLabelX, -52 + geserLabelY)
  }
  g.restore()
}


/**
 * Sekolah yang Hidup (D6): keadaan aspek lokasi ini terlihat dari
 * ELEMEN di tanah peta, bukan tint menyeluruh + label di koordinat
 * dunia yang bisa di luar kamera. Label kondisinya sendiri kini baris
 * tetap di kartu HUD (hud-dunia.tsx), selalu terlihat.
 *
 * - kumuh: genangan keruh, sampah kertas/botol berserakan, bercak
 *   tanah kering retak, tanaman layu cokelat.
 * - biasa: sedikit bunga dan rumput segar, satu genangan bening kecil.
 * - asri: petak bunga warna-warni di tepi, semak berbunga, kupu-kupu
 *   beterbangan, kilau bintang, dan bendera segitiga warna-warni
 *   membentang (di Kantin: pot tanaman + bendera di dalam ruang).
 *
 * Posisi acak-tapi-tetap per peta (benih dari id peta) dan digambar di
 * bawah aktor/bak/NPC; pil label titik digambar sesudah aktor jadi
 * tidak pernah tertutup elemen ini. Animasi ringan dan berhenti saat
 * reduced motion.
 */
function gambarSekolahHidup(
  g: CanvasRenderingContext2D,
  peta: PetaDunia,
  kondisi: 'kumuh' | 'biasa' | 'asri',
  t: number,
  reduced: boolean,
) {
  const benih = 20261214 + [...peta.id].reduce((a, ch) => a + ch.charCodeAt(0) * 7, 0)
  const acak = mulberry32(benih)
  const titikTanah = (margin: number) => ({
    x: margin + acak() * (peta.lebar - margin * 2),
    y: margin + acak() * (peta.tinggi - margin * 2),
  })
  const detik = t / 1000

  if (kondisi === 'kumuh') {
    // Bercak tanah kering retak.
    for (let i = 0; i < 7; i++) {
      const { x, y } = titikTanah(60)
      g.fillStyle = 'rgba(141, 110, 80, 0.35)'
      g.beginPath()
      g.ellipse(x, y, 26 + acak() * 20, 11 + acak() * 7, acak() * 0.6, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = 'rgba(93, 64, 55, 0.55)'
      g.lineWidth = 1.4
      g.beginPath()
      g.moveTo(x - 14, y)
      g.lineTo(x - 4, y + 3)
      g.lineTo(x + 5, y - 2)
      g.lineTo(x + 15, y + 2)
      g.stroke()
    }
    // Genangan keruh kecokelatan.
    for (let i = 0; i < 4; i++) {
      const { x, y } = titikTanah(80)
      g.fillStyle = 'rgba(107, 93, 73, 0.55)'
      g.beginPath()
      g.ellipse(x, y, 30 + acak() * 16, 10 + acak() * 5, 0, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = 'rgba(160, 140, 105, 0.5)'
      g.beginPath()
      g.ellipse(x - 8, y - 2, 12, 4, 0, 0, Math.PI * 2)
      g.fill()
    }
    // Sampah berserakan: kertas kusut, botol rebah, kaleng.
    for (let i = 0; i < 12; i++) {
      const { x, y } = titikTanah(46)
      const jenis = i % 3
      if (jenis === 0) {
        g.fillStyle = '#e8e0cc'
        g.strokeStyle = 'rgba(120,100,70,0.7)'
        g.lineWidth = 1
        g.beginPath()
        g.arc(x, y, 5, 0, Math.PI * 2)
        g.fill()
        g.stroke()
      } else if (jenis === 1) {
        g.save()
        g.translate(x, y)
        g.rotate(acak() * Math.PI)
        g.fillStyle = 'rgba(190, 220, 235, 0.9)'
        rr(g, -8, -3, 16, 6, 3)
        g.fill()
        g.fillStyle = '#a13b3b'
        g.fillRect(-2, -3, 4, 6)
        g.restore()
      } else {
        g.fillStyle = '#90a4ae'
        rr(g, x - 4, y - 5, 8, 10, 2)
        g.fill()
        g.fillStyle = '#607d8b'
        g.fillRect(x - 4, y - 1, 8, 2)
      }
    }
    // Tanaman layu cokelat di tepi.
    for (let i = 0; i < 8; i++) {
      const x = 36 + acak() * (peta.lebar - 72)
      const y = i % 2 === 0 ? 34 + acak() * 22 : peta.tinggi - 34 - acak() * 22
      g.strokeStyle = '#8d6e63'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(x - 6, y - 10, x - 11, y - 7)
      g.moveTo(x, y)
      g.quadraticCurveTo(x + 2, y - 12, x + 8, y - 10)
      g.stroke()
    }
    return
  }

  // biasa + asri berbagi bunga/rumput; asri jauh lebih ramai.
  const jumlahBunga = kondisi === 'asri' ? 26 : 8
  const warnaBunga = ['#ef6c9c', '#f2b705', '#ffffff', '#7ec8e8', '#c39bd3']
  for (let i = 0; i < jumlahBunga; i++) {
    const { x, y } = titikTanah(40)
    g.strokeStyle = '#4d8a4f'
    g.lineWidth = 1.6
    g.beginPath()
    g.moveTo(x, y + 5)
    g.lineTo(x, y - 2)
    g.stroke()
    g.fillStyle = warnaBunga[i % warnaBunga.length]
    for (const [dx, dy] of [[-3.4, 0], [3.4, 0], [0, -3.4], [0, 3.4]] as const) {
      g.beginPath()
      g.arc(x + dx, y - 4 + dy, 2.6, 0, Math.PI * 2)
      g.fill()
    }
    g.fillStyle = '#f2b705'
    g.beginPath()
    g.arc(x, y - 4, 2, 0, Math.PI * 2)
    g.fill()
  }
  // Rumpun rumput segar.
  g.strokeStyle = kondisi === 'asri' ? '#57a047' : '#7fb95c'
  g.lineWidth = 2
  for (let i = 0; i < (kondisi === 'asri' ? 22 : 10); i++) {
    const { x, y } = titikTanah(36)
    g.beginPath()
    g.moveTo(x - 4, y)
    g.quadraticCurveTo(x - 6, y - 8, x - 9, y - 10)
    g.moveTo(x, y)
    g.quadraticCurveTo(x, y - 9, x + 2, y - 12)
    g.moveTo(x + 4, y)
    g.quadraticCurveTo(x + 6, y - 8, x + 9, y - 10)
    g.stroke()
  }
  if (kondisi === 'biasa') {
    // Satu genangan bening kecil dengan riak.
    const { x, y } = titikTanah(120)
    g.fillStyle = 'rgba(126, 200, 232, 0.5)'
    g.beginPath()
    g.ellipse(x, y, 30, 10, 0, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = 'rgba(255,255,255,0.75)'
    g.lineWidth = 1.6
    const riak = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(detik * 2)
    g.beginPath()
    g.ellipse(x, y, 8 + riak * 10, 3 + riak * 3, 0, 0, Math.PI * 2)
    g.stroke()
    return
  }

  // ---- asri: semak berbunga di tepi, bendera, kupu-kupu, kilau ----
  for (let i = 0; i < 7; i++) {
    const x = 52 + i * ((peta.lebar - 104) / 6) + (acak() - 0.5) * 22
    const y = i % 2 === 0 ? 40 : peta.tinggi - 40
    gambarBayangan(g, x, y + 12, 22, 6)
    g.fillStyle = '#3e7d3a'
    g.beginPath()
    g.arc(x - 13, y + 2, 14, 0, Math.PI * 2)
    g.arc(x + 13, y + 2, 14, 0, Math.PI * 2)
    g.arc(x, y - 7, 17, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = '#57a047'
    g.beginPath()
    g.arc(x - 5, y - 10, 9, 0, Math.PI * 2)
    g.fill()
    for (let j = 0; j < 5; j++) {
      g.fillStyle = warnaBunga[(i + j) % warnaBunga.length]
      g.beginPath()
      g.arc(x - 14 + acak() * 28, y - 14 + acak() * 20, 2.8, 0, Math.PI * 2)
      g.fill()
    }
  }
  // Bendera segitiga warna-warni membentang di atas, bergoyang pelan.
  const warnaBendera = ['#2e7fa8', '#f2b705', '#ef6c9c', '#4d8a4f', '#ee964b']
  for (const yAtas of [64, peta.tinggi - 92]) {
    g.strokeStyle = 'rgba(22, 50, 79, 0.55)'
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(28, yAtas)
    g.quadraticCurveTo(peta.lebar / 2, yAtas + 34, peta.lebar - 28, yAtas)
    g.stroke()
    const jumlah = 13
    for (let i = 0; i < jumlah; i++) {
      const k = (i + 0.5) / jumlah
      const x = 28 + k * (peta.lebar - 56)
      const y = yAtas + 2 * (1 - k) * k * 34
      const goyang = reduced ? 0 : Math.sin(detik * 2.4 + i * 0.9) * 2.4
      g.fillStyle = warnaBendera[i % warnaBendera.length]
      g.beginPath()
      g.moveTo(x - 9, y)
      g.lineTo(x + 9, y)
      g.lineTo(x + goyang, y + 17)
      g.closePath()
      g.fill()
    }
  }
  // Kupu-kupu: dua sayap mengepak, melayang mengelilingi bunga.
  for (let i = 0; i < 3; i++) {
    const pusatX = peta.lebar * (0.24 + i * 0.26)
    const pusatY = peta.tinggi * (0.32 + (i % 2) * 0.3)
    const x = pusatX + (reduced ? 0 : Math.sin(detik * 0.7 + i * 2.1) * 42)
    const y = pusatY + (reduced ? 0 : Math.cos(detik * 1.1 + i * 1.7) * 20)
    const kepak = reduced ? 0.7 : 0.45 + 0.55 * Math.abs(Math.sin(detik * 9 + i * 2))
    g.fillStyle = warnaBunga[i % warnaBunga.length]
    g.beginPath()
    g.ellipse(x - 5 * kepak, y - 2, 6 * kepak, 4.4, -0.5, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.ellipse(x + 5 * kepak, y - 2, 6 * kepak, 4.4, 0.5, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = '#37474f'
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(x, y - 5)
    g.lineTo(x, y + 5)
    g.stroke()
  }
  // Kilau bintang sesekali di atas petak bunga.
  if (!reduced) {
    g.fillStyle = '#ffe89a'
    for (let i = 0; i < 6; i++) {
      const { x, y } = titikTanah(70)
      const skala = 0.5 + 0.5 * Math.sin(detik * 3 + i * 1.9)
      if (skala < 0.35) continue
      const r = 3 + skala * 4
      g.beginPath()
      g.moveTo(x, y - r)
      g.lineTo(x + r * 0.32, y - r * 0.32)
      g.lineTo(x + r, y)
      g.lineTo(x + r * 0.32, y + r * 0.32)
      g.lineTo(x, y + r)
      g.lineTo(x - r * 0.32, y + r * 0.32)
      g.lineTo(x - r, y)
      g.lineTo(x - r * 0.32, y - r * 0.32)
      g.closePath()
      g.fill()
    }
  }
}

// ---------------------------------------------------------------- komponen ----

/** Sekolah Hidup (Fase 3, hanya flag misi baru): aspek yang keadaan
 * visualnya mengikuti lokasi peta ini. */
const ASPEK_PETA_BARU: Partial<Record<PetaId, (typeof INFO_ASPEK)[number]['id']>> = {
  gerbang: 'bersih',
  kantin: 'sampah',
  maggot: 'inovasi',
  kebun: 'hijau',
  taman: 'air',
}

export function Jelajah({
  petaId,
  masuk,
  onPindahPeta,
  onPlayChapter,
  onPlayTugas,
  onPlayTangkap,
  onPlayKuis,
  onPlayTrashketball,
  onOpenPanduan,
  mintaPanduanPeta,
  onOpenToko,
  onOpenEcoShop,
  onPulang,
  titikBaru = false,
  onMasukTitikBaru,
}: {
  /** Peta canvas yang sedang dibuka (bukan 'rumah'). */
  petaId: PetaId
  /** Titik masuk di peta ini (dari portal tujuan); null = spawn peta. */
  masuk: { x: number; y: number } | null
  /** Pindah ke peta lain lewat portal (tujuan + titik masuknya). */
  onPindahPeta: (peta: PetaId, masuk: { x: number; y: number }) => void
  onPlayChapter: (chapterId: ChapterId) => void
  onPlayTugas: (tugasId: TugasKaderId) => void
  /** Buka game arkade Tangkap Sampah (lewat NPC Kak Yoga). */
  onPlayTangkap: () => void
  /** Buka game arkade Kuis Adiwiyata (lewat NPC Kak Dara). */
  onPlayKuis: () => void
  /** Buka game arkade Trashketball (lewat NPC Kak Bimo). */
  onPlayTrashketball: () => void
  /** Buka panduan Cara Bermain (overlay dari runner). */
  onOpenPanduan: () => void
  /** Sinyal buka dialog panduan peta dari menu runner (naik tiap kali
   * item "Panduan peta" dipilih); 0 = belum pernah diminta. */
  mintaPanduanPeta: number
  /** Buka Toko Kantin (lewat dialog Kang Kantin / Mbak Dewi). */
  onOpenToko: () => void
  /** Buka Toko Kantin langsung di seksi Eco-Shop (lewat Booth Eco-Shop
   * di Kebun). */
  onOpenEcoShop: () => void
  /** Kembali ke Rumah lewat portal Jalan Pulang. */
  onPulang: () => void
  /** Rombak misi Fase 3: tampilkan titik bab/misi tambahan/Hari
   * Penilaian cerita baru di peta (hanya bila feature flag misi baru
   * aktif; aktif secara bawaan sejak rilis Fase 4, dan saat rollback
   * ?misi-baru=0 / env NEXT_PUBLIC_MISI_BARU=0 titiknya tidak tampil
   * sama sekali). */
  titikBaru?: boolean
  /** Masuk bab/misi tambahan/Hari Penilaian dari titiknya di peta. */
  onMasukTitikBaru?: (titik: TitikBaru) => void
}) {
  const { save, dispatch } = useCampaign()
  /** Peta aktif dari registry; petaRef dipakai loop utama (efek []) supaya
   * selalu membaca peta terbaru tanpa memasang ulang loop. */
  const peta = PETA[petaId]
  const petaRef = useRef(peta)
  petaRef.current = peta
  /** Titik interaksi di peta ini (undefined bila peta tidak punya titik
   * itu — mis. 'pilah' hanya ada di Gerbang). Dipakai handler pointer
   * (render segar); loop utama memakai cariTitik(petaRef.current, ...). */
  const pilahPos = cariTitik(peta, 'pilah')
  const bankPos = cariTitik(peta, 'bank-sampah')
  const ecoPos = cariTitik(peta, 'eco-shop')
  const kotakPos = cariTitik(peta, 'kotak-maggot')
  const [toast, setToast] = useState<string | null>(null)
  const [dialogNpc, setDialogNpc] = useState<NpcDunia | null>(null)
  const [dialogIdx, setDialogIdx] = useState(0)
  /** Keadaan dialog NPC (perbaikan HP 14 Des 2026): satu keadaan, satu
   * aksi utama — 'baca' baris dialog, 'pilih' pertanyaan jawaban NPC,
   * 'pilih-cerita' titik pilihan cerita, 'aksi' balasan + tombol utama.
   * Isi tidak lagi bertumpuk dalam satu kartu. */
  const [faseDialog, setFaseDialog] = useState<'baca' | 'pilih' | 'pilih-cerita' | 'aksi'>('baca')
  const [nearby, setNearby] = useState<NpcDunia | null>(null)
  const [dekatInteraksi, setDekatInteraksi] = useState<InteraksiDunia | null>(null)
  const [dekatKucing, setDekatKucing] = useState<{ id: string; nama: string; x: number; y: number } | null>(null)
  const dudukRef = useRef(false)
  const dekatInteraksiRef = useRef<string | null>(null)
  const dekatKucingRef = useRef<string | null>(null)
  const [rodaEmote, setRodaEmote] = useState(false)
  const [emoteAktif, setEmoteAktif] = useState<EmoteId | null>(null)
  const [kurangiEfek, setKurangiEfek] = useState(false)
  const emoteRef = useRef<{ id: EmoteId; mulai: number } | null>(null)
  const interaksiRef = useRef<{ id: EmoteId; mulai: number } | null>(null)
  const diamSejakRef = useRef(0)
  const kurangiEfekRef = useRef(false)
  kurangiEfekRef.current = kurangiEfek
  useEffect(() => {
    try { setKurangiEfek(window.localStorage.getItem('aia-kurangi-efek') === '1') } catch { /* abaikan */ }
  }, [])
  /** Portal yang sedang diinjak pemain (null bila tidak ada) — tombol
   * pindah tampil. Portal eksplisit, bukan jalan-masuk otomatis. */
  const [dekatPortal, setDekatPortal] = useState<PortalPeta | null>(null)
  /** Dialog pilah di Tempat Sampah Terpilah (bukan dialog NPC). */
  const [dialogPilah, setDialogPilah] = useState(false)
  /** Jenis sampah yang dipilih di dialog pilah (null = belum pilih). */
  /** Item yang dipilih di dialog pilah (slug ikon, mis. 'kulit-pisang'). */
  const [itemDipilih, setItemDipilih] = useState<string | null>(null)
  /** Umpan balik Magi 1 kalimat setelah pilah benar/salah (null = belum ada). */
  const [pesanPilah, setPesanPilah] = useState<{ jenis: 'benar' | 'salah'; teks: string } | null>(null)
  /** true bila pemain berdiri dekat Tempat Sampah Terpilah. */
  const [dekatPilah, setDekatPilah] = useState(false)
  /** Dialog Bank Sampah di Kebun (bukan dialog NPC). */
  const [dialogBank, setDialogBank] = useState(false)
  /** true bila pemain berdiri dekat Bank Sampah. */
  const [dekatBank, setDekatBank] = useState(false)
  /** true bila pemain berdiri dekat Booth Eco-Shop di Kebun. */
  const [dekatEco, setDekatEco] = useState(false)
  /** Titik cerita baru yang sedang dekat dengan pemain (flag aktif). */
  const [dekatTitikBaru, setDekatTitikBaru] = useState<TitikBaru | null>(null)
  // Audit playtest 17 Des 2026: banner petunjuk Magi hanya sementara,
  // hilang sendiri sesudah 9 detik supaya tidak menutupi tokoh/label.
  const [bannerMagiSelesai, setBannerMagiSelesai] = useState(false)
  useEffect(() => {
    const id = window.setTimeout(() => setBannerMagiSelesai(true), 9000)
    return () => window.clearTimeout(id)
  }, [])
  /** Kejadian dadakan 30 detik yang sedang tampil (flag aktif, tanpa
   * hadiah). Null bila tidak ada. */
  const [kejadian, setKejadian] = useState<KejadianDadakan | null>(null)
  const [pesanKejadian, setPesanKejadian] = useState<string | null>(null)
  /** Kejadian yang sudah diselesaikan di kunjungan peta ini: tidak
   * muncul lagi mengganggu tanpa perubahan keadaan. */
  const kejadianSelesaiRef = useRef<Set<string>>(new Set())
  const kejadianRef = useRef<KejadianDadakan | null>(null)
  kejadianRef.current = kejadian
  const dialogTerbukaRef = useRef(false)
  dialogTerbukaRef.current = !!(dialogNpc || dialogPilah || dialogBank)

  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const staticRef = useRef<HTMLCanvasElement | null>(null)
  /** Nilai `panelSurya` yang dipakai saat lapisan statis terakhir dibangun
   * (dirty-flag P2): bila save berubah, update() membangun ulang statis
   * sekali supaya panel baru langsung muncul tanpa pindah peta. */
  const panelStatisRef = useRef(false)
  /** Jumlah pohon ditanam yang dipakai saat lapisan statis terakhir
   * dibangun (dirty-flag C-41): bila save berubah, update() membangun
   * ulang statis sekali supaya pohon baru langsung muncul di Taman. */
  const pohonStatisRef = useRef(0)
  /** Jumlah bab selesai untuk hub berubah tiap bab di lapisan statis. */
  const babStatisRef = useRef(0)
  /** Varian lebar terakhir yang dipakai lapisan statis (null = belum ada
   * lapisan): dipakai atur() untuk membangun ulang hanya bila lebar
   * melewati ambang 480px. */
  const sempitRef = useRef<boolean | null>(null)
  // Mode pixel (bawaan aktif, rollback ?pixel=0): hanya cara gambar.
  const pixelRef = useRef(false)
  const pixelStatisRef = useRef(false)
  const viewRef = useRef({ w: 0, h: 0 })
  const dprRef = useRef(1)
  const playerRef = useRef<PemainState>({
    x: peta.spawn.x,
    y: peta.spawn.y,
    arah: 'bawah',
    bergerak: false,
    fase: 0,
  })
  const npcsRef = useRef<NpcJalan[]>(
    peta.npc.map((n) => ({
      ...n,
      x: n.x,
      y: n.y,
      homeX: n.x,
      homeY: n.y,
      sudut: Math.random() * Math.PI * 2,
      timer: 1 + Math.random() * 2,
      fase: Math.random() * Math.PI * 2,
    })),
  )
  const keysRef = useRef<Set<string>>(new Set())
  /** Joystick melayang (temuan 1): pusat (cx, cy) pindah ke titik sentuh
   * pertama di separuh kiri layar; knob (kx, ky) mengikuti jempol
   * dibatasi jari-jari; vx/vy analog sesudah deadzone. mulai/geserMaks
   * dipakai membedakan ketukan singkat (jadi ketuk-tujuan) dari geseran. */
  const joyRef = useRef({
    aktif: false,
    id: null as number | null,
    cx: 84,
    cy: 0,
    kx: 0,
    ky: 0,
    vx: 0,
    vy: 0,
    mulai: 0,
    geserMaks: 0,
    awalX: 0,
    awalY: 0,
  })
  /** Kecepatan aktual tokoh (unit dunia/detik) — dihaluskan menuju
   * kecepatan yang diinginkan (percepatan/redaman, temuan 2). */
  const velRef = useRef({ x: 0, y: 0 })
  /** Penanda tujuan ketuk di tanah: berdenyut sampai tiba; gagal=true
   * berarti silang merah memudar (jalan benar-benar terhalang). */
  const penandaRef = useRef<{ x: number; y: number; gagal: boolean; t: number } | null>(null)
  /** Debu langkah kecil di kaki saat berjalan cepat (temuan 11). */
  const debuRef = useRef<{ x: number; y: number; vx: number; vy: number; t: number }[]>([])
  const debuTimerRef = useRef(0)
  const tapRef = useRef<{ id: number; x: number; y: number; t: number } | null>(null)
  /** Target click-to-move (mouse); null bila tidak sedang berjalan otomatis. */
  const tujuanRef = useRef<TujuanJalan | null>(null)
  /** true bila perangkat punya pointer kasar (layar sentuh) — joystick. */
  const coarseRef = useRef(false)
  /** true bila perangkat punya pointer halus (mouse laptop/desktop) — hint keyboard. */
  const [isDesktop, setIsDesktop] = useState(false)
  /** true bila laptop/desktop berlayar lebar — canvas dunia boleh lebih tinggi. */
  const [isDesktopLebar, setIsDesktopLebar] = useState(false)
  /** Pop-up panduan peta: tampil sekali untuk pemain baru (flag
   * localStorage aia-petunjuk-jelajah-v1); dibuka lagi kapan saja via
   * tombol "Panduan" di bawah peta. Nilai awal false — flag dibaca di
   * useEffect (bukan inisialisasi state) supaya tidak ada masalah
   * hydration/SSR. */
  const [tampilPetunjuk, setTampilPetunjuk] = useState(false)
  // Sinyal dari menu runner ("Panduan peta"): tiap kenaikan membuka
  // dialog panduan peta ini. Nilai awal 0 dilewati supaya dialog tidak
  // terbuka sendiri saat peta pertama dimuat (yang otomatis hanya
  // pop-up sekali-per-perangkat di bawah).
  useEffect(() => {
    if (mintaPanduanPeta > 0) setTampilPetunjuk(true)
  }, [mintaPanduanPeta])
  // Kejadian dadakan (Fase 3, hanya flag misi baru): muncul pertama
  // sesudah 15 detik di peta, tampil untuk diselesaikan satu ketuk,
  // lalu kejadian lain tiap 90 detik. Kejadian yang sudah
  // diselesaikan tidak muncul lagi di kunjungan peta ini, dan tidak
  // muncul selagi dialog menutupi tombolnya. Tanpa hadiah koin apa
  // pun, jadi tidak bisa dipakai farming.
  useEffect(() => {
    if (!titikBaru) return
    let hidup = true
    kejadianSelesaiRef.current = new Set()
    const tampilkan = () => {
      if (!hidup || dialogTerbukaRef.current || kejadianRef.current) return
      const cocok = KEJADIAN_DADAKAN.filter(
        (k) => k.peta.includes(petaId) && !kejadianSelesaiRef.current.has(k.id),
      )
      if (cocok.length === 0) return
      setKejadian(cocok[0])
    }
    const pertama = setTimeout(tampilkan, 15000)
    const berkala = setInterval(tampilkan, 90000)
    return () => {
      hidup = false
      clearTimeout(pertama)
      clearInterval(berkala)
      setKejadian(null)
      setPesanKejadian(null)
    }
  }, [titikBaru, petaId])
  // Batas tampil 30 detik hanya berjalan selagi tidak ada dialog yang
  // menutupi tombol kejadian; dialog terbuka membekukan hitungannya.
  useEffect(() => {
    if (!kejadian || dialogNpc || dialogPilah || dialogBank) return
    const t = setTimeout(() => setKejadian(null), 30000)
    return () => clearTimeout(t)
  }, [kejadian, dialogNpc, dialogPilah, dialogBank])
  // Fokus keyboard (D7): dialog modal di peta (NPC, pilah, Bank
  // Sampah, panduan) menerima fokus saat dibuka — tombol pertamanya —
  // dan fokus dikembalikan ke elemen sebelumnya saat dialog ditutup,
  // supaya pemain keyboard tidak kehilangan tempat. Overlay jeda bab
  // ada di berkas bab (di luar jalur ini); pola yang sama perlu
  // diterapkan di sana oleh pemilik berkasnya.
  const fokusSebelumDialogRef = useRef<HTMLElement | null>(null)
  const adaDialogModal = !!(dialogNpc || dialogPilah || dialogBank || tampilPetunjuk)
  const adaDialogModalRef = useRef(false)
  useEffect(() => {
    if (adaDialogModal && !adaDialogModalRef.current) {
      fokusSebelumDialogRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      const id = window.requestAnimationFrame(() => {
        const dialog = document.querySelector<HTMLElement>('[data-dialog-peta]')
        const tombol = dialog?.querySelector<HTMLElement>(
          'button:not([disabled]), [href], input, [tabindex]:not([tabindex="-1"])',
        )
        ;(tombol ?? dialog)?.focus({ preventScroll: true })
      })
      adaDialogModalRef.current = true
      return () => window.cancelAnimationFrame(id)
    }
    if (!adaDialogModal && adaDialogModalRef.current) {
      adaDialogModalRef.current = false
      const sebelum = fokusSebelumDialogRef.current
      fokusSebelumDialogRef.current = null
      if (sebelum && document.contains(sebelum)) {
        sebelum.focus({ preventScroll: true })
      } else if (sebelum && sebelum !== document.body) {
        // Tombol asal (mis. Bicara) ikut unmount selama dialog terbuka:
        // kembalikan fokus ke tombol aksi peta pertama yang tampil lagi.
        const id = window.requestAnimationFrame(() => {
          wrapRef.current
            ?.querySelector<HTMLElement>('button:not([disabled])')
            ?.focus({ preventScroll: true })
        })
        return () => window.cancelAnimationFrame(id)
      }
    }
  }, [adaDialogModal])
  const trashRef = useRef<boolean[]>(peta.sampah.map(() => false))
  const popsRef = useRef<{ x: number; y: number; t: number; teks: string }[]>([])
  const rafRef = useRef(0)
  const lastRef = useRef(0)
  /** Kamera halus (smoothing + deadzone + look-ahead); di-reset (hard-cut)
   * tiap pindah peta supaya tidak "terbang" menyeberang peta. */
  const camRef = useRef(buatKamera())
  /** Sistem partikel terpadu (F1): pool tetap, dipakai ulang tiap hadiah. */
  const partikelRef = useRef(buatPartikel())
  /** Awan peta aktif (V3): dibuat ulang tiap pindah peta. */
  const awanRef = useRef(buatAwan(peta.id, peta.lebar, peta.tinggi))
  /** Timer spawn daun melayang (V3): ~1 daun per 1,1 detik di peta luar. */
  const daunTimerRef = useRef(0)
  /** Jarak tempuh sejak langkah kaki terakhir (R10): tiap ~34 unit dunia
   * satu bunyi langkah, kiri-kanan bergantian. */
  const jarakLangkahRef = useRef(0)
  const kakiKiriRef = useRef(false)
  const dialogRef = useRef<NpcDunia | null>(null)
  const dialogIdxRef = useRef(0)
  const faseDialogRef = useRef<'baca' | 'pilih' | 'pilih-cerita' | 'aksi'>('baca')
  const ubahFaseDialog = (fase: 'baca' | 'pilih' | 'pilih-cerita' | 'aksi') => {
    faseDialogRef.current = fase
    setFaseDialog(fase)
  }
  const nearbyRef = useRef<string | null>(null)
  /** Portal yang sedang diinjak (cermin state dekatPortal). */
  const portalRef = useRef<PortalPeta | null>(null)
  /** true bila dialog pilah terbuka (cermin state dialogPilah) — dipakai
   * loop utama untuk menjeda gerak seperti dialog NPC. */
  const pilahRef = useRef(false)
  /** true bila pemain berdiri dekat Tempat Sampah Terpilah (cermin dekatPilah). */
  const pilahDekatRef = useRef(false)
  /** true bila dialog Bank Sampah terbuka (cermin state dialogBank) — dipakai
   * loop utama untuk menjeda gerak seperti dialog NPC. */
  const bankRef = useRef(false)
  /** true bila pemain berdiri dekat Bank Sampah (cermin dekatBank). */
  const bankDekatRef = useRef(false)
  /** true bila pemain berdiri dekat Booth Eco-Shop (cermin dekatEco). */
  const ecoDekatRef = useRef(false)
  /** Cermin titik cerita baru terdekat + prop flag untuk loop utama. */
  const titikDekatRef = useRef<TitikBaru | null>(null)
  const titikBaruRef = useRef(titikBaru)
  titikBaruRef.current = titikBaru
  const masukTitikBaruRef = useRef(onMasukTitikBaru)
  masukTitikBaruRef.current = onMasukTitikBaru
  const zoneRef = useRef<string | null>(null)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reducedRef = useRef(false)
  const saveRef = useRef(save)
  saveRef.current = save

  const jalankanInteraksi = (it: InteraksiDunia) => {
    klik()
    const p = playerRef.current
    if (it.aksi === 'duduk' || it.aksi === 'makan') {
      p.x = it.x
      p.y = it.y + 4
      p.arah = 'bawah'
      p.bergerak = false
      dudukRef.current = true
      interaksiRef.current = null
    } else {
      dudukRef.current = false
      p.arah = arahKe(it.x - p.x, it.y - p.y)
      interaksiRef.current = {
        id: it.aksi === 'siram' || it.aksi === 'minum' ? 'membungkuk' : it.aksi === 'baca' ? 'angguk' : 'jempol',
        mulai: performance.now() / 1000,
      }
    }
    popsRef.current.push({ x: it.x, y: it.y - 18, t: 0, teks: it.label })
    showToast(it.toast)
  }

  const interaksiKucing = (jenis: 'elus' | 'makan' | 'panggil') => {
    if (!dekatKucing) return
    klik()
    const p = playerRef.current
    dudukRef.current = false
    p.arah = arahKe(dekatKucing.x - p.x, dekatKucing.y - p.y)
    interaksiRef.current = { id: jenis === 'panggil' ? 'lambai' : 'membungkuk', mulai: performance.now() / 1000 }
    popsRef.current.push({
      x: dekatKucing.x, y: dekatKucing.y - 16, t: 0,
      teks: jenis === 'elus' ? `${dekatKucing.nama} mendengkur` : jenis === 'makan' ? `${dekatKucing.nama} makan` : 'Meong',
    })
    showToast(
      jenis === 'elus' ? `${dekatKucing.nama} dielus, mendengkur pelan.`
        : jenis === 'makan' ? `${dekatKucing.nama} dikasih remah roti kantin.`
        : `${dekatKucing.nama} menoleh, meong sekali.`,
    )
  }

  const showToast = (teks: string) => {
    setToast(teks)
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToast(null), 1600)
  }

  /** Tetapkan tujuan ketuk-tujuan (temuan 3): cari jalan mengelilingi
   * dinding dulu. Bila jalan benar-benar tidak ada, penanda menyilang
   * memudar + getar ringan + toast — bukan batal diam-diam. Penanda
   * berdenyut ditaruh di titik akhir jalur yang benar-benar dituju. */
  const tetapkanTujuan = (x: number, y: number, npcId?: string) => {
    const p = playerRef.current
    const jalur = cariJalur(peta, p.x, p.y, x, y)
    if (!jalur || jalur.length === 0) {
      tujuanRef.current = null
      penandaRef.current = { x, y, gagal: true, t: 0 }
      getar(35)
      showToast('Jalan ke titik itu terhalang')
      return
    }
    const akhirJalur = jalur[jalur.length - 1]
    tujuanRef.current = {
      x,
      y,
      npcId,
      jalur,
      idxJalur: 0,
      cobaUlang: false,
      macet: 0,
      terakhirX: p.x,
      terakhirY: p.y,
    }
    penandaRef.current = { x: akhirJalur.x, y: akhirJalur.y, gagal: false, t: 0 }
  }

  const arahKe = (dx: number, dy: number) =>
    Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'kiri' as const : 'kanan' as const) : dy < 0 ? 'atas' as const : 'bawah' as const

  const bukaDialog = (npc: NpcDunia) => {
    klik()
    // Interaksi saling menghadap: pemain ke NPC, NPC ke pemain,
    // emote roda dibatalkan supaya tidak melambai selama dialog.
    const pDialog = playerRef.current
    pDialog.arah = arahKe(npc.x - pDialog.x, npc.y - pDialog.y)
    pDialog.bergerak = false
    const npcJalan = npcsRef.current.find((n) => n.id === npc.id)
    if (npcJalan) npcJalan.sudut = Math.atan2(pDialog.y - npcJalan.y, pDialog.x - npcJalan.x)
    emoteRef.current = null
    interaksiRef.current = null
    setEmoteAktif(null)
    dialogRef.current = npc
    dialogIdxRef.current = 0
    ubahFaseDialog('baca')
    setDialogNpc(npc)
    setDialogIdx(0)
    if (npc.nama === 'Magi') playMumble('Magi')
    else if (npc.nama === 'Pak Plastik') playMumble('Pak Plastik')
  }

  const tutupDialog = () => {
    hentikanSuaraDialog()
    dialogRef.current = null
    ubahFaseDialog('baca')
    setDialogNpc(null)
    setDialogIdx(0)
  }

  /** Tutup pop-up panduan peta + simpan flag "sudah dibaca" supaya
   * modal tidak muncul lagi (termasuk saat pindah peta lalu kembali). */
  const tutupPetunjuk = () => {
    klik()
    try {
      window.localStorage.setItem('aia-petunjuk-jelajah-v1', '1')
    } catch {
      /* localStorage tidak tersedia — modal tampil lagi lain kali */
    }
    setTampilPetunjuk(false)
  }

  /** Buka overlay Cara Bermain dari pop-up panduan: flag ikut
   * tersimpan + pop-up ditutup dulu supaya tidak menumpuk di bawah
   * overlay Cara Bermain. */
  const bukaPanduanLengkap = () => {
    tutupPetunjuk()
    onOpenPanduan()
  }

  /** Buka dialog pilah (dipakai tombol, keyboard, dan ketuk bak). */
  const bukaPilah = () => {
    klik()
    pilahRef.current = true
    setItemDipilih(null)
    setPesanPilah(null)
    setDialogPilah(true)
  }

  const tutupPilah = () => {
    pilahRef.current = false
    setDialogPilah(false)
    setItemDipilih(null)
    setPesanPilah(null)
  }

  /** Buka dialog Bank Sampah (dipakai tombol, keyboard, dan ketuk meja). */
  const bukaBank = () => {
    klik()
    bankRef.current = true
    setDialogBank(true)
  }

  const tutupBank = () => {
    bankRef.current = false
    setDialogBank(false)
  }

  /** Buka Toko Kantin langsung di seksi Eco-Shop (lewat Booth Eco-Shop
   * di Kebun). Tidak ada dialog — langsung ke layar toko. */
  const bukaEco = () => {
    klik()
    onOpenEcoShop()
  }

  /** Setor semua sampah yang dibawa: satu aksi reducer atomik
   * SETOR_BANK_SAMPAH (hitung total -> tambah uang + koin -> kosongkan
   * inventaris); inventaris kosong -> tidak terjadi apa-apa. */
  const setorBank = () => {
    const ringkasan = hitungSetoran(saveRef.current.sampahDibawa ?? {})
    if (ringkasan.jumlah <= 0) return
    dispatch({ type: 'SETOR_BANK_SAMPAH' })
    benar()
    koin()
    // Tier sedang: daun + cincin hijau + angka hadiah di posisi pemain.
    feedback(
      partikelRef.current,
      'sedang',
      playerRef.current.x,
      playerRef.current.y - 20,
      [`+Rp${ringkasan.uang.toLocaleString('id-ID')}`, `+${ringkasan.koin} Koin Hijau`],
      { reduced: reducedRef.current },
    )
    tutupBank()
    showToast(
      `Kamu menyetor ${ringkasan.jumlah} sampah: +Rp${ringkasan.uang.toLocaleString('id-ID')} + ${ringkasan.koin} Koin Hijau`,
    )
  }

  /** Pilah item yang dipilih ke bak: benar -> hadiah 1 item (reducer atomik
   * PILAH_SAMPAH), salah -> Magi 1 kalimat (memberi tahu bak yang benar),
   * tanpa hukuman, bisa coba lagi. */
  const pilahKeBak = (bak: TongSampah) => {
    const slug = itemDipilih
    if (!slug) return
    const item = WASTE_ITEMS.find((w) => w.icon === slug)
    const jumlah = saveRef.current.sampahDibawa?.[slug] ?? 0
    if (!item || jumlah <= 0) {
      setItemDipilih(null)
      return
    }
    if (bak === item.bin) {
      dispatch({ type: 'PILAH_SAMPAH', item: slug, bak })
      benar()
      koin()
      // Tier sedang: daun + cincin hijau + angka hadiah di posisi pemain.
      feedback(
        partikelRef.current,
        'sedang',
        playerRef.current.x,
        playerRef.current.y - 20,
        [
          `+${HADIAH_PILAH_KOIN} Koin Hijau`,
          `+Rp${HADIAH_PILAH_UANG.toLocaleString('id-ID')}`,
        ],
        { reduced: reducedRef.current },
      )
      setPesanPilah({
        jenis: 'benar',
        teks: `Benar! ${item.name} masuk bak ${NAMA_BAK[item.bin]}: +${HADIAH_PILAH_KOIN} Koin Hijau dan +Rp${HADIAH_PILAH_UANG.toLocaleString('id-ID')}.`,
      })
      setItemDipilih(null)
    } else {
      salah()
      setPesanPilah({ jenis: 'salah', teks: `${item.name} masuk bak ${NAMA_BAK[item.bin]}, coba lagi ya!` })
    }
  }

  /** true bila titik pilihan cerita 1 NPC ini masih menunggu dipilih. */
  const ceritaMenunggu = (npc: NpcDunia) => {
    if (!npc.chapterId || npc.tugasId) return false
    const titik = PILIHAN_CERITA[npc.chapterId][0]
    if (!titik || !selectChapterUnlocked(saveRef.current, npc.chapterId)) return false
    return saveRef.current.cerita?.[kunciCerita(npc.chapterId, titik.id)] === undefined
  }

  /** Keadaan sesudah baris dialog terakhir / sesudah menjawab NPC:
   * pertanyaan NPC yang belum dijawab dulu, lalu pilihan cerita,
   * terakhir aksi. Jawaban yang sudah pernah dipilih dilewati. */
  const faseSesudahBaca = (npc: NpcDunia): 'pilih' | 'pilih-cerita' | 'aksi' => {
    if (npcPunyaPilihan(npc.id) && !saveRef.current.pilihanNpc?.[npc.id]) return 'pilih'
    if (ceritaMenunggu(npc)) return 'pilih-cerita'
    return 'aksi'
  }

  const lanjutDialog = () => {
    const npc = dialogRef.current
    if (!npc || faseDialogRef.current !== 'baca') return
    // Pakai dialog dengan ingatan supaya jumlah baris cocok dengan yang
    // dirender (Magi / Pak Plastik bisa punya baris tambahan). Sapaan
    // progres menggantikan sapaan asli seperti di render, dan baris
    // panjang dipecah supaya maksimal 3 baris per tampilan di HP.
    const konten = dialogDenganIngatan(npc.id, saveRef.current.pakPlastik)
    const total = pecahBarisDialog([
      sapaanProgres(npc.id, saveRef.current) ?? konten?.sapaan ?? 'Halo!',
      ...(konten?.baris ?? ['Senang bertemu denganmu!']),
    ]).length
    klik()
    if (dialogIdxRef.current >= total - 1) {
      ubahFaseDialog(faseSesudahBaca(npc))
      return
    }
    const next = dialogIdxRef.current + 1
    dialogIdxRef.current = next
    setDialogIdx(next)
  }

  const bukaDialogRef = useRef(bukaDialog)
  const tutupDialogRef = useRef(tutupDialog)
  const lanjutDialogRef = useRef(lanjutDialog)
  bukaDialogRef.current = bukaDialog
  tutupDialogRef.current = tutupDialog
  lanjutDialogRef.current = lanjutDialog
  const bukaPilahRef = useRef(bukaPilah)
  const tutupPilahRef = useRef(tutupPilah)
  bukaPilahRef.current = bukaPilah
  tutupPilahRef.current = tutupPilah
  const bukaBankRef = useRef(bukaBank)
  const tutupBankRef = useRef(tutupBank)
  bukaBankRef.current = bukaBank
  tutupBankRef.current = tutupBank
  const bukaEcoRef = useRef(bukaEco)
  bukaEcoRef.current = bukaEco

  /** Pindah lewat portal (dipakai tombol, keyboard, dan ketuk): portal ke
   * Rumah memanggil onPulang, portal antar peta memanggil onPindahPeta
   * dengan titik masuk peta tujuan. */
  const pindahPortal = (portal: PortalPeta) => {
    klik()
    if (portal.tujuan === 'rumah') {
      onPulang()
      return
    }
    onPindahPeta(portal.tujuan, { x: portal.masukX, y: portal.masukY })
  }
  const pindahPortalRef = useRef(pindahPortal)
  pindahPortalRef.current = pindahPortal

  // Ducking musik (A2): selagi dialog apa pun terbuka di dunia (NPC,
  // pilah, Bank Sampah), musik turun −12 dB; kembali normal saat semua
  // tertutup. Refcount di suara.ts menjaga bila dialog lain juga ducking.
  const dialogTerbuka = dialogNpc !== null || dialogPilah || dialogBank
  useEffect(() => {
    if (!dialogTerbuka) return
    duckMusik()
    return () => unduckMusik()
  }, [dialogTerbuka])

  // Ambience per peta (R10): Kantin ramai, Kebun/Taman/Gerbang burung,
  // Pos Maggot berdengung pelan. Berhenti saat pindah peta / keluar dunia
  // (cleanup). Rumah hening — tidak ada ambience di sana.
  useEffect(() => {
    mulaiAmbience(petaId)
    return () => hentikanAmbience()
  }, [petaId])

  // Ukuran canvas mengikuti lebar layar (devicePixelRatio).
  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    const atur = () => {
      const w = wrap.clientWidth
      const h = wrap.clientHeight
      const dpr = Math.max(0.5, Math.min(window.devicePixelRatio || 1, 2) * 0.5) // fondasi pixel: render separuh resolusi, ditampilkan pixelated
      dprRef.current = dpr
      canvas.width = Math.max(1, Math.round(w * dpr))
      canvas.height = Math.max(1, Math.round(h * dpr))
      viewRef.current = { w, h }
      // Prerender (P2): label statis digambar dalam dua varian (sempit /
      // lega, ambang 480px). Bila lebar melewati ambang saat resize/rotasi,
      // bangun ulang sekali supaya label tidak tertahan di varian lama.
      // Perubahan lebar di dalam satu varian tidak membangun ulang.
      const sempit = pandangSempit(w)
      if (staticRef.current && sempitRef.current !== null && sempit !== sempitRef.current) {
        staticRef.current = bangunStatis(
          petaRef.current,
          sempit,
          saveRef.current.panelSurya,
          saveRef.current.pohonDitanam ?? 0,
          pixelRef.current,
          saveRef.current.ceritaBaru?.babSelesai.length ?? 0,
        )
        panelStatisRef.current = saveRef.current.panelSurya
        pohonStatisRef.current = saveRef.current.pohonDitanam ?? 0
      }
      sempitRef.current = sempit
    }
    pixelRef.current = pixelAktif()
    if (pixelRef.current) muatAsetPixel()
    atur()
    const ro = new ResizeObserver(atur)
    ro.observe(wrap)
    return () => ro.disconnect()
  }, [])

  // prefers-reduced-motion: matikan goyangan dan NPC berkeliaran.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedRef.current = mq.matches
    const onChange = (e: MediaQueryListEvent) => {
      reducedRef.current = e.matches
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Perangkat sentuh vs laptop: joystick hanya untuk pointer coarse,
  // hint keyboard hanya untuk pointer fine. Listener supaya berubah saat
  // perangkat (mis. layar sentuh) dipasang/dilepas.
  useEffect(() => {
    const mqCoarse = window.matchMedia('(pointer: coarse)')
    const mqFine = window.matchMedia('(pointer: fine)')
    const mqLebar = window.matchMedia('(min-width: 1024px)')
    const perbarui = () => {
      coarseRef.current = mqCoarse.matches
      setIsDesktop(mqFine.matches)
      setIsDesktopLebar(mqFine.matches && mqLebar.matches)
    }
    perbarui()
    mqCoarse.addEventListener('change', perbarui)
    mqFine.addEventListener('change', perbarui)
    mqLebar.addEventListener('change', perbarui)
    return () => {
      mqCoarse.removeEventListener('change', perbarui)
      mqFine.removeEventListener('change', perbarui)
      mqLebar.removeEventListener('change', perbarui)
    }
  }, [])

  // Pop-up panduan peta (sekali per perangkat): bila flag
  // aia-petunjuk-jelajah-v1 belum ada, tampilkan modal saat peta
  // pertama kali dibuka. Pindah peta lalu kembali tidak memunculkan
  // lagi karena flag sudah tersimpan saat modal ditutup.
  useEffect(() => {
    try {
      if (window.localStorage.getItem('aia-petunjuk-jelajah-v1') !== '1') setTampilPetunjuk(true)
    } catch {
      setTampilPetunjuk(true)
    }
  }, [])

  // Ganti peta: reset posisi pemain ke titik masuk portal (atau spawn),
  // bangun ulang NPC + sampah + gambar statis peta yang baru, dan tutup
  // semua dialog supaya tidak ada dialog peta lama yang tertinggal.
  useEffect(() => {
    const titik = masuk ?? peta.spawn
    playerRef.current = { x: titik.x, y: titik.y, arah: 'bawah', bergerak: false, fase: 0 }
    npcsRef.current = peta.npc.map((n) => ({
      ...n,
      homeX: n.x,
      homeY: n.y,
      sudut: Math.random() * Math.PI * 2,
      timer: 1 + Math.random() * 2,
      fase: Math.random() * Math.PI * 2,
    }))
    trashRef.current = peta.sampah.map(() => false)
    popsRef.current = []
    tujuanRef.current = null
    penandaRef.current = null
    velRef.current = { x: 0, y: 0 }
    debuRef.current = []
    joyRef.current = { ...joyRef.current, aktif: false, id: null, vx: 0, vy: 0, kx: 0, ky: 0 }
    nearbyRef.current = null
    setNearby(null)
    portalRef.current = null
    setDekatPortal(null)
    pilahDekatRef.current = false
    setDekatPilah(false)
    bankDekatRef.current = false
    setDekatBank(false)
    ecoDekatRef.current = false
    setDekatEco(false)
    titikDekatRef.current = null
    setDekatTitikBaru(null)
    zoneRef.current = null
    dialogRef.current = null
    setDialogNpc(null)
    setDialogIdx(0)
    pilahRef.current = false
    setDialogPilah(false)
    bankRef.current = false
    setDialogBank(false)
    // Pindah peta: kamera hard-cut ke posisi baru (tanpa smoothing).
    resetKamera(camRef.current)
    // Pindah peta: partikel + angka lama dibuang, awan dibuat baru.
    resetPartikel(partikelRef.current)
    awanRef.current = buatAwan(peta.id, peta.lebar, peta.tinggi)
    daunTimerRef.current = 0
    staticRef.current = bangunStatis(
      peta,
      pandangSempit(viewRef.current.w),
      saveRef.current.panelSurya,
      saveRef.current.pohonDitanam ?? 0,
      pixelRef.current,
      saveRef.current.ceritaBaru?.babSelesai.length ?? 0,
    )
    panelStatisRef.current = saveRef.current.panelSurya
    pohonStatisRef.current = saveRef.current.pohonDitanam ?? 0
    sempitRef.current = pandangSempit(viewRef.current.w)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [petaId, masuk])

  // Loop utama: update + gambar + keyboard + jeda saat tab disembunyikan.
  useEffect(() => {
    staticRef.current = bangunStatis(
      petaRef.current,
      pandangSempit(viewRef.current.w),
      saveRef.current.panelSurya,
      saveRef.current.pohonDitanam ?? 0,
      pixelRef.current,
      saveRef.current.ceritaBaru?.babSelesai.length ?? 0,
    )
    panelStatisRef.current = saveRef.current.panelSurya
    pohonStatisRef.current = saveRef.current.pohonDitanam ?? 0
    sempitRef.current = pandangSempit(viewRef.current.w)

    const update = (dt: number) => {
      const p = playerRef.current
      const peta = petaRef.current
      // Prerender (P2) — invalidasi Panel Surya & pohon ditanam: pembelian
      // Panel Surya (BELI_ECO di Eco-Shop, Kebun) mengubah save.panelSurya
      // dari false ke true, dan TANAM_POHON menambah save.pohonDitanam.
      // Bila peta Taman sedang terbuka, lapisan statis dibangun ulang
      // SEKALI di frame ini supaya panel biru / pohon baru langsung muncul
      // — pemain tidak perlu pindah peta dulu. Di peta lain pun aman:
      // bangunStatis hanya menggambar panel/pohon bila titiknya ada
      // (hanya Taman). Dua banding per frame; tidak ada alokasi.
      if (pixelRef.current && !pixelStatisRef.current && asetPixel('tileset') && asetPixel('props')) {
        pixelStatisRef.current = true
        staticRef.current = bangunStatis(
          petaRef.current,
          pandangSempit(viewRef.current.w),
          saveRef.current.panelSurya,
          saveRef.current.pohonDitanam ?? 0,
          true,
          saveRef.current.ceritaBaru?.babSelesai.length ?? 0,
        )
      }
      if (
        panelStatisRef.current !== saveRef.current.panelSurya ||
        pohonStatisRef.current !== (saveRef.current.pohonDitanam ?? 0) ||
        babStatisRef.current !== (saveRef.current.ceritaBaru?.babSelesai.length ?? 0)
      ) {
        panelStatisRef.current = saveRef.current.panelSurya
        pohonStatisRef.current = saveRef.current.pohonDitanam ?? 0
        babStatisRef.current = saveRef.current.ceritaBaru?.babSelesai.length ?? 0
        staticRef.current = bangunStatis(
          peta,
          pandangSempit(viewRef.current.w),
          saveRef.current.panelSurya,
          saveRef.current.pohonDitanam ?? 0,
          pixelRef.current,
          saveRef.current.ceritaBaru?.babSelesai.length ?? 0,
        )
        sempitRef.current = pandangSempit(viewRef.current.w)
      }
      const dialogTerbuka = dialogRef.current !== null || pilahRef.current || bankRef.current
      if (dialogTerbuka) {
        tujuanRef.current = null
        if (penandaRef.current && !penandaRef.current.gagal) penandaRef.current = null
      }
      let vx = 0
      let vy = 0
      const keys = keysRef.current
      if (keys.has('a') || keys.has('arrowleft')) vx -= 1
      if (keys.has('d') || keys.has('arrowright')) vx += 1
      if (keys.has('w') || keys.has('arrowup')) vy -= 1
      if (keys.has('s') || keys.has('arrowdown')) vy += 1
      if (joyRef.current.aktif) {
        vx += joyRef.current.vx
        vy += joyRef.current.vy
      }
      // Arah + skala kecepatan yang diinginkan frame ini (skala 0 =
      // berhenti). Input manual membatalkan ketuk-tujuan; tanpa input
      // manual, tokoh mengikuti titik-titik jalan hasil pencarian jalan
      // (temuan 3), dan NPC yang dituju diikuti bila ia berpindah.
      let arahX = 0
      let arahY = 0
      let skalaIngin = 0
      const panjangInput = Math.hypot(vx, vy)
      if (panjangInput > 0.01 && !dialogTerbuka) {
        tujuanRef.current = null
        if (penandaRef.current && !penandaRef.current.gagal) penandaRef.current = null
        arahX = vx / panjangInput
        arahY = vy / panjangInput
        // Analog joystick: dorong separuh = jalan separuh kecepatan.
        skalaIngin = Math.min(1, panjangInput)
      } else if (tujuanRef.current && !dialogTerbuka) {
        const tujuan = tujuanRef.current
        let npcTarget: NpcJalan | undefined
        if (tujuan.npcId) {
          npcTarget = npcsRef.current.find((n) => n.id === tujuan.npcId)
          if (!npcTarget) {
            tujuanRef.current = null
            penandaRef.current = null
          } else if (Math.hypot(npcTarget.x - tujuan.x, npcTarget.y - tujuan.y) > 44) {
            // NPC berkeliaran menjauh dari ujung jalur: cari jalan lagi
            // ke posisi barunya (dibatasi ambang 44 unit, bukan tiap frame).
            const jalurBaru = cariJalur(peta, p.x, p.y, npcTarget.x, npcTarget.y)
            if (jalurBaru && jalurBaru.length > 0) {
              tujuan.jalur = jalurBaru
              tujuan.idxJalur = 0
              tujuan.x = npcTarget.x
              tujuan.y = npcTarget.y
              const akhirBaru = jalurBaru[jalurBaru.length - 1]
              penandaRef.current = { x: akhirBaru.x, y: akhirBaru.y, gagal: false, t: 0 }
            }
          }
        }
        if (tujuanRef.current) {
          const tx = npcTarget ? npcTarget.x : tujuan.x
          const ty = npcTarget ? npcTarget.y : tujuan.y
          const jarakAkhir = Math.hypot(tx - p.x, ty - p.y)
          const ambang = npcTarget ? JARAK_BICARA - 6 : 10
          // Tujuan persis bisa menempel di dalam dinding (ketuk gedung/
          // pohon): jalur berakhir di sel bebas terdekat, dan tiba di
          // titik akhir jalur itu sudah dihitung sampai.
          const titikAkhirJalur = tujuan.jalur[tujuan.jalur.length - 1]
          const tibaDiJalur =
            titikAkhirJalur !== undefined &&
            Math.hypot(titikAkhirJalur.x - p.x, titikAkhirJalur.y - p.y) <= 10
          if (jarakAkhir <= ambang || tibaDiJalur) {
            tujuanRef.current = null
            penandaRef.current = null
            if (npcTarget) bukaDialogRef.current(npcTarget)
          } else {
            // Maju ke titik jalan berikutnya bila sudah dekat titik ini.
            while (
              tujuan.idxJalur < tujuan.jalur.length - 1 &&
              Math.hypot(
                tujuan.jalur[tujuan.idxJalur].x - p.x,
                tujuan.jalur[tujuan.idxJalur].y - p.y,
              ) < 18
            ) {
              tujuan.idxJalur++
            }
            const titikJalan = tujuan.jalur[tujuan.idxJalur] ?? { x: tx, y: ty }
            const dx = titikJalan.x - p.x
            const dy = titikJalan.y - p.y
            const jarak = Math.hypot(dx, dy) || 1
            arahX = dx / jarak
            arahY = dy / jarak
            // Melambat halus menjelang titik akhir supaya tidak meluncur
            // melewati tujuan lalu berputar balik.
            skalaIngin =
              tujuan.idxJalur >= tujuan.jalur.length - 1
                ? Math.max(0.3, Math.min(1, jarakAkhir / 48))
                : 1
          }
        }
      }
      // Kecepatan aktual dihaluskan menuju kecepatan yang diinginkan:
      // naik ~0,12 detik, turun ~0,08 detik (temuan 2), jadi mulai dan
      // berhenti terasa bernyawa, bukan saklar. Sepatu Eco-Runner tetap
      // +35% selama buff 10 menit; hanya gerak pemain yang dikali.
      const kecepatanMaks =
        KECEPATAN * (saveRef.current.sepatuEco && buffAktif(saveRef.current, 'sepatu-eco') ? 1.35 : 1)
      const inginX = dialogTerbuka ? 0 : arahX * kecepatanMaks * skalaIngin
      const inginY = dialogTerbuka ? 0 : arahY * kecepatanMaks * skalaIngin
      const vel = velRef.current
      if (dialogTerbuka) {
        vel.x = 0
        vel.y = 0
      } else {
        const besarIngin = Math.hypot(inginX, inginY)
        const besarVel = Math.hypot(vel.x, vel.y)
        const laju = besarIngin < besarVel ? kecepatanMaks / WAKTU_TURUN : kecepatanMaks / WAKTU_NAIK
        const selisihX = inginX - vel.x
        const selisihY = inginY - vel.y
        const besarSelisih = Math.hypot(selisihX, selisihY)
        const langkahVel = laju * dt
        if (besarSelisih <= langkahVel) {
          vel.x = inginX
          vel.y = inginY
        } else if (besarSelisih > 0) {
          vel.x += (selisihX / besarSelisih) * langkahVel
          vel.y += (selisihY / besarSelisih) * langkahVel
        }
      }
      const xLama = p.x
      const yLama = p.y
      if (!dialogTerbuka && (vel.x !== 0 || vel.y !== 0)) {
        const nx = p.x + vel.x * dt
        const ny = p.y + vel.y * dt
        // Pindah per sumbu supaya bisa geser di sepanjang dinding; sumbu
        // yang tertahan dinding kecepatannya dinolkan supaya tidak
        // terus mendorong.
        if (!tabrakan(peta, nx, p.y, RADIUS_PEMAIN)) p.x = nx
        else vel.x = 0
        if (!tabrakan(peta, p.x, ny, RADIUS_PEMAIN)) p.y = ny
        else vel.y = 0
      }
      const tempuh = Math.hypot(p.x - xLama, p.y - yLama)
      const kecepatanAktual = dt > 0 ? tempuh / dt : 0
      const bergerak = kecepatanAktual > 10 && !dialogTerbuka
      if (tempuh > 0) {
        // R10: SFX langkah kaki — satu bunyi tiap ~34 unit dunia yang
        // benar-benar ditempuh (bukan saat mendorong dinding), kaki
        // kiri-kanan bergantian. Melewati jalur SFX biasa (mute/volume
        // pemain dihormati, diam saat tab tersembunyi).
        jarakLangkahRef.current += tempuh
        if (jarakLangkahRef.current >= 34) {
          jarakLangkahRef.current -= 34
          kakiKiriRef.current = !kakiKiriRef.current
          langkah(kakiKiriRef.current)
        }
        // Fase langkah mengikuti jarak tempuh nyata (tempo lama dt*10
        // pada 160 unit/detik = 0,0625 rad/unit), jadi ayun lengan dan
        // langkah kaki tetap seirama di kecepatan baru, saat melambat,
        // dan dengan buff sepatu — kaki tidak meluncur (temuan 4, 11).
        p.fase += tempuh * 0.0625
        // Debu langkah kecil sesekali di kaki saat berjalan cepat;
        // mati total saat reduced-motion (temuan 11).
        if (!reducedRef.current && kecepatanAktual > 110) {
          debuTimerRef.current -= dt
          if (debuTimerRef.current <= 0) {
            debuTimerRef.current = 0.16
            const besarVel = Math.hypot(vel.x, vel.y) || 1
            const sisi = Math.sin(p.fase) > 0 ? 5 : -5
            debuRef.current.push({
              x: p.x - (vel.x / besarVel) * 8 + (-vel.y / besarVel) * sisi,
              y: p.y + 15 - (vel.y / besarVel) * 4,
              vx: -vel.x * 0.08,
              vy: -6,
              t: 0,
            })
            if (debuRef.current.length > 24) debuRef.current.shift()
          }
        }
      }
      if (bergerak) {
        // Arah gambar 8 mata angin dari 4 gambar tokoh yang ada (model
        // tokoh tidak diubah): diagonal menghadap atas/bawah ditambah
        // miring badan ke arah x saat menggambar; nyaris mendatar
        // menghadap kiri/kanan.
        const sumberX = skalaIngin > 0 ? arahX : vel.x
        const sumberY = skalaIngin > 0 ? arahY : vel.y
        const besarSumber = Math.hypot(sumberX, sumberY) || 1
        p.arah =
          Math.abs(sumberY) / besarSumber >= 0.38
            ? sumberY > 0
              ? 'bawah'
              : 'atas'
            : sumberX > 0
              ? 'kanan'
              : 'kiri'
      }
      p.bergerak = bergerak
      // Karakter hidup: input membatalkan emote/idle seketika, tanpa menunda gerak.
      if (bergerak) {
        if (emoteRef.current) { emoteRef.current = null; setEmoteAktif(null) }
        interaksiRef.current = null
        dudukRef.current = false
        diamSejakRef.current = performance.now() / 1000
      } else if (!diamSejakRef.current) {
        diamSejakRef.current = performance.now() / 1000
      }

      // Kamera halus: kejar pemain dengan smoothing eksponensial,
      // deadzone ±24px, dan look-ahead searah gerak (lihat kamera.ts).
      // Mode full-layar: kamera memakai pandang EFEKTIF (unit dunia =
      // pandang CSS / skala cover), supaya kamera menggeser tepat saat
      // peta di-zoom menutup layar.
      const besarVelKamera = Math.hypot(vel.x, vel.y) || 1
      const gerak = bergerak ? { x: vel.x / besarVelKamera, y: vel.y / besarVelKamera } : { x: 0, y: 0 }
      const view = viewRef.current
      const skalaCam = skalaTutup(view.w, view.h, peta.lebar, peta.tinggi)
      perbaruiKamera(camRef.current, p.x, p.y, view.w / skalaCam, view.h / skalaCam, peta.lebar, peta.tinggi, dt, gerak.x, gerak.y)

      // Partikel (F1): majukan tiap frame; atmosfer (V3) hanya di peta
      // luar dan dimatikan saat prefers-reduced-motion.
      perbaruiPartikel(partikelRef.current, dt)
      if (peta.luarRuang && !reducedRef.current) {
        perbaruiAwan(awanRef.current, peta.lebar, dt)
        daunTimerRef.current += dt
        if (daunTimerRef.current >= 1.1) {
          daunTimerRef.current = 0
          // Daun jatuh dari atas jendela pandang yang terlihat (koordinat
          // dunia): bila peta lebih kecil dari pandang, jendela itu mulai
          // dari -offsetPusat, bukan dari kamera. Lebar jendela memakai
          // pandang efektif (CSS / skala cover).
          const skalaDaun = skalaTutup(view.w, view.h, peta.lebar, peta.tinggi)
          spawnDaun(
            partikelRef.current,
            camRef.current.x - offsetPusat(view.w / skalaDaun, peta.lebar),
            camRef.current.y - offsetPusat(view.h / skalaDaun, peta.tinggi),
            view.w / skalaDaun,
          )
        }
      }

      // Ketuk-tujuan macet di tengah jalan (mis. jalur tertutup NPC yang
      // berpindah): cari jalan sekali lagi; bila tetap gagal, batalkan
      // dengan umpan balik terlihat (penanda menyilang + getar + toast),
      // bukan diam-diam seperti sebelumnya (temuan 3).
      const tujuan = tujuanRef.current
      if (tujuan && bergerak) {
        const geser = Math.hypot(p.x - tujuan.terakhirX, p.y - tujuan.terakhirY)
        if (geser < 1) {
          tujuan.macet += dt
        } else {
          tujuan.macet = 0
          tujuan.terakhirX = p.x
          tujuan.terakhirY = p.y
        }
        if (tujuan.macet > 0.6) {
          const npcMacet = tujuan.npcId
            ? npcsRef.current.find((n) => n.id === tujuan.npcId)
            : undefined
          const txMacet = npcMacet ? npcMacet.x : tujuan.x
          const tyMacet = npcMacet ? npcMacet.y : tujuan.y
          const jalurBaru = !tujuan.cobaUlang ? cariJalur(peta, p.x, p.y, txMacet, tyMacet) : null
          if (jalurBaru && jalurBaru.length > 0) {
            tujuan.jalur = jalurBaru
            tujuan.idxJalur = 0
            tujuan.cobaUlang = true
            tujuan.macet = 0
            tujuan.terakhirX = p.x
            tujuan.terakhirY = p.y
            tujuan.x = txMacet
            tujuan.y = tyMacet
          } else {
            tujuanRef.current = null
            penandaRef.current = { x: txMacet, y: tyMacet, gagal: true, t: 0 }
            getar(35)
            showToast(
              npcMacet
                ? `Terhalang — dekati ${npcMacet.nama} dulu untuk bicara`
                : 'Jalan ke titik itu terhalang',
            )
          }
        }
      }
      // Penanda gagal memudar lalu hilang; debu langkah menua.
      if (penandaRef.current?.gagal) {
        penandaRef.current.t += dt
        if (penandaRef.current.t > 0.9) penandaRef.current = null
      }
      if (debuRef.current.length > 0) {
        debuRef.current = debuRef.current.filter((d) => {
          d.t += dt
          d.x += d.vx * dt
          d.y += d.vy * dt
          return d.t < 0.45
        })
      }

      // NPC berkeliaran (dijeda saat dialog terbuka / reduced motion).
      for (const n of npcsRef.current) {
        if (!n.gerak || reducedRef.current || dialogTerbuka) continue
        n.timer -= dt
        if (n.timer <= 0) {
          n.sudut = Math.random() * Math.PI * 2
          n.timer = 2 + Math.random() * 2.5
        }
        const nx = n.x + Math.cos(n.sudut) * 22 * dt
        const ny = n.y + Math.sin(n.sudut) * 22 * dt
        const radius = n.radiusGerak ?? 60
        if (Math.hypot(nx - n.homeX, ny - n.homeY) > radius) {
          n.sudut = Math.atan2(n.homeY - n.y, n.homeX - n.x)
          n.timer = 1
        } else if (!tabrakan(peta, nx, ny, 12)) {
          n.x = nx
          n.y = ny
        } else {
          n.timer = 0
        }
        n.fase += dt * 6
      }

      // Pungut sampah liar dengan berjalan mendekat (dijeda saat dialog
      // terbuka). Hanya titik yang tampil (indeks < sampahLiar, belum
      // dipungut sesi ini) yang bisa dipungut; sampah masuk inventaris
      // `sampahDibawa` (PUNGUT_SAMPAH, sampahLiar tetap -1 seperti dulu)
      // dan baru jadi koin setelah dipilah di Tempat Sampah Terpilah.
      if (!dialogTerbuka) {
        const dunia = saveRef.current.dunia
        for (let i = 0; i < peta.sampah.length; i++) {
          const s = peta.sampah[i]
          // idx global lintas peta: hanya sampah ke-i (i < sampahLiar) yang tampil.
          if (s.idx >= dunia.sampahLiar || trashRef.current[i]) continue
          if (Math.hypot(s.x - p.x, s.y - p.y) < 26) {
            p.arah = arahKe(s.x - p.x, s.y - p.y)
            interaksiRef.current = { id: 'membungkuk', mulai: performance.now() / 1000 }
            trashRef.current[i] = true
            // Item hari ini di titik ini (dek harian: 12 item berbeda).
            const item = itemSampahHarian(s.idx, tanggalHariIni())
            popsRef.current.push({ x: s.x, y: s.y, t: 0, teks: item.name })
            // Tier kecil: 3-4 partikel di titik sampah (tanpa angka —
            // nama sampah sudah tampil lewat pop yang sudah ada).
            feedback(partikelRef.current, 'kecil', s.x, s.y, [], { reduced: reducedRef.current })
            dispatch({ type: 'PUNGUT_SAMPAH', item: item.icon })
            klik()
          }
        }
      }
      // Daftar Kecilku (referensi slice-of-life): tutup botol bank
      // sampah dipungut dengan berjalan mendekat, kucing sekolah dielus
      // saat dekat. Kosmetik kenangan, tanpa koin, sekali per id.
      if (!dialogTerbuka) {
        const kecil = saveRef.current.daftarKecil
        for (const tb of TUTUP_BOTOL) {
          if (tb.peta !== peta.id || kecil?.tutupBotol.includes(tb.id)) continue
          if (Math.hypot(tb.x - p.x, tb.y - p.y) < 26) {
            p.arah = arahKe(tb.x - p.x, tb.y - p.y)
            interaksiRef.current = { id: 'membungkuk', mulai: performance.now() / 1000 }
            popsRef.current.push({ x: tb.x, y: tb.y, t: 0, teks: 'Tutup botol' })
            feedback(partikelRef.current, 'kecil', tb.x, tb.y, [], { reduced: reducedRef.current })
            dispatch({ type: 'DAFTAR_KECIL', jenis: 'tutupBotol', id: tb.id })
            klik()
          }
        }
        for (const kucing of KUCING_SEKOLAH) {
          if (kucing.peta !== peta.id || kecil?.kucing.includes(kucing.id)) continue
          if (Math.hypot(kucing.x - p.x, kucing.y - p.y) < 38) {
            p.arah = arahKe(kucing.x - p.x, kucing.y - p.y)
            interaksiRef.current = { id: 'membungkuk', mulai: performance.now() / 1000 }
            popsRef.current.push({ x: kucing.x, y: kucing.y - 14, t: 0, teks: kucing.nama })
            feedback(partikelRef.current, 'kecil', kucing.x, kucing.y, [], { reduced: reducedRef.current })
            dispatch({ type: 'DAFTAR_KECIL', jenis: 'kucing', id: kucing.id })
            showToast(kucing.sapa)
            klik()
          }
        }
      }
      popsRef.current = popsRef.current.filter((pp) => (pp.t += dt) < 0.6)

      // NPC terdekat untuk tombol Bicara.
      let terdekat: NpcJalan | null = null
      let jarakTerdekat = JARAK_BICARA
      for (const n of npcsRef.current) {
        const d = Math.hypot(n.x - p.x, n.y - p.y)
        if (d < jarakTerdekat) {
          jarakTerdekat = d
          terdekat = n
        }
      }
      const idTerdekat = terdekat ? terdekat.id : null
      if (idTerdekat !== nearbyRef.current) {
        nearbyRef.current = idTerdekat
        setNearby(terdekat)
      }
      // Interaksi dunia terdekat (duduk/baca/minum/siram/kucing).
      let interaksiTerdekat: InteraksiDunia | null = null
      let jarakInteraksi = 62
      for (const it of INTERAKSI_DUNIA) {
        if (it.peta !== peta.id) continue
        const d = Math.hypot(it.x - p.x, it.y - p.y)
        if (d < jarakInteraksi) { jarakInteraksi = d; interaksiTerdekat = it }
      }
      if (interaksiTerdekat?.id !== dekatInteraksiRef.current) {
        dekatInteraksiRef.current = interaksiTerdekat?.id ?? null
        setDekatInteraksi(interaksiTerdekat)
      }
      let kucingTerdekat: { id: string; nama: string; x: number; y: number } | null = null
      let jarakKucing = 78
      for (const kucing of KUCING_SEKOLAH) {
        if (kucing.peta !== peta.id) continue
        const d = Math.hypot(kucing.x - p.x, kucing.y - p.y)
        if (d < jarakKucing) { jarakKucing = d; kucingTerdekat = kucing }
      }
      if (kucingTerdekat?.id !== dekatKucingRef.current) {
        dekatKucingRef.current = kucingTerdekat?.id ?? null
        setDekatKucing(kucingTerdekat)
      }

      // Portal: pemain di dalam rect portal (dilonggarkan 10 unit) ->
      // tombol pindah tampil. Sengaja BUKAN jalan-masuk otomatis: pemain
      // yang mampir ke Gerbang tidak boleh langsung terlempar pulang.
      const portal =
        peta.portal.find(
          (pp) =>
            p.x >= pp.x - 10 &&
            p.x <= pp.x + pp.w + 10 &&
            p.y >= pp.y - 10 &&
            p.y <= pp.y + pp.h + 10,
        ) ?? null
      if (portal?.id !== portalRef.current?.id) {
        portalRef.current = portal
        setDekatPortal(portal)
      }

      // Tempat Sampah Terpilah (hanya di Gerbang): pemain dalam radius 70
      // dari pusat bak -> tombol "Pilah Sampah" tampil.
      const pilah = cariTitik(peta, 'pilah')
      const diPilah = pilah ? Math.hypot(p.x - pilah.x, p.y - pilah.y) <= 70 : false
      if (diPilah !== pilahDekatRef.current) {
        pilahDekatRef.current = diPilah
        setDekatPilah(diPilah)
      }

      // Bank Sampah di Kebun: pemain dalam radius 70 dari meja
      // -> tombol "Setor Sampah" tampil.
      const bank = cariTitik(peta, 'bank-sampah')
      const diBank = bank ? Math.hypot(p.x - bank.x, p.y - bank.y) <= 70 : false
      if (diBank !== bankDekatRef.current) {
        bankDekatRef.current = diBank
        setDekatBank(diBank)
      }

      // Booth Eco-Shop di Kebun: pemain dalam radius 70 dari stan
      // -> tombol "Eco-Shop" tampil.
      const eco = cariTitik(peta, 'eco-shop')
      const diEco = eco ? Math.hypot(p.x - eco.x, p.y - eco.y) <= 70 : false
      if (diEco !== ecoDekatRef.current) {
        ecoDekatRef.current = diEco
        setDekatEco(diEco)
      }

      // Titik cerita baru (hanya flag aktif): bab berikutnya, misi
      // tambahan belum selesai, dan Hari Penilaian sesudah Bab 6.
      // Pemain dalam radius 76 -> tombol masuk tampil.
      const titikDekat = titikBaruRef.current
        ? (titikBaruDiPeta(peta.id, saveRef.current.ceritaBaru).find(
            (t) => Math.hypot(p.x - t.x, p.y - t.y) <= 76,
          ) ?? null)
        : null
      const kunciDekat = titikDekat ? `${titikDekat.jenis}-${titikDekat.bab ?? titikDekat.misiId ?? ''}` : null
      const kunciLama = titikDekatRef.current
        ? `${titikDekatRef.current.jenis}-${titikDekatRef.current.bab ?? titikDekatRef.current.misiId ?? ''}`
        : null
      if (kunciDekat !== kunciLama) {
        titikDekatRef.current = titikDekat
        setDekatTitikBaru(titikDekat)
      }

      // Toast saat masuk zona baru.
      const zona = peta.zona.find((z) => p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h)
      const zonaId = zona ? zona.id : null
      if (zonaId !== zoneRef.current) {
        zoneRef.current = zonaId
        if (zona) {
          pindah()
          showToast(zona.nama)
        }
      }
    }

    const draw = (t: number) => {
      const canvas = canvasRef.current
      const ctx = canvas?.getContext('2d')
      const view = viewRef.current
      if (!canvas || !ctx || view.w <= 0 || view.h <= 0) return
      const dpr = dprRef.current
      // Mode full-layar: skala "cover" (kamera.ts) supaya peta menutup
      // seluruh viewport tanpa stretch — proporsi gambar tetap. Pandang
      // efektif (vw/vh, unit dunia) yang dipakai kamera, offset, awan,
      // partikel, dan tint; koordinat dunia tidak berubah.
      const skala = skalaTutup(view.w, view.h, petaRef.current.lebar, petaRef.current.tinggi) * (view.w < 480 && view.h > view.w ? 1.08 : 1)
      const vw = view.w / skala
      const vh = view.h / skala
      ctx.setTransform(dpr * skala, 0, 0, dpr * skala, 0, 0)
      ctx.clearRect(0, 0, vw, vh)
      const p = playerRef.current
      const peta = petaRef.current
      // Kamera halus (diperbarui tiap frame di update); frame pertama
      // setelah pindah peta sudah hard-cut lewat resetKamera.
      const camX = camRef.current.x
      const camY = camRef.current.y
      // K-1: bila pandang lebih lebar/tinggi dari peta, kamera dijepit ke 0
      // (kamera.ts) dan peta dipusatkan lewat offset ini — bukan lewat
      // kamera negatif. Latar digambar di koordinat dunia (0,0) di dalam
      // translate yang sama dengan aktor, jadi keduanya selalu sejajar.
      // Jendela dunia yang terlihat: [camX-offX, camX-offX+vw].
      const offX = offsetPusat(vw, peta.lebar)
      const offY = offsetPusat(vh, peta.tinggi)
      const jendelaX = camX - offX
      const jendelaY = camY - offY
      ctx.save()
      ctx.translate(offX - camX, offY - camY)
      const statis = staticRef.current
      if (statis) {
        ctx.drawImage(statis, 0, 0)
      }
      // Atmosfer (V3): awan bergerak pelan di atas tanah, di bawah aktor.
      // Hanya di peta luar; di dalam (Kantin) langit tidak ada.
      if (peta.luarRuang) {
        gambarAwan(ctx, awanRef.current, jendelaX, jendelaY, vw, vh)
      }
      // Zona bab yang masih terkunci tampil pudar.
      const saveSekarang = saveRef.current
      for (const z of peta.zona) {
        if (z.chapterId && !selectChapterUnlocked(saveSekarang, z.chapterId)) {
          ctx.fillStyle = 'rgba(10,20,12,0.26)'
          rr(ctx, z.x, z.y, z.w, z.h, 14)
          ctx.fill()
          ctx.fillStyle = '#ffffff'
          ctx.font = fontLabelCanvas(13)
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText('Terkunci', Math.max(jendelaX + 42, Math.min(jendelaX + vw - 42, z.x + z.w / 2)), Math.max(jendelaY + 18, Math.min(jendelaY + vh - 18, z.y + z.h / 2)))
        }
      }
      // Sekolah Hidup + titik cerita baru (hanya flag aktif).
      // Keadaan lokasi digambar sebagai elemen tanah (gambarSekolahHidup:
      // kumuh = genangan keruh + sampah berserakan + tanaman layu,
      // asri = petak bunga + semak + bendera + kupu-kupu), BUKAN tint
      // menyeluruh dan bukan label di koordinat dunia yang bisa berada
      // di luar kamera (D6) — label kondisinya baris tetap di kartu HUD.
      // Di sini hanya lingkaran tanah titik yang digambar (di bawah
      // aktor); lencana + pil label titik digambar SESUDAH aktor dan
      // bak supaya tidak pernah tertutup bak/banner/NPC (D1).
      if (titikBaruRef.current) {
        const cerita = saveRef.current.ceritaBaru
        const aspekId = ASPEK_PETA_BARU[peta.id]
        const infoAspek = INFO_ASPEK.find((a) => a.id === aspekId)
        if (infoAspek) {
          gambarSekolahHidup(
            ctx,
            peta,
            kondisiAspek(cerita?.aspek[infoAspek.id] ?? 40),
            t,
            reducedRef.current,
          )
        }
        for (const titik of titikBaruDiPeta(peta.id, cerita)) {
          const denyut = reducedRef.current ? 0 : Math.sin((t / 1000) * 3 + titik.x * 0.01) * 3
          // Zona kontrol HP (joystick kiri bawah, tombol kanan bawah):
          // elips titik diredupkan supaya tidak menelan joystick.
          const diZonaKontrol = view.w < 480 && titik.y > jendelaY + vh - 150 &&
            (titik.x < jendelaX + 140 || titik.x > jendelaX + vw - 140)
          const alphaTitik = diZonaKontrol ? 0.22 : 1
          // Cincin luar berdenyut + piringan warna titik + cincin putih.
          ctx.strokeStyle = titik.warna
          ctx.globalAlpha = 0.55 * alphaTitik
          ctx.lineWidth = 3
          ctx.beginPath()
          ctx.ellipse(titik.x, titik.y, 44 + denyut * 1.5, 16 + denyut * 0.7, 0, 0, Math.PI * 2)
          ctx.stroke()
          ctx.globalAlpha = 1
          ctx.fillStyle = titik.warna
          ctx.globalAlpha = 0.82 * alphaTitik
          ctx.beginPath()
          ctx.ellipse(titik.x, titik.y, 36 + denyut, 13, 0, 0, Math.PI * 2)
          ctx.fill()
          ctx.globalAlpha = 1
          ctx.strokeStyle = '#ffffff'
          ctx.lineWidth = 3
          ctx.beginPath()
          ctx.ellipse(titik.x, titik.y, 36 + denyut, 13, 0, 0, Math.PI * 2)
          ctx.stroke()
          ctx.strokeStyle = '#f2b705'
          ctx.lineWidth = 2.5
          ctx.setLineDash([9, 7])
          ctx.lineDashOffset = reducedRef.current ? 0 : -(t / 60)
          ctx.beginPath()
          ctx.ellipse(titik.x, titik.y, 40 + denyut, 15, 0, 0, Math.PI * 2)
          ctx.stroke()
          ctx.setLineDash([])
          ctx.lineDashOffset = 0
          // Penanda tengah supaya elips titik tidak kosong: lingkaran
          // putih berisi bintang warna titik di titik berdirinya.
          ctx.fillStyle = '#ffffff'
          ctx.beginPath()
          ctx.arc(titik.x, titik.y, 9, 0, Math.PI * 2)
          ctx.fill()
          ctx.strokeStyle = titik.warna
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.arc(titik.x, titik.y, 9, 0, Math.PI * 2)
          ctx.stroke()
          ctx.fillStyle = titik.warna
          ctx.font = fontLabelCanvas(11)
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText('★', titik.x, titik.y + 0.5)
        }
      }
      // Sampah liar berkilau: hanya N titik pertama yang tampil, N =
      // save.dunia.sampahLiar, dan yang sudah dipungut sesi ini disembunyikan.
      const dunia = saveRef.current.dunia
      const detik = t / 1000
      peta.sampah.forEach((s, i) => {
        if (s.idx >= dunia.sampahLiar || trashRef.current[i]) return
        const denyut = reducedRef.current ? 0.7 : 0.55 + 0.35 * Math.sin(detik * 3 + i * 1.3)
        ctx.globalAlpha = denyut
        ctx.fillStyle = '#ffd54a'
        ctx.beginPath()
        ctx.arc(s.x, s.y - 11, 7, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
        gambarSampah(ctx, s.x, s.y, i)
      })
      // Daftar Kecilku: tutup botol belum terkumpul berkilau kecil,
      // kucing belum dielus diberi penanda hati lembut di atasnya.
      const kecilGambar = saveRef.current.daftarKecil
      for (const tb of TUTUP_BOTOL) {
        if (tb.peta !== peta.id || kecilGambar?.tutupBotol.includes(tb.id)) continue
        ctx.fillStyle = tb.warna
        ctx.beginPath(); ctx.arc(tb.x, tb.y, 5, 0, Math.PI * 2); ctx.fill()
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5
        ctx.beginPath(); ctx.arc(tb.x, tb.y, 5, 0, Math.PI * 2); ctx.stroke()
        ctx.fillStyle = 'rgba(255,255,255,0.9)'
        ctx.beginPath(); ctx.arc(tb.x - 1.5, tb.y - 1.5, 1.6, 0, Math.PI * 2); ctx.fill()
      }
      for (const kucing of KUCING_SEKOLAH) {
        if (kucing.peta !== peta.id || kecilGambar?.kucing.includes(kucing.id)) continue
        const naik = reducedRef.current ? 0 : Math.sin(detik * 2.4) * 2
        ctx.fillStyle = '#e76f9a'
        ctx.font = fontLabelCanvas(11); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        ctx.fillText('♥', kucing.x, kucing.y - 22 + naik)
      }
      // R2: panduan pemula — pemain baru di Gerbang diarahkan ke sampah
      // liar terdekat dengan panah emas yang memantul lembut (tanpa
      // reduced motion: panah diam). Tampil hanya bila belum ada progres
      // apa pun (hasProgress false — hilang begitu sampah pertama
      // dipungut, karena sampahLiar lalu ≠ 3).
      if (peta.id === 'gerbang' && !hasProgress(saveRef.current)) {
        let target: { x: number; y: number } | null = null
        let jarakTarget = Infinity
        for (let i = 0; i < peta.sampah.length; i++) {
          const s = peta.sampah[i]
          if (s.idx >= dunia.sampahLiar || trashRef.current[i]) continue
          const d = Math.hypot(s.x - p.x, s.y - p.y)
          if (d < jarakTarget) {
            jarakTarget = d
            target = s
          }
        }
        if (target) {
          const pantul = reducedRef.current ? 0 : Math.sin(detik * 4) * 4
          const ay = target.y - 30 + pantul
          ctx.fillStyle = '#ffd54a'
          ctx.strokeStyle = '#8d6e00'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(target.x, ay + 12)
          ctx.lineTo(target.x - 8, ay - 2)
          ctx.lineTo(target.x + 8, ay - 2)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
          ctx.beginPath()
          ctx.moveTo(target.x, ay - 2)
          ctx.lineTo(target.x, ay - 14)
          ctx.stroke()
        }
      }
      // Efek pop saat memungut: nama sampah yang masuk tas.
      for (const pp of popsRef.current) {
        const k = pp.t / 0.6
        ctx.globalAlpha = Math.max(0, 1 - k)
        ctx.strokeStyle = '#ffd54a'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(pp.x, pp.y, 6 + k * 18, 0, Math.PI * 2)
        ctx.stroke()
        // Gelombang B: teks putih 13px melayang di atas rumput #93cc6f
        // hanya 1,89:1. Pil gelap (pola label zona) di belakang teks →
        // putih di atas pil ≈7,5:1; pil ikut memudar bersama teks karena
        // globalAlpha sudah diatur di atas.
        ctx.font = fontLabelCanvas(13)
        const lebarPop = ctx.measureText(pp.teks).width
        ctx.fillStyle = NAVY_PIL
        rr(ctx, pp.x - lebarPop / 2 - 8, pp.y - 16 - k * 16 - 11, lebarPop + 16, 22, 11)
        ctx.fill()
        ctx.fillStyle = '#ffffff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(pp.teks, pp.x, pp.y - 16 - k * 16)
        ctx.globalAlpha = 1
      }
      // Dunia Hidup: 3 petak kebun (hanya di Kebun) + kotak maggot (hanya
      // di Pos Maggot), digambar sebelum tint. Di layar sempit label
      // diperkecil supaya tidak bertumpuk.
      const sempit = view.w < 480
      if (peta.id === 'kebun') {
        for (const petak of dunia.petak) {
          const posPetak = cariTitik(peta, petak.id)
          if (posPetak) gambarPetak(ctx, petak, posPetak, sempit)
        }
      }
      const kotakMaggot = cariTitik(peta, 'kotak-maggot')
      if (kotakMaggot) gambarKotakMaggot(ctx, dunia.maggot, kotakMaggot)
      // Tempat Sampah Terpilah: 5 bak di Plaza Gerbang.
      const pilah = cariTitik(peta, 'pilah')
      if (pilah) gambarTempatPilah(ctx, pilahDekatRef.current, pilah, sempit, false, { pixel: pixelRef.current, pemainX: p.x, pemainY: p.y, jendelaX, vw })
      // Bank Sampah: meja setor di Kebun.
      const bank = cariTitik(peta, 'bank-sampah')
      if (bank) gambarBankSampah(ctx, bankDekatRef.current, bank, sempit)
      // Booth Eco-Shop: stan di Kebun.
      const eco = cariTitik(peta, 'eco-shop')
      if (eco) gambarBoothEco(ctx, ecoDekatRef.current, eco, sempit)
      // Panel Surya TIDAK digambar di sini lagi: panel biru sudah masuk
      // lapisan statis (bangunStatis) bila sudah dibeli, dan dibangun ulang
      // sekali saat save.panelSurya berubah (dirty-flag di update()).
      // Tint waktu nyata: satu fillRect transparan setelah dunia digambar,
      // sebelum aktor digambar. Statis, jadi aman untuk reduced motion.
      ctx.fillStyle = warnaTintWaktu()
      ctx.fillRect(jendelaX, jendelaY, vw, vh)
      if (pixelRef.current) gambarKilauLingkunganPixel(ctx, jendelaX, jendelaY, vw, vh, detik, reducedRef.current)
      // NPC + pemain diurutkan sumbu Y supaya yang di depan menutupi yang di belakang.
      const dekatId = nearbyRef.current
      const reduced = reducedRef.current
      // Penanda tujuan ketuk (temuan 3): cincin berdenyut di titik tujuan
      // sampai tokoh tiba; bila jalan terhalang, silang merah memudar.
      // Reduced-motion: cincin diam, silang tidak membesar.
      const penanda = penandaRef.current
      if (penanda) {
        if (penanda.gagal) {
          const k = Math.min(1, penanda.t / 0.9)
          ctx.globalAlpha = reduced ? 0.9 : 0.9 * (1 - k)
          ctx.strokeStyle = '#d64545'
          ctx.lineWidth = 3
          ctx.lineCap = 'round'
          const rSilang = 9 + (reduced ? 0 : k * 5)
          ctx.beginPath()
          ctx.moveTo(penanda.x - rSilang, penanda.y - rSilang)
          ctx.lineTo(penanda.x + rSilang, penanda.y + rSilang)
          ctx.moveTo(penanda.x + rSilang, penanda.y - rSilang)
          ctx.lineTo(penanda.x - rSilang, penanda.y + rSilang)
          ctx.stroke()
          ctx.beginPath()
          ctx.arc(penanda.x, penanda.y, rSilang + 5, 0, Math.PI * 2)
          ctx.stroke()
          ctx.globalAlpha = 1
        } else {
          const denyutPenanda = reduced ? 0 : Math.sin(detik * 5) * 2.5
          ctx.globalAlpha = 0.85
          ctx.strokeStyle = '#ffffff'
          ctx.lineWidth = 4
          ctx.beginPath()
          ctx.ellipse(penanda.x, penanda.y, 16 + denyutPenanda, 7 + denyutPenanda * 0.4, 0, 0, Math.PI * 2)
          ctx.stroke()
          ctx.strokeStyle = '#2e7fa8'
          ctx.lineWidth = 2.5
          ctx.beginPath()
          ctx.ellipse(penanda.x, penanda.y, 16 + denyutPenanda, 7 + denyutPenanda * 0.4, 0, 0, Math.PI * 2)
          ctx.stroke()
          ctx.fillStyle = '#2e7fa8'
          ctx.beginPath()
          ctx.arc(penanda.x, penanda.y, 3, 0, Math.PI * 2)
          ctx.fill()
          ctx.globalAlpha = 1
        }
      }
      // Debu langkah kecil di kaki (temuan 11), di bawah aktor.
      for (const d of debuRef.current) {
        const kDebu = d.t / 0.45
        ctx.globalAlpha = 0.28 * (1 - kDebu)
        ctx.fillStyle = '#e8dcc0'
        ctx.beginPath()
        ctx.ellipse(d.x, d.y, 4 + kDebu * 7, 2 + kDebu * 3, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      const aktor: { y: number; gambar: () => void }[] = []
      for (const n of npcsRef.current) {
        // Tanda "!" untuk NPC yang punya misi tersedia: bab utama (terbuka
        // dan belum selesai) atau Misi Kader (selalu tersedia, belum selesai).
        const adaMisiBab =
          n.chapterId !== null &&
          selectChapterUnlocked(saveSekarang, n.chapterId) &&
          !saveSekarang.chapters[n.chapterId].done
        const adaMisiTugas = n.tugasId !== undefined && !saveSekarang.tugas[n.tugasId].done
        const adaMisi = adaMisiBab || adaMisiTugas
        aktor.push({
          y: n.y,
          gambar: () => {
            // Mode pixel: sprite NPC/Magi + label nama + tanda misi.
            if (pixelRef.current) {
              const namaSprite = n.nama === 'Magi' ? 'magi' : 'npc'
              gambarBayangan(ctx, n.x, n.y + 13, 12, 4)
              if (n.id === dekatId) {
                ctx.strokeStyle = '#ffd54a'
                ctx.lineWidth = 3
                ctx.beginPath()
                ctx.arc(n.x, n.y, 22, 0, Math.PI * 2)
                ctx.stroke()
              }
              const melayang = n.nama === 'Magi' && !reduced ? Math.round(Math.sin(detik * 2.4 + n.x) * 3) : 0
              const berhasil = n.nama === 'Magi'
                ? gambarSpritePixel(ctx, namaSprite, n.x, n.y + 16 + melayang, 50, 'bawah', false, reduced ? 1 : detik + n.x * 0.01)
                : gambarNpcPixelEkspresif(ctx, n.nama, n.x, n.y + 16, 71, detik, reduced, n.id === dekatId, Math.abs(Math.cos(n.sudut)) > Math.abs(Math.sin(n.sudut)) ? (Math.cos(n.sudut) < 0 ? 'kiri' : 'kanan') : (Math.sin(n.sudut) < 0 ? 'atas' : 'bawah'), !!n.gerak && !reduced && dialogRef.current?.id !== n.id, n.fase, {
                  jarak: Math.hypot(p.x - n.x, p.y - n.y),
                  pandangX: Math.max(-1, Math.min(1, (p.x - n.x) / 60)),
                  pandangY: Math.max(-1, Math.min(1, (p.y - n.y) / 60)),
                  balasLambai: n.id === dekatId && emoteRef.current?.id === 'lambai' && detik - emoteRef.current.mulai < 2.6,
                  bicara: dialogRef.current?.id === n.id,
                  kurangiEfek: kurangiEfekRef.current,
                })
              if (berhasil) {
                if (adaMisi) {
                  ctx.fillStyle = '#0a3323'
                  ctx.beginPath(); ctx.arc(n.x + 24, n.y - 58, 11, 0, Math.PI * 2); ctx.fill()
                  ctx.fillStyle = '#ffd75e'; ctx.font = '900 15px system-ui'
                  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
                  ctx.fillText('!', n.x + 24, n.y - 57)
                }
                return
              }
            }
            gambarNpc(
              ctx,
              n,
              n.id === dekatId,
              reduced,
              adaMisi,
              sempit,
              n.id === dialogRef.current?.id,
              // Gambar Magi mengikuti kondisi cerita baru (D5).
              n.nama === 'Magi' && titikBaruRef.current
                ? keadaanMagi(saveSekarang.ceritaBaru).tingkat
                : null,
              { x: jendelaX, y: jendelaY, w: vw, h: vh },
            )
          },
        })
      }
      aktor.push({
        y: p.y,
        gambar: () => {
          // Miring badan mengikuti vektor gerak + ayun mengikuti fase
          // langkah (temuan 2, 11): hanya transformasi gambar di titik
          // kaki, model tokoh chibi tidak diubah sama sekali. Ayun
          // lengan di dalam gambarPemain mengikuti p.fase yang kini
          // seirama jarak tempuh. Reduced-motion: badan tegak diam.
          const velGambar = velRef.current
          const kecepatanGambar = Math.hypot(velGambar.x, velGambar.y)
          const miring =
            reduced || kecepatanGambar < 10
              ? 0
              : Math.max(-1, Math.min(1, velGambar.x / KECEPATAN)) * 0.09 +
                Math.sin(p.fase) * 0.04 * Math.min(1, kecepatanGambar / KECEPATAN)
          // Mode pixel: sprite sesuai jenis + hijab Ruang Ganti.
          if (pixelRef.current) {
            const penampilanPixel = normalisasiPenampilan(
              saveSekarang.penampilan,
              saveSekarang.kostumDipakai,
              saveSekarang.jenisKelamin,
            )
            const namaSprite =
              saveSekarang.jenisKelamin === 'siswa'
                ? 'cowok'
                : penampilanPixel.hijab
                  ? 'hijab'
                  : 'cewek'
            gambarBayangan(ctx, p.x, p.y + 15, 14, 5)
            if (
              gambarPemainPixelEkspresif(ctx, namaSprite, p.x, p.y + 16, 75, p.arah, p.bergerak, p.fase, detik, reduced, penampilanPixel, null, !!dekatId, {
                detikIdle: p.bergerak ? 0 : Math.max(0, detik - diamSejakRef.current),
                emote: (emoteRef.current ?? interaksiRef.current)?.id ?? null,
                emoteMulai: (emoteRef.current ?? interaksiRef.current)?.mulai,
                pandangX: nearbyRef.current ? 0.6 : undefined,
                lingkungan: (() => {
                  const jam = new Date().getHours()
                  if (peta.zona.some((z) => /kolam/i.test(z.nama) && p.x >= z.x - 30 && p.x <= z.x + z.w + 30 && p.y >= z.y - 30 && p.y <= z.y + z.h + 30)) return 'basah' as const
                  if (Math.sin(detik / 14) > 0.86) return 'angin' as const
                  if (jam >= 11 && jam < 15 && peta.luarRuang) return 'panas' as const
                  return null
                })(),
                kurangiEfek: kurangiEfekRef.current,
                duduk: dudukRef.current,
              })
            ) {
              return
            }
          }
          ctx.save()
          ctx.translate(p.x, p.y + 16)
          ctx.rotate(miring)
          ctx.translate(-p.x, -(p.y + 16))
          gambarPemain(
            ctx,
            p,
            reduced,
            warnaKostum(saveSekarang.kostumDipakai),
            saveSekarang.jenisKelamin,
            saveSekarang.pinDuta && buffAktif(saveSekarang, 'pin-duta'),
            // Kecepatan gerak aktual: bayangan mengecil sedikit saat cepat.
            p.bergerak ? kecepatanGambar : 0,
            // Penampilan Ruang Ganti yang tersimpan di akun.
            gayaGambarPenampilan(
              normalisasiPenampilan(saveSekarang.penampilan, saveSekarang.kostumDipakai, saveSekarang.jenisKelamin),
              saveSekarang.jenisKelamin,
            ),
          )
          ctx.restore()
        },
      })
      aktor.sort((a, b) => a.y - b.y)
      for (const a of aktor) a.gambar()
      gambarLatarDepanSore(ctx, jendelaX, jendelaY, vw, vh, detik, reduced, peta.luarRuang)
      // Lapisan label di ATAS tokoh (audit 18 Des sore): label zona,
      // portal, tanaman, dan bak digambar ulang sesudah aktor supaya
      // tidak tertutup tokoh/semak/pil lain. Label NPC digambar paling
      // akhir di lapisan ini (di dalam gambarNpc sudah ada, ini
      // menegaskan ulang di atas label benda).
      for (const z of peta.zona) {
        if (sempit || z.nama === peta.nama) continue
        ctx.font = sempit ? fontLabelCanvas(12) : fontLabelCanvas(14)
        const lebarZona = ctx.measureText(z.nama).width
        const cxZona = Math.max(jendelaX + lebarZona / 2 + 14, Math.min(jendelaX + vw - lebarZona / 2 - 14, z.x + z.w / 2))
        const cyZona = Math.max(jendelaY + 16, z.y + 22)
        ctx.fillStyle = NAVY_PIL
        rr(ctx, cxZona - lebarZona / 2 - 10, cyZona - 13, lebarZona + 20, 24, 12)
        ctx.fill()
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'
        ctx.lineWidth = 1
        rr(ctx, cxZona - lebarZona / 2 - 10, cyZona - 13, lebarZona + 20, 24, 12)
        ctx.stroke()
        ctx.fillStyle = '#ffffff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(z.nama, cxZona, cyZona + 1)
      }
      const kotakLabel: { x: number; y: number; w: number; h: number }[] = []
      for (const portal of peta.portal) {
        if (sempit && Math.hypot(p.x - (portal.x + portal.w / 2), p.y - (portal.y + portal.h / 2)) > 105) continue
        ctx.font = sempit ? fontLabelCanvas(11.5) : fontLabelCanvas(12)
        const lebarPortal = ctx.measureText(portal.label).width
        const cxPortal = Math.max(
          jendelaX + lebarPortal / 2 + 14,
          Math.min(jendelaX + vw - lebarPortal / 2 - 14, portal.x + portal.w / 2),
        )
        // Label portal di ATAS mulut portal, bukan di tengahnya, supaya
        // tidak menutupi nama NPC di dekat portal (Gang Sebelah/Kak Dara).
        const cyPortal = Math.max(
          jendelaY + 15,
          Math.min(jendelaY + vh - 15, portal.y - 14),
        )
        // Hanya gambar ulang bila portal (sebagian) terlihat.
        if (portal.x + portal.w < jendelaX || portal.x > jendelaX + vw || portal.y + portal.h < jendelaY || portal.y > jendelaY + vh) continue
        ctx.fillStyle = NAVY_PIL
        rr(ctx, cxPortal - lebarPortal / 2 - 8, cyPortal - 11, lebarPortal + 16, 22, 11)
        ctx.fill()
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'
        ctx.lineWidth = 1
        rr(ctx, cxPortal - lebarPortal / 2 - 8, cyPortal - 11, lebarPortal + 16, 22, 11)
        ctx.stroke()
        ctx.fillStyle = '#ffffff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(portal.label, cxPortal, cyPortal + 1)
        kotakLabel.push({ x: cxPortal, y: cyPortal, w: lebarPortal + 16, h: 22 })
      }
      if (peta.id === 'kebun') {
        for (const petak of dunia.petak) {
          const posPetak = cariTitik(peta, petak.id)
          if (posPetak) gambarPetak(ctx, petak, posPetak, sempit, true)
        }
      }
      // Cadangkan kotak pil misi (mis. Gang Sebelah) SEBELUM label NPC:
      // pil digambar paling akhir, jadi tanpa cadangan ini ia menutupi
      // nama NPC di bawahnya (Kak Dara, screenshot pengguna).
      if (titikBaruRef.current) {
        for (const titik of titikBaruDiPeta(peta.id, saveRef.current.ceritaBaru)) {
          const jarakTokoh = Math.hypot(p.x - titik.x, p.y - titik.y)
          if (sempit && jarakTokoh > (titik.jenis === 'tambahan' ? 180 : 250)) continue
          ctx.font = sempit ? fontLabelCanvas(11) : fontLabelCanvas(13)
          const lebarTitik = ctx.measureText(titik.labelPeta).width
          const labelXTitik = Math.max(
            Math.max(lebarTitik / 2 + 12, jendelaX + lebarTitik / 2 + 14),
            Math.min(Math.min(peta.lebar - lebarTitik / 2 - 12, jendelaX + vw - lebarTitik / 2 - 14), titik.x),
          )
          const labelYTitik = Math.max(jendelaY + 18, Math.min(titik.y + titik.labelDy, titik.y - 70))
          kotakLabel.push({ x: labelXTitik, y: labelYTitik, w: lebarTitik + 22, h: 26 })
        }
      }
      // Satu label per tokoh: manajer label anti-tabrak, dekat saja,
      // dedupe per id, dijepit ke layar. Tidak ada label NPC lain.
      const labelSudah = new Set<string>()
      let jumlahLabelNpc = 0
      for (const n of [...npcsRef.current].sort((a, b) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(p.x - b.x, p.y - b.y))) {
        if (labelSudah.has(n.id)) continue
        labelSudah.add(n.id)
        if (n.x < jendelaX - 20 || n.x > jendelaX + vw + 20 || n.y < jendelaY - 30 || n.y > jendelaY + vh + 20) continue
        if (Math.hypot(p.x - n.x, p.y - n.y) > (sempit ? 175 : 420) && n.id !== dekatId) continue
        // Maksimal 6 label NPC sekaligus di HP (konsensus audit model
        // lain): yang terdekat menang, sisanya tanpa label sampai dekat.
        if (sempit && jumlahLabelNpc >= 6 && n.id !== dekatId) continue
        ctx.font = fontLabelCanvas(sempit ? 11.5 : 12.5)
        const lebarNamaNpc = ctx.measureText(n.nama).width
        const setengahPilNpc = lebarNamaNpc / 2 + 7
        const cxNpc = Math.max(jendelaX + setengahPilNpc + 8, Math.min(jendelaX + vw - setengahPilNpc - 8, n.x))
        // Label DI BAWAH KAKI (konsensus Hermes/Claude/Hoonify/NVIDIA):
        // tubuh chibi utuh tidak tertutup label di atas kepala.
        let cyNpc = Math.max(jendelaY + 13, Math.min(jendelaY + vh - 13, n.y + 22))
        // Anti-tabrak: geser label ke bawah sampai tidak menimpa label lain.
        for (const dy of [0, 20, -20]) {
          const calon = cyNpc + dy
          if (calon < jendelaY + 13 || calon > jendelaY + vh - 13) continue
          const tabrak = kotakLabel.some((k) => Math.abs(k.x - cxNpc) < (k.w + lebarNamaNpc + 14) / 2 && Math.abs(k.y - calon) < (k.h + 18) / 2 + 2)
          if (!tabrak) { cyNpc = calon; break }
        }
        if (cyNpc > jendelaY + vh - 13) continue
        jumlahLabelNpc += 1
        kotakLabel.push({ x: cxNpc, y: cyNpc, w: lebarNamaNpc + 14, h: 18 })
        ctx.fillStyle = NAVY_PIL
        rr(ctx, cxNpc - setengahPilNpc, cyNpc - 9, lebarNamaNpc + 14, 18, 9)
        ctx.fill()
        ctx.strokeStyle = 'rgba(255,255,255,0.4)'
        ctx.lineWidth = 1
        rr(ctx, cxNpc - setengahPilNpc, cyNpc - 9, lebarNamaNpc + 14, 18, 9)
        ctx.stroke()
        ctx.fillStyle = '#ffffff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(n.nama, cxNpc, cyNpc + 0.5)
      }
      // Pin kenangan di tas avatar (hanya flag aktif): tas punggung
      // navy di sisi avatar dengan pin emas berbingkai putih berjajar
      // di tutupnya — terlihat sebagai benda yang dibawa, bukan titik
      // melayang di atas kepala. Pin terakhir berkilau pelan.
      if (titikBaruRef.current) {
        const jumlahPin = saveRef.current.ceritaBaru?.pin.length ?? 0
        // Pin kenangan kecil menempel tali ransel di bahu kanan tokoh,
        // bukan tas terpisah seperti tong di kaki.
        for (let i = 0; i < Math.min(jumlahPin, 6); i++) {
          const px = p.x + 10 + (i % 2) * 5
          const py = p.y - 24 + Math.floor(i / 2) * 5.5
          ctx.fillStyle = '#f2b705'
          ctx.strokeStyle = '#ffffff'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.arc(px, py, 2.2, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
        }
      }
      // Partikel + angka melayang (F1): koordinat dunia, di atas aktor,
      // mengikuti kamera (sudah di dalam translate ke koordinat dunia).
      gambarPartikel(ctx, partikelRef.current, jendelaX, jendelaY, vw, vh)
      // Lencana + pil label titik cerita baru digambar paling akhir di
      // ruang dunia: di atas bak pilah, banner zona, NPC, dan pemain,
      // jadi tidak pernah tertutup (D1). Pil memakai labelPeta singkat
      // dan labelDy per titik (diselang-seling di Gerbang supaya pil
      // tidak bertumpuk di 360px), dihubungkan garis putus ke titiknya.
      if (titikBaruRef.current) {
        const cerita = saveRef.current.ceritaBaru
        for (const titik of titikBaruDiPeta(peta.id, cerita)) {
          const pantul = reducedRef.current
            ? 0
            : Math.sin((t / 1000) * 4 + titik.x * 0.02) * 3.5
          // Pil selalu di atas lencana nomor (lencana di titik.y-38,
          // jari-jari 14): labelDy Bab 1 (-38) dulu segaris lencana
          // sehingga pil tertutup lingkaran angka.
          const labelY = Math.max(jendelaY + 18, Math.min(titik.y + titik.labelDy, titik.y - 70))
          // Audit playtest 17 Des 2026: di layar sempit label misi
          // tambahan hanya tampil saat tokoh dekat (lencana + tetap
          // terlihat); label bab dan Hari Penilaian selalu tampil.
          const jarakTokoh = Math.hypot(playerRef.current.x - titik.x, playerRef.current.y - titik.y)
          const tampilLabel = !(sempit && jarakTokoh > (titik.jenis === 'tambahan' ? 180 : 250))
          ctx.font = sempit
            ? fontLabelCanvas(11)
            : fontLabelCanvas(13)
          const lebarLabel = ctx.measureText(titik.labelPeta).width
          // Pil dijepit ke jendela kamera juga, bukan hanya lebar dunia,
          // supaya label titik di tepi kanan/kiri layar 360px tidak
          // terpotong (D1).
          const labelX = Math.max(
            Math.max(lebarLabel / 2 + 12, jendelaX + lebarLabel / 2 + 14),
            Math.min(
              Math.min(peta.lebar - lebarLabel / 2 - 12, jendelaX + vw - lebarLabel / 2 - 14),
              titik.x,
            ),
          )
          if (tampilLabel) {
          // Garis penghubung pil ke titik.
          ctx.strokeStyle = 'rgba(255,255,255,0.85)'
          ctx.lineWidth = 2
          ctx.setLineDash([4, 4])
          ctx.beginPath()
          ctx.moveTo(labelX, labelY + 13)
          ctx.lineTo(titik.x, titik.y - 16)
          ctx.stroke()
          ctx.setLineDash([])
          // Pil label navy berbingkai warna titik.
          ctx.fillStyle = NAVY_PIL
          rr(ctx, labelX - lebarLabel / 2 - 11, labelY - 13, lebarLabel + 22, 26, 13)
          ctx.fill()
          ctx.strokeStyle = titik.warna
          ctx.lineWidth = 2.5
          rr(ctx, labelX - lebarLabel / 2 - 11, labelY - 13, lebarLabel + 22, 26, 13)
          ctx.stroke()
          ctx.fillStyle = '#ffffff'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(titik.labelPeta, labelX, labelY + 1)
          }
          // Lencana melayang di atas titik: nomor bab, + untuk misi
          // tambahan, bintang untuk Hari Penilaian.
          let ay = titik.y - 38 + pantul
          if (sempit && ay > jendelaY + vh - 150 && (titik.x < jendelaX + 140 || titik.x > jendelaX + vw - 140)) {
            ay = jendelaY + vh - 150
          }
          ctx.fillStyle = '#f2b705'
          ctx.strokeStyle = '#8d6e00'
          ctx.lineWidth = 2.5
          ctx.beginPath()
          ctx.arc(titik.x, ay, 14, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
          ctx.strokeStyle = '#ffffff'
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.arc(titik.x, ay, 11, 0, Math.PI * 2)
          ctx.stroke()
          ctx.fillStyle = '#5a3d00'
          ctx.font = fontLabelCanvas(15)
          const tanda =
            titik.jenis === 'bab'
              ? String(titik.bab ?? '!')
              : titik.jenis === 'penilaian'
                ? '★'
                : '+'
          ctx.fillText(tanda, titik.x, ay + 1)
        }
        // Penanda tepi: titik bab/Hari Penilaian yang terpotong atau di
        // luar jendela kamera tetap punya penanda arah di tepi layar
        // (audit: Kak Bimo/titik bab terpotong tanpa penanda).
        for (const titik of titikBaruDiPeta(peta.id, cerita)) {
          if (titik.jenis === 'tambahan') continue
          const diDalam =
            titik.x > jendelaX + 30 && titik.x < jendelaX + vw - 30 &&
            titik.y > jendelaY + 30 && titik.y < jendelaY + vh - 30
          if (diDalam) continue
          let ex = Math.max(jendelaX + 24, Math.min(jendelaX + vw - 24, titik.x))
          let ey = Math.max(jendelaY + 24, Math.min(jendelaY + vh - 24, titik.y))
          // Zona aman kontrol HP: joystick kiri bawah, tombol kanan bawah.
          if (sempit && ey > jendelaY + vh - 150 && (ex < jendelaX + 130 || ex > jendelaX + vw - 130)) {
            ey = jendelaY + vh - 150
          }
          const sudut = Math.atan2(titik.y - ey, titik.x - ex)
          ctx.save()
          ctx.translate(ex, ey)
          ctx.fillStyle = '#f2b705'
          ctx.strokeStyle = '#8d6e00'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.arc(0, 0, 15, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
          ctx.fillStyle = '#5a3d00'
          ctx.font = fontLabelCanvas(13)
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(titik.jenis === 'bab' ? String(titik.bab ?? '!') : '★', 0, 0.5)
          ctx.rotate(sudut)
          ctx.fillStyle = '#f2b705'
          ctx.beginPath()
          ctx.moveTo(24, 0)
          ctx.lineTo(15, -6)
          ctx.lineTo(15, 6)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
          ctx.restore()
        }
        // Penanda tepi yang sama untuk NPC penjaga arkade/misi yang
        // badannya terpotong tepi (mis. Kak Bimo di tepi kanan).
        for (const n of npcsRef.current) {
          if (sempit) continue // panah NPC tepi membingungkan di HP; penanda misi tetap ada
          const terpotong =
            n.x < jendelaX + 18 || n.x > jendelaX + vw - 18 ||
            n.y < jendelaY + 24 || n.y > jendelaY + vh - 18
          const jauh =
            n.x < jendelaX - 90 || n.x > jendelaX + vw + 90 ||
            n.y < jendelaY - 90 || n.y > jendelaY + vh + 90
          if (!terpotong || jauh) continue
          const ex = Math.max(jendelaX + 20, Math.min(jendelaX + vw - 20, n.x))
          const ey = Math.max(jendelaY + 20, Math.min(jendelaY + vh - 20, n.y))
          const sudut = Math.atan2(n.y - ey, n.x - ex)
          ctx.save()
          ctx.translate(ex, ey)
          ctx.rotate(sudut)
          ctx.fillStyle = 'rgba(22,50,79,0.85)'
          ctx.beginPath()
          ctx.moveTo(14, 0)
          ctx.lineTo(2, -8)
          ctx.lineTo(2, 8)
          ctx.closePath()
          ctx.fill()
          ctx.restore()
        }
        // Pil keadaan Magi di atas namanya (gambar Magi sendiri sudah
        // berubah; pil ini penegas teksnya).
        if (peta.id === 'maggot') {
          const magiNpc = npcsRef.current.find((n) => n.id === 'magi')
          if (magiNpc) {
            const labelMagi = keadaanMagi(cerita).label
            ctx.font = fontLabelCanvas(12)
            const lebarMagi = ctx.measureText(labelMagi).width
            ctx.fillStyle = NAVY_PIL
            rr(ctx, magiNpc.x - lebarMagi / 2 - 10, magiNpc.y - 72, lebarMagi + 20, 23, 11.5)
            ctx.fill()
            ctx.strokeStyle = WARNA_MAGI.badan
            ctx.lineWidth = 2
            rr(ctx, magiNpc.x - lebarMagi / 2 - 10, magiNpc.y - 72, lebarMagi + 20, 23, 11.5)
            ctx.stroke()
            ctx.fillStyle = '#ffffff'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText(labelMagi, magiNpc.x, magiNpc.y - 60)
          }
        }
      }
      ctx.restore()

      // Ruang layar (langit pagi + joystick) digambar tanpa zoom dunia:
      // kembalikan transform ke dpr saja supaya koordinatnya tetap
      // piksel CSS layar, bukan unit dunia yang di-zoom.
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // Langit pagi + sinar matahari (V3): overlay ruang layar yang SANGAT
      // tipis (alpha maks 0,10), hanya di peta luar.
      if (peta.luarRuang) {
        gambarLangitPagi(ctx, view.w, view.h)
      }

      // Joystick virtual melayang (temuan 1) hanya untuk perangkat
      // sentuh (pointer: coarse); di laptop tidak digambar sama sekali.
      // Saat aktif, pusatnya di titik sentuh pertama separuh kiri layar
      // dan knob mengikuti jempol; saat lepas, kembali jadi petunjuk
      // redup di kiri bawah (naik 164px bila tombol portal tampil,
      // C-5, supaya tidak tertutup tombol itu). Gambar di canvas selalu
      // di bawah tombol HTML, jadi joystick tidak pernah menutupi
      // tombol portal atau dock HP.
      if (coarseRef.current) {
        const joy = joyRef.current
        const aman = insetAman()
        // Bayangan joystick diam dibuat kecil di pojok (jari-jari 36,
        // lebih redup) supaya tidak menutupi tokoh di kiri bawah
        // seperti Pak Plastik; saat disentuh ukurannya penuh.
        const cx = joy.aktif ? joy.cx : 52 + aman.kiri
        const cy = joy.aktif ? joy.cy : view.h - aman.bawah - (portalRef.current ? 132 : 52)
        const jariJoy = joy.aktif ? JARI_JOYSTICK : 36
        const kuat = joy.aktif ? 1 : 0.62
        // Cincin luar tegas (garis 3px) + cincin dalam tipis supaya area
        // joystick terbaca sebagai kontrol, bukan noda di peta.
        ctx.globalAlpha = 0.38 * kuat
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.arc(cx, cy, jariJoy, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 0.75 * kuat
        ctx.strokeStyle = '#16324f'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(cx, cy, jariJoy, 0, Math.PI * 2)
        ctx.stroke()
        ctx.globalAlpha = 0.35 * kuat
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(cx, cy, jariJoy - 7, 0, Math.PI * 2)
        ctx.stroke()
        // Knob mengikuti jempol (dibatasi jari-jari di onPointerMove);
        // saat aktif lebih pekat + garis tepi kuning supaya arah terbaca.
        const kx = cx + (joy.aktif ? joy.kx : 0)
        const ky = cy + (joy.aktif ? joy.ky : 0)
        ctx.globalAlpha = joy.aktif ? 0.9 : 0.62
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.arc(kx, ky, joy.aktif ? 22 : 15, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = joy.aktif ? 0.85 : 0.65
        ctx.strokeStyle = '#f2b705'
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.arc(kx, ky, joy.aktif ? 22 : 15, 0, Math.PI * 2)
        ctx.stroke()
        ctx.globalAlpha = 1
      }
    }

    const frame = (t: number) => {
      const dt = Math.min(0.05, Math.max(0, (t - lastRef.current) / 1000))
      lastRef.current = t
      update(dt)
      draw(t)
      rafRef.current = requestAnimationFrame(frame)
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      const key = e.key.toLowerCase()
      if (key === 'escape') {
        if (bankRef.current) tutupBankRef.current()
        else if (pilahRef.current) tutupPilahRef.current()
        else tutupDialogRef.current()
        return
      }
      const diTombol = tag === 'BUTTON'
      if (key.startsWith('arrow')) {
        e.preventDefault()
        keysRef.current.add(key)
        return
      }
      if (key === ' ') {
        if (!diTombol) e.preventDefault()
        if (diTombol) return
        if (dialogRef.current) {
          lanjutDialogRef.current()
          return
        }
        if (pilahRef.current) return
        if (bankRef.current) return
        const dekat = npcsRef.current.find((n) => n.id === nearbyRef.current)
        if (titikDekatRef.current && masukTitikBaruRef.current) masukTitikBaruRef.current(titikDekatRef.current)
        else if (dekat) bukaDialogRef.current(dekat)
        else if (pilahDekatRef.current) bukaPilahRef.current()
        else if (bankDekatRef.current) bukaBankRef.current()
        else if (ecoDekatRef.current) bukaEcoRef.current()
        else if (portalRef.current) pindahPortalRef.current(portalRef.current)
        return
      }
      if (key === 'w' || key === 'a' || key === 's' || key === 'd') {
        keysRef.current.add(key)
        return
      }
      if (diTombol) return
      if (dialogRef.current) {
        if (key === 'e' || key === 'enter') lanjutDialogRef.current()
        return
      }
      if (pilahRef.current) return
      if (bankRef.current) return
      if (key === 'e' || key === 'enter') {
        const dekat = npcsRef.current.find((n) => n.id === nearbyRef.current)
        if (titikDekatRef.current && masukTitikBaruRef.current) masukTitikBaruRef.current(titikDekatRef.current)
        else if (dekat) bukaDialogRef.current(dekat)
        else if (pilahDekatRef.current) bukaPilahRef.current()
        else if (bankDekatRef.current) bukaBankRef.current()
        else if (ecoDekatRef.current) bukaEcoRef.current()
        else if (portalRef.current) pindahPortalRef.current(portalRef.current)
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase())
    }
    const onBlur = () => {
      keysRef.current.clear()
      joyRef.current = { ...joyRef.current, aktif: false, id: null, vx: 0, vy: 0, kx: 0, ky: 0 }
      tujuanRef.current = null
      penandaRef.current = null
    }
    const onVisibility = () => {
      if (document.hidden) {
        if (rafRef.current) cancelAnimationFrame(rafRef.current)
        rafRef.current = 0
      } else {
        lastRef.current = performance.now()
        if (!rafRef.current) rafRef.current = requestAnimationFrame(frame)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    document.addEventListener('visibilitychange', onVisibility)
    lastRef.current = performance.now()
    rafRef.current = requestAnimationFrame(frame)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('visibilitychange', onVisibility)
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  // ---------------------------------------------------------- pointer ----

  const posisiPointer = (e: React.PointerEvent) => {
    const rect = wrapRef.current?.getBoundingClientRect()
    if (!rect) return { x: 0, y: 0 }
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (dialogRef.current || pilahRef.current || bankRef.current) return
    // Sentuhan pada elemen UI HTML di atas canvas (tombol portal, dock,
    // chip, toast, kartu dialog) bukan joystick dan bukan ketuk-tujuan:
    // hanya sentuhan yang benar-benar mendarat di canvas yang dihitung.
    if (e.target !== canvasRef.current) return
    // C-23: klik kanan bukan perintah jalan — abaikan (menu konteks
    // browser tetap bisa dibuka; hanya tombol kiri/sentuh yang jalan).
    if (e.button === 2) return
    // Jari kedua selagi joystick aktif diabaikan supaya pusat joystick
    // tidak melompat di tengah jalan.
    if (joyRef.current.aktif) return
    // Klik mouse membatalkan ketuk-tujuan yang sedang berjalan; klik baru
    // (tap) akan menetapkan target baru di onPointerUp.
    if (e.pointerType === 'mouse') {
      tujuanRef.current = null
      if (penandaRef.current && !penandaRef.current.gagal) penandaRef.current = null
    }
    const pos = posisiPointer(e)
    const view = viewRef.current
    // Joystick melayang (temuan 1): sentuhan pertama di separuh kiri
    // layar (pointer coarse) jadi pusat joystick di titik itu juga,
    // dijepit supaya lingkaran tetap di dalam layar. Ketukan singkat
    // tanpa geser tetap jadi ketuk-tujuan di onPointerUp. Mouse tidak
    // pernah mengaktifkan joystick.
    if (e.pointerType !== 'mouse' && coarseRef.current && pos.x < view.w / 2) {
      const aman = insetAman()
      const cx = Math.max(JARI_JOYSTICK + 4 + aman.kiri, Math.min(view.w - JARI_JOYSTICK - 4 - aman.kanan, pos.x))
      const cy = Math.max(JARI_JOYSTICK + 4 + aman.atas, Math.min(view.h - JARI_JOYSTICK - 4 - aman.bawah, pos.y))
      joyRef.current = {
        aktif: true,
        id: e.pointerId,
        cx,
        cy,
        kx: 0,
        ky: 0,
        vx: 0,
        vy: 0,
        mulai: performance.now(),
        geserMaks: 0,
        awalX: pos.x,
        awalY: pos.y,
      }
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      return
    }
    tapRef.current = { id: e.pointerId, x: pos.x, y: pos.y, t: performance.now() }
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const joy = joyRef.current
    if (joy.aktif && joy.id === e.pointerId) {
      const pos = posisiPointer(e)
      const dxPiksel = pos.x - joy.cx
      const dyPiksel = pos.y - joy.cy
      const jarakPiksel = Math.hypot(dxPiksel, dyPiksel)
      joy.geserMaks = Math.max(joy.geserMaks, jarakPiksel)
      // Knob mengikuti jempol, dibatasi jari-jari gerak knob.
      const batasKnob = JARI_JOYSTICK - 14
      const skalaKnob = jarakPiksel > batasKnob ? batasKnob / jarakPiksel : 1
      joy.kx = dxPiksel * skalaKnob
      joy.ky = dyPiksel * skalaKnob
      // Analog sesudah deadzone 12% jari-jari (temuan 2): di bawah
      // deadzone nol (jempol diam tidak membuat tokoh merayap), di
      // atasnya diskalakan ulang 0..1 sampai tepi lingkaran.
      const besar = jarakPiksel / JARI_JOYSTICK
      if (besar <= DEADZONE_JOYSTICK || jarakPiksel === 0) {
        joy.vx = 0
        joy.vy = 0
      } else {
        const analog = Math.min(1, (besar - DEADZONE_JOYSTICK) / (1 - DEADZONE_JOYSTICK))
        joy.vx = (dxPiksel / jarakPiksel) * analog
        joy.vy = (dyPiksel / jarakPiksel) * analog
      }
      return
    }
    // Kursor pointer saat mouse hover di atas objek interaktif (NPC, sampah
    // liar, petak kebun, kotak maggot); default di tanah kosong.
    if (e.pointerType === 'mouse') {
      const canvas = canvasRef.current
      if (canvas) {
        const pos = posisiPointer(e)
        const camX = camRef.current.x
        const camY = camRef.current.y
        // Ketukan layar -> koordinat dunia: bagi skala cover dulu (piksel
        // CSS -> unit dunia), kurangi offset pemusatan (K-1) lalu tambah
        // kamera. Offset memakai pandang efektif (CSS / skala).
        const skala = skalaTutup(viewRef.current.w, viewRef.current.h, peta.lebar, peta.tinggi) * (viewRef.current.w < 480 && viewRef.current.h > viewRef.current.w ? 1.08 : 1)
        const wx = pos.x / skala - offsetPusat(viewRef.current.w / skala, peta.lebar) + camX
        const wy = pos.y / skala - offsetPusat(viewRef.current.h / skala, peta.tinggi) + camY
        const dunia = saveRef.current.dunia
        const pilah = cariTitik(peta, 'pilah')
        const bank = cariTitik(peta, 'bank-sampah')
        const eco = cariTitik(peta, 'eco-shop')
        const kotak = cariTitik(peta, 'kotak-maggot')
        const diAtasInteraktif =
          npcsRef.current.some((n) => Math.hypot(n.x - wx, n.y - wy) < 46) ||
          peta.portal.some((pp) => Math.hypot(pp.x + pp.w / 2 - wx, pp.y + pp.h / 2 - wy) < 46) ||
          (pilah ? Math.hypot(pilah.x - wx, pilah.y - wy) < 70 : false) ||
          (bank ? Math.hypot(bank.x - wx, bank.y - wy) < 46 : false) ||
          (eco ? Math.hypot(eco.x - wx, eco.y - wy) < 46 : false) ||
          peta.sampah.some(
            (s, i) =>
              s.idx < dunia.sampahLiar && !trashRef.current[i] && Math.hypot(s.x - wx, s.y - wy) < 30,
          ) ||
          dunia.petak.some((pp) => {
            const q = cariTitik(peta, pp.id)
            return q ? Math.hypot(q.x - wx, q.y - wy) < 30 : false
          }) ||
          (kotak ? Math.hypot(kotak.x - wx, kotak.y - wy) < 30 : false)
        canvas.style.cursor = diAtasInteraktif ? 'pointer' : 'default'
      }
    }
  }

  const onPointerCancel = (e: React.PointerEvent) => {
    // Sentuhan dibatalkan sistem (mis. gestur OS): berhenti, tanpa
    // mengubahnya jadi ketuk-tujuan.
    if (joyRef.current.aktif && joyRef.current.id === e.pointerId) {
      joyRef.current = { ...joyRef.current, aktif: false, id: null, vx: 0, vy: 0, kx: 0, ky: 0 }
    }
    if (tapRef.current?.id === e.pointerId) tapRef.current = null
  }

  const onPointerUp = (e: React.PointerEvent) => {
    const joy = joyRef.current
    if (joy.aktif && joy.id === e.pointerId) {
      const singkat = performance.now() - joy.mulai <= 350 && joy.geserMaks <= 10
      const titikKetuk = { id: e.pointerId, x: joy.awalX, y: joy.awalY, t: joy.mulai }
      // Lepas = berhenti; joystick hilang kembali jadi petunjuk redup.
      joyRef.current = { ...joy, aktif: false, id: null, vx: 0, vy: 0, kx: 0, ky: 0 }
      if (!singkat) return
      // Ketukan singkat tanpa geser berarti di separuh kiri tetap
      // ketuk-tujuan (NPC/portal/titik/tanah), bukan joystick.
      tapRef.current = titikKetuk
    }
    const tap = tapRef.current
    if (!tap || tap.id !== e.pointerId) return
    tapRef.current = null
    if (dialogRef.current || pilahRef.current || bankRef.current) return
    const pos = posisiPointer(e)
    if (performance.now() - tap.t > 350 || Math.hypot(pos.x - tap.x, pos.y - tap.y) > 14) return
    // Ketuk NPC di canvas.
    const p = playerRef.current
    const camX = camRef.current.x
    const camY = camRef.current.y
    // Ketukan layar -> koordinat dunia: bagi skala cover dulu (piksel CSS
    // -> unit dunia), kurangi offset pemusatan (K-1) lalu tambah kamera.
    const skala = skalaTutup(viewRef.current.w, viewRef.current.h, peta.lebar, peta.tinggi) * (viewRef.current.w < 480 && viewRef.current.h > viewRef.current.w ? 1.08 : 1)
    const wx = pos.x / skala - offsetPusat(viewRef.current.w / skala, peta.lebar) + camX
    const wy = pos.y / skala - offsetPusat(viewRef.current.h / skala, peta.tinggi) + camY
    // Titik cerita baru: ketuk titik untuk masuk bila sudah dekat;
    // ketuk dari jauh berjalan mendekat dulu.
    if (titikBaru) {
      const titikKetuk = titikBaruDiPeta(peta.id, save.ceritaBaru).find(
        (t) => Math.hypot(t.x - wx, t.y - wy) < 70,
      )
      if (titikKetuk) {
        if (Math.hypot(titikKetuk.x - p.x, titikKetuk.y - p.y) <= 76) {
          onMasukTitikBaru?.(titikKetuk)
        } else {
          tetapkanTujuan(titikKetuk.x, titikKetuk.y + 34)
        }
        return
      }
    }
    const npc = npcsRef.current.find((n) => Math.hypot(n.x - wx, n.y - wy) < 46)
    if (npc) {
      if (Math.hypot(npc.x - p.x, npc.y - p.y) <= JARAK_BICARA) bukaDialog(npc)
      else {
        // Ketuk/klik dari jauh: jalan mendekat, dialog terbuka otomatis
        // saat sampai. Sebelumnya hanya mouse yang bisa — sentuhan hanya
        // mendapat toast "dekati dulu" sehingga interaksi di HP terasa mati.
        tetapkanTujuan(npc.x, npc.y, npc.id)
      }
      return
    }

    // Portal: ketuk untuk pindah bila sudah dekat; ketuk dari jauh
    // berjalan mendekat dulu (tombol pindah muncul saat sampai).
    const portal = peta.portal.find((pp) => {
      const pcx = pp.x + pp.w / 2
      const pcy = pp.y + pp.h / 2
      return Math.hypot(pcx - wx, pcy - wy) < 46
    })
    if (portal) {
      const portalCx = portal.x + portal.w / 2
      const portalCy = portal.y + portal.h / 2
      if (Math.hypot(portalCx - p.x, portalCy - p.y) <= 70) {
        pindahPortal(portal)
      } else {
        // Ketuk/klik dari jauh: jalan mendekat dulu.
        tetapkanTujuan(portalCx, portalCy)
      }
      return
    }

    // --- Perawatan Dunia Hidup (ketuk sederhana, bukan gestur) ---
    // Ketuk hanya berlaku bila pemain dalam jarak 70 unit dunia dari objek.
    const dunia = save.dunia
    const sekarang = Date.now()
    const dekatObjek = (x: number, y: number) => Math.hypot(x - p.x, y - p.y) <= 70

    // Tempat Sampah Terpilah (hanya di Gerbang): ketuk untuk membuka dialog pilah.
    if (
      pilahPos &&
      wx >= pilahPos.x - 110 &&
      wx <= pilahPos.x + 110 &&
      wy >= pilahPos.y - 56 &&
      wy <= pilahPos.y + 36
    ) {
      if (!dekatObjek(pilahPos.x, pilahPos.y)) {
        // Ketuk/klik dari jauh: jalan mendekat dulu, lalu ketuk lagi untuk membuka.
        tetapkanTujuan(pilahPos.x, pilahPos.y + 46)
        return
      }
      bukaPilah()
      return
    }

    // Bank Sampah di Kebun: ketuk meja untuk membuka dialog setor.
    // Rect persis meja (x492-588, y85-115): jauh dari petak-2 (bedeng
    // x280-320, y140-162) — ketukan di bedeng petak tetap merawat petak.
    if (
      bankPos &&
      wx >= bankPos.x - 48 &&
      wx <= bankPos.x + 48 &&
      wy >= bankPos.y - 15 &&
      wy <= bankPos.y + 15
    ) {
      if (!dekatObjek(bankPos.x, bankPos.y)) {
        // Ketuk/klik dari jauh: jalan mendekat dulu, lalu ketuk lagi untuk membuka.
        tetapkanTujuan(bankPos.x, bankPos.y + 46)
        return
      }
      bukaBank()
      return
    }

    // Booth Eco-Shop di Kebun: ketuk stan untuk membuka Toko Kantin di
    // seksi Eco-Shop. Rect persis stan (x492-588, y185-215): di luar
    // tap-radius petak dan rect Bank Sampah (y85-115).
    if (
      ecoPos &&
      wx >= ecoPos.x - 48 &&
      wx <= ecoPos.x + 48 &&
      wy >= ecoPos.y - 15 &&
      wy <= ecoPos.y + 15
    ) {
      if (!dekatObjek(ecoPos.x, ecoPos.y)) {
        // Ketuk/klik dari jauh: jalan mendekat dulu, lalu ketuk lagi untuk membuka.
        tetapkanTujuan(ecoPos.x, ecoPos.y + 64)
        return
      }
      bukaEco()
      return
    }

    // Petak kebun: tahap 3 dipanen, selain itu disiram.
    for (const petak of dunia.petak) {
      const posPetak = cariTitik(peta, petak.id)
      if (!posPetak) continue
      if (Math.hypot(posPetak.x - wx, posPetak.y - wy) >= 30) continue
      if (!dekatObjek(posPetak.x, posPetak.y)) {
        // Ketuk/klik dari jauh: jalan mendekat dulu, lalu ketuk lagi untuk merawat.
        tetapkanTujuan(posPetak.x, posPetak.y)
        return
      }
      if (petak.tahap === 3) {
        const hasil = panenTanaman(dunia, petak.id, sekarang)
        if (hasil.koin === 0) {
          showToast(hasil.pesan)
          return
        }
        showToast(hasil.pesan)
        panen()
        koin()
        // Tier sedang: daun + cincin hijau + angka hadiah di petak.
        feedback(partikelRef.current, 'sedang', posPetak.x, posPetak.y - 10, [`+${hasil.koin} Koin Hijau`], {
          reduced: reducedRef.current,
        })
        dispatch({ type: 'PERAWATAN_DUNIA', aksi: 'panen', petakId: petak.id, sekarang })
      } else {
        const hasil = siramTanaman(dunia, petak.id, sekarang)
        showToast(hasil.pesan)
        // K-5: siram ulang di hari yang sama tidak mengubah apa pun dan
        // tidak berkoin — cukup toast, tanpa angka hadiah dan tanpa dispatch.
        if (hasil.koin === 0) return
        siram()
        // Tier kecil: percik hijau + angka hadiah di petak.
        feedback(partikelRef.current, 'kecil', posPetak.x, posPetak.y - 10, [`+${hasil.koin} Koin Hijau`], {
          reduced: reducedRef.current,
        })
        dispatch({ type: 'PERAWATAN_DUNIA', aksi: 'siram', petakId: petak.id, sekarang })
      }
      return
    }

    // Kotak maggot: tahap 2 panen kasgot, selain itu beri makan.
    if (kotakPos && Math.hypot(kotakPos.x - wx, kotakPos.y - wy) < 30) {
      if (!dekatObjek(kotakPos.x, kotakPos.y)) {
        // Ketuk/klik dari jauh: jalan mendekat dulu, lalu ketuk lagi untuk merawat.
        tetapkanTujuan(kotakPos.x, kotakPos.y)
        return
      }
      if (dunia.maggot.tahap === 2) {
        // Target otomatis: petak tahap terendah yang tidak layu dan belum tahap 3.
        const target = [...dunia.petak]
          .filter((pp) => !pp.layu && pp.tahap < 3)
          .sort((a, b) => a.tahap - b.tahap)[0]
        if (!target) {
          showToast('Semua petak sudah berbunga atau sedang layu, kasgot belum bisa dipakai.')
          return
        }
        const hasil = panenKasgot(dunia, target.id, sekarang)
        showToast(hasil.pesan)
        // K-5: panen kasgot kedua di hari yang sama tetap memanen (maggot
        // kembali kecil, petak tetap tumbuh) tapi tanpa koin — jadi tetap
        // di-dispatch supaya perubahan dunianya tersimpan, hanya angka
        // hadiah + suara panen yang dilewati bila koin 0.
        if (hasil.koin > 0) {
          panen()
          // Tier sedang: daun + cincin hijau + angka hadiah di kotak maggot.
          feedback(partikelRef.current, 'sedang', kotakPos.x, kotakPos.y - 10, [`+${hasil.koin} Koin Hijau`], {
            reduced: reducedRef.current,
          })
        }
        dispatch({ type: 'PERAWATAN_DUNIA', aksi: 'panenKasgot', petakId: target.id, sekarang })
      } else {
        const hasil = beriMakanMaggot(dunia, sekarang)
        showToast(hasil.pesan)
        sfxMaggot()
        // K-5: pemberian kedua dan seterusnya di hari yang sama tetap
        // memberi makan (lapar turun, Magi tumbuh) tapi tanpa koin —
        // angka hadiah hanya tampil bila ada koin.
        if (hasil.koin > 0) {
          // Tier kecil: percik hijau + angka hadiah di kotak maggot.
          feedback(partikelRef.current, 'kecil', kotakPos.x, kotakPos.y - 10, [`+${hasil.koin} Koin Hijau`], {
            reduced: reducedRef.current,
          })
        }
        dispatch({ type: 'PERAWATAN_DUNIA', aksi: 'beriMakan', sekarang })
      }
      return
    }

    // Sampah liar: ketuk untuk memungut (sama seperti berjalan mendekat).
    for (let i = 0; i < peta.sampah.length; i++) {
      const s = peta.sampah[i]
      if (s.idx >= dunia.sampahLiar || trashRef.current[i]) continue
      if (Math.hypot(s.x - wx, s.y - wy) >= 30) continue
      if (!dekatObjek(s.x, s.y)) {
        // Ketuk/klik dari jauh: jalan mendekat dulu, pungut otomatis begitu sampai (radius 26 di update).
        tetapkanTujuan(s.x, s.y)
        return
      }
      trashRef.current[i] = true
      // Item hari ini di titik ini (dek harian: 12 item berbeda).
      const item = itemSampahHarian(s.idx, tanggalHariIni())
      popsRef.current.push({ x: s.x, y: s.y, t: 0, teks: item.name })
      // Tier kecil: 3-4 partikel di titik sampah (tanpa angka — nama
      // sampah sudah tampil lewat pop yang sudah ada).
      feedback(partikelRef.current, 'kecil', s.x, s.y, [], { reduced: reducedRef.current })
      klik()
      dispatch({ type: 'PUNGUT_SAMPAH', item: item.icon })
      return
    }

    // Ketuk/klik tanah kosong: berjalan ke titik itu mencari jalan
    // mengelilingi dinding (sentuh maupun mouse, temuan 1 dan 3).
    tetapkanTujuan(wx, wy)
  }

  // ------------------------------------------------------------ render ----

  const kontenDialog = dialogNpc ? dialogDenganIngatan(dialogNpc.id, save.pakPlastik) : undefined
  // R7: sapaan berubah mengikuti progres (sapaanProgres) — 1 kalimat,
  // memakai data progres yang sudah ada; tanpa sapaan progres, pakai
  // sapaan asli dialog (jumlah baris tetap, lanjutDialog tidak berubah).
  const barisDialog = dialogNpc
    ? pecahBarisDialog([
        sapaanProgres(dialogNpc.id, save) ?? kontenDialog?.sapaan ?? 'Halo!',
        ...(kontenDialog?.baris ?? ['Senang bertemu denganmu!']),
      ])
    : []
  const babNpc: ChapterId | null = dialogNpc?.chapterId ?? null
  const babTerbuka = babNpc ? selectChapterUnlocked(save, babNpc) : false
  const babSelesai = babNpc ? save.chapters[babNpc].done : false
  const tugasNpc: TugasKaderId | null = dialogNpc?.tugasId ?? null
  const tugasNpcSelesai = tugasNpc ? save.tugas[tugasNpc].done : false
  /** Ekspresi NPC di dialog (R7): misi selesai = tertawa senang, selain
   * itu tersenyum — ikon + label, bukan warna saja. */
  const ekspresiDialog =
    (babNpc && babSelesai) || (tugasNpc && tugasNpcSelesai)
      ? { Ikon: Laugh, label: 'tertawa senang' }
      : { Ikon: Smile, label: 'tersenyum' }
  /** R2: panduan pemula — hanya pemain baru di Gerbang, tanpa dialog
   * terbuka. Hilang otomatis begitu ada progres (sampah pertama dipungut). */
  const pemainBaru = !hasProgress(save)
  const tampilkanPanduan =
    petaId === 'gerbang' && pemainBaru && !bannerMagiSelesai && !dialogNpc && !dialogPilah && !dialogBank
  const diAkhir = dialogIdx >= barisDialog.length - 1
  // Titik pilihan 1 (Cerita Bercabang): hanya untuk NPC pemberi misi UTAMA
  // yang misinya terbuka, dan hanya bila pilihan titik-1 belum pernah dibuat.
  // Pilihan tersimpan di save.cerita, jadi menutup / membuka dialog lain
  // otomatis mereset tampilannya tanpa state lokal.
  const titikPilihan1 = babNpc && !tugasNpc ? PILIHAN_CERITA[babNpc][0] : null
  const kunciPilihan1 = titikPilihan1 && babNpc ? kunciCerita(babNpc, titikPilihan1.id) : null
  const sudahPilih1 = kunciPilihan1 ? save.cerita?.[kunciPilihan1] !== undefined : false
  const tampilkanPilihan1 = faseDialog === 'pilih-cerita' && !!titikPilihan1 && babTerbuka && !sudahPilih1
  // Suara dialog NPC: baris yang tampil dibacakan dengan profil suara
  // NPC itu. Berhenti saat baris berganti, dialog ditutup, atau suara
  // dimatikan dari menu.
  useSuaraDialog(
    dialogNpc && faseDialog === 'baca' ? `${dialogNpc.id}:${dialogIdx}` : null,
    dialogNpc?.id ?? '',
    dialogNpc && faseDialog === 'baca' ? (barisDialog[dialogIdx] ?? null) : null,
    !save.muted && save.suaraDialog !== false,
    save.volumeEfek,
    dialogNpc && faseDialog === 'baca' && dialogIdx + 1 < barisDialog.length
      ? { idNpc: dialogNpc.id, teks: barisDialog[dialogIdx + 1] }
      : null,
  )
  // Suara keadaan Pilih (pertanyaan NPC) dan Aksi (balasan NPC).
  const pilihanNpcAktif = dialogNpc ? PILIHAN_DIALOG_NPC[dialogNpc.id] : undefined
  const balasanNpcAktif = pilihanNpcAktif?.opsi.find((o) => o.id === save.pilihanNpc?.[dialogNpc?.id ?? ''])
  useSuaraDialog(
    dialogNpc && faseDialog === 'pilih'
      ? `pilih:${dialogNpc.id}`
      : dialogNpc && faseDialog === 'aksi' && balasanNpcAktif
        ? `aksi:${dialogNpc.id}:${balasanNpcAktif.id}`
        : null,
    dialogNpc?.id ?? '',
    faseDialog === 'pilih' ? (pilihanNpcAktif?.pertanyaan ?? null) : (balasanNpcAktif?.balasan ?? null),
    !save.muted && save.suaraDialog !== false,
    save.volumeEfek,
  )
  /** Jumlah sampah liar yang dibawa (semua jenis) — tampil di HUD. */
  const totalDibawa = Object.values(save.sampahDibawa ?? {}).reduce((a, b) => a + b, 0)
  /** Ringkasan setor Bank Sampah dari inventaris saat ini. */
  const ringkasanBank = hitungSetoran(save.sampahDibawa ?? {})
  /** Sampah yang dibawa sebagai ITEM (gambar + nama), urut mengikuti
   * WASTE_ITEMS (mengelompok per bak) — dipakai dialog pilah. Item yang
   * tidak dikenal dilewati di sini (tetap bisa disetor di Bank Sampah). */
  const itemDibawa = Object.entries(save.sampahDibawa ?? {})
    .map(([icon, jumlah]) => ({ item: WASTE_ITEMS.find((w) => w.icon === icon), jumlah }))
    .filter((e): e is { item: (typeof WASTE_ITEMS)[number]; jumlah: number } => !!e.item && e.jumlah > 0)
    .sort((a, b) => WASTE_ITEMS.indexOf(a.item) - WASTE_ITEMS.indexOf(b.item))

  return (
    <div className="aia-stack">
      {/* Mode full-layar: HUD status (Koin Hijau, Skor, lokasi, Lapar/Haus,
          ringkasan misi, Rp, Koin Daun) kini overlay di runner (index.tsx,
          HudPeta) — bukan lagi baris di atas peta. Baris misi bawah di sini
          dihapus (HUD minimalis, Des 2026); ringkasannya pindah ke kartu
          HUD. Petunjuk keyboard juga pindah ke pill runner. */}
      <div
        ref={wrapRef}
        className="jz-kanvas-wrap"
        style={{
          position: 'relative',
          // Desktop lebar: area main lebih tinggi (dunia 960x640, jadi
          // 640px menampilkan penuh tinggi dunia); HP tetap seperti semula.
          height: isDesktopLebar ? 'min(72vh, 640px)' : 'min(62vh, 520px)',
          minHeight: 360,
          borderRadius: 20,
          overflow: 'hidden',
          touchAction: 'none',
          background: '#7cb85c',
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <canvas
          ref={canvasRef}
          style={{ display: 'block', width: '100%', height: '100%', touchAction: 'none', imageRendering: 'pixelated' }}
          aria-label="Peta sekolah yang bisa dijelajahi"
        />

        <div
          style={{ position: 'absolute', top: 12, left: 12, zIndex: 4 }}
          aria-label={`Peta ${peta.nama}`}
        >
          <span className="aia-chip jz-chip-nama">{peta.nama}</span>
        </div>

        {tampilkanPanduan && (
          <div className="aia-panduan-pemula jz-panduan" role="status">
            <span>
              {titikBaru
              ? 'Magi: ikuti titik berdenyut untuk bab berikutnya.'
              : 'Magi: pungut sampah itu, lalu pilah ke 5 bak di dekat gerbang!'}
            </span>
            <button
              type="button"
              className="jz-panduan-tutup"
              aria-label="Tutup panduan Magi"
              onClick={() => setBannerMagiSelesai(true)}
            >
              <X aria-hidden="true" />
            </button>
          </div>
        )}

        {toast && (
          <div
            className="jz-toast"
            // C-6: toast diturunkan ke top 56 supaya tidak menumpuk chip
            // nama peta (top 12, kiri) di layar sempit.
            style={{ position: 'absolute', top: 56, left: '50%', transform: 'translateX(-50%)', zIndex: 4, maxWidth: 'calc(100% - 24px)' }}
            role="status"
            aria-live="polite"
          >
            <span className="aia-chip aia-chip-wrap jz-chip-toast">{toast}</span>
          </div>
        )}

        {pesanKejadian && (
          <div
            role="status"
            style={{
              position: 'absolute',
              top: 104,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 5,
              width: 'max-content',
              maxWidth: 'calc(100% - 24px)',
              background: 'rgba(22, 50, 79, 0.94)',
              color: '#fff',
              border: '2px solid #4d8a4f',
              borderRadius: 16,
              padding: '10px 14px',
              fontSize: 15,
              fontWeight: 600,
              lineHeight: 1.45,
              textAlign: 'center',
              boxSizing: 'border-box',
            }}
          >
            {pesanKejadian}
          </div>
        )}

        {/* Kartu kejadian: bottom sheet DI ATAS HUD (keluhan screenshot
            20 Des 2026: kartu di kanan atas tertutup HUD, teks terpotong).
            Di atas tombol aksi, teks selalu utuh terbaca. */}
        {kejadian && !dialogNpc && !dialogPilah && !dialogBank && (
          <div
            role="status"
            style={{
              position: 'absolute',
              left: 12,
              right: 12,
              top: 132,
              marginInline: 'auto',
              zIndex: 8,
              width: 'min(460px, calc(100% - 24px))',
              background: 'rgba(22, 50, 79, 0.94)',
              color: '#fff',
              border: '2px solid #f2b705',
              borderRadius: 16,
              padding: '10px 12px',
              fontSize: 15,
              lineHeight: 1.45,
              boxSizing: 'border-box',
              boxShadow: '0 6px 18px rgba(22, 50, 79, 0.35)',
            }}
          >
            <strong>{kejadian.judul}</strong>
            <div>{petunjukKejadian(kejadian, petaId, save.ceritaBaru)}</div>
            <button
              type="button"
              className="aia-btn aia-btn-primary jz-btn"
              style={{ minHeight: 48, marginTop: 8, fontSize: 16 }}
              onClick={() => {
                klik()
                kejadianSelesaiRef.current.add(kejadian.id)
                setPesanKejadian(selesaiKejadian(kejadian, petaId, save.ceritaBaru))
                setKejadian(null)
                window.setTimeout(() => setPesanKejadian(null), 6000)
              }}
            >
              Bereskan sekarang
            </button>
          </div>
        )}

        {!dialogNpc && !dialogPilah && !dialogBank && (
          <div style={{ position: 'absolute', right: 12, bottom: 76, zIndex: 6, display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end', maxWidth: 'calc(100% - 24px)' }}>
            {rodaEmote && (
              <div role="menu" aria-label="Pilih emote" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6, background: 'rgba(10,51,35,.94)', border: '2px solid #f7f4d5', borderRadius: 14, padding: 8, maxWidth: 300 }}>
                {EMOTE.map((e) => (
                  <button key={e.id} type="button" role="menuitem" className="aia-btn jz-btn" style={{ minHeight: 44, fontSize: 13, padding: '6px 4px' }}
                    onClick={() => { klik(); emoteRef.current = { id: e.id, mulai: performance.now() / 1000 }; setEmoteAktif(e.id); setRodaEmote(false) }}
                    aria-label={`Emote ${e.label}`}>
                    {e.tanda} {e.label}
                  </button>
                ))}
                <button type="button" className="aia-btn jz-btn" style={{ minHeight: 44, fontSize: 13, padding: '6px 4px' }}
                  onClick={() => { const v = !kurangiEfek; setKurangiEfek(v); try { window.localStorage.setItem('aia-kurangi-efek', v ? '1' : '0') } catch { /* abaikan */ } }}
                  aria-pressed={kurangiEfek}>
                  Efek: {kurangiEfek ? 'ringan' : 'penuh'}
                </button>
              </div>
            )}
            <button type="button" className="aia-btn jz-btn" style={{ minHeight: 44, fontSize: 13, paddingInline: 12, borderRadius: 999, opacity: 0.94 }}
              onClick={() => setRodaEmote((v) => !v)} aria-expanded={rodaEmote} aria-label="Buka roda emote">
              Emote{emoteAktif ? `: ${EMOTE.find((e) => e.id === emoteAktif)?.label ?? ''}` : ''}
            </button>
          </div>
        )}

        {(nearby || dekatPilah || dekatBank || dekatEco || dekatTitikBaru || dekatInteraksi || dekatKucing) && !dialogNpc && !dialogPilah && !dialogBank && (
          <div
            style={{
              position: 'absolute',
              right: 12,
              bottom: 12,
              zIndex: 6,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              alignItems: 'flex-end',
              maxWidth: 'calc(100% - 24px)',
            }}
          >
            {dekatTitikBaru && (
              <button
                type="button"
                className="aia-btn aia-btn-primary jz-btn"
                style={{
                  minHeight: 52,
                  fontSize: 16,
                  maxWidth: '100%',
                  whiteSpace: 'normal',
                  lineHeight: 1.25,
                  textAlign: 'center',
                }}
                onClick={() => onMasukTitikBaru?.(dekatTitikBaru)}
                aria-label={dekatTitikBaru.tombol}
              >
                {dekatTitikBaru.tombol}
              </button>
            )}
            {dekatKucing && !nearby && (
              <>
                <button type="button" className="aia-btn aia-btn-aksi jz-btn"
                  style={{ minHeight: 46, fontSize: 14, paddingInline: 16, borderRadius: 999 }}
                  onClick={() => interaksiKucing('elus')} aria-label={`Elus kucing ${dekatKucing.nama}`}>
                  Elus {dekatKucing.nama}
                </button>
                <button type="button" className="aia-btn jz-btn"
                  style={{ minHeight: 46, fontSize: 14, paddingInline: 16, borderRadius: 999 }}
                  onClick={() => interaksiKucing('makan')} aria-label={`Beri makan kucing ${dekatKucing.nama}`}>
                  Beri makan
                </button>
                <button type="button" className="aia-btn jz-btn"
                  style={{ minHeight: 46, fontSize: 14, paddingInline: 16, borderRadius: 999 }}
                  onClick={() => interaksiKucing('panggil')} aria-label={`Panggil kucing ${dekatKucing.nama}`}>
                  Panggil
                </button>
              </>
            )}
            {dekatInteraksi && !nearby && !dekatKucing && (
              <button type="button" className="aia-btn aia-btn-aksi jz-btn"
                style={{ minHeight: 48, fontSize: 15, paddingInline: 18, borderRadius: 999 }}
                onClick={() => jalankanInteraksi(dekatInteraksi)} aria-label={dekatInteraksi.label}>
                {dekatInteraksi.label}
              </button>
            )}
            {nearby && (
              <button
                type="button"
                className="aia-btn aia-btn-aksi jz-btn"
                style={{ minHeight: 50, fontSize: 15, paddingInline: 20, borderRadius: 999 }}
                onClick={() => bukaDialog(nearby)}
                aria-label={`Bicara dengan ${nearby.nama}`}
              >
                <MessageCircle aria-hidden="true" /> Bicara
              </button>
            )}
            {dekatPilah && (
              <button
                type="button"
                className="aia-btn aia-btn-aksi jz-btn"
                style={{ minHeight: 52, fontSize: 16 }}
                onClick={bukaPilah}
                aria-label="Buka Tempat Sampah Terpilah"
              >
                <Trash2 aria-hidden="true" /> Pilah Sampah
              </button>
            )}
            {dekatBank && (
              <button
                type="button"
                className="aia-btn aia-btn-aksi jz-btn"
                style={{ minHeight: 52, fontSize: 16 }}
                onClick={bukaBank}
                aria-label="Buka Bank Sampah"
              >
                <Banknote aria-hidden="true" /> Setor Sampah
              </button>
            )}
            {dekatEco && (
              <button
                type="button"
                className="aia-btn aia-btn-aksi jz-btn"
                style={{ minHeight: 52, fontSize: 16 }}
                onClick={bukaEco}
                aria-label="Buka Booth Eco-Shop"
              >
                <Store aria-hidden="true" /> Eco-Shop
              </button>
            )}
          </div>
        )}

        {dekatPortal && !dialogNpc && !dialogPilah && !dialogBank && (
          <button
            type="button"
            className="aia-btn aia-btn-primary jz-btn jz-btn-portal"
            style={{ position: 'absolute', left: 12, bottom: 168, zIndex: 6, minHeight: 48, fontSize: 15, maxWidth: 'calc(100% - 24px)', whiteSpace: 'normal', borderRadius: 999 }}
            onClick={() => pindahPortal(dekatPortal)}
            aria-label={dekatPortal.tujuan === 'rumah' ? 'Pulang ke rumah' : `Pindah ke ${dekatPortal.label}`}
          >
            <DoorOpen aria-hidden="true" /> {dekatPortal.label}
          </button>
        )}

        {dialogNpc && (
          <div
            role="dialog"
            aria-modal="true"
            data-dialog-peta=""
            tabIndex={-1}
            aria-label={`Bicara dengan ${dialogNpc.nama}`}
            // Mode full-layar: bottom sheet di tengah bawah (maks. 720px),
            // bukan selebar peta — overlay di atas peta, tidak menggesernya.
            style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', width: 'min(720px, calc(100% - 16px))', bottom: 8, zIndex: 9 }}
          >
            <section
              className="aia-card jz-kartu-dialog aia-dialog-npc"
              style={{ fontSize: 16, lineHeight: 1.5 }}
              onClick={faseDialog === 'baca' ? lanjutDialog : undefined}
            >
              <PotretDialog
                nama={dialogNpc.nama === 'Magi' ? 'magi' : /Sinta|Rani/.test(dialogNpc.nama) ? 'hijab' : /Dara|Lala|Naya|Dewi|Bu |Ibu|Mbak/.test(dialogNpc.nama) ? 'cewek' : /Kak|Dimas|Bimo|Yoga|Raka|Fajar/.test(dialogNpc.nama) ? 'cowok' : 'npc'}
                namaTokoh={dialogNpc.nama}
                teks={barisDialog[dialogIdx] ?? kontenDialog?.tips ?? ''}
                ekspresi={(babNpc && babSelesai) || (tugasNpc && tugasNpcSelesai) ? 'lega' : undefined}
              />
              <div className="aia-dialog-kepala">
                <div className="aia-pelat-nama">
                  <span className="aia-kicker">{dialogNpc.peran}</span>
                  <h3 className="aia-section-title">
                    {dialogNpc.nama}
                    <span
                      role="img"
                      aria-label={`${dialogNpc.nama} ${ekspresiDialog.label}`}
                      title={ekspresiDialog.label}
                      style={{ display: 'inline-flex', color: 'var(--green)' }}
                    >
                      <ekspresiDialog.Ikon aria-hidden="true" style={{ width: 20, height: 20 }} />
                    </span>
                  </h3>
                </div>
                <button
                  type="button"
                  className="aia-icon-btn aia-dialog-x"
                  style={{ minWidth: 44, minHeight: 44 }}
                  onClick={(e) => {
                    e.stopPropagation()
                    tutupDialog()
                  }}
                  aria-label="Tutup dialog"
                >
                  <X aria-hidden="true" />
                </button>
              </div>
              <div className="aia-dialog-isi">
                {faseDialog === 'baca' && (
                  <>
                    <p className="aia-dialog-teks">{barisDialog[dialogIdx]}</p>
                    {diAkhir && kontenDialog?.tips && <p className="aia-muted aia-dialog-tips">{kontenDialog.tips}</p>}
                    {diAkhir && sebabNpc(dialogNpc.nama, save.ceritaBaru?.babSelesai.length ?? 0) && (
                      <p className="aia-muted aia-dialog-tips aia-sebab-npc">
                        {sebabNpc(dialogNpc.nama, save.ceritaBaru?.babSelesai.length ?? 0)}
                      </p>
                    )}
                    <div className="aia-dialog-lanjut-baris">
                      <button
                        type="button"
                        className="aia-btn aia-btn-aksi jz-btn aia-dialog-lanjut"
                        onClick={(e) => {
                          e.stopPropagation()
                          lanjutDialog()
                        }}
                      >
                        Lanjut <ChevronDown aria-hidden="true" className="aia-dialog-chevron" />
                      </button>
                    </div>
                  </>
                )}
                {faseDialog === 'pilih' && (
                  <PilihanDialogNpc
                    npcId={dialogNpc.id}
                    namaNpc={dialogNpc.nama}
                    fase="pilih"
                    onSelesaiPilih={() => ubahFaseDialog(ceritaMenunggu(dialogNpc) ? 'pilih-cerita' : 'aksi')}
                  />
                )}
                {faseDialog === 'pilih-cerita' && tampilkanPilihan1 && titikPilihan1 && kunciPilihan1 && (
                  <PilihanCerita
                    tanpaKartu
                    titik={titikPilihan1}
                    onSelesai={(opsi) => {
                      dispatch({
                        type: 'PILIH_CERITA',
                        kunci: kunciPilihan1,
                        opsi: opsi.id,
                        pakPlastik: opsi.pakPlastik,
                      })
                      ubahFaseDialog('aksi')
                    }}
                  />
                )}
                {faseDialog === 'aksi' && (
                  <>
                    {npcPunyaPilihan(dialogNpc.id) ? (
                      <PilihanDialogNpc npcId={dialogNpc.id} namaNpc={dialogNpc.nama} fase="aksi" />
                    ) : (
                      <p className="aia-dialog-teks">{kontenDialog?.tips ?? barisDialog[barisDialog.length - 1]}</p>
                    )}
                    {babNpc && !babTerbuka && !tugasNpc && (
                      <p className="aia-muted aia-dialog-tips">Selesaikan bab sebelumnya dulu untuk membuka bab ini.</p>
                    )}
                    <div className="aia-dialog-aksi-utama">
                      {tugasNpc ? (
                        <button
                          type="button"
                          className="aia-btn aia-btn-aksi aia-btn-block"
                          onClick={() => {
                            klik()
                            onPlayTugas(tugasNpc)
                          }}
                        >
                          {tugasNpcSelesai ? 'Main lagi' : 'Mulai misi'}: {TUGAS[tugasNpc].judul}
                        </button>
                      ) : babNpc && babTerbuka ? (
                        <button
                          type="button"
                          className="aia-btn aia-btn-aksi aia-btn-block"
                          onClick={() => {
                            klik()
                            onPlayChapter(babNpc)
                          }}
                        >
                          {babSelesai ? 'Main lagi' : 'Mulai misi'}: {CHAPTERS[babNpc].judul}
                        </button>
                      ) : dialogNpc.aktivitas === 'tangkap-sampah' ? (
                        <button
                          type="button"
                          className="aia-btn aia-btn-aksi aia-btn-block"
                          onClick={() => {
                            klik()
                            onPlayTangkap()
                          }}
                        >
                          Main Tangkap Sampah
                        </button>
                      ) : dialogNpc.aktivitas === 'kuis-adiwiyata' ? (
                        <button
                          type="button"
                          className="aia-btn aia-btn-aksi aia-btn-block"
                          onClick={() => {
                            klik()
                            onPlayKuis()
                          }}
                        >
                          Main Kuis Adiwiyata
                        </button>
                      ) : dialogNpc.aktivitas === 'trashketball' ? (
                        <button
                          type="button"
                          className="aia-btn aia-btn-aksi aia-btn-block"
                          onClick={() => {
                            klik()
                            onPlayTrashketball()
                          }}
                        >
                          Main Trashketball
                        </button>
                      ) : dialogNpc.id === 'kang-kantin' || dialogNpc.id === 'npc-kantin-hijau' ? (
                        <button
                          type="button"
                          className="aia-btn aia-btn-aksi aia-btn-block"
                          onClick={() => {
                            klik()
                            onOpenToko()
                          }}
                        >
                          <Store aria-hidden="true" /> Buka Kantin
                        </button>
                      ) : (
                        <button type="button" className="aia-btn aia-btn-aksi aia-btn-block" onClick={tutupDialog}>
                          Tutup
                        </button>
                      )}
                    </div>
                    <div className="aia-dialog-tautan-baris">
                      {npcPunyaPilihan(dialogNpc.id) && (
                        <button
                          type="button"
                          className="aia-dialog-tautan"
                          onClick={() => {
                            klik()
                            hentikanSuaraDialog()
                            ubahFaseDialog('pilih')
                          }}
                        >
                          Ganti jawaban
                        </button>
                      )}
                      {(dialogNpc.id === 'kang-kantin' || dialogNpc.id === 'npc-kantin-hijau') &&
                        (tugasNpc || (babNpc && babTerbuka)) && (
                          <button
                            type="button"
                            className="aia-dialog-tautan"
                            onClick={() => {
                              klik()
                              onOpenToko()
                            }}
                          >
                            Buka Kantin
                          </button>
                        )}
                      {(tugasNpc ||
                        (babNpc && babTerbuka) ||
                        dialogNpc.aktivitas ||
                        dialogNpc.id === 'kang-kantin' ||
                        dialogNpc.id === 'npc-kantin-hijau') && (
                        <button type="button" className="aia-dialog-tautan" onClick={tutupDialog}>
                          Tutup
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </section>
          </div>
        )}
        {dialogPilah && (
          <div
            role="dialog"
            aria-modal="true"
            data-dialog-peta=""
            tabIndex={-1}
            aria-label="Tempat Sampah Terpilah"
            // Mode full-layar: dialog di tengah bawah (maks. 720px).
            style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', width: 'min(720px, calc(100% - 16px))', bottom: 8, zIndex: 9 }}
          >
            <style>{`
              /* Dialog pilah HP (9 Des 2026): di HP portrait tombol barang
                 lama menumpuk vertikal (5 baris × 76px, dialog ~500px).
                 Aturan dasar di sini = nilai inline lama, jadi desktop
                 TIDAK berubah; yang ringkas hanya @media (max-width: 480px)
                 di bawah. Kelas jz-pilah-* hanya dipakai dialog ini. */
              .jz-pilah-barang { display: flex; flex-wrap: wrap; gap: 8px; }
              .jz-pilah-bak { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-top: 12px; }
              .jz-dialog-pilah .jz-pilah-bak-btn { min-height: 56px; padding: 10px 4px; font-size: 13px; }
              @media (max-width: 480px) {
                /* Kartu lebih ramping: padding 16 -> 12 (lebar isi +8px). */
                .jz-dialog-pilah { padding: 12px; }
                .jz-dialog-pilah .aia-section-title { font-size: 18px; }
                .jz-pilah-petunjuk { margin: 6px 0 8px; font-size: 13px; }
                /* Barang: satu deret horizontal, 5 chip muat berdampingan
                   (381-480px: tiap chip ~52-57px; ikon 28px + nama 11px).
                   flex 1 1 0 = lebar sama rata; tanpa gulir. */
                .jz-pilah-barang { flex-wrap: nowrap; gap: 6px; }
                .jz-dialog-pilah .jz-pilah-barang .aia-btn.jz-pilah-item {
                  flex: 1 1 0; min-width: 0; flex-direction: column;
                  align-items: center; justify-content: center; gap: 2px;
                  min-height: 66px; padding: 6px 4px; border-radius: 14px;
                  font-size: 11px; line-height: 1.25; text-align: center;
                }
                .jz-dialog-pilah .jz-pilah-barang .aia-btn.jz-pilah-item img { width: 28px; height: 28px; }
                /* Bak: tetap 5 kolom, tapi celah + huruf mengecil supaya
                   muat di 360px (sebelumnya tombol B3 keluar 30px dari
                   kartu). Tinggi sentuh tetap 56px. */
                .jz-pilah-bak { gap: 6px; margin-top: 10px; }
                .jz-dialog-pilah .jz-pilah-bak-btn { padding: 10px 2px; font-size: 12px; }
                .jz-pilah-catatan { margin-top: 8px; font-size: 12px; }
                .jz-dialog-pilah .aia-actions { margin-top: 10px; }
              }
              /* Layar sangat sempit (<=380px): satu baris 5 chip tidak muat
                 tanpa mematahkan kata di tengah ("Gulungan" 60px pada 11px
                 > isi chip 45px) — jadi grid 3+2, tetap tanpa gulir,
                 semua kata utuh, huruf tetap 11px, ikon tetap 28px. */
              @media (max-width: 380px) {
                .jz-pilah-barang { display: grid; grid-template-columns: repeat(3, 1fr); }
              }
            `}</style>
            <section className="aia-card jz-kartu-dialog jz-dialog-pilah">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <span className="aia-kicker">Pilah 5 Bak</span>
                  <h3 className="aia-section-title" style={{ margin: 0 }}>
                    Tempat Sampah Terpilah
                  </h3>
                </div>
                <button type="button" className="aia-icon-btn" style={{ minWidth: 44, minHeight: 44 }} onClick={tutupPilah} aria-label="Tutup dialog pilah">
                  <X aria-hidden="true" />
                </button>
              </div>
              {totalDibawa === 0 ? (
                <p>
                  Kamu belum membawa sampah. Pungut sampah liar di sekitar sekolah dulu, lalu bawa ke sini untuk
                  dipilah.
                </p>
              ) : (
                <>
                  <p className="aia-muted jz-pilah-petunjuk">
                    Magi: pilih sampah yang kamu bawa, lalu ketuk bak yang benar.
                  </p>
                  <div className="jz-pilah-barang" role="group" aria-label="Sampah yang dibawa">
                    {itemDibawa.map(({ item, jumlah }) => (
                      <button
                        key={item.icon}
                        type="button"
                        className="aia-btn jz-pilah-item"
                        aria-pressed={itemDipilih === item.icon}
                        aria-label={`${item.name}, ${jumlah} buah`}
                        style={
                          itemDipilih === item.icon
                            ? { outline: '3px solid var(--green)', outlineOffset: 2 }
                            : undefined
                        }
                        onClick={() => {
                          klik()
                          setItemDipilih(item.icon)
                          setPesanPilah(null)
                        }}
                      >
                        <img
                          src={`/game/sampah/${item.icon}.png`}
                          alt=""
                          width={46}
                          height={46}
                          loading="lazy"
                          style={{ display: 'block', margin: '0 auto 2px' }}
                          onError={(e) => {
                            ;(e.currentTarget as HTMLImageElement).style.display = 'none'
                          }}
                        />
                        {item.name} ×{jumlah}
                      </button>
                    ))}
                  </div>
                  <div className="jz-pilah-bak">
                    {BAK.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        className="jz-pilah-bak-btn"
                        disabled={!itemDipilih}
                        aria-label={`Bak ${b.nama}`}
                        onClick={() => pilahKeBak(b.id)}
                        style={{
                          border: '1px solid var(--line)',
                          borderRadius: 12,
                          // C-2: latar tombol memakai versi gelap warna bak
                          // (warnaTombolBak) supaya teks putih ≥4,5:1;
                          // warna sistem SMAN 55 di content/bak.ts tidak diubah.
                          background: warnaTombolBak(b.id),
                          color: b.teks,
                          fontWeight: 700,
                          cursor: itemDipilih ? 'pointer' : 'default',
                          opacity: itemDipilih ? 1 : 0.55,
                        }}
                      >
                        {b.nama}
                      </button>
                    ))}
                  </div>
                  <p className="aia-muted jz-pilah-catatan" style={{ marginBottom: 0 }}>
                    Bak benar: +5 Koin Hijau dan +Rp200 per sampah. Salah bak tidak apa-apa — coba lagi.
                  </p>
                </>
              )}
              {pesanPilah && (
                <p
                  role="status"
                  aria-live="polite"
                  // C-1: warna lewat kelas (mode gelap memakai merah/hijau
                  // terang) supaya kontras ≥4,5:1 di kedua mode.
                  className={pesanPilah.jenis === 'benar' ? 'aia-pesan-benar' : 'aia-pesan-salah'}
                >
                  {pesanPilah.teks}
                </p>
              )}
              <div className="aia-actions">
                <button type="button" className="aia-btn aia-btn-ghost" onClick={tutupPilah}>
                  Tutup
                </button>
              </div>
            </section>
          </div>
        )}
        {dialogBank && (
          <div
            role="dialog"
            aria-modal="true"
            data-dialog-peta=""
            tabIndex={-1}
            aria-label="Bank Sampah"
            // Mode full-layar: dialog di tengah bawah (maks. 720px).
            style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', width: 'min(720px, calc(100% - 16px))', bottom: 8, zIndex: 9 }}
          >
            <section className="aia-card jz-kartu-dialog">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <span className="aia-kicker">Kebun</span>
                  <h3 className="aia-section-title" style={{ margin: 0 }}>
                    Bank Sampah
                  </h3>
                </div>
                <button type="button" className="aia-icon-btn" style={{ minWidth: 44, minHeight: 44 }} onClick={tutupBank} aria-label="Tutup dialog Bank Sampah">
                  <X aria-hidden="true" />
                </button>
              </div>
              {totalDibawa === 0 ? (
                <p>
                  Kamu belum membawa sampah. Pungut dulu sampah liar di sekitar sekolah, lalu setor ke sini.
                </p>
              ) : (
                <>
                  <p>
                    Kamu membawa {totalDibawa} sampah. Setor semuanya sekaligus — setiap sampah jadi +Rp
                    {HADIAH_BANK_UANG.toLocaleString('id-ID')} dan +{HADIAH_BANK_KOIN} Koin Hijau. Total: +Rp
                    {ringkasanBank.uang.toLocaleString('id-ID')} dan +{ringkasanBank.koin} Koin Hijau.
                  </p>
                  <p className="aia-muted">
                    Magi: sampah yang disetor di sini ditimbang lalu dibeli, jadi dapat uang dan Koin Hijau.
                  </p>
                </>
              )}
              <div className="aia-actions">
                {totalDibawa > 0 && (
                  <button type="button" className="aia-btn aia-btn-aksi" onClick={setorBank}>
                    Setor semua sampah ({totalDibawa})
                  </button>
                )}
                <button type="button" className="aia-btn aia-btn-ghost" onClick={tutupBank}>
                  Tutup
                </button>
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Dialog panduan peta — pemicunya pindah ke item "Panduan peta" di
          menu runner (sinyal mintaPanduanPeta); pill "Panduan" di bawah
          peta dihapus (HUD minimalis, Des 2026). Pop-up otomatis sekali
          per perangkat untuk pemain baru tetap jalan. */}
      {tampilPetunjuk && (
        <div
          role="dialog"
          aria-modal="true"
          data-dialog-peta=""
          tabIndex={-1}
          aria-label="Panduan peta sekolah"
          className="pd-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            // Audit playtest 17 Des 2026: modal Panduan (75) harus menang
            // atas pil HUD persisten (70), di bawah konfirmasi Keluar (80).
            zIndex: 75,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            background: 'rgba(0,0,0,0.5)',
          }}
        >
          <section
            className="aia-card jz-kartu-dialog pd-kartu"
            aria-labelledby="aia-petunjuk-jelajah-title"
            style={{ width: '100%', maxWidth: 560, maxHeight: '85dvh', overflowY: 'auto', fontSize: 16, lineHeight: 1.55, boxSizing: 'border-box' }}
          >
            <div>
              <span className="aia-kicker">Panduan</span>
              <h2 id="aia-petunjuk-jelajah-title" className="aia-section-title" style={{ margin: 0 }}>
                Panduan peta sekolah
              </h2>
            </div>
            {isDesktopLebar ? (
              <p className="aia-muted">
                Gerakkan tokoh dengan tombol WASD/panah, atau klik peta untuk berjalan ke titik itu. Dekati NPC lalu
                klik NPC-nya atau tekan E untuk bicara. NPC dengan tanda ! punya misi untukmu. Pindah peta lewat
                portal di tepi peta (Kantin, Kebun, Pos Maggot, Taman) — tombolnya muncul saat kamu berdiri di
                portal. Ketuk petak kebun untuk menyiram atau memanen, ketuk kotak maggot untuk memberi makan Magi,
                dan pungut sampah liar yang berserakan, lalu pilah di Tempat Sampah Terpilah di Gerbang atau setor
                sekaligus ke Bank Sampah di Kebun untuk Koin Hijau dan uang. Booth Eco-Shop di Kebun menjual Sepatu
                Eco-Runner, Pin Duta, dan Panel Surya pakai Koin Hijau. Mau main santai? Temui Kak Yoga di Gerbang
                untuk Tangkap Sampah, Kak Dara di Gerbang untuk Kuis Adiwiyata, atau Kak Bimo di Gerbang untuk
                Trashketball. Jalan Pulang di bawah Gerbang membawamu kembali ke rumah.
              </p>
            ) : (
              // Audit playtest 17 Des 2026: di HP panduan pertama cukup
              // 3 baris kontekstual tanpa petunjuk keyboard; rincian
              // lengkap ada di tombol Panduan lengkap.
              <ul className="aia-muted" style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 6 }}>
                <li>Sentuh dan geser di separuh kiri layar untuk berjalan, atau ketuk titik tujuan. Dekati NPC lalu ketuk Bicara.</li>
                <li>Ikuti titik berdenyut di peta untuk bab berikutnya; NPC bertanda ! punya misi.</li>
                <li>Pungut sampah liar, lalu pilah di Tempat Sampah Terpilah di Gerbang.</li>
              </ul>
            )}
            <div className="aia-actions pd-aksi">
              <button type="button" className="aia-btn aia-btn-aksi" style={{ minHeight: 52, fontSize: 16 }} onClick={tutupPetunjuk}>
                Mengerti
              </button>
              <button type="button" className="aia-btn aia-btn-ghost" style={{ minHeight: 52, fontSize: 16 }} onClick={bukaPanduanLengkap}>
                Panduan lengkap
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
