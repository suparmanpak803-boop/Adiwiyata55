// Server-only Modul Limbah B3: kunci jawaban kuis dan skema aditif.
// JANGAN diimpor komponen klien — kunci jawaban tidak boleh ikut
// bundel peramban. Penilaian selalu di server (route /api/modul-b3).
//
// Data yang disimpan seminimal mungkin: satu baris progres per akun
// (skor terbaik, jumlah percobaan, waktu selesai) dan satu baris
// status saring guru. Tanpa nama, kelas, atau jawaban per soal.
import { pool } from '@/lib/db'
import { SOAL_B3 } from '@/lib/modul-b3'

// Indeks pilihan benar, urut sesuai SOAL_B3.
export const KUNCI_B3: readonly number[] = [2, 1, 1, 2, 1, 2, 3, 1, 1, 1]

export function nilaiKuisB3(jawaban: unknown): { skor: number; benar: boolean[] } | null {
  if (!Array.isArray(jawaban) || jawaban.length !== SOAL_B3.length) return null
  const benar: boolean[] = []
  for (let i = 0; i < SOAL_B3.length; i++) {
    const j = jawaban[i]
    if (!Number.isInteger(j) || (j as number) < 0 || (j as number) >= SOAL_B3[i].pilihan.length) return null
    benar.push(j === KUNCI_B3[i])
  }
  return { skor: benar.filter(Boolean).length, benar }
}

let skemaSiap: Promise<void> | null = null
export function ensureModulB3Schema(): Promise<void> {
  if (!skemaSiap) {
    skemaSiap = (async () => {
      await pool.query(`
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
      `)
    })().catch((error) => {
      skemaSiap = null
      throw error
    })
  }
  return skemaSiap
}
