// Asisten tanya-jawab Magi (versi AI, 3 Des 2026).
// Pola route ini meniru route /api/game/save yang sudah ada:
// auth getPortalUser (401 bila belum login), cek origin, rate limit
// allowRequest fail-closed, body via readJsonBody, jawab no-store.
// TIDAK ada riwayat percakapan — tiap pertanyaan berdiri sendiri.
// Kunci QzRouter dari env OPENROUTER_API_KEY (dimasukkan user sendiri di
// Vercel — nama env lama dipertahankan supaya user tidak perlu mengisi
// ulang; nilainya kunci QzRouter, bukan OpenRouter), fallback
// QZROUTER_API_KEY lalu MAGI_API_KEY. Bila belum disetel route menjawab
// 503 yang jujur tanpa membocorkan detail apa pun tentang kunci/env.
// Uji end-to-end butuh kunci itu di Vercel — tanpa kunci, route ini
// hanya bisa diuji sampai 503.
import { NextResponse } from 'next/server'
import { getPortalUser } from '@/lib/auth/access'
import { pool } from '@/lib/db'
import { allowRequest } from '@/lib/rate-limit'
import { readJsonBody } from '@/lib/request-body'
import { MAGI_MODEL_DEFAULT, tanyaMagi, validasiPertanyaan } from '@/lib/magi-tanya'
import { jawabanCacheMagi } from '@/lib/magi-cache'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const NO_STORE = { 'Cache-Control': 'no-store' } as const
/** Batas tanya: 20/hari + 10/menit per pengguna (fail-closed). */
const BATAS_HARIAN = 20
const BATAS_MENIT = 10

type PortalUser = NonNullable<Awaited<ReturnType<typeof getPortalUser>>>

async function mintaPengguna(): Promise<{ user: PortalUser } | { error: NextResponse }> {
  try {
    const user = await getPortalUser()
    if (!user) {
      return { error: NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401, headers: NO_STORE }) }
    }
    return { user }
  } catch (cause) {
    console.error('[api/magi-tanya auth]', cause)
    return { error: NextResponse.json({ error: 'Layanan autentikasi belum dapat dihubungi.' }, { status: 503, headers: NO_STORE }) }
  }
}

/**
 * allowRequest fail-closed mengembalikan false untuk dua hal yang berbeda:
 * limit tercapai DAN database tidak bisa dihubungi. Bedakan keduanya dengan
 * satu kueri ringan supaya pesan galatnya jujur (429 hanya bila limit
 * benar-benar tercapai; 503 bila layanan pembatasnya yang mati).
 */
