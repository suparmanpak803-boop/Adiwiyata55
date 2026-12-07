# PRD — Situs Web Adiwiyata SMAN 55 Jakarta

Dokumen ini menjelaskan keadaan situs web Adiwiyata SMAN 55 Jakarta **sebagaimana adanya** pada 7 Desember 2026. Dokumen ini bukan daftar keinginan: hanya hal yang terbukti ada di kode (`~/workspace/adiwiyata55-fixed/`) atau yang sudah diputuskan dan dicatat di memori proyek yang ditulis di sini. Hal yang belum bisa dipastikan ditandai **perlu konfirmasi**.

- Situs live: https://www.adiwiyata55jkt.my.id
- Repo: https://github.com/suparmanpak803-boop/Adiwiyata55 (publik)
- Tumpukan teknologi: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, PostgreSQL di Neon, Neon Auth (Better Auth), Vercel (hosting + cron), Vercel Blob (penyimpanan file saat ini)
- Bahasa antarmuka: Bahasa Indonesia. Teks antarmuka tidak memakai emoji.

---

## 1. Latar belakang dan tujuan

SMAN 55 Jakarta menjalankan program Adiwiyata, yaitu program sekolah peduli dan berbudaya lingkungan hidup (PBLHS). Situs ini adalah pusat digital program tersebut untuk warga sekolah: guru dan siswa SMAN 55 Jakarta.

Tujuan situs:

1. **Menampilkan program Adiwiyata ke publik** — profil sekolah, program dan kegiatan, dokumentasi, publikasi, dan dokumen.
2. **Mencatat dan memantau pemilahan sampah** — setoran sampah per kelas ke 5 bak, dashboard monitoring, dan leaderboard.
3. **Mengelola laporan** — laporan kegiatan kader dan laporan serta saran dari warga sekolah, termasuk foto.
4. **Mengedukasi lewat permainan** — game "Apa itu Adiwiyata" di `/game` dan video edukasi di `/edukasi`.
5. **Membantu lewat maskot Magi** — maskot melayang di portal dan asisten tanya-jawab "Tanya Magi".

Alur cerita situs mengikuti "Masalah — Aksi — Bukti" dan kalimat "Bumi ini kita pinjam dari generasi mendatang".

Kontak resmi sekolah (ditampilkan di footer):

- Alamat: Jl. Potlot II No. 2, RT.2/RW.3, Duren Tiga, Kec. Pancoran, Jakarta Selatan 12760
- Telepon: (021) 7996120
- Email: sman55jaksel@gmail.com

---

## 2. Pengguna dan peran

### 2.1 Peran

Ada tiga peran aplikasi. Database menyimpan nilai `admin`, `officer`, dan `visitor`; aplikasi memetakannya menjadi `admin`, `petugas`, dan `pengunjung` (pemetaan hanya di `lib/auth/access.ts` dan `app/actions/admin-users.ts`).

| Peran | Arti | Cara mendapatkannya |
|---|---|---|
| Pengunjung | Akun yang sudah login tetapi belum diberi peran petugas/admin | Default saat akun baru dibuat |
| Petugas | Warga sekolah yang ditetapkan admin, beserta kelas tugas dan masa berlaku akses | Ditetapkan admin di halaman Akses Pengguna (`/admin/petugas`), satu per satu atau massal lewat daftar email |
| Admin | Pengelola situs | Ditetapkan admin lain; pemberian peran admin lewat bulk hanya menaikkan akun biasa/pengunjung yang ditulis eksplisit `\|admin\|` |

Aturan masa berlaku:

- **Petugas yang masa berlakunya habis otomatis kembali menjadi pengunjung** (kelas tugas dikosongkan). Aturan ini diberlakukan di `lib/auth/access.ts` setiap kali peran dibaca.
- **Masa berlaku admin hanya tercatat, tidak membuat admin kedaluwarsa otomatis.** Bila admin benar-benar harus kedaluwarsa, itu perubahan terpisah yang menunggu keputusan pengguna.
- Akun sendiri tidak pernah diubah lewat tambah petugas massal, dan admin lain tidak pernah diturunkan lewat bulk.

### 2.2 Jenis pengguna

Setiap akun juga punya jenis pengguna: **Siswa**, **Guru**, atau **Staff TU**. Jenis ini **hanya label, bukan izin** — izin tetap berasal dari peran di atas.

- Jenis default adalah Siswa.
- **Hanya admin yang bisa mengubah jenis pengguna**, di halaman Akses Pengguna (aksi `setJenisPengguna`, rate limit 10/menit).
- Siswa: memilih kelas (X/XI/XII) dan nomor absen 01–36.
- Guru: bagian kelas menjadi "Kelas yang diampu", tanpa input absen; server memaksa absen menjadi null; badge "Guru".
- Staff TU: bagian kelas dan menu Riwayat Aktivitas Kelas disembunyikan; badge "Staff TU"; server menolak simpan kelas/absen.
- Admin boleh mengubah jenis dirinya sendiri.

Kelas dan nomor absen yang dipilih pengguna disimpan di server (kolom `nomor_absen` dan `jenis_pengguna` di tabel `adiwiyata_user_roles`) dan menjadi default pada form setoran serta filter monitoring. Kolom-kolom ini baru ada di database setelah admin mengetuk "Perbaiki tabel yang hilang" di `/admin/diagnostik` sekali; sebelum itu simpan kelas gagal dengan pesan yang jujur, dan semua akun tampil sebagai Siswa.

### 2.3 Hak akses per fitur (ringkas)

- **Tanpa login (publik):** beranda publik `/adiwiyata` beserta sub-halamannya (tentang, profil, program, dokumentasi, publikasi, dokumen), `/edukasi`, dan pencarian pengunjung.
- **Wajib login (semua peran):** portal `/` (beranda portal setelah login), `/game`, `/leaderboard`, `/laporan`, `/laporan/baru`, `/laporan-kader`, `/adiwiyata/struktur` (struktur wajib login, berisi daftar asli dari SK).
- **Petugas dan admin:** input laporan/setoran sampah untuk seluruh kelas (batas kelas penugasan saat input sudah dihapus; timpa setoran yang sama boleh dilakukan petugas/admin mana pun), laporan kinerja kader, kelola laporan.
- **Admin saja:** semua halaman `/admin/*` (Akses Pengguna, Pengaturan Game, Diagnostik, Slider Beranda, Struktur, Dokumen, Laporan admin, Informasi Adiwiyata), tambah petugas massal, atur video edukasi, atur slider, atur informasi, editor struktur, unggah massal hari libur, pratinjau dan pemulihan rollover tahun ajaran.

Keluar (sign-out) hanya lewat menu profil di beranda portal. Tombol Keluar di halaman admin sudah dihapus.

---

## 3. Peta halaman

### 3.1 Halaman publik (tanpa login)

| Rute | Isi |
|---|---|
| `/adiwiyata` | Beranda publik: slider "Sorotan Adiwiyata" (full-bleed kiri-kanan, tinggi dibatasi), marquee "PILAH • TANAM • RAWAT • BANK SAMPAH • MAGGOT • KOMPOS •", kartu kegiatan, dan tautan ke sub-halaman. Navigasi beranda publik selalu lewat hamburger di semua lebar layar. |
| `/adiwiyata/tentang` | Tentang program Adiwiyata SMAN 55 |
| `/adiwiyata/profil` | Profil sekolah |
| `/adiwiyata/program` | Program dan kegiatan (termasuk 15 kader Adiwiyata) |
| `/adiwiyata/dokumentasi` | Dokumentasi kegiatan (foto) |
| `/adiwiyata/publikasi` | Publikasi |
| `/adiwiyata/dokumen` | Dokumen dan arsip yang bisa diunduh |
| `/adiwiyata/struktur` | Struktur Adiwiyata — **wajib login**, daftar asli dari SK No. 027/2026, tanpa nomor WhatsApp |
| `/edukasi` | Video Edukasi Lingkungan (punya footer sendiri, `.education-footer`) |
| `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password` | Halaman masuk/daftar/pemulihan kata sandi (gaya sendiri, terpisah dari palet situs) |

