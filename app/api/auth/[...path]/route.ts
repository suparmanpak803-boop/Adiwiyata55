import { createHash } from 'node:crypto'
import { NextResponse } from 'next/server'
import { getAuth } from '@/lib/auth/server'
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

// K-1: endpoint pertukaran kredensial wajib membawa token Turnstile.
// Klien mengirim token mentah lewat header `x-turnstile-token`
// (fetchOptions authClient); proxy memverifikasinya lewat helper yang
// sama dengan /api/auth/turnstile SEBELUM meneruskan ke Neon Auth.
// Token sekali pakai — karena itu klien TIDAK boleh memverifikasi dulu
// lewat /api/auth/turnstile (validasi kedua ke Cloudflare akan gagal
// "timeout-or-duplicate"). Callback OAuth (/callback) tidak digate:
// ia datang dari redirect Google dan tidak membawa token.
// Fail-open HANYA bila TURNSTILE_SECRET_KEY belum diisi (helper
// mengembalikan skipped + console.warn); bila secret sudah diisi,
// token kosong/tidak valid ditolak 403 dengan pesan generik.
const TURNSTILE_HEADER = 'x-turnstile-token'
const CREDENTIAL_PATHS = new Set([
  'sign-in/email', 'sign-up/email', 'sign-in/social',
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

function isCredentialPath(path: string[]): boolean {
  return CREDENTIAL_PATHS.has(`${path[0] ?? ''}/${path[1] ?? ''}`)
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
  const token = request.headers.get(TURNSTILE_HEADER)?.trim() ?? ''
  const result = await verifyTurnstileToken(token, getClientIp(request))
  if (result.ok) return null
  return NextResponse.json(
    { error: 'Verifikasi keamanan gagal. Silakan coba lagi.', code: 'TURNSTILE_VERIFICATION_FAILED' },
    { status: 403 },
  )
}

// Baca email dari body TANPA mengonsumsi request asli: clone dipakai
// untuk parse, request asli tetap utuh untuk handler Neon Auth.
// Mengembalikan null bila body bukan JSON / tidak ada email.
async function readSignInEmail(request: Request): Promise<string | null> {
  try {
    const body = (await request.clone().json()) as { email?: unknown }
    if (typeof body.email !== 'string') return null
    const email = body.email.trim().toLowerCase()
    return email || null
  } catch {
    return null
  }
}

function emailBucketKey(email: string): string {
  return `auth:email:${createHash('sha256').update(email).digest('hex')}`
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

  // K-1: gate Turnstile untuk semua endpoint kredensial.
  if (isCredentialPath(path)) {
    const blocked = await checkTurnstile(request)
    if (blocked) return blocked
  }

  // K-2: cek bucket per email sebelum meneruskan sign-in/email.
  const isSignInEmail = path[0] === 'sign-in' && path[1] === 'email'
  let emailKey: string | null = null
  if (isSignInEmail) {
    const email = await readSignInEmail(request)
    if (email) {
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
  }

  const response = await getAuth().handler().POST(request, context)

  // K-2: hanya kegagalan kredensial (401) yang menambah hitungan.
  // Respons tidak dibaca isinya — hanya status yang diperiksa, lalu
  // diteruskan apa adanya ke klien.
  if (emailKey && response.status === 401) {
    await incrementBucket(emailKey, EMAIL_BUCKET_WINDOW_SECONDS)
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
