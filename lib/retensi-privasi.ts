// Mekanisme retensi & penghapusan privasi (temuan audit 17, 20 Des
// 2026) — sejauh aman dan aditif. Kebijakan /privasi (disetujui
// pemilik 18 Des 2026): foto laporan dihapus paling lama 12 bulan
// sesudah laporan selesai, foto yatim 30 hari, hapus akun dengan
// tenggang 30 hari, data lulusan dianonimkan 12 bulan sesudah lulus.
//
// Yang dibangun di sini:
//   1. Permintaan hapus akun mandiri dengan tenggang 30 hari
//      (tabel aditif permintaan_hapus_akun; bisa dibatalkan selama
//      tenggang). Sesudah tenggang, akun DIANONIMKAN di data aplikasi
//      (profil dikosongkan, foto profil & bukti kader dihapus, data
//      game dihapus, nama pelapor/setoran diganti). Baris auth Neon
//      (nama/email login) TIDAK dihapus dari sini — penghapusan akun
//      auth butuh jalur admin Neon Auth dan keputusan pemilik, jadi
//      statusnya jujur 'dianonimkan', bukan 'terhapus'.
//   2. Pembersihan retensi yang bisa dijalankan admin (dry-run
//      bawaan): foto yatim >30 hari, foto laporan selesai >12 bulan,
//      rate_limits basi, log aktivitas >12 bulan (kecuali jejak peran
//      dan hapus akun yang dipertahankan), anonimisasi akun jatuh
//      tempo. Batch terbatas per jalan supaya tidak mengunci tabel.
//   3. Anonimisasi lulusan: TIDAK otomatis — aplikasi tidak menyimpan
//      tanggal lulus per akun, jadi tidak ada dasar aman menentukan
//      siapa lulus 12 bulan lalu. Fungsi anonimkanAkun() siap dipakai
//      admin per akun begitu datanya ada; jangan menebak dari kelas.
//
// Migrasi aditif (rollback: DROP TABLE permintaan_hapus_akun):
//   CREATE TABLE IF NOT EXISTS public.permintaan_hapus_akun (
//     user_id uuid PRIMARY KEY,
//     diminta_pada timestamptz NOT NULL DEFAULT now(),
//     jadwal_pada timestamptz NOT NULL,
//     status text NOT NULL DEFAULT 'menunggu'
//       CHECK (status IN ('menunggu','dibatalkan','dianonimkan')),
//     diproses_pada timestamptz
//   );
// Penghapusan objek yang gagal TIDAK ditelan (audit 28 Des 2026):
// kegagalan hapus B2/Blob dicatat ke antrean self-healing
// public.antrean_hapus_objek (pathname, sumber yang gagal, jumlah
// percobaan, galat terakhir) dan dicoba lagi pada setiap jalan
// retensi berikutnya; baris antrean dihapus hanya sesudah objek
// terkonfirmasi hilang. Baris DB sumber hanya dibersihkan bila objek
// terkonfirmasi hilang ATAU kegagalannya sudah tercatat di antrean —
// tidak pernah seolah beres. Bila antrean pun tidak bisa ditulis,
// baris sumber dipertahankan dan kegagalan dihitung di hasil retensi
// + log audit retensi_dijalankan. Rollback antrean:
// DROP TABLE antrean_hapus_objek (objek yang masih antre sesudah itu
// tidak terlacak lagi, jadi kosongkan dulu lewat retensi).
// Tabel dibuat sendiri (self-healing) saat pertama dipakai. Cron
// berkala belum dipasang (di luar wilayah perubahan ini): admin
// menjalankan POST /api/admin/privasi/retensi; pemilik memutuskan
// penjadwalan otomatisnya.
import { BlobNotFoundError, del as blobDelete } from '@vercel/blob'
import { b2DeleteObjectStrict, getB2Config } from '@/lib/b2'
import { pool } from '@/lib/db'
import { catatAudit } from '@/lib/audit-log'
import { isB2FotoKey, isValidB2FotoKey } from '@/lib/foto-profil'

