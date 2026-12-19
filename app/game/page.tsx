import { redirect } from 'next/navigation'
import { ApaItuAdiwiyata } from '@/components/game/apa-itu-adiwiyata'
import { wajibVerifikasiBelumTerpenuhi } from '@/lib/auth/access'
import { getAuth } from '@/lib/auth/server'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: { absolute: 'Adiwiyata Simulator | Adiwiyata 55' },
  robots: { index: false, follow: false },
}

// Halaman game hanya butuh tahu ada sesi atau tidak. Profil portal
// lengkap (peran, kelas, absen, foto, nama, tema) tidak dipakai di
// sini, jadi jangan menunggu enam query database berurutan sebelum
// game tampil — itu yang membuat layar muat menggantung di HP saat
// Neon dingin. Simpanan tetap dijaga API /api/game/save: belum login
// dijawab 401 dan klien menampilkan gerbang masuk. Bila cek sesi
// sendiri lambat, game tetap dirender dan API simpanan yang
// memutuskan, bukan layar muat tanpa ujung.
export default async function Page() {
  const sesi = await Promise.race([
    getAuth().getSession().then((r) => r.data?.user ?? null).catch(() => undefined),
    new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 5000)),
  ])
  if (sesi === null) redirect('/sign-in')
  if (sesi && wajibVerifikasiBelumTerpenuhi(sesi as { emailVerified?: unknown; createdAt?: unknown })) {
    redirect('/sign-in')
  }
  return <ApaItuAdiwiyata />
}
