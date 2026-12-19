import { redirect } from 'next/navigation'
import { LeaderboardPage } from '@/components/leaderboard/leaderboard-page'
import { getPortalUser } from '@/lib/auth/access'
import { pool } from '@/lib/db'

export const dynamic = 'force-dynamic'

// Leaderboard wajib login: jangan terindeks.
export const metadata = { title: 'Peringkat', description: 'Peringkat Kampanye dan setoran Adiwiyata SMAN 55 Jakarta.', robots: { index: false, follow: false } }

export default async function Page() {
  const user = await getPortalUser()
  if (!user) redirect('/sign-in')
  let initialInitials = true
  try { const r = await pool.query<{ nama_penuh_opt_in: boolean }>(`SELECT nama_penuh_opt_in FROM public.adiwiyata_user_roles WHERE user_id = $1 LIMIT 1`, [user.id]); initialInitials = !(r.rows[0]?.nama_penuh_opt_in ?? false) } catch { initialInitials = true }
  return <LeaderboardPage initialInitials={initialInitials} />
}
