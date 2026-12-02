// Indeks pencarian publik: artikel (Artikel & Berita) + video edukasi.
// Tanpa login, tanpa tabel DB baru: artikel dibaca dari konten situs
// (app_settings 'adiwiyata_site_content', sama seperti halaman publik),
// video dibaca dari tabel adiwiyata_education_videos yang sudah ada
// (hanya yang aktif, sama seperti halaman /edukasi).
// Hasilnya di-cache 5 menit di tepi (s-maxage) supaya tidak membebani DB.
import { NextResponse } from 'next/server'
import { getAdiwiyataSiteContent } from '@/lib/adiwiyata-site-content.server'
import { getEducationVideos } from '@/lib/education-videos'

export const revalidate = 300

export type CariItem = {
  kind: 'artikel' | 'video'
  title: string
  description: string
  category: string
  meta: string
  href: string
}

export async function GET() {
  const [content, { videos, error }] = await Promise.all([getAdiwiyataSiteContent(), getEducationVideos()])

  const items: CariItem[] = [
    ...content.articles.map((article) => ({
      kind: 'artikel' as const,
      title: article.title,
      description: article.description,
      category: article.category,
      meta: article.date,
      href: '/adiwiyata/publikasi',
    })),
    ...videos.map((video) => ({
      kind: 'video' as const,
      title: video.title,
      description: video.description,
      category: video.category,
      meta: video.duration ? `Durasi ${video.duration}` : '',
      href: `/edukasi?video=${video.videoId}`,
    })),
  ]

  // Bila video gagal dimuat, artikel tetap bisa dicari; beri tahu
  // pemanggil lewat field error supaya panel bisa menampilkannya.
  return NextResponse.json(
    { items, error: error ?? null },
    { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=60' } },
  )
}
