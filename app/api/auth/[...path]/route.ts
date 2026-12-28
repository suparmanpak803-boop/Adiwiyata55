import { createHash } from 'node:crypto'
import { NextResponse } from 'next/server'
import { getAuth } from '@/lib/auth/server'
import { nilaiKataSandiBaru } from '@/lib/password-policy'
import { allowRequest, getBucketCount, getClientIp, incrementBucket } from '@/lib/rate-limit'
import { verifyTurnstileToken } from '@/lib/turnstile'

type AuthRouteContext = { params: Promise<{ path: string[] }> }

// M-04: batas laju untuk endpoint auth (brute-force login / spam OTP).
// Satu bucket per IP untuk SEMUA endpoint membuat satu pengguna di
// balik NAT sekolah bisa mengunci semua pengguna lain dari semua
// endpoint auth. Karena itu bucket dipisah: endpoint baca sesi
// memakai bucket terpisah 300/menit, supaya lonjakan masuk
// bersamaan (mis. satu kelas login bareng) tidak mengunci pengguna
// yang sudah login. Semua endpoint lain — termasuk endpoint
// kredensial (sign-in, sign-up, lupa/reset kata sandi, verifikasi
// email) dan yang tidak dikenal — tetap memakai bucket ketat 60/menit
// per IP, jadi perlindungan brute-force tidak dilonggarkan.
// K-8: kedua bucket fail-closed — bila DB/tabel rate_limits tidak bisa
// diakses, auth menjawab 429, bukan membiarkan tebakan jalan tanpa
// batas. Sebelum deploy, pastikan tabel public.rate_limits ada di
// produksi (/admin/diagnostik → "Perbaiki tabel yang hilang").
const READ_AUTH_SEGMENTS = new Set([
  'get-session', 'list-sessions', 'revoke-session', 'revoke-sessions',
  'sign-out', 'refresh-token', 'callback',
])

// K-1 + audit 20 Des 2026 temuan 10: endpoint pertukaran kredensial,
// OTP email, dan pemulihan kata sandi wajib membawa token Turnstile.
// Klien mengirim token mentah lewat header `x-turnstile-token`
// (fetchOptions authClient); proxy memverifikasinya lewat helper yang
// sama dengan /api/auth/turnstile SEBELUM meneruskan ke Neon Auth.
// Token sekali pakai — karena itu klien TIDAK boleh memverifikasi dulu
// lewat /api/auth/turnstile (validasi kedua ke Cloudflare akan gagal
// "timeout-or-duplicate"). Callback OAuth (/callback) tidak digate:
// ia datang dari redirect Google dan tidak membawa token. Tautan
// verifikasi email GET juga tidak digate (datang dari email).
//
// FAIL-CLOSED: bila TURNSTILE_SECRET_KEY belum diisi, endpoint yang
// digate menjawab 503 — bukan lagi fail-open diam-diam. Konsekuensi
// yang disengaja: secret WAJIB terisi di Vercel sebelum deploy,
// kalau tidak masuk/daftar/OTP/pemulihan berhenti dengan pesan jujur
// (bukan berjalan tanpa proteksi).
const TURNSTILE_HEADER = 'x-turnstile-token'
const CREDENTIAL_PATHS = new Set([
  'sign-in/email', 'sign-up/email', 'sign-in/social', 'sign-in/email-otp',
])
// Segmen pertama endpoint OTP/pemulihan (POST): kirim OTP, verifikasi
// OTP, minta tautan reset, reset kata sandi. Varian nama lama
// better-auth (forget-password) ikut digate supaya tidak ada celah
// alias.
const OTP_RECOVERY_SEGMENTS = new Set([
  'email-otp',
  'request-password-reset',
  'reset-password',
  'forget-password',
  'forgot-password',
  'send-verification-email',
])

// K-2: batas percobaan GAGAL per akun pada sign-in/email — 10 gagal
// dalam 15 menit, lalu diblokir sementara sampai jendela berganti.
// Hanya kegagalan (401 dari Neon Auth) yang dihitung; login berhasil
// tidak menambah hitungan, jadi pengguna yang sering masuk tidak
// terkunci sendiri. Kunci memakai hash SHA-256 email (huruf kecil,
// tanpa spasi) — email mentah tidak pernah disimpan di tabel.
// Fail-closed: bila hitungan tidak bisa dibaca dari DB, jawab 503.
// Pesan galat sengaja sama generiknya dengan batas per IP, supaya
// tidak membocorkan apakah email itu terdaftar.
const EMAIL_BUCKET_LIMIT = 10
const EMAIL_BUCKET_WINDOW_SECONDS = 900

// Audit temuan 10: batas per email (hash) untuk OTP dan pemulihan,
// di atas batas per IP. Kirim OTP / minta tautan reset maks 5/jam
// per email (spam inbox + kuras kuota email); percobaan verifikasi
// OTP yang GAGAL maks 10/15 menit per email (tebakan kode 6 digit
// tidak lagi hanya dibatasi klien). Semua fail-closed.
const KIRIM_OTP_PER_EMAIL_LIMIT = 5
const KIRIM_OTP_PER_EMAIL_WINDOW_SECONDS = 3600
const CEK_OTP_GAGAL_LIMIT = 10
const CEK_OTP_GAGAL_WINDOW_SECONDS = 900

