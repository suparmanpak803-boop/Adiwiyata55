// Kartu Kebiasaan Rumah: orang tua melihat rekap kelas anaknya
// sendiri lewat kode akses yang bisa dicabut, tanpa pesan bebas
// (konfirmasi preset saja). Kode disimpan sebagai hash, menunjuk
// tepat satu siswa, kedaluwarsa 90 hari, dan tebakan dibatasi laju
// per IP (fail-closed). Rekap yang ditampilkan adalah agregat kelas
// anak (data kebiasaan situs memang per kelas, bukan per siswa) —
// diberi label jujur di UI, tidak dikarang jadi data per anak.
import { NextResponse } from 'next/server'
import { getPortalUser } from '@/lib/auth/access'
import { pool } from '@/lib/db'
import { allowRequest, getClientIp } from '@/lib/rate-limit'
import { catatAudit } from '@/lib/audit-log'
import {
  KONFIRMASI_RUMAH, UUID_RE, adalahGuruAdmin, asalSama, buatKodeKartu,
  ensureBakSchema, hashKodeKartu, seninMingguIni,
} from '@/lib/bak-gelombang1'

export const dynamic = 'force-dynamic'

async function cariKode(kode: unknown): Promise<{ siswaId: string } | null> {
  if (typeof kode !== 'string' || kode.replace(/[^A-Za-z0-9]/g, '').length !== 12) return null
  const hasil = await pool.query<{ siswa_id: string }>(
    `SELECT siswa_id::text AS siswa_id FROM public.kartu_rumah_kode
      WHERE kode_hash = $1 AND dicabut_pada IS NULL AND kedaluwarsa_pada > now() LIMIT 1`,
    [hashKodeKartu(kode)],
  )
  return hasil.rows[0] ? { siswaId: hasil.rows[0].siswa_id } : null
}

async function rekapAnak(siswaId: string) {
  const profil = await pool.query<{ name: string | null; class_name: string | null }>(
    `SELECT u.name, r.class_name FROM neon_auth."user" u
       LEFT JOIN public.adiwiyata_user_roles r ON r.user_id = u.id
      WHERE u.id = $1 LIMIT 1`,
    [siswaId],
  )
  const row = profil.rows[0]
  if (!row) return null
  const kelas = row.class_name
  const minggu = kelas
    ? await pool.query(
        `SELECT date::text AS tanggal, tumbler, lunchbox,
                organic::float AS organik, inorganic::float AS anorganik, paper::float AS kertas,
                residual::float AS residu, hazardous::float AS b3
           FROM public.adiwiyata_deposits
          WHERE class_name = $1 AND date >= CURRENT_DATE - INTERVAL '28 days'
          ORDER BY date DESC LIMIT 28`,
        [kelas],
      ).catch(() => ({ rows: [] as Record<string, unknown>[] }))
    : { rows: [] as Record<string, unknown>[] }
  const konfirmasi = await pool.query<{ preset: string }>(
    `SELECT preset FROM public.kartu_rumah_konfirmasi WHERE siswa_id = $1 AND minggu = $2`,
    [siswaId, seninMingguIni()],
  )
  // Nama depan saja untuk orang tua (kode sudah membuktikan akses,
  // tetapi nama lengkap tidak perlu ikut).
  const namaDepan = (row.name ?? '').trim().split(/\s+/)[0] || 'Siswa'
  return {
    namaDepan,
    kelas,
    catatanKelas: minggu.rows,
    konfirmasiMingguIni: konfirmasi.rows.map((r) => r.preset),
    preset: KONFIRMASI_RUMAH,
    minggu: seninMingguIni(),
  }
}

export async function GET() {
  const user = await getPortalUser()
  if (!user) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
  await ensureBakSchema()
  const kode = await pool.query(
    `SELECT id::text, siswa_id::text AS siswa_id, dibuat_pada::text, kedaluwarsa_pada::text,
            dicabut_pada::text, terakhir_dipakai::text
       FROM public.kartu_rumah_kode
      WHERE ($2::boolean OR siswa_id = $1)
      ORDER BY dibuat_pada DESC LIMIT 100`,
    [user.id, adalahGuruAdmin(user)],
  )
  return NextResponse.json({ kode: kode.rows, bolehKelolaSemua: adalahGuruAdmin(user), userId: user.id })
}

