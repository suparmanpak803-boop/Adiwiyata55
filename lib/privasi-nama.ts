// Privasi nama siswa di papan peringkat (temuan audit 14, 20 Des 2026).
//
// Bawaan aman: nama lengkap TIDAK tampil ke akun lain. Yang tampil
// inisial, kecuali pemilik akun secara eksplisit memilih nama lengkap
// (opt-in lewat POST /api/leaderboard/preferences dengan
// tampilInisial=false). Kolom lama tampil_inisial tidak cukup untuk
// membedakan "belum pernah memilih" dari "memilih nama lengkap"
// (keduanya false), jadi opt-in dicatat di kolom aditif baru:
//
//   ALTER TABLE public.adiwiyata_user_roles
//     ADD COLUMN IF NOT EXISTS nama_penuh_opt_in boolean NOT NULL DEFAULT false;
//
// Rollback: DROP COLUMN nama_penuh_opt_in (perilaku kembali ke
// tampil_inisial lama). Tidak ada data pengguna yang dihapus.
// Kolom dibuat sendiri (self-healing, pola foto_profil/nama_tampilan)
// sekali per instance server; kegagalan membuat kolom berarti semua
// orang dibaca sebagai belum opt-in (inisial) — gagal ke arah aman.
import { pool } from '@/lib/db'

let ensurePromise: Promise<boolean> | null = null

export function ensureNamaPenuhOptIn(): Promise<boolean> {
  if (!ensurePromise) {
    ensurePromise = pool
      .query(`ALTER TABLE public.adiwiyata_user_roles ADD COLUMN IF NOT EXISTS nama_penuh_opt_in boolean NOT NULL DEFAULT false`)
      .then(() => true)
      .catch((error) => {
        console.error('[privasi-nama] gagal memastikan kolom nama_penuh_opt_in:', error)
        ensurePromise = null
        return false
      })
  }
  return ensurePromise
}

// Inisial dari nama lengkap: "Deni Aryadi" -> "D. A".
export function inisialNama(nama: string | null | undefined): string {
  const clean = (nama ?? '').trim()
  if (!clean) return 'Pengguna'
  const parts = clean.split(/\s+/).filter(Boolean)
  return parts.map((part) => part[0]?.toUpperCase() ?? '').join('. ') || 'P'
}

// Nama yang boleh dilihat akun LAIN. Nama lengkap hanya bila pemilik
// opt-in eksplisit; selain itu inisial (termasuk bila kolom opt-in
// belum ada / belum terbaca).
export function namaUntukOrangLain(nama: string | null | undefined, namaPenuhOptIn: boolean | null | undefined): string {
  if (namaPenuhOptIn === true) {
    const clean = (nama ?? '').trim()
    return clean || 'Pengguna'
  }
  return inisialNama(nama)
}
