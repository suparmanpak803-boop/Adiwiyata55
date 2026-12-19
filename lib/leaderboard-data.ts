// Leaderboard & pengaturan game.
// Data: game_scores + adiwiyata_deposits + adiwiyata_classes +
// leaderboard_archive, periode aktif dari leaderboard_settings.
//
// PERINGATAN: implementasi ini direkonstruksi dari kontrak call-site
// (route, komponen, migrasi). Rumus yang tidak terbukti aslinya:
// kepatuhan sampah dihitung dari tumbler+lunchbox per siswa,
// tren = perubahan vs periode sebelumnya yang sama panjangnya.
// Lihat PERBAIKAN.md.
import { pool } from '@/lib/db'
import { getPortalUser, type PortalUser } from '@/lib/auth/access'
import { bacaPeringkatKampanye, isUndefinedTable } from '@/lib/game-leaderboard'
import { getHariLibur, hitungHariSekolah, listHariLibur, tanggalIsoValid, type HariLibur } from '@/lib/hari-sekolah'
import { ensureNamaPenuhOptIn, namaUntukOrangLain } from '@/lib/privasi-nama'

export const GAME_KEYS = [
  'pilah_sampah',
  'tangkap_sampah',
  'memory_daur_ulang',
  'kuis_adiwiyata',
  'kebun_virtual',
  'lama_terurai',
] as const

export type GameKey = (typeof GAME_KEYS)[number]

// C9: Trashketball benar-benar dimainkan di dunia, jadi papan Per Game
// boleh membacanya. Kunci ini SENGAJA tidak masuk GAME_KEYS: GAME_KEYS
// juga dipakai jalur sesi/pengiriman skor, dan menambahkan Trashketball
// ke sana akan membuka penulis skor baru tanpa keputusan pengguna.
// Di sini ia hanya kunci baca papan arsip (hasilnya kosong sampai ada
// keputusan soal pencatatan skornya).
export const PAPAN_GAME_BACA = [...GAME_KEYS, 'trashketball'] as const

// C12: nilai yang sama mendapat peringkat yang sama (dense rank:
// 1, 2, 2, 3 — sama seperti DENSE_RANK pada arsip reset di bawah).
// Baris harus sudah terurut dari nilai terbaik ke terburuk; urutan
// tampil antarbaris seri ditentukan pemanggil dengan penanda stabil.
function beriPeringkatSeri<T extends object>(rows: T[], nilai: (row: T) => number): T[] {
  let peringkat = 0
  let nilaiTerakhir: number | null = null
  for (const row of rows) {
    const v = nilai(row)
    if (nilaiTerakhir === null || v !== nilaiTerakhir) {
      peringkat += 1
      nilaiTerakhir = v
    }
    ;(row as { peringkat: number }).peringkat = peringkat
  }
  return rows
}

export type LeaderboardPayload = {
  tab: string
  state: { reset_berikutnya: string | null; mulai: string }
  rows: Record<string, unknown>[]
  insufficient?: Record<string, unknown>[]
  summary?: { total_kg: number | string; jumlah_kelas: number }
  minimumDays?: number
  hariSekolah?: number
  currentUserId: string
  currentClass: string | null
  currentRank?: number | null
  period?: string
  metric?: string
  sort?: string
  settings?: { tampil_tersedikit: boolean; tampil_terbanyak: boolean; metrik_default: string } | null
}

export type AdminLeaderboardData = {
  settings: Record<string, unknown> | null
  games: Record<string, unknown>[]
  waste: Record<string, unknown> | null
  classes: Record<string, unknown>[]
  libur: HariLibur[]
}

const GRADE_ORDER: Record<string, number> = { X: 0, XI: 1, XII: 2 }

function gradeOf(code: string | null | undefined): string | null {
  if (!code) return null
  if (code.startsWith('XII-')) return 'XII'
  if (code.startsWith('XI-')) return 'XI'
  if (code.startsWith('X-')) return 'X'
  return null
}

// Temuan audit 14: bawaan inisial untuk akun lain. Nama lengkap hanya
// bila pemilik opt-in eksplisit (nama_penuh_opt_in) atau barisnya
// sendiri/admin. tampil_inisial lama tetap dihormati sebagai penegas
// inisial, tetapi false tidak lagi berarti nama lengkap.
function displayName(name: string | null, namaPenuhOptIn: boolean | null | undefined): string {
  return namaUntukOrangLain(name, namaPenuhOptIn)
}

type SettingsRow = {
  mode: string
  hari: number
  tanggal: number
  jam: string
  tanggal_mulai_semester: string | null
  tanggal_akhir_semester: string | null
  cakupan: string
  reset_poin_total: boolean
  reset_lencana: boolean
  hadiah_otomatis: boolean
  reset_berikutnya: string | null
  terakhir_dijalankan: string | null
  game_key: string | null
  period_id: string | null
  period_mulai: string | null
}

async function readSettings(): Promise<SettingsRow | null> {
  const result = await pool.query<SettingsRow>(
    `SELECT s.mode, s.hari, s.tanggal, s.jam::text AS jam,
            s.tanggal_mulai_semester::text AS tanggal_mulai_semester,
            s.tanggal_akhir_semester::text AS tanggal_akhir_semester,
            s.cakupan, s.reset_poin_total, s.reset_lencana, s.hadiah_otomatis,
            s.reset_berikutnya::text AS reset_berikutnya,
            s.terakhir_dijalankan::text AS terakhir_dijalankan,
            s.game_key, s.period_id, p.mulai::text AS period_mulai
       FROM public.leaderboard_settings s
       LEFT JOIN public.leaderboard_periods p ON p.id = s.period_id
      WHERE s.id = true LIMIT 1`,
  )
  return result.rows[0] ?? null
}

