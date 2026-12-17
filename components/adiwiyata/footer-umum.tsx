'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowRight } from 'lucide-react'
import { AdiwiyataLogoMark } from '@/components/adiwiyata/logo-mark'

// Footer bersama untuk semua halaman yang belum punya footer sendiri.
// Beranda portal (/) sudah punya .site-footer, /adiwiyata/* sudah punya
// .adi-footer, dan /edukasi sudah punya .education-footer, jadi ketiganya
// tidak ditumpuk footer kedua. /game tidak mendapat footer atas permintaan
// user, begitu juga halaman yang berhubungan dengan login (/sign-in,
// /sign-up, /forgot-password, /reset-password).
const TANPA_FOOTER = ['/sign-in', '/sign-up', '/forgot-password', '/reset-password', '/leaderboard', '/laporan-kader']

const TAUTAN_FOOTER: { label: string; href: string }[] = [
  { label: 'Beranda', href: '/adiwiyata' },
  { label: 'Tentang Kami', href: '/adiwiyata/tentang' },
  { label: 'Profil', href: '/adiwiyata/profil' },
  { label: 'Program & Kegiatan', href: '/adiwiyata/program' },
  { label: 'Kader & Dokumentasi', href: '/adiwiyata/dokumentasi' },
  { label: 'Struktur Petugas Adiwiyata', href: '/adiwiyata/struktur' },
  { label: 'Artikel & Berita', href: '/adiwiyata/publikasi' },
  { label: 'Dokumen & Arsip', href: '/adiwiyata/dokumen' },
  { label: 'Video Edukasi', href: '/edukasi' },
  { label: 'Portal Adiwiyata', href: '/' },
  { label: 'Kebijakan Privasi', href: '/privasi' },
]

export function FooterUmum() {
  const pathname = usePathname()
  if (
    pathname === '/' ||
    pathname === '/edukasi' ||
    pathname.startsWith('/adiwiyata') ||
    pathname.startsWith('/game') ||
    TANPA_FOOTER.some((p) => pathname === p || pathname.startsWith(p + '/'))
  ) {
    return null
  }
  return (
    <footer className="ft-footer">
      <div className="ft-main">
        <div className="ft-brand">
          <div className="ft-brand-lockup">
            <a
              className="ft-brand-mark"
              href="/adiwiyata-logo.png"
              target="_blank"
              rel="noreferrer"
              aria-label="Lihat logo Adiwiyata di tab baru"
            >
              <AdiwiyataLogoMark />
            </a>
            <Link href="/adiwiyata" aria-label="Adiwiyata 55, beranda">
              <span className="ft-brand-name">
                <strong>
                  Adiwiyata <i>55</i>
                </strong>
                <small>SMAN 55 JAKARTA</small>
              </span>
            </Link>
          </div>
          <p>Adiwiyata SMAN 55 Jakarta: Sekolah Peduli dan Berbudaya Lingkungan.</p>
          <p className="ft-quote">Bumi ini kita pinjam dari generasi mendatang.</p>
        </div>
        <nav className="ft-nav" aria-label="Navigasi footer Adiwiyata">
          <span className="ft-nav-title">Navigasi</span>
          <ul>
            {TAUTAN_FOOTER.map((item) => (
              <li key={item.href}>
                <Link href={item.href}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <address className="ft-contact">
          <span className="ft-nav-title">Kontak</span>
          <p>
            Jl. Potlot II No. 2, RT.2/RW.3, Duren Tiga, Kec. Pancoran, Kota Jakarta
            Selatan, DKI Jakarta 12760
          </p>
          <a href="tel:+62217996120">(021) 7996120</a>
          <a href="mailto:sman55jaksel@gmail.com">sman55jaksel@gmail.com</a>
        </address>
      </div>
      <div className="ft-bottom">
        <p>© 2026 Adiwiyata SMAN 55 Jakarta</p>
        <Link href="/">
          Kembali ke portal Adiwiyata <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </footer>
  )
}
