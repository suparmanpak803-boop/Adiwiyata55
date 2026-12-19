import { NextResponse } from 'next/server'
import { allowRequest, getClientIp } from '@/lib/rate-limit'
import { verifyTurnstileToken } from '@/lib/turnstile'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

// Memverifikasi token Cloudflare Turnstile dari halaman masuk/daftar.
// Token sekali pakai; jalur utama klien mengirim token mentah lewat
// header ke proxy auth, endpoint ini hanya pemeriksa mandiri.
//
// FAIL-CLOSED (audit 20 Des 2026 temuan 10): bila
// TURNSTILE_SECRET_KEY belum diisi, jawab 503 ok:false — tidak lagi
// melaporkan ok:true/skipped seolah proteksi berjalan.
export async function POST(request: Request) {
  if (!process.env.TURNSTILE_SECRET_KEY?.trim()) {
    console.error('[auth/turnstile] TURNSTILE_SECRET_KEY belum diisi — verifikasi ditolak (fail-closed).')
    return NextResponse.json(
      { ok: false, error: 'Verifikasi keamanan belum dikonfigurasi. Hubungi admin.', code: 'TURNSTILE_NOT_CONFIGURED' },
      { status: 503, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }
  const ip = getClientIp(request)
  if (!(await allowRequest(`turnstile:${ip}`, 30, 60))) {
    return NextResponse.json(
      { ok: false, error: 'Terlalu banyak percobaan. Coba lagi sebentar lagi.' },
      { status: 429 },
    )
  }

  let token = ''
  try {
    const body = (await request.json()) as { token?: unknown }
    if (typeof body.token === 'string') token = body.token.trim()
  } catch {
    // abaikan — token kosong dijawab 400 di bawah
  }
  if (!token) {
    return NextResponse.json({ ok: false, error: 'Token verifikasi kosong.' }, { status: 400 })
  }

  const result = await verifyTurnstileToken(token, ip)
  return NextResponse.json(
    { ok: result.ok && !result.skipped, skipped: result.skipped },
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
}
