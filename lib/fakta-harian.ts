/** Fakta harian portal ("1 hari 1 fakta"): 30 fakta lingkungan singkat
 * (maks. ~90 karakter supaya muat sebagai judul besar di bagian bawah
 * beranda), diputar satu per hari secara berurutan — hari ke-N dalam
 * setahun memakai fakta ke-(N % 30), jadi faktanya ganti tiap hari dan
 * berulang tiap ±1 bulan. Angka memakai kata "sekitar" bila perkiraan. */

export const FAKTA_HARIAN: string[] = [
  'Botol plastik butuh sekitar 450 tahun untuk terurai di alam.',
  'Kulit pisang terurai dalam 2–5 minggu — masuk bak Organik.',
  'Sisa nasi dan sisa sayur bisa jadi kompos atau pakan maggot.',
  'Sampah organik yang membusuk di TPA menghasilkan gas metana.',
  'Daun kering jangan dibakar — jadikan kompos, tanah jadi subur.',
  'Tulang ikan dan kulit buah masuk bak Organik, bukan Residu.',
  'Kaleng aluminium bisa didaur ulang tanpa batas tanpa kehilangan kualitas.',
  'Mendaur ulang kaleng aluminium hemat 95% energi dibanding membuat baru.',
  'Kaca bisa didaur ulang berkali-kali tanpa kehilangan kualitasnya.',
  'Sedotan plastik butuh sekitar 200 tahun untuk terurai di alam.',
  'Kantong plastik dipakai rata-rata 12 menit, lalu bertahan ratusan tahun.',
  'Plastik yang hancur jadi mikroplastik bisa masuk ke rantai makanan.',
  'Satu ton kertas daur ulang menyelamatkan sekitar 17 pohon.',
  'Kertas bisa didaur ulang 5–7 kali sebelum seratnya terlalu pendek.',
  'Kardus yang basah dan berminyak sebaiknya masuk bak Residu.',
  'Koran dan buku bekas masuk bak Kertas — jangan dicampur plastik.',
  'Puntung rokok adalah sampah yang paling banyak ditemukan di pantai.',
  'Styrofoam hampir tidak terurai — sekali dibuang, bertahan ratusan tahun.',
  'Tisu bekas dan popok masuk bak Residu karena tidak bisa didaur ulang.',
  'Satu barang salah bak bisa mengotori satu tumpukan daur ulang.',
  'Baterai bekas termasuk B3 — logam beratnya bisa mencemari tanah dan air.',
  'Lampu neon bekas mengandung merkuri — jangan dipecah sembarangan.',
  'Minyak jelantah jangan dibuang ke saluran air — kumpulkan dan setor.',
  'Obat kedaluwarsa termasuk B3 — jangan dibuang ke tempat sampah biasa.',
  'Satu tumbler yang dipakai setahun menggantikan ratusan gelas plastik.',
  'Menutup keran saat menyikat gigi menghemat air beberapa liter tiap kali.',
  'Satu pohon dewasa menghasilkan oksigen cukup untuk dua orang setiap hari.',
  'Mematikan lampu kelas yang kosong menghemat listrik setiap hari.',
  'Satu tas kain yang dipakai berkali-kali menggantikan ratusan kantong plastik.',
  'Indonesia termasuk penyumbang sampah plastik ke laut terbesar di dunia.',
]

/** Fakta hari ini, berdasar tanggal lokal (tanpa argumen = hari ini). */
export function faktaHariIni(tanggal = new Date()): string {
  const awalTahun = new Date(tanggal.getFullYear(), 0, 0)
  const hariKe = Math.floor((tanggal.getTime() - awalTahun.getTime()) / 86400000)
  return FAKTA_HARIAN[hariKe % FAKTA_HARIAN.length]
}
