import { NextResponse } from 'next/server'
import { requirePortalRole } from '@/lib/auth/access'
import { pool } from '@/lib/db'
import { InputValidationError, resetLeaderboardIfDue, saveAdminLeaderboardSettings } from '@/lib/leaderboard-data'
import { readJsonBody } from '@/lib/request-body'
import { allowRequest } from '@/lib/rate-limit'
import { catatAudit } from '@/lib/audit-log'

export const dynamic = 'force-dynamic'

function sameOrigin(request: Request) {
  // L-05: ketat — Origin yang absen juga ditolak (bukan hanya yang beda).
  const origin = request.headers.get('origin')
  return origin === new URL(request.url).origin
}

export async function GET() {
  try {
    await requirePortalRole(['admin'])
    const [settings, games, waste, classes] = await Promise.all([
      pool.query(`SELECT * FROM public.leaderboard_settings WHERE id = true`),
      pool.query(`SELECT game_key, aktif, durasi_detik, tingkat_kesulitan, konfigurasi FROM public.game_settings ORDER BY game_key`),
      pool.query(`SELECT * FROM public.leaderboard_sampah_settings WHERE id = true`),
      pool.query(`SELECT name, student_count FROM public.adiwiyata_classes WHERE school_id = 'SMAN55' ORDER BY name`),
    ])
    return NextResponse.json({ settings: settings.rows[0] ?? null, games: games.rows, waste: waste.rows[0] ?? null, classes: classes.rows }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    // PERBAIKAN: sebelumnya semua error (termasuk gangguan DB) dijawab
    // 403 sehingga admin mengira tidak punya akses. Hanya FORBIDDEN
    // yang 403; error lain 500.
    const message = error instanceof Error ? error.message : 'Gagal memuat pengaturan.'
    if (message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Silakan masuk kembali.' }, { status: 401 })
    if (message === 'FORBIDDEN') return NextResponse.json({ error: 'Akses hanya untuk Admin.' }, { status: 403 })
    console.error('[api/admin/game GET]', error)
    return NextResponse.json({ error: 'Pengaturan belum dapat dimuat.' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 403 })
  try {
    const user = await requirePortalRole(['admin'])
    // Temuan audit 20: POST admin game sebelumnya tanpa batas laju.
    if (!(await allowRequest(`admin-game:${user.id}`, 30, 60, { failClosed: true }))) {
      return NextResponse.json({ error: 'Terlalu banyak permintaan. Coba lagi sebentar.' }, { status: 429 })
    }
    const parsed = await readJsonBody<Record<string, unknown>>(request, 30_000)
    if (!parsed.ok) return NextResponse.json({ error: parsed.reason === 'too_large' ? 'Data terlalu besar.' : 'Data tidak valid.' }, { status: parsed.reason === 'too_large' ? 413 : 400 })
    const input = parsed.data
    if (input.action === 'reset') {
      if (input.confirmation !== 'RESET') return NextResponse.json({ error: 'Ketik RESET untuk mengonfirmasi.' }, { status: 400 })
      if (!(await allowRequest(`admin-game-reset:${user.id}`, 5, 3600, { failClosed: true }))) {
        return NextResponse.json({ error: 'Reset terlalu sering. Coba lagi nanti.' }, { status: 429 })
      }
      const reset = await resetLeaderboardIfDue({ force: true, actorId: user.id })
      if (!reset) return NextResponse.json({ error: 'Reset tidak dapat dijalankan. Coba lagi.' }, { status: 409 })
      await catatAudit(user.id, 'leaderboard_reset_manual', {})
      return NextResponse.json({ success: true })
    }
    await saveAdminLeaderboardSettings(input)
    await catatAudit(user.id, 'leaderboard_settings_update', { section: 'game_leaderboard' })
    return NextResponse.json({ success: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    if (message === 'UNAUTHORIZED') return NextResponse.json({ error: 'Silakan masuk kembali.' }, { status: 401 })
    if (message === 'FORBIDDEN') return NextResponse.json({ error: 'Akses hanya untuk Admin.' }, { status: 403 })
    if (error instanceof InputValidationError) return NextResponse.json({ error: message }, { status: 400 })
    console.error('[api/admin/game POST]', error)
    return NextResponse.json({ error: 'Pengaturan gagal disimpan.' }, { status: 500 })
  }
}