### 3.2 Halaman setelah login (portal)

| Rute | Isi |
|---|---|
| `/` | Portal Adiwiyata: beranda setelah login dengan menu drawer (MENU UTAMA), kartu bento, Magi melayang, dan dropdown profil (foto + nama depan saja di trigger) |
| `/game` | Game "Apa itu Adiwiyata" (lihat bagian 4.5) |
| `/leaderboard` | Leaderboard (lihat bagian 4.4) |
| `/laporan` | Daftar laporan dan saran |
| `/laporan/baru` | Form laporan/saran baru |
| `/laporan/[id]` | Detail satu laporan |
| `/laporan-kader` | Formulir Laporan Kinerja Kader |

Menu drawer portal (MENU UTAMA): Beranda, Video Edukasi, Daftar Kelas & Petugas, Dashboard Monitoring, Input Laporan, Pengaturan Sheets, Atur Video Edukasi, Dokumen & Arsip, Syarat dan Ketentuan Petugas, Atur Informasi Adiwiyata, Akses Pengguna, Slider Beranda, Struktur Adiwiyata, Leaderboard, Main Game, Laporan & Saran, Kelola Laporan, Laporan Kinerja Kader, Pengaturan Game. Sebagian item hanya tampil untuk peran tertentu (misalnya item admin hanya untuk admin).

### 3.3 Halaman admin

| Rute | Isi |
|---|---|
| `/admin/petugas` | Akses Pengguna: kelola peran dan jenis pengguna, tambah petugas massal (`email\|peran\|durasi`) |
| `/admin/game` | Pengaturan Game (seksi pengaturan di atas, pengelola Konten di bawah pada jangkar `#konten`: 4 tab Soal kuis, Item sampah, Misi mingguan, Video edukasi; cari/filter/CSV/tambah/ubah/duplikat/aktifkan/hapus/paginasi) |
| `/admin/game/konten` | Rute lama; dialihkan (setelah cek admin) ke `/admin/game#konten` |
| `/admin/diagnostik` | Diagnostik: ukuran database, 8 tabel terbesar, cadangan terakhir, "Perbaiki tabel yang hilang", pratinjau dan pemulihan rollover tahun ajaran |
| `/admin/slider` | Slider Beranda: kelola slide dan gambar |
| `/admin/struktur` | Editor struktur Adiwiyata |
| `/admin/dokumen` | Dokumen (unggah dokumen kegiatan) |
| `/admin/laporan` | Kelola laporan |
| `/admin/adiwiyata/informasi` | Atur Informasi Adiwiyata (juga dirender di dalam portal supaya drawer MENU UTAMA tidak hilang) |

### 3.4 Halaman yang sengaja tidak diindeks mesin pencari

Sitemap (`app/sitemap.ts`) hanya memuat 8 URL publik: `/adiwiyata`, `/adiwiyata/tentang`, `/adiwiyata/profil`, `/adiwiyata/program`, `/adiwiyata/dokumentasi`, `/adiwiyata/publikasi`, `/adiwiyata/dokumen`, `/edukasi`. Halaman `/`, `/adiwiyata/struktur`, halaman login, `/game`, `/leaderboard`, `/laporan`, `/laporan-kader`, dan `/admin/*` sengaja tidak dimasukkan (noindex + disallow).

---

## 4. Fitur per modul

### 4.1 Beranda publik dan portal

- **Slider beranda** ("Sorotan Adiwiyata"): gambar kegiatan dengan judul; dikelola admin di `/admin/slider`; gambar disimpan sebagai bytea di database (tabel `slider_images`).
- **Pencarian pengunjung**: route `/api/cari` + overlay di header; mencari konten publik.
- **Footer**: footer umum (`.site-footer` di `/`, `.adi-footer` di `/adiwiyata/*`, `.education-footer` di `/edukasi`, dan `footer-umum.tsx` di halaman lain seperti `/admin/*`, `/laporan`, `/leaderboard`, 404). Footer memuat 10 tautan navigasi, blok kontak sekolah, dan © 2026. Footer umum **tidak** tampil di `/game*` dan di keempat halaman login.
- **Animasi**: reveal saat scroll, CountUp pada angka, judul slider kata per kata, bilah progres gulir; semuanya dimatikan bila pengguna memakai `prefers-reduced-motion`.
- **Gaya "Minimalis Berani"** di beranda: judul hero Fredoka 600 raksasa, kicker berbentuk pil stiker, Magi kecil SVG di pojok hero, tombol hero berbentuk pil 52px dengan bayangan keras, kartu bento/kegiatan dengan border 2px dan radius 20px. Catatan: hero publik `.adi-hero` adalah dead code — beranda publik menampilkan slider, jadi aturan hero baru tidak terlihat di live; belum diputuskan apakah hero lama dikembalikan atau gaya dialihkan ke judul slider.
- **Profil pengguna (dropdown di header portal)**: ganti foto (unggah JPG/PNG/WebP maks 2 MB, center-crop 256px, saat ini disimpan di localStorage per perangkat), 4 avatar preset SVG (daun, tumbler, bumi, siswa), statistik asli (setoran, hari tumbler, Koin Hijau game dari simpanan lokal perangkat ini — bila kosong tampil "Belum ada data"), pemilih kelas + absen 01–36 (tersimpan di server), switch tema, Riwayat Aktivitas Kelas, Edit Nama (nama tampilan lokal per perangkat). Tidak ada Ganti Password (login Google OAuth — diganti menu "Kelola Akun Google"); tidak ada NISN (hanya nama + email). Trigger chip hanya menampilkan foto 36px + nama depan + panah bawah.
- **Tema terang/gelap**: tersedia lewat switch tema di panel profil. **Perlu konfirmasi**: apakah pilihan tema sudah persisten per perangkat atau masih kembali ke default setiap kali dibuka (catatan 3 Des: tema tidak persisten; tawaran untuk membuatnya persisten belum dijawab pengguna).

### 4.2 Pemilahan sampah dan monitoring

- **Input Laporan (setoran sampah)**: petugas/admin mencatat setoran sampah per kelas ke 5 bak (lihat bagian 5.1). Input dibuka untuk seluruh petugas ke seluruh kelas; rekap Spreadsheet tetap terkunci ke kelas penugasan.
- **Dashboard Monitoring**: 4 kartu KPI (total terpilah, tingkat pilah, kebiasaan membawa tumbler dan lunch box, kelas terbaik), grafik tren residu/komposisi/ranking kelas, tabel per kelas dengan badge Hijau/Kuning/Merah, dan insight otomatis. Catatan: konsep dashboard ini diminta 22 Nov 2026; **perlu konfirmasi** apakah seluruh isi dashboard ini sudah dibangun atau masih sebagian konsep.
- **Daftar Kelas & Petugas**: daftar kelas (X/XI/XII) beserta petugasnya.
- **Dokumen & Arsip**: dokumen kegiatan dan arsip (lihat bagian 5.4).

### 4.3 Laporan

