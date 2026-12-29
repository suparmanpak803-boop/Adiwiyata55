'use client'

// Gerak global root layout tanpa mengimpor motion/lenis secara statis
// (usul Antigravity 29 Des 2026): beranda tamu (/) tidak mengunduh
// keduanya sama sekali. Lenis dimuat dinamis hanya di rute lain dan
// hanya bila pengguna tidak meminta reduced-motion; bilah progres
// gulir memakai pendengar scroll biasa + transform.

import { useEffect, useRef, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'

const TANPA_LENIS = ['/game', '/sign-in', '/sign-up', '/forgot-password', '/reset-password']

function LenisRunner() {
  const pathname = usePathname()
  useEffect(() => {
    if (pathname === '/' || TANPA_LENIS.some((p) => pathname?.startsWith(p))) return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let lenis: { raf: (time: number) => void; destroy: () => void } | null = null
    let raf = 0
    let dibatalkan = false
    let previousScrollBehavior = ''

    const stop = () => {
      cancelAnimationFrame(raf)
      lenis?.destroy()
      lenis = null
      document.documentElement.style.scrollBehavior = previousScrollBehavior
    }

    const start = async () => {
      if (lenis || media.matches) return
      const { default: Lenis } = await import('lenis')
      if (dibatalkan || media.matches) return
      previousScrollBehavior = document.documentElement.style.scrollBehavior
      document.documentElement.style.scrollBehavior = 'auto'
      lenis = new Lenis({ duration: 0.8, smoothWheel: true, syncTouch: false })
      const loop = (time: number) => {
        lenis?.raf(time)
        raf = requestAnimationFrame(loop)
      }
      raf = requestAnimationFrame(loop)
    }

    const sync = () => {
      if (media.matches) stop()
      else void start()
    }

    sync()
    media.addEventListener('change', sync)
    return () => {
      dibatalkan = true
      media.removeEventListener('change', sync)
      stop()
    }
  }, [pathname])
  return null
}

/** Bilah progres gulir dekoratif. Tidak tampil di beranda tamu, game,
 *  dan halaman masuk/daftar/pemulihan. */
export function ScrollProgress() {
  const pathname = usePathname()
  const ref = useRef<HTMLDivElement>(null)
  const hidden =
    pathname == null ||
    pathname === '/' ||
    pathname.startsWith('/game') ||
    pathname.startsWith('/sign-in') ||
    pathname.startsWith('/sign-up') ||
    pathname.startsWith('/forgot-password') ||
    pathname.startsWith('/reset-password')

  useEffect(() => {
    if (hidden) return
    let raf = 0
    const update = () => {
      raf = 0
      const elemen = ref.current
      if (!elemen) return
      const maks = document.documentElement.scrollHeight - window.innerHeight
      const rasio = maks > 0 ? Math.min(1, Math.max(0, window.scrollY / maks)) : 0
      elemen.style.transform = `scaleX(${rasio})`
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [hidden, pathname])

  if (hidden) return null
  return <div ref={ref} className="anim-scroll-progress" style={{ transform: 'scaleX(0)' }} aria-hidden="true" />
}

export function SiteMotion({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <LenisRunner />
    </>
  )
}
