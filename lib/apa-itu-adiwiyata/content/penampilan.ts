// Katalog Ruang Ganti (lemari di peta rumah) — upgrade chibi detail
// (12 Des 2026): rambut terpisah Siswa 11 / Siswi 9, mata, ekspresi,
// alis, warna kulit 12, tipe badan, tinggi, hijab 3 model x 5 warna,
// pakaian, dan aksesoris 56 item 7 slot dari katalog-aksesori.json.
// Item berbayar dibeli sekali pakai Koin Hijau (save.coins) lalu bisa
// dipakai bergantian; kepemilikan tercatat di `inventaris` save, sama
// seperti kostum toko. Item yang sudah dimiliki dari era Koin Daun
// (Ruang Ganti v1) tetap diakui lewat peta id lama — tidak membayar
// lagi. Kostum lama Toko Kantin (baju-hijau, topi-magi, syal-daun)
// tetap masuk kategori Baju dengan id yang sama.

import katalogJson from './katalog-aksesori.json'
import { KOSTUM, WARNA_BAJU_BIASA } from './toko'
import type { JenisKelamin, Penampilan, PresetOutfit } from '../types'

export type KategoriPenampilan =
  | 'rambut'
  | 'warnaRambut'
  | 'mata'
  | 'ekspresi'
  | 'alis'
  | 'baju'
  | 'bawah'
  | 'sepatu'
  | 'kepala'
  | 'wajah'
  | 'leher'
  | 'bahu'
  | 'depan'
  | 'belakang'
  | 'pinggang'

export type SlotAksesoris = 'kepala' | 'wajah' | 'leher' | 'bahu' | 'depan' | 'belakang' | 'pinggang'

export const SLOT_AKSESORIS: SlotAksesoris[] = [
  'kepala',
  'wajah',
  'leher',
  'bahu',
  'depan',
  'belakang',
  'pinggang',
]

export const LABEL_SLOT: Record<SlotAksesoris, string> = {
  kepala: 'Kepala',
  wajah: 'Wajah',
  leher: 'Leher',
  bahu: 'Bahu',
  depan: 'Depan',
  belakang: 'Belakang',
  pinggang: 'Pinggang',
}

export type Rarity = 'gratis' | 'umum' | 'langka' | 'epik' | 'legendaris' | 'eksklusif'

export const LABEL_RARITY: Record<Rarity, string> = {
  gratis: 'Gratis',
  umum: 'Umum',
  langka: 'Langka',
  epik: 'Epik',
  legendaris: 'Legendaris',
  eksklusif: 'Eksklusif',
}

export interface ItemPenampilan {
  id: string
  nama: string
  /** Harga Koin Hijau; 0 = gratis; null = eksklusif (tidak dijual). */
  harga: number | null
  /** Id kepemilikan di `inventaris`. Kostum lama memakai id aslinya
   * ('baju-hijau' dst) supaya kepemilikan lama tetap terbaca; item
   * Ruang Ganti memakai awalan kategori (mis. 'kepala:topi-osis'). */
  inventarisId: string
  /** Warna utama item (rambut/baju/celana-rok/sepatu). */
  warna?: string
  /** Warna khusus rok siswi (bila beda dari celana siswa). */
  warnaSiswi?: string
  /** Warna kerah baju. */
  kerah?: string
  /** Warna rambut pengganti saat baju ini dipakai dan warna rambut
   * masih bawaan (Topi Magi: rambut jadi topi oranye). */
  rambutWarna?: string
  /** Baju santai tanpa dasi + badge OSIS. */
  tanpaDasi?: boolean
  /** Rarity aksesoris katalog (untuk bingkai kartu + filter). */
  rarity?: Rarity
  /** Deskripsi aksesoris katalog. */
  deskripsi?: string
  /** Tag set bonus aksesoris (mis. 'penjaga-kebun'). */
  tagSet?: string | null
  /** Syarat membuka item eksklusif. */
  syaratBuka?: string | null
  /** True bila item baru pada upgrade ini (filter "Baru"). */
  baru?: boolean
  /** Kostum lama Toko Kantin: harga jalur Koin Daun di Toko Kantin.
   * Di Ruang Ganti kostum yang sama dijual Koin Hijau (harga) dengan
   * angka sama — dua jalur harga ini ditampilkan eksplisit di panel. */
  hargaKoinDaun?: number
}

