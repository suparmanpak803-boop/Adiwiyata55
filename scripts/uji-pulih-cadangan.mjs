// Uji pulih cadangan Adiwiyata55 tanpa menyentuh produksi.
//
// Pakai: node scripts/uji-pulih-cadangan.mjs <berkas-backup.json.gz.enc>
//
// Memeriksa berkas cadangan hasil /api/cron/backup: gzip terbaca, JSON
// berformat adiwiyata55-backup-json/1, tabel wajib ada, tidak ada tabel
// kredensial/sesi, baris tiap tabel berupa larik objek, dan menyusun
// rencana pulih kering (urutan tabel + jumlah baris) tanpa menulis ke
// database mana pun. Pulih sungguhan tetap: buat database Neon cabang
// kosong, jalankan db/semua-migrasi.sql, lalu masukkan baris per tabel
// dari berkas ini; skrip ini membuktikan berkasnya layak sebelum itu.
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createDecipheriv } from 'node:crypto'

const TABEL_WAJIB = [
  'neon_auth.user',
  'public.adiwiyata_classes',
  'public.adiwiyata_deposits',
  'public.adiwiyata_user_roles',
  'public.game_saves',
]
const TABEL_TERLARANG = ['neon_auth.session', 'neon_auth.verification', 'neon_auth.account']

const berkas = process.argv[2]
if (!berkas) {
  console.error('Pakai: node scripts/uji-pulih-cadangan.mjs <berkas-backup.json.gz.enc>')
  process.exit(2)
}

let payload
try {
  let raw = readFileSync(berkas)
  const magic = Buffer.from('ADIWIYATA55-BACKUP-ENC/1\n')
  if (raw.subarray(0, magic.length).equals(magic)) {
    const hex = process.env.BACKUP_ENCRYPTION_KEY || ''
    const key = /^[0-9a-fA-F]{64}$/.test(hex) ? Buffer.from(hex, 'hex') : Buffer.from(hex, 'base64')
    if (key.length !== 32) throw new Error('BACKUP_ENCRYPTION_KEY 32 byte wajib untuk berkas .enc')
    const body = raw.subarray(magic.length)
    const decipher = createDecipheriv('aes-256-gcm', key, body.subarray(0, 12))
    decipher.setAuthTag(body.subarray(12, 28))
    raw = Buffer.concat([decipher.update(body.subarray(28)), decipher.final()])
  }
  payload = JSON.parse(gunzipSync(raw).toString('utf8'))
} catch (error) {
  console.error(`GAGAL: berkas tidak terbaca sebagai gzip JSON (${error.message})`)
  process.exit(1)
}

const masalah = []
if (payload.app !== 'adiwiyata55') masalah.push(`app bukan adiwiyata55: ${payload.app}`)
if (payload.format !== 'adiwiyata55-backup-json/1') masalah.push(`format tidak dikenal: ${payload.format}`)
if (!payload.exported_at || Number.isNaN(Date.parse(payload.exported_at))) {
  masalah.push('exported_at hilang atau tidak valid')
}
const tables = payload.tables ?? {}
for (const nama of TABEL_WAJIB) {
  if (!Array.isArray(tables[nama])) masalah.push(`tabel wajib hilang: ${nama}`)
}
for (const nama of TABEL_TERLARANG) {
  if (nama in tables) masalah.push(`tabel kredensial ikut tercadangkan: ${nama}`)
}
let totalBaris = 0
for (const [nama, baris] of Object.entries(tables)) {
  if (!Array.isArray(baris)) {
    masalah.push(`tabel ${nama} bukan larik`)
    continue
  }
  totalBaris += baris.length
  if (baris.some((row) => row === null || typeof row !== 'object' || Array.isArray(row))) {
    masalah.push(`tabel ${nama} memuat baris bukan objek`)
  }
}

console.log(`Cadangan ${payload.exported_at}: ${Object.keys(tables).length} tabel, ${totalBaris} baris.`)
for (const nama of Object.keys(tables).sort()) {
  console.log(`  ${nama}: ${Array.isArray(tables[nama]) ? tables[nama].length : '?'} baris`)
}
if (Array.isArray(payload.notes) && payload.notes.length) {
  console.log('Catatan cadangan:')
  for (const note of payload.notes) console.log(`  - ${note}`)
}
if (masalah.length) {
  console.error('GAGAL uji pulih kering:')
  for (const item of masalah) console.error(`  - ${item}`)
  process.exit(1)
}
console.log('LULUS uji pulih kering: berkas layak dipulihkan ke database kosong sesudah skema dari db/semua-migrasi.sql.')
