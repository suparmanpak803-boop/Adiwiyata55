// Tema gelap/terang di portal: nilai yang disimpan di kolom
// public.adiwiyata_user_roles.tema (dibuat lewat migrasi gabungan
// di lib/migrations-sql.ts, sama seperti nama_tampilan).
//
// Nilainya:
//   null     -> belum diatur (portal memakai preferensi perangkat)
//   'gelap'  -> tema gelap di semua perangkat
//   'terang' -> tema terang di semua perangkat
import { pool } from '@/lib/db'

export type TemaAkun = 'gelap' | 'terang'

// Simpan tema untuk pengguna sendiri. Upsert supaya baris peran yang
// belum ada ikut dibuat sebagai pengunjung (pola yang sama dengan
// simpanNamaTampilan).
// Self-healing: bila kolom tema belum ada di DB produksi (admin belum
// mengetuk "Perbaiki tabel yang hilang"), kolom dibuat dulu lalu simpan
// diulang sekali — fitur langsung jalan setelah deploy tanpa menunggu
// langkah admin.
export async function simpanTema(userId: string, value: TemaAkun): Promise<boolean> {
  const sql = `INSERT INTO public.adiwiyata_user_roles (user_id, role, tema)
     VALUES ($1, 'visitor', $2)
     ON CONFLICT (user_id) DO UPDATE SET tema = EXCLUDED.tema, updated_at = NOW()`
  try {
    await pool.query(sql, [userId, value])
    return true
  } catch (error) {
    if (error instanceof Error && 'code' in error && (error as { code?: unknown }).code === '42703') {
      try {
        await pool.query(`ALTER TABLE public.adiwiyata_user_roles ADD COLUMN IF NOT EXISTS tema text`)
        await pool.query(sql, [userId, value])
        return true
      } catch (retryError) {
        console.error('[tema] gagal menyimpan setelah membuat kolom:', retryError)
        return false
      }
    }
    console.error('[tema] gagal menyimpan:', error)
    return false
  }
}
