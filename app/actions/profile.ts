'use server'

import { revalidatePath } from 'next/cache'
import { getPortalUser } from '@/lib/auth/access'
import { getB2Config, b2DeleteObject } from '@/lib/b2'
import { isB2FotoKey, simpanFotoProfil } from '@/lib/foto-profil'
import { NAMA_TAMPILAN_MAX, simpanNamaTampilan } from '@/lib/nama-tampilan'
import { simpanTema, type TemaAkun } from '@/lib/tema'
import { getClassMasterData, getFallbackClassMaster } from '@/lib/class-master'
import { normalizeClassCode } from '@/lib/class-codes'
import { pool } from '@/lib/db'
import { allowRequest } from '@/lib/rate-limit'

const PRESET_FOTO = ['daun', 'tumbler', 'bumi', 'siswa'] as const
export type PresetFotoId = (typeof PRESET_FOTO)[number]

export type SimpanPresetFotoResult = { ok: true } | { ok: false; error: string }

// Menyimpan avatar preset sebagai foto profil di server, supaya pilihan
// preset ikut akun ke semua perangkat (bukan hanya localStorage).
// Foto B2 lama dihapus bila ada; bila penghapusan gagal, objek lama hanya
// jadi sampah tak terpakai di bucket privat.
export async function savePresetFotoProfil(presetId: string): Promise<SimpanPresetFotoResult> {
  if (!(PRESET_FOTO as readonly string[]).includes(presetId)) {
    return { ok: false, error: 'Avatar tidak dikenal. Pilih avatar dari daftar.' }
  }
  const user = await getPortalUser()
  if (!user) return { ok: false, error: 'Kamu belum masuk. Masuk dulu, lalu simpan lagi.' }
  if (!(await allowRequest(`profil-foto-preset:${user.id}`, 10, 3600))) {
    return { ok: false, error: 'Terlalu banyak perubahan foto. Coba lagi satu jam lagi.' }
  }
  if (!(await simpanFotoProfil(user.id, `preset:${presetId}`))) {
    return { ok: false, error: 'Avatar belum berhasil disimpan. Periksa koneksi, lalu coba lagi.' }
  }
  const oldKey = user.fotoProfil
  if (isB2FotoKey(oldKey)) {
    const { config } = getB2Config()
    if (config) await b2DeleteObject(config, oldKey)
  }
  revalidatePath('/')
  return { ok: true }
}

export type SimpanKelasProfilResult =
  | { ok: true; className: string | null; nomorAbsen: number | null }
  | { ok: false; error: string }

