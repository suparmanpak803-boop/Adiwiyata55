'use server'

import { revalidatePath } from 'next/cache'
import { asc, eq } from 'drizzle-orm'
import { db, pool } from '@/lib/db'
import { adiwiyataUserRoles, neonAuthUsers } from '@/lib/db/schema'
import { BULK_PETUGAS_MAX_EMAILS, classifyBulkTarget, emptyBulkSummary, parseBulkPetugasRows, resolveBulkDurasi, type BulkPetugasBaris, type BulkSummary } from '@/lib/bulk-petugas'
import { getFallbackClassMaster, getClassMasterData } from '@/lib/class-master'
import { normalizeClassCode } from '@/lib/class-codes'
import { requirePortalRole, type JenisPengguna } from '@/lib/auth/access'
import { allowRequest } from '@/lib/rate-limit'
import { getManagedAccounts, type ManagedPortalRole } from '@/lib/admin-user-management'
import { catatAudit } from '@/lib/audit-log'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

class UserManagementError extends Error {}

function isManagedPortalRole(value: unknown): value is ManagedPortalRole {
  return value === 'admin' || value === 'petugas' || value === 'pengunjung'
}

function isJenisPengguna(value: unknown): value is JenisPengguna {
  return value === 'siswa' || value === 'guru' || value === 'staff_tu'
}

function toDatabaseRole(role: ManagedPortalRole) {
  if (role === 'petugas') return 'officer' as const
  if (role === 'pengunjung') return 'visitor' as const
  return 'admin' as const
}

export async function searchAdminUsers(search: string) {
  try {
    await requirePortalRole(['admin'])
    const accounts = await getManagedAccounts(typeof search === 'string' ? search : '')
    return { success: true as const, accounts }
  } catch {
    return { success: false as const, error: 'Daftar akun tidak dapat dimuat. Pastikan sesi Admin masih aktif.' }
  }
}

