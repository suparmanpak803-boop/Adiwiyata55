// Inti simpanan dan logika cerita baru rombak misi "Apa itu Adiwiyata"
// (Fase 2 Bab 1; Fase 3 Bab 2-6, misi tambahan, Hari Penilaian, ending,
// dan ulang dari bab). Modul ini MURNI: tidak menyentuh UI, jaringan, atau
// simpanan lokal. Keadaan cerita baru disimpan sebagai field aditif
// opsional `ceritaBaru` di CampaignSave (versi simpanan tetap 1), jadi
// simpanan lama tanpa field ini tetap sah dan field misi lama tidak
// dihapus.
//
// Saklar misi baru bawaan AKTIF sejak rilis Fase 4 (14 Desember 2026).
// Jalan kembali (rollback) ke misi lama: parameter ?misi-baru=0 di URL
// mematikan misi baru untuk kunjungan itu, dan env
// NEXT_PUBLIC_MISI_BARU=0 mematikan untuk semua pemain; parameter
// ?misi-baru=1 tetap mengaktifkan (parameter eksplisit mengalahkan env,
// supaya perbaikan bisa diuji selagi rollback env masih terpasang).
// Saat mati, tidak ada pintu masuk misi baru yang tampil (titik peta,
// menu layar baru, ensiklopedia enam aspek) dan misi lama tetap bisa
// dimainkan seperti biasa. Validator server tetap menerima field
// ceritaBaru apa pun keadaan saklarnya, supaya rollback tidak menolak
// simpanan yang sudah berisi cerita baru dan progresnya tidak hilang.

/** Bawaan saklar misi baru: aktif sejak rilis Fase 4. */
export const MISI_BARU_AKTIF_BAWAAN = true

/**
 * Apakah misi baru aktif? Urutan keputusan:
 * 1. Parameter `misi-baru` di `search` (mis. location.search) yang
 *    bernilai persis '1' mengaktifkan, persis '0' mematikan
 *    (rollback per kunjungan). Nilai lain (misi-baru=10, parameter
 *    bernama mirip) diabaikan.
 * 2. Env NEXT_PUBLIC_MISI_BARU persis '1' mengaktifkan, persis '0'
 *    mematikan untuk semua pemain (rollback global).
 * 3. Selain itu bawaan aktif (MISI_BARU_AKTIF_BAWAAN).
 */
export function misiBaruAktif(search?: string): boolean {
  if (typeof search === 'string' && search.length > 0) {
    // Terima bentuk '?a=1&misi-baru=1', 'a=1&misi-baru=1', maupun URL utuh.
    const sesudahTanya = search.includes('?') ? search.slice(search.indexOf('?') + 1) : search
    const kueri = sesudahTanya.split('#')[0] ?? ''
    try {
      const parameter = new URLSearchParams(kueri).get('misi-baru')
      if (parameter === '1') return true
      if (parameter === '0') return false
    } catch {
      // Kueri rusak: lanjut ke env/bawaan di bawah.
    }
  }
  if (process.env.NEXT_PUBLIC_MISI_BARU === '1') return true
  if (process.env.NEXT_PUBLIC_MISI_BARU === '0') return false
  return MISI_BARU_AKTIF_BAWAAN
}

/** Enam aspek perilaku ramah lingkungan, satu per bab utama. */
export type AspekId = 'bersih' | 'sampah' | 'hijau' | 'air' | 'energi' | 'inovasi'

const ASPEK_IDS: AspekId[] = ['bersih', 'sampah', 'hijau', 'air', 'energi', 'inovasi']

/**
 * Cuplikan keadaan cerita di awal satu bab, untuk ulang dari bab itu.
 * HANYA keadaan cerita: tanpa koin, uang, inventaris, preset, lencana,
 * galeri, atau registri hadiah. Cuplikan yang ikut menyalin ekonomi
 * membuka farming hadiah dari UI sendiri (risiko Fase 0).
 */
export interface CuplikanCerita {
  aspek: Record<AspekId, number>
  sekutu: string[]
  hatiPlastik: number
  jalanPintas: number
  aksiWarga: number
  pin: string[]
  pilihan: Record<string, string>
  /** Misi tambahan yang sudah selesai saat cuplikan diambil (Fase 3).
   * Dipakai saat cuplikan dipulihkan: misi tambahan yang selesai
   * SESUDAH cuplikan diambil efeknya (+8 aspek / aksiWarga) diterapkan
   * lagi di atas cuplikan, karena registri misiTambahanSelesai tidak
   * ikut mundur dan misinya tidak bisa diulang untuk hadiah lagi.
   * Cuplikan lama (Fase 2) tanpa field ini berarti belum ada misi
   * tambahan yang selesai saat itu. */
  misiTambahanSelesai?: string[]
}

/** Keadaan cerita baru yang tersimpan di akun (field aditif opsional). */
export interface CeritaBaruSave {
  /** True sesudah pemain benar-benar memulai cerita baru. Membedakan
   * belum mulai dari sudah mulai supaya nilai awal tidak diinisialisasi
   * ulang. */
  mulai: boolean
  /** Bab berikutnya yang belum selesai (1-6, 7 = sesudah Bab 6). */
  babBerikut: number
  aspek: Record<AspekId, number>
  /** Nama sekutu yang sudah diajak (maks 6, satu per bab utama). */
  sekutu: string[]
  /** Kepercayaan Pak Plastik, 0-6. */
  hatiPlastik: number
  /** Jumlah solusi pajangan yang dipakai, 0-6. */
  jalanPintas: number
  /** Misi ke luar sekolah yang selesai, 0-3. */
  aksiWarga: number
  /** Pin kenangan di tas pemain. */
  pin: string[]
  /** Pilihan cerita: kunci mis. 'bab1-keputusan' -> id opsi. */
  pilihan: Record<string, string>
  /** Bab utama yang sudah selesai (nomor bab 1-6). */
  babSelesai: number[]
  /** Skor mini-game terbaik per bab: kunci mis. 'bab1' -> 0-20. */
  miniTerbaik: Record<string, number>
  /** Bab yang hadiah Koin Hijaunya sudah diberikan (sekali per bab). */
  hadiahBab: number[]
  /** Cuplikan awal bab untuk ulang: kunci nomor bab sebagai string. */
  cuplikan: Record<string, CuplikanCerita>
  /** Id misi tambahan baru yang sudah selesai (Fase 3, aditif).
   * Sekaligus registri hadiahnya: hadiah misi tambahan hanya sekali
   * per misi, dan field ini tidak ikut mundur saat ulang dari bab.
   * Simpanan lama tanpa field ini dinormalisasi menjadi []. */
  misiTambahanSelesai: string[]
  /** Id ending yang sudah pernah didapat (galeri ending, Fase 3,
   * aditif). Bertahan melewati ulang dari bab dan Mulai dari Awal. */
  endingDidapat: string[]
  /** Id ending terakhir dari Hari Penilaian, bila sudah pernah. */
  endingTerakhir?: string
  /** Id ending yang hadiah Koin Hijaunya sudah diberikan (sekali per
   * ending, Fase 3, aditif). Tidak ikut mundur saat ulang dari bab. */
  hadiahEnding: string[]
  /** Lencana cerita baru yang sudah didapat, mis. 'ending-<id>'
   * (Fase 3, aditif). Tidak ikut mundur saat ulang dari bab. */
  lencanaCerita: string[]
}

/** Empat pilihan Bab 1 "Gerbang Tergenang" + skor mini-gamenya. */
export interface PilihanBab1 {
  botol: 'simpan' | 'tinggal'
  ajak: 'dimas' | 'sendiri'
  keputusan: 'beresin' | 'pintas' | 'nanti'
  plastik: 'dengar' | 'ceramah' | 'tawa'
  skorMini: number
}

/** Hadiah Koin Hijau sekali per bab cerita baru (usulan kerja Fase 2). */
export const HADIAH_KOIN_BAB_BARU = 60

/** Koin Daun godaan bila Bab 1 dikerjakan sendiri (penyelesaian pertama). */
export const HADIAH_DAUN_SENDIRI_BAB1 = 10

/** Koin Daun godaan bila bab dikerjakan sendiri (penyelesaian pertama
 * bab itu; sama untuk Bab 1-6). */
export const HADIAH_DAUN_SENDIRI_BAB_BARU = 10

/**
 * USULAN SEMENTARA Fase 3 (belum diputuskan pengguna): hadiah Koin
 * Hijau sekali per misi tambahan baru. Setengah hadiah bab utama,
 * masuk plafon koin server lewat registri misiTambahanSelesai.
 */
export const HADIAH_KOIN_MISI_TAMBAHAN_BARU = 30

/**
 * USULAN SEMENTARA Fase 3 (belum diputuskan pengguna): hadiah Koin
 * Hijau sekali per ending yang didapat (enam kali seumur akun),
 * masuk plafon koin server lewat registri hadiahEnding.
 */
export const HADIAH_KOIN_ENDING_BARU = 100

/** Pilihan umum Bab 2-6 + skor mini-game bab itu (kontrak Fase 3).
 * Bentuknya sama untuk tiap bab: ajak sekutu bab itu atau sendiri,
 * keputusan kunci, tanggapan ke Pak Plastik, dan skor mini 0-20. */
export interface PilihanBabUmum {
  ajak: 'sekutu' | 'sendiri'
  keputusan: 'beresin' | 'pintas' | 'nanti'
  plastik: 'dengar' | 'ceramah' | 'tawa'
  skorMini: number
}

/** Nama sekutu yang bisa diajak di tiap bab utama. Bab 1 Dimas
 * (disimpan sebagai 'dimas' oleh terapkanBab1); Bab 2-6 nama tampil
 * ini yang disimpan apa adanya ke daftar sekutu. */
export const SEKUTU_BAB: Record<number, string> = {
  1: 'Dimas',
  2: 'Kang Kantin',
  3: 'Mbak Rani',
  4: 'Pak Kebun',
  5: 'Sinta',
  6: 'Kak Naya',
}

/** Aspek yang disentuh tiap bab utama (satu aspek per bab). */
export const ASPEK_BAB: Record<number, AspekId> = {
  1: 'bersih',
  2: 'sampah',
  3: 'inovasi',
  4: 'hijau',
  5: 'air',
  6: 'energi',
}

/** Id delapan misi tambahan baru (kontrak Fase 3). */
export type MisiTambahanBaruId =
  | 'pensi'
  | 'bank-sampah'
  | 'gang'
  | 'warung'
  | 'dapur'
  | 'hoaks'
  | 'barang-berbahaya'
  | 'perjalanan-botol'

/**
 * Delapan misi tambahan baru: masing-masing +8 pada satu aspek,
 * sekali saja. Tiga misi ke luar sekolah (gang, warung, dapur)
 * menambah aksiWarga (maks 3). Judul dan aspek mengikuti desain
 * Fase 1; hijau dan energi sengaja tidak dapat bonus misi tambahan.
 */
