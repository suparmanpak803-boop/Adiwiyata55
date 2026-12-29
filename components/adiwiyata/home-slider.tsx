'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { ArrowUpRight, Pause, Play } from 'lucide-react'
import { WordReveal } from '@/components/animasi-ringan'
import type { SliderPageData, SliderSlide } from '@/lib/slider/data'

export function HomeSlider({ slides, settings, preview = false, titleAsH1 = false }: SliderPageData & { preview?: boolean; titleAsH1?: boolean }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [touching, setTouching] = useState(false)
  const [documentActive, setDocumentActive] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(true)
  // Apakah perangkat punya kursor (mouse/trackpad)? Di HP layar sentuh
  // tidak ada hover: ketukan memicu mouseenter tiruan yang menempel,
  // sehingga autoplay berhenti selamanya setelah sekali ketuk.
  const [canHover, setCanHover] = useState(false)
  const [dijedaPengguna, setDijedaPengguna] = useState(false)
  const pointerStart = useRef<number | null>(null)
  const count = slides.length
  const current = count ? slides[Math.min(activeIndex, count - 1)] : null
  // Jeda saat hover/fokus hanya berlaku di perangkat berkursor; di HP
  // sentuhan sudah dijeda lewat `touching` selama jari menempel.
  const automatic = count > 1 && settings.autoplay && !dijedaPengguna && !reducedMotion && !(canHover && hovered) && !touching && documentActive

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const hoverQuery = window.matchMedia('(hover: hover)')
    const updateMotion = () => setReducedMotion(motion.matches)
    const updateHover = () => setCanHover(hoverQuery.matches)
    const updateVisibility = () => setDocumentActive(!document.hidden)
    updateMotion()
    updateHover()
    updateVisibility()
    motion.addEventListener('change', updateMotion)
    hoverQuery.addEventListener('change', updateHover)
    document.addEventListener('visibilitychange', updateVisibility)
    return () => {
      motion.removeEventListener('change', updateMotion)
      hoverQuery.removeEventListener('change', updateHover)
      document.removeEventListener('visibilitychange', updateVisibility)
    }
  }, [])

  useEffect(() => {
    setActiveIndex(0)
  }, [slides.length, settings.autoplay])

  // Bilah progres murni CSS (scaleX), bukan state: interval 80ms lama
  // me-render ulang seluruh slider 12,5x/detik di HP. Di sini cukup
  // satu timeout untuk pindah slide; jeda hover/sentuh menghentikan
  // timeout dan membekukan animasi CSS lewat kelas is-paused.
  const durationMs = Math.max(2, Math.min(15, settings.intervalDetik)) * 1000
  useEffect(() => {
    if (!automatic) return
    const timer = window.setTimeout(() => {
      setActiveIndex((index) => (index + 1) % count)
    }, durationMs)
    return () => window.clearTimeout(timer)
  }, [automatic, activeIndex, count, durationMs])

  const goTo = useCallback((index: number) => {
    if (!count) return
    setActiveIndex((index + count) % count)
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
          {/* Tahap 2 performa (28 Des 2026): gambar slider adalah LCP
              beranda. Di HP cukup lebar 640px kualitas 62 (di balik
              scrim dan judul besar, tetap tajam di A22), slide pertama
              prioritas tinggi, slide berikutnya tidak berebut jaringan. */}
          <Image
            src={current.imageUrl}
            alt={current.altText}
            fill
            sizes="(max-width: 700px) 640px, 1240px"
            quality={62}
            priority={activeIndex === 0}
            fetchPriority={activeIndex === 0 ? 'high' : 'low'}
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
            {/* Judul masuk kata per kata tiap slide berganti (animasi c):
                bingkai sudah key={current.id} sehingga WordReveal
                me-mount ulang tiap slide; key di sini pengaman tambahan.
                aria-label di h1/h2 menjaga screen reader membaca
                kalimat utuh (kata-kata WordReveal aria-hidden). */}
            {current.judul && (titleAsH1 ? <h1 aria-label={current.judul}><WordReveal key={current.id} text={current.judul} /></h1> : <h2 aria-label={current.judul}><WordReveal key={current.id} text={current.judul} /></h2>)}
            {current.deskripsi && <p>{current.deskripsi}</p>}
            <div className="home-slider-cta-row">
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
                  <Image src={slide.imageUrl} alt="" fill sizes="(max-width: 700px) 96px, 152px" quality={50} loading="lazy" fetchPriority="low" className="home-slider-card-image" />
                  <span className="home-slider-card-text">
                    <span className="home-slider-card-name">{slide.judul ?? `Slide ${((activeIndex + offset + 1) % count) + 1}`}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
          {count > 1 && (
            <div className="home-slider-bottom">
              {settings.autoplay && !reducedMotion && <div className={`home-slider-track${automatic ? '' : ' is-paused'}`} aria-hidden="true"><span key={activeIndex} style={{ animationDuration: `${durationMs}ms` }} /></div>}
              {settings.autoplay && !reducedMotion && <button type="button" className="home-slider-pause" aria-label={dijedaPengguna ? 'Putar slider otomatis' : 'Jeda slider otomatis'} aria-pressed={dijedaPengguna} onClick={() => setDijedaPengguna((v) => !v)}>{dijedaPengguna ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}</button>}
              <span className="home-slider-num" aria-hidden="true">{slideNumber}</span>
            </div>
          )}
          <span className="sr-only">Slide {activeIndex + 1} dari {count}{current.judul ? `: ${current.judul}` : ''}</span>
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
  return <a className="home-slider-cta adi-riak" href={slide.ctaUrl} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
    {slide.ctaTeks}<ArrowUpRight aria-hidden="true" />
  </a>
}
