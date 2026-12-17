import { tokenCronValid } from '@/lib/cron-auth'
import { NextResponse } from 'next/server'
import { resetLeaderboardIfDue } from '@/lib/leaderboard-data'
import { allowRequest, getClientIp } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'


export async function GET(request: Request) {
  // H-02: bandingkan token secara timing-safe (bukan !==), dan batasi
  // pemanggilan 5/jam per IP — sama seperti route backup.
  if (!tokenCronValid(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Tidak diizinkan.' }, { status: 401 })
  }
  if (!(await allowRequest(`cron-reset:${getClientIp(request)}`, 5, 3600))) {
    return NextResponse.json({ error: 'Terlalu banyak permintaan.' }, { status: 429 })
  }
  const reset = await resetLeaderboardIfDue()
  return NextResponse.json({ reset })
}