async function ensureSettingsAndPeriod(): Promise<{ settings: SettingsRow; periodId: string; periodMulai: string }> {
  await pool.query(`INSERT INTO public.leaderboard_settings (id) VALUES (true) ON CONFLICT (id) DO NOTHING`)
  let settings = await readSettings()
  if (!settings?.period_id) {
    await pool.query(
      `INSERT INTO public.leaderboard_periods (status, dibuat_oleh) SELECT 'aktif', 'otomatis'
        WHERE NOT EXISTS (SELECT 1 FROM public.leaderboard_periods WHERE status = 'aktif')`,
    )
    await pool.query(
      `UPDATE public.leaderboard_settings SET period_id = (SELECT id FROM public.leaderboard_periods WHERE status = 'aktif' LIMIT 1)
        WHERE id = true AND period_id IS NULL`,
    )
    settings = await readSettings()
  }
  if (!settings || !settings.period_id) throw new Error('Periode leaderboard belum siap.')
  return { settings, periodId: settings.period_id, periodMulai: settings.period_mulai ?? new Date().toISOString() }
}

type WastePeriod = { from: string; to: string; previousFrom: string; previousTo: string }

// Semua perhitungan tanggal memakai zona Asia/Jakarta (UTC+7, tanpa
// DST): setoran dicatat dengan tanggal Jakarta, jadi "bulan ini" yang
// dihitung dari tanggal UTC server akan salah di 00:00–07:00 WIB
// (dan di batas bulan). Helper ini mengubah jam dinding Jakarta
// menjadi instans Date UTC yang setara.
const WIB_OFFSET_MS = 7 * 3_600_000

function jakartaWallToDate(tahun: number, bulan: number, hari: number, jam = 0, menit = 0): Date {
  return new Date(Date.UTC(tahun, bulan - 1, hari, jam, menit) - WIB_OFFSET_MS)
}

function jakartaTodayParts(): { tahun: number; bulan: number; hari: number; hariMinggu: number } {
  const bagian = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(new Date())
  const ambil = (jenis: string) => Number(bagian.find((item) => item.type === jenis)?.value)
  const tahun = ambil('year')
  const bulan = ambil('month')
  const hari = ambil('day')
  return {
    tahun,
    bulan,
    hari,
    // Hari minggu dihitung dari tanggalnya sendiri (bukan dari
    // string locale) supaya tidak bergantung pada data ICU.
    hariMinggu: new Date(Date.UTC(tahun, bulan - 1, hari)).getUTCDay(),
  }
}

function wastePeriodRange(period: string, from?: string, to?: string): WastePeriod {
  const jakarta = jakartaTodayParts()
  // "Hari ini" sebagai tanggal kalender Jakarta pada 00:00 UTC —
  // getUTC* di bawah ini lalu mengembalikan tanggal & hari Jakarta.
  // (jakartaWallToDate tidak dipakai di sini: ia menggeser ke 17:00 UTC
  // hari sebelumnya, sehingga getUTCDay() akan salah satu hari.)
  const today = new Date(Date.UTC(jakarta.tahun, jakarta.bulan - 1, jakarta.hari))
  const iso = (d: Date) => d.toISOString().slice(0, 10)
  const addDays = (d: Date, n: number) => {
    const copy = new Date(d)
    copy.setUTCDate(copy.getUTCDate() + n)
    return copy
  }
  let start: Date
  let end: Date = today
  if (period === 'minggu_ini') {
    const day = (today.getUTCDay() + 6) % 7 // Senin = 0
    start = addDays(today, -day)
  } else if (period === 'semester_ini') {
    start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() < 6 ? 0 : 6, 1))
  } else if (period === '30_hari') {
    start = addDays(today, -29)
  } else if (period === 'custom' && from && to && tanggalIsoValid(from) && tanggalIsoValid(to)) {
    start = new Date(`${from}T00:00:00Z`)
    end = new Date(`${to}T00:00:00Z`)
    // Rentang terbalik (dari > sampai) tidak menghasilkan apa-apa;
    // samakan dengan bulan berjalan supaya tidak tampil kosong.
    if (end < start) {
      start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1))
      end = today
    }
  } else {
    start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1)) // bulan_ini
  }
  const lengthDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1)
  return {
    from: iso(start),
    to: iso(end),
    previousFrom: iso(addDays(start, -lengthDays)),
    previousTo: iso(addDays(start, -1)),
  }
}

const WASTE_COLUMNS: Record<string, string> = {
  all: 'organic + inorganic + paper + residual + hazardous',
  organic: 'organic',
  inorganic: 'inorganic',
  paper: 'paper',
  residual: 'residual',
  hazardous: 'hazardous',
}

