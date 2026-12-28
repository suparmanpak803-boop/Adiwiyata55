// Timbangan Lima Bak: agregat komposisi sampah sekolah tanpa data
// pribadi. GET publik (agregat 30 hari + tren residu mingguan +
// gabungan setoran kelas yang sudah ada); rincian per catatan hanya
// untuk petugas berwenang. POST hanya guru/admin/petugas.
import { NextResponse } from 'next/server'
import { getPortalUser } from '@/lib/auth/access'
import { pool } from '@/lib/db'
import { allowRequest, getClientIp } from '@/lib/rate-limit'
import { tanggalIsoValid } from '@/lib/hari-sekolah'
import { catatAudit } from '@/lib/audit-log'
import { BAK, LOKASI_TIMBANG, adalahPetugasBerwenang, asalSama, beratValid, ensureBakSchema, hariIniJakarta } from '@/lib/bak-gelombang1'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  if (!(await allowRequest(`timbangan-lihat:${getClientIp(request)}`, 60, 60))) {
    return NextResponse.json({ error: 'Terlalu banyak permintaan. Coba lagi sebentar.' }, { status: 429 })
  }
  await ensureBakSchema()
  const user = await getPortalUser().catch(() => null)
  const staf = user ? adalahPetugasBerwenang(user) : false
  const [agregat, tren, setoran, catatan] = await Promise.all([
    pool.query(
      `SELECT COALESCE(SUM(organik),0)::float AS organik, COALESCE(SUM(anorganik),0)::float AS anorganik,
              COALESCE(SUM(kertas),0)::float AS kertas, COALESCE(SUM(residu),0)::float AS residu,
              COALESCE(SUM(b3),0)::float AS b3, COUNT(*)::int AS catatan,
              MAX(tanggal)::text AS terakhir
         FROM public.timbangan_bak WHERE tanggal >= CURRENT_DATE - INTERVAL '30 days'`,
    ),
    pool.query(
      `SELECT date_trunc('week', tanggal)::date::text AS minggu,
              COALESCE(SUM(residu),0)::float AS residu,
              COALESCE(SUM(organik+anorganik+kertas+residu+b3),0)::float AS total
         FROM public.timbangan_bak WHERE tanggal >= CURRENT_DATE - INTERVAL '84 days'
        GROUP BY 1 ORDER BY 1`,
    ),
    // Setoran kelas yang sudah berjalan ikut dihitung sebagai konteks
    // agregat (tanpa nama/kelas per baris di tampilan publik ini).
    pool.query(
      `SELECT COALESCE(SUM(organic),0)::float AS organik, COALESCE(SUM(inorganic),0)::float AS anorganik,
              COALESCE(SUM(paper),0)::float AS kertas, COALESCE(SUM(residual),0)::float AS residu,
              COALESCE(SUM(hazardous),0)::float AS b3, COUNT(*)::int AS catatan
         FROM public.adiwiyata_deposits WHERE date >= CURRENT_DATE - INTERVAL '30 days'`,
    ).catch(() => ({ rows: [] as Record<string, unknown>[] })),
    staf
      ? pool.query(
          `SELECT id::text, tanggal::text, lokasi, organik::float AS organik, anorganik::float AS anorganik,
                  kertas::float AS kertas, residu::float AS residu, b3::float AS b3
             FROM public.timbangan_bak ORDER BY tanggal DESC, lokasi LIMIT 60`,
        )
      : Promise.resolve({ rows: [] as Record<string, unknown>[] }),
  ])
  return NextResponse.json({
    bak: BAK,
    lokasi: LOKASI_TIMBANG,
    agregat30Hari: agregat.rows[0] ?? null,
    setoranKelas30Hari: setoran.rows[0] ?? null,
    trenResiduMingguan: tren.rows,
    catatan: catatan.rows,
    bolehCatat: staf,
  })
}

export async function POST(request: Request) {
  if (!asalSama(request)) return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 403 })
  const user = await getPortalUser()
  if (!user) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
  if (!adalahPetugasBerwenang(user)) return NextResponse.json({ error: 'Hanya guru, admin, atau petugas yang dapat mencatat timbangan.' }, { status: 403 })
  if (!(await allowRequest(`timbangan-catat:${user.id}`, 30, 3600, { failClosed: true }))) {
    return NextResponse.json({ error: 'Terlalu banyak catatan. Coba lagi nanti.' }, { status: 429 })
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body) return NextResponse.json({ error: 'Data tidak valid.' }, { status: 400 })
  const tanggal = body.tanggal
  const lokasi = body.lokasi
  if (!tanggalIsoValid(tanggal) || tanggal > hariIniJakarta()) return NextResponse.json({ error: 'Tanggal tidak valid atau melewati hari ini.' }, { status: 400 })
  if (typeof lokasi !== 'string' || !(LOKASI_TIMBANG as readonly string[]).includes(lokasi)) return NextResponse.json({ error: 'Pilih lokasi bak yang valid.' }, { status: 400 })
  for (const bak of BAK) {
    if (!beratValid(body[bak.kunci])) return NextResponse.json({ error: `Berat ${bak.label} harus 0 sampai 1000 kg, maksimal dua angka desimal.` }, { status: 400 })
  }
  await ensureBakSchema()
  const hasil = await pool.query(
    `INSERT INTO public.timbangan_bak (tanggal, lokasi, organik, anorganik, kertas, residu, b3, dicatat_oleh)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (tanggal, lokasi) DO UPDATE SET organik = EXCLUDED.organik, anorganik = EXCLUDED.anorganik,
       kertas = EXCLUDED.kertas, residu = EXCLUDED.residu, b3 = EXCLUDED.b3, dicatat_oleh = EXCLUDED.dicatat_oleh
     RETURNING id::text`,
    [tanggal, lokasi, body.organik, body.anorganik, body.kertas, body.residu, body.b3, user.id],
  )
  await catatAudit(user.id, 'timbangan_bak_catat', { tanggal, lokasi })
  return NextResponse.json({ ok: true, id: hasil.rows[0]?.id })
}