const item = (
  kategori: KategoriPenampilan,
  id: string,
  nama: string,
  harga: number | null,
  extra: Partial<ItemPenampilan> = {},
): ItemPenampilan => ({ id, nama, harga, inventarisId: `${kategori}:${id}`, ...extra })

/** Gaya rambut Siswa (11) — Rapi, Cepak, Botak gratis. */
export const RAMBUT_SISWA: ItemPenampilan[] = [
  item('rambut', 'rapi', 'Rapi', 0),
  item('rambut', 'belah-samping', 'Belah Samping', 30),
  item('rambut', 'belah-tengah', 'Belah Tengah', 30),
  item('rambut', 'spiky', 'Spiky', 30),
  item('rambut', 'keriting', 'Keriting', 30),
  item('rambut', 'pompadour', 'Pompadour', 30),
  item('rambut', 'cepak', 'Cepak', 0, { baru: true }),
  item('rambut', 'mohawk', 'Mohawk', 40),
  item('rambut', 'undercut', 'Undercut', 40, { baru: true }),
  item('rambut', 'quiff', 'Quiff', 40, { baru: true }),
  item('rambut', 'botak', 'Botak', 0, { baru: true }),
]

/** Gaya rambut Siswi (9) — Panjang dan Sebahu gratis. */
export const RAMBUT_SISWI: ItemPenampilan[] = [
  item('rambut', 'panjang', 'Panjang', 0),
  item('rambut', 'sebahu', 'Sebahu', 0, { baru: true }),
  item('rambut', 'bob', 'Bob', 30, { baru: true }),
  item('rambut', 'poni', 'Poni', 30, { baru: true }),
  item('rambut', 'bergelombang', 'Bergelombang', 40, { baru: true }),
  item('rambut', 'kepang', 'Kepang', 40, { baru: true }),
  item('rambut', 'kuncir', 'Kuncir', 30),
  item('rambut', 'kuncir-dua', 'Kuncir Dua', 40),
  item('rambut', 'sanggul', 'Sanggul', 40),
]

/** Semua gaya rambut (gabungan) untuk pencarian katalog. */
export const GAYA_RAMBUT: ItemPenampilan[] = [...RAMBUT_SISWA, ...RAMBUT_SISWI]

export function gayaRambutUntuk(jenisKelamin: JenisKelamin | null): ItemPenampilan[] {
  return jenisKelamin === 'siswi' ? RAMBUT_SISWI : RAMBUT_SISWA
}

export function rambutBawaan(jenisKelamin: JenisKelamin | null): string {
  return jenisKelamin === 'siswi' ? 'panjang' : 'rapi'
}

/** Warna rambut — warna dasar gratis, warna cerah 20 Koin Hijau. */
export const WARNA_RAMBUT: ItemPenampilan[] = [
  item('warnaRambut', 'cokelat-tua', 'Cokelat Tua', 0, { warna: '#3a2a20' }),
  item('warnaRambut', 'hitam', 'Hitam', 0, { warna: '#212121' }),
  item('warnaRambut', 'cokelat', 'Cokelat', 0, { warna: '#795548' }),
  item('warnaRambut', 'pirang', 'Pirang', 20, { warna: '#f9a825' }),
  item('warnaRambut', 'merah', 'Merah', 20, { warna: '#c62828' }),
  item('warnaRambut', 'biru', 'Biru', 20, { warna: '#1565c0' }),
  item('warnaRambut', 'hijau', 'Hijau', 20, { warna: '#2e7d32' }),
  item('warnaRambut', 'pink', 'Pink', 20, { warna: '#ec407a' }),
]

export const MATA: ItemPenampilan[] = [
  item('mata', 'bulat', 'Bulat', 0, { baru: true }),
  item('mata', 'senang', 'Senang', 0, { baru: true }),
  item('mata', 'kedip', 'Kedip', 20, { baru: true }),
  item('mata', 'mengantuk', 'Mengantuk', 20, { baru: true }),
  item('mata', 'tegas', 'Tegas', 20, { baru: true }),
  item('mata', 'bintang', 'Bintang', 35, { baru: true }),
  item('mata', 'hati', 'Hati', 35, { baru: true }),
]

