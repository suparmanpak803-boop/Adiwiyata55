// Buku Izin Foto-Suara: izin per siswa per jenis media, bisa dicabut.
// Default tanpa baris = TIDAK diizinkan. Guru/admin mengelola daftar;
// siswa hanya melihat dan mencabut izinnya sendiri (tidak bisa
// memberi izin untuk dirinya lewat API ini — pemberian izin dicatat
// guru/admin dari persetujuan wali, supaya tidak ada izin palsu).
import { NextResponse } from 'next/server'
import { getPortalUser } from '@/lib/auth/access'
import { pool } from '@/lib/db'
import { allowRequest } from '@/lib/rate-limit'
import { catatAudit } from '@/lib/audit-log'
import { UUID_RE, adalahGuruAdmin, asalSama, ensureBakSchema } from '@/lib/bak-gelombang1'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const user = await getPortalUser()
  if (!user) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
  await ensureBakSchema()
  if (!adalahGuruAdmin(user)) {
    const milik = await pool.query(
      `SELECT jenis, diizinkan FROM public.izin_media WHERE siswa_id = $1`,
      [user.id],
    )
    const izin = { foto: false, suara: false }
    for (const row of milik.rows as { jenis: string; diizinkan: boolean }[]) {
      if (row.jenis === 'foto') izin.foto = row.diizinkan
      if (row.jenis === 'suara') izin.suara = row.diizinkan
    }
    return NextResponse.json({ izinSaya: izin, bolehKelola: false, userId: user.id })
  }
  const cari = new URL(request.url).searchParams.get('cari')?.trim() ?? ''
  const escaped = cari.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_')
  // Daftar siswa: jenis siswa saja (akun tanpa baris peran dibaca
  // siswa, pola repo). Email tidak dikirim ke klien.
  const siswa = await pool.query(
    `SELECT u.id::text AS id, u.name, r.class_name,
            COALESCE(MAX(CASE WHEN i.jenis = 'foto' THEN i.diizinkan::int END), 0)::boolean AS izin_foto,
            COALESCE(MAX(CASE WHEN i.jenis = 'suara' THEN i.diizinkan::int END), 0)::boolean AS izin_suara
       FROM neon_auth."user" u
       LEFT JOIN public.adiwiyata_user_roles r ON r.user_id = u.id
       LEFT JOIN public.izin_media i ON i.siswa_id = u.id
      WHERE COALESCE(r.jenis_pengguna, 'siswa') = 'siswa'
        AND ($1::text = '' OR u.name ILIKE $2 ESCAPE '\\')
      GROUP BY u.id, u.name, r.class_name
      ORDER BY u.name ASC NULLS LAST
      LIMIT 200`,
    [cari, `%${escaped}%`],
  ).catch(async () => {
    // Kolom jenis_pengguna belum ada di DB lama: tampilkan semua akun.
    return pool.query(
      `SELECT u.id::text AS id, u.name, r.class_name,
              COALESCE(MAX(CASE WHEN i.jenis = 'foto' THEN i.diizinkan::int END), 0)::boolean AS izin_foto,
              COALESCE(MAX(CASE WHEN i.jenis = 'suara' THEN i.diizinkan::int END), 0)::boolean AS izin_suara
         FROM neon_auth."user" u
         LEFT JOIN public.adiwiyata_user_roles r ON r.user_id = u.id
         LEFT JOIN public.izin_media i ON i.siswa_id = u.id
        WHERE ($1::text = '' OR u.name ILIKE $2 ESCAPE '\\')
        GROUP BY u.id, u.name, r.class_name ORDER BY u.name ASC NULLS LAST LIMIT 200`,
      [cari, `%${escaped}%`],
    )
  })
  return NextResponse.json({ siswa: siswa.rows, bolehKelola: true })
}

export async function POST(request: Request) {
  if (!asalSama(request)) return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 403 })
  const user = await getPortalUser()
  if (!user) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
  if (!(await allowRequest(`izin-media:${user.id}`, 60, 3600, { failClosed: true }))) {
    return NextResponse.json({ error: 'Terlalu banyak perubahan izin. Coba lagi nanti.' }, { status: 429 })
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  const siswaId = body?.siswaId
  const jenis = body?.jenis
  const diizinkan = body?.diizinkan
  if (typeof siswaId !== 'string' || !UUID_RE.test(siswaId)) return NextResponse.json({ error: 'Siswa tidak valid.' }, { status: 400 })
  if (jenis !== 'foto' && jenis !== 'suara') return NextResponse.json({ error: 'Jenis media harus foto atau suara.' }, { status: 400 })
  if (typeof diizinkan !== 'boolean') return NextResponse.json({ error: 'Nilai izin tidak valid.' }, { status: 400 })
  const guruAdmin = adalahGuruAdmin(user)
  // Siswa hanya boleh MENCABUT izinnya sendiri.
  if (!guruAdmin && (siswaId !== user.id || diizinkan)) {
    return NextResponse.json({ error: 'Kamu hanya dapat mencabut izinmu sendiri. Pemberian izin dicatat guru atau admin.' }, { status: 403 })
  }
  await ensureBakSchema()
  // Target harus akun yang benar-benar ada.
  const ada = await pool.query(`SELECT 1 FROM neon_auth."user" WHERE id = $1 LIMIT 1`, [siswaId])
  if (!ada.rowCount) return NextResponse.json({ error: 'Siswa tidak ditemukan.' }, { status: 404 })
  await pool.query(
    `INSERT INTO public.izin_media (siswa_id, jenis, diizinkan, diubah_oleh, diubah_pada)
     VALUES ($1, $2, $3, $4, now())
     ON CONFLICT (siswa_id, jenis) DO UPDATE SET diizinkan = EXCLUDED.diizinkan,
       diubah_oleh = EXCLUDED.diubah_oleh, diubah_pada = now()`,
    [siswaId, jenis, diizinkan, user.id],
  )
  await catatAudit(user.id, 'izin_media_ubah', { siswaId, jenis, diizinkan })
  return NextResponse.json({ ok: true })
}
