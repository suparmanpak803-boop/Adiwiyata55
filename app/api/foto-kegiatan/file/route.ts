// Sajian berkas foto kegiatan dari B2 privat. Publik hanya bila foto
// lolos Buku Izin (SQL_FOTO_TAMPIL_PUBLIK); guru/admin boleh melihat semua
// untuk mengelola penandaan. Selain itu 404 (bukan 403, supaya
// keberadaan foto tanpa izin tidak bocor).
import { NextResponse, type NextRequest } from 'next/server'
import { getPortalUser } from '@/lib/auth/access'
import { b2GetObject, getB2Config } from '@/lib/b2'
import { pool } from '@/lib/db'
import { allowRequest, getClientIp } from '@/lib/rate-limit'
import { UUID_RE, adalahGuruAdmin, ensureBakSchema, SQL_FOTO_TAMPIL_PUBLIK } from '@/lib/bak-gelombang1'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  if (!(await allowRequest(`foto-kegiatan-file:${getClientIp(request)}`, 120, 60))) {
    return new NextResponse('Terlalu banyak permintaan.', { status: 429 })
  }
  const id = request.nextUrl.searchParams.get('id') ?? ''
  if (!UUID_RE.test(id)) return new NextResponse('Not found', { status: 404 })
  await ensureBakSchema()
  const user = await getPortalUser().catch(() => null)
  const guruAdmin = user ? adalahGuruAdmin(user) : false
  const hasil = await pool.query<{ pathname: string }>(
    `SELECT f.pathname FROM public.foto_kegiatan f
      WHERE f.id = $1 AND ($2::boolean OR ${SQL_FOTO_TAMPIL_PUBLIK}) LIMIT 1`,
    [id, guruAdmin],
  )
  const pathname = hasil.rows[0]?.pathname
  if (!pathname || !/^foto-kegiatan\/[a-f0-9]{32}\.(jpg|png|webp)$/.test(pathname)) {
    return new NextResponse('Not found', { status: 404 })
  }
  const { config, missing } = getB2Config()
  if (!config) {
    console.error('[api/foto-kegiatan/file] env B2 belum lengkap:', missing.join(', '))
    return NextResponse.json({ error: 'Penyimpanan foto belum dikonfigurasi.' }, { status: 500 })
  }
  const etag = `"${pathname}"`
  if (request.headers.get('if-none-match') === etag) {
    return new NextResponse(null, { status: 304, headers: { ETag: etag, 'Cache-Control': 'private, no-cache' } })
  }
  const b2 = await b2GetObject(config, pathname)
  if (!b2) return new NextResponse('Not found', { status: 404 })
  return new NextResponse(b2.body, {
    headers: { 'Content-Type': b2.contentType, ETag: etag, 'Cache-Control': 'private, no-cache' },
  })
}