export const EKSPRESI: ItemPenampilan[] = [
  item('ekspresi', 'senyum', 'Senyum', 0, { baru: true }),
  item('ekspresi', 'tertawa', 'Tertawa', 0, { baru: true }),
  item('ekspresi', 'datar', 'Datar', 15, { baru: true }),
  item('ekspresi', 'kaget', 'Kaget', 15, { baru: true }),
  item('ekspresi', 'sedih', 'Sedih', 15, { baru: true }),
  item('ekspresi', 'lidah', 'Menjulurkan Lidah', 25, { baru: true }),
  item('ekspresi', 'cemberut', 'Cemberut', 15, { baru: true }),
]

export const ALIS: ItemPenampilan[] = [
  item('alis', 'natural', 'Natural', 0, { baru: true }),
  item('alis', 'tebal', 'Tebal', 15, { baru: true }),
  item('alis', 'tipis', 'Tipis', 15, { baru: true }),
  item('alis', 'melengkung', 'Melengkung', 15, { baru: true }),
  item('alis', 'lurus', 'Lurus', 15, { baru: true }),
  item('alis', 'tegas', 'Tegas', 15, { baru: true }),
  item('alis', 'sedih', 'Sedih', 15, { baru: true }),
  item('alis', 'terkejut', 'Terkejut', 15, { baru: true }),
]

/** 12 warna kulit, sangat terang sampai sawo matang gelap. */
export const WARNA_KULIT: string[] = [
  '#ffe9d6',
  '#ffe0c7',
  '#ffd9b3',
  '#f7cfa5',
  '#f0c297',
  '#e8b184',
  '#dda06f',
  '#d18f5a',
  '#c17f4b',
  '#a96a3c',
  '#8d552f',
  '#6f4023',
]

export const TIPE_BADAN: { id: Penampilan['tipeBadan']; nama: string }[] = [
  { id: 'ramping', nama: 'Ramping' },
  { id: 'sedang', nama: 'Sedang' },
  { id: 'berisi', nama: 'Berisi' },
]

export const PILIHAN_TINGGI: { id: Penampilan['tinggi']; nama: string }[] = [
  { id: 'pendek', nama: 'Pendek' },
  { id: 'sedang', nama: 'Sedang' },
  { id: 'tinggi', nama: 'Tinggi' },
]

export const MODEL_HIJAB: { id: string; nama: string }[] = [
  { id: 'segi-empat', nama: 'Segi Empat' },
  { id: 'pashmina', nama: 'Pashmina' },
  { id: 'instan', nama: 'Instan' },
]

export const WARNA_HIJAB: { id: string; nama: string; warna: string }[] = [
  { id: 'putih', nama: 'Putih', warna: '#f5f5f0' },
  { id: 'abu', nama: 'Abu', warna: '#b0bec5' },
  { id: 'hijau', nama: 'Hijau', warna: '#2e7d32' },
  { id: 'hitam', nama: 'Hitam', warna: '#263238' },
  { id: 'krem', nama: 'Krem', warna: '#efe3c8' },
]

/** Baju — seragam gratis, kostum lama Toko Kantin (id sama), pakaian
 * non-seragam baru, dan warna santai lama. */
export const BAJU: ItemPenampilan[] = [
  item('baju', 'seragam', 'Seragam Putih', 0, {
    warna: WARNA_BAJU_BIASA.baju,
    kerah: WARNA_BAJU_BIASA.kerah,
  }),
  // Kostum lama: angka harga sama di dua mata uang — Koin Hijau di
  // Ruang Ganti, Koin Daun di Toko Kantin. Kepemilikan satu jalur
  // berlaku di jalur lain (inventarisId sama).
  ...KOSTUM.map((k) => ({
    id: k.id,
    nama: k.nama,
    harga: k.hargaKoinDaun,
    hargaKoinDaun: k.hargaKoinDaun,
    deskripsi: k.deskripsi,
    inventarisId: k.id,
    warna: k.baju,
    kerah: k.kerah,
    rambutWarna: k.rambut,
  })),
  item('baju', 'kaos', 'Kaos', 30, { warna: '#42a5f5', kerah: '#42a5f5', tanpaDasi: true, baru: true }),
  item('baju', 'hoodie', 'Hoodie', 50, { warna: '#66bb6a', kerah: '#43a047', tanpaDasi: true, baru: true }),
  item('baju', 'almamater', 'Jaket Almamater', 60, {
    warna: '#1b5e20',
    kerah: '#f5f5f0',
    tanpaDasi: true,
    baru: true,
  }),
  item('baju', 'batik', 'Batik', 50, { warna: '#6d4c41', kerah: '#6d4c41', tanpaDasi: true, baru: true }),
  item('baju', 'pramuka', 'Pramuka', 40, { warna: '#a1887f', kerah: '#a1887f', tanpaDasi: true, baru: true }),
  item('baju', 'biru', 'Baju Biru', 30, { warna: '#42a5f5', kerah: '#0d47a1', tanpaDasi: true }),
  item('baju', 'merah', 'Baju Merah', 30, { warna: '#ef5350', kerah: '#b71c1c', tanpaDasi: true }),
  item('baju', 'kuning', 'Baju Kuning', 30, { warna: '#ffee58', kerah: '#f9a825', tanpaDasi: true }),
]

