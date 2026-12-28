import type { Metadata } from 'next'
import { AdiwiyataPublicHub } from '@/components/adiwiyata/public-hub'
import { getAdiwiyataDocuments } from '@/lib/documents'
import { getAdiwiyataSiteContent } from '@/lib/adiwiyata-site-content.server'
import { getSliderHomepageData } from '@/lib/slider/data'
import { getProgresTeratai } from '@/lib/progres-teratai'
import { JsonLd, SITE_URL, breadcrumbJsonLd } from '@/lib/seo-schema'
import './adiwiyata.css'

export const metadata: Metadata = {
  title: { absolute: 'Adiwiyata SMAN 55 Jakarta: Sekolah Peduli Lingkungan' },
  description: 'Temukan program lingkungan, kegiatan warga sekolah, artikel, dan arsip Adiwiyata SMAN 55 Jakarta, dari pemilahan sampah dan bank sampah sampai kebun sekolah.',
  // Duplikat beranda publik: satu kanonis di '/' (audit #28).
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

// ISR halaman publik murni (audit #7): hub ini tidak membaca sesi,
// jadi aman di-cache 5 menit; perubahan dokumen/konten memanggil
// revalidatePath('/adiwiyata') dari action admin. Slider yang diubah
// admin menyusul paling lama 5 menit di hub ini.
export const revalidate = 300

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  name: 'Adiwiyata SMAN 55 Jakarta',
  url: 'https://www.adiwiyata55jkt.my.id/adiwiyata',
  logo: 'https://www.adiwiyata55jkt.my.id/adiwiyata-logo.png',
  // Diselaraskan dengan deskripsi meta halaman ini (120–160 karakter).
  description: 'Temukan program lingkungan, kegiatan warga sekolah, artikel, dan arsip Adiwiyata SMAN 55 Jakarta, dari pemilahan sampah dan bank sampah sampai kebun sekolah.',
  inLanguage: 'id',
}

const breadcrumbLd = breadcrumbJsonLd([{ name: 'Beranda', item: `${SITE_URL}/adiwiyata` }])

export default async function AdiwiyataHomePage() {
  const [documents, content, sliderData, progresTeratai] = await Promise.all([getAdiwiyataDocuments(), getAdiwiyataSiteContent(), getSliderHomepageData(), getProgresTeratai()])
  return (
    <>
      <JsonLd data={jsonLd} />
      <JsonLd data={breadcrumbLd} />
      <AdiwiyataPublicHub documents={documents} content={content} sliderData={sliderData} progresTeratai={progresTeratai} />
    </>
  )
}