export async function getLeaderboardPayload(searchParams: URLSearchParams): Promise<LeaderboardPayload> {
  const user = await getPortalUser()
  if (!user) throw new Error('UNAUTHORIZED')
  // Kolom opt-in nama lengkap dibuat sendiri bila belum ada; bila
  // gagal, query di bawah membaca false (inisial) — aman.
  const optInSiap = await ensureNamaPenuhOptIn()
  const tab = ['pengguna', 'kelas', 'game', 'sampah', 'riwayat', 'kampanye'].includes(searchParams.get('tab') ?? '')
    ? (searchParams.get('tab') as string)
    : 'kampanye'
  const grade = searchParams.get('grade') ?? 'all'
  const { settings, periodId, periodMulai } = await ensureSettingsAndPeriod()

  const base: LeaderboardPayload = {
    tab,
    state: { reset_berikutnya: settings.reset_berikutnya, mulai: periodMulai },
    rows: [],
    currentUserId: user.id,
    currentClass: user.className,
  }

  if (tab === 'riwayat') {
    const result = await pool.query<{
      papan: string
      peringkat: number
      user_id: string | null
      kode_kelas: string | null
      skor: string | number
      created_at: string
      nama: string | null
      tampil_inisial: boolean | null
      nama_penuh_opt_in: boolean | null
    }>(
      `SELECT a.papan, a.peringkat, a.user_id::text, a.kode_kelas, a.skor, a.created_at::text,
              u.name AS nama, r.tampil_inisial, ${optInSiap ? 'r.nama_penuh_opt_in' : 'false'} AS nama_penuh_opt_in
         FROM public.leaderboard_archive a
         LEFT JOIN neon_auth."user" u ON u.id = a.user_id
         LEFT JOIN public.adiwiyata_user_roles r ON r.user_id = a.user_id
        ORDER BY a.created_at DESC, a.papan, a.peringkat ASC, a.skor DESC, a.kode_kelas ASC NULLS LAST
        LIMIT 200`,
    )
    base.rows = result.rows.map((row) => ({
      papan: row.papan,
      peringkat: row.peringkat,
      // UUID tidak keluar ke klien (K-4/N-11, audit 7 Des 2026): baris
      // sendiri cukup ditandai `milik_saya` untuk sorotan di klien.
      milik_saya: row.user_id === user.id,
      // Kelas siswa lain disembunyikan kecuali opt-in nama lengkap,
      // baris sendiri, atau admin (temuan 14).
      kode_kelas: row.user_id && row.user_id !== user.id && user.role !== 'admin' && row.nama_penuh_opt_in !== true ? null : row.kode_kelas,
      skor: Number(row.skor ?? 0),
      created_at: row.created_at,
      nama_tampil: row.user_id
        ? row.user_id === user.id || user.role === 'admin'
          ? (row.nama ?? 'Pengguna')
          : displayName(row.nama, row.nama_penuh_opt_in)
        : row.kode_kelas,
      // H-01: nama lengkap hanya untuk baris sendiri / admin. Pengguna lain
      // hanya mendapat nama_tampil (inisial bila tampil_inisial aktif).
      ...(row.user_id === user.id || user.role === 'admin' ? { nama: row.nama } : {}),
    }))
    return base
  }

  if (tab === 'sampah') {
    const period = searchParams.get('period') || 'bulan_ini'
    const metric = searchParams.get('metric') || 'total'
    const type = searchParams.get('type') || 'all'
    const sort = searchParams.get('sort') || 'terbanyak'
    const scope = searchParams.get('scope') || 'angkatan'
    const wasteSettings = await pool.query<{
      metrik_default: string
      min_hari_input: number
      periode_default: string
      tampil_terbanyak: boolean
      tampil_tersedikit: boolean
    }>(`SELECT * FROM public.leaderboard_sampah_settings WHERE id = true LIMIT 1`)
    const waste = wasteSettings.rows[0]
    const minimumDays = waste?.min_hari_input ?? 3
    const range = wastePeriodRange(period, searchParams.get('from') ?? undefined, searchParams.get('to') ?? undefined)
    const column = WASTE_COLUMNS[type] ?? WASTE_COLUMNS.all
    const gradeFilter = scope === 'semua' ? null : grade === 'all' ? 'X' : grade

    const rows = await pool.query<{
      class_name: string
      student_count: number | null
      total_kg: string
      kg_per_siswa: string
      organic: string
      inorganic: string
      paper: string
      residual: string
      hazardous: string
      kepatuhan: string
      days: number
    }>(
      `SELECT d.class_name,
              MAX(c.student_count) AS student_count,
              COALESCE(SUM(${column}), 0)::text AS total_kg,
              CASE WHEN MAX(c.student_count) > 0 THEN (COALESCE(SUM(${column}), 0) / MAX(c.student_count))::text ELSE '0' END AS kg_per_siswa,
              COALESCE(SUM(d.organic), 0)::text AS organic,
              COALESCE(SUM(d.inorganic), 0)::text AS inorganic,
              COALESCE(SUM(d.paper), 0)::text AS paper,
              COALESCE(SUM(d.residual), 0)::text AS residual,
              COALESCE(SUM(d.hazardous), 0)::text AS hazardous,
              COALESCE(AVG(CASE WHEN c.student_count > 0 THEN LEAST(100, (d.tumbler + d.lunchbox) * 100.0 / (2 * c.student_count)) ELSE 0 END), 0)::text AS kepatuhan,
              COUNT(DISTINCT d.date)::int AS days
         FROM public.adiwiyata_deposits d
         LEFT JOIN public.adiwiyata_classes c ON c.name = d.class_name
        WHERE d.date BETWEEN $1::date AND $2::date
          AND ($3::text IS NULL OR d.class_name LIKE $3 || '-%')
        GROUP BY d.class_name`,
      [range.from, range.to, gradeFilter],
    )
    const previous = await pool.query<{ class_name: string; total_kg: string }>(
      `SELECT class_name, COALESCE(SUM(${column}), 0)::text AS total_kg
         FROM public.adiwiyata_deposits
        WHERE date BETWEEN $1::date AND $2::date
        GROUP BY class_name`,
      [range.previousFrom, range.previousTo],
    )
    const previousMap = new Map(previous.rows.map((row) => [row.class_name, Number(row.total_kg ?? 0)]))
    // Rata-rata per hari sekolah: total kg (kolom jenis sampah yang
    // dipilih) dibagi hari sekolah efektif periode ini (Senin–Jumat
    // dikurangi hari libur yang tercatat). Bila 0 hari sekolah,
    // rata-rata null (tampil "-").
    const liburRows = await getHariLibur(range.from, range.to)
    const hariSekolah = hitungHariSekolah(range.from, range.to, new Set(liburRows.map((row) => row.tanggal)))
    const metricKey = metric === 'per_siswa' ? 'kg_per_siswa' : metric === 'rata-rata' ? 'rata_per_hari_sekolah' : 'total_kg'
    const mapped = rows.rows.map((row) => {
      const total = Number(row.total_kg ?? 0)
      const prev = previousMap.get(row.class_name) ?? 0
      const tren = prev > 0 ? ((total - prev) / prev) * 100 : null
      return {
        peringkat: 0,
        class_name: row.class_name,
        kode_kelas: row.class_name,
        total_kg: total,
        kg_per_siswa: Number(row.kg_per_siswa ?? 0),
        hari_sekolah: hariSekolah,
        rata_per_hari_sekolah: hariSekolah > 0 ? total / hariSekolah : null,
        organic: Number(row.organic ?? 0),
        inorganic: Number(row.inorganic ?? 0),
        paper: Number(row.paper ?? 0),
        residual: Number(row.residual ?? 0),
        hazardous: Number(row.hazardous ?? 0),
        kepatuhan: Number(row.kepatuhan ?? 0),
        days: row.days,
        tren_persen: tren,
        tanpa_jumlah_siswa: row.student_count == null,
      }
    })
    const qualified = mapped.filter((row) => row.days >= minimumDays && !row.tanpa_jumlah_siswa)
    const insufficient = mapped.filter((row) => row.days < minimumDays || row.tanpa_jumlah_siswa)
    // Pengaturan tampil_terbanyak/tampil_tersedikit sebelumnya diabaikan
    // server: urutan yang dinonaktifkan admin tetap diterapkan dan
    // halaman hanya menampilkan catatan "dinonaktifkan". Bila urutan
    // yang diminta dinonaktifkan, pakai urutan lain yang masih aktif;
    // bila keduanya nonaktif, pertahankan yang diminta.
    let effectiveSort = sort
    if (sort === 'terbanyak' && waste?.tampil_terbanyak === false && waste?.tampil_tersedikit !== false) effectiveSort = 'tersedikit'
    if (sort === 'tersedikit' && waste?.tampil_tersedikit === false && waste?.tampil_terbanyak !== false) effectiveSort = 'terbanyak'
    qualified.sort((a, b) => {
      const diff = Number(b[metricKey] ?? 0) - Number(a[metricKey] ?? 0)
      if (diff !== 0) return effectiveSort === 'tersedikit' ? -diff : diff
      // Seri: urutan tampil stabil menurut nama kelas.
      return a.class_name.localeCompare(b.class_name)
    })
    beriPeringkatSeri(qualified, (row) => Number(row[metricKey] ?? 0))
    base.rows = qualified
    base.insufficient = insufficient.map((row) => ({
      class_name: row.class_name,
      days: row.days,
      tanpa_jumlah_siswa: row.tanpa_jumlah_siswa,
    }))
    base.summary = {
      total_kg: qualified.reduce((sum, row) => sum + row.total_kg, 0),
      jumlah_kelas: qualified.length,
    }
    base.minimumDays = minimumDays
    base.hariSekolah = hariSekolah
    base.period = period
    base.metric = metric
    // Urutan yang benar-benar dipakai (bisa berbeda dari yang diminta
    // bila urutan itu dinonaktifkan admin — lihat effectiveSort di atas).
    base.sort = effectiveSort
    base.settings = waste
      ? { tampil_tersedikit: waste.tampil_tersedikit, tampil_terbanyak: waste.tampil_terbanyak, metrik_default: waste.metrik_default }
      : null
    return base
  }

  // Tab "Kampanye": peringkat SALDO Koin Hijau saat ini kampanye
  // "Apa itu Adiwiyata" dari game_saves (Fase 4) — memakai fungsi baca
  // yang SAMA dengan GET /api/game/leaderboard supaya kedua peringkat
  // tidak pernah berbeda logika. Skor di sini adalah saldo Koin Hijau
  // saat ini (bukan "Poin", bukan total yang pernah dikumpulkan):
  // belanja menurunkan saldo dan bisa menurunkan peringkat (C11).
  // Nama tampil = nama panggilan game; hideName -> "Anonim".
  // tampil_inisial TIDAK diterapkan ke nama panggilan (itu sudah nama
  // samaran); yang berlaku hanya hideName + diblokir_leaderboard.
  // Filter tingkat sama seperti tab game lain. Tidak memakai periode
  // leaderboard (koin kampanye sepanjang waktu, bukan per periode).
  if (tab === 'kampanye') {
    let peringkat: Awaited<ReturnType<typeof bacaPeringkatKampanye>>
    try {
      peringkat = await bacaPeringkatKampanye(user.id, grade === 'all' ? null : grade)
    } catch (cause) {
      if (isUndefinedTable(cause)) throw new Error('PERINGKAT_KAMPANYE_BELUM_AKTIF')
      throw cause
    }
    base.rows = peringkat.rows.map((row) => ({
      peringkat: row.peringkat,
      // UUID tidak keluar ke klien (K-4/N-11, audit 7 Des 2026): baris
      // sendiri cukup ditandai `milik_saya` untuk sorotan di klien.
      milik_saya: row.userId === user.id,
      nama_tampil: row.namaTampil,
      // Nama panggilan game memang samaran, tetapi kelasnya tetap data
      // siswa: hanya baris sendiri/admin yang melihat kelas (temuan 14).
      kode_kelas: row.userId === user.id || user.role === 'admin' ? row.kodeKelas : null,
      skor: row.koin,
      lencana: [] as { badge_key: string; nama: string }[],
    }))
    base.currentRank = peringkat.peringkatSaya
    return base
  }

  // Tab pengguna / kelas / game: papan ARSIP dari game_scores periode
  // lama (C9). Tidak ada permainan saat ini yang menulis skor baru ke
  // sini; tabnya dipertahankan berlabel arsip supaya data lama tidak
  // hilang. Trashketball boleh dibaca sebagai papan (PAPAN_GAME_BACA)
  // tanpa membuka jalur pengiriman skor untuknya.
  const gameKey = tab === 'game' ? (searchParams.get('game') ?? 'tangkap_sampah') : null
  if (gameKey && !(PAPAN_GAME_BACA as readonly string[]).includes(gameKey)) {
    throw new Error('Game tidak dikenal.')
  }
  const userRows = await pool.query<{
    user_id: string
    nama: string | null
    kode_kelas: string | null
    tampil_inisial: boolean
    nama_penuh_opt_in: boolean
    skor: string
  }>(
    `SELECT gs.user_id::text AS user_id, u.name AS nama, r.class_name AS kode_kelas,
            COALESCE(r.tampil_inisial, false) AS tampil_inisial,
            ${optInSiap ? 'COALESCE(r.nama_penuh_opt_in, false)' : 'false'} AS nama_penuh_opt_in,
            ${gameKey ? 'COALESCE(MAX(gs.skor), 0)' : 'COALESCE(SUM(gs.poin_didapat), 0)'} AS skor
       FROM public.game_scores gs
       JOIN neon_auth."user" u ON u.id = gs.user_id
       JOIN public.adiwiyata_user_roles r ON r.user_id = gs.user_id
      WHERE gs.period_id = $1 AND gs.mencurigakan = false
        AND COALESCE(r.diblokir_leaderboard, false) = false
        AND ($2::text IS NULL OR gs.game_key = $2)
      GROUP BY gs.user_id, u.name, r.class_name, r.tampil_inisial${optInSiap ? ', r.nama_penuh_opt_in' : ''}
      ORDER BY ${gameKey ? 'COALESCE(MAX(gs.skor), 0)' : 'COALESCE(SUM(gs.poin_didapat), 0)'} DESC, gs.user_id ASC`,
    [periodId, gameKey],
  )
  let rows: Record<string, unknown>[] = userRows.rows
    .filter((row) => !grade || grade === 'all' || gradeOf(row.kode_kelas) === grade)
    .map((row) => ({
      peringkat: 0,
      user_id: row.user_id,
      // H-01 + temuan 14: nama lengkap hanya untuk baris sendiri /
      // admin; akun lain melihat inisial kecuali pemilik opt-in.
      ...(row.user_id === user.id || user.role === 'admin' ? { nama: row.nama } : {}),
      _namaPenuhOptIn: row.nama_penuh_opt_in === true,
      nama_tampil: row.user_id === user.id || user.role === 'admin' ? (row.nama ?? 'Pengguna') : displayName(row.nama, row.nama_penuh_opt_in),
      kode_kelas: row.kode_kelas,
      skor: Number(row.skor ?? 0),
      lencana: [] as { badge_key: string; nama: string }[],
    }))

  if (tab === 'kelas') {
    const byClass = new Map<string, { total: number; count: number }>()
    for (const row of rows) {
      const code = String(row.kode_kelas ?? '')
      if (!code) continue
      const current = byClass.get(code) ?? { total: 0, count: 0 }
      current.total += Number(row.skor ?? 0)
      current.count += 1
      byClass.set(code, current)
    }
    // C12: skor kelas = rata-rata poin arsip HANYA dari pemain kelas
    // itu yang punya skor arsip (bukan seluruh siswa kelas). Nilai
    // dibulatkan ke satu desimal di sini supaya angka podium, angka
    // tabel, dan penentuan seri selalu memakai nilai yang sama.
    rows = [...byClass.entries()]
      .map(([code, value]) => ({
        peringkat: 0,
        milik_saya: false,
        kode_kelas: code,
        nama_tampil: code,
        nama: code,
        skor: value.count ? Math.round((value.total / value.count) * 10) / 10 : 0,
        jumlah_pemain_berskor: value.count,
        lencana: [] as unknown[],
      }))
      .sort((a, b) => Number(b.skor) - Number(a.skor) || String(a.kode_kelas).localeCompare(String(b.kode_kelas)))
    beriPeringkatSeri(rows, (row) => Number(row.skor ?? 0))
  } else {
    // Lencana pengguna (opsional — tabel bisa kosong).
    const badgeRows = await pool.query<{ user_id: string; badge_key: string; nama: string }>(
      `SELECT ub.user_id::text AS user_id, b.badge_key, b.nama
         FROM public.user_badges ub JOIN public.badges b ON b.id = ub.badge_id`,
    ).catch(() => ({ rows: [] as { user_id: string; badge_key: string; nama: string }[] }))
    const badgeMap = new Map<string, { badge_key: string; nama: string }[]>()
    for (const badge of badgeRows.rows) {
      if (!badgeMap.has(badge.user_id)) badgeMap.set(badge.user_id, [])
      badgeMap.get(badge.user_id)!.push({ badge_key: badge.badge_key, nama: badge.nama })
    }
    for (const row of rows) {
      row.lencana = badgeMap.get(String(row.user_id)) ?? []
    }
    // Seri mendapat peringkat yang sama (urutan tampil antarseri sudah
    // stabil dari ORDER BY skor DESC, user_id ASC di query di atas).
    beriPeringkatSeri(rows, (row) => Number(row.skor ?? 0))
    const own = rows.find((row) => row.user_id === user.id)
    base.currentRank = own ? Number(own.peringkat ?? 0) || null : null
    // UUID tidak keluar ke klien (K-4/N-11, audit 7 Des 2026): lepas
    // `user_id` dari baris dan ganti dengan penanda `milik_saya`.
    // Lencana + peringkat sendiri di atas sudah dihitung dari id
    // internal, jadi tidak berubah.
    rows = rows.map(({ user_id, _namaPenuhOptIn, ...sisa }) => ({
      ...sisa,
      milik_saya: user_id === user.id,
      // Kelas siswa lain hanya tampil bila pemilik opt-in nama lengkap
      // (atau baris sendiri/admin) — temuan 14.
      kode_kelas: user_id === user.id || user.role === 'admin' || _namaPenuhOptIn === true ? sisa.kode_kelas : null,
    }))
  }
  base.rows = rows
  return base
}