/** Warna celana (siswa) / rok (siswi). Abu-abu bawaan gratis. */
export const BAWAH: ItemPenampilan[] = [
  item('bawah', 'abu-abu', 'Abu-abu', 0, { warna: '#455a64', warnaSiswi: '#78909c' }),
  item('bawah', 'hitam', 'Hitam', 20, { warna: '#263238' }),
  item('bawah', 'biru', 'Biru', 20, { warna: '#283593' }),
  item('bawah', 'cokelat', 'Cokelat', 20, { warna: '#5d4037' }),
  item('bawah', 'hijau', 'Hijau', 20, { warna: '#33691e' }),
  item('bawah', 'ungu', 'Ungu', 20, { warna: '#5e35b1' }),
]

/** Warna sepatu. Hitam bawaan gratis. */
export const SEPATU: ItemPenampilan[] = [
  item('sepatu', 'hitam', 'Hitam', 0, { warna: '#37474f' }),
  item('sepatu', 'putih', 'Putih', 20, { warna: '#eceff1' }),
  item('sepatu', 'merah', 'Merah', 20, { warna: '#c62828' }),
  item('sepatu', 'biru', 'Biru', 20, { warna: '#1565c0' }),
  item('sepatu', 'hijau', 'Hijau', 20, { warna: '#2e7d32' }),
  item('sepatu', 'cokelat', 'Cokelat', 20, { warna: '#5d4037' }),
]

interface ItemKatalogJson {
  id: string
  nama: string
  deskripsi: string
  slot: string
  rarity: string
  harga_koin_hijau: number | null
  tag_set: string | null
  syarat_buka?: string | null
}

/** Aksesoris 56 item 7 slot dari katalog-aksesori.json (sumber data). */
export const AKSESORIS: Record<SlotAksesoris, ItemPenampilan[]> = {
  kepala: [],
  wajah: [],
  leher: [],
  bahu: [],
  depan: [],
  belakang: [],
  pinggang: [],
}
for (const mentah of katalogJson.item as ItemKatalogJson[]) {
  const slot = mentah.slot as SlotAksesoris
  if (!SLOT_AKSESORIS.includes(slot)) continue
  AKSESORIS[slot].push(
    item(slot, mentah.id, mentah.nama, mentah.harga_koin_hijau, {
      rarity: mentah.rarity as Rarity,
      deskripsi: mentah.deskripsi,
      tagSet: mentah.tag_set,
      syaratBuka: mentah.syarat_buka ?? null,
      baru: true,
    }),
  )
}

export interface SetBonus {
  id: string
  nama: string
  gelar: string
  item: ItemPenampilan[]
}

/** Set bonus kosmetik: 3+ item satu tema memicu partikel + gelar.
 * Set dengan item bertanda kurang dari 3 (pramuka: baru hasduk) belum
 * ditampilkan sampai katalognya dilengkapi. */
export const SET_BONUS: SetBonus[] = Object.entries(
  katalogJson.set as Record<string, { nama: string; gelar: string }>,
)
  .map(([id, def]) => ({
    id,
    nama: def.nama,
    gelar: def.gelar,
    item: SLOT_AKSESORIS.flatMap((slot) => AKSESORIS[slot]).filter((i) => i.tagSet === id),
  }))
  .filter((set) => set.item.length >= 3)

/** Slot aksesoris sebuah item katalog (dari awalan inventarisId). */
export function slotDariItem(it: ItemPenampilan): SlotAksesoris | null {
  return SLOT_AKSESORIS.find((slot) => it.inventarisId.startsWith(`${slot}:`)) ?? null
}