export const TENGGANG_HAPUS_HARI = 30
const BATCH = 200
const KUNCI_FOTO_LAPORAN = /^laporan\/[a-f0-9]{32}\.(jpg|png|webp)$/
const KUNCI_BUKTI_KADER = /^kader-bukti\/[a-f0-9]{32}\.(jpg|png|webp)$/
// Jejak yang tidak ikut dibersihkan retensi log: perubahan peran dan
// siklus hapus akun adalah bukti akuntabilitas admin.
const AKSI_LOG_DIPERTAHANKAN = ['peran_ubah', 'petugas_massal', 'jenis_pengguna_ubah', 'hapus_akun_diminta', 'hapus_akun_dibatalkan', 'akun_dianonimkan', 'retensi_dijalankan']

let ensurePromise: Promise<boolean> | null = null

export function ensureTabelHapusAkun(): Promise<boolean> {
  if (!ensurePromise) {
    ensurePromise = pool
      .query(
        `CREATE TABLE IF NOT EXISTS public.permintaan_hapus_akun (
           user_id uuid PRIMARY KEY,
           diminta_pada timestamptz NOT NULL DEFAULT now(),
           jadwal_pada timestamptz NOT NULL,
           status text NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu','dibatalkan','dianonimkan')),
           diproses_pada timestamptz
         )`,
      )
      .then(() => true)
      .catch((error) => {
        console.error('[retensi] gagal memastikan tabel permintaan_hapus_akun:', error)
        ensurePromise = null
        return false
      })
  }
  return ensurePromise
}

export type StatusHapusAkun = {
  status: 'menunggu' | 'dibatalkan' | 'dianonimkan'
  dimintaPada: string
  jadwalPada: string
} | null

export async function statusHapusAkun(userId: string): Promise<StatusHapusAkun> {
  if (!(await ensureTabelHapusAkun())) return null
  const result = await pool.query<{ status: 'menunggu' | 'dibatalkan' | 'dianonimkan'; diminta_pada: string; jadwal_pada: string }>(
    `SELECT status, diminta_pada::text AS diminta_pada, jadwal_pada::text AS jadwal_pada
       FROM public.permintaan_hapus_akun WHERE user_id = $1 LIMIT 1`,
    [userId],
  ).catch(() => null)
  const row = result?.rows[0]
  if (!row) return null
  return { status: row.status, dimintaPada: row.diminta_pada, jadwalPada: row.jadwal_pada }
}

// Catat permintaan hapus akun sendiri. Tenggang 30 hari sejak
// permintaan; meminta lagi selama menunggu tidak menggeser jadwal.
export async function mintaHapusAkun(userId: string): Promise<StatusHapusAkun> {
  if (!(await ensureTabelHapusAkun())) throw new Error('Layanan penghapusan akun belum siap. Coba lagi nanti atau hubungi admin sekolah.')
  const existing = await statusHapusAkun(userId)
  if (existing?.status === 'menunggu') return existing
  if (existing?.status === 'dianonimkan') throw new Error('Akun ini sudah dianonimkan. Hubungi admin sekolah untuk penghapusan akun login.')
  // Admin aktif tidak menganonimkan dirinya sendiri lewat jalur ini:
  // bisa menghilangkan admin terakhir. Turunkan peran dulu oleh admin
  // lain, baru minta hapus.
  const peran = await pool
    .query<{ role: string | null }>(`SELECT role FROM public.adiwiyata_user_roles WHERE user_id = $1 LIMIT 1`, [userId])
    .catch(() => null)
  if (peran?.rows[0]?.role === 'admin') {
    throw new Error('Akun Admin tidak dapat meminta hapus akun sendiri. Minta admin lain menurunkan peranmu dulu.')
  }
  await pool.query(
    `INSERT INTO public.permintaan_hapus_akun (user_id, diminta_pada, jadwal_pada, status, diproses_pada)
     VALUES ($1, now(), now() + ($2 || ' days')::interval, 'menunggu', NULL)
     ON CONFLICT (user_id) DO UPDATE SET diminta_pada = now(),
       jadwal_pada = now() + ($2 || ' days')::interval, status = 'menunggu', diproses_pada = NULL`,
    [userId, String(TENGGANG_HAPUS_HARI)],
  )
  await catatAudit(userId, 'hapus_akun_diminta', { tenggangHari: TENGGANG_HAPUS_HARI })
  return statusHapusAkun(userId)
}

