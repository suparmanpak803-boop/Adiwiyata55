# PRD — Situs Web Adiwiyata SMAN 55 Jakarta

## 1. Informasi Dokumen & Ringkasan Eksekutif

| Atribut | Nilai |
|---|---|
| Nama Produk | Situs Web Adiwiyata SMAN 55 Jakarta ("Adiwiyata55") |
| Versi Dokumen | 2.0 |
| Tanggal | 7 Desember 2026 |
| Status | Draft. Siap dikerjakan untuk FR `[MUST-HAVE]` yang tidak bertanda `[PERLU KONFIRMASI]`. |
| URL Produksi | https://www.adiwiyata55jkt.my.id |
| Repo | https://github.com/suparmanpak803-boop/Adiwiyata55 (publik) |
| Tumpukan Teknologi | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, PostgreSQL Neon (Singapore), Neon Auth (Better Auth), Vercel (hosting + cron), Vercel Blob (penyimpanan file saat ini) |
| Bahasa Antarmuka | Bahasa Indonesia. Dilarang memakai emoji pada teks antarmuka. |
| Zona Waktu | Semua tanggal dan jam tampil dalam WIB (UTC+7). Cron dikonfigurasi dalam UTC. |

**Konvensi dokumen:** `[ASUMSI SISTEM: ...]` adalah nilai yang ditetapkan dokumen ini karena sumber lama tidak menyebutnya; wajib divalidasi Pemilik Produk. `[PERLU KONFIRMASI: ...]` adalah informasi yang tidak dapat dipastikan dan dilarang diperlakukan sebagai fakta. Semua butir konfirmasi dikumpulkan di Lampiran A.

> Dokumen ini berada di repo publik. Dilarang menulis kredensial, email pribadi, ID folder penyimpanan, atau data pribadi warga sekolah di dokumen ini.

### 1.1 Latar Belakang & Masalah Utama
SMAN 55 Jakarta menjalankan program Adiwiyata (sekolah peduli dan berbudaya lingkungan hidup, PBLHS). Masalah yang diselesaikan:
1. Kegiatan dan bukti program Adiwiyata tidak punya etalase digital publik.
2. Setoran sampah terpilah per kelas dan kebiasaan membawa tumbler/lunch box tidak tercatat dan tidak termonitor terpusat.
3. Laporan, saran, dan kinerja kader tidak punya kanal terstruktur.
4. Edukasi lingkungan kepada siswa belum punya medium yang menarik.

### 1.2 Solusi & Nilai Utama
Satu situs untuk warga sekolah (guru, siswa, staf TU) dengan lima nilai: (1) etalase publik program; (2) pencatatan dan monitoring pemilahan sampah per kelas ke 5 bak; (3) pengelolaan laporan dan saran berfoto serta laporan kinerja kader; (4) edukasi lewat game "Apa itu Adiwiyata" dan video; (5) asisten maskot Magi. Alur cerita situs: "Masalah, Aksi, Bukti" dengan kalimat "Bumi ini kita pinjam dari generasi mendatang".

### 1.3 Ruang Lingkup

**In-Scope (rilis ini):**
- Halaman publik Adiwiyata, pencarian, slider, dokumen unduh, video edukasi.
- Autentikasi, peran (Pengunjung/Petugas/Admin), jenis pengguna (Siswa/Guru/Staff TU), profil.
- Setoran sampah 5 bak, dashboard monitoring, hari libur, leaderboard 6 tab.
- Laporan & Saran, Kelola Laporan, Laporan Kinerja Kader, struktur Adiwiyata.
- Game, simpanan game ikut akun (Fase 0-2), Magi (melayang dan Tanya Magi).
- Rollover tahun ajaran, backup, arsip, diagnostik, PWA dasar, SEO, GA4.

**Out-of-Scope (sengaja tidak dikerjakan):**
- Simpanan game lintas perangkat (Fase 3).
- Tombol pasang PWA kustom, halaman offline, push notification, TWA/APK Play Store.
- Video kartun edukasi (diproduksi di luar situs ini).
- Row Level Security di database (hanya rancangan; menunggu keputusan Opsi A vs B).
- Perubahan warna 5 bak, gaya "Hangat editorial", dan gaya alma.food (ditolak Pemilik Produk).
- Ganti Password dalam aplikasi untuk akun Google.
- Kode unggah Backblaze B2 berstatus `[COULD-HAVE]` (FR-19).

### 1.4 Glosarium
| Istilah | Definisi |
|---|---|
| Pemilik Produk | Pihak yang memutuskan arah produk; bukan pengguna akhir. |
| Tamu | Pengunjung tanpa login. |
| Pengunjung | Peran akun login tanpa hak petugas/admin (nilai DB `visitor`). |
| Petugas | Peran dengan hak input setoran (nilai DB `officer`). |
| Admin | Pengelola situs (nilai DB `admin`). |
| Setoran | Catatan sampah per kelas per hari ke 5 bak (UI: "Input Laporan"). |
| Laporan | Laporan & Saran dari warga (tabel `laporan`). |
| Koin Hijau | Mata uang kemajuan game yang dipakai di Leaderboard Kampanye. |
| Kontrak data Patuh | Nilai tersimpan `'Patuh'`/`'Tidak patuh'` yang dibaca Apps Script. |

### 1.5 Status Implementasi per Tanggal Dokumen
| Area | Status |
|---|---|
| Situs inti, auth, setoran, leaderboard, laporan, game, Magi, PWA, SEO | Live |
| Dashboard Monitoring | `[PERLU KONFIRMASI: bagian mana yang sudah live]` |
| Kolom `nomor_absen` dan `jenis_pengguna` | Belum ada di DB produksi sampai admin menjalankan "Perbaiki tabel yang hilang" sekali |
| Sambungan Google Sheets | Menunggu redeploy Code.gs; setoran sementara hanya di database |
| Backblaze B2 | Bucket dan kunci dibuat; 5 env var belum diisi; kode belum ada |
| Google Form Laporan Kinerja Kader | Belum terhubung |

---

## 2. Target Pengguna & Hak Akses (User Personas & RBAC)

### 2.1 Persona
| Persona | Deskripsi | Cara Menjadi |
|---|---|---|
| Tamu | Siapa pun tanpa login; membaca halaman publik dan `/edukasi`. | Default |
| Pengunjung | Warga sekolah login yang belum diberi peran petugas/admin. Dapat bermain game, melihat leaderboard, mengirim laporan. | Default akun baru |
| Petugas | Warga sekolah yang ditetapkan Admin; punya kelas tugas dan masa berlaku. Input setoran untuk seluruh kelas. | Ditetapkan Admin satu per satu atau massal |
| Admin | Pengelola situs. | Ditetapkan Admin lain. `[PERLU KONFIRMASI: cara menetapkan admin pertama dan menurunkan admin]` |

**Jenis pengguna** (Siswa, Guru, Staff TU) hanya label, bukan izin. Izin hanya berasal dari peran. Default Siswa; hanya Admin yang dapat mengubah jenis (termasuk jenis dirinya sendiri).

**Aturan masa berlaku:**
- Petugas yang masa berlakunya habis wajib otomatis menjadi Pengunjung dan kelas tugasnya dikosongkan, diberlakukan di `lib/auth/access.ts` setiap peran dibaca.
- Masa berlaku Admin hanya dicatat dan tidak membuat Admin kedaluwarsa. Perubahan perilaku ini menunggu keputusan Pemilik Produk.

### 2.2 Matriks Hak Akses (CRUD)
Legenda: C=Create, R=Read, U=Update, D=Delete, `-`=dilarang, `*`=hanya data milik sendiri, `†`=`[PERLU KONFIRMASI]`.

| Modul / Fitur | Tamu | Pengunjung | Petugas | Admin |
|---|---|---|---|---|
| Halaman publik Adiwiyata, dokumen unduh, `/edukasi`, pencarian | R | R | R | R |
| Slider, Informasi Adiwiyata, Dokumen (kelola) | - | - | - | CRUD |
| Video edukasi (kelola) | - | - | - | CRUD |
| Struktur Adiwiyata | - | R | R | R, U (simpan, kembalikan ke SK) |
| Setoran sampah | - | - | C, R, U (timpa) | C, R, U; D† |
| Dashboard Monitoring, Daftar Kelas & Petugas | - | R† | R | R |
| Leaderboard | - | R | R | R + blokir (`diblokir_leaderboard`) |
| Game dan simpanan game | - | C, R, U* | C, R, U* | C, R, U* |
| Konten & Pengaturan Game | - | - | - | CRUD |
| Hari libur | - | - | - | C, R; D† |
| Laporan & Saran | - | C, R* | C, R | CRUD |
| Kelola Laporan (ubah status, ekspor, sinkron) | - | - | U† | CRU |
| Laporan Kinerja Kader (halaman) | - | R | R | R |
| Laporan Kinerja Kader (kirim formulir) | - | -† | C† | C† |
| Profil (kelas, absen, foto, tema) | - | R, U* | R, U* | R, U* |
| Akses Pengguna (peran, jenis, tambah massal) | - | - | - | C, R, U |
| Tanya Magi | - | C | C | C |
| Pengaturan Sheets | - | - | - | CRU |
| Diagnostik, rollover, backup | - | - | - | R + pemicu |

---

## 3. Alur Pengguna Utama (End-to-End User Flows)

**F-01 Masuk ke portal**
1. Pengguna membuka `/` tanpa sesi, lalu middleware mengarahkan ke `/sign-in`.
2. Widget Turnstile selesai, lalu pengguna memilih Google atau email + kata sandi.
3. Berhasil, dan pengguna masuk ke portal `/`.
- Gagal: token Turnstile hilang/tidak valid memberi 403 dan widget dimuat ulang. Kata sandi salah memberi 401 dan menambah hitungan percobaan. Percobaan ke-11 dalam 15 menit memberi 429. Database tidak terbaca memberi 503 (fail-closed).
- Pemulihan: `/forgot-password`, lalu `/reset-password`.

**F-02 Petugas mencatat setoran sampah**
1. Petugas membuka "Input Laporan". Kelas dan absen terisi otomatis dari profil bila ada.
2. Memilih kelas dan tanggal, mengisi kg per bak (5 bak) dan status tumbler/lunch box.
3. Menekan Kirim. Tombol nonaktif selama proses.
4. Sistem memvalidasi, menyimpan ke database, lalu menampilkan konfirmasi.
- Gagal: validasi gagal menampilkan pesan per field. Setoran kelas dan tanggal yang sama sudah ada, sehingga tampil konfirmasi timpa. Jaringan putus menampilkan error dengan opsi coba lagi tanpa kehilangan isian.

**F-03 Warga mengirim Laporan & Saran**
1. Membuka `/laporan/baru`, mengisi teks, melampirkan foto (opsional), lalu Kirim.
2. Laporan tersimpan berstatus awal, lalu pengguna diarahkan ke `/laporan/[id]`.
- Gagal: foto lebih dari 3 MB atau tipe tidak valid ditolak. Batas 15 unggahan per 10 menit memberi pesan tunggu. Blob gagal menyimpan teks tanpa foto dengan opsi coba ulang unggah.

