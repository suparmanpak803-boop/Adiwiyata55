'use client'

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { TURNSTILE_SITE_KEY } from '@/lib/turnstile'

export type TurnstileStatus = 'loading' | 'ready' | 'error'
export type TurnstileWidgetHandle = { reset: () => void }

type TurnstileApi = {
  render: (
    element: HTMLElement,
    options: {
      sitekey: string
      theme?: 'light' | 'dark' | 'auto'
      callback?: (token: string) => void
      'expired-callback'?: () => void
      'error-callback'?: (errorCode: string) => void
    },
  ) => string
  reset: (widgetId?: string) => void
  remove: (widgetId?: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

// Pengawas: bila 12 detik setelah render tidak ada iframe Turnstile di
// dalam wadah dan belum ada token, widget dianggap gagal. Pernah
// terjadi (9 Des 2026): iframe sempat dimuat lalu dihapus Cloudflare
// tanpa error-callback yang cepat — tanpa pengawas, wadah kosong
// tanpa pesan apa pun.
// Perbaikan 9 Des 2026 (malam): kotak galat TIDAK lagi menggantikan
// wadah widget. Pernah terjadi widget tampil "Success!" sementara
// kotak galat "widget-tidak-muncul" juga tampil — dua keadaan yang
// bertentangan, dan login tetap berhasil. Sekarang wadah widget selalu
// tampil; galat hanya pemberitahuan di bawah wadah, dan hilang sendiri
// begitu iframe/token muncul (widget yang muncul belakangan menyembuhkan
// galat yang sempat tampil).
const WATCHDOG_MS = 12000

type TurnstileWidgetProps = {
  onToken: (token: string | null) => void
  onStatus: (status: TurnstileStatus) => void
}

// Widget Cloudflare Turnstile (mode Managed): tidak menampilkan puzzle
// bagi kebanyakan pengunjung; token diterbitkan otomatis setelah render.
// Bila widget gagal dimuat/dirender, komponen menampilkan pesan gagal +
// tombol "Coba lagi" di bawah wadah (9 Des 2026) — wadah widget tetap
// ada supaya widget yang muncul belakangan tetap terlihat dan galat
// bisa hilang sendiri.
// Kode galat Cloudflare (mis. 110200 = domain belum diizinkan,
// 110100/110110 = site key bermasalah, 300*/600* = tantangan gagal)
// ditangkap dari error-callback dan ditampilkan kecil agar bisa
// dilaporkan — retry tidak membantu untuk kode 110xxx (konfigurasi).
export const TurnstileWidget = forwardRef<TurnstileWidgetHandle, TurnstileWidgetProps>(
  function TurnstileWidget({ onToken, onStatus }, ref) {
    const containerRef = useRef<HTMLDivElement>(null)
    const widgetIdRef = useRef<string | null>(null)
    const tokenRef = useRef<string | null>(null)
    const failedRef = useRef(false)
    const [failed, setFailed] = useState(false)
    const [errorCode, setErrorCode] = useState<string | null>(null)
    const [attempt, setAttempt] = useState(0)

    useImperativeHandle(ref, () => ({
      reset() {
        if (widgetIdRef.current && window.turnstile) {
          try {
            window.turnstile.reset(widgetIdRef.current)
          } catch {
            // abaikan
          }
        }
        tokenRef.current = null
        onToken(null)
      },
    }))

    useEffect(() => {
      let cancelled = false
      let watchdog: ReturnType<typeof setInterval> | null = null

      function stopWatchdog() {
        if (watchdog) {
          clearInterval(watchdog)
          watchdog = null
        }
      }

      // Galat sembuh sendiri: begitu widget hidup (iframe ada) atau
      // token tiba, pemberitahuan galat dihapus.
      function clearError() {
        if (!failedRef.current) return
        failedRef.current = false
        setErrorCode(null)
        setFailed(false)
        onStatus('loading')
      }

      function fail(code: string) {
        if (cancelled) return
        stopWatchdog()
        // eslint-disable-next-line no-console
        console.error('[turnstile] widget gagal:', code)
        failedRef.current = true
        setErrorCode(code)
        setFailed(true)
        onStatus('error')
      }

      function startWatchdog() {
        const startedAt = Date.now()
        watchdog = setInterval(() => {
          if (cancelled || tokenRef.current) {
            stopWatchdog()
            return
          }
          // Widget hidup bila iframe-nya ada (menunggu token /
          // interaksi); bila iframe muncul belakangan, galat yang
          // sempat tampil dihapus.
          const hasIframe = !!containerRef.current?.querySelector('iframe')
          if (hasIframe) {
            clearError()
            return
          }
          if (Date.now() - startedAt >= WATCHDOG_MS) {
            fail('widget-tidak-muncul')
          }
        }, 1000)
      }

      function render() {
        if (cancelled || !containerRef.current || !window.turnstile) return
        try {
          widgetIdRef.current = window.turnstile.render(containerRef.current, {
            sitekey: TURNSTILE_SITE_KEY,
            theme: 'auto',
            callback: (token: string) => {
              if (cancelled) return
              tokenRef.current = token
              stopWatchdog()
              failedRef.current = false
              setErrorCode(null)
              setFailed(false)
              onToken(token)
              onStatus('ready')
            },
            'expired-callback': () => {
              if (cancelled) return
              tokenRef.current = null
              onToken(null)
            },
            'error-callback': (code: string) => {
              fail(code || 'tidak-diketahui')
            },
          })
          startWatchdog()
        } catch {
          fail('render-gagal')
        }
      }

      if (window.turnstile) {
        render()
        return () => {
          cancelled = true
          stopWatchdog()
        }
      }

      const existing = document.querySelector(`script[src="${SCRIPT_URL}"]`)
      if (existing) {
        existing.addEventListener('load', render, { once: true })
        existing.addEventListener('error', () => fail('skrip-gagal-dimuat'), { once: true })
      } else {
        const script = document.createElement('script')
        script.src = SCRIPT_URL
        script.async = true
        script.defer = true
        script.onload = render
        script.onerror = () => fail('skrip-gagal-dimuat')
        document.head.appendChild(script)
      }

      return () => {
        cancelled = true
        stopWatchdog()
        if (widgetIdRef.current && window.turnstile) {
          try {
            window.turnstile.remove(widgetIdRef.current)
          } catch {
            // abaikan
          }
        }
      }
      // onToken/onStatus stabil (setState); render ulang hanya saat
      // pengguna menekan "Coba lagi" (attempt berubah).
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [attempt])

    function handleRetry() {
      tokenRef.current = null
      onToken(null)
      failedRef.current = false
      setErrorCode(null)
      setFailed(false)
      onStatus('loading')
      setAttempt((value) => value + 1)
    }

    // Wadah widget selalu tampil; kotak galat hanya pemberitahuan di
    // bawahnya dan hilang sendiri saat widget hidup/token tiba.
    return (
      <>
        <div
          ref={containerRef}
          className="auth-turnstile"
          aria-label="Verifikasi keamanan Cloudflare Turnstile"
        />
        {failed && (
          <div className="auth-turnstile-error" role="alert">
            <p>Verifikasi keamanan belum bisa dimuat. Periksa koneksi lalu coba lagi.</p>
            <button type="button" className="auth-turnstile-retry" onClick={handleRetry}>
              Coba lagi
            </button>
            {errorCode && <p className="auth-turnstile-code">Kode: {errorCode}</p>}
          </div>
        )}
      </>
    )
  },
)
