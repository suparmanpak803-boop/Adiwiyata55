import { NextResponse } from 'next/server'
import { readJsonResponse } from '@/lib/api-client'
import { getAppsScriptConfig } from '@/lib/sheets-config'
import { allowRequest, getClientIp } from '@/lib/rate-limit'
import { readJsonBody } from '@/lib/request-body'
import { getEducationVideos } from '@/lib/education-videos'

export const dynamic = 'force-dynamic'

function normalizeText(value: unknown, max: number) {
  return typeof value === 'string' ? value.trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, max) : ''
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin')
  if (origin !== new URL(request.url).origin) return NextResponse.json({ success: false }, { status: 403 })
  // M-06: batas laju berbasis Postgres (bukan Map in-memory yang tidak
  // berlaku antar instance serverless) dan IP tepercaya — entri TERAKHIR
  // X-Forwarded-For yang ditambahkan Vercel, bukan entri pertama yang
  // bisa diputar pengirim.
  if (!(await allowRequest(`video-view:${getClientIp(request)}`, 60, 60))) return NextResponse.json({ success: false }, { status: 429 })

  try {
    const parsed = await readJsonBody<{ videoId?: unknown; title?: unknown }>(request)
    if (!parsed.ok) return NextResponse.json({ success: false }, { status: parsed.reason === 'too_large' ? 413 : 400 })
    const body = parsed.data
    const videoId = normalizeText(body.videoId, 11)
    if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) return NextResponse.json({ success: false }, { status: 400 })

    // Temuan audit 27: view hanya dicatat untuk video yang benar-benar
    // ada dan aktif di katalog edukasi. Judul diambil dari katalog,
    // bukan dari klien (judul karangan tidak masuk rekap). Video tidak
    // dikenal/nonaktif ditolak; katalog gagal dimuat = 503 jujur.
    const katalog = await getEducationVideos()
    if (katalog.error) return NextResponse.json({ success: false }, { status: 503 })
    const video = katalog.videos.find((item) => item.videoId === videoId)
    if (!video) return NextResponse.json({ success: false }, { status: 404 })
    const title = normalizeText(video.title, 160)
    if (!title) return NextResponse.json({ success: false }, { status: 404 })

    const { url, token } = await getAppsScriptConfig()
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'record_video_view', token, videoId, title }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    })
    const result = await readJsonResponse<{ success?: boolean }>(response)
    if (!result.success) return NextResponse.json({ success: false }, { status: 502 })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ success: false }, { status: 503 })
  }
}
