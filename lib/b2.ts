// Klien Backblaze B2 (S3-compatible) untuk penyimpanan foto profil.
// Semua nilai dibaca dari env Vercel Production (sudah diisi user 8 Des 2026):
//   B2_ENDPOINT, B2_REGION, B2_ACCESS_KEY_ID, B2_SECRET_ACCESS_KEY, B2_BUCKET_NAME
// Bucket privat: tidak ada URL publik; foto disajikan lewat route server
// /api/profil/foto (proxy). Nilai secret tidak pernah ditulis ke log/chat.
import { randomBytes } from 'node:crypto'
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

export const B2_ENV_VARS = [
  'B2_ENDPOINT',
  'B2_REGION',
  'B2_ACCESS_KEY_ID',
  'B2_SECRET_ACCESS_KEY',
  'B2_BUCKET_NAME',
] as const

export type B2Config = {
  endpoint: string
  region: string
  accessKeyId: string
  secretAccessKey: string
  bucket: string
}

// null + daftar nama yang hilang bila ada env yang belum diisi.
// Pemanggil menjawab 500 dengan pesan umum; nama env yang hilang hanya
// ditulis ke log server supaya tidak membocorkan konfigurasi ke klien.
// Nilai dipangkas (spasi di ujung karena salah salin dari dashboard
// membuat signature tidak cocok → 401) dan endpoint dinormalisasi
// (tambah https:// bila belum ada, buang garis miring di ujung) —
// perbaikan 9 Des 2026 (malam): dua kesalahan salin ini membuat SEMUA
// panggilan B2 gagal walau kuncinya benar.
export function getB2Config(): { config: B2Config | null; missing: string[] } {
  const values = B2_ENV_VARS.map((name) => (process.env[name] ?? '').trim())
  const missing = B2_ENV_VARS.filter((_, i) => values[i] === '')
  if (missing.length > 0) return { config: null, missing }
  const [endpointMentah, region, accessKeyId, secretAccessKey, bucket] = values
  let endpoint = endpointMentah
  if (!/^https?:\/\//i.test(endpoint)) endpoint = `https://${endpoint}`
  endpoint = endpoint.replace(/\/+$/, '')
  return { config: { endpoint, region, accessKeyId, secretAccessKey, bucket }, missing: [] }
}

let clientInstance: S3Client | null = null

export function getB2Client(config: B2Config): S3Client {
  if (!clientInstance) {
    clientInstance = new S3Client({
      endpoint: config.endpoint,
      region: config.region,
      credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
      // B2 memakai gaya path (https://s3.<region>.backblazeb2.com/<bucket>/...)
      // supaya endpoint kustom apa pun tetap jalan.
      forcePathStyle: true,
    })
  }
  return clientInstance
}

export async function b2PutObject(config: B2Config, key: string, bytes: Buffer, contentType: string): Promise<void> {
  await getB2Client(config).send(
    new PutObjectCommand({ Bucket: config.bucket, Key: key, Body: bytes, ContentType: contentType }),
  )
}

export async function b2GetObject(config: B2Config, key: string): Promise<{ body: ReadableStream; contentType: string } | null> {
  try {
    const result = await getB2Client(config).send(new GetObjectCommand({ Bucket: config.bucket, Key: key }))
    if (!result.Body) return null
    // Body di SDK v3 adalah stream web (ReadableStream) di runtime Node 18+.
    const body = result.Body as unknown as ReadableStream
    return { body, contentType: result.ContentType ?? 'image/jpeg' }
  } catch {
    return null
  }
}

// Hapus yang kegagalannya DILEMPAR ke pemanggil. Dipakai jalur yang
// wajib membuktikan objek benar-benar hilang sebelum baris datanya
// dibersihkan (retensi privasi, hapus laporan): kegagalan di sini
// dicatat ke antrean hapus objek untuk dicoba lagi, bukan ditelan.
// Menghapus kunci yang sudah tidak ada berhasil di S3/B2, jadi
// pengulangan aman (idempoten).
export async function b2DeleteObjectStrict(config: B2Config, key: string): Promise<void> {
  await getB2Client(config).send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }))
}