/**
 * Item set yang benar-benar terpakai bersamaan: model penampilan
 * hanya satu item per slot, jadi set yang punya item se-slot tidak
 * bisa memakai semuanya sekaligus. Per slot dipilih yang sudah
 * dipakai, lalu yang sudah dimiliki, lalu yang termurah — supaya
 * memakai set tidak pernah menagih item yang langsung tertimpa.
 * Item se-slot lain dikembalikan sebagai tidakIkut (tidak dibeli,
 * tidak dipakai; bisa dibeli terpisah di tab slotnya).
 */
export function itemSetTerpakai(
  set: SetBonus,
  penampilan: Penampilan,
  inventaris: string[] | null | undefined,
): { terpakai: { slot: SlotAksesoris; item: ItemPenampilan }[]; tidakIkut: ItemPenampilan[] } {
  const perSlot = new Map<SlotAksesoris, ItemPenampilan[]>()
  for (const it of set.item) {
    const slot = slotDariItem(it)
    if (!slot) continue
    perSlot.set(slot, [...(perSlot.get(slot) ?? []), it])
  }
  const terpakai: { slot: SlotAksesoris; item: ItemPenampilan }[] = []
  const tidakIkut: ItemPenampilan[] = []
  for (const slot of SLOT_AKSESORIS) {
    const kandidat = perSlot.get(slot)
    if (!kandidat || kandidat.length === 0) continue
    const dipilih =
      kandidat.find((i) => penampilan[slot] === i.id) ??
      kandidat.find((i) => dimilikiItem(inventaris, i)) ??
      [...kandidat].sort((a, b) => (a.harga ?? Infinity) - (b.harga ?? Infinity))[0]
    terpakai.push({ slot, item: dipilih })
    tidakIkut.push(...kandidat.filter((i) => i !== dipilih))
  }
  return { terpakai, tidakIkut }
}

export const KATALOG_PENAMPILAN: Record<KategoriPenampilan, ItemPenampilan[]> = {
  rambut: GAYA_RAMBUT,
  warnaRambut: WARNA_RAMBUT,
  mata: MATA,
  ekspresi: EKSPRESI,
  alis: ALIS,
  baju: BAJU,
  bawah: BAWAH,
  sepatu: SEPATU,
  kepala: AKSESORIS.kepala,
  wajah: AKSESORIS.wajah,
  leher: AKSESORIS.leher,
  bahu: AKSESORIS.bahu,
  depan: AKSESORIS.depan,
  belakang: AKSESORIS.belakang,
  pinggang: AKSESORIS.pinggang,
}

/** Peta id aksesoris Ruang Ganti v1 -> id katalog baru, per slot.
 * Kepemilikan lama ('kepala:mahkota' dst) tetap diakui sebagai
 * memiliki item barunya, dan slot tersimpan lama dimigrasikan. */
export const PETA_ID_LAMA: Record<SlotAksesoris, Record<string, string>> = {
  kepala: {
    topi: 'topi-osis',
    mahkota: 'mahkota-daun-emas',
    'telinga-kucing': 'telinga-kucing',
    tanduk: 'tanduk-rusa-berdaun',
  },
  wajah: { kacamata: 'kacamata-bulat', masker: 'masker-kain-daun' },
  leher: { syal: 'syal-hijau-adiwiyata', kalung: 'kalung-liontin-daun' },
  bahu: { burung: 'burung-pleci', boneka: 'beruang-mini' },
  depan: { selempang: 'selempang-diagonal' },
  belakang: {
    sayap: 'sayap-daun',
    jubah: 'jubah-pahlawan',
    ransel: 'ransel-daur-ulang',
    ekor: 'ekor-rubah',
  },
  pinggang: { 'ikat-pinggang': 'ikat-pinggang-sekolah', 'tas-pinggang': 'tas-pinggang' },
}

/** Penampilan bawaan permainan baru / save lama tanpa field ini. */
export const PENAMPILAN_BAWAAN: Penampilan = {
  rambut: 'rapi',
  warnaRambut: 'cokelat-tua',
  mata: 'bulat',
  ekspresi: 'senyum',
  alis: 'natural',
  warnaKulit: 2,
  tipeBadan: 'sedang',
  tinggi: 'sedang',
  hijab: null,
  baju: 'seragam',
  bawah: 'abu-abu',
  sepatu: 'hitam',
  kepala: null,
  wajah: null,
  leher: null,
  bahu: null,
  depan: null,
  belakang: null,
  pinggang: null,
  presetOutfit: [],
}