function jalurKredensial(path: string[]): boolean {
  return CREDENTIAL_PATHS.has(`${path[0] ?? ''}/${path[1] ?? ''}`)
}

function jalurOtpPemulihan(path: string[]): boolean {
  return OTP_RECOVERY_SEGMENTS.has(path[0] ?? '')
}

function jalurDigateTurnstile(path: string[]): boolean {
  return jalurKredensial(path) || jalurOtpPemulihan(path)
}

async function checkAuthRateLimit(request: Request, path: string[]): Promise<NextResponse | null> {
  const readOnly = READ_AUTH_SEGMENTS.has(path[0] ?? '')
  const key = readOnly ? `auth-baca:${getClientIp(request)}` : `auth:${getClientIp(request)}`
  const limit = readOnly ? 300 : 60
  if (!(await allowRequest(key, limit, 60, { failClosed: true }))) {
    return NextResponse.json({ error: 'Terlalu banyak percobaan masuk. Coba lagi sebentar.' }, { status: 429 })
  }
  return null
}

async function checkTurnstile(request: Request): Promise<NextResponse | null> {
  if (!process.env.TURNSTILE_SECRET_KEY?.trim()) {
    console.error('[auth] TURNSTILE_SECRET_KEY belum diisi — endpoint kredensial/OTP/pemulihan ditolak (fail-closed).')
    return NextResponse.json(
      { error: 'Verifikasi keamanan belum dikonfigurasi. Hubungi admin.', code: 'TURNSTILE_NOT_CONFIGURED' },
      { status: 503 },
    )
  }
  const token = request.headers.get(TURNSTILE_HEADER)?.trim() ?? ''
  if (!token) {
    return NextResponse.json(
      { error: 'Verifikasi keamanan gagal. Silakan coba lagi.', code: 'TURNSTILE_VERIFICATION_FAILED' },
      { status: 403 },
    )
  }
  const result = await verifyTurnstileToken(token, getClientIp(request))
  if (result.ok && !result.skipped) return null
  return NextResponse.json(
    { error: 'Verifikasi keamanan gagal. Silakan coba lagi.', code: 'TURNSTILE_VERIFICATION_FAILED' },
    { status: 403 },
  )
}

// Baca body JSON TANPA mengonsumsi request asli: clone dipakai untuk
// parse, request asli tetap utuh untuk handler Neon Auth.
// Mengembalikan null bila body bukan JSON objek.
async function readJsonBodyClone(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = (await request.clone().json()) as unknown
    if (!body || typeof body !== 'object' || Array.isArray(body)) return null
    return body as Record<string, unknown>
  } catch {
    return null
  }
}

function emailDariBody(body: Record<string, unknown> | null): string | null {
  if (!body || typeof body.email !== 'string') return null
  const email = body.email.trim().toLowerCase()
  return email || null
}

function emailBucketKey(email: string): string {
  return `auth:email:${createHash('sha256').update(email).digest('hex')}`
}

function emailHash(email: string): string {
  return createHash('sha256').update(email).digest('hex')
}

// Audit temuan 3: kebijakan kata sandi Kuat ditegakkan di SERVER
// untuk setiap kata sandi baru — daftar (sign-up/email), reset
// (reset-password), dan ganti kata sandi (change-password) — bukan
// hanya meter di klien. Aturan dan cek kebocoran k-anonymity yang
// sama dengan klien ada di lib/password-policy.ts.
async function checkKataSandiBaru(
  path: string[],
  body: Record<string, unknown> | null,
): Promise<NextResponse | null> {
  const gabungan = path.join('/')
  let kataSandi: unknown
  if (gabungan === 'sign-up/email' || gabungan === 'email-otp/reset-password') kataSandi = body?.password
  else if (
    gabungan === 'reset-password' ||
    gabungan === 'change-password' ||
    gabungan === 'set-password'
  ) {
    kataSandi = body?.newPassword
  } else return null
  const hasil = await nilaiKataSandiBaru(kataSandi)
  if (!hasil.ok) {
    return NextResponse.json({ error: hasil.pesan, code: hasil.kode }, { status: 400 })
  }
  if (hasil.bocor === null) {
    console.warn('[auth] cek kebocoran kata sandi tidak terjangkau; kata sandi lolos aturan dasar + daftar lokal.')
  }
  return null
}

export async function GET(request: Request, context: AuthRouteContext) {
  const { path } = await context.params
  const limited = await checkAuthRateLimit(request, path)
  if (limited) return limited
  return getAuth().handler().GET(request, context)
}

