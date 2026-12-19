// Ambang gagal tugas mini Bab 1-6, dikalibrasi audit 20 Des 2026.
// Gagal hanya tugas mini: tidak menyentuh keputusan cerita, dispatch,
// hadiah, aspek, simpanan, lingkaran peta, ekonomi, atau arkade.

export interface MetrikGagalBab {
  salahUnik?: number
  hariSakit?: number
  layu?: number
  dugaanSalahUnik?: number
  masihNyalaSeharusnyaMati?: number
  perangkatDipakaiMati?: number
}

export function nilaiGagalBab(bab: 1 | 2 | 3 | 4 | 5 | 6, m: MetrikGagalBab): { gagal: boolean; alasan: string } {
  switch (bab) {
    case 1:
      return (m.salahUnik ?? 0) >= 4
        ? { gagal: true, alasan: 'Empat pasangan sampah dan bak yang berbeda salah. Coba lagi, perhatikan jenis tiap sumbatan.' }
        : { gagal: false, alasan: '' }
    case 2:
      return (m.salahUnik ?? 0) >= 6
        ? { gagal: true, alasan: 'Enam pasangan item dan bak yang berbeda salah. Waktu habis tidak menggagalkan, ketepatan yang menentukan.' }
        : { gagal: false, alasan: '' }
    case 3:
      return (m.hariSakit ?? 0) >= 2
        ? { gagal: true, alasan: 'Magi sakit dua hari. Hindari menu tercemar, sekutu bisa menahan satu kali.' }
        : { gagal: false, alasan: '' }
    case 4:
      return (m.layu ?? 0) >= 3
        ? { gagal: true, alasan: 'Tiga bibit atau lebih layu. Cocokkan teduh/panas, kasgot, mulsa, dan siram.' }
        : { gagal: false, alasan: '' }
    case 5:
      return (m.dugaanSalahUnik ?? 0) >= 2
        ? { gagal: true, alasan: 'Dua dugaan sumber bocor yang berbeda salah. Cek titik dan meteran dulu.' }
        : { gagal: false, alasan: '' }
    case 6:
      return (m.masihNyalaSeharusnyaMati ?? 0) >= 5 || (m.perangkatDipakaiMati ?? 0) >= 2
        ? { gagal: true, alasan: 'Terlalu banyak perangkat boros masih menyala, atau perangkat yang masih dipakai dibiarkan mati.' }
        : { gagal: false, alasan: '' }
  }
}
