// Kebijakan kata sandi Adiwiyata55 — SATU sumber aturan untuk klien
// (meter kekuatan di components/auth-password-field.tsx) dan server
// (proxy auth app/api/auth/[...path]/route.ts). Aturan "Kuat" yang
// sama di kedua sisi: minimal 12 karakter, ada angka, ada simbol,
// dan tidak ditemukan di data kebocoran.
//
// Cek kebocoran memakai k-anonymity Have I Been Pwned: hanya 5
// karakter pertama hash SHA-1 kata sandi yang dikirim ke
// api.pwnedpasswords.com; sisa hash dicocokkan lokal. Kata sandi
// utuh dan hash utuhnya tidak pernah meninggalkan perangkat/server.
// Header Add-Padding meminta respons berpadding supaya ukuran
// respons tidak membocorkan awalan hash yang dicari.
//
// Kejujuran hasil: `bocor: null` berarti cek TIDAK berhasil
// dijalankan (jaringan/layanan gagal) — bukan berarti bersih.
// Pemanggil tidak boleh menampilkan klaim "tidak ada di kebocoran"
// untuk hasil null. Kata sandi yang jelas umum (daftar lokal di
// bawah) tetap ditolak walau layanan kebocoran tidak terjangkau,
// supaya kegagalan jaringan tidak membuka kata sandi terburuk.

export const PANJANG_MINIMUM_KATA_SANDI = 12

export interface AturanKataSandi {
  panjangCukup: boolean
  adaAngka: boolean
  adaSimbol: boolean
  /** Tiga aturan dasar terpenuhi (belum termasuk cek kebocoran). */
  dasarTerpenuhi: boolean
}

export function aturanKataSandi(kataSandi: string): AturanKataSandi {
  const panjangCukup = kataSandi.length >= PANJANG_MINIMUM_KATA_SANDI
  const adaAngka = /\d/.test(kataSandi)
  const adaSimbol = /[^A-Za-z0-9]/.test(kataSandi)
  return {
    panjangCukup,
    adaAngka,
    adaSimbol,
    dasarTerpenuhi: panjangCukup && adaAngka && adaSimbol,
  }
}

// Kata sandi umum yang selalu ditolak tanpa perlu layanan luar.
// Daftar ini BUKAN pengganti cek kebocoran sungguhan — ia hanya
// jaring pengaman saat layanan tidak terjangkau, dan pola yang
// memuat nama situs/sekolah juga ditolak karena mudah ditebak
// penyerang yang mengenal targetnya.
const KATA_SANDI_UMUM = new Set([
  'password1234!',
  'password123!',
  'password12345',
  'summer2024!!',
  'welcome2024!',
  'qwerty12345!',
  'qwerty123456',
  'iloveyou123!',
  '123456789012',
  '12345678901!',
  'abc123456789',
  'admin123456!',
  'letmein12345',
  'football123!',
  'baseball123!',
  'sunshine123!',
  'princess123!',
  'dragon123456',
  'monkey123456',
  'shadow123456',
  'superman123!',
  'trustno1!234',
])

const POLA_MUDAH_DITEBAK = [
  'password',
  'qwerty',
  'adiwiyata',
  'sman55',
  'sman-55',
  '123456',
  '654321',
  'abcdef',
  'iloveyou',
]

/** True bila kata sandi termasuk yang umum/mudah ditebak. */
export function kataSandiUmum(kataSandi: string): boolean {
  const kecil = kataSandi.toLowerCase()
  if (KATA_SANDI_UMUM.has(kecil)) return true
  return POLA_MUDAH_DITEBAK.some((pola) => kecil.includes(pola))
}

async function sha1Hex(teks: string): Promise<string> {
  const data = new TextEncoder().encode(teks)
  // Web Crypto tersedia di browser dan Node 19+ (runtime route auth).
  const digest = await crypto.subtle.digest('SHA-1', data)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()
}

export type HasilCekBocor = {
  /** true = ditemukan bocor, false = tidak ditemukan, null = cek gagal. */
  bocor: boolean | null
}

/**
 * Cek kebocoran k-anonymity ke Have I Been Pwned. Tidak pernah
 * melempar: kegagalan jaringan/layanan menghasilkan `bocor: null`.
 * `fetchImpl` bisa diisi saat uji unit.
 */
export async function cekKataSandiBocor(
  kataSandi: string,
  fetchImpl: typeof fetch = fetch,
): Promise<HasilCekBocor> {
  if (kataSandiUmum(kataSandi)) return { bocor: true }
  try {
    const hash = await sha1Hex(kataSandi)
    const awalan = hash.slice(0, 5)
    const sisa = hash.slice(5)
    const respons = await fetchImpl(`https://api.pwnedpasswords.com/range/${awalan}`, {
      headers: { 'Add-Padding': 'true' },
      signal: AbortSignal.timeout(4_000),
    })
    if (!respons.ok) return { bocor: null }
    const teks = await respons.text()
    for (const baris of teks.split('\n')) {
      const [akhiran, jumlah] = baris.trim().split(':')
      // Baris padding HIBP berjumlah 0 — bukan kebocoran sungguhan.
      if (akhiran === sisa && Number(jumlah) > 0) return { bocor: true }
    }
    return { bocor: false }
  } catch {
    return { bocor: null }
  }
}

export type HasilKebijakanKataSandi =
  | { ok: true; bocor: boolean | null }
  | { ok: false; kode: 'PASSWORD_TOO_WEAK' | 'PASSWORD_BREACHED'; pesan: string }

/**
 * Penilaian server untuk kata sandi BARU (daftar/reset/ganti):
 * aturan dasar wajib, kata sandi bocor/umum ditolak. Bila layanan
 * kebocoran tidak terjangkau (`bocor: null`) kata sandi yang lolos
 * aturan dasar + daftar lokal tetap diterima — menolak semua
 * pendaftaran/reset saat layanan luar mati mengunci pengguna sah —
 * tetapi hasilnya ditandai null supaya pemanggil mencatatnya dan
 * tidak mengklaim kata sandi terbukti bersih.
 */
export async function nilaiKataSandiBaru(
  kataSandi: unknown,
  fetchImpl: typeof fetch = fetch,
): Promise<HasilKebijakanKataSandi> {
  if (typeof kataSandi !== 'string' || !aturanKataSandi(kataSandi).dasarTerpenuhi) {
    return {
      ok: false,
      kode: 'PASSWORD_TOO_WEAK',
      pesan: 'Kata sandi harus minimal 12 karakter, memuat angka, dan memuat simbol.',
    }
  }
  const { bocor } = await cekKataSandiBocor(kataSandi, fetchImpl)
  if (bocor === true) {
    return {
      ok: false,
      kode: 'PASSWORD_BREACHED',
      pesan: 'Kata sandi ini ditemukan di data kebocoran atau terlalu umum. Pilih kata sandi lain.',
    }
  }
  return { ok: true, bocor }
}

/**
 * Indeks acak kriptografis 0..maksEksklusif-1 tanpa bias modulo
 * (rejection sampling di atas crypto.getRandomValues). Dipakai
 * generator usulan kata sandi — Math.random tidak layak untuk itu.
 */
export function indeksAcakAman(maksEksklusif: number): number {
  if (!Number.isInteger(maksEksklusif) || maksEksklusif <= 0) {
    throw new Error('Batas acak tidak valid.')
  }
  const batas = Math.floor(0x1_0000_0000 / maksEksklusif) * maksEksklusif
  const wadah = new Uint32Array(1)
  for (;;) {
    crypto.getRandomValues(wadah)
    if (wadah[0] < batas) return wadah[0] % maksEksklusif
  }
}
