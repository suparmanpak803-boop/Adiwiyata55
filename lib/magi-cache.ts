// Cache pertanyaan umum Tanya Magi (Galeri Edukasi Hemat, 28 Des 2026).
//
// Isinya jawaban singkat terkurasi untuk pertanyaan lingkungan umum
// yang paling sering ditanya. Pertanyaan yang cocok dijawab dari
// sini TANPA memanggil relay AI: hemat kuota, hemat token, dan tidak
// ada teks pertanyaan siswa yang dikirim ke relay untuk pertanyaan
// umum. Cache ini statis dan tidak menyimpan pertanyaan siapa pun —
// sengaja bukan cache dinamis dari jawaban AI, supaya teks bebas
// siswa tidak pernah tersimpan atau dipakai ulang.
//
// Pencocokan konservatif: semua kata kunci satu entri harus ada.
// Bila ragu, tidak cocok dan pertanyaan diteruskan ke AI seperti
// biasa. Jawaban konsisten dengan daftar lima bak di
// lib/magi-tanya.ts (plastik = Anorganik).
export type EntriCacheMagi = {
  kunci: string
  // Semua frasa ini harus muncul di pertanyaan ternormalisasi.
  semua: string[]
  // Bila salah satu frasa ini muncul, entri tidak dipakai.
  kecuali?: string[]
  jawaban: string
}