// Menyimpan kelas dan nomor absen pengguna yang sudah masuk.
// Upsert ini tidak mengubah peran: bila baris peran belum ada, dibuat
// sebagai pengunjung; bila sudah ada, hanya kelas, nomor absen, dan
// waktu perbaruan yang berubah.
// Dipanggil dua argumen posisi, atau satu objek { className, nomorAbsen }
// seperti yang dipakai komponen dropdown profil.
export async function saveKelasProfil(
  classNameOrInput: string | null | { className: string | null; nomorAbsen: number | null },
  nomorAbsenArg?: number | null,
): Promise<SimpanKelasProfilResult> {
  const isObject = classNameOrInput !== null && typeof classNameOrInput === 'object'
  const className = isObject ? classNameOrInput.className : classNameOrInput
  const nomorAbsen = isObject ? classNameOrInput.nomorAbsen : (nomorAbsenArg ?? null)
  const user = await getPortalUser()
  if (!user) return { ok: false, error: 'Kamu belum masuk. Masuk dulu, lalu simpan lagi.' }
  // Batas laju perubahan profil (10/jam per pengguna).
  if (!(await allowRequest(`profil-kelas:${user.id}`, 10, 3600))) {
    return { ok: false, error: 'Terlalu banyak perubahan profil. Coba lagi satu jam lagi.' }
  }

  // Jenis pengguna dibaca dari DB lewat getPortalUser, bukan dari
  // parameter klien. Guru tidak memakai nomor absen, jadi nilai yang
  // dikirim klien diabaikan. Akun Staff TU tidak menyimpan kelas
  // maupun nomor absen, jadi keduanya harus kosong.
  if (user.jenisPengguna === 'staff_tu' && (className !== null || nomorAbsen !== null)) {
    return { ok: false, error: 'Akun Staff TU tidak menyimpan kelas. Kosongkan kelas dan nomor absen, lalu simpan lagi.' }
  }
  const nomorAbsenSimpan = user.jenisPengguna === 'guru' ? null : nomorAbsen

  // Temuan audit 13: kelas profil petugas adalah kelas penugasannya
  // (dipakai membatasi baca rekap/setoran), jadi petugas tidak boleh
  // menggantinya sendiri untuk memperluas cakupan — hanya admin lewat
  // panel petugas. Dinilai dari baris DB (bukan peran sesi) supaya
  // petugas kedaluwarsa yang terbaca pengunjung pun tidak bisa
  // menggeser penugasannya. Nomor absen tetap boleh diubah sendiri.
  const barisPeran = await pool
    .query<{ role: string | null; class_name: string | null }>(
      `SELECT role, class_name FROM public.adiwiyata_user_roles WHERE user_id = $1 LIMIT 1`,
      [user.id],
    )
    .catch(() => null)
  const peranDb = barisPeran?.rows[0]
  if (peranDb?.role === 'officer') {
    const kelasDiminta = className === null ? null : normalizeClassCode(className)
    const kelasPenugasan = normalizeClassCode(peranDb.class_name)
    if (kelasDiminta !== kelasPenugasan) {
      return {
        ok: false,
        error: kelasPenugasan
          ? `Kelas penugasanmu (${kelasPenugasan}) hanya bisa diubah admin. Hubungi admin bila penugasanmu berubah.`
          : 'Kelas penugasanmu belum ditetapkan admin. Hubungi admin untuk menetapkannya.',
      }
    }
  }

  let kelas: string | null = null
  if (className !== null) {
    const kode = normalizeClassCode(className)
    const master = await getClassMasterData().catch(() => getFallbackClassMaster())
    if (!kode || !master.classes.some((item) => item.active && item.code === kode)) {
      return { ok: false, error: 'Kelas tidak terdaftar atau tidak aktif. Pilih kelas dari daftar.' }
    }
    kelas = kode
  }
  if (nomorAbsenSimpan !== null && (!Number.isInteger(nomorAbsenSimpan) || nomorAbsenSimpan < 1 || nomorAbsenSimpan > 36)) {
    return { ok: false, error: 'Nomor absen harus 1 sampai 36, atau dikosongkan.' }
  }

  try {
    await pool.query(
      `INSERT INTO public.adiwiyata_user_roles (user_id, role, class_name, nomor_absen)
       VALUES ($1, 'visitor', $2, $3)
       ON CONFLICT (user_id) DO UPDATE SET
         class_name = EXCLUDED.class_name, nomor_absen = EXCLUDED.nomor_absen, updated_at = NOW()`,
      [user.id, kelas, nomorAbsenSimpan],
    )
  } catch {
    return { ok: false, error: 'Kelas belum berhasil disimpan. Periksa koneksi, lalu coba lagi.' }
  }
  revalidatePath('/')
  return { ok: true, className: kelas, nomorAbsen: nomorAbsenSimpan }
}

export type SimpanNamaTampilanResult =
  | { ok: true; namaTampilan: string }
  | { ok: false; error: string }

