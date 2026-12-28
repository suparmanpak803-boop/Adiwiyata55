// Penghapusan baris login Neon Auth (skema neon_auth) untuk satu akun
// yang sudah dianonimkan di data aplikasi (lib/retensi-privasi.ts).
//
// Dua jalur, urutan disengaja:
//   1. API resmi Neon (Console API) BILA kredensialnya sudah terisi di
//      env: DELETE /projects/{project_id}/branches/{branch_id}/auth/
//      users/{id} dengan Bearer NEON_API_KEY. Ini jalur yang didukung
//      Neon (dok. "Manage Managed Better Auth via the API", diperbarui
//      23 Des 2026). NEON_API_KEY adalah kunci tingkat proyek yang kuat
//      (bisa mengelola branch/database), jadi mengisinya di Vercel
//      adalah keputusan pemilik — kode ini tidak membutuhkannya.
//   2. SQL langsung lewat DATABASE_URL yang sama dengan aplikasi.
//      Aplikasi sudah membaca neon_auth."user" lewat koneksi ini
//      (lib/admin-user-management.ts dll.), tetapi hak DELETE peran
//      aplikasi belum pernah diverifikasi, dan rancangan RLS
//      (db/rls-rancangan.sql) sengaja hanya memberi SELECT pada
//      neon_auth."user" tanpa akses session/account. Karena itu jalur
//      SQL hanya berjalan sesudah probe ketersediaan membuktikan:
//      tabel neon_auth."user" ada, peran koneksi punya hak DELETE pada
//      "user" dan pada session/account bila tabel itu ada, dan kolom
//      pengaitnya ("userId") benar-benar ada. Bila probe gagal, TIDAK
//      ada yang dihapus dan alasannya dikembalikan untuk dicatat audit
//      — bukan ditelan diam-diam.
//
// Urutan hapus SQL: session -> account -> verification (identifier =
// email akun ini, best-effort) -> "user", dalam satu transaksi dengan
// savepoint. Session/account dihapus eksplisit, tidak mengandalkan
// ON DELETE CASCADE yang belum terverifikasi di skema terkelola ini.
// Menghapus baris account ikut menghapus tautan OAuth (Google) dan
// kredensial kata sandi akun itu — memang itu tujuan penghapusan akun;
// akun yang sama bisa mendaftar lagi dari nol sesudahnya. Sesi yang
// masih memegang cookie bertanda tangan bisa tetap terbaca getSession
// sampai cookie kedaluwarsa (SDK mempercayai cookie sesi), tetapi
// baris session hilang dan login ulang tidak mungkin.
//
// Endpoint self-service Better Auth (/delete-user) dan admin plugin
// (/admin/remove-user) TIDAK dipakai: pada instance terkelola Neon,
// /delete-user hanya terdaftar bila diaktifkan di konfigurasi server
// yang tidak bisa diubah aplikasi, dan /admin/remove-user butuh sesi
// dengan peran admin DI neon_auth — peran admin aplikasi ini ada di
// public.adiwiyata_user_roles, bukan di neon_auth. Keduanya akan
// menebak-nebak; jalur di atas tidak.
import { pool } from '@/lib/db'

export type HasilHapusAuth = {
  ok: boolean
  // 'api' | 'sql' | 'sudah_tidak_ada' bila ok; kosong bila gagal.
  jalur: 'api' | 'sql' | 'sudah_tidak_ada' | ''
  // Kode alasan kegagalan (tanpa data pribadi/rahasia), kosong bila ok.
  galat: string
  // Jumlah baris anak yang ikut terhapus (jalur SQL saja).
  sesiDihapus: number
  akunTertautDihapus: number
}

function gagal(galat: string): HasilHapusAuth {
  return { ok: false, jalur: '', galat, sesiDihapus: 0, akunTertautDihapus: 0 }
}

function kredensialApiNeon(): { apiKey: string; projectId: string; branchId: string } | null {
  const apiKey = process.env.NEON_API_KEY?.trim()
  const projectId = process.env.NEON_PROJECT_ID?.trim()
  const branchId = process.env.NEON_BRANCH_ID?.trim()
  if (!apiKey || !projectId || !branchId) return null
  return { apiKey, projectId, branchId }
}

