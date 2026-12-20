// Objek dan warp tujuh peta Sekolahku Hijau.
import type { PetaId } from '@/lib/sekolah-hijau/data'

export interface Objek {
  id: string
  label: string
  x: number
  y: number
  w?: number
  h?: number
  warna: string
  warp?: { peta: PetaId; x: number; y: number }
  huruf?: string
}
const o = (id: string, label: string, x: number, y: number, warna: string, extra: Partial<Objek> = {}): Objek =>
  ({ id, label, x, y, warna, ...extra })

export const OBJEK: Record<PetaId, Objek[]> = {
  rumah: [
    o('kasur', 'Kasur (tidur)', 2, 2, '#2a62a3', { w: 2 }),
    o('meja_belajar', 'Meja belajar', 5, 2, '#8a5a36'),
    o('lemari', 'Lemari (aksesori dan hijab)', 8, 2, '#5e3b24'),
    o('rak_buku_rumah', 'Rak buku', 11, 2, '#6a3b8f'),
    o('wastafel_rumah', 'Wastafel (isi tumbler)', 17, 3, '#9ad9f2'),
    o('tong_rumah', 'Tong pilah rumah (bantu Ibu)', 17, 6, '#2f8f46', { huruf: 'O' }),
    o('meja_makan', 'Meja makan', 14, 8, '#c08a52', { w: 2 }),
    o('sofa', 'Sofa (duduk santai)', 4, 9, '#e56b9a', { w: 2 }),
    o('pintu_depan', 'Pintu depan (berangkat)', 10, 12, '#5e3b24'),
  ],
  halaman: [
    o('pintu_kelas', 'Pintu Gedung Kelas', 6, 2, '#8a5a36', { warp: { peta: 'kelas', x: 15, y: 15 } }),
    o('pintu_kantin', 'Pintu Kantin dan Koperasi', 12, 2, '#c63b3b', { warp: { peta: 'kantin', x: 12, y: 12 } }),
    o('pintu_sekretariat', 'Pintu Sekretariat', 18, 2, '#235c3a', { warp: { peta: 'sekretariat', x: 9, y: 9 } }),
    o('pintu_bank', 'Pintu Bank Sampah', 24, 2, '#f0803c', { warp: { peta: 'bank', x: 10, y: 10 } }),
    o('gerbang_belakang', 'Gerbang belakang ke Kebun', 28, 10, '#2f8f46', { warp: { peta: 'kebun', x: 3, y: 9 } }),
    o('papan_pengumuman', 'Papan pengumuman (tantangan dan sidak)', 10, 6, '#e8c88a', { w: 2 }),
    o('tiang_bendera', 'Tiang bendera', 15, 8, '#b8b8cc'),
    o('audit_tong', 'Audit: tong sampah', 8, 11, '#4a4a6a'),
    o('booth_bazar', 'Booth Bazar Hijau', 15, 14, '#e56b9a', { w: 2 }),
    o('rak_sepeda', 'Rak sepeda', 4, 15, '#4aa3d6', { w: 2 }),
    o('bangku_halaman', 'Bangku taman (duduk)', 20, 12, '#8a5a36', { w: 2 }),
    o('audit_sampah', 'Audit: sampah halaman', 20, 15, '#4a4a6a'),
    o('audit_saluran', 'Audit: saluran air', 26, 16, '#16324f'),
    o('pot_spot', 'Titik pot kreatif', 22, 6, '#c08a52'),
    o('gerbang', 'Gerbang sekolah (pulang)', 15, 18, '#5e3b24', { w: 2 }),
  ],
  kelas: [
    o('papan_tulis', 'Papan tulis (pelajaran)', 7, 2, '#16372a', { w: 3 }),
    o('mading', 'Mading hijau (tempel poster)', 12, 2, '#e56b9a', { w: 2 }),
    o('meja_pemain', 'Meja kelasmu (pelajaran)', 7, 5, '#c08a52'),
    o('rak_perpus', 'Rak perpustakaan (baca materi)', 24, 3, '#6a3b8f', { w: 2 }),
    o('rak_denah', 'Rak arsip lama', 27, 3, '#5e3b24'),
    o('uks', 'UKS (istirahat)', 4, 8, '#f4f1ea'),
    o('audit_lampu', 'Audit: lampu kelas', 10, 8, '#f6c945'),
    o('audit_ac', 'Audit: AC dan pintu', 18, 8, '#9ad9f2'),
    o('bangku_koridor', 'Bangku koridor (duduk)', 15, 10, '#8a5a36', { w: 2 }),
    o('meja_kepsek', 'Meja Pak Kepsek', 4, 13, '#16324f', { w: 2 }),
    o('lab_ipa', 'Lab IPA Bu Ratna', 25, 12, '#2f8f46', { w: 2 }),
    o('audit_kran', 'Audit: kran toilet', 3, 15, '#4aa3d6'),
    o('pintu_luar_kelas', 'Keluar ke Halaman', 15, 16, '#8a5a36', { warp: { peta: 'halaman', x: 6, y: 4 } }),
  ],
  kantin: [
    o('konter_tini', 'Konter Bu Tini (kantin)', 6, 3, '#c63b3b', { w: 3 }),
    o('audit_kantin', 'Audit: gelas plastik kantin', 6, 6, '#4a4a6a'),
    o('konter_yuni', 'Konter Bu Yuni (koperasi)', 18, 3, '#2a62a3', { w: 3 }),
    o('wastafel_kantin', 'Wastafel kantin', 3, 8, '#9ad9f2'),
    o('meja_kantin1', 'Meja kantin (duduk dan makan)', 8, 9, '#e8c88a', { w: 2 }),
    o('meja_kantin2', 'Meja kantin (duduk dan makan)', 14, 9, '#e8c88a', { w: 2 }),
    o('pintu_luar_kantin', 'Keluar ke Halaman', 12, 13, '#8a5a36', { warp: { peta: 'halaman', x: 12, y: 4 } }),
  ],
  kebun: [
    o('gerbang_kebun', 'Gerbang ke Halaman', 2, 9, '#2f8f46', { warp: { peta: 'halaman', x: 27, y: 10 } }),
    o('audit_kebun', 'Audit: kebun kering', 8, 8, '#4a4a6a'),
    o('bangku_kebun', 'Bangku kebun (duduk)', 13, 7, '#8a5a36', { w: 2 }),
    o('rumah_kaca', 'Rumah Kaca Terkunci', 19, 9, '#9ad9f2', { w: 3, h: 2 }),
    o('komposter_0', 'Komposter 1', 5, 12, '#5e3b24'),
    o('komposter_1', 'Komposter 2', 7, 12, '#5e3b24'),
    o('komposter_2', 'Komposter 3', 9, 12, '#5e3b24'),
    o('bak_air', 'Bak air tua', 13, 14, '#16324f', { w: 2 }),
    o('spot_biopori', 'Spot biopori', 24, 15, '#3b2418'),
    o('taman_toga', 'Taman toga Sari', 24, 5, '#5cbf4f', { w: 2 }),
    o('pasang_hidro', 'Area hidroponik (pasang modul)', 18, 5, '#4aa3d6', { w: 2 }),
  ],
  bank: [
    o('papan_harga', 'Papan harga bank sampah', 6, 3, '#e8c88a', { w: 2 }),
    o('loket_bank', 'Loket Pak Joko (setor)', 10, 3, '#f0803c', { w: 2 }),
    o('timbangan', 'Timbangan bank sampah', 13, 3, '#b8b8cc'),
    o('rak_pilah', 'Rak pilah lima jenis', 4, 7, '#2f8f46', { w: 2 }),
    o('kotak_b3', 'Kotak B3', 16, 6, '#c63b3b', { huruf: 'B3' }),
    o('buku_tabungan', 'Buku Tabungan Hijau', 16, 9, '#235c3a'),
    o('pintu_luar_bank', 'Keluar ke Halaman', 10, 11, '#8a5a36', { warp: { peta: 'halaman', x: 24, y: 4 } }),
  ],
  sekretariat: [
    o('papan_strategi', 'Papan strategi (skor dan rapor)', 4, 3, '#16372a', { w: 2 }),
    o('papan_rencana', 'Papan Rencana sarana', 14, 3, '#2a62a3', { w: 2 }),
    o('meja_rapat', 'Meja rapat tim', 8, 5, '#c08a52', { w: 3 }),
    o('brankas', 'Brankas Dana Hijau', 16, 7, '#f6c945'),
    o('rak_kerajinan', 'Rak kerajinan (buat kerajinan)', 5, 8, '#e56b9a', { w: 2 }),
    o('komputer_kevin', 'Komputer Kevin (patroli dan data)', 12, 8, '#4a4a6a'),
    o('pintu_luar_sekretariat', 'Keluar ke Halaman', 9, 10, '#8a5a36', { warp: { peta: 'halaman', x: 18, y: 4 } }),
  ],
}

