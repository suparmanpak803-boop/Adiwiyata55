'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, LoaderCircle } from 'lucide-react'
import { bunyiBerhasil, bunyiDitolak, bunyiKlik } from '@/components/auth-sound'

type AuthOtpStepProps = {
  email: string
  /** Detik tersisa sebelum boleh kirim ulang (jeda M-04). */
  cooldown: number
  /** Pesan awal, mis. kode pertama sudah terkirim. */
  noticeAwal: string
  /**
   * 'wrong' hanya untuk kode yang memang ditolak sebagai salah;
   * hanya hasil itu yang mengurangi percobaan. 'error' (429,
   * server/jaringan, verifikasi keamanan, kode kedaluwarsa) tidak
   * mengurangi percobaan dan tidak mengunci; pesannya jujur dari
   * pemanggil (audit 28 Des 2026 wilayah 2, temuan A3).
   */
  onVerify: (code: string) => Promise<{ hasil: 'ok' | 'wrong' | 'error'; pesan?: string }>
  onResend: () => Promise<{ ok: boolean; text: string }>
}

type Status = 'idle' | 'checking' | 'wrong' | 'locked' | 'verified'

const MAKS_PERCOBAAN = 3

function formatHitung(detik: number) {
  const menit = Math.floor(detik / 60)
  const sisa = detik % 60
  return `${menit}:${String(sisa).padStart(2, '0')}`
}

/**
 * Langkah kode verifikasi email: enam sel dengan satu input asli tak
 * terlihat di atasnya, supaya ketik, hapus, tempel, dan autofill HP
 * berperilaku native. Digit keenam memverifikasi sendiri.
 */