export async function batalkanHapusAkun(userId: string): Promise<boolean> {
  if (!(await ensureTabelHapusAkun())) return false
  const result = await pool.query(
    `UPDATE public.permintaan_hapus_akun SET status = 'dibatalkan', diproses_pada = now()
      WHERE user_id = $1 AND status = 'menunggu'`,
    [userId],
  ).catch(() => null)
  if (result?.rowCount) await catatAudit(userId, 'hapus_akun_dibatalkan', {})
  return Boolean(result?.rowCount)
}

let ensureAntreanPromise: Promise<boolean> | null = null

export function ensureTabelAntreanHapusObjek(): Promise<boolean> {
  if (!ensureAntreanPromise) {
    ensureAntreanPromise = pool
      .query(
        `CREATE TABLE IF NOT EXISTS public.antrean_hapus_objek (
           pathname text PRIMARY KEY,
           sumber_gagal text NOT NULL DEFAULT '',
           percobaan integer NOT NULL DEFAULT 1,
           galat_terakhir text,
           dibuat_pada timestamptz NOT NULL DEFAULT now(),
           dicoba_pada timestamptz NOT NULL DEFAULT now()
         )`,
      )
      .then(() => true)
      .catch((error) => {
        console.error('[retensi] gagal memastikan tabel antrean_hapus_objek:', error)
        ensureAntreanPromise = null
        return false
      })
  }
  return ensureAntreanPromise
}

export type HasilHapusObjek = {
  ok: boolean
  // Sumber yang gagal: 'b2', 'blob', 'b2_tidak_terkonfigurasi', atau
  // 'format_kunci_tidak_dikenali'. Kosong bila ok.
  gagal: string[]
}

// Hapus satu objek dari B2 (utama) dan Blob (fallback foto lama),
// lalu LAPORKAN kegagalannya — tidak ditelan. Objek yang sudah tidak
// ada dihitung terkonfirmasi hilang: DeleteObject B2/S3 berhasil
// untuk kunci yang hilang, dan Blob melempar BlobNotFoundError yang
// di sini dibaca sebagai "sudah hilang", bukan kegagalan. B2 yang
// belum terkonfigurasi adalah kegagalan (objeknya mungkin ada di B2
// dan tidak bisa dibuktikan hilang), bukan diam-diam dianggap beres.
async function hapusObjekFoto(pathname: string): Promise<HasilHapusObjek> {
  const gagal: string[] = []
  const { config } = getB2Config()
  if (!config) {
    gagal.push('b2_tidak_terkonfigurasi')
  } else {
    await b2DeleteObjectStrict(config, pathname).catch((error) => {
      console.error(`[retensi] gagal menghapus objek B2 ${pathname}:`, error)
      gagal.push('b2')
    })
  }
  await blobDelete(pathname).catch((error) => {
    if (error instanceof BlobNotFoundError) return
    console.error(`[retensi] gagal menghapus objek Blob ${pathname}:`, error)
    gagal.push('blob')
  })
  return { ok: gagal.length === 0, gagal }
}

// Catat kegagalan hapus objek ke antrean supaya dicoba lagi pada
// jalan retensi berikutnya. Mengembalikan false bila catatan tidak
// bisa ditulis — pemanggil wajib mempertahankan baris DB sumbernya
// supaya objek tidak menjadi yatim tanpa jejak.
async function catatAntreanHapusObjek(pathname: string, gagal: string[]): Promise<boolean> {
  if (!(await ensureTabelAntreanHapusObjek())) return false
  const hasil = await pool
    .query(
      `INSERT INTO public.antrean_hapus_objek (pathname, sumber_gagal, percobaan, galat_terakhir, dicoba_pada)
       VALUES ($1, $2, 1, $2, now())
       ON CONFLICT (pathname) DO UPDATE SET
         sumber_gagal = EXCLUDED.sumber_gagal,
         percobaan = public.antrean_hapus_objek.percobaan + 1,
         galat_terakhir = EXCLUDED.galat_terakhir,
         dicoba_pada = now()`,
      [pathname, gagal.join(',')],
    )
    .catch((error) => {
      console.error(`[retensi] gagal mencatat antrean hapus objek ${pathname}:`, error)
      return null
    })
  return hasil !== null
}

