// Konstanta dan tipe bersama jalur anonimisasi lulusan (server dan
// UI admin). Berkas ini murni tanpa impor apa pun supaya aman dipakai
// komponen klien — jangan tambahkan impor pool/server di sini.
//
// DEFINISI "12 BULAN SESUDAH LULUS" (keputusan yang dipakai kode ini):
// yang disimpan per akun hanya TAHUN lulus, bukan tanggal persisnya,
// jadi tanggal lulus dianggap 30 Juni tahun_lulus (akhir tahun
// ajaran, sebelum rollover 12 Juli). Akun menjadi calon anonimisasi
// mulai 1 Juli tahun berikutnya, yaitu 12 bulan sesudah tanggal
// anggapan itu. Akibatnya:
//   - Juli–Desember tahun Y: calon adalah tahun_lulus <= Y-1.
//   - Januari–Juni tahun Y: calon adalah tahun_lulus <= Y-2
//     (lulusan Y-1 baru 6–11 bulan sejak 30 Juni Y-1, belum genap
//     12 bulan, jadi TIDAK ikut walau memenuhi rumus kasar
//     "tahun_lulus <= tahun sekarang - 1").
// Definisi ini tidak pernah menganonimkan lebih awal dari 12 bulan;
// paling lambat calon muncul tepat pada 1 Juli. Bila sekolah kelak
// menyimpan tanggal lulus persis, definisi ini diganti tanggal itu
// ditambah 12 bulan.

// Frasa konfirmasi kuat yang wajib diketik admin persis sebelum
// eksekusi anonimisasi lulusan. Server memeriksa frasa ini lagi;
// tombol UI yang nonaktif bukan pengaman satu-satunya.
export const KONFIRMASI_ANONIMKAN_LULUSAN = 'ANONIMKAN LULUSAN'

// Batas akun per satu eksekusi. Admin mengulang pratinjau + eksekusi
// untuk batch berikutnya; tidak ada jalan menganonimkan semua calon
// dalam satu klik.
export const BATCH_ANONIMISASI_LULUSAN = 20

// Batas daftar calon yang ditampilkan pada pratinjau (hitungan total
// tetap ditampilkan penuh).
export const BATAS_DAFTAR_CALON_LULUSAN = 50

export const DEFINISI_12_BULAN_LULUSAN =
  'Tanggal lulus dianggap 30 Juni pada tahun lulus yang tercatat. ' +
  'Akun menjadi calon mulai 1 Juli tahun berikutnya (12 bulan sesudahnya), ' +
  'jadi pada Januari sampai Juni lulusan tahun lalu belum ikut.'

// Tahun lulus terbesar yang sudah genap 12 bulan pada tanggal
// `sekarang` (zona Asia/Jakarta), sesuai definisi di atas.
export function batasTahunLulusCalon(sekarang: Date = new Date()): number {
  const bagian = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(sekarang)
  const tahun = Number(bagian.find((item) => item.type === 'year')?.value)
  const bulan = Number(bagian.find((item) => item.type === 'month')?.value)
  return bulan >= 7 ? tahun - 1 : tahun - 2
}

// Rentang tahun lulus yang masuk akal untuk diisi admin: 1980 sampai
// tahun depan (siswa XII yang sedang berjalan lulus tahun depan pada
// semester ganjil, jadi admin boleh mencatatnya lebih dulu). Batas
// bawah yang longgar tetap menolak salah ketik seperti 26 atau 20260.
export const TAHUN_LULUS_MIN = 1980

export function tahunLulusMaks(sekarang: Date = new Date()): number {
  const tahun = Number(
    new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', year: 'numeric' })
      .formatToParts(sekarang)
      .find((item) => item.type === 'year')?.value,
  )
  return tahun + 1
}

export type CalonAnonimisasiLulusan = {
  userId: string
  nama: string
  email: string
  tahunLulus: number
  // Peran DB apa adanya: 'admin' tidak pernah masuk daftar calon;
  // 'officer' ditampilkan supaya admin sadar akun itu masih petugas.
  peran: string
  kelas: string | null
}

export type PratinjauAnonimisasiLulusan = {
  batasTahunLulus: number
  definisi: string
  total: number
  batasDaftar: number
  calon: CalonAnonimisasiLulusan[]
}

export type HasilEksekusiAnonimisasiLulusan = {
  batasTahunLulus: number
  diminta: number
  berhasil: string[]
  // Akun yang diminta tetapi saat eksekusi ternyata tidak lagi
  // memenuhi syarat (sudah dianonimkan, tahun lulus berubah, peran
  // Admin, jenis bukan siswa, atau tidak ditemukan).
  dilewati: string[]
  gagal: { userId: string; alasan: string }[]
  // Berhasil dianonimkan di data aplikasi, tetapi baris login Neon
  // Auth-nya belum terhapus (alasan di audit akun_auth_hapus_gagal).
  // Akun ini tidak muncul lagi sebagai calon; penghapusan loginnya
  // perlu ditindaklanjuti pengelola, bukan eksekusi ulang batch ini.
  loginBelumTerhapus: string[]
}