export const CACHE_MAGI: EntriCacheMagi[] = [
  {
    kunci: 'plastik-bak',
    semua: ['plastik'],
    kecuali: ['laut', 'bakar', 'kenapa', 'mengapa', 'bahaya', 'berapa lama', 'terurai'],
    jawaban: 'Bak Anorganik. Botol dan bungkus plastik masuk bak Anorganik di sekolah kita, bukan bak lain.',
  },
  {
    kunci: 'baterai-bak',
    semua: ['baterai'],
    kecuali: ['kembung', 'meledak', 'bocor'],
    jawaban: 'Bak B3. Baterai bekas mengandung bahan berbahaya, jadi kumpulkan terpisah di bak B3, jangan dicampur sampah biasa.',
  },
  {
    kunci: 'baterai-kembung',
    semua: ['baterai', 'kembung'],
    jawaban: 'Jangan ditusuk, ditekan, atau dicas. Jauhkan dari bahan mudah terbakar, lapor guru atau orang tua, lalu serahkan sebagai limbah B3.',
  },
  {
    kunci: 'lampu-bak',
    semua: ['lampu'],
    kecuali: ['hemat listrik', 'matikan', 'led lebih'],
    jawaban: 'Bak B3. Lampu neon dan lampu bekas mengandung bahan berbahaya; bungkus agar tidak pecah lalu serahkan ke bak B3 atau petugas.',
  },
  {
    kunci: 'obat-kedaluwarsa',
    semua: ['obat'],
    jawaban: 'Jangan dibuang ke toilet atau selokan. Simpan terpisah, lalu kembalikan ke apotek atau fasilitas kesehatan yang menerima obat kedaluwarsa.',
  },
  {
    kunci: 'oli-bekas',
    semua: ['oli'],
    jawaban: 'Jangan dituang ke selokan atau tanah. Tampung di wadah tertutup berlabel, lalu serahkan ke bengkel yang menerima oli bekas.',
  },
  {
    kunci: 'sisa-makanan-bak',
    semua: ['sisa makanan'],
    jawaban: 'Bak Organik. Sisa makanan, kulit buah, dan daun kering masuk bak Organik dan bisa jadi kompos.',
  },
  {
    kunci: 'kulit-buah-bak',
    semua: ['kulit pisang'],
    jawaban: 'Bak Organik. Kulit pisang dan kulit buah lain masuk bak Organik dan bisa jadi kompos.',
  },
  {
    kunci: 'daun-kering-bak',
    semua: ['daun kering'],
    jawaban: 'Bak Organik. Daun kering masuk bak Organik dan bagus dicampur ke kompos.',
  },
  {
    kunci: 'masker-bak',
    semua: ['masker'],
    jawaban: 'Bak Residu. Masker bekas dan tisu kotor masuk bak Residu karena tidak bisa didaur ulang.',
  },
  {
    kunci: 'kardus-bak',
    semua: ['kardus'],
    kecuali: ['basah', 'minyak', 'kotor'],
    jawaban: 'Bak Kertas. Kardus dan kertas kering masuk bak Kertas; yang basah atau berminyak masuk bak Residu.',
  },
  {
    kunci: 'kompos-cara',
    semua: ['kompos'],
    kecuali: ['maggot'],
    jawaban: 'Kompos dibuat dari sampah organik seperti sisa makanan dan daun kering yang dibiarkan terurai menjadi pupuk alami. Jaga campurannya tidak terlalu basah.',
  },
  {
    kunci: 'maggot-apa',
    semua: ['maggot'],
    jawaban: 'Maggot adalah larva lalat tentara hitam yang membantu mengurai sisa makanan menjadi kompos dan pakan ternak.',
  },
  {
    kunci: 'bank-sampah-apa',
    semua: ['bank sampah'],
    jawaban: 'Bank Sampah adalah tempat menabung sampah terpilah yang masih bernilai, seperti botol plastik dan kertas, supaya didaur ulang dan tidak berakhir di TPA.',
  },
  {
    kunci: 'tumbler-kenapa',
    semua: ['tumbler'],
    kecuali: ['beli', 'harga', 'merek'],
    jawaban: 'Membawa tumbler mengurangi botol plastik sekali pakai. Isi ulang di sekolah, cuci sesudah dipakai, dan biasakan setiap hari.',
  },
  {
    kunci: 'hemat-air',
    semua: ['hemat air'],
    jawaban: 'Matikan keran saat wudhu dan menggosok gigi, jangan biarkan keran toilet mengucur, dan laporkan keran bocor ke petugas.',
  },
  {
    kunci: 'hemat-listrik',
    semua: ['hemat listrik'],
    jawaban: 'Matikan lampu dan kipas saat ruangan kosong, dan manfaatkan cahaya matahari di siang hari.',
  },
  {
    kunci: 'perubahan-iklim',
    semua: ['perubahan iklim'],
    jawaban: 'Suhu bumi menghangat karena gas rumah kaca dari pembakaran bahan bakar fosil. Menanam pohon dan menghemat energi membantu menguranginya.',
  },
  {
    kunci: '3r-apa',
    semua: ['3r'],
    jawaban: '3R adalah Reduce (kurangi), Reuse (pakai ulang), Recycle (daur ulang), urut dari yang paling baik.',
  },
  {
    kunci: 'hp-rusak-bak',
    semua: ['hp rusak'],
    jawaban: 'HP rusak adalah sampah elektronik. Kumpulkan terpisah dan serahkan ke bak B3 atau titik pengumpulan e-waste, jangan dibongkar sendiri.',
  },
]

// Contoh pertanyaan umum untuk chip di UI Tanya Magi; semuanya
// terjawab dari cache di atas tanpa memanggil relay.
export const CONTOH_PERTANYAAN_MAGI = [
  'Plastik masuk bak apa?',
  'Baterai bekas dibuang ke mana?',
  'Cara membuat kompos bagaimana?',
  'Masker bekas masuk bak apa?',
  'Apa itu bank sampah?',
  'Cara hemat air di sekolah?',
] as const

function normalisasi(teks: string): string {
  return teks
    .toLocaleLowerCase('id')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Jawaban cache untuk pertanyaan umum, atau null bila tidak cocok. */
export function jawabanCacheMagi(pertanyaan: string): string | null {
  const teks = ` ${normalisasi(pertanyaan)} `
  if (teks.trim().length < 3) return null
  for (const entri of CACHE_MAGI) {
    if (!entri.semua.every((frasa) => teks.includes(frasa))) continue
    if (entri.kecuali?.some((frasa) => teks.includes(frasa))) continue
    return entri.jawaban
  }
  return null
}
