import { NextResponse, type NextRequest } from 'next/server'
import { getPortalUser } from '@/lib/auth/access'
import { b2GetObject, getB2Config } from '@/lib/b2'
import { pool } from '@/lib/db'
import { allowRequest } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

// Sajikan foto bukti laporan kinerja kader dari B2 (bucket privat).
// Wajib login. Temuan audit 16: hanya pemilik unggahan dan admin yang
// boleh membuka foto bukti — petugas lain tidak lagi bisa membuka
// semua bukti hanya dengan tahu pathname. Konsekuensi default aman
// ini: pembina yang bukan admin perlu dijadikan admin (atau pemilik
// mengunggah atas namanya) untuk memeriksa bukti; keputusan itu di
// pemilik situs. Tidak ada jalur publik.
export async function GET(request: NextRequest) {
  const user = await getPortalUser()
  if (!user) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
  // Batas laju pengambilan foto bukti (60/menit per pengguna).
  if (!(await allowRequest(`kader-bukti-file:${user.id}`, 60, 60))) return new NextResponse('Terlalu banyak permintaan.', { status: 429 })
  const pathname = request.nextUrl.searchParams.get('pathname') ?? ''
  if (!/^kader-bukti\/[a-f0-9]{32}\.(jpg|png|webp)$/.test(pathname)) return new NextResponse('Not found', { status: 404 })

  const allowed = await pool.query(
    `SELECT 1 FROM public.kader_bukti_unggahan
       WHERE pathname = $1 AND (user_id = $2 OR $3 = 'admin') LIMIT 1`,
    [pathname, user.id, user.role],
  ).catch(() => null)
  if (!allowed?.rowCount) return new NextResponse('Not found', { status: 404 })

  const { config, missing } = getB2Config()
  if (!config) {
    console.error('[api/kader-bukti/file] env B2 belum lengkap:', missing.join(', '))
    return NextResponse.json({ error: 'Penyimpanan foto belum dikonfigurasi.' }, { status: 500 })
  }

  // ETag sintetis dari pathname (pola /api/profil/foto): kunci objek tidak
  // berubah setelah diunggah, jadi pathname cukup sebagai penanda versi.
  const etag = `"${pathname}"`
  const ifNoneMatch = request.headers.get('if-none-match') ?? undefined
  if (ifNoneMatch === etag) {
    return new NextResponse(null, { status: 304, headers: { ETag: etag, 'Cache-Control': 'private, no-cache' } })
  }

  const b2 = await b2GetObject(config, pathname)
  if (!b2) return new NextResponse('Not found', { status: 404 })
  return new NextResponse(b2.body, { headers: { 'Content-Type': b2.contentType, ETag: etag, 'Cache-Control': 'private, no-cache' } })
}