- **Laporan & Saran** (`/laporan`, `/laporan/baru`): warga sekolah mengirim laporan atau saran, bisa dengan foto. Foto laporan diunggah ke **Vercel Blob** (maks 3 MB per foto, rate limit 15 unggahan/10 menit per pengguna) dan dicatat di tabel `laporan_foto_unggahan`. Rencana pindah ke Backblaze B2 belum dibangun (lihat bagian 6.3).
- **Kelola Laporan** (`/admin/laporan`): admin melihat, mengubah status, mengekspor, dan menyinkronkan laporan; ada pengaturan dan statistik laporan.
- **Laporan Kinerja Kader** (`/laporan-kader`): formulir laporan kinerja kader Adiwiyata (15 kader: Pilah, Olah Organik, Maggot, Bank Sampah dan Daur Ulang, Lingkungan Sehat, Hijau dan Biodiversitas, Energi Lestari, Air Lestari, Edu-Lingkungan, Budaya Lingkungan, Inovasi Hijau, Kantin Hijau, Data Hijau, Eco-Communication, Jejaring Hijau). Koordinator Edu-Lingkungan adalah Rusdy Saleh, S.Pd. **Perlu konfirmasi**: tautan Google Form untuk laporan ini (formId + 7 entry ID) belum dihubungkan — pengguna berkata akan menghubungkannya nanti.

### 4.4 Leaderboard

Halaman `/leaderboard` punya 4 tab:

| Tab | Isi |
|---|---|
| Sampah Kelas | Peringkat kelas berdasarkan setoran sampah, dengan rata-rata per hari sekolah (lihat bagian 5.2) dan badge Hijau ≥80% / Kuning 50–79% / Merah <50% |
| Pengguna | Peringkat pengguna berdasarkan poin arkade periode ini (Tangkap Sampah + Kuis); nama tampil sebagai inisial bila pengaturan "Tampilkan sebagai inisial" aktif |
| Kampanye | Peringkat Koin Hijau sepanjang waktu dari game "Apa itu Adiwiyata"; sumber datanya **hanya** tabel `game_saves`; nama memakai nama panggilan game ("Anonim" bila sembunyikan nama aktif) |
| Riwayat | Riwayat periode leaderboard sebelumnya |

Aturan tampilan nama: nama lengkap hanya untuk baris sendiri atau untuk admin; pengguna lain tampil sebagai inisial. `user_id` mentah tidak lagi keluar di `/api/leaderboard` — diganti penanda `milik_saya`.

Periode leaderboard direset otomatis lewat cron `/api/cron/leaderboard-reset` (Vercel Cron, setiap hari 18:00 UTC — lihat `vercel.json`).

### 4.5 Game "Apa itu Adiwiyata" (`/game`)

Game edukasi berupa dunia sekolah yang dijelajahi pemain, bukan kuis biasa.

- **Misi**: 14 misi — 6 misi utama (satu per bab: Budaya Lingkungan, Pilah, Maggot, Olah Organik, Air & Energi Lestari, Hijau dan Biodiversitas) dan 8 misi tambahan (tugas kader). Tiap misi dibuka dengan cover + 1 baris tugas, tanpa kartu dialog panjang. Tiap misi punya mekanik yang berbeda.
- **Dunia**: peta per tempat — Gerbang, Kantin, Kebun, Pos Maggot, Taman, Rumah. Peta Rumah adalah titik awal: kasur (+30 lapar/+30 haus, 1x/hari), kulkas (+30 haus), Ibu (uang saku Rp5.000 + sarapan +40 lapar, 1x/hari), pintu "Berangkat ke Sekolah"; pulang lewat portal "Jalan Pulang" di Gerbang.
- **Sistem hidup**: lapar dan haus, uang (Rp) dan Koin Daun, Toko Kantin, hadiah harian siklus 7 hari.
- **Pilah 5 bak asli SMAN 55**: pilah benar +5 Koin Hijau + Rp200 per item; pilah memakai gambar item (bukan kategori). Dek sampah harian: 12 item berbeda tiap hari dari 54 ikon sampah.
- **Bank Sampah** di kebun: setor +Rp500 + 5 Koin Hijau per sampah.
- **Eco-Shop**: Sepatu Eco-Runner 150 Koin Hijau, Pin Duta 100 Koin Hijau (diskon kantin 25%), Panel Surya 200 Koin Hijau (+20 Skor Adiwiyata).
- **Skor Adiwiyata**: pohon +5, panel surya +20, misi utama pertama +5.
- **Arkade**: Tangkap Sampah dan Kuis Adiwiyata dimainkan lewat NPC di dunia (Kak Yoga dan Kak Dara), bukan menu terpisah; ditambah Trashketball (lempar ketapel; versi flick seperti reels sempat dibangun 4 Des lalu dibatalkan pengguna 5 Des dan dikembalikan ke ketapel).
- **Tampilan**: peta full-layar (100vw × 100vh, tanpa scroll halaman); kartu HUD kiri atas (Koin Hijau, Skor Adiwiyata, lokasi, Lapar, Haus, Rp, Koin Daun) + tombol bantuan/mute/fullscreen; menu vertikal kanan (Jelajah, Misi, Ensiklopedia, Peringkat, Profil) membuka panel slide-in dari kanan; pill petunjuk keyboard tengah bawah (memudar sekitar 8 detik); dialog NPC sebagai overlay bawah-tengah. Panel tiap misi/arkade ada di **kiri** (ubin gambar + judul + tombol Jeda/Tanya/Suara/Keluar); di HP panel menjadi strip horizontal di atas area main. Semua 16 layar game (14 misi + Tangkap Sampah + Kuis) punya title screen dan tombol Jeda/Keluar. Satu pengaturan volume global (`save.muted`) membisukan semua game. Catatan: saat panel kanan terbuka bersamaan dengan banner misi, panel menutupi ujung kanan banner sekitar 109px (tombol Tutup banner tetap bisa diklik) — belum diperbaiki, menunggu keputusan pengguna.
- **Cerita**: premis "Peduli menang karena satu orang berani melakukannya lebih dulu, walau pernah ditertawakan". Tokoh utama dan Pak Plastik berbagi luka yang sama (pernah ditertawakan karena peduli) dan kalimat yang sama ("Bukan urusanku. Nanti juga ada yang beresin."). Magi adalah bukti hidup tema (sampah jadi kehidupan, bisa sakit kalau pakannya salah). Kata "kader" dihapus dari teks game.
- **Simpanan ikut akun** (Fase 0–2 selesai): simpanan lengkap, yang terbaru menang (jam server), nama panggilan + sembunyikan nama ("Anonim"), tetap bisa main offline lalu antre dan sinkron. Endpoint `GET/POST /api/game/save` (wajib login, rate limit simpan 10/60 detik, body maks 60 KB, UPSERT + kunci advisory); saklar darurat `simpan_server` di `game_settings` (bisa dimatikan lewat SQL Neon bila perlu). Game mengirim simpanan saat momen penting (misi selesai, hadiah, beli barang, koin arkade, pilah/setor, tamat) dan tiap 60 detik bila ada perubahan; antrean offline `aia-sync-antrean-v1`, coba lagi maks 5x. Penjaga bentrok dua lapis: klien membandingkan waktu dulu, server menolak kiriman lebih tua dengan 409 `server-lebih-baru` (selisih >5 detik) tanpa menimpa. Penanda HUD: "Tersimpan di akunmu" / "Belum tersimpan ke server (offline)" / "Ada simpanan lebih baru di akunmu" / "Hanya tersimpan di perangkat ini". **Fase 3 (progres ikut ke HP lain) belum dibangun.** Kenaikan Koin Hijau dibatasi 500/hari (lihat bagian 7).
- **Konten game** dikelola admin di `/admin/game#konten`: soal kuis, item sampah, misi mingguan, video edukasi.

### 4.6 Video edukasi (`/edukasi`)