export function cariItemPenampilan(
  kategori: KategoriPenampilan,
  id: string | null | undefined,
): ItemPenampilan | undefined {
  if (!id) return undefined
  return KATALOG_PENAMPILAN[kategori].find((i) => i.id === id)
}

/** True bila item gratis atau sudah dibeli (ada di inventaris),
 * termasuk kepemilikan era Koin Daun dengan id lama. */
export function dimilikiItem(inventaris: string[] | null | undefined, it: ItemPenampilan): boolean {
  if (it.harga === 0) return true
  const inv = inventaris ?? []
  if (inv.includes(it.inventarisId)) return true
  for (const slot of SLOT_AKSESORIS) {
    for (const [lama, baru] of Object.entries(PETA_ID_LAMA[slot])) {
      if (baru === it.id && inv.includes(`${slot}:${lama}`)) return true
    }
  }
  return false
}

function normalisasiHijab(value: unknown, jenisKelamin: JenisKelamin | null): Penampilan['hijab'] {
  if (jenisKelamin !== 'siswi') return null
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  const v = value as { model?: unknown; warna?: unknown }
  const model = MODEL_HIJAB.find((m) => m.id === v.model)
  const warna = WARNA_HIJAB.find((w) => w.id === v.warna)
  if (!model || !warna) return null
  return { model: model.id, warna: warna.id }
}

function normalisasiPreset(value: unknown, jenisKelamin: JenisKelamin | null): PresetOutfit[] {
  if (!Array.isArray(value)) return []
  const hasil: PresetOutfit[] = []
  for (const mentah of value.slice(0, 5)) {
    if (typeof mentah !== 'object' || mentah === null || Array.isArray(mentah)) continue
    const p = mentah as { nama?: unknown; pilihan?: unknown }
    const nama = typeof p.nama === 'string' ? p.nama.trim().slice(0, 30) : ''
    if (!nama) continue
    const pilihanPenuh = normalisasiPenampilan(p.pilihan, null, jenisKelamin, true)
    const { presetOutfit: _abaikan, ...pilihan } = pilihanPenuh
    hasil.push({ nama, pilihan })
  }
  return hasil
}

/**
 * Normalisasi penampilan dari simpanan mentah: id yang tidak dikenal /
 * bentuk rusak jatuh ke bawaan per kategori, slot aksesoris yang rusak
 * jadi kosong, id aksesoris lama dimigrasikan ke katalog baru, gaya
 * rambut di luar daftar gendernya jatuh ke bawaan gender itu (rapi /
 * panjang) tanpa menghapus kepemilikan. Save lama TANPA field ini:
 * baju mengikuti kostumDipakai lama supaya tampilan pemain lama tidak
 * berubah. Sisa progres tidak disentuh.
 */
export function normalisasiPenampilan(
  value: unknown,
  kostumDipakai: string | null | undefined,
  jenisKelamin: JenisKelamin | null = null,
  tanpaPreset = false,
): Penampilan {
  const hasil: Penampilan = {
    ...PENAMPILAN_BAWAAN,
    rambut: rambutBawaan(jenisKelamin),
    presetOutfit: [],
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    if (kostumDipakai && cariItemPenampilan('baju', kostumDipakai)) hasil.baju = kostumDipakai
    return hasil
  }
  const v = value as Record<string, unknown>
  const wajib: KategoriPenampilan[] = ['warnaRambut', 'mata', 'ekspresi', 'alis', 'baju', 'bawah', 'sepatu']
  for (const kategori of wajib) {
    const id = v[kategori]
    if (typeof id === 'string' && cariItemPenampilan(kategori, id)) {
      ;(hasil as unknown as Record<string, string>)[kategori] = id
    }
  }
  const rambutMentah = v.rambut
  if (typeof rambutMentah === 'string') {
    const daftar = jenisKelamin ? gayaRambutUntuk(jenisKelamin) : GAYA_RAMBUT
    if (daftar.some((i) => i.id === rambutMentah)) hasil.rambut = rambutMentah
  }
  if (
    typeof v.warnaKulit === 'number' &&
    Number.isInteger(v.warnaKulit) &&
    v.warnaKulit >= 0 &&
    v.warnaKulit < WARNA_KULIT.length
  ) {
    hasil.warnaKulit = v.warnaKulit
  }
  if (v.tipeBadan === 'ramping' || v.tipeBadan === 'sedang' || v.tipeBadan === 'berisi') {
    hasil.tipeBadan = v.tipeBadan
  }
  if (v.tinggi === 'pendek' || v.tinggi === 'sedang' || v.tinggi === 'tinggi') {
    hasil.tinggi = v.tinggi
  }
  hasil.hijab = normalisasiHijab(v.hijab, jenisKelamin)
  for (const slot of SLOT_AKSESORIS) {
    const mentah = v[slot]
    if (typeof mentah !== 'string') {
      hasil[slot] = null
      continue
    }
    const idBaru = PETA_ID_LAMA[slot][mentah] ?? mentah
    hasil[slot] = cariItemPenampilan(slot, idBaru) ? idBaru : null
  }
  if (!tanpaPreset) hasil.presetOutfit = normalisasiPreset(v.presetOutfit, jenisKelamin)
  return hasil
}

