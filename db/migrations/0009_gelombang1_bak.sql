-- Gelombang 1 upgrade SMA (28 Des 2026): Timbangan Lima Bak, Foto
-- Kegiatan Ringan, Buku Izin Foto-Suara, Piket Serah Terima Bak,
-- Kartu Kebiasaan Rumah. Aditif dan idempotent; aplikasi juga
-- membuat tabel ini sendiri (ensureBakSchema di lib/bak-gelombang1.ts).
-- Default izin: tanpa baris di izin_media = tidak diizinkan.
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
