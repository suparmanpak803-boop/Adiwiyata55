// Peringkat Koin Hijau kampanye "Apa itu Adiwiyata" — SATU fungsi baca
// bersama untuk endpoint GET /api/game/leaderboard dan tab "Kampanye"
// di portal /leaderboard, supaya keduanya tidak pernah berbeda logika.
//
// Sumber data: tabel game_saves (Fase 1) — satu baris per pengguna,
// koin + nama panggilan + hideName diambil dari kolom jsonb "save".
// Nama tampil: nama panggilan game; hideName = true -> "Anonim";
// nickname kosong -> "Pemain". Nama asli akun / email / user_id orang
// lain TIDAK PERNAH keluar dari fungsi ini.
//
// Pengaman data aneh (satu simpanan rusak tidak boleh meruntuhkan
// seluruh peringkat): koin dibaca lewat CASE — cast ::int hanya
// dijalankan bila "save"->>'coins' cocok pola angka bulat (regex);
// CASE dijamin Postgres hanya mengevaluasi cabang yang cocok, jadi
// simpanan berisi koin "abc" menghasilkan koin NULL (bukan error
// "invalid input syntax") lalu tersaring oleh BETWEEN. Nilai koin
// dibatasi 0..10.000.000 — rentang yang sama dengan validator server
// isGameSaveValid. Baris yang gagal pemeriksaan ini diam-diam tidak
// masuk peringkat (bukan error). Pengguna yang diblokir
// (diblokir_leaderboard = true) juga tidak masuk.
//
// Urutan: koin DESC; seri (koin sama) -> disimpan_pada ASC (yang duluan
// mencapai koin itu lebih dulu). Batasi 50 teratas. Peringkat sendiri
// dihitung dari query yang sama (jadi benar walau di luar 50 besar);
// bila pengguna tidak punya simpanan valid / diblokir, keduanya null.
// Peringkat dihitung tanpa window function: nomor urut dari posisi
// baris (50 besar), peringkat sendiri = 1 + jumlah baris yang
// "lebih baik" (koin lebih besar, atau koin sama tapi disimpan dulu).
import { pool } from '@/lib/db'

export type BarisPeringkatKampanye = {
  userId: string
  peringkat: number
  namaTampil: string
  koin: number
  kodeKelas: string | null
}

export type PeringkatKampanye = {
  rows: BarisPeringkatKampanye[]
  peringkatSaya: number | null
  koinSaya: number | null
}

export const KOIN_HIJAU_MAKS = 10_000_000
export const PERINGKAT_BATAS = 50

/** Kode error database "tabel belum ada" (42P01) — pemanggil mengubahnya
 *  menjadi jawaban 503 yang jujur, bukan 500. */
export function isUndefinedTable(cause: unknown): boolean {
  return (cause as { code?: string } | null)?.code === '42P01'
}

// Himpunan baris layak peringkat — dipakai ketiga query di bawah supaya
// 50 besar dan peringkat sendiri dihitung dari himpunan yang sama.
// $1 = user_id peminta (tidak dipakai semua query, tapi tetap diikat),
// $2 = filter tingkat ('X' | 'XI' | 'XII' | null).
const CTE_LAYAK = `
  WITH layak AS (
    SELECT gs.user_id::text AS user_id,
           gs.disimpan_pada AS disimpan_pada,
           r.class_name AS kode_kelas,
           CASE WHEN ("save"->>'hideName') = 'true' THEN 'Anonim'
                ELSE COALESCE(NULLIF(LEFT(TRIM("save"->>'nickname'), 20), ''), 'Pemain')
           END AS nama_tampil,
           CASE WHEN ("save"->>'coins') ~ '^-?[0-9]+$'
                THEN ("save"->>'coins')::int ELSE NULL END AS koin
      FROM public.game_saves gs
      LEFT JOIN public.adiwiyata_user_roles r ON r.user_id = gs.user_id
     WHERE COALESCE(r.diblokir_leaderboard, false) = false
       AND ($2::text IS NULL OR r.class_name LIKE $2 || '-%')
  )
`

// Koin layak peringkat: angka bulat 0..10.000.000 (NULL dari CASE di
// atas — simpanan berisi koin bukan-angka — tersaring di sini).
const KOIN_LAYAK = `koin BETWEEN 0 AND ${KOIN_HIJAU_MAKS}`

// Urutan peringkat: koin DESC, seri -> disimpan_pada ASC (yang duluan
// mencapai lebih dulu).
const URUTAN = `koin DESC, disimpan_pada ASC`

/**
 * Baca peringkat kampanye. `grade` = 'X' | 'XI' | 'XII' untuk filter
 * tingkat (tab portal), atau null untuk semua tingkat (endpoint game).
 * Filter tingkat memakai pola LIKE yang sama dengan tab Sampah Kelas
 * ('X-%' tidak menangkap 'XI-…').
 */
export async function bacaPeringkatKampanye(
  userId: string,
  grade: string | null = null,
): Promise<PeringkatKampanye> {
  const [atas, saya] = await Promise.all([
    pool.query<{
      user_id: string
      nama_tampil: string
      koin: number
      kode_kelas: string | null
    }>(
      `${CTE_LAYAK}
       SELECT user_id, nama_tampil, koin, kode_kelas
         FROM layak
        WHERE ${KOIN_LAYAK}
        ORDER BY ${URUTAN}
        LIMIT ${PERINGKAT_BATAS}`,
      [userId, grade],
    ),
    pool.query<{ koin: number; disimpan_pada: Date | string }>(
      `${CTE_LAYAK}
       SELECT koin, disimpan_pada
         FROM layak
        WHERE ${KOIN_LAYAK} AND user_id = $1`,
      [userId, grade],
    ),
  ])
  const barisSaya = saya.rows[0]
  let peringkatSaya: number | null = null
  if (barisSaya) {
    // Baris yang "lebih baik" dari saya: koin lebih besar, atau koin
    // sama tapi simpanan lebih dulu mencapai koin itu.
    const lebihBaik = await pool.query<{ lebih_baik: string }>(
      `${CTE_LAYAK}
       SELECT COUNT(*)::int AS lebih_baik
         FROM layak
        WHERE ${KOIN_LAYAK}
          AND (koin > $3 OR (koin = $3 AND disimpan_pada < $4))`,
      [userId, grade, barisSaya.koin, barisSaya.disimpan_pada],
    )
    peringkatSaya = Number(lebihBaik.rows[0]?.lebih_baik ?? 0) + 1
  }
  return {
    rows: atas.rows.map((row, index) => ({
      userId: row.user_id,
      peringkat: index + 1,
      namaTampil: row.nama_tampil,
      koin: Number(row.koin ?? 0),
      kodeKelas: row.kode_kelas,
    })),
    peringkatSaya,
    koinSaya: barisSaya ? Number(barisSaya.koin ?? 0) : null,
  }
}