**F-04 Bermain game dan menyimpan progres**
1. Membuka `/game`, memuat simpanan akun (GET `/api/game/save`).
2. Bermain. Sistem menyimpan pada momen penting dan tiap 60 detik bila ada perubahan.
- Gagal: offline membuat simpanan diantre (`aia-sync-antrean-v1`, maks 5 percobaan). Simpanan server lebih baru memberi 409 `server-lebih-baru`. Lonjakan koin tidak wajar memberi 409 dan dicatat.

**F-05 Admin menetapkan petugas massal**
1. Admin membuka `/admin/petugas`, menempel daftar `email|peran|durasi`.
2. Sistem memproses, lalu menampilkan hasil per baris (berhasil, dilewati, ditolak + alasan).
- Gagal: format salah ditolak per baris. Baris untuk akun sendiri atau admin lain dilewati. Melebihi 10 permintaan per menit memberi 429.

**F-06 Rollover tahun ajaran**
1. Cron 12 Juli 00:00 WIB atau pemicu manual Admin di `/admin/diagnostik`.
2. Pemicu manual wajib menampilkan pratinjau lebih dulu; sistem mengambil cadangan, lalu menjalankan promosi dan pengarsipan.
- Gagal: cadangan gagal membatalkan promosi seluruhnya. Admin dapat memulihkan lewat "Pulihkan cadangan XI".

**F-07 Tanya Magi**
1. Pengguna login membuka Tanya Magi, mengetik (maks 500 karakter) atau memilih chip saran.
2. Jawaban muncul. Chip saran hilang setelah pertanyaan pertama.
- Gagal: batas harian/menit memberi 429. Timeout 20 detik atau penyedia gagal menampilkan pesan error dengan opsi coba lagi.

---

## 4. Spesifikasi Fungsional Mendalam (Functional Requirements)

### Modul A — Akun & Akses

#### FR-01: Autentikasi & Pemulihan Akun `[MUST-HAVE]`
**Deskripsi & Tujuan:** Warga masuk dengan Google OAuth atau email + kata sandi (Neon Auth/Better Auth) agar fitur berbasis akun terlindungi.
**Aturan Bisnis & Validasi:**
- `POST sign-in/email`, `sign-up/email`, `sign-in/social` wajib membawa header `x-turnstile-token`; token hilang/tidak valid wajib dijawab 403. Token sekali pakai.
- Batas 10 percobaan gagal per 15 menit per email (hanya respons 401 yang dihitung, kunci SHA-256 atas email). Percobaan ke-11 wajib 429. Database tidak terbaca wajib 503.
- Akun baru wajib berperan Pengunjung dan berjenis Siswa.
- Middleware wajib mengarahkan Tamu ke `/sign-in` untuk `/`, `/admin/*`, `/game`, `/laporan-kader`, `/leaderboard`. Route API dilarang masuk matcher middleware; tiap handler API wajib mengecek auth sendiri dan menjawab 401 JSON.
- Sign-out hanya dari dropdown profil di portal. Dilarang ada tombol Keluar di halaman admin.
- Akun Google memakai "Kelola Akun Google". `[ASUMSI SISTEM: akun email+sandi mengubah sandi lewat /forgot-password]`.
- `[PERLU KONFIRMASI: pembatasan domain email, verifikasi email, panjang minimum sandi, durasi sesi]`
**User Story:** Sebagai warga sekolah, saya ingin masuk dengan akun Google atau email, agar saya bisa memakai fitur portal dengan aman.
**Acceptance Criteria:**
- AC-01.1 (Happy) **Given** Tamu di `/sign-in` dengan Turnstile lulus, **When** memilih masuk dengan Google dan berhasil, **Then** sesi dibuat dan pengguna diarahkan ke `/`.
- AC-01.2 (Negatif) **Given** permintaan sign-in tanpa `x-turnstile-token`, **When** dikirim, **Then** server menjawab 403 dan tidak ada sesi.
- AC-01.3 (Batas) **Given** 10 percobaan gagal untuk satu email dalam 15 menit, **When** percobaan ke-11 dikirim, **Then** server menjawab 429.
- AC-01.4 (Error) **Given** database tidak terbaca, **When** pengguna login, **Then** server menjawab 503 dan menampilkan pesan coba lagi.

#### FR-02: Manajemen Peran & Akses Pengguna `[MUST-HAVE]`
**Deskripsi & Tujuan:** Admin menetapkan peran, kelas tugas, masa berlaku di `/admin/petugas` agar hak input terkendali.
**Aturan Bisnis & Validasi:**
- Pemetaan peran DB `admin/officer/visitor` ke UI `admin/petugas/pengunjung` wajib hanya berada di `lib/auth/access.ts` dan `app/actions/admin-users.ts`.
- Format tambah massal: `email|peran|durasi`, rate limit 10 per menit. `[PERLU KONFIRMASI: format nilai durasi, batas baris per permintaan]`
- Tambah massal dilarang mengubah akun sendiri dan dilarang menurunkan admin lain. Peran admin lewat massal hanya menaikkan akun Pengunjung/biasa yang ditulis eksplisit `|admin|`.
- Setiap perubahan peran wajib tercatat di `log_aktivitas`. `[ASUMSI SISTEM]`
- Petugas kedaluwarsa otomatis menjadi Pengunjung (lihat 2.1).
**User Story:** Sebagai Admin, saya ingin menetapkan petugas beserta masa berlakunya, agar hanya orang berwenang yang bisa input setoran.
**Acceptance Criteria:**
- AC-02.1 (Happy) **Given** Admin menempel `budi@x.id|petugas|30`, **When** menyimpan, **Then** akun Budi menjadi Petugas dengan masa berlaku sesuai durasi dan baris ditandai berhasil.
- AC-02.2 (Negatif) **Given** baris menyasar email Admin lain, **When** diproses, **Then** baris dilewati dengan alasan "admin tidak dapat diubah lewat massal".
- AC-02.3 (Batas) **Given** masa berlaku Petugas lewat, **When** peran akun dibaca, **Then** peran menjadi Pengunjung dan kelas tugas kosong.
- AC-02.4 (Negatif) **Given** pengguna non-Admin, **When** memanggil aksi tambah massal, **Then** server menjawab 403.

#### FR-03: Jenis Pengguna & Profil `[MUST-HAVE]`
**Deskripsi & Tujuan:** Setiap akun punya jenis (Siswa/Guru/Staff TU) dan profil agar form setoran dan filter monitoring terisi otomatis.
**Aturan Bisnis & Validasi:**
- Hanya Admin yang mengubah jenis (aksi `setJenisPengguna`, rate limit 10 per menit).
- Siswa: memilih kelas (X/XI/XII) dan absen 01-36. Guru: "Kelas yang diampu", absen wajib dipaksa null oleh server, badge "Guru". Staff TU: bagian kelas dan menu Riwayat Aktivitas Kelas wajib disembunyikan, badge "Staff TU", server wajib menolak simpan kelas/absen.
- Kelas dan absen disimpan di server (`adiwiyata_user_roles.nomor_absen`, `jenis_pengguna`), rate limit simpan 10 per jam.
- Foto profil: JPG/PNG/WebP maks 2 MB, center-crop 256 px, saat ini di localStorage per perangkat. 4 avatar preset SVG (daun, tumbler, bumi, siswa). Edit nama hanya lokal per perangkat.
- Trigger dropdown wajib hanya foto 36 px + nama depan + panah. Tidak ada NISN.
- Sebelum kolom DB dibuat, simpan kelas wajib gagal dengan pesan jelas dan semua akun tampil Siswa.
- Statistik profil: setoran, hari tumbler, Koin Hijau. `[PERLU KONFIRMASI: sumber Koin Hijau, lokal atau simpanan akun]`. Bila kosong tampil "Belum ada data".
- Tema terang/gelap lewat switch. `[PERLU KONFIRMASI: persistensi tema; tawaran 3 Des belum dijawab]`
**User Story:** Sebagai Siswa, saya ingin menyimpan kelas dan absen saya, agar form setoran terisi otomatis.
**Acceptance Criteria:**
- AC-03.1 (Happy) **Given** Siswa login, **When** memilih XI-A absen 07 dan menyimpan, **Then** nilai tersimpan di server dan menjadi default form setoran.
- AC-03.2 (Negatif) **Given** akun berjenis Staff TU, **When** mengirim kelas/absen, **Then** server menolak.
- AC-03.3 (Batas) **Given** akun Guru, **When** mengirim absen 05, **Then** server menyimpan absen null.
- AC-03.4 (Error) **Given** kolom belum dibuat, **When** simpan kelas, **Then** server menjawab gagal dengan pesan yang menyebut tabel belum diperbaiki.

### Modul B — Pemilahan Sampah & Monitoring

#### FR-04: Input Setoran Sampah `[MUST-HAVE]`
**Deskripsi & Tujuan:** Petugas/Admin mencatat sampah per kelas per hari ke 5 bak agar data pemilahan tersedia untuk monitoring.
**Aturan Bisnis & Validasi:**
- 5 bak wajib: Organik `#4d8a4f`, Anorganik `#3b7ea1`, Kertas `#c98a2e`, Residu `#7a7a7a`, B3 `#a13b3b`. Plastik wajib masuk Anorganik. Warna dilarang diubah tanpa keputusan Pemilik Produk.
- Input terbuka untuk semua Petugas/Admin ke semua kelas; timpa setoran yang sama diizinkan.
- Status tumbler/lunch box disimpan sebagai `'Patuh'`/`'Tidak patuh'` (field `kepatuhan` dilarang diganti; kontrak Apps Script `/^Patuh/` dan `"Patuh*"`). Label di UI wajib "kebiasaan membawa tumbler dan lunch box"; kata "patuh" dilarang tampil di UI.
- Endpoint `POST /api/submit`.
- `[ASUMSI SISTEM: kg per bak >= 0, maks 2 desimal, maks 100 kg per bak, tanggal tidak boleh masa depan dan maks 7 hari ke belakang]`
- `[ASUMSI SISTEM: kunci unik (kelas, tanggal); timpa mencatat pengguna dan waktu di log_aktivitas dengan nilai lama]`
- Tombol Kirim wajib nonaktif selama proses (anti double submit).
- Teks bebas wajib disanitasi (anti-XSS).
- `[PERLU KONFIRMASI: daftar field tepat, sinkron ke Google Sheets sebagai sumber kebenaran atau hanya salinan]`
**User Story:** Sebagai Petugas, saya ingin mencatat setoran kelas dalam satu form, agar rekap sampah selalu terkini.
**Acceptance Criteria:**
- AC-04.1 (Happy) **Given** Petugas di form dengan kelas XI-A dan tanggal hari ini, **When** mengisi kg 5 bak valid dan Kirim, **Then** data tersimpan dan konfirmasi tampil.
- AC-04.2 (Negatif) **Given** kg Residu = -1, **When** Kirim, **Then** form menolak dengan pesan pada field tersebut.
- AC-04.3 (Batas) **Given** setoran XI-A tanggal itu sudah ada, **When** Kirim, **Then** sistem meminta konfirmasi timpa dan, bila disetujui, menimpa serta mencatat log.
- AC-04.4 (Negatif) **Given** Pengunjung, **When** memanggil `POST /api/submit`, **Then** server menjawab 403.
- AC-04.5 (Batas) **Given** Petugas menekan Kirim dua kali cepat, **When** permintaan kedua tiba, **Then** hanya satu catatan yang berubah.

