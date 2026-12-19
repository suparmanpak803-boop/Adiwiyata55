// Backup harian database Adiwiyata55 — TERENKRIPSI, allowlist tabel.
//
// Dipanggil oleh pekerjaan terjadwal dari luar (bukan oleh Vercel Cron):
//   GET /api/cron/backup  dengan header  Authorization: Bearer <BACKUP_SECRET>
// Tanpa token yang benar -> 401, tanpa isi data. Selama BACKUP_SECRET
// belum terisi CRON_SECRET lama masih diterima (masa rotasi); begitu
// BACKUP_SECRET terisi, kunci lama dicabut untuk unduhan
// (lib/cron-auth.ts).
//
// Audit 20 Des 2026 temuan 5 — tiga pagar:
// 1. ENKRIPSI WAJIB. Isi cadangan (JSON gzip yang sama seperti dulu)
//    dienkripsi AES-256-GCM dengan kunci env BACKUP_ENCRYPTION_KEY
//    (64 karakter hex = 32 byte; base64 32 byte juga diterima).
//    Bila kunci belum diisi/rusak, endpoint menjawab 503 dan TIDAK
//    mengeluarkan cadangan teks polos. Format berkas:
//      "ADIWIYATA55-BACKUP-ENC/1\n" || iv(12) || authTag(16) ||
//      ciphertext( gzip( JSON format adiwiyata55-backup-json/1 ) )
//    Nama berkas: adiwiyata55-backup-YYYY-MM-DD.json.gz.enc.
//    Dekripsi: pisahkan magic, iv, tag; AES-256-GCM dengan kunci
//    yang sama; hasil dekripsi adalah .json.gz lama persis.
//    Kunci harus disimpan admin di pengelola kata sandi DAN Vercel —
//    tanpa kunci, berkas .enc tidak bisa dipulihkan.
// 2. ALLOWLIST TABEL. Hanya tabel di TABEL_CADANGAN yang diekspor.
//    Tabel baru TIDAK ikut otomatis; namanya dicatat di `notes`
//    supaya admin sadar dan menambahkannya ke allowlist dengan
//    sadar. Tabel kredensial/sesi (neon_auth.session/verification/
//    account, public.game_sessions, public.rate_limits) tidak
//    pernah masuk.
// 3. KOLOM SENSITIF dibuang di semua tabel: nama kolom yang memuat
//    password/secret/token/hash/salt tidak diekspor (mis. token
//    Apps Script terenkripsi di adiwiyata_settings). neon_auth.user
//    hanya kolom aman hasil saringan yang sama; bila daftar kolom
//    tidak bisa dibaca, tabel itu dilewati — tidak ada jalan '*'.
//
// Kolom bytea (gambar slider) ikut sebagai base64 kecuali bila satu
// nilainya di atas 5 MB — yang itu dilewati dan dicatat di `notes`.
// Tanggal dinormalisasi ke string ISO. Skema tabel TIDAK ikut di
// sini — skema lengkap ada di repo (db/semua-migrasi.sql). Jadi
// cadangan = berkas ini + kunci enkripsi + repo = pulih penuh.
import { createCipheriv, randomBytes } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { NextResponse } from 'next/server'
import { tokenUnduhanValid } from '@/lib/cron-auth'
import { pool } from '@/lib/db'
import { allowRequest, getClientIp } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const MAX_BYTEA_BYTES = 5 * 1024 * 1024
const MAGIC_ENKRIPSI = Buffer.from('ADIWIYATA55-BACKUP-ENC/1\n', 'utf8')