// Hapus objek dan pastikan kegagalannya terlacak: true berarti objek
// terkonfirmasi hilang ATAU kegagalannya sudah tercatat di antrean
// (akan dicoba lagi), sehingga baris DB sumber aman dibersihkan.
// false berarti objek belum hilang dan kegagalannya tidak tercatat —
// pemanggil harus mempertahankan baris sumbernya. Dipakai retensi,
// anonimisasi akun, dan hapus laporan (lib/laporan-admin.ts).
export async function hapusObjekFotoTercatat(pathname: string): Promise<{ terlacak: boolean; gagal: string[] }> {
  const hasil = await hapusObjekFoto(pathname)
  if (hasil.ok) return { terlacak: true, gagal: [] }
  const tercatat = await catatAntreanHapusObjek(pathname, hasil.gagal)
  return { terlacak: tercatat, gagal: hasil.gagal }
}

function kunciObjekDikenali(pathname: string): boolean {
  return (
    KUNCI_FOTO_LAPORAN.test(pathname) ||
    KUNCI_BUKTI_KADER.test(pathname) ||
    (isB2FotoKey(pathname) && isValidB2FotoKey(pathname))
  )
}

// Anonimkan satu akun di data aplikasi. Tidak menyentuh neon_auth
// (nama/email login) dan tidak menghapus isi laporan/setoran yang
// menjadi catatan sekolah — hanya identitasnya yang dilepas.
export async function anonimkanAkun(userId: string, actorId: string): Promise<void> {
  // Objek foto dihapus (atau kegagalannya dicatat ke antrean) SEBELUM
  // identitas dilepas di transaksi bawah: sesudah foto_profil
  // dikosongkan dan baris bukti dihapus, pathname tidak bisa lagi
  // ditemukan dari akun ini. Bila ada objek yang gagal dihapus dan
  // kegagalannya tidak bisa dicatat, anonimisasi dibatalkan dengan
  // error supaya permintaan tetap 'menunggu' dan dicoba lagi —
  // bukan selesai seolah foto sudah hilang.
  const fotoProfil = await pool
    .query<{ foto_profil: string | null }>(`SELECT foto_profil FROM public.adiwiyata_user_roles WHERE user_id = $1 LIMIT 1`, [userId])
    .catch(() => null)
  const kunciFoto = fotoProfil?.rows[0]?.foto_profil
  if (isB2FotoKey(kunciFoto) && isValidB2FotoKey(kunciFoto)) {
    const hasil = await hapusObjekFotoTercatat(kunciFoto)
    if (!hasil.terlacak) {
      throw new Error(`Foto profil gagal dihapus (${hasil.gagal.join(',')}) dan tidak dapat dicatat ke antrean; anonimisasi ditunda.`)
    }
  }

  // Semua baris bukti, tanpa LIMIT batch: baris di luar batch lama
  // ikut terhapus di transaksi bawah, jadi objeknya harus ikut
  // dicoba dihapus/dicatat di sini, bukan tertinggal yatim diam-diam.
  const bukti = await pool
    .query<{ pathname: string }>(`SELECT pathname FROM public.kader_bukti_unggahan WHERE user_id = $1`, [userId])
    .catch(() => null)
  for (const row of bukti?.rows ?? []) {
    if (!KUNCI_BUKTI_KADER.test(row.pathname)) {
      const tercatat = await catatAntreanHapusObjek(row.pathname, ['format_kunci_tidak_dikenali'])
      if (!tercatat) throw new Error('Bukti kader berformat kunci tidak dikenal dan tidak dapat dicatat ke antrean; anonimisasi ditunda.')
      continue
    }
    const hasil = await hapusObjekFotoTercatat(row.pathname)
    if (!hasil.terlacak) {
      throw new Error(`Bukti kader gagal dihapus (${hasil.gagal.join(',')}) dan tidak dapat dicatat ke antrean; anonimisasi ditunda.`)
    }
  }

  const client = await pool.connect()
  // Query opsional di dalam transaksi: kegagalan satu tabel yang belum
  // ada tidak boleh membatalkan anonimisasi tabel lain (savepoint).
  const opsional = async (sql: string, params: unknown[]) => {
    await client.query('SAVEPOINT opsional')
    try {
      await client.query(sql, params)
      await client.query('RELEASE SAVEPOINT opsional')
    } catch {
      await client.query('ROLLBACK TO SAVEPOINT opsional').catch(() => undefined)
    }
  }
  try {
    await client.query('BEGIN')
    // Kolom opsional mungkin belum ada di DB lama: coba lengkap dulu
    // di dalam savepoint, jatuh ke kolom yang pasti ada bila gagal.
    await client.query('SAVEPOINT profil_lengkap')
    try {
      await client.query(
        `UPDATE public.adiwiyata_user_roles
            SET role = 'visitor', class_name = NULL, nomor_absen = NULL,
                foto_profil = NULL, nama_tampilan = NULL, expires_on = NULL,
                tampil_inisial = true, updated_at = now()
          WHERE user_id = $1`,
        [userId],
      )
      await client.query('RELEASE SAVEPOINT profil_lengkap')
    } catch {
      await client.query('ROLLBACK TO SAVEPOINT profil_lengkap')
      await client.query(`UPDATE public.adiwiyata_user_roles SET role = 'visitor', class_name = NULL, updated_at = now() WHERE user_id = $1`, [userId])
    }
    await opsional(`DELETE FROM public.kader_bukti_unggahan WHERE user_id = $1`, [userId])
    await opsional(`DELETE FROM public.game_saves WHERE user_id = $1`, [userId])
    await opsional(`DELETE FROM public.game_scores WHERE user_id = $1`, [userId])
    await opsional(`DELETE FROM public.user_badges WHERE user_id = $1`, [userId])
    await opsional(`DELETE FROM public.notifikasi WHERE user_id = $1::text`, [userId])
    await opsional(`UPDATE public.laporan SET nama_pelapor = NULL, anonim = true WHERE user_id = $1::text`, [userId])
    await opsional(`UPDATE public.adiwiyata_deposits SET submitter_name = 'Akun terhapus' WHERE user_id = $1`, [userId])
    await client.query(
      `UPDATE public.permintaan_hapus_akun SET status = 'dianonimkan', diproses_pada = now() WHERE user_id = $1`,
      [userId],
    ).catch(() => undefined)
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined)
    throw error
  } finally {
    client.release()
  }
  await catatAudit(actorId, 'akun_dianonimkan', { targetUserId: userId })
}

