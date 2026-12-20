import { redirect } from 'next/navigation'
import { RuangBareng } from '@/components/game/bareng/ruang-bareng'
import { wajibVerifikasiBelumTerpenuhi } from '@/lib/auth/access'
import { getAuth } from '@/lib/auth/server'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: { absolute: 'Main Bareng — Adiwiyata Simulator' },
  robots: { index: false, follow: false },
}

// Ruang teman co-op 2-8 pemain. Gerbang sama dengan /game: hanya akun
// login yang lolos verifikasi email. Token ruang diterbitkan route
// /api/game/multiplayer/token; server ruangnya Worker Cloudflare
// Durable Object di folder multiplayer/.
export default async function Page() {
  const sesi = await Promise.race([
    getAuth().getSession().then((r) => r.data?.user ?? null).catch(() => undefined),
    new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 5000)),
  ])
  if (sesi === null) redirect('/sign-in')
  if (sesi && wajibVerifikasiBelumTerpenuhi(sesi as { emailVerified?: unknown; createdAt?: unknown })) {
    redirect('/sign-in')
  }
  return <RuangBareng />
}
