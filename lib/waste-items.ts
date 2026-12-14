// Item dan keranjang game Tangkap Sampah.
// Himpunan 5 jenis sampah mengikuti CHECK tabel item_sampah di DB.
// PERINGATAN: daftar nama item dan warna di bawah ini adalah rekonstruksi
// (tidak ada salinannya yang tersisa di repo — lihat PERBAIKAN.md).
// Game ini membaca WASTE_ITEMS statis, BUKAN tabel item_sampah di DB;
// item baru yang ditambah admin lewat panel konten game tidak akan
// muncul di game sampai daftar ini ikut diperbarui.
// Setiap item punya `icon`: file PNG di public/game/sampah/ yang dipotong
// dari lembar ikon kiriman pengguna (54 ikon, latar transparan).
export type Bin = 'organik' | 'anorganik' | 'kertas' | 'residu' | 'b3'

export const BINS: { id: Bin; label: string; color: string; contoh: string }[] = [
  { id: 'organik', label: 'Organik', color: '#4d8a4f', contoh: 'kulit-pisang' },
  { id: 'anorganik', label: 'Anorganik', color: '#3b7ea1', contoh: 'botol-plastik' },
  { id: 'kertas', label: 'Kertas', color: '#c98a2e', contoh: 'kertas-baris' },
  { id: 'residu', label: 'Residu', color: '#7a7a7a', contoh: 'masker' },
  { id: 'b3', label: 'B3', color: '#a13b3b', contoh: 'baterai' },
]

export const WASTE_ITEMS: { name: string; bin: Bin; icon: string }[] = [
  // Organik (12)
  { name: 'Kulit pisang', bin: 'organik', icon: 'kulit-pisang' },
  { name: 'Sisa apel', bin: 'organik', icon: 'sisa-apel' },
  { name: 'Tulang ikan', bin: 'organik', icon: 'tulang-ikan' },
  { name: 'Tulang ayam', bin: 'organik', icon: 'tulang' },
  { name: 'Cangkang telur', bin: 'organik', icon: 'cangkang-telur' },
  { name: 'Kulit semangka', bin: 'organik', icon: 'kulit-semangka' },
  { name: 'Kulit jeruk', bin: 'organik', icon: 'kulit-jeruk' },
  { name: 'Daun kering', bin: 'organik', icon: 'daun-kering' },
  { name: 'Sisa sayur', bin: 'organik', icon: 'daun-hijau' },
  { name: 'Sisa nasi', bin: 'organik', icon: 'sisa-nasi' },
  { name: 'Ranting kering', bin: 'organik', icon: 'ranting' },
  { name: 'Roti basi', bin: 'organik', icon: 'roti' },
  // Anorganik (12)
  { name: 'Kantong plastik', bin: 'anorganik', icon: 'kantong-plastik' },
  { name: 'Botol plastik', bin: 'anorganik', icon: 'botol-plastik' },
  { name: 'Gelas boba', bin: 'anorganik', icon: 'gelas-boba' },
  { name: 'Bungkus snack', bin: 'anorganik', icon: 'bungkus-snack-merah' },
  { name: 'Bungkus wafer', bin: 'anorganik', icon: 'bungkus-snack-kuning' },
  { name: 'Kaleng penyok', bin: 'anorganik', icon: 'kaleng-penyok' },
  { name: 'Kaleng minuman', bin: 'anorganik', icon: 'kaleng-minuman' },
  { name: 'Botol sampo', bin: 'anorganik', icon: 'botol-sampo' },
  { name: 'Sendok garpu plastik', bin: 'anorganik', icon: 'sendok-garpu' },
  { name: 'Bungkus cokelat', bin: 'anorganik', icon: 'bungkus-cokelat' },
  { name: 'Kotak makan plastik', bin: 'anorganik', icon: 'kotak-makan' },
  // Sama dengan content/sampah.ts: kotak susu yang sudah dibilas dan
  // dikeringkan bisa didaur ulang, jadi masuk Anorganik (bukan Kertas).
  { name: 'Kotak susu bekas yang sudah dibilas', bin: 'anorganik', icon: 'kotak-susu' },
  // Kertas (9)
  { name: 'Kertas remuk', bin: 'kertas', icon: 'kertas-remuk' },
  { name: 'Kertas bekas', bin: 'kertas', icon: 'kertas-baris' },
  { name: 'Kardus', bin: 'kertas', icon: 'kardus' },
  { name: 'Kantong kertas', bin: 'kertas', icon: 'kantong-kertas' },
  { name: 'Koran bekas', bin: 'kertas', icon: 'koran' },
  { name: 'Kotak kemasan', bin: 'kertas', icon: 'kotak-kecil' },
  { name: 'Gelas kopi kertas', bin: 'kertas', icon: 'gelas-kopi' },
  { name: 'Gulungan tisu', bin: 'kertas', icon: 'gulungan-tisu' },
  { name: 'Buku tulis bekas', bin: 'kertas', icon: 'buku-terbuka' },
  // Residu (11)
  // Sama dengan content/sampah.ts: sedotan terlalu kecil untuk mesin
  // daur ulang, jadi masuk Residu (bukan Anorganik).
  { name: 'Sedotan plastik', bin: 'residu', icon: 'sedotan' },
  { name: 'Masker bekas', bin: 'residu', icon: 'masker' },
  { name: 'Styrofoam', bin: 'residu', icon: 'styrofoam' },
  { name: 'Tisu bekas', bin: 'residu', icon: 'tisu' },
  { name: 'Puntung rokok', bin: 'residu', icon: 'puntung-rokok' },
  { name: 'Plester bekas', bin: 'residu', icon: 'plester' },
  { name: 'Bungkus permen', bin: 'residu', icon: 'bungkus-permen' },
  { name: 'Sandal jepit rusak', bin: 'residu', icon: 'sandal-jepit' },
  { name: 'Tisu basah', bin: 'residu', icon: 'tisu-basah' },
  { name: 'Gantungan rusak', bin: 'residu', icon: 'gantungan-rusak' },
  { name: 'Bubble wrap', bin: 'residu', icon: 'bubble-wrap' },
  // B3 (10)
  { name: 'Baterai bekas', bin: 'b3', icon: 'baterai' },
  { name: 'Lampu neon', bin: 'b3', icon: 'lampu-neon' },
  { name: 'Kaleng semprot', bin: 'b3', icon: 'kaleng-semprot' },
  { name: 'Kaca pecah', bin: 'b3', icon: 'kaca-pecah' },
  { name: 'Obat kedaluwarsa', bin: 'b3', icon: 'obat-blister' },
  { name: 'Cairan kimia', bin: 'b3', icon: 'botol-kimia' },
  { name: 'HP rusak', bin: 'b3', icon: 'hp-rusak' },
  { name: 'Kabel rusak', bin: 'b3', icon: 'kabel-rusak' },
  { name: 'Kaleng cat', bin: 'b3', icon: 'kaleng-cat' },
  { name: 'Termometer rusak', bin: 'b3', icon: 'termometer' },
]
