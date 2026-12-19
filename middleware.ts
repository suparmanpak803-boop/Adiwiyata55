// Middleware Neon Auth — WAJIB agar login Google berhasil.
//
// Tanpa middleware ini, penukaran verifier OAuth menjadi sesi tidak pernah
// berjalan: setelah memilih akun Google, browser kembali ke '/' tanpa sesi
// apa pun, lalu portal mengarahkannya lagi ke /sign-in. Itulah penyebab
// login selalu "balik ke halaman login lagi".
//
// I-02 (defense-in-depth): matcher diperluas ke halaman yang memang wajib
// login — /admin/*, /game (+subrute), /laporan (+subrute baru/detail),
// /laporan-kader, /leaderboard (audit 20 Des 2026 #39: subrute laporan
// dan game sebelumnya hanya bergantung cek di halaman). Pengunjung tanpa
// sesi diarahkan ke /sign-in sebelum mencapai handler halaman.
// Route API SENGAJA tidak masuk matcher: middleware SDK menjawab sesi
// yang hilang dengan redirect ke /sign-in (bukan JSON 401), dan itu akan
// merusak klien fetch yang mengharapkan JSON. Route API tetap mengandalkan
// pengecekan auth di tiap handler (sudah diverifikasi semua punya).
//
// Beranda publik untuk tamu (audit 18 Des 2026): akar situs '/' tidak lagi
// dinding login. Middleware auth tetap dijalankan untuk '/' persis seperti
// sebelumnya (penukaran verifier OAuth dan sesi aktif tidak berubah),
// tetapi bila hasilnya pengalihan ke /sign-in dan tidak ada parameter
// verifier, tamu diteruskan ke halaman akar yang menampilkan beranda
// publik dengan tombol Masuk. Pengguna yang sudah login tetap portal.
import { NextResponse, type NextRequest } from 'next/server'
import { getAuth } from '@/lib/auth/server'

const middlewareAuth = getAuth().middleware({ loginUrl: '/sign-in' })

export default async function middleware(request: NextRequest) {
  const respons = await middlewareAuth(request)
  if (request.nextUrl.pathname === '/') {
    const lokasi = respons.headers.get('location')
    // Parameter alur auth apa pun (verifier, code, state, error) berarti
    // ini callback login: respons middleware auth diteruskan utuh,
    // tidak pernah diganti beranda publik (tinjauan Claude 18 Des 2026).
    const adaVerifier = [...request.nextUrl.searchParams.keys()].some((kunci) => {
      const k = kunci.toLowerCase()
      return k.includes('verifier') || k === 'code' || k === 'state' || k === 'error'
    })
    if (!adaVerifier && lokasi && new URL(lokasi, request.url).pathname === '/sign-in') {
      return NextResponse.next()
    }
  }
  return respons
}

export const config = {
  matcher: ['/', '/admin/:path*', '/game', '/game/:path*', '/laporan', '/laporan/:path*', '/laporan-kader', '/leaderboard'],
}