// Allowlist tabel cadangan (skema.tabel). Tambahkan tabel baru ke
// sini DENGAN SADAR setelah memeriksa isinya tidak memuat
// kredensial/sesi; tabel di luar daftar tidak diekspor dan namanya
// muncul di notes cadangan.
const TABEL_CADANGAN = new Set([
  'neon_auth.user',
  'public.adiwiyata_classes',
  'public.adiwiyata_deposits',
  'public.adiwiyata_documents',
  'public.adiwiyata_education_videos',
  'public.adiwiyata_settings',
  'public.adiwiyata_user_roles',
  'public.adiwiyata_video_display_settings',
  'public.app_settings',
  'public.arsip_tahun_ajaran',
  'public.badges',
  'public.game_saves',
  'public.game_scores',
  'public.game_settings',
  'public.hari_libur',
  'public.item_sampah',
  'public.kader_bukti_unggahan',
  'public.kebun_siram',
  'public.kuis_soal',
  'public.laporan',
  'public.laporan_foto',
  'public.laporan_foto_unggahan',
  'public.laporan_komentar',
  'public.laporan_riwayat_status',
  'public.leaderboard_archive',
  'public.leaderboard_periods',
  'public.leaderboard_sampah_settings',
  'public.leaderboard_settings',
  'public.log_aktivitas',
  'public.misi_mingguan',
  'public.notifikasi',
  'public.slider_images',
  'public.slider_settings',
  'public.slider_slides',
  'public.struktur_petugas',
  'public.user_badges',
  'public.video_edukasi',
])

const KOLOM_SENSITIF = /password|secret|token|hash|salt/i

/** Kunci enkripsi cadangan dari env; null bila belum diisi/rusak. */
function kunciEnkripsi(): Buffer | null {
  const mentah = process.env.BACKUP_ENCRYPTION_KEY?.trim()
  if (!mentah) return null
  if (/^[0-9a-fA-F]{64}$/.test(mentah)) return Buffer.from(mentah, 'hex')
  try {
    const dariBase64 = Buffer.from(mentah, 'base64')
    if (dariBase64.byteLength === 32) return dariBase64
  } catch {
    // jatuh ke null di bawah
  }
  return null
}

function enkripsiCadangan(gz: Buffer, kunci: Buffer): Buffer {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', kunci, iv)
  const ciphertext = Buffer.concat([cipher.update(gz), cipher.final()])
  const tag = cipher.getAuthTag()
  return Buffer.concat([MAGIC_ENKRIPSI, iv, tag, ciphertext])
}

// Kolom aman satu tabel: semua kolom kecuali yang berbau kredensial.
// Mengembalikan null bila daftar kolom tidak bisa dibaca atau tidak
// ada kolom aman — pemanggil melewati tabel itu (fail-closed).
async function kolomAman(
  skema: string,
  tabel: string,
): Promise<{ daftar: string; dibuang: string[] } | null> {
  try {
    const cols = await pool.query<{ column_name: string }>(
      `SELECT column_name FROM information_schema.columns
       WHERE table_schema = $1 AND table_name = $2 ORDER BY ordinal_position`,
      [skema, tabel],
    )
    const semua = cols.rows.map((row) => row.column_name)
    const aman = semua.filter((name) => !KOLOM_SENSITIF.test(name))
    if (!aman.length) return null
    return {
      daftar: aman.map((name) => `"${name.replace(/"/g, '""')}"`).join(', '),
      dibuang: semua.filter((name) => KOLOM_SENSITIF.test(name)),
    }
  } catch {
    return null
  }
}

