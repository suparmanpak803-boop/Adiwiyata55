// Hak akses portal: memetakan sesi Neon Auth ke peran aplikasi.
//
// PERINGATAN — dua kosakata peran (bug R-01):
//   Database menyimpan: 'admin' | 'officer' | 'visitor'
//   Aplikasi memakai:   'admin' | 'petugas' | 'pengunjung'
// Pemetaan bolak-balik HANYA dilakukan di sini (dan di
// app/actions/admin-users.ts saat menulis). Kode lain tidak boleh
// membandingkan user.role dengan nilai DB, dan tidak boleh menulis
// nilai portal ke kolom role DB.
import { pool } from '@/lib/db'
import { getAuth } from '@/lib/auth/server'

export type PortalRole = 'admin' | 'petugas' | 'pengunjung'

export type JenisPengguna = 'siswa' | 'guru' | 'staff_tu'

export type PortalUser = {
  id: string
  name: string
  email: string
  /** Status verifikasi email dari Neon Auth (audit 20 Des 2026
   * temuan 9). Akun yang wajib verifikasi tetapi belum terverifikasi
   * tidak pernah sampai ke sini — getPortalUser mengembalikan null. */
  emailVerified: boolean
  role: PortalRole
  className: string | null
  nomorAbsen: number | null
  jenisPengguna: JenisPengguna
  // Foto profil dari server: null (belum ada), 'preset:<id>', atau kunci
  // objek B2 'foto-profil/...'. Klien memakai ini sebagai sumber kebenaran;
  // localStorage hanya cache/fallback untuk foto lama sebelum fitur ini.
  fotoProfil: string | null
  // Nama tampilan dari server (kolom nama_tampilan): null = pakai nama
  // akun. Bila diisi, nama ini tampil di semua perangkat.
  namaTampilan: string | null
  // Tema dari server (kolom tema): null = ikut preferensi perangkat;
  // 'gelap'/'terang' = pilihan akun, tampil di semua perangkat.
  tema: 'gelap' | 'terang' | null
}

function toJenisPengguna(dbValue: string | null | undefined): JenisPengguna {
  if (dbValue === 'guru' || dbValue === 'staff_tu') return dbValue
  return 'siswa'
}

function toPortalRole(dbRole: string | null | undefined): PortalRole {
  if (dbRole === 'admin') return 'admin'
  if (dbRole === 'officer') return 'petugas'
  return 'pengunjung'
}

function todayInJakarta(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
}

// Audit 20 Des 2026 temuan 9: verifikasi email WAJIB untuk akun yang
// dibuat sejak batas transisi ini. Akun lama yang terlanjur aktif
// sebelum kewajiban ini (dan mungkin belum pernah memverifikasi
// karena Neon Auth tidak mewajibkannya) TIDAK dikunci mendadak —
// mereka dibedakan lewat tanggal pembuatan akun dari sesi. Akun
// baru yang belum terverifikasi diperlakukan belum login oleh
// seluruh portal (getPortalUser null), jadi OTP bukan sekadar
// hiasan alur daftar. Batas bisa digeser lewat env
// VERIFIKASI_EMAIL_WAJIB_DARI (ISO 8601); nilai env yang rusak
// diabaikan dan batas bawaan dipakai. Pengaturan Neon Auth di
// dashboard (require email verification) tetap perlu dinyalakan
// admin supaya sign-in akun belum terverifikasi juga ditolak di
// sumbernya — cek di sini adalah pagar kedua yang tidak bergantung
// pada pengaturan itu.
const VERIFIKASI_WAJIB_DARI_BAWAAN = '2026-12-21T00:00:00+07:00'

function batasVerifikasiWajib(): number {
  const dariEnv = process.env.VERIFIKASI_EMAIL_WAJIB_DARI?.trim()
  const parsed = dariEnv ? Date.parse(dariEnv) : NaN
  return Number.isNaN(parsed) ? Date.parse(VERIFIKASI_WAJIB_DARI_BAWAAN) : parsed
}

/**
 * True bila akun ini wajib verifikasi email tetapi belum
 * terverifikasi. Diekspor untuk uji unit. `createdAt` yang hilang
 * atau tidak terbaca diperlakukan sebagai akun lama (tidak dikunci)
 * supaya perubahan bentuk sesi tidak mengunci semua pengguna;
 * sesi better-auth normal selalu membawa createdAt + emailVerified.
 */
export function wajibVerifikasiBelumTerpenuhi(authUser: {
  emailVerified?: unknown
  createdAt?: unknown
}): boolean {
  if (authUser.emailVerified === true) return false
  const dibuat =
    authUser.createdAt instanceof Date
      ? authUser.createdAt.getTime()
      : typeof authUser.createdAt === 'string'
        ? Date.parse(authUser.createdAt)
        : NaN
  if (Number.isNaN(dibuat)) return false
  return dibuat >= batasVerifikasiWajib()
}