Halaman Video Edukasi menampilkan video edukasi lingkungan (cara memilah sampah, daur ulang, membuat kompos, memakai wadah makan guna ulang). Video diatur admin lewat "Atur Video Edukasi" di portal dan tab Video edukasi di `/admin/game#konten`. **Video edukasi menunggu admin mengaktifkan video** — cek visual masih menunggu. Kategori video didefinisikan di `lib/education-video-categories.ts`.

### 4.7 Struktur Adiwiyata

Halaman `/adiwiyata/struktur` menampilkan struktur pengurus dan kader dari **SK No. 027/2026** (daftar asli, tanpa nomor WhatsApp). Struktur bisa diubah admin dari panel (`/admin/struktur`) tanpa edit kode: tabel `struktur_petugas` (baris 'utama'), fallback ke data default SK bila hilang atau validasi gagal; simpan (UPSERT) + "Kembalikan ke data SK"; cek admin + rate limit 30/jam. Menu "Struktur Adiwiyata" di drawer portal hanya untuk admin. Gate login halaman publik tidak berubah.

Pengurus menurut SK: Pengarah Wahyu Kresnadi; Penanggung jawab Misa Mahfud, Sri Petnowanti, Rochmad Supriyono, Elvira Nurwahyuni; Ketua Lisa Febrianti; Wakil Ketua Inne Sintiya Rahmah; Koordinator Pilah Shofwan Iskandar. Lampiran I SK memuat 581 nama.

### 4.8 Magi

Magi adalah maskot tunas SMAN 55. Ada dua wujud:

1. **Magi melayang** di portal (`components/adiwiyata/magi-melayang.tsx`, namespace `mgm2-*`): tunas krem, daun mint, mood idle/happy/angry/dizzy, gelembung ucapan, label "Magi". Gestur: seret, usap = senang, goyang = pusing; ketuk 1x = senang, 2x = marah; diam (tidak berjalan sendiri). Menu titik tiga: Beri makan, Ajak menari, Tidur/Bangun, Sembunyikan Magi (kunci `magi-sembunyi-v1` di localStorage); tombol daun kecil memunculkannya lagi. Ukuran 96px desktop / 84px HP; tanpa emoji (efek hati/bintang memakai SVG). Magi di halaman masuk dan di game tidak disentuh.
2. **Tanya Magi** (`POST /api/magi-tanya`, wajib login): asisten tanya-jawab berbasis AI. Aturan lengkap di bagian 5.6.

### 4.9 PWA

Situs bisa dipasang dari Chrome HP seperti aplikasi (ikon di layar utama, dibuka layar penuh tanpa bilah browser), live sejak 29 Nov 2026:

- `app/manifest.ts` (nama "Adiwiyata55 — SMAN 55 Jakarta", display standalone, orientasi portrait) + 4 ikon dari logo (`public/icons/`: 192, 512, maskable 512, apple-touch 180) + metadata iOS.
- Service worker hand-rolled `public/sw.js` (cache `adiwiyata55-v1`): navigasi network-first tanpa ditulis ke cache; hanya aset statis yang di-cache; `/api/*` network-only, tidak pernah di-cache; skipWaiting + clients.claim.
- Tidak dibangun: tombol pasang kustom, halaman offline, push notification, TWA/APK Play Store. Uji pasang sungguhan di HP belum dilakukan pengguna.

### 4.10 SEO dan analitik

- SEO teknis live sejak 24 Nov 2026: metadata per halaman, sitemap (8 URL publik, lastmod 27 Nov 2026), robots, JSON-LD (termasuk VideoObject untuk `/edukasi`).
- Google Analytics 4: ID `G-5NRM2FJHWQ`, terpasang di `app/layout.tsx`, Realtime terverifikasi 1 pengguna dari Indonesia (26 Nov 2026).
- Domain baru `https://www.adiwiyata55jkt.my.id` hidup dan terverifikasi; domain lama `adiwiyata55-cwpr.vercel.app` dialihkan permanen (308) ke domain baru sejak 1 Des 2026. DNS sesuai rekomendasi Vercel (A apex 76.76.21.21, CNAME www ke cname.vercel-dns.com, NS Cloudflare). **Google belum mengindeks domain baru secara penuh** (cek `site:` 1 Des = 0 hasil).
- Pendaftaran sitemap di Google Search Console membutuhkan akun Google pengguna dan belum dilakukan.

---

## 5. Aturan bisnis yang sudah diputuskan

### 5.1 Lima bak sampah

Sistem asli SMAN 55 memakai 5 bak. Warna bak dipakai konsisten di situs, game, dan jawaban Magi:

| Bak | Warna | Contoh isi |
|---|---|---|
| Organik | `#4d8a4f` (hijau) | Sisa makanan, kulit buah, daun kering, sisa nasi |
| Anorganik | `#3b7ea1` (biru) | Plastik, botol plastik, kaleng, kaca, gelas boba |
| Kertas | `#c98a2e` (cokelat-oranye) | Koran, kardus, buku bekas, kertas |
| Residu | `#7a7a7a` (abu-abu) | Masker bekas, tisu kotor, sampah yang tidak bisa didaur ulang |
| B3 | `#a13b3b` (merah) | Baterai bekas, lampu neon, obat kedaluwarsa, kaleng cat |

**Plastik masuk Anorganik, bukan bak lain.** Warna-warna ini tidak boleh diubah tanpa keputusan pengguna (usulan palet baru ala alma.food beserta warna bak baru — Anorganik kuning, Kertas biru — sempat diputuskan 2 Des lalu **dibatalkan pengguna di hari yang sama** sebelum diterapkan).

### 5.2 Hari sekolah efektif dan hari libur

- **Hari sekolah efektif = jumlah hari Senin–Jumat pada rentang periode, dikurangi tanggal libur yang tercatat** di tabel `hari_libur` (`lib/hari-sekolah.ts`). Sabtu dan Minggu selalu dihitung libur.
- Rata-rata per hari sekolah di leaderboard sampah memakai hitungan ini.
- Daftar libur mulai kosong; diisi admin di `/admin/game` seksi 04. Tanggal akhir pekan boleh disimpan tanpa merusak hitungan.
- **Unggah massal hari libur** (live 7 Des 2026): unggah PDF (maks 5 MB) atau tempel daftar (satu entri per baris); format tanggal yang diterima: `2026-12-24`, `24/12/2026`, `24-12-2026`, `24 Desember 2026`, `24 Des 2026`; keterangan diambil dari sisa teks baris (maks 100 karakter). **Pratinjau wajib sebelum simpan** (baru vs duplikat, lencana Sabtu/Minggu + "Sudah ada", baris tidak terbaca + alasan). Simpan lewat `simpanLiburMassal` (admin, rate limit 10/jam, maks 200 tanggal, duplikat dilewati, keterangan lama tidak ditimpa). Uji end-to-end (pratinjau PDF lalu simpan) masih menunggu login admin pengguna.

### 5.3 Pergantian tahun ajaran (rollover)

