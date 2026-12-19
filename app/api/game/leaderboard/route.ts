// Peringkat bersama Koin Hijau kampanye "Apa itu Adiwiyata" (Fase 4).
// Pola route ini meniru PERSIS route /api/game/save yang sudah ada:
// auth getPortalUser DULU (401 bila belum login), rate limit
// allowRequest fail-closed, jawab no-store, 503 jujur bila tabel
// game_saves belum ada (kode 42P01).
// Logika baca tinggal di lib/game-leaderboard.ts (dipakai bersama
// dengan tab "Kampanye" portal) — route ini hanya auth + batas kirim
// + bentuk balasan. Balasan TIDAK menyertakan user_id / nama asli /
// email orang lain; baris sendiri ditandai saya=true (dibandingkan
// di server).
import { NextResponse } from 'next/server'
import { getPortalUser } from '@/lib/auth/access'
import { allowRequest } from '@/lib/rate-limit'
import { bacaPeringkatKampanye, isUndefinedTable } from '@/lib/game-leaderboard'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const NO_STORE = { 'Cache-Control': 'no-store' } as const

export async function GET() {
  let user: NonNullable<Awaited<ReturnType<typeof getPortalUser>>>
  try {
    const hasil = await getPortalUser()
    if (!hasil) {
      return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401, headers: NO_STORE })
    }
    user = hasil
  } catch (cause) {
    console.error('[api/game/leaderboard auth]', cause)
    return NextResponse.json({ error: 'Layanan autentikasi belum dapat dihubungi.' }, { status: 503, headers: NO_STORE })
  }

  try {
    if (!(await allowRequest(`peringkat:${user.id}`, 30, 60, { failClosed: true }))) {
      return NextResponse.json({ error: 'Terlalu banyak permintaan peringkat. Coba lagi sebentar.' }, { status: 429, headers: NO_STORE })
    }
  } catch (cause) {
    console.error('[api/game/leaderboard rate-limit]', cause)
    return NextResponse.json({ error: 'Layanan pembatas belum dapat dihubungi.' }, { status: 503, headers: NO_STORE })
  }

  try {
    const peringkat = await bacaPeringkatKampanye(user.id)
    return NextResponse.json(
      {
        rows: peringkat.rows.map((row) => ({
          peringkat: row.peringkat,
          namaTampil: row.namaTampil,
          koin: row.koin,
          // Kelas siswa lain tidak ikut payload (temuan 14); nama
          // panggilan game sendiri sudah nama samaran.
          kodeKelas: row.userId === user.id || user.role === 'admin' ? row.kodeKelas : null,
          saya: row.userId === user.id,
        })),
        peringkatSaya: peringkat.peringkatSaya,
        koinSaya: peringkat.koinSaya,
      },
      { headers: NO_STORE },
    )
  } catch (cause) {
    if (isUndefinedTable(cause)) {
      return NextResponse.json(
        { error: 'Peringkat kampanye belum aktif. Minta admin mengetuk "Perbaiki tabel yang hilang" di Diagnostik.' },
        { status: 503, headers: NO_STORE },
      )
    }
    console.error('[api/game/leaderboard GET]', cause)
    return NextResponse.json({ error: 'Peringkat belum dapat dimuat. Coba lagi sebentar.' }, { status: 500, headers: NO_STORE })
  }
}
