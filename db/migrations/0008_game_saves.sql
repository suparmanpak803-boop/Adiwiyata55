-- ---------- migrations/0008_game_saves.sql ----------
-- Simpanan game "Apa itu Adiwiyata" ikut akun (Fase 1, 2 Des 2026).
-- Satu baris per pengguna: seluruh CampaignSave (JSONB) + waktu server
-- (disimpan_pada) sebagai penentu aturan bentrok "yang terbaru menang"
-- (keputusan Fase 0 (c)). Dijalankan admin lewat tombol "Perbaiki tabel
-- yang hilang" di /admin/diagnostik (idempotent — aman dijalankan ulang).
-- Baris 'simpan_server' di game_settings adalah saklar darurat: admin
-- mematikan sinkronisasi dengan UPDATE aktif = false tanpa deploy ulang
-- game kembali ke mode lokal penuh. Bila baris belum ada, route
-- menganggap sinkronisasi aktif.
CREATE TABLE IF NOT EXISTS public.game_saves (
  user_id uuid PRIMARY KEY,
  "save" jsonb NOT NULL,
  save_version integer NOT NULL DEFAULT 1,
  disimpan_pada timestamptz NOT NULL DEFAULT now(),
  diperbarui_pada timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS game_saves_user_idx ON public.game_saves (user_id);
INSERT INTO public.game_settings (game_key) VALUES ('simpan_server')
  ON CONFLICT (game_key) DO NOTHING;
