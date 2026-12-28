-- Jalur anonimisasi lulusan (28 Des 2026). Aditif dan idempotent;
-- aplikasi juga membuat kolom ini sendiri (ensureKolomTahunLulus di
-- lib/tahun-lulus.ts). Sesudah RLS Opsi A, jalankan berkas ini di SQL
-- Editor Neon karena peran aplikasi tidak punya hak DDL.
--
-- tahun_lulus: tahun lulus per akun, diisi admin di panel Akses
-- Pengguna atau dicatat rollover tahun ajaran saat lulusan XII
-- diputus dari kelasnya (hanya bila masih kosong). Definisi 12
-- bulan: tanggal lulus dianggap 30 Juni tahun_lulus, calon
-- anonimisasi mulai 1 Juli tahun berikutnya
-- (lib/lulusan-anonimisasi-shared.ts). Eksekusi anonimisasi hanya
-- aksi admin eksplisit berkonfirmasi, tanpa cron.
-- dianonimkan_pada: penanda akun sudah dianonimkan (diisi
-- anonimkanAkun), supaya calon yang sama tidak muncul dua kali.
-- tahun_lulus dipertahankan sesudah anonimisasi sebagai catatan
-- angkatan.
-- Rollback: ALTER TABLE public.adiwiyata_user_roles
--   DROP COLUMN tahun_lulus, DROP COLUMN dianonimkan_pada;
ALTER TABLE public.adiwiyata_user_roles
  ADD COLUMN IF NOT EXISTS tahun_lulus smallint
    CHECK (tahun_lulus IS NULL OR tahun_lulus BETWEEN 1980 AND 2100);
ALTER TABLE public.adiwiyata_user_roles
  ADD COLUMN IF NOT EXISTS dianonimkan_pada timestamptz;
CREATE INDEX IF NOT EXISTS adiwiyata_user_roles_tahun_lulus_idx
  ON public.adiwiyata_user_roles (tahun_lulus)
  WHERE tahun_lulus IS NOT NULL AND dianonimkan_pada IS NULL;
