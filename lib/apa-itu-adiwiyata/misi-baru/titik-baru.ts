// Metadata integrasi Fase 3 rombak misi: titik bab/misi tambahan/Hari
// Penilaian di peta sekolah, info enam aspek, kejadian dadakan, reaksi
// grup kelas, dan jurnal. Modul MURNI (tanpa UI): dipakai runner,
// Jelajah (titik di peta), layar baru (Peta Bab, Papan Kondisi, HP
// Siswa), dan Ensiklopedia. Semua hanya tampil bila feature flag misi
// baru aktif; tanpa flag berkas ini tidak mengubah game live.

import type { PetaId } from '../content/peta'
import {
  ASPEK_BAB,
  MISI_TAMBAHAN_BARU,
  SEKUTU_BAB,
  type AspekId,
  type CeritaBaruSave,
  type MisiTambahanBaruId,
} from './cerita-baru'

export type JenisTitikBaru = 'bab' | 'tambahan' | 'penilaian'

/** Satu titik masuk cerita baru di peta sekolah. */
export interface TitikBaru {
  jenis: JenisTitikBaru
  /** Nomor bab 1-6 untuk jenis 'bab'. */
  bab?: number
  /** Id misi tambahan untuk jenis 'tambahan'. */
  misiId?: MisiTambahanBaruId
  peta: PetaId
  x: number
  y: number
  /** Label lengkap (Peta Bab, jurnal, HUD), mis. "Bab 2 · Istirahat Chaos". */
  label: string
  /** Label singkat khusus pil di peta canvas: di layar 360px label
   * lengkap titik-titik Gerbang saling bertumpuk (dugaan D1), jadi pil
   * peta memakai bentuk pendek ini. Nama lengkap tetap ada di tombol
   * masuk, Peta Bab, dan HUD. */
  labelPeta: string
  /** Geser vertikal pusat pil label dari titik (negatif = ke atas).
   * Diatur per titik supaya pil tidak menutupi bak pilah, banner zona,
   * NPC, dan pil titik lain yang berdekatan (D1). */
  labelDy: number
  /** Teks tombol masuk saat pemain dekat. */
  tombol: string
  /** Warna penanda titik (bukan warna bak sampah). */
  warna: string
}

/** Enam bab utama: titik di lokasi terkait, berurutan. Bab 1 memakai
 * titik banjir Fase 2 di celah gerbang; Bab 6 di plaza gerbang
 * (kelas malam dimulai dari sana), Hari Penilaian di plaza juga. */
export const TITIK_BAB_BARU: TitikBaru[] = [
  // Bab 1: pil label di bawah label singkatan barisan 5 bak (bak di
  // y 301-334, label singkatannya y 337-353, pil bab berpusat y 370)
  // supaya tidak menutupi label bak; titiknya di celah gerbang, jauh
  // dari Pak Plastik (280,412) dan Bu Sari (600,400).
  { jenis: 'bab', bab: 1, peta: 'gerbang', x: 445, y: 408, label: 'Bab 1 · Gerbang tergenang', labelPeta: 'Bab 1 · Gerbang', labelDy: -38, tombol: 'Masuk Bab 1: Gerbang Tergenang', warna: '#3e7ca5' },
  { jenis: 'bab', bab: 2, peta: 'kantin', x: 320, y: 345, label: 'Bab 2 · Istirahat Chaos', labelPeta: 'Bab 2 · Istirahat Chaos', labelDy: -92, tombol: 'Masuk Bab 2: Istirahat Chaos', warna: '#ee964b' },
  { jenis: 'bab', bab: 3, peta: 'maggot', x: 460, y: 345, label: 'Bab 3 · Rumah Magi', labelPeta: 'Bab 3 · Rumah Magi', labelDy: -78, tombol: 'Masuk Bab 3: Rumah Magi', warna: '#4d8a4f' },
  { jenis: 'bab', bab: 4, peta: 'kebun', x: 210, y: 265, label: 'Bab 4 · Yang Ditanam, Yang Dirawat', labelPeta: 'Bab 4 · Kebun', labelDy: -78, tombol: 'Masuk Bab 4: Yang Ditanam, Yang Dirawat', warna: '#6a994e' },
  { jenis: 'bab', bab: 5, peta: 'taman', x: 450, y: 278, label: 'Bab 5 · Detektif Tetes', labelPeta: 'Bab 5 · Detektif Tetes', labelDy: -78, tombol: 'Masuk Bab 5: Detektif Tetes', warna: '#3b7ea1' },
  // Bab 6 digeser dari (360,245) yang persis rumah Dimas yang
  // berkeliaran di plaza; pilnya lebih tinggi dari pil Pensi supaya
  // dua pil di baris plaza yang sama tidak bertumpuk di 360px.
  { jenis: 'bab', bab: 6, peta: 'gerbang', x: 445, y: 255, label: 'Bab 6 · Patroli Lampu', labelPeta: 'Bab 6 · Lampu', labelDy: -70, tombol: 'Masuk Bab 6: Patroli Lampu', warna: '#5e35b1' },
]