export async function getAdminLeaderboardSettings(): Promise<AdminLeaderboardData> {
  const [settings, games, waste, classes, libur] = await Promise.all([
    pool.query(`SELECT * FROM public.leaderboard_settings WHERE id = true`),
    pool.query(`SELECT game_key, aktif, durasi_detik, tingkat_kesulitan, konfigurasi FROM public.game_settings ORDER BY game_key`),
    pool.query(`SELECT * FROM public.leaderboard_sampah_settings WHERE id = true`),
    pool.query(`SELECT name, student_count FROM public.adiwiyata_classes WHERE school_id = 'SMAN55' ORDER BY name`),
    listHariLibur(),
  ])
  return {
    settings: (settings.rows[0] as Record<string, unknown> | undefined) ?? null,
    games: games.rows as Record<string, unknown>[],
    waste: (waste.rows[0] as Record<string, unknown> | undefined) ?? null,
    classes: classes.rows as Record<string, unknown>[],
    libur,
  }
}

// B-08: error validasi input dibedakan dari error lain (mis. driver pg)
// agar route API bisa mengembalikan pesan validasi ke klien tanpa
// membocorkan pesan error mentah. Subclass dari Error, jadi semua
// pemakaian `throw validationError(...)` yang sudah ada tetap aman.
export class InputValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'InputValidationError'
  }
}

