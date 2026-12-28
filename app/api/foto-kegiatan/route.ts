// Foto Kegiatan Ringan: unggah hanya guru/admin, foto sudah
// dikecilkan di HP (canvas re-encode menghapus EXIF) dan server
// tetap membuang metadata + memeriksa magic bytes sebelum masuk B2.
// Galeri publik hanya menampilkan foto yang lolos Buku Izin:
// tanpa_siswa ditegaskan uploader, atau semua siswa tertandai
// punya izin foto aktif. Selain itu tersembunyi (default aman).
import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { getPortalUser } from '@/lib/auth/access'
import { b2DeleteObject, b2PutObject, getB2Config } from '@/lib/b2'
import { pool } from '@/lib/db'
import { matchesMagicBytes } from '@/lib/file-magic'
import { stripMetadataGambar } from '@/lib/strip-metadata-gambar'
import { allowRequest, getClientIp } from '@/lib/rate-limit'
import { tanggalIsoValid } from '@/lib/hari-sekolah'
import { catatAudit } from '@/lib/audit-log'
import { UUID_RE, adalahGuruAdmin, asalSama, ensureBakSchema, hariIniJakarta, SQL_FOTO_TAMPIL_PUBLIK } from '@/lib/bak-gelombang1'

export const dynamic = 'force-dynamic'
// Foto ringan: klien mengecilkan ke maks 640px JPEG; server menolak
// di atas 600 KB supaya jalur ini tidak jadi unggah foto besar.
const MAKS_BYTE = 600 * 1024
const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

export async function GET(request: Request) {
  if (!(await allowRequest(`foto-kegiatan-lihat:${getClientIp(request)}`, 60, 60))) {
    return NextResponse.json({ error: 'Terlalu banyak permintaan. Coba lagi sebentar.' }, { status: 429 })
  }
  await ensureBakSchema()
  const user = await getPortalUser().catch(() => null)
  const guruAdmin = user ? adalahGuruAdmin(user) : false
  const foto = await pool.query(
    `SELECT f.id::text, f.judul, f.tanggal::text, f.tanpa_siswa,
            ${SQL_FOTO_TAMPIL_PUBLIK} AS tampil_publik,
            COALESCE((SELECT json_agg(json_build_object('id', s.siswa_id::text, 'nama', u.name))
                        FROM public.foto_kegiatan_siswa s
                        LEFT JOIN neon_auth."user" u ON u.id = s.siswa_id
                       WHERE s.foto_id = f.id), '[]'::json) AS siswa
       FROM public.foto_kegiatan f
      WHERE ($1::boolean OR ${SQL_FOTO_TAMPIL_PUBLIK})
      ORDER BY f.tanggal DESC, f.dibuat_pada DESC
      LIMIT 60`,
    [guruAdmin],
  )
  // Nama siswa tertandai hanya untuk guru/admin; publik cukup foto.
  const rows = (foto.rows as Record<string, unknown>[]).map((row) =>
    guruAdmin ? row : { id: row.id, judul: row.judul, tanggal: row.tanggal, tampil_publik: true },
  )
  return NextResponse.json({ foto: rows, bolehUnggah: guruAdmin })
}

