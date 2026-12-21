// Simpanan game "Apa itu Adiwiyata" ikut akun (Fase 1).
// Pola route ini meniru PERSIS route /api/game/score yang sudah ada:
// auth getPortalUser (401 bila belum login), cek origin, rate limit
// allowRequest fail-closed, body maks 60.000 byte via readJsonBody,
// UPSERT dalam satu transaksi + kunci advisory per pengguna, jawab no-store.
// Game BELUM memanggil route ini (Fase 2/3) — route ini hanya server.
// Tabel game_saves dibuat admin lewat tombol "Perbaiki tabel yang hilang"
// di /admin/diagnostik; sebelum itu route menjawab 503 yang jujur.
import { NextResponse } from 'next/server'
import { getPortalUser } from '@/lib/auth/access'
import { pool } from '@/lib/db'
import { allowRequest } from '@/lib/rate-limit'
import { readJsonBody } from '@/lib/request-body'
import {
  cekSimpananServer,
  isGameSaveValid,
  normalisasiPenanda,
  SAVE_VERSION,
  SIMPANAN_TIDAK_VALID,
} from '@/lib/game-save-validation'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const NO_STORE = { 'Cache-Control': 'no-store' } as const
/** Kunci baris saklar darurat di game_settings. */
const SAKLAR_GAME_KEY = 'simpan_server'

type PortalUser = NonNullable<Awaited<ReturnType<typeof getPortalUser>>>

function isUndefinedTable(cause: unknown): boolean {
  return (cause as { code?: string } | null)?.code === '42P01'
}

function tabelBelumAda(): NextResponse {
  return NextResponse.json(
    { error: 'Sinkronisasi simpanan belum aktif. Minta admin mengetuk "Perbaiki tabel yang hilang" di Diagnostik.' },
    { status: 503, headers: NO_STORE },
  )
}

/**
 * Kolom penanda_harian (P1 audit 18 Des 2026) dibuat sendiri oleh
 * route ini (self-healing, tanpa migrasi manual pengguna): ALTER
 * ... ADD COLUMN IF NOT EXISTS sekali per proses. Bila tabelnya
 * belum ada, kegagalan diabaikan di sini dan jalur di bawah menjawab
 * 503 tabelBelumAda seperti sebelumnya. Bila ALTER gagal karena izin,
 * simpanan tetap dilayani tanpa penanda (batas lama dari waktu
 * simpanan terakhir) dan kegagalannya dicatat ke log server.
 */
let kolomPenandaSiap: Promise<boolean> | null = null
function pastikanKolomPenanda(): Promise<boolean> {
  if (!kolomPenandaSiap) {
    kolomPenandaSiap = pool
      .query(`ALTER TABLE public.game_saves ADD COLUMN IF NOT EXISTS penanda_harian jsonb`)
      .then(() => true)
      .catch((cause: unknown) => {
        kolomPenandaSiap = null
        if (!isUndefinedTable(cause)) {
          console.error('[api/game/save kolom penanda]', cause)
        }
        return false
      })
  }
  return kolomPenandaSiap
}

/**
 * Saklar darurat: baris game_settings 'simpan_server'. Bila baris belum
 * ada (migrasi lama), sinkronisasi dianggap aktif; bila aktif = false,
 * sinkronisasi mati dan game tidak bisa menyimpan sama sekali — tidak ada
 * lagi mode lokal sebagai pengganti. Mengembalikan 'belum_siap' bila
 * database tidak bisa dihubungi.
 */
async function statusSaklar(): Promise<'aktif' | 'mati' | 'belum_siap'> {
  try {
    const result = await pool.query<{ aktif: boolean }>(
      `SELECT aktif FROM public.game_settings WHERE game_key = $1`,
      [SAKLAR_GAME_KEY],
    )
    const row = result.rows[0]
    if (!row) return 'aktif'
    return row.aktif ? 'aktif' : 'mati'
  } catch {
    return 'belum_siap'
  }
}

async function mintaPengguna(): Promise<{ user: PortalUser } | { error: NextResponse }> {
  try {
    const user = await getPortalUser()
    if (!user) {
      return { error: NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401, headers: NO_STORE }) }
    }
    return { user }
  } catch (cause) {
    console.error('[api/game/save auth]', cause)
    return { error: NextResponse.json({ error: 'Layanan autentikasi belum dapat dihubungi.' }, { status: 503, headers: NO_STORE }) }
  }
}