/** Delapan misi tambahan: titik di peta terkait (juga bisa dibuka dari
 * layar Peta Bab). Urutan mengikuti MISI_TAMBAHAN_BARU. */
const LOKASI_TAMBAHAN: Record<
  MisiTambahanBaruId,
  { peta: PetaId; x: number; y: number; warna: string; labelPeta: string; labelDy: number }
> = {
  // Gerbang sesudah Bab 6 bisa memuat penilaian + pensi + gang + dapur
  // sekaligus: pil labelnya diselang-seling tingginya (D1).
  pensi: { peta: 'gerbang', x: 565, y: 250, warna: '#c2185b', labelPeta: 'Pensi Hijau', labelDy: -60 },
  // Menjauhi meja Bank Sampah (540,100), booth Eco-Shop (540,200),
  // dan Kak Bimo (480,160).
  'bank-sampah': { peta: 'kebun', x: 630, y: 165, warna: '#43a047', labelPeta: 'Bank Sampah Buka', labelDy: -78 },
  gang: { peta: 'gerbang', x: 105, y: 430, warna: '#00897b', labelPeta: 'Gang Sebelah', labelDy: -92 },
  warung: { peta: 'kantin', x: 525, y: 345, warna: '#f9a825', labelPeta: 'Warung Bu Sari', labelDy: -60 },
  dapur: { peta: 'gerbang', x: 550, y: 425, warna: '#8d6e00', labelPeta: 'Dapur Ibu', labelDy: -110 },
  hoaks: { peta: 'taman', x: 610, y: 275, warna: '#1e88e5', labelPeta: 'Hoaks Grup Kelas', labelDy: -60 },
  'barang-berbahaya': { peta: 'maggot', x: 180, y: 435, warna: '#a13b3b', labelPeta: 'Barang Berbahaya', labelDy: -78 },
  // Menjauhi Kak Naya (600,300) di Kebun.
  'perjalanan-botol': { peta: 'kebun', x: 465, y: 350, warna: '#3b7ea1', labelPeta: 'Perjalanan Botol', labelDy: -78 },
}

export const TITIK_TAMBAHAN_BARU: TitikBaru[] = MISI_TAMBAHAN_BARU.map((m) => ({
  jenis: 'tambahan' as const,
  misiId: m.id,
  ...LOKASI_TAMBAHAN[m.id],
  label: `Misi tambahan · ${m.judul}`,
  tombol: `Mulai misi: ${m.judul}`,
}))

/** Hari Penilaian: muncul di plaza Gerbang sesudah Bab 6 selesai. */
export const TITIK_PENILAIAN_BARU: TitikBaru = {
  jenis: 'penilaian',
  peta: 'gerbang',
  x: 245,
  y: 245,
  label: 'Hari Penilaian',
  labelPeta: 'Hari Penilaian',
  labelDy: -96,
  tombol: 'Masuk Hari Penilaian',
  warna: '#f2b705',
}

