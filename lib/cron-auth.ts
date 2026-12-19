// Autentikasi endpoint cron dan unduhan cadangan/arsip.
//
// Pemisahan kunci (audit 18 Des 2026, diperketat audit 20 Des 2026
// temuan 5): unduhan cadangan dan arsip Excel memakai BACKUP_SECRET
// tersendiri, supaya bocornya kunci pemicu cron tidak otomatis
// membuka unduhan data.
//
// Aturan penerimaan kunci unduhan:
// - BACKUP_SECRET terisi (minimal 32 karakter): HANYA kunci itu yang
//   diterima. CRON_SECRET lama TIDAK lagi membuka unduhan — inilah
//   pencabutan kunci lama, dan pemicunya adalah admin mengisi
//   BACKUP_SECRET + mengarahkan pekerjaan terjadwal pengunduh ke
//   kunci baru. Selama BACKUP_SECRET belum terisi, CRON_SECRET masih
//   diterima supaya cadangan yang sudah jalan tidak putus sebelum
//   rotasi selesai; pemakaiannya dicatat (legacy_key_used).
// - BACKUP_SECRET terisi tetapi terlalu pendek (< 32 karakter):
//   semua unduhan ditolak (fail-closed) — kunci lemah tidak boleh
//   diam-diam menjadi jalan masuk, dan tidak ada jatuh kembali ke
//   kunci lama.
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
 * Unduhan cadangan/arsip: BACKUP_SECRET bila terisi (dan saat itu
 * CRON_SECRET lama dicabut untuk unduhan); CRON_SECRET hanya selama
 * BACKUP_SECRET belum terisi sama sekali (masa rotasi).
 */
export function tokenUnduhanValid(header: string | null): boolean {
  const backupSecret = process.env.BACKUP_SECRET?.trim()
  if (backupSecret) {
    if (backupSecret.length < 32) {
      console.error('[cron-auth] BACKUP_SECRET terisi tetapi kurang dari 32 karakter — unduhan ditolak (fail-closed).')
      return false
    }
    return cocok(header, backupSecret)
  }
  if (cocok(header, process.env.CRON_SECRET)) {
    console.warn('[cron-auth] unduhan memakai CRON_SECRET lama (legacy_key_used) — isi BACKUP_SECRET untuk mencabutnya.')
    return true
  }
  return false
}