// Menyimpan nama tampilan pengguna yang sudah masuk, supaya nama tampil
// di semua perangkat (bukan hanya localStorage perangkat ini).
// Hanya pemilik akun yang bisa mengubah namanya sendiri: user.id selalu
// dari sesi server (getPortalUser), tidak pernah dari parameter klien.
export async function saveNamaTampilan(nama: string): Promise<SimpanNamaTampilanResult> {
  const next = typeof nama === 'string' ? nama.trim() : ''
  if (next === '') {
    return { ok: false, error: 'Nama tampilan tidak boleh kosong.' }
  }
  if (next.length > NAMA_TAMPILAN_MAX) {
    return { ok: false, error: `Nama tampilan maksimal ${NAMA_TAMPILAN_MAX} karakter.` }
  }
  const user = await getPortalUser()
  if (!user) return { ok: false, error: 'Kamu belum masuk. Masuk dulu, lalu simpan lagi.' }
  // Batas laju perubahan profil (10/jam per pengguna).
  if (!(await allowRequest(`profil-nama:${user.id}`, 10, 3600))) {
    return { ok: false, error: 'Terlalu banyak perubahan nama. Coba lagi satu jam lagi.' }
  }
  if (!(await simpanNamaTampilan(user.id, next))) {
    return { ok: false, error: 'Nama tampilan belum berhasil disimpan. Periksa koneksi, lalu coba lagi.' }
  }
  revalidatePath('/')
  return { ok: true, namaTampilan: next }
}

export type SimpanTemaResult =
  | { ok: true; tema: TemaAkun }
  | { ok: false; error: string }

// Menyimpan tema gelap/terang pengguna yang sudah masuk, supaya tema
// tampil sama di semua perangkat (bukan hanya preferensi perangkat ini).
// Hanya pemilik akun yang bisa mengubah temanya sendiri: user.id selalu
// dari sesi server (getPortalUser), tidak pernah dari parameter klien.
export async function saveTema(tema: string): Promise<SimpanTemaResult> {
  if (tema !== 'gelap' && tema !== 'terang') {
    return { ok: false, error: 'Tema tidak dikenal. Pilih gelap atau terang.' }
  }
  const user = await getPortalUser()
  if (!user) return { ok: false, error: 'Kamu belum masuk. Masuk dulu, lalu simpan lagi.' }
  // Batas laju perubahan profil (10/jam per pengguna).
  if (!(await allowRequest(`profil-tema:${user.id}`, 10, 3600))) {
    return { ok: false, error: 'Terlalu banyak perubahan tema. Coba lagi satu jam lagi.' }
  }
  if (!(await simpanTema(user.id, tema))) {
    return { ok: false, error: 'Tema belum berhasil disimpan. Periksa koneksi, lalu coba lagi.' }
  }
  revalidatePath('/')
  return { ok: true, tema }
}

// Statistik profil dari data setoran asli pengguna: jumlah setoran yang
// ia kirim dan jumlah hari berbeda saat ia membawa tumbler.
// Melempar Error bila query gagal; tidak pernah mengarang angka.
export async function getStatistikProfil(userId: string): Promise<{ setoran: number; hariTumbler: number }> {
  if (!userId) throw new Error('Statistik profil membutuhkan pengguna yang sudah masuk.')
  // K-4 (audit 7 Des 2026): statistik profil hanya boleh dibaca
  // pemiliknya. Satu-satunya pemanggil adalah halaman portal dengan id
  // dari sesi (app/page.tsx), jadi tidak ada pemakaian admin/petugas
  // yang sah untuk melihat statistik orang lain — tidak ada
  // pengecualian peran.
  const user = await getPortalUser()
  if (!user) throw new Error('Kamu belum masuk. Masuk dulu, lalu muat ulang halaman.')
  if (user.id !== userId) throw new Error('Statistik profil hanya bisa dilihat pemiliknya.')
  try {
    const result = await pool.query<{ setoran: number; hari_tumbler: number }>(
      `SELECT COUNT(*)::int AS setoran,
              COUNT(DISTINCT date) FILTER (WHERE tumbler > 0)::int AS hari_tumbler
         FROM public.adiwiyata_deposits
        WHERE user_id = $1`,
      [userId],
    )
    const row = result.rows[0]
    if (!row) throw new Error('Statistik profil belum dapat dimuat. Periksa koneksi, lalu muat ulang halaman.')
    return { setoran: row.setoran, hariTumbler: row.hari_tumbler }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Statistik profil')) throw error
    throw new Error('Statistik profil belum dapat dimuat. Periksa koneksi, lalu muat ulang halaman.')
  }
}
