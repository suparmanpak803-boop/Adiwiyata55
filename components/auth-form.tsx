'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Check, LoaderCircle } from 'lucide-react'
import { AdiwiyataLogoMark } from '@/components/adiwiyata/logo-mark'
import { AuthDecor } from '@/components/auth-decor'
import { AuthOtpStep } from '@/components/auth-otp-step'
import { AuthPasswordField } from '@/components/auth-password-field'
import { bunyiKlik } from '@/components/auth-sound'
import { TurnstileWidget, type TurnstileStatus, type TurnstileWidgetHandle } from '@/components/turnstile-widget'
import { authClient } from '@/lib/auth/client'

type AuthFormProps = {
  mode: 'sign-in' | 'sign-up'
  // D-F06: ditampilkan saat pengguna mendarat dari reset kata sandi
  // (`/sign-in?password-reset=success`, dikirim AuthRecoveryForm).
  passwordResetSuccess?: boolean
  // Sesi ada tetapi email wajib verifikasi dan belum terverifikasi
  // (diisi halaman masuk/daftar dari sesi server). Form langsung
  // membuka langkah OTP untuk email ini, bukan mengembalikan
  // pengguna ke beranda publik yang tombol Masuknya berputar ke
  // sini lagi (audit 28 Des 2026 wilayah 2, temuan A2).
  verifikasiAwalEmail?: string
}

function getAuthErrorMessage(error: unknown, mode: AuthFormProps['mode']) {
  if (error && typeof error === 'object') {
    const details = error as { status?: unknown; code?: unknown }

    if (mode === 'sign-in' && (details.status === 401 || details.code === 'INVALID_EMAIL_OR_PASSWORD')) {
      return 'Email atau kata sandi tidak cocok. Jika biasanya masuk dengan Google, pilih “Lanjutkan dengan Google” menggunakan email yang sama. Jika memakai kata sandi, coba “Lupa kata sandi?”.'
    }

    if (mode === 'sign-up' && (details.status === 409 || details.code === 'USER_ALREADY_EXISTS')) {
      // M-04: jangan mengonfirmasi apakah email sudah terdaftar.
      return 'Periksa inbox Anda untuk kode verifikasi. Jika email ini sudah terdaftar, silakan masuk dengan akun tersebut.'
    }

    if (details.status === 403 || details.code === 'INVALID_ORIGIN') {
      return 'Domain situs belum diizinkan oleh Neon Auth. Muat ulang halaman atau hubungi admin.'
    }

    // K-1: proxy auth menolak token Turnstile yang kosong/tidak valid
    // (403 + code ini); K-2: bucket per email penuh (429).
    if (details.code === 'TURNSTILE_VERIFICATION_FAILED') {
      return 'Verifikasi keamanan gagal atau belum selesai. Muat ulang halaman atau ketuk “Coba lagi” pada kotak verifikasi, lalu coba masuk lagi.'
    }

    if (details.code === 'TURNSTILE_NOT_CONFIGURED') {
      return 'Verifikasi keamanan belum dikonfigurasi di server. Hubungi admin.'
    }

    // Kebijakan kata sandi server (audit temuan 3): meter klien dan
    // server memakai aturan yang sama, tetapi server yang memutuskan.
    if (details.code === 'PASSWORD_TOO_WEAK') {
      return 'Kata sandi harus minimal 12 karakter, memuat angka, dan memuat simbol.'
    }
    if (details.code === 'PASSWORD_BREACHED') {
      return 'Kata sandi ini ditemukan di data kebocoran atau terlalu umum. Pilih kata sandi lain.'
    }

    if (details.code === 'EMAIL_NOT_VERIFIED') {
      return 'Email belum terverifikasi. Masukkan kode verifikasi yang dikirim ke email Anda.'
    }

    if (details.status === 429 || details.code === 'TOO_MANY_ATTEMPTS') {
      return 'Terlalu banyak percobaan masuk. Coba lagi sebentar.'
    }
  }

  return 'Layanan autentikasi sedang tidak tersedia. Silakan coba kembali.'
}

