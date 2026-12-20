// Data konten "Adiwiyata Simulator: Sekolahku Hijau" (PDF Prompt Game
// Pixel Adiwiyata Simulator v1.0). Semua teks Bahasa Indonesia, tanpa
// emoji. Nama sekolah hanya dari sini (CONFIG setara Bagian 3 PDF).
export const NAMA_SEKOLAH = 'SMAN 55 Jakarta'
export const TOTAL_HARI = 33

export type PetaId = 'rumah' | 'halaman' | 'kelas' | 'kantin' | 'kebun' | 'bank' | 'sekretariat'
export const PETA: Record<PetaId, { nama: string; w: number; h: number; indoor: boolean }> = {
  rumah: { nama: 'Rumah', w: 20, h: 14, indoor: true },
  halaman: { nama: 'Halaman Sekolah', w: 30, h: 20, indoor: false },
  kelas: { nama: 'Gedung Kelas', w: 30, h: 18, indoor: true },
  kantin: { nama: 'Kantin dan Koperasi', w: 24, h: 15, indoor: true },
  kebun: { nama: 'Kebun Sekolah', w: 28, h: 19, indoor: false },
  bank: { nama: 'Bank Sampah', w: 20, h: 13, indoor: true },
  sekretariat: { nama: 'Sekretariat Tim Adiwiyata', w: 18, h: 12, indoor: true },
}
export const NAMA_HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']
export const hariDalamMinggu = (hari: number) => (hari - 1) % 7
export const babDariHari = (hari: number) => Math.min(5, Math.ceil(hari / 7))
export const JUDUL_BAB = ['Aturan Main Hijau', 'Belajar dari Alam', 'Gerak Bersama', 'Sarana Hijau', 'Hari Penilaian']
export const fmtJam = (menit: number) =>
  `${String(Math.floor(menit / 60) % 24).padStart(2, '0')}:${String(menit % 60).padStart(2, '0')}`
export const fmtRp = (n: number) => `Rp ${Math.round(n).toLocaleString('id-ID')}`

// --- Tong lima bak SMAN 55 (skema tong di sekolah ini) ---
export type BakId = 'organik' | 'anorganik' | 'kertas' | 'residu' | 'b3'
export const BAK: { id: BakId; nama: string; huruf: string; warna: string; isi: string }[] = [
  { id: 'organik', nama: 'Organik', huruf: 'O', warna: '#2f8f46', isi: 'Sisa makanan, daun, kulit buah' },
  { id: 'anorganik', nama: 'Anorganik', huruf: 'A', warna: '#f6c945', isi: 'Plastik, logam, kaca' },
  { id: 'kertas', nama: 'Kertas', huruf: 'K', warna: '#2a62a3', isi: 'Kertas dan kardus kering' },
  { id: 'residu', nama: 'Residu', huruf: 'R', warna: '#7a7a9a', isi: 'Sachet, sedotan, tisu bekas' },
  { id: 'b3', nama: 'B3', huruf: 'B3', warna: '#c63b3b', isi: 'Baterai dan bahan berbahaya' },
]

// --- Item ---
export interface ItemDef { nama: string; bak?: BakId; jualBank?: number; jualKoperasi?: number; kategori: string }
export const ITEM: Record<string, ItemDef> = {
  gembor: { nama: 'Gembor', kategori: 'alat' },
  tumbler: { nama: 'Tumbler', kategori: 'alat', jualKoperasi: 10000 },
  kotak_makan: { nama: 'Kotak Makan', kategori: 'alat', jualKoperasi: 8000 },
  sarung_tangan: { nama: 'Sarung Tangan', kategori: 'alat', jualKoperasi: 3000 },
  bekal: { nama: 'Bekal dari Rumah', kategori: 'makanan' },
  voucher_kantin: { nama: 'Voucher Kantin', kategori: 'kupon' },
  gorengan: { nama: 'Gorengan', kategori: 'makanan' },
  buah_potong: { nama: 'Buah Potong', kategori: 'makanan' },
  bibit_kangkung: { nama: 'Bibit Kangkung', kategori: 'bibit', jualKoperasi: 1000 },
  bibit_bayam: { nama: 'Bibit Bayam', kategori: 'bibit', jualKoperasi: 1000 },
  bibit_sawi: { nama: 'Bibit Sawi', kategori: 'bibit', jualKoperasi: 1000 },
  bibit_selada: { nama: 'Bibit Selada', kategori: 'bibit', jualKoperasi: 1000 },
  bibit_tomat: { nama: 'Bibit Tomat', kategori: 'bibit', jualKoperasi: 1000 },
  bibit_cabai: { nama: 'Bibit Cabai', kategori: 'bibit', jualKoperasi: 1000 },
  bibit_unggul: { nama: 'Bibit Unggul', kategori: 'bibit' },
  kompos: { nama: 'Kompos', kategori: 'bahan', jualKoperasi: 2000 },
  media_tanam: { nama: 'Media Tanam', kategori: 'bahan', jualKoperasi: 1000 },
  kain_flanel_sumbu: { nama: 'Kain Flanel Sumbu', kategori: 'bahan', jualKoperasi: 500 },
  nutrisi_ab: { nama: 'Nutrisi AB', kategori: 'bahan', jualKoperasi: 2000 },
  bandul_timbangan: { nama: 'Bandul Timbangan', kategori: 'bahan' },
  kangkung: { nama: 'Kangkung Panen', kategori: 'panen' },
  bayam: { nama: 'Bayam Panen', kategori: 'panen' },
  sawi: { nama: 'Sawi Panen', kategori: 'panen' },
  selada: { nama: 'Selada Panen', kategori: 'panen' },
  tomat: { nama: 'Tomat Panen', kategori: 'panen' },
  cabai: { nama: 'Cabai Panen', kategori: 'panen' },
  kulit_pisang: { nama: 'Kulit Pisang', kategori: 'organik', bak: 'organik' },
  sisa_sayur: { nama: 'Sisa Sayur', kategori: 'organik', bak: 'organik' },
  daun_kering: { nama: 'Daun Kering', kategori: 'organik', bak: 'organik' },
  ampas_teh: { nama: 'Ampas Teh', kategori: 'organik', bak: 'organik' },
  botol_plastik: { nama: 'Botol Plastik Bekas', kategori: 'anorganik', bak: 'anorganik', jualBank: 300 },
  gelas_plastik: { nama: 'Gelas Plastik Bekas', kategori: 'anorganik', bak: 'anorganik', jualBank: 100 },
  kaleng_minuman: { nama: 'Kaleng Minuman', kategori: 'anorganik', bak: 'anorganik', jualBank: 600 },
  botol_kaca: { nama: 'Botol Kaca', kategori: 'anorganik', bak: 'anorganik', jualBank: 400 },
  kardus: { nama: 'Kardus', kategori: 'kertas', bak: 'kertas', jualBank: 500 },
  kertas_bekas: { nama: 'Kertas Bekas', kategori: 'kertas', bak: 'kertas', jualBank: 200 },
  bungkus_kertas: { nama: 'Bungkus Kertas', kategori: 'kertas', bak: 'kertas', jualBank: 100 },
  baterai_bekas: { nama: 'Baterai Bekas', kategori: 'b3', bak: 'b3' },
  lampu_neon_bekas: { nama: 'Lampu Neon Bekas', kategori: 'b3', bak: 'b3' },
  sachet_plastik: { nama: 'Sachet Plastik', kategori: 'residu', bak: 'residu' },
  sedotan_plastik: { nama: 'Sedotan Plastik', kategori: 'residu', bak: 'residu' },
  tisu_bekas: { nama: 'Tisu Bekas', kategori: 'residu', bak: 'residu' },
  modul_hidroponik: { nama: 'Modul Hidroponik Botol', kategori: 'kerajinan' },
  pot_kreatif: { nama: 'Pot Kreatif', kategori: 'kerajinan', jualKoperasi: 1500 },
  kerajinan_kertas: { nama: 'Kerajinan Kertas', kategori: 'kerajinan', jualKoperasi: 8000 },
  poster_kampanye: { nama: 'Poster Kampanye', kategori: 'kerajinan' },
}
export const namaItem = (id: string) => ITEM[id]?.nama ?? id
export const ORGANIK = ['kulit_pisang', 'sisa_sayur', 'daun_kering', 'ampas_teh']
export const LITTER_JENIS = [
  'kulit_pisang', 'daun_kering', 'botol_plastik', 'gelas_plastik', 'kaleng_minuman',
  'kardus', 'kertas_bekas', 'bungkus_kertas', 'sachet_plastik', 'sedotan_plastik',
  'tisu_bekas', 'baterai_bekas', 'sisa_sayur', 'botol_kaca',
]

