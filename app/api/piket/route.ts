// Piket Serah Terima Bak: jadwal piket per kelas, centang kondisi
// preset, verifikasi guru/admin (tidak boleh memverifikasi isian
// sendiri), log ekspor CSV untuk guru/admin. Tanpa teks bebas.
import { NextResponse } from 'next/server'
import { getPortalUser } from '@/lib/auth/access'
import { pool } from '@/lib/db'
import { allowRequest } from '@/lib/rate-limit'
import { tanggalIsoValid } from '@/lib/hari-sekolah'
import { LOKASI_KELAS } from '@/lib/laporan'
import { catatAudit } from '@/lib/audit-log'
import { KONDISI_PIKET, UUID_RE, adalahGuruAdmin, adalahPetugasBerwenang, asalSama, ensureBakSchema } from '@/lib/bak-gelombang1'

export const dynamic = 'force-dynamic'

function csvSel(nilai: unknown): string {
  const teks = String(nilai ?? '')
  return /[",\n]/.test(teks) ? `"${teks.replace(/"/g, '""')}"` : teks
}

export async function GET(request: Request) {
  const user = await getPortalUser()
  if (!user) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
  await ensureBakSchema()
  const url = new URL(request.url)
  if (url.searchParams.get('ekspor') === '1') {
    if (!adalahGuruAdmin(user)) return NextResponse.json({ error: 'Ekspor log piket hanya untuk guru atau admin.' }, { status: 403 })
    if (!(await allowRequest(`piket-ekspor:${user.id}`, 10, 3600, { failClosed: true }))) {
      return NextResponse.json({ error: 'Terlalu banyak ekspor. Coba lagi nanti.' }, { status: 429 })
    }
    const log = await pool.query(
      `SELECT j.tanggal::text, j.kelas, s.kondisi, s.status, s.dibuat_pada::text AS diisi_pada,
              s.diverifikasi_pada::text AS diverifikasi_pada
         FROM public.piket_jadwal j
         LEFT JOIN public.piket_serah_terima s ON s.jadwal_id = j.id
        ORDER BY j.tanggal DESC, j.kelas LIMIT 1000`,
    )
    const kepala = ['tanggal', 'kelas', ...KONDISI_PIKET.map((k) => k.kunci), 'status', 'diisi_pada', 'diverifikasi_pada']
    const baris = (log.rows as Record<string, unknown>[]).map((row) => {
      const kondisi = (row.kondisi ?? {}) as Record<string, unknown>
      return [row.tanggal, row.kelas, ...KONDISI_PIKET.map((k) => (kondisi[k.kunci] === true ? 'ya' : 'tidak')), row.status ?? 'belum diisi', row.diisi_pada ?? '', row.diverifikasi_pada ?? '']
        .map(csvSel)
        .join(',')
    })
    await catatAudit(user.id, 'piket_ekspor', { baris: baris.length })
    return new NextResponse([kepala.join(','), ...baris].join('\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="log-piket-bak.csv"',
        'Cache-Control': 'private, no-store',
      },
    })
  }
  const jadwal = await pool.query(
    `SELECT j.id::text, j.tanggal::text, j.kelas, j.petugas_id::text AS petugas_id,
            s.id::text AS serah_id, s.kondisi, s.status, s.diisi_oleh::text AS diisi_oleh
       FROM public.piket_jadwal j
       LEFT JOIN public.piket_serah_terima s ON s.jadwal_id = j.id
      WHERE j.tanggal >= CURRENT_DATE - INTERVAL '14 days'
      ORDER BY j.tanggal DESC, j.kelas LIMIT 120`,
  )
  return NextResponse.json({
    jadwal: jadwal.rows,
    kondisiPreset: KONDISI_PIKET,
    kelas: LOKASI_KELAS,
    bolehJadwal: adalahPetugasBerwenang(user),
    bolehVerifikasi: adalahGuruAdmin(user),
    userId: user.id,
  })
}

export async function POST(request: Request) {
  if (!asalSama(request)) return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 403 })
  const user = await getPortalUser()
  if (!user) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
  if (!adalahPetugasBerwenang(user)) return NextResponse.json({ error: 'Hanya guru, admin, atau petugas yang dapat mengisi piket bak.' }, { status: 403 })
  if (!(await allowRequest(`piket-isi:${user.id}`, 40, 3600, { failClosed: true }))) {
    return NextResponse.json({ error: 'Terlalu banyak isian piket. Coba lagi nanti.' }, { status: 429 })
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body) return NextResponse.json({ error: 'Data tidak valid.' }, { status: 400 })
  await ensureBakSchema()
  if (body.aksi === 'jadwal') {
    const { tanggal, kelas } = body
    if (!tanggalIsoValid(tanggal)) return NextResponse.json({ error: 'Tanggal jadwal tidak valid.' }, { status: 400 })
    if (typeof kelas !== 'string' || !LOKASI_KELAS.includes(kelas)) return NextResponse.json({ error: 'Pilih kelas yang valid.' }, { status: 400 })
    const hasil = await pool.query(
      `INSERT INTO public.piket_jadwal (tanggal, kelas, petugas_id, dibuat_oleh)
       VALUES ($1, $2, $3, $3)
       ON CONFLICT (tanggal, kelas) DO UPDATE SET petugas_id = EXCLUDED.petugas_id
       RETURNING id::text`,
      [tanggal, kelas, user.id],
    )
    await catatAudit(user.id, 'piket_jadwal', { tanggal, kelas })
    return NextResponse.json({ ok: true, id: hasil.rows[0]?.id })
  }
  if (body.aksi === 'serah') {
    const jadwalId = body.jadwalId
    if (typeof jadwalId !== 'string' || !UUID_RE.test(jadwalId)) return NextResponse.json({ error: 'Jadwal tidak valid.' }, { status: 400 })
    const kondisiMentah = (body.kondisi ?? {}) as Record<string, unknown>
    const kondisi: Record<string, boolean> = {}
    for (const preset of KONDISI_PIKET) kondisi[preset.kunci] = kondisiMentah[preset.kunci] === true
    const ada = await pool.query(`SELECT 1 FROM public.piket_jadwal WHERE id = $1 LIMIT 1`, [jadwalId])
    if (!ada.rowCount) return NextResponse.json({ error: 'Jadwal piket tidak ditemukan.' }, { status: 404 })
    // Isian yang sudah terverifikasi tidak bisa ditimpa diam-diam.
    const hasil = await pool.query(
      `INSERT INTO public.piket_serah_terima (jadwal_id, kondisi, diisi_oleh)
       VALUES ($1, $2::jsonb, $3)
       ON CONFLICT (jadwal_id) DO UPDATE SET kondisi = EXCLUDED.kondisi, diisi_oleh = EXCLUDED.diisi_oleh,
         status = 'menunggu', diverifikasi_oleh = NULL, diverifikasi_pada = NULL, dibuat_pada = now()
       WHERE public.piket_serah_terima.status <> 'terverifikasi'
       RETURNING id::text`,
      [jadwalId, JSON.stringify(kondisi), user.id],
    )
    if (!hasil.rowCount) return NextResponse.json({ error: 'Serah terima ini sudah terverifikasi dan tidak bisa diubah.' }, { status: 409 })
    await catatAudit(user.id, 'piket_serah', { jadwalId })
    return NextResponse.json({ ok: true })
  }
  return NextResponse.json({ error: 'Aksi tidak dikenal.' }, { status: 400 })
}

export async function PATCH(request: Request) {
  if (!asalSama(request)) return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 403 })
  const user = await getPortalUser()
  if (!user) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
  if (!adalahGuruAdmin(user)) return NextResponse.json({ error: 'Verifikasi piket hanya untuk guru atau admin.' }, { status: 403 })
  if (!(await allowRequest(`piket-verifikasi:${user.id}`, 60, 3600, { failClosed: true }))) {
    return NextResponse.json({ error: 'Terlalu banyak verifikasi. Coba lagi nanti.' }, { status: 429 })
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  const jadwalId = body?.jadwalId
  const status = body?.status
  if (typeof jadwalId !== 'string' || !UUID_RE.test(jadwalId)) return NextResponse.json({ error: 'Jadwal tidak valid.' }, { status: 400 })
  if (status !== 'terverifikasi' && status !== 'ditolak') return NextResponse.json({ error: 'Status verifikasi tidak valid.' }, { status: 400 })
  await ensureBakSchema()
  const hasil = await pool.query(
    `UPDATE public.piket_serah_terima
        SET status = $3, diverifikasi_oleh = $2, diverifikasi_pada = now()
      WHERE jadwal_id = $1 AND diisi_oleh <> $2
      RETURNING id::text`,
    [jadwalId, user.id, status],
  )
  if (!hasil.rowCount) {
    return NextResponse.json({ error: 'Serah terima tidak ditemukan, atau kamu tidak boleh memverifikasi isianmu sendiri.' }, { status: 409 })
  }
  await catatAudit(user.id, 'piket_verifikasi', { jadwalId, status })
  return NextResponse.json({ ok: true })
}
