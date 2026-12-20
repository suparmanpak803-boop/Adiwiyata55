# Ruang main bareng (multiplayer co-op)

Ruang teman 2-8 pemain untuk Adiwiyata Simulator. Satu ruang = satu
Cloudflare Durable Object (pola PartyServer), tanpa dependensi.

## Cara mengaktifkan

1. Deploy Worker dari folder ini: `npx wrangler deploy`
   (atau lewat API Cloudflare sesudah akun tersambung).
2. Pasang rahasia yang sama di dua tempat, nilai tidak lewat chat:
   - Worker: `npx wrangler secret put MULTIPLAYER_SECRET`
   - Vercel env: `MULTIPLAYER_SECRET` (acak, minimal 32 karakter)
3. Vercel env: `MULTIPLAYER_WS_URL=wss://adiwiyata-ruang-bareng.<subdomain>.workers.dev`
4. Deploy ulang situs. Halaman `/game/bareng` langsung bisa dipakai;
   sebelum env terpasang halaman menjawab jujur "belum diaktifkan".

## Keamanan

- Token HMAC 10 menit dari `/api/game/multiplayer/token`, hanya akun
  login terverifikasi. Isi token: id samaran + nama depan saja.
- Tanpa chat bebas, voice, gambar, atau tautan. Emote/frasa preset saja.
- Kode ruang 6 karakter, maks 8 pemain, ruang kedaluwarsa 2 jam,
  percobaan gabung maks 20 per menit per ruang.
- Server menentukan posisi sah (batas kecepatan), skor, dan hasil misi.
- Pembuat ruang bisa mengeluarkan pemain; 3 laporan dari pemain
  berbeda mengeluarkan terlapor; tiap pemain bisa menyembunyikan
  pemain lain di layarnya.
- Misi pertama "Patroli Pilah Bersama" memberi skor tim saja, belum
  hadiah ekonomi, supaya tidak menggandakan Koin Hijau. Hadiah akun
  menyusul lewat route server berbatas harian bila diputuskan.
- Kebijakan Privasi perlu menyebut ruang main bareng sebelum dibuka
  luas: nama depan + avatar terlihat sesama penghuni ruang, log
  seminimal mungkin di Durable Object (memori ruang, hilang saat
  ruang kedaluwarsa).