- **Jadwal: Senin, 12 Juli 2027** (cron tahunan `/api/cron/tahun-ajaran`, 12 Juli 00:00 WIB — `0 17 11 7 *` UTC di `vercel.json`), atau pemicu manual admin di `/admin/diagnostik` dengan pratinjau terlebih dahulu.
- **Hanya kelas XI yang naik ke XII secara otomatis** (orangnya tetap sama).
- **Kelas X lama diarsipkan, tidak naik otomatis ke XI** — karena jurusan dan rolling: siswa kelas X diacak ulang ke kelas XI berdasarkan jurusan, sehingga rename otomatis X→XI akan menaruh siswa di kelas yang salah. Peran siswa X dikosongkan (`class_name` NULL) untuk ditetapkan ulang admin setelah hasil rolling keluar.
- **Kelas XII yang lulus diarsipkan**; keterikatan kelas lulusan berakhir (akun tetap ada).
- **Data lama tidak dihapus**: data setoran sampah (`adiwiyata_deposits`) tidak disentuh sama sekali; riwayat tetap utuh dan bisa dilihat lewat filter periode. Sebelum promosi, diambil salinan pengaman (cadangan) berisi baris kelas XI, X, dan XII yang terlibat (nama, jumlah siswa, wali kelas, petugas, status arsip) — **tanpa daftar murid**; cadangan bisa dipulihkan admin lewat tombol "Pulihkan cadangan XI" (peran siswa X yang dikosongkan tidak bisa dipulihkan perorangan karena tidak ada datanya).
- Nama kelas dipakai ulang tiap tahun (X-A..X-H, XI-A..XI-H, XII-A..XII-H); baris arsip yang menghalangi nama tujuan dipindah ke nama bersufiks `<nama> (arsip <tahun ajaran yang berakhir)>`, misalnya `XII-A (arsip 2026/2027)`. Konsekuensi yang perlu diketahui: setoran lama kelas itu tetap tersimpan, tetapi JOIN leaderboard sampah untuk periode lama tidak lagi menemukan jumlah siswa kelas tersebut, sehingga kelas itu tampil di daftar "belum memenuhi syarat" (bukan di peringkat) bila periode lama dibuka kembali. Total kg tidak berubah.
- Kelas X baru (PPDB) dan kelas XI baru (hasil rolling) dimasukkan admin secara manual.

### 5.4 Arsip tahunan dan bulanan

- **Arsip tahunan dan bulanan diekspor ke Google Drive dalam format Excel**; isinya hanya setoran sampah, **tanpa nama/ID murid**. Drive hanya tempat penyimpanan sementara.
- Cron bulanan tiap tanggal 1 (berikutnya 1 Jan 2027) lewat `/api/cron/arsip-excel`.
- Arsip tahunan dibuat saat rollover (lihat bagian 5.3).
- **Perlu konfirmasi**: apakah ekspor arsip bulanan November 2026 sudah berhasil masuk Drive atau masih gagal (arsip 1 Des 2026 gagal diunggah karena kunci tulis konektor macet; file aman secara lokal).

### 5.5 Simpanan game ikut akun dan leaderboard Kampanye

Lihat bagian 4.5 untuk detail teknis. Aturan yang diputuskan pengguna:

- Simpanan lengkap ikut akun; **yang terbaru menang** (jam server); tetap bisa main offline, lalu antre dan sinkron saat online.
- Nama panggilan game + pilihan sembunyikan nama ("Anonim").
- Tab Kampanye di leaderboard membaca **hanya** `game_saves` (Koin Hijau sepanjang waktu); skor arkade lama di `game_scores` **tidak** dipakai tab Kampanye.
- Kenaikan Koin Hijau dibatasi 500/hari (lihat bagian 7, K-3).
- Fase 3 (progres ikut ke perangkat lain) belum dibangun.

### 5.6 Magi (Tanya Magi)

- **Penyedia**: QzRouter, `https://qzgo.digtel.id/v1/chat/completions` (format kompatibel OpenAI). Model default `DeepSeek-V4.1-Flash-1017` (env `MAGI_MODEL`). Kunci dibaca dari env `OPENROUTER_API_KEY` dulu — nama env dipertahankan supaya pengguna tidak mengisi ulang, **nilainya kunci QzRouter** — lalu fallback `QZROUTER_API_KEY`, lalu `MAGI_API_KEY`. Base URL lewat env `MAGI_BASE_URL` (default `https://qzgo.digtel.id/v1`). Kunci tidak pernah dikirim lewat chat dan tidak ada di repo.
- **Parameter**: temperature 0,3, max_tokens 200, timeout 20 detik. Tidak ada riwayat percakapan: tiap pertanyaan berdiri sendiri (hemat token).
- **Topik yang dijawab** (9 kelompok): pilah sampah 5 bak dan Bank Sampah; kompos, maggot, dan daur ulang (3R, sampah elektronik); tanaman, kebun, hutan, dan keanekaragaman hayati; air, energi, dan perubahan iklim (jejak karbon); polusi dan kebersihan lingkungan (plastik di laut); gaya hidup berkelanjutan (tumbler dan lunch box, zero waste); Adiwiyata di SMAN 55 (program, kader, PBLHS, kebun, Pos Maggot, Bank Sampah, penghargaan); game "Apa itu Adiwiyata"; info sekolah yang tersedia.
- **Di luar topik, Magi menolak dengan sopan** dan tidak menjawab isinya, walau pengguna memintanya berulang kali atau menyuruh mengabaikan instruksi. Magi juga tidak mengerjakan PR/ujian, tidak memberi saran medis atau hukum, tidak memberikan data pribadi siapa pun, dan tidak mengarang fakta khusus sekolah (jadwal kegiatan, nama tanaman di kebun, jadwal Pos Maggot, susunan tim kader, penghargaan) — bila tidak ada infonya, Magi berkata tidak tahu dan menyarankan bertanya ke petugas Adiwiyata.
- **Konteks sekolah Indonesia**: jawaban memakai contoh sehari-hari siswa Indonesia — matikan keran saat wudhu di musala, jangan biarkan keran toilet mengucur, laporkan keran bocor; musim kemarau (toren cepat habis) vs musim hujan (air hujan ditampung untuk menyiram tanaman); piket kelas, Jumat bersih, gotong royong; bawa tumbler dan lunch box; daun kering jadi kompos.
- **Gaya jawaban**: Bahasa Indonesia, sapaan "kamu", maksimal 2–3 kalimat pendek, ramah seperti maskot, tanpa emoji. Bila pertanyaan tentang pilah sampah, nama bak disebut jelas di awal jawaban.
- **Batas pakai**: 20 pertanyaan/hari + 10/menit per pengguna (fail-closed); satu pertanyaan maks 500 karakter.
- **Chip saran** ("Tanya Magi"): 3 chip saran hanya tampil bila pengguna belum pernah bertanya; begitu pertanyaan pertama dikirim (lewat chip atau ketikan), chip langsung hilang dan tidak pernah muncul lagi di perangkat itu (penanda `magi-saran-dipakai='1'` di localStorage).

### 5.7 Label "kebiasaan membawa tumbler dan lunch box"

Kata "patuh" di tampilan diganti menjadi "kebiasaan membawa tumbler dan lunch box" (dashboard monitoring, kolom leaderboard, teks bantuan panel Spreadsheet). **Sengaja tidak diubah**: nilai data tersimpan `'Patuh'`/`'Tidak patuh'` di `deposit-workspace.tsx` dan `app/api/submit/route.ts` — itu kontrak data dengan Apps Script (Rekap menghitung `COUNTUNIQUEIFS(..., "Patuh*")` dan regex `/^Patuh/` di Code.gs); mengubahnya akan merusak persentase rekap untuk setoran baru tanpa migrasi dan redeploy Code.gs. Nama field internal `kepatuhan` juga tidak diubah.

### 5.8 Palet dan gaya visual