// Item mini-game Pilah (40+ jenis, tong tidak ambigu)
export const SORT_ITEMS: { nama: string; bak: BakId }[] = [
  ...Object.entries(ITEM).filter(([, d]) => d.bak).map(([, d]) => ({ nama: d.nama, bak: d.bak as BakId })),
  { nama: 'Koran Bekas', bak: 'kertas' }, { nama: 'Majalah Bekas', bak: 'kertas' },
  { nama: 'Kaleng Pylox', bak: 'b3' }, { nama: 'Obat Kedaluwarsa', bak: 'b3' },
  { nama: 'Sisa Nasi', bak: 'organik' }, { nama: 'Cangkang Telur', bak: 'organik' },
  { nama: 'Tulang Ayam', bak: 'organik' }, { nama: 'Kulit Jeruk', bak: 'organik' },
  { nama: 'Plastik Kemasan Minyak', bak: 'anorganik' }, { nama: 'Tutup Botol Logam', bak: 'anorganik' },
  { nama: 'Toples Kaca', bak: 'anorganik' }, { nama: 'Kantong Plastik Bersih', bak: 'anorganik' },
  { nama: 'Kertas HVS Bekas', bak: 'kertas' }, { nama: 'Amplop Bekas', bak: 'kertas' },
  { nama: 'Puntung Rokok', bak: 'residu' }, { nama: 'Popok Sekali Pakai', bak: 'residu' },
  { nama: 'Masker Sekali Pakai', bak: 'residu' }, { nama: 'Cat Semprot Bekas', bak: 'b3' },
  { nama: 'Aki Bekas', bak: 'b3' }, { nama: 'Sisa Buah', bak: 'organik' },
  { nama: 'Kulit Telur', bak: 'organik' }, { nama: 'Botol Sirup Kaca', bak: 'anorganik' },
  { nama: 'Kertas Buram', bak: 'kertas' }, { nama: 'Plester Bekas', bak: 'residu' },
  { nama: 'Pestisida Bekas', bak: 'b3' }, { nama: 'Sisa Teh', bak: 'organik' },
]

// --- Kantin dan koperasi ---
export const MENU_KANTIN = [
  { id: 'nasi_uduk', nama: 'Nasi Uduk', harga: 10000, energi: 30, mood: 4, sampah: null as string | null },
  { id: 'mie_ayam', nama: 'Mie Ayam', harga: 12000, energi: 35, mood: 6, sampah: null },
  { id: 'gado_gado', nama: 'Gado-gado', harga: 11000, energi: 30, mood: 5, sampah: null },
  { id: 'gorengan', nama: 'Gorengan (dibungkus)', harga: 2000, energi: 8, mood: 2, sampah: 'bungkus_kertas' },
  { id: 'buah_potong', nama: 'Buah Potong', harga: 5000, energi: 10, mood: 6, sampah: null },
  { id: 'es_teh', nama: 'Es Teh Gelas Plastik', harga: 3000, energi: 0, mood: 3, sampah: 'gelas_plastik' },
  { id: 'es_teh_tumbler', nama: 'Es Teh di Tumbler', harga: 2500, energi: 0, mood: 3, sampah: null },
  { id: 'air_botol', nama: 'Air Mineral Botol', harga: 4000, energi: 0, mood: 1, sampah: 'botol_plastik' },
  { id: 'isi_ulang', nama: 'Isi Ulang Tumbler', harga: 1000, energi: 0, mood: 1, sampah: null },
]
export const KOPERASI_BELI: { id: string; harga: number }[] = [
  { id: 'bibit_kangkung', harga: 2000 }, { id: 'bibit_bayam', harga: 2000 },
  { id: 'bibit_sawi', harga: 2500 }, { id: 'bibit_selada', harga: 3000 },
  { id: 'bibit_tomat', harga: 4000 }, { id: 'bibit_cabai', harga: 4000 },
  { id: 'kompos', harga: 3000 }, { id: 'media_tanam', harga: 3000 },
  { id: 'kain_flanel_sumbu', harga: 2000 }, { id: 'nutrisi_ab', harga: 6000 },
  { id: 'bandul_timbangan', harga: 10000 }, { id: 'tumbler', harga: 25000 },
  { id: 'kotak_makan', harga: 20000 }, { id: 'sarung_tangan', harga: 8000 },
]
export const TANAMAN: Record<string, { nama: string; hari: number; hasil: number; jualKantin: number; boleh: string[] }> = {
  kangkung: { nama: 'Kangkung', hari: 3, hasil: 3, jualKantin: 3000, boleh: ['tanah', 'kaca'] },
  bayam: { nama: 'Bayam', hari: 4, hasil: 3, jualKantin: 3000, boleh: ['tanah', 'kaca'] },
  sawi: { nama: 'Sawi', hari: 5, hasil: 3, jualKantin: 3500, boleh: ['tanah', 'hidro', 'kaca'] },
  selada: { nama: 'Selada', hari: 4, hasil: 4, jualKantin: 4000, boleh: ['hidro', 'kaca'] },
  tomat: { nama: 'Tomat', hari: 8, hasil: 5, jualKantin: 4500, boleh: ['tanah', 'kaca'] },
  cabai: { nama: 'Cabai', hari: 9, hasil: 5, jualKantin: 6000, boleh: ['tanah', 'kaca'] },
}
export const RESEP = [
  { id: 'modul_hidroponik', nama: 'Modul Hidroponik Botol', bahan: { botol_plastik: 4, kain_flanel_sumbu: 1, media_tanam: 1 }, menit: 30, hasil: 'modul_hidroponik' },
  { id: 'pot_kreatif', nama: 'Pot Kreatif', bahan: { botol_plastik: 2, media_tanam: 1 }, menit: 20, hasil: 'pot_kreatif' },
  { id: 'kerajinan_kertas', nama: 'Kerajinan Kertas', bahan: { kardus: 1, kertas_bekas: 3 }, menit: 30, hasil: 'kerajinan_kertas' },
  { id: 'poster_kampanye', nama: 'Poster Kampanye', bahan: { kertas_bekas: 2 }, menit: 20, hasil: 'poster_kampanye' },
  { id: 'mahkota_daun', nama: 'Mahkota Daun', bahan: { daun_kering: 6, kertas_bekas: 1 }, menit: 20, hasil: 'acc:mahkota_daun' },
  { id: 'kalung_daur_ulang', nama: 'Kalung Daur Ulang', bahan: { botol_plastik: 1, kertas_bekas: 1 }, menit: 20, hasil: 'acc:kalung_daur_ulang' },
  { id: 'burung_kertas', nama: 'Burung Kertas', bahan: { kertas_bekas: 2 }, menit: 15, hasil: 'acc:burung_kertas' },
  { id: 'sayap_kertas', nama: 'Sayap Kertas Daur Ulang', bahan: { kardus: 2, kertas_bekas: 4 }, menit: 30, hasil: 'acc:sayap_kertas' },
]

