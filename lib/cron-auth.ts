// Autentikasi endpoint cron dan unduhan cadangan/arsip.
//
// Pemisahan kunci (audit 18 Des 2026): unduhan cadangan dan arsip Excel
// memakai BACKUP_SECRET tersendiri bila env itu terisi, supaya bocornya
// kunci pemicu cron tidak otomatis membuka unduhan data. Selama masa
// peralihan CRON_SECRET lama tetap diterima untuk unduhan agar pekerjaan
// terjadwal yang sudah jalan tidak putus; sesudah pemanggil cadangan
// memakai BACKUP_SECRET dan CRON_SECRET dirotasi, penerimaan kunci lama
// untuk unduhan bisa dicabut.
import { createHash, timingSafeEqual } from 'node:crypto'

function cocok(header: string | null, secret: string | undefined): boolean {
  if (!secret || !header?.startsWith('Bearer ')) return false
  // Bandingkan digest SHA-256 supaya panjang kunci tidak bocor lewat
  // waktu respons (tinjauan Claude 18 Des 2026).
  const given = createHash('sha256').update(header.slice(7)).digest()
  const expected = createHash('sha256').update(secret).digest()
  return timingSafeEqual(given, expected)
}

/** Pemicu cron biasa (reset leaderboard, tahun ajaran): hanya CRON_SECRET. */
export function tokenCronValid(header: string | null): boolean {
  return cocok(header, process.env.CRON_SECRET)
}

/**
 * Unduhan cadangan/arsip: BACKUP_SECRET bila terisi; CRON_SECRET tetap
 * diterima selama peralihan. Bila BACKUP_SECRET terisi dan token yang
 * datang adalah BACKUP_SECRET, itu jalan utama yang disarankan.
 */
export function tokenUnduhanValid(header: string | null): boolean {
  if (cocok(header, process.env.BACKUP_SECRET)) return true
  if (cocok(header, process.env.CRON_SECRET)) {
    // Penanda akhir masa peralihan: catat pemakaian kunci lama tanpa
    // nilai kuncinya. Bila log ini nol selama satu siklus cadangan
    // penuh, penerimaan CRON_SECRET untuk unduhan dicabut.
    console.warn('[cron-auth] unduhan memakai CRON_SECRET lama (legacy_key_used)')
    return true
  }
  return false
}