/**
 * Titik cerita baru yang aktif di satu peta, mengikuti progres.
 * Aturan lingkaran peta (permintaan pemilik 20 Des 2026): lingkaran
 * titik yang sudah selesai langsung hilang dari peta, untuk bab,
 * misi tambahan, dan Hari Penilaian. Data penyelesaiannya tidak
 * dihapus; jalan mengulang tetap ada di luar lingkaran peta:
 * - Bab berikutnya yang belum selesai selalu tampil; bab yang sudah
 *   selesai tidak tampil lagi (ulang lewat Galeri Ending), jadi
 *   titik bab berikutnya muncul sesudah bab sebelumnya selesai.
 *   Bila babBerikut menunjuk bab yang sudah tercatat selesai
 *   (simpanan tidak selaras), titik maju ke bab belum selesai
 *   berikutnya supaya lingkaran selesai tidak muncul lagi dan
 *   titik berikutnya tidak ikut hilang.
 * - Misi tambahan hanya tampil bila belum selesai. Yang sudah
 *   selesai dimainkan ulang lewat daftar Peta Bab (tombol Main
 *   lagi), tanpa hadiah dan tanpa efek aspek kedua kali.
 * - Hari Penilaian tampil sesudah Bab 6 dan sebelum ending putaran
 *   ini tercatat. Sesudah ending, lingkarannya hilang; main lagi
 *   lewat Peta Bab, atau ulang dari bab di Galeri Ending (yang
 *   mengosongkan penanda ending putaran ini, galeri tetap).
 * Tanpa ceritaBaru (belum mulai): Bab 1 + semua misi tambahan.
 */
export function titikBaruDiPeta(peta: PetaId, cerita: CeritaBaruSave | undefined): TitikBaru[] {
  const babSelesai = new Set(cerita?.babSelesai ?? [])
  let babBerikut = cerita?.babBerikut ?? 1
  while (babBerikut <= 6 && babSelesai.has(babBerikut)) babBerikut += 1
  const tambahanSelesai = new Set(cerita?.misiTambahanSelesai ?? [])
  const hasil: TitikBaru[] = []
  const titikBab = TITIK_BAB_BARU.find((t) => t.bab === babBerikut)
  if (titikBab && titikBab.peta === peta) hasil.push(titikBab)
  for (const t of TITIK_TAMBAHAN_BARU) {
    if (t.peta !== peta || !t.misiId) continue
    if (!tambahanSelesai.has(t.misiId)) hasil.push(t)
  }
  if (
    babBerikut >= 7 &&
    !cerita?.endingTerakhir &&
    TITIK_PENILAIAN_BARU.peta === peta
  ) {
    hasil.push(TITIK_PENILAIAN_BARU)
  }
  return hasil
}

/** Keadaan visual satu aspek di Papan Kondisi / Sekolah Hidup.
 * Sengaja kasar (kumuh/biasa/asri) supaya syarat ending tidak bocor. */
export type KondisiAspek = 'kumuh' | 'biasa' | 'asri'

export function kondisiAspek(nilai: number): KondisiAspek {
  if (nilai < 45) return 'kumuh'
  if (nilai < 70) return 'biasa'
  return 'asri'
}

export interface InfoAspek {
  id: AspekId
  nama: string
  bab: number
  lokasi: string
  /** Kebiasaan nyata yang bisa dicoba siswa (lencana kebiasaan). */
  kebiasaan: string
  /** Isi kartu Ensiklopedia aspek ini. */
  isi: string
  /** Fakta dunia nyata + sumber resmi yang sudah dicek, atau penanda
   * belum terverifikasi. Jangan mengarang sumber/tanggal. */
  fakta: string
  sumber: string
  terverifikasi: boolean
}

/**
 * Enam aspek perilaku ramah lingkungan (satu per bab) untuk Papan
 * Kondisi dan Ensiklopedia. Fakta yang terverifikasi dicek 14 Des 2026
 * ke sumber resmi pemerintah; sisanya ditandai belum terverifikasi.
 */
