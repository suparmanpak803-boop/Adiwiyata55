import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AdiwiyataPortal } from '@/components/adiwiyata/portal'
import { getPortalUser } from '@/lib/auth/access'
import { getDepositPageData } from '@/app/actions/deposits'
import { getStatistikProfil } from '@/app/actions/profile'
import { getSheetsConfigStatus } from '@/app/actions/sheets-config'
import { getEducationVideoAdminList } from '@/lib/education-videos'
import { getSliderHomepageData } from '@/lib/slider/data'
import { getAdiwiyataSiteContent } from '@/lib/adiwiyata-site-content.server'

export const dynamic = 'force-dynamic'

// Portal wajib login (pengunjung dialihkan ke /sign-in): jangan terindeks.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default async function Page() {
  const user = await getPortalUser()
  if (!user) redirect('/sign-in')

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
