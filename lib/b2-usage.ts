// Pemakaian bucket Backblaze B2 untuk kartu "Pemakaian B2" di /admin/diagnostik.
// Mengukur lewat S3 ListObjectsV2 lalu menjumlahkan ukuran semua objek,
// memakai klien dan env yang sudah ada di lib/b2.ts (tidak ada klien kedua).
// Hasil di-cache di memori server 5 menit supaya halaman tidak me-list
// bucket di setiap buka halaman. Kegagalan dikembalikan sebagai
// { ok: false } — bukan angka 0 — supaya kartu menampilkan pesan galat
// yang jujur dan tidak merusak sisa halaman diagnostik. Tidak ada nama
// env, endpoint, atau nilai secret yang keluar dari fungsi ini.
import { ListObjectsV2Command } from '@aws-sdk/client-s3'
import { detailGalatB2, getB2Client, getB2Config, type AlasanB2 } from './b2'

// Jatah gratis Backblaze B2: 10 GB pertama gratis selamanya.
export const B2_BATAS_BYTE = 10 * 1073741824

export type B2PrefixUsage = {
  prefix: string
  label: string
  ukuranByte: number
  jumlahObjek: number
}

export type B2Usage =
  | {
      ok: true
      ukuranByte: number
      jumlahObjek: number
      batasByte: number
      perPrefix: B2PrefixUsage[]
      diukurPada: string
    }
  | { ok: false; alasan: 'konfigurasi' | AlasanB2; kode?: string }

const CACHE_MS = 5 * 60 * 1000

// Prefix yang dikenal di bucket ini. Objek di luar keduanya dikelompokkan
// sebagai "lainnya" supaya total tetap cocok dengan jumlah sebenarnya.
const PREFIX_DIKENAL: { prefix: string; label: string }[] = [
  { prefix: 'foto-profil/', label: 'Foto profil' },
  { prefix: 'laporan/', label: 'Foto laporan' },
]

let cache: { sampai: number; hasil: B2Usage } | null = null
let sedangBerjalan: Promise<B2Usage> | null = null

export async function getB2Usage(): Promise<B2Usage> {
  if (cache && Date.now() < cache.sampai) return cache.hasil
  // Bila beberapa permintaan datang bersamaan selagi pengukuran berjalan,
  // semuanya menunggu pengukuran yang sama, bukan me-list bucket berkali-kali.
  if (sedangBerjalan) return sedangBerjalan
  sedangBerjalan = ukurPemakaian()
  try {
    const hasil = await sedangBerjalan
    cache = { sampai: Date.now() + CACHE_MS, hasil }
    return hasil
  } finally {
    sedangBerjalan = null
  }
}

async function ukurPemakaian(): Promise<B2Usage> {
  const { config } = getB2Config()
  if (!config) return { ok: false, alasan: 'konfigurasi' }
  const client = getB2Client(config)
  const perPrefix = new Map<string, B2PrefixUsage>()
  for (const { prefix, label } of PREFIX_DIKENAL) perPrefix.set(prefix, { prefix, label, ukuranByte: 0, jumlahObjek: 0 })
  let ukuranByte = 0
  let jumlahObjek = 0
  try {
    let token: string | undefined
    do {
      const hasil = await client.send(
        new ListObjectsV2Command({ Bucket: config.bucket, ContinuationToken: token, MaxKeys: 1000 }),
      )
      for (const objek of hasil.Contents ?? []) {
        const kunci = objek.Key ?? ''
        const ukuran = objek.Size ?? 0
        ukuranByte += ukuran
        jumlahObjek += 1
        const cocok = PREFIX_DIKENAL.find(({ prefix }) => kunci.startsWith(prefix))
        const grup = cocok
          ? perPrefix.get(cocok.prefix)!
          : (perPrefix.get('lainnya/') ??
            perPrefix.set('lainnya/', { prefix: 'lainnya/', label: 'Lainnya', ukuranByte: 0, jumlahObjek: 0 }).get('lainnya/')!)
        grup.ukuranByte += ukuran
        grup.jumlahObjek += 1
      }
      token = hasil.IsTruncated ? hasil.NextContinuationToken : undefined
    } while (token)
  } catch (error) {
    // Pesan galat asli hanya ke log server; klien hanya menerima alasannya
    // + kode galat S3 (nama + status HTTP, tanpa secret) supaya admin bisa
    // melihat penyebab pastinya di kartu pemakaian.
    console.error('[b2] gagal mengukur pemakaian bucket:', error)
    const detail = detailGalatB2(error)
    return { ok: false, alasan: detail.alasan, kode: detail.kode }
  }
  return {
    ok: true,
    ukuranByte,
    jumlahObjek,
    batasByte: B2_BATAS_BYTE,
    perPrefix: [...perPrefix.values()],
    diukurPada: new Date().toISOString(),
  }
}