export async function updateAdminUserRole(input: { userId: string; role: ManagedPortalRole; className: string; expiresOn: string | null }) {
  try {
    const actor = await requirePortalRole(['admin'])
    // M-07: batas laju perubahan peran (10/menit per admin).
    if (!(await allowRequest(`peran:${actor.id}`, 10, 60))) throw new UserManagementError('Terlalu banyak perubahan peran. Coba lagi sebentar.')
    if (!input || typeof input !== 'object' || typeof input.userId !== 'string' || !UUID_PATTERN.test(input.userId)) {
      throw new UserManagementError('Akun yang dipilih tidak ditemukan. Muat ulang halaman lalu coba lagi.')
    }
    if (!isManagedPortalRole(input.role)) throw new UserManagementError('Peran yang dipilih tidak dikenali. Pilih peran yang tersedia.')

    const userId = input.userId
    const role = input.role
    let assignedClass: string | null = null

    if (role === 'petugas') {
      const requestedClass = typeof input.className === 'string' ? input.className.trim() : ''
      const normalizedClass = normalizeClassCode(requestedClass)
      if (!normalizedClass) throw new UserManagementError('Pilih kelas aktif untuk akun petugas.')
      const master = await getClassMasterData().catch(() => getFallbackClassMaster())
      const matchedClass = master.classes.find((item) => item.active && normalizeClassCode(item.code) === normalizedClass)
      if (!matchedClass) throw new UserManagementError('Kelas tidak ditemukan atau sudah tidak aktif.')
      assignedClass = matchedClass.code
    }

    const expiresOn = role === 'petugas' && typeof input.expiresOn === 'string' && input.expiresOn ? input.expiresOn : null
    const parsedExpiry = expiresOn ? new Date(`${expiresOn}T00:00:00.000Z`) : null
    // "Hari ini" dihitung dalam WIB: di 00:00–07:00 WIB tanggal UTC
    // masih hari kemarin, sehingga tanggal berakhir hari ini (Jakarta)
    // sempat ditolak sebagai tanggal lampau.
    const todayJakarta = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
    if (expiresOn && (!/^\d{4}-\d{2}-\d{2}$/.test(expiresOn) || Number.isNaN(parsedExpiry?.getTime()) || parsedExpiry?.toISOString().slice(0, 10) !== expiresOn || expiresOn < todayJakarta)) {
      throw new UserManagementError('Tanggal berakhir harus hari ini atau tanggal setelahnya.')
    }

    const databaseRole = toDatabaseRole(role)
    // Temuan audit 20: nilai lama ditangkap untuk jejak audit.
    let nilaiLama: { role: string | null; className: string | null; expiresOn: string | null } = { role: null, className: null, expiresOn: null }
    await db.transaction(async (transaction) => {
      const [target] = await transaction
        .select({ id: neonAuthUsers.id, role: adiwiyataUserRoles.role, className: adiwiyataUserRoles.className, expiresOn: adiwiyataUserRoles.expiresOn })
        .from(neonAuthUsers)
        .leftJoin(adiwiyataUserRoles, eq(adiwiyataUserRoles.userId, neonAuthUsers.id))
        .where(eq(neonAuthUsers.id, userId))
        .limit(1)

      if (!target) throw new UserManagementError('Akun tidak ditemukan.')
      nilaiLama = { role: target.role, className: target.className, expiresOn: target.expiresOn }
      if (target.id === actor.id && role !== 'admin') {
        throw new UserManagementError('Peran Admin akun yang sedang digunakan tidak dapat diturunkan dari panel ini.')
      }

      if (target.role === 'admin' && databaseRole !== 'admin') {
        const admins = await transaction
          .select({ userId: adiwiyataUserRoles.userId })
          .from(adiwiyataUserRoles)
          .where(eq(adiwiyataUserRoles.role, 'admin'))
          .orderBy(asc(adiwiyataUserRoles.userId))
          .for('update')
        if (admins.length <= 1) throw new UserManagementError('Peran Admin terakhir tidak dapat dihapus. Tetapkan Admin lain terlebih dahulu.')
      }

      await transaction
        .insert(adiwiyataUserRoles)
        .values({ userId, role: databaseRole, className: assignedClass, expiresOn, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: adiwiyataUserRoles.userId,
          set: { role: databaseRole, className: assignedClass, expiresOn, updatedAt: new Date() },
        })
    })

    await catatAudit(actor.id, 'peran_ubah', {
      targetUserId: userId,
      lama: nilaiLama,
      baru: { role: databaseRole, className: assignedClass, expiresOn },
    })
    revalidatePath('/admin/petugas')
    revalidatePath('/')
    revalidatePath('/laporan-kader')
    return { success: true as const }
  } catch (error) {
    if (error instanceof UserManagementError) return { success: false as const, error: error.message }
    if (error instanceof Error && (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN')) {
      return { success: false as const, error: 'Sesi Admin tidak valid. Silakan masuk kembali.' }
    }
    return { success: false as const, error: 'Perubahan akses belum berhasil disimpan. Periksa koneksi, lalu coba lagi.' }
  }
}

export type BulkPetugasFailure = { email: string; alasan: string }

export type BulkPetugasResult =
  | {
      success: true
      ringkasan: BulkSummary
      ditambahkan: string[]
      diperbarui: string[]
      tidakDitemukan: string[]
      dilewati: BulkPetugasFailure[]
      gagal: BulkPetugasFailure[]
    }
  | { success: false; error: string }

// Validasi kelas + masa berlaku untuk petugas massal — aturan yang sama
// dengan updateAdminUserRole (kelas harus aktif di master, tanggal
// berakhir tidak boleh lampau dalam WIB), supaya satu sumber kebenaran
// per aturan tidak bercabang diam-diam.
async function resolveBulkPetugasClass(className: string): Promise<string> {
  const normalizedClass = normalizeClassCode(typeof className === 'string' ? className.trim() : '')
  if (!normalizedClass) throw new UserManagementError('Pilih kelas yang menjadi tanggung jawab petugas.')
  const master = await getClassMasterData().catch(() => getFallbackClassMaster())
  const matchedClass = master.classes.find((item) => item.active && normalizeClassCode(item.code) === normalizedClass)
  if (!matchedClass) throw new UserManagementError('Kelas tidak ditemukan atau sudah tidak aktif.')
  return matchedClass.code
}

function validateBulkPetugasExpiry(expiresOn: string | null): string | null {
  if (!expiresOn) return null
  const parsedExpiry = new Date(`${expiresOn}T00:00:00.000Z`)
  const todayJakarta = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expiresOn) || Number.isNaN(parsedExpiry?.getTime()) || parsedExpiry?.toISOString().slice(0, 10) !== expiresOn || expiresOn < todayJakarta) {
    throw new UserManagementError('Tanggal berakhir harus hari ini atau tanggal setelahnya.')
  }
  return expiresOn
}

