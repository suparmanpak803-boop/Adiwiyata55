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
  // Rumah dua lantai 24x16 per lantai. Lantai 1: ruang tamu (kiri),
  // ruang keluarga + tangga (tengah atas), dapur (kanan atas),
  // ruang makan (tengah bawah), kamar mandi + ruang cuci (kanan bawah).
  rumah: [
    o('sofa_tamu', 'Sofa ruang tamu (duduk)', 2, 3, '#2a62a3', { w: 3 }),
    o('meja_tamu', 'Meja tamu', 3, 5, '#c08a52', { w: 2 }),
    o('foto_keluarga', 'Foto keluarga di dinding', 6, 2, '#f6c945'),
    o('rak_sepatu', 'Rak sepatu dan payung', 2, 11, '#5e3b24', { w: 2 }),
    o('pot_tamu', 'Tanaman hias ruang tamu', 6, 11, '#2f8f46'),
    o('pintu_depan', 'Pintu depan (berangkat)', 4, 14, '#5e3b24'),
    o('tv_keluarga', 'TV ruang keluarga', 10, 2, '#16324f', { w: 3 }),
    o('sofa', 'Sofa ruang keluarga (duduk santai)', 10, 5, '#e56b9a', { w: 3 }),
    o('rak_mainan_bawah', 'Keranjang mainan Naya', 9, 6, '#f6c945'),
    o('tangga_naik', 'Tangga ke Lantai 2', 14, 2, '#8a5a36', { w: 1, h: 4, warp: { peta: 'rumah2', x: 13, y: 8 } }),
    o('rak_bumbu', 'Rak bumbu dapur', 17, 2, '#c9633a'),
    o('kompor', 'Kompor dapur (bantu Ibu masak)', 18, 2, '#4a4a6a', { w: 2 }),
    o('kulkas', 'Kulkas dapur', 21, 2, '#d8eef7'),
    o('wastafel_rumah', 'Wastafel dapur (isi tumbler)', 17, 4, '#9ad9f2'),
    o('meja_dapur', 'Meja dapur (siapkan bekal)', 19, 4, '#c08a52', { w: 2 }),
    o('tong_rumah', 'Tong pilah rumah (bantu Ibu)', 22, 6, '#2f8f46', { huruf: 'O' }),
    o('dispenser', 'Dispenser air minum', 9, 10, '#9ad9f2'),
    o('meja_makan', 'Meja makan', 10, 11, '#c08a52', { w: 3 }),
    o('lemari_piring', 'Lemari piring', 14, 10, '#5e3b24'),
    o('bak_mandi', 'Bak mandi (mandi hemat air)', 17, 10, '#4aa3d6', { w: 2 }),
    o('shower', 'Shower kamar mandi', 19, 10, '#9ad9f2'),
    o('kloset', 'Kloset kamar mandi', 17, 13, '#f4f1ea'),
    o('wastafel_kamar_mandi', 'Wastafel kamar mandi (cuci tangan)', 19, 13, '#9ad9f2'),
    o('mesin_cuci', 'Mesin cuci (bantu mencuci)', 21, 10, '#d8eef7'),
    o('keranjang_cuci', 'Keranjang cucian', 21, 12, '#f6c945'),
    o('jemuran', 'Jemuran pakaian', 21, 14, '#7a7a9a', { w: 2 }),
  ],
  // Lantai 2: kamar pemain (kiri atas), ruang belajar (kiri bawah),
  // kamar Ibu (tengah atas), ruang santai (tengah bawah),
  // kamar Naya (kanan atas), kamar mandi atas + balkon (kanan bawah).
  rumah2: [
    o('kasur', 'Kasurmu (tidur)', 2, 2, '#2a62a3', { w: 2 }),
    o('meja_belajar', 'Meja belajarmu', 5, 2, '#8a5a36'),
    o('lemari', 'Lemarimu (aksesori dan hijab)', 7, 2, '#5e3b24'),
    o('rak_buku_rumah', 'Rak buku kamarmu', 2, 5, '#6a3b8f'),
    o('poster_kamar', 'Poster dan foto di kamarmu', 4, 5, '#e56b9a'),
    o('cermin_kamar', 'Cermin kamarmu', 6, 5, '#9ad9f2'),
    o('kotak_simpan', 'Kotak simpan barangmu', 2, 7, '#c08a52'),
    o('rak_buku_belajar', 'Rak buku ruang belajar', 2, 9, '#6a3b8f', { w: 2 }),
    o('papan_jadwal', 'Papan jadwal keluarga', 6, 9, '#f4f1ea'),
    o('meja_belajar_bersama', 'Meja belajar bersama', 3, 11, '#c08a52', { w: 2 }),
    o('bantal_baca', 'Bantal baca (duduk membaca)', 6, 13, '#e56b9a'),
    o('kasur_ibu', 'Kasur Ibu (rapikan selimut)', 10, 2, '#e56b9a', { w: 2 }),
    o('lemari_ibu', 'Lemari Ibu', 13, 2, '#5e3b24'),
    o('meja_rias', 'Meja rias Ibu', 9, 5, '#f2a7c3'),
    o('foto_ibu', 'Foto lama Ibu', 11, 5, '#f6c945'),
    o('kotak_jahit', 'Kotak jahit Ibu', 13, 5, '#c9633a'),
    o('tangga_turun', 'Tangga ke Lantai 1', 14, 2, '#8a5a36', { w: 1, h: 4, warp: { peta: 'rumah', x: 13, y: 8 } }),
    o('sofa_atas', 'Sofa ruang santai (duduk)', 10, 11, '#2f8f46', { w: 3 }),
    o('meja_santai', 'Meja ruang santai', 11, 13, '#c08a52'),
    o('rak_buku_santai', 'Rak majalah ruang santai', 14, 10, '#6a3b8f'),
    o('kasur_naya', 'Kasur Naya (rapikan selimut)', 18, 2, '#f6c945', { w: 2 }),
    o('meja_naya', 'Meja gambar Naya', 21, 2, '#c08a52'),
    o('rak_mainan', 'Rak mainan Naya', 17, 5, '#e56b9a'),
    o('boneka_naya', 'Boneka kesayangan Naya', 19, 5, '#f2a7c3'),
    o('lemari_naya', 'Lemari Naya', 21, 5, '#5e3b24'),
    o('bak_mandi_atas', 'Bak mandi atas (mandi hemat air)', 17, 10, '#4aa3d6', { w: 2 }),
    o('kloset_atas', 'Kloset kamar mandi atas', 17, 13, '#f4f1ea'),
    o('wastafel_atas', 'Wastafel atas (cuci tangan)', 19, 13, '#9ad9f2'),
    o('tanaman_balkon', 'Tanaman balkon (siram)', 20, 10, '#2f8f46'),
    o('kursi_balkon', 'Kursi balkon (duduk santai)', 21, 12, '#8a5a36'),
    o('jemuran_balkon', 'Jemuran balkon', 20, 14, '#7a7a9a', { w: 2 }),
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

/** Dinding dalam rumah: segmen tipis yang menghalangi jalan, celah di
 * antaranya adalah pintu antar ruang. Koordinat dalam tile. */
export interface Dinding { x: number; y: number; w: number; h: number }
const dindingRumah: Dinding[] = [
  { x: 8, y: 1.5, w: 0.28, h: 5 }, { x: 8, y: 9.5, w: 0.28, h: 5 },
  { x: 16, y: 1.5, w: 0.28, h: 5 }, { x: 16, y: 9.5, w: 0.28, h: 5 },
  { x: 8, y: 8.5, w: 2.5, h: 0.28 }, { x: 12.5, y: 8.5, w: 3.5, h: 0.28 },
  { x: 16, y: 8.5, w: 1.5, h: 0.28 }, { x: 18.5, y: 8.5, w: 1.5, h: 0.28 },
  { x: 21.8, y: 8.5, w: 1.2, h: 0.28 },
  { x: 20, y: 8.5, w: 0.28, h: 6 },
]
export const DINDING: Partial<Record<PetaId, Dinding[]>> = {
  rumah: dindingRumah,
  rumah2: dindingRumah,
}

/** Nama ruang rumah untuk label di lantai/dinding canvas. */
export const RUANG_RUMAH: Record<'rumah' | 'rumah2', { nama: string; x: number; y: number; warna: string }[]> = {
  rumah: [
    { nama: 'RUANG TAMU', x: 4.6, y: 9.6, warna: '#2a62a3' },
    { nama: 'RUANG KELUARGA', x: 11.4, y: 4.1, warna: '#c63b3b' },
    { nama: 'DAPUR', x: 19.6, y: 7.6, warna: '#c9633a' },
    { nama: 'RUANG MAKAN', x: 11.6, y: 13.6, warna: '#8a5a36' },
    { nama: 'KAMAR MANDI', x: 18.4, y: 12.1, warna: '#2a62a3' },
    { nama: 'RUANG CUCI', x: 21.5, y: 13.4, warna: '#4aa3d6' },
  ],
  rumah2: [
    { nama: 'KAMARMU', x: 4.6, y: 7.6, warna: '#2a62a3' },
    { nama: 'RUANG BELAJAR', x: 4.6, y: 14.6, warna: '#6a3b8f' },
    { nama: 'KAMAR IBU', x: 11.4, y: 7.6, warna: '#e56b9a' },
    { nama: 'RUANG SANTAI', x: 11.6, y: 14.6, warna: '#2f8f46' },
    { nama: 'KAMAR NAYA', x: 19.6, y: 7.6, warna: '#c98a2e' },
    { nama: 'KAMAR MANDI', x: 18.4, y: 12.1, warna: '#2a62a3' },
    { nama: 'BALKON', x: 21.5, y: 11.2, warna: '#2f8f46' },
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
