# Ruang main bareng (multiplayer co-op)

Ruang teman 2-8 pemain untuk Adiwiyata Simulator. Satu ruang = satu
Cloudflare Durable Object, tanpa dependensi.

## Cara mengaktifkan (sudah live)

1. Worker `adiwiyata-ruang-bareng` di-deploy lewat API Cloudflare
   (akun tersambung di Muse), binding Durable Object `RUANG`
   class `RuangBareng`, migrasi sqlite v1.
2. Tidak ada rahasia yang dipasang manual: token ditandatangani situs
   dengan kunci turunan rahasia sesi yang sudah ada di Vercel
   (`lib/game/multiplayer-token.ts`), dan Worker memverifikasi token
   lewat callback ke `/api/game/multiplayer/verify`. Alamat ruang
   bawaan `wss://adiwiyata-ruang-bareng.suparmanpak803.workers.dev`
   bisa ditimpa env `MULTIPLAYER_WS_URL` bila perlu.
3. Tombol Main Bareng ada di sampul dan menu jeda game, menuju
   `/game/bareng`.

## Keamanan

- Token 10 menit dari `/api/game/multiplayer/token`, hanya akun
  login terverifikasi. Isi token: id samaran + nama depan saja.
- Tanpa chat bebas, voice, gambar, atau tautan. Emote/frasa preset saja.
- Kode ruang 6 karakter, maks 8 pemain, ruang kedaluwarsa 2 jam,
  percobaan gabung maks 20 per menit per ruang.
- Server menentukan posisi sah (batas kecepatan), skor, dan hasil misi.
- Pembuat ruang bisa mengeluarkan pemain; 3 laporan dari pemain
  berbeda mengeluarkan terlapor; tiap pemain bisa menyembunyikan
  pemain lain di layarnya.
- Misi pertama "Patroli Pilah Bersama" memberi skor tim saja, belum
  hadiah ekonomi, supaya tidak menggandakan Koin Hijau.
- Kebijakan Privasi `/privasi` menyebut ruang main bareng: nama
  depan + avatar terlihat sesama penghuni ruang, keadaan ruang hanya
  di memori Durable Object dan hilang saat kedaluwarsa.