function validationError(message: string): InputValidationError {
  return new InputValidationError(message)
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}

function nextResetDate(settings: {
  mode: string
  hari: number
  tanggal: number
  jam: string
  tanggal_mulai_semester: string | null
  tanggal_akhir_semester: string | null
}): Date | null {
  // Jam reset diisi admin sebagai WIB (label panel: "Waktu reset
  // (WIB)") — jadi jadwal dihitung dari jam dinding Jakarta, bukan
  // waktu lokal server (UTC di Vercel; selisih 7 jam). Semua kandidat
  // dibangun lewat jakartaWallToDate di atas.
  const now = new Date()
  const [hour, minute] = String(settings.jam ?? '00:00')
    .split(':')
    .map((part) => Number(part) || 0)
  const jakarta = jakartaTodayParts()
  const at = (tahun: number, bulan: number, hari: number) => jakartaWallToDate(tahun, bulan, hari, hour, minute)
  if (settings.mode === 'harian') {
    const next = at(jakarta.tahun, jakarta.bulan, jakarta.hari)
    if (next <= now) return jakartaWallToDate(jakarta.tahun, jakarta.bulan, jakarta.hari + 1, hour, minute)
    return next
  }
  if (settings.mode === 'mingguan') {
    const targetDay = settings.hari // 0 = Minggu ... 6 = Sabtu
    let diff = (targetDay - jakarta.hariMinggu + 7) % 7
    let next = at(jakarta.tahun, jakarta.bulan, jakarta.hari + diff)
    if (diff === 0 && next <= now) {
      diff = 7
      next = at(jakarta.tahun, jakarta.bulan, jakarta.hari + diff)
    }
    return next
  }
  if (settings.mode === 'bulanan') {
    const day = Math.min(28, Math.max(1, settings.tanggal))
    let next = at(jakarta.tahun, jakarta.bulan, day)
    if (next <= now) {
      const bulanBerikut = jakarta.bulan === 12
        ? { tahun: jakarta.tahun + 1, bulan: 1 }
        : { tahun: jakarta.tahun, bulan: jakarta.bulan + 1 }
      next = at(bulanBerikut.tahun, bulanBerikut.bulan, day)
    }
    return next
  }
  if (settings.mode === 'semester' && settings.tanggal_akhir_semester) {
    const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(settings.tanggal_akhir_semester)
    if (!cocok) return null
    const end = at(Number(cocok[1]), Number(cocok[2]), Number(cocok[3]))
    return end > now ? end : null
  }
  return null // manual / never / khusus: hanya reset manual
}

