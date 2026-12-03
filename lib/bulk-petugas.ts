// Logika murni fitur "Tambah petugas massal" (panel Akses Pengguna).
// Sengaja tanpa dependensi server supaya bisa diuji lokal tanpa login:
// normalisasi email + pemetaan hasil per akun hidup di sini, dipakai
// server action (app/actions/admin-users.ts) dan komponen klien
// (components/adiwiyata/admin-user-management.tsx).

export const BULK_PETUGAS_MAX_EMAILS = 100

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export type BulkPetugasEmails = { valid: string[]; invalid: string[] }

/** Normalisasi daftar email: trim, huruf kecil, dedupe, buang baris kosong.
 *  Email berformat tidak valid dikembalikan terpisah supaya dilaporkan
 *  per baris, bukan menggagalkan seluruh kiriman. */
export function parseBulkEmails(raw: string): BulkPetugasEmails {
  const seen = new Set<string>()
  const valid: string[] = []
  const invalid: string[] = []
  for (const line of (raw ?? '').split(/\r?\n/)) {
    const email = line.trim().toLowerCase()
    if (!email || seen.has(email)) continue
    seen.add(email)
    if (EMAIL_PATTERN.test(email)) valid.push(email)
    else invalid.push(email)
  }
  return { valid, invalid }
}

/** Peran DB apa adanya (null = belum ada baris peran). */
export type BulkTargetRole = 'admin' | 'officer' | 'visitor' | null

export type BulkTargetOutcome = 'ditambahkan' | 'diperbarui' | 'dilewati'

/** Aturan yang sama dengan server action: admin (diri sendiri maupun
 *  admin lain) tidak pernah diubah menjadi petugas. Akun yang sudah
 *  petugas hanya diperbarui kelas + masa berlakunya; sisanya ditambahkan. */
export function classifyBulkTarget(
  target: { id: string; role: BulkTargetRole },
  actorId: string,
): { outcome: BulkTargetOutcome; reason: string | null } {
  if (target.id === actorId) {
    return { outcome: 'dilewati', reason: 'Akun admin yang sedang login tidak diubah.' }
  }
  if (target.role === 'admin') {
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