#### FR-05: Dashboard Monitoring & Daftar Kelas `[MUST-HAVE]` `[PERLU KONFIRMASI: cakupan yang sudah live]`
**Deskripsi & Tujuan:** Menampilkan ringkasan pemilahan agar petugas dan admin melihat kinerja kelas.
**Aturan Bisnis & Validasi:**
- 4 kartu KPI: total terpilah (kg), tingkat pilah (%), kebiasaan membawa tumbler dan lunch box (%), kelas terbaik.
- Grafik: tren residu, komposisi, ranking kelas. Tabel per kelas dengan badge Hijau >=80%, Kuning 50-79%, Merah <50%. Insight otomatis.
- `[ASUMSI SISTEM: tingkat pilah = (total kg - kg Residu) / total kg x 100; badge dihitung dari tingkat pilah; kelas terbaik = tingkat pilah tertinggi, seri dipecah oleh total kg]`
- Daftar Kelas & Petugas: kelas X/XI/XII dengan petugasnya.
- Filter periode wajib; periode lama tetap dapat dibuka.
**User Story:** Sebagai Admin, saya ingin melihat tingkat pilah tiap kelas, agar saya tahu kelas mana yang perlu pendampingan.
**Acceptance Criteria:**
- AC-05.1 (Happy) **Given** ada setoran bulan ini, **When** Admin membuka dashboard, **Then** 4 KPI, grafik, dan tabel badge tampil sesuai data.
- AC-05.2 (Negatif) **Given** tidak ada setoran pada periode, **When** dibuka, **Then** tampil empty state "Belum ada setoran" dengan tombol "Input setoran".
- AC-05.3 (Batas) **Given** kelas dengan total kg 0, **When** menghitung persen, **Then** sistem menampilkan "-" dan bukan NaN atau error.

#### FR-06: Hari Libur & Hari Sekolah Efektif `[MUST-HAVE]`
**Deskripsi & Tujuan:** Menghitung rata-rata per hari sekolah dengan benar.
**Aturan Bisnis & Validasi:**
- Hari sekolah efektif = jumlah hari Senin-Jumat pada periode dikurangi tanggal pada tabel `hari_libur` (`lib/hari-sekolah.ts`). Sabtu dan Minggu selalu libur; tanggal akhir pekan boleh tersimpan tanpa merusak hitungan.
- Daftar libur awalnya kosong; dikelola Admin di `/admin/game`.
- Unggah massal: PDF maks 5 MB atau tempel daftar (satu entri per baris). Format tanggal: `2026-12-24`, `24/12/2026`, `24-12-2026`, `24 Desember 2026`, `24 Des 2026`. Keterangan dari sisa teks baris, maks 100 karakter.
- Pratinjau wajib sebelum simpan: baru vs duplikat, lencana Sabtu/Minggu + "Sudah ada", baris tidak terbaca + alasan.
- Aksi `simpanLiburMassal`: Admin, rate limit 10 per jam, maks 200 tanggal, duplikat dilewati, keterangan lama dilarang ditimpa.
**User Story:** Sebagai Admin, saya ingin mengunggah kalender libur sekaligus, agar rata-rata per hari sekolah akurat.
**Acceptance Criteria:**
- AC-06.1 (Happy) **Given** PDF libur 5 MB, **When** Admin mengunggah, **Then** pratinjau tampil dan setelah Simpan hanya tanggal baru yang masuk.
- AC-06.2 (Negatif) **Given** PDF 6 MB, **When** diunggah, **Then** ditolak dengan pesan batas 5 MB.
- AC-06.3 (Batas) **Given** daftar berisi 201 tanggal, **When** Simpan, **Then** ditolak dengan pesan batas 200.
- AC-06.4 (Negatif) **Given** baris `31 Februari 2026`, **When** pratinjau, **Then** ditandai "tidak terbaca" dengan alasan dan tidak disimpan.

#### FR-07: Leaderboard `[MUST-HAVE]`
**Deskripsi & Tujuan:** Peringkat kelas dan pemain untuk mendorong partisipasi.
**Aturan Bisnis & Validasi:**
- 6 tab: Sampah Kelas (rata-rata per hari sekolah, badge, lihat FR-05), Pengguna (poin game periode ini: jumlah `poin_didapat` dari `game_scores` — Tangkap Sampah, Kuis Adiwiyata, Pilah Sampah, Memori Daur Ulang, Kebun Virtual, Lama Terurai), Kelas (rata-rata poin game periode ini per kelas), Per Game (skor tertinggi per game dari `game_scores`; pilih game: Tangkap Sampah, Kuis Adiwiyata, Pilah Sampah, Memori Daur Ulang, Kebun Virtual, Lama Terurai), Kampanye (Koin Hijau sepanjang waktu, sumber hanya `game_saves`; `game_scores` dilarang dipakai), Riwayat (periode sebelumnya).
- Urutan prioritas tampilan nama `[ASUMSI SISTEM]`: (1) pengaturan "Tampilkan sebagai inisial" aktif membuat semua nama pengguna lain tampil inisial; (2) nama lengkap hanya untuk baris sendiri dan Admin; (3) Kampanye memakai nama panggilan game dan "Anonim" bila sembunyikan nama aktif.
- `user_id` mentah dilarang keluar dari `/api/leaderboard`; gunakan penanda `milik_saya`.
- Akun `diblokir_leaderboard` wajib tidak tampil.
- Kelas yang tidak memenuhi syarat wajib tampil di daftar terpisah `[PERLU KONFIRMASI: definisi syarat]`.
- Reset otomatis lewat cron `/api/cron/leaderboard-reset` setiap hari 18:00 UTC. `[PERLU KONFIRMASI: panjang periode]`
**User Story:** Sebagai Pengunjung, saya ingin melihat peringkat, agar termotivasi memilah sampah dan bermain.
**Acceptance Criteria:**
- AC-07.1 (Happy) **Given** Pengunjung login, **When** membuka tab Kampanye, **Then** daftar Koin Hijau tampil dari `game_saves` dan barisnya sendiri diberi `milik_saya`.
- AC-07.2 (Negatif) **Given** respons `/api/leaderboard`, **When** diperiksa, **Then** tidak memuat `user_id` mentah.
- AC-07.3 (Batas) **Given** pemain mengaktifkan sembunyikan nama, **When** tab Kampanye dibuka pengguna lain, **Then** namanya "Anonim".
- AC-07.4 (Batas) **Given** akun `diblokir_leaderboard`, **When** leaderboard dimuat, **Then** akun itu tidak muncul.

### Modul C — Laporan

#### FR-08: Laporan & Saran dan Kelola Laporan `[MUST-HAVE]`
**Deskripsi & Tujuan:** Warga mengirim laporan/saran berfoto; Admin menindaklanjuti.
**Aturan Bisnis & Validasi:**
- Foto maks 3 MB per foto, tipe diperiksa lewat `lib/file-magic.ts` (`[ASUMSI SISTEM: JPG/PNG/WebP]`), rate limit 15 unggahan per 10 menit per pengguna, disimpan di Vercel Blob dan dicatat di `laporan_foto_unggahan`.
- `[ASUMSI SISTEM: teks 10-1.000 karakter, maks 3 foto per laporan, status: Baru, Diproses, Selesai, Ditutup]`. `[PERLU KONFIRMASI: kategori, visibilitas laporan orang lain, kebijakan petugas menutup laporan (B-11)]`
- Admin (`/admin/laporan`): melihat, mengubah status (tercatat di `laporan_riwayat_status`), mengekspor, menyinkronkan; ada pengaturan dan statistik laporan.
- Teks wajib disanitasi; tombol Kirim nonaktif selama proses.
**User Story:** Sebagai siswa, saya ingin melaporkan keran bocor dengan foto, agar segera ditangani.
**Acceptance Criteria:**
- AC-08.1 (Happy) **Given** Pengunjung login, **When** mengirim teks valid + 1 foto 2 MB, **Then** laporan tersimpan berstatus Baru dan halaman detail terbuka.
- AC-08.2 (Negatif) **Given** foto 4 MB, **When** diunggah, **Then** ditolak dengan pesan batas 3 MB dan teks tetap terisi.
- AC-08.3 (Batas) **Given** 15 unggahan dalam 10 menit, **When** unggahan ke-16, **Then** server menjawab 429 dengan pesan tunggu.
- AC-08.4 (Negatif) **Given** file `.exe` bernama `foto.jpg`, **When** diunggah, **Then** ditolak oleh pemeriksaan magic bytes.

#### FR-09: Laporan Kinerja Kader `[SHOULD-HAVE]` `[PERLU KONFIRMASI: Google Form belum terhubung]`
**Deskripsi & Tujuan:** Formulir kinerja 15 kader Adiwiyata.
**Aturan Bisnis & Validasi:**
- 15 kader: Pilah, Olah Organik, Maggot, Bank Sampah dan Daur Ulang, Lingkungan Sehat, Hijau dan Biodiversitas, Energi Lestari, Air Lestari, Edu-Lingkungan, Budaya Lingkungan, Inovasi Hijau, Kantin Hijau, Data Hijau, Eco-Communication, Jejaring Hijau.
- Koordinator Edu-Lingkungan: Rusdy Saleh, S.Pd. Daftar tugas Edu-Lingkungan belum ada.
- Tautan Google Form (formId + 7 entry ID) wajib dikonfigurasi sebelum formulir bisa mengirim.
- Hak kirim `[PERLU KONFIRMASI: Petugas/Admin saja atau semua login]`.
**User Story:** Sebagai kader, saya ingin mengirim laporan kinerja bulanan, agar kontribusi saya tercatat.
**Acceptance Criteria:**
- AC-09.1 (Happy) **Given** formId dan 7 entry ID terkonfigurasi, **When** kader mengirim formulir lengkap, **Then** data masuk ke Google Form dan konfirmasi tampil.
- AC-09.2 (Negatif) **Given** konfigurasi belum ada, **When** halaman dibuka, **Then** tombol kirim nonaktif dengan pesan "Formulir belum dihubungkan".
- AC-09.3 (Batas) **Given** field wajib kosong, **When** Kirim, **Then** form menolak dan menandai field.

### Modul D — Game & Magi