export async function saveAdminLeaderboardSettings(input: Record<string, unknown>): Promise<void> {
  const mode = String(input.mode ?? 'mingguan')
  if (!['harian', 'mingguan', 'bulanan', 'semester', 'khusus', 'manual', 'never'].includes(mode)) {
    throw validationError('Mode reset tidak valid.')
  }
  const hari = Number(input.hari ?? 1)
  if (!Number.isInteger(hari) || hari < 0 || hari > 6) throw validationError('Hari reset harus 0–6 (0 = Minggu).')
  const tanggal = Number(input.tanggal ?? 1)
  if (!Number.isInteger(tanggal) || tanggal < 1 || tanggal > 31) throw validationError('Tanggal reset harus 1–31.')
  const jam = String(input.jam ?? '00:00')
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(jam)) throw validationError('Jam reset harus format HH:MM (00:00–23:59).')
  const cakupan = String(input.cakupan ?? 'semua')
  if (!['semua', 'game', 'kelas_pengguna'].includes(cakupan)) throw validationError('Cakupan reset tidak valid.')
  const gameKey = input.game_key == null ? null : String(input.game_key)
  if (cakupan === 'game' && !(GAME_KEYS as readonly string[]).includes(gameKey ?? '')) {
    throw validationError('Pilih game yang valid untuk cakupan game.')
  }
  const dateOrNull = (value: unknown) => {
    if (value == null || value === '') return null
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value
    throw validationError('Tanggal semester harus format YYYY-MM-DD.')
  }
  const semesterStart = dateOrNull(input.tanggal_mulai_semester)
  const semesterEnd = dateOrNull(input.tanggal_akhir_semester)

  const gamesInput = asRecord(input.games)
  const parsedGames: { game_key: string; aktif: boolean; durasi_detik: number; tingkat_kesulitan: number; konfigurasi: Record<string, unknown> | null }[] = []
  for (const [key, value] of Object.entries(gamesInput)) {
    if (!(GAME_KEYS as readonly string[]).includes(key)) continue
    const game = asRecord(value)
    const durasi = Number(game.durasi_detik ?? 60)
    if (!Number.isInteger(durasi) || durasi < 15 || durasi > 600) throw validationError(`Durasi game ${key} harus 15–600 detik.`)
    const tingkat = Number(game.tingkat_kesulitan ?? 1)
    if (!Number.isInteger(tingkat) || tingkat < 1 || tingkat > 5) throw validationError(`Tingkat kesulitan ${key} harus 1–5.`)
    let konfigurasi: Record<string, unknown> | null = null
    if (key === 'kuis_adiwiyata') {
      const config = asRecord(game.konfigurasi)
      const jumlahSoal = Number(config.jumlah_soal ?? 10)
      const waktuPerSoal = Number(config.waktu_per_soal ?? 20)
      if (!Number.isInteger(jumlahSoal) || jumlahSoal < 5 || jumlahSoal > 20) throw validationError('Jumlah soal kuis harus 5–20.')
      if (!Number.isInteger(waktuPerSoal) || waktuPerSoal < 5 || waktuPerSoal > 20) throw validationError('Waktu per soal harus 5–20 detik.')
      konfigurasi = { jumlah_soal: jumlahSoal, waktu_per_soal: waktuPerSoal }
    }
    parsedGames.push({
      game_key: key,
      aktif: game.aktif !== false,
      durasi_detik: durasi,
      tingkat_kesulitan: tingkat,
      konfigurasi,
    })
  }

  const wasteInput = asRecord(input.waste)
  const wasteMetric = String(wasteInput.metrik_default ?? 'total')
  if (!['total', 'per_siswa'].includes(wasteMetric)) throw validationError('Metrik sampah tidak valid.')
  const minHari = Number(wasteInput.min_hari_input ?? 3)
  if (!Number.isInteger(minHari) || minHari < 1 || minHari > 31) throw validationError('Minimal hari input harus 1–31.')
  const periodeDefault = String(wasteInput.periode_default ?? 'bulan_ini')
  if (!['bulan_ini', 'minggu_ini', 'semester_ini', '30_hari', 'custom'].includes(periodeDefault)) {
    throw validationError('Periode default sampah tidak valid.')
  }

  const next = nextResetDate({ mode, hari, tanggal, jam, tanggal_mulai_semester: semesterStart, tanggal_akhir_semester: semesterEnd })
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query(
      `INSERT INTO public.leaderboard_settings
         (id, mode, hari, tanggal, jam, tanggal_mulai_semester, tanggal_akhir_semester, cakupan, game_key,
          reset_poin_total, reset_lencana, hadiah_otomatis, reset_berikutnya, updated_at)
       VALUES (true, $1,$2,$3,$4::time,$5::date,$6::date,$7,$8,$9,$10,$11,$12::timestamptz, NOW())
       ON CONFLICT (id) DO UPDATE SET
         mode = EXCLUDED.mode, hari = EXCLUDED.hari, tanggal = EXCLUDED.tanggal, jam = EXCLUDED.jam,
         tanggal_mulai_semester = EXCLUDED.tanggal_mulai_semester, tanggal_akhir_semester = EXCLUDED.tanggal_akhir_semester,
         cakupan = EXCLUDED.cakupan, game_key = EXCLUDED.game_key,
         reset_poin_total = EXCLUDED.reset_poin_total, reset_lencana = EXCLUDED.reset_lencana,
         hadiah_otomatis = EXCLUDED.hadiah_otomatis, reset_berikutnya = EXCLUDED.reset_berikutnya, updated_at = NOW()`,
      [
        mode, hari, tanggal, jam, semesterStart, semesterEnd, cakupan, gameKey,
        input.reset_poin_total === true, input.reset_lencana === true, input.hadiah_otomatis !== false,
        next ? next.toISOString() : null,
      ],
    )
    for (const game of parsedGames) {
      await client.query(
        `INSERT INTO public.game_settings (game_key, aktif, durasi_detik, tingkat_kesulitan, konfigurasi)
           VALUES ($1,$2,$3,$4, COALESCE($5::jsonb, '{}'::jsonb))
         ON CONFLICT (game_key) DO UPDATE SET
           aktif = EXCLUDED.aktif, durasi_detik = EXCLUDED.durasi_detik,
           tingkat_kesulitan = EXCLUDED.tingkat_kesulitan,
           konfigurasi = CASE WHEN $5::jsonb IS NULL THEN public.game_settings.konfigurasi ELSE EXCLUDED.konfigurasi END,
           updated_at = NOW()`,
        [game.game_key, game.aktif, game.durasi_detik, game.tingkat_kesulitan, game.konfigurasi ? JSON.stringify(game.konfigurasi) : null],
      )
    }
    await client.query(
      `INSERT INTO public.leaderboard_sampah_settings (id, metrik_default, min_hari_input, periode_default, tampil_terbanyak, tampil_tersedikit)
         VALUES (true, $1,$2,$3,$4,$5)
       ON CONFLICT (id) DO UPDATE SET
         metrik_default = EXCLUDED.metrik_default, min_hari_input = EXCLUDED.min_hari_input,
         periode_default = EXCLUDED.periode_default, tampil_terbanyak = EXCLUDED.tampil_terbanyak,
         tampil_tersedikit = EXCLUDED.tampil_tersedikit`,
      [
        wasteMetric, minHari, periodeDefault,
        wasteInput.tampil_terbanyak !== false, wasteInput.tampil_tersedikit !== false,
      ],
    )
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined)
    throw error
  } finally {
    client.release()
  }
}