// Selesaikan masa berlaku satu baris: durasi per baris menang atas
// tanggal global; tanggal per baris yang sudah lewat hanya menggagalkan
// baris itu (bukan seluruh kiriman).
function resolveBarisExpiry(
  row: BulkPetugasBaris,
  expiresGlobal: string | null,
  todayJakarta: string,
): { expiresOn: string | null } | { error: string } {
  const resolved = resolveBulkDurasi(row.durasi, todayJakarta)
  const expiresOn = resolved ?? expiresGlobal
  if (row.durasi.jenis === 'tanggal' && expiresOn !== null && expiresOn < todayJakarta) {
    return { error: 'tanggal berakhir sudah lewat' }
  }
  return { expiresOn }
}

// Tambah petugas massal: tempel daftar email, satu per baris, format
// `email|peran|durasi` (peran: admin/petugas, kosong = petugas; durasi:
// `20hari`, angka hari, tanggal YYYY-MM-DD, atau kosong = tanggal
// global). Email polos tetap berarti petugas. Peran yang diberikan
// mengikuti tiap baris; baris admin tidak memakai kelas tugas
// (className null) dan masa berlakunya tetap TERCATAT, tapi tidak
// membuat admin kedaluwarsa otomatis — lib/auth/access.ts hanya
// memberlakukan masa berlaku untuk petugas. Akun admin — diri sendiri
// maupun admin lain — tidak pernah diturunkan lewat bulk; akun yang
// sudah Admin dan diminta admin dilewati. Klasifikasi dari snapshot
// dibentengi upsert bersyarat (WHERE role <> 'admin'), jadi target
// yang naik jadi admin di tengah pemrosesan tetap tidak tertimpa.
// Jenis pengguna TIDAK disentuh
// (upsert di bawah hanya menulis role/className/expiresOn, jadi jenis
// lama tetap). Email yang belum pernah login tidak ada di
// neon_auth.user, jadi dilaporkan "tidak ditemukan", bukan dibuatkan akun.
export async function addBulkPetugas(input: { emailText: string; className: string; expiresOn: string | null }): Promise<BulkPetugasResult> {
  try {
    const actor = await requirePortalRole(['admin'])
    // Batas laju seperti action sejenis (10/menit per admin).
    if (!(await allowRequest(`petugas-massal:${actor.id}`, 10, 60))) throw new UserManagementError('Terlalu banyak pengiriman petugas massal. Coba lagi sebentar.')
    if (!input || typeof input !== 'object' || typeof input.emailText !== 'string') {
      throw new UserManagementError('Daftar email belum diisi.')
    }
    // Batas panjang SEBELUM parse: kiriman sah paling besar 100 baris
    // email|peran|durasi, jadi teks jauh di atas itu ditolak utuh
    // daripada di-parse dan diecho balik per baris.
    if (input.emailText.length > 30000) {
      throw new UserManagementError(`Daftar email terlalu panjang. Maksimal ${BULK_PETUGAS_MAX_EMAILS} email per kiriman, satu email per baris.`)
    }

    const { baris, tidakValid } = parseBulkPetugasRows(input.emailText)
    if (baris.length === 0) {
      throw new UserManagementError(tidakValid.length > 0
        ? 'Tidak ada email valid yang bisa diproses. Periksa format tiap baris: email, atau email|peran|durasi.'
        : 'Daftar email masih kosong. Tempel satu email per baris.')
    }
    if (baris.length > BULK_PETUGAS_MAX_EMAILS) {
      throw new UserManagementError(`Maksimal ${BULK_PETUGAS_MAX_EMAILS} email per kiriman. Daftar ini berisi ${baris.length} email unik.`)
    }

    // Kelas hanya dibutuhkan bila ada baris petugas; baris admin tidak
    // memakai kelas tugas.
    const adaPetugas = baris.some((row) => row.peran === 'petugas')
    const assignedClass = adaPetugas ? await resolveBulkPetugasClass(input.className) : null
    const expiresGlobal = validateBulkPetugasExpiry(typeof input.expiresOn === 'string' && input.expiresOn ? input.expiresOn : null)
    // "Hari ini" dihitung dalam WIB, sama seperti validasi tanggal di atas.
    const todayJakarta = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())

    const found = await pool.query<{ id: string; email: string; role: string | null; class_name: string | null; expires_on: string | null }>(
      `SELECT u.id::text AS id, lower(u.email) AS email, r.role, r.class_name, r.expires_on::text AS expires_on
         FROM neon_auth."user" u
         LEFT JOIN public.adiwiyata_user_roles r ON r.user_id = u.id
        WHERE lower(u.email) = ANY($1::text[])`,
      [baris.map((row) => row.email)],
    )
    const targetByEmail = new Map(found.rows.map((row) => [row.email, row]))

    const ringkasan = emptyBulkSummary()
    const ditambahkan: string[] = []
    const diperbarui: string[] = []
    const tidakDitemukan: string[] = []
    const dilewati: BulkPetugasFailure[] = []
    const gagal: BulkPetugasFailure[] = tidakValid.map((item) => ({ email: item.baris, alasan: item.alasan }))
    ringkasan.gagal = gagal.length

    for (const row of baris) {
      const email = row.email
      const target = targetByEmail.get(email)
      if (!target) {
        ringkasan.tidakDitemukan += 1
        tidakDitemukan.push(email)
        continue
      }
      const decision = classifyBulkTarget(
        { id: target.id, role: target.role === 'admin' || target.role === 'officer' || target.role === 'visitor' ? target.role : null },
        actor.id,
        row.peran,
      )
      if (decision.outcome === 'dilewati') {
        ringkasan.dilewati += 1
        dilewati.push({ email, alasan: decision.reason ?? 'Akun dilewati.' })
        continue
      }
      const expiry = resolveBarisExpiry(row, expiresGlobal, todayJakarta)
      if ('error' in expiry) {
        ringkasan.gagal += 1
        gagal.push({ email, alasan: expiry.error })
        continue
      }
      const databaseRole = row.peran === 'admin' ? 'admin' as const : 'officer' as const
      const rowClassName = row.peran === 'admin' ? null : assignedClass
      try {
        // Upsert BERSYARAT, bukan upsert buta dari snapshot di atas:
        // baris peran yang kini admin tidak pernah diubah bulk, peran
        // apa pun yang diminta. Bila target naik jadi admin di antara
        // SELECT snapshot dan upsert ini, syarat WHERE membuat
        // upsert tidak menulis apa pun (rowCount 0) alih-alih
        // menurunkannya kembali jadi petugas atau menimpa kelas dan
        // masa berlaku admin barunya. Promosi petugas/pengunjung ke
        // admin tetap jalan karena peran lamanya bukan admin.
        const hasilUpsert = await pool.query(
          `INSERT INTO public.adiwiyata_user_roles (user_id, role, class_name, expires_on, updated_at)
           VALUES ($1::uuid, $2, $3, $4::date, now())
           ON CONFLICT (user_id) DO UPDATE SET
             role = EXCLUDED.role,
             class_name = EXCLUDED.class_name,
             expires_on = EXCLUDED.expires_on,
             updated_at = now()
           WHERE public.adiwiyata_user_roles.role <> 'admin'`,
          [target.id, databaseRole, rowClassName, expiry.expiresOn],
        )
        if ((hasilUpsert.rowCount ?? 0) === 0) {
          ringkasan.dilewati += 1
          dilewati.push({
            email,
            alasan: row.peran === 'admin' ? 'Akun sudah Admin.' : 'Akun admin lain tidak diubah menjadi petugas.',
          })
          continue
        }
        // Temuan audit 20: jejak per akun (tanpa email di log).
        await catatAudit(actor.id, 'petugas_massal', {
          targetUserId: target.id,
          lama: { role: target.role, className: target.class_name, expiresOn: target.expires_on },
          baru: { role: databaseRole, className: rowClassName, expiresOn: expiry.expiresOn },
        })
        if (decision.outcome === 'diperbarui') {
          ringkasan.diperbarui += 1
          diperbarui.push(email)
        } else {
          ringkasan.ditambahkan += 1
          ditambahkan.push(email)
        }
      } catch {
        ringkasan.gagal += 1
        gagal.push({ email, alasan: 'Gagal menyimpan akses. Coba kirim lagi email ini.' })
      }
    }

    revalidatePath('/admin/petugas')
    revalidatePath('/')
    revalidatePath('/laporan-kader')
    return { success: true, ringkasan, ditambahkan, diperbarui, tidakDitemukan, dilewati, gagal }
  } catch (error) {
    if (error instanceof UserManagementError) return { success: false as const, error: error.message }
    if (error instanceof Error && (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN')) {
      return { success: false as const, error: 'Sesi Admin tidak valid. Silakan masuk kembali.' }
    }
    return { success: false as const, error: 'Penambahan petugas massal belum berhasil. Periksa koneksi, lalu coba lagi.' }
  }
}

