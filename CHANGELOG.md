# Changelog Adiwiyata55

Catatan perubahan situs Adiwiyata SMAN 55 Jakarta. Tanggal memakai
Waktu Indonesia Barat. Rincian keputusan ada di `prd.md` dan
`DESIGN.md`; berkas ini hanya ringkasan perubahan yang ter-deploy.

## 18 Desember 2026

- Halaman Kebijakan Privasi di `/privasi` terbit dengan keputusan
  pemilik: data lulusan 12 bulan lalu dianonimkan, penghapusan akun
  mandiri dan admin dengan tenggang 30 hari, foto laporan dihapus
  12 bulan sesudah selesai dan foto yatim 30 hari, data game ikut
  akun. Tautan privasi ditambah di footer dan halaman masuk.

- Perbaikan temuan audit kekurangan web: beranda publik untuk tamu di
  akar situs (portal tetap untuk yang sudah login), pemisahan kunci
  unduhan cadangan/arsip (`BACKUP_SECRET`, kunci lama diterima selama
  peralihan), Dependabot mingguan, sisa kecil audit menu (fokus
  drawer dan lightbox, tombol coba lagi laporan, satuan dan tombol
  kosong leaderboard, kepala panel profil sticky, tombol kembali
  gate game dan panel dokumen admin, peringatan reset tanpa token),
  penghapusan kode mati endpoint game lama dan hook `useGameSession`,
  joystick menghormati safe-area dan kamera game tidak lengket.

## 17 Desember 2026

- Suara dialog game bersih tanpa arahan prompt: 542 dari 542 berkas.
- Tampilan web dirombak lebih hidup dalam identitas kolam teratai
  hijau-krem, dua putaran, lalu audit semua menu dan perbaikannya.
- Game: panel status HP jadi chip ringkas, dialog lebih cepat,
  simpanan berjalan diam di latar belakang, bar Lapar/Haus tampil,
  joystick melayang dan ketuk-tujuan mencari jalan.

## 16 Desember 2026

- Cadangan Tanya Magi 100milionseek terpasang di kode (aktif sesudah
  env `HMS_API_KEY` ditambahkan pemilik di Vercel).
- `DESIGN.md` gaya sendiri untuk situs.

## 14 Desember 2026

- Game "Apa itu Adiwiyata" rombak Pekan Penilaian Bab 1-6, delapan
  misi tambahan, Hari Penilaian, enam ending.
- Genre tambahan: visual novel NPC, RPG level, Teka-Teki Bak.

## Sebelumnya

- Situs live di domain resmi dengan Neon, Neon Auth, Vercel, dan
  penyimpanan berkas Backblaze B2. Label tampilan "patuh" diganti
  "kebiasaan membawa tumbler dan lunch box" tanpa mengubah nilai
  data tersimpan yang menjadi kontrak Apps Script.
