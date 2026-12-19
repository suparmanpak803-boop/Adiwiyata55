'use client'

// Komponen global berat yang tidak perlu ikut JS awal beranda publik
// (audit 20 Des 2026 #8): maskot Magi melayang dan panduan pengunjung
// dimuat sebagai chunk terpisah sesudah halaman interaktif. Keduanya
// elemen melayang, jadi tampil sesaat lebih lambat tidak menggeser isi.
// Di berkas yang sama: jeda animasi dekoratif tak berujung yang sedang
// di luar viewport / tab tersembunyi (audit #31), tanpa mengubah
// globals.css yang besar.
import dynamic from 'next/dynamic'
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

const MagiMelayang = dynamic(
  () => import('@/components/adiwiyata/magi-melayang').then((m) => m.MagiMelayang),
  { ssr: false },
)
const PanduanPengunjung = dynamic(
  () => import('@/components/panduan/panduan-pengunjung').then((m) => m.PanduanPengunjung),
  { ssr: false },
)

// Kelas dekoratif beranimasi infinite yang dikenal di globals.css /
// adiwiyata.css. Hanya elemen ini yang diamati; spinner dan caret
// sengaja tidak dijeda karena menandakan proses yang sedang berjalan.
const SELEKTOR_ANIMASI_DEKORATIF =
  '.adi-marquee-track,.bak-ribbon-track,.home-marquee span,.hero-logo,.hero-logo-ring,.hero-logo-img,.hero-magi,.education-art-logo,.education-callout-mark,.education-empty-icon,.bento-icon'

function useJedaAnimasiLuarViewport() {
  const pathname = usePathname()
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    let observer: IntersectionObserver | null = null
    // Tunggu render rute selesai; pemindaian sekali per rute, bukan
    // MutationObserver terus-menerus yang membebani HP kelas A22.
    const timer = window.setTimeout(() => {
      const elemen = document.querySelectorAll<HTMLElement>(SELEKTOR_ANIMASI_DEKORATIF)
      if (!elemen.length) return
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            ;(entry.target as HTMLElement).style.animationPlayState = entry.isIntersecting
              ? ''
              : 'paused'
          }
        },
        { rootMargin: '80px' },
      )
      elemen.forEach((el) => observer?.observe(el))
    }, 600)
    // Tab tersembunyi: jeda semua animasi CSS/WAAPI, lanjutkan hanya
    // yang memang berjalan sebelum dijeda.
    let dijeda: Animation[] = []
    const onVisibility = () => {
      if (document.hidden) {
        dijeda = document
          .getAnimations()
          .filter((a) => a.playState === 'running')
        dijeda.forEach((a) => a.pause())
      } else {
        dijeda.forEach((a) => a.play())
        dijeda = []
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.clearTimeout(timer)
      observer?.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      dijeda.forEach((a) => a.play())
    }
  }, [pathname])
}

export function LazyGlobal() {
  useJedaAnimasiLuarViewport()
  return (
    <>
      <MagiMelayang />
      <PanduanPengunjung />
    </>
  )
}