// --- Aksesori 24, tujuh slot ---
export type SlotAcc = 'kepala' | 'wajah' | 'leher' | 'bahu' | 'depan' | 'belakang' | 'pinggang'
export const AKSESORI: { id: string; slot: SlotAcc; nama: string; cara: string; hargaRp?: number; hargaPh?: number; daurUlang?: boolean }[] = [
  { id: 'topi_sekolah', slot: 'kepala', nama: 'Topi Sekolah', cara: 'Awal permainan' },
  { id: 'topi_rimba', slot: 'kepala', nama: 'Topi Rimba', cara: 'Beli di koperasi', hargaRp: 25000 },
  { id: 'mahkota_daun', slot: 'kepala', nama: 'Mahkota Daun', cara: 'Kerajinan di sekretariat', daurUlang: true },
  { id: 'telinga_kucing', slot: 'kepala', nama: 'Bando Telinga Kucing', cara: 'Beli di koperasi', hargaRp: 15000 },
  { id: 'helm_sepeda', slot: 'kepala', nama: 'Helm Sepeda', cara: 'Hadiah Ibu setelah 10 kali naik sepeda' },
  { id: 'kacamata_bulat', slot: 'wajah', nama: 'Kacamata Bulat', cara: 'Beli di koperasi', hargaRp: 20000 },
  { id: 'masker_kain', slot: 'wajah', nama: 'Masker Kain', cara: 'Beli di koperasi', hargaRp: 5000 },
  { id: 'hidung_badut', slot: 'wajah', nama: 'Hidung Badut', cara: 'Hadiah Bazar Hijau' },
  { id: 'plester_pipi', slot: 'wajah', nama: 'Plester Pipi Lucu', cara: 'Hadiah Ayu hati 3' },
  { id: 'dasi_sekolah', slot: 'leher', nama: 'Dasi Sekolah', cara: 'Awal permainan' },
  { id: 'syal_hijau', slot: 'leher', nama: 'Syal Hijau', cara: 'Tukar Poin Hijau di koperasi', hargaPh: 40 },
  { id: 'kalung_daur_ulang', slot: 'leher', nama: 'Kalung Daur Ulang', cara: 'Kerajinan di sekretariat', daurUlang: true },
  { id: 'boneka_kecil', slot: 'bahu', nama: 'Boneka Kecil', cara: 'Beli di koperasi', hargaRp: 18000 },
  { id: 'burung_kertas', slot: 'bahu', nama: 'Burung Kertas', cara: 'Kerajinan di sekretariat', daurUlang: true },
  { id: 'tas_bahu_kain', slot: 'bahu', nama: 'Tas Bahu Kain', cara: 'Tukar Poin Hijau di koperasi', hargaPh: 60 },
  { id: 'lencana_duta_hijau', slot: 'depan', nama: 'Lencana Duta Hijau', cara: 'Hadiah milestone Visi Misi' },
  { id: 'selempang_tim', slot: 'depan', nama: 'Selempang Tim Adiwiyata', cara: 'Hadiah milestone Bank Sampah' },
  { id: 'tas_kecil_dada', slot: 'depan', nama: 'Tas Kecil Dada', cara: 'Beli di koperasi', hargaRp: 15000 },
  { id: 'ransel_hijau', slot: 'belakang', nama: 'Ransel Hijau', cara: 'Awal permainan' },
  { id: 'sayap_kertas', slot: 'belakang', nama: 'Sayap Kertas Daur Ulang', cara: 'Kerajinan di sekretariat', daurUlang: true },
  { id: 'jubah_perca', slot: 'belakang', nama: 'Jubah Perca', cara: 'Menang lomba kostum Bazar' },
  { id: 'ekor_kucing', slot: 'belakang', nama: 'Ekor Kucing', cara: 'Beli di koperasi', hargaRp: 10000 },
  { id: 'ikat_pinggang', slot: 'pinggang', nama: 'Ikat Pinggang', cara: 'Awal permainan' },
  { id: 'tas_pinggang', slot: 'pinggang', nama: 'Tas Pinggang', cara: 'Beli di koperasi', hargaRp: 20000 },
  { id: 'sarung_tumbler', slot: 'pinggang', nama: 'Sarung Tumbler', cara: 'Beli di koperasi', hargaRp: 12000 },
]
export const namaAcc = (id: string) => AKSESORI.find((a) => a.id === id)?.nama ?? id

