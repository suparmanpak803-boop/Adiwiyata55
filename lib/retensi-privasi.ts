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
//      game dihapus, nama pelapor/setoran diganti), lalu baris login
//      Neon Auth (neon_auth."user" + session/account) dicoba dihapus
//      lewat lib/auth/hapus-akun-auth.ts: API resmi Neon bila
//      kredensialnya terisi, selain itu SQL lewat DATABASE_URL yang
//      sama HANYA bila probe membuktikan hak DELETE-nya ada.
//      Kegagalan hapus auth tidak ditelan: dicatat ke audit
//      'akun_auth_hapus_gagal', kolom auth_galat diisi, dan akun
//      dicoba lagi pada jalan retensi berikutnya (jeda 1 hari).
//      Status permintaan tetap jujur 'dianonimkan'; keberhasilan
//      hapus login dibuktikan kolom auth_dihapus_pada.
//   2. Pembersihan retensi yang bisa dijalankan admin (dry-run
//      bawaan): foto yatim >30 hari, foto laporan selesai >12 bulan,
//      rate_limits basi, log aktivitas >12 bulan (kecuali jejak peran
//      dan hapus akun yang dipertahankan), anonimisasi akun jatuh
//      tempo. Batch terbatas per jalan supaya tidak mengunci tabel.
//   3. Anonimisasi lulusan: TIDAK otomatis dan TIDAK terjadwal.
//      Sejak 28 Des 2026 tahun lulus per akun dicatat di
//      adiwiyata_user_roles.tahun_lulus (diisi admin atau rollover,
//      lib/tahun-lulus.ts). Admin melihat pratinjau calon
//      (pratinjauAnonimisasiLulusan) lalu mengeksekusi batch terbatas
//      dengan konfirmasi kuat (eksekusiAnonimisasiLulusan) lewat
//      POST /api/admin/privasi/lulusan. Definisi 12 bulan: tanggal
//      lulus dianggap 30 Juni tahun_lulus, calon mulai 1 Juli tahun
//      berikutnya (lib/lulusan-anonimisasi-shared.ts). Tidak ada cron
//      yang menganonimkan lulusan; jangan menebak calon dari kelas.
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
import { ensureKolomTahunLulus } from '@/lib/tahun-lulus'
import {
  BATCH_ANONIMISASI_LULUSAN,
  BATAS_DAFTAR_CALON_LULUSAN,
  DEFINISI_12_BULAN_LULUSAN,
  batasTahunLulusCalon,
  type CalonAnonimisasiLulusan,
  type HasilEksekusiAnonimisasiLulusan,
  type PratinjauAnonimisasiLulusan,
} from '@/lib/lulusan-anonimisasi-shared'
import { hapusBarisAuthNeon, type HasilHapusAuth } from '@/lib/auth/hapus-akun-auth'

