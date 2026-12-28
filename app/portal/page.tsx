import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AdiwiyataPortal } from '@/components/adiwiyata/portal'
import { getPortalUser, wajibVerifikasiBelumTerpenuhi } from '@/lib/auth/access'
import { getAuth } from '@/lib/auth/server'
import { getDepositPageData } from '@/app/actions/deposits'
import { getStatistikProfil } from '@/app/actions/profile'
import { getSheetsConfigStatus } from '@/app/actions/sheets-config'
import { getEducationVideoAdminList } from '@/lib/education-videos'
import { getSliderHomepageData } from '@/lib/slider/data'
import { getAdiwiyataSiteContent } from '@/lib/adiwiyata-site-content.server'
import '../adiwiyata/adiwiyata.css'

export const dynamic = 'force-dynamic'

// Portal pengguna masuk di rute sendiri (keputusan user 28 Des 2026
// malam): JS portal termasuk recharts dan panel admin tidak lagi ikut
// termuat di beranda tamu. Beranda / mengalihkan pengguna masuk ke
// sini, jadi bookmark lama tetap sampai. Jangan terindeks.
export const metadata: Metadata = {
  title: 'Portal',
  robots: { index: false, follow: false },
}

export default async function PortalPage() {
  const user = await getPortalUser().catch(() => null)
  if (!user) {
    // Sesi ada tetapi email wajib verifikasi dan belum terverifikasi:
    // ke layar OTP di halaman masuk, sama seperti gerbang di beranda
    // (audit 28 Des 2026 A2). Tanpa sesi: ke halaman masuk.
    const sesi = await Promise.resolve()
      .then(() => getAuth().getSession())
      .then((r) => r.data?.user ?? null)
      .catch(() => null)
    if (sesi && wajibVerifikasiBelumTerpenuhi(sesi as { emailVerified?: unknown; createdAt?: unknown })) {
      redirect('/sign-in')
    }
    redirect('/sign-in')
  }

  const [depositData, sheetsConfig, educationVideoData, sliderData, profileStats, adiwiyataContent] = await Promise.all([
    getDepositPageData(),
    user.role === 'admin' ? getSheetsConfigStatus() : Promise.resolve(null),
    user.role === 'admin' ? getEducationVideoAdminList() : Promise.resolve(null),
    getSliderHomepageData(),
    getStatistikProfil(user.id).catch(() => null),
    user.role === 'admin' ? getAdiwiyataSiteContent() : Promise.resolve(null),
  ])
  return <AdiwiyataPortal user={user} depositData={depositData} sheetsConfig={sheetsConfig} educationVideoData={educationVideoData} sliderData={sliderData} profileStats={profileStats} adiwiyataContent={adiwiyataContent} />
}
