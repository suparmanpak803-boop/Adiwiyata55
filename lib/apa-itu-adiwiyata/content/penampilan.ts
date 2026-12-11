// Katalog Ruang Ganti (lemari di peta rumah) — gaya rambut, warna, baju,
// celana/rok, sepatu, dan aksesoris 7 slot. Harga dalam Koin Daun;
// sebagian gratis, sebagian dibeli sekali lalu bisa dipakai bergantian
// (kepemilikan tercatat di `inventaris` save, sama seperti kostum toko).
// Kostum lama Toko Kantin (baju-hijau, topi-magi, syal-daun) masuk
// kategori Baju dengan id + harga yang sama persis, jadi yang sudah
// membeli tidak membayar lagi dan tampilannya tidak berubah.

import { KOSTUM, WARNA_BAJU_BIASA } from './toko'
import type { JenisKelamin, Penampilan } from '../types'

export type KategoriPenampilan =
  | 'rambut'
  | 'warnaRambut'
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

export interface ItemPenampilan {
  id: string
  nama: string
  /** Harga Koin Daun; 0 = gratis. */
  harga: number
  /** Id kepemilikan di `inventaris`. Kostum lama memakai id aslinya
   * ('baju-hijau' dst) supaya kepemilikan lama tetap terbaca; item
   * Ruang Ganti memakai awalan kategori (mis. 'kepala:mahkota'). */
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
}

const item = (
  kategori: KategoriPenampilan,
  id: string,
  nama: string,
  harga: number,
  extra: Partial<ItemPenampilan> = {},
): ItemPenampilan => ({ id, nama, harga, inventarisId: `${kategori}:${id}`, ...extra })

/** Gaya rambut — semua tersedia untuk Siswa maupun Siswi. Rapi dan
 * Panjang gratis; gaya lain 30 Koin Daun. */
export const GAYA_RAMBUT: ItemPenampilan[] = [
  item('rambut', 'rapi', 'Rapi', 0),
  item('rambut', 'panjang', 'Panjang', 0),
  item('rambut', 'belah-samping', 'Belah Samping', 30),
  item('rambut', 'belah-tengah', 'Belah Tengah', 30),
  item('rambut', 'spiky', 'Spiky', 30),
  item('rambut', 'keriting', 'Keriting', 30),
  item('rambut', 'pompadour', 'Pompadour', 30),
  item('rambut', 'cepak', 'Cepak', 30),
  item('rambut', 'mohawk', 'Mohawk', 30),
  item('rambut', 'kuncir', 'Kuncir', 30),
  item('rambut', 'sanggul', 'Sanggul', 30),
  item('rambut', 'kuncir-dua', 'Kuncir Dua', 30),
]

/** Warna rambut — warna dasar gratis, warna cerah 20 Koin Daun. */
export const WARNA_RAMBUT: ItemPenampilan[] = [
  item('warnaRambut', 'cokelat-tua', 'Cokelat Tua', 0, { warna: '#4e342e' }),
  item('warnaRambut', 'hitam', 'Hitam', 0, { warna: '#212121' }),
  item('warnaRambut', 'cokelat', 'Cokelat', 0, { warna: '#795548' }),
  item('warnaRambut', 'pirang', 'Pirang', 20, { warna: '#f9a825' }),
  item('warnaRambut', 'merah', 'Merah', 20, { warna: '#c62828' }),
  item('warnaRambut', 'biru', 'Biru', 20, { warna: '#1565c0' }),
  item('warnaRambut', 'hijau', 'Hijau', 20, { warna: '#2e7d32' }),
  item('warnaRambut', 'pink', 'Pink', 20, { warna: '#ec407a' }),
]

/** Baju — seragam gratis, kostum lama Toko Kantin (harga + id sama),
 * dan warna santai baru. */
export const BAJU: ItemPenampilan[] = [
  item('baju', 'seragam', 'Seragam Putih', 0, {
    warna: WARNA_BAJU_BIASA.baju,
    kerah: WARNA_BAJU_BIASA.kerah,
  }),
  ...KOSTUM.map((k) => ({
    id: k.id,
    nama: k.nama,
    harga: k.hargaKoinDaun,
    inventarisId: k.id,
    warna: k.baju,
    kerah: k.kerah,
    rambutWarna: k.rambut,
  })),
  item('baju', 'biru', 'Baju Biru', 30, { warna: '#42a5f5', kerah: '#0d47a1', tanpaDasi: true }),
  item('baju', 'merah', 'Baju Merah', 30, { warna: '#ef5350', kerah: '#b71c1c', tanpaDasi: true }),
  item('baju', 'kuning', 'Baju Kuning', 30, { warna: '#ffee58', kerah: '#f9a825', tanpaDasi: true }),
]

