// Verifikasi token ruang main bareng untuk Worker Cloudflare.
// Worker memanggil route ini saat pemain menyambung; situs yang
// memegang kunci tanda tangan, jadi Worker tidak menyimpan rahasia
// apa pun. Jawaban hanya id samaran + nama depan dari token yang sah.
import { NextResponse } from 'next/server'
import { allowRequest, getClientIp } from '@/lib/rate-limit'
import { verifikasiTokenBareng } from '@/lib/game/multiplayer-token'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const NO_STORE = { 'Cache-Control': 'no-store' } as const

export async function POST(request: Request) {
  if (!(await allowRequest(`multiplayer-verify:${getClientIp(request)}`, 120, 60).catch(() => true))) {
    return NextResponse.json({ error: 'terlalu sering' }, { status: 429, headers: NO_STORE })
  }
  const teks = await request.text().catch(() => '')
  if (teks.length > 2048) return NextResponse.json({ error: 'terlalu besar' }, { status: 413, headers: NO_STORE })
  const body = (() => { try { return JSON.parse(teks) } catch { return null } })()
  const isi = verifikasiTokenBareng(body?.token)
  if (!isi) {
    return NextResponse.json({ error: 'token tidak sah' }, { status: 401, headers: NO_STORE })
  }
  return NextResponse.json({ sub: isi.sub, nama: isi.nama }, { headers: NO_STORE })
}
