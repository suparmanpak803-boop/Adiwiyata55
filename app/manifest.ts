import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Adiwiyata55 — SMAN 55 Jakarta',
    short_name: 'Adiwiyata55',
    description:
      'Situs program Adiwiyata SMAN 55 Jakarta: pantau pemilahan sampah, ikuti program lingkungan, tonton video edukasi, dan telusuri arsip kegiatan warga sekolah.',
    start_url: '/',
    scope: '/',
    id: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#f7f8f3',
    theme_color: '#f7f8f3',
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}