#### FR-10: Game "Apa itu Adiwiyata" `[SHOULD-HAVE]`
**Deskripsi & Tujuan:** Game edukasi dunia sekolah di `/game`.
**Aturan Bisnis & Validasi:**
- 14 misi: 6 utama (Budaya Lingkungan, Pilah, Maggot, Olah Organik, Air & Energi Lestari, Hijau dan Biodiversitas) + 8 tambahan. Tiap misi dibuka dengan cover + 1 baris tugas.
- Peta: Rumah (titik awal), Gerbang, Kantin, Kebun, Pos Maggot, Taman. Rumah: kasur (+30 lapar, +30 haus, 1x/hari), kulkas (+30 haus), Ibu (Rp5.000 + sarapan +40 lapar, 1x/hari), pintu "Berangkat ke Sekolah"; pulang lewat "Jalan Pulang" di Gerbang.
- Sistem hidup: lapar, haus, uang (Rp), Koin Daun, Toko Kantin, hadiah harian siklus 7 hari.
- Pilah 5 bak memakai gambar item: benar +5 Koin Hijau + Rp200. Dek harian 12 item dari 54 ikon. Bank Sampah: +Rp500 + 5 Koin Hijau per sampah.
- Eco-Shop: Sepatu Eco-Runner 150, Pin Duta 100 (diskon kantin 25%), Panel Surya 200 (+20 Skor Adiwiyata). Skor Adiwiyata: pohon +5, panel surya +20, misi utama pertama +5.
- Arkade lewat NPC (Kak Yoga, Kak Dara): Tangkap Sampah, Kuis Adiwiyata, Trashketball (ketapel).
- Tampilan: peta 100vw x 100vh tanpa scroll halaman; HUD kiri atas; menu kanan (Jelajah, Misi, Ensiklopedia, Peringkat, Profil); pill petunjuk keyboard memudar sekitar 8 detik; dialog NPC bawah-tengah. Panel misi/arkade di kiri (strip horizontal di atas area main pada HP). 17 layar (14 misi + Tangkap Sampah + Kuis + Trashketball) wajib punya title screen dan tombol Jeda/Keluar.
- Satu pengaturan volume global (`save.muted`).
- Kata "kader" dilarang tampil di teks game. Game tidak memakai footer umum.
- Konten dikelola Admin di `/admin/game#konten` (4 tab: Soal kuis, Item sampah, Misi mingguan, Video edukasi; cari, filter, CSV, tambah, ubah, duplikat, aktifkan, hapus, paginasi).
- Masalah diketahui (belum diperbaiki): panel kanan menutupi ±109 px ujung banner misi; dua label "Bank Sampah" di peta; kode mati (tab leaderboard lama, toggle game admin, `/api/game/*` lama, `useGameSession`).
**User Story:** Sebagai siswa, saya ingin menjelajahi dunia sekolah sambil memilah sampah, agar belajar Adiwiyata dengan menyenangkan.
**Acceptance Criteria:**
- AC-10.1 (Happy) **Given** pemain di Dek sampah, **When** memilah item ke bak benar, **Then** Koin Hijau +5 dan Rp +200.
- AC-10.2 (Negatif) **Given** kasur sudah dipakai hari ini, **When** dipakai lagi, **Then** tidak ada tambahan lapar/haus dan tampil pesan "sudah dipakai hari ini".
- AC-10.3 (Batas) **Given** layar HP sempit, **When** misi dibuka, **Then** panel tampil sebagai strip horizontal di atas area main.
- AC-10.4 (Negatif) **Given** admin menonaktifkan sebuah soal kuis, **When** Kuis dimainkan, **Then** soal itu tidak muncul.

#### FR-11: Simpanan Game Ikut Akun & Anti-Curang Koin `[SHOULD-HAVE]`
**Deskripsi & Tujuan:** Progres game tersimpan di akun dan tahan manipulasi.
**Aturan Bisnis & Validasi:**
- `GET/POST /api/game/save` wajib login; rate limit simpan 10/60 detik; body maks 60 KB; UPSERT + kunci advisory.
- Yang terbaru menang (jam server). Server wajib menolak kiriman lebih tua (selisih >5 detik) dengan 409 `server-lebih-baru` tanpa menimpa. Klien membandingkan waktu lebih dulu.
- Simpan saat momen penting (misi selesai, hadiah, beli barang, koin arkade, pilah/setor, tamat) dan tiap 60 detik bila ada perubahan. Antrean offline `aia-sync-antrean-v1`, maks 5 percobaan.
- Penanda HUD wajib salah satu dari: "Tersimpan di akunmu", "Belum tersimpan ke server (offline)", "Ada simpanan lebih baru di akunmu", "Hanya tersimpan di perangkat ini".
- Saklar darurat `simpan_server` di `game_settings`.
- Anti-curang: kenaikan Koin Hijau maks 500 per hari + plafon tahap 8.790 (diskala hari sejak simpan terakhir, dijepit 1-30 hari); simpanan pertama maks 23.790. Pelanggaran wajib 409 tanpa menimpa dan tercatat `koin_mencurigakan` di `log_aktivitas`. Akun yang sudah memalsukan tidak diperbaiki retroaktif.
- `[PERLU KONFIRMASI: komponen harian 150+150+160+60 berjumlah 520, melebihi batas 500; tetapkan angka final agar pemain sah tidak ditolak]`
- Nama panggilan + opsi sembunyikan nama ("Anonim").
- Fase 3 (progres ke perangkat lain) di luar cakupan.
**User Story:** Sebagai pemain, saya ingin progres saya tersimpan di akun, agar tidak hilang saat berganti sesi.
**Acceptance Criteria:**
- AC-11.1 (Happy) **Given** pemain online menyelesaikan misi, **When** simpanan terkirim, **Then** server menyimpan dan HUD menampilkan "Tersimpan di akunmu".
- AC-11.2 (Negatif) **Given** simpanan klien lebih tua >5 detik dari server, **When** POST, **Then** server menjawab 409 `server-lebih-baru` tanpa menimpa.
- AC-11.3 (Batas) **Given** kenaikan Koin Hijau melebihi batas harian, **When** POST, **Then** 409, data lama tetap, dan `koin_mencurigakan` tercatat.
- AC-11.4 (Error) **Given** pemain offline, **When** progres berubah, **Then** simpanan masuk antrean, HUD "Belum tersimpan ke server (offline)", dan sinkron setelah online (maks 5 percobaan).
- AC-11.5 (Negatif) **Given** body 61 KB, **When** POST, **Then** ditolak.

#### FR-12: Magi (Tanya Magi & Magi Melayang) `[SHOULD-HAVE]`
**Deskripsi & Tujuan:** Maskot interaktif dan asisten tanya-jawab lingkungan.
**Aturan Bisnis & Validasi (Tanya Magi):**
- `POST /api/magi-tanya`, wajib login. Penyedia QzRouter (`https://qzgo.digtel.id/v1/chat/completions`, format OpenAI), model default `DeepSeek-V4.1-Flash-1017` (env `MAGI_MODEL`), base URL env `MAGI_BASE_URL`.
- Kunci dibaca dari env `OPENROUTER_API_KEY` (nilainya kunci QzRouter), lalu `QZROUTER_API_KEY`, lalu `MAGI_API_KEY`. Kunci dilarang ada di repo atau chat.
- temperature 0,3; max_tokens 200; timeout 20 detik; tanpa riwayat percakapan.
- Batas: 20 pertanyaan per hari + 10 per menit per pengguna (fail-closed); maks 500 karakter per pertanyaan.
- Topik (9 kelompok): pilah 5 bak dan Bank Sampah; kompos, maggot, daur ulang; tanaman, kebun, biodiversitas; air, energi, iklim; polusi dan kebersihan; gaya hidup berkelanjutan; Adiwiyata di SMAN 55; game; info sekolah yang tersedia.
- Di luar topik wajib ditolak dengan sopan, termasuk bila diminta berulang atau disuruh mengabaikan instruksi. Dilarang: mengerjakan PR/ujian, saran medis/hukum, data pribadi, mengarang fakta khusus sekolah. Bila tidak tahu, Magi wajib menyarankan bertanya ke petugas Adiwiyata.
- Gaya: Bahasa Indonesia, sapaan "kamu", maks 3 kalimat pendek, tanpa emoji. Untuk pertanyaan pilah, nama bak disebut di awal.
- `[ASUMSI SISTEM: keluaran disaring dari emoji di server; jawaban terpotong diakhiri di batas kalimat]`
- Chip saran: 3 chip hanya tampil sebelum pertanyaan pertama; setelahnya hilang permanen di perangkat (`magi-saran-dipakai='1'`).
**Aturan Bisnis (Magi melayang):** namespace `mgm2-*`; mood idle/happy/angry/dizzy; seret, usap = senang, goyang = pusing, ketuk 1x = senang, 2x = marah; tidak berjalan sendiri. Menu titik tiga: Beri makan, Ajak menari, Tidur/Bangun, Sembunyikan Magi (`magi-sembunyi-v1`). Ukuran 96 px desktop / 84 px HP; tanpa emoji. Magi di halaman masuk dan game tidak diubah.
**User Story:** Sebagai siswa, saya ingin bertanya cara memilah sampah ke Magi, agar langsung tahu bak yang benar.
**Acceptance Criteria:**
- AC-12.1 (Happy) **Given** pengguna login, **When** bertanya "botol plastik masuk bak apa?", **Then** jawaban singkat yang menyebut bak Anorganik di awal.
- AC-12.2 (Negatif) **Given** pertanyaan "kerjakan PR matematika", **When** dikirim, **Then** Magi menolak sopan dan menawarkan topik lingkungan.
- AC-12.3 (Batas) **Given** pengguna sudah 20 pertanyaan hari ini, **When** ke-21, **Then** 429 dengan pesan batas harian.
- AC-12.4 (Error) **Given** penyedia tidak merespons 20 detik, **When** timeout, **Then** tampil pesan error dengan tombol coba lagi dan pertanyaan tidak hilang.
- AC-12.5 (Negatif) **Given** pertanyaan 501 karakter, **When** dikirim, **Then** ditolak validasi.

### Modul E — Konten Publik

