import type { Metadata, Viewport } from 'next'
import { Fredoka, Lora, Nunito, Oswald, Plus_Jakarta_Sans } from 'next/font/google'
import { ScrollProgress, SiteMotion } from '@/components/animations'
import { LazyGlobal } from '@/components/lazy-global'
import { AnalyticsAman } from '@/components/analytics-aman'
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
const fontGameDisplay = Fredoka({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-game-display', preload: false })
const fontGameSans = Nunito({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], variable: '--font-game-sans', preload: false })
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
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/adiwiyata-logo-128.png',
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
    { media: '(prefers-color-scheme: light)', color: '#F7F4D5' },
    { media: '(prefers-color-scheme: dark)', color: '#0A3323' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="id" suppressHydrationWarning className={`${fontDisplay.variable} ${fontSans.variable} ${fontGameDisplay.variable} ${fontGameSans.variable} ${fontCondensed.variable}`}>
      <body className="antialiased">
        <a className="skip-link" href="#isi-utama">Lewati ke isi utama</a>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var p=location.pathname;if(p.indexOf('/sign-')===0||p.indexOf('/forgot-password')===0||p.indexOf('/reset-password')===0||p.indexOf('/game')===0)return;var t=localStorage.getItem('adiwiyata-tema-tamu');if(t!=='dark'&&t!=='light')t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){}})()",
          }}
        />
        <SiteMotion>
          <ScrollProgress />
          {children}
        </SiteMotion>
        <FooterUmum />
        <PwaRegister />
        <LazyGlobal />
        <AnalyticsAman />
      </body>
    </html>
  )
}
