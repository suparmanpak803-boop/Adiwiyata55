import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Fredoka, Lora, Nunito, Oswald, Plus_Jakarta_Sans } from 'next/font/google'
import Script from 'next/script'
import { ScrollProgress, SiteMotion } from '@/components/animations'
import { MagiMelayang } from '@/components/adiwiyata/magi-melayang'
import { PanduanPengunjung } from '@/components/panduan/panduan-pengunjung'
import { FooterUmum } from '@/components/adiwiyata/footer-umum'
import PwaRegister from '@/components/pwa-register'
import './globals.css'

// Font situs + game (next/font/google, subset latin). Nama variable di
// bawah adalah kontrak dengan gaya game: --font-display (judul situs),
// --font-sans (isi situs), --font-game-display (judul game),
// --font-game-sans (isi game), --font-condensed (judul slider, Oswald).
// Nilai fallback ada di app/globals.css.
const fontDisplay = Lora({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-display' })
const fontSans = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], variable: '--font-sans' })
const fontGameDisplay = Fredoka({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-game-display' })
const fontGameSans = Nunito({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], variable: '--font-game-sans' })
const fontCondensed = Oswald({ subsets: ['latin'], weight: ['300', '500', '600', '700'], variable: '--font-condensed' })

export const metadata: Metadata = {
  metadataBase: new URL('https://www.adiwiyata55jkt.my.id'),
  title: {
    default: 'Adiwiyata SMAN 55 Jakarta',
    template: '%s | Adiwiyata SMAN 55 Jakarta',
  },
  description: 'Situs program Adiwiyata SMAN 55 Jakarta: pantau pemilahan sampah, ikuti program lingkungan, tonton video edukasi, dan telusuri arsip kegiatan warga sekolah.',
  keywords: ['Adiwiyata SMAN 55', 'SMAN 55 Jakarta', 'sekolah adiwiyata', 'pilah sampah', 'bank sampah sekolah', 'edukasi lingkungan'],
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    url: 'https://www.adiwiyata55jkt.my.id',
    siteName: 'Adiwiyata SMAN 55 Jakarta',
    title: 'Adiwiyata SMAN 55 Jakarta',
    description: 'Situs program Adiwiyata SMAN 55 Jakarta: pantau pemilahan sampah, ikuti program lingkungan, tonton video edukasi, dan telusuri arsip kegiatan warga sekolah.',
    images: [{ url: '/adiwiyata-logo.png', width: 640, height: 640, alt: 'Logo Adiwiyata SMAN 55 Jakarta' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Adiwiyata SMAN 55 Jakarta',
    description: 'Situs program Adiwiyata SMAN 55 Jakarta: pantau pemilahan sampah, ikuti program lingkungan, tonton video edukasi, dan telusuri arsip kegiatan warga sekolah.',
    images: ['/adiwiyata-logo.png'],
  },
  robots: { index: true, follow: true },
  // Canonical bawaan: halaman publik menimpa dengan canonical-nya
  // sendiri; halaman ber-login/admin memakai robots noindex.
  alternates: { canonical: 'https://www.adiwiyata55jkt.my.id' },
  icons: {
    icon: '/adiwiyata-logo.png',
    apple: '/icons/apple-touch-icon-180.png',
  },
  appleWebApp: {
    capable: true,
    title: 'Adiwiyata55',
    statusBarStyle: 'default',
  },
}

export const viewport: Viewport = {
  // viewport-fit cover supaya env(safe-area-inset-*) benar-benar terisi
  // di HP berponi/bilah gestur (joystick dan HUD game memakainya).
  viewportFit: 'cover',
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f8f3' },
    { media: '(prefers-color-scheme: dark)', color: '#121c17' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="id" className={`${fontDisplay.variable} ${fontSans.variable} ${fontGameDisplay.variable} ${fontGameSans.variable} ${fontCondensed.variable}`}>
      <body className="antialiased">
        {/* GA4 — Measurement ID G-5NRM2FJHWQ (properti "Adiwiyata55",
            dibuat user 26 Nov 14:33; ID ini publik, aman di kode). */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-5NRM2FJHWQ"
          strategy="afterInteractive"
        />
        <Script id="ga4-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-5NRM2FJHWQ');
          `}
        </Script>
        <SiteMotion>
          <ScrollProgress />
          {children}
        </SiteMotion>
        <FooterUmum />
        <PwaRegister />
        <MagiMelayang />
        <PanduanPengunjung />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
