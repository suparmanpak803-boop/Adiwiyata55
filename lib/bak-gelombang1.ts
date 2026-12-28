// Gelombang 1 upgrade SMA (28 Des 2026): Timbangan Lima Bak, Foto
// Kegiatan Ringan, Buku Izin Foto-Suara, Piket Serah Terima Bak, dan
// Kartu Kebiasaan Rumah. Modul server-only: skema aditif
// (CREATE TABLE IF NOT EXISTS, pola self-healing repo), konstanta
// preset, dan pemeriksa peran bersama untuk kelima API.
//
// Aturan privasi anak yang dipegang di sini dan di route:
// - Tanpa baris izin = TIDAK diizinkan (default tersembunyi).
// - Foto kegiatan hanya tampil publik bila uploader menegaskan tidak
//   ada siswa di foto, ATAU semua siswa yang ditandai punya izin foto
//   aktif. Satu saja tanpa izin -> tersembunyi dari publik.
// - Kode Kartu Rumah hanya disimpan sebagai hash SHA-256; kode asli
//   ditampilkan sekali saat dibuat. Kode menunjuk tepat satu siswa.
// - Agregat timbangan tidak membawa data pribadi apa pun.
import { createHash, randomBytes } from 'node:crypto'
import { pool } from '@/lib/db'
import type { PortalUser } from '@/lib/auth/access'

export const BAK = [
  { kunci: 'organik', label: 'Organik', warna: '#4d8a4f' },
  { kunci: 'anorganik', label: 'Anorganik (termasuk plastik)', warna: '#3b7ea1' },
  { kunci: 'kertas', label: 'Kertas', warna: '#c98a2e' },
  { kunci: 'residu', label: 'Residu', warna: '#7a7a7a' },
  { kunci: 'b3', label: 'B3', warna: '#a13b3b' },
] as const
export type KunciBak = (typeof BAK)[number]['kunci']

export const LOKASI_TIMBANG = ['Bak utama sekolah', 'Kantin', 'Halaman', 'Lab', 'Perpustakaan', 'Taman', 'Bank sampah'] as const

export const KONDISI_PIKET = [
  { kunci: 'bak_bersih', label: 'Bak bersih dan tidak meluber' },
  { kunci: 'pilah_benar', label: 'Isi bak sudah terpilah benar' },
  { kunci: 'tutup_rapat', label: 'Tutup bak rapat' },
  { kunci: 'area_kering', label: 'Area sekitar bak kering' },
  { kunci: 'b3_aman', label: 'Bak B3 aman dan terkunci' },
  { kunci: 'alat_lengkap', label: 'Alat piket lengkap' },
] as const

export const KONFIRMASI_RUMAH = [
  { kunci: 'tumbler', label: 'Anak membawa tumbler dari rumah' },
  { kunci: 'lunchbox', label: 'Anak membawa lunch box dari rumah' },
  { kunci: 'pilah_rumah', label: 'Sampah di rumah sudah dipilah' },
  { kunci: 'tas_kain', label: 'Anak membawa tas kain' },
] as const

// Guru/admin: peran admin ATAU jenis pengguna guru/staff TU.
// Jenis hanya label di situs ini, jadi guru tanpa peran petugas tetap
// guru; siswa petugas TIDAK termasuk guru/admin.
export function adalahGuruAdmin(user: PortalUser): boolean {
  return user.role === 'admin' || user.jenisPengguna === 'guru' || user.jenisPengguna === 'staff_tu'
}
// Petugas berwenang menimbang/piket: admin, petugas, atau guru/staff.
export function adalahPetugasBerwenang(user: PortalUser): boolean {
  return user.role === 'admin' || user.role === 'petugas' || adalahGuruAdmin(user)
}

export function hariIniJakarta(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
}