function saklarTidakAktif(saklar: 'aktif' | 'mati' | 'belum_siap'): NextResponse | null {
  if (saklar === 'mati') {
    return NextResponse.json({ error: 'Sinkronisasi simpanan sedang dimatikan oleh admin. Game butuh internet dan simpanan akun — progres tidak bisa disimpan selama saklar mati.' }, { status: 503, headers: NO_STORE })
  }
  if (saklar === 'belum_siap') {
    return NextResponse.json({ error: 'Sinkronisasi simpanan belum dapat dihubungi. Coba lagi sebentar.' }, { status: 503, headers: NO_STORE })
  }
  return null
}

function tanggalISO(value: unknown): string | null {
  if (value instanceof Date) return value.toISOString()
  if (typeof value === 'string') {
    const d = new Date(value)
    return Number.isNaN(d.getTime()) ? null : d.toISOString()
  }
  return null
}

/**
 * Penjaga "yang terbaru menang" — cerminan `bandingkanSimpanan` di
 * lib/apa-itu-adiwiyata/sync.ts (toleransi 5000 ms): selisih
 * disimpan_pada − updatedAt > 5000 ms berarti simpanan server JELAS
 * lebih baru; dalam ±5000 ms berarti sama; tanggal yang tidak bisa
 * diparse berarti server yang menang (bila ragu, jangan timpa progres
 * server). Kasus updatedAt tidak bisa diparse sebenarnya sudah ditolak
 * 400 oleh `isGameSaveValid` sebelum sampai ke sini, jadi cabang itu
 * hanya jaring pengaman.
 */
function simpananServerLebihBaru(updatedAtLokal: string, disimpanPadaServer: Date | string): boolean {
  const tServer = new Date(disimpanPadaServer).getTime()
  const tLokal = Date.parse(updatedAtLokal)
  if (Number.isNaN(tServer) || Number.isNaN(tLokal)) return true
  return tServer - tLokal > 5_000
}

export async function GET() {
  const auth = await mintaPengguna()
  if ('error' in auth) return auth.error
  const user = auth.user

  // P4: GET simpanan juga dibatasi laju (60/menit per pengguna,
  // cukup untuk pemuatan awal + penjaga bentrok sebelum tiap POST
  // yang sendiri dibatasi 10/menit). Fail-open: gangguan tabel
  // pembatas tidak boleh mengunci pemain dari simpanannya.
  if (!(await allowRequest(`ambil-simpan:${user.id}`, 60, 60))) {
    return NextResponse.json(
      { error: 'Terlalu banyak permintaan simpanan. Coba lagi sebentar.' },
      { status: 429, headers: NO_STORE },
    )
  }

  const saklar = await statusSaklar()
  const saklarError = saklarTidakAktif(saklar)
  if (saklarError) return saklarError

  try {
    const result = await pool.query<{ save: unknown; save_version: number; disimpan_pada: Date | string }>(
      `SELECT "save", save_version, disimpan_pada FROM public.game_saves WHERE user_id = $1`,
      [user.id],
    )
    const row = result.rows[0]
    // Belum pernah menyimpan = bukan error: game memulai permainan baru
    // (setelah migrasi lokal satu kali, bila ada).
    if (!row) return NextResponse.json({ ada: false }, { headers: NO_STORE })
    return NextResponse.json(
      {
        ada: true,
        save: row.save,
        saveVersion: row.save_version,
        disimpanPada: tanggalISO(row.disimpan_pada),
      },
      { headers: NO_STORE },
    )
  } catch (cause) {
    if (isUndefinedTable(cause)) return tabelBelumAda()
    console.error('[api/game/save GET]', cause)
    return NextResponse.json({ error: 'Simpanan belum dapat diambil. Coba lagi sebentar.' }, { status: 500, headers: NO_STORE })
  }
}