// --- NPC 16 ---
export interface NpcDef {
  id: string; nama: string; peran: string; peta: PetaId; x: number; y: number
  warna: string; hijab?: string; suka: string[]; tidakSuka: string[]; sahabat?: boolean
  sapa: string[]; cuaca: string
}
const npc = (o: NpcDef) => o
export const NPC: NpcDef[] = [
  npc({ id: 'ibu', nama: 'Ibu', peran: 'Ibu di rumah', peta: 'rumah', x: 14, y: 5, warna: '#e56b9a', hijab: '#f4f1ea', suka: ['buah_potong', 'kompos', 'selada'], tidakSuka: ['sachet_plastik', 'gelas_plastik'], sapa: ['Sarapan dulu ya, biar kuat belajarnya.', 'Tumbler sudah diisi belum? Cek tasmu.', 'Sampah dapur kita pilah bareng nanti sore.', 'Ibu bangga kamu ikut Tim Adiwiyata.', 'Bekal hari ini Ibu buat yang segar.', 'Jangan lupa pamit sebelum berangkat.', 'Tanaman di teras disiram ya, Nak.', 'Uang saku dipakai yang bijak ya.'], cuaca: 'Kalau hujan, bawa payung dari teras ya.' }),
  npc({ id: 'naya', nama: 'Naya', peran: 'Adik kelas 5 SD', peta: 'rumah', x: 5, y: 9, warna: '#f6c945', suka: ['gorengan', 'buah_potong', 'kerajinan_kertas'], tidakSuka: ['baterai_bekas', 'tisu_bekas'], sapa: ['Kak, hari ini tanam apa di kebun sekolah?', 'Aku juga mau bawa tumbler kayak Kakak.', 'Kucing di sekolah masih suka tidur di bangku?', 'Ajari aku memilah sampah dong.', 'Magi itu lucu banget, daunnya hijau.', 'Kalau sekolah Kakak menang, kita rayakan ya.', 'Aku gambar pohon di buku tulisku.', 'Besok aku bantu siram tanaman teras.'], cuaca: 'Hujan bikin genangan, seru buat lompat tapi jangan kotor ya.' }),
  npc({ id: 'raka', nama: 'Raka', peran: 'Teman sekelas, sporty dan jahil', peta: 'halaman', x: 8, y: 8, warna: '#f0803c', sahabat: true, suka: ['gorengan', 'buah_potong', 'kaleng_minuman'], tidakSuka: ['kertas_bekas', 'tisu_bekas'], sapa: ['Eh, anak baru. Aku bukan jahil, cuma kadang lupa buang sampah.', 'Lari pagi keliling lapangan itu enak banget.', 'Gorengan kantin masih yang terbaik.', 'Kalau ada sampah di lapangan, pungut bareng yuk.', 'Sepedamu keren, kapan gowes bareng?', 'Aku lagi latihan buat lomba lari antar kelas.', 'Tong kuning itu buat plastik kan? Aku mulai hafal.', 'Tim kita pasti bisa, santai aja tapi serius.'], cuaca: 'Cuaca begini enaknya tetap gerak, jangan mager.' }),
  npc({ id: 'nadia', nama: 'Nadia', peran: 'Ketua kelas dan OSIS', peta: 'kelas', x: 7, y: 6, warna: '#2a62a3', hijab: '#f4f1ea', sahabat: true, suka: ['kerajinan_kertas', 'poster_kampanye', 'buah_potong'], tidakSuka: ['sachet_plastik', 'sedotan_plastik'], sapa: ['Daftar tugas hari ini sudah kususun rapi.', 'Kebijakan tumbler itu langkah kecil yang besar.', 'Jadwal piket hijau jangan sampai bentrok ya.', 'Kamu sudah cek papan pengumuman?', 'Rapat tim jangan telat, catatannya penting.', 'Kelas kita harus jadi contoh kelas bersih.', 'Aku suka data yang jelas, bukan kira-kira.', 'Terima kasih sudah bantu bagi tugas kemarin.'], cuaca: 'Cuaca apa pun, jadwal tetap jalan. Kita atur saja.' }),
  npc({ id: 'sari', nama: 'Sari', peran: 'Teman sekelas, pencinta tanaman', peta: 'kebun', x: 8, y: 7, warna: '#2f8f46', hijab: '#a4e06a', sahabat: true, suka: ['bibit_selada', 'kompos', 'buah_potong'], tidakSuka: ['gelas_plastik', 'sachet_plastik'], sapa: ['Kangkung di petak itu tumbuh cepat ya.', 'Tanaman juga senang kalau disapa pagi hari.', 'Kompos yang matang baunya seperti tanah hutan.', 'Aku simpan bibit selada buat petak hidro.', 'Duduk di bangku kebun itu menenangkan.', 'Daun kering jangan dibakar, jadi kompos saja.', 'Tumblerku sekarang selalu kubawa.', 'Kebun rahasia kecilku di pojok itu, jangan bilang siapa-siapa.'], cuaca: 'Hujan itu hadiah buat kebun, asal salurannya lancar.' }),
  npc({ id: 'kevin', nama: 'Kevin', peran: 'Teman sekelas, suka teknologi dan data', peta: 'sekretariat', x: 12, y: 4, warna: '#6a3b8f', sahabat: true, suka: ['kerajinan_kertas', 'kaleng_minuman', 'buah_potong'], tidakSuka: ['baterai_bekas', 'lampu_neon_bekas'], sapa: ['Data tagihan listrik sekolah menarik banget.', 'Lampu menyala di kelas kosong itu pemborosan.', 'Patroli hemat itu seperti berburu titik boros.', 'Sensor lampu bisa kita buat prototipenya.', 'Aku catat semua hasil patroli di tabel.', 'Komputer standby tetap memakai listrik, lho.', 'Denah lama sekolah ini penuh tanda silang.', 'Angka tidak bohong, asal dicatat jujur.'], cuaca: 'Cuaca panas bikin AC kerja keras. Pintu harus ditutup.' }),
  npc({ id: 'ayu', nama: 'Ayu', peran: 'Pengurus mading', peta: 'kelas', x: 20, y: 6, warna: '#e56b9a', sahabat: true, suka: ['poster_kampanye', 'kerajinan_kertas', 'buah_potong'], tidakSuka: ['tisu_bekas', 'sachet_plastik'], sapa: ['Mading hijau minggu ini temanya kebun sekolah.', 'Poster yang bagus itu singkat dan jelas.', 'Konten pertama kita harus jujur, bukan pamer.', 'Wawancara Bu Tini kemarin seru banget.', 'Foto sebelum dan sesudah itu bukti paling kuat.', 'Bazar nanti booth kita harus paling rapi.', 'Kostum daur ulangmu mau tema apa?', 'Cerita kecil bisa menggerakkan banyak orang.'], cuaca: 'Cahaya hari ini bagus buat foto mading.' }),
  npc({ id: 'bimo', nama: 'Bimo', peran: 'Teman sekelas yang skeptis', peta: 'halaman', x: 22, y: 10, warna: '#4a4a6a', sahabat: true, suka: ['gorengan', 'buah_potong', 'kaleng_minuman'], tidakSuka: ['poster_kampanye', 'kertas_bekas'], sapa: ['Ngapain repot-repot? Besok juga kotor lagi.', 'Hmm, lapangan hari ini lebih bersih dari biasanya.', 'Aku cuma lewat, bukan ikut-ikutan ya.', 'Tong lima warna itu... sebenarnya masuk akal.', 'Di rumahku kalau hujan air suka masuk gang.', 'Kalian serius banget soal saluran air.', 'Oke, satu sampah kupungut. Satu saja.', 'Jangan bilang siapa-siapa aku bantu kemarin.'], cuaca: 'Kalau hujan deras, gang rumahku yang paling repot.' }),
  npc({ id: 'bu_ratna', nama: 'Bu Ratna', peran: 'Guru Biologi, pembina Tim Adiwiyata', peta: 'kelas', x: 25, y: 12, warna: '#235c3a', hijab: '#d8f2a0', suka: ['kompos', 'selada', 'buah_potong'], tidakSuka: ['sachet_plastik', 'baterai_bekas'], sapa: ['Ibu perhatikan kamu rajin bawa tumbler.', 'Kerja tim hijau itu seru, kadang capek, hasilnya kelihatan.', 'Pelajaran biologi paling enak sambil lihat kebun.', 'Rapor hijau itu cermin, bukan hukuman.', 'Fakta dulu, baru kesimpulan. Itu sikap ilmiah.', 'Kalian sudah jauh berkembang sejak hari pertama.', 'Jangan takut bertanya, itu awal belajar.', 'Adiwiyata itu kebiasaan, bukan lomba semata.'], cuaca: 'Cuaca berubah, tanaman menyesuaikan. Kita juga.' }),
  npc({ id: 'pak_kepsek', nama: 'Pak Kepsek', peran: 'Kepala sekolah', peta: 'kelas', x: 4, y: 13, warna: '#16324f', suka: ['kerajinan_kertas', 'buah_potong', 'poster_kampanye'], tidakSuka: ['gelas_plastik', 'sachet_plastik'], sapa: ['Anggaran terbatas, jadi prioritas harus jelas.', 'Kebijakan yang baik itu yang bisa dijalankan.', 'Saya dukung tim ini, buktikan dengan data.', 'Sekolah bersih itu wajah kita bersama.', 'Proposal kalian saya baca dengan teliti.', 'Dukungan guru dan siswa itu kunci.', 'Jangan boros, tapi jangan takut berinovasi.', 'Hari penilaian bukan akhir, ini awal kebiasaan.'], cuaca: 'Hujan atau cerah, sekolah tetap harus siap.' }),
  npc({ id: 'pak_sarpras', nama: 'Pak Sarpras', peran: 'Staf sarana dan prasarana', peta: 'halaman', x: 15, y: 14, warna: '#8a5a36', suka: ['gorengan', 'buah_potong', 'kompos'], tidakSuka: ['baterai_bekas', 'lampu_neon_bekas'], sapa: ['Rumah kaca itu dulu ramai, Nak.', 'Kuncinya dibagi dua biar tidak hilang. Eh, dua-duanya hilang.', 'Kran bocor kecil saja, airnya banyak kalau dibiarkan.', 'Bapak bangga lihat halaman makin rapi.', 'Saluran air itu urat nadi sekolah.', 'Bangku taman itu saksi banyak cerita.', 'Kalau ada yang rusak, lapor Bapak ya.', 'Pohon besar di halaman itu ditanam alumni dulu.'], cuaca: 'Kalau hujan, Bapak cek saluran paling dulu.' }),
  npc({ id: 'bu_tini', nama: 'Bu Tini', peran: 'Pengelola kantin', peta: 'kantin', x: 6, y: 4, warna: '#c63b3b', hijab: '#ffe9a8', suka: ['selada', 'tomat', 'cabai'], tidakSuka: ['gelas_plastik', 'sachet_plastik'], sapa: ['Gelas plastik itu murah. Kalau ganti pakai ulang, siapa yang nyuci?', 'Sayur segar dari kebun sekolah Ibu mau beli.', 'Nasi uduk hari ini sambalnya pas.', 'Tumbler kamu Ibu isi ulang, murah saja.', 'Kantin bersih itu rezeki juga, Nak.', 'Gorengan baru matang, masih hangat.', 'Ibu sendirian di kantin, jadi atur antre ya.', 'Kalau kantin tanpa plastik, Ibu butuh bantuan awal.'], cuaca: 'Cuaca panas, es teh paling laris. Pakai tumbler ya.' }),
  npc({ id: 'bu_yuni', nama: 'Bu Yuni', peran: 'Pengurus koperasi', peta: 'kantin', x: 18, y: 4, warna: '#2a62a3', hijab: '#9ad9f2', suka: ['kerajinan_kertas', 'kompos', 'buah_potong'], tidakSuka: ['tisu_bekas', 'sedotan_plastik'], sapa: ['Harga di koperasi Ibu catat rapi semua.', 'Bibit selada stoknya tinggal sedikit.', 'Poin Hijau bisa ditukar voucher kantin.', 'Bandul timbangan baru ada di rak itu.', 'Kerajinan kertasmu Ibu beli harga wajar.', 'Aksesori baru sudah Ibu pajang.', 'Belanja bijak itu juga peduli lingkungan.', 'Kompos dan media tanam siap di rak bawah.'], cuaca: 'Hujan bikin rak depan lembap, Ibu pindah stok dulu.' }),
  npc({ id: 'pak_joko', nama: 'Pak Joko', peran: 'Pengelola bank sampah', peta: 'bank', x: 10, y: 4, warna: '#f0803c', suka: ['kaleng_minuman', 'botol_plastik', 'gorengan'], tidakSuka: ['sachet_plastik', 'tisu_bekas'], sapa: ['Timbangan ini tidak pernah bohong. Cuma bandulnya, itu cerita panjang.', 'Harga minggu ini Bapak tempel di papan.', 'Residu tidak Bapak terima, itu bukan daur ulang.', 'Baterai bekas masuk Kotak B3 ya, jangan dicampur.', 'Menabung di bank sampah itu pelan tapi pasti.', 'Kardus kering harganya lebih bagus.', 'Warga sekitar mulai ikut memilah, senang Bapak.', 'Setor rutin lebih baik daripada sekali banyak.'], cuaca: 'Hujan, kardus harus tetap kering ya.' }),
  npc({ id: 'bu_sulastri', nama: 'Bu Sulastri', peran: 'Ketua Tim Penilai', peta: 'halaman', x: 14, y: 6, warna: '#6a3b8f', hijab: '#f4f1ea', suka: ['buah_potong', 'kerajinan_kertas', 'selada'], tidakSuka: ['sachet_plastik', 'gelas_plastik'], sapa: ['Kami menilai kebiasaan, bukan sekadar pajangan.', 'Ceritakan prosesnya, bukan hanya hasilnya.', 'Data yang jujur lebih meyakinkan daripada angka besar.', 'Siswa yang bisa menjelaskan itu tanda budaya hidup.', 'Sekolah ini terasa dirawat bersama.', 'Terima kasih sambutannya yang hangat.', 'Kami catat semua pos dengan teliti.', 'Semoga kebiasaan baik ini berlanjut.'], cuaca: 'Cuaca hari penilaian cerah, semoga lancar.' }),
  npc({ id: 'kak_laras', nama: 'Kak Laras', peran: 'Alumni, anggota Tim Penilai', peta: 'kebun', x: 20, y: 8, warna: '#235c3a', hijab: '#d8f2a0', suka: ['bibit_selada', 'kompos', 'buah_potong'], tidakSuka: ['gelas_plastik', 'sachet_plastik'], sapa: ['Rumah kaca ini menyimpan banyak kenangan.', 'Jurnal hijau itu kutulis untuk yang datang sesudahku.', 'Adiwiyata itu bukan lomba, tapi kebiasaan.', 'Bank benih ini warisan untuk adik kelas.', 'Kamu menemukan kuncinya. Berarti sekolah sudah siap.', 'Dulu kami juga mulai dari hal kecil.', 'Presentasikan jurnal itu dengan bangga ya.', 'Terima kasih sudah merawat tempat ini.'], cuaca: 'Di rumah kaca, hujan terdengar seperti musik.' }),
]
export const npcById = (id: string) => NPC.find((n) => n.id === id)

