// Logika murni fitur "Tambah petugas massal" (panel Akses Pengguna).
// Sengaja tanpa dependensi server supaya bisa diuji lokal tanpa login:
// normalisasi email + pemetaan hasil per akun hidup di sini, dipakai
// server action (app/actions/admin-users.ts) dan komponen klien
// (components/adiwiyata/admin-user-management.tsx).

export const BULK_PETUGAS_MAX_EMAILS = 100

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const TANGGAL_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const HARI_PATTERN = /^(\d+)\s*hari$/i
const ANGKA_PATTERN = /^\d+$/
// Durasi terpanjang yang diterima: 10 tahun (3650 hari).
const MAX_DURASI_HARI = 3650

export type BulkPetugasEmails = { valid: string[]; invalid: string[] }

/** Peran yang bisa diminta lewat satu baris bulk. */
export type BulkPetugasPeran = 'petugas' | 'admin'

/** Durasi per baris, masih terstruktur (belum diselesaikan ke tanggal):
 *  - hari: N hari dihitung dari tanggal pemrosesan (WIB)
 *  - tanggal: tanggal kalender YYYY-MM-DD apa adanya
 *  - tidakAda: memakai tanggal global kiriman (atau tidak dibatasi). */
export type BulkPetugasDurasi =
  | { jenis: 'hari'; jumlah: number }
  | { jenis: 'tanggal'; tanggal: string }
  | { jenis: 'tidakAda' }

export type BulkPetugasBaris = {
  email: string
  peran: BulkPetugasPeran
  durasi: BulkPetugasDurasi
}

export type BulkPetugasBarisTidakValid = { baris: string; alasan: string }

export type BulkPetugasParsed = {
  baris: BulkPetugasBaris[]
  tidakValid: BulkPetugasBarisTidakValid[]
}

function parsePeran(raw: string): { ok: true; peran: BulkPetugasPeran } | { ok: false; alasan: string } {
  const peran = raw.trim().toLowerCase()
  if (!peran || peran === 'petugas' || peran === 'officer') return { ok: true, peran: 'petugas' }
  if (peran === 'admin') return { ok: true, peran: 'admin' }
  return { ok: false, alasan: 'peran tidak dikenal — isi admin atau petugas' }
}

function parseDurasi(raw: string): { ok: true; durasi: BulkPetugasDurasi } | { ok: false; alasan: string } {
  const durasi = raw.trim()
  if (!durasi) return { ok: true, durasi: { jenis: 'tidakAda' } }
  if (TANGGAL_PATTERN.test(durasi)) {
    const parsed = new Date(`${durasi}T00:00:00.000Z`)
    if (!Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === durasi) {
      return { ok: true, durasi: { jenis: 'tanggal', tanggal: durasi } }
    }
    return { ok: false, alasan: 'durasi tidak valid' }
  }
  const hariMatch = HARI_PATTERN.exec(durasi)
  if (hariMatch || ANGKA_PATTERN.test(durasi)) {
    const jumlah = Number(hariMatch ? hariMatch[1] : durasi)
    if (jumlah > MAX_DURASI_HARI) return { ok: false, alasan: 'durasi terlalu panjang' }
    return { ok: true, durasi: { jenis: 'hari', jumlah } }
  }
  return { ok: false, alasan: 'durasi tidak valid' }
}

/** Parse daftar bulk format `email|peran|durasi`, satu baris satu akun.
 *  - Pemisah `|`; tiap bagian di-trim; lebih dari 3 bagian = tidak valid.
 *  - Email wajib lolos regex yang sama seperti sebelumnya, huruf kecil.
 *  - Peran kosong = petugas; `officer` = petugas; selain admin/petugas
 *    = tidak valid. Huruf besar/kecil bebas.
 *  - Durasi kosong = tidak ada (pakai tanggal global); angka saja atau
 *    `N hari` = N hari; `YYYY-MM-DD` yang merupakan tanggal kalender
 *    asli = tanggal itu; selebihnya tidak valid. Maksimal 3650 hari.
 *  - Dedupe by email, kemunculan pertama menang: baris pertama yang
 *    memakai suatu email "memiliki" email itu walau barisnya tidak
 *    valid (sama seperti parseBulkEmails lama); duplikat berikutnya
 *    dilewati diam-diam.
 *  - Baris tidak valid dilaporkan per baris dengan alasan, baris lain
 *    tetap diproses — satu baris rusak tidak menggagalkan kiriman. */
