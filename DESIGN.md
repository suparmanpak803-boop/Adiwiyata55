---
version: 1
name: Adiwiyata55-design
description: Situs Adiwiyata SMAN 55 Jakarta. Kolam teratai yang hangat dan hidup, bukan korporat bersih. Krem kertas, hijau hutan pekat, lumut, rosy brown, dan midnight green. Ramai, playful, banyak animasi dan interaktif, tetapi tetap terbaca di HP siswa dan laptop sekolah.

colors:
  canvas: "#F7F4D5"
  ink: "#0A3323"
  ink-soft: "#335141"
  moss: "#839958"
  rosy-brown: "#D3968C"
  rosy-text: "#8A4A44"
  midnight-green: "#105666"
  sage: "#DCE3C9"
  card: "#FFFFFF"
  line: "#D8D5B0"
  danger: "#A13B3B"
  bak-organik: "#4d8a4f"
  bak-anorganik: "#3b7ea1"
  bak-kertas: "#c98a2e"
  bak-residu: "#7a7a7a"
  bak-b3: "#a13b3b"

typography:
  display: "Georgia, 'Times New Roman', serif"
  sans: "system-ui, sans-serif"
  condensed: "'Oswald', 'Arial Narrow', sans-serif"
  aksen: "Fredoka untuk sentuhan playful seperlunya"
  skala: "12 / 13 / 15 / 17 / 20px, dialog game 16-18px"

radius: "20px kartu berbingkai hijau 2px bayangan offset sage, pil bertekanan fisik untuk tombol, chip pil 44px"
---

# DESIGN.md Adiwiyata55

Dokumen ini sumber kebenaran gaya situs dan game Adiwiyata SMAN 55 Jakarta. Agen atau manusia yang mengubah tampilan membaca berkas ini dulu. Keputusan di sini berasal dari pilihan pemilik situs, bukan selera sesaat; mengubahnya butuh persetujuan pemilik.

## Rasa

Hangat, hidup, dan membumi seperti kolam teratai di halaman sekolah. Ramai dan playful itu disengaja: animasi reveal, CountUp, slider full-bleed, maskot Magi melayang dengan mood dan gestur, elemen interaktif di mana-mana. Yang dilarang adalah gaya korporat bersih yang steril, dan gaya editorial hangat yang pernah ditolak pemilik sebagai jelek. Jangan ajukan lagi keduanya.

Alur cerita situs tetap "Masalah, Aksi, Bukti" dan kalimat "Bumi ini kita pinjam dari generasi mendatang" dipertahankan.

## Warna

Palet kolam teratai di frontmatter adalah satu-satunya palet situs. Token Solarpunk hanya untuk game. Halaman masuk punya gaya sendiri. Mode gelap membalik canvas menjadi hijau hutan `#0A3323` dan teks menjadi krem `#F7F4D5`, kartu `#335141`, aksen midnight green.

Lima bak sampah memakai warna aslinya di mana pun muncul, termasuk game dan Ensiklopedia: Organik hijau, Anorganik biru termasuk plastik, Kertas cokelat keemasan, Residu abu, B3 merah. Klasifikasi tidak boleh bertentangan antarhalaman.

Logo transparan bercakram krem supaya terbaca di mode terang dan gelap.

## Tipografi dan ikon

Display serif Georgia untuk judul besar yang terasa editorial sekolah, sans sistem untuk isi, Oswald untuk label padat, Fredoka hanya sentuhan playful. Teks UI tanpa emoji, selalu. Penanda visual memakai ikon SVG atau tanpa penanda. Ini aturan keras pemilik sejak 27 November 2026. Sejak koreksi pemilik 17 Desember 2026 ("Angka dan huruf ga jelas"): isi minimal 16px, label penting minimal 14px, angka statistik besar tebal tabular Plus Jakarta Sans, judul tebal dengan jarak huruf normal, teks di atas bidang warna memakai pasangan kontras AA.

## Gerak dan interaksi

