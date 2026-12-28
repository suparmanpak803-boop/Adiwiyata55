// Tahun lulus per akun + penanda sudah dianonimkan (jalur
// anonimisasi lulusan, 28 Des 2026).
//
// Kebijakan /privasi: data lulusan dianonimkan 12 bulan sesudah
// lulus. Sebelum berkas ini, aplikasi tidak menyimpan tahun lulus
// per akun sehingga tidak ada dasar aman menentukan calonnya
// (lib/retensi-privasi.ts menolak menebak dari kelas). Kolom aditif:
//
//   ALTER TABLE public.adiwiyata_user_roles
//     ADD COLUMN IF NOT EXISTS tahun_lulus smallint
//       CHECK (tahun_lulus IS NULL OR tahun_lulus BETWEEN 1980 AND 2100);
//   ALTER TABLE public.adiwiyata_user_roles
//     ADD COLUMN IF NOT EXISTS dianonimkan_pada timestamptz;
//
// tahun_lulus diisi admin per akun (panel Akses Pengguna) atau
// dicatat otomatis rollover tahun ajaran saat lulusan XII diputus
// dari kelasnya (hanya bila masih kosong). dianonimkan_pada diisi
// anonimkanAkun() supaya akun yang sudah dianonimkan tidak muncul
// lagi sebagai calon; tahun_lulus sengaja dipertahankan sesudah
// anonimisasi sebagai catatan tahun angkatan, bukan identitas.
//
// Rollback: DROP COLUMN tahun_lulus, DROP COLUMN dianonimkan_pada
// (perilaku kembali seperti sebelum jalur ini; tidak ada data lain
// yang berubah). Kolom dibuat sendiri (self-healing, pola
// nama_penuh_opt_in/foto_profil) sekali per instance server;
// kegagalan membuat kolom membuat fitur lulusan menolak jalan
// (gagal tertutup), bukan menebak calon dari data lain. Sesudah RLS
// Opsi A, DDL ini berhenti bekerja: kolom dibuat lewat SQL Editor
// dari db/migrations/0011_tahun_lulus.sql (lihat paket RLS).
//
// Definisi 12 bulan ada di lib/lulusan-anonimisasi-shared.ts.
import { pool } from '@/lib/db'
import { catatAudit } from '@/lib/audit-log'
import { TAHUN_LULUS_MIN, tahunLulusMaks } from '@/lib/lulusan-anonimisasi-shared'

let ensurePromise: Promise<boolean> | null = null

export function ensureKolomTahunLulus(): Promise<boolean> {
  if (!ensurePromise) {
    ensurePromise = (async () => {
      await pool.query(
        `ALTER TABLE public.adiwiyata_user_roles
           ADD COLUMN IF NOT EXISTS tahun_lulus smallint
             CHECK (tahun_lulus IS NULL OR tahun_lulus BETWEEN 1980 AND 2100)`,
      )
      await pool.query(
        `ALTER TABLE public.adiwiyata_user_roles
           ADD COLUMN IF NOT EXISTS dianonimkan_pada timestamptz`,
      )
      await pool.query(
        `CREATE INDEX IF NOT EXISTS adiwiyata_user_roles_tahun_lulus_idx
           ON public.adiwiyata_user_roles (tahun_lulus)
           WHERE tahun_lulus IS NOT NULL AND dianonimkan_pada IS NULL`,
      )
      return true
    })().catch((error) => {
      console.error('[tahun-lulus] gagal memastikan kolom tahun_lulus/dianonimkan_pada:', error)
      ensurePromise = null
      return false
    })
  }
  return ensurePromise
}

export type HasilValidasiTahunLulus =
  | { ok: true; tahun: number | null }
  | { ok: false; error: string }

// Nilai kosong (null / string kosong) berarti mengosongkan catatan.
// Selain itu wajib bilangan bulat dalam rentang masuk akal; string
// angka diterima karena isian formulir admin berbentuk teks.
export function validasiTahunLulus(value: unknown, sekarang: Date = new Date()): HasilValidasiTahunLulus {
  if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) {
    return { ok: true, tahun: null }
  }
  const angka = typeof value === 'number' ? value : typeof value === 'string' && /^\d{4}$/.test(value.trim()) ? Number(value.trim()) : NaN
  const maks = tahunLulusMaks(sekarang)
  if (!Number.isInteger(angka) || angka < TAHUN_LULUS_MIN || angka > maks) {
    return { ok: false, error: `Tahun lulus harus bilangan ${TAHUN_LULUS_MIN} sampai ${maks}, atau kosongkan untuk menghapus catatan.` }
  }
  return { ok: true, tahun: angka }
}

export class TahunLulusError extends Error {}

// Menulis tahun lulus satu akun. Hanya dipanggil dari endpoint admin
// (otorisasi + batas laju di sana). Baris peran dibuat bila belum ada
// (peran pengunjung, pola setJenisPengguna) supaya akun yang belum
// pernah diberi peran tetap bisa dicatat tahun lulusnya. Peran, kelas,
// dan jenis pengguna tidak diubah. Tercatat di audit log tanpa email.
export async function setTahunLulus(
  actorId: string,
  targetUserId: string,
  tahun: number | null,
): Promise<{ lama: number | null; baru: number | null }> {
  if (!(await ensureKolomTahunLulus())) {
    throw new TahunLulusError('Kolom tahun lulus belum siap di database. Coba lagi nanti atau hubungi pengelola teknis.')
  }
  const target = await pool.query<{ id: string; role: string | null; tahun_lulus: number | null }>(
    `SELECT u.id::text AS id, r.role, r.tahun_lulus
       FROM neon_auth."user" u
       LEFT JOIN public.adiwiyata_user_roles r ON r.user_id = u.id
      WHERE u.id = $1::uuid LIMIT 1`,
    [targetUserId],
  )
  const row = target.rows[0]
  if (!row) throw new TahunLulusError('Akun tidak ditemukan. Muat ulang halaman lalu coba lagi.')
  const lama = row.tahun_lulus ?? null
  await pool.query(
    `INSERT INTO public.adiwiyata_user_roles (user_id, role, tahun_lulus, updated_at)
     VALUES ($1::uuid, $2, $3, now())
     ON CONFLICT (user_id) DO UPDATE SET tahun_lulus = EXCLUDED.tahun_lulus, updated_at = now()`,
    [targetUserId, row.role ?? 'visitor', tahun],
  )
  await catatAudit(actorId, 'tahun_lulus_ubah', { targetUserId, lama, baru: tahun })
  return { lama, baru: tahun }
}