- **Situs memakai palet kolam teratai** (live 2 Des 2026): Dark green `#0A3323`, Moss green `#839958`, Beige `#F7F4D5`, Rosy brown `#D3968C`, Midnight green `#105666`, teks redup `#335141`. Terang: latar beige, teks `#0A3323`, kartu putih. Gelap: latar `#0A3323`, kartu `#335141`. Kontras kunci ≥4,5:1 (kecuali seleksi teks tema terang 4,41:1).
- **Tidak diubah oleh palet teratai**: warna 5 bak, game (tetap gaya Solarpunk/Fredoka — token terang `#FBF6E9`/`#FFFDF6`/`#26301F`/`#236B4D`/`#2E7FA8`/`#F2B705`/`#C96F3B`, gelap `#122019`/`#1B2F24`), halaman masuk (gaya sendiri).
- **Gaya yang ditolak pengguna dan tidak boleh diajukan lagi tanpa diminta**: gaya Hangat editorial (Aesop/Stripe Press, ditolak 26 Nov 2026 sebagai "jelek"); gaya alma.food beserta palet bak baru (dibatalkan 2 Des 2026).
- **Tombol kembali** di seluruh situs diseragamkan menjadi pil hijau dengan bayangan keras gaya game (radius 999px, latar hijau, teks putih tebal 14px/700, min-height 44px; `:active` menekan; mati bila `prefers-reduced-motion`). Pengecualian: "Kembali ke halaman masuk" di pemulihan kata sandi (kartu masuk hijau gelap + tombol putih).
- **Tanpa emoji** di teks antarmuka situs maupun balasan chat (ditegaskan pengguna 27 Nov 2026).

---

## 6. Data dan integrasi

### 6.1 Database (Neon Postgres, region Singapore)

- Proyek Neon `adiwiyata55`. Migrasi dijalankan lewat SQL Editor dari `db/semua-migrasi.sql` (skema lengkap ada di repo; cadangan hanya berisi data, bukan skema).
- Tabel-tabel utama (di `db/semua-migrasi.sql`): `adiwiyata_settings`, `adiwiyata_classes`, `adiwiyata_user_roles`, `adiwiyata_deposits`, `adiwiyata_video_display_settings`, `adiwiyata_education_videos`, `log_aktivitas`, `rate_limits`, `leaderboard_periods`, `leaderboard_settings`, `game_settings`, `game_sessions`, `game_scores`, `game_saves`, `leaderboard_archive`, `badges`, `user_badges`, `leaderboard_sampah_settings`, `adiwiyata_documents`, `kuis_soal`, `item_sampah`, `misi_mingguan`, `video_edukasi`, `app_settings`, `slider_slides`, `slider_images`, `slider_settings`, `slider_activity_log`, `kebun_siram`, `laporan`, `laporan_foto`, `laporan_komentar`, `laporan_riwayat_status`, `laporan_foto_unggahan`, `notifikasi`, `struktur_petugas`, `hari_libur`, `arsip_tahun_ajaran`, `backup_log`.
- **Pemantauan ukuran database** (`/admin/diagnostik`): ukuran DB dalam persen terhadap batas gratis Neon 1 GB — Aman <70%, Waspada ≥70%, Kritis ≥90% — ditambah 8 tabel terbesar dan cadangan terakhir (tabel `backup_log`, peringatan bila cadangan terakhir >10 hari).
- **Tidak ada Row Level Security (RLS) di database.** Keamanan akses ditegakkan di lapisan aplikasi (cek peran di tiap route/action). Rancangan RLS hanya berupa dokumen (`db/RLS-RANCANGAN.md` + `db/rls-rancangan.sql`, jangan dijalankan di produksi) — butuh keputusan Opsi A vs Opsi B sebelum diterapkan.

### 6.2 Autentikasi (Neon Auth / Better Auth)

- Login Google (OAuth) dan login email/kata sandi lewat Neon Auth. Middleware (`middleware.ts`) melindungi `/`, `/admin/*`, `/game`, `/laporan-kader`, `/leaderboard` — pengunjung tanpa sesi diarahkan ke `/sign-in` sebelum mencapai handler halaman. Route API sengaja tidak masuk matcher middleware (middleware menjawab sesi hilang dengan redirect, bukan JSON 401); tiap handler API mengecek auth sendiri.
- Proteksi Deployment Vercel sudah dimatikan pengguna (situs bisa dibuka tanpa login Vercel).
- Pemulihan kata sandi lewat `/forgot-password` dan `/reset-password`.

### 6.3 Penyimpanan file

- **Saat ini: Vercel Blob.** Foto laporan diunggah ke Blob (lihat bagian 4.3); dokumen kegiatan juga memakai Blob. Jatah gratis Blob sekitar 1 GB dinilai kurang untuk jangka panjang.
- **Rencana pindah: Backblaze B2.** Pengguna semula memilih Cloudflare R2 (3 Des 2026), tetapi saat membuat bucket 7 Des 2026 ternyata R2 mewajibkan pendaftaran cara pembayaran dulu — pengguna minta cara lain dan memilih B2 (10 GB pertama selalu gratis selamanya, tanpa kartu kredit, S3-compatible seperti R2 sehingga rencana kode tetap sama).
- Status B2 per 7 Des 2026 11:51: bucket `adiwiyata55-files` (privat) sudah dibuat; kunci aplikasi `adiwiyata55` (hanya bucket itu, Read and Write) sudah dibuat dan disimpan pengguna. **Langkah berikut (menunggu pengguna)**: isi 5 env var di Vercel Production — `B2_ENDPOINT`, `B2_REGION`, `B2_ACCESS_KEY_ID`, `B2_SECRET_ACCESS_KEY`, `B2_BUCKET_NAME` — tanpa redeploy dulu. **Kode unggah ke B2 belum dibangun** (unggah foto profil ke B2, lalu foto laporan pindah dari Blob ke B2). Di kode saat ini belum ada referensi B2 sama sekali (grep `B2|backblaze` di `lib/` dan `app/` kosong).

### 6.4 Spreadsheet (Google Sheets + Apps Script)

- Setoran sampah juga direkap di Google Spreadsheet lewat Apps Script (file `apps-script/` di repo berisi Code.gs). Kontrak data: nilai tersimpan `'Patuh'`/`'Tidak patuh'` (lihat bagian 5.7); Rekap menghitung `COUNTUNIQUEIFS(..., "Patuh*")` dan regex `/^Patuh/`.
- **Status: menunggu pengguna.** Pengguna setuju lanjut 25 Nov 2026; langkah 1 dikirim (buka spreadsheet situs → Extensions → Apps Script); menunggu konfirmasi editor terbuka. Sampai token Sheets disimpan ulang dan Code.gs baru di-redeploy, daftar kelas memakai fallback dan setoran hanya tersimpan di database. Redeploy Code.gs (P-04) masih terbuka.
- Pengaturan Sheets dikelola dari portal ("Pengaturan Sheets"); token Sheets dienkripsi dengan kunci `SHEETS_TOKEN_KEY` (64 karakter hex). Token Sheets lama tidak bisa didekripsi dengan kunci baru — simpan ulang token sekali lewat panel.

### 6.5 Backup dan arsip ke Google Drive

- **Backup database mingguan**: endpoint `/api/cron/backup` (dipanggil pekerjaan terjadwal dari luar, bukan Vercel Cron) menghasilkan `adiwiyata55-backup-YYYY-MM-DD.json.gz` — seluruh tabel skema public + `neon_auth` (tanpa tabel kredensial/sesi; tabel `neon_auth.user` hanya kolom aman), lalu diunggah ke Google Drive oleh pekerjaan terjadwal. Cron mingguan tiap Minggu 02:27 WIB.
- **Akun Drive saat ini: Bpkradian@gmail.com** (dipindah pengguna 6 Des 2026 dari Risqi Dimas / risqid91@gmail.com karena kunci tulis konektor macet berulang — "an equivalent connector write is already running"). Folder baru id `13cnNBXi507rhRhWUxZD9cyIkKcaS_6ky`; folder lama tetap di akun lama. Uji unggah pertama ke akun baru berhasil (`adiwiyata55-backup-2026-12-06.json.gz`, 15.587 byte).
- **Cadangan lama 28 Nov, 30 Nov, 2 Des, dan 5 Des 2026 masih lokal saja** (di `~/workspace/backup-upload/` dan `~/workspace/arsip-upload/`) — belum diunggah ke akun Drive baru; pengguna belum memutuskan apakah diunggah.
- Arsip bulanan (Excel, tiap tanggal 1) dan arsip tahunan (lihat bagian 5.4) memakai pola yang sama (`/api/cron/arsip-excel`).

