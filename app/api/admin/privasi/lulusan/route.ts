import { NextResponse } from 'next/server'
import { requirePortalRole } from '@/lib/auth/access'
import { allowRequest } from '@/lib/rate-limit'
import { readJsonBody } from '@/lib/request-body'
import {
  LulusanAnonimisasiError,
  eksekusiAnonimisasiLulusan,
  pratinjauAnonimisasiLulusan,
} from '@/lib/retensi-privasi'
import { TahunLulusError, setTahunLulus, validasiTahunLulus } from '@/lib/tahun-lulus'
import { BATCH_ANONIMISASI_LULUSAN, KONFIRMASI_ANONIMKAN_LULUSAN } from '@/lib/lulusan-anonimisasi-shared'

export const dynamic = 'force-dynamic'

const NO_STORE = { 'Cache-Control': 'private, no-store' } as const
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function galat(error: unknown, konteks: string) {
  const message = error instanceof Error ? error.message : ''
  if (message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Silakan masuk kembali.' }, { status: 401, headers: NO_STORE })
  if (message === 'FORBIDDEN') return NextResponse.json({ error: 'Akses hanya untuk Admin.' }, { status: 403, headers: NO_STORE })
  if (error instanceof LulusanAnonimisasiError || error instanceof TahunLulusError) {
    return NextResponse.json({ error: error.message }, { status: 400, headers: NO_STORE })
  }
  console.error(`[api/admin/privasi/lulusan] ${konteks}`, error)
  return NextResponse.json({ error: 'Permintaan belum dapat diproses. Coba lagi nanti.' }, { status: 500, headers: NO_STORE })
}

function originSama(request: Request): boolean {
  return request.headers.get('origin') === new URL(request.url).origin
}

// Pratinjau calon anonimisasi lulusan, admin saja: hitungan total +
// daftar terbatas. Membaca saja; tidak menganonimkan siapa pun.
// Origin diperiksa bila ada (sebagian browser tidak mengirimnya pada
// GET same-origin); otorisasi admin + batas laju tetap wajib.
export async function GET(request: Request) {
  if (request.headers.get('origin') !== null && !originSama(request)) {
    return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 403, headers: NO_STORE })
  }
  try {
    const admin = await requirePortalRole(['admin'])
    if (!(await allowRequest(`admin-lulusan-pratinjau:${admin.id}`, 30, 3600, { failClosed: true }))) {
      return NextResponse.json({ error: 'Terlalu banyak permintaan. Coba lagi nanti.' }, { status: 429, headers: NO_STORE })
    }
    const pratinjau = await pratinjauAnonimisasiLulusan()
    return NextResponse.json({ success: true, pratinjau }, { headers: NO_STORE })
  } catch (error) {
    return galat(error, 'pratinjau')
  }
}

// Dua aksi admin:
//   { aksi: 'tahun_lulus', userId, tahunLulus } — catat/kosongkan
//     tahun lulus satu akun (audit tahun_lulus_ubah).
//   { aksi: 'eksekusi', userIds, konfirmasi, jumlahDikonfirmasi } —
//     anonimkan batch pilihan dari pratinjau. Konfirmasi kuat:
//     frasa persis KONFIRMASI_ANONIMKAN_LULUSAN dan jumlah akun yang
//     diketik admin harus sama dengan jumlah pilihan; server tetap
//     memvalidasi ulang syarat tiap akun saat eksekusi. Tidak ada
//     cron yang memanggil aksi ini.
export async function POST(request: Request) {
  if (!originSama(request)) {
    return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 403, headers: NO_STORE })
  }
  try {
    const admin = await requirePortalRole(['admin'])
    const parsed = await readJsonBody<{
      aksi?: unknown
      userId?: unknown
      tahunLulus?: unknown
      userIds?: unknown
      konfirmasi?: unknown
      jumlahDikonfirmasi?: unknown
    }>(request)
    if (!parsed.ok) {
      return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 400, headers: NO_STORE })
    }
    const body = parsed.data

    if (body.aksi === 'tahun_lulus') {
      if (!(await allowRequest(`admin-tahun-lulus:${admin.id}`, 30, 3600, { failClosed: true }))) {
        return NextResponse.json({ error: 'Terlalu banyak permintaan. Coba lagi nanti.' }, { status: 429, headers: NO_STORE })
      }
      if (typeof body.userId !== 'string' || !UUID_PATTERN.test(body.userId)) {
        return NextResponse.json({ error: 'Akun yang dipilih tidak ditemukan. Muat ulang halaman lalu coba lagi.' }, { status: 400, headers: NO_STORE })
      }
      const validasi = validasiTahunLulus(body.tahunLulus)
      if (!validasi.ok) {
        return NextResponse.json({ error: validasi.error }, { status: 400, headers: NO_STORE })
      }
      const hasil = await setTahunLulus(admin.id, body.userId, validasi.tahun)
      return NextResponse.json({ success: true, hasil }, { headers: NO_STORE })
    }

    if (body.aksi === 'eksekusi') {
      if (!(await allowRequest(`admin-lulusan-eksekusi:${admin.id}`, 5, 3600, { failClosed: true }))) {
        return NextResponse.json({ error: 'Terlalu banyak eksekusi anonimisasi. Coba lagi nanti.' }, { status: 429, headers: NO_STORE })
      }
      const userIds = Array.isArray(body.userIds) ? body.userIds : null
      if (
        !userIds ||
        userIds.length === 0 ||
        userIds.length > BATCH_ANONIMISASI_LULUSAN ||
        !userIds.every((userId) => typeof userId === 'string' && UUID_PATTERN.test(userId))
      ) {
        return NextResponse.json(
          { error: `Pilih 1 sampai ${BATCH_ANONIMISASI_LULUSAN} akun dari pratinjau untuk satu eksekusi.` },
          { status: 400, headers: NO_STORE },
        )
      }
      const unik = [...new Set(userIds as string[])]
      if (body.konfirmasi !== KONFIRMASI_ANONIMKAN_LULUSAN || body.jumlahDikonfirmasi !== unik.length) {
        return NextResponse.json(
          { error: `Konfirmasi belum lengkap. Ketik persis "${KONFIRMASI_ANONIMKAN_LULUSAN}" dan jumlah akun yang dipilih (${unik.length}).` },
          { status: 400, headers: NO_STORE },
        )
      }
      const hasil = await eksekusiAnonimisasiLulusan(admin.id, unik)
      return NextResponse.json({ success: true, hasil }, { headers: NO_STORE })
    }

    return NextResponse.json({ error: 'Aksi tidak dikenali.' }, { status: 400, headers: NO_STORE })
  } catch (error) {
    return galat(error, 'post')
  }
}
