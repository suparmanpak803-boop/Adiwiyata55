'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react'
import type { SliderPageData, SliderSlide } from '@/lib/slider/data'

export function HomeSlider({ slides, settings, preview = false, titleAsH1 = false }: SliderPageData & { preview?: boolean; titleAsH1?: boolean }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [progress, setProgress] = useState(0)
  const [playing, setPlaying] = useState(settings.autoplay)
  const [hovered, setHovered] = useState(false)
  const [touching, setTouching] = useState(false)
  const [documentActive, setDocumentActive] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(true)
  const pointerStart = useRef<number | null>(null)
  const count = slides.length
  const current = count ? slides[Math.min(activeIndex, count - 1)] : null
  const automatic = count > 1 && playing && !reducedMotion && !hovered && !touching && documentActive

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updateMotion = () => setReducedMotion(motion.matches)
    const updateVisibility = () => setDocumentActive(!document.hidden)
    updateMotion()
    updateVisibility()
    motion.addEventListener('change', updateMotion)
    document.addEventListener('visibilitychange', updateVisibility)
    return () => {
      motion.removeEventListener('change', updateMotion)
      document.removeEventListener('visibilitychange', updateVisibility)
    }
  }, [])

  useEffect(() => {
    setActiveIndex(0)
    setProgress(0)
    setPlaying(settings.autoplay)
  }, [slides.length, settings.autoplay])

  useEffect(() => {
    if (!automatic) return
    const duration = Math.max(2, Math.min(15, settings.intervalDetik)) * 1000
    const startedAt = performance.now()
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - startedAt
      const nextProgress = Math.min(100, (elapsed / duration) * 100)
      setProgress(nextProgress)
      if (elapsed >= duration) {
        setProgress(0)
        setActiveIndex((index) => (index + 1) % count)
      }
    }, 80)
    return () => window.clearInterval(timer)
  }, [automatic, activeIndex, count, settings.intervalDetik])

  const goTo = useCallback((index: number) => {
    if (!count) return
    setActiveIndex((index + count) % count)
    setProgress(0)
  }, [count])

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      goTo(activeIndex - 1)
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      goTo(activeIndex + 1)
    }
  }

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'touch') return
    pointerStart.current = event.clientX
    setTouching(true)
  }

  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    if (pointerStart.current !== null) {
      const distance = event.clientX - pointerStart.current
      if (Math.abs(distance) > 48) goTo(activeIndex + (distance < 0 ? 1 : -1))
    }
    pointerStart.current = null
    setTouching(false)
  }

  const onPointerCancel = () => {
    pointerStart.current = null
    setTouching(false)
  }

  // Kartu di kanan menampilkan 4 slide berikutnya (melingkar), seperti
  // slider Globe Express di video referensi. Kartu ke-4 mengintip di tepi.
  const nextSlides = count > 1 ? Array.from({ length: 4 }, (_, offset) => slides[(activeIndex + offset + 1) % count]) : []
  // Nomor slide 2 digit ("01") seperti di video referensi.
  const slideNumber = String(Math.min(activeIndex, count - 1) + 1).padStart(2, '0')

  return (
    <section
      className={`home-slider${preview ? ' home-slider-preview' : ''}`}
      aria-label={preview ? 'Pratinjau slider beranda' : 'Sorotan Adiwiyata'}
      aria-roledescription="carousel"
      tabIndex={0}
      data-transition={settings.transisi}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHovered(false) }}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    >
      {current ? (
        <div className="home-slider-frame" key={current.id}>
          <Image
            src={current.imageUrl}
            alt={current.altText}
            fill
            sizes="(max-width: 700px) 100vw, 1240px"
            priority={activeIndex === 0}
            className="home-slider-image"
          />
          <div className="home-slider-overlay" />
          {/* Garis emas di atas: progres keseluruhan (slide ke-n dari total). */}
          {count > 1 && (
            <div className="home-slider-topbar" aria-hidden="true">
              <span style={{ width: `${((Math.min(activeIndex, count - 1) + 1) / count) * 100}%` }} />
            </div>
          )}
          <div className="home-slider-copy">
            <span className="home-slider-kicker">SEKOLAH ADIWIYATA</span>
            {current.judul && (titleAsH1 ? <h1>{current.judul}</h1> : <h2>{current.judul}</h2>)}
            {current.deskripsi && <p>{current.deskripsi}</p>}
            <div className="home-slider-cta-row">
              {/* Tombol putar/jeda emas di samping CTA, seperti titik emas +
                  tombol "Discover location" di video referensi. */}
              {count > 1 && (
                <button
                  type="button"
                  className="home-slider-play"
                  aria-label={reducedMotion ? 'Autoplay dinonaktifkan sesuai preferensi gerak' : playing ? 'Jeda autoplay' : 'Putar autoplay'}
                  aria-pressed={playing && !reducedMotion}
                  disabled={reducedMotion}
                  onClick={() => { setPlaying((value) => !value); setProgress(0) }}
                >
                  {playing && !reducedMotion ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
                </button>
              )}
              {current.ctaTeks && current.ctaUrl && <CtaLink slide={current} />}
            </div>
          </div>
          {/* Kartu slide berikutnya (pengganti titik-titik lama). Pengaturan
              tampilDots di admin kini mengendalikan baris kartu ini. */}
          {count > 1 && settings.tampilDots && (
            <div className="home-slider-cards" role="group" aria-label="Pilih slide">
              {nextSlides.map((slide, offset) => (
                <button
                  key={slide.id}
                  type="button"
                  className={`home-slider-card${offset === 3 ? ' is-peek' : ''}`}
                  aria-label={`Tampilkan slide: ${slide.judul ?? `slide ${((activeIndex + offset + 1) % count) + 1}`}`}
                  onClick={() => goTo(activeIndex + offset + 1)}
                >
                  <Image src={slide.imageUrl} alt="" fill sizes="(max-width: 700px) 96px, 152px" className="home-slider-card-image" />
                  <span className="home-slider-card-text">
                    <span className="home-slider-card-name">{slide.judul ?? `Slide ${((activeIndex + offset + 1) % count) + 1}`}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
          {count > 1 && (
            <div className="home-slider-bottom">
              {settings.tampilPanah && (
                <div className="home-slider-arrows">
                  <button type="button" aria-label="Slide sebelumnya" onClick={() => goTo(activeIndex - 1)}><ArrowLeft aria-hidden="true" /></button>
                  <button type="button" aria-label="Slide berikutnya" onClick={() => goTo(activeIndex + 1)}><ArrowRight aria-hidden="true" /></button>
                </div>
              )}
              {automatic && <div className="home-slider-track" aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>}
              <span className="home-slider-num" aria-hidden="true">{slideNumber}</span>
            </div>
          )}
          <span className="sr-only" aria-live="polite" aria-atomic="true">Slide {activeIndex + 1} dari {count}{current.judul ? `: ${current.judul}` : ''}</span>
        </div>
      ) : (
        <div className="home-slider-empty">
          <span className="home-slider-empty-mark" aria-hidden="true"><span /><span /><span /></span>
          <span className="home-slider-kicker">ADIWIYATA · SMAN 55 JAKARTA</span>
          {titleAsH1 ? <h1>Adiwiyata SMAN 55 Jakarta</h1> : <h2>Selamat datang</h2>}
          <p>Bersama merawat lingkungan sekolah, satu kebiasaan baik setiap hari.</p>
        </div>
      )}
    </section>
  )
}

function CtaLink({ slide }: { slide: SliderSlide }) {
  if (!slide.ctaUrl || !slide.ctaTeks) return null
  const external = /^https?:\/\//i.test(slide.ctaUrl)
  const internal = slide.ctaUrl.startsWith('/') && !slide.ctaUrl.startsWith('//')
  if (!external && !internal) return null
  return <a className="home-slider-cta" href={slide.ctaUrl} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
    {slide.ctaTeks}<ArrowUpRight aria-hidden="true" />
  </a>
}