// Mengarsipkan peringkat periode berjalan, membuka periode baru, dan
// (bila diatur) meng-nol-kan total poin / menghapus lencana.
// Mengembalikan true bila reset dijalankan, false bila belum waktunya.
export async function resetLeaderboardIfDue(opts?: { force?: boolean; actorId?: string }): Promise<boolean> {
  const { settings, periodId } = await ensureSettingsAndPeriod()
  const due = opts?.force === true || (settings.reset_berikutnya ? new Date(settings.reset_berikutnya) <= new Date() : false)
  if (!due) return false

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    // Arsip peringkat pengguna (papan 'pengguna') — top 100 periode ini.
    await client.query(
      `INSERT INTO public.leaderboard_archive (period_id, papan, peringkat, user_id, kode_kelas, skor)
       SELECT $1, 'pengguna', DENSE_RANK() OVER (ORDER BY COALESCE(SUM(poin_didapat), 0) DESC)::int,
              user_id, NULL, COALESCE(SUM(poin_didapat), 0)
         FROM public.game_scores WHERE period_id = $1 AND mencurigakan = false
        GROUP BY user_id
        ORDER BY 3 ASC LIMIT 100`,
      [periodId],
    )
    // Arsip per game.
    for (const key of GAME_KEYS) {
      await client.query(
        `INSERT INTO public.leaderboard_archive (period_id, papan, peringkat, user_id, kode_kelas, skor)
         SELECT $1, $2, DENSE_RANK() OVER (ORDER BY COALESCE(MAX(skor), 0) DESC)::int,
                user_id, NULL, COALESCE(MAX(skor), 0)
           FROM public.game_scores WHERE period_id = $1 AND game_key = $2 AND mencurigakan = false
          GROUP BY user_id ORDER BY 3 ASC LIMIT 100`,
        [periodId, `game:${key}`],
      )
    }
    // Tutup periode lama, buka periode baru.
    await client.query(`UPDATE public.leaderboard_periods SET status = 'arsip', selesai = NOW() WHERE id = $1`, [periodId])
    const created = await client.query<{ id: string }>(
      `INSERT INTO public.leaderboard_periods (status, dibuat_oleh) VALUES ('aktif', $1) RETURNING id`,
      [opts?.actorId ?? 'otomatis'],
    )
    const newPeriodId = created.rows[0]?.id
    if (!newPeriodId) throw new Error('Periode baru gagal dibuat.')
    if (settings.reset_poin_total) {
      await client.query(`UPDATE public.adiwiyata_user_roles SET total_poin = 0, updated_at = NOW()`)
    }
    if (settings.reset_lencana) {
      await client.query(`DELETE FROM public.user_badges`)
    }
    const next = nextResetDate({
      mode: settings.mode,
      hari: settings.hari,
      tanggal: settings.tanggal,
      jam: settings.jam,
      tanggal_mulai_semester: settings.tanggal_mulai_semester,
      tanggal_akhir_semester: settings.tanggal_akhir_semester,
    })
    await client.query(
      `UPDATE public.leaderboard_settings
          SET period_id = $1, terakhir_dijalankan = NOW(), reset_berikutnya = $2::timestamptz, updated_at = NOW()
        WHERE id = true`,
      [newPeriodId, next ? next.toISOString() : null],
    )
    await client.query('COMMIT')
    return true
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined)
    console.error('[leaderboard-reset]', error)
    return false
  } finally {
    client.release()
  }
}

// Dipakai cron & halaman admin; re-export agar mudah ditemukan.
export type { PortalUser }