export const TENGGANG_HAPUS_HARI = 30
const BATCH = 200
const KUNCI_FOTO_LAPORAN = /^laporan\/[a-f0-9]{32}\.(jpg|png|webp)$/
const KUNCI_BUKTI_KADER = /^kader-bukti\/[a-f0-9]{32}\.(jpg|png|webp)$/
// Jejak yang tidak ikut dibersihkan retensi log: perubahan peran dan
// siklus hapus akun adalah bukti akuntabilitas admin.
const AKSI_LOG_DIPERTAHANKAN = ['peran_ubah', 'petugas_massal', 'jenis_pengguna_ubah', 'hapus_akun_diminta', 'hapus_akun_dibatalkan', 'akun_dianonimkan', 'akun_auth_dihapus', 'akun_auth_hapus_gagal', 'retensi_dijalankan', 'tahun_lulus_ubah', 'lulusan_anonimisasi_dijalankan']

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
      // Kolom jejak hapus baris login Neon Auth (aditif, self-healing
      // seperti tabelnya). Baris lama berstatus 'dianonimkan' dengan
      // auth_dihapus_pada NULL adalah tunggakan hapus login yang akan
      // dicoba pada jalan retensi berikutnya.
      .then(() =>
        pool.query(
          `ALTER TABLE public.permintaan_hapus_akun
             ADD COLUMN IF NOT EXISTS auth_dihapus_pada timestamptz,
             ADD COLUMN IF NOT EXISTS auth_dicoba_pada timestamptz,
             ADD COLUMN IF NOT EXISTS auth_galat text`,
        ),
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

export type HasilAnonimkanAkun = {
  // Hasil percobaan hapus baris login Neon Auth sesudah anonimisasi
  // data aplikasi tersimpan. ok=false berarti login masih ada dan
  // alasannya ada di galat (juga tercatat audit + auth_galat).
  auth: HasilHapusAuth
}

// Anonimkan satu akun di data aplikasi, lalu coba hapus baris login
// Neon Auth-nya (lib/auth/hapus-akun-auth.ts). Tidak menghapus isi
// laporan/setoran yang menjadi catatan sekolah — hanya identitasnya
// yang dilepas. Kegagalan hapus login TIDAK membatalkan anonimisasi
// yang sudah tersimpan dan tidak ditelan: tercatat audit, diisi ke
// auth_galat, dan dicoba lagi jalan retensi berikutnya.
export async function anonimkanAkun(userId: string, actorId: string): Promise<HasilAnonimkanAkun> {
  // Penanda dianonimkan_pada (jalur lulusan) dipastikan ada supaya
  // transaksi di bawah bisa mengisinya; kegagalan DDL di sini tidak
  // membatalkan anonimisasi jalur hapus akun (penanda bersifat
  // opsional di transaksi), tetapi jalur lulusan menolak jalan
  // sebelum sampai sini bila kolomnya tidak bisa dibuat.
  await ensureKolomTahunLulus()
  // Objek foto dihapus (atau kegagalannya dicatat ke antrean) SEBELUM
  // identitas dilepas di transaksi bawah: sesudah foto_profil
  // dikosongkan dan baris bukti dihapus, pathname tidak bisa lagi
  // ditemukan dari akun ini. Bila ada objek yang gagal dihapus dan
  // kegagalannya tidak bisa dicatat, anonimisasi dibatalkan dengan
  // error supaya permintaan tetap 'menunggu' dan dicoba lagi —
  // bukan selesai seolah foto sudah hilang.
  const fotoProfil = await pool
    .query<{ foto_profil: string | null; role: string | null }>(
      `SELECT foto_profil, role FROM public.adiwiyata_user_roles WHERE user_id = $1 LIMIT 1`,
      [userId],
    )
    .catch(() => null)
  // Peran SEBELUM diturunkan transaksi di bawah: baris login akun yang
  // masih Admin tidak dihapus dari jalur ini (pagar yang sama dengan
  // mintaHapusAkun — jangan sampai admin terakhir kehilangan login
  // lewat anonimisasi). Turunkan peran dulu oleh admin lain.
  const masihAdmin = fotoProfil?.rows[0]?.role === 'admin'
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
    // Penanda sudah dianonimkan: pratinjau calon lulusan menyaring
    // kolom ini, jadi akun yang sama tidak dianonimkan dua kali.
    // tahun_lulus dipertahankan sebagai catatan angkatan.
    await opsional(
      `UPDATE public.adiwiyata_user_roles SET dianonimkan_pada = now()
        WHERE user_id = $1 AND dianonimkan_pada IS NULL`,
      [userId],
    )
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

  // Baris login Neon Auth dihapus SESUDAH anonimisasi tersimpan,
  // dalam transaksinya sendiri (savepoint di hapusBarisAuthNeon):
  // kegagalannya tidak menggagalkan anonimisasi, tetapi juga tidak
  // hilang diam-diam — audit + auth_galat + coba lagi retensi berikut.
  const auth: HasilHapusAuth = masihAdmin
    ? { ok: false, jalur: '', galat: 'akun_masih_admin', sesiDihapus: 0, akunTertautDihapus: 0 }
    : await hapusBarisAuthNeon(userId)
  await ensureTabelHapusAkun()
  await pool
    .query(
      `UPDATE public.permintaan_hapus_akun
          SET auth_dicoba_pada = now(),
              auth_dihapus_pada = CASE WHEN $2 THEN now() ELSE auth_dihapus_pada END,
              auth_galat = CASE WHEN $2 THEN NULL ELSE $3 END
        WHERE user_id = $1`,
      [userId, auth.ok, auth.galat || null],
    )
    .catch((error) => {
      // Jejak di tabel gagal ditulis; audit di bawah tetap mencatat,
      // dan auth_dihapus_pada yang kosong membuat retensi mencoba lagi.
      console.error('[retensi] gagal mencatat hasil hapus auth:', error)
    })
  await catatAudit(actorId, auth.ok ? 'akun_auth_dihapus' : 'akun_auth_hapus_gagal', {
    targetUserId: userId,
    jalur: auth.jalur || null,
    galat: auth.galat || null,
    sesiDihapus: auth.sesiDihapus,
    akunTertautDihapus: auth.akunTertautDihapus,
  })
  if (!auth.ok) {
    console.error(`[retensi] baris login Neon Auth akun ${userId} belum terhapus: ${auth.galat}`)
  }
  return { auth }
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
  // Baris login Neon Auth: yang berhasil dihapus pada jalan ini, yang
  // gagal (alasannya di audit akun_auth_hapus_gagal + auth_galat), dan
  // tunggakan akun teranonimkan yang loginnya belum terhapus (pada
  // dry-run: jumlah tunggakan saat ini).
  authDihapus: number
  authGagalHapus: number
  authTertunda: number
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
// berulang sampai hitungan nol. Tidak pernah menghapus isi laporan
// atau setoran; baris login Neon Auth akun jatuh tempo dicoba dihapus
// (lihat anonimkanAkun) dan kegagalannya dilaporkan, bukan ditelan.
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
    authDihapus: 0,
    authGagalHapus: 0,
    authTertunda: await hitung(
      `SELECT COUNT(*)::text AS jumlah FROM public.permintaan_hapus_akun
        WHERE status = 'dianonimkan' AND auth_dihapus_pada IS NULL`,
    ),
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

  // Akun jatuh tempo BARU plus tunggakan lama yang data aplikasinya
  // sudah teranonimkan tetapi baris loginnya belum terhapus (termasuk
  // baris 'dianonimkan' dari sebelum mekanisme ini ada). Anonimisasi
  // idempotent, jadi menjalankan ulang aman. Percobaan hapus login
  // yang gagal diberi jeda 1 hari supaya jalan retensi beruntun tidak
  // membanjiri audit dengan kegagalan yang sama.
  const jatuhTempo = await pool.query<{ user_id: string }>(
    `SELECT user_id::text AS user_id FROM public.permintaan_hapus_akun
      WHERE (status = 'menunggu' AND jadwal_pada <= now())
         OR (status = 'dianonimkan' AND auth_dihapus_pada IS NULL
             AND (auth_dicoba_pada IS NULL OR auth_dicoba_pada < now() - interval '1 day'))
      ORDER BY jadwal_pada LIMIT 20`,
  ).catch(() => null)
  for (const row of jatuhTempo?.rows ?? []) {
    const hasilAkun = await anonimkanAkun(row.user_id, actorId).catch((error) => {
      hasil.akunGagalDianonimkan += 1
      console.error('[retensi] gagal menganonimkan akun jatuh tempo:', error)
      return null
    })
    if (hasilAkun) {
      if (hasilAkun.auth.ok) hasil.authDihapus += 1
      else hasil.authGagalHapus += 1
    }
  }
  hasil.authTertunda = await hitung(
    `SELECT COUNT(*)::text AS jumlah FROM public.permintaan_hapus_akun
      WHERE status = 'dianonimkan' AND auth_dihapus_pada IS NULL`,
  )

  hasil.antreanHapusObjek = await hitung(`SELECT COUNT(*)::text AS jumlah FROM public.antrean_hapus_objek`)
  await catatAudit(actorId, 'retensi_dijalankan', { ...hasil, dryRun: false })
  return hasil
}

// ------------------------------------------------------------------
// Anonimisasi lulusan (28 Des 2026): pratinjau calon + eksekusi batch
// oleh admin. TIDAK ada cron/penjadwalan untuk ini dan retensi
// berkala (jalankanRetensi) TIDAK menyentuh lulusan — satu-satunya
// jalan adalah aksi admin eksplisit lewat endpoint
// /api/admin/privasi/lulusan sesudah melihat pratinjau.
//
// Syarat calon (sama persis untuk pratinjau dan validasi ulang saat
// eksekusi, supaya daftar basi tidak bisa menganonimkan akun yang
// syaratnya sudah berubah):
//   - tahun_lulus terisi dan <= batasTahunLulusCalon() (definisi 12
//     bulan di lib/lulusan-anonimisasi-shared.ts),
//   - belum dianonimkan (dianonimkan_pada kosong dan tidak ada
//     permintaan hapus akun berstatus 'dianonimkan'),
//   - peran bukan Admin (admin tidak pernah dianonimkan dari sini),
//   - jenis pengguna siswa bila kolomnya ada (tahun lulus guru/staff
//     yang tercatat keliru, mis. wali kelas XII saat rollover, tidak
//     menjadikan mereka calon).
// ------------------------------------------------------------------

export class LulusanAnonimisasiError extends Error {}

async function siapkanJalurLulusan(): Promise<{ saringJenis: string }> {
  if (!(await ensureKolomTahunLulus())) {
    throw new LulusanAnonimisasiError('Kolom tahun lulus belum siap di database. Jalur anonimisasi lulusan ditahan sampai kolomnya ada.')
  }
  if (!(await ensureTabelHapusAkun())) {
    throw new LulusanAnonimisasiError('Tabel permintaan hapus akun belum siap di database. Jalur anonimisasi lulusan ditahan.')
  }
  // Kolom jenis_pengguna ada di migrasi gabungan, tetapi DB lama bisa
  // saja belum memilikinya; saringan jenis hanya dipasang bila
  // kolomnya terbukti ada. Fragmen SQL ini statis, bukan masukan.
  const kolomJenis = await pool
    .query<{ ada: boolean }>(
      `SELECT EXISTS (
         SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'adiwiyata_user_roles'
            AND column_name = 'jenis_pengguna'
       ) AS ada`,
    )
    .catch(() => null)
  return {
    saringJenis: kolomJenis?.rows[0]?.ada ? `AND COALESCE(r.jenis_pengguna, 'siswa') = 'siswa'` : '',
  }
}

const SYARAT_CALON_LULUSAN = `
  r.tahun_lulus IS NOT NULL
  AND r.tahun_lulus <= $1
  AND r.dianonimkan_pada IS NULL
  AND COALESCE(r.role, 'visitor') <> 'admin'
  AND NOT EXISTS (
    SELECT 1 FROM public.permintaan_hapus_akun p
     WHERE p.user_id = r.user_id AND p.status = 'dianonimkan'
  )`

// Pratinjau calon anonimisasi lulusan untuk admin: hitungan total +
// daftar terbatas (nama/email hanya untuk admin yang meminta, supaya
// ia bisa memeriksa siapa yang akan dianonimkan). Tidak menulis apa
// pun selain DDL self-healing kolomnya.
export async function pratinjauAnonimisasiLulusan(
  sekarang: Date = new Date(),
): Promise<PratinjauAnonimisasiLulusan> {
  const { saringJenis } = await siapkanJalurLulusan()
  const batas = batasTahunLulusCalon(sekarang)
  // Hitungan tidak memakai hitung() yang menelan galat menjadi 0:
  // total yang salah lebih berbahaya daripada pratinjau yang gagal
  // dimuat, karena admin mengambil keputusan dari angka ini.
  const hitungan = await pool.query<{ jumlah: string }>(
    `SELECT COUNT(*)::text AS jumlah
       FROM public.adiwiyata_user_roles r
       JOIN neon_auth."user" u ON u.id = r.user_id
      WHERE ${SYARAT_CALON_LULUSAN} ${saringJenis}`,
    [batas],
  )
  const total = Number(hitungan.rows[0]?.jumlah ?? 0)
  const daftar = await pool.query<{
    user_id: string
    name: string | null
    email: string | null
    tahun_lulus: number
    role: string | null
    class_name: string | null
  }>(
    `SELECT r.user_id::text AS user_id, u.name, u.email, r.tahun_lulus,
            r.role, r.class_name
       FROM public.adiwiyata_user_roles r
       JOIN neon_auth."user" u ON u.id = r.user_id
      WHERE ${SYARAT_CALON_LULUSAN} ${saringJenis}
      ORDER BY r.tahun_lulus ASC, u.name ASC NULLS LAST, u.email ASC
      LIMIT $2`,
    [batas, BATAS_DAFTAR_CALON_LULUSAN],
  )
  const calon: CalonAnonimisasiLulusan[] = daftar.rows.map((row) => ({
    userId: row.user_id,
    nama: row.name ?? row.email ?? '',
    email: row.email ?? '',
    tahunLulus: row.tahun_lulus,
    peran: row.role ?? 'visitor',
    kelas: row.class_name ?? null,
  }))
  return {
    batasTahunLulus: batas,
    definisi: DEFINISI_12_BULAN_LULUSAN,
    total,
    batasDaftar: BATAS_DAFTAR_CALON_LULUSAN,
    calon,
  }
}

// Eksekusi anonimisasi lulusan untuk daftar akun pilihan admin dari
// pratinjau. Setiap akun divalidasi ulang terhadap syarat calon pada
// saat eksekusi; yang tidak lagi memenuhi syarat dilewati dan
// dilaporkan, bukan dianonimkan. Batch dibatasi
// BATCH_ANONIMISASI_LULUSAN akun. Konfirmasi kuat dan batas laju
// ditegakkan endpoint pemanggil; fungsi ini tidak dipanggil cron
// mana pun. Kegagalan satu akun tidak menggagalkan akun lain dalam
// batch, dan semuanya tercatat audit (akun_dianonimkan per akun dari
// anonimkanAkun + ringkasan lulusan_anonimisasi_dijalankan di sini,
// tanpa nama/email).
export async function eksekusiAnonimisasiLulusan(
  actorId: string,
  userIds: string[],
  sekarang: Date = new Date(),
): Promise<HasilEksekusiAnonimisasiLulusan> {
  const unik = [...new Set(userIds)]
  if (unik.length === 0) {
    throw new LulusanAnonimisasiError('Belum ada akun yang dipilih dari pratinjau.')
  }
  if (unik.length > BATCH_ANONIMISASI_LULUSAN) {
    throw new LulusanAnonimisasiError(
      `Satu eksekusi maksimal ${BATCH_ANONIMISASI_LULUSAN} akun. Ulangi pratinjau untuk batch berikutnya.`,
    )
  }
  if (unik.includes(actorId)) {
    throw new LulusanAnonimisasiError('Akun Admin yang sedang dipakai tidak dapat dianonimkan dari jalur lulusan.')
  }
  const { saringJenis } = await siapkanJalurLulusan()
  const batas = batasTahunLulusCalon(sekarang)
  const layak = await pool.query<{ user_id: string }>(
    `SELECT r.user_id::text AS user_id
       FROM public.adiwiyata_user_roles r
       JOIN neon_auth."user" u ON u.id = r.user_id
      WHERE ${SYARAT_CALON_LULUSAN} ${saringJenis}
        AND r.user_id = ANY($2::uuid[])`,
    [batas, unik],
  )
  const layakSet = new Set(layak.rows.map((row) => row.user_id))
  const hasil: HasilEksekusiAnonimisasiLulusan = {
    batasTahunLulus: batas,
    diminta: unik.length,
    berhasil: [],
    dilewati: unik.filter((userId) => !layakSet.has(userId)),
    gagal: [],
    loginBelumTerhapus: [],
  }
  for (const userId of unik) {
    if (!layakSet.has(userId)) continue
    try {
      const anonim = await anonimkanAkun(userId, actorId)
      hasil.berhasil.push(userId)
      if (!anonim.auth.ok) hasil.loginBelumTerhapus.push(userId)
    } catch (error) {
      console.error('[retensi] gagal menganonimkan lulusan:', error)
      hasil.gagal.push({
        userId,
        alasan: error instanceof Error ? error.message : 'Anonimisasi gagal, coba lagi dari pratinjau berikutnya.',
      })
    }
  }
  await catatAudit(actorId, 'lulusan_anonimisasi_dijalankan', {
    batasTahunLulus: batas,
    diminta: hasil.diminta,
    berhasil: hasil.berhasil.length,
    dilewati: hasil.dilewati.length,
    gagal: hasil.gagal.length,
    loginBelumTerhapus: hasil.loginBelumTerhapus.length,
  })
  return hasil
}
