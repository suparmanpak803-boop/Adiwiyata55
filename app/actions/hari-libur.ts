'use server'

import { revalidatePath } from 'next/cache'
import { requirePortalRole } from '@/lib/auth/access'
import { pool } from '@/lib/db'
import { allowRequest } from '@/lib/rate-limit'
import { ensureLiburSchema, tanggalIsoValid } from '@/lib/hari-sekolah'
import { MAKS_ENTRI_BULK, parseDaftarLibur, type BarisTidakValid, type EntriLibur } from '@/lib/parse-tanggal-libur'
import pdfParse from 'pdf-parse/lib/pdf-parse.js'

type HasilSimpan = { ok: true } | { ok: false; error: string }
type HasilPratinjauPdf =
  | { ok: true; entri: EntriLibur[]; tidakValid: BarisTidakValid[] }
  | { ok: false; error: string }
type HasilSimpanMassal =
  | { ok: true; baru: number; duplikat: number; disimpan: string[] }
  | { ok: false; error: string }

// Batas ukuran PDF yang diunggah (5 MB).
const BATAS_PDF_BYTE = 5 * 1024 * 1024

function isFile(value: unknown): value is File {
  return (
    typeof value === 'object' &&
    value !== null &&
    'arrayBuffer' in value &&
    'size' in value &&
    'name' in value &&
    typeof (value as { arrayBuffer: unknown }).arrayBuffer === 'function'
  )
}

function pesanGalat(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : ''
  if (message === 'UNAUTHORIZED') return 'Silakan login kembali.'
  if (message === 'FORBIDDEN') return 'Halaman ini hanya untuk Admin.'
  return fallback
}

// Menambah (atau memperbarui keterangan) satu tanggal libur.
// Tanggal yang sudah ada ditimpa keterangannya (UPSERT).
export async function tambahHariLibur(tanggal: unknown, keterangan: unknown): Promise<HasilSimpan> {
  try {
    const admin = await requirePortalRole(['admin'])
    // B-04: batas laju perubahan hari libur (30/jam per admin).
    if (!(await allowRequest(`hari-libur:${admin.id}`, 30, 3600, { failClosed: true }))) {
      return { ok: false, error: 'Terlalu banyak perubahan. Coba lagi nanti.' }
    }
    if (!tanggalIsoValid(tanggal)) return { ok: false, error: 'Tanggal libur tidak valid (format YYYY-MM-DD).' }
    const teks = typeof keterangan === 'string' ? keterangan.trim() : ''
    if (teks.length > 100) return { ok: false, error: 'Keterangan hari libur maksimal 100 karakter.' }
    await ensureLiburSchema()
    await pool.query(
      `INSERT INTO public.hari_libur (tanggal, keterangan) VALUES ($1::date, $2)
         ON CONFLICT (tanggal) DO UPDATE SET keterangan = EXCLUDED.keterangan`,
      [tanggal, teks],
    )
    revalidatePath('/admin/game')
    revalidatePath('/leaderboard')
    return { ok: true }
  } catch (error) {
    console.error('[hari-libur/tambah]', error)
    return { ok: false, error: pesanGalat(error, 'Hari libur belum berhasil disimpan. Periksa koneksi, lalu coba lagi.') }
  }
}

// Menghapus satu tanggal libur.
export async function hapusHariLibur(tanggal: unknown): Promise<HasilSimpan> {
  try {
    const admin = await requirePortalRole(['admin'])
    // B-04: batas laju perubahan hari libur (30/jam per admin).
    if (!(await allowRequest(`hari-libur:${admin.id}`, 30, 3600, { failClosed: true }))) {
      return { ok: false, error: 'Terlalu banyak perubahan. Coba lagi nanti.' }
    }
    if (!tanggalIsoValid(tanggal)) return { ok: false, error: 'Tanggal libur tidak valid (format YYYY-MM-DD).' }
    await ensureLiburSchema()
    await pool.query(`DELETE FROM public.hari_libur WHERE tanggal = $1::date`, [tanggal])
    revalidatePath('/admin/game')
    revalidatePath('/leaderboard')
    return { ok: true }
  } catch (error) {
    console.error('[hari-libur/hapus]', error)
    return { ok: false, error: pesanGalat(error, 'Hari libur belum berhasil dihapus. Periksa koneksi, lalu coba lagi.') }
  }
}