export type HasilRetensi = {
  dryRun: boolean
  fotoYatim: number
  fotoLaporanSelesai: number
  rateLimitBasi: number
  logLama: number
  akunJatuhTempo: number
  // Kegagalan pada jalan ini (0 pada dry-run): objek/baris yang gagal
  // dihapus dan akun jatuh tempo yang gagal dianonimkan. Tidak ada
  // lagi kegagalan yang ditelan diam-diam.
  penghapusanGagal: number
  akunGagalDianonimkan: number
  // Sisa antrean hapus objek sesudah jalan ini (pada dry-run: jumlah
  // antrean saat ini). Di atas nol berarti masih ada objek yang
  // belum terkonfirmasi hilang dan akan dicoba lagi.
  antreanHapusObjek: number
}

async function hitung(sql: string, params: unknown[] = []): Promise<number> {
  const result = await pool.query<{ jumlah: string }>(sql, params).catch(() => null)
  return Number(result?.rows[0]?.jumlah ?? 0)
}

// Satu jalan retensi. dryRun=true (bawaan) hanya menghitung.
// Eksekusi dibatasi BATCH baris per kategori per jalan; jalankan
// berulang sampai hitungan nol. Tidak pernah menghapus isi laporan,
// setoran, atau akun auth.
export async function jalankanRetensi(actorId: string, dryRun: boolean): Promise<HasilRetensi> {
  await ensureTabelHapusAkun()
  await ensureTabelAntreanHapusObjek()
  const hasil: HasilRetensi = {
    dryRun,
    fotoYatim: await hitung(
      `SELECT COUNT(*)::text AS jumlah FROM public.laporan_foto_unggahan u
        WHERE u.dibuat_pada < now() - interval '30 days'
          AND NOT EXISTS (SELECT 1 FROM public.laporan_foto f WHERE f.pathname = u.pathname)`,
    ),
    fotoLaporanSelesai: await hitung(
      `SELECT COUNT(*)::text AS jumlah FROM public.laporan_foto f
         JOIN public.laporan l ON l.id = f.laporan_id
        WHERE l.status = 'selesai' AND l.diselesaikan_pada IS NOT NULL
          AND l.diselesaikan_pada < now() - interval '12 months'`,
    ),
    rateLimitBasi: await hitung(`SELECT COUNT(*)::text AS jumlah FROM public.rate_limits WHERE jendela < now() - interval '7 days'`),
    logLama: await hitung(
      `SELECT COUNT(*)::text AS jumlah FROM public.log_aktivitas
        WHERE dibuat_pada < now() - interval '12 months' AND NOT (aksi = ANY($1::text[]))`,
      [AKSI_LOG_DIPERTAHANKAN],
    ),
    akunJatuhTempo: await hitung(
      `SELECT COUNT(*)::text AS jumlah FROM public.permintaan_hapus_akun WHERE status = 'menunggu' AND jadwal_pada <= now()`,
    ),
    penghapusanGagal: 0,
    akunGagalDianonimkan: 0,
    antreanHapusObjek: await hitung(`SELECT COUNT(*)::text AS jumlah FROM public.antrean_hapus_objek`),
  }
  if (dryRun) return hasil

  // Antrean hapus objek dari jalan sebelumnya dicoba lagi lebih dulu:
  // objek yang kini terkonfirmasi hilang keluar dari antrean, yang
  // masih gagal percobaannya bertambah dan tetap terlacak.
  const antrean = await pool.query<{ pathname: string }>(
    `SELECT pathname FROM public.antrean_hapus_objek ORDER BY dicoba_pada ASC LIMIT $1`,
    [BATCH],
  ).catch(() => null)
  for (const row of antrean?.rows ?? []) {
    if (!kunciObjekDikenali(row.pathname)) {
      hasil.penghapusanGagal += 1
      await catatAntreanHapusObjek(row.pathname, ['format_kunci_tidak_dikenali'])
      continue
    }
    const hasilHapus = await hapusObjekFoto(row.pathname)
    if (hasilHapus.ok) {
      const terhapus = await pool
        .query(`DELETE FROM public.antrean_hapus_objek WHERE pathname = $1`, [row.pathname])
        .catch(() => null)
      if (!terhapus) hasil.penghapusanGagal += 1
    } else {
      hasil.penghapusanGagal += 1
      await catatAntreanHapusObjek(row.pathname, hasilHapus.gagal)
    }
  }

  // Foto yatim >30 hari (unggahan yang tidak pernah jadi laporan).
  // Baris DB hanya dihapus bila objek terkonfirmasi hilang atau
  // kegagalannya tercatat di antrean; selain itu baris dipertahankan
  // dan kegagalan dihitung, bukan dihapus seolah beres.
  const yatim = await pool.query<{ pathname: string }>(
    `SELECT u.pathname FROM public.laporan_foto_unggahan u
      WHERE u.dibuat_pada < now() - interval '30 days'
        AND NOT EXISTS (SELECT 1 FROM public.laporan_foto f WHERE f.pathname = u.pathname)
      ORDER BY u.dibuat_pada ASC
      LIMIT $1`,
    [BATCH],
  ).catch(() => null)
  for (const row of yatim?.rows ?? []) {
    if (!KUNCI_FOTO_LAPORAN.test(row.pathname)) {
      hasil.penghapusanGagal += 1
      if (!(await catatAntreanHapusObjek(row.pathname, ['format_kunci_tidak_dikenali']))) continue
    } else {
      const hasilHapus = await hapusObjekFotoTercatat(row.pathname)
      if (hasilHapus.gagal.length > 0) hasil.penghapusanGagal += 1
      if (!hasilHapus.terlacak) continue
    }
    const terhapus = await pool
      .query(`DELETE FROM public.laporan_foto_unggahan WHERE pathname = $1`, [row.pathname])
      .catch((error) => {
        console.error(`[retensi] gagal menghapus baris unggahan yatim ${row.pathname}:`, error)
        return null
      })
    if (!terhapus) hasil.penghapusanGagal += 1
  }

  // Foto laporan yang sudah selesai >12 bulan. Isi laporan tetap ada.
  // Aturan yang sama: baris foto hanya dihapus bila objek
  // terkonfirmasi hilang atau kegagalannya tercatat di antrean.
  const selesai = await pool.query<{ id: string; pathname: string }>(
    `SELECT f.id::text AS id, f.pathname FROM public.laporan_foto f
       JOIN public.laporan l ON l.id = f.laporan_id
      WHERE l.status = 'selesai' AND l.diselesaikan_pada IS NOT NULL
        AND l.diselesaikan_pada < now() - interval '12 months'
      ORDER BY l.diselesaikan_pada ASC
      LIMIT $1`,
    [BATCH],
  ).catch(() => null)
  for (const row of selesai?.rows ?? []) {
    if (!KUNCI_FOTO_LAPORAN.test(row.pathname)) {
      hasil.penghapusanGagal += 1
      if (!(await catatAntreanHapusObjek(row.pathname, ['format_kunci_tidak_dikenali']))) continue
    } else {
      const hasilHapus = await hapusObjekFotoTercatat(row.pathname)
      if (hasilHapus.gagal.length > 0) hasil.penghapusanGagal += 1
      if (!hasilHapus.terlacak) continue
    }
    const terhapusFoto = await pool
      .query(`DELETE FROM public.laporan_foto WHERE id = $1::bigint`, [row.id])
      .catch((error) => {
        console.error(`[retensi] gagal menghapus baris foto laporan ${row.pathname}:`, error)
        return null
      })
    if (!terhapusFoto) hasil.penghapusanGagal += 1
    const terhapusUnggahan = await pool
      .query(`DELETE FROM public.laporan_foto_unggahan WHERE pathname = $1`, [row.pathname])
      .catch((error) => {
        console.error(`[retensi] gagal menghapus baris unggahan foto laporan ${row.pathname}:`, error)
        return null
      })
    if (!terhapusUnggahan) hasil.penghapusanGagal += 1
  }

  await pool.query(
    `DELETE FROM public.rate_limits WHERE ctid IN (SELECT ctid FROM public.rate_limits WHERE jendela < now() - interval '7 days' LIMIT $1)`,
    [BATCH * 5],
  ).catch(() => undefined)
  await pool.query(
    `DELETE FROM public.log_aktivitas WHERE id IN (
       SELECT id FROM public.log_aktivitas
        WHERE dibuat_pada < now() - interval '12 months' AND NOT (aksi = ANY($1::text[]))
        LIMIT $2)`,
    [AKSI_LOG_DIPERTAHANKAN, BATCH * 5],
  ).catch(() => undefined)

  const jatuhTempo = await pool.query<{ user_id: string }>(
    `SELECT user_id::text AS user_id FROM public.permintaan_hapus_akun
      WHERE status = 'menunggu' AND jadwal_pada <= now() ORDER BY jadwal_pada LIMIT 20`,
  ).catch(() => null)
  for (const row of jatuhTempo?.rows ?? []) {
    await anonimkanAkun(row.user_id, actorId).catch((error) => {
      hasil.akunGagalDianonimkan += 1
      console.error('[retensi] gagal menganonimkan akun jatuh tempo:', error)
    })
  }

  hasil.antreanHapusObjek = await hitung(`SELECT COUNT(*)::text AS jumlah FROM public.antrean_hapus_objek`)
  await catatAudit(actorId, 'retensi_dijalankan', { ...hasil, dryRun: false })
  return hasil
}
