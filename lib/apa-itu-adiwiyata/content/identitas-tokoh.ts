// Tabel identitas tokoh bernama: satu sumber kebenaran warna baju,
// rambut/hijab, dan kulit untuk peta Jelajah (canvas), adegan misi-baru
// (SVG), dan Rumah. Acuan warnanya adegan Bab 1-6/Hari Penilaian yang
// sudah tayang; peta dan Rumah menyusul tabel ini supaya tokoh yang
// sama tidak berganti rupa antarlayar (audit visual 18 Des 2026, P2).
//
// Pengecualian yang disengaja: Pak Plastik di peta tetap botol putih
// berlabel biru dan di adegan manusia memegang botol — wujudnya masih
// menunggu keputusan pengguna, jadi entri di bawah hanya untuk adegan.
// NPC peta tanpa entri di sini (Pak Jaka, Kak Yoga, dan kawan-kawan)
// tetap memakai variasi benih nama di jelajah.tsx.

export interface IdentitasTokoh {
  /** Warna baju/gaun utama. */
  baju: string
  /** Warna rambut (untuk tokoh berhijab: rambut di bawah hijab). */
  rambut: string
  /** Warna kulit. */
  kulit: string
  /** Warna hijab bila tokoh berhijab di semua layar. */
  hijab?: string
}

export const IDENTITAS_TOKOH: Record<string, IdentitasTokoh> = {
  Ibu: { baju: '#c96f3b', rambut: '#4a3226', kulit: '#f2c79b' },
  Dimas: { baju: '#f2b705', rambut: '#26301f', kulit: '#f2c79b' },
  // Sinta berhijab biru muda di semua layar, termasuk peta.
  Sinta: { baju: '#2e7fa8', rambut: '#26301f', kulit: '#f2c79b', hijab: '#7ec8e8' },
  'Pak Kebun': { baju: '#4d8a4f', rambut: '#6b6b6b', kulit: '#f2c79b' },
  'Bu Sari': { baju: '#e76f51', rambut: '#26301f', kulit: '#f2c79b' },
  'Kak Naya': { baju: '#2e7fa8', rambut: '#26301f', kulit: '#f2c79b' },
  'Mbak Rani': { baju: '#2e7fa8', rambut: '#26301f', kulit: '#f2c79b', hijab: '#f6bd60' },
  // Kak Bimo tampil di dua peta; satu warna untuk keduanya (hijau bank
  // sampah, membedakannya dari tokoh berbaju biru lain).
  'Kak Bimo': { baju: '#43a047', rambut: '#26301f', kulit: '#f2c79b' },
  // Raka (Bab 1) dan Kak Raka (peta Taman) tokoh yang sama: baju merah
  // dan topi navy miring di kedua layar; nama tampilnya tetap mengikuti
  // konteks (di peta ia kakak penjaga misi, di Bab 1 teman sebaya).
  Raka: { baju: '#a13b3b', rambut: '#26301f', kulit: '#f2c79b' },
  'Kak Raka': { baju: '#a13b3b', rambut: '#26301f', kulit: '#f2c79b' },
  'Kang Kantin': { baju: '#e76f51', rambut: '#26301f', kulit: '#f2c79b' },
  Penilai: { baju: '#335141', rambut: '#3a3a3a', kulit: '#f2c79b' },
  // Hanya adegan; di peta tetap botol (keputusan pengguna masih terbuka).
  'Pak Plastik': { baju: '#5a7186', rambut: '#3a3a3a', kulit: '#d9a06b' },
}

/** Identitas tokoh bernama, atau undefined untuk NPC tanpa entri. */
export function identitasTokoh(nama: string): IdentitasTokoh | undefined {
  return IDENTITAS_TOKOH[nama]
}

/** Warna Magi bersama untuk peta dan adegan (audit visual S4). */
export const WARNA_MAGI = {
  // Sama dengan Magi web (components/adiwiyata/magi-face.tsx):
  // badan krem, daun mint, mata ungu gelap, pipi pink.
  badan: '#fff1d9',
  terang: '#fffdf7',
  lemas: '#f6ddb6',
  sakit: '#efcb9f',
  daun: '#5fc98c',
  daunLemas: '#7dd9a3',
  daunSakit: '#a8c8a0',
  segmen: 'rgba(239,203,159,0.55)',
} as const

/** Token navy bersama UI game: pil nama, HUD, topbar adegan, banner.
 * Nilai yang sama ditulis sebagai --mb-navy / --aia-navy di CSS. */
export const NAVY_GAME = '#16324f'
export const NAVY_PIL = 'rgba(22,50,79,0.88)'