export async function GET(request: Request) {
  if (!tokenUnduhanValid(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Tidak diizinkan.' }, { status: 401 })
  }
  if (!(await allowRequest(`cron-backup:${getClientIp(request)}`, 5, 3600))) {
    return NextResponse.json({ error: 'Terlalu banyak permintaan backup.' }, { status: 429 })
  }
  // Enkripsi wajib: tanpa kunci yang sah tidak ada cadangan sama
  // sekali (fail-closed), bukan cadangan teks polos.
  const kunci = kunciEnkripsi()
  if (!kunci) {
    console.error('[api/cron/backup] BACKUP_ENCRYPTION_KEY belum diisi/rusak — cadangan ditolak (fail-closed).')
    return NextResponse.json(
      { error: 'Kunci enkripsi cadangan belum dikonfigurasi. Isi BACKUP_ENCRYPTION_KEY di environment.' },
      { status: 503 },
    )
  }

  try {
    const tables = await pool.query<{ table_schema: string; table_name: string }>(
      `SELECT table_schema, table_name FROM information_schema.tables
       WHERE table_schema IN ('public', 'neon_auth') AND table_type = 'BASE TABLE'
       ORDER BY table_schema, table_name`,
    )

    const data: Record<string, unknown[]> = {}
    const notes: string[] = []
    let skippedBytea = 0

    for (const { table_schema, table_name } of tables.rows) {
      const key = `${table_schema}.${table_name}`
      if (!TABEL_CADANGAN.has(key)) {
        notes.push(`Tabel ${key} tidak masuk allowlist cadangan, dilewati.`)
        continue
      }
      const kolom = await kolomAman(table_schema, table_name)
      if (!kolom) {
        notes.push(`Tabel ${key} dilewati: daftar kolom aman tidak bisa dibaca.`)
        continue
      }
      if (kolom.dibuang.length) {
        notes.push(`Kolom sensitif ${key} tidak diekspor: ${kolom.dibuang.join(', ')}.`)
      }
      try {
        const qualified = `"${table_schema.replace(/"/g, '""')}"."${table_name.replace(/"/g, '""')}"`
        const result = await pool.query(`SELECT ${kolom.daftar} FROM ${qualified}`)
        data[key] = result.rows.map((row: Record<string, unknown>) => {
          const out: Record<string, unknown> = {}
          for (const [kolomNama, value] of Object.entries(row)) {
            if (Buffer.isBuffer(value)) {
              if (value.byteLength > MAX_BYTEA_BYTES) {
                skippedBytea += 1
                out[kolomNama] = null
              } else {
                out[kolomNama] = { __bytea_base64: value.toString('base64') }
              }
            } else if (value instanceof Date) {
              out[kolomNama] = value.toISOString()
            } else {
              out[kolomNama] = value
            }
          }
          return out
        })
      } catch (error) {
        notes.push(`Tabel ${key} gagal dibaca, dilewati.`)
        console.error('[api/cron/backup] tabel dilewati:', key, error)
      }
    }
    // Tabel allowlist yang tidak ditemukan di DB juga dicatat, supaya
    // cadangan yang kehilangan tabel wajib tidak terlihat sehat.
    const ditemukan = new Set(tables.rows.map((r) => `${r.table_schema}.${r.table_name}`))
    for (const key of TABEL_CADANGAN) {
      if (!ditemukan.has(key)) notes.push(`Tabel allowlist ${key} tidak ditemukan di database.`)
    }
    if (skippedBytea > 0) {
      notes.push(`${skippedBytea} nilai bytea di atas 5 MB dilewati (tidak masuk cadangan).`)
    }

    const payload = JSON.stringify({
      app: 'adiwiyata55',
      format: 'adiwiyata55-backup-json/1',
      exported_at: new Date().toISOString(),
      tables: data,
      notes,
    })
    const gz = gzipSync(payload)
    const terenkripsi = enkripsiCadangan(gz, kunci)
    // Pencatatan cadangan (best-effort): satu baris ke public.backup_log
    // agar /admin/diagnostik bisa menampilkan kapan cadangan terakhir
    // dibuat. Kegagalan INSERT (mis. tabel belum dibuat) TIDAK BOLEH
    // menggagalkan respons cadangan — hanya dicatat di log server.
    try {
      await pool.query(
        `INSERT INTO public.backup_log (ukuran_byte, jumlah_tabel, status, catatan) VALUES ($1, $2, 'berhasil', $3)`,
        [terenkripsi.byteLength, Object.keys(data).length, notes.join(' ')],
      )
    } catch (error) {
      console.error('[api/cron/backup] backup_log gagal dicatat:', error)
    }
    const stamp = new Date().toISOString().slice(0, 10)
    return new Response(new Uint8Array(terenkripsi), {
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="adiwiyata55-backup-${stamp}.json.gz.enc"`,
        'Content-Length': String(terenkripsi.byteLength),
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    console.error('[api/cron/backup]', error)
    return NextResponse.json({ error: 'Backup gagal.' }, { status: 500 })
  }
}