export function AuthOtpStep({ email, cooldown, noticeAwal, onVerify, onResend }: AuthOtpStepProps) {
  const [code, setCode] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [percobaanTersisa, setPercobaanTersisa] = useState(MAKS_PERCOBAAN)
  const [pesanSalah, setPesanSalah] = useState('')
  const [notice, setNotice] = useState(noticeAwal)
  const [focused, setFocused] = useState(false)
  const [pops, setPops] = useState<number[]>([0, 0, 0, 0, 0, 0])
  const [shaking, setShaking] = useState(false)
  const [liveText, setLiveText] = useState('')
  const [resendPending, setResendPending] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Selama jeda 650ms sesudah kode salah, ketikan diabaikan supaya
  // tidak ada sisa kode separuh yang tertinggal.
  const terkunciRef = useRef(false)

  useEffect(() => {
    inputRef.current?.focus()
    return () => {
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current)
    }
  }, [])

  async function verify(kode: string) {
    if (terkunciRef.current) return
    terkunciRef.current = true
    setStatus('checking')
    setLiveText('Memeriksa kode.')
    const { hasil, pesan } = await onVerify(kode)
    if (hasil === 'ok') {
      setStatus('verified')
      setPesanSalah('')
      setLiveText('Kode terverifikasi.')
      bunyiBerhasil()
      return
    }
    if (hasil === 'error') {
      // Bukan kode salah (429/server/jaringan/kedaluwarsa): percobaan
      // tidak berkurang, tidak terkunci, tanpa bunyi/guncang penolakan,
      // dan kode tetap terisi supaya bisa dicoba lagi apa adanya.
      const teks = pesan || 'Kode verifikasi belum dapat diproses. Periksa kembali atau kirim kode baru.'
      setPesanSalah(teks)
      setLiveText(teks)
      setStatus('idle')
      terkunciRef.current = false
      inputRef.current?.focus()
      return
    }
    bunyiDitolak()
    guncang()
    const tersisa = percobaanTersisa - 1
    setPercobaanTersisa(tersisa)
    if (tersisa <= 0) {
      const teks = 'Terlalu banyak percobaan. Kirim kode baru untuk mencoba lagi.'
      setPesanSalah(teks)
      setLiveText(teks)
      setStatus('locked')
      return
    }
    const teks = `Kode salah, ${tersisa} kali percobaan lagi.`
    setPesanSalah(teks)
    setLiveText(teks)
    setStatus('wrong')
    clearTimerRef.current = setTimeout(() => {
      setCode('')
      setStatus('idle')
      terkunciRef.current = false
      inputRef.current?.focus()
    }, 650)
  }

  function handleChange(value: string) {
    if (terkunciRef.current || status === 'locked' || status === 'verified') return
    const digits = value.replace(/\D/g, '').slice(0, 6)
    if (digits === code) return
    if (digits.length > code.length) {
      bunyiKlik(0.3 + digits.length * 0.1)
      setPops((current) => current.map((pop, index) => (index >= code.length && index < digits.length ? pop + 1 : pop)))
    } else {
      bunyiKlik(0.15)
    }
    if (pesanSalah) setPesanSalah('')
    setCode(digits)
    if (digits.length === 6) void verify(digits)
  }

  async function handleResend() {
    if (resendPending || cooldown > 0 || status === 'checking' || status === 'verified') return
    setResendPending(true)
    bunyiKlik(0.5)
    try {
      const hasil = await onResend()
      if (hasil.ok) {
        if (clearTimerRef.current) clearTimeout(clearTimerRef.current)
        terkunciRef.current = false
        setCode('')
        setStatus('idle')
        setPercobaanTersisa(MAKS_PERCOBAAN)
        setPesanSalah('')
        setNotice(hasil.text)
        setLiveText(hasil.text)
        inputRef.current?.focus()
      } else {
        setPesanSalah(hasil.text)
        setLiveText(hasil.text)
      }
    } finally {
      setResendPending(false)
    }
  }

  function handleVerifyButton() {
    if (status === 'locked') {
      void handleResend()
      return
    }
    if (status !== 'idle') return
    bunyiKlik(0.5)
    if (code.length < 6) {
      guncang()
      const teks = 'Masukkan enam digit kode dari email.'
      setPesanSalah(teks)
      setLiveText(teks)
      inputRef.current?.focus()
      return
    }
    void verify(code)
  }

  function guncang() {
    setShaking(true)
    setTimeout(() => setShaking(false), 380)
  }

  const selAktif = Math.min(code.length, 5)
  const pesanTampil = pesanSalah || notice || 'Periksa kotak masuk dan folder spam.'

  return (
    <div className="auth-otp">
      <div className="auth-otp-head">
        <p className="auth-otp-sent">
          <span>Dikirim ke</span>
          <span className="auth-otp-email">{email}</span>
        </p>
        {cooldown > 0 ? (
          <span className="auth-otp-resend-wait" aria-label={`Kirim ulang tersedia dalam ${cooldown} detik`}>
            Kirim ulang {formatHitung(cooldown)}
          </span>
        ) : (
          <button
            className="auth-otp-resend"
            disabled={resendPending || status === 'checking' || status === 'verified'}
            onClick={() => void handleResend()}
            type="button"
          >
            {resendPending ? 'Mengirim…' : 'Kirim ulang'}
          </button>
        )}
      </div>

      <p
        className={`auth-otp-message${pesanSalah ? ' is-error' : ''}`}
        id="auth-otp-message"
        role={pesanSalah ? 'alert' : undefined}
      >
        {pesanTampil}
      </p>

      <div className="auth-otp-cells-wrap">
        <div
          aria-hidden="true"
          className={`auth-otp-cells${shaking ? ' is-shaking' : ''}`}
        >
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <span key={index} className="auth-otp-cell-slot">
              {index === 3 && <span className="auth-otp-dash" />}
              <span
                className={[
                  'auth-otp-cell',
                  index === selAktif && code.length < 6 && status === 'idle' ? 'is-active' : '',
                  index === selAktif && code.length < 6 && status === 'idle' && focused ? 'is-focused' : '',
                  status === 'wrong' || status === 'locked' ? 'is-wrong' : '',
                  status === 'verified' ? 'is-verified' : '',
                ].filter(Boolean).join(' ')}
                style={status === 'verified' ? { transitionDelay: `${index * 45}ms` } : undefined}
              >
                {code[index] ? (
                  <span className="auth-otp-digit" key={`${index}-${code[index]}-${pops[index]}`}>
                    {code[index]}
                  </span>
                ) : index === selAktif && code.length < 6 && status === 'idle' && focused ? (
                  <span className="auth-otp-caret" />
                ) : null}
              </span>
            </span>
          ))}
        </div>
        <input
          aria-describedby="auth-otp-message"
          aria-invalid={status === 'wrong' || status === 'locked' || undefined}
          aria-label="Kode verifikasi"
          autoComplete="one-time-code"
          className="auth-otp-input"
          disabled={status === 'locked' || status === 'verified'}
          inputMode="numeric"
          name="otp"
          onBlur={() => setFocused(false)}
          onChange={(event) => handleChange(event.target.value)}
          onFocus={() => setFocused(true)}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && !terkunciRef.current && status === 'idle') {
              setCode('')
              if (pesanSalah) setPesanSalah('')
            }
          }}
          ref={inputRef}
          type="text"
          value={code}
        />
      </div>

      <button
        aria-disabled={status === 'idle' && code.length < 6 ? true : undefined}
        className={`auth-submit auth-otp-submit${status === 'verified' ? ' is-verified' : ''}${status === 'idle' && code.length < 6 ? ' is-waiting' : ''}`}
        disabled={status === 'checking' || status === 'verified' || (status === 'locked' && (cooldown > 0 || resendPending))}
        onClick={handleVerifyButton}
        type="button"
      >
        {status === 'checking' ? (
          <><LoaderCircle aria-hidden="true" className="auth-spinner" /> Memeriksa</>
        ) : status === 'verified' ? (
          <><Check aria-hidden="true" /> Terverifikasi</>
        ) : status === 'locked' ? (
          cooldown > 0 ? `Kirim kode baru (${formatHitung(cooldown)})` : 'Kirim kode baru'
        ) : (
          'Verifikasi'
        )}
      </button>

      <span aria-live="polite" className="auth-sr-only">{liveText}</span>
    </div>
  )
}
