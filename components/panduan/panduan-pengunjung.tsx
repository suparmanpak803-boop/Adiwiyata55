'use client'

// Panduan pengunjung baru: tombol bantuan bulat di kiri bawah (berlawanan
// sudut dari Magi yang bawaannya kanan bawah), kartu sudut pembuka
// otomatis sekali untuk pengunjung pertama, dan popup lima langkah yang
// dimuat malas. Hanya tampil di rute publik (beranda, /adiwiyata,
// /edukasi, /privasi) — bukan leaderboard, laporan, dashboard sesudah
// masuk, game, admin, auth, atau halaman 404. Flag localStorage
// panduan-adiwiyata-v1 memastikan kartu sudut hanya tampil sekali;
// keberadaan flag ini disebut di popup panduan dan perlu disebut
// juga di Kebijakan Privasi (wilayah halaman privasi).

import { useCallback, useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import { CircleHelp, Leaf, X } from 'lucide-react'
import './panduan.css'

const PanduanPopup = dynamic(() => import('./panduan-popup'), { ssr: false })

const KUNCI_FLAG = 'panduan-adiwiyata-v1'
// Lapisan lain yang sedang terbuka (lightbox foto, pencarian, drawer,
// dialog edukasi/struktur/Magi, panel tanggal, overlay laporan):
// tombol bantuan dan kartu sudut panduan sembunyi selama lapisan
// itu terbuka supaya tidak menimpa isinya di HP.
const SELEKTOR_OVERLAY =
  'dialog[open], [aria-modal="true"], .adi-lightbox, .adi-search-scrim, .drawer-scrim, .notice-backdrop, .lap-overlay, .pohon-dialog-lapisan, .upd-backdrop, .dp-panel'

function adaOverlayLain(): boolean {
  return [...document.querySelectorAll(SELEKTOR_OVERLAY)].some(
    (el) => !el.closest('.panduan-latar'),
  )
}
// Daftar izinkan rute publik saja. Rute lain (leaderboard, laporan,
// laporan-kader, game, admin, auth, 404, dan halaman sesudah masuk)
// tidak mendapat tombol/kartu panduan pengunjung baru.
function halamanPublik(pathname: string): boolean {
  return (
    pathname === '/' ||
    pathname === '/adiwiyata' ||
    pathname.startsWith('/adiwiyata/') ||
    pathname === '/edukasi' ||
    pathname === '/privasi'
  )
}

export function PanduanPengunjung() {
  const pathname = usePathname()
  const tampil = halamanPublik(pathname)
  const [popupBuka, setPopupBuka] = useState(false)
  const [kartuSudut, setKartuSudut] = useState(false)
  const [pengumuman, setPengumuman] = useState('')
  const [overlayLain, setOverlayLain] = useState(false)
  const sudahDijadwalkan = useRef(false)

  const bukaPopup = useCallback((pembuka: HTMLElement | null) => {
    void pembuka
    setKartuSudut(false)
    setPopupBuka(true)
  }, [])

  const tutupPopup = useCallback(() => {
    setPopupBuka(false)
    // Tombol bantuan tidak dirender selama popup terbuka, jadi fokus
    // dikembalikan sesudah ia muncul lagi (bukan ke elemen lama).
    requestAnimationFrame(() => {
      document.querySelector<HTMLElement>('.panduan-bantuan')?.focus()
    })
  }, [])

  // Sembunyi saat overlay lain terbuka, muncul lagi sesudahnya.
  useEffect(() => {
    if (!tampil) return
    let bingkai = 0
    const periksa = () => {
      cancelAnimationFrame(bingkai)
      bingkai = requestAnimationFrame(() => setOverlayLain(adaOverlayLain()))
    }
    periksa()
    // Hanya periksa ulang bila mutasinya menyentuh calon overlay,
    // supaya animasi/CountUp halaman tidak memicu pemindaian terus.
    const pengamat = new MutationObserver((catatan) => {
      const relevan = catatan.some((c) => {
        // Atribut open/aria-modal/class bisa menghilangkan overlay
        // tanpa menghapus elemennya, jadi selalu periksa ulang.
        if (c.type === 'attributes') return true
        return [...c.addedNodes, ...c.removedNodes].some(
          (n) =>
            n instanceof Element &&
            (n.matches(SELEKTOR_OVERLAY) || n.querySelector(SELEKTOR_OVERLAY)),
        )
      })
      if (relevan) periksa()
    })
    pengamat.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['open', 'class', 'aria-modal'],
    })
    return () => {
      cancelAnimationFrame(bingkai)
      pengamat.disconnect()
    }
  }, [tampil, pathname])

  // Pembuka otomatis pengunjung pertama: sekitar 4 detik sesudah halaman
  // publik dimuat, hanya bila belum ada flag dan tidak ada dialog lain
  // terbuka. Storage terblokir berarti lewati pembuka otomatis.
  useEffect(() => {
    if (!tampil || sudahDijadwalkan.current) return
    sudahDijadwalkan.current = true
    let timer: ReturnType<typeof setTimeout> | null = null
    let berhenti = false
    const cobaTampil = (sisaCoba: number) => {
      if (berhenti) return
      if (adaOverlayLain() || document.querySelector('.panduan-latar')) {
        if (sisaCoba > 0) timer = setTimeout(() => cobaTampil(sisaCoba - 1), 1500)
        return
      }
      try {
        if (window.localStorage.getItem(KUNCI_FLAG)) return
        window.localStorage.setItem(KUNCI_FLAG, '1')
      } catch {
        return
      }
      setKartuSudut(true)
      setPengumuman('Baru di sini? Lihat cara situs ini bekerja dalam 5 langkah singkat.')
    }
    timer = setTimeout(() => cobaTampil(20), 4000)
    return () => {
      berhenti = true
      if (timer) clearTimeout(timer)
    }
  }, [tampil])

  if (!tampil) return null

  return (
    <>
      {!overlayLain && !popupBuka && (
      <button
        aria-label="Cara menggunakan situs"
        className="panduan-bantuan"
        onClick={(event) => bukaPopup(event.currentTarget)}
        type="button"
      >
        <CircleHelp aria-hidden="true" />
        <span className="panduan-bantuan-label">Cara menggunakan situs</span>
      </button>
      )}
      {kartuSudut && !popupBuka && !overlayLain && (
        <div className="panduan-sudut">
          <span className="panduan-sudut-ikon" aria-hidden="true"><Leaf /></span>
          <div className="panduan-sudut-isi">
            <p>Baru di sini? Lihat cara situs ini bekerja dalam 5 langkah singkat.</p>
            <button
              className="panduan-sudut-utama"
              onClick={(event) => bukaPopup(event.currentTarget)}
              type="button"
            >
              Tunjukkan caranya
            </button>
          </div>
          <button
            aria-label="Tutup ajakan panduan"
            className="panduan-sudut-tutup"
            onClick={() => setKartuSudut(false)}
            type="button"
          >
            <X aria-hidden="true" />
          </button>
        </div>
      )}
      <span aria-live="polite" className="sr-only">{pengumuman}</span>
      {popupBuka && <PanduanPopup onTutup={tutupPopup} />}
    </>
  )
}