export const INFO_ASPEK: InfoAspek[] = [
  {
    id: 'bersih',
    nama: 'Kebersihan, sanitasi, dan drainase',
    bab: 1,
    lokasi: 'Gerbang',
    kebiasaan: 'Pungut satu sampah di jalanmu hari ini, walau bukan sampahmu.',
    isi: 'Saluran yang tersumbat sampah kecil membuat genangan tidak surut. Kebersihan sekolah bukan cuma soal menyapu, tapi juga memastikan air bisa mengalir: lubang saluran bebas sumbatan, toilet bersih, dan tidak ada sampah yang menumpuk di sudut yang tidak terlihat.',
    fakta:
      'Enam aspek perilaku ramah lingkungan di sekolah, termasuk kebersihan, fungsi sanitasi, dan drainase, adalah kerangka Gerakan Peduli dan Berbudaya Lingkungan Hidup di Sekolah (GPBLHS).',
    sumber:
      'Peraturan Menteri LHK Nomor P.52/MENLHK/SETJEN/KUM.1/9/2019 tentang GPBLHS, diringkas Dinas Lingkungan Hidup Kota Yogyakarta, 6 Juli 2021.',
    terverifikasi: true,
  },
  {
    id: 'sampah',
    nama: 'Pengelolaan sampah',
    bab: 2,
    lokasi: 'Kantin',
    kebiasaan: 'Pilah sampahmu ke bak yang benar hari ini, dan bawa tumbler sendiri.',
    isi: 'Sampah yang tercampur dan kotor sulit didaur ulang. Memilah sejak dari sumbernya membuat sisa organik bisa jadi kompos atau pakan maggot, anorganik bisa ditabung di bank sampah, dan yang benar-benar tidak bisa diolah tinggal sedikit.',
    fakta:
      'Jakarta mewajibkan pemilahan sampah dari sumber ke empat kategori: organik, anorganik, limbah B3 rumah tangga, dan residu. Mulai 1 Agustus 2026 TPST Bantargebang hanya menerima sampah residu. Timbulan sampah Jakarta sekitar 9.000 ton per hari.',
    sumber:
      'Instruksi Gubernur DKI Jakarta Nomor 5 Tahun 2026 tentang Gerakan Pemilahan dan Pengolahan Sampah dari Sumber; siaran pers Pemerintah Provinsi DKI Jakarta, Mei 2026 (jakarta.go.id).',
    terverifikasi: true,
  },
  {
    id: 'inovasi',
    nama: 'Inovasi',
    bab: 3,
    lokasi: 'Pos Maggot',
    kebiasaan: 'Coba satu cara baru mengurangi sampah minggu ini, lalu ceritakan ke satu teman.',
    isi: 'Inovasi di sekolah tidak harus alat canggih. Maggot BSF yang mengubah sisa makanan jadi pakan dan kasgot adalah contohnya: masalah sisa kantin berubah jadi sumber daya karena ada yang berani mencoba cara baru dan merawatnya tiap hari.',
    fakta:
      'Inovasi terkait penerapan perilaku ramah lingkungan adalah satu dari enam aspek GPBLHS, disesuaikan dengan hasil identifikasi potensi dan masalah lingkungan hidup di sekolah masing-masing.',
    sumber:
      'Peraturan Menteri LHK Nomor P.52/MENLHK/SETJEN/KUM.1/9/2019 tentang GPBLHS, diringkas Dinas Lingkungan Hidup Kota Yogyakarta, 6 Juli 2021.',
    terverifikasi: true,
  },
  {
    id: 'hijau',
    nama: 'Penanaman dan pemeliharaan tanaman',
    bab: 4,
    lokasi: 'Kebun',
    kebiasaan: 'Siram atau rawat satu tanaman di sekolah atau rumah hari ini.',
    isi: 'Menanam itu mudah, merawat yang menentukan. Tanaman yang disiram, dipupuk kasgot, dan dijaga dari sampah memberi keteduhan, udara lebih segar, dan rumah bagi burung serta kupu-kupu di halaman sekolah.',
    fakta:
      'Penanaman dan pemeliharaan pohon atau tanaman adalah satu dari enam aspek perilaku ramah lingkungan GPBLHS.',
    sumber:
      'Peraturan Menteri LHK Nomor P.52/MENLHK/SETJEN/KUM.1/9/2019 tentang GPBLHS, diringkas Dinas Lingkungan Hidup Kota Yogyakarta, 6 Juli 2021.',
    terverifikasi: true,
  },
  {
    id: 'air',
    nama: 'Konservasi air',
    bab: 5,
    lokasi: 'Taman dan keran',
    kebiasaan: 'Tutup keran rapat-rapat dan laporkan satu keran bocor yang kamu temukan.',
    isi: 'Bocor kecil yang dibiarkan jadi pemborosan besar. Konservasi air di sekolah berarti keran tidak menetes, air wudu dipakai secukupnya, dan air hujan ditampung untuk menyiram tanaman, bukan dibuang begitu saja.',
    fakta:
      'Konservasi air adalah satu dari enam aspek perilaku ramah lingkungan GPBLHS. Angka penghematan air per sekolah belum kami verifikasi dari sumber resmi.',
    sumber:
      'Peraturan Menteri LHK Nomor P.52/MENLHK/SETJEN/KUM.1/9/2019 tentang GPBLHS, diringkas Dinas Lingkungan Hidup Kota Yogyakarta, 6 Juli 2021. Angka penghematan: belum terverifikasi.',
    terverifikasi: false,
  },
  {
    id: 'energi',
    nama: 'Konservasi energi',
    bab: 6,
    lokasi: 'Kelas dan gerbang malam',
    kebiasaan: 'Matikan satu lampu atau kipas yang tidak dipakai hari ini.',
    isi: 'Hemat energi bukan berarti sekolah jadi gelap dan tidak aman. Lampu dan kipas dimatikan saat ruangan kosong, cahaya matahari dipakai siang hari, dan lampu yang memang perlu untuk keamanan tetap menyala.',
    fakta:
      'Konservasi energi adalah satu dari enam aspek perilaku ramah lingkungan GPBLHS. Angka penghematan listrik per sekolah belum kami verifikasi dari sumber resmi.',
    sumber:
      'Peraturan Menteri LHK Nomor P.52/MENLHK/SETJEN/KUM.1/9/2019 tentang GPBLHS, diringkas Dinas Lingkungan Hidup Kota Yogyakarta, 6 Juli 2021. Angka penghematan: belum terverifikasi.',
    terverifikasi: false,
  },
]

