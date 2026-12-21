import { redirect } from 'next/navigation'
import dynamicImport from 'next/dynamic'
import { SekolahHijau } from '@/components/game/sekolah-hijau'
import { wajibVerifikasiBelumTerpenuhi } from '@/lib/auth/access'
import { getAuth } from '@/lib/auth/server'

export const dynamic = 'force-dynamic'

// Game lama hanya jalur rollback ?sekolah-hijau=0: muat terpisah supaya
// bundel /game pemain biasa tidak memuat dua game sekaligus (audit 21 Des).
const ApaItuAdiwiyata = dynamicImport(() => import('@/components/game/apa-itu-adiwiyata').then((m) => m.ApaItuAdiwiyata))

export const metadata = {
  title: { absolute: 'Adiwiyata Simulator: Sekolahku Hijau' },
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
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sesi = await Promise.race([
    getAuth().getSession().then((r) => r.data?.user ?? null).catch(() => undefined),
    new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 5000)),
  ])
  if (sesi === null) redirect('/sign-in')
  if (sesi && wajibVerifikasiBelumTerpenuhi(sesi as { emailVerified?: unknown; createdAt?: unknown })) {
    redirect('/sign-in')
  }
  // Game pixel baru Sekolahku Hijau jadi tampilan utama; rollback ke
  // game lama lewat ?sekolah-hijau=0 tanpa menghapus simpanan apa pun.
  const params = await searchParams
  if (params['sekolah-hijau'] === '0') return <ApaItuAdiwiyata />
  return <SekolahHijau />
}
