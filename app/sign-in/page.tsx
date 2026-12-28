import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth-form'
import { wajibVerifikasiBelumTerpenuhi } from '@/lib/auth/access'
import { getAuth } from '@/lib/auth/server'

export const dynamic = 'force-dynamic'

// Halaman masuk: jangan terindeks.
export const metadata: Metadata = {
  title: 'Masuk', robots: { index: false, follow: false },
}

export default async function SignInPage({ searchParams }: { searchParams?: Promise<{ 'password-reset'?: string }> }) {
  const { data: session } = await getAuth().getSession()
  const penggunaSesi = session?.user as
    | { email?: string | null; emailVerified?: unknown; createdAt?: unknown }
    | undefined
  // Sesi ada tetapi email wajib verifikasi dan belum terverifikasi:
  // jangan redirect ke beranda (portal menganggapnya belum login,
  // tombol Masuk di sana berputar kembali ke sini tanpa jalan OTP).
  // Tampilkan langkah verifikasi langsung (audit 28 Des 2026 A2).
  const wajibVerifikasi = Boolean(penggunaSesi && wajibVerifikasiBelumTerpenuhi(penggunaSesi))
  const emailBelumTerverifikasi = wajibVerifikasi ? penggunaSesi?.email ?? undefined : undefined
  if (penggunaSesi && !wajibVerifikasi) redirect('/portal')

  // D-F06: teruskan penanda reset berhasil ke AuthForm agar pesan
  // sukses tampil setelah pengguna mendarat dari reset kata sandi.
  const params = await searchParams
  return (
    <AuthForm
      mode="sign-in"
      passwordResetSuccess={params?.['password-reset'] === 'success'}
      verifikasiAwalEmail={emailBelumTerverifikasi}
    />
  )
}