/** Hubungan 4 Pilar lama dengan 6 aspek baru (keduanya
 * saling melengkapi; kartu 4 Pilar tidak dihapus). */
export const HUBUNGAN_PILAR_ASPEK =
  'Kartu 4 Pilar Adiwiyata menjelaskan kerangka programnya: kebijakan, kurikulum, kegiatan partisipatif, dan pengelolaan sarana. Enam aspek di cerita Pekan Penilaian menjelaskan perilaku sehari-harinya: kebersihan dan drainase, pengelolaan sampah, tanaman, air, energi, dan inovasi. Keduanya saling melengkapi: pilar adalah rangkanya, aspek adalah kebiasaan yang mengisinya.'

/** Kemampuan bantuan tiap sekutu, terlihat sebagai petunjuk Magi/NPC
 * di Peta Bab dan HP Siswa. */
export const KEMAMPUAN_SEKUTU: Record<string, string> = {
  Dimas: 'Di Bab 1 ia memegang senter dan menandai sumbatan saluran untukmu.',
  'Kang Kantin': 'Di Bab 2 ia keliling bersamamu supaya combo pilah tidak gampang putus.',
  'Mbak Rani': 'Di Bab 3 ia mengingatkan pakan tercemar dan kelembapan media Magi.',
  'Pak Kebun': 'Di Bab 4 ia menandai tanaman yang kehausan untukmu.',
  Sinta: 'Di Bab 5 ia menandai titik cek keran yang belum kamu periksa.',
  'Kak Naya': 'Di Bab 6 ia menandai ruang yang masih dipakai orang saat patroli lampu.',
}