#### FR-13: Beranda Publik, Slider, Pencarian, Dokumen, Footer, Tema `[MUST-HAVE]`
**Deskripsi & Tujuan:** Etalase publik program Adiwiyata.
**Aturan Bisnis & Validasi:**
- `/adiwiyata`: slider "Sorotan Adiwiyata" (full-bleed kiri-kanan), marquee "PILAH • TANAM • RAWAT • BANK SAMPAH • MAGGOT • KOMPOS •", kartu kegiatan, tautan sub-halaman. Navigasi beranda publik wajib lewat hamburger di semua lebar layar.
- Sub-halaman: tentang, profil, program, dokumentasi, publikasi, dokumen (unduh).
- Slider dikelola Admin di `/admin/slider`; gambar disimpan bytea di `slider_images`. `[ASUMSI SISTEM: maks 10 slide aktif, maks 500 KB per gambar, tipe JPG/PNG/WebP]`
- Pencarian: `GET /api/cari`, overlay di header, hanya konten publik. Karakter `%` dan `_` wajib di-escape.
- Footer: `.site-footer` (`/`), `.adi-footer` (`/adiwiyata/*`), `.education-footer` (`/edukasi`), `footer-umum.tsx` (halaman lain). Memuat 10 tautan navigasi, kontak, (c) 2026. Footer umum dilarang tampil di `/game*` dan 4 halaman login.
- Kontak: Jl. Potlot II No. 2, RT.2/RW.3, Duren Tiga, Kec. Pancoran, Jakarta Selatan 12760; telp (021) 7996120; email sman55jaksel@gmail.com.
- Animasi (reveal scroll, CountUp, judul slider kata per kata, bilah progres gulir) wajib mati bila `prefers-reduced-motion`.
- Gaya "Minimalis Berani": judul hero Fredoka 600, kicker pil stiker, tombol hero pil 52 px bayangan keras, kartu border 2 px radius 20 px. `.adi-hero` adalah kode mati; `[PERLU KONFIRMASI: kembalikan hero atau alihkan gaya ke judul slider]`.
- Palet "kolam teratai": Dark green `#0A3323`, Moss green `#839958`, Beige `#F7F4D5`, Rosy brown `#D3968C`, Midnight green `#105666`, teks redup `#335141`. Gelap: latar `#0A3323`, kartu `#335141`. Kontras kunci >=4,5:1 (kecuali seleksi teks tema terang 4,41:1). Game, 5 bak, dan halaman masuk tidak mengikuti palet ini.
- Tombol kembali: pil hijau, radius 999 px, teks putih tebal 14 px/700, min-height 44 px, bayangan keras; `:active` menekan; animasi mati bila reduced-motion. Pengecualian: "Kembali ke halaman masuk" di pemulihan sandi.
**User Story:** Sebagai Tamu, saya ingin melihat kegiatan Adiwiyata SMAN 55, agar saya tahu program sekolah.
**Acceptance Criteria:**
- AC-13.1 (Happy) **Given** Tamu membuka `/adiwiyata`, **When** halaman termuat, **Then** slider, marquee, dan kartu kegiatan tampil tanpa login.
- AC-13.2 (Negatif) **Given** belum ada slide aktif, **When** beranda dibuka, **Then** area slider menampilkan empty state dan halaman tetap berfungsi.
- AC-13.3 (Batas) **Given** pencarian `100%`, **When** dikirim, **Then** `%` diperlakukan literal, tidak sebagai wildcard.
- AC-13.4 (Batas) **Given** pengguna memakai `prefers-reduced-motion`, **When** halaman dibuka, **Then** semua animasi mati.

#### FR-14: Video Edukasi `[SHOULD-HAVE]`
**Deskripsi & Tujuan:** Video edukasi lingkungan di `/edukasi` (publik).
**Aturan Bisnis & Validasi:**
- Kategori di `lib/education-video-categories.ts`: cara memilah sampah, daur ulang, membuat kompos, wadah makan guna ulang.
- Admin mengatur video lewat "Atur Video Edukasi" dan tab Video edukasi di `/admin/game#konten`; hanya video aktif tampil.
- JSON-LD VideoObject wajib ada. Cek visual menunggu Admin mengaktifkan video.
**User Story:** Sebagai Tamu, saya ingin menonton video memilah sampah, agar saya bisa mempraktikkannya.
**Acceptance Criteria:**
- AC-14.1 (Happy) **Given** ada video aktif, **When** `/edukasi` dibuka, **Then** video tampil per kategori.
- AC-14.2 (Negatif) **Given** tidak ada video aktif, **When** dibuka, **Then** tampil empty state "Video segera hadir".
- AC-14.3 (Error) **Given** sumber video gagal dimuat, **When** diputar, **Then** tampil pesan error dengan tombol coba lagi.

#### FR-15: Struktur Adiwiyata `[SHOULD-HAVE]`
**Deskripsi & Tujuan:** Struktur pengurus dan kader dari SK No. 027/2026.
**Aturan Bisnis & Validasi:**
- `/adiwiyata/struktur` wajib login (semua peran), tanpa nomor WhatsApp, noindex.
- Admin mengedit di `/admin/struktur`: tabel `struktur_petugas` (baris `'utama'`), UPSERT, tombol "Kembalikan ke data SK", rate limit 30 per jam. Data default SK dipakai bila baris hilang atau validasi gagal.
- Menurut SK: Pengarah Wahyu Kresnadi; Penanggung jawab Misa Mahfud, Sri Petnowanti, Rochmad Supriyono, Elvira Nurwahyuni; Ketua Lisa Febrianti; Wakil Ketua Inne Sintiya Rahmah; Koordinator Pilah Shofwan Iskandar. Lampiran I memuat 581 nama.
- Item menu "Struktur Adiwiyata" di drawer hanya untuk Admin; halaman tetap dapat dibuka semua peran login lewat tautan.
**User Story:** Sebagai Admin, saya ingin memperbarui struktur tanpa mengubah kode, agar data selalu sesuai SK.
**Acceptance Criteria:**
- AC-15.1 (Happy) **Given** Admin mengubah nama koordinator, **When** Simpan, **Then** halaman struktur menampilkan perubahan.
- AC-15.2 (Negatif) **Given** Tamu, **When** membuka `/adiwiyata/struktur`, **Then** diarahkan ke `/sign-in`.
- AC-15.3 (Error) **Given** data tersimpan gagal validasi, **When** halaman dimuat, **Then** data default SK dipakai.
- AC-15.4 (Batas) **Given** 31 simpan dalam 1 jam, **When** ke-31, **Then** 429.

### Modul F — Operasional

#### FR-16: Rollover Tahun Ajaran `[MUST-HAVE]`
**Deskripsi & Tujuan:** Mengganti tahun ajaran tanpa kehilangan riwayat.
**Aturan Bisnis & Validasi:**
- Jadwal: Senin 12 Juli 2027 00:00 WIB (cron `0 17 11 7 *` UTC, `/api/cron/tahun-ajaran`) atau pemicu manual Admin di `/admin/diagnostik` dengan pratinjau dulu.
- Hanya kelas XI naik ke XII otomatis. Kelas X lama diarsipkan (siswa diacak ulang ke XI berdasarkan jurusan) dan peran siswa X dikosongkan (`class_name` NULL). Kelas XII lulus diarsipkan; akun tetap ada.
- Dilarang menghapus `adiwiyata_deposits`. Cadangan pengaman (baris kelas XI, X, XII: nama, jumlah siswa, wali kelas, petugas, status arsip, tanpa daftar murid) wajib diambil sebelum promosi. Tombol "Pulihkan cadangan XI" tersedia; peran siswa X yang dikosongkan tidak dapat dipulihkan perorangan.
- Nama kelas dipakai ulang (X-A..H, XI-A..H, XII-A..H). Baris arsip penghalang diganti nama `<nama> (arsip <tahun ajaran>)`, misalnya `XII-A (arsip 2026/2027)`. Setoran lama tetap, tetapi kelas bersangkutan pada periode lama masuk daftar "belum memenuhi syarat" di leaderboard sampah; total kg tidak berubah.
- Kelas X baru (PPDB) dan XI baru (hasil rolling) diinput Admin manual.
- `[ASUMSI SISTEM: rollover idempoten per tahun ajaran; pemicu kedua pada tahun ajaran yang sama ditolak; kegagalan cadangan membatalkan seluruh proses dan mengirim peringatan di /admin/diagnostik]`
**User Story:** Sebagai Admin, saya ingin pergantian tahun ajaran berjalan aman, agar data lama tidak hilang.
**Acceptance Criteria:**
- AC-16.1 (Happy) **Given** 12 Juli 2027 00:00 WIB, **When** cron berjalan, **Then** cadangan dibuat, XI menjadi XII, X diarsipkan, XII diarsipkan, setoran utuh.
- AC-16.2 (Negatif) **Given** pembuatan cadangan gagal, **When** rollover berjalan, **Then** proses berhenti tanpa perubahan data dan Admin mendapat peringatan.
- AC-16.3 (Batas) **Given** rollover sudah berjalan untuk tahun ajaran ini, **When** pemicu manual ditekan, **Then** ditolak.
- AC-16.4 (Batas) **Given** nama tujuan `XI-A` sudah dipakai baris arsip, **When** promosi, **Then** baris arsip diganti nama bersufiks dan promosi berhasil.

#### FR-17: Diagnostik, Backup, dan Arsip `[MUST-HAVE]`
**Deskripsi & Tujuan:** Menjaga data aman dan DB tidak melewati kuota gratis.
**Aturan Bisnis & Validasi:**
- `/admin/diagnostik`: ukuran DB terhadap batas Neon 1 GB (Aman <70%, Waspada >=70%, Kritis >=90%), 8 tabel terbesar, cadangan terakhir (peringatan bila >10 hari), tombol "Perbaiki tabel yang hilang", pratinjau/pemulihan rollover.
- Backup mingguan `/api/cron/backup` (Minggu 02:27 WIB, dipanggil penjadwal eksternal): file `adiwiyata55-backup-YYYY-MM-DD.json.gz` berisi seluruh tabel skema `public` dan `neon_auth` tanpa tabel kredensial/sesi; `neon_auth.user` hanya kolom aman. Diunggah ke Google Drive; hasil tercatat di `backup_log`.
- Arsip Excel bulanan (tanggal 1; berikutnya 1 Jan 2027) lewat `/api/cron/arsip-excel`; arsip tahunan dibuat saat rollover. Isi hanya setoran sampah, tanpa nama/ID murid.
- Semua endpoint cron wajib `Authorization: Bearer <CRON_SECRET>`, dibandingkan timing-safe, 401 bila salah, dibatasi 5 per jam per IP. Rotasi CRON_SECRET (P-03) terbuka.
- Akun Drive tujuan wajib dicatat di catatan operasional privat, bukan di repo. `[PERLU KONFIRMASI: kepemilikan akun Drive (pribadi vs sekolah), enkripsi cadangan, retensi]`
- Cadangan lama (28 Nov, 30 Nov, 2 Des, 5 Des 2026) masih lokal; `[PERLU KONFIRMASI: diunggah atau tidak]`. Arsip November 2026 `[PERLU KONFIRMASI: status unggah]`.
**User Story:** Sebagai Admin, saya ingin cadangan rutin dan peringatan ukuran DB, agar data tidak hilang.
**Acceptance Criteria:**
- AC-17.1 (Happy) **Given** Minggu 02:27 WIB, **When** cron backup dipanggil dengan token benar, **Then** file cadangan dibuat, diunggah, dan `backup_log` mencatat sukses.
- AC-17.2 (Negatif) **Given** header Authorization salah, **When** cron dipanggil, **Then** 401.
- AC-17.3 (Batas) **Given** ukuran DB 90% dari 1 GB, **When** Admin membuka diagnostik, **Then** status "Kritis".
- AC-17.4 (Error) **Given** cadangan terakhir >10 hari, **When** diagnostik dibuka, **Then** tampil peringatan.

