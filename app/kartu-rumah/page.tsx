import type { Metadata } from 'next'
import { KartuRumah } from '@/components/bak/kartu-rumah'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: { absolute: 'Kartu Kebiasaan Rumah | Adiwiyata 55' },
  description: 'Orang tua/wali melihat rekap kebiasaan kelas anaknya dengan kode akses dari sekolah.',
  robots: { index: false, follow: false },
}

export default function Page() {
  return <KartuRumah />
}
