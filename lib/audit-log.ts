// Jejak audit aktivitas sensitif (temuan audit 15 & 20, 20 Des 2026).
// Menulis ke public.log_aktivitas yang sudah ada (actor_id, aksi,
// detail jsonb). Best-effort: kegagalan menulis log tidak menggagalkan
// aksi utama yang sudah tersimpan, tetapi dicatat ke console server
// supaya tidak hilang diam-diam. Detail tidak boleh berisi rahasia,
// kata sandi, token, atau email orang lain — cukup id target dan
// nilai lama/baru yang relevan (peran, kelas, angka setoran, alasan).
import { pool } from '@/lib/db'

export async function catatAudit(actorId: string, aksi: string, detail: Record<string, unknown>): Promise<void> {
  try {
    await pool.query(
      `INSERT INTO public.log_aktivitas (actor_id, aksi, detail) VALUES ($1, $2, $3::jsonb)`,
      [actorId, aksi, JSON.stringify(detail)],
    )
  } catch (error) {
    console.error(`[audit-log] gagal mencatat aksi ${aksi}:`, error)
  }
}