export async function POST(request: Request) {
  if (!asalSama(request)) return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 403 })
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body) return NextResponse.json({ error: 'Data tidak valid.' }, { status: 400 })
  await ensureBakSchema()

  // Aksi orang tua (tanpa login): lihat rekap + konfirmasi preset.
  if (body.aksi === 'lihat' || body.aksi === 'konfirmasi') {
    const ip = getClientIp(request)
    if (!(await allowRequest(`kartu-rumah-tebak:${ip}`, 20, 600, { failClosed: true }))) {
      return NextResponse.json({ error: 'Terlalu banyak percobaan kode. Tunggu sepuluh menit, lalu coba lagi.' }, { status: 429 })
    }
    const ketemu = await cariKode(body.kode)
    if (!ketemu) return NextResponse.json({ error: 'Kode tidak ditemukan, sudah dicabut, atau kedaluwarsa.' }, { status: 404 })
    if (body.aksi === 'konfirmasi') {
      const preset = body.preset
      if (typeof preset !== 'string' || !KONFIRMASI_RUMAH.some((p) => p.kunci === preset)) {
        return NextResponse.json({ error: 'Pilih konfirmasi dari daftar yang tersedia.' }, { status: 400 })
      }
      await pool.query(
        `INSERT INTO public.kartu_rumah_konfirmasi (siswa_id, minggu, preset)
         VALUES ($1, $2, $3) ON CONFLICT (siswa_id, minggu, preset) DO NOTHING`,
        [ketemu.siswaId, seninMingguIni(), preset],
      )
    }
    await pool.query(
      `UPDATE public.kartu_rumah_kode SET terakhir_dipakai = now() WHERE kode_hash = $1`,
      [hashKodeKartu(body.kode as string)],
    )
    const rekap = await rekapAnak(ketemu.siswaId)
    if (!rekap) return NextResponse.json({ error: 'Data anak tidak ditemukan.' }, { status: 404 })
    return NextResponse.json({ ok: true, rekap })
  }

  // Aksi pengelolaan (wajib login): buat/cabut kode.
  const user = await getPortalUser()
  if (!user) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 })
  if (!(await allowRequest(`kartu-rumah-kelola:${user.id}`, 30, 3600, { failClosed: true }))) {
    return NextResponse.json({ error: 'Terlalu banyak perubahan kode. Coba lagi nanti.' }, { status: 429 })
  }
  if (body.aksi === 'buat') {
    const siswaId = body.siswaId
    if (typeof siswaId !== 'string' || !UUID_RE.test(siswaId)) return NextResponse.json({ error: 'Siswa tidak valid.' }, { status: 400 })
    if (siswaId !== user.id && !adalahGuruAdmin(user)) {
      return NextResponse.json({ error: 'Kamu hanya dapat membuat kode untuk dirimu sendiri. Kode untuk siswa lain dibuat guru atau admin.' }, { status: 403 })
    }
    const ada = await pool.query(`SELECT 1 FROM neon_auth."user" WHERE id = $1 LIMIT 1`, [siswaId])
    if (!ada.rowCount) return NextResponse.json({ error: 'Siswa tidak ditemukan.' }, { status: 404 })
    // Satu kode aktif per siswa: kode lama dicabut saat kode baru dibuat.
    await pool.query(
      `UPDATE public.kartu_rumah_kode SET dicabut_pada = now() WHERE siswa_id = $1 AND dicabut_pada IS NULL`,
      [siswaId],
    )
    const kode = buatKodeKartu()
    await pool.query(
      `INSERT INTO public.kartu_rumah_kode (siswa_id, kode_hash, dibuat_oleh, kedaluwarsa_pada)
       VALUES ($1, $2, $3, now() + INTERVAL '90 days')`,
      [siswaId, hashKodeKartu(kode), user.id],
    )
    await catatAudit(user.id, 'kartu_rumah_buat', { siswaId })
    return NextResponse.json({ ok: true, kode, catatan: 'Kode hanya ditampilkan sekali ini. Berikan ke orang tua/wali lewat jalur aman.' })
  }
  if (body.aksi === 'cabut') {
    const kodeId = body.kodeId
    if (typeof kodeId !== 'string' || !UUID_RE.test(kodeId)) return NextResponse.json({ error: 'Kode tidak valid.' }, { status: 400 })
    const hasil = await pool.query(
      `UPDATE public.kartu_rumah_kode SET dicabut_pada = now()
        WHERE id = $1 AND dicabut_pada IS NULL AND ($3::boolean OR siswa_id = $2)
        RETURNING id::text`,
      [kodeId, user.id, adalahGuruAdmin(user)],
    )
    if (!hasil.rowCount) return NextResponse.json({ error: 'Kode tidak ditemukan atau sudah dicabut.' }, { status: 404 })
    await catatAudit(user.id, 'kartu_rumah_cabut', { kodeId })
    return NextResponse.json({ ok: true })
  }
  return NextResponse.json({ error: 'Aksi tidak dikenal.' }, { status: 400 })
}