// Jalur resmi Neon Console API. 404 dibaca sebagai "sudah tidak ada"
// (tujuan tercapai). Kunci API tidak pernah dicatat ke log/audit.
async function hapusViaApiNeon(userId: string): Promise<HasilHapusAuth> {
  const kredensial = kredensialApiNeon()
  if (!kredensial) return gagal('api_neon_tidak_terkonfigurasi')
  const url =
    `https://console.neon.tech/api/v2/projects/${encodeURIComponent(kredensial.projectId)}` +
    `/branches/${encodeURIComponent(kredensial.branchId)}/auth/users/${encodeURIComponent(userId)}`
  try {
    const response = await fetch(url, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${kredensial.apiKey}` },
      signal: AbortSignal.timeout(10_000),
    })
    if (response.ok) return { ok: true, jalur: 'api', galat: '', sesiDihapus: 0, akunTertautDihapus: 0 }
    if (response.status === 404) {
      return { ok: true, jalur: 'sudah_tidak_ada', galat: '', sesiDihapus: 0, akunTertautDihapus: 0 }
    }
    return gagal(`api_neon_http_${response.status}`)
  } catch (error) {
    console.error('[hapus-auth] API Neon tidak terjangkau:', error)
    return gagal('api_neon_tidak_terjangkau')
  }
}

type ProbeTabel = { tabel: string; bisaDelete: boolean; punyaUserId: boolean }

// Probe ketersediaan jalur SQL tanpa menghapus apa pun. Mengembalikan
// alasan gagal, atau peta tabel anak yang aman dihapus.
async function probeSql(): Promise<{ galat: string; anak: ProbeTabel[] }> {
  const hasil = await pool
    .query<{ table_name: string; bisa_delete: boolean; punya_user_id: boolean }>(
      `SELECT t.table_name,
              has_table_privilege(current_user, 'neon_auth.' || quote_ident(t.table_name), 'DELETE') AS bisa_delete,
              EXISTS (
                SELECT 1 FROM information_schema.columns c
                 WHERE c.table_schema = 'neon_auth' AND c.table_name = t.table_name
                   AND c.column_name = 'userId'
              ) AS punya_user_id
         FROM information_schema.tables t
        WHERE t.table_schema = 'neon_auth' AND t.table_type = 'BASE TABLE'
          AND t.table_name IN ('user', 'session', 'account')`,
    )
    .catch((error) => {
      console.error('[hapus-auth] probe skema neon_auth gagal:', error)
      return null
    })
  if (!hasil) return { galat: 'probe_neon_auth_gagal', anak: [] }
  const peta = new Map(hasil.rows.map((row) => [row.table_name, row]))
  const tabelUser = peta.get('user')
  if (!tabelUser) return { galat: 'tabel_neon_auth_user_tidak_ada', anak: [] }
  if (!tabelUser.bisa_delete) return { galat: 'tidak_ada_izin_delete_neon_auth_user', anak: [] }
  const anak: ProbeTabel[] = []
  for (const nama of ['session', 'account']) {
    const tabel = peta.get(nama)
    if (!tabel) continue
    // Tabel anak ada tetapi bentuknya tidak dikenal / tidak bisa
    // dihapus: berhenti. Menghapus "user" saja bisa menyisakan sesi
    // atau tautan OAuth yatim, atau gagal FK di tengah jalan.
    if (!tabel.punya_user_id) return { galat: `kolom_userid_${nama}_tidak_ada`, anak: [] }
    if (!tabel.bisa_delete) return { galat: `tidak_ada_izin_delete_neon_auth_${nama}`, anak: [] }
    anak.push({ tabel: nama, bisaDelete: true, punyaUserId: true })
  }
  return { galat: '', anak }
}

async function hapusViaSql(userId: string): Promise<HasilHapusAuth> {
  const probe = await probeSql()
  if (probe.galat) return gagal(probe.galat)

  const client = await pool.connect().catch((error) => {
    console.error('[hapus-auth] koneksi DB gagal:', error)
    return null
  })
  if (!client) return gagal('koneksi_db_gagal')
  try {
    await client.query('BEGIN')
    await client.query('SAVEPOINT hapus_auth')
    try {
      // Email dibaca sebelum baris hilang, hanya untuk membersihkan
      // baris verification (OTP/tautan) milik akun ini.
      const baris = await client.query<{ email: string | null }>(
        `SELECT email FROM neon_auth."user" WHERE id::text = $1 LIMIT 1`,
        [userId],
      )
      if (!baris.rows[0]) {
        await client.query('RELEASE SAVEPOINT hapus_auth')
        await client.query('COMMIT')
        return { ok: true, jalur: 'sudah_tidak_ada', galat: '', sesiDihapus: 0, akunTertautDihapus: 0 }
      }
      let sesiDihapus = 0
      let akunTertautDihapus = 0
      for (const anak of probe.anak) {
        // Nama tabel dari daftar tetap probe ('session'/'account'),
        // bukan masukan pengguna.
        const terhapus = await client.query(
          `DELETE FROM neon_auth."${anak.tabel}" WHERE "userId"::text = $1`,
          [userId],
        )
        if (anak.tabel === 'session') sesiDihapus = terhapus.rowCount ?? 0
        else akunTertautDihapus = terhapus.rowCount ?? 0
      }
      // Verification best-effort di savepoint sendiri: tabel/kolomnya
      // tidak ikut probe wajib, dan kegagalannya tidak boleh
      // membatalkan penghapusan akun — tetapi dicatat ke console.
      const email = baris.rows[0].email
      if (email) {
        await client.query('SAVEPOINT hapus_verification')
        try {
          await client.query(`DELETE FROM neon_auth."verification" WHERE identifier = $1`, [email])
          await client.query('RELEASE SAVEPOINT hapus_verification')
        } catch (error) {
          await client.query('ROLLBACK TO SAVEPOINT hapus_verification').catch(() => undefined)
          console.error('[hapus-auth] baris verification tidak ikut terhapus:', error)
        }
      }
      const terhapusUser = await client.query(`DELETE FROM neon_auth."user" WHERE id::text = $1`, [userId])
      // Bukti akhir: baris benar-benar hilang, bukan sekadar query jalan.
      const sisa = await client.query(`SELECT 1 FROM neon_auth."user" WHERE id::text = $1 LIMIT 1`, [userId])
      if ((terhapusUser.rowCount ?? 0) === 0 || sisa.rows.length > 0) {
        throw new Error('baris neon_auth.user masih ada sesudah DELETE')
      }
      await client.query('RELEASE SAVEPOINT hapus_auth')
      await client.query('COMMIT')
      return { ok: true, jalur: 'sql', galat: '', sesiDihapus, akunTertautDihapus }
    } catch (error) {
      await client.query('ROLLBACK TO SAVEPOINT hapus_auth').catch(() => undefined)
      await client.query('ROLLBACK').catch(() => undefined)
      console.error('[hapus-auth] penghapusan SQL dibatalkan, tidak ada baris auth yang berubah:', error)
      return gagal('hapus_sql_gagal')
    }
  } finally {
    client.release()
  }
}

// Hapus baris login Neon Auth satu akun. API resmi didahulukan bila
// kredensialnya terisi; kegagalannya jatuh ke jalur SQL terprobe.
// Tidak pernah melempar: hasil gagal dikembalikan dengan kode alasan
// supaya pemanggil mencatatnya ke audit dan menjadwalkan coba lagi.
export async function hapusBarisAuthNeon(userId: string): Promise<HasilHapusAuth> {
  if (kredensialApiNeon()) {
    const viaApi = await hapusViaApiNeon(userId)
    if (viaApi.ok) return viaApi
    const viaSql = await hapusViaSql(userId)
    if (viaSql.ok) return viaSql
    return gagal(`${viaApi.galat}+${viaSql.galat}`)
  }
  return hapusViaSql(userId)
}
