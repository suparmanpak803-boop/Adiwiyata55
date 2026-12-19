import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { getPortalUser } from '@/lib/auth/access'
import { b2DeleteObject, b2PutObject, getB2Config } from '@/lib/b2'
import { pool } from '@/lib/db'
import { matchesMagicBytes } from '@/lib/file-magic'
import { stripMetadataGambar } from '@/lib/strip-metadata-gambar'
import { MAX_PHOTO_BYTES, PHOTO_TYPES } from '@/lib/laporan'
import { allowRequest } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'
const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

export async function POST(request: Request) {
  const origin = request.headers.get('origin')
  if (origin !== new URL(request.url).origin) return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 403 })
  const user = await getPortalUser()
  if (!user) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
  if (!(await allowRequest(`laporan-foto:${user.id}`, 15, 600, { failClosed: true }))) return NextResponse.json({ error: 'Terlalu banyak unggahan. Coba lagi nanti.' }, { status: 429 })

  const form = await request.formData().catch(() => null)
  const file = form?.get('file')
  if (!(file instanceof File)) return NextResponse.json({ error: 'File tidak ditemukan.' }, { status: 400 })
  if (!PHOTO_TYPES.includes(file.type)) return NextResponse.json({ error: 'Format harus JPG, PNG, atau WebP.' }, { status: 400 })
  if (file.size > MAX_PHOTO_BYTES) return NextResponse.json({ error: 'Ukuran foto maksimal 3 MB.' }, { status: 400 })
  const bytesAsli = Buffer.from(await file.arrayBuffer())
  // L-03: periksa isi berkas, bukan hanya MIME dari klien.
  if (!matchesMagicBytes(bytesAsli, file.type)) return NextResponse.json({ error: 'Isi berkas tidak sesuai format gambar.' }, { status: 400 })
  // Temuan audit 16: EXIF/XMP/komentar (termasuk GPS) dibuang di
  // server sebelum disimpan; struktur yang tidak bisa dibersihkan
  // dengan aman ditolak, bukan disimpan apa adanya.
  const bytes = stripMetadataGambar(bytesAsli, file.type)
  if (!bytes) return NextResponse.json({ error: 'Foto tidak bisa diproses dengan aman. Coba foto lain.' }, { status: 400 })

  const { config, missing } = getB2Config()
  if (!config) {
    console.error('[api/laporan/upload] env B2 belum lengkap:', missing.join(', '))
    return NextResponse.json({ error: 'Penyimpanan foto belum dikonfigurasi.' }, { status: 500 })
  }

  const pathname = `laporan/${randomBytes(16).toString('hex')}.${EXT[file.type]}`
  try {
    // Bucket B2 privat; tidak ada jalur publik.
    await b2PutObject(config, pathname, bytes, file.type)
  } catch {
    return NextResponse.json({ error: 'Foto belum dapat diunggah.' }, { status: 500 })
  }
  try {
    await pool.query(`INSERT INTO public.laporan_foto_unggahan (pathname, user_id) VALUES ($1, $2)`, [pathname, user.id])
  } catch (error) {
    // Objek sudah terunggah tapi catatannya gagal disimpan: hapus objek
    // supaya tidak jadi yatim, dan jawab JSON 500 (sebelumnya throw
    // ini lolos tanpa handler sehingga klien tidak mendapat pesan).
    console.error('[api/laporan/upload] gagal mencatat unggahan:', error)
    await b2DeleteObject(config, pathname)
    return NextResponse.json({ error: 'Foto belum dapat diunggah.' }, { status: 500 })
  }
  return NextResponse.json({ pathname })
}
