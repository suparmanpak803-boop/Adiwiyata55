import { get } from '@vercel/blob'
import { NextResponse, type NextRequest } from 'next/server'
import { getPortalUser } from '@/lib/auth/access'
import { b2GetObject, getB2Config } from '@/lib/b2'
import { pool } from '@/lib/db'
import { allowRequest } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const user = await getPortalUser()
  if (!user) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
  // B-13: batas laju pengambilan foto laporan (60/menit per pengguna).
  if (!(await allowRequest(`laporan-file:${user.id}`, 60, 60))) return new NextResponse('Terlalu banyak permintaan.', { status: 429 })
  const pathname = request.nextUrl.searchParams.get('pathname') ?? ''
  if (!/^laporan\/[a-f0-9]{32}\.(jpg|png|webp)$/.test(pathname)) return new NextResponse('Not found', { status: 404 })

  // Penanggung jawab hanya berhak selama peran sesinya masih
  // petugas: petugas yang masa berlakunya habis turun jadi
  // pengunjung (lib/auth/access.ts) dan tidak lagi bisa membuka
  // foto laporan tugas lamanya, walau penugasannya belum diganti.
  const allowed = await pool.query(
    `SELECT 1 FROM public.laporan_foto_unggahan WHERE pathname = $1 AND user_id = $2
     UNION ALL SELECT 1 FROM public.laporan_foto f JOIN public.laporan l ON l.id = f.laporan_id
       WHERE f.pathname = $1 AND (l.user_id = $2 OR $3 = 'admin' OR ($3 = 'petugas' AND l.penanggung_jawab = $2)) LIMIT 1`,
    [pathname, user.id, user.role],
  )
  if (!allowed.rowCount) return new NextResponse('Not found', { status: 404 })

  const { config, missing } = getB2Config()
  if (!config) {
    console.error('[api/laporan/file] env B2 belum lengkap:', missing.join(', '))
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
  if (b2) {
    return new NextResponse(b2.body, { headers: { 'Content-Type': b2.contentType, ETag: etag, 'Cache-Control': 'private, no-cache' } })
  }
  // Transisi aman: foto yang terunggah ke Blob sebelum pindah ke B2 tetap
  // tampil lewat fallback ini (privat dulu, lalu publik, meniru rantai
  // lama). Fallback Blob boleh dihapus pada bersih-bersih berikutnya
  // setelah dipastikan tidak ada lagi foto laporan di Blob.
  let result = await get(pathname, { access: 'private', ifNoneMatch }).catch(() => null)
  if (!result) result = await get(pathname, { access: 'public', ifNoneMatch }).catch(() => null)
  if (!result) return new NextResponse('Not found', { status: 404 })
  if (result.statusCode === 304) return new NextResponse(null, { status: 304, headers: { ETag: result.blob.etag, 'Cache-Control': 'private, no-cache' } })
  return new NextResponse(result.stream, { headers: { 'Content-Type': result.blob.contentType, ETag: result.blob.etag, 'Cache-Control': 'private, no-cache' } })
}