Animasi adalah bagian dari identitas: reveal saat gulir, angka yang menghitung naik, hover yang terasa, transisi halaman yang halus. Sejak 17 Desember 2026 hero beranda adalah kolam teratai (daun dan bunga SVG melayang lembut, riak di titik ketuk, sorotan rosy pada kata kunci judul), statistik CountUp berbingkai tegas, penjelajah lima bak interaktif warna asli di beranda, kartu program sage dan rosy, footer hijau hutan membulat dengan kalimat pinjam bumi. Putaran kedua hari yang sama menaikkan keberaniannya: kolam hero bergelembung dan beriak lebih jelas, warna palet menjadi bidang sungguhan (statistik midnight green, lumut, rosy; kartu edukasi lumut, rosy, midnight green), pita lima bak berjalan, kutipan pinjam bumi besar di bidang hijau hutan, dan kartu hidup Main Game serta Tanya Magi. Animasi hanya transform dan opacity supaya ringan di HP kelas A22, dan mati pada prefers-reduced-motion. Hormati prefers-reduced-motion dengan versi statis. Animasi tidak boleh menghalangi isi: konten tetap terbaca dan bisa diketuk di HP 360px dan laptop lama. Target ketuk minimal 44px.

## Game Adiwiyata Simulator

Game lebih playful dibanding situs. Lapangan dan peta sekolah hijau-krem seperti sekolah sungguhan, sedangkan lapisan UI game (HUD, pil, banner, panel, label titik, dialog) dominan biru-navy (#0a1a3f sampai #12275e) dengan aksen kuning. Tipografi game: Fredoka untuk judul dan label, Nunito untuk isi dan tombol; Plus Jakarta Sans hanya sisa situs di luar game. peta pixel top-down dipertahankan dengan inspirasi gaya umum slice-of-life Indonesia hangat sedekat mungkin dengan aset sendiri (tanah dan bangunan beridentitas per area: warung kantin berkanopi, meja makan, bedeng kebun, kolam teratai, rumah maggot, pagar gerbang, gang berjemuran; cahaya belang sore, genangan pantulan langit, daun gugur, lapisan latar depan tajuk daun dan grade emas menyatu; bukan menyalin aset/karakter/animasi game lain dan tidak diklaim mirip persis), dan tokoh utama, SEMUA NPC, serta Magi adalah sprite pixel serius (animasi jalan empat arah, tas ransel terlihat dipakai); chibi dibatalkan pengguna 20 Des 2026 dan hanya pilihan kunjungan lewat ?karakter=chibi-pixel atau ?karakter=chibi, sampul krem, tiap misi dibuka sampul plus satu baris tugas. Tiap bab mulai dari titik berlabel di peta sekolah. HUD pojok transparan dengan halo keterbacaan, satu tombol Menu di HP. Kata "kader" tidak muncul di teks game. Tiga arkade, Tangkap Sampah, Kuis, dan Trashketball, tampilan pixel selaras tetapi aturan dan skor tidak disentuh. Ruang Ganti memakai sprite pixel yang sama dengan peta, dialog, dan sampul; item 7 slot berlapis terbaca dan ikut hidup. Label nama satu per tokoh, hanya dekat di HP, dijepit dan anti-tabrak; kartu kejadian/dialog selalu di atas HUD.

### Referensi resmi: A Space for the Unbound (prinsip saja)

Sejak 20 Desember 2026, kajian video walkthrough A Space for the Unbound (Adventure Vault, 9:41:58; dikaji lewat sampling timestamp dan sumber publik, bukan menonton realtime) menjadi referensi resmi desain Adiwiyata Simulator. Yang diambil hanya prinsip umum slice-of-life-nya, diterjemahkan ke sekolah dengan aset, tokoh, dan cerita sendiri: Daftar Kecilku sebagai penuntun lembut tanpa tenggat dan hukuman, koleksi peduli kucing sekolah dan tutup botol bank sampah (kosmetik, tanpa hadiah koin), NPC yang tampak mengganggu ternyata punya sebab, hub sekolah yang sama berubah tiap bab selesai, benda kecil berpindah tangan (kaleng biskuit teratai), gagal lunak bisa coba lagi, dialog slice-of-life hangat dengan close-up profil pembicara, dan motif bunga/sulur versi kolam teratai sekolah. Dilarang menyalin aset, sprite, musik, tokoh, buku merah, spacedive, atau cerita Mojiken/Toge Productions; tema beratnya tidak dibawa ke game siswa, yang diambil empatinya. Rincian data dan batasnya di `lib/apa-itu-adiwiyata/referensi-unbound.ts`, laporan kajian di `~/workspace/skill-study/LAPORAN-video-asftu-10jam-detail.md`.

## Aturan yang tidak boleh dilanggar

- Tanpa emoji di teks UI.
- Semua data ikut akun, bukan perangkat, termasuk tema dan progres game.
- Label tampilan boleh berubah, nilai data tersimpan tidak diubah tanpa migrasi.
- Nama pengurus dan struktur hanya tampil sesudah login.
- Cek tampilan di HP dan laptop sebelum menyatakan selesai.