/** Nama tampil sekutu: Bab 1 tersimpan sebagai 'dimas' huruf kecil di
 * simpanan (kontrak lama), semua layar menampilkannya sebagai Dimas. */
export function namaSekutuTampil(nama: string): string {
  return nama === 'dimas' ? 'Dimas' : nama
}

/** Id aspek pin kenangan: pin Bab 1 tersimpan sebagai 'gerbang',
 * aspeknya adalah kebersihan. */
export function idAspekPin(pin: string): string {
  return pin === 'gerbang' ? 'bersih' : pin
}

export interface KejadianDadakan {
  id: 'hujan' | 'keran' | 'proyektor'
  judul: string
  /** Petunjuk Magi yang tampil; kejadian selesai dengan ketuk tombol
   * sederhana, tanpa hadiah koin (tanpa farming). */
  petunjuk: string
  selesai: string
  peta: PetaId[]
}

/** Kejadian dadakan 30 detik di peta: muncul sesekali saat flag aktif,
 * diselesaikan satu ketuk, tanpa hadiah apa pun. */
export const KEJADIAN_DADAKAN: KejadianDadakan[] = [
  {
    id: 'hujan',
    judul: 'Hujan dadakan',
    petunjuk: 'Magi: hujan turun tiba-tiba. Cek saluran di sini, jangan sampai tersumbat daun.',
    selesai: 'Daun di saluran terangkat, air mengalir lagi.',
    peta: ['gerbang', 'kebun', 'taman'],
  },
  {
    id: 'keran',
    judul: 'Keran menetes',
    petunjuk: 'Magi: ada bunyi tes... tes... dari arah keran di sini. Tutup rapat-rapat ya.',
    selesai: 'Keran rapat, tetesan berhenti. Air terselamatkan sedikit demi sedikit.',
    peta: ['taman', 'kantin'],
  },
  {
    id: 'proyektor',
    judul: 'Proyektor menyala sendiri',
    petunjuk: 'Magi: proyektor kelas kosong dekat gerbang masih menyala. Matikan sebelum pulang ya.',
    selesai: 'Proyektor mati, kelas hemat listrik malam ini.',
    peta: ['gerbang'],
  },
]

/** Petunjuk kejadian mengikuti peta tempat pemain berada dan, untuk
 * hujan di gerbang, keputusan Bab 1: genangan utama tidak diklaim
 * beres sebelum Bab 1 dibereskan sungguhan. */
export function petunjukKejadian(
  kejadian: KejadianDadakan,
  peta: PetaId,
  cerita: CeritaBaruSave | undefined,
): string {
  if (kejadian.id === 'hujan') {
    if (peta === 'kebun') return 'Magi: hujan dadakan. Angkat daun yang menutup saluran kebun, jangan sampai petaknya tergenang.'
    if (peta === 'taman') return 'Magi: hujan dadakan. Cek saluran taman di sini, daunnya menumpuk di lubang air.'
    const keputusan = cerita?.pilihan['bab1-keputusan']
    if (keputusan === 'beresin') return 'Magi: hujan lagi. Saringan saluran gerbangmu bekerja, cukup angkat daun di atasnya.'
    if (keputusan === 'pintas') return 'Magi: hujan lagi. Karpet gerbang basah lagi; angkat daun di tepi saluran plaza.'
    return 'Magi: hujan dadakan. Genangan gerbang masih menunggu Bab 1; angkat dulu daun di tepi saluran plaza.'
  }
  if (kejadian.id === 'keran') {
    return peta === 'kantin'
      ? 'Magi: keran cuci tangan kantin menetes. Tutup rapat-rapat ya.'
      : 'Magi: keran taman menetes. Tutup rapat-rapat ya.'
  }
  return kejadian.petunjuk
}