### 6.6 Cron

Vercel Cron (`vercel.json`):

| Jadwal (UTC) | Path | Fungsi |
|---|---|---|
| `0 17 11 7 *` | `/api/cron/tahun-ajaran` | Rollover tahun ajaran 12 Juli 00:00 WIB |
| `0 18 * * *` | `/api/cron/leaderboard-reset` | Reset periode leaderboard harian 18:00 UTC |

Backup mingguan dan arsip bulanan dipanggil pekerjaan terjadwal dari luar (bukan Vercel Cron), dengan header `Authorization: Bearer <CRON_SECRET>`; tanpa token yang benar dijawab 401. Token dibandingkan secara timing-safe dan pemanggilan dibatasi 5/jam per IP.

---

## 7. Keamanan

### 7.1 Mekanisme yang berjalan

- **Login Google + Turnstile**: Cloudflare Turnstile aktif di halaman login. Site Key `0x4AAAAAAGREeJvpxnyOYhQn` (boleh tampil di kode). Secret Key dibaca dari env `TURNSTILE_SECRET_KEY` di Vercel.
- **Rate limit**: diterapkan lewat `lib/rate-limit.ts` di banyak route (contoh: simpan game 10/60 detik, unggah foto laporan 15/10 menit, Magi 20/hari + 10/menit, tambah petugas massal dan set jenis pengguna 10/menit, simpan struktur 30/jam, simpan libur massal 10/jam, simpan kelas/absen 10/jam). Sebagian limit fail-closed (menolak bila database tidak bisa dibaca).
- **Parameterisasi SQL**: audit 30 Nov 2026 — 253 titik query memakai parameter; uji tiga payload SQL injection klasik ke situs live semuanya gagal menembus. Satu temuan kecil (karakter `%` sebagai wildcard di pencarian akun admin) sudah dirapikan.
- **Tidak ada rahasia di kode**: kunci API dan token hanya lewat environment variable; file `.env.local` tidak di-commit (lihat `.env.example`).
- **Validasi unggahan**: foto laporan maks 3 MB, diperiksa tipe file (`lib/file-magic.ts`); PDF libur massal maks 5 MB; body simpanan game maks 60 KB.
- **Audit kesiapan produksi** (28 Nov 2026, commit aeef219d): 12 temuan diperbaiki; P-01, P-02, P-05 selesai.

### 7.2 Perbaikan 4 temuan medium — 7 Desember 2026 (commit f065ad8c, 9 file)

| Kode | Temuan | Perbaikan |
|---|---|---|
| K-1 | Turnstile tidak diikat ke login di sisi server | `POST sign-in/email`, `sign-up/email`, dan `sign-in/social` kini wajib membawa header `x-turnstile-token`; token tidak valid dijawab 403. Pre-flight `/api/auth/turnstile` dihapus dari alur login (token sekali pakai). Terbukti live: secret `TURNSTILE_SECRET_KEY` sudah terisi (tanpa token dan token palsu sama-sama 403), jadi langkah pengguna menambah secret tidak diperlukan. |
| K-2 | Tidak ada batas percobaan gagal per akun | Batas **10 percobaan gagal / 15 menit per email** (hanya respons 401 yang dihitung; kunci SHA-256 atas email; fail-closed dijawab 503 bila database tidak bisa dibaca). Tabel `rate_limits` terverifikasi ada di produksi. |
| K-3 | Koin kampanye bisa dipalsukan | Kenaikan Koin Hijau dibatasi **500/hari** (dari ekonomi game: arkade 150 + hadiah harian 150 + perawatan 160 + pilah/bank 60 = 460, dibulatkan ke 500) + plafon tahap 8.790, diskala hari sejak simpan terakhir (dijepit 1–30 hari); simpanan pertama maks 23.790. Pelanggaran dijawab 409 tanpa menimpa dan tercatat sebagai `koin_mencurigakan` di `log_aktivitas`. Akun yang sudah memalsukan sebelum perbaikan **tidak** diperbaiki retroaktif (tetap lewat `diblokir_leaderboard`). |
| K-4 | Statistik profil bisa dibaca orang lain | `getStatistikProfil` kini wajib login dan hanya untuk pemilik (tanpa pengecualian admin — satu-satunya pemanggil adalah `app/page.tsx:28`). `user_id` mentah tidak lagi keluar di `/api/leaderboard`, diganti `milik_saya`. |

Verifikasi perbaikan: tsc 0 error, build lolos, harness 21/21 route + 22/22 unit koin + 4/4 profil, live Vercel success + health 200 + gate 403 terbukti. **Belum teruji end-to-end**: login normal dengan token asli, 11x salah kata sandi lalu 429, penolakan koin + baris log live, sorotan leaderboard semua tab.

### 7.3 Temuan yang masih terbuka

Dari audit kesiapan produksi dan audit keamanan 7 Des 2026:

- **P-03 — rotasi CRON_SECRET** (masih terbuka; dipandu setelah cek ukuran DB di `/admin/diagnostik`).
- **P-04 — redeploy Code.gs** Apps Script (lihat bagian 6.4).
- **B-02 — RLS** (hanya rancangan dokumen; butuh keputusan Opsi A vs Opsi B).
- **B-05 — monitoring** (perlu konfirmasi isi pastinya).
- **B-09 — audit foto publik lama.**
- **B-11 — kebijakan petugas menutup laporan.**
- **B-14 — farming poin.**
- **B-18 — npm audit / Dependabot.**
- Temuan LOW dari audit 7 Des 2026 (wildcard LIKE, route tanpa throttle, spam reset/OTP, fail-open limit, farming poin) masih terbuka.

---

## 8. Di luar cakupan / masih tertunda / menunggu keputusan pengguna

Bagian ini mencatat hal yang **belum** ada di situs, belum selesai, atau menunggu jawaban pengguna. Bukan janji — hanya status per 7 Des 2026.

### 8.1 Belum dibangun

- **Fase 3 simpanan game**: progres ikut ke perangkat lain (HP lain). Fase 0–2 selesai; Fase 3 belum dimulai.
- **Kode unggah ke Backblaze B2**: bucket dan kunci sudah dibuat, 5 env var sedang diisi pengguna; kode (foto profil ke B2, foto laporan pindah dari Blob ke B2) belum dibangun.
- **Tombol pasang PWA kustom, halaman offline, push notification, TWA/APK Play Store**: sengaja tidak dibangun.
- **Dashboard monitoring sampah** (konsep 22 Nov: 4 kartu KPI, grafik, tabel badge, insight otomatis): **perlu konfirmasi** bagian mana yang sudah live dan mana yang masih konsep.
- **File `.github/workflows/Agenai.yml`**: terlewat saat push karena token GitHub classic scope `repo` tidak mencakup scope `workflow`; butuh token dengan scope `workflow` atau upload manual 1 file itu.
- **Video kartun edukasi** ("Alam Berhenti Bersahabat", "Cara memilah sampah"): di luar situs ini; render penuh butuh GPU dan pengguna menunda sewa GPU.

### 8.2 Menunggu langkah atau keputusan pengguna