export async function setJenisPengguna(targetUserId: string, jenis: JenisPengguna) {
  try {
    const actor = await requirePortalRole(['admin'])
    // Batas laju perubahan jenis pengguna (10/menit per admin).
    if (!(await allowRequest(`jenis-pengguna:${actor.id}`, 10, 60))) throw new UserManagementError('Terlalu banyak perubahan jenis pengguna. Coba lagi sebentar.')
    if (typeof targetUserId !== 'string' || !UUID_PATTERN.test(targetUserId)) {
      throw new UserManagementError('Akun yang dipilih tidak ditemukan. Muat ulang halaman lalu coba lagi.')
    }
    if (!isJenisPengguna(jenis)) throw new UserManagementError('Jenis pengguna yang dipilih tidak dikenali. Pilih jenis yang tersedia.')

    let jenisLama: string | null = null
    await db.transaction(async (transaction) => {
      const [target] = await transaction
        .select({ id: neonAuthUsers.id, role: adiwiyataUserRoles.role, jenisPengguna: adiwiyataUserRoles.jenisPengguna })
        .from(neonAuthUsers)
        .leftJoin(adiwiyataUserRoles, eq(adiwiyataUserRoles.userId, neonAuthUsers.id))
        .where(eq(neonAuthUsers.id, targetUserId))
        .limit(1)

      if (!target) throw new UserManagementError('Akun tidak ditemukan.')
      jenisLama = target.jenisPengguna
      // Jenis pengguna hanya label identitas akun dan tidak mengubah
      // izin apa pun, jadi admin boleh mengubah jenis dirinya sendiri
      // maupun admin lain. Tidak ada guard admin-terakhir di sini.
      await transaction
        .insert(adiwiyataUserRoles)
        .values({ userId: targetUserId, role: target.role ?? 'visitor', jenisPengguna: jenis, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: adiwiyataUserRoles.userId,
          set: { jenisPengguna: jenis, updatedAt: new Date() },
        })
    })

    await catatAudit(actor.id, 'jenis_pengguna_ubah', { targetUserId, lama: jenisLama, baru: jenis })
    revalidatePath('/admin/petugas')
    return { success: true as const }
  } catch (error) {
    if (error instanceof UserManagementError) return { success: false as const, error: error.message }
    if (error instanceof Error && (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN')) {
      return { success: false as const, error: 'Sesi Admin tidak valid. Silakan masuk kembali.' }
    }
    return { success: false as const, error: 'Perubahan jenis pengguna belum berhasil disimpan. Periksa koneksi, lalu coba lagi.' }
  }
}
