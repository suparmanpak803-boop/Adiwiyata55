import { tokenCronValid } from '@/lib/cron-auth'
import { NextResponse } from 'next/server'
import { jalankanPergantianTahunAjaran } from '@/lib/tahun-ajaran'
import { allowRequest, getClientIp } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

// Cron tahunan pergantian tahun ajaran (vercel.json: 17:00 UTC
// 11 Juli = 00:00 WIB 12 Juli). Pola yang sama dengan route
// leaderboard-reset: token Bearer CRON_SECRET (Vercel mengirimkannya
// otomatis untuk cron bila CRON_SECRET terisi di env) + rate limit.

export async function GET(request: Request) {
  if (!tokenCronValid(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Tidak diizinkan.' }, { status: 401 })
  }
  if (!(await allowRequest(`cron-tahun-ajaran:${getClientIp(request)}`, 5, 3600))) {
    return NextResponse.json({ error: 'Terlalu banyak permintaan.' }, { status: 429 })
  }
  const hasil = await jalankanPergantianTahunAjaran()
  return NextResponse.json(hasil)
}
