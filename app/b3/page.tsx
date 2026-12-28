import type { Metadata } from 'next'
import { ModulB3 } from '@/components/b3/modul-b3'

export const metadata: Metadata = {
  title: { absolute: 'Modul Limbah B3 | Adiwiyata 55' },
  description: 'Belajar limbah B3: baterai, lampu, obat kedaluwarsa, oli, dan sampah elektronik, dengan skenario dan kuis singkat Adiwiyata SMAN 55 Jakarta.',
  alternates: { canonical: 'https://www.adiwiyata55jkt.my.id/b3' },
}

export default function Page() {
  return <ModulB3 />
}