async function cekBatas(userId: string): Promise<NextResponse | null> {
  let harian: boolean
  let menit: boolean
  try {
    harian = await allowRequest(`magi-tanya:hari:${userId}`, BATAS_HARIAN, 86_400, { failClosed: true })
    menit = await allowRequest(`magi-tanya:menit:${userId}`, BATAS_MENIT, 60, { failClosed: true })
  } catch (cause) {
    console.error('[api/magi-tanya rate-limit]', cause)
    return NextResponse.json({ error: 'Layanan pembatas belum dapat dihubungi.' }, { status: 503, headers: NO_STORE })
  }
  if (harian && menit) return null
  // Salah satu false: limit tercapai, atau DB pembatas sedang mati.
  const dbHidup = await pool.query('SELECT 1').then(() => true).catch(() => false)
  if (!dbHidup) {
    return NextResponse.json({ error: 'Layanan pembatas belum dapat dihubungi.' }, { status: 503, headers: NO_STORE })
  }
  if (!harian) {
    return NextResponse.json({ error: 'Batas harianmu sudah habis (20 pertanyaan per hari). Coba lagi besok, ya.' }, { status: 429, headers: NO_STORE })
  }
  return NextResponse.json({ error: 'Kamu bertanya terlalu cepat. Tunggu sebentar, lalu coba lagi.' }, { status: 429, headers: NO_STORE })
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

  const parsed = await readJsonBody<{ pertanyaan?: unknown }>(request, 4_000)
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.reason === 'too_large' ? 'Pertanyaanmu terlalu panjang.' : 'Pertanyaan tidak valid.' },
      { status: parsed.reason === 'too_large' ? 413 : 400, headers: NO_STORE },
    )
  }
  const validasi = validasiPertanyaan(parsed.data?.pertanyaan)
  if (!validasi.ok) {
    return NextResponse.json({ error: validasi.error }, { status: 400, headers: NO_STORE })
  }
  const pertanyaan = validasi.pertanyaan

  // Cache pertanyaan umum (Galeri Edukasi Hemat): pertanyaan
  // lingkungan umum yang cocok dijawab terkurasi tanpa memanggil
  // relay — hemat kuota/token, tidak ada teks siswa dikirim keluar,
  // dan tidak memakan batas harian. Cache statis, tidak menyimpan
  // pertanyaan siapa pun.
  const jawabanCache = jawabanCacheMagi(pertanyaan)
  if (jawabanCache) {
    return NextResponse.json({ jawaban: jawabanCache, sumber: 'cache' }, { headers: NO_STORE })
  }

  // Kunci belum disetel: jawab 503 yang jujur SEBELUM memakan kuota
  // rate limit — tanpa membocorkan detail apa pun tentang kunci/env.
  const apiKey = process.env.OPENROUTER_API_KEY || process.env.QZROUTER_API_KEY || process.env.MAGI_API_KEY
  // Cadangan 100milionseek (16 Des 2026, pilihan user menggantikan
  // Inferway): hanya dipakai bila QzRouter gagal, misalnya token/kuotanya
  // habis. Kunci dari env HMS_API_KEY yang diisi user sendiri di Vercel;
  // tanpa env itu perilaku route persis seperti sebelumnya.
  const kunciCadangan = process.env.HMS_API_KEY
  if (!apiKey && !kunciCadangan) {
    return NextResponse.json(
      { error: 'Asisten Magi belum dikonfigurasi. Minta admin menambahkan kunci API di pengaturan deployment.' },
      { status: 503, headers: NO_STORE },
    )
  }

  const batas = await cekBatas(user.id)
  if (batas) return batas

  const model = process.env.MAGI_MODEL || MAGI_MODEL_DEFAULT
  let penyedia = 'qzrouter'
  let hasil = apiKey
    ? await tanyaMagi(pertanyaan, { apiKey, model })
    : null
  if ((!hasil || !hasil.ok) && kunciCadangan) {
    if (hasil && !hasil.ok) {
      console.error('[api/magi-tanya qzrouter gagal, coba cadangan]', { status: hasil.status, model })
    }
    penyedia = '100milionseek'
    hasil = await tanyaMagi(pertanyaan, {
      apiKey: kunciCadangan,
      model: process.env.MAGI_MODEL_CADANGAN || 'deepseek-v4.1-flash-free',
      baseUrl: 'https://100milionseek.top/v1',
      maxTokens: 1024,
    })
  }
  if (!hasil || !hasil.ok) {
    // Catat status mentah di log server saja; klien hanya menerima pesan umum.
    console.error('[api/magi-tanya gagal]', { penyedia, status: hasil?.status, model, pertanyaan_len: pertanyaan.length })
    return NextResponse.json(
      { error: hasil?.error ?? 'Asisten Magi belum bisa dipakai. Minta admin memeriksa pengaturannya.' },
      { status: hasil?.status ?? 503, headers: NO_STORE },
    )
  }

  // Pemakaian token dicatat terstruktur; isi pertanyaan TIDAK dicatat,
  // hanya panjangnya.
  console.log('[api/magi-tanya]', {
    user: user.id,
    penyedia,
    model,
    pertanyaan_len: pertanyaan.length,
    prompt_tokens: hasil.pemakaian.prompt,
    completion_tokens: hasil.pemakaian.completion,
    total_tokens: hasil.pemakaian.total,
  })
  return NextResponse.json({ jawaban: hasil.jawaban, sumber: 'ai' }, { headers: NO_STORE })
}
