'use client'

import { useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { LoaderCircle } from 'lucide-react'
import { AdiwiyataLogoMark } from '@/components/adiwiyata/logo-mark'
import { AuthDecor } from '@/components/auth-decor'
import { AuthPasswordField } from '@/components/auth-password-field'
import { bunyiKlik } from '@/components/auth-sound'
import { TurnstileWidget, type TurnstileStatus, type TurnstileWidgetHandle } from '@/components/turnstile-widget'
import { authClient } from '@/lib/auth/client'

type AuthRecoveryFormProps = {
  mode: 'request' | 'reset'
  token?: string
}

export function AuthRecoveryForm({ mode, token }: AuthRecoveryFormProps) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [complete, setComplete] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordKuat, setPasswordKuat] = useState(false)
  const [sinyalGuncang, setSinyalGuncang] = useState(0)
  // Minta tautan dan reset kata sandi digate Turnstile di server
  // (audit 20 Des 2026 temuan 10), sama seperti masuk/daftar/OTP.
  const turnstileRef = useRef<TurnstileWidgetHandle>(null)
  const turnstileTokenRef = useRef<string | null>(null)
  const [turnstileStatus, setTurnstileStatus] = useState<TurnstileStatus>('loading')

  async function getTurnstileToken(): Promise<string | null> {
    if (turnstileStatus === 'error') return null
    if (!turnstileTokenRef.current) {
      const deadline = Date.now() + 5000
      while (!turnstileTokenRef.current && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 200))
      }
    }
    return turnstileTokenRef.current
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    // Kata sandi baru hasil reset harus Kuat, sama seperti daftar
    // (temuan 3) — bukan lagi cukup 8 karakter. Server menegakkan
    // aturan yang sama; gerbang ini hanya umpan balik cepat.
    if (mode === 'reset' && !passwordKuat) {
      setSinyalGuncang((value) => value + 1)
      return
    }

    const emailBersih = email.trim().toLowerCase()
    setPending(true)
    setError('')
    bunyiKlik(0.5)

    try {
      const turnstileToken = await getTurnstileToken()
      if (!turnstileToken) {
        setError('Verifikasi keamanan belum selesai. Tunggu kotak verifikasi di bawah, lalu coba lagi.')
        return
      }
      const fetchOptions = { headers: { 'x-turnstile-token': turnstileToken } }
      if (mode === 'request') {
        const result = await authClient.requestPasswordReset(
          {
            email: emailBersih,
            redirectTo: `${window.location.origin}/reset-password`,
          },
          fetchOptions,
        )
        turnstileRef.current?.reset()
        turnstileTokenRef.current = null
        if (result.error) throw result.error
        setComplete(true)
      } else {
        if (!token) {
          setError('Tautan pemulihan tidak lengkap atau sudah kedaluwarsa. Minta tautan baru.')
          return
        }
        const result = await authClient.resetPassword({ newPassword: password, token }, fetchOptions)
        turnstileRef.current?.reset()
        turnstileTokenRef.current = null
        if (result.error) throw result.error
        setComplete(true)
        router.replace('/sign-in?password-reset=success')
      }
    } catch (galat) {
      const kode = (galat as { code?: unknown } | null)?.code
      const status = (galat as { status?: unknown } | null)?.status
      if (status === 429 || kode === 'TOO_MANY_ATTEMPTS') {
        // Batas kirim tautan per email (429) BUKAN anti-enumerasi:
        // bucket dihitung dari email yang dikirim, terdaftar atau
        // tidak, jadi jujur di sini tidak membocorkan status akun.
        // Jangan tampilkan layar "tautan terkirim" palsu, dan jangan
        // salahkan tautan saat menyimpan kata sandi baru
        // (audit 28 Des 2026 wilayah 2, temuan A4).
        setError(
          mode === 'request'
            ? 'Terlalu banyak permintaan tautan untuk email ini. Tautan baru belum dikirim; tunggu sebentar lalu coba lagi.'
            : 'Terlalu banyak percobaan untuk saat ini. Kata sandi belum diubah; tunggu sebentar lalu coba lagi.',
        )
      } else if (
        mode === 'request' &&
        (typeof status !== 'number' || status === 0 || status >= 500 || kode === 'AUTH_UNAVAILABLE')
      ) {
        // Server/jaringan gagal: tautan belum tentu terkirim,
        // jangan klaim terkirim. Galat 4xx lain dari layanan auth
        // tetap disamarkan di bawah demi anti-enumerasi.
        setError('Layanan pemulihan sedang tidak dapat mengirim tautan. Periksa koneksi lalu coba lagi.')
      } else if (kode === 'TURNSTILE_VERIFICATION_FAILED' || kode === 'TURNSTILE_NOT_CONFIGURED') {
        // Kegagalan verifikasi keamanan BUKAN anti-enumerasi: jangan
        // tampilkan layar "tautan terkirim" padahal tidak ada yang
        // dikirim.
        setError(
          kode === 'TURNSTILE_NOT_CONFIGURED'
            ? 'Verifikasi keamanan belum dikonfigurasi di server. Hubungi admin.'
            : 'Verifikasi keamanan gagal atau belum selesai. Muat ulang halaman atau ketuk “Coba lagi” pada kotak verifikasi, lalu coba lagi.',
        )
      } else if (mode === 'request') {
        // Anti-enumerasi: tampilkan layar sukses yang sama walau SDK error,
        // agar tidak bisa dibedakan apakah email terdaftar atau tidak.
        setComplete(true)
      } else if (kode === 'PASSWORD_TOO_WEAK' || kode === 'PASSWORD_BREACHED') {
        setError(
          kode === 'PASSWORD_BREACHED'
            ? 'Kata sandi ini ditemukan di data kebocoran atau terlalu umum. Pilih kata sandi lain.'
            : 'Kata sandi harus minimal 12 karakter, memuat angka, dan memuat simbol.',
        )
        setSinyalGuncang((value) => value + 1)
      } else {
        setError('Tautan tidak valid atau kedaluwarsa. Minta tautan pemulihan yang baru.')
      }
    } finally {
      setPending(false)
    }
  }

  const isRequest = mode === 'request'
  const formLengkap = isRequest ? Boolean(email.trim()) : passwordKuat

  return (
    <main className="auth-page">
      <AuthDecor />
      <section className="auth-card" aria-labelledby="recovery-heading">
        <Link className="auth-brand" href="/" aria-label="Adiwiyata 55 SMAN 55 Jakarta">
          <span className="brand-emblem"><AdiwiyataLogoMark /></span>
          <span><strong>Adiwiyata <span>55</span></strong><small>SMAN 55 JAKARTA</small></span>
        </Link>
        <p className="auth-eyebrow">PEMULIHAN AKUN</p>
        <h1 id="recovery-heading">{isRequest ? 'Atur ulang kata sandi' : 'Buat kata sandi baru'}</h1>
        <p className="auth-description">
          {isRequest
            ? 'Masukkan email akun Anda. Jika terdaftar, kami akan mengirim tautan untuk membuat kata sandi baru.'
            : 'Masukkan kata sandi baru untuk akun Adiwiyata Anda.'}
        </p>

        {!isRequest && !token ? (
          <div className="auth-success" role="alert">
            <p>Tautan pemulihan ini tidak lengkap atau sudah kedaluwarsa, jadi kata sandi baru belum bisa dibuat dari sini.</p>
            <Link href="/forgot-password">Minta tautan pemulihan baru</Link>
          </div>
        ) : complete ? (
          isRequest ? (
            <div className="auth-success" role="status">
              <p>Jika email terdaftar, tautan pemulihan akan segera dikirim. Periksa kotak masuk dan folder spam.</p>
              <Link href="/sign-in">Kembali ke halaman masuk</Link>
            </div>
          ) : (
            // D-F07: kata sandi sudah berhasil diubah — tampilkan status
            // pengalihan, bukan form utuh, selama navigasi ke /sign-in.
            <div className="auth-success" role="status">
              <p><LoaderCircle aria-hidden="true" className="auth-spinner" /> Kata sandi berhasil diubah. Mengalihkan ke halaman masuk…</p>
            </div>
          )
        ) : (
          <form className="auth-form" onSubmit={handleSubmit}>
            {isRequest ? (
              <div className="auth-field">
                <label htmlFor="auth-email-input">Email</label>
                <input
                  autoComplete="email"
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
            ) : (
              <AuthPasswordField
                autoComplete="new-password"
                denganKekuatan
                label="Kata sandi baru"
                onChange={setPassword}
                onKuatChange={setPasswordKuat}
                placeholder="Pilih kata sandi baru"
                sinyalGuncang={sinyalGuncang}
                value={password}
              />
            )}
            {error && <p className="auth-error" role="alert">{error}</p>}
            <TurnstileWidget
              ref={turnstileRef}
              onToken={(tokenBaru) => {
                turnstileTokenRef.current = tokenBaru
              }}
              onStatus={setTurnstileStatus}
            />
            <p className="auth-turnstile-note">Dilindungi Cloudflare Turnstile.</p>
            <button
              aria-disabled={!formLengkap && !pending ? true : undefined}
              className={`auth-submit${!formLengkap && !pending ? ' is-waiting' : ''}`}
              disabled={pending}
              type="submit"
            >
              {pending
                ? <><LoaderCircle aria-hidden="true" className="auth-spinner" /> Memeriksa</>
                : isRequest ? 'Kirim tautan' : 'Simpan kata sandi'}
            </button>
          </form>
        )}

        <p className="auth-switch"><Link href="/sign-in">Kembali ke halaman masuk</Link></p>
        <p className="auth-security">Akun dan sesi dikelola secara aman oleh Neon Auth.</p>
      </section>
    </main>
  )
}