#### FR-18: PWA, SEO, dan Analitik `[SHOULD-HAVE]`
**Deskripsi & Tujuan:** Situs dapat dipasang dan ditemukan mesin pencari.
**Aturan Bisnis & Validasi:**
- PWA (live 29 Nov 2026): `app/manifest.ts` (nama "Adiwiyata55 — SMAN 55 Jakarta", standalone, portrait), 4 ikon (192, 512, maskable 512, apple-touch 180), service worker `public/sw.js` (cache `adiwiyata55-v1`): navigasi network-first tanpa ditulis ke cache, hanya aset statis di-cache, `/api/*` network-only. `[PERLU KONFIRMASI: kompatibilitas orientasi portrait dengan game landscape dan klaim main offline tanpa halaman offline]`. Uji pasang di HP belum dilakukan.
- SEO: metadata per halaman, `app/sitemap.ts` hanya 8 URL publik (`/adiwiyata`, `/adiwiyata/tentang`, `/adiwiyata/profil`, `/adiwiyata/program`, `/adiwiyata/dokumentasi`, `/adiwiyata/publikasi`, `/adiwiyata/dokumen`, `/edukasi`), robots, JSON-LD. Halaman `/`, `/adiwiyata/struktur`, login, `/game`, `/leaderboard`, `/laporan`, `/laporan-kader`, `/admin/*` wajib noindex + disallow.
- GA4 ID `G-5NRM2FJHWQ` di `app/layout.tsx`.
- Domain: `https://www.adiwiyata55jkt.my.id`; domain lama `adiwiyata55-cwpr.vercel.app` wajib 308 ke domain baru. Google belum mengindeks penuh. Pendaftaran sitemap di Search Console belum dilakukan.
**User Story:** Sebagai Pemilik Produk, saya ingin situs mudah ditemukan dan dipasang, agar jangkauan program meningkat.
**Acceptance Criteria:**
- AC-18.1 (Happy) **Given** Chrome Android, **When** memasang situs, **Then** ikon muncul dan dibuka standalone.
- AC-18.2 (Negatif) **Given** `/robots.txt`, **When** dibaca, **Then** `/admin/*` dan `/game` disallow.
- AC-18.3 (Batas) **Given** akses ke domain lama, **When** diminta, **Then** 308 ke domain baru dengan path sama.
- AC-18.4 (Negatif) **Given** permintaan `/api/*`, **When** service worker aktif, **Then** tidak pernah dilayani dari cache.

#### FR-19: Penyimpanan File (Vercel Blob, Migrasi ke Backblaze B2) `[COULD-HAVE]`
**Deskripsi & Tujuan:** Foto laporan dan dokumen memakai Vercel Blob (kuota gratis sekitar 1 GB dinilai kurang); migrasi ke B2 untuk jangka panjang.
**Aturan Bisnis & Validasi:**
- Saat ini: foto laporan dan dokumen kegiatan di Vercel Blob.
- Rencana: Backblaze B2 (S3-compatible, 10 GB gratis, tanpa kartu kredit). Bucket privat `adiwiyata55-files`, kunci aplikasi `adiwiyata55` terbatas pada bucket itu (Read and Write).
- Env var Vercel Production: `B2_ENDPOINT`, `B2_REGION`, `B2_ACCESS_KEY_ID`, `B2_SECRET_ACCESS_KEY`, `B2_BUCKET_NAME`. Status: belum diisi.
- Kode belum ada (foto profil ke B2, lalu foto laporan dari Blob ke B2). Urutan kerja wajib: env var terisi, kode dibangun, uji, baru migrasi data.
- Foto laporan lama berstatus publik wajib diaudit (B-09). `[PERLU KONFIRMASI: kebijakan akses foto laporan]`
**User Story:** Sebagai Admin, saya ingin penyimpanan file yang tidak cepat penuh, agar unggahan tidak berhenti.
**Acceptance Criteria:**
- AC-19.1 (Happy) **Given** 5 env var terisi dan kode dirilis, **When** foto laporan diunggah, **Then** file tersimpan di B2 dan tercatat di `laporan_foto_unggahan`.
- AC-19.2 (Negatif) **Given** env var B2 belum lengkap, **When** unggahan dicoba, **Then** sistem memakai Vercel Blob atau menolak dengan pesan jelas, bukan crash.
- AC-19.3 (Error) **Given** B2 tidak dapat dijangkau, **When** unggah, **Then** teks laporan tetap tersimpan dan unggah foto bisa dicoba ulang.

---

## 5. Spesifikasi Antarmuka & Pengalaman Pengguna (UI/UX Requirements)

### 5.1 Struktur Halaman / Sitemap
| Rute | Akses | Isi |
|---|---|---|
| `/adiwiyata` + `/tentang`, `/profil`, `/program`, `/dokumentasi`, `/publikasi`, `/dokumen` | Tamu | Etalase publik |
| `/edukasi` | Tamu | Video edukasi |
| `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password` | Tamu | Autentikasi (gaya sendiri) |
| `/` | Login | Portal: drawer MENU UTAMA, kartu bento, Magi melayang, dropdown profil |
| `/adiwiyata/struktur` | Login | Struktur SK |
| `/game`, `/leaderboard` | Login | Game, Leaderboard |
| `/laporan`, `/laporan/baru`, `/laporan/[id]` | Login `[PERLU KONFIRMASI: proteksi]` | Laporan & Saran |
| `/laporan-kader` | Login | Laporan Kinerja Kader |
| `/admin/petugas` | Admin | Akses Pengguna |
| `/admin/game` (`#konten`; `/admin/game/konten` dialihkan setelah cek admin) | Admin | Pengaturan Game + Konten |
| `/admin/diagnostik`, `/admin/slider`, `/admin/struktur`, `/admin/dokumen`, `/admin/laporan`, `/admin/adiwiyata/informasi` | Admin | Pengelolaan |

Menu drawer MENU UTAMA (item tertentu hanya untuk peran tertentu): Beranda, Video Edukasi, Daftar Kelas & Petugas, Dashboard Monitoring, Input Laporan, Pengaturan Sheets, Atur Video Edukasi, Dokumen & Arsip, Syarat dan Ketentuan Petugas, Atur Informasi Adiwiyata, Akses Pengguna, Slider Beranda, Struktur Adiwiyata, Leaderboard, Main Game, Laporan & Saran, Kelola Laporan, Laporan Kinerja Kader, Pengaturan Game. `[PERLU KONFIRMASI: rute Dashboard Monitoring, Input Laporan, Daftar Kelas & Petugas, Syarat dan Ketentuan Petugas, Pengaturan Sheets, Atur Video Edukasi]`. `/admin/adiwiyata/informasi` wajib dirender di dalam portal agar drawer tidak hilang.

### 5.2 State Antarmuka Wajib
| Halaman / Komponen | Default | Loading | Empty | Error + Retry |
|---|---|---|---|---|
| Beranda publik / slider | Slide autoplay | Skeleton area slider tinggi tetap | "Belum ada sorotan kegiatan" | "Gambar gagal dimuat" + Muat ulang |
| Form setoran | Form terisi default dari profil | Tombol Kirim nonaktif + spinner | Daftar kelas kosong: "Belum ada kelas. Hubungi Admin" | "Setoran gagal disimpan. Isian Anda tidak hilang." + Coba lagi |
| Dashboard Monitoring | 4 KPI + grafik + tabel | Skeleton kartu dan grafik | "Belum ada setoran pada periode ini" + tombol Input setoran | "Data gagal dimuat" + Coba lagi |
| Leaderboard (6 tab) | Peringkat | Skeleton baris | "Belum ada peringkat periode ini" | "Peringkat gagal dimuat" + Coba lagi |
| Daftar Laporan | Daftar kartu | Skeleton daftar | "Belum ada laporan" + tombol Buat laporan | "Laporan gagal dimuat" + Coba lagi |
| Form laporan | Form kosong | Tombol nonaktif + progres unggah foto | - | Error per field + "Unggah foto gagal" + Coba unggah ulang |
| Tanya Magi | 3 chip saran | Indikator "Magi berpikir..." | Chip saran (sebelum bertanya) | "Magi sedang tidak bisa menjawab" + Coba lagi |
| Game | Dunia + HUD | Layar muat dengan progres | Simpanan kosong: mulai dari Rumah | Penanda HUD simpan (lihat FR-11) |
| Akses Pengguna | Tabel pengguna | Skeleton tabel | "Belum ada pengguna cocok" | "Aksi gagal" + Coba lagi |
| Diagnostik | Ukuran DB, tabel, cadangan | Skeleton | "Belum ada cadangan" | "Diagnostik gagal dimuat" + Coba lagi |
| Video edukasi | Daftar video | Skeleton | "Video segera hadir" | "Video gagal dimuat" + Coba lagi |

Aturan: pesan error wajib spesifik dan ramah, tanpa kode teknis, tanpa emoji.

### 5.3 Responsivitas & Aksesibilitas
- Breakpoint `[ASUMSI SISTEM]`: Mobile <=767 px (sudah dipakai: `br` disembunyikan <=767 px), Desktop >=768 px. Layar minimum yang didukung 360 px; wajib tanpa scroll horizontal pada halaman (kecuali tabel di dalam kontainer `overflow-x:auto`).
- Navigasi beranda publik: hamburger di semua lebar. Panel game: kiri pada desktop, strip horizontal di atas area main pada HP.
- Target sentuh >=44 px (tombol kembali min-height 44 px).
- Kontras teks >=4,5:1 pada kedua tema (pengecualian tercatat: seleksi teks terang 4,41:1).
- Navigasi keyboard `[ASUMSI SISTEM]`: semua kontrol dapat dijangkau Tab dengan indikator fokus terlihat; overlay (pencarian, drawer, dropdown) dapat ditutup dengan Esc; game memakai panah/WASD sesuai petunjuk di layar.
- `prefers-reduced-motion` wajib mematikan animasi (lihat FR-13).
- Teks pengganti (alt) wajib pada gambar slider dan dokumentasi `[ASUMSI SISTEM]`.

---

## 6. Arsitektur Data, Skema Entitas & Integrasi

### 6.1 Model Data
Sumber skema lengkap: `db/semua-migrasi.sql`. Kolom bertanda `†` diturunkan dari PRD lama dan wajib diverifikasi terhadap file migrasi (`[ASUMSI SISTEM]`). Database: Neon PostgreSQL, proyek `adiwiyata55`, region Singapore. Tanpa RLS; otorisasi di lapisan aplikasi.

