'use client'

import { useEffect, type RefObject } from 'react'

const PEMILIH_FOKUS =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Kurung fokus untuk drawer/lightbox (sisa audit menu 17 Des 2026):
 * saat aktif, fokus pindah ke elemen pertama di dalam wadah, Tab
 * berputar di dalam wadah, dan saat ditutup fokus kembali ke elemen
 * yang membuka. Escape tetap ditangani pemanggil.
 */
export function useKurungFokus(aktif: boolean, wadahRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!aktif) return
    const wadah = wadahRef.current
    if (!wadah) return
    const pembuka = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const elemenFokus = () =>
      Array.from(wadah.querySelectorAll<HTMLElement>(PEMILIH_FOKUS)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      )
    elemenFokus()[0]?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return
      const daftar = elemenFokus()
      if (!daftar.length) return
      const pertama = daftar[0]
      const terakhir = daftar[daftar.length - 1]
      if (event.shiftKey && document.activeElement === pertama) {
        event.preventDefault()
        terakhir.focus()
      } else if (!event.shiftKey && document.activeElement === terakhir) {
        event.preventDefault()
        pertama.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      pembuka?.focus()
    }
  }, [aktif, wadahRef])
}
