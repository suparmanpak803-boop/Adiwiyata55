-- Gelombang 2 upgrade SMA (28 Des 2026): Modul Limbah B3 dan
-- Galeri Edukasi Hemat. Aditif dan idempotent; aplikasi juga
-- membuat skema ini sendiri (ensureModulB3Schema di
-- lib/modul-b3-server.ts dan ensureEducationVideoSchema di
-- lib/education-videos.ts).
-- Progres B3 hanya skor terbaik + jumlah percobaan per akun,
-- tanpa jawaban per soal. Transkrip wajib sebelum video
-- ditayangkan ditegakkan di server action, bukan di SQL.
CREATE TABLE IF NOT EXISTS public.modul_b3_progres (
  siswa_id uuid PRIMARY KEY,
  skor_terbaik integer NOT NULL DEFAULT 0 CHECK (skor_terbaik >= 0),
  total_soal integer NOT NULL DEFAULT 0 CHECK (total_soal >= 0),
  percobaan integer NOT NULL DEFAULT 0 CHECK (percobaan >= 0),
  selesai_pada timestamptz,
  diperbarui_pada timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.modul_b3_saring (
  id integer PRIMARY KEY CHECK (id = 1),
  disaring boolean NOT NULL DEFAULT false,
  disaring_oleh uuid,
  disaring_pada timestamptz
);
INSERT INTO public.modul_b3_saring (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
ALTER TABLE public.adiwiyata_education_videos ADD COLUMN IF NOT EXISTS transkrip text NOT NULL DEFAULT '';