export async function POST(request: Request, context: AuthRouteContext) {
  const { path } = await context.params
  const limited = await checkAuthRateLimit(request, path)
  if (limited) return limited

  // Gate Turnstile fail-closed untuk kredensial + OTP + pemulihan.
  if (jalurDigateTurnstile(path)) {
    const blocked = await checkTurnstile(request)
    if (blocked) return blocked
  }

  const body = await readJsonBodyClone(request)
  const email = emailDariBody(body)
  const gabungan = path.join('/')

  // Kebijakan kata sandi server (daftar/reset/ganti).
  const kataSandiDitolak = await checkKataSandiBaru(path, body)
  if (kataSandiDitolak) return kataSandiDitolak

  // K-2: cek bucket per email sebelum meneruskan sign-in/email.
  const isSignInEmail = gabungan === 'sign-in/email'
  let emailKey: string | null = null
  if (isSignInEmail && email) {
    emailKey = emailBucketKey(email)
    const count = await getBucketCount(emailKey, EMAIL_BUCKET_WINDOW_SECONDS)
    if (count === null) {
      return NextResponse.json(
        { error: 'Layanan autentikasi sedang tidak tersedia. Silakan coba kembali.', code: 'AUTH_UNAVAILABLE' },
        { status: 503 },
      )
    }
    if (count >= EMAIL_BUCKET_LIMIT) {
      return NextResponse.json(
        { error: 'Terlalu banyak percobaan masuk. Coba lagi sebentar.', code: 'TOO_MANY_ATTEMPTS' },
        { status: 429 },
      )
    }
  }

  // Batas kirim OTP / tautan pemulihan per email (hash), fail-closed.
  const isKirimOtp =
    gabungan === 'email-otp/send-verification-otp' ||
    gabungan === 'send-verification-email' ||
    gabungan === 'request-password-reset' ||
    gabungan === 'forget-password' ||
    gabungan === 'forgot-password'
  if (isKirimOtp && email) {
    const kunci = `auth:kirim-otp:${emailHash(email)}`
    if (!(await allowRequest(kunci, KIRIM_OTP_PER_EMAIL_LIMIT, KIRIM_OTP_PER_EMAIL_WINDOW_SECONDS, { failClosed: true }))) {
      return NextResponse.json(
        { error: 'Terlalu banyak kode/tautan diminta untuk email ini. Coba lagi nanti.', code: 'TOO_MANY_ATTEMPTS' },
        { status: 429 },
      )
    }
  }

  // Batas percobaan verifikasi OTP gagal per email (hash).
  const isCekOtp = gabungan === 'email-otp/verify-email' || gabungan === 'sign-in/email-otp'
  let kunciCekOtp: string | null = null
  if (isCekOtp && email) {
    kunciCekOtp = `auth:cek-otp:${emailHash(email)}`
    const count = await getBucketCount(kunciCekOtp, CEK_OTP_GAGAL_WINDOW_SECONDS)
    if (count === null) {
      return NextResponse.json(
        { error: 'Layanan autentikasi sedang tidak tersedia. Silakan coba kembali.', code: 'AUTH_UNAVAILABLE' },
        { status: 503 },
      )
    }
    if (count >= CEK_OTP_GAGAL_LIMIT) {
      return NextResponse.json(
        { error: 'Terlalu banyak percobaan kode. Minta kode baru lalu coba lagi nanti.', code: 'TOO_MANY_ATTEMPTS' },
        { status: 429 },
      )
    }
  }

  const response = await getAuth().handler().POST(request, context)

  // K-2: hanya kegagalan kredensial (401) yang menambah hitungan.
  // Respons tidak dibaca isinya — hanya status yang diperiksa, lalu
  // diteruskan apa adanya ke klien.
  if (emailKey && response.status === 401) {
    await incrementBucket(emailKey, EMAIL_BUCKET_WINDOW_SECONDS)
  }
  // Hanya penolakan kode yang menambah bucket gagal per email:
  // email-otp Better Auth menjawab INVALID_OTP/OTP_EXPIRED dengan
  // 400 (401 dijaga-jaga bila layanan auth mengubahnya). Galat
  // 403 TOO_MANY_ATTEMPTS, 429, dan 5xx server bukan kode salah,
  // jadi tidak boleh ikut mengunci pengguna (audit 28 Des 2026 A3).
  if (kunciCekOtp && (response.status === 400 || response.status === 401)) {
    await incrementBucket(kunciCekOtp, CEK_OTP_GAGAL_WINDOW_SECONDS)
  }
  return response
}

export async function PUT(request: Request, context: AuthRouteContext) {
  const { path } = await context.params
  const limited = await checkAuthRateLimit(request, path)
  if (limited) return limited
  return getAuth().handler().PUT(request, context)
}

export async function PATCH(request: Request, context: AuthRouteContext) {
  const { path } = await context.params
  const limited = await checkAuthRateLimit(request, path)
  if (limited) return limited
  return getAuth().handler().PATCH(request, context)
}

export async function DELETE(request: Request, context: AuthRouteContext) {
  const { path } = await context.params
  const limited = await checkAuthRateLimit(request, path)
  if (limited) return limited
  return getAuth().handler().DELETE(request, context)
}