/** Warna + gaya siap gambar untuk gambarPemain (canvas) dan avatar SVG. */
export interface GayaGambar {
  rambut: string
  warnaRambut: string
  mata: string
  ekspresi: string
  alis: string
  kulit: string
  tipeBadan: Penampilan['tipeBadan']
  tinggi: Penampilan['tinggi']
  hijab: { model: string; warna: string } | null
  bajuId: string
  baju: string
  kerah: string
  bawah: string
  sepatu: string
  tanpaDasi: boolean
  aksesoris: Record<SlotAksesoris, string | null>
  /** True bila 3+ item satu set dipakai bersamaan (partikel di peta). */
  partikelSet: boolean
  /** Gelar set yang aktif (juga tampil di Profil). */
  gelarSet: string[]
}

/**
 * Ubah pilihan penampilan jadi warna/gaya konkret untuk digambar.
 * Warna rambut Topi Magi hanya menggantikan warna bawaan — begitu
 * pemain memilih warna rambut sendiri, pilihannya yang menang.
 */
export function gayaGambarPenampilan(
  penampilan: Penampilan | null | undefined,
  jenisKelamin: JenisKelamin | null,
): GayaGambar {
  const p = normalisasiPenampilan(penampilan ?? undefined, null, jenisKelamin)
  const baju = cariItemPenampilan('baju', p.baju) ?? BAJU[0]
  const warnaRambutItem = cariItemPenampilan('warnaRambut', p.warnaRambut)
  const bawah = cariItemPenampilan('bawah', p.bawah)
  const sepatu = cariItemPenampilan('sepatu', p.sepatu)
  const warnaHijab = p.hijab ? WARNA_HIJAB.find((w) => w.id === p.hijab?.warna) : undefined
  return {
    rambut: p.rambut,
    warnaRambut:
      baju.rambutWarna && p.warnaRambut === PENAMPILAN_BAWAAN.warnaRambut
        ? baju.rambutWarna
        : (warnaRambutItem?.warna ?? WARNA_BAJU_BIASA.rambut),
    mata: p.mata,
    ekspresi: p.ekspresi,
    alis: p.alis,
    kulit: WARNA_KULIT[p.warnaKulit] ?? WARNA_KULIT[2],
    tipeBadan: p.tipeBadan,
    tinggi: p.tinggi,
    hijab: p.hijab && warnaHijab ? { model: p.hijab.model, warna: warnaHijab.warna } : null,
    bajuId: p.baju,
    baju: baju.warna ?? WARNA_BAJU_BIASA.baju,
    kerah: baju.kerah ?? WARNA_BAJU_BIASA.kerah,
    bawah:
      jenisKelamin === 'siswi' && bawah?.warnaSiswi ? bawah.warnaSiswi : (bawah?.warna ?? '#455a64'),
    sepatu: sepatu?.warna ?? '#37474f',
    tanpaDasi: baju.tanpaDasi === true,
    aksesoris: {
      kepala: p.kepala,
      wajah: p.wajah,
      leher: p.leher,
      bahu: p.bahu,
      depan: p.depan,
      belakang: p.belakang,
      pinggang: p.pinggang,
    },
    ...(() => {
      const dipakai = new Set(SLOT_AKSESORIS.map((slot) => p[slot]).filter(Boolean))
      const gelarSet = SET_BONUS.filter(
        (set) => set.item.filter((i) => dipakai.has(i.id)).length >= 3,
      ).map((set) => set.gelar)
      return { partikelSet: gelarSet.length > 0, gelarSet }
    })(),
  }
}