/** Posisi petak tanam di kebun (tanah 8, hidro 6, kaca 6). */
export function posisiPetak(id: string): { x: number; y: number } {
  const [tipe, idxRaw] = id.split('-')
  const i = Number(idxRaw)
  if (tipe === 'tanah') return { x: 5 + (i % 4) * 2, y: 4 + Math.floor(i / 4) * 2 }
  if (tipe === 'hidro') return { x: 16 + i, y: 3 }
  return { x: 16 + i, y: 13 }
}
export const KUCING: Record<string, { peta: PetaId; x: number; y: number; nama: string }> = {
  oren: { peta: 'halaman', x: 21, y: 13, nama: 'Oren' },
  belang: { peta: 'kantin', x: 9, y: 11, nama: 'Belang' },
  abu: { peta: 'kebun', x: 14, y: 8, nama: 'Abu' },
}

const TONG_LIMA: [string, string, string, string][] = [
  ['tong_organik', 'Tong Organik', '#2f8f46', 'O'],
  ['tong_anorganik', 'Tong Anorganik (plastik)', '#f6c945', 'A'],
  ['tong_kertas', 'Tong Kertas', '#2a62a3', 'K'],
  ['tong_residu', 'Tong Residu', '#7a7a9a', 'R'],
  ['tong_b3', 'Tong B3', '#c63b3b', 'B3'],
]
const setTong = (x0: number, y: number): Objek[] =>
  TONG_LIMA.map(([id, label, warna, huruf], i) => o(id, label, x0 + i, y, warna, { huruf }))

/** Objek peta menurut fasilitas: sebelum sr_tong_terpilah selesai hanya
 * ada tong campur di halaman; sesudahnya tong lima bak muncul di
 * halaman, kantin, dan koridor gedung kelas (PDF Bagian 12). */
export function objekPeta(peta: PetaId, tongTerpilah: boolean): Objek[] {
  const dasar = OBJEK[peta]
  if (peta === 'halaman') {
    return tongTerpilah
      ? [...dasar, ...setTong(9, 12)]
      : [...dasar, o('tong_campur', 'Tong campur (belum terpilah)', 11, 12, '#4a4a6a', { huruf: 'C' })]
  }
  if (peta === 'kantin' && tongTerpilah) return [...dasar, ...setTong(17, 11)]
  if (peta === 'kelas' && tongTerpilah) return [...dasar, ...setTong(20, 10)]
  return dasar
}