export async function POST(request: Request) {
  if (!asalSama(request)) return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 403 })
  const user = await getPortalUser()
  if (!user) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
  if (!adalahGuruAdmin(user)) return NextResponse.json({ error: 'Hanya guru atau admin yang dapat mengunggah foto kegiatan.' }, { status: 403 })
  if (!(await allowRequest(`foto-kegiatan-unggah:${user.id}`, 30, 600, { failClosed: true }))) {
    return NextResponse.json({ error: 'Terlalu banyak unggahan. Coba lagi nanti.' }, { status: 429 })
  }
  const form = await request.formData().catch(() => null)
  const file = form?.get('file')
  if (!(file instanceof File)) return NextResponse.json({ error: 'File tidak ditemukan.' }, { status: 400 })
  if (!EXT[file.type]) return NextResponse.json({ error: 'Format harus JPG, PNG, atau WebP.' }, { status: 400 })
  if (file.size > MAKS_BYTE) return NextResponse.json({ error: 'Foto terlalu besar. Kecilkan dulu di HP (maksimal 600 KB).' }, { status: 400 })
  const judulMentah = form?.get('judul')
  const judul = typeof judulMentah === 'string' ? judulMentah.trim().slice(0, 80) : ''
  const tanggalMentah = form?.get('tanggal')
  const tanggal = typeof tanggalMentah === 'string' && tanggalIsoValid(tanggalMentah) && tanggalMentah <= hariIniJakarta() ? tanggalMentah : hariIniJakarta()
  const tanpaSiswa = form?.get('tanpaSiswa') === 'true'
  const bytesAsli = Buffer.from(await file.arrayBuffer())
  if (!matchesMagicBytes(bytesAsli, file.type)) return NextResponse.json({ error: 'Isi berkas tidak sesuai format gambar.' }, { status: 400 })
  const bytes = stripMetadataGambar(bytesAsli, file.type)
  if (!bytes) return NextResponse.json({ error: 'Foto tidak bisa diproses dengan aman. Coba foto lain.' }, { status: 400 })
  const { config, missing } = getB2Config()
  if (!config) {
    console.error('[api/foto-kegiatan] env B2 belum lengkap:', missing.join(', '))
    return NextResponse.json({ error: 'Penyimpanan foto belum dikonfigurasi.' }, { status: 500 })
  }
  await ensureBakSchema()
  const pathname = `foto-kegiatan/${randomBytes(16).toString('hex')}.${EXT[file.type]}`
  try {
    await b2PutObject(config, pathname, bytes, file.type)
  } catch {
    return NextResponse.json({ error: 'Foto belum dapat diunggah.' }, { status: 500 })
  }
  try {
    const hasil = await pool.query(
      `INSERT INTO public.foto_kegiatan (pathname, judul, tanggal, tanpa_siswa, diunggah_oleh)
       VALUES ($1, $2, $3, $4, $5) RETURNING id::text`,
      [pathname, judul, tanggal, tanpaSiswa, user.id],
    )
    await catatAudit(user.id, 'foto_kegiatan_unggah', { fotoId: hasil.rows[0]?.id, tanpaSiswa })
    return NextResponse.json({ ok: true, id: hasil.rows[0]?.id })
  } catch (error) {
    console.error('[api/foto-kegiatan] gagal mencatat unggahan:', error)
    await b2DeleteObject(config, pathname)
    return NextResponse.json({ error: 'Foto belum dapat diunggah.' }, { status: 500 })
  }
}

// Tandai/lepas siswa pada foto, atau ubah penegasan tanpa_siswa.
// Hanya guru/admin. Menandai siswa otomatis mematikan tanpa_siswa.
export async function PATCH(request: Request) {
  if (!asalSama(request)) return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 403 })
  const user = await getPortalUser()
  if (!user) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
  if (!adalahGuruAdmin(user)) return NextResponse.json({ error: 'Hanya guru atau admin yang dapat menandai siswa pada foto.' }, { status: 403 })
  if (!(await allowRequest(`foto-kegiatan-tandai:${user.id}`, 60, 3600, { failClosed: true }))) {
    return NextResponse.json({ error: 'Terlalu banyak perubahan. Coba lagi nanti.' }, { status: 429 })
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  const fotoId = body?.fotoId
  if (typeof fotoId !== 'string' || !UUID_RE.test(fotoId)) return NextResponse.json({ error: 'Foto tidak valid.' }, { status: 400 })
  await ensureBakSchema()
  const ada = await pool.query(`SELECT 1 FROM public.foto_kegiatan WHERE id = $1 LIMIT 1`, [fotoId])
  if (!ada.rowCount) return NextResponse.json({ error: 'Foto tidak ditemukan.' }, { status: 404 })
  if (typeof body?.tanpaSiswa === 'boolean') {
    await pool.query(`UPDATE public.foto_kegiatan SET tanpa_siswa = $2 WHERE id = $1`, [fotoId, body.tanpaSiswa])
    await catatAudit(user.id, 'foto_kegiatan_tanpa_siswa', { fotoId, tanpaSiswa: body.tanpaSiswa })
    return NextResponse.json({ ok: true })
  }
  const siswaId = body?.siswaId
  const tandai = body?.tandai
  if (typeof siswaId !== 'string' || !UUID_RE.test(siswaId) || typeof tandai !== 'boolean') {
    return NextResponse.json({ error: 'Data penandaan tidak valid.' }, { status: 400 })
  }
  const siswaAda = await pool.query(`SELECT 1 FROM neon_auth."user" WHERE id = $1 LIMIT 1`, [siswaId])
  if (!siswaAda.rowCount) return NextResponse.json({ error: 'Siswa tidak ditemukan.' }, { status: 404 })
  if (tandai) {
    await pool.query(
      `INSERT INTO public.foto_kegiatan_siswa (foto_id, siswa_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [fotoId, siswaId],
    )
    await pool.query(`UPDATE public.foto_kegiatan SET tanpa_siswa = false WHERE id = $1`, [fotoId])
  } else {
    await pool.query(`DELETE FROM public.foto_kegiatan_siswa WHERE foto_id = $1 AND siswa_id = $2`, [fotoId, siswaId])
  }
  await catatAudit(user.id, 'foto_kegiatan_tandai', { fotoId, siswaId, tandai })
  return NextResponse.json({ ok: true })
}