// Cerita Sahabat hati 3/6/9 (ringkas, pilihan di UI dialog)
export const CERITA_SAHABAT: Record<string, { hati: number; judul: string; baris: string[] }[]> = {
  raka: [
    { hati: 3, judul: 'Kebiasaan Raka', baris: ['Raka mengaku sering lupa membuang bungkus gorengan.', 'Ia berjanji mulai dari tong terdekat, bukan alasan terjauh.'] },
    { hati: 6, judul: 'Plogging Bareng', baris: ['Kalian lari santai sambil memungut sampah di lapangan.', 'Raka tertawa: olahraga plus bersih-bersih, dua-duanya dapat.'] },
    { hati: 9, judul: 'Duta Hijau Raka', baris: ['Raka berani mengingatkan teman membuang sampah pada tempatnya.', 'Yang dulu ceroboh kini jadi contoh.'] },
  ],
  nadia: [
    { hati: 3, judul: 'Daftar yang Menumpuk', baris: ['Daftar tugas Nadia panjang sekali, ia kelelahan diam-diam.', 'Kamu menawarkan membagi tugas, bukan menambah beban.'] },
    { hati: 6, judul: 'Berbagi Tugas', baris: ['Tugas dibagi ke seluruh tim, Nadia bisa bernapas.', 'Ia belajar percaya pada orang lain.'] },
    { hati: 9, judul: 'Pidato Apel', baris: ['Nadia berpidato singkat di apel, semua mendengarkan.', 'Ia menyebut nama seluruh tim, bukan dirinya saja.'] },
  ],
  sari: [
    { hati: 3, judul: 'Tumbler untuk Sari', baris: ['Sari kini membawa tumbler setiap hari.', 'Ia menghiasnya dengan stiker daun kecil.'] },
    { hati: 6, judul: 'Kebun Rahasia', baris: ['Sari menunjukkan pojok kebun yang ia rawat diam-diam.', 'Tanaman obat keluarga tumbuh rapi di sana.'] },
    { hati: 9, judul: 'Bibit Pertama', baris: ['Bibit pertama Sari tumbuh jadi tanaman sehat.', 'Ia menyimpan benihnya untuk musim berikutnya.'] },
  ],
  kevin: [
    { hati: 3, judul: 'Data Tagihan', baris: ['Kevin menunjukkan data tagihan listrik sekolah.', 'Lampu kelas kosong adalah pemborosan terbesar.'] },
    { hati: 6, judul: 'Gadget Hemat', baris: ['Kevin mengatur mode hemat di semua komputer sekretariat.', 'Kecil-kecil, lama-lama terasa.'] },
    { hati: 9, judul: 'Sensor Lampu', baris: ['Prototipe sensor lampu Kevin berhasil menyala dan mati sendiri.', 'Bu Ratna memintanya mempresentasikan di kelas.'] },
  ],
  ayu: [
    { hati: 3, judul: 'Mading Hijau', baris: ['Mading hijau Ayu dipenuhi foto kebun dan tong terpilah.', 'Siswa lain mulai membaca dan bertanya.'] },
    { hati: 6, judul: 'Konten Pertama', baris: ['Konten pertama Ayu tentang memilah sampah ditonton banyak siswa.', 'Komentarnya positif dan sopan.'] },
    { hati: 9, judul: 'Video Kampanye', baris: ['Video kampanye tim selesai, sederhana tapi menyentuh.', 'Ayu menyebut semua nama di kredit akhir.'] },
  ],
  bimo: [
    { hati: 3, judul: 'Ngapain Repot?', baris: ['Bimo masih bertanya ngapain repot-repot.', 'Kamu menjawab dengan contoh, bukan ceramah.'] },
    { hati: 6, judul: 'Alasan Bimo', baris: ['Rumah Bimo sering tergenang saat hujan karena saluran tersumbat sampah.', 'Ia mulai paham hubungan sampah dan banjir.'] },
    { hati: 9, judul: 'Bimo Bergabung', baris: ['Bimo resmi bergabung dengan tim, tanpa disuruh.', 'Ia yang paling rajin mengingatkan soal saluran air.'] },
  ],
}

// --- 24 milestone ---
export interface MilestoneDef { id: string; komponen: number; judul: string; pemberi: string; bukaHari: number; langkah: string; hadiahPh: number }
export const MILESTONE: MilestoneDef[] = [
  { id: 'kb_visi_misi', komponen: 1, judul: 'Visi Misi Hijau', pemberi: 'Pak Kepsek', bukaHari: 2, langkah: 'Selesaikan Audit Awal (8 titik di sekolah), lalu dukungan minimal 2 dan temui Pak Kepsek', hadiahPh: 10 },
  { id: 'kb_tumbler', komponen: 1, judul: 'Aturan Tumbler dan Kotak Makan', pemberi: 'Nadia', bukaHari: 3, langkah: 'Bantu Sari punya tumbler, miliki tumbler dan kotak makan, dukungan minimal 3', hadiahPh: 10 },
  { id: 'kb_piket_hijau', komponen: 1, judul: 'Piket Hijau', pemberi: 'Nadia', bukaHari: 4, langkah: 'Sidak kebersihan 2 kali dari papan pengumuman, dukungan minimal 3', hadiahPh: 10 },
  { id: 'kb_hemat_energi', komponen: 1, judul: 'Kebijakan Hemat Energi', pemberi: 'Kevin', bukaHari: 4, langkah: 'Patroli Hemat skor minimal 60, dukungan minimal 3', hadiahPh: 10 },
  { id: 'kb_kantin_sehat', komponen: 1, judul: 'Kantin Sehat Tanpa Plastik Sekali Pakai', pemberi: 'Bu Tini', bukaHari: 5, langkah: 'Tunjukkan 10 sampah plastik ke Bu Tini, milestone tumbler selesai, dukungan minimal 4', hadiahPh: 10 },
  { id: 'kb_dana_hijau', komponen: 1, judul: 'Dana Hijau Sekolah', pemberi: 'Pak Kepsek', bukaHari: 6, langkah: 'Visi misi selesai dan dukungan minimal 5', hadiahPh: 10 },
  { id: 'kr_plh_mulok', komponen: 2, judul: 'PLH Jadi Muatan Lokal', pemberi: 'Bu Ratna', bukaHari: 8, langkah: 'Baca 3 materi di perpustakaan dan lulus Kuis Hijau', hadiahPh: 10 },
  { id: 'kr_proyek_kompos', komponen: 2, judul: 'Proyek Kompos', pemberi: 'Bu Ratna', bukaHari: 9, langkah: 'Racik kompos skor minimal 60, ambil kompos, pakai di 1 petak', hadiahPh: 10 },
  { id: 'kr_proyek_hidroponik', komponen: 2, judul: 'Proyek Hidroponik', pemberi: 'Sari', bukaHari: 9, langkah: 'Buat modul hidroponik, pasang, tanam, lalu panen', hadiahPh: 10 },
  { id: 'kr_audit_energi', komponen: 2, judul: 'Audit Energi', pemberi: 'Kevin', bukaHari: 9, langkah: 'Patroli skor minimal 70 dan kuis benar minimal 2', hadiahPh: 10 },
  { id: 'kr_kampanye_media', komponen: 2, judul: 'Kampanye Media', pemberi: 'Ayu', bukaHari: 9, langkah: 'Buat poster kampanye dan tempel di mading kelas', hadiahPh: 10 },
  { id: 'kr_ekonomi_sirkular', komponen: 2, judul: 'Ekonomi Sirkular', pemberi: 'Bu Ratna', bukaHari: 16, langkah: 'Jual 10 sampah daur ulang di bank dan tabungan minimal Rp 3.000', hadiahPh: 10 },
  { id: 'kg_jumat_bersih', komponen: 3, judul: 'Jumat Bersih Rutin', pemberi: 'Nadia', bukaHari: 5, langkah: 'Hadir 3 kali Jumat Bersih (tiba pagi hari Jumat)', hadiahPh: 10 },
  { id: 'kg_bank_sampah', komponen: 3, judul: 'Bank Sampah Aktif', pemberi: 'Pak Joko', bukaHari: 16, langkah: 'Setor di bank sampah pada 5 hari berbeda', hadiahPh: 15 },
  { id: 'kg_tanam_bersama', komponen: 3, judul: 'Aksi Tanam Bersama', pemberi: 'Sari', bukaHari: 17, langkah: 'Tanam 6 bibit dan siram pada 2 hari berbeda', hadiahPh: 10 },
  { id: 'kg_bazar_hijau', komponen: 3, judul: 'Bazar Hijau', pemberi: 'Ayu', bukaHari: 15, langkah: 'Jualan di bazar halaman hari Sabtu, total penjualan minimal Rp 50.000', hadiahPh: 15 },
  { id: 'kg_kerja_sama_warga', komponen: 3, judul: 'Kerja Sama Warga', pemberi: 'Pak Joko', bukaHari: 13, langkah: 'Ikut kerja bakti Sabtu dan Pilah Sampah skor minimal 70', hadiahPh: 10 },
  { id: 'kg_lomba_kelas', komponen: 3, judul: 'Lomba Kelas Terbersih', pemberi: 'Pak Kepsek', bukaHari: 15, langkah: 'Indikator kebersihan minimal 60 dan hijau minimal 40', hadiahPh: 20 },
  { id: 'sr_tong_terpilah', komponen: 4, judul: 'Tong Terpilah di Semua Titik', pemberi: 'Papan Rencana', bukaHari: 22, langkah: 'Bangun dari Papan Rencana sekretariat (Rp 300.000, 2 hari)', hadiahPh: 10 },
  { id: 'sr_biopori', komponen: 4, judul: 'Lubang Biopori', pemberi: 'Papan Rencana', bukaHari: 22, langkah: 'Bangun dari Papan Rencana (Rp 250.000, 2 hari)', hadiahPh: 10 },
  { id: 'sr_taman_toga', komponen: 4, judul: 'Taman dan Toga', pemberi: 'Papan Rencana', bukaHari: 22, langkah: 'Bangun dari Papan Rencana (Rp 200.000, 3 hari)', hadiahPh: 10 },
  { id: 'sr_kran_hemat', komponen: 4, judul: 'Kran Hemat Air', pemberi: 'Papan Rencana', bukaHari: 22, langkah: 'Bangun dari Papan Rencana (Rp 350.000, 2 hari)', hadiahPh: 10 },
  { id: 'sr_lampu_led', komponen: 4, judul: 'Lampu LED Kelas', pemberi: 'Papan Rencana', bukaHari: 22, langkah: 'Bangun dari Papan Rencana (Rp 500.000, 3 hari)', hadiahPh: 10 },
  { id: 'sr_pemanen_hujan', komponen: 4, judul: 'Pemanen Air Hujan', pemberi: 'Papan Rencana', bukaHari: 22, langkah: 'Bangun dari Papan Rencana (Rp 450.000, 3 hari)', hadiahPh: 10 },
]
export const FASILITAS: Record<string, { biaya: number; hari: number; syaratMs?: string; syaratFac?: string }> = {
  sr_tong_terpilah: { biaya: 300000, hari: 2, syaratMs: 'kb_dana_hijau' },
  sr_biopori: { biaya: 250000, hari: 2, syaratMs: 'kr_proyek_kompos' },
  sr_taman_toga: { biaya: 200000, hari: 3 },
  sr_kran_hemat: { biaya: 350000, hari: 2, syaratMs: 'kb_hemat_energi' },
  sr_lampu_led: { biaya: 500000, hari: 3, syaratMs: 'kr_audit_energi' },
  sr_pemanen_hujan: { biaya: 450000, hari: 3, syaratFac: 'sr_biopori' },
}