/** Warna celana (siswa) / rok (siswi). Abu-abu bawaan gratis. */
export const BAWAH: ItemPenampilan[] = [
  item('bawah', 'abu-abu', 'Abu-abu', 0, { warna: '#37474f', warnaSiswi: '#78909c' }),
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

/** Aksesoris 7 slot — satu item per slot, bisa dilepas kapan saja. */
export const AKSESORIS: Record<SlotAksesoris, ItemPenampilan[]> = {
  kepala: [
    item('kepala', 'topi', 'Topi', 30),
    item('kepala', 'mahkota', 'Mahkota', 80),
    item('kepala', 'telinga-kucing', 'Telinga Kucing', 50),
    item('kepala', 'tanduk', 'Tanduk', 60),
  ],
  wajah: [item('wajah', 'kacamata', 'Kacamata', 40), item('wajah', 'masker', 'Masker', 0)],
  leher: [item('leher', 'syal', 'Syal', 30), item('leher', 'kalung', 'Kalung', 45)],
  bahu: [item('bahu', 'burung', 'Burung Kecil', 70), item('bahu', 'boneka', 'Boneka Kecil', 55)],
  depan: [item('depan', 'selempang', 'Selempang', 65)],
  belakang: [
    item('belakang', 'sayap', 'Sayap', 120),
    item('belakang', 'jubah', 'Jubah', 90),
    item('belakang', 'ransel', 'Ransel', 50),
    item('belakang', 'ekor', 'Ekor', 60),
  ],
  pinggang: [
    item('pinggang', 'ikat-pinggang', 'Ikat Pinggang', 0),
    item('pinggang', 'tas-pinggang', 'Tas Pinggang', 40),
  ],
}

export const KATALOG_PENAMPILAN: Record<KategoriPenampilan, ItemPenampilan[]> = {
  rambut: GAYA_RAMBUT,
  warnaRambut: WARNA_RAMBUT,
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

/** Penampilan bawaan permainan baru / save lama tanpa field ini. */
export const PENAMPILAN_BAWAAN: Penampilan = {
  rambut: 'rapi',
  warnaRambut: 'cokelat-tua',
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
}

export function cariItemPenampilan(
  kategori: KategoriPenampilan,
  id: string | null | undefined,
): ItemPenampilan | undefined {
  if (!id) return undefined
  return KATALOG_PENAMPILAN[kategori].find((i) => i.id === id)
}

/** True bila item gratis atau sudah dibeli (ada di inventaris). */
export function dimilikiItem(inventaris: string[] | null | undefined, item: ItemPenampilan): boolean {
  return item.harga === 0 || (inventaris ?? []).includes(item.inventarisId)
}

/**
 * Normalisasi penampilan dari simpanan mentah: id yang tidak dikenal /
 * bentuk rusak jatuh ke bawaan per kategori, slot aksesoris yang rusak
 * jadi kosong. Save lama TANPA field ini: baju mengikuti kostumDipakai
 * lama (bila kostumnya dikenal) supaya tampilan pemain lama tidak
 * berubah. Sisa progres tidak disentuh.
 */
export function normalisasiPenampilan(
  value: unknown,
  kostumDipakai: string | null | undefined,
): Penampilan {
  const hasil: Penampilan = { ...PENAMPILAN_BAWAAN }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    if (kostumDipakai && cariItemPenampilan('baju', kostumDipakai)) hasil.baju = kostumDipakai
    return hasil
  }
  const v = value as Partial<Record<KategoriPenampilan, unknown>>
  const wajib: KategoriPenampilan[] = ['rambut', 'warnaRambut', 'baju', 'bawah', 'sepatu']
  for (const kategori of wajib) {
    const id = v[kategori]
    if (typeof id === 'string' && cariItemPenampilan(kategori, id)) {
      hasil[kategori] = id
    }
  }
  for (const slot of SLOT_AKSESORIS) {
    const id = v[slot]
    hasil[slot] = typeof id === 'string' && cariItemPenampilan(slot, id) ? id : null
  }
  return hasil
}

/** Warna + gaya siap gambar untuk gambarPemain (canvas). */
export interface GayaGambar {
  rambut: string
  warnaRambut: string
  baju: string
  kerah: string
  bawah: string
  sepatu: string
  tanpaDasi: boolean
  aksesoris: Record<SlotAksesoris, string | null>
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
  const p = normalisasiPenampilan(penampilan ?? undefined, null)
  const baju = cariItemPenampilan('baju', p.baju) ?? BAJU[0]
  const warnaRambutItem = cariItemPenampilan('warnaRambut', p.warnaRambut)
  const bawah = cariItemPenampilan('bawah', p.bawah)
  const sepatu = cariItemPenampilan('sepatu', p.sepatu)
  return {
    rambut: p.rambut,
    warnaRambut:
      baju.rambutWarna && p.warnaRambut === PENAMPILAN_BAWAAN.warnaRambut
        ? baju.rambutWarna
        : (warnaRambutItem?.warna ?? WARNA_BAJU_BIASA.rambut),
    baju: baju.warna ?? WARNA_BAJU_BIASA.baju,
    kerah: baju.kerah ?? WARNA_BAJU_BIASA.kerah,
    bawah:
      jenisKelamin === 'siswi' && bawah?.warnaSiswi ? bawah.warnaSiswi : (bawah?.warna ?? '#37474f'),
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
  }
}