/** Pesan selesai kejadian, jujur mengikuti lokasi dan keputusan bab
 * terkait: tidak mengklaim genangan beres bila Bab 1 ditunda. */
export function selesaiKejadian(
  kejadian: KejadianDadakan,
  peta: PetaId,
  cerita: CeritaBaruSave | undefined,
): string {
  if (kejadian.id === 'hujan') {
    if (peta === 'kebun') return 'Saluran kebun lancar lagi, petaknya tidak tergenang.'
    if (peta === 'taman') return 'Saluran taman bersih, air mengalir ke lubangnya.'
    const keputusan = cerita?.pilihan['bab1-keputusan']
    if (keputusan === 'beresin') return 'Saringanmu menahan daun, saluran gerbang tetap mengalir.'
    if (keputusan === 'pintas') return 'Tepi saluran plaza bersih. Karpetnya tetap basah, genangannya belum benar-benar beres.'
    return 'Tepi saluran plaza bersih. Genangan utama masih menunggu Bab 1 dibereskan.'
  }
  return kejadian.selesai
}

/** Bab terakhir yang sudah selesai (0 bila belum ada). */
export function babTerakhirSelesai(cerita: CeritaBaruSave | undefined): number {
  if (!cerita || cerita.babSelesai.length === 0) return 0
  return Math.max(...cerita.babSelesai)
}

/** Reaksi grup kelas terhadap pilihan terakhir pemain (HP Siswa). */
export function reaksiGrupKelas(cerita: CeritaBaruSave | undefined): { dari: string; teks: string }[] {
  const bab = babTerakhirSelesai(cerita)
  if (!cerita || bab === 0) {
    return [
      { dari: 'Dimas', teks: 'Gerbang banjir lagi. Siapa yang berani lihat saluran duluan?' },
      { dari: 'Sinta', teks: 'Penilaian tiga minggu lagi. Jangan cuma dipoles ya.' },
      { dari: 'Magi', teks: 'Aku lapar. Sisa makanan jangan dibuang ke saluran.' },
    ]
  }
  const keputusan = cerita.pilihan[`bab${bab}-keputusan`]
  const ajak = cerita.pilihan[`bab${bab}-ajak`]
  const sekutu = SEKUTU_BAB[bab]
  const baris: { dari: string; teks: string }[] = []
  if (keputusan === 'beresin') {
    baris.push({ dari: 'Dimas', teks: `Bab ${bab} dibereskan sungguhan. Kelihatan bedanya, serius.` })
    baris.push({ dari: 'Sinta', teks: 'Ini baru budaya, bukan pajangan.' })
  } else if (keputusan === 'pintas') {
    baris.push({ dari: 'Dimas', teks: `Bab ${bab} kelihatan rapi sih. Tapi di bawahnya...` })
    baris.push({ dari: 'Sinta', teks: 'Penilai mungkin tidak lihat. Kita lihat.' })
  } else {
    baris.push({ dari: 'Dimas', teks: `Bab ${bab} ditunda lagi. Nanti juga ada yang beresin, katanya.` })
    baris.push({ dari: 'Sinta', teks: 'Kata-kata itu lagi. Siapa yang beresin kalau bukan kita?' })
  }
  if ((ajak === 'sekutu' || ajak === 'dimas') && sekutu) {
    baris.push({ dari: sekutu, teks: 'Aku ikut bantu kemarin. Besok kabari lagi kalau butuh tangan.' })
  } else {
    baris.push({ dari: 'Magi', teks: 'Kamu kerjakan sendiri terus. Capeknya juga sendiri, tahu.' })
  }
  return baris
}