// Peristiwa tetap E01-E30 (ringkasan adegan, hari mulai)
export const PERISTIWA: Record<number, { judul: string; teks: string }> = {
  1: { judul: 'Hari Pertama', teks: 'Ibu dan Naya mengantarmu pagi ini. Di apel, Pak Kepsek mengumumkan Tim Penilai datang 33 hari lagi. Sore ini Bu Ratna mengajakmu masuk Tim Adiwiyata di sekretariat.' },
  2: { judul: 'Audit Awal', teks: 'Tim menugaskan Audit Awal: periksa 8 titik masalah di sekolah (tong, kran, lampu, AC, kebun, kantin, sampah halaman, saluran). Titiknya tersebar di halaman, kelas, kantin, dan kebun.' },
  3: { judul: 'Tumbler untuk Sari', teks: 'Di kantin, Sari terlihat membeli air botol lagi. Bu Tini mengeluh soal biaya gelas pakai ulang. Mungkin Sari butuh tumbler.' },
  4: { judul: 'Rapat Kebijakan', teks: 'Pak Kepsek siap mengesahkan kebijakan yang syaratnya sudah terpenuhi. Temui beliau di gedung kelas bila langkahmu selesai.' },
  5: { judul: 'Jumat Bersih Pertama', teks: 'Jumat Bersih dimulai pagi ini di halaman. Tiba sebelum pukul 07.00 untuk tercatat hadir.' },
  6: { judul: 'Rumah Kaca Terkunci', teks: 'Raka dan Nadia menunjukkan rumah kaca tua di kebun. Plakatnya: Buka bila sekolah sudah siap. Pak Sarpras bilang kuncinya dibagi dua, lalu dua-duanya hilang.' },
  7: { judul: 'Rapor Hijau Bab 1', teks: 'Minggu malam pukul 20.00 Rapor Hijau Bab 1 dibacakan, ada tagihan mingguan dan Dana Hijau.' },
  8: { judul: 'Pekan Proyek', teks: 'Apel Senin: Pekan Proyek diumumkan. Bab 2 dimulai, belajar dari alam.' },
  9: { judul: 'Pembagian Proyek', teks: 'Lima proyek dibagikan: kompos, hidroponik, audit energi, kampanye media, dan PLH. Urutan bebas.' },
  11: { judul: 'Denah Lama', teks: 'Di perpustakaan bersama Kevin ada Denah Sekolah lama bertanda silang. Periksa rak perpustakaan di gedung kelas.' },
  12: { judul: 'Pameran Proyek', teks: 'Jumat Bersih kedua dan Pameran Proyek sore ini.' },
  13: { judul: 'Kerja Bakti Warga', teks: 'Sabtu ini kerja bakti warga di halaman. Pak Joko ikut hadir.' },
  14: { judul: 'Rapor Hijau Bab 2', teks: 'Rapor Hijau Bab 2 dibacakan Minggu malam.' },
  15: { judul: 'Lomba Kelas', teks: 'Lomba Kelas Terbersih dan Terhijau diumumkan. Bab 3: Gerak Bersama.' },
  16: { judul: 'Peresmian Bank Sampah', teks: 'Bank Sampah resmi dibuka. Pak Joko memimpin. Bandul timbangannya terlihat... seperti potongan kunci.' },
  17: { judul: 'Aksi Tanam Bersama', teks: 'Aksi Tanam Bersama di kebun pagi ini, cuaca cerah.' },
  19: { judul: 'Jumat Bersih Ketiga', teks: 'Jumat Bersih lagi. Konsistensi adalah kuncinya.' },
  20: { judul: 'Bazar Hijau', teks: 'Bazar Hijau dan lomba kostum daur ulang di halaman. Jualan hasil kerajinan dan panenmu di booth bazar.' },
  21: { judul: 'Rapor Hijau Bab 3', teks: 'Rapor Bab 3 dan penilaian Lomba Kelas pertama.' },
  22: { judul: 'Papan Rencana Aktif', teks: 'Dana Hijau diumumkan. Papan Rencana di sekretariat aktif: bangun sarana hijau sebelum hari penilaian.' },
  25: { judul: 'Hujan Deras', teks: 'Hujan deras seharian. Biopori dan pemanen hujan akan terasa manfaatnya.' },
  26: { judul: 'Jumat Bersih Keempat', teks: 'Jumat Bersih terakhir sebelum penilaian.' },
  27: { judul: 'Bazar Penutup', teks: 'Bazar Hijau edisi penutup di halaman.' },
  28: { judul: 'Rapor Hijau Bab 4', teks: 'Rapor Bab 4, penilaian lomba kelas kedua, dan kabar pra-penilaian.' },
  29: { judul: 'Jadwal Penilaian', teks: 'Apel: Bu Sulastri dan Kak Laras akan datang menilai. Bab 5 dimulai.' },
  31: { judul: 'Gladi Bersih', teks: 'Gladi bersih sore ini. Pastikan semua pos siap.' },
  32: { judul: 'Hari Penilaian', teks: 'Hari Penilaian: empat pos (Kebijakan, Kurikulum, Kegiatan, Sarana). Temui Bu Sulastri di halaman untuk memulai.' },
  33: { judul: 'Pengumuman Hasil', teks: 'Pengumuman hasil dan ending hari ini di halaman.' },
}