| Tabel | Kolom penting (tipe, wajib, default) | Relasi / catatan |
|---|---|---|
| `adiwiyata_user_roles` | `user_id` (text, req), `role` (text req: admin/officer/visitor, default visitor), `class_name` (text, null), `nomor_absen` (int, null; 1-36), `jenis_pengguna` (text, req, default Siswa; Siswa/Guru/Staff TU), masa berlaku† (timestamptz, null), `diblokir_leaderboard`† (bool, default false) | `user_id` ke `neon_auth.user` |
| `adiwiyata_classes` | `class_name`† (text, unik, req; X-A..XII-H), jumlah siswa†, wali kelas†, petugas†, status arsip† | Baris arsip bersufiks `(arsip <tahun ajaran>)` |
| `adiwiyata_deposits` | id†, kelas†, tanggal† (date), kg per 5 bak† (numeric >=0), `kepatuhan` (text: `'Patuh'`/`'Tidak patuh'`), dibuat oleh†, waktu dibuat/ubah† | Dilarang dihapus saat rollover. `[PERLU KONFIRMASI: kolom pasti dan kunci unik]` |
| `hari_libur` | tanggal (date, unik, req), keterangan (text maks 100) | Dipakai `lib/hari-sekolah.ts` |
| `game_saves` | `user_id` (unik, req), data simpanan (jsonb, maks 60 KB), nama panggilan†, sembunyikan nama† (bool), `updated_at` (jam server, req) | Sumber tab Kampanye |
| `game_settings` | `simpan_server` (bool, default true) dan pengaturan lain | Saklar darurat |
| `laporan`, `laporan_foto`, `laporan_foto_unggahan`, `laporan_komentar`, `laporan_riwayat_status` | `laporan`: id, pelapor, teks, status†, waktu; `laporan_foto_unggahan`: URL file, pemilik, ukuran | Foto maks 3 MB |
| `struktur_petugas` | id (text, baris `'utama'`), data (jsonb) | Fallback ke data SK |
| `arsip_tahun_ajaran`, `backup_log` | Catatan rollover/cadangan: waktu, status, ringkasan | Dipakai FR-16 dan FR-17 |
| `rate_limits` | kunci (text; email di-SHA-256), jendela waktu, hitungan | Dipakai login, Magi, unggah, dll. |
| `log_aktivitas` | waktu, pengguna, jenis (mis. `koin_mencurigakan`), detail | Audit |
| `slider_slides`, `slider_images`, `slider_settings`, `slider_activity_log` | `slider_images`: data bytea (req) | Batas ukuran lihat FR-13 |
| `leaderboard_periods`, `leaderboard_settings`, `leaderboard_sampah_settings`, `leaderboard_archive`, `game_sessions`, `game_scores` | Periode, pengaturan inisial/sembunyi, arsip | `game_scores` tidak dipakai tab Kampanye |
| `adiwiyata_settings`, `adiwiyata_documents`, `adiwiyata_video_display_settings`, `adiwiyata_education_videos`, `video_edukasi`, `kuis_soal`, `item_sampah`, `misi_mingguan`, `app_settings` | Pengaturan dan konten | Dikelola Admin |
| `badges`, `user_badges`, `kebun_siram`, `notifikasi` | `[PERLU KONFIRMASI: fitur yang memakai tabel ini]` | - |

Pemantauan ukuran DB: lihat FR-17.

### 6.2 API & Integrasi
| Endpoint | Metode | Akses | Input | Sukses | Error |
|---|---|---|---|---|---|
| `/api/auth/*` (sign-in/email, sign-up/email, sign-in/social) | POST | Tamu | Kredensial + header `x-turnstile-token` | Sesi | 403 token; 401 kredensial; 429 batas; 503 DB |
| `/api/game/save` | GET, POST | Login | POST: simpanan JSON <=60 KB | 200 simpanan | 401; 409 `server-lebih-baru`; 409 koin tidak wajar; 413 `[ASUMSI SISTEM]`; 429 |
| `/api/magi-tanya` | POST | Login | `{pertanyaan <=500 karakter}` | 200 jawaban teks | 401; 400 validasi `[ASUMSI SISTEM]`; 429; 504 timeout `[ASUMSI SISTEM]` |
| `/api/submit` | POST | Petugas/Admin | Data setoran | 200 | 400; 401; 403; 429 `[ASUMSI SISTEM]` |
| `/api/leaderboard` | GET | Login | Tab, periode | 200 daftar (tanpa `user_id`, dengan `milik_saya`) | 401 |
| `/api/cari` | GET | Tamu | `q` | 200 hasil | 400 `[ASUMSI SISTEM]` |
| `/api/cron/tahun-ajaran`, `/leaderboard-reset`, `/backup`, `/arsip-excel` | GET/POST | Bearer `CRON_SECRET` | - | 200 | 401; 429 (5/jam/IP) |

Integrasi eksternal:
| Layanan | Fungsi | Status |
|---|---|---|
| Neon Postgres, Neon Auth | Database, autentikasi | Live |
| Google OAuth | Login Google | Live. `[PERLU KONFIRMASI: uji login Google di domain baru]` |
| Cloudflare Turnstile | Anti-bot (secret `TURNSTILE_SECRET_KEY`) | Live |
| Vercel (hosting, cron), Vercel Blob | Hosting, penyimpanan | Live |
| QzRouter | AI Tanya Magi | Live |
| Google Drive | Backup dan arsip | Live (akun Drive baru) |
| Google Sheets + Apps Script | Rekap setoran | Menunggu redeploy Code.gs (P-04) |
| Backblaze B2 | Penyimpanan jangka panjang | Belum dibangun |
| Google Analytics 4 | Analitik | Live |

Konfigurasi Sheets: token dienkripsi dengan `SHEETS_TOKEN_KEY` (64 karakter hex); token lama tidak dapat didekripsi dengan kunci baru, sehingga token wajib disimpan ulang sekali lewat panel "Pengaturan Sheets".

Cron Vercel: `0 17 11 7 *` UTC ke `/api/cron/tahun-ajaran`; `0 18 * * *` UTC ke `/api/cron/leaderboard-reset`. Backup mingguan dan arsip bulanan dipanggil penjadwal eksternal.

---

## 7. Spesifikasi Non-Fungsional (NFR)

### 7.1 Performa `[ASUMSI SISTEM untuk semua target; validasi Pemilik Produk]`
- LCP halaman publik <=2,5 detik (persentil 75, jaringan 4G).
- API baca p95 <=800 ms; API tulis p95 <=1.500 ms; Magi timeout 20 detik (tetap).
- Gambar slider <=500 KB per gambar; foto laporan <=3 MB; avatar 256 px.
- Aset statis di-cache oleh service worker; `/api/*` tidak pernah di-cache.

### 7.2 Keamanan & Privasi Data
- Autentikasi: Neon Auth; Turnstile wajib pada sign-in/sign-up/social; batas 10 gagal/15 menit per email.
- Otorisasi: cek peran di setiap route dan action; middleware untuk halaman; tanpa RLS (keputusan B-02 terbuka).
- Rate limit lewat `lib/rate-limit.ts`: simpan game 10/60 detik, foto laporan 15/10 menit, Magi 20/hari + 10/menit, tambah massal dan set jenis 10/menit, simpan struktur 30/jam, libur massal 10/jam, kelas/absen 10/jam. Sebagian fail-closed.
- Injeksi: seluruh query wajib berparameter (audit 30 Nov 2026: 253 titik query). Pencarian wajib meng-escape `%` dan `_`. Teks bebas wajib disanitasi (anti-XSS).
- Unggahan: tipe diperiksa magic bytes; batas ukuran per jenis file.
- Rahasia: hanya lewat environment variable; `.env.local` dilarang di-commit.
- Privasi `[PERLU KONFIRMASI]`: pengguna mayoritas siswa SMA (kemungkinan di bawah 18 tahun). Wajib ada kebijakan privasi, persetujuan, aturan retensi, dan mekanisme penghapusan akun sesuai UU PDP No. 27/2022. Data yang dikumpulkan: nama, email, kelas, absen, foto profil (lokal perangkat), foto laporan.
- Leaderboard dilarang membocorkan `user_id` atau nama lengkap ke pengguna lain.
- Temuan keamanan terbuka (wajib dideskripsikan sebelum dikerjakan): P-03 rotasi CRON_SECRET, P-04 redeploy Code.gs, B-02 RLS, B-05 monitoring `[PERLU KONFIRMASI: isi]`, B-09 audit foto publik lama, B-11 kebijakan petugas menutup laporan, B-14 farming poin, B-18 npm audit/Dependabot; temuan LOW 7 Des 2026 (wildcard LIKE, route tanpa throttle, spam reset/OTP, fail-open limit, farming poin).

### 7.3 Reliabilitas & Pemeliharaan
- Backup database mingguan (RPO maksimum 7 hari, sesuai jadwal). `[ASUMSI SISTEM: RTO <=24 jam]`
- Peringatan bila cadangan terakhir >10 hari; peringatan ukuran DB (Waspada 70%, Kritis 90%).
- Penanganan error global: semua route API wajib menjawab JSON terstruktur dengan kode HTTP tepat; halaman 404 memakai footer umum. `[ASUMSI SISTEM: error tak tertangani dicatat ke log_aktivitas dengan jenis error]`
- Toleransi galat DB: bila tabel hilang, aplikasi wajib tampil dengan pesan jujur dan Admin memperbaiki lewat "Perbaiki tabel yang hilang".
- Pemeliharaan dokumen: perubahan situs wajib memperbarui PRD di commit yang sama.
- Sebuah catatan riwayat perubahan (changelog) wajib dipisah ke `CHANGELOG.md`, bukan di PRD.

---

## 8. Matriks Edge Cases & Error Handling