let skemaSiap: Promise<void> | null = null
export function ensureBakSchema(): Promise<void> {
  if (!skemaSiap) {
    skemaSiap = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS public.timbangan_bak (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          tanggal date NOT NULL,
          lokasi text NOT NULL,
          organik numeric(8,2) NOT NULL DEFAULT 0 CHECK (organik >= 0),
          anorganik numeric(8,2) NOT NULL DEFAULT 0 CHECK (anorganik >= 0),
          kertas numeric(8,2) NOT NULL DEFAULT 0 CHECK (kertas >= 0),
          residu numeric(8,2) NOT NULL DEFAULT 0 CHECK (residu >= 0),
          b3 numeric(8,2) NOT NULL DEFAULT 0 CHECK (b3 >= 0),
          dicatat_oleh uuid NOT NULL,
          dibuat_pada timestamptz NOT NULL DEFAULT now(),
          UNIQUE (tanggal, lokasi)
        );
        CREATE INDEX IF NOT EXISTS timbangan_bak_tanggal_idx ON public.timbangan_bak (tanggal DESC);
        CREATE TABLE IF NOT EXISTS public.izin_media (
          siswa_id uuid NOT NULL,
          jenis text NOT NULL CHECK (jenis IN ('foto', 'suara')),
          diizinkan boolean NOT NULL DEFAULT false,
          diubah_oleh uuid NOT NULL,
          diubah_pada timestamptz NOT NULL DEFAULT now(),
          PRIMARY KEY (siswa_id, jenis)
        );
        CREATE TABLE IF NOT EXISTS public.foto_kegiatan (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          pathname text NOT NULL UNIQUE,
          judul text NOT NULL DEFAULT '',
          tanggal date NOT NULL,
          tanpa_siswa boolean NOT NULL DEFAULT false,
          diunggah_oleh uuid NOT NULL,
          dibuat_pada timestamptz NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS public.foto_kegiatan_siswa (
          foto_id uuid NOT NULL REFERENCES public.foto_kegiatan(id) ON DELETE CASCADE,
          siswa_id uuid NOT NULL,
          PRIMARY KEY (foto_id, siswa_id)
        );
        CREATE TABLE IF NOT EXISTS public.piket_jadwal (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          tanggal date NOT NULL,
          kelas text NOT NULL,
          petugas_id uuid,
          dibuat_oleh uuid NOT NULL,
          dibuat_pada timestamptz NOT NULL DEFAULT now(),
          UNIQUE (tanggal, kelas)
        );
        CREATE TABLE IF NOT EXISTS public.piket_serah_terima (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          jadwal_id uuid NOT NULL REFERENCES public.piket_jadwal(id) ON DELETE CASCADE,
          kondisi jsonb NOT NULL DEFAULT '{}'::jsonb,
          diisi_oleh uuid NOT NULL,
          status text NOT NULL DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'terverifikasi', 'ditolak')),
          diverifikasi_oleh uuid,
          diverifikasi_pada timestamptz,
          dibuat_pada timestamptz NOT NULL DEFAULT now(),
          UNIQUE (jadwal_id)
        );
        CREATE TABLE IF NOT EXISTS public.kartu_rumah_kode (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          siswa_id uuid NOT NULL,
          kode_hash text NOT NULL UNIQUE,
          dibuat_oleh uuid NOT NULL,
          dibuat_pada timestamptz NOT NULL DEFAULT now(),
          kedaluwarsa_pada timestamptz NOT NULL,
          dicabut_pada timestamptz,
          terakhir_dipakai timestamptz
        );
        CREATE INDEX IF NOT EXISTS kartu_rumah_kode_siswa_idx ON public.kartu_rumah_kode (siswa_id);
        CREATE TABLE IF NOT EXISTS public.kartu_rumah_konfirmasi (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          siswa_id uuid NOT NULL,
          minggu date NOT NULL,
          preset text NOT NULL,
          dibuat_pada timestamptz NOT NULL DEFAULT now(),
          UNIQUE (siswa_id, minggu, preset)
        );
      `)
    })().catch((error) => {
      skemaSiap = null
      throw error
    })
  }
  return skemaSiap
}

// Kode Kartu Rumah: 12 karakter dari alfabet tanpa huruf membingungkan
// (tanpa 0/O/1/I/L), ditampilkan berkelompok XXXX-XXXX-XXXX sekali saja.
const ALFABET_KODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export function buatKodeKartu(): string {
  const byte = randomBytes(12)
  let mentah = ''
  for (const b of byte) mentah += ALFABET_KODE[b % ALFABET_KODE.length]
  return `${mentah.slice(0, 4)}-${mentah.slice(4, 8)}-${mentah.slice(8, 12)}`
}
export function hashKodeKartu(kode: string): string {
  const bersih = kode.toUpperCase().replace(/[^A-Z0-9]/g, '')
  return createHash('sha256').update(`kartu-rumah:${bersih}`).digest('hex')
}

// Senin minggu berjalan (WIB) sebagai YYYY-MM-DD, untuk konfirmasi preset.
export function seninMingguIni(): string {
  const hari = hariIniJakarta()
  const d = new Date(`${hari}T00:00:00Z`)
  const geser = (d.getUTCDay() + 6) % 7
  d.setUTCDate(d.getUTCDate() - geser)
  return d.toISOString().slice(0, 10)
}

export function beratValid(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1000 && Math.round(value * 100) === value * 100
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function asalSama(request: Request): boolean {
  const origin = request.headers.get('origin')
  return origin === new URL(request.url).origin
}

// SQL kelolosan tampil publik foto kegiatan (Buku Izin): tanpa_siswa
// ditegaskan uploader, atau semua siswa tertandai punya izin foto
// aktif. Alias tabel foto wajib `f`.
export const SQL_FOTO_TAMPIL_PUBLIK = `(
  f.tanpa_siswa = true
  OR (
    EXISTS (SELECT 1 FROM public.foto_kegiatan_siswa s WHERE s.foto_id = f.id)
    AND NOT EXISTS (
      SELECT 1 FROM public.foto_kegiatan_siswa s
      LEFT JOIN public.izin_media i ON i.siswa_id = s.siswa_id AND i.jenis = 'foto'
      WHERE s.foto_id = f.id AND COALESCE(i.diizinkan, false) = false
    )
  )
)`
