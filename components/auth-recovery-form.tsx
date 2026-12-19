'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { LoaderCircle } from 'lucide-react'
import { AdiwiyataLogoMark } from '@/components/adiwiyata/logo-mark'
import { AuthDecor } from '@/components/auth-decor'
import { AuthPasswordField } from '@/components/auth-password-field'
import { bunyiKlik } from '@/components/auth-sound'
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const emailBersih = email.trim().toLowerCase()
    setPending(true)
    setError('')
    bunyiKlik(0.5)

    try {
      if (mode === 'request') {
        const result = await authClient.requestPasswordReset({
          email: emailBersih,
          redirectTo: `${window.location.origin}/reset-password`,
        })
        if (result.error) throw result.error
        setComplete(true)
      } else {
        if (!token) {
          setError('Tautan pemulihan tidak lengkap atau sudah kedaluwarsa. Minta tautan baru.')
          return
        }
        const result = await authClient.resetPassword({ newPassword: password, token })
        if (result.error) throw result.error
        setComplete(true)
        router.replace('/sign-in?password-reset=success')
      }
    } catch {
      if (mode === 'request') {
        // Anti-enumerasi: tampilkan layar sukses yang sama walau SDK error,
        // agar tidak bisa dibedakan apakah email terdaftar atau tidak.
        setComplete(true)
      } else {
        setError('Tautan tidak valid atau kedaluwarsa. Minta tautan pemulihan yang baru.')
      }
    } finally {
      setPending(false)
    }
  }

  const isRequest = mode === 'request'
  const formLengkap = isRequest ? Boolean(email.trim()) : password.length >= 8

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
                placeholder="Pilih kata sandi baru"
                value={password}
              />
            )}
            {error && <p className="auth-error" role="alert">{error}</p>}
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
