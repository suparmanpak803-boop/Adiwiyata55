// Data konten "Adiwiyata Simulator: Sekolahku Hijau" (PDF Prompt Game
// Pixel Adiwiyata Simulator v1.0). Semua teks Bahasa Indonesia, tanpa
// emoji. Nama sekolah hanya dari sini (CONFIG setara Bagian 3 PDF).
export const NAMA_SEKOLAH = 'Sekolah Hijau Nusantara'
export const TOTAL_HARI = 33

export type PetaId = 'rumah' | 'rumah2' | 'halaman' | 'kelas' | 'kantin' | 'kebun' | 'bank' | 'sekretariat'
export const PETA: Record<PetaId, { nama: string; w: number; h: number; indoor: boolean }> = {
  rumah: { nama: 'Rumah · Lantai 1', w: 24, h: 16, indoor: true },
  rumah2: { nama: 'Rumah · Lantai 2', w: 24, h: 16, indoor: true },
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

// --- Tong lima bak (skema tong di sekolah fiksi ini) ---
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

// --- Pakaian tokoh utama per gender dan hijab ---
// Katalog ruang ganti disaring kategori ini: siswa tidak melihat pakaian
// siswi, siswi berhijab hanya pakaian lengan panjang + rok panjang.
export type KategoriPakaian = 'siswa' | 'siswi' | 'siswi_hijab'
export interface PakaianDef {
  id: string; kategori: KategoriPakaian; nama: string; keterangan: string
  atas: string; bawah: string; aksen: string
  bawahan: 'celana' | 'rok' | 'rok_panjang'; lenganPanjang: boolean
}
const pk = (o: PakaianDef) => o
export const PAKAIAN: PakaianDef[] = [
  pk({ id: 'seragam_siswa', kategori: 'siswa', nama: 'Seragam Siswa', keterangan: 'Kemeja putih, celana abu, dasi', atas: '#f4f1ea', bawah: '#4a4a6a', aksen: '#2a62a3', bawahan: 'celana', lenganPanjang: false }),
  pk({ id: 'batik_siswa', kategori: 'siswa', nama: 'Batik Siswa', keterangan: 'Kemeja batik hijau, celana hitam', atas: '#235c3a', bawah: '#2d2b45', aksen: '#f6c945', bawahan: 'celana', lenganPanjang: false }),
  pk({ id: 'olahraga_siswa', kategori: 'siswa', nama: 'Olahraga Siswa', keterangan: 'Kaos olahraga, celana training', atas: '#2a62a3', bawah: '#16324f', aksen: '#f6c945', bawahan: 'celana', lenganPanjang: false }),
  pk({ id: 'santai_siswa', kategori: 'siswa', nama: 'Santai di Rumah', keterangan: 'Kaos hijau, celana santai', atas: '#2f8f46', bawah: '#5e3b24', aksen: '#f4f1ea', bawahan: 'celana', lenganPanjang: false }),
  pk({ id: 'seragam_siswi', kategori: 'siswi', nama: 'Seragam Siswi', keterangan: 'Kemeja putih, rok abu, dasi', atas: '#f4f1ea', bawah: '#4a4a6a', aksen: '#2a62a3', bawahan: 'rok', lenganPanjang: false }),
  pk({ id: 'batik_siswi', kategori: 'siswi', nama: 'Batik Siswi', keterangan: 'Blus batik hijau, rok hitam', atas: '#235c3a', bawah: '#2d2b45', aksen: '#f6c945', bawahan: 'rok', lenganPanjang: false }),
  pk({ id: 'olahraga_siswi', kategori: 'siswi', nama: 'Olahraga Siswi', keterangan: 'Kaos olahraga, celana training', atas: '#e56b9a', bawah: '#16324f', aksen: '#f4f1ea', bawahan: 'celana', lenganPanjang: false }),
  pk({ id: 'santai_siswi', kategori: 'siswi', nama: 'Santai di Rumah', keterangan: 'Blus pastel, rok santai', atas: '#f2a7c3', bawah: '#2a62a3', aksen: '#f4f1ea', bawahan: 'rok', lenganPanjang: false }),
  pk({ id: 'seragam_siswi_hijab', kategori: 'siswi_hijab', nama: 'Seragam Siswi Berhijab', keterangan: 'Kemeja lengan panjang, rok panjang abu, hijab', atas: '#f4f1ea', bawah: '#4a4a6a', aksen: '#2a62a3', bawahan: 'rok_panjang', lenganPanjang: true }),
  pk({ id: 'batik_siswi_hijab', kategori: 'siswi_hijab', nama: 'Batik Siswi Berhijab', keterangan: 'Blus batik lengan panjang, rok panjang, hijab', atas: '#235c3a', bawah: '#2d2b45', aksen: '#f6c945', bawahan: 'rok_panjang', lenganPanjang: true }),
  pk({ id: 'olahraga_siswi_hijab', kategori: 'siswi_hijab', nama: 'Olahraga Siswi Berhijab', keterangan: 'Kaos lengan panjang, celana training, hijab sport', atas: '#e56b9a', bawah: '#16324f', aksen: '#f4f1ea', bawahan: 'celana', lenganPanjang: true }),
  pk({ id: 'santai_siswi_hijab', kategori: 'siswi_hijab', nama: 'Santai di Rumah Berhijab', keterangan: 'Blus pastel lengan panjang, rok panjang, hijab', atas: '#f2a7c3', bawah: '#2a62a3', aksen: '#f4f1ea', bawahan: 'rok_panjang', lenganPanjang: true }),
]
export const kategoriPakaian = (gender: 'L' | 'P', hijab: boolean): KategoriPakaian =>
  gender === 'L' ? 'siswa' : hijab ? 'siswi_hijab' : 'siswi'
export const pakaianBawaan = (gender: 'L' | 'P', hijab: boolean): string =>
  PAKAIAN.find((p) => p.kategori === kategoriPakaian(gender, hijab))!.id
export const pakaianCocok = (id: unknown, gender: 'L' | 'P', hijab: boolean): boolean =>
  typeof id === 'string' && PAKAIAN.some((p) => p.id === id && p.kategori === kategoriPakaian(gender, hijab))
export const pakaianById = (id: string): PakaianDef =>
  PAKAIAN.find((p) => p.id === id) ?? PAKAIAN[4]

// --- NPC 16 ---
export interface NpcDef {
  id: string; nama: string; peran: string; peta: PetaId; x: number; y: number
  warna: string; hijab?: string; suka: string[]; tidakSuka: string[]; sahabat?: boolean
  sapa: string[]; cuaca: string
}
const npc = (o: NpcDef) => o
export const NPC: NpcDef[] = [
  npc({ id: 'ibu', nama: 'Ibu', peran: 'Ibu di rumah', peta: 'rumah', x: 19, y: 5, warna: '#e56b9a', hijab: '#f4f1ea', suka: ['buah_potong', 'kompos', 'selada'], tidakSuka: ['sachet_plastik', 'gelas_plastik'], sapa: ['Sarapan dulu ya, biar kuat belajarnya.', 'Tumbler sudah diisi belum? Cek tasmu.', 'Sampah dapur kita pilah bareng nanti sore.', 'Ibu bangga kamu ikut Tim Adiwiyata.', 'Bekal hari ini Ibu buat yang segar.', 'Jangan lupa pamit sebelum berangkat.', 'Tanaman di teras disiram ya, Nak.', 'Uang saku dipakai yang bijak ya.'], cuaca: 'Kalau hujan, bawa payung dari teras ya.' }),
  npc({ id: 'naya', nama: 'Naya', peran: 'Adik kelas 5 SD', peta: 'rumah', x: 5, y: 8, warna: '#f6c945', suka: ['gorengan', 'buah_potong', 'kerajinan_kertas'], tidakSuka: ['baterai_bekas', 'tisu_bekas'], sapa: ['Kak, hari ini tanam apa di kebun sekolah?', 'Aku juga mau bawa tumbler kayak Kakak.', 'Kucing di sekolah masih suka tidur di bangku?', 'Ajari aku memilah sampah dong.', 'Magi itu lucu banget, daunnya hijau.', 'Kalau sekolah Kakak menang, kita rayakan ya.', 'Aku gambar pohon di buku tulisku.', 'Besok aku bantu siram tanaman teras.'], cuaca: 'Hujan bikin genangan, seru buat lompat tapi jangan kotor ya.' }),
  npc({ id: 'raka', nama: 'Raka', peran: 'Teman sekelas, sporty dan jahil', peta: 'halaman', x: 8, y: 8, warna: '#f0803c', sahabat: true, suka: ['gorengan', 'buah_potong', 'kaleng_minuman'], tidakSuka: ['kertas_bekas', 'tisu_bekas'], sapa: ['Eh, anak baru. Aku bukan jahil, cuma kadang lupa buang sampah.', 'Lari pagi keliling lapangan itu enak banget.', 'Gorengan kantin masih yang terbaik.', 'Kalau ada sampah di lapangan, pungut bareng yuk.', 'Sepedamu keren, kapan gowes bareng?', 'Aku lagi latihan buat lomba lari antar kelas.', 'Tong kuning itu buat plastik kan? Aku mulai hafal.', 'Tim kita pasti bisa, santai aja tapi serius.'], cuaca: 'Cuaca begini enaknya tetap gerak, jangan mager.' }),
  npc({ id: 'nadia', nama: 'Nadia', peran: 'Ketua kelas dan OSIS', peta: 'kelas', x: 7, y: 6, warna: '#2a62a3', hijab: '#f4f1ea', sahabat: true, suka: ['kerajinan_kertas', 'poster_kampanye', 'buah_potong'], tidakSuka: ['sachet_plastik', 'sedotan_plastik'], sapa: ['Daftar tugas hari ini sudah kususun rapi.', 'Kebijakan tumbler itu langkah kecil yang besar.', 'Jadwal piket hijau jangan sampai bentrok ya.', 'Kamu sudah cek papan pengumuman?', 'Rapat tim jangan telat, catatannya penting.', 'Kelas kita harus jadi contoh kelas bersih.', 'Aku suka data yang jelas, bukan kira-kira.', 'Terima kasih sudah bantu bagi tugas kemarin.'], cuaca: 'Cuaca apa pun, jadwal tetap jalan. Kita atur saja.' }),
  npc({ id: 'sari', nama: 'Sari', peran: 'Teman sekelas, pencinta tanaman', peta: 'kebun', x: 8, y: 7, warna: '#2f8f46', hijab: '#a4e06a', sahabat: true, suka: ['bibit_selada', 'kompos', 'buah_potong'], tidakSuka: ['gelas_plastik', 'sachet_plastik'], sapa: ['Kangkung di petak itu tumbuh cepat ya.', 'Tanaman juga senang kalau disapa pagi hari.', 'Kompos yang matang baunya seperti tanah hutan.', 'Aku simpan bibit selada buat petak hidro.', 'Duduk di bangku kebun itu menenangkan.', 'Daun kering jangan dibakar, jadi kompos saja.', 'Tumblerku sekarang selalu kubawa.', 'Kebun rahasia kecilku di pojok itu, jangan bilang siapa-siapa.'], cuaca: 'Hujan itu hadiah buat kebun, asal salurannya lancar.' }),
  npc({ id: 'kevin', nama: 'Kevin', peran: 'Teman sekelas, suka teknologi dan data', peta: 'sekretariat', x: 12, y: 4, warna: '#6a3b8f', sahabat: true, suka: ['kerajinan_kertas', 'kaleng_minuman', 'buah_potong'], tidakSuka: ['baterai_bekas', 'lampu_neon_bekas'], sapa: ['Data tagihan listrik sekolah menarik banget.', 'Lampu menyala di kelas kosong itu pemborosan.', 'Patroli hemat itu seperti berburu titik boros.', 'Sensor lampu bisa kita buat prototipenya.', 'Aku catat semua hasil patroli di tabel.', 'Komputer standby tetap memakai listrik, lho.', 'Denah lama sekolah ini penuh tanda silang.', 'Angka tidak bohong, asal dicatat jujur.'], cuaca: 'Cuaca panas bikin AC kerja keras. Pintu harus ditutup.' }),
  npc({ id: 'ayu', nama: 'Ayu', peran: 'Pengurus mading', peta: 'kelas', x: 20, y: 6, warna: '#e56b9a', sahabat: true, suka: ['poster_kampanye', 'kerajinan_kertas', 'buah_potong'], tidakSuka: ['tisu_bekas', 'sachet_plastik'], sapa: ['Mading hijau minggu ini temanya kebun sekolah.', 'Poster yang bagus itu singkat dan jelas.', 'Konten pertama kita harus jujur, bukan pamer.', 'Wawancara Bu Tini kemarin seru banget.', 'Foto sebelum dan sesudah itu bukti paling kuat.', 'Bazar nanti booth kita harus paling rapi.', 'Kostum daur ulangmu mau tema apa?', 'Cerita kecil bisa menggerakkan banyak orang.'], cuaca: 'Cahaya hari ini bagus buat foto mading.' }),
  npc({ id: 'bimo', nama: 'Bimo', peran: 'Teman sekelas yang skeptis', peta: 'halaman', x: 22, y: 10, warna: '#4a4a6a', sahabat: true, suka: ['gorengan', 'buah_potong', 'kaleng_minuman'], tidakSuka: ['poster_kampanye', 'kertas_bekas'], sapa: ['Ngapain repot-repot? Besok juga kotor lagi.', 'Hmm, lapangan hari ini lebih bersih dari biasanya.', 'Aku cuma lewat, bukan ikut-ikutan ya.', 'Tong lima warna itu... sebenarnya masuk akal.', 'Di rumahku kalau hujan air suka masuk gang.', 'Kalian serius banget soal saluran air.', 'Oke, satu sampah kupungut. Satu saja.', 'Jangan bilang siapa-siapa aku bantu kemarin.'], cuaca: 'Kalau hujan deras, gang rumahku yang paling repot.' }),
  npc({ id: 'bu_ratna', nama: 'Bu Ratna', peran: 'Guru Biologi, pembina Tim Adiwiyata', peta: 'kelas', x: 26, y: 11, warna: '#235c3a', hijab: '#d8f2a0', suka: ['kompos', 'selada', 'buah_potong'], tidakSuka: ['sachet_plastik', 'baterai_bekas'], sapa: ['Ibu perhatikan kamu rajin bawa tumbler.', 'Kerja tim hijau itu seru, kadang capek, hasilnya kelihatan.', 'Pelajaran biologi paling enak sambil lihat kebun.', 'Rapor hijau itu cermin, bukan hukuman.', 'Fakta dulu, baru kesimpulan. Itu sikap ilmiah.', 'Kalian sudah jauh berkembang sejak hari pertama.', 'Jangan takut bertanya, itu awal belajar.', 'Adiwiyata itu kebiasaan, bukan lomba semata.'], cuaca: 'Cuaca berubah, tanaman menyesuaikan. Kita juga.' }),
  npc({ id: 'pak_kepsek', nama: 'Pak Kepsek', peran: 'Kepala sekolah', peta: 'kelas', x: 4, y: 12, warna: '#16324f', suka: ['kerajinan_kertas', 'buah_potong', 'poster_kampanye'], tidakSuka: ['gelas_plastik', 'sachet_plastik'], sapa: ['Anggaran terbatas, jadi prioritas harus jelas.', 'Kebijakan yang baik itu yang bisa dijalankan.', 'Saya dukung tim ini, buktikan dengan data.', 'Sekolah bersih itu wajah kita bersama.', 'Proposal kalian saya baca dengan teliti.', 'Dukungan guru dan siswa itu kunci.', 'Jangan boros, tapi jangan takut berinovasi.', 'Hari penilaian bukan akhir, ini awal kebiasaan.'], cuaca: 'Hujan atau cerah, sekolah tetap harus siap.' }),
  npc({ id: 'pak_sarpras', nama: 'Pak Sarpras', peran: 'Staf sarana dan prasarana', peta: 'halaman', x: 15, y: 14, warna: '#8a5a36', suka: ['gorengan', 'buah_potong', 'kompos'], tidakSuka: ['baterai_bekas', 'lampu_neon_bekas'], sapa: ['Rumah kaca itu dulu ramai, Nak.', 'Kuncinya dibagi dua biar tidak hilang. Eh, dua-duanya hilang.', 'Kran bocor kecil saja, airnya banyak kalau dibiarkan.', 'Bapak bangga lihat halaman makin rapi.', 'Saluran air itu urat nadi sekolah.', 'Bangku taman itu saksi banyak cerita.', 'Kalau ada yang rusak, lapor Bapak ya.', 'Pohon besar di halaman itu ditanam alumni dulu.'], cuaca: 'Kalau hujan, Bapak cek saluran paling dulu.' }),
  npc({ id: 'bu_tini', nama: 'Bu Tini', peran: 'Pengelola kantin', peta: 'kantin', x: 6, y: 4, warna: '#c63b3b', hijab: '#ffe9a8', suka: ['selada', 'tomat', 'cabai'], tidakSuka: ['gelas_plastik', 'sachet_plastik'], sapa: ['Gelas plastik itu murah. Kalau ganti pakai ulang, siapa yang nyuci?', 'Sayur segar dari kebun sekolah Ibu mau beli.', 'Nasi uduk hari ini sambalnya pas.', 'Tumbler kamu Ibu isi ulang, murah saja.', 'Kantin bersih itu rezeki juga, Nak.', 'Gorengan baru matang, masih hangat.', 'Ibu sendirian di kantin, jadi atur antre ya.', 'Kalau kantin tanpa plastik, Ibu butuh bantuan awal.'], cuaca: 'Cuaca panas, es teh paling laris. Pakai tumbler ya.' }),
  npc({ id: 'bu_yuni', nama: 'Bu Yuni', peran: 'Pengurus koperasi', peta: 'kantin', x: 18, y: 4, warna: '#2a62a3', hijab: '#9ad9f2', suka: ['kerajinan_kertas', 'kompos', 'buah_potong'], tidakSuka: ['tisu_bekas', 'sedotan_plastik'], sapa: ['Harga di koperasi Ibu catat rapi semua.', 'Bibit selada stoknya tinggal sedikit.', 'Poin Hijau bisa ditukar voucher kantin.', 'Bandul timbangan baru ada di rak itu.', 'Kerajinan kertasmu Ibu beli harga wajar.', 'Aksesori baru sudah Ibu pajang.', 'Belanja bijak itu juga peduli lingkungan.', 'Kompos dan media tanam siap di rak bawah.'], cuaca: 'Hujan bikin rak depan lembap, Ibu pindah stok dulu.' }),
  npc({ id: 'pak_joko', nama: 'Pak Joko', peran: 'Pengelola bank sampah', peta: 'bank', x: 10, y: 4, warna: '#f0803c', suka: ['kaleng_minuman', 'botol_plastik', 'gorengan'], tidakSuka: ['sachet_plastik', 'tisu_bekas'], sapa: ['Timbangan ini tidak pernah bohong. Cuma bandulnya, itu cerita panjang.', 'Harga minggu ini Bapak tempel di papan.', 'Residu tidak Bapak terima, itu bukan daur ulang.', 'Baterai bekas masuk Kotak B3 ya, jangan dicampur.', 'Menabung di bank sampah itu pelan tapi pasti.', 'Kardus kering harganya lebih bagus.', 'Warga sekitar mulai ikut memilah, senang Bapak.', 'Setor rutin lebih baik daripada sekali banyak.'], cuaca: 'Hujan, kardus harus tetap kering ya.' }),
  npc({ id: 'bu_sulastri', nama: 'Bu Sulastri', peran: 'Ketua Tim Penilai', peta: 'halaman', x: 14, y: 6, warna: '#6a3b8f', hijab: '#f4f1ea', suka: ['buah_potong', 'kerajinan_kertas', 'selada'], tidakSuka: ['sachet_plastik', 'gelas_plastik'], sapa: ['Kami menilai kebiasaan, bukan sekadar pajangan.', 'Ceritakan prosesnya, bukan hanya hasilnya.', 'Data yang jujur lebih meyakinkan daripada angka besar.', 'Siswa yang bisa menjelaskan itu tanda budaya hidup.', 'Sekolah ini terasa dirawat bersama.', 'Terima kasih sambutannya yang hangat.', 'Kami catat semua pos dengan teliti.', 'Semoga kebiasaan baik ini berlanjut.'], cuaca: 'Cuaca hari penilaian cerah, semoga lancar.' }),
  npc({ id: 'kak_laras', nama: 'Kak Laras', peran: 'Alumni, anggota Tim Penilai', peta: 'kebun', x: 20, y: 8, warna: '#235c3a', hijab: '#d8f2a0', suka: ['bibit_selada', 'kompos', 'buah_potong'], tidakSuka: ['gelas_plastik', 'sachet_plastik'], sapa: ['Rumah kaca ini menyimpan banyak kenangan.', 'Jurnal hijau itu kutulis untuk yang datang sesudahku.', 'Adiwiyata itu bukan lomba, tapi kebiasaan.', 'Bank benih ini warisan untuk adik kelas.', 'Kamu menemukan kuncinya. Berarti sekolah sudah siap.', 'Dulu kami juga mulai dari hal kecil.', 'Presentasikan jurnal itu dengan bangga ya.', 'Terima kasih sudah merawat tempat ini.'], cuaca: 'Di rumah kaca, hujan terdengar seperti musik.' }),
]
export const npcById = (id: string) => NPC.find((n) => n.id === id)

// Cerita Sahabat hati 3/6/9 (PDF Bagian 4): tiap event minimal 8 baris
// dialog dan 1 pilihan bercabang. Awalan "N:" tokoh, "K:" kamu.
export interface CeritaSahabat {
  hati: number; judul: string; baris: string[]
  pilihan: { teks: string; balas: string; mood: number; rel: number }[]
}
const cs = (hati: number, judul: string, baris: string[], pilihan: CeritaSahabat['pilihan']): CeritaSahabat =>
  ({ hati, judul, baris, pilihan })
export const CERITA_SAHABAT: Record<string, CeritaSahabat[]> = {
  raka: [
    cs(3, 'Kebiasaan Raka', [
      'N: Eh, jangan lihat-lihat. Aku cuma lagi cari tong.',
      'K: Bungkus gorenganmu nyangkut di semak, Ka.',
      'N: Iya... kebiasaanku jelek. Makan sambil jalan, bungkusnya lupa.',
      'K: Lupa atau malas jalan ke tong kuning?',
      'N: Dua-duanya. Tongnya jauh dari lapangan, tahu.',
      'K: Tong terdekat sepuluh langkah. Kita hitung bareng?',
      'N: Oke oke, aku kalah. Mulai hari ini bungkus masuk tas dulu.',
      'K: Itu langkah pertama. Tim hijau butuh pelari sepertimu.',
      'N: Kalau aku lupa lagi, tegur saja. Jangan sungkan.',
    ], [
      { teks: 'Siap, aku tegur dengan santai.', balas: 'Raka tertawa dan memungut bungkusnya sendiri. Relasi naik.', mood: 3, rel: 3 },
      { teks: 'Kita lomba pungut sampah tiap istirahat.', balas: 'Mata Raka berbinar. Lomba adalah bahasa favoritnya.', mood: 4, rel: 2 },
    ]),
    cs(6, 'Plogging Bareng', [
      'N: Pagi ini kita plogging. Lari santai sambil pungut sampah.',
      'K: Kantongnya sudah kubawa dua. Satu organik, satu anorganik.',
      'N: Dulu aku yang buang, sekarang aku yang pungut. Lucu ya.',
      'K: Berubah itu memang mulai dari malu sedikit.',
      'N: Lapangan bersih, napas enak. Kenapa baru sekarang kulakukan?',
      'K: Karena sekarang ada temannya. Sendiri memang berat.',
      'N: Besok ajak Bimo. Dia pasti bilang ngapain repot.',
      'K: Biar dia lihat dulu. Contoh lebih keras dari ceramah.',
      'N: Setuju. Lari lagi, sampah terakhir di pojok itu milikku.',
    ], [
      { teks: 'Ajak Bimo besok pagi.', balas: 'Raka mengangguk semangat. Rencana plogging bertiga dibuat.', mood: 4, rel: 3 },
      { teks: 'Fokus berdua dulu sampai rutin.', balas: 'Raka setuju. Rutinitas kecil lebih penting dari ramai sesaat.', mood: 3, rel: 3 },
    ]),
    cs(9, 'Duta Hijau Raka', [
      'N: Tadi aku menegur adik kelas buang botol sembarangan.',
      'K: Serius? Raka yang dulu ceroboh sekarang menegur orang?',
      'N: Kujelaskan tong kuning buat plastik. Dia menurut, lho.',
      'K: Kamu sudah jadi Duta Hijau beneran, Ka.',
      'N: Jangan lebay. Aku cuma tidak mau lapangan kotor lagi.',
      'K: Itu namanya peduli. Bu Ratna pasti bangga.',
      'N: Kalau tim penilai tanya, aku berani cerita prosesku.',
      'K: Cerita jujur itu bukti paling kuat.',
      'N: Makasih sudah tidak menyerah menegurku dulu.',
    ], [
      { teks: 'Kamu yang berubah sendiri, Ka.', balas: 'Raka tersenyum bangga. Duta Hijau Raka resmi.', mood: 5, rel: 3 },
      { teks: 'Latihan cerita buat hari penilaian yuk.', balas: 'Raka berlatih bercerita dengan percaya diri.', mood: 4, rel: 3 },
    ]),
  ],
  nadia: [
    cs(3, 'Daftar yang Menumpuk', [
      'N: Daftar tugasku hari ini ada dua belas. Dua belas.',
      'K: Itu daftar tugas tim atau daftar belanja, Nad?',
      'N: Semua penting. Jadwal piket, rapat, mading, lomba kelas.',
      'K: Kamu kerjakan semua sendiri?',
      'N: Kalau dibagi, hasilnya tidak serapi mauku.',
      'K: Tapi kamu yang kelelahan. Tim ini bukan cuma kamu.',
      'N: Aku takut kalau lepas kendali, semuanya berantakan.',
      'K: Kita coba bagi dua tugas dulu. Aku yang pegang.',
      'N: ...Baik. Dua tugas. Tapi laporkan hasilnya ya.',
    ], [
      { teks: 'Siap, kulaporkan sore ini.', balas: 'Nadia menyerahkan dua tugas dengan lega.', mood: 3, rel: 3 },
      { teks: 'Istirahat dulu, baru bagi tugas.', balas: 'Nadia duduk dan minum. Bahunya turun, lebih santai.', mood: 4, rel: 2 },
    ]),
    cs(6, 'Berbagi Tugas', [
      'N: Tugas minggu ini sudah kubagi ke enam orang.',
      'K: Dan hasilnya?',
      'N: Rapi. Bahkan Ayu selesai lebih cepat dariku.',
      'K: Ternyata percaya itu tidak menakutkan ya.',
      'N: Aku juga bisa tidur lebih awal. Kepala lebih ringan.',
      'K: Ketua kelas yang sehat membuat tim sehat.',
      'N: OSIS bahkan memberi hibah untuk Dana Hijau kita.',
      'K: Karena proposalmu jelas dan timnya kompak.',
      'N: Terima kasih sudah memaksaku berbagi beban.',
    ], [
      { teks: 'Rayakan kecil-kecilan di kantin.', balas: 'Tim merayakan dengan buah potong. Nadia tertawa lepas.', mood: 5, rel: 3 },
      { teks: 'Susun jadwal piket berikutnya bareng.', balas: 'Jadwal baru tersusun tanpa bentrok.', mood: 3, rel: 3 },
    ]),
    cs(9, 'Pidato Apel', [
      'N: Besok aku pidato di apel. Tiga menit saja.',
      'K: Tiga menit Nadia biasanya jadi sepuluh.',
      'N: Kali ini singkat. Isinya terima kasih ke seluruh tim.',
      'K: Bukan cuma laporan angka?',
      'N: Angka penting, tapi orang-orangnya lebih penting.',
      'K: Itu pidato terbaik yang akan kudengar.',
      'N: Kalau aku gugup, lihat ke arahmu ya.',
      'K: Aku di barisan depan. Angkat jempol untukmu.',
      'N: Siap. Tim hijau, kita tunjukkan hasil kerja bersama.',
    ], [
      { teks: 'Latihan pidato sekali lagi.', balas: 'Pidato Nadia lancar dan hangat.', mood: 4, rel: 3 },
      { teks: 'Kamu pasti bisa, Nad.', balas: 'Nadia tersenyum percaya diri.', mood: 4, rel: 2 },
    ]),
  ],
  sari: [
    cs(3, 'Tumbler untuk Sari', [
      'N: Tumbler ini sekarang selalu ada di tasku.',
      'K: Stiker daunnya lucu. Buatanmu?',
      'N: Iya. Biar aku ingat isi ulang, bukan beli botol.',
      'K: Bu Tini sampai hafal pesanan isi ulangmu.',
      'N: Dulu aku malu bawa tumbler, takut dibilang ribet.',
      'K: Sekarang justru teman-teman ikut bawa.',
      'N: Contoh kecil memang menular ya.',
      'K: Kamu contohnya, Sari.',
      'N: Terima kasih sudah memberiku tumbler pertama itu.',
    ], [
      { teks: 'Ajak kelas isi ulang bareng.', balas: 'Antrean isi ulang di kantin makin panjang, Bu Tini senang.', mood: 4, rel: 3 },
      { teks: 'Foto tumbler untuk mading Ayu.', balas: 'Foto tumbler Sari jadi bintang mading hijau.', mood: 3, rel: 3 },
    ]),
    cs(6, 'Kebun Rahasia', [
      'N: Ikut aku ke pojok kebun. Jangan bilang siapa-siapa.',
      'K: Wah, jahe, kunyit, mint. Ini kebun rahasia itu?',
      'N: Kutanam diam-diam sejak awal semester.',
      'K: Kenapa dirahasiakan? Ini bagus sekali.',
      'N: Takut dianggap sok rajin. Aku pendiam, ingat?',
      'K: Taman toga ini justru bukti kepedulianmu.',
      'N: Kalau tim setuju, pojok ini jadi taman toga resmi.',
      'K: Bu Ratna pasti setuju. Kamu yang merawatnya.',
      'N: Baik. Rahasia ini sekarang jadi milik tim.',
    ], [
      { teks: 'Usulkan ke Bu Ratna hari ini.', balas: 'Bu Ratna menyetujui taman toga Sari.', mood: 5, rel: 3 },
      { teks: 'Rawat bareng tiap pagi dulu.', balas: 'Pojok kebun makin rapi dan harum mint.', mood: 4, rel: 3 },
    ]),
    cs(9, 'Bibit Pertama', [
      'N: Lihat, bibit selada pertamaku tumbuh sehat.',
      'K: Daunnya lebar. Kamu rawat dengan sabar.',
      'N: Dulu aku kira tanganku tidak cocok menanam.',
      'K: Ternyata cocok sekali.',
      'N: Benihnya kusimpan untuk musim berikutnya.',
      'K: Bank benih kecil versi Sari.',
      'N: Kalau rumah kaca terbuka, benih ini kutitip di sana.',
      'K: Kak Laras pasti senang mendengarnya.',
      'N: Tanaman mengajarkanku sabar. Terima kasih, ya.',
    ], [
      { teks: 'Panen bareng untuk kantin.', balas: 'Selada Sari dibeli Bu Tini dengan harga penuh.', mood: 5, rel: 3 },
      { teks: 'Simpan benih di amplop labeled.', balas: 'Amplop benih Sari tersimpan rapi di sekretariat.', mood: 3, rel: 3 },
    ]),
  ],
  kevin: [
    cs(3, 'Data Tagihan', [
      'N: Lihat grafik ini. Tagihan listrik naik tiap bulan.',
      'K: Penyebab terbesarnya apa, Kev?',
      'N: Lampu dan AC menyala di ruangan kosong.',
      'K: Itu yang kita temukan saat patroli.',
      'N: Data tidak bohong. Sekarang kita punya bukti.',
      'K: Bukti ini buat Pak Kepsek?',
      'N: Iya. Kebijakan hemat energi butuh angka.',
      'K: Kamu memang penjaga data tim ini.',
      'N: Dan kamu yang berani menyampaikannya.',
    ], [
      { teks: 'Susun presentasi satu halaman.', balas: 'Presentasi Kevin jelas dan meyakinkan.', mood: 3, rel: 3 },
      { teks: 'Patroli lagi untuk data baru.', balas: 'Data patroli terbaru makin lengkap.', mood: 3, rel: 2 },
    ]),
    cs(6, 'Gadget Hemat', [
      'N: Semua komputer sekretariat sudah mode hemat energi.',
      'K: Standby semalaman itu boros ya?',
      'N: Kecil per alat, besar kalau dikalikan banyak.',
      'K: Seperti sampah plastik, kecil-kecil menumpuk.',
      'N: Tepat. Sistem yang baik menghemat tanpa terasa.',
      'K: Harga lampu LED juga bisa lebih murah katamu?',
      'N: Aku kenal toko yang memberi diskon untuk sekolah.',
      'K: Kabar bagus buat Papan Rencana.',
      'N: Teknologi harus melayani lingkungan, bukan sebaliknya.',
    ], [
      { teks: 'Catat penghematannya di jurnal.', balas: 'Catatan Kevin masuk laporan tim.', mood: 3, rel: 3 },
      { teks: 'Ajari teman mengatur mode hemat.', balas: 'Kelas informatika jadi sesi hemat energi.', mood: 4, rel: 2 },
    ]),
    cs(9, 'Sensor Lampu', [
      'N: Prototipe sensor lampuku berhasil. Lihat ini.',
      'K: Lampu mati sendiri saat ruangan kosong.',
      'N: Dan menyala saat ada gerakan. Sederhana tapi bekerja.',
      'K: Bu Ratna harus lihat ini.',
      'N: Beliau minta aku presentasi di kelas.',
      'K: Dari data tagihan jadi alat nyata. Keren, Kev.',
      'N: Tim penilai pasti tertarik pos sarana kita.',
      'K: Kamu buktikan siswa bisa berinovasi.',
      'N: Terima kasih sudah percaya pada data dan ideku.',
    ], [
      { teks: 'Uji sensor di koridor kelas.', balas: 'Sensor bekerja baik di koridor.', mood: 4, rel: 3 },
      { teks: 'Foto prototipe untuk mading.', balas: 'Ayu memotret prototipe Kevin untuk mading.', mood: 3, rel: 3 },
    ]),
  ],
  ayu: [
    cs(3, 'Mading Hijau', [
      'N: Mading hijau minggu ini temanya kebun sekolah.',
      'K: Foto sebelum dan sesudahnya kuat sekali.',
      'N: Orang percaya bukti visual, bukan slogan.',
      'K: Siswa lain mulai membaca dan bertanya.',
      'N: Itu tujuanku. Mading bukan pajangan.',
      'K: Plester pipi ini hadiah untukku?',
      'N: Iya, tanda kamu bagian dari tim konten.',
      'K: Kupakai dengan bangga.',
      'N: Minggu depan temanya tong lima bak. Siap?',
    ], [
      { teks: 'Siap, aku bantu foto tongnya.', balas: 'Foto tong lima bak jadi materi mading berikutnya.', mood: 4, rel: 3 },
      { teks: 'Wawancara Pak Sarpras untuk mading.', balas: 'Cerita Pak Sarpras membuat mading makin hidup.', mood: 4, rel: 2 },
    ]),
    cs(6, 'Konten Pertama', [
      'N: Konten pertama kita ditonton banyak siswa.',
      'K: Komentarnya positif dan sopan.',
      'N: Karena isinya jujur, bukan pamer.',
      'K: Kita tunjukkan proses memilah yang sebenarnya.',
      'N: Termasuk bagian salah tong lalu diperbaiki.',
      'K: Kejujuran itu yang membuat orang percaya.',
      'N: Poster berikutnya cukup satu kertas bekas, hemat.',
      'K: Kreativitasmu makin efisien, Yu.',
      'N: Konten bagus dan ramah lingkungan, dua-duanya bisa.',
    ], [
      { teks: 'Buat konten kebun berikutnya.', balas: 'Konten kebun Sari dan Ayu jadi favorit.', mood: 4, rel: 3 },
      { teks: 'Balas komentar dengan sopan.', balas: 'Kolom komentar jadi ruang diskusi sehat.', mood: 3, rel: 2 },
    ]),
    cs(9, 'Video Kampanye', [
      'N: Video kampanye tim selesai. Tiga menit saja.',
      'K: Sederhana tapi menyentuh.',
      'N: Semua nama ada di kredit akhir.',
      'K: Termasuk Pak Joko dan Bu Tini?',
      'N: Tentu. Mereka bagian dari cerita ini.',
      'K: Tim penilai harus menonton ini.',
      'N: Bazar nanti booth kita juga akan ramai.',
      'K: Penjualan bazar bisa naik karena promosimu.',
      'N: Cerita kecil bisa menggerakkan banyak orang.',
    ], [
      { teks: 'Putar video di apel Senin.', balas: 'Seluruh sekolah menonton dengan antusias.', mood: 5, rel: 3 },
      { teks: 'Simpan salinan untuk arsip tim.', balas: 'Video tersimpan rapi di arsip sekretariat.', mood: 3, rel: 3 },
    ]),
  ],
  bimo: [
    cs(3, 'Ngapain Repot?', [
      'N: Ngapain repot-repot? Besok juga kotor lagi.',
      'K: Kemarin lapangan bersih sampai sore, Bim.',
      'N: Kebetulan saja itu.',
      'K: Atau karena semua mulai membuang pada tempatnya?',
      'N: Hmm. Tong lima warna itu sebenarnya masuk akal.',
      'K: Plastik kuning, kertas biru. Gampang diingat.',
      'N: Aku cuma lewat. Bukan ikut-ikutan ya.',
      'K: Lewat sambil pungut satu sampah juga boleh.',
      'N: Satu saja. Jangan bilang siapa-siapa.',
    ], [
      { teks: 'Rahasiamu aman, Bim.', balas: 'Bimo memungut satu botol dan memasukkannya ke tong kuning.', mood: 3, rel: 3 },
      { teks: 'Satu hari satu sampah, sepakat?', balas: 'Bimo mengangguk pelan. Kesepakatan kecil dibuat.', mood: 3, rel: 2 },
    ]),
    cs(6, 'Alasan Bimo', [
      'N: Rumahku di gang rendah. Kalau hujan deras, air masuk.',
      'K: Karena saluran tersumbat sampah?',
      'N: Iya. Botol dan sachet menumpuk di mulut saluran.',
      'K: Jadi kamu tahu persis akibat sampah sembarangan.',
      'N: Makanya aku skeptis. Capek membersihkan, kotor lagi.',
      'K: Tapi kalau semua memilah, saluran gangmu aman.',
      'N: Itu sebabnya aku mulai ikut. Bukan karena disuruh.',
      'K: Alasanmu kuat, Bim. Ceritakan ke tim?',
      'N: Nanti. Pelan-pelan saja aku berubah.',
    ], [
      { teks: 'Bersihkan saluran sekolah bareng.', balas: 'Saluran sekolah lancar, Bimo terlihat lega.', mood: 4, rel: 3 },
      { teks: 'Ceritamu penting untuk kampanye.', balas: 'Bimo setuju ceritanya ditulis Ayu tanpa nama gang.', mood: 4, rel: 3 },
    ]),
    cs(9, 'Bimo Bergabung', [
      'N: Aku resmi bergabung dengan tim. Tanpa disuruh.',
      'K: Selamat datang, Bimo. Kami menunggu momen ini.',
      'N: Aku yang paling rajin cek saluran sekarang.',
      'K: Dari skeptis jadi penjaga saluran.',
      'N: Gang rumahku tidak tergenang hujan kemarin.',
      'K: Bukti nyata kerja memilah dan membersihkan.',
      'N: Tim penilai boleh tanya aku. Aku berani jawab.',
      'K: Kamu Duta Hijau juga sekarang.',
      'N: Jangan lebay. Tapi... terima kasih sudah sabar.',
    ], [
      { teks: 'Rayakan dengan gorengan kantin.', balas: 'Bimo tertawa dan membuang bungkusnya ke tong kertas.', mood: 5, rel: 3 },
      { teks: 'Jaga pos saluran di hari penilaian.', balas: 'Bimo siap menjaga pos saluran.', mood: 4, rel: 3 },
    ]),
  ],
}

// --- 24 milestone ---
export interface MilestoneDef { id: string; komponen: number; judul: string; pemberi: string; bukaHari: number; langkah: string; hadiahPh: number }
export const MILESTONE: MilestoneDef[] = [
  { id: 'kb_visi_misi', komponen: 1, judul: 'Visi Misi Hijau', pemberi: 'Pak Kepsek', bukaHari: 2, langkah: 'Selesaikan Audit Awal (8 titik di sekolah), lalu dukungan minimal 2 dan temui Pak Kepsek', hadiahPh: 10 },
  { id: 'kb_tumbler', komponen: 1, judul: 'Aturan Tumbler dan Kotak Makan', pemberi: 'Nadia', bukaHari: 3, langkah: 'Bantu Sari punya tumbler, miliki tumbler dan kotak makan, tunjukkan 10 plastik ke Bu Tini, dukungan minimal 3', hadiahPh: 10 },
  { id: 'kb_piket_hijau', komponen: 1, judul: 'Piket Hijau', pemberi: 'Nadia', bukaHari: 4, langkah: 'Sidak kebersihan 2 kali dari papan pengumuman, dukungan minimal 3', hadiahPh: 10 },
  { id: 'kb_hemat_energi', komponen: 1, judul: 'Kebijakan Hemat Energi', pemberi: 'Kevin', bukaHari: 4, langkah: 'Patroli Hemat skor minimal 60, dukungan minimal 3', hadiahPh: 10 },
  { id: 'kb_kantin_sehat', komponen: 1, judul: 'Kantin Sehat Tanpa Plastik Sekali Pakai', pemberi: 'Bu Tini', bukaHari: 5, langkah: 'Tunjukkan 10 sampah plastik ke Bu Tini, milestone tumbler selesai, dukungan minimal 4', hadiahPh: 10 },
  { id: 'kb_dana_hijau', komponen: 1, judul: 'Dana Hijau Sekolah', pemberi: 'Pak Kepsek', bukaHari: 6, langkah: 'Visi misi selesai dan dukungan minimal 5', hadiahPh: 10 },
  { id: 'kr_plh_mulok', komponen: 2, judul: 'PLH Jadi Muatan Lokal', pemberi: 'Bu Ratna', bukaHari: 8, langkah: 'Baca 3 materi di perpustakaan dan lulus Kuis Hijau', hadiahPh: 10 },
  { id: 'kr_proyek_kompos', komponen: 2, judul: 'Proyek Kompos', pemberi: 'Bu Ratna', bukaHari: 9, langkah: 'Racik kompos skor minimal 60, ambil kompos, pakai di 1 petak', hadiahPh: 10 },
  { id: 'kr_proyek_hidroponik', komponen: 2, judul: 'Proyek Hidroponik', pemberi: 'Sari', bukaHari: 9, langkah: 'Buat modul hidroponik, pasang, tanam, lalu panen', hadiahPh: 10 },
  { id: 'kr_audit_energi', komponen: 2, judul: 'Audit Energi', pemberi: 'Kevin', bukaHari: 9, langkah: 'Patroli skor minimal 70 dan kuis benar minimal 2', hadiahPh: 10 },
  { id: 'kr_kampanye_media', komponen: 2, judul: 'Kampanye Media', pemberi: 'Ayu', bukaHari: 9, langkah: 'Buat poster kampanye dan tempel di mading kelas', hadiahPh: 10 },
  { id: 'kr_ekonomi_sirkular', komponen: 2, judul: 'Ekonomi Sirkular', pemberi: 'Bu Ratna', bukaHari: 16, langkah: 'Jual 10 sampah daur ulang di bank, tabungan minimal Rp 3.000, dan jawab benar kuis minimal 2', hadiahPh: 10 },
  { id: 'kg_jumat_bersih', komponen: 3, judul: 'Jumat Bersih Rutin', pemberi: 'Nadia', bukaHari: 5, langkah: 'Hadir 3 kali Jumat Bersih (tiba pagi hari Jumat)', hadiahPh: 10 },
  { id: 'kg_bank_sampah', komponen: 3, judul: 'Bank Sampah Aktif', pemberi: 'Pak Joko', bukaHari: 16, langkah: 'Setor di bank sampah pada 5 hari berbeda', hadiahPh: 15 },
  { id: 'kg_tanam_bersama', komponen: 3, judul: 'Aksi Tanam Bersama', pemberi: 'Sari', bukaHari: 17, langkah: 'Tanam 6 bibit dan siram pada 2 hari berbeda', hadiahPh: 10 },
  { id: 'kg_bazar_hijau', komponen: 3, judul: 'Bazar Hijau', pemberi: 'Ayu', bukaHari: 15, langkah: 'Jualan di bazar halaman hari Sabtu, total penjualan minimal Rp 50.000', hadiahPh: 15 },
  { id: 'kg_kerja_sama_warga', komponen: 3, judul: 'Kerja Sama Warga', pemberi: 'Pak Joko', bukaHari: 13, langkah: 'Ikut kerja bakti Sabtu dan Pilah Sampah skor minimal 70', hadiahPh: 10 },
  { id: 'kg_lomba_kelas', komponen: 3, judul: 'Lomba Kelas Terbersih', pemberi: 'Pak Kepsek', bukaHari: 15, langkah: 'Dinilai mulai hari 21: indikator kebersihan minimal 60 dan hijau minimal 40', hadiahPh: 20 },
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

export interface Soal { kat: string; q: string; opsi: string[]; jawab: number; jelas: string; tingkat: number }
const s = (kat: string, q: string, opsi: string[], jawab: number, jelas: string, tingkat = 0): Soal => ({ kat, q, opsi, jawab, jelas, tingkat: tingkat || (kat === 'hitung_energi' || kat === 'adiwiyata' ? 2 : 1) })
export const SOAL: Soal[] = [
  s('plh', 'Sisa sayur dan kulit buah termasuk sampah apa?', ['Organik', 'Anorganik', 'B3', 'Residu'], 0, 'Sisa makhluk hidup mudah terurai dan bisa dikomposkan.'),
  s('plh', 'Botol plastik bekas masuk tong apa di sekolah ini?', ['Organik hijau', 'B3 merah', 'Kertas biru', 'Anorganik kuning'], 3, 'Plastik adalah anorganik, tong kuning huruf A.'),
  s('plh', 'Baterai bekas harus dibuang ke mana?', ['Tong organik', 'Tong kertas', 'Kotak B3', 'Saluran air'], 2, 'Baterai mengandung bahan berbahaya, masuk B3.'),
  s('plh', 'Sachet plastik termasuk sampah apa?', ['Organik', 'Kertas', 'Anorganik', 'Residu'], 3, 'Sachet sulit didaur ulang, termasuk residu.'),
  s('plh', 'Kardus kering masuk tong apa?', ['Kertas biru', 'Organik hijau', 'Residu abu', 'B3 merah'], 0, 'Kardus adalah kertas, tong biru huruf K.'),
  s('plh', 'Apa manfaat lubang biopori?', ['Membuat sampah', 'Mengusir burung', 'Memanaskan tanah', 'Meresapkan air hujan'], 3, 'Biopori membantu air meresap dan mengurangi genangan.'),
  s('plh', 'Bahan cokelat untuk kompos contohnya?', ['Sisa sayur', 'Kulit pisang', 'Daun kering', 'Ampas teh basah'], 2, 'Daun kering kaya karbon, disebut bahan cokelat.'),
  s('plh', 'Membawa tumbler terutama mengurangi apa?', ['Sampah kertas', 'Sampah organik', 'Sampah B3', 'Sampah plastik sekali pakai'], 3, 'Tumbler menggantikan botol dan gelas sekali pakai.'),
  s('plh', 'Hidroponik menanam dengan media utama apa?', ['Air bernutrisi', 'Pasir pantai', 'Batu besar', 'Tanah liat kering'], 0, 'Akar tanaman hidroponik mendapat nutrisi dari air.'),
  s('plh', 'Apa yang dilakukan saat melihat kran menetes?', ['Biarkan saja', 'Tutup dengan sampah', 'Buka lebih besar', 'Laporkan dan tutup rapat'], 3, 'Melapor cepat mencegah air terbuang.'),
  s('adiwiyata', 'Adiwiyata menekankan apa di sekolah?', ['Lomba semata', 'Pajangan saja', 'Hukuman berat', 'Kebiasaan peduli lingkungan'], 3, 'Adiwiyata adalah budaya dan kebiasaan warga sekolah.'),
  s('adiwiyata', 'Siapa yang terlibat menjaga sekolah hijau?', ['Hanya kepala sekolah', 'Hanya petugas kebersihan', 'Seluruh warga sekolah', 'Hanya tamu'], 2, 'Semua warga sekolah berperan.'),
  s('adiwiyata', 'Bank sampah berfungsi untuk apa?', ['Membakar sampah', 'Membuang B3', 'Menyimpan residu', 'Menabung sampah daur ulang'], 3, 'Sampah daur ulang ditimbang dan jadi tabungan.'),
  s('adiwiyata', 'Dana hijau sekolah sebaiknya dipakai untuk apa?', ['Sarana ramah lingkungan', 'Pesta pribadi', 'Membeli sampah', 'Tidak dipakai'], 0, 'Dana hijau untuk fasilitas dan kegiatan lingkungan.'),
  s('adiwiyata', 'Rapor hijau membantu tim untuk apa?', ['Menghukum siswa', 'Menutup kebun', 'Mengganti pelajaran', 'Melihat kemajuan dan kekurangan'], 3, 'Rapor adalah cermin untuk perbaikan.'),
  s('adiwiyata', 'Kebijakan tumbler termasuk komponen apa?', ['Kebijakan berwawasan lingkungan', 'Sarana saja', 'Tidak termasuk', 'Olahraga'], 0, 'Aturan sekolah adalah komponen kebijakan.'),
  s('matematika', 'Harga 4 botol plastik di bank Rp 300 per botol. Totalnya?', ['Rp 900', 'Rp 1.000', 'Rp 1.200', 'Rp 1.500'], 2, '4 x 300 = 1.200.'),
  s('matematika', 'Kebun punya 8 petak, 6 sudah ditanami. Sisa petak kosong?', ['1', '4', '3', '2'], 3, '8 - 6 = 2.'),
  s('matematika', 'Uang saku Rp 15.000, beli gorengan Rp 2.000 dan es teh tumbler Rp 2.500. Sisa?', ['Rp 9.500', 'Rp 10.000', 'Rp 10.500', 'Rp 11.000'], 2, '15.000 - 4.500 = 10.500.'),
  s('matematika', 'Skor pilah benar 16 dari 20. Persentasenya?', ['60%', '70%', '80%', '90%'], 2, '16/20 = 80%.'),
  s('bahasa', 'Kalimat ajakan yang sopan untuk poster adalah?', ['Buang sampah sembarangan!', 'Yuk, pilah sampah dari sekarang.', 'Jangan peduli lingkungan.', 'Sampah itu urusan orang lain.'], 1, 'Ajakan positif dan sopan lebih efektif.'),
  s('bahasa', 'Kata yang tepat: Kita harus menjaga ___ sekolah.', ['kebersihan', 'kotoran', 'kerusakan', 'kemalasan'], 0, 'Kebersihan adalah kata yang tepat.'),
  s('bahasa', 'Teks laporan hasil pengamatan harus berisi apa?', ['Karangan bebas', 'Iklan', 'Dongeng', 'Fakta hasil pengamatan'], 3, 'Laporan berisi fakta yang diamati.'),
  s('biologi', 'Fotosintesis membutuhkan apa?', ['Cahaya, air, karbon dioksida', 'Plastik dan kaca', 'Baterai', 'Sampah residu'], 0, 'Tumbuhan membuat makanan dari cahaya, air, dan CO2.'),
  s('biologi', 'Bagian tumbuhan yang menyerap air adalah?', ['Daun', 'Bunga', 'Akar', 'Buah'], 2, 'Akar menyerap air dan mineral.'),
  s('biologi', 'Pengurai dalam kompos contohnya?', ['Mikroorganisme', 'Plastik', 'Kaca', 'Logam'], 0, 'Mikroorganisme menguraikan bahan organik.'),
  s('fisika_kimia', 'Lampu LED umumnya bagaimana dibanding lampu pijar?', ['Lebih boros', 'Memakai air', 'Tidak menyala', 'Lebih hemat energi'], 3, 'LED mengubah lebih banyak listrik jadi cahaya.'),
  s('fisika_kimia', 'Air menguap lebih cepat saat?', ['Dingin dan lembap', 'Panas dan berangin', 'Di dalam botol tertutup', 'Malam gelap'], 1, 'Panas dan angin mempercepat penguapan.'),
  s('fisika_kimia', 'Satuan energi listrik yang ditagih adalah?', ['Liter', 'Kilogram', 'kWh', 'Meter'], 2, 'Tagihan listrik memakai kilowatt-jam.'),
  s('ekonomi_geografi', 'Harga bank sampah bisa berubah karena apa?', ['Permintaan dan pasokan', 'Warna tong', 'Nama siswa', 'Hari libur saja'], 0, 'Harga mengikuti pasar daur ulang.'),
  s('ekonomi_geografi', 'Menabung di bank sampah mengajarkan apa?', ['Boros', 'Mengelola uang dan sampah', 'Menghindari sekolah', 'Membuang residu'], 1, 'Tabungan dari sampah melatih pengelolaan.'),
  s('ekonomi_geografi', 'Sungai yang tersumbat sampah dapat menyebabkan?', ['Genangan dan banjir', 'Air makin jernih', 'Ikan bertambah', 'Tanah subur'], 0, 'Sumbatan menghambat aliran air.'),
  s('sosial', 'Gotong royong artinya?', ['Bekerja sendiri', 'Bersaing keras', 'Menunggu perintah', 'Bekerja bersama untuk tujuan bersama'], 3, 'Gotong royong adalah kerja bersama.'),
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
  // --- Tambahan Fase QA: total 100 soal, sebaran PDF Bagian 12,
  // kunci jawaban diverifikasi satu per satu ---
  s('plh', 'Daun kering yang jatuh di halaman sebaiknya masuk tong apa?', ['Kertas biru', 'Residu abu', 'Organik hijau', 'B3 merah'], 2, 'Daun kering adalah sampah organik dan bahan cokelat kompos.'),
  s('plh', 'Botol kaca bekas termasuk kelompok apa?', ['Organik', 'Kertas', 'Residu', 'Anorganik'], 3, 'Kaca adalah anorganik dan dapat didaur ulang.'),
  s('plh', 'Sedotan plastik sekali pakai termasuk apa?', ['Organik', 'Kertas', 'Residu', 'Anorganik bernilai jual'], 2, 'Sedotan plastik sulit didaur ulang sehingga termasuk residu.'),
  s('plh', 'Lampu neon bekas yang rusak harus masuk ke mana?', ['Tong organik', 'Tong kertas', 'Tong residu', 'Kotak B3'], 3, 'Lampu neon mengandung bahan berbahaya, masuk B3.'),
  s('plh', 'Kulit pisang paling tepat diolah menjadi apa?', ['Kompos', 'Plastik baru', 'Kaca', 'Baterai'], 0, 'Kulit pisang adalah bahan hijau untuk kompos.'),
  s('plh', 'Mengapa sampah kertas harus dijaga tetap kering?', ['Agar lebih berat', 'Agar mudah didaur ulang', 'Agar berubah jadi plastik', 'Agar tidak berwarna'], 1, 'Kertas kering dan bersih lebih mudah didaur ulang.'),
  s('adiwiyata', 'Komponen Adiwiyata yang mengatur aturan sekolah disebut apa?', ['Sarana', 'Kurikulum', 'Kebijakan berwawasan lingkungan', 'Kegiatan partisipatif'], 2, 'Aturan sekolah adalah komponen kebijakan.'),
  s('adiwiyata', 'Proyek kompos di pelajaran termasuk komponen apa?', ['Kebijakan', 'Sarana', 'Kegiatan warga saja', 'Kurikulum berbasis lingkungan'], 3, 'Proyek belajar lingkungan termasuk kurikulum.'),
  s('adiwiyata', 'Kerja bakti bersama warga termasuk komponen apa?', ['Kegiatan lingkungan berbasis partisipatif', 'Kebijakan', 'Kurikulum', 'Sarana'], 0, 'Kegiatan bersama warga adalah partisipatif.'),
  s('adiwiyata', 'Tong terpilah dan biopori termasuk komponen apa?', ['Kurikulum', 'Pengelolaan sarana pendukung ramah lingkungan', 'Kebijakan', 'Partisipatif'], 1, 'Fasilitas fisik termasuk komponen sarana.'),
  s('adiwiyata', 'Sikap terbaik saat tim penilai bertanya adalah apa?', ['Mengarang angka', 'Diam saja', 'Menjawab jujur sesuai bukti', 'Menyalahkan teman'], 2, 'Kejujuran dan bukti membuat penilaian meyakinkan.'),
  s('hitung_energi', 'Empat lampu 10 watt menyala 5 jam. Energi yang dipakai berapa?', ['50 Wh', '100 Wh', '150 Wh', '200 Wh'], 3, '4 x 10 watt x 5 jam = 200 Wh.'),
  s('hitung_energi', 'Kran menetes 1 liter per jam selama 24 jam membuang berapa air?', ['24 liter', '12 liter', '6 liter', '2 liter'], 0, '1 x 24 = 24 liter.'),
  s('hitung_energi', 'Mematikan lampu 20 watt selama 3 jam menghemat berapa?', ['20 Wh', '60 Wh', '23 Wh', '6 Wh'], 1, '20 watt x 3 jam = 60 Wh.'),
  s('hitung_energi', 'Pemakaian 100 kWh dengan tarif Rp 1.500 per kWh biayanya berapa?', ['Rp 15.000', 'Rp 100.000', 'Rp 150.000', 'Rp 1.500.000'], 2, '100 x 1.500 = 150.000.'),
  s('hitung_energi', 'Menyiram 8 petak, tiap petak 2 liter, butuh air berapa?', ['8 liter', '10 liter', '12 liter', '16 liter'], 3, '8 x 2 = 16 liter.'),
  s('hitung_energi', 'Komputer 100 watt dipakai 2 jam memakai energi berapa?', ['0,2 kWh', '2 kWh', '20 kWh', '200 kWh'], 0, '100 watt x 2 jam = 200 Wh = 0,2 kWh.'),
  s('ekonomi_geografi', 'Koperasi sekolah menjual bibit dan membeli apa dari siswa?', ['Residu', 'Kerajinan kertas', 'Sampah B3', 'Tisu bekas'], 1, 'Koperasi membeli kerajinan kertas dan hasil panen.'),
  s('ekonomi_geografi', 'Tabungan bank sampah bertambah saat siswa melakukan apa?', ['Membuang residu', 'Membeli plastik', 'Menjual sampah daur ulang', 'Membakar kardus'], 2, 'Setoran daur ulang menjadi tabungan.'),
  s('ekonomi_geografi', 'Daerah aliran sungai yang gundul berisiko mengalami apa?', ['Air makin jernih', 'Tanah makin subur', 'Tidak ada pengaruh', 'Erosi dan banjir'], 3, 'Tanpa pohon, tanah mudah tererosi dan air meluap.'),
  s('ekonomi_geografi', 'Harga kardus di bank sampah naik 10 persen dari Rp 500 menjadi berapa?', ['Rp 550', 'Rp 510', 'Rp 600', 'Rp 450'], 0, '500 x 1,1 = 550.'),
  s('ekonomi_geografi', 'Peta denah sekolah berguna untuk apa?', ['Menghias dinding saja', 'Mengetahui letak fasilitas', 'Mengganti jadwal', 'Menutup kebun'], 1, 'Denah menunjukkan letak ruangan dan fasilitas.'),
  s('ekonomi_geografi', 'Membeli sayur dari kebun sekolah mengurangi apa?', ['Kualitas sayur', 'Jarak tempuh makanan', 'Jumlah siswa', 'Harga buku'], 1, 'Sayur lokal menempuh jarak lebih pendek.'),
  s('matematika', 'Skor pilah 90 dari 100, PH yang didapat floor(skor/10) adalah berapa?', ['5', '10', '90', '9'], 3, '90 dibagi 10 sama dengan 9.'),
  s('matematika', 'Dana hijau Rp 750.000 dipakai membangun tong Rp 300.000. Sisa dana berapa?', ['Rp 450.000', 'Rp 400.000', 'Rp 500.000', 'Rp 1.050.000'], 0, '750.000 dikurangi 300.000 sama dengan 450.000.'),
  s('matematika', 'Panen selada 4 ikat per petak dari 6 petak hidro menghasilkan berapa ikat?', ['10', '24', '18', '30'], 1, '4 x 6 = 24 ikat.'),
  s('bahasa', 'Kalimat poster yang paling jelas adalah apa?', ['Sampah itu pokoknya begitu', 'Ayo ayo ayo', 'Pilah sampah: organik, anorganik, kertas, residu, B3', 'Jangan tanya kenapa'], 2, 'Poster yang jelas menyebut tindakan dan kategorinya.'),
  s('bahasa', 'Kata baku dari kata aktivitas memilah sampah adalah apa?', ['Menyampah', 'Memilah-milah saja', 'Pilah-pilahan', 'Pemilahan'], 3, 'Bentuk kata benda bakunya adalah pemilahan.'),
  s('bahasa', 'Dalam wawancara, pertanyaan terbuka yang baik contohnya apa?', ['Bagaimana cara Bu Tini mengurangi plastik?', 'Bu Tini suka plastik, ya?', 'Kantin ini jelek, kan?', 'Tidak usah dijawab'], 0, 'Pertanyaan terbuka mengundang penjelasan.'),
  s('bahasa', 'Sinonim kata lestari adalah apa?', ['Rusak', 'Berkelanjutan', 'Sementara', 'Mahal'], 1, 'Lestari berarti terjaga dan berkelanjutan.'),
  s('biologi', 'Tanaman cabai dan tomat dipanen bagian apa?', ['Akar', 'Buah', 'Kulit batang', 'Bunga saja'], 1, 'Cabai dan tomat dipanen buahnya.'),
  s('biologi', 'Hewan yang membantu penyerbukan bunga di taman adalah apa?', ['Nyamuk', 'Lalat rumah', 'Lebah dan kupu-kupu', 'Kecoa'], 2, 'Lebah dan kupu-kupu membantu penyerbukan.'),
  s('biologi', 'Jamur dan bakteri dalam kompos berperan sebagai apa?', ['Produsen plastik', 'Pengurai bahan organik', 'Penyerap kaca', 'Pembuat baterai'], 1, 'Mikroorganisme menguraikan bahan organik.'),
  s('biologi', 'Daun yang layu karena kekurangan air menunjukkan tanaman perlu apa?', ['Disiram', 'Diberi plastik', 'Dipotong semua', 'Ditutup rapat'], 0, 'Tanaman layu umumnya membutuhkan air.'),
  s('fisika_kimia', 'Panas matahari yang mengeringkan jemuran adalah perpindahan kalor secara apa?', ['Konduksi', 'Radiasi', 'Konveksi air', 'Isolasi'], 1, 'Panas matahari sampai ke bumi melalui radiasi.'),
  s('fisika_kimia', 'Es teh di tumbler logam terasa dingin di tangan karena logam bersifat apa?', ['Isolator sempurna', 'Tidak menghantar panas', 'Penghantar panas', 'Pembuat dingin'], 2, 'Logam menghantarkan panas dengan baik.'),
  s('fisika_kimia', 'Air hujan yang meresap ke tanah disebut proses apa?', ['Penguapan', 'Pengembunan', 'Pembekuan', 'Infiltrasi'], 3, 'Masuknya air ke dalam tanah disebut infiltrasi.'),
  s('fisika_kimia', 'Baterai bekas berbahaya karena mengandung apa?', ['Bahan kimia berbahaya', 'Air bersih', 'Gula', 'Pasir'], 0, 'Baterai mengandung bahan kimia yang berbahaya bagi lingkungan.'),
  s('sosial', 'Aturan piket kelas dibuat agar apa?', ['Satu orang bekerja terus', 'Tanggung jawab terbagi adil', 'Kelas makin kotor', 'Tidak ada yang peduli'], 1, 'Piket membagi tanggung jawab secara adil.'),
  s('sosial', 'Sejarah sekolah dapat dipelajari dari apa?', ['Rumor saja', 'Denah dan arsip lama', 'Mimpi', 'Iklan'], 1, 'Arsip dan denah lama adalah sumber sejarah sekolah.'),
  s('sosial', 'Sikap warga yang baik terhadap bank sampah adalah apa?', ['Mencampur residu', 'Membuang B3 sembarangan', 'Memilah dari rumah', 'Membakar sampah'], 2, 'Memilah dari sumbernya membantu bank sampah.'),
  s('sosial', 'Keputusan rapat tim sebaiknya dicatat agar apa?', ['Cepat dilupakan', 'Hanya ketua yang tahu', 'Tidak perlu dijalankan', 'Semua anggota tahu tugasnya'], 3, 'Catatan rapat membuat tugas jelas bagi semua.'),
  s('sosial', 'Menghormati petugas kebersihan dapat dilakukan dengan cara apa?', ['Membuang sampah pada tempatnya', 'Menambah sampah', 'Mengabaikannya', 'Menyuruh-nyuruh'], 0, 'Membuang sampah pada tempatnya menghargai kerja petugas.'),
  s('seni_olahraga', 'Pemanasan sebelum Jumat Bersih berguna untuk apa?', ['Membuat lelah', 'Menghindari cedera otot', 'Menghabiskan waktu', 'Membuat lapar'], 1, 'Pemanasan menyiapkan otot dan mengurangi cedera.'),
  s('seni_olahraga', 'Warna tong organik di sekolah ini adalah apa?', ['Kuning', 'Biru', 'Hijau', 'Merah'], 2, 'Tong organik berwarna hijau dengan huruf O.'),
  s('seni_olahraga', 'Gerakan plogging yang aman dilakukan dengan cara apa?', ['Berlari sambil menunduk terus', 'Mengambil kaca dengan tangan kosong', 'Berhenti lalu memungut sampah', 'Mendorong teman'], 2, 'Berhenti dulu lalu memungut agar aman.'),
  s('seni_olahraga', 'Karya poster kampanye yang baik memiliki ciri apa?', ['Tulisan sangat kecil', 'Pesan jelas dan gambar mendukung', 'Warna acak tanpa pesan', 'Penuh teks panjang'], 1, 'Poster baik pesannya jelas dan mudah dibaca.'),
  s('informatika', 'Tabel data patroli membantu tim untuk apa?', ['Menghapus bukti', 'Melihat titik boros yang sering muncul', 'Membuat sampah', 'Mengganti guru'], 1, 'Data tabel menunjukkan pola titik pemborosan.'),
  s('informatika', 'Berkas hasil presentasi sebaiknya disimpan dengan nama apa?', ['acak saja', 'tanpa nama', 'jelas dan mudah dicari', 'sama semua'], 2, 'Nama berkas yang jelas memudahkan pencarian.'),
  s('informatika', 'Saat membuat konten kampanye, foto yang boleh dibagikan adalah apa?', ['Foto teman tanpa izin', 'Foto kegiatan dengan izin', 'Foto alamat rumah teman', 'Foto kata sandi'], 1, 'Bagikan foto kegiatan yang sudah mendapat izin.'),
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

// --- Adegan dialog peristiwa tetap E01-E30 (hari mulai) ---
export interface EfekPilihan {
  rp?: number; energi?: number; pk?: number; kp?: number; kl?: number; kr?: number
  relNpc?: string; rel?: number; item?: string; keyItem?: string; flag?: string
  counter?: string; counterN?: number
}
export interface AdeganPeristiwa {
  baris: string[]
  pilihan: { teks: string; balas: string; mood: number; ph: number; efek: EfekPilihan }[]
}
const ev = (baris: string[], a: string, balasA: string, b: string, balasB: string,
  efekA: EfekPilihan = {}, efekB: EfekPilihan = {}): AdeganPeristiwa => ({
  baris,
  pilihan: [
    { teks: a, balas: balasA, mood: 3, ph: 2, efek: efekA },
    { teks: b, balas: balasB, mood: 2, ph: 2, efek: efekB },
  ],
})
export const ADEGAN_PERISTIWA: Record<number, AdeganPeristiwa> = {
  1: ev(['Ibu: Sarapan dulu, tumbler sudah Ibu isi.', 'Naya: Kak, hari pertama jangan telat ya.', 'Pak Kepsek: Tim Penilai datang 33 hari lagi. Kita bersiap bersama.', 'Bu Ratna: Kamu rajin bawa tumbler. Mau ikut Tim Adiwiyata?'],
    'Mau, Bu. Saya siap belajar.', 'Bu Ratna tersenyum. Kamu resmi anggota Tim Adiwiyata.', 'Boleh saya pikir sambil jalan, Bu?', 'Bu Ratna mengangguk. Sore ini kamu tetap datang ke sekretariat.',
    { relNpc: 'bu_ratna', rel: 5, flag: 'tim' }, { relNpc: 'bu_ratna', rel: 2 }),
  2: ev(['Nadia: Audit Awal: periksa 8 titik masalah di sekolah.', 'Kevin: Catat dengan jujur, jangan kira-kira.', 'Raka: Tong, kran, lampu, AC... banyak juga.', 'Bu Ratna: Selesaikan sebelum hari keempat ya.'],
    'Siap, mulai dari halaman.', 'Audit dimulai dari tong sampah halaman.', 'Mulai dari kebun saja.', 'Kebun kering jadi catatan pertama auditmu.',
    { pk: 1 }, { relNpc: 'sari', rel: 3 }),
  3: ev(['Sari: Aku beli air botol lagi. Tumblerku hilang.', 'Bu Tini: Gelas pakai ulang itu siapa yang nyuci, Nak?', 'Kamu: Sari butuh tumbler baru, Bu.', 'Bu Tini: Kalau ada tumbler, Ibu isi ulang murah.'],
    'Belikan Sari tumbler dari koperasi.', 'Sari berterima kasih. Misi Tumbler untuk Sari terbuka.', 'Ajak Sari menabung dulu.', 'Sari setuju, tapi tumbler tetap kebutuhan mendesak.',
    { rp: -25000, relNpc: 'sari', rel: 8, flag: 'sq_tumbler_sari' }, { relNpc: 'sari', rel: 3 }),
  4: ev(['Pak Kepsek: Rapat Kebijakan hari ini.', 'Nadia: Kebijakan yang syaratnya terpenuhi siap disahkan.', 'Pak Kepsek: Anggaran terbatas, prioritas harus jelas.', 'Bu Ratna: Data audit kita sudah siap.'],
    'Presentasikan hasil audit.', 'Pak Kepsek mendengarkan dengan teliti.', 'Serahkan catatan audit dulu.', 'Catatan audit diterima Pak Kepsek.',
    { pk: 2, relNpc: 'pak_kepsek', rel: 3 }, { kl: 1, relNpc: 'pak_kepsek', rel: 2 }),
  5: ev(['Nadia: Jumat Bersih pertama, mulai pukul 06.30.', 'Raka: Plogging sekalian, lari sambil pungut sampah.', 'Pak Sarpras: Saluran jangan lupa dicek.', 'Bimo: Ngapain repot... tapi aku datang juga.'],
    'Pungut sampah di lapangan.', 'Lapangan bersih sebelum apel selesai.', 'Bersihkan saluran bersama Pak Sarpras.', 'Saluran lancar, Pak Sarpras bangga.',
    { kp: 2, energi: -5, counter: 'pungutTotal', counterN: 3 }, { kp: 1, energi: -5, relNpc: 'pak_sarpras', rel: 4 }),
  6: ev(['Raka: Lihat rumah kaca tua di belakang kebun itu.', 'Nadia: Plakatnya: Buka bila sekolah sudah siap.', 'Pak Sarpras: Kuncinya dibagi dua biar tidak hilang. Eh, dua-duanya hilang.', 'Sari: Di dalamnya dulu ada bank benih Kak Laras.'],
    'Cari petunjuk kuncinya.', 'Misteri Rumah Kaca Terkunci dimulai.', 'Tanya Pak Sarpras soal Kak Laras.', 'Pak Sarpras bercerita panjang soal alumni itu.',
    { pk: 2 }, { pk: 1, relNpc: 'pak_sarpras', rel: 3 }),
  7: ev(['Bu Ratna: Rapor Hijau Bab 1 dibacakan malam ini.', 'Nadia: Skor kita cermin, bukan hukuman.', 'Kevin: Tagihan dan Dana Hijau sudah kuhitung.', 'Magi: Bab 1 selesai. Lanjut Bab 2 besok.'],
    'Baca rapor dengan teliti.', 'Kamu tahu indikator mana yang perlu dikejar.', 'Rayakan kemajuan kecil tim.', 'Tim merayakan dengan sederhana di rumah masing-masing.',
    { pk: 2 }, { relNpc: 'nadia', rel: 2 }),
  8: ev(['Pak Kepsek: Pekan Proyek resmi diumumkan.', 'Bu Ratna: Bab 2, Belajar dari Alam.', 'Ayu: Mading hijau siap meliput proyek kita.', 'Kevin: Data proyek harus rapi sejak awal.'],
    'Pilih proyek kompos dulu.', 'Proyek kompos jadi prioritas pertamamu.', 'Lihat semua proyek dulu.', 'Lima proyek terbagi, urutan bebas.',
    { kp: 1, relNpc: 'bu_ratna', rel: 2 }, { kl: 1 }),
  9: ev(['Bu Ratna: Lima proyek dibagikan hari ini.', 'Sari: Hidroponik untukku dan kamu ya.', 'Ayu: Kampanye media bagianku.', 'Kevin: Audit energi jangan sampai lupa.'],
    'Ambil proyek hidroponik bersama Sari.', 'Sari senang. Siapkan botol plastik bekas.', 'Bantu semua proyek bergantian.', 'Tim kompak, semua proyek bergerak.',
    { relNpc: 'sari', rel: 3 }, { kl: 2 }),
  11: ev(['Kevin: Di rak arsip ada Denah Sekolah lama.', 'Kamu: Ada tanda silang di bak air tua kebun.', 'Kevin: Itu petunjuk kunci A rumah kaca.', 'Bu Ratna: Periksa dengan hati-hati ya.'],
    'Ambil denah dan catat tandanya.', 'Denah Sekolah lama masuk item kuncimu.', 'Foto denah untuk arsip tim.', 'Arsip tim bertambah rapi.',
    { flag: 'denahDitemukan', keyItem: 'denah_sekolah_lama' }, { pk: 1, relNpc: 'kevin', rel: 2 }),
  12: ev(['Nadia: Jumat Bersih kedua dan Pameran Proyek.', 'Ayu: Booth pameran kita harus paling rapi.', 'Bu Ratna: Proyek selesai mendapat apresiasi.', 'Raka: Lapangan bersih, pameran lancar.'],
    'Jaga booth pameran.', 'Pengunjung pameran terkesan.', 'Bersihkan halaman dulu.', 'Halaman bersih menyambut pameran.',
    { kr: 1, relNpc: 'ayu', rel: 3 }, { kp: 2, energi: -4 }),
  13: ev(['Pak Joko: Kerja bakti warga, saya ikut hadir.', 'Pak Sarpras: Warga sekitar mulai ikut memilah.', 'Nadia: Hari ini kita belajar dari warga.', 'Bimo: Saluran gang sekolah kita bersihkan.'],
    'Ikut kerja bakti sampai selesai.', 'Kerja sama warga tercatat di jurnal.', 'Pilah sampah hasil kerja bakti.', 'Sampah terpilah rapi lima bak.',
    { kp: 2, energi: -10, counter: 'kerjaBakti', counterN: 1, relNpc: 'pak_joko', rel: 3 }, { kp: 1, counter: 'pilahBenarTotal', counterN: 5 }),
  14: ev(['Bu Ratna: Rapor Hijau Bab 2 malam ini.', 'Kevin: Literasi kita naik dari kuis pelajaran.', 'Nadia: Minggu depan Bab 3, Gerak Bersama.', 'Magi: Konsistensi adalah kunci.'],
    'Evaluasi proyek Bab 2.', 'Proyek yang belum selesai dijadwalkan ulang.', 'Istirahat cukup malam ini.', 'Energi pulih untuk Bab 3.',
    { pk: 1, kl: 1 }, { energi: 10 }),
  15: ev(['Pak Kepsek: Lomba Kelas Terbersih dan Terhijau dimulai.', 'Nadia: Kelas kita harus jadi contoh.', 'Ayu: Dokumentasi sebelum dan sesudah, siap.', 'Bimo: Kelas bersih itu ternyata enak dilihat.'],
    'Susun jadwal piket kelas.', 'Piket hijau kelas berjalan rapi.', 'Rawat tanaman kelas.', 'Pojok hijau kelas makin segar.',
    { kl: 2 }, { kp: 1, relNpc: 'sari', rel: 2 }),
  16: ev(['Pak Joko: Bank Sampah resmi dibuka hari ini.', 'Nadia: Setor rutin ya, lima hari berbeda.', 'Kamu: Bandul timbangan Bapak bentuknya unik.', 'Pak Joko: Ah, bandul ini cerita panjang, Nak.'],
    'Setor sampah pertama ke bank.', 'Tabungan Hijau pertamamu tercatat.', 'Tanya soal bandul timbangan.', 'Pak Joko tertawa. Itu potongan kunci B.',
    { relNpc: 'pak_joko', rel: 3 }, { pk: 2, relNpc: 'pak_joko', rel: 2 }),
  17: ev(['Sari: Aksi Tanam Bersama, cuaca cerah.', 'Bu Ratna: Enam bibit ditanam hari ini.', 'Raka: Aku gali lubangnya, kamu tanam.', 'Nadia: Siram dua hari berbeda, jangan lupa.'],
    'Tanam enam bibit di kebun.', 'Petak kebun penuh tanaman baru.', 'Bantu menyiram petak teman.', 'Semua petak basah merata.',
    { kp: 2, energi: -6, relNpc: 'sari', rel: 2 }, { kp: 1, relNpc: 'sari', rel: 3 }),
  19: ev(['Nadia: Jumat Bersih ketiga.', 'Raka: Plogging lagi, siapa takut.', 'Pak Sarpras: Halaman makin rapi tiap minggu.', 'Bimo: Aku cek saluran, seperti biasa.'],
    'Plogging bersama Raka.', 'Lapangan bersih, badan sehat.', 'Cek saluran bersama Bimo.', 'Saluran aman dari sumbatan.',
    { energi: -4, counter: 'pungutTotal', counterN: 2, relNpc: 'raka', rel: 3 }, { kp: 1, relNpc: 'bimo', rel: 3 }),
  20: ev(['Ayu: Bazar Hijau dan lomba kostum daur ulang.', 'Bu Yuni: Booth tim kita di halaman.', 'Sari: Hasil panen dan kerajinan siap dijual.', 'Nadia: Empat sesi penjualan, atur stokmu.'],
    'Buka booth bazar sekarang.', 'Booth bazar siap melayani pembeli.', 'Ikut lomba kostum daur ulang.', 'Kostum daur ulangmu menarik perhatian.',
    { kr: 1, relNpc: 'ayu', rel: 2 }, { kr: 1, relNpc: 'ayu', rel: 4 }),
  21: ev(['Bu Ratna: Rapor Bab 3 dan penilaian Lomba Kelas.', 'Nadia: Kebersihan dan hijau kelas kita dinilai.', 'Kevin: Angka indikator sudah kuhitung.', 'Magi: Bab 4 besok, sarana hijau menanti.'],
    'Baca hasil lomba kelas.', 'Hasil lomba jadi bahan evaluasi tim.', 'Siapkan rencana sarana.', 'Papan Rencana aktif besok di sekretariat.',
    { pk: 1 }, { kl: 2 }),
  22: ev(['Pak Kepsek: Dana Hijau diumumkan hari ini.', 'Nadia: Papan Rencana di sekretariat aktif.', 'Kevin: Enam fasilitas bisa dibangun.', 'Bu Ratna: Selesai sebelum hari 32 ya.'],
    'Lihat Papan Rencana sekarang.', 'Enam fasilitas menunggu dibangun.', 'Hitung Dana Hijau dulu.', 'Dana dan patungan dihitung teliti.',
    { kl: 1 }, { pk: 2 }),
  25: ev(['Pak Sarpras: Hujan deras seharian hari ini.', 'Bimo: Gang rumahku semoga tidak tergenang.', 'Sari: Kebun senang, saluran harus lancar.', 'Nadia: Biopori dan pemanen hujan terasa manfaatnya.'],
    'Cek saluran dan biopori.', 'Air meresap baik, tidak ada genangan besar.', 'Tampung air hujan untuk kebun.', 'Tandon pemanen hujan terisi.',
    { kp: 2, energi: -4, relNpc: 'bimo', rel: 2 }, { kp: 1 }),
  26: ev(['Nadia: Jumat Bersih keempat, terakhir sebelum penilaian.', 'Raka: Konsistensi kita terbukti.', 'Bu Ratna: Tim ini sudah jauh berkembang.', 'Bimo: Saluran aman, lapangan bersih.'],
    'Bersihkan halaman sampai tuntas.', 'Halaman siap menyambut penilaian.', 'Rawat kebun dan taman toga.', 'Kebun hijau dan rapi.',
    { kp: 2, energi: -6 }, { kp: 1, relNpc: 'sari', rel: 2 }),
  27: ev(['Ayu: Bazar Hijau edisi penutup.', 'Bu Tini: Hasil panen kebun laris manis.', 'Pak Joko: Setoran bank juga ramai.', 'Nadia: Penjualan terakhir sebelum penilaian.'],
    'Jualan di booth bazar penutup.', 'Booth ramai pembeli sampai siang.', 'Promosikan booth bersama Ayu.', 'Promosi Ayu menarik banyak pembeli.',
    { relNpc: 'ayu', rel: 2 }, { relNpc: 'ayu', rel: 4 }),
  28: ev(['Bu Ratna: Rapor Bab 4 dan kabar pra-penilaian.', 'Nadia: Bu Sulastri dan Kak Laras akan datang.', 'Kevin: Semua data sudah rapi.', 'Magi: Bab 5, Hari Penilaian, dimulai besok.'],
    'Siapkan presentasi tim.', 'Presentasi tim siap dibawakan.', 'Cek semua pos penilaian.', 'Empat pos siap diperiksa.',
    { kl: 2 }, { pk: 1 }),
  29: ev(['Pak Kepsek: Jadwal penilaian diumumkan.', 'Bu Ratna: Bu Sulastri dan Kak Laras datang hari 32.', 'Sari: Rumah kaca dan kebun sudah siap.', 'Nadia: Gladi bersih hari 31, jangan lupa.'],
    'Susun jadwal gladi bersih.', 'Jadwal gladi tersusun rapi.', 'Latihan presentasi jurnal hijau.', 'Presentasi makin percaya diri.',
    { kl: 1, relNpc: 'nadia', rel: 2 }, { pk: 2 }),
  31: ev(['Nadia: Gladi bersih sore ini.', 'Bu Ratna: Semua pos kita coba sekali lagi.', 'Raka: Aku jaga lapangan, Bimo jaga saluran.', 'Ayu: Dokumentasi siap, video kampanye siap.'],
    'Gladi pos kebersihan dan sarana.', 'Pos sarana siap dinilai.', 'Gladi presentasi kebijakan.', 'Presentasi kebijakan lancar.',
    { kp: 1, relNpc: 'raka', rel: 2 }, { kl: 2, relNpc: 'nadia', rel: 2 }),
  32: ev(['Bu Sulastri: Kami menilai kebiasaan, bukan pajangan.', 'Kak Laras: Rumah kaca ini menyimpan kenangan.', 'Bu Ratna: Tunjukkan hasil kerja 32 hari kalian.', 'Nadia: Empat pos, kita hadapi bersama.'],
    'Mulai pos Kebijakan.', 'Wawancara Bu Sulastri dimulai.', 'Sambut tim penilai di gerbang.', 'Sambutan hangat membuka penilaian.',
    { kl: 1 }, { relNpc: 'bu_sulastri', rel: 2 }),
  33: ev(['Pak Kepsek: Pengumuman hasil hari ini.', 'Bu Sulastri: Rekomendasi tim penilai akan dibacakan.', 'Kak Laras: Adiwiyata itu bukan lomba, tapi kebiasaan.', 'Seluruh tim: Kita sudah berjuang bersama.'],
    'Dengarkan pengumuman hasil.', 'Hasil penilaian dibacakan di halaman.', 'Berdiri bersama seluruh tim.', 'Tim berdiri bangga bersama.',
    {}, { relNpc: 'nadia', rel: 2 }),
}

// --- Kejadian acak harian (16, PDF Bagian 13) ---
export interface KejadianAcak {
  id: string; judul: string; teks: string
  pilihan: { teks: string; balas: string; mood?: number; ph?: number; rp?: number; energi?: number; kp?: number; relNpc?: string; rel?: number; item?: string }[]
}
export const KEJADIAN_ACAK: KejadianAcak[] = [
  { id: 'kucing_kantin', judul: 'Kucing Kantin', teks: 'Kucing kantin tidur di bangku dan menghalangi jalan. Siswa lain ragu membangunkannya.', pilihan: [
    { teks: 'Elus pelan dan pindahkan ke pojok teduh', balas: 'Kucing pindah dengan tenang. Mood naik.', mood: 4 },
    { teks: 'Beri sisa buah potong', balas: 'Kucing makan dengan lahap lalu tidur lagi.', mood: 3 }] },
  { id: 'kran_bocor', judul: 'Kran Bocor', teks: 'Kran toilet menetes lagi. Air terbuang sedikit demi sedikit.', pilihan: [
    { teks: 'Tutup rapat dan lapor Pak Sarpras', balas: 'Pak Sarpras memperbaiki kran hari itu juga.', ph: 3, kp: 1 },
    { teks: 'Tampung airnya untuk menyiram', balas: 'Air tampungan dipakai menyiram pot.', ph: 2 }] },
  { id: 'listrik_padam', judul: 'Listrik Padam Sebentar', teks: 'Listrik sekolah padam sepuluh menit. Kelas jadi gelap dan gerah.', pilihan: [
    { teks: 'Buka jendela dan lanjut belajar', balas: 'Cahaya matahari cukup untuk membaca.', mood: 2 },
    { teks: 'Diskusi hemat energi bersama Kevin', balas: 'Kevin senang, data padam dicatat.', relNpc: 'kevin', rel: 3 }] },
  { id: 'teman_pinjam', judul: 'Teman Meminjam Uang', teks: 'Teman sekelas lupa membawa uang saku dan ingin meminjam Rp 5.000 untuk makan.', pilihan: [
    { teks: 'Pinjamkan Rp 5.000', balas: 'Ia berterima kasih dan berjanji mengembalikan besok.', rp: -5000, mood: 3 },
    { teks: 'Traktir gorengan saja', balas: 'Gorengan dibagi berdua di kantin.', rp: -2000, mood: 3 }] },
  { id: 'dompet_tertinggal', judul: 'Dompet Tertinggal', teks: 'Dompet Nadia tertinggal di bangku koridor. Isinya uang OSIS.', pilihan: [
    { teks: 'Kembalikan langsung ke Nadia', balas: 'Nadia sangat berterima kasih.', relNpc: 'nadia', rel: 5, mood: 3 },
    { teks: 'Titipkan ke ruang guru', balas: 'Dompet aman, Nadia mengambilnya sore ini.', relNpc: 'nadia', rel: 3 }] },
  { id: 'bagi_gorengan', judul: 'Bagi-bagi Gorengan', teks: 'Raka membawa gorengan lebih dan membaginya ke tim.', pilihan: [
    { teks: 'Terima dan makan bareng', balas: 'Gorengan hangat, tim makin kompak.', energi: 8, mood: 3 },
    { teks: 'Simpan untuk hadiah teman', balas: 'Gorengan masuk tas untuk diberikan nanti.', item: 'gorengan' }] },
  { id: 'tamu_dinas', judul: 'Tamu Melihat Sekolah', teks: 'Tamu dari dinas pendidikan berkeliling melihat sekolah hijau kita.', pilihan: [
    { teks: 'Pandu tamu ke kebun dan tong terpilah', balas: 'Tamu terkesan dengan kebun sekolah.', ph: 4, mood: 3 },
    { teks: 'Tunjukkan mading hijau Ayu', balas: 'Ayu menjelaskan mading dengan bangga.', relNpc: 'ayu', rel: 3 }] },
  { id: 'cerdas_cermat', judul: 'Cerdas Cermat Dadakan', teks: 'Bu Ratna mengadakan kuis kilat lingkungan di koridor.', pilihan: [
    { teks: 'Ikut menjawab dengan berani', balas: 'Jawabanmu tepat, kelas bertepuk tangan.', ph: 4, mood: 3 },
    { teks: 'Dukung Sari menjawab', balas: 'Sari menjawab benar dan tersenyum.', relNpc: 'sari', rel: 3 }] },
  { id: 'hujan_tiba', judul: 'Hujan Tiba-tiba', teks: 'Hujan turun saat istirahat. Halaman basah dan licin.', pilihan: [
    { teks: 'Bantu cek saluran air', balas: 'Saluran lancar, tidak ada genangan.', ph: 3, kp: 1 },
    { teks: 'Berteduh sambil baca fakta hijau', balas: 'Fakta hijau hari ini terbaca tuntas.', mood: 2 }] },
  { id: 'bibit_hadiah', judul: 'Bibit dari Warga', teks: 'Warga sekitar memberi bibit bayam untuk kebun sekolah.', pilihan: [
    { teks: 'Terima dan tanam di petak tanah', balas: 'Bibit bayam masuk tas untuk ditanam.', item: 'bibit_bayam', mood: 3 },
    { teks: 'Berikan ke Sari untuk dirawat', balas: 'Sari merawat bibit itu dengan senang.', relNpc: 'sari', rel: 4 }] },
  { id: 'poster_robek', judul: 'Poster Robek', teks: 'Poster kampanye di mading robek tertiup angin.', pilihan: [
    { teks: 'Perbaiki bersama Ayu', balas: 'Poster terpasang lagi lebih kuat.', relNpc: 'ayu', rel: 3 },
    { teks: 'Buat poster pengganti dari kertas bekas', balas: 'Poster baru dari kertas bekas selesai.', item: 'poster_kampanye' }] },
  { id: 'sampah_berserak', judul: 'Sampah Berserak', teks: 'Angin menerbangkan sampah dari tong yang penuh ke halaman.', pilihan: [
    { teks: 'Pungut dan pilah semuanya', balas: 'Halaman bersih lagi, sampah terpilah.', ph: 4, kp: 1, energi: -4 },
    { teks: 'Ajak Raka plogging dadakan', balas: 'Raka datang berlari membantu.', relNpc: 'raka', rel: 3, ph: 2 }] },
  { id: 'air_mati', judul: 'Air Mati Sebentar', teks: 'Air sekolah mati satu jam karena perbaikan pipa.', pilihan: [
    { teks: 'Pakai air tampungan hujan untuk kebun', balas: 'Kebun tetap tersiram dari tampungan.', ph: 3 },
    { teks: 'Hemat air, tunda cuci tangan besar', balas: 'Semua belajar menghargai air.', kp: 1, mood: 2 }] },
  { id: 'tamu_alumni', judul: 'Alumni Berkunjung', teks: 'Alumni lama berkunjung dan bercerita soal kebun sekolah dulu.', pilihan: [
    { teks: 'Dengarkan ceritanya dengan Pak Sarpras', balas: 'Cerita lama membuat tim makin semangat.', mood: 4 },
    { teks: 'Tanya soal rumah kaca', balas: 'Alumni menyebut bank benih Kak Laras.', ph: 2, mood: 3 }] },
  { id: 'lomba_kebersihan_kecil', judul: 'Tantangan Kelas Bersih', teks: 'Kelas sebelah menantang lomba kebersihan mingguan.', pilihan: [
    { teks: 'Terima tantangan dengan sportif', balas: 'Kelasmu bersih dan menang tipis.', ph: 5, mood: 3 },
    { teks: 'Ajak lomba bareng, bukan musuhan', balas: 'Dua kelas bersih bersama-sama.', ph: 3, mood: 4 }] },
  { id: 'kompos_bau', judul: 'Kompos Berbau', teks: 'Komposter berbau menyengat, mungkin terlalu basah.', pilihan: [
    { teks: 'Tambah daun kering dan aduk', balas: 'Kompos kembali seimbang seperti spons diperas.', ph: 3, kp: 1 },
    { teks: 'Minta Sari memeriksa', balas: 'Sari mengajarkan perbandingan hijau dan cokelat.', relNpc: 'sari', rel: 3 }] },
]

// --- Jadwal NPC per segmen (PDF Bagian 11) ---
export type SegmenNpc = 'pagi' | 'kbm' | 'ist1' | 'ishoma' | 'sore' | 'malam' | 'sabtu'
export type PosisiNpc = { peta: PetaId; x: number; y: number } | null
const pos = (peta: PetaId, x: number, y: number): PosisiNpc => ({ peta, x, y })
export const JADWAL_NPC: Record<string, Partial<Record<SegmenNpc, PosisiNpc>>> = {
  ibu: { pagi: pos('rumah', 19, 5), malam: pos('rumah', 11, 6), sabtu: pos('rumah', 19, 5) },
  naya: { pagi: pos('rumah', 5, 8), malam: pos('rumah2', 5, 12), sabtu: pos('rumah', 11, 7) },
  raka: { pagi: pos('halaman', 8, 8), kbm: pos('kelas', 9, 6), ist1: pos('kantin', 10, 7), ishoma: pos('halaman', 8, 8), sore: pos('halaman', 8, 8), sabtu: pos('halaman', 8, 8) },
  nadia: { pagi: pos('kelas', 7, 6), kbm: pos('kelas', 7, 6), ist1: pos('kelas', 7, 6), ishoma: pos('sekretariat', 8, 7), sore: pos('sekretariat', 8, 7), sabtu: pos('sekretariat', 8, 7) },
  sari: { pagi: pos('kebun', 8, 7), kbm: pos('kelas', 11, 6), ist1: pos('kebun', 8, 7), ishoma: pos('kebun', 8, 7), sore: pos('kebun', 8, 7), sabtu: pos('kebun', 8, 7) },
  kevin: { pagi: pos('sekretariat', 12, 4), kbm: pos('kelas', 13, 6), ist1: pos('kelas', 24, 6), ishoma: pos('sekretariat', 12, 4), sore: pos('sekretariat', 12, 4), sabtu: pos('sekretariat', 12, 4) },
  ayu: { pagi: pos('kelas', 20, 6), kbm: pos('kelas', 20, 6), ist1: pos('kantin', 14, 7), ishoma: pos('kelas', 20, 6), sore: pos('kelas', 20, 6), sabtu: pos('kelas', 20, 6) },
  bimo: { pagi: pos('halaman', 22, 10), kbm: pos('kelas', 17, 6), ist1: pos('kantin', 16, 7), ishoma: pos('halaman', 22, 10), sore: pos('halaman', 22, 10), sabtu: pos('halaman', 22, 10) },
  bu_ratna: { pagi: pos('kelas', 26, 11), kbm: pos('kelas', 26, 11), ist1: pos('kelas', 22, 12), ishoma: pos('kelas', 26, 11), sore: pos('kelas', 26, 11), sabtu: pos('sekretariat', 10, 7) },
  pak_kepsek: { pagi: pos('kelas', 4, 12), kbm: pos('kelas', 4, 12), ist1: pos('halaman', 14, 6), ishoma: pos('kelas', 4, 12), sore: pos('kelas', 4, 12), sabtu: pos('kelas', 4, 12) },
  pak_sarpras: { pagi: pos('halaman', 17, 14), kbm: pos('halaman', 17, 14), ist1: pos('kebun', 13, 9), ishoma: pos('halaman', 17, 14), sore: pos('kebun', 13, 9), sabtu: pos('halaman', 17, 14) },
  bu_tini: { pagi: pos('kantin', 6, 4), kbm: pos('kantin', 6, 4), ist1: pos('kantin', 6, 4), ishoma: pos('kantin', 6, 4), sore: pos('kantin', 6, 4), sabtu: pos('kantin', 6, 4) },
  bu_yuni: { pagi: pos('kantin', 18, 4), kbm: pos('kantin', 18, 4), ist1: pos('kantin', 18, 4), ishoma: pos('kantin', 18, 4), sore: pos('kantin', 18, 4), sabtu: pos('kantin', 18, 4) },
  pak_joko: { pagi: pos('bank', 10, 4), kbm: pos('bank', 10, 4), ist1: pos('bank', 10, 4), ishoma: pos('bank', 10, 4), sore: pos('bank', 10, 4), sabtu: pos('bank', 10, 4) },
  bu_sulastri: { pagi: pos('halaman', 14, 6), kbm: pos('halaman', 14, 6), ist1: pos('halaman', 14, 6), ishoma: pos('halaman', 14, 6), sore: pos('halaman', 14, 6), sabtu: pos('halaman', 14, 6) },
  kak_laras: { pagi: pos('kebun', 20, 8), kbm: pos('kebun', 20, 8), ist1: pos('kebun', 20, 8), ishoma: pos('kebun', 20, 8), sore: pos('kebun', 20, 8), sabtu: pos('kebun', 20, 8) },
}

/** Posisi NPC menurut hari dan menit (berubah saat segmen berganti). */
export function posisiNpc(npcId: string, hari: number, menit: number, modeBebas: boolean): PosisiNpc {
  const dow = hariDalamMinggu(hari)
  if ((npcId === 'bu_sulastri' || npcId === 'kak_laras') && hari < 32 && !modeBebas) return null
  if (npcId === 'pak_joko' && hari < 16) {
    return hari === 13 ? pos('halaman', 18, 14) : null
  }
  // Ibu dan Naya hidup di rumah dua lantai: kegiatan berpindah ruang
  // mengikuti jam (dapur pagi, ruang keluarga sore, kamar malam).
  if (npcId === 'ibu') {
    if (menit < 420) return pos('rumah', 19, 5) // dapur, siapkan sarapan
    if (dow < 5 && menit < 1050) return null // Ibu bekerja di luar rumah
    if (dow >= 5 && menit < 660) return pos('rumah', 19, 5) // akhir pekan: dapur
    if (dow >= 5 && menit < 900) return pos('rumah', 11, 6) // akhir pekan: ruang keluarga
    if (menit < 1140) return pos('rumah', 12, 12) // ruang makan
    if (menit < 1260) return pos('rumah', 11, 6) // ruang keluarga
    return pos('rumah2', 11, 6) // kamar Ibu
  }
  if (npcId === 'naya') {
    if (menit < 420) return pos('rumah', 5, 8) // ruang tamu, siap sekolah
    if (dow < 5 && menit < 1050) return null
    if (dow >= 5 && menit < 900) return pos('rumah', 11, 7) // akhir pekan: ruang keluarga
    if (menit < 1200) return pos('rumah2', 5, 12) // ruang belajar
    return pos('rumah2', 19, 6) // kamar Naya
  }
  if (dow === 6) {
    return null
  }
  if (dow === 5) {
    if (menit < 420 || menit >= 900) return null
    // Rapat Tim Sabtu 09.00-12.00 di sekretariat
    if (menit >= 540 && menit < 720 && ['raka', 'nadia', 'sari', 'kevin', 'ayu', 'bimo', 'bu_ratna'].includes(npcId)) {
      const titik: Record<string, [number, number]> = { raka: [6, 7], nadia: [8, 7], sari: [10, 7], kevin: [12, 4], ayu: [7, 9], bimo: [11, 9], bu_ratna: [9, 4] }
      const [x, y] = titik[npcId]
      return pos('sekretariat', x, y)
    }
    return JADWAL_NPC[npcId]?.sabtu ?? null
  }
  if (menit < 390 || menit >= 1050) return JADWAL_NPC[npcId]?.malam ?? (npcId === 'ibu' || npcId === 'naya' ? JADWAL_NPC[npcId]?.pagi ?? null : null)
  if (npcId === 'ibu' || npcId === 'naya') return menit < 420 ? JADWAL_NPC[npcId]?.pagi ?? null : null
  if (npcId === 'bu_tini' && menit >= 900) return null
  if (npcId === 'bu_yuni' && menit >= 960) return null
  // Rapat Tim Selasa dan Kamis 14.30-16.00
  if ((dow === 1 || dow === 3) && menit >= 870 && menit < 960 &&
    ['raka', 'nadia', 'kevin', 'ayu', 'bu_ratna'].includes(npcId)) {
    const titik: Record<string, [number, number]> = { raka: [6, 7], nadia: [8, 7], kevin: [12, 4], ayu: [10, 7], bu_ratna: [9, 4] }
    const [x, y] = titik[npcId]
    return pos('sekretariat', x, y)
  }
  const segmen: SegmenNpc = menit < 420 ? 'pagi'
    : menit < 570 ? 'kbm'
    : menit < 600 ? 'ist1'
    : menit < 720 ? 'kbm'
    : menit < 765 ? 'ishoma'
    : menit < 855 ? 'kbm'
    : 'sore'
  return JADWAL_NPC[npcId]?.[segmen] ?? null
}

// Komentar NPC tentang aksesori tertentu (sekali per aksesori)
export const KOMENTAR_AKSESORI: Record<string, { npc: string; teks: string }> = {
  mahkota_daun: { npc: 'sari', teks: 'Mahkota daunmu bagus sekali. Daun kering jadi mahkota, bukan sampah.' },
  sayap_kertas: { npc: 'ayu', teks: 'Sayap kertas itu bintang lomba kostum. Kardus bekas jadi karya.' },
  helm_sepeda: { npc: 'ibu', teks: 'Helm sepeda itu tanda kamu berangkat dengan aman dan hijau.' },
  lencana_duta_hijau: { npc: 'bu_ratna', teks: 'Lencana Duta Hijau itu pantas kamu pakai. Terus jadi contoh.' },
  selempang_tim: { npc: 'pak_joko', teks: 'Selempang tim bank sampah. Nasabah kami memang rajin.' },
  telinga_kucing: { npc: 'naya', teks: 'Bando telinga kucingnya lucu. Kucing sekolah pasti iri.' },
  syal_hijau: { npc: 'nadia', teks: 'Syal hijau dari Poin Hijau. Bukti konsistensimu.' },
  jubah_perca: { npc: 'raka', teks: 'Jubah perca juara kostum. Kamu memang kreatif.' },
}

// Kalimat guru pembuka pelajaran per mapel
export const KALIMAT_GURU: Record<string, string> = {
  Matematika: 'Hitung-hitungan hari ini memakai data sampah dan Dana Hijau sekolah.',
  'Bahasa Indonesia': 'Kita berlatih menulis poster kampanye yang jelas dan sopan.',
  Biologi: 'Kita amati tanaman kebun dan proses fotosintesisnya.',
  Fisika: 'Energi listrik di sekolah kita hitung dan hemat bersama.',
  'Bahasa Inggris': 'Today we learn words about saving water and energy.',
  Ekonomi: 'Harga bank sampah mengikuti permintaan dan pasokan.',
  Kimia: 'Bahan berbahaya seperti baterai harus ditangani hati-hati.',
  Geografi: 'Sungai dan saluran air menentukan genangan di kota kita.',
  Informatika: 'Data patroli kita olah jadi tabel yang rapi.',
  Sejarah: 'Denah lama sekolah bercerita tentang masa lalu kita.',
  PKn: 'Gotong royong dan musyawarah adalah kekuatan warga sekolah.',
  PJOK: 'Plogging: berlari sambil memungut sampah, sehat dan bersih.',
  'Seni Budaya': 'Karya dari bahan bekas bisa jadi kostum dan poster indah.',
  PLH: 'Pendidikan Lingkungan Hidup: memilah, mengompos, dan merawat bumi.',
}

// --- Kalimat cuaca kontekstual per tokoh (cerah, berawan, hujan) ---
export type Cuaca = 'cerah' | 'berawan' | 'hujan'
export const KALIMAT_CUACA: Record<string, Record<Cuaca, string>> = {
  ibu: { cerah: 'Pagi cerah, enak buat berangkat naik sepeda.', berawan: 'Langit berawan, bawa payung kecil di tas ya.', hujan: 'Kalau hujan, bawa payung dari teras ya.' },
  naya: { cerah: 'Cerah begini enak main di teras sambil siram tanaman.', berawan: 'Berawan, tapi belum hujan. Aku tetap bawa jas hujan.', hujan: 'Hujan bikin genangan, seru buat lompat tapi jangan kotor ya.' },
  raka: { cerah: 'Cerah, lapangan kering. Enak buat plogging.', berawan: 'Berawan, lari tidak terlalu panas.', hujan: 'Hujan, lapangan licin. Plogging-nya pelan saja.' },
  nadia: { cerah: 'Cuaca cerah, jadwal kegiatan luar ruangan aman.', berawan: 'Berawan, kita siapkan rencana cadangan kegiatan.', hujan: 'Hujan, kegiatan halaman kita pindah ke koridor.' },
  sari: { cerah: 'Cerah, tanaman kebun senang kena matahari pagi.', berawan: 'Berawan, petak tidak cepat kering hari ini.', hujan: 'Hujan itu hadiah buat kebun, asal salurannya lancar.' },
  kevin: { cerah: 'Cerah panas, AC kerja keras. Pintu harus ditutup.', berawan: 'Berawan, beban AC lebih ringan hari ini.', hujan: 'Hujan, lampu koridor menyala lebih lama. Catat di data.' },
  ayu: { cerah: 'Cahaya cerah hari ini bagus buat foto mading.', berawan: 'Berawan, foto mading pakai cahaya jendela saja.', hujan: 'Hujan, mading kita lindungi dari cipratan air.' },
  bimo: { cerah: 'Cerah. Gang rumahku aman hari ini.', berawan: 'Berawan, semoga tidak jadi hujan deras.', hujan: 'Kalau hujan deras, gang rumahku yang paling repot.' },
  bu_ratna: { cerah: 'Cerah, pelajaran biologi enak sambil lihat kebun.', berawan: 'Berawan, tanaman tetap berfotosintesis kok.', hujan: 'Cuaca berubah, tanaman menyesuaikan. Kita juga.' },
  pak_kepsek: { cerah: 'Cerah, halaman siap untuk kegiatan sekolah.', berawan: 'Berawan, tetap siaga untuk kegiatan luar ruangan.', hujan: 'Hujan atau cerah, sekolah tetap harus siap.' },
  pak_sarpras: { cerah: 'Cerah, Bapak bisa periksa atap dan saluran.', berawan: 'Berawan, Bapak cek saluran sebelum hujan turun.', hujan: 'Kalau hujan, Bapak cek saluran paling dulu.' },
  bu_tini: { cerah: 'Cuaca panas cerah, es teh paling laris. Pakai tumbler ya.', berawan: 'Berawan, gorengan hangat tetap laris.', hujan: 'Hujan, siswa berteduh di kantin. Antre yang rapi ya.' },
  bu_yuni: { cerah: 'Cerah, rak koperasi bisa dibuka lebar.', berawan: 'Berawan, stok kertas Ibu jauhkan dari jendela.', hujan: 'Hujan bikin rak depan lembap, Ibu pindah stok dulu.' },
  pak_joko: { cerah: 'Cerah, kardus kering harganya bagus hari ini.', berawan: 'Berawan, setoran tetap Bapak timbang seperti biasa.', hujan: 'Hujan, kardus harus tetap kering ya.' },
  bu_sulastri: { cerah: 'Cuaca cerah, pos penilaian luar ruangan lancar.', berawan: 'Berawan, penilaian tetap berjalan sesuai jadwal.', hujan: 'Hujan pun kami nilai kebiasaan, bukan cuaca.' },
  kak_laras: { cerah: 'Cerah, rumah kaca hangat dan terang.', berawan: 'Berawan, bibit di rumah kaca tetap aman.', hujan: 'Di rumah kaca, hujan terdengar seperti musik.' },
}
export const kalimatCuacaNpc = (npcId: string, cuaca: Cuaca): string =>
  KALIMAT_CUACA[npcId]?.[cuaca] ?? (cuaca === 'hujan' ? 'Hujan turun, hati-hati licin.' : cuaca === 'berawan' ? 'Langit berawan hari ini.' : 'Hari ini cerah.')

/** Soal acak dengan opsi ikut diacak, kunci jawaban dipetakan ulang. */
export function soalAcak(kat: string | null, n: number): Soal[] {
  const pool = kat ? SOAL.filter((q) => q.kat === kat) : SOAL
  const sumber = pool.length >= n ? pool : SOAL
  const a = [...sumber]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a.slice(0, n).map((q) => {
    const urut = q.opsi.map((teks, idx) => ({ teks, benar: idx === q.jawab }))
    for (let i = urut.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[urut[i], urut[j]] = [urut[j], urut[i]]
    }
    return { ...q, opsi: urut.map((o) => o.teks), jawab: urut.findIndex((o) => o.benar) }
  })
}

/** Pengali harga bank sampah mingguan: RNG per item (hash id + hari),
 * bukan per panjang id, jadi item sejenis tidak bergerak serempak. */
export function multHargaBank(hari: number, itemId: string): number {
  let h = (hari * 2654435761) >>> 0
  for (let i = 0; i < itemId.length; i++) {
    h ^= itemId.charCodeAt(i) * (i + 1) * 40503
    h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0
  }
  h ^= h >>> 15
  return [0.9, 1, 1.1][(h >>> 0) % 3]
}
