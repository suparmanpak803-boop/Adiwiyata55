import { notFound } from 'next/navigation'
import { PratinjauBab1 } from '@/components/game/apa-itu-adiwiyata/misi-baru/pratinjau-bab1'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: { absolute: 'Pratinjau Bab 1 | Adiwiyata 55' },
  robots: { index: false, follow: false },
}

/**
 * Pratinjau lokal Bab 1 rombak misi (Fase 2). Mati secara bawaan:
 * hanya hidup bila env server MISI_BARU_PRATINJAU=1 dipasang, misalnya
 * saat menjalankan dev server lokal untuk penilaian tampilan. Tanpa
 * env itu rute ini 404, termasuk di produksi, jadi syarat wajib login
 * game utama tidak berubah.
 */
export default function Page() {
  // Pratinjau memakai provider biasa + benih simulator: jangan pernah
  // hidup di produksi, supaya benih tidak menimpa simpanan akun asli.
  if (process.env.NODE_ENV === 'production' || process.env.MISI_BARU_PRATINJAU !== '1') notFound()
  return <PratinjauBab1 />
}