/** Pesan NPC sekutu yang sudah diajak (HP Siswa). */
export function pesanSekutu(cerita: CeritaBaruSave | undefined): { dari: string; teks: string }[] {
  if (!cerita) return []
  return cerita.sekutu.map((nama) => {
    const tampil = namaSekutuTampil(nama)
    return {
      dari: tampil,
      teks: KEMAMPUAN_SEKUTU[tampil] ?? 'Siap membantu lagi kapan pun dibutuhkan.',
    }
  })
}

/** Entri jurnal misi dari progres cerita (HP Siswa). */
export function jurnalCerita(cerita: CeritaBaruSave | undefined): string[] {
  if (!cerita || !cerita.mulai) return ['Cerita baru belum dimulai. Titik Bab 1 ada di genangan gerbang.']
  const entri: string[] = []
  for (const bab of [...cerita.babSelesai].sort((a, b) => a - b)) {
    const titik = TITIK_BAB_BARU.find((t) => t.bab === bab)
    const keputusan = cerita.pilihan[`bab${bab}-keputusan`]
    const cara =
      keputusan === 'beresin'
        ? 'dibereskan sungguhan'
        : keputusan === 'pintas'
          ? 'diambil jalan pintasnya'
          : 'ditunda dulu'
    entri.push(`${titik?.label ?? `Bab ${bab}`} selesai, ${cara}.`)
  }
  for (const id of cerita.misiTambahanSelesai) {
    const misi = MISI_TAMBAHAN_BARU.find((m) => m.id === id)
    if (misi) entri.push(`Misi tambahan selesai: ${misi.judul}.`)
  }
  if (cerita.endingTerakhir) entri.push('Hari Penilaian sudah dilewati. Ending tersimpan di Galeri Ending.')
  if (entri.length === 0) entri.push('Cerita baru sudah dimulai. Selesaikan Bab 1 di gerbang.')
  return entri
}

/** Lencana kebiasaan nyata dari pin + lencanaCerita (Papan/Profil). */
export function lencanaKebiasaan(cerita: CeritaBaruSave | undefined): { id: string; judul: string; kebiasaan: string }[] {
  if (!cerita) return []
  const hasil: { id: string; judul: string; kebiasaan: string }[] = []
  for (const pin of cerita.pin) {
    const info = INFO_ASPEK.find((a) => a.id === idAspekPin(pin))
    if (info && !hasil.some((h) => h.id === `pin-${info.id}`)) {
      hasil.push({ id: `pin-${info.id}`, judul: `Pin kenangan ${info.lokasi}`, kebiasaan: info.kebiasaan })
    }
  }
  for (const lencana of cerita.lencanaCerita) {
    if (lencana.startsWith('ending-')) {
      hasil.push({
        id: lencana,
        judul: 'Lencana ending cerita',
        kebiasaan: 'Ceritakan satu kebiasaan baikmu ke satu teman minggu ini.',
      })
    }
  }
  return hasil
}

/** Keadaan Magi mengikuti aspek inovasi (kesehatan cerita). */
/** Tingkat visual Magi: gambarnya di peta berubah mengikuti ini
 * (lemas = gepeng pucat, biasa = tunas kecil, sehat = gemuk berbunga),
 * bukan hanya labelnya (dugaan D5 bagian peta). */
export type TingkatMagi = 'lemas' | 'biasa' | 'sehat'

export function keadaanMagi(
  cerita: CeritaBaruSave | undefined,
): { label: string; teks: string; tingkat: TingkatMagi } {
  const inovasi = cerita?.aspek.inovasi ?? 40
  if (inovasi < 45)
    return { label: 'Magi lemas', teks: 'Magi lemas. Pos Maggot butuh pakan yang benar dan perawatan rutin.', tingkat: 'lemas' }
  if (inovasi < 70)
    return { label: 'Magi biasa saja', teks: 'Magi biasa saja. Ia menunggu sisa organik yang bersih dan kering.', tingkat: 'biasa' }
  return { label: 'Magi sehat dan gemuk', teks: 'Magi sehat dan gemuk. Kasgotnya menyuburkan kebun.', tingkat: 'sehat' }
}

export { ASPEK_BAB, SEKUTU_BAB }
