'use client'

// Animasi ringan tanpa motion/lenis untuk beranda tamu dan halaman
// publik (usul Antigravity 29 Des 2026): reveal memakai
// IntersectionObserver + transisi CSS, judul kata-per-kata memakai
// animasi CSS. Konten tampil utuh tanpa JavaScript (keadaan sembunyi
// hanya dipasang sesudah mount untuk elemen di bawah lipatan), dan
// prefers-reduced-motion mematikan semuanya.

import { useEffect, useRef, useState, type ReactNode } from 'react'

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return reduced
}

export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = usePrefersReducedMotion()
  const [tampil, setTampil] = useState(true)

  useEffect(() => {
    if (reduced || !ref.current || typeof IntersectionObserver === 'undefined') {
      setTampil(true)
      return
    }
    const elemen = ref.current
    // Hanya sembunyikan yang masih di bawah lipatan; yang sudah
    // terlihat tidak boleh berkedip.
    if (elemen.getBoundingClientRect().top < window.innerHeight) {
      setTampil(true)
      return
    }
    setTampil(false)
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setTampil(true)
          observer.disconnect()
        }
      },
      { rootMargin: '-40px' },
    )
    observer.observe(elemen)
    return () => observer.disconnect()
  }, [reduced])

  return (
    <div ref={ref} className={`${className ?? ''} adi-reveal-ringan${tampil ? ' adi-reveal-tampil' : ''}`}>
      {children}
    </div>
  )
}

/** Judul kata per kata versi CSS. Teks utuh ada di aria-label
 *  pembungkus (h1/h2 pemakai); kata-kata di sini aria-hidden. */
export function WordReveal({ text, className }: { text: string; className?: string }) {
  const words = text.split(/\s+/).filter(Boolean)
  return (
    <span className={className} aria-hidden="true">
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          className="adi-kata-naik"
          style={{ animationDelay: `${index * 55}ms` }}
        >
          {word}
          {index < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </span>
  )
}

/** Bilah progres kuis versi CSS: scaleX mengikuti nilai, transisi
 *  halus, mati di reduced-motion lewat CSS. */
export function ProgressFill({ ratio }: { ratio: number }) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0))
  return (
    <span
      className="adi-progress-fill"
      style={{ transform: `scaleX(${clamped})` }}
    />
  )
}