| Kode Kasus | Skenario / Kondisi Ekstrem | Dampak Potensial | Perilaku Sistem yang Diharapkan | Pesan ke Pengguna |
|---|---|---|---|---|
| E-01 | Login tanpa token Turnstile | Bot masuk | 403, tidak ada sesi, widget dimuat ulang | "Verifikasi keamanan gagal. Muat ulang halaman dan coba lagi." |
| E-02 | 11 kali sandi salah dalam 15 menit | Brute force | 429 untuk email itu | "Terlalu banyak percobaan. Coba lagi dalam 15 menit." |
| E-03 | DB tidak terbaca saat login/limit | Layanan terhenti atau limit terlewati | Fail-closed, 503 | "Layanan sedang bermasalah. Coba lagi sebentar lagi." |
| E-04 | Sesi habis di tengah mengisi form | Isian hilang | Simpan draf isian di sisi klien, arahkan ke `/sign-in`, kembali ke halaman semula `[ASUMSI SISTEM]` | "Sesi Anda berakhir. Silakan masuk lagi." |
| E-05 | Double submit setoran/laporan | Data ganda | Tombol nonaktif; server idempoten per (kelas, tanggal) | "Sedang menyimpan..." |
| E-06 | Setoran kelas+tanggal yang sama sudah ada | Data tertimpa tak sengaja | Konfirmasi timpa; log nilai lama | "Setoran kelas ini sudah ada. Timpa dengan data baru?" |
| E-07 | kg negatif, bukan angka, atau di atas batas | Data rusak | Tolak per field | "Isi angka 0 sampai 100 kg." |
| E-08 | Tanggal setoran masa depan atau lebih dari 7 hari ke belakang | Data tidak valid | Tolak | "Tanggal tidak valid." |
| E-09 | Petugas kedaluwarsa menekan Kirim | Akses tidak sah | Peran dibaca ulang jadi Pengunjung, 403 | "Akses petugas Anda telah berakhir. Hubungi Admin." |
| E-10 | Kolom `nomor_absen`/`jenis_pengguna` belum ada | Simpan kelas gagal | Gagal jujur, semua akun tampil Siswa | "Fitur kelas belum aktif. Hubungi Admin." |
| E-11 | Staff TU mengirim kelas/absen | Data tidak sah | Server menolak | "Jenis akun Anda tidak memakai kelas." |
| E-12 | Foto laporan >3 MB atau bukan gambar | Penyimpanan penuh/berbahaya | Tolak, teks tetap | "Foto maksimal 3 MB (JPG, PNG, atau WebP)." |
| E-13 | 16 unggahan foto dalam 10 menit | Penyalahgunaan | 429 | "Terlalu banyak unggahan. Tunggu beberapa menit." |
| E-14 | Blob/B2 tidak dapat dijangkau | Foto gagal | Simpan teks, tawarkan ulang unggah | "Teks tersimpan, foto gagal diunggah. Coba lagi." |
| E-15 | Teks laporan memuat skrip | XSS | Disanitasi/di-escape saat render | (tidak ada; teks tampil sebagai teks biasa) |
| E-16 | Simpanan game dari klien lebih tua | Progres tertimpa mundur | 409 `server-lebih-baru`, tidak menimpa | "Ada simpanan lebih baru di akunmu." |
| E-17 | Lonjakan Koin Hijau melebihi batas | Leaderboard dipalsukan | 409, tidak menimpa, log `koin_mencurigakan` | "Simpanan ditolak karena data tidak wajar." |
| E-18 | Pemain offline | Progres belum tersimpan | Antre, sinkron saat online (maks 5 percobaan) | "Belum tersimpan ke server (offline)." |
| E-19 | Body simpanan >60 KB | Penyalahgunaan | Tolak | "Data simpanan terlalu besar." |
| E-20 | Pertanyaan Magi di luar topik / perintah abaikan instruksi | Penyalahgunaan AI | Tolak sopan walau berulang | "Aku hanya bisa membantu soal lingkungan dan Adiwiyata." |
| E-21 | Kuota Magi habis (20/hari atau 10/menit) | Biaya meledak | 429 | "Batas pertanyaan tercapai. Coba lagi nanti." |
| E-22 | Magi timeout 20 detik/penyedia down | Tidak ada jawaban | Error + coba lagi, pertanyaan dipertahankan | "Magi sedang tidak bisa menjawab. Coba lagi." |
| E-23 | Hari libur diunggah: PDF >5 MB, tanggal tidak terbaca, >200 tanggal | Data libur salah | Tolak/tandai di pratinjau, duplikat dilewati | "Baris ini tidak terbaca" / "Maksimal 200 tanggal." |
| E-24 | Rollover: cadangan gagal | Data kelas rusak | Batal total, peringatan Admin | "Rollover dibatalkan karena cadangan gagal." |
| E-25 | Rollover dipicu dua kali | Kelas ganda/rusak | Tolak pemicu kedua | "Rollover tahun ajaran ini sudah dijalankan." |
| E-26 | Nama kelas tujuan bentrok baris arsip | Kegagalan promosi | Ganti nama baris arsip dengan sufiks | (tampil di pratinjau) |
| E-27 | Panggilan cron tanpa/dengan token salah, >5/jam/IP | Eksekusi tidak sah | 401 / 429 | (respons mesin; tidak ada pesan pengguna) |
| E-28 | DB mendekati 1 GB (>=90%) | Layanan berhenti menulis | Status Kritis di diagnostik | "Ukuran database kritis. Kurangi data atau tingkatkan paket." |
| E-29 | Cadangan terakhir >10 hari | Risiko kehilangan data | Peringatan di diagnostik | "Cadangan terakhir sudah lebih dari 10 hari." |
| E-30 | Data tidak ada (leaderboard, laporan, setoran, video) | Halaman kosong membingungkan | Empty state dengan CTA | "Belum ada data." + tombol aksi |
| E-31 | Tamu membuka halaman terproteksi (`/`, `/game`, `/laporan*`, `/adiwiyata/struktur`) | Akses tidak sah | Redirect ke `/sign-in` (API: 401 JSON) | "Silakan masuk untuk melanjutkan." |
| E-32 | Pengguna non-Admin memanggil aksi admin | Eskalasi hak | 403 | "Anda tidak memiliki akses." |
| E-33 | Admin tidak sengaja menurunkan diri/admin lain lewat massal | Kehilangan akses | Dilewati | "Baris dilewati: akun admin tidak dapat diubah lewat massal." |
| E-34 | Akun email+sandi lupa sandi | Terkunci | Alur `/forgot-password` | "Tautan pemulihan dikirim jika email terdaftar." |
| E-35 | Pencarian dengan `%` atau `_` | Hasil melebar | Karakter di-escape | (tidak ada) |
| E-36 | Sheets tidak tersambung/token tidak terbaca | Rekap tidak sinkron | Setoran tetap ke DB; pengaturan menampilkan status | "Sheets belum tersambung. Data tersimpan di database." |
| E-37 | Panel game kanan menutupi banner misi (±109 px) | Tombol sebagian tertutup | Tombol Tutup tetap dapat diklik; perbaikan menunggu keputusan | (tidak ada) |

---

## 9. Metrik Keberhasilan (Success Metrics / KPI)
Semua target `[ASUMSI SISTEM]` kecuali dinyatakan lain; Pemilik Produk wajib menyetujui sebelum dijadikan acuan. GA4 (`G-5NRM2FJHWQ`) dipakai untuk metrik perilaku.

| Metrik | Target | Cara Ukur |
|---|---|---|
| Kelas yang menyetor pada hari sekolah efektif | >=90% kelas per hari | `adiwiyata_deposits` / hari efektif (FR-06) |
| Tingkat pilah sekolah | Tren naik tiap bulan | Rumus FR-05 |
| Kebiasaan membawa tumbler dan lunch box | Tren naik tiap bulan | Field `kepatuhan` |
| Waktu menyelesaikan satu setoran | Median <=60 detik | Event GA4 mulai-kirim |
| Tingkat error API 5xx | <1% dari permintaan | Log Vercel |
| LCP halaman publik | <=2,5 detik (p75) | GA4 / Vercel Analytics |
| Akun aktif bulanan (login) | Dipantau; target ditetapkan setelah baseline 1 bulan | Neon Auth + GA4 |
| Laporan & Saran ditindaklanjuti (status bukan Baru) dalam 7 hari | >=80% | `laporan_riwayat_status` |
| Penyelesaian misi game | >=50% pemain menamatkan >=1 misi utama | `game_saves` |
| Penolakan simpanan koin (409 koin tidak wajar) | <0,5% dari simpanan | `log_aktivitas` |
| Cadangan mingguan sukses | 100% (tidak ada jeda >10 hari) | `backup_log` |
| Halaman publik terindeks Google | 8 dari 8 URL sitemap | Search Console (setelah sitemap didaftarkan) |
| Pertanyaan Magi dijawab tanpa error | >=95% | Log `/api/magi-tanya` |

---

## Lampiran A — Daftar Keputusan & Konfirmasi Terbuka

**Menunggu Pemilik Produk:**
1. Isi 5 env var B2 di Vercel Production (tanpa redeploy dulu), lalu kode B2 dibangun (FR-19).
2. Buka `/admin/diagnostik` dan ketuk "Perbaiki tabel yang hilang" sekali; setelah itu kirim screenshot ukuran DB dan rotasi CRON_SECRET (P-03).
3. Tandai akun Guru/Staff TU asli di Akses Pengguna.
4. Apps Script: konfirmasi editor terbuka, simpan ulang token Sheets, redeploy Code.gs (P-04).
5. Putuskan RLS: Opsi A (SQL Editor saja) vs Opsi B (env owner terpisah) (B-02).
6. Hero publik `.adi-hero`: kembalikan atau alihkan gaya ke judul slider.
7. Banner misi vs panel kanan game: apakah banner menyusut saat panel terbuka.
8. Tiga file bible cerita lama yang masih menyebut 4 tong: disamakan ke 5 bak atau tidak.
9. Tema persisten (ditawarkan 3 Des) dan sinkronisasi foto profil lintas perangkat (menunggu B2).
10. Cadangan lama (28 Nov, 30 Nov, 2 Des, 5 Des): diunggah ke Drive baru atau tidak.
11. Gear yang dibeli sebelum perubahan buff 10 menit: beli ulang sekali tanpa tenggang, atau diberi tenggang.
12. Kirim tautan Google Form Laporan Kinerja Kader (formId + 7 entry ID) dan daftar tugas Edu-Lingkungan.
13. Daftarkan sitemap di Google Search Console; uji login Google di domain baru.
14. Hapus proyek v0 di v0.app (hanya dapat dilakukan Pemilik Produk).
15. Token GitHub dengan scope `workflow` atau unggah manual `.github/workflows/Agenai.yml`.

**Menunggu uji visual/end-to-end setelah login:** drawer/hero portal, halaman admin, leaderboard (tab Kampanye), laporan, Magi dan Tanya Magi di HP, panel kiri dan mode full-layar game, warna kartu bento, tombol kembali pil hijau, chip profil, pratinjau PDF libur massal, simpan kelas/absen, pasang PWA di HP, 11x salah sandi lalu 429, penolakan koin + baris log.

**Perlu klarifikasi spesifikasi (dari audit):**
16. Batas koin harian (komponen berjumlah 520 vs batas 500) dan asal angka 8.790 / 23.790.
17. Cakupan Dashboard Monitoring yang sudah live; rumus tingkat pilah; definisi "kelas terbaik" dan "belum memenuhi syarat".
18. Panjang periode leaderboard.
19. Skema dan kunci unik `adiwiyata_deposits`; sumber kebenaran DB vs Sheets.
20. Kategori dan status Laporan & Saran; visibilitas laporan orang lain; kebijakan petugas menutup laporan (B-11).
21. Hak kirim Laporan Kinerja Kader dan hak Petugas pada Kelola Laporan.
22. Rute item drawer yang belum terpetakan (lihat 5.1); fungsi tabel `badges`, `user_badges`, `kebun_siram`, `notifikasi`.
23. Proteksi `/laporan*` dan `/adiwiyata/struktur` (middleware vs halaman).
24. Pembatasan pendaftaran (domain/verifikasi email), penetapan Admin pertama, cara menurunkan Admin.
25. Kebijakan privasi, persetujuan anak, retensi, penghapusan akun; kepemilikan dan enkripsi akun Drive cadangan; akses foto laporan lama (B-09).
26. Kompatibilitas manifest portrait dengan game landscape dan klaim main offline.
27. Isi pasti B-05 dan deskripsi B-14, B-18.
28. Status arsip bulanan November 2026 di Drive.
29. Apakah Admin dapat kedaluwarsa otomatis (masa berlaku Admin).