export const MISI_TAMBAHAN_BARU: {
  id: MisiTambahanBaruId
  judul: string
  aspek: AspekId
  aksiWarga: boolean
}[] = [
  { id: 'pensi', judul: 'Pensi Tanpa Gunung Sampah', aspek: 'inovasi', aksiWarga: false },
  { id: 'bank-sampah', judul: 'Bank Sampah Buka', aspek: 'sampah', aksiWarga: false },
  { id: 'gang', judul: 'Gang Sebelah', aspek: 'bersih', aksiWarga: true },
  { id: 'warung', judul: 'Warung Bu Sari', aspek: 'sampah', aksiWarga: true },
  { id: 'dapur', judul: 'Dapur Ibu', aspek: 'air', aksiWarga: true },
  { id: 'hoaks', judul: 'Hoaks di Grup Kelas', aspek: 'inovasi', aksiWarga: false },
  { id: 'barang-berbahaya', judul: 'Barang Berbahaya', aspek: 'bersih', aksiWarga: false },
  { id: 'perjalanan-botol', judul: 'Perjalanan Botol', aspek: 'sampah', aksiWarga: false },
]

/** Id enam ending Hari Penilaian. */
export type EndingBaruId =
  | 'juara-di-atas-kertas'
  | 'nanti-juga-ada-yang-beresin'
  | 'sendirian-di-tengah-lapangan'
  | 'budaya-bukan-pajangan'
  | 'dari-gerbang-ke-gang'
  | 'langkah-pertama'

/**
 * Enam ending, urutan daftar ini sama dengan urutan pemeriksaan
 * syaratnya di tentukanEnding (yang pertama cocok yang dipakai).
 * Petunjuk untuk kartu siluet galeri: memberi arah tanpa membocorkan
 * angka syarat, dan tanpa mempermalukan pemain.
 */
export const ENDING_BARU: { id: EndingBaruId; judul: string; petunjuk: string }[] = [
  {
    id: 'juara-di-atas-kertas',
    judul: 'Juara di Atas Kertas',
    petunjuk: 'Piagam bisa didapat dengan memoles tampilan. Tapi apa yang terjadi sesudah penilai pulang?',
  },
  {
    id: 'nanti-juga-ada-yang-beresin',
    judul: 'Nanti Juga Ada yang Beresin',
    petunjuk: 'Kalau semua masalah ditunda, siapa yang sebenarnya membereskannya?',
  },
  {
    id: 'sendirian-di-tengah-lapangan',
    judul: 'Sendirian di Tengah Lapangan',
    petunjuk: 'Sekolah yang hijau butuh lebih dari satu pasang tangan. Siapa yang belum kamu ajak?',
  },
  {
    id: 'budaya-bukan-pajangan',
    judul: 'Budaya, Bukan Pajangan',
    // D8 audit Fase 4: petunjuk siluet berbentuk pertanyaan seperti
    // ending lain, bukan resep syarat dan bukan label "ending sejati".
    petunjuk: 'Apa jadinya kalau kebiasaan baik tetap jalan bahkan saat tidak ada penilai yang menonton?',
  },
  {
    id: 'dari-gerbang-ke-gang',
    judul: 'Dari Gerbang ke Gang',
    petunjuk: 'Kebiasaan baik bisa menular keluar gerbang sekolah. Ke mana saja ia bisa pergi?',
  },
  {
    id: 'langkah-pertama',
    judul: 'Langkah Pertama',
    petunjuk: 'Berani melakukannya lebih dulu, walau belum sempurna, bisa mengubah apa?',
  },
]

function aspekAwal(): Record<AspekId, number> {
  return { bersih: 40, sampah: 40, hijau: 40, air: 40, energi: 40, inovasi: 40 }
}

