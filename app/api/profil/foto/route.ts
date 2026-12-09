import { randomBytes } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'
import { getPortalUser } from '@/lib/auth/access'
import { b2DeleteObject, b2GetObject, b2PutObject, getB2Config } from '@/lib/b2'
import {
  FOTO_PROFIL_MAX_BYTES,
  FOTO_PROFIL_PREFIX,
  FOTO_PROFIL_TYPES,
  isB2FotoKey,
  isValidB2FotoKey,
  simpanFotoProfil,
} from '@/lib/foto-profil'
import { matchesMagicBytes } from '@/lib/file-magic'
import { allowRequest } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

// Foto profil pemilik sesi dari B2 (bucket privat, disajikan lewat proxy).
// 404 bila belum ada foto atau fotonya preset SVG (preset dirender klien).
export async function GET(request: NextRequest) {
  const user = await getPortalUser()
  if (!user) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
  if (!(await allowRequest(`foto-profil-lihat:${user.id}`, 60, 60))) {
    return new NextResponse('Terlalu banyak permintaan.', { status: 429 })
  }
  const key = user.fotoProfil
  if (!isB2FotoKey(key) || !isValidB2FotoKey(key)) return new NextResponse('Not found', { status: 404 })

  const { config, missing } = getB2Config()
  if (!config) {
    console.error('[api/profil/foto] env B2 belum lengkap:', missing.join(', '))
    return NextResponse.json({ error: 'Penyimpanan foto belum dikonfigurasi.' }, { status: 500 })
  }
  const etag = `"${key}"`
  if (request.headers.get('if-none-match') === etag) {
    return new NextResponse(null, { status: 304, headers: { ETag: etag, 'Cache-Control': 'private, no-cache' } })
  }
  const result = await b2GetObject(config, key)
  if (!result) return new NextResponse('Not found', { status: 404 })
  return new NextResponse(result.body, {
    headers: { 'Content-Type': result.contentType, ETag: etag, 'Cache-Control': 'private, no-cache' },
  })
}

// Unggah foto profil baru ke B2. Klien mengirim foto yang sudah dipotong
// 256x256 di perangkat (JPEG dari canvas); server hanya memvalidasi isi,
// menyimpan ke B2, lalu mencatat kuncinya di profil pengguna.
export async function POST(request: Request) {
  const origin = request.headers.get('origin')
  if (origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 403 })
  }
  const user = await getPortalUser()
  if (!user) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
  if (!(await allowRequest(`foto-profil:${user.id}`, 10, 3600, { failClosed: true }))) {
    return NextResponse.json({ error: 'Terlalu banyak unggahan foto. Coba lagi satu jam lagi.' }, { status: 429 })
  }

  const form = await request.formData().catch(() => null)
  const file = form?.get('file')
  if (!(file instanceof File)) return NextResponse.json({ error: 'File tidak ditemukan.' }, { status: 400 })
  if (!FOTO_PROFIL_TYPES.includes(file.type)) {
    return NextResponse.json({ error: 'Format harus JPG, PNG, atau WebP.' }, { status: 400 })
  }
  if (file.size > FOTO_PROFIL_MAX_BYTES) {
    return NextResponse.json({ error: 'Ukuran foto maksimal 2 MB.' }, { status: 400 })
  }
  const bytes = Buffer.from(await file.arrayBuffer())
  // Periksa isi berkas, bukan hanya MIME dari klien.
  if (!matchesMagicBytes(bytes, file.type)) {
    return NextResponse.json({ error: 'Isi berkas tidak sesuai format gambar.' }, { status: 400 })
  }

  const { config, missing } = getB2Config()
  if (!config) {
    console.error('[api/profil/foto] env B2 belum lengkap:', missing.join(', '))
    return NextResponse.json({ error: 'Penyimpanan foto belum dikonfigurasi. Hubungi admin.' }, { status: 500 })
  }

  const key = `${FOTO_PROFIL_PREFIX}${user.id}/${randomBytes(16).toString('hex')}.jpg`
  try {
    await b2PutObject(config, key, bytes, file.type)
  } catch (error) {
    console.error('[api/profil/foto] gagal mengunggah ke B2:', error)
    return NextResponse.json({ error: 'Foto belum dapat disimpan ke penyimpanan. Coba lagi sebentar.' }, { status: 500 })
  }
  if (!(await simpanFotoProfil(user.id, key))) {
    // Kunci gagal dicatat: hapus objek supaya tidak jadi yatim.
    await b2DeleteObject(config, key)
    return NextResponse.json({ error: 'Foto belum dapat dicatat di akunmu. Coba lagi sebentar.' }, { status: 500 })
  }
  // Foto lama dihapus supaya bucket tidak menumpuk (best-effort).
  const oldKey = user.fotoProfil
  if (isB2FotoKey(oldKey) && oldKey !== key) await b2DeleteObject(config, oldKey)
  return NextResponse.json({ ok: true })
}
