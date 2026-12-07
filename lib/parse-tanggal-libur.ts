// Parser tanggal libur format Indonesia — murni (tanpa dependensi
// server), dipakai klien (pratinjau daftar tempel) dan server
// (pratinjau PDF). Satu entri per baris; tanggal boleh di mana saja
// dalam baris, sisa teks baris dipakai sebagai keterangan.
//
// Format tanggal yang dikenali:
//   - ISO: 2026-12-24
//   - Angka: 24/12/2026 atau 24-12-2026
//   - Nama bulan Indonesia: 24 Desember 2026, 24 Des 2026
//     (nama lengkap + singkat, huruf besar/kecil bebas)
// Tanggal kalender yang salah (mis. 30 Februari) ditolak.

export type EntriLibur = { tanggal: string; keterangan: string }
export type BarisTidakValid = { baris: string; alasan: string }
export type HasilParseLibur = { entri: EntriLibur[]; tidakValid: BarisTidakValid[] }

// Batas entri per unggahan massal (dipakai klien + server).
export const MAKS_ENTRI_BULK = 200

const BULAN: Record<string, number> = {
  januari: 1, februari: 2, maret: 3, april: 4, mei: 5, juni: 6,
  juli: 7, agustus: 8, september: 9, oktober: 10, november: 11, desember: 12,
  jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, agu: 8, sep: 9, sept: 9,
  okt: 10, nov: 11, des: 12,
}

// Nama bulan terpanjang dulu supaya "september" tidak tertangkap "sep".
const NAMA_BULAN = Object.keys(BULAN).sort((a, b) => b.length - a.length).join('|')
const POLA_ISO = /(\d{4})-(\d{2})-(\d{2})/
const POLA_BULAN = new RegExp(`(\\d{1,2})\\s+(${NAMA_BULAN})\\.?\\s+(\\d{4})`, 'i')
const POLA_GARIS = /(\d{1,2})[/-](\d{1,2})[/-](\d{4})/

function tanggalValid(tahun: number, bulan: number, hari: number): boolean {
  if (bulan < 1 || bulan > 12 || hari < 1 || hari > 31) return false
  const d = new Date(Date.UTC(tahun, bulan - 1, hari))
  return d.getUTCFullYear() === tahun && d.getUTCMonth() === bulan - 1 && d.getUTCDate() === hari
}

function keIso(tahun: number, bulan: number, hari: number): string {
  return `${String(tahun).padStart(4, '0')}-${String(bulan).padStart(2, '0')}-${String(hari).padStart(2, '0')}`
}

type TanggalDitemukan = { tanggal: string; awal: number; akhir: number }
type HasilCari = TanggalDitemukan | { galat: string } | null

function cariTanggal(baris: string): HasilCari {
  let cocok = POLA_ISO.exec(baris)
  if (cocok) {
    const tahun = Number(cocok[1])
    const bulan = Number(cocok[2])
    const hari = Number(cocok[3])
    if (!tanggalValid(tahun, bulan, hari)) return { galat: 'Tanggal tidak ada di kalender.' }
    return { tanggal: keIso(tahun, bulan, hari), awal: cocok.index, akhir: cocok.index + cocok[0].length }
  }
  cocok = POLA_BULAN.exec(baris)
  if (cocok) {
    const bulan = BULAN[cocok[2].toLowerCase()]
    const hari = Number(cocok[1])
    const tahun = Number(cocok[3])
    if (!tanggalValid(tahun, bulan, hari)) return { galat: 'Tanggal tidak ada di kalender.' }
    return { tanggal: keIso(tahun, bulan, hari), awal: cocok.index, akhir: cocok.index + cocok[0].length }
  }
  cocok = POLA_GARIS.exec(baris)
  if (cocok) {
    const hari = Number(cocok[1])
    const bulan = Number(cocok[2])
    const tahun = Number(cocok[3])
    if (!tanggalValid(tahun, bulan, hari)) return { galat: 'Tanggal tidak ada di kalender.' }
    return { tanggal: keIso(tahun, bulan, hari), awal: cocok.index, akhir: cocok.index + cocok[0].length }
  }
  return null
}

// Sisa teks baris di luar tanggal, dirapikan jadi keterangan.
function ambilKeterangan(baris: string, awal: number, akhir: number): string {
  const sisa = `${baris.slice(0, awal)} ${baris.slice(akhir)}`.replace(/\s+/g, ' ').trim()
  const bersih = sisa.replace(/^[-–—:,.]+\s*/, '').replace(/\s*[-–—:,.]+$/, '').trim()
  return bersih.slice(0, 100)
}

// Urai teks (daftar tempel atau teks hasil ekstraksi PDF) jadi entri
// tanggal + baris yang tidak bisa dibaca beserta alasannya. Baris
// kosong dilewati diam-diam; tanggal yang muncul dua kali dilaporkan
// sebagai baris tidak valid (yang pertama tetap dipakai).
export function parseDaftarLibur(teks: string): HasilParseLibur {
  const entri: EntriLibur[] = []
  const tidakValid: BarisTidakValid[] = []
  const dilihat = new Set<string>()
  for (const barisMentah of teks.split(/\r\n|\r|\n/)) {
    const baris = barisMentah.trim()
    if (!baris) continue
    const hasil = cariTanggal(baris)
    if (hasil === null) {
      tidakValid.push({ baris, alasan: 'Tidak ada tanggal yang dikenali.' })
      continue
    }
    if ('galat' in hasil) {
      tidakValid.push({ baris, alasan: hasil.galat })
      continue
    }
    if (dilihat.has(hasil.tanggal)) {
      tidakValid.push({ baris, alasan: 'Tanggal sudah ada di daftar ini.' })
      continue
    }
    dilihat.add(hasil.tanggal)
    entri.push({ tanggal: hasil.tanggal, keterangan: ambilKeterangan(baris, hasil.awal, hasil.akhir) })
  }
  return { entri, tidakValid }
}

// Nama hari akhir pekan (Sabtu/Minggu) atau null bila hari kerja.
export function namaHariAkhirPekan(tanggalIso: string): 'Sabtu' | 'Minggu' | null {
  const [tahun, bulan, hari] = tanggalIso.split('-').map(Number)
  if (!tahun || !bulan || !hari) return null
  const kode = new Date(Date.UTC(tahun, bulan - 1, hari)).getUTCDay()
  if (kode === 6) return 'Sabtu'
  if (kode === 0) return 'Minggu'
  return null
}
