// Teka-Teki Bak: puzzle logika memilah sampah ke 5 bak asli SMAN 55.
// Pemain menempatkan tiap barang ke satu bak berdasarkan petunjuk.
// Tiap level punya tepat satu susunan yang cocok dengan semua petunjuk
// (diperiksa dengan brute force saat QA). Hadiah Koin Hijau diberikan
// sekali per level lewat aksi SELESAI_TEKA_TEKI; main lagi tetap boleh,
// hadiahnya yang tidak berulang.
import type { TongSampah } from '../types'

export interface BarangTekaTeki {
  /** Slug ikon di public/game/sampah/. */
  ikon: string
  nama: string
  bak: TongSampah
}

export interface LevelTekaTeki {
  id: string
  judul: string
  tingkat: string
  cerita: string
  barang: BarangTekaTeki[]
  petunjuk: string[]
  hadiahKoin: number
}

export const TEKA_TEKI: LevelTekaTeki[] = [
  {
    id: 'teka-1',
    judul: 'Empat barang di meja kantin',
    tingkat: 'Pemanasan',
    cerita:
      'Jam istirahat selesai. Di meja kantin tertinggal empat barang, dan Kang Kantin minta semuanya masuk bak yang benar sebelum bel berbunyi.',
    barang: [
      { ikon: 'kulit-pisang', nama: 'Kulit pisang', bak: 'organik' },
      { ikon: 'botol-plastik', nama: 'Botol plastik', bak: 'anorganik' },
      { ikon: 'koran', nama: 'Koran bekas', bak: 'kertas' },
      { ikon: 'masker', nama: 'Masker bekas', bak: 'residu' },
    ],
    petunjuk: [
      'Magi mau makan salah satu barang ini.',
      'Botol plastik masih bisa dipakai ulang kalau bersih.',
      'Koran bekas jangan sampai basah, nanti tidak laku di bank sampah.',
      'Masker bekas tidak bisa didaur ulang dan tidak bisa jadi kompos.',
    ],
    hadiahKoin: 20,
  },
  {
    id: 'teka-2',
    judul: 'Kotak misterius di gudang',
    tingkat: 'Mulai mikir',
    cerita:
      'Pak Kebun menemukan kotak lama di gudang. Isinya campur aduk. Satu barang di dalamnya berbahaya kalau sampai tercampur sampah biasa.',
    barang: [
      { ikon: 'sisa-nasi', nama: 'Sisa nasi', bak: 'organik' },
      { ikon: 'kaleng-minuman', nama: 'Kaleng minuman', bak: 'anorganik' },
      { ikon: 'kardus', nama: 'Kardus', bak: 'kertas' },
      { ikon: 'styrofoam', nama: 'Styrofoam', bak: 'residu' },
      { ikon: 'baterai', nama: 'Baterai bekas', bak: 'b3' },
    ],
    petunjuk: [
      'Sisa nasi semalam sudah mulai bau. Magi masih mau menerimanya.',
      'Kaleng minuman bisa dijual ke bank sampah, sama seperti botol plastik.',
      'Kardus yang kering laku ditimbang. Yang basah tidak.',
      'Styrofoam ringan sekali, tapi tidak ada yang mau mendaur ulangnya di sini.',
      'Baterai bekas mengandung bahan berbahaya. Baknya yang paling merah.',
    ],
    hadiahKoin: 30,
  },
  {
    id: 'teka-3',
    judul: 'Tas Pak Plastik tumpah',
    tingkat: 'Yang paling susah',
    cerita:
      'Tas Pak Plastik tumpah di gerbang. Enam barang berserakan, dan kali ini ada bak yang isinya dua barang. Pak Plastik pura-pura tidak melihat.',
    barang: [
      { ikon: 'daun-kering', nama: 'Daun kering', bak: 'organik' },
      { ikon: 'kulit-jeruk', nama: 'Kulit jeruk', bak: 'organik' },
      { ikon: 'gelas-boba', nama: 'Gelas boba', bak: 'anorganik' },
      { ikon: 'kertas-remuk', nama: 'Kertas remuk', bak: 'kertas' },
      { ikon: 'tisu', nama: 'Tisu bekas', bak: 'residu' },
      { ikon: 'lampu-neon', nama: 'Lampu neon rusak', bak: 'b3' },
    ],
    petunjuk: [
      'Dua barang berasal dari pohon. Keduanya masuk bak yang sama.',
      'Gelas boba sudah dicuci. Bank sampah mau menerimanya.',
      'Kertas remuk masih kering, jadi masih bisa didaur ulang.',
      'Tisu bekas sudah kotor. Kertas yang kotor tidak masuk bak Kertas.',
      'Lampu neon rusak tidak boleh dibuang sembarangan, isinya berbahaya.',
    ],
    hadiahKoin: 40,
  },
]

export const HADIAH_TEKA_TEKI: Record<string, number> = Object.fromEntries(
  TEKA_TEKI.map((level) => [level.id, level.hadiahKoin]),
)
