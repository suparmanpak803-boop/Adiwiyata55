// Referensi resmi desain Adiwiyata Simulator (20 Des 2026).
//
// Pengguna menjadikan kajian video A Space for the Unbound (walkthrough
// Adventure Vault, durasi 9:41:58, dikaji lewat sampling timestamp +
// sumber publik, bukan menonton realtime) referensi game ini. Yang
// diambil hanya PRINSIP UMUM slice-of-life-nya, diterjemahkan ke
// sekolah Adiwiyata dengan aset, tokoh, dan cerita sendiri:
//   1. Daftar kecil penuntun lembut (bucket list versi Adiwiyata).
//   2. Koleksi peduli: kucing sekolah dielus + tutup botol bank sampah.
//   3. NPC yang mengganggu ternyata punya sebab (sebab tersembunyi).
//   4. Hub sekolah yang sama berubah tiap bab selesai.
//   5. Benda kecil berpindah tangan antarwarga sekolah.
//   6. Gagal lunak: coba lagi tanpa hukuman (sudah ada di misi).
//   7. Dialog slice-of-life hangat + close-up profil pembicara.
//   8. Motif bunga/sulur versi kolam teratai sekolah sendiri.
// DILARANG menyalin aset, sprite, musik, tokoh, buku merah, spacedive,
// atau cerita Mojiken/Toge Productions. Tema berat game itu (kecemasan
// berat, kehilangan) tidak dibawa ke game siswa; yang diambil empatinya.
// Koleksi di sini murni kosmetik/kenangan: tanpa hadiah koin, supaya
// ekonomi dan batas server tidak berubah.

import type { PetaId } from './content/peta'

/** Keadaan Daftar Kecilku di simpanan akun (field aditif opsional). */
export interface DaftarKecilSave {
  /** Id kucing sekolah yang sudah dielus. */
  kucing: string[]
  /** Id tutup botol yang sudah dikumpulkan untuk bank sampah. */
  tutupBotol: string[]
}

export const DAFTAR_KECIL_KOSONG: DaftarKecilSave = { kucing: [], tutupBotol: [] }

export interface KucingSekolah {
  id: string
  nama: string
  peta: PetaId
  x: number
  y: number
  /** Kalimat slice-of-life saat pertama dielus. */
  sapa: string
}

/** Kucing kampung sekolah; posisi mengikuti props kucing tidur yang
 * sudah digambar di lapisan statis tiap peta (jelajah.tsx). */
export const KUCING_SEKOLAH: KucingSekolah[] = [
  {
    id: 'oyen-gerbang',
    nama: 'Oyen',
    peta: 'gerbang',
    x: 548,
    y: 318,
    sapa: 'Oyen membuka satu mata, lalu tidur lagi. Penjaga gerbang paling santai di sekolah.',
  },
  {
    id: 'belang-kantin',
    nama: 'Belang',
    peta: 'kantin',
    x: 556,
    y: 420,
    sapa: 'Belang mengendus sepatumu. Bau kantin memang selalu menang.',
  },
  {
    id: 'daun-kebun',
    nama: 'Daun',
    peta: 'kebun',
    x: 600,
    y: 300,
    sapa: 'Daun tidur di dekat bedeng. Daun kering di punggungnya tidak ia pedulikan.',
  },
  {
    id: 'taman-teratai',
    nama: 'Teratai',
    peta: 'taman',
    x: 150,
    y: 316,
    sapa: 'Teratai mendengkur pelan di bangku taman. Kolam memang tempat tidur terbaik.',
  },
  {
    id: 'kompos-maggot',
    nama: 'Kompos',
    peta: 'maggot',
    x: 180,
    y: 440,
    sapa: 'Kompos menguap. Ia sudah hafal bau rumah maggot, tidak kaget lagi.',
  },
]

export interface TutupBotol {
  id: string
  peta: PetaId
  x: number
  y: number
  warna: string
}

/** Dua belas tutup botol tersebar di lima peta, dekat titik yang sudah
 * terbukti bisa dijangkau pemain. Dikumpulkan untuk bank sampah;
 * murni koleksi kenangan, tanpa koin. */
