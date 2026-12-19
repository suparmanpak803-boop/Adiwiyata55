import { NextResponse } from 'next/server'
import { requirePortalRole } from '@/lib/auth/access'
import { allowRequest } from '@/lib/rate-limit'
import { readJsonBody } from '@/lib/request-body'
import { jalankanRetensi } from '@/lib/retensi-privasi'

export const dynamic = 'force-dynamic'

const NO_STORE = { 'Cache-Control': 'private, no-store' } as const

// Retensi privasi manual oleh admin (temuan audit 17): foto yatim
// >30 hari, foto laporan selesai >12 bulan, rate_limits basi, log
// >12 bulan (jejak peran/hapus akun dipertahankan), anonimisasi akun
// hapus yang jatuh tempo. Bawaan dry-run (hanya menghitung);
// eksekusi wajib konfirmasi eksplisit "JALANKAN RETENSI". Penjadwalan
// cron otomatis belum dipasang — keputusan pemilik.
export async function POST(request: Request) {
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 403, headers: NO_STORE })
  }
  try {
    const admin = await requirePortalRole(['admin'])
    if (!(await allowRequest(`admin-retensi:${admin.id}`, 10, 3600, { failClosed: true }))) {
      return NextResponse.json({ error: 'Terlalu banyak permintaan. Coba lagi nanti.' }, { status: 429, headers: NO_STORE })
    }
    const parsed = await readJsonBody<{ konfirmasi?: unknown }>(request)
    const eksekusi = parsed.ok && parsed.data.konfirmasi === 'JALANKAN RETENSI'
    const hasil = await jalankanRetensi(admin.id, !eksekusi)
    return NextResponse.json({ success: true, hasil }, { headers: NO_STORE })
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    if (message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Silakan masuk kembali.' }, { status: 401, headers: NO_STORE })
    if (message === 'FORBIDDEN') return NextResponse.json({ error: 'Akses hanya untuk Admin.' }, { status: 403, headers: NO_STORE })
    console.error('[api/admin/privasi/retensi]', error)
    return NextResponse.json({ error: 'Retensi belum dapat dijalankan.' }, { status: 500, headers: NO_STORE })
  }
}