export const FAKTA_HIJAU = [
  'Memilah sampah dari sumbernya membuat daur ulang jauh lebih mudah.',
  'Sampah organik bisa menjadi kompos yang menyuburkan tanah.',
  'Membawa tumbler mengurangi sampah botol dan gelas plastik.',
  'Mematikan lampu di ruangan kosong menghemat listrik.',
  'Kran yang menetes membuang banyak air bila dibiarkan.',
  'Pohon memberi keteduhan dan menyerap karbon dioksida.',
  'Lubang biopori membantu air hujan meresap ke tanah.',
  'Baterai bekas termasuk sampah B3 dan tidak boleh dicampur.',
  'Kertas bekas yang kering lebih mudah didaur ulang.',
  'Menanam sayur sendiri mengajarkan dari mana makanan berasal.',
  'Kompos yang baik lembap seperti spons yang diperas.',
  'Bank sampah mengubah sampah daur ulang menjadi tabungan.',
  'Kotak makan mengurangi sampah bungkus sekali pakai.',
  'Berjalan kaki dan bersepeda tidak menghasilkan emisi.',
  'Saluran air yang bersih mengurangi risiko genangan.',
  'Hidroponik bisa menanam sayur dengan lahan sempit.',
  'Daun kering adalah bahan cokelat yang baik untuk kompos.',
  'Sisa sayur adalah bahan hijau yang kaya nitrogen.',
  'Memakai ulang botol plastik jadi pot mengurangi sampah.',
  'Menghemat air saat mencuci tangan itu mudah: tutup kran saat menyabuni.',
  'AC bekerja lebih ringan bila pintu ruangan ditutup.',
  'Cahaya matahari siang cukup untuk banyak ruangan kelas.',
  'Memilah residu membantu sampah lain tidak ikut terkontaminasi.',
  'Kaca dan logam bisa didaur ulang berkali-kali.',
  'Taman sekolah adalah rumah bagi kupu-kupu dan lebah.',
  'Menyiram tanaman pagi hari mengurangi penguapan.',
  'Air hujan bisa ditampung untuk menyiram kebun.',
  'Memperbaiki barang lebih hemat daripada langsung membuang.',
  'Poster kampanye yang jelas lebih mudah diingat.',
  'Piket kebersihan melatih tanggung jawab bersama.',
  'Makanan lokal segar biasanya butuh perjalanan lebih pendek.',
  'Mengompos mengurangi sampah yang dibuang ke TPA.',
  'Tas kain bisa dipakai berulang kali untuk belanja.',
  'Mengatur suhu AC tidak terlalu dingin menghemat energi.',
  'Tanaman obat keluarga bermanfaat dan mudah dirawat.',
  'Memungut satu sampah setiap hari membuat halaman terasa beda.',
  'Data sederhana membantu tim melihat kemajuan nyata.',
  'Kebiasaan kecil yang konsisten mengalahkan aksi besar sekali saja.',
  'Sampahmu adalah tanggung jawabmu sampai masuk tong yang benar.',
  'Sekolah hijau dimulai dari kelas yang bersih dan rapi.',
]

