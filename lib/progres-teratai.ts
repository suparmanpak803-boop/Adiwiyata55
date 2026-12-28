// Tahap 2 desain SubQ (28 Des 2026): teratai mekar sebagai progres
// laporan terverifikasi. Angka yang ditampilkan publik hanya agregat
// nyata dari database: serah terima piket yang sudah diverifikasi
// guru dan catatan timbangan 30 hari terakhir. Tanpa data pribadi.
// Bila database tidak terjangkau, kembalikan null dan bagian ini
// tidak ditampilkan, jangan mengarang angka.
import { pool } from '@/lib/db'

export type ProgresTeratai = {
  piketTerverifikasi: number
  timbangan30Hari: number
}

export async function getProgresTeratai(): Promise<ProgresTeratai | null> {
  try {
    const hasil = await pool.query<{ piket: string; timbangan: string }>(`
      SELECT
        (SELECT count(*) FROM public.piket_serah_terima WHERE status = 'terverifikasi') AS piket,
        (SELECT count(*) FROM public.timbangan_bak WHERE tanggal >= CURRENT_DATE - 30) AS timbangan
    `)
    const baris = hasil.rows[0]
    if (!baris) return null
    return {
      piketTerverifikasi: Number(baris.piket) || 0,
      timbangan30Hari: Number(baris.timbangan) || 0,
    }
  } catch {
    return null
  }
}
