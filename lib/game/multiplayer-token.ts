// Token masuk ruang main bareng (multiplayer co-op 2-8 pemain).
// Ditandatangani HMAC dengan kunci turunan rahasia sesi yang sudah ada
// di Vercel (NEON_AUTH_COOKIE_SECRET), atau MULTIPLAYER_SECRET bila
// admin memasangnya. Jadi tidak ada rahasia baru yang harus disalin
// manual ke Worker: Worker Cloudflare memverifikasi token lewat
// callback ke /api/game/multiplayer/verify di situs ini.
// Token berisi id samaran (hash id akun) + nama depan saja: tanpa
// email, kelas, nomor absen, foto, atau lokasi.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

export const WS_URL_BAWAAN = 'wss://adiwiyata-ruang-bareng.suparmanpak803.workers.dev'

function kunciTanda(): string | null {
  const khusus = process.env.MULTIPLAYER_SECRET
  if (khusus && khusus.length >= 32) return khusus
  const sesi = process.env.NEON_AUTH_COOKIE_SECRET
  if (!sesi || sesi.length < 32) return null
  return createHash('sha256').update(`adiwiyata-multiplayer-v1:${sesi}`).digest('hex')
}

export type IsiTokenBareng = { sub: string; nama: string; exp: number }

export function buatTokenBareng(userId: string, namaDepan: string): string | null {
  const kunci = kunciTanda()
  if (!kunci) return null
  const payload: IsiTokenBareng = {
    sub: createHash('sha256').update(userId).digest('hex').slice(0, 24),
    nama: namaDepan.slice(0, 12),
    exp: Date.now() + 10 * 60_000,
  }
  const isi = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const tanda = createHmac('sha256', kunci).update(isi).digest('base64url')
  return `${isi}.${tanda}`
}

export function verifikasiTokenBareng(token: unknown): IsiTokenBareng | null {
  const kunci = kunciTanda()
  if (!kunci || typeof token !== 'string' || token.length > 512) return null
  const bagian = token.split('.')
  if (bagian.length !== 2) return null
  const [isi, tanda] = bagian
  if (!isi || !tanda) return null
  const harap = createHmac('sha256', kunci).update(isi).digest()
  let diberi: Buffer
  try {
    diberi = Buffer.from(tanda, 'base64url')
  } catch {
    return null
  }
  if (diberi.length !== harap.length || !timingSafeEqual(diberi, harap)) return null
  let payload: IsiTokenBareng
  try {
    payload = JSON.parse(Buffer.from(isi, 'base64url').toString('utf8'))
  } catch {
    return null
  }
  if (!payload || typeof payload !== 'object' || !payload.sub || !payload.nama) return null
  if (typeof payload.exp !== 'number' || payload.exp < Date.now()) return null
  return { sub: String(payload.sub).slice(0, 24), nama: String(payload.nama).slice(0, 12), exp: payload.exp }
}