export interface Soal { kat: string; q: string; opsi: string[]; jawab: number; jelas: string }
const s = (kat: string, q: string, opsi: string[], jawab: number, jelas: string): Soal => ({ kat, q, opsi, jawab, jelas })
export const SOAL: Soal[] = [
  s('plh', 'Sisa sayur dan kulit buah termasuk sampah apa?', ['Organik', 'Anorganik', 'B3', 'Residu'], 0, 'Sisa makhluk hidup mudah terurai dan bisa dikomposkan.'),
  s('plh', 'Botol plastik bekas masuk tong apa di sekolah ini?', ['Organik hijau', 'Anorganik kuning', 'Kertas biru', 'B3 merah'], 1, 'Plastik adalah anorganik, tong kuning huruf A.'),
  s('plh', 'Baterai bekas harus dibuang ke mana?', ['Tong organik', 'Tong kertas', 'Kotak B3', 'Saluran air'], 2, 'Baterai mengandung bahan berbahaya, masuk B3.'),
  s('plh', 'Sachet plastik termasuk sampah apa?', ['Organik', 'Kertas', 'Anorganik', 'Residu'], 3, 'Sachet sulit didaur ulang, termasuk residu.'),
  s('plh', 'Kardus kering masuk tong apa?', ['Kertas biru', 'Organik hijau', 'Residu abu', 'B3 merah'], 0, 'Kardus adalah kertas, tong biru huruf K.'),
  s('plh', 'Apa manfaat lubang biopori?', ['Membuat sampah', 'Meresapkan air hujan', 'Memanaskan tanah', 'Mengusir burung'], 1, 'Biopori membantu air meresap dan mengurangi genangan.'),
  s('plh', 'Bahan cokelat untuk kompos contohnya?', ['Sisa sayur', 'Kulit pisang', 'Daun kering', 'Ampas teh basah'], 2, 'Daun kering kaya karbon, disebut bahan cokelat.'),
  s('plh', 'Membawa tumbler terutama mengurangi apa?', ['Sampah kertas', 'Sampah organik', 'Sampah B3', 'Sampah plastik sekali pakai'], 3, 'Tumbler menggantikan botol dan gelas sekali pakai.'),
  s('plh', 'Hidroponik menanam dengan media utama apa?', ['Air bernutrisi', 'Pasir pantai', 'Batu besar', 'Tanah liat kering'], 0, 'Akar tanaman hidroponik mendapat nutrisi dari air.'),
  s('plh', 'Apa yang dilakukan saat melihat kran menetes?', ['Biarkan saja', 'Laporkan dan tutup rapat', 'Buka lebih besar', 'Tutup dengan sampah'], 1, 'Melapor cepat mencegah air terbuang.'),
  s('adiwiyata', 'Adiwiyata menekankan apa di sekolah?', ['Lomba semata', 'Kebiasaan peduli lingkungan', 'Hukuman berat', 'Pajangan saja'], 1, 'Adiwiyata adalah budaya dan kebiasaan warga sekolah.'),
  s('adiwiyata', 'Siapa yang terlibat menjaga sekolah hijau?', ['Hanya kepala sekolah', 'Hanya petugas kebersihan', 'Seluruh warga sekolah', 'Hanya tamu'], 2, 'Semua warga sekolah berperan.'),
  s('adiwiyata', 'Bank sampah berfungsi untuk apa?', ['Membakar sampah', 'Menabung sampah daur ulang', 'Menyimpan residu', 'Membuang B3'], 1, 'Sampah daur ulang ditimbang dan jadi tabungan.'),
  s('adiwiyata', 'Dana hijau sekolah sebaiknya dipakai untuk apa?', ['Sarana ramah lingkungan', 'Pesta pribadi', 'Membeli sampah', 'Tidak dipakai'], 0, 'Dana hijau untuk fasilitas dan kegiatan lingkungan.'),
  s('adiwiyata', 'Rapor hijau membantu tim untuk apa?', ['Menghukum siswa', 'Melihat kemajuan dan kekurangan', 'Mengganti pelajaran', 'Menutup kebun'], 1, 'Rapor adalah cermin untuk perbaikan.'),
  s('adiwiyata', 'Kebijakan tumbler termasuk komponen apa?', ['Kebijakan berwawasan lingkungan', 'Sarana saja', 'Tidak termasuk', 'Olahraga'], 0, 'Aturan sekolah adalah komponen kebijakan.'),
  s('matematika', 'Harga 4 botol plastik di bank Rp 300 per botol. Totalnya?', ['Rp 900', 'Rp 1.000', 'Rp 1.200', 'Rp 1.500'], 2, '4 x 300 = 1.200.'),
  s('matematika', 'Kebun punya 8 petak, 6 sudah ditanami. Sisa petak kosong?', ['1', '2', '3', '4'], 1, '8 - 6 = 2.'),
  s('matematika', 'Uang saku Rp 15.000, beli gorengan Rp 2.000 dan es teh tumbler Rp 2.500. Sisa?', ['Rp 9.500', 'Rp 10.000', 'Rp 10.500', 'Rp 11.000'], 2, '15.000 - 4.500 = 10.500.'),
  s('matematika', 'Skor pilah benar 16 dari 20. Persentasenya?', ['60%', '70%', '80%', '90%'], 2, '16/20 = 80%.'),
  s('bahasa', 'Kalimat ajakan yang sopan untuk poster adalah?', ['Buang sampah sembarangan!', 'Yuk, pilah sampah dari sekarang.', 'Jangan peduli lingkungan.', 'Sampah itu urusan orang lain.'], 1, 'Ajakan positif dan sopan lebih efektif.'),
  s('bahasa', 'Kata yang tepat: Kita harus menjaga ___ sekolah.', ['kebersihan', 'kotoran', 'kerusakan', 'kemalasan'], 0, 'Kebersihan adalah kata yang tepat.'),
  s('bahasa', 'Teks laporan hasil pengamatan harus berisi apa?', ['Karangan bebas', 'Fakta hasil pengamatan', 'Dongeng', 'Iklan'], 1, 'Laporan berisi fakta yang diamati.'),
  s('biologi', 'Fotosintesis membutuhkan apa?', ['Cahaya, air, karbon dioksida', 'Plastik dan kaca', 'Baterai', 'Sampah residu'], 0, 'Tumbuhan membuat makanan dari cahaya, air, dan CO2.'),
  s('biologi', 'Bagian tumbuhan yang menyerap air adalah?', ['Daun', 'Bunga', 'Akar', 'Buah'], 2, 'Akar menyerap air dan mineral.'),
  s('biologi', 'Pengurai dalam kompos contohnya?', ['Mikroorganisme', 'Plastik', 'Kaca', 'Logam'], 0, 'Mikroorganisme menguraikan bahan organik.'),
  s('fisika_kimia', 'Lampu LED umumnya bagaimana dibanding lampu pijar?', ['Lebih boros', 'Lebih hemat energi', 'Tidak menyala', 'Memakai air'], 1, 'LED mengubah lebih banyak listrik jadi cahaya.'),
  s('fisika_kimia', 'Air menguap lebih cepat saat?', ['Dingin dan lembap', 'Panas dan berangin', 'Di dalam botol tertutup', 'Malam gelap'], 1, 'Panas dan angin mempercepat penguapan.'),
  s('fisika_kimia', 'Satuan energi listrik yang ditagih adalah?', ['Liter', 'Kilogram', 'kWh', 'Meter'], 2, 'Tagihan listrik memakai kilowatt-jam.'),
  s('ekonomi_geografi', 'Harga bank sampah bisa berubah karena apa?', ['Permintaan dan pasokan', 'Warna tong', 'Nama siswa', 'Hari libur saja'], 0, 'Harga mengikuti pasar daur ulang.'),
  s('ekonomi_geografi', 'Menabung di bank sampah mengajarkan apa?', ['Boros', 'Mengelola uang dan sampah', 'Menghindari sekolah', 'Membuang residu'], 1, 'Tabungan dari sampah melatih pengelolaan.'),
  s('ekonomi_geografi', 'Sungai yang tersumbat sampah dapat menyebabkan?', ['Genangan dan banjir', 'Air makin jernih', 'Ikan bertambah', 'Tanah subur'], 0, 'Sumbatan menghambat aliran air.'),
  s('sosial', 'Gotong royong artinya?', ['Bekerja sendiri', 'Bekerja bersama untuk tujuan bersama', 'Menunggu perintah', 'Bersaing keras'], 1, 'Gotong royong adalah kerja bersama.'),
  s('sosial', 'Musyawarah menghasilkan keputusan dengan cara?', ['Memaksa', 'Diskusi dan mufakat', 'Undian saja', 'Diam saja'], 1, 'Musyawarah mengutamakan mufakat.'),
  s('seni_olahraga', 'Kostum daur ulang dibuat dari apa?', ['Bahan bekas yang bersih', 'Sampah B3', 'Makanan basi', 'Kaca pecah'], 0, 'Bahan bekas bersih dan aman dipakai berkarya.'),
  s('seni_olahraga', 'Plogging adalah gabungan apa?', ['Lari dan memungut sampah', 'Tidur dan makan', 'Berenang dan membaca', 'Melukis dan bernyanyi'], 0, 'Plogging: jogging sambil memungut sampah.'),
  s('informatika', 'Data hasil patroli sebaiknya disimpan dalam bentuk apa?', ['Tabel yang rapi', 'Ingatan saja', 'Coretan acak', 'Tidak dicatat'], 0, 'Tabel memudahkan membaca pola.'),
  s('informatika', 'Kata sandi yang aman sebaiknya?', ['Nama sendiri', 'Panjang dan tidak dibagikan', 'Tanggal lahir', '123456'], 1, 'Kata sandi kuat dan rahasia.'),
  s('plh', 'Kaleng minuman masuk tong apa?', ['Kertas', 'Organik', 'Anorganik', 'Residu'], 2, 'Logam adalah anorganik dan bisa didaur ulang.'),
  s('plh', 'Tisu bekas termasuk apa?', ['Organik', 'Residu', 'Kertas bersih', 'B3'], 1, 'Tisu bekas terkontaminasi, termasuk residu.'),
  s('plh', 'Kompos siap pakai ciri-cirinya?', ['Bau menyengat', 'Gelap dan seperti tanah', 'Masih utuh semua', 'Berair banyak'], 1, 'Kompos matang gelap dan remah seperti tanah.'),
  s('adiwiyata', 'Piket hijau bertujuan untuk apa?', ['Menghukum kelas', 'Menjaga kebersihan bergiliran', 'Mengurangi pelajaran', 'Menutup kantin'], 1, 'Piket bergiliran menjaga kebersihan bersama.'),
  s('matematika', 'Dana hijau Rp 500.000 dipakai Rp 200.000. Sisanya?', ['Rp 200.000', 'Rp 250.000', 'Rp 300.000', 'Rp 350.000'], 2, '500.000 - 200.000 = 300.000.'),
  s('biologi', 'Kangkung termasuk sayuran apa?', ['Sayuran daun', 'Umbi', 'Buah', 'Biji-bijian'], 0, 'Kangkung dipanen daun dan batangnya.'),
  s('fisika_kimia', 'Pintu AC terbuka membuat apa?', ['AC bekerja lebih berat', 'Ruangan makin dingin gratis', 'Listrik hemat', 'Tidak ada pengaruh'], 0, 'Udara dingin keluar, AC bekerja lebih keras.'),
  s('ekonomi_geografi', 'Bazar hijau menjual produk apa?', ['Hasil panen dan kerajinan daur ulang', 'Sampah B3', 'Residu', 'Barang curian'], 0, 'Bazar menjual produk ramah lingkungan.'),
  s('bahasa', 'Presentasi yang baik dimulai dengan apa?', ['Langsung selesai', 'Salam dan tujuan', 'Berteriak', 'Membaca tanpa henti'], 1, 'Pembuka yang jelas membantu pendengar.'),
  s('sosial', 'Menghargai pendapat teman saat rapat termasuk sikap?', ['Toleransi', 'Egois', 'Acuh', 'Marah'], 0, 'Menghargai pendapat adalah toleransi.'),
  s('informatika', 'Sensor lampu otomatis membantu apa?', ['Boros listrik', 'Lampu mati saat ruangan kosong', 'Membuat sampah', 'Memanaskan ruangan'], 1, 'Sensor menghemat listrik.'),
  s('plh', 'Air hujan yang ditampung bisa dipakai untuk?', ['Menyiram kebun', 'Minum langsung tanpa olah', 'Membuang sampah', 'Mencuci baterai'], 0, 'Air tampungan cocok untuk menyiram.'),
]
export const MAPEL: Record<number, string[]> = {
  0: ['Matematika', 'Bahasa Indonesia', 'Biologi'],
  1: ['Fisika', 'Bahasa Inggris', 'Ekonomi'],
  2: ['Kimia', 'Geografi', 'Informatika'],
  3: ['Matematika', 'Sejarah', 'PKn'],
  4: ['PJOK', 'Seni Budaya', 'Biologi'],
}
export const KAT_MAPEL: Record<string, string> = {
  Matematika: 'matematika', 'Bahasa Indonesia': 'bahasa', 'Bahasa Inggris': 'bahasa',
  Biologi: 'biologi', Fisika: 'fisika_kimia', Kimia: 'fisika_kimia', Ekonomi: 'ekonomi_geografi',
  Geografi: 'ekonomi_geografi', Sejarah: 'sosial', PKn: 'sosial', 'Seni Budaya': 'seni_olahraga',
  PJOK: 'seni_olahraga', Informatika: 'informatika', PLH: 'plh',
}
export const TANTANGAN = [
  { minggu: 1, nama: 'Pekan Tumbler', syarat: 'Bawa tumbler terisi saat tiba di sekolah 5 hari', hadiahPh: 20 },
  { minggu: 2, nama: 'Pekan Pilah', syarat: '15 item masuk tong benar atau disetor ke bank', hadiahPh: 20 },
  { minggu: 3, nama: 'Pekan Hemat', syarat: '2 kali Patroli Hemat skor minimal 70', hadiahPh: 20 },
  { minggu: 4, nama: 'Pekan Hijau', syarat: '10 aksi siram atau panen', hadiahPh: 20 },
  { minggu: 5, nama: 'Pekan Siap Nilai', syarat: 'Tumbler 5 hari dan 10 item dipilah benar', hadiahPh: 30 },
]
export const PENCAPAIAN: { id: string; nama: string }[] = [
  { id: 'pemilah_handal', nama: 'Pemilah Handal' }, { id: 'streak_10', nama: 'Streak Tumbler 10' },
  { id: 'panen_pertama', nama: 'Panen Pertama' }, { id: 'pembeli_bijak', nama: 'Pembeli Bijak' },
  { id: 'sahabat_semua', nama: 'Sahabat Semua' }, { id: 'detektif_rumah_kaca', nama: 'Detektif Rumah Kaca' },
  { id: 'patroli_pertama', nama: 'Patroli Pertama' }, { id: 'nasabah_bank', nama: 'Nasabah Bank Sampah' },
  { id: 'perajin', nama: 'Perajin Daur Ulang' }, { id: 'penanam', nama: 'Penanam Rajin' },
  { id: 'kuis_cerdas', nama: 'Kuis Cerdas' }, { id: 'duta_hijau', nama: 'Duta Hijau' },
]