export function AuthForm({ mode, passwordResetSuccess = false, verifikasiAwalEmail }: AuthFormProps) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [googlePending, setGooglePending] = useState(false)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordKuat, setPasswordKuat] = useState(false)
  const [sinyalGuncang, setSinyalGuncang] = useState(0)
  const [akunDibuat, setAkunDibuat] = useState(false)
  // Bila sesi belum terverifikasi, langkah OTP langsung tampil.
  // Kode TIDAK dikirim otomatis saat halaman dibuka (kirim digate
  // Turnstile dan bisa men-spam inbox); pemberitahuan awal jujur
  // soal itu dan tombol "Kirim ulang" tersedia tanpa jeda.
  const [verificationSent, setVerificationSent] = useState(Boolean(verifikasiAwalEmail))
  const [verificationComplete, setVerificationComplete] = useState(false)
  const [verificationEmail, setVerificationEmail] = useState(verifikasiAwalEmail ?? '')
  const [verificationNotice, setVerificationNotice] = useState(
    verifikasiAwalEmail
      ? 'Email akun ini belum terverifikasi, jadi portal belum bisa dibuka. Masukkan kode verifikasi dari email Anda, atau ketuk "Kirim ulang" untuk meminta kode baru.'
      : '',
  )
  // M-04: jeda kirim ulang OTP agar tombol tidak bisa ditekan berulang
  // (spam OTP ke inbox korban / kuras kuota email).
  const [resendCooldown, setResendCooldown] = useState(0)
  // Cloudflare Turnstile: token sekali pakai dari widget; dikirim
  // mentah lewat header `x-turnstile-token` dan diverifikasi server
  // di proxy auth (K-1). Token TIDAK diverifikasi dulu lewat
  // /api/auth/turnstile — token hanya bisa divalidasi sekali ke
  // Cloudflare, jadi verifikasi ganda akan gagal. Bila widget gagal
  // dimuat (status 'error'), kirim dibatalkan dengan pesan yang
  // menyuruh pengguna menekan "Coba lagi" pada kotak verifikasi;
  // bila widget masih memuat tapi token tak kunjung ada setelah
  // 5 detik, kirim tanpa token dan biarkan server memutuskan
  // (secret sudah diisi, jadi server menolak — K-1).
  const turnstileRef = useRef<TurnstileWidgetHandle>(null)
  const turnstileTokenRef = useRef<string | null>(null)
  const [turnstileStatus, setTurnstileStatus] = useState<TurnstileStatus>('loading')

  function handleTurnstileToken(token: string | null) {
    turnstileTokenRef.current = token
  }

  async function getTurnstileToken(): Promise<string | null> {
    if (turnstileStatus === 'error') return null
    let token = turnstileTokenRef.current
    if (!token) {
      // Widget Managed menerbitkan token otomatis setelah render;
      // tunggu sebentar sebelum menyerah (tanpa token).
      const deadline = Date.now() + 5000
      while (!turnstileTokenRef.current && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 200))
      }
      token = turnstileTokenRef.current
    }
    return token
  }

  // Header Turnstile untuk fetchOptions authClient (argumen kedua —
  // proxy better-auth meneruskannya sebagai header request, dan TIDAK
  // memasukkannya ke body yang dikirim ke Neon Auth).
  function turnstileFetchOptions(token: string | null) {
    return token ? { headers: { 'x-turnstile-token': token } } : undefined
  }

  // Token Turnstile sekali pakai: sesudah satu endpoint memakainya
  // (mis. sign-up), endpoint berikutnya (kirim OTP, verifikasi OTP,
  // kirim ulang) butuh token BARU. Segarkan widget lalu tunggu token
  // berikutnya terbit. Widget tetap terpasang selama langkah OTP
  // (lihat render di bawah) supaya token selalu bisa diterbitkan.
  async function getTurnstileTokenBaru(): Promise<string | null> {
    const lama = turnstileTokenRef.current
    turnstileRef.current?.reset()
    turnstileTokenRef.current = null
    if (turnstileStatus === 'error') return null
    const deadline = Date.now() + 5000
    while (Date.now() < deadline) {
      const token = turnstileTokenRef.current
      if (token && token !== lama) return token
      await new Promise((resolve) => setTimeout(resolve, 200))
    }
    return turnstileTokenRef.current
  }

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = setTimeout(() => setResendCooldown((value) => value - 1), 1000)
    return () => clearTimeout(timer)
  }, [resendCooldown])
  const isSignUp = mode === 'sign-up'
  const formLengkap = isSignUp
    ? Boolean(name.trim() && email.trim() && passwordKuat)
    : Boolean(email.trim() && password)

  async function handleVerifyEmail(
    otp: string,
  ): Promise<{ hasil: 'ok' | 'wrong' | 'error'; pesan?: string }> {
    if (!verificationEmail) {
      return { hasil: 'error', pesan: 'Alamat email verifikasi tidak diketahui. Kembali ke halaman masuk lalu coba lagi.' }
    }
    try {
      // Verifikasi OTP digate Turnstile di server (temuan 10).
      const turnstileToken = await getTurnstileToken()
      if (!turnstileToken) {
        return {
          hasil: 'error',
          pesan: 'Verifikasi keamanan belum selesai, jadi kode belum diperiksa. Tunggu kotak verifikasi, lalu ketuk "Verifikasi" lagi.',
        }
      }
      const result = await authClient.emailOtp.verifyEmail(
        { email: verificationEmail, otp },
        turnstileFetchOptions(turnstileToken),
      )
      // Token terpakai: segarkan untuk percobaan/kirim ulang berikut.
      turnstileRef.current?.reset()
      turnstileTokenRef.current = null
      if (result.error) {
        // Hanya kode yang benar-benar ditolak sebagai salah yang
        // dihitung percobaan gagal (audit 28 Des 2026 A3). Kode
        // galat email-otp Better Auth: INVALID_OTP (400),
        // OTP_EXPIRED (400), TOO_MANY_ATTEMPTS (403); proxy situs
        // menambah 429 TOO_MANY_ATTEMPTS dan 503 AUTH_UNAVAILABLE.
        // Galat lain (server/jaringan/Turnstile) bukan kode salah.
        const galat = result.error as { status?: unknown; code?: unknown }
        if (galat.code === 'INVALID_OTP') return { hasil: 'wrong' }
        if (galat.code === 'OTP_EXPIRED') {
          return { hasil: 'error', pesan: 'Kode verifikasi sudah kedaluwarsa. Ketuk "Kirim ulang" untuk meminta kode baru.' }
        }
        if (galat.status === 429 || galat.code === 'TOO_MANY_ATTEMPTS') {
          return {
            hasil: 'error',
            pesan: 'Terlalu banyak percobaan verifikasi untuk saat ini. Kode Anda belum tentu salah; tunggu sebentar, lalu coba lagi atau minta kode baru.',
          }
        }
        if (galat.code === 'TURNSTILE_VERIFICATION_FAILED' || galat.code === 'TURNSTILE_NOT_CONFIGURED') {
          return {
            hasil: 'error',
            pesan: 'Verifikasi keamanan gagal, jadi kode belum diperiksa. Muat ulang halaman atau ketuk "Coba lagi" pada kotak verifikasi, lalu coba lagi.',
          }
        }
        return {
          hasil: 'error',
          pesan: 'Layanan verifikasi sedang tidak dapat memeriksa kode. Kode Anda belum tentu salah; periksa koneksi lalu coba lagi.',
        }
      }
      if (!result.data?.status) {
        return {
          hasil: 'error',
          pesan: 'Layanan verifikasi belum mengonfirmasi kode. Kode Anda belum tentu salah; coba lagi sebentar.',
        }
      }
      // Beri waktu sel hijau dan tombol "Terverifikasi" terlihat
      // sebelum pindah ke layar selesai.
      setTimeout(() => {
        setVerificationSent(false)
        setVerificationComplete(true)
      }, 1000)
      return { hasil: 'ok' }
    } catch {
      // Jaringan putus / fetch gagal: bukan kode salah.
      return {
        hasil: 'error',
        pesan: 'Koneksi ke layanan verifikasi terputus, jadi kode belum diperiksa. Periksa koneksi lalu ketuk "Verifikasi" lagi.',
      }
    }
  }

  async function handleResendVerification(): Promise<{ ok: boolean; text: string }> {
    if (!verificationEmail || resendCooldown > 0) {
      return { ok: false, text: 'Tunggu sebentar sebelum meminta kode baru.' }
    }
    try {
      // Kirim ulang OTP digate Turnstile di server (temuan 10).
      const turnstileToken = await getTurnstileToken()
      if (!turnstileToken) {
        return { ok: false, text: 'Verifikasi keamanan belum selesai. Tunggu kotak verifikasi, lalu coba lagi.' }
      }
      const result = await authClient.emailOtp.sendVerificationOtp(
        {
          email: verificationEmail,
          type: 'email-verification',
        },
        turnstileFetchOptions(turnstileToken),
      )
      turnstileRef.current?.reset()
      turnstileTokenRef.current = null
      if (result.error) throw result.error
      setResendCooldown(60)
      return { ok: true, text: 'Kode verifikasi baru sudah dikirim. Periksa juga folder spam.' }
    } catch (galat) {
      const rincian = galat as { status?: unknown; code?: unknown } | null
      if (rincian?.status === 429 || rincian?.code === 'TOO_MANY_ATTEMPTS') {
        return { ok: false, text: 'Terlalu banyak kode diminta untuk email ini. Kode baru belum dikirim; tunggu sebentar lalu coba lagi.' }
      }
      return { ok: false, text: 'Kode baru belum berhasil dikirim. Silakan coba lagi.' }
    }
  }

  // Jalan keluar dari langkah OTP: tanpa ini, sesi belum
  // terverifikasi yang emailnya tidak bisa diakses akan berputar
  // beranda -> halaman masuk -> OTP tanpa bisa ganti akun.
  async function handlePakaiAkunLain() {
    bunyiKlik(0.5)
    try {
      await authClient.signOut()
    } catch {
      // Sesi mungkin memang tidak ada (mis. baru daftar); muat ulang
      // halaman masuk yang memutuskan keadaan sebenarnya.
    }
    window.location.replace('/sign-in')
  }

  async function handleGoogleSignIn() {
    if (pending || googlePending) return

    setGooglePending(true)
    setError('')
    bunyiKlik(0.5)

    try {
      const turnstileToken = await getTurnstileToken()
      if (!turnstileToken && turnstileStatus === 'error') {
        setError('Verifikasi keamanan belum bisa dimuat. Ketuk tombol “Coba lagi” pada kotak verifikasi di atas, lalu coba masuk lagi.')
        return
      }
      const result = await authClient.signIn.social(
        { provider: 'google', callbackURL: '/portal' },
        turnstileFetchOptions(turnstileToken),
      )
      if (result.error) setError(getAuthErrorMessage(result.error, mode))
    } catch (authError) {
      setError(getAuthErrorMessage(authError, mode))
    } finally {
      setGooglePending(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || akunDibuat) return
    // Kata sandi daftar harus Kuat; bila belum, kolom berguncang dan
    // fokus kembali ke sana, tanpa mengirim apa pun.
    if (isSignUp && !passwordKuat) {
      setSinyalGuncang((value) => value + 1)
      return
    }
    bunyiKlik(0.5)

    const namaBersih = name.trim()
    const emailBersih = email.trim().toLowerCase()

    setPending(true)
    setError('')

    try {
      const turnstileToken = await getTurnstileToken()
      if (!turnstileToken && turnstileStatus === 'error') {
        setError('Verifikasi keamanan belum bisa dimuat. Ketuk tombol “Coba lagi” pada kotak verifikasi di atas, lalu coba masuk lagi.')
        return
      }
      const fetchOptions = turnstileFetchOptions(turnstileToken)
      const result = isSignUp
        ? await authClient.signUp.email({ name: namaBersih, email: emailBersih, password }, fetchOptions)
        : await authClient.signIn.email({ email: emailBersih, password }, fetchOptions)

      if (result.error) {
        const kodeGalat = (result.error as { code?: unknown }).code
        // Email belum terverifikasi (temuan 9): jangan berhenti di
        // pesan — kirim kode baru dan tampilkan langkah OTP yang sama
        // seperti sesudah daftar, supaya pengguna bisa menyelesaikan
        // verifikasi dari halaman masuk.
        if (!isSignUp && kodeGalat === 'EMAIL_NOT_VERIFIED') {
          setVerificationEmail(emailBersih)
          const tokenOtp = await getTurnstileTokenBaru()
          let terkirim = false
          if (tokenOtp) {
            try {
              const otpResult = await authClient.emailOtp.sendVerificationOtp(
                { email: emailBersih, type: 'email-verification' },
                turnstileFetchOptions(tokenOtp),
              )
              terkirim = !otpResult.error
            } catch {
              terkirim = false
            }
            turnstileRef.current?.reset()
            turnstileTokenRef.current = null
          }
          setVerificationNotice(
            terkirim
              ? 'Email belum terverifikasi. Kode verifikasi sudah dikirim. Periksa juga folder spam.'
              : 'Email belum terverifikasi. Coba "Kirim ulang" untuk meminta kode verifikasi.',
          )
          if (terkirim) setResendCooldown(60)
          setVerificationSent(true)
          return
        }
        // Token Turnstile sekali pakai: segarkan untuk percobaan berikut.
        turnstileRef.current?.reset()
        turnstileTokenRef.current = null
        setError(getAuthErrorMessage(result.error, mode))
        return
      }

      if (isSignUp) {
        // Tampilkan keadaan "Akun dibuat" sesaat sambil kode pertama
        // dikirim; bila kirim gagal, tetap tampilkan langkah kode
        // agar pengguna bisa memakai tombol kirim ulang.
        setAkunDibuat(true)
        setVerificationEmail(emailBersih)
        const kirimKode = (async () => {
          try {
            // Kirim OTP digate Turnstile dan token sign-up sudah
            // terpakai: ambil token baru dulu (temuan 10).
            const tokenOtp = await getTurnstileTokenBaru()
            if (!tokenOtp) throw new Error('token turnstile belum tersedia')
            const otpResult = await authClient.emailOtp.sendVerificationOtp(
              {
                email: emailBersih,
                type: 'email-verification',
              },
              turnstileFetchOptions(tokenOtp),
            )
            turnstileRef.current?.reset()
            turnstileTokenRef.current = null
            if (otpResult.error) throw otpResult.error
            setVerificationNotice('Kode verifikasi sudah dikirim. Periksa juga folder spam.')
            setResendCooldown(60)
          } catch {
            setVerificationNotice('Kode verifikasi belum berhasil dikirim. Coba "Kirim ulang".')
          }
        })()
        await Promise.all([kirimKode, new Promise((resolve) => setTimeout(resolve, 800))])
        setVerificationSent(true)
        return
      }

      router.replace('/portal')
      router.refresh()
    } catch (authError) {
      setError(getAuthErrorMessage(authError, mode))
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="auth-page" id="isi-utama" tabIndex={-1}>
      <AuthDecor />
      <section className="auth-card" aria-labelledby="auth-heading">
        <Link className="auth-brand" href="/" aria-label="Adiwiyata 55 SMAN 55 Jakarta">
          <span className="brand-emblem"><AdiwiyataLogoMark /></span>
          <span><strong>Adiwiyata <span>55</span></strong><small>SMAN 55 JAKARTA</small></span>
        </Link>
        <p className="auth-eyebrow">PORTAL ADIWIYATA</p>
        <h1 id="auth-heading">
          {verificationComplete ? 'Email terverifikasi' : verificationSent ? 'Verifikasi email' : isSignUp ? 'Buat akun' : 'Selamat datang kembali'}
        </h1>
        <p className="auth-description">
          {verificationComplete
            ? 'Akun Anda siap digunakan. Masuk untuk melanjutkan ke portal Adiwiyata.'
            : verificationSent
              ? 'Masukkan enam digit kode yang dikirim ke alamat email yang Anda daftarkan.'
              : isSignUp
                ? 'Daftar untuk masuk ke portal edukasi Adiwiyata SMAN 55 Jakarta.'
                : 'Masuk untuk melanjutkan ke portal edukasi Adiwiyata.'}
        </p>

        {verificationComplete ? (
          <div className="auth-success" role="status">
            <p>Email berhasil diverifikasi. Sekarang Anda dapat masuk ke portal Adiwiyata.</p>
            <Link href="/sign-in">Lanjut ke halaman masuk</Link>
          </div>
        ) : verificationSent ? (
          <>
            <AuthOtpStep
              cooldown={resendCooldown}
              email={verificationEmail}
              noticeAwal={verificationNotice}
              onResend={handleResendVerification}
              onVerify={handleVerifyEmail}
            />
            {/* Widget tetap terpasang di langkah OTP: verifikasi dan
                kirim ulang kode digate Turnstile di server dan token
                sekali pakai, jadi widget harus bisa menerbitkan
                token baru di langkah ini (temuan 10). Hanya satu
                widget yang terpasang pada satu waktu. */}
            <TurnstileWidget ref={turnstileRef} onToken={handleTurnstileToken} onStatus={setTurnstileStatus} />
            <p className="auth-turnstile-note">Dilindungi Cloudflare Turnstile.</p>
            <p className="auth-switch">
              <button className="auth-otp-resend" onClick={() => void handlePakaiAkunLain()} type="button">
                Pakai akun lain
              </button>
            </p>
          </>
        ) : (
          <>
            {passwordResetSuccess && (
              <div className="auth-success" role="status">
                <p>Kata sandi berhasil diubah. Silakan masuk dengan kata sandi baru Anda.</p>
              </div>
            )}
            <div className="auth-social">
              <button
                className="auth-google"
                disabled={pending || googlePending}
                onClick={handleGoogleSignIn}
                type="button"
              >
                {googlePending && <LoaderCircle aria-hidden="true" className="auth-spinner" />}
                Lanjutkan dengan Google
              </button>
              <div className="auth-divider"><span>atau dengan email</span></div>
            </div>
            <form className="auth-form" onSubmit={handleSubmit}>
              {isSignUp && (
                <div className="auth-field">
                  <label htmlFor="auth-name-input">Nama lengkap</label>
                  <input
                    autoComplete="name"
                    aria-describedby={error ? 'auth-error' : undefined}
                    id="auth-name-input"
                    maxLength={80}
                    name="name"
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Nama lengkap"
                    required
                    type="text"
                    value={name}
                  />
                </div>
              )}
              <div className="auth-field">
                <label htmlFor="auth-email-input">Email</label>
                <input
                  autoComplete="email"
                  aria-describedby={error ? 'auth-error' : undefined}
                  aria-invalid={error ? true : undefined}
                  id="auth-email-input"
                  maxLength={254}
                  name="email"
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nama@email.com"
                  required
                  type="email"
                  value={email}
                />
              </div>
              <AuthPasswordField
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                denganKekuatan={isSignUp}
                onChange={setPassword}
                onKuatChange={setPasswordKuat}
                placeholder={isSignUp ? 'Pilih kata sandi' : 'Kata sandi'}
                sinyalGuncang={sinyalGuncang}
                sukses={akunDibuat}
                value={password}
              />
              {!isSignUp && <p className="auth-recovery-link"><Link href="/forgot-password">Lupa kata sandi?</Link></p>}
              {error && <p className="auth-error" id="auth-error" role="alert">{error}</p>}
              <TurnstileWidget ref={turnstileRef} onToken={handleTurnstileToken} onStatus={setTurnstileStatus} />
              <p className="auth-turnstile-note">Dilindungi Cloudflare Turnstile.</p>
              <button
                aria-disabled={!formLengkap && !pending && !akunDibuat ? true : undefined}
                className={`auth-submit${akunDibuat ? ' is-verified' : ''}${!formLengkap && !pending && !akunDibuat ? ' is-waiting' : ''}`}
                disabled={pending || googlePending || akunDibuat}
                type="submit"
              >
                {akunDibuat ? (
                  <><Check aria-hidden="true" /> Akun dibuat</>
                ) : pending ? (
                  <><LoaderCircle aria-hidden="true" className="auth-spinner" /> {isSignUp ? 'Membuat akun' : 'Memeriksa'}</>
                ) : (
                  isSignUp ? 'Buat akun' : 'Masuk'
                )}
              </button>
            </form>
          </>
        )}

        {!verificationSent && !verificationComplete && (
          <p className="auth-switch">
            {isSignUp ? 'Sudah memiliki akun?' : 'Belum memiliki akun?'}{' '}
            <Link href={isSignUp ? '/sign-in' : '/sign-up'}>
              {isSignUp ? 'Masuk' : 'Daftar'}
            </Link>
          </p>
        )}
        <p className="auth-security">Akun dan sesi dikelola secara aman oleh Neon Auth. Baca <Link href="/privasi">Kebijakan Privasi</Link> situs ini.</p>
      </section>
    </main>
  )
}