export async function POST(request: Request) {
  // Auth DULU (sebelum cek origin) supaya pemeriksaan tanpa login
  // dijawab 401, bukan 403 — sama seperti route yang butuh login lainnya.
  const auth = await mintaPengguna()
  if ('error' in auth) return auth.error
  const user = auth.user

  // Cek origin (CSRF) — sesudah auth, sebelum pekerjaan lain.
  const origin = request.headers.get('origin')
  if (origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 403, headers: NO_STORE })
  }

  try {
    if (!(await allowRequest(`simpan:${user.id}`, 30, 60, { failClosed: true }))) {
      return NextResponse.json({ error: 'Terlalu banyak pengiriman simpanan. Coba lagi sebentar.' }, { status: 429, headers: NO_STORE })
    }
  } catch (cause) {
    console.error('[api/game/save rate-limit]', cause)
    return NextResponse.json({ error: 'Layanan pembatas belum dapat dihubungi.' }, { status: 503, headers: NO_STORE })
  }

  const saklar = await statusSaklar()
  const saklarError = saklarTidakAktif(saklar)
  if (saklarError) return saklarError

  const parsed = await readJsonBody<{ save?: unknown; basisDisimpanPada?: unknown }>(request, 60_000)
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.reason === 'too_large' ? 'Data terlalu besar.' : 'Data simpanan tidak valid.' },
      { status: parsed.reason === 'too_large' ? 413 : 400, headers: NO_STORE },
    )
  }
  const save = parsed.data?.save
  // Simpanan rusak ditolak 400 TANPA menimpa simpanan server yang masih bagus.
  if (!isGameSaveValid(save)) {
    return NextResponse.json({ error: SIMPANAN_TIDAK_VALID }, { status: 400, headers: NO_STORE })
  }

  const penandaSiap = await pastikanKolomPenanda()

  const client = await pool.connect().catch((cause) => {
    console.error('[api/game/save database]', cause)
    return null
  })
  if (!client) {
    return NextResponse.json({ error: 'Database belum dapat dihubungi. Coba lagi sebentar.' }, { status: 503, headers: NO_STORE })
  }
  try {
    await client.query('BEGIN')
    // Kunci advisory per pengguna (pola yang sama dengan route skor):
    // dua kiriman bersamaan dari dua tab/HP tidak lolos bersama.
    await client.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`simpan:${user.id}`])
    // Celah Fase 1 (ditutup di sini): POST lama selalu UPSERT menimpa
    // tanpa perbandingan waktu, jadi kiriman yang lebih tua dari simpanan
    // server bisa menimpa progres yang lebih baru. Sekarang, bila server
    // sudah punya simpanan yang JELAS lebih baru (> 5 detik, meniru
    // `bandingkanSimpanan` di sync.ts), kiriman ditolak 409 dan transaksi
    // di-ROLLBACK — baris server tidak berubah sama sekali.
    // Klien menangani 409 ini eksplisit di sync.ts (badan jawaban
    // `{ error: 'server-lebih-baru' }`): pengiriman state basi
    // dihentikan sampai game dibuka ulang.
    const lama = await client.query<{
      save: unknown
      disimpan_pada: Date | string
      penanda_harian?: unknown
    }>(
      penandaSiap
        ? `SELECT "save", disimpan_pada, penanda_harian FROM public.game_saves WHERE user_id = $1`
        : `SELECT "save", disimpan_pada FROM public.game_saves WHERE user_id = $1`,
      [user.id],
    )
    const barisLama = lama.rows[0]
    const disimpanPadaLama = barisLama?.disimpan_pada
    // Basis optimistis: klien menyebut disimpan_pada terakhir yang
    // dikonfirmasi sesi ini. Bila baris server masih persis basis
    // itu, tidak ada penulis lain — kiriman diterima tanpa
    // membandingkan jam HP, menutup balapan simpanan sebelumnya
    // yang mendarat sesudah dispatch penyelesaian. Basis berbeda
    // berarti ada penulis lain: aturan jam lama yang menentukan.
    const basisKlien =
      typeof parsed.data?.basisDisimpanPada === 'string' ? parsed.data.basisDisimpanPada : null
    const basisCocok =
      basisKlien !== null &&
      disimpanPadaLama !== undefined &&
      tanggalISO(disimpanPadaLama) === tanggalISO(basisKlien)
    if (
      disimpanPadaLama !== undefined &&
      ((basisKlien !== null && !basisCocok) ||
        (!basisCocok && simpananServerLebihBaru(save.updatedAt, disimpanPadaLama)))
    ) {
      await client.query('ROLLBACK')
      return NextResponse.json(
        { error: 'server-lebih-baru', disimpanPada: tanggalISO(disimpanPadaLama) },
        { status: 409, headers: NO_STORE },
      )
    }
    // K-3 (audit 7 Des 2026) + P1/P2 (audit 18 Des 2026) + temuan 1
    // (audit 20 Des 2026): server tidak percaya saldo maupun progres
    // dari klien. Milestone baru dibatasi ember kredit waktu server
    // di penanda, kenaikan Koin Hijau di luar plafon sekali-jalan
    // dibatasi sisa jatah harian WIB (500/hari, bukan 500 baru tiap
    // kiriman), kenaikan uang/Koin Daun dibatasi jendela yang sama
    // termasuk simpanan pertama, skor arkade/tahap/Skor Adiwiyata
    // dijepit ke maksimum sahnya, item eksklusif baru dan item
    // berbayar di luar anggaran dibuang, penghitung arkade dijepit
    // naik pada tanggal yang sama (cekSimpananServer di
    // lib/game-save-validation.ts). Kelebihan dijepit/dibatalkan
    // sebagian dan sisanya tetap disimpan — menolak seluruh
    // simpanan membuat penyelesaian misi yang sah hilang dan
    // mengulang. Penjepitan dicatat ke log_aktivitas lewat pool
    // terpisah dan simpanan hasil jepitan dikembalikan ke klien
    // untuk diadopsi. Saldo yang berkurang (belanja) selalu lolos.
    const hasilCek = cekSimpananServer(
      save,
      barisLama?.save ?? null,
      disimpanPadaLama,
      penandaSiap ? normalisasiPenanda(barisLama?.penanda_harian) : null,
    )
    if (hasilCek.dijepit) {
      await pool
        .query(
          `INSERT INTO public.log_aktivitas (actor_id, aksi, detail) VALUES ($1, 'koin_mencurigakan', $2::jsonb)`,
          [
            user.id,
            JSON.stringify({
              alasan: hasilCek.alasan,
              koinLama: hasilCek.cekKoin.koinLama,
              koinBaru: hasilCek.cekKoin.koinBaru,
              kenaikan: hasilCek.cekKoin.kenaikan,
              batas: hasilCek.cekKoin.batas,
              hari: hasilCek.cekKoin.hari,
              kenaikanUang: hasilCek.kenaikanUang,
              batasUang: hasilCek.batasUang,
              kenaikanDaun: hasilCek.kenaikanDaun,
              batasDaun: hasilCek.batasDaun,
              bobotProgresDibatalkan: hasilCek.bobotProgresDibatalkan,
            }),
          ],
        )
        .catch(() => undefined)
    }
    const result = penandaSiap
      ? await client.query<{ disimpan_pada: Date | string }>(
          `INSERT INTO public.game_saves (user_id, "save", save_version, disimpan_pada, diperbarui_pada, penanda_harian)
           VALUES ($1, $2::jsonb, $3, now(), now(), $4::jsonb)
           ON CONFLICT (user_id) DO UPDATE SET
             "save" = EXCLUDED."save",
             save_version = EXCLUDED.save_version,
             disimpan_pada = now(),
             diperbarui_pada = now(),
             penanda_harian = EXCLUDED.penanda_harian
           RETURNING disimpan_pada`,
          [user.id, JSON.stringify(hasilCek.save), SAVE_VERSION, JSON.stringify(hasilCek.penandaBaru)],
        )
      : await client.query<{ disimpan_pada: Date | string }>(
          `INSERT INTO public.game_saves (user_id, "save", save_version, disimpan_pada, diperbarui_pada)
           VALUES ($1, $2::jsonb, $3, now(), now())
           ON CONFLICT (user_id) DO UPDATE SET
             "save" = EXCLUDED."save",
             save_version = EXCLUDED.save_version,
             disimpan_pada = now(),
             diperbarui_pada = now()
           RETURNING disimpan_pada`,
          [user.id, JSON.stringify(hasilCek.save), SAVE_VERSION],
        )
    await client.query('COMMIT')
    // disimpan_pada adalah jam SERVER — dipakai aturan bentrok
    // "yang terbaru menang" (keputusan Fase 0 (c)).
    return NextResponse.json(
      {
        ok: true,
        disimpanPada: tanggalISO(result.rows[0]?.disimpan_pada),
        ...(hasilCek.dijepit ? { dijepit: true, save: hasilCek.save } : {}),
      },
      { headers: NO_STORE },
    )
  } catch (cause) {
    await client.query('ROLLBACK').catch(() => undefined)
    if (isUndefinedTable(cause)) return tabelBelumAda()
    console.error('[api/game/save POST]', cause)
    return NextResponse.json({ error: 'Simpanan belum dapat disimpan.' }, { status: 500, headers: NO_STORE })
  } finally {
    client.release()
  }
}
