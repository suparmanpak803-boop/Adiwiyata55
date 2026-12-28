import type { Metadata } from 'next'
import type { ReactNode } from 'react'

// page.tsx halaman ini komponen klien, jadi judul tab dan larangan
// indeks dipasang lewat layout server ini (uji otomatis 28 Des 2026:
// judul tab sebelumnya generik "Adiwiyata SMAN 55 Jakarta").
export const metadata: Metadata = {
  title: { absolute: 'Hapus Akun | Adiwiyata 55' },
  description: 'Ajukan atau batalkan penghapusan akun Adiwiyata SMAN 55 Jakarta dengan tenggang 30 hari.',
  robots: { index: false, follow: false },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
