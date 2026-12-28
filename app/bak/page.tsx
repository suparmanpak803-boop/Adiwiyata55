import type { Metadata } from 'next'
import { BakHub } from '@/components/bak/bak-hub'
import { getPortalUser } from '@/lib/auth/access'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: { absolute: 'Lima Bak dan Kebiasaan | Adiwiyata 55' },
  description: 'Timbangan lima bak, foto kegiatan berizin, piket bak, dan kartu kebiasaan rumah Adiwiyata SMAN 55 Jakarta.',
  alternates: { canonical: 'https://www.adiwiyata55jkt.my.id/bak' },
}

export default async function Page() {
  const user = await getPortalUser().catch(() => null)
  return <BakHub sudahMasuk={Boolean(user)} />
}
