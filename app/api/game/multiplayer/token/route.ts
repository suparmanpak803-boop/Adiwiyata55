// Token masuk ruang main bareng (multiplayer co-op 2-8 pemain).
// Hanya akun login yang lolos gerbang verifikasi email yang dapat token.
// Token berisi id samaran (hash id akun) + nama depan saja: tanpa email,
// kelas, nomor absen, foto, atau lokasi. Ditandatangani HMAC dengan
// MULTIPLAYER_SECRET yang sama dengan rahasia Worker Cloudflare.
// Bila env belum dipasang, route menjawab 503 jujur (fitur belum aktif),
// bukan token palsu.
import { createHash, createHmac } from 'node:crypto'
import { NextResponse } from 'next/server'
import { getPortalUser } from '@/lib/auth/access'
import { allowRequest } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const NO_STORE = { 'Cache-Control': 'no-store' } as const

function b64url(data: Buffer | string): string {
  return Buffer.from(data).toString('base64url')
}

export async function POST() {
  const secret = process.env.MULTIPLAYER_SECRET
  const wsUrl = process.env.MULTIPLAYER_WS_URL
  if (!secret || secret.length < 32 || !wsUrl) {
    return NextResponse.json(
      { error: 'Main bareng belum diaktifkan admin. Server ruangnya belum tersambung.' },
      { status: 503, headers: NO_STORE },
    )
  }
  const user = await getPortalUser().catch(() => null)
  if (!user) {
    return NextResponse.json(
      { error: 'Masuk dulu dengan akun yang emailnya terverifikasi untuk main bareng.' },
      { status: 401, headers: NO_STORE },
    )
  }
  if (!(await allowRequest(`multiplayer-token:${user.id}`, 30, 60, { failClosed: true }).catch(() => false))) {
    return NextResponse.json(
      { error: 'Terlalu sering meminta token. Tunggu sebentar.' },
      { status: 429, headers: NO_STORE },
    )
  }
  const namaPenuh = (user.namaTampilan ?? user.name ?? 'Pemain').trim()
  const nama = (namaPenuh.split(/\s+/)[0] || 'Pemain').slice(0, 12)
  const payload = {
    sub: createHash('sha256').update(user.id).digest('hex').slice(0, 24),
    nama,
    exp: Date.now() + 10 * 60_000,
  }
  const isi = b64url(JSON.stringify(payload))
  const tanda = createHmac('sha256', secret).update(isi).digest('base64url')
  return NextResponse.json(
    { token: `${isi}.${tanda}`, wsUrl, nama },
    { headers: NO_STORE },
  )
}
