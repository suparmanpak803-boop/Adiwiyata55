import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { getPortalUser } from '@/lib/auth/access'
import { db } from '@/lib/db'
import { allowRequest } from '@/lib/rate-limit'
import { sliderImages, sliderSlides } from '@/lib/db/schema'
import { getSliderToday } from '@/lib/slider/data'

export const dynamic = 'force-dynamic'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getPortalUser().catch(() => null)
  // Slider tampil di beranda tamu, jadi gambar slide yang aktif dan di
  // dalam jadwal adalah publik (usul Antigravity 29 Des 2026). Slide
  // nonaktif/di luar jadwal tetap hanya admin; foto privat lain tidak
  // lewat rute ini. Batas laju per pengguna, tamu per alamat IP.
  const kunciBatas = user
    ? `slider-image:${user.id}`
    : `slider-image:tamu:${request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'tanpa-ip'}`
  if (!(await allowRequest(kunciBatas, 60, 60))) return NextResponse.json({ error: 'Terlalu banyak permintaan.' }, { status: 429 })

  const { id } = await params
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: 'Gambar tidak ditemukan.' }, { status: 404 })
  }

  try {
    const [record] = await db.select({
      imageData: sliderImages.imageData,
      imageType: sliderImages.imageType,
      aktif: sliderSlides.aktif,
      tanggalMulai: sliderSlides.tanggalMulai,
      tanggalSelesai: sliderSlides.tanggalSelesai,
    }).from(sliderImages).innerJoin(sliderSlides, eq(sliderImages.slideId, sliderSlides.id)).where(eq(sliderSlides.id, id)).limit(1)

    const today = getSliderToday()
    const visible = Boolean(record?.aktif) && (!record?.tanggalMulai || record.tanggalMulai <= today) && (!record?.tanggalSelesai || record.tanggalSelesai >= today)
    if (!record || (user?.role !== 'admin' && !visible)) {
      return NextResponse.json({ error: 'Gambar tidak ditemukan.' }, { status: 404 })
    }

    return new Response(new Uint8Array(record.imageData), {
      headers: {
        'Content-Type': record.imageType,
        // Slide publik boleh di-cache bersama; pratinjau admin tidak.
        'Cache-Control': visible ? 'public, max-age=300, s-maxage=300' : 'private, max-age=300',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch {
    return NextResponse.json({ error: 'Gambar belum tersedia.' }, { status: 404 })
  }
}