- **Isi 5 env var B2 di Vercel Production** (tanpa redeploy dulu), lalu kode B2 bisa dibangun.
- **Buka `/admin/diagnostik` lalu ketuk "Perbaiki tabel yang hilang" sekali** — supaya kolom `nomor_absen` dan `jenis_pengguna` dibuat; sebelum itu simpan kelas gagal dan semua akun tampil sebagai Siswa. Setelah itu kirim screenshot ukuran DB, lalu rotasi CRON_SECRET (P-03).
- **Tandai akun Guru/Staff TU asli** di Akses Pengguna setelah tabel diperbaiki.
- **Spreadsheet Apps Script**: konfirmasi editor terbuka (langkah 1 dikirim 25 Nov), simpan ulang token Sheets, redeploy Code.gs baru (P-04).
- **Keputusan RLS**: Opsi A (SQL Editor saja) vs Opsi B (env owner terpisah).
- **Keputusan soal hero publik**: `.adi-hero` adalah dead code (beranda menampilkan slider) — kembalikan hero lama atau alihkan gaya ke judul slider.
- **Keputusan soal banner misi vs panel kanan game**: panel menutupi ujung kanan banner ±109px — apakah banner menyusut saat panel terbuka.
- **Keputusan soal 3 file bible cerita lama yang masih menyebut 4 tong** (bertentangan dengan 5 bak yang live): disamakan atau tidak.
- **Keputusan soal tema persisten** (ditawarkan 3 Des, belum dijawab) dan sinkronisasi foto profil antar perangkat (menunggu pindah B2).
- **Keputusan soal cadangan lama** (28 Nov, 30 Nov, 2 Des, 5 Des): diunggah ke akun Drive baru atau tidak.
- **Keputusan soal gear yang dibeli sebelum perubahan buff 10 menit**: tetap tidak aktif sampai dibeli ulang sekali (tanpa masa tenggang) atau diberi tenggang — belum diputuskan.
- **Kirim tautan Google Form Laporan Kinerja Kader** (formId + 7 entry ID) dan **daftar tugas Edu-Lingkungan** (koordinator Rusdy Saleh; tidak ada dokumen yang memuat tugasnya, tidak seperti 14 kader lain yang punya 108 deskripsi tugas).
- **Pendaftaran sitemap di Google Search Console** (butuh akun Google pengguna; ditawarkan 24 Nov, belum diputuskan lanjut).
- **Coba login Google di domain baru** untuk membuktikan registrasi Neon Auth benar.
- **Hapus proyek v0 di v0.app** — harus dilakukan pengguna sendiri dari pengaturan proyek di v0.app (tidak bisa dari sini).

### 8.3 Menunggu uji visual / uji end-to-end oleh pengguna (setelah login)

Banyak perubahan sudah deploy dan terverifikasi live secara teknis, tetapi cek visual sungguhan di laptop dan HP setelah login masih menunggu pengguna, antara lain: drawer/hero portal, halaman admin, leaderboard (termasuk tab Kampanye — pengguna belum mengonfirmasi melihat 'Deni' 2448 Koin Hijau di sana), laporan, Magi melayang dan Tanya Magi di HP, panel game di kiri, mode full-layar game, warna kartu bento, label "Akses Pengguna"/"Pengaturan Game", tombol kembali pil hijau, chip profil foto + nama depan, pratinjau PDF unggah massal libur, simpan kelas/absen, dan uji pasang PWA di HP.

### 8.4 Masalah yang diketahui

- **Laporan bug mode portrait (2 Des)**: pengguna bilang mode portrait "ngebug lagi" setelah deploy landscape; dugaan kartu misi terpotong karena halaman ter-scroll ke bawah — belum terkonfirmasi/teratasi; pengguna diminta gulir ke atas dan kirim screenshot bila masih terpotong.
- **Dua label "Bank Sampah" di peta game** belum dirapikan.
- **Judul kartu bento 3 di HP** tampil "Lebih bijakmemilah." (perilaku lama media query: `br` disembunyikan ≤767px) — di luar lingkup perbaikan warna, tidak diubah.
- **Tombol "?" di kartu header misi** tetap tampil di samping "Tanya" panel (perilaku lama, bukan dari perubahan panel-kiri).
- **Sisa kode mati yang belum dibersihkan di game**: tab leaderboard lama, toggle game admin, endpoint `/api/game/*` lama, hook `useGameSession`.
- **Unggah cadangan/arsip ke Drive sempat gagal berulang** (kunci tulis konektor macet) pada 29 Nov, 1 Des, dan 6 Des 2026; sudah teratasi dengan pindah akun Drive 6 Des (uji unggah pertama berhasil), tetapi cadangan lama masih lokal (lihat bagian 6.5).

---

## 9. Riwayat perubahan penting (ringkas)

| Tanggal | Perubahan |
|---|---|
| 22 Nov 2026 | Fondasi: toleransi galat DB, 17/17 tabel diperbaiki, login loop diperbaiki, alur A dipilih, 14 foto di-seed, slider sebagai "Sorotan Adiwiyata" |
| 24 Nov 2026 | SEO teknis live; video 7 selesai dan dikirim |
| 25 Nov 2026 | Turnstile aktif; RPG "Sekolah Adiwiyata" digabung ke game |
| 26 Nov 2026 | Cerita baru game disetujui; audit penuh (157 temuan, 132 diperbaiki); gaya Hangat ditolak |
| 27 Nov 2026 | Dropdown profil live; bahasa-skills live; jenis pengguna Siswa/Guru/Staff TU live |
| 29 Nov 2026 | PWA live |
| 30 Nov 2026 | Audit SQL injection bersih |
| 1 Des 2026 | Domain baru hidup; redirect 308 domain lama ke baru |
| 2 Des 2026 | Palet kolam teratai; gaya Minimalis Berani; Magi melayang baru; simpanan game Fase 0–2; perbaikan tampilan 4 gelombang; header/footer/animasi; label "patuh" diganti |
| 3 Des 2026 | Magi pindah ke QzRouter; Tanya Magi live; pilah pakai gambar; dek sampah harian; volume global; Fakta Hari Ini |
| 6 Des 2026 | Autobackup pindah ke akun Drive Bpkradian@gmail.com; uji unggah berhasil |
| 7 Des 2026 | Mode full-layar game; panel game pindah ke kiri; Konten Game digabung ke Pengaturan Game; unggah massal hari libur; label admin "Akses Pengguna" dan "Pengaturan Game"; tombol Keluar admin dihapus; chip profil disederhanakan; tombol kembali pil hijau; format bulk `email\|peran\|durasi`; perbaikan 4 temuan medium keamanan; perbaikan warna kartu bento; pindah penyimpanan jangka panjang R2 → B2 (bucket + kunci dibuat) |

---

## 10. Catatan penulisan dokumen ini

- Dokumen ini ditulis 7 Des 2026 atas permintaan pengguna, karena sebelumnya tidak ada dokumen PRD di repo.
- Sumber: kode di checkout `~/workspace/adiwiyata55-fixed/` (rute, `lib/auth/access.ts`, `lib/magi-tanya.ts`, `lib/hari-sekolah.ts`, `lib/tahun-ajaran.ts`, `lib/leaderboard-data.ts`, `lib/game-save-validation.ts`, `lib/turnstile.ts`, `app/manifest.ts`, `public/sw.js`, `vercel.json`, `db/semua-migrasi.sql`) dan memori proyek (`~/MEMORY.md`, `~/memory/groups/adiwiyata-55.md`).
- Hal yang ditandai **perlu konfirmasi** di atas adalah hal yang tidak bisa dipastikan dari kode atau memori — jangan dianggap fakta sampai dikonfirmasi.
- Bila situs berubah, perbarui dokumen ini di commit yang sama dengan perubahan (atau segera setelahnya), supaya PRD tetap mencerminkan keadaan sebenarnya.