export const TUTUP_BOTOL: TutupBotol[] = [
  { id: 'tb-gerbang-1', peta: 'gerbang', x: 520, y: 300, warna: '#3b7ea1' },
  { id: 'tb-gerbang-2', peta: 'gerbang', x: 260, y: 160, warna: '#c98a2e' },
  { id: 'tb-gerbang-3', peta: 'gerbang', x: 560, y: 160, warna: '#a13b3b' },
  { id: 'tb-kantin-1', peta: 'kantin', x: 490, y: 350, warna: '#4d8a4f' },
  { id: 'tb-kantin-2', peta: 'kantin', x: 190, y: 360, warna: '#3b7ea1' },
  { id: 'tb-kebun-1', peta: 'kebun', x: 400, y: 330, warna: '#c98a2e' },
  { id: 'tb-kebun-2', peta: 'kebun', x: 580, y: 390, warna: '#4d8a4f' },
  { id: 'tb-maggot-1', peta: 'maggot', x: 340, y: 430, warna: '#a13b3b' },
  { id: 'tb-maggot-2', peta: 'maggot', x: 480, y: 390, warna: '#3b7ea1' },
  { id: 'tb-taman-1', peta: 'taman', x: 220, y: 420, warna: '#4d8a4f' },
  { id: 'tb-taman-2', peta: 'taman', x: 520, y: 420, warna: '#c98a2e' },
  { id: 'tb-taman-3', peta: 'taman', x: 360, y: 300, warna: '#a13b3b' },
]

export const ID_KUCING_DIKENAL = new Set(KUCING_SEKOLAH.map((k) => k.id))
export const ID_TUTUP_BOTOL_DIKENAL = new Set(TUTUP_BOTOL.map((t) => t.id))

/** Normalisasi field simpanan: hanya id dikenal, tanpa duplikat. */
export function normalisasiDaftarKecil(value: unknown): DaftarKecilSave {
  if (typeof value !== 'object' || value === null) return { kucing: [], tutupBotol: [] }
  const v = value as Partial<DaftarKecilSave>
  const saring = (daftar: unknown, dikenal: Set<string>) =>
    Array.isArray(daftar)
      ? [...new Set(daftar.filter((id): id is string => typeof id === 'string' && dikenal.has(id)))]
      : []
  return {
    kucing: saring(v.kucing, ID_KUCING_DIKENAL),
    tutupBotol: saring(v.tutupBotol, ID_TUTUP_BOTOL_DIKENAL),
  }
}

/** Benda kecil berpindah tangan: satu kaleng biskuit hijau bergambar
 * teratai, berpindah antarwarga seiring bab selesai. Dicatat di Daftar
 * Kecilku sebagai kenangan; pemain tidak wajib mengantar apa pun,
 * jadi tidak ada quest log yang membingungkan. */
export const BENDA_BERPINDAH: { bab: number; teks: string }[] = [
  { bab: 1, teks: 'Kaleng biskuit hijau di kantin mulai dipakai menampung tutup botol.' },
  { bab: 2, teks: 'Kang Kantin menitipkan kaleng itu ke bank sampah untuk ditimbang isinya.' },
  { bab: 3, teks: 'Kaleng kosongnya pindah ke kebun, jadi pot semai bibit cabai.' },
  { bab: 4, teks: 'Bibitnya tumbuh. Kalengnya kembali ke kantin, sekarang ada daun kecil di dalamnya.' },
  { bab: 5, teks: 'Anak-anak mulai menaruh tutup botol sendiri. Kalengnya tidak pernah kosong lama.' },
  { bab: 6, teks: 'Di Hari Penilaian, kaleng teratai itu duduk di meja kantin seperti warga sekolah juga.' },
]

/** Sebab tersembunyi NPC: yang tampak mengganggu ternyata punya alasan.
 * Ditampilkan sebagai baris "sebab" di dialog sesudah bab terkait
 * selesai, supaya pemain melihat warga sekolah lebih utuh. Kunci:
 * potongan nama NPC; bab = bab cerita baru yang harus selesai dulu. */
export const SEBAB_NPC: { cocok: RegExp; bab: number; teks: string }[] = [
  {
    cocok: /Kang Kantin|Kantin/i,
    bab: 2,
    teks: 'Diam-diam Kang Kantin memilah sisa kantin tiap sore, supaya bank sampah tidak kewalahan.',
  },
  {
    cocok: /Dimas/i,
    bab: 1,
    teks: 'Dimas yang suka meledek itu ternyata yang pertama datang saat gerbang tergenang.',
  },
  {
    cocok: /Pak Kebun|Kebun/i,
    bab: 4,
    teks: 'Pak Kebun menyiram sebelum bel masuk, karena tanaman tidak bisa menunggu jam pelajaran.',
  },
  {
    cocok: /Sinta/i,
    bab: 5,
    teks: 'Sinta mencatat tetes keran bocor di buku kecilnya, bukan untuk mengadu, untuk mengingat.',
  },
  {
    cocok: /Naya/i,
    bab: 6,
    teks: 'Kak Naya mematikan lampu kelas kosong diam-diam, tidak pernah mengumumkan jasanya.',
  },
]

export function sebabNpc(nama: string, babSelesai: number): string | null {
  const cocok = SEBAB_NPC.find((s) => s.cocok.test(nama) && babSelesai >= s.bab)
  return cocok?.teks ?? null
}
