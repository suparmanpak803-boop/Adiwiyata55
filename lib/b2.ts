// Klien Backblaze B2 (S3-compatible) untuk penyimpanan foto profil.
// Semua nilai dibaca dari env Vercel Production (sudah diisi user 8 Des 2026):
//   B2_ENDPOINT, B2_REGION, B2_ACCESS_KEY_ID, B2_SECRET_ACCESS_KEY, B2_BUCKET_NAME
// Bucket privat: tidak ada URL publik; foto disajikan lewat route server
// /api/profil/foto (proxy). Nilai secret tidak pernah ditulis ke log/chat.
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
export function getB2Config(): { config: B2Config | null; missing: string[] } {
  const values = B2_ENV_VARS.map((name) => process.env[name] ?? '')
  const missing = B2_ENV_VARS.filter((_, i) => values[i] === '')
  if (missing.length > 0) return { config: null, missing }
  const [endpoint, region, accessKeyId, secretAccessKey, bucket] = values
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

// Hapus best-effort: dipakai membersihkan foto lama setelah ganti foto.
// Kegagalan di sini tidak boleh menggagalkan unggahan (objek lama yang
// tertinggal hanya jadi sampah tak terpakai di bucket privat).
export async function b2DeleteObject(config: B2Config, key: string): Promise<void> {
  try {
    await getB2Client(config).send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }))
  } catch (error) {
    console.error('[b2] gagal menghapus objek lama:', error)
  }
}