export function parseBulkPetugasRows(raw: string): BulkPetugasParsed {
  const seen = new Set<string>()
  const baris: BulkPetugasBaris[] = []
  const tidakValid: BulkPetugasBarisTidakValid[] = []
  for (const line of (raw ?? '').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed) continue
    const parts = trimmed.split('|')
    const email = parts[0].trim().toLowerCase()
    if (seen.has(email)) continue
    seen.add(email)
    if (parts.length > 3) {
      tidakValid.push({ baris: trimmed, alasan: 'format baris tidak valid' })
      continue
    }
    if (!EMAIL_PATTERN.test(email)) {
      tidakValid.push({ baris: trimmed, alasan: 'Format email tidak valid.' })
      continue
    }
    const peran = parsePeran(parts[1] ?? '')
    if (!peran.ok) {
      tidakValid.push({ baris: trimmed, alasan: peran.alasan })
      continue
    }
    const durasi = parseDurasi(parts[2] ?? '')
    if (!durasi.ok) {
      tidakValid.push({ baris: trimmed, alasan: durasi.alasan })
      continue
    }
    baris.push({ email, peran: peran.peran, durasi: durasi.durasi })
  }
  return { baris, tidakValid }
}

/** Normalisasi daftar email: trim, huruf kecil, dedupe, buang baris kosong.
 *  Email berformat tidak valid dikembalikan terpisah supaya dilaporkan
 *  per baris, bukan menggagalkan seluruh kiriman. Diimplementasikan di
 *  atas parseBulkPetugasRows supaya aturannya tidak bercabang: baris
 *  berformat `email|peran|durasi` yang valid ikut terhitung sebagai
 *  email valid di sini. */
export function parseBulkEmails(raw: string): BulkPetugasEmails {
  const { baris, tidakValid } = parseBulkPetugasRows(raw)
  return { valid: baris.map((row) => row.email), invalid: tidakValid.map((item) => item.baris) }
}

/** Selesaikan durasi menjadi tanggal berakhir YYYY-MM-DD.
 *  `hariIni` adalah tanggal hari ini dalam WIB (format YYYY-MM-DD) dan
 *  diterima sebagai parameter supaya fungsi ini tetap murni dan bisa
 *  diuji tanpa bergantung pada jam mesin. `tidakAda` = null (pemanggil
 *  memakai tanggal global kiriman, atau tidak dibatasi). */
export function resolveBulkDurasi(durasi: BulkPetugasDurasi, hariIni: string): string | null {
  if (durasi.jenis === 'tidakAda') return null
  if (durasi.jenis === 'tanggal') return durasi.tanggal
  const base = new Date(`${hariIni}T00:00:00.000Z`).getTime()
  return new Date(base + durasi.jumlah * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

/** Peran DB apa adanya (null = belum ada baris peran). */
export type BulkTargetRole = 'admin' | 'officer' | 'visitor' | null

export type BulkTargetOutcome = 'ditambahkan' | 'diperbarui' | 'dilewati'

/** Aturan yang sama dengan server action, dengan peran yang diminta:
 *  - Akun sendiri selalu dilewati, peran apa pun yang diminta.
 *  - Admin lain tidak pernah diturunkan: diminta petugas -> dilewati
 *    (alasan lama); diminta admin -> dilewati ("Akun sudah Admin.").
 *  - Officer yang diminta admin diperbarui (promosi); officer yang
 *    diminta petugas diperbarui seperti semula.
 *  - Sisanya (visitor / belum ada baris peran) ditambahkan dengan
 *    peran yang diminta. */
export function classifyBulkTarget(
  target: { id: string; role: BulkTargetRole },
  actorId: string,
  diminta: BulkPetugasPeran,
): { outcome: BulkTargetOutcome; reason: string | null } {
  if (target.id === actorId) {
    return { outcome: 'dilewati', reason: 'Akun admin yang sedang login tidak diubah.' }
  }
  if (target.role === 'admin') {
    if (diminta === 'admin') {
      return { outcome: 'dilewati', reason: 'Akun sudah Admin.' }
    }
    return { outcome: 'dilewati', reason: 'Akun admin lain tidak diubah menjadi petugas.' }
  }
  if (target.role === 'officer') {
    return { outcome: 'diperbarui', reason: null }
  }
  return { outcome: 'ditambahkan', reason: null }
}

export type BulkSummary = {
  ditambahkan: number
  diperbarui: number
  dilewati: number
  tidakDitemukan: number
  gagal: number
}

export function emptyBulkSummary(): BulkSummary {
  return { ditambahkan: 0, diperbarui: 0, dilewati: 0, tidakDitemukan: 0, gagal: 0 }
}
