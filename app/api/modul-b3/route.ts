// Modul Limbah B3: status saring guru (publik), progres kuis ikut
// akun, rekap agregat untuk guru/admin, dan penilaian kuis di server.
//
// Privasi: yang disimpan hanya skor terbaik + jumlah percobaan per
// akun. Jawaban per soal tidak disimpan. Rekap guru hanya agregat
// (jumlah peserta, rata-rata skor terbaik), tanpa nama siswa.
// Tamu boleh mengerjakan kuis dan melihat skornya, tetapi skor tamu
// tidak disimpan ke mana pun.
import { NextResponse } from 'next/server'
import { getPortalUser } from '@/lib/auth/access'
import { pool } from '@/lib/db'
import { allowRequest, getClientIp } from '@/lib/rate-limit'
import { readJsonBody } from '@/lib/request-body'
import { catatAudit } from '@/lib/audit-log'
import { adalahGuruAdmin, asalSama } from '@/lib/bak-gelombang1'
import { TOTAL_SOAL_B3 } from '@/lib/modul-b3'
import { ensureModulB3Schema, nilaiKuisB3 } from '@/lib/modul-b3-server'

export const dynamic = 'force-dynamic'

const NO_STORE = { 'Cache-Control': 'no-store' } as const

export async function GET(request: Request) {
  if (!(await allowRequest(`modul-b3-lihat:${getClientIp(request)}`, 60, 60))) {
    return NextResponse.json({ error: 'Terlalu banyak permintaan. Coba lagi sebentar.' }, { status: 429, headers: NO_STORE })
  }
  await ensureModulB3Schema()
  const user = await getPortalUser().catch(() => null)
  const guruAdmin = user ? adalahGuruAdmin(user) : false
  const [saring, progres, rekap] = await Promise.all([
    pool.query(`SELECT disaring, disaring_pada::date::text AS tanggal FROM public.modul_b3_saring WHERE id = 1`),
    user
      ? pool.query(
          `SELECT skor_terbaik, total_soal, percobaan, selesai_pada::date::text AS selesai
             FROM public.modul_b3_progres WHERE siswa_id = $1`,
          [user.id],
        )
      : Promise.resolve({ rows: [] as Record<string, unknown>[] }),
    guruAdmin
      ? pool.query(
          `SELECT COUNT(*)::int AS peserta,
                  COALESCE(ROUND(AVG(skor_terbaik)::numeric, 1), 0)::float AS rata_rata_terbaik,
                  COUNT(*) FILTER (WHERE skor_terbaik >= $1)::int AS tuntas
             FROM public.modul_b3_progres`,
          [Math.ceil(TOTAL_SOAL_B3 * 0.8)],
        )
      : Promise.resolve({ rows: [] as Record<string, unknown>[] }),
  ])
  return NextResponse.json(
    {
      sudahMasuk: Boolean(user),
      bolehSaring: guruAdmin,
      saring: {
        disaring: Boolean(saring.rows[0]?.disaring),
        tanggal: (saring.rows[0]?.tanggal as string | null) ?? null,
      },
      progresSaya: progres.rows[0] ?? null,
      totalSoal: TOTAL_SOAL_B3,
      rekap: guruAdmin ? (rekap.rows[0] ?? null) : null,
    },
    { headers: NO_STORE },
  )
}

export async function POST(request: Request) {
  if (!asalSama(request)) {
    return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 403, headers: NO_STORE })
  }
  const parsed = await readJsonBody<{ aksi?: unknown; jawaban?: unknown; disaring?: unknown }>(request, 4_000)
  if (!parsed.ok) {
    return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 400, headers: NO_STORE })
  }
  const user = await getPortalUser().catch(() => null)

  if (parsed.data?.aksi === 'saring') {
    if (!user) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401, headers: NO_STORE })
    if (!adalahGuruAdmin(user)) {
      return NextResponse.json({ error: 'Hanya guru atau admin yang dapat menandai materi sudah disaring.' }, { status: 403, headers: NO_STORE })
    }
    if (typeof parsed.data.disaring !== 'boolean') {
      return NextResponse.json({ error: 'Status saring tidak valid.' }, { status: 400, headers: NO_STORE })
    }
    if (!(await allowRequest(`modul-b3-saring:${user.id}`, 20, 3600, { failClosed: true }))) {
      return NextResponse.json({ error: 'Terlalu banyak perubahan. Coba lagi nanti.' }, { status: 429, headers: NO_STORE })
    }
    await ensureModulB3Schema()
    await pool.query(
      `INSERT INTO public.modul_b3_saring (id, disaring, disaring_oleh, disaring_pada)
       VALUES (1, $1, $2, CASE WHEN $1 THEN now() ELSE NULL END)
       ON CONFLICT (id) DO UPDATE SET disaring = EXCLUDED.disaring,
         disaring_oleh = EXCLUDED.disaring_oleh, disaring_pada = EXCLUDED.disaring_pada`,
      [parsed.data.disaring, user.id],
    )
    await catatAudit(user.id, 'modul_b3_saring', { disaring: parsed.data.disaring })
    return NextResponse.json({ ok: true, disaring: parsed.data.disaring }, { headers: NO_STORE })
  }

  if (parsed.data?.aksi !== 'kuis') {
    return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 400, headers: NO_STORE })
  }
  const kunciBatas = user ? `modul-b3-kuis:${user.id}` : `modul-b3-kuis-tamu:${getClientIp(request)}`
  if (!(await allowRequest(kunciBatas, 30, 3600, { failClosed: true }))) {
    return NextResponse.json({ error: 'Terlalu banyak percobaan kuis. Coba lagi nanti.' }, { status: 429, headers: NO_STORE })
  }
  const hasil = nilaiKuisB3(parsed.data.jawaban)
  if (!hasil) {
    return NextResponse.json({ error: 'Jawab semua soal dulu, lalu kirim lagi.' }, { status: 400, headers: NO_STORE })
  }
  let tersimpan = false
  if (user) {
    await ensureModulB3Schema()
    await pool.query(
      `INSERT INTO public.modul_b3_progres (siswa_id, skor_terbaik, total_soal, percobaan, selesai_pada)
       VALUES ($1, $2, $3, 1, now())
       ON CONFLICT (siswa_id) DO UPDATE SET
         skor_terbaik = GREATEST(public.modul_b3_progres.skor_terbaik, EXCLUDED.skor_terbaik),
         total_soal = EXCLUDED.total_soal,
         percobaan = public.modul_b3_progres.percobaan + 1,
         selesai_pada = now(),
         diperbarui_pada = now()`,
      [user.id, hasil.skor, TOTAL_SOAL_B3],
    )
    tersimpan = true
  }
  return NextResponse.json(
    { ok: true, skor: hasil.skor, totalSoal: TOTAL_SOAL_B3, benar: hasil.benar, tersimpan },
    { headers: NO_STORE },
  )
}
