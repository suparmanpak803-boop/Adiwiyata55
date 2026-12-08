// Nama tampilan di portal: nilai yang disimpan di kolom
// public.adiwiyata_user_roles.nama_tampilan (dibuat lewat migrasi gabungan
// di lib/migrations-sql.ts, sama seperti foto_profil).
//
// Nilainya:
//   null              -> belum diatur (portal memakai nama akun)
//   '<nama>'          -> nama tampilan, tampil di semua perangkat
//
// Nama lama per-perangkat (localStorage 'adiwiyata-nama-tampilan-v1')
// TIDAK dimigrasi: yang berlaku adalah nama akun bila belum pernah
// diatur di sini.
import { pool } from '@/lib/db'

export const NAMA_TAMPILAN_MIN = 1
export const NAMA_TAMPILAN_MAX = 60

// Simpan nama tampilan untuk pengguna sendiri. Upsert supaya baris
// peran yang belum ada ikut dibuat sebagai pengunjung (pola yang sama
// dengan saveKelasProfil dan simpanFotoProfil).
// Self-healing: bila kolom nama_tampilan belum ada di DB produksi (admin
// belum mengetuk "Perbaiki tabel yang hilang"), kolom dibuat dulu lalu
// simpan diulang sekali — fitur langsung jalan setelah deploy tanpa
// menunggu langkah admin.
export async function simpanNamaTampilan(userId: string, value: string): Promise<boolean> {
  const sql = `INSERT INTO public.adiwiyata_user_roles (user_id, role, nama_tampilan)
     VALUES ($1, 'visitor', $2)
     ON CONFLICT (user_id) DO UPDATE SET nama_tampilan = EXCLUDED.nama_tampilan, updated_at = NOW()`
  try {
    await pool.query(sql, [userId, value])
    return true
  } catch (error) {
    if (error instanceof Error && 'code' in error && (error as { code?: unknown }).code === '42703') {
      try {
        await pool.query(`ALTER TABLE public.adiwiyata_user_roles ADD COLUMN IF NOT EXISTS nama_tampilan text`)
        await pool.query(sql, [userId, value])
        return true
      } catch (retryError) {
        console.error('[nama-tampilan] gagal menyimpan setelah membuat kolom:', retryError)
        return false
      }
    }
    console.error('[nama-tampilan] gagal menyimpan:', error)
    return false
  }
}