/** Keadaan cerita baru yang belum dimulai: semua aspek 40, sisanya kosong. */
export function freshCeritaBaru(): CeritaBaruSave {
  return {
    mulai: false,
    babBerikut: 1,
    aspek: aspekAwal(),
    sekutu: [],
    hatiPlastik: 0,
    jalanPintas: 0,
    aksiWarga: 0,
    pin: [],
    pilihan: {},
    babSelesai: [],
    miniTerbaik: {},
    hadiahBab: [],
    cuplikan: {},
    misiTambahanSelesai: [],
    endingDidapat: [],
    hadiahEnding: [],
    lencanaCerita: [],
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Angka dibulatkan lalu dijepit ke rentang; bukan angka -> bawaan. */
function jepitAngka(value: unknown, min: number, max: number, bawaan: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return bawaan
  return Math.max(min, Math.min(max, Math.round(value)))
}

/** Saring array string: buang yang bukan string / terlalu panjang,
 * buang dobel (urutan pertama dipertahankan), batasi jumlah. */
function saringStringArray(value: unknown, maksItem: number, maksPanjang: number): string[] {
  if (!Array.isArray(value)) return []
  const hasil: string[] = []
  for (const item of value) {
    if (typeof item !== 'string' || item.length === 0 || item.length > maksPanjang) continue
    if (hasil.includes(item)) continue
    hasil.push(item)
    if (hasil.length >= maksItem) break
  }
  return hasil
}

/** Saring array nomor bab: bilangan bulat dalam rentang, tanpa dobel, urut. */
function saringBabArray(value: unknown): number[] {
  if (!Array.isArray(value)) return []
  const hasil = new Set<number>()
  for (const item of value) {
    if (typeof item === 'number' && Number.isInteger(item) && item >= 1 && item <= 6) {
      hasil.add(item)
    }
  }
  return [...hasil].sort((a, b) => a - b)
}

function saringPilihan(value: unknown, maksEntri: number): Record<string, string> {
  if (!isRecord(value)) return {}
  const hasil: Record<string, string> = {}
  for (const [kunci, isi] of Object.entries(value)) {
    if (Object.keys(hasil).length >= maksEntri) break
    if (kunci.length === 0 || kunci.length > 100) continue
    if (typeof isi !== 'string' || isi.length > 100) continue
    hasil[kunci] = isi
  }
  return hasil
}

/** Aspek dari data mentah; undefined bila bukan objek sama sekali. Nilai
 * per aspek yang hilang/rusak jatuh ke nilai awal 40, sisanya dijepit
 * 0-100. */
function normalisasiAspek(value: unknown): Record<AspekId, number> | undefined {
  if (!isRecord(value)) return undefined
  const hasil = aspekAwal()
  for (const id of ASPEK_IDS) {
    hasil[id] = jepitAngka(value[id], 0, 100, 40)
  }
  return hasil
}

/** Cuplikan dari data mentah, dinormalisasi ramping; undefined bila
 * aspeknya tidak ada/rusak (cuplikan seperti itu tidak bisa dipakai
 * menghitung ulang bab). */
function normalisasiCuplikan(value: unknown): CuplikanCerita | undefined {
  if (!isRecord(value)) return undefined
  const aspek = normalisasiAspek(value.aspek)
  if (!aspek) return undefined
  return {
    aspek,
    sekutu: saringStringArray(value.sekutu, 6, 50),
    hatiPlastik: jepitAngka(value.hatiPlastik, 0, 6, 0),
    jalanPintas: jepitAngka(value.jalanPintas, 0, 6, 0),
    aksiWarga: jepitAngka(value.aksiWarga, 0, 3, 0),
    pin: saringStringArray(value.pin, 20, 50),
    pilihan: saringPilihan(value.pilihan, 50),
    misiTambahanSelesai: saringStringArray(value.misiTambahanSelesai, 8, 50),
  }
}

/**
 * Normalisasi field ceritaBaru dari simpanan mentah. Undefined bila
 * field tidak ada (simpanan lama / belum mulai) atau rusak berat
 * (bukan objek, aspek ada tapi bukan objek, atau objek kosong tanpa
 * penanda cerita apa pun). Data yang sebagian rusak diselamatkan
 * sebisa mungkin: aspek dijepit 0-100, hatiPlastik 0-6, jalanPintas
 * 0-6, aksiWarga 0-3, array disaring, cuplikan dinormalisasi ramping
 * dan hanya kunci bab 1-6 yang dipertahankan.
 */
export function normalisasiCeritaBaru(value: unknown): CeritaBaruSave | undefined {
  if (!isRecord(value)) return undefined
  if (value.aspek !== undefined && !isRecord(value.aspek)) return undefined
  if (value.aspek === undefined && value.mulai === undefined && value.babBerikut === undefined) {
    return undefined
  }
  const babSelesai = saringBabArray(value.babSelesai)
  const miniTerbaik: Record<string, number> = {}
  if (isRecord(value.miniTerbaik)) {
    for (const [kunci, isi] of Object.entries(value.miniTerbaik)) {
      if (Object.keys(miniTerbaik).length >= 20) break
      if (kunci.length === 0 || kunci.length > 50) continue
      if (typeof isi !== 'number' || !Number.isFinite(isi)) continue
      miniTerbaik[kunci] = jepitAngka(isi, 0, 20, 0)
    }
  }
  const cuplikan: Record<string, CuplikanCerita> = {}
  if (isRecord(value.cuplikan)) {
    for (let bab = 1; bab <= 6; bab++) {
      const isi = normalisasiCuplikan(value.cuplikan[String(bab)])
      if (isi) cuplikan[String(bab)] = isi
    }
  }
  const babBerikutBawaan = babSelesai.length > 0 ? Math.min(7, Math.max(...babSelesai) + 1) : 1
  // Field aditif Fase 3: simpanan lama tanpa field ini mendapat []
  // (dan endingTerakhir tidak ada); nilai rusak disaring, bukan
  // membuat seluruh ceritaBaru gugur.
  const endingTerakhir =
    typeof value.endingTerakhir === 'string' &&
    value.endingTerakhir.length > 0 &&
    value.endingTerakhir.length <= 80
      ? value.endingTerakhir
      : undefined
  return {
    mulai: value.mulai === true || babSelesai.length > 0,
    babBerikut: jepitAngka(value.babBerikut, 1, 7, babBerikutBawaan),
    aspek: normalisasiAspek(value.aspek) ?? aspekAwal(),
    sekutu: saringStringArray(value.sekutu, 6, 50),
    hatiPlastik: jepitAngka(value.hatiPlastik, 0, 6, 0),
    jalanPintas: jepitAngka(value.jalanPintas, 0, 6, 0),
    aksiWarga: jepitAngka(value.aksiWarga, 0, 3, 0),
    pin: saringStringArray(value.pin, 20, 50),
    pilihan: saringPilihan(value.pilihan, 100),
    babSelesai,
    miniTerbaik,
    hadiahBab: saringBabArray(value.hadiahBab),
    cuplikan,
    misiTambahanSelesai: saringStringArray(value.misiTambahanSelesai, 8, 50),
    endingDidapat: saringStringArray(value.endingDidapat, 20, 80),
    ...(endingTerakhir ? { endingTerakhir } : {}),
    hadiahEnding: saringStringArray(value.hadiahEnding, 20, 80),
    lencanaCerita: saringStringArray(value.lencanaCerita, 50, 80),
  }
}

/** Salinan ramping keadaan cerita saat ini, untuk cuplikan awal bab.
 * Hanya keadaan cerita; ekonomi dan registri hadiah tidak ikut. */
export function cuplikanDari(c: CeritaBaruSave): CuplikanCerita {
  return {
    aspek: { ...c.aspek },
    sekutu: [...c.sekutu],
    hatiPlastik: c.hatiPlastik,
    jalanPintas: c.jalanPintas,
    aksiWarga: c.aksiWarga,
    pin: [...c.pin],
    pilihan: { ...c.pilihan },
    misiTambahanSelesai: [...(c.misiTambahanSelesai ?? [])],
  }
}

function salinCuplikan(c: CuplikanCerita): CuplikanCerita {
  return {
    aspek: { ...c.aspek },
    sekutu: [...c.sekutu],
    hatiPlastik: c.hatiPlastik,
    jalanPintas: c.jalanPintas,
    aksiWarga: c.aksiWarga,
    pin: [...c.pin],
    pilihan: { ...c.pilihan },
    misiTambahanSelesai: [...(c.misiTambahanSelesai ?? [])],
  }
}

/** Registri di luar cuplikan yang tidak pernah ikut mundur saat ulang
 * dari bab: hadiah bab/misi/ending, galeri, lencana, skor mini
 * terbaik. Menyalinnya di satu tempat supaya tidak ada yang tertinggal
 * saat keadaan cerita dibangun ulang dari cuplikan. */
function registriDari(c: CeritaBaruSave): Pick<
  CeritaBaruSave,
  'miniTerbaik' | 'hadiahBab' | 'misiTambahanSelesai' | 'endingDidapat' | 'endingTerakhir' | 'hadiahEnding' | 'lencanaCerita'
> {
  return {
    miniTerbaik: { ...c.miniTerbaik },
    hadiahBab: [...c.hadiahBab],
    misiTambahanSelesai: [...(c.misiTambahanSelesai ?? [])],
    endingDidapat: [...(c.endingDidapat ?? [])],
    ...(c.endingTerakhir ? { endingTerakhir: c.endingTerakhir } : {}),
    hadiahEnding: [...(c.hadiahEnding ?? [])],
    lencanaCerita: [...(c.lencanaCerita ?? [])],
  }
}

/**
 * Keadaan cerita hasil memulihkan satu cuplikan awal bab. Misi
 * tambahan yang selesai sesudah cuplikan diambil efeknya diterapkan
 * lagi di atas cuplikan (+8 aspek, aksiWarga +1 untuk misi warga),
 * karena registri misiTambahanSelesai tidak ikut mundur: tanpa ini
 * ulang dari bab menghapus bonus misi yang tidak bisa diulang.
 * Semua angka dijepit ke rentang desain.
 */
function pulihkanCuplikan(
  c: CeritaBaruSave,
  cuplikan: CuplikanCerita,
): {
  aspek: Record<AspekId, number>
  sekutu: string[]
  hatiPlastik: number
  jalanPintas: number
  aksiWarga: number
  pin: string[]
  pilihan: Record<string, string>
} {
  const aspek = { ...cuplikan.aspek }
  let aksiWarga = cuplikan.aksiWarga
  const sudahDiCuplikan = new Set(cuplikan.misiTambahanSelesai ?? [])
  for (const id of c.misiTambahanSelesai ?? []) {
    if (sudahDiCuplikan.has(id)) continue
    const misi = MISI_TAMBAHAN_BARU.find((m) => m.id === id)
    if (!misi) continue
    aspek[misi.aspek] += 8
    if (misi.aksiWarga) aksiWarga += 1
  }
  for (const id of ASPEK_IDS) {
    aspek[id] = jepitAngka(aspek[id], 0, 100, 40)
  }
  return {
    aspek,
    sekutu: [...cuplikan.sekutu],
    hatiPlastik: jepitAngka(cuplikan.hatiPlastik, 0, 6, 0),
    jalanPintas: jepitAngka(cuplikan.jalanPintas, 0, 6, 0),
    aksiWarga: jepitAngka(aksiWarga, 0, 3, 0),
    pin: [...cuplikan.pin],
    pilihan: { ...cuplikan.pilihan },
  }
}

/**
 * Skor mini-game Bab 1 (aliran saluran), 0-20 masuk aspek bersih.
 * Belum selesai -> 0. Selesai -> dasar 10 (usulan Fase 1 supaya
 * Beresin + mini-game selesai selalu mencapai ambang aspek), ditambah
 * sampai 6 dari sumbatan yang benar dipilah dan sampai 4 dari
 * efisiensi putaran ubin, dikurangi 1 per salah pilah, dijepit 10-20.
 * Efisiensi penuh bila putaran tidak melebihi putaran optimal, lalu
 * menurun sebanding putaran ekstra.
 */
export function skorMiniBab1(input: {
  selesai: boolean
  sumbatanBenar: number
  totalSumbatan: number
  salahPilah: number
  putaran: number
  putaranOptimal: number
}): number {
  if (!input.selesai) return 0
  const angka = (v: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
  const totalSumbatan = Math.max(0, Math.floor(angka(input.totalSumbatan)))
  const sumbatanBenar = Math.max(0, Math.min(totalSumbatan, Math.floor(angka(input.sumbatanBenar))))
  const bonusSumbatan = totalSumbatan > 0 ? (sumbatanBenar / totalSumbatan) * 6 : 0
  const putaran = Math.max(0, Math.floor(angka(input.putaran)))
  const putaranOptimal = Math.max(0, Math.floor(angka(input.putaranOptimal)))
  let bonusEfisiensi = 0
  if (putaranOptimal > 0 && putaran > 0) {
    bonusEfisiensi = Math.min(4, (putaranOptimal / putaran) * 4)
  } else if (putaranOptimal > 0 && putaran === 0) {
    bonusEfisiensi = 4
  }
  const salahPilah = Math.max(0, Math.floor(angka(input.salahPilah)))
  const total = 10 + bonusSumbatan + bonusEfisiensi - salahPilah
  return Math.max(10, Math.min(20, Math.round(total)))
}

/**
 * Terapkan pilihan Bab 1 ke keadaan cerita. Murni: input tidak diubah.
 *
 * Efek dihitung dari cuplikan awal Bab 1 bila ada, supaya mengulang
 * Bab 1 dengan pilihan lain mengganti efek lama, bukan menumpuknya:
 * sekutu, pin, jalanPintas, dan hatiPlastik tidak pernah dobel karena
 * dihitung ulang dari keadaan awal yang sama. Cuplikan awal itu
 * disimpan ke cuplikan['1'] pada penyelesaian pertama.
 *
 * Fase 3: mengulang Bab 1 sesudah bab berikutnya selesai berarti
 * ulang dari Bab 1 — babSelesai dipotong kembali ke [1], babBerikut
 * 2, cuplikan bab sesudahnya dibuang (dibuat lagi saat bab itu
 * diselesaikan berurutan). Registri ekonomi/galeri (hadiahBab,
 * miniTerbaik, misiTambahanSelesai, endingDidapat, hadiahEnding,
 * lencanaCerita) tidak ikut mundur, jadi ulangan tidak bisa farming.
 * Skor mini yang diterapkan adalah yang terbaik (miniTerbaik), hanya
 * selisih kenaikannya yang terasa pada ulangan.
 *
 * Hadiah: Koin Hijau 60 hanya bila Bab 1 belum ada di hadiahBab, dan
 * Koin Daun 10 hanya pada penyelesaian pertama yang memberi hadiah itu
 * bila pemain mengerjakan sendiri. Mengulang Bab 1 tidak pernah
 * memberi hadiah lagi.
 */
export function terapkanBab1(
  c: CeritaBaruSave,
  p: PilihanBab1,
): { cerita: CeritaBaruSave; hadiahKoin: number; hadiahDaun: number; diterima: boolean } {
  const skorMini = jepitAngka(p.skorMini, 0, 20, 0)
  const sudahSelesai = c.babSelesai.includes(1)
  const cuplikanTersimpan = c.cuplikan['1'] ? normalisasiCuplikan(c.cuplikan['1']) : undefined

  // Keadaan awal Bab 1: dari cuplikan tersimpan, atau keadaan sekarang
  // bila Bab 1 belum pernah selesai. Kasus tersisa (sudah selesai tapi
  // cuplikan hilang/rusak) tidak bisa dihitung ulang dengan jujur:
  // efek cerita tidak diterapkan lagi supaya tidak dobel, dan cuplikan
  // baru tidak dibuat dari keadaan sesudah bab.
  const bisaHitungUlang = cuplikanTersimpan !== undefined || !sudahSelesai
  // S1: sudah selesai tetapi cuplikan awal hilang (mis. simpanan lama
  // yang rusak) tidak bisa dihitung ulang dengan jujur. Tolak terang-
  // terangan seperti terapkanBabUmum, jangan diam-diam menimpa pilihan
  // dan mengumumkan selesai padahal keadaan tidak bergerak.
  if (!bisaHitungUlang) {
    return { cerita: c, hadiahKoin: 0, hadiahDaun: 0, diterima: false }
  }
  const awalMentah = cuplikanTersimpan ?? cuplikanDari(c)
  const awal = normalisasiCuplikan(awalMentah) ?? {
    aspek: aspekAwal(),
    sekutu: [],
    hatiPlastik: 0,
    jalanPintas: 0,
    aksiWarga: 0,
    pin: [],
    pilihan: {},
    misiTambahanSelesai: [],
  }
  const basis = pulihkanCuplikan(c, awal)

  const aspek = { ...basis.aspek }
  const sekutu = [...basis.sekutu]
  const pin = [...basis.pin]
  let hatiPlastik = basis.hatiPlastik
  let jalanPintas = basis.jalanPintas
  const skorTerbaik = Math.max(jepitAngka(c.miniTerbaik['bab1'], 0, 20, 0), skorMini)

  if (bisaHitungUlang) {
    aspek.bersih += skorTerbaik
    if (p.keputusan === 'beresin') {
      aspek.bersih += 30
      if (!pin.includes('gerbang')) pin.push('gerbang')
    } else if (p.keputusan === 'pintas') {
      aspek.bersih += 25
      jalanPintas += 1
    } else {
      aspek.bersih -= 20
    }
    if (p.ajak === 'dimas' && !sekutu.includes('dimas')) sekutu.push('dimas')
    if (p.plastik === 'dengar') hatiPlastik += 1
    else if (p.plastik === 'tawa') hatiPlastik -= 1
  }
  for (const id of ASPEK_IDS) {
    aspek[id] = jepitAngka(aspek[id], 0, 100, 40)
  }
  hatiPlastik = jepitAngka(hatiPlastik, 0, 6, 0)
  jalanPintas = jepitAngka(jalanPintas, 0, 6, 0)

  const pertamaKaliHadiah = !c.hadiahBab.includes(1)
  const hadiahKoin = pertamaKaliHadiah ? HADIAH_KOIN_BAB_BARU : 0
  const hadiahDaun = pertamaKaliHadiah && p.ajak === 'sendiri' ? HADIAH_DAUN_SENDIRI_BAB1 : 0

  const registri = registriDari(c)
  const cerita: CeritaBaruSave = {
    mulai: true,
    // Ulang Bab 1 memotong progres bab sesudahnya (ulang dari Bab 1);
    // penyelesaian pertama Bab 1 juga mendarat di babBerikut 2.
    babBerikut: bisaHitungUlang ? 2 : Math.max(jepitAngka(c.babBerikut, 1, 7, 1), 2),
    aspek,
    sekutu,
    hatiPlastik,
    jalanPintas,
    aksiWarga: basis.aksiWarga,
    pin,
    pilihan: {
      ...basis.pilihan,
      'bab1-botol': p.botol,
      'bab1-ajak': p.ajak,
      'bab1-keputusan': p.keputusan,
      'bab1-plastik': p.plastik,
    },
    babSelesai: bisaHitungUlang ? [1] : saringBabArray([...c.babSelesai, 1]),
    ...registri,
    // Putaran cerita mulai lagi dari Bab 1: penanda ending putaran
    // ini dikosongkan supaya lingkaran Hari Penilaian muncul lagi
    // sesudah Bab 6. Galeri ending (endingDidapat) tidak dihapus.
    endingTerakhir: undefined,
    miniTerbaik: { ...registri.miniTerbaik, bab1: skorTerbaik },
    hadiahBab: saringBabArray(pertamaKaliHadiah ? [...c.hadiahBab, 1] : c.hadiahBab),
    cuplikan: bisaHitungUlang ? { '1': salinCuplikan(awal) } : { ...c.cuplikan },
  }
  return { cerita, hadiahKoin, hadiahDaun, diterima: true }
}

// ---------------------------------------------------------------------------
// Fase 3: Bab 2-6, misi tambahan, Hari Penilaian + ending, ulang dari bab.
//
// Aturan angka (prompt rombak + desain Fase 1): aspek awal 40; mini-game
// 0-20, hasil terbaik saja yang diterapkan (ulangan hanya terasa
// selisih kenaikannya); keputusan beresin +30 dan pin kenangan, pintas
// +25 dan jalanPintas +1, nanti -20; ajak memberi sekutu bab itu
// (nama unik, tidak dobel), sendiri memberi +10 Koin Daun pada
// penyelesaian pertama bab itu; Pak Plastik dengar +1, ceramah 0,
// tawa -1, dijepit 0-6; hadiah 60 Koin Hijau sekali per bab.
// Bab hanya bisa selesai berurutan mengikuti babBerikut; menyelesaikan
// ulang bab yang sudah selesai berarti ulang dari bab itu (cuplikan
// awal bab dipulihkan, bab sesudahnya dipotong) tanpa hadiah lagi.
// ---------------------------------------------------------------------------

/**
 * Terapkan pilihan Bab 2-6 ke keadaan cerita. Murni: input tidak
 * diubah. `diterima` false (cerita dikembalikan apa adanya, hadiah 0)
 * bila bab di luar 2-6, pilihan tidak dikenal, bab belum gilirannya
 * (bab > babBerikut: bab hanya bisa selesai berurutan), atau bab
 * sudah selesai tetapi cuplikan awalnya hilang sehingga efek lama
 * tidak bisa diganti dengan jujur.
 *
 * Penyelesaian pertama: cuplikan awal bab disimpan sebelum efek
 * diterapkan. Ulangan: efek dihitung ulang dari cuplikan itu, jadi
 * sekutu, pin, jalanPintas, dan hatiPlastik tidak pernah dobel, dan
 * bab sesudahnya dipotong dari babSelesai (ulang dari bab ini).
 * Registri ekonomi/galeri tidak ikut mundur.
 */
export function terapkanBabUmum(
  c: CeritaBaruSave,
  bab: number,
  pilihan: PilihanBabUmum,
): { cerita: CeritaBaruSave; hadiahKoin: number; hadiahDaun: number; diterima: boolean } {
  const tolak = { cerita: c, hadiahKoin: 0, hadiahDaun: 0, diterima: false }
  if (!Number.isInteger(bab) || bab < 2 || bab > 6) return tolak
  if (
    !pilihan ||
    (pilihan.ajak !== 'sekutu' && pilihan.ajak !== 'sendiri') ||
    (pilihan.keputusan !== 'beresin' && pilihan.keputusan !== 'pintas' && pilihan.keputusan !== 'nanti') ||
    (pilihan.plastik !== 'dengar' && pilihan.plastik !== 'ceramah' && pilihan.plastik !== 'tawa')
  ) {
    return tolak
  }
  const babBerikut = jepitAngka(c.babBerikut, 1, 7, 1)
  if (bab > babBerikut) return tolak

  const cuplikanTersimpan = c.cuplikan[String(bab)]
    ? normalisasiCuplikan(c.cuplikan[String(bab)])
    : undefined
  const sudahSelesai = c.babSelesai.includes(bab)
  // Awal bab: cuplikan tersimpan, atau keadaan sekarang bila ini
  // giliran bab itu dan belum pernah selesai. Sudah selesai tanpa
  // cuplikan tidak bisa dihitung ulang dengan jujur -> tolak.
  if (sudahSelesai && !cuplikanTersimpan) return tolak
  if (!sudahSelesai && bab !== babBerikut) return tolak
  const awal = cuplikanTersimpan ?? normalisasiCuplikan(cuplikanDari(c))
  if (!awal) return tolak
  const basis = pulihkanCuplikan(c, awal)

  const aspekId = ASPEK_BAB[bab] as AspekId
  const skorMini = jepitAngka(pilihan.skorMini, 0, 20, 0)
  const kunciMini = `bab${bab}`
  const skorTerbaik = Math.max(jepitAngka(c.miniTerbaik[kunciMini], 0, 20, 0), skorMini)

  const aspek = { ...basis.aspek }
  const sekutu = [...basis.sekutu]
  const pin = [...basis.pin]
  let hatiPlastik = basis.hatiPlastik
  let jalanPintas = basis.jalanPintas

  aspek[aspekId] += skorTerbaik
  if (pilihan.keputusan === 'beresin') {
    aspek[aspekId] += 30
    if (!pin.includes(aspekId)) pin.push(aspekId)
  } else if (pilihan.keputusan === 'pintas') {
    aspek[aspekId] += 25
    jalanPintas += 1
  } else {
    aspek[aspekId] -= 20
  }
  if (pilihan.ajak === 'sekutu') {
    const nama = SEKUTU_BAB[bab] as string
    if (!sekutu.includes(nama)) sekutu.push(nama)
  }
  if (pilihan.plastik === 'dengar') hatiPlastik += 1
  else if (pilihan.plastik === 'tawa') hatiPlastik -= 1

  for (const id of ASPEK_IDS) {
    aspek[id] = jepitAngka(aspek[id], 0, 100, 40)
  }
  hatiPlastik = jepitAngka(hatiPlastik, 0, 6, 0)
  jalanPintas = jepitAngka(jalanPintas, 0, 6, 0)

  const pertamaKaliHadiah = !c.hadiahBab.includes(bab)
  const hadiahKoin = pertamaKaliHadiah ? HADIAH_KOIN_BAB_BARU : 0
  const hadiahDaun =
    pertamaKaliHadiah && pilihan.ajak === 'sendiri' ? HADIAH_DAUN_SENDIRI_BAB_BARU : 0

  // Cuplikan bab sesudahnya dibuang: keadaannya berasal dari garis
  // waktu lama dan akan dibuat lagi saat bab itu diselesaikan
  // berurutan dari sini.
  const cuplikan: Record<string, CuplikanCerita> = {}
  for (let b = 1; b < bab; b++) {
    const isi = c.cuplikan[String(b)]
    if (isi) cuplikan[String(b)] = salinCuplikan(isi)
  }
  cuplikan[String(bab)] = salinCuplikan(awal)

  const registri = registriDari(c)
  const cerita: CeritaBaruSave = {
    mulai: true,
    babBerikut: bab + 1,
    aspek,
    sekutu,
    hatiPlastik,
    jalanPintas,
    aksiWarga: basis.aksiWarga,
    pin,
    pilihan: {
      ...basis.pilihan,
      [`bab${bab}-ajak`]: pilihan.ajak,
      [`bab${bab}-keputusan`]: pilihan.keputusan,
      [`bab${bab}-plastik`]: pilihan.plastik,
    },
    babSelesai: saringBabArray([...c.babSelesai.filter((b) => b < bab), bab]),
    ...registri,
    // Bab selesai (termasuk ulangan Bab 6): Hari Penilaian putaran
    // ini belum dilewati, jadi penanda ending lama dikosongkan dan
    // lingkarannya tampil lagi di plaza. Galeri ending tetap.
    endingTerakhir: undefined,
    miniTerbaik: { ...registri.miniTerbaik, [kunciMini]: skorTerbaik },
    hadiahBab: saringBabArray(pertamaKaliHadiah ? [...c.hadiahBab, bab] : c.hadiahBab),
    cuplikan,
  }
  return { cerita, hadiahKoin, hadiahDaun, diterima: true }
}

/**
 * Selesaikan satu misi tambahan baru. Murni: input tidak diubah.
 * Efek sekali saja: +8 pada aspek misi (dijepit 0-100), aksiWarga +1
 * untuk misi gang/warung/dapur (dijepit 0-3), dan hadiah Koin Hijau
 * usulan sementara sekali per misi. Misi yang sudah selesai atau id
 * tidak dikenal ditolak (`diterima` false, keadaan apa adanya),
 * jadi klaim ganda mustahil dari logika klien.
 */
export function terapkanMisiTambahan(
  c: CeritaBaruSave,
  id: MisiTambahanBaruId,
): { cerita: CeritaBaruSave; hadiahKoin: number; diterima: boolean } {
  const misi = MISI_TAMBAHAN_BARU.find((m) => m.id === id)
  if (!misi || (c.misiTambahanSelesai ?? []).includes(id)) {
    return { cerita: c, hadiahKoin: 0, diterima: false }
  }
  const aspek = { ...c.aspek }
  aspek[misi.aspek] = jepitAngka(aspek[misi.aspek] + 8, 0, 100, 40)
  const cerita: CeritaBaruSave = {
    ...c,
    mulai: true,
    aspek,
    aksiWarga: misi.aksiWarga ? jepitAngka(c.aksiWarga + 1, 0, 3, 0) : c.aksiWarga,
    misiTambahanSelesai: [...(c.misiTambahanSelesai ?? []), id],
  }
  return { cerita, hadiahKoin: HADIAH_KOIN_MISI_TAMBAHAN_BARU, diterima: true }
}

/**
 * Ending dari keadaan cerita saat ini, diperiksa persis urutan syarat
 * prompt: yang pertama cocok yang dipakai, dan syarat terakhir
 * ("selain itu") memastikan tidak ada keadaan tanpa ending.
 * Murni: tidak mencatat galeri atau hadiah (itu terapkanPenilaianBaru).
 */
export function tentukanEnding(c: CeritaBaruSave): EndingBaruId {
  const aspek = ASPEK_IDS.map((id) => jepitAngka(c.aspek?.[id], 0, 100, 40))
  const rataRata = aspek.reduce((a, b) => a + b, 0) / aspek.length
  const sekutu = (c.sekutu ?? []).length
  const hati = jepitAngka(c.hatiPlastik, 0, 6, 0)
  const jalanPintas = jepitAngka(c.jalanPintas, 0, 6, 0)
  const aksiWarga = jepitAngka(c.aksiWarga, 0, 3, 0)
  if (jalanPintas >= 3) return 'juara-di-atas-kertas'
  if (rataRata < 45) return 'nanti-juga-ada-yang-beresin'
  if (sekutu <= 2) return 'sendirian-di-tengah-lapangan'
  if (aspek.every((n) => n >= 80) && hati >= 4 && jalanPintas === 0 && sekutu >= 5) {
    return 'budaya-bukan-pajangan'
  }
  if (aksiWarga === 3) return 'dari-gerbang-ke-gang'
  return 'langkah-pertama'
}

/**
 * Epilog Pak Plastik mengikuti hatiPlastik, berdiri sendiri dari
 * ending: 4 ke atas ia kembali peduli, 2-3 ia diam-diam memungut
 * botolnya sendiri, di bawah 2 ia pergi.
 */
export function epilogPlastik(c: CeritaBaruSave): 'kembali' | 'diam' | 'pergi' {
  const hati = jepitAngka(c.hatiPlastik, 0, 6, 0)
  if (hati >= 4) return 'kembali'
  if (hati >= 2) return 'diam'
  return 'pergi'
}

/**
 * Hari Penilaian: tentukan ending dari keadaan, catat ke galeri
 * (endingDidapat + endingTerakhir + lencana 'ending-<id>'), dan beri
 * hadiah Koin Hijau usulan sementara sekali per ending. Murni: input
 * tidak diubah. Ditolak (`diterima` false) bila Bab 6 belum selesai.
 * Menilai ulang keadaan yang sama memberi ending yang sama tanpa
 * hadiah lagi; ending baru sesudah ulang dari bab dicatat dan
 * dihadiahi bila ending itu belum pernah dihadiahi.
 */
export function terapkanPenilaianBaru(c: CeritaBaruSave): {
  cerita: CeritaBaruSave
  hadiahKoin: number
  ending: EndingBaruId
  diterima: boolean
} {
  const ending = tentukanEnding(c)
  if (!c.babSelesai.includes(6)) {
    return { cerita: c, hadiahKoin: 0, ending, diterima: false }
  }
  const pertamaKaliHadiah = !(c.hadiahEnding ?? []).includes(ending)
  const lencana = `ending-${ending}`
  const cerita: CeritaBaruSave = {
    ...c,
    endingDidapat: (c.endingDidapat ?? []).includes(ending)
      ? [...(c.endingDidapat ?? [])]
      : [...(c.endingDidapat ?? []), ending],
    endingTerakhir: ending,
    hadiahEnding: pertamaKaliHadiah ? [...(c.hadiahEnding ?? []), ending] : [...(c.hadiahEnding ?? [])],
    lencanaCerita: (c.lencanaCerita ?? []).includes(lencana)
      ? [...(c.lencanaCerita ?? [])]
      : [...(c.lencanaCerita ?? []), lencana],
  }
  return {
    cerita,
    hadiahKoin: pertamaKaliHadiah ? HADIAH_KOIN_ENDING_BARU : 0,
    ending,
    diterima: true,
  }
}

/**
 * Ulang dari satu bab: pulihkan cuplikan keadaan cerita di awal bab
 * itu saja. Ekonomi dan registri (hadiahBab, miniTerbaik,
 * misiTambahanSelesai, galeri ending, hadiahEnding, lencanaCerita)
 * tidak ikut mundur, jadi ulang tidak bisa farming hadiah. Bab
 * sesudahnya dipotong dari babSelesai dan cuplikannya dibuang;
 * babBerikut kembali ke bab itu. Misi tambahan yang selesai sesudah
 * cuplikan diambil efeknya tetap berlaku (lihat pulihkanCuplikan).
 *
 * Bab di luar 1-6, bab yang belum gilirannya (bab > babBerikut), atau
 * bab tanpa cuplikan awal: keadaan dikembalikan apa adanya.
 */
export function ulangDariBab(c: CeritaBaruSave, bab: number): CeritaBaruSave {
  if (!Number.isInteger(bab) || bab < 1 || bab > 6) return c
  if (bab > jepitAngka(c.babBerikut, 1, 7, 1)) return c
  const tersimpan = c.cuplikan[String(bab)]
  const awal = tersimpan ? normalisasiCuplikan(tersimpan) : undefined
  if (!awal) return c
  const basis = pulihkanCuplikan(c, awal)
  const cuplikan: Record<string, CuplikanCerita> = {}
  for (let b = 1; b <= bab; b++) {
    const isi = c.cuplikan[String(b)]
    if (isi) cuplikan[String(b)] = salinCuplikan(isi)
  }
  return {
    mulai: true,
    babBerikut: bab,
    aspek: basis.aspek,
    sekutu: basis.sekutu,
    hatiPlastik: basis.hatiPlastik,
    jalanPintas: basis.jalanPintas,
    aksiWarga: basis.aksiWarga,
    pin: basis.pin,
    pilihan: basis.pilihan,
    babSelesai: saringBabArray(c.babSelesai.filter((b) => b < bab)),
    ...registriDari(c),
    // Ulang dari bab berarti ending putaran ini belum ada; galeri
    // ending yang pernah didapat tetap tersimpan.
    endingTerakhir: undefined,
    cuplikan,
  }
}

/** Angka panel hasil satu bab, dihitung persis seperti inti akan
 * menerapkannya: dari cuplikan awal bab (atau keadaan sekarang pada
 * penyelesaian pertama) yang dipulihkan termasuk bonus misi tambahan
 * sesudah cuplikan, skor mini terbaik seumur akun, dan registri
 * hadiah. Panel hasil membaca ini, bukan menebak dari babSelesai,
 * supaya angka dan janji hadiahnya sama dengan simpanan (audit
 * Fase 4 temuan 3-4). Murni: tidak mengubah keadaan. */
export interface PratinjauHasilBab {
  aspekId: AspekId
  aspekAwal: number
  aspekAkhir: number
  /** Skor mini terbaik akun sesudah percobaan sesi ini dihitung. */
  skorMiniTerbaik: number
  deltaKeputusan: number
  /** Jumlah pin sebelum bab ini (dari cuplikan awal bab). */
  pinAwal: number
  /** Jumlah pin sesudah bab ini; nomor pin baru bila beresin. */
  pinAkhir: number
  /** Koin Hijau yang benar-benar akan diberikan (0 bila sudah pernah). */
  hadiahKoin: number
  /** Koin Daun sendiri yang benar-benar akan diberikan. */
  hadiahDaun: number
  sudahPernahHadiah: boolean
  /** False bila penyelesaian bab ini akan ditolak logika inti (bab
   * belum gilirannya, atau sudah selesai tetapi cuplikan awalnya
   * hilang): panel hasil tidak boleh menjanjikan aspek/hadiah. */
  bisaDiterapkan: boolean
}

export function pratinjauHasilBab(
  c: CeritaBaruSave | undefined,
  bab: number,
  pilihan: { sendiri: boolean; keputusan: 'beresin' | 'pintas' | 'nanti'; skorMiniSesi: number },
): PratinjauHasilBab {
  const cerita = c ?? freshCeritaBaru()
  const aspekId = ASPEK_BAB[bab] ?? 'bersih'
  const tersimpan = cerita.cuplikan[String(bab)]
  const awal = (tersimpan ? normalisasiCuplikan(tersimpan) : undefined) ?? cuplikanDari(cerita)
  const basis = pulihkanCuplikan(cerita, awal)
  const aspekAwal = basis.aspek[aspekId]
  const skorMiniTerbaik = Math.max(
    jepitAngka(cerita.miniTerbaik[`bab${bab}`], 0, 20, 0),
    jepitAngka(pilihan.skorMiniSesi, 0, 20, 0),
  )
  const deltaKeputusan = pilihan.keputusan === 'beresin' ? 30 : pilihan.keputusan === 'pintas' ? 25 : -20
  const aspekAkhir = jepitAngka(aspekAwal + skorMiniTerbaik + deltaKeputusan, 0, 100, aspekAwal)
  // Pin Bab 1 tersimpan sebagai 'gerbang', bab lain sebagai id aspek.
  const idPin = bab === 1 ? 'gerbang' : aspekId
  const pinAwal = basis.pin.length
  const pinAkhir = pinAwal + (pilihan.keputusan === 'beresin' && !basis.pin.includes(idPin) ? 1 : 0)
  const sudahPernahHadiah = cerita.hadiahBab.includes(bab)
  const sudahSelesai = cerita.babSelesai.includes(bab)
  const babBerikut = jepitAngka(cerita.babBerikut, 1, 7, 1)
  const bisaDiterapkan =
    bab === 1
      ? !sudahSelesai || tersimpan !== undefined
      : bab <= babBerikut &&
        (sudahSelesai ? tersimpan !== undefined : bab === babBerikut)
  return {
    aspekId,
    aspekAwal,
    aspekAkhir,
    skorMiniTerbaik,
    deltaKeputusan,
    pinAwal,
    pinAkhir,
    hadiahKoin: sudahPernahHadiah ? 0 : HADIAH_KOIN_BAB_BARU,
    hadiahDaun: !sudahPernahHadiah && pilihan.sendiri ? HADIAH_DAUN_SENDIRI_BAB_BARU : 0,
    sudahPernahHadiah,
    bisaDiterapkan,
  }
}

/** Teks hadiah panel hasil bab dari pratinjau registri: menyebut
 * Koin Hijau dan Koin Daun sendiri hanya bila benar-benar diberikan,
 * dan menyebut sudah pernah diterima bila hadiahnya 0. */
export function teksHadiahBab(pratinjau: PratinjauHasilBab): string {
  if (!pratinjau.bisaDiterapkan) {
    return 'Hasil bab ini tidak bisa diterapkan ke simpananmu (keadaan cerita bab ini tidak lengkap atau belum gilirannya), jadi tidak ada aspek atau hadiah yang berubah.'
  }
  if (pratinjau.sudahPernahHadiah) {
    return `Hadiah ${HADIAH_KOIN_BAB_BARU} Koin Hijau bab ini sudah pernah kamu terima, jadi tidak diberikan lagi.`
  }
  const daun = pratinjau.hadiahDaun > 0 ? ` Sendiri memang lebih cepat: +${pratinjau.hadiahDaun} Koin Daun.` : ''
  return `Hadiah bab: ${pratinjau.hadiahKoin} Koin Hijau.${daun}`
}

// ---------------------------------------------------------------------------
// Lapisan hidup (perbaikan menyeluruh jalur C): reaksi grup kelas, pesan
// sekutu, jurnal, lencana kebiasaan, ringkasan Peta Bab, penjelasan Papan
// Kondisi, dan hubungan aspek-pilar Ensiklopedia. Semuanya MURNI dan
// aditif: hanya membaca keadaan cerita yang sudah tersimpan (pilihan per
// bab, sekutu, hatiPlastik, jalanPintas, pin, misi tambahan, ending) dan
// tidak mengubah syarat ending, hadiah, registri klaim, plafon koin, atau
// bentuk simpanan. Teks tidak menyebut angka aspek dan tidak membocorkan
// syarat ending; yang disebut hanya pilihan pemain sendiri.
// ---------------------------------------------------------------------------

/** Nama bab + tempatnya, untuk teks hidup yang spesifik per bab. */
export const BAB_HIDUP: Record<number, { judul: string; tempat: string; pekerjaan: string }> = {
  1: { judul: 'Gerbang Tergenang', tempat: 'saluran gerbang', pekerjaan: 'genangan di gerbang' },
  2: { judul: 'Istirahat Chaos', tempat: 'kantin', pekerjaan: 'sisa istirahat di kantin' },
  3: { judul: 'Rumah Magi', tempat: 'Pos Maggot', pekerjaan: 'rumah dan pakan Magi' },
  4: { judul: 'Yang Ditanam, Yang Dirawat', tempat: 'kebun', pekerjaan: 'tanaman kebun' },
  5: { judul: 'Detektif Tetes', tempat: 'keran dan taman', pekerjaan: 'keran yang menetes' },
  6: { judul: 'Patroli Lampu', tempat: 'kelas dan gerbang malam', pekerjaan: 'lampu yang menyala sia-sia' },
}

/** Reaksi spesifik grup kelas per bab dan keputusan kunci. */
const REAKSI_KEPUTUSAN: Record<number, Record<'beresin' | 'pintas' | 'nanti', { dari: string; teks: string }[]>> = {
  1: {
    beresin: [
      { dari: 'Dimas', teks: 'Saluran gerbang benar-benar mengalir lagi. Sepatuku tidak basah pagi ini.' },
      { dari: 'Sinta', teks: 'Yang dibereskan sungguhan memang kelihatan bedanya.' },
    ],
    pintas: [
      { dari: 'Dimas', teks: 'Gerbang kelihatan rapi. Tapi air di bawahnya masih menggenang, kan?' },
      { dari: 'Sinta', teks: 'Penilai mungkin lewat begitu saja. Kita yang lewat tiap hari.' },
    ],
    nanti: [
      { dari: 'Dimas', teks: 'Genangan gerbang masih di sana. Besok hujan lagi, basah lagi.' },
      { dari: 'Sinta', teks: '"Nanti juga ada yang beresin." Siapa? Kita juga yang lewat.' },
    ],
  },
  2: {
    beresin: [
      { dari: 'Sinta', teks: 'Kantin sesudah istirahat tidak separah kemarin. Baknya kepakai beneran.' },
      { dari: 'Dimas', teks: 'Sisa makanan masuk bak yang benar, bukan dicampur semua.' },
    ],
    pintas: [
      { dari: 'Sinta', teks: 'Meja kantin bersih, tapi sampahnya cuma dipindah ke tempat yang tidak kelihatan.' },
      { dari: 'Dimas', teks: 'Rapi di foto, berantakan di belakang.' },
    ],
    nanti: [
      { dari: 'Sinta', teks: 'Istirahat selesai, sisa makanan masih berserakan di kantin.' },
      { dari: 'Dimas', teks: 'Besok istirahat lagi, numpuk lagi.' },
    ],
  },
  3: {
    beresin: [
      { dari: 'Dimas', teks: 'Magi makannya lahap. Pakannya bersih, rumahnya tidak bau.' },
      { dari: 'Sinta', teks: 'Sisa kantin jadi pakan, bukan jadi sampah. Itu baru inovasi.' },
    ],
    pintas: [
      { dari: 'Dimas', teks: 'Pos Maggot kelihatan bagus dari luar. Di dalamnya Magi masih kepanasan?' },
      { dari: 'Sinta', teks: 'Magi tidak bisa protes. Kita yang harus jujur.' },
    ],
    nanti: [
      { dari: 'Dimas', teks: 'Magi masih menunggu pakan yang benar. Dia lemas, tahu.' },
      { dari: 'Sinta', teks: 'Yang ditunda di Pos Maggot, baunya yang datang duluan.' },
    ],
  },
  4: {
    beresin: [
      { dari: 'Sinta', teks: 'Kebunnya segar. Tanaman yang dirawat memang beda dari yang cuma ditanam.' },
      { dari: 'Dimas', teks: 'Kasgot dari Magi kepakai juga akhirnya.' },
    ],
    pintas: [
      { dari: 'Sinta', teks: 'Kebun kelihatan hijau dari jauh. Dekat-dekat, tanahnya kering.' },
      { dari: 'Dimas', teks: 'Tanaman tidak bisa dipoles. Dia layu atau segar, itu saja.' },
    ],
    nanti: [
      { dari: 'Sinta', teks: 'Tanaman kebun masih menunggu disiram dan dirawat.' },
      { dari: 'Dimas', teks: 'Ditanam lalu ditinggal, ya layu.' },
    ],
  },
  5: {
    beresin: [
      { dari: 'Dimas', teks: 'Keran yang menetes sudah ketemu dan beres. Bunyi tes-tesnya hilang.' },
      { dari: 'Sinta', teks: 'Air yang diselamatkan memang tidak kelihatan. Tapi toren tidak cepat kosong.' },
    ],
    pintas: [
      { dari: 'Dimas', teks: 'Kerannya kelihatan beres. Di bawahnya masih ada tetesan, kan?' },
      { dari: 'Sinta', teks: 'Bocor yang ditutupi tetap bocor.' },
    ],
    nanti: [
      { dari: 'Dimas', teks: 'Masih ada bunyi tes... tes... dari keran taman.' },
      { dari: 'Sinta', teks: 'Setetes demi setetes, lama-lama seember.' },
    ],
  },
  6: {
    beresin: [
      { dari: 'Sinta', teks: 'Patroli lampu semalam rapi: yang kosong mati, yang perlu tetap menyala.' },
      { dari: 'Dimas', teks: 'Hemat listrik tanpa bikin sekolah gelap dan tidak aman.' },
    ],
    pintas: [
      { dari: 'Sinta', teks: 'Lampu dimatikan semua memang hemat. Tapi jalan pulang jadi gelap.' },
      { dari: 'Dimas', teks: 'Yang penting kelihatan hemat, ya? Keamanannya belakangan.' },
    ],
    nanti: [
      { dari: 'Sinta', teks: 'Kelas kosong masih terang benderang semalaman.' },
      { dari: 'Dimas', teks: 'Listriknya jalan terus, yang pakai tidak ada.' },
    ],
  },
}

function pilihanBab(c: CeritaBaruSave, bab: number, jenis: string): string | undefined {
  return c.pilihan[`bab${bab}-${jenis}`]
}

function babTerakhir(c: CeritaBaruSave | undefined): number {
  if (!c || c.babSelesai.length === 0) return 0
  return Math.max(...c.babSelesai)
}

/** Nama tampil sekutu (Bab 1 tersimpan 'dimas' huruf kecil). */
export function namaSekutuHidup(nama: string): string {
  return nama.toLowerCase() === 'dimas' ? 'Dimas' : nama
}

/**
 * Reaksi grup kelas yang hidup: spesifik bab terakhir + keputusan
 * kuncinya, pola kumulatif (jalan pintas berulang, menunda berulang,
 * beresin beruntun), sekutu atau sendiri, hati Pak Plastik, botol
 * Bab 1, aksi warga, dan ajakan bab berikutnya. Deterministik dari
 * simpanan; tidak menyebut angka aspek atau syarat ending.
 */
export function reaksiGrupKelasHidup(
  c: CeritaBaruSave | undefined,
): { dari: string; teks: string }[] {
  const bab = babTerakhir(c)
  if (!c || bab === 0) {
    return [
      { dari: 'Dimas', teks: 'Gerbang banjir lagi. Siapa yang berani lihat saluran duluan?' },
      { dari: 'Sinta', teks: 'Penilaian sudah dekat. Jangan cuma dipoles ya.' },
      { dari: 'Magi', teks: 'Aku lapar. Sisa makanan jangan dibuang ke saluran.' },
    ]
  }
  const pesan: { dari: string; teks: string }[] = []
  const keputusan = pilihanBab(c, bab, 'keputusan')
  const spesifik =
    keputusan === 'beresin' || keputusan === 'pintas' || keputusan === 'nanti'
      ? REAKSI_KEPUTUSAN[bab]?.[keputusan]
      : undefined
  if (spesifik) pesan.push(...spesifik)

  // Pola kumulatif dari semua bab yang selesai.
  const keputusanSemua = c.babSelesai.map((b) => pilihanBab(c, b, 'keputusan'))
  const jumlahBeresin = keputusanSemua.filter((k) => k === 'beresin').length
  const jumlahNanti = keputusanSemua.filter((k) => k === 'nanti').length
  if (c.jalanPintas >= 3) {
    pesan.push({ dari: 'Sinta', teks: 'Sudah beberapa kali kita ambil jalan pintas. Lama-lama yang dipoles cuma permukaannya.' })
  } else if (c.jalanPintas === 2) {
    pesan.push({ dari: 'Dimas', teks: 'Dua kali jalan pintas. Yang ketiga, jangan ya.' })
  }
  if (jumlahNanti >= 2) {
    pesan.push({ dari: 'Dimas', teks: 'Kata "nanti" sudah sering banget muncul di grup ini.' })
  } else if (jumlahBeresin >= 3 && c.jalanPintas === 0) {
    pesan.push({ dari: 'Sinta', teks: 'Tiap bab dibereskan sungguhan. Ini mulai jadi kebiasaan, bukan tugas.' })
  }

  // Sekutu atau sendiri di bab terakhir + pola keseluruhan.
  const ajak = pilihanBab(c, bab, 'ajak')
  const sekutuBabIni = SEKUTU_BAB[bab]
  const ikutBabIni = ajak === 'sekutu' || ajak === 'dimas'
  if (ikutBabIni && sekutuBabIni) {
    pesan.push({
      dari: sekutuBabIni,
      teks: `Kemarin aku ikut bantu di ${BAB_HIDUP[bab]?.tempat ?? 'sekolah'}. Kabari lagi kalau butuh tangan.`,
    })
  } else if (c.sekutu.length === 0 && bab >= 2) {
    pesan.push({ dari: 'Magi', teks: 'Kamu kerjakan sendiri terus. Capeknya juga sendiri, tahu. Ajak seseorang sekali-sekali.' })
  } else {
    pesan.push({ dari: 'Magi', teks: 'Bab ini kamu kerjakan sendiri. Cepat sih, tapi tidak ada yang belajar bareng.' })
  }
  if (c.sekutu.length >= 4) {
    pesan.push({ dari: 'Dimas', teks: 'Timnya makin ramai. Dulu yang peduli cuma satu orang.' })
  }

  // Hati Pak Plastik.
  if (c.hatiPlastik >= 4) {
    pesan.push({ dari: 'Sinta', teks: 'Pak Plastik kemarin memungut botolnya sendiri. Ada yang berubah dari dia.' })
  } else if (c.hatiPlastik >= 2) {
    pesan.push({ dari: 'Dimas', teks: 'Pak Plastik masih diam saja, tapi dia mulai memperhatikan.' })
  } else if (bab >= 2) {
    pesan.push({ dari: 'Dimas', teks: 'Pak Plastik makin jauh saja. Dia pernah peduli, katanya, lalu ditertawakan.' })
  }

  // Botol Bab 1 dan aksi warga.
  if (bab === 1 && pilihanBab(c, 1, 'botol') === 'simpan') {
    pesan.push({ dari: 'Sinta', teks: 'Botol yang kamu simpan itu jangan dibuang sembarangan ya. Pilah yang benar.' })
  }
  if (c.aksiWarga >= 2) {
    pesan.push({ dari: 'Sinta', teks: 'Kebiasaan sekolah mulai menular ke gang dan warung sebelah. Serius, kelihatan.' })
  } else if (c.aksiWarga === 1) {
    pesan.push({ dari: 'Dimas', teks: 'Di luar gerbang juga mulai ada yang ikut-ikutan memilah.' })
  }

  // Ajakan bab berikutnya / penilaian.
  if (c.babBerikut >= 1 && c.babBerikut <= 6) {
    const berikut = BAB_HIDUP[c.babBerikut]
    if (berikut) {
      pesan.push({
        dari: 'Magi',
        teks: `Bab berikutnya: ${berikut.judul}. Titiknya ada di ${berikut.tempat}. Aku ikut mengawasi.`,
      })
    }
  } else if (c.babBerikut >= 7 && !c.endingTerakhir) {
    pesan.push({ dari: 'Sinta', teks: 'Besok Hari Penilaian. Apa pun hasilnya, yang kita kerjakan sungguhan tidak hilang.' })
  }
  return pesan
}

/** Kemampuan + pesan personal tiap sekutu (jujur: bantuan mekaniknya
 * di bab itu; sesudahnya ia memberi petunjuk lewat HP Siswa). */
export const SEKUTU_HIDUP: Record<
  string,
  { bab: number; bantuan: string; pesan: string; petunjukBerikut: string }
> = {
  Dimas: {
    bab: 1,
    bantuan: 'Di Bab 1 ia memegang senter dan menandai sumbatan saluran untukmu.',
    pesan: 'Aku yang dulu menertawakan orang peduli. Sekarang aku yang bawa senter. Lucu juga.',
    petunjukBerikut: 'Kalau saluran gerbang mampet lagi, cek saringannya dulu sebelum menyalahkan hujan.',
  },
  'Kang Kantin': {
    bab: 2,
    bantuan: 'Di Bab 2 ia keliling bersamamu supaya combo pilah tidak gampang putus.',
    pesan: 'Kantin ramai itu biasa. Yang tidak biasa: sisa makanan dipilah sampai beres.',
    petunjukBerikut: 'Sisa organik kantin jangan dicampur plastik. Magi tidak makan plastik.',
  },
  'Mbak Rani': {
    bab: 3,
    bantuan: 'Di Bab 3 ia mengingatkan pakan tercemar dan kelembapan media Magi.',
    pesan: 'Magi itu kecil, tapi kerjanya besar. Rawat dia, dia rawat kebun kita.',
    petunjukBerikut: 'Pakan Magi yang bersih dan kering membuat kasgotnya bagus untuk kebun.',
  },
  'Pak Kebun': {
    bab: 4,
    bantuan: 'Di Bab 4 ia menandai tanaman yang kehausan untukmu.',
    pesan: 'Menanam itu gampang, Nak. Yang susah datang lagi besoknya untuk menyiram.',
    petunjukBerikut: 'Tanaman yang layu pagi hari biasanya cuma haus. Siram dulu, jangan langsung dicabut.',
  },
  Sinta: {
    bab: 5,
    bantuan: 'Di Bab 5 ia menandai titik cek keran yang belum kamu periksa.',
    pesan: 'Detektif tetes tidak pakai kaca pembesar. Pakai telinga: tes, tes, tes.',
    petunjukBerikut: 'Keran yang menetes di sekolah, laporkan. Di rumah juga sama.',
  },
  'Kak Naya': {
    bab: 6,
    bantuan: 'Di Bab 6 ia menandai ruang yang masih dipakai orang saat patroli lampu.',
    pesan: 'Hemat energi itu bukan gelap-gelapan. Yang dipakai menyala, yang kosong mati.',
    petunjukBerikut: 'Sebelum pulang, cek satu ruangan kosong. Lampu dan kipasnya masih menyala tidak?',
  },
}

/**
 * Pesan sekutu yang hidup: pesan personal, bantuan di babnya,
 * singgungan keputusan bab itu, dan satu petunjuk untuk sesudahnya.
 * Sekutu yang belum diajak tidak muncul.
 */
export function pesanSekutuHidup(
  c: CeritaBaruSave | undefined,
): { dari: string; teks: string; bantuan: string }[] {
  if (!c) return []
  return c.sekutu.map((namaMentah) => {
    const nama = namaSekutuHidup(namaMentah)
    const info = SEKUTU_HIDUP[nama]
    if (!info) {
      return { dari: nama, teks: 'Siap membantu lagi kapan pun dibutuhkan.', bantuan: '' }
    }
    const keputusan = pilihanBab(c, info.bab, 'keputusan')
    const singgungan =
      keputusan === 'beresin'
        ? ` Bab ${info.bab} kemarin kita bereskan sungguhan, itu yang aku ingat.`
        : keputusan === 'pintas'
          ? ` Bab ${info.bab} kemarin kita ambil jalan pintas. Aku ikut, tapi aku tahu bedanya.`
          : keputusan === 'nanti'
            ? ` Bab ${info.bab} kemarin ditunda. Aku masih menunggu kita bereskan.`
            : ''
    return {
      dari: nama,
      teks: `${info.pesan}${singgungan} ${info.petunjukBerikut}`,
      bantuan: info.bantuan,
    }
  })
}

/**
 * Jurnal misi yang hidup: tiap bab dengan cara menyelesaikannya,
 * sekutu atau sendiri, tanggapan ke Pak Plastik, pin, misi tambahan,
 * pola keseluruhan, ending terakhir, dan langkah berikutnya.
 */
export function jurnalHidup(c: CeritaBaruSave | undefined): string[] {
  if (!c || !c.mulai) {
    return [
      'Cerita Pekan Penilaian belum dimulai.',
      'Langkah pertama: berjalanlah ke titik Bab 1 di genangan gerbang, lalu ketuk titiknya.',
    ]
  }
  const entri: string[] = []
  for (const bab of [...c.babSelesai].sort((a, b) => a - b)) {
    const info = BAB_HIDUP[bab]
    const keputusan = pilihanBab(c, bab, 'keputusan')
    const cara =
      keputusan === 'beresin'
        ? 'dibereskan sungguhan'
        : keputusan === 'pintas'
          ? 'diambil jalan pintasnya'
          : 'ditunda dulu'
    const ajak = pilihanBab(c, bab, 'ajak')
    const bersama =
      ajak === 'sekutu' || ajak === 'dimas'
        ? ` bersama ${SEKUTU_BAB[bab] ?? 'sekutu'}`
        : ' sendirian'
    const plastik = pilihanBab(c, bab, 'plastik')
    const tanggapan =
      plastik === 'dengar'
        ? ' Pak Plastik didengarkan.'
        : plastik === 'tawa'
          ? ' Pak Plastik ditertawakan.'
          : plastik === 'ceramah'
            ? ' Pak Plastik diceramahi.'
            : ''
    const pinBab = bab === 1 ? 'gerbang' : ASPEK_BAB[bab]
    const dapatPin = keputusan === 'beresin' && pinBab !== undefined && c.pin.includes(pinBab)
    entri.push(
      `Bab ${bab} ${info?.judul ?? ''} selesai${bersama}, ${cara}.${tanggapan}${dapatPin ? ' Pin kenangan masuk tas.' : ''}`,
    )
  }
  for (const id of c.misiTambahanSelesai) {
    const misi = MISI_TAMBAHAN_BARU.find((m) => m.id === id)
    if (misi) {
      entri.push(
        `Misi tambahan selesai: ${misi.judul}.${misi.aksiWarga ? ' Kebiasaan baiknya sampai ke luar gerbang.' : ''}`,
      )
    }
  }
  if (c.jalanPintas >= 2) {
    entri.push('Catatan jujur: jalan pintas sudah dipakai beberapa kali. Permukaannya rapi, isinya belum tentu.')
  }
  if (c.sekutu.length >= 3) {
    entri.push(
      `Sekutu yang sudah ikut: ${c.sekutu.map(namaSekutuHidup).join(', ')}. Yang peduli tidak sendirian lagi.`,
    )
  }
  if (c.endingTerakhir) {
    const ending = ENDING_BARU.find((e) => e.id === c.endingTerakhir)
    entri.push(
      `Hari Penilaian sudah dilewati${ending ? `: ending "${ending.judul}"` : ''}. Galeri Ending menyimpan ending yang pernah kamu dapat; ulang dari bab untuk mencoba jalan lain.`,
    )
  }
  if (c.babBerikut >= 1 && c.babBerikut <= 6) {
    const berikut = BAB_HIDUP[c.babBerikut]
    if (berikut) {
      entri.push(
        `Langkah berikutnya: Bab ${c.babBerikut} ${berikut.judul} di ${berikut.tempat}. ${SEKUTU_BAB[c.babBerikut]} bisa diajak, atau kerjakan sendiri.`,
      )
    }
  } else if (c.babBerikut >= 7 && !c.endingTerakhir) {
    entri.push('Langkah berikutnya: Hari Penilaian di plaza Gerbang. Penilai akan berkeliling melihat keadaan sekolah.')
  }
  if (entri.length === 0) entri.push('Cerita sudah dimulai. Selesaikan Bab 1 di gerbang.')
  return entri
}

/** Lencana kebiasaan nyata: keenam pin (didapat atau belum) beserta
 * cara mendapatkannya yang jelas, plus lencana ending. */
export interface LencanaKebiasaanHidup {
  id: string
  judul: string
  kebiasaan: string
  cara: string
  didapat: boolean
}

const PIN_KEBIASAAN: Record<number, { judul: string; kebiasaan: string }> = {
  1: { judul: 'Pin kenangan Gerbang', kebiasaan: 'Pungut satu sampah di jalanmu hari ini, walau bukan sampahmu.' },
  2: { judul: 'Pin kenangan Kantin', kebiasaan: 'Pilah sampahmu ke bak yang benar hari ini, dan bawa tumbler sendiri.' },
  3: { judul: 'Pin kenangan Pos Maggot', kebiasaan: 'Coba satu cara baru mengurangi sampah minggu ini, lalu ceritakan ke satu teman.' },
  4: { judul: 'Pin kenangan Kebun', kebiasaan: 'Siram atau rawat satu tanaman di sekolah atau rumah hari ini.' },
  5: { judul: 'Pin kenangan Taman dan keran', kebiasaan: 'Tutup keran rapat-rapat dan laporkan satu keran bocor yang kamu temukan.' },
  6: { judul: 'Pin kenangan Kelas dan gerbang malam', kebiasaan: 'Matikan satu lampu atau kipas yang tidak dipakai hari ini.' },
}

export function lencanaKebiasaanHidup(
  c: CeritaBaruSave | undefined,
): LencanaKebiasaanHidup[] {
  const hasil: LencanaKebiasaanHidup[] = []
  for (let bab = 1; bab <= 6; bab++) {
    const info = PIN_KEBIASAAN[bab] as { judul: string; kebiasaan: string }
    const idPin = bab === 1 ? 'gerbang' : (ASPEK_BAB[bab] as string)
    const didapat = (c?.pin ?? []).includes(idPin)
    hasil.push({
      id: `pin-bab${bab}`,
      judul: info.judul,
      kebiasaan: info.kebiasaan,
      cara: didapat
        ? `Didapat karena Bab ${bab} ${BAB_HIDUP[bab]?.judul ?? ''} kamu bereskan sungguhan.`
        : `Cara dapat: selesaikan Bab ${bab} ${BAB_HIDUP[bab]?.judul ?? ''} dengan membereskan ${BAB_HIDUP[bab]?.pekerjaan ?? 'pekerjaannya'} sungguhan, bukan jalan pintas dan bukan ditunda.`,
      didapat,
    })
  }
  const endingPunya = c?.endingDidapat ?? []
  hasil.push({
    id: 'lencana-ending',
    judul: 'Lencana ending cerita',
    kebiasaan: 'Ceritakan satu kebiasaan baikmu ke satu teman minggu ini.',
    cara:
      endingPunya.length > 0
        ? `Didapat dari Hari Penilaian (${endingPunya.length} dari ${ENDING_BARU.length} ending terkumpul di Galeri Ending). Ending lain memberi lencananya sendiri.`
        : 'Cara dapat: selesaikan enam bab, lalu lewati Hari Penilaian. Setiap ending yang kamu dapat memberi lencananya sendiri di Galeri Ending.',
    didapat: endingPunya.length > 0,
  })
  return hasil
}

/** Ringkasan progres untuk Peta Bab: hitungan milik pemain sendiri
 * dan langkah berikutnya, tanpa angka aspek/syarat ending. */
export function ringkasanProgresHidup(c: CeritaBaruSave | undefined): {
  baris: string[]
  langkahBerikut: string
} {
  const babSelesai = c?.babSelesai.length ?? 0
  const tambahan = c?.misiTambahanSelesai.length ?? 0
  const sekutu = (c?.sekutu ?? []).map(namaSekutuHidup)
  const pin = c?.pin.length ?? 0
  const baris = [
    `Bab selesai: ${babSelesai} dari 6 · Misi tambahan: ${tambahan} dari ${MISI_TAMBAHAN_BARU.length}`,
    sekutu.length > 0
      ? `Sekutu yang sudah ikut (${sekutu.length}): ${sekutu.join(', ')}`
      : 'Belum ada sekutu yang diajak. Tiap bab ada satu warga sekolah yang bisa diajak.',
    pin > 0
      ? `Pin kenangan di tas: ${pin}. Pin didapat hanya bila bab dibereskan sungguhan.`
      : 'Belum ada pin kenangan. Pin didapat hanya bila bab dibereskan sungguhan.',
  ]
  let langkahBerikut: string
  const babBerikut = c?.babBerikut ?? 1
  if (babBerikut >= 1 && babBerikut <= 6) {
    const berikut = BAB_HIDUP[babBerikut]
    langkahBerikut = berikut
      ? `Langkah berikutnya: Bab ${babBerikut} ${berikut.judul} di ${berikut.tempat}. Berjalanlah ke titiknya di peta sekolah, atau ketuk "Ke titik bab" di bawah.`
      : 'Langkah berikutnya: bab berikutnya di peta sekolah.'
  } else if (!c?.endingTerakhir) {
    langkahBerikut = 'Langkah berikutnya: Hari Penilaian di plaza Gerbang. Penilai berkeliling; ending mengikuti pilihanmu selama ini.'
  } else {
    langkahBerikut = 'Cerita sudah sampai Hari Penilaian. Buka Galeri Ending untuk melihat ending yang terkumpul atau mengulang dari bab tertentu.'
  }
  return { baris, langkahBerikut }
}

/** Penjelasan keadaan satu aspek di Papan Kondisi, mengikuti kondisi
 * kasarnya (kumuh/biasa/asri) dan bab yang menggerakkannya. Tanpa
 * angka dan tanpa syarat ending. */
export function penjelasanKondisiHidup(
  aspekId: AspekId,
  kondisi: 'kumuh' | 'biasa' | 'asri',
  c: CeritaBaruSave | undefined,
): string {
  const bab = Number(
    Object.entries(ASPEK_BAB).find(([, aspek]) => aspek === aspekId)?.[0] ?? 0,
  )
  const info = BAB_HIDUP[bab]
  const keputusan = c && bab > 0 ? pilihanBab(c, bab, 'keputusan') : undefined
  const sebab =
    keputusan === 'beresin'
      ? `Bab ${bab} dibereskan sungguhan, dan itu terasa di sini.`
      : keputusan === 'pintas'
        ? `Bab ${bab} diambil jalan pintasnya; permukaannya rapi, keadaannya belum tentu.`
        : keputusan === 'nanti'
          ? `Bab ${bab} ditunda, jadi tempat ini masih menunggu.`
          : bab > 0
            ? `Bab ${bab} ${info?.judul ?? ''} di ${info?.tempat ?? 'sekolah'} yang paling menggerakkan keadaan ini.`
            : ''
  const rasa =
    kondisi === 'asri'
      ? 'Kelihatan terawat dan enak dilihat.'
      : kondisi === 'biasa'
        ? 'Tidak parah, tapi belum terawat sungguhan.'
        : 'Kelihatan kumuh dan menunggu dibereskan.'
  return `${rasa} ${sebab}`.trim()
}

/**
 * Hubungan enam aspek dengan 4 Pilar Adiwiyata untuk Ensiklopedia.
 * Ini penjelasan hubungan di dalam game (perilaku aspek mengisi pilar
 * program), bukan fakta resmi baru: pilarnya kebijakan, kurikulum,
 * kegiatan partisipatif, dan pengelolaan sarana.
 */
export const HUBUNGAN_ASPEK_PILAR: Record<
  AspekId,
  { pilar: string; penjelasan: string; godaanTerkunci: string }
> = {
  bersih: {
    pilar: 'Pengelolaan sarana + kegiatan partisipatif',
    penjelasan:
      'Saluran, toilet, dan halaman adalah sarana sekolah (pilar pengelolaan sarana), tetapi yang menjaganya tetap bersih adalah kebiasaan warga sekolah (pilar kegiatan partisipatif).',
    godaanTerkunci: 'Kenapa genangan gerbang tidak surut padahal hujannya sudah berhenti?',
  },
  sampah: {
    pilar: 'Kebijakan + kegiatan partisipatif',
    penjelasan:
      'Aturan memilah dan membawa tumbler adalah kebijakan sekolah (pilar kebijakan); memilahnya tiap hari di kantin adalah kegiatan partisipatifnya.',
    godaanTerkunci: 'Sampah yang tercampur dan kotor, kenapa sulit sekali didaur ulang?',
  },
  inovasi: {
    pilar: 'Kurikulum + kegiatan partisipatif',
    penjelasan:
      'Mencoba cara baru seperti maggot BSF lahir dari belajar (pilar kurikulum) lalu dikerjakan bersama warga sekolah (pilar kegiatan partisipatif).',
    godaanTerkunci: 'Sisa makanan kantin bisa berubah jadi apa selain sampah?',
  },
  hijau: {
    pilar: 'Pengelolaan sarana + kegiatan partisipatif',
    penjelasan:
      'Kebun dan pohon adalah sarana hijau sekolah (pilar pengelolaan sarana); menyiram dan merawatnya tiap hari adalah kegiatan partisipatifnya.',
    godaanTerkunci: 'Menanam itu mudah. Lalu kenapa banyak tanaman sekolah tetap layu?',
  },
  air: {
    pilar: 'Pengelolaan sarana + kebijakan',
    penjelasan:
      'Keran, toren, dan tampungan air hujan adalah sarana (pilar pengelolaan sarana); aturan memakai air secukupnya adalah kebijakannya (pilar kebijakan).',
    godaanTerkunci: 'Satu keran menetes pelan, seberapa banyak air yang hilang?',
  },
  energi: {
    pilar: 'Pengelolaan sarana + kebijakan',
    penjelasan:
      'Lampu, kipas, dan panel surya adalah sarana (pilar pengelolaan sarana); aturan mematikan yang tidak dipakai adalah kebijakannya (pilar kebijakan).',
    godaanTerkunci: 'Hemat energi tanpa membuat sekolah gelap dan tidak aman, bisa tidak?',
  },
}