// Hapus best-effort: dipakai membersihkan foto lama setelah ganti foto.
// Kegagalan di sini tidak boleh menggagalkan unggahan (objek lama yang
// tertinggal hanya jadi sampah tak terpakai di bucket privat).
export async function b2DeleteObject(config: B2Config, key: string): Promise<void> {
  try {
    await b2DeleteObjectStrict(config, key)
  } catch (error) {
    console.error('[b2] gagal menghapus objek lama:', error)
  }
}

// Alasan galat B2 untuk pesan ke pengguna (admin). 'kredensial_salah'
// (401: key ID/secret salah atau kunci dihapus) dan 'endpoint_tidak_cocok'
// (400: endpoint/region tidak cocok dengan bucket) dipisah dari
// 'tidak_dapat_dihubungi' — sebelumnya semua galat non-403/404 jatuh ke
// tangkapan-semua itu sehingga penyebab sebenarnya tidak terlihat.
// 'kode' adalah nama galat S3 + status HTTP (mis. InvalidAccessKeyId
// (401)) — tanpa secret — supaya admin bisa melihat penyebab pastinya
// di halaman diagnostik.
export type AlasanB2 =
  | 'tidak_ada_izin_tulis'
  | 'bucket_tidak_ditemukan'
  | 'kredensial_salah'
  | 'endpoint_tidak_cocok'
  | 'tidak_dapat_dihubungi'

export type DetailGalatB2 = { alasan: AlasanB2; kode: string }

// Klasifikasi galat S3 supaya pesan ke pengguna bisa membedakan penyebab
// tanpa membocorkan detail internal. 403 dari B2 berarti kredensialnya
// benar (bisa baca) tapi kuncinya tidak punya izin tulis.
export function detailGalatB2(error: unknown): DetailGalatB2 {
  const nama = error instanceof Error ? error.name : ''
  const status = (error as { $metadata?: { httpStatusCode?: number } } | null)?.$metadata?.httpStatusCode
  const kode = status ? `${nama || 'Galat'} (${status})` : nama || 'tidak-diketahui'
  if (nama === 'AccessDenied' || nama === 'Forbidden' || status === 403) return { alasan: 'tidak_ada_izin_tulis', kode }
  if (nama === 'NoSuchBucket' || status === 404) return { alasan: 'bucket_tidak_ditemukan', kode }
  if (
    status === 401 ||
    nama === 'InvalidAccessKeyId' ||
    nama === 'SignatureDoesNotMatch' ||
    nama === 'AuthFailure' ||
    nama === 'InvalidClientTokenId'
  ) {
    return { alasan: 'kredensial_salah', kode }
  }
  if (
    status === 400 ||
    nama === 'AuthorizationHeaderMalformed' ||
    nama === 'InvalidRequest' ||
    nama === 'BadRequest'
  ) {
    return { alasan: 'endpoint_tidak_cocok', kode }
  }
  return { alasan: 'tidak_dapat_dihubungi', kode }
}

export type HasilUjiTulisB2 =
  | { ok: true; kunci: string }
  | { ok: false; alasan: AlasanB2 | 'konfigurasi'; kode?: string }

// Uji tulis B2 untuk /admin/diagnostik: PUT objek uji kecil, lalu hapus
// lagi. PutObject yang berhasil membuktikan kunci aplikasi B2 punya izin
// tulis — hal yang tidak dibuktikan kartu pemakaian (ListObjects, baca
// saja). Dipakai memastikan penyebab unggah foto profil gagal tanpa
// menebak.
export async function ujiTulisB2(): Promise<HasilUjiTulisB2> {
  const { config } = getB2Config()
  if (!config) return { ok: false, alasan: 'konfigurasi' }
  const kunci = `diagnostik-tulis/${Date.now()}-${randomBytes(8).toString('hex')}.txt`
  try {
    await b2PutObject(config, kunci, Buffer.from('Uji tulis B2 Adiwiyata55.', 'utf8'), 'text/plain')
  } catch (error) {
    console.error('[b2] uji tulis gagal:', error)
    const detail = detailGalatB2(error)
    return { ok: false, alasan: detail.alasan, kode: detail.kode }
  }
  // Bersihkan objek uji; kegagalan hapus tidak membatalkan hasil uji
  // (objeknya hanya beberapa byte di prefix diagnostik-tulis/).
  await b2DeleteObject(config, kunci)
  return { ok: true, kunci }
}
