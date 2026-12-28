import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth-form'
import { wajibVerifikasiBelumTerpenuhi } from '@/lib/auth/access'
import { getAuth } from '@/lib/auth/server'

export const dynamic = 'force-dynamic'

// Halaman daftar: jangan terindeks.
export const metadata: Metadata = {
  title: 'Daftar', robots: { index: false, follow: false },
}

export default async function SignUpPage() {
  const { data: session } = await getAuth().getSession()
  const penggunaSesi = session?.user as
    | { email?: string | null; emailVerified?: unknown; createdAt?: unknown }
    | undefined
  // Sama seperti halaman masuk (audit 28 Des 2026 A2): sesi yang
  // emailnya wajib verifikasi tetapi belum terverifikasi diarahkan
  // ke langkah OTP, bukan berputar lewat beranda publik.
  const wajibVerifikasi = Boolean(penggunaSesi && wajibVerifikasiBelumTerpenuhi(penggunaSesi))
  if (penggunaSesi && !wajibVerifikasi) redirect('/portal')

  return (
    <AuthForm
      mode="sign-up"
      verifikasiAwalEmail={wajibVerifikasi ? penggunaSesi?.email ?? undefined : undefined}
    />
  )
}
