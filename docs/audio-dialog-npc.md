# Audio suara natural dialog NPC

Audio per baris dialog statis di `public/game/audio-dialog/`
(`<npc>-<hash12>.mp3`, MP3 mono 32 kbps 24 kHz, dimuat malas per baris).
Baris dinamis tanpa berkas jatuh ke speechSynthesis perangkat dengan
profil nada per NPC di `suara-dialog.ts`.

## Jalur dan lisensi

- Model: **Supertonic 3** oleh Supertone Inc., dijalankan lokal di CPU
  lewat sherpa-onnx int8 (`sherpa-onnx-supertonic-3-tts-int8-2026-05-11`
  dari rilis `tts-models` k2-fsa/sherpa-onnx di GitHub).
- Lisensi model: **BigScience OpenRAIL-M**. Mengizinkan pemakaian dan
  penyebaran audio hasil, termasuk komersial, dengan daftar larangan
  penyalahgunaan (peniruan orang tanpa izin, penipuan, dan sejenisnya)
  yang tidak dilakukan di sini. Suara yang dipakai adalah 10 suara
  preset bawaan model (F1-F5, M1-M5), bukan kloning suara orang nyata.
- Tanpa akun, tanpa billing, tanpa API cloud. Jalur tidak resmi seperti
  endpoint internal Edge Read Aloud sengaja tidak dipakai.

## Pemetaan suara

sid `voice.bin`: 0-4 = F1-F5 (perempuan), 5-9 = M1-M5 (laki-laki).
Nada digeser per karakter dengan rubberband (tempo tetap) dan
kecepatan diatur saat sintesis; rincian persisnya di skrip pembuat.

- Ibu F1 hangat tenang; Magi F2 ceria nada dinaikkan; Pak Plastik M2
  dalam lambat berat; Kang Kantin M5 hangat; Pak Kebun M2 tua pelan;
  Mbak Rani F3 gaya penyiar; Bu Sari F4 tenang; Dimas M4 muda;
  Sinta F5 muda ceria; Kak Yoga M1 energik cepat; Kak Dara F2;
  Kak Bimo M1 (termasuk NPC Bank Sampah, tokoh yang sama);
  Pak Sehat M3; Kak Lala F5; Kak Raka M1; Mbak Dewi F3;
  Kak Fajar M4; Kak Naya F4; Pak Jaka M3; Narator M3 berwibawa.

## Regenerasi

Skrip ada di `~/workspace/tts-dialog/` di mesin pengembang
(`kumpulkan-baris.mjs` mengumpulkan baris statis dari `lib/`,
`buat-audio.py` menghasilkan MP3 dan `manifest.json`). Nama berkas
berbasis hash FNV-1a 64-bit atas `npc|teks` (12 hex pertama), sama
persis dengan `hashBarisDialog` di `suara-dialog.ts`, jadi baris yang
teksnya berubah otomatis jadi berkas baru dan baris lama bisa dihapus.
Sesudah regenerasi, perbarui
`lib/apa-itu-adiwiyata/content/audio-dialog-manifest.ts` dari
`manifest.json` dan hapus berkas MP3 yang tidak ada di manifest.
