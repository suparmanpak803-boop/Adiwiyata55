# Audio suara natural dialog NPC

Audio per baris dialog statis di `public/game/audio-dialog/`
(`<npc>-<hash12>-v2.mp3`, MP3 mono 32 kbps 24 kHz, dimuat malas per baris
plus preload satu baris ke depan).
Baris dinamis tanpa berkas jatuh ke speechSynthesis perangkat dengan
profil nada per NPC di `suara-dialog.ts`.

## Jalur dan lisensi

- Model: **Gemini TTS** lewat Google AI Studio, dibuatkan atas
  persetujuan pengguna pada 14 Desember 2026 dan selesai lengkap
  542 dari 542 baris pada 16 Desember 2026. Antrean gabungan terdiri
  dari 246 baris dialog lama dan 296 baris statis misi baru Pekan
  Penilaian (Bab 1-6, delapan misi tambahan, Hari Penilaian, dan
  ending), dengan dedupe; total 32.761 karakter. Baris dinamis dan
  baris pemain tetap dibacakan speechSynthesis perangkat.
- Model yang terpakai bergilir mengikuti kuota yang tersedia:
  `gemini-3.8-flash-tts` 215 baris, `gemini-3.1-flash-tts-preview`
  188 baris, dan `gemini-2.5-flash-preview-tts` 139 baris.
  Billing tidak diaktifkan dan layanan berbayar lain tidak dipakai.
- Suara yang dipakai adalah suara preset Gemini, bukan kloning suara
  orang nyata. Magi, Ibu, dan Pak Plastik memakai suara contoh yang
  disetujui pengguna.
- Audio lama Supertonic 3 sudah diganti seluruhnya oleh hasil Gemini
  ini; empat berkas lama yang teksnya sudah berubah dan tidak ada di
  manifest baru ikut dihapus.

## Pemetaan suara

Arahan gaya per tokoh persisnya ada di skrip pembuat
(`buat-audio-gemini.py`). Kak Bimo memakai satu suara untuk dua id
NPC, dan Kak Naya memakai suara yang sama dengan id lamanya, jadi
25 id memakai 23 suara tokoh.

- Ibu: Sulafat, hangat tenang lembut, tempo pelan jelas.
- Magi: Leda, ceria tinggi imut penuh semangat, tempo lincah.
- Pak Plastik: Algenib, berat serak lambat, agak sinis menyimpan sedih.
- Kang Kantin: Achird, hangat ramah, tempo santai.
- Pak Kebun: Gacrux, dewasa bijak, tempo pelan tenang.
- Mbak Rani: Pulcherrima, gaya penyiar jelas tegas, tempo teratur.
- Bu Sari: Kore, tenang berwibawa lembut, tempo jelas.
- Dimas: Zubenelgenubi, muda santai akrab, tempo agak cepat.
- Sinta: Laomedeia, muda ceria bersemangat, tempo lincah.
- Kak Yoga (npc-tangkap-sampah): Fenrir, energik bersemangat, tempo
  cepat jelas.
- Kak Dara (npc-kuis): Aoede, ringan ceria, tempo jelas.
- Kak Bimo (npc-trashketball dan npc-bank-sampah): Orus, tegas santai,
  tempo jelas.
- Pak Sehat (npc-lingkungan-sehat): Schedar, tenang jelas, tempo
  teratur.
- Kak Lala (npc-edu-lingkungan): Autonoe, cerah ramah, tempo jelas.
- Kak Raka (npc-inovasi-hijau): Sadachbia, hidup penasaran, tempo
  bersemangat.
- Mbak Dewi (npc-kantin-hijau): Despina, lembut rapi, tempo tenang
  jelas.
- Kak Fajar (npc-data-hijau): Sadaltager, berpengetahuan teratur,
  tempo jelas.
- Kak Naya (npc-eco-communication dan kak-naya): Erinome, jernih
  komunikatif, tempo jelas.
- Pak Jaka (npc-jejaring-hijau): Rasalgethi, hangat berwibawa, tempo
  tenang.
- Narator: Charon, dalam berwibawa, tempo pelan jelas.
- Penilai: Iapetus, formal jernih berwibawa, tempo teratur jelas.
- Raka: Puck, muda usil suka menggoda, tempo lincah.
- Teman Raka: Umbriel, muda santai cuek, tempo agak cepat.

## Regenerasi

Skrip ada di `~/workspace/tts-dialog/` di mesin pengembang:
`kumpulkan-baris.mjs` mengumpulkan baris dialog lama dari `lib/` ke
`baris-dialog.json`, `kumpulkan-baris-baru.mjs` mengumpulkan baris
misi baru ke `baris-dialog-baru.json`, dan `buat-audio-gemini.py`
menggabungkan keduanya dengan dedupe lalu menghasilkan MP3 di
`gemini-audio/` lewat helper konektor Gemini (kunci tidak pernah
dibaca skrip), dengan limiter dan fade-out dinamis 0,4 detik
terakhir. Kemajuan tersimpan di `gemini-progress.json`; menjalankan
ulang skrip melanjutkan dari sisa tanpa mengulang baris yang sudah
jadi, dan berhenti rapi bila kuota habis.

Nama berkas berbasis hash FNV-1a 64-bit atas `npc|teks` (12 hex
pertama) ditambah sufiks versi, sama persis dengan `hashBarisDialog`
dan `VERSI_AUDIO_DIALOG` di `suara-dialog.ts`, jadi baris yang
teksnya berubah otomatis jadi berkas baru dan baris lama bisa
dihapus. Hash itu hash teks, bukan isi audio, dan berkas dilayani
cache immutable setahun: setiap perbaikan ISI audio dengan teks yang
sama (seperti penggantian rekaman pembaca prompt 17 Desember 2026)
wajib menaikkan sufiks versi (v2 sejak 18 Desember 2026) dan
mengganti nama berkas serta kunci manifest, kalau tidak HP pemain
terus menyajikan rekaman lama dari cache. Sesudah regenerasi lengkap, salin semua MP3 ke
`public/game/audio-dialog/`, perbarui
`lib/apa-itu-adiwiyata/content/audio-dialog-manifest.ts` dari kunci
kemajuan, dan hapus berkas MP3 yang tidak ada di manifest. Jangan
deploy setengah jadi: suara lama tetap tayang sampai pengganti
lengkap.
