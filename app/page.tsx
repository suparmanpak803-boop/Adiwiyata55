import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
// Portal hanya untuk pengguna yang sudah masuk, jadi komponennya
// diimpor di dalam cabang login di bawah, bukan di atas berkas.
// Impor statis (dan next/dynamic di tingkat modul, sudah dicoba)
// membuat tamu beranda publik ikut mengunduh JS portal termasuk
// recharts dashboard monitoring dan panel admin, terukur sekitar
// 350 KB gzip pada audit performa 28 Des 2026.
import { AdiwiyataPublicHub } from '@/components/adiwiyata/public-hub'
import { getPortalUser, wajibVerifikasiBelumTerpenuhi } from '@/lib/auth/access'
import { getAuth } from '@/lib/auth/server'
import { getDepositPageData } from '@/app/actions/deposits'
import { getStatistikProfil } from '@/app/actions/profile'
import { getSheetsConfigStatus } from '@/app/actions/sheets-config'
import { getEducationVideoAdminList } from '@/lib/education-videos'
import { getSliderHomepageData } from '@/lib/slider/data'
import { getProgresTeratai } from '@/lib/progres-teratai'
import { getAdiwiyataSiteContent } from '@/lib/adiwiyata-site-content.server'
import { getAdiwiyataDocuments } from '@/lib/documents'
import { JsonLd, SITE_URL, breadcrumbJsonLd } from '@/lib/seo-schema'
import './adiwiyata/adiwiyata.css'

export const dynamic = 'force-dynamic'

// Akar situs (audit 18 Des 2026): tamu melihat beranda publik Masalah,
// Aksi, Bukti dengan tombol Masuk jelas, bukan dinding login. Pengguna
// yang sudah login tetap masuk portal seperti sebelumnya. Halaman ini
// terindeks sebagai etalase utama; portal di balik login tidak.
export const metadata: Metadata = {
  title: { absolute: 'Adiwiyata SMAN 55 Jakarta: Sekolah Peduli Lingkungan' },
  description: 'Temukan program lingkungan, kegiatan warga sekolah, artikel, dan arsip Adiwiyata SMAN 55 Jakarta, dari pemilahan sampah dan bank sampah sampai kebun sekolah.',
  alternates: { canonical: 'https://www.adiwiyata55jkt.my.id/' },
  openGraph: {
    title: 'Adiwiyata SMAN 55 Jakarta: Sekolah Peduli Lingkungan',
    description: 'Temukan program lingkungan, kegiatan warga sekolah, artikel, dan arsip Adiwiyata SMAN 55 Jakarta, dari pemilahan sampah dan bank sampah sampai kebun sekolah.',
    url: 'https://www.adiwiyata55jkt.my.id/',
    type: 'website',
    images: [{ url: '/adiwiyata-logo.png', width: 640, height: 640, alt: 'Logo Adiwiyata SMAN 55 Jakarta' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Adiwiyata SMAN 55 Jakarta: Sekolah Peduli Lingkungan',
    description: 'Temukan program lingkungan, kegiatan warga sekolah, artikel, dan arsip Adiwiyata SMAN 55 Jakarta, dari pemilahan sampah dan bank sampah sampai kebun sekolah.',
    images: ['/adiwiyata-logo.png'],
  },
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  name: 'Adiwiyata SMAN 55 Jakarta',
  url: 'https://www.adiwiyata55jkt.my.id/',
  logo: 'https://www.adiwiyata55jkt.my.id/adiwiyata-logo.png',
  description: 'Temukan program lingkungan, kegiatan warga sekolah, artikel, dan arsip Adiwiyata SMAN 55 Jakarta, dari pemilahan sampah dan bank sampah sampai kebun sekolah.',
  inLanguage: 'id',
}

const breadcrumbLd = breadcrumbJsonLd([{ name: 'Beranda', item: `${SITE_URL}/` }])

export default async function Page() {
  const user = await getPortalUser().catch(() => null)
  if (!user) {
    // Sesi ada tetapi email wajib verifikasi dan belum terverifikasi
    // (getPortalUser mengembalikan null untuk akun itu): arahkan ke
    // layar OTP di halaman masuk, jangan tampilkan beranda publik
    // yang tombol Masuknya berputar tanpa jalan verifikasi
    // (audit 28 Des 2026 A2). Tamu tanpa sesi dan akun lama sebelum
    // batas kewajiban tidak terpengaruh; kegagalan membaca sesi
    // juga tidak mengunci beranda publik.
    const sesi = await Promise.resolve()
      .then(() => getAuth().getSession())
      .then((r) => r.data?.user ?? null)
      .catch(() => null)
    if (sesi && wajibVerifikasiBelumTerpenuhi(sesi as { emailVerified?: unknown; createdAt?: unknown })) {
      redirect('/sign-in')
    }
    const [documents, content, sliderData, progresTeratai] = await Promise.all([
      getAdiwiyataDocuments(),
      getAdiwiyataSiteContent(),
      getSliderHomepageData(),
      getProgresTeratai(),
    ])
    return (
      <>
        <JsonLd data={jsonLd} />
        <JsonLd data={breadcrumbLd} />
        <AdiwiyataPublicHub documents={documents} content={content} sliderData={sliderData} tautanPortal="/sign-in" progresTeratai={progresTeratai} />
      </>
    )
  }

  const [depositData, sheetsConfig, educationVideoData, sliderData, profileStats, adiwiyataContent] = await Promise.all([
    getDepositPageData(),
    user.role === 'admin' ? getSheetsConfigStatus() : Promise.resolve(null),
    user.role === 'admin' ? getEducationVideoAdminList() : Promise.resolve(null),
    getSliderHomepageData(),
    getStatistikProfil(user.id).catch(() => null),
    user.role === 'admin' ? getAdiwiyataSiteContent() : Promise.resolve(null),
  ])
  const { AdiwiyataPortal } = await import('@/components/adiwiyata/portal')
  return <AdiwiyataPortal user={user} depositData={depositData} sheetsConfig={sheetsConfig} educationVideoData={educationVideoData} sliderData={sliderData} profileStats={profileStats} adiwiyataContent={adiwiyataContent} />
}