// Mengambil teks dari PDF yang diunggah lalu mengurai tanggal libur di
// dalamnya. HANYA pratinjau — tidak menyimpan apa pun. Bila PDF tidak
// berisi teks (mis. hasil pindai gambar) atau rusak, kembalikan pesan
// galat yang jujur, bukan daftar kosong diam-diam.
export async function pratinjauPdfLibur(formData: FormData): Promise<HasilPratinjauPdf> {
  try {
    const admin = await requirePortalRole(['admin'])
    // Unggah PDF lebih berat daripada tambah satu tanggal: 10/jam.
    if (!(await allowRequest(`hari-libur-pdf:${admin.id}`, 10, 3600, { failClosed: true }))) {
      return { ok: false, error: 'Terlalu banyak unggahan PDF. Coba lagi nanti.' }
    }
    const file = formData.get('file')
    if (!isFile(file)) return { ok: false, error: 'Pilih file PDF terlebih dahulu.' }
    if (file.size > BATAS_PDF_BYTE) return { ok: false, error: 'Ukuran file maksimal 5 MB.' }
    const nama = file.name.toLowerCase()
    if (!nama.endsWith('.pdf') && file.type !== 'application/pdf') {
      return { ok: false, error: 'File harus berformat PDF.' }
    }
    const buffer = Buffer.from(await file.arrayBuffer())
    if (buffer.subarray(0, 4).toString('latin1') !== '%PDF') {
      return { ok: false, error: 'File bukan PDF yang valid.' }
    }
    let teks = ''
    try {
      // Salinan Uint8Array persis: pdf-parse memakai .buffer mentah,
      // dan Buffer Node bisa berupa tampilan (view) ke pool 64 KB
      // dengan byteOffset != 0 — tanpa salinan ini ekstraksi gagal
      // dengan "bad XRef entry" untuk sebagian berkas.
      const hasil = await pdfParse(new Uint8Array(buffer))
      teks = hasil.text ?? ''
    } catch {
      return { ok: false, error: 'PDF tidak bisa dibaca. Pastikan file berisi teks, bukan hasil pindai gambar.' }
    }
    if (!teks.trim()) {
      return { ok: false, error: 'PDF tidak berisi teks yang bisa dibaca (mungkin hasil pindai gambar).' }
    }
    const { entri, tidakValid } = parseDaftarLibur(teks)
    if (entri.length === 0 && tidakValid.length === 0) {
      return { ok: false, error: 'Tidak ada tanggal libur yang ditemukan di PDF.' }
    }
    return { ok: true, entri, tidakValid }
  } catch (error) {
    console.error('[hari-libur/pdf]', error)
    return { ok: false, error: pesanGalat(error, 'PDF belum bisa dibaca. Periksa koneksi, lalu coba lagi.') }
  }
}

// Menyimpan banyak tanggal libur sekaligus (dari pratinjau PDF atau
// daftar tempel). Duplikat dilewati server (ON CONFLICT DO NOTHING),
// keterangan lama TIDAK ditimpa. Kembalikan hitungan baru vs duplikat
// yang sebenarnya terjadi di server.
export async function simpanLiburMassal(entri: unknown): Promise<HasilSimpanMassal> {
  try {
    const admin = await requirePortalRole(['admin'])
    // Penyimpanan massal: 10/jam per admin (terpisah dari tambah satu).
    if (!(await allowRequest(`hari-libur-bulk:${admin.id}`, 10, 3600, { failClosed: true }))) {
      return { ok: false, error: 'Terlalu banyak penyimpanan massal. Coba lagi nanti.' }
    }
    if (!Array.isArray(entri) || entri.length === 0) {
      return { ok: false, error: 'Tidak ada tanggal untuk disimpan.' }
    }
    if (entri.length > MAKS_ENTRI_BULK) {
      return { ok: false, error: `Maksimal ${MAKS_ENTRI_BULK} tanggal per unggahan.` }
    }
    const bersih: EntriLibur[] = []
    const dilihat = new Set<string>()
    for (const item of entri) {
      if (typeof item !== 'object' || item === null) {
        return { ok: false, error: 'Daftar tanggal tidak valid.' }
      }
      const { tanggal, keterangan } = item as { tanggal: unknown; keterangan: unknown }
      if (!tanggalIsoValid(tanggal)) {
        return { ok: false, error: `Tanggal tidak valid: ${String(tanggal)}.` }
      }
      if (dilihat.has(tanggal)) continue
      dilihat.add(tanggal)
      bersih.push({ tanggal, keterangan: typeof keterangan === 'string' ? keterangan.trim().slice(0, 100) : '' })
    }
    if (bersih.length === 0) return { ok: false, error: 'Tidak ada tanggal untuk disimpan.' }
    await ensureLiburSchema()
    const hasil = await pool.query<{ tanggal: string }>(
      `INSERT INTO public.hari_libur (tanggal, keterangan)
         SELECT * FROM unnest($1::date[], $2::text[])
         ON CONFLICT (tanggal) DO NOTHING
         RETURNING tanggal::text AS tanggal`,
      [bersih.map((item) => item.tanggal), bersih.map((item) => item.keterangan)],
    )
    const disimpan = hasil.rows.map((row) => row.tanggal).sort()
    revalidatePath('/admin/game')
    revalidatePath('/leaderboard')
    return { ok: true, baru: disimpan.length, duplikat: bersih.length - disimpan.length, disimpan }
  } catch (error) {
    console.error('[hari-libur/bulk]', error)
    return { ok: false, error: pesanGalat(error, 'Hari libur belum berhasil disimpan. Periksa koneksi, lalu coba lagi.') }
  }
}