// null = belum login. Caller yang memutuskan: 401 / redirect / batasan.
// Melempar Error bila sesi ada tapi peran di DB tidak bisa dibaca
// (jangan diam-diam menurunkan pengguna jadi pengunjung).
export async function getPortalUser(): Promise<PortalUser | null> {
  const { data: session } = await getAuth().getSession()
  const authUser = session?.user
  if (!authUser?.id) return null
  // Akun baru yang emailnya belum terverifikasi = belum login untuk
  // portal (temuan 9). Akun lama sebelum batas transisi tetap masuk.
  if (wajibVerifikasiBelumTerpenuhi(authUser as { emailVerified?: unknown; createdAt?: unknown })) {
    return null
  }

  const result = await pool.query<{ role: string | null; class_name: string | null; expires_on: string | null }>(
    `SELECT role, class_name, expires_on::text AS expires_on FROM public.adiwiyata_user_roles WHERE user_id = $1 LIMIT 1`,
    [authUser.id],
  )
  const row = result.rows[0]
  let role = toPortalRole(row?.role)
  let className = row?.class_name ?? null
  // Akun petugas yang masa berlakunya habis kembali jadi pengunjung.
  if (role === 'petugas' && row?.expires_on && row.expires_on < todayInJakarta()) {
    role = 'pengunjung'
    className = null
  }
  // Nomor absen dibaca lewat query kedua: kolomnya baru ada di DB
  // setelah admin mengetuk perbaikan tabel, jadi kegagalan di sini
  // tidak boleh menggagalkan pembacaan peran dan kelas di atas.
  let nomorAbsen: number | null = null
  try {
    const absen = await pool.query<{ nomor_absen: number | null }>(
      `SELECT nomor_absen FROM public.adiwiyata_user_roles WHERE user_id = $1 LIMIT 1`,
      [authUser.id],
    )
    const value = absen.rows[0]?.nomor_absen
    nomorAbsen = typeof value === 'number' ? value : null
  } catch {
    nomorAbsen = null
  }
  // Jenis pengguna dibaca lewat query ketiga dengan pola yang sama:
  // kolomnya baru ada di DB setelah admin mengetuk perbaikan tabel,
  // jadi kegagalan di sini tidak boleh menggagalkan pembacaan di atas.
  // Nilai yang tidak dikenali dibaca sebagai siswa.
  let jenisPengguna: JenisPengguna = 'siswa'
  try {
    const jenis = await pool.query<{ jenis_pengguna: string | null }>(
      `SELECT jenis_pengguna FROM public.adiwiyata_user_roles WHERE user_id = $1 LIMIT 1`,
      [authUser.id],
    )
    jenisPengguna = toJenisPengguna(jenis.rows[0]?.jenis_pengguna)
  } catch {
    jenisPengguna = 'siswa'
  }
  // Foto profil dibaca lewat query keempat dengan pola yang sama:
  // kolomnya baru ada di DB setelah migrasi (atau setelah unggahan
  // pertama yang membuatnya sendiri), jadi kegagalan di sini tidak
  // boleh menggagalkan pembacaan di atas.
  let fotoProfil: string | null = null
  try {
    const foto = await pool.query<{ foto_profil: string | null }>(
      `SELECT foto_profil FROM public.adiwiyata_user_roles WHERE user_id = $1 LIMIT 1`,
      [authUser.id],
    )
    fotoProfil = foto.rows[0]?.foto_profil ?? null
  } catch {
    fotoProfil = null
  }
  // Nama tampilan dibaca lewat query kelima dengan pola yang sama:
  // kolomnya baru ada di DB setelah migrasi (atau setelah simpan
  // pertama yang membuatnya sendiri), jadi kegagalan di sini tidak
  // boleh menggagalkan pembacaan di atas.
  let namaTampilan: string | null = null
  try {
    const nama = await pool.query<{ nama_tampilan: string | null }>(
      `SELECT nama_tampilan FROM public.adiwiyata_user_roles WHERE user_id = $1 LIMIT 1`,
      [authUser.id],
    )
    const value = nama.rows[0]?.nama_tampilan
    namaTampilan = typeof value === 'string' && value.trim() !== '' ? value : null
  } catch {
    namaTampilan = null
  }
  // Tema dibaca lewat query keenam dengan pola yang sama: kolomnya
  // baru ada di DB setelah migrasi (atau setelah simpan pertama yang
  // membuatnya sendiri), jadi kegagalan di sini tidak boleh
  // menggagalkan pembacaan di atas. Nilai selain 'gelap'/'terang'
  // dibaca sebagai null (ikut preferensi perangkat).
  let tema: 'gelap' | 'terang' | null = null
  try {
    const temaQuery = await pool.query<{ tema: string | null }>(
      `SELECT tema FROM public.adiwiyata_user_roles WHERE user_id = $1 LIMIT 1`,
      [authUser.id],
    )
    const value = temaQuery.rows[0]?.tema
    tema = value === 'gelap' || value === 'terang' ? value : null
  } catch {
    tema = null
  }
  return {
    id: authUser.id,
    name: (authUser as { name?: string | null }).name ?? '',
    email: (authUser as { email?: string | null }).email ?? '',
    emailVerified: (authUser as { emailVerified?: unknown }).emailVerified === true,
    role,
    className,
    nomorAbsen,
    jenisPengguna,
    fotoProfil,
    namaTampilan,
    tema,
  }
}

export async function requirePortalRole(roles: PortalRole[]): Promise<PortalUser> {
  const user = await getPortalUser()
  if (!user) throw new Error('UNAUTHORIZED')
  if (!roles.includes(user.role)) throw new Error('FORBIDDEN')
  return user
}
