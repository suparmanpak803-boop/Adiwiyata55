import { NextResponse } from 'next/server'
import { getPortalUser } from '@/lib/auth/access'
import { allowRequest } from '@/lib/rate-limit'
import { readJsonBody } from '@/lib/request-body'
import { batalkanHapusAkun, mintaHapusAkun, statusHapusAkun, TENGGANG_HAPUS_HARI } from '@/lib/retensi-privasi'

export const dynamic = 'force-dynamic'

const NO_STORE = { 'Cache-Control': 'private, no-store' } as const

function sameOrigin(request: Request) {
  return request.headers.get('origin') === new URL(request.url).origin
}

// Permintaan hapus akun mandiri (temuan audit 17). Tenggang 30 hari
// sesuai kebijakan /privasi; selama tenggang bisa dibatalkan. Sesudah
// tenggang akun dianonimkan di data aplikasi oleh retensi admin —
// akun login Neon Auth dihapus terpisah lewat admin sekolah, dan
// jawaban API ini menyatakannya apa adanya.
export async function GET() {
  const user = await getPortalUser()
  if (!user) return NextResponse.json({ error: 'Silakan masuk kembali.' }, { status: 401, headers: NO_STORE })
  const status = await statusHapusAkun(user.id)
  return NextResponse.json({ status, tenggangHari: TENGGANG_HAPUS_HARI }, { headers: NO_STORE })
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 403, headers: NO_STORE })
  const user = await getPortalUser()
  if (!user) return NextResponse.json({ error: 'Silakan masuk kembali.' }, { status: 401, headers: NO_STORE })
  if (!(await allowRequest(`hapus-akun:${user.id}`, 5, 3600, { failClosed: true }))) {
    return NextResponse.json({ error: 'Terlalu banyak permintaan. Coba lagi nanti.' }, { status: 429, headers: NO_STORE })
  }
  const parsed = await readJsonBody<{ konfirmasi?: unknown }>(request)
  if (!parsed.ok || parsed.data.konfirmasi !== 'HAPUS AKUN SAYA') {
    return NextResponse.json(
      { error: 'Ketik konfirmasi "HAPUS AKUN SAYA" untuk meminta penghapusan akun.' },
      { status: 400, headers: NO_STORE },
    )
  }
  try {
    const status = await mintaHapusAkun(user.id)
    return NextResponse.json({ success: true, status, tenggangHari: TENGGANG_HAPUS_HARI }, { headers: NO_STORE })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Permintaan belum dapat dicatat. Coba lagi nanti.'
    return NextResponse.json({ error: message }, { status: 500, headers: NO_STORE })
  }
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 403, headers: NO_STORE })
  const user = await getPortalUser()
  if (!user) return NextResponse.json({ error: 'Silakan masuk kembali.' }, { status: 401, headers: NO_STORE })
  if (!(await allowRequest(`hapus-akun-batal:${user.id}`, 10, 3600, { failClosed: true }))) {
    return NextResponse.json({ error: 'Terlalu banyak permintaan. Coba lagi nanti.' }, { status: 429, headers: NO_STORE })
  }
  const dibatalkan = await batalkanHapusAkun(user.id)
  if (!dibatalkan) {
    return NextResponse.json({ error: 'Tidak ada permintaan penghapusan yang sedang menunggu.' }, { status: 409, headers: NO_STORE })
  }
  return NextResponse.json({ success: true }, { headers: NO_STORE })
}
