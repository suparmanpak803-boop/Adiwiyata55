// Foto profil di B2: nilai yang disimpan di kolom
// public.adiwiyata_user_roles.foto_profil (dibuat lewat migrasi gabungan
// di lib/migrations-sql.ts, sama seperti nomor_absen dan jenis_pengguna).
//
// Nilainya salah satu dari:
//   null              -> belum ada foto (tampil inisial nama)
//   'preset:<id>'     -> avatar preset SVG (daun/tumbler/bumi/siswa)
//   'foto-profil/...' -> kunci objek foto di bucket B2 (privat)
//
// Klien mengirim foto yang SUDAH dipotong 256x256 JPEG di perangkat
// (seperti sebelumnya), jadi server hanya perlu menyimpan bytes-nya.
import { pool } from '@/lib/db'

export const FOTO_PROFIL_MAX_BYTES = 2 * 1024 * 1024
export const FOTO_PROFIL_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp']
export const FOTO_PROFIL_PREFIX = 'foto-profil/'

export function isPresetFoto(value: string | null | undefined): value is `preset:${string}` {
  return typeof value === 'string' && value.startsWith('preset:')
}

export function isB2FotoKey(value: string | null | undefined): value is string {
  return typeof value === 'string' && value.startsWith(FOTO_PROFIL_PREFIX)
}

// Kunci objek yang valid: foto-profil/<uuid pengguna>/<32 hex>.jpg
// Pola ketat supaya kunci dari DB tidak bisa dipakai mengambil objek lain.
export function isValidB2FotoKey(value: string): boolean {
  return /^foto-profil\/[0-9a-f-]{36}\/[0-9a-f]{32}\.jpg$/.test(value)
}

// Simpan nilai foto profil untuk pengguna sendiri. Upsert supaya baris
// peran yang belum ada ikut dibuat sebagai pengunjung (pola yang sama
// dengan saveKelasProfil).
// Self-healing: bila kolom foto_profil belum ada di DB produksi (admin
// belum mengetuk "Perbaiki tabel yang hilang"), kolom dibuat dulu lalu
// simpan diulang sekali — fitur langsung jalan setelah deploy tanpa
// menunggu langkah admin.
export async function simpanFotoProfil(userId: string, value: string | null): Promise<boolean> {
  const sql = `INSERT INTO public.adiwiyata_user_roles (user_id, role, foto_profil)
     VALUES ($1, 'visitor', $2)
     ON CONFLICT (user_id) DO UPDATE SET foto_profil = EXCLUDED.foto_profil, updated_at = NOW()`
  try {
    await pool.query(sql, [userId, value])
    return true
  } catch (error) {
    if (error instanceof Error && 'code' in error && (error as { code?: unknown }).code === '42703') {
      try {
        await pool.query(`ALTER TABLE public.adiwiyata_user_roles ADD COLUMN IF NOT EXISTS foto_profil text`)
        await pool.query(sql, [userId, value])
        return true
      } catch (retryError) {
        console.error('[foto-profil] gagal menyimpan setelah membuat kolom:', retryError)
        return false
      }
    }
    console.error('[foto-profil] gagal menyimpan:', error)
    return false
  }
}
