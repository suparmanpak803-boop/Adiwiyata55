// Validasi server untuk simpanan game "Apa itu Adiwiyata" (Fase 1).
// Cerminan `isSaveValid` di lib/apa-itu-adiwiyata/storage.ts — aturan
// bentuknya sama (versi benar, nickname string, coins angka, tiap bab
// punya 3 tahap valid, streak + tugas valid) — ditambah batas wajar
// anti-curang seperlunya (angka dicek masuk akalnya, tanggal harian
// dicek terhadap tanggal server WIB supaya save lama tidak bisa dipakai
// klaim hadiah berulang). Anti-curang sempurna BUKAN target fase ini:
// yang dijaga adalah data tidak rusak dan tidak ada hadiah ganda yang mudah.
// Daftar id bab/tugas disalin di sini (bukan impor dari chapters.ts)
// supaya modul ini tidak menarik dependensi UI (lucide-react) ke route server.
// Sumber kebenaran bentuk: lib/apa-itu-adiwiyata/types.ts + storage.ts.

import type { CampaignSave } from './apa-itu-adiwiyata/types'

export const SAVE_VERSION = 1 as const

/** Pesan penolakan yang ramah (sesuai rencana Fase 1). */
export const SIMPANAN_TIDAK_VALID = 'Simpanan tidak valid, memakai simpanan di perangkat ini.'

const CHAPTER_IDS = ['gerbang', 'kantin', 'maggot', 'kompos', 'air-energi', 'biodiversitas'] as const
const TUGAS_IDS = [
  'bank-sampah',
  'lingkungan-sehat',
  'edu-lingkungan',
  'inovasi-hijau',
  'kantin-hijau',
  'data-hijau',
  'eco-communication',
  'jejaring-hijau',
] as const
const STATUS_TAHAP = ['locked', 'open', 'done'] as const
const PETA_VALID = ['rumah', 'gerbang', 'kantin', 'kebun', 'maggot', 'taman'] as const
const PAK_PLASTIK_VALID = ['netral', 'dibujuk', 'dilawan', 'dijebak'] as const
const JENIS_KELAMIN_VALID = ['siswa', 'siswi'] as const

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isInt(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
}

function isNum(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
}

function isStringArray(value: unknown, maxItems: number, maxLen: number): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= maxItems &&
    value.every((item) => typeof item === 'string' && item.length <= maxLen)
  )
}

/** Tanggal kalender YYYY-MM-DD yang benar-benar ada (menolak 2026-02-30). */
function isTanggalValid(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const d = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value
}

/**
 * Batas atas tanggal harian yang masih diterima: besok WIB. Toleransi
 * 1 hari karena tanggal di save adalah tanggal LOKAL perangkat pemain
 * (bisa beda zona waktu dari WIB, atau jam perangkat sedikit maju) —
 * tanggal jauh di masa depan tetap ditolak.
 */
function tanggalMaksDiterima(now: Date): string {
  return new Date(now.getTime() + (7 + 24) * 60 * 60 * 1000).toISOString().slice(0, 10)
}

/** null, atau tanggal valid yang tidak melebihi batas (server). */
function isTanggalHarianValid(value: unknown, tanggalMaks: string): value is string | null {
  if (value === null) return true
  return isTanggalValid(value) && value <= tanggalMaks
}

function isTahapValid(value: unknown): boolean {
  if (!isRecord(value)) return false
  if (!STATUS_TAHAP.includes(value.status as (typeof STATUS_TAHAP)[number])) return false
  if (!isInt(value.bestScore, 0, 1_000_000)) return false
  return true
}

function isProgresValid(value: unknown, ids: readonly string[]): boolean {
  if (!isRecord(value)) return false
  for (const id of ids) {
    const progres = value[id]
    if (!isRecord(progres)) return false
    if (!Array.isArray(progres.stages) || progres.stages.length !== 3) return false
    if (!progres.stages.every(isTahapValid)) return false
    if (typeof progres.done !== 'boolean' || typeof progres.badgeEarned !== 'boolean') return false
  }
  return true
}

function isStreakValid(value: unknown, tanggalMaks: string): boolean {
  if (value === undefined) return true
  if (!isRecord(value)) return false
  if (!isInt(value.count, 0, 3650)) return false
  if (!isTanggalHarianValid(value.lastDay, tanggalMaks)) return false
  if (typeof value.multiplierActive !== 'boolean') return false
  return true
}

function isTugasValid(value: unknown): boolean {
  if (value === undefined) return true
  return isProgresValid(value, TUGAS_IDS)
}

function isDuniaValid(value: unknown, nowMs: number): boolean {
  if (!isRecord(value)) return false
  if (!Array.isArray(value.petak) || value.petak.length !== 3) return false
  for (const p of value.petak) {
    if (!isRecord(p)) return false
    if (typeof p.id !== 'string' || typeof p.jenis !== 'string') return false
    if (!isInt(p.tahap, 0, 100)) return false
    if (typeof p.layu !== 'boolean') return false
    if (!isNum(p.terakhirDisiram, 0, nowMs + 5 * 60 * 1000)) return false
    if (!isNum(p.ditanam, 0, nowMs + 5 * 60 * 1000)) return false
  }
  if (!isRecord(value.maggot)) return false
  const m = value.maggot
  if (!isNum(m.lapar, 0, 1_000_000) || !isNum(m.tahap, 0, 1_000_000) || !isNum(m.kaliDiberiMakan, 0, 1_000_000)) return false
  if (m.terakhirPanenKasgot !== undefined && !isNum(m.terakhirPanenKasgot, 0, nowMs + 5 * 60 * 1000)) return false
  if (!isInt(value.sampahLiar, 0, 1_000_000)) return false
  if (typeof value.hariTerakhirKunjung !== 'string') return false
  return true
}

function isStringRecord(value: unknown, maxItems: number, maxLen: number): value is Record<string, string> {
  if (!isRecord(value)) return false
  const entries = Object.entries(value)
  if (entries.length > maxItems) return false
  return entries.every(([k, v]) => k.length <= maxLen && typeof v === 'string' && v.length <= maxLen)
}

function isNumberRecord(value: unknown, maxItems: number, min: number, max: number): value is Record<string, number> {
  if (!isRecord(value)) return false
  const entries = Object.entries(value)
  if (entries.length > maxItems) return false
  return entries.every(([k, v]) => k.length <= 100 && isNum(v, min, max))
}

/**
 * Apakah simpanan ini bentuknya sehat dan angkanya masuk akal?
 * Field yang TIDAK ADA (save lama) diterima bila `isSaveValid` di
 * storage.ts juga menerimanya; yang ditolak hanya yang ada tapi
 * bentuknya rusak atau angkanya tidak masuk akal. `now` bisa diisi
 * saat uji supaya tanggal server bisa dikendalikan.
 */
export function isGameSaveValid(value: unknown, now = new Date()): value is CampaignSave {
  if (!isRecord(value)) return false
  const v = value as Partial<CampaignSave> & Record<string, unknown>
  // Batas tanggal harian: besok WIB (toleransi zona waktu perangkat).
  const tanggalMaks = tanggalMaksDiterima(now)
  const nowMs = now.getTime()

  if (v.version !== SAVE_VERSION) return false
  if (typeof v.nickname !== 'string' || v.nickname.length > 20) return false
  if (typeof v.hideName !== 'boolean') return false
  if (v.jenisKelamin !== null && !JENIS_KELAMIN_VALID.includes(v.jenisKelamin as (typeof JENIS_KELAMIN_VALID)[number])) return false
  if (!isInt(v.coins, 0, 10_000_000)) return false
  if (!isStreakValid(v.streak, tanggalMaks)) return false
  if (!isProgresValid(v.chapters, CHAPTER_IDS)) return false
  if (!isTugasValid(v.tugas)) return false

  if (!isRecord(v.bestScores)) return false
  if (!isNumberRecord(v.bestScores, 200, 0, 1_000_000)) return false
  if (!isStringArray(v.unlockedCards, 500, 100)) return false
  if (!isStringArray(v.badges, 500, 100)) return false
  if (!isStringArray(v.species, 500, 100)) return false

  if (!isRecord(v.report)) return false
  for (const k of ['sampah', 'energi', 'air', 'hijau', 'biodiversitas'] as const) {
    if (!isNum(v.report[k], 0, 1_000_000)) return false
  }
  if (!isRecord(v.carryover)) return false
  if (typeof v.carryover.maggotKenaMinyak !== 'boolean' || typeof v.carryover.komposBau !== 'boolean') return false

  if (typeof v.muted !== 'boolean') return false
  if (!isNum(v.volumeMusik, 0, 1)) return false
  if (!isNum(v.volumeEfek, 0, 1)) return false
  if (typeof v.modeSatuKetukan !== 'boolean') return false
  if (!isDuniaValid(v.dunia, nowMs)) return false
  if (!isStringRecord(v.cerita, 500, 200)) return false
  if (!PAK_PLASTIK_VALID.includes(v.pakPlastik as (typeof PAK_PLASTIK_VALID)[number])) return false

  if (!isRecord(v.arkade)) return false
  for (const k of ['tangkap', 'kuis', 'trashketball'] as const) {
    if (!isInt(v.arkade[k], 0, 1_000_000)) return false
  }
  if (!isTanggalHarianValid(v.arkadeTanggal, tanggalMaks)) return false
  // Batas harian arkade game: maks 150 Koin Hijau/hari gabungan ketiga game.
  if (!isInt(v.arkadeKoinHariIni, 0, 150)) return false

  if (!isInt(v.lapar, 0, 100)) return false
  if (!isInt(v.haus, 0, 100)) return false
  if (!isInt(v.uang, 0, 100_000_000)) return false
  if (!isInt(v.koinDaun, 0, 1_000_000)) return false
  if (!isStringArray(v.inventaris, 200, 100)) return false
  if (v.kostumDipakai !== null && (typeof v.kostumDipakai !== 'string' || v.kostumDipakai.length > 100)) return false
  if (!isInt(v.pohonDitanam, 0, 10_000)) return false
  if (!isTanggalHarianValid(v.bekalTanggal, tanggalMaks)) return false
  if (!isInt(v.bekalDipakai, 0, 10)) return false
  // Hadiah Harian: tanggal klaim terakhir tidak boleh di masa depan
  // (jam server) — save lama bertanggal depan tidak bisa dipakai
  // klaim hadiah berulang.
  if (!isTanggalHarianValid(v.hadiahTerakhir, tanggalMaks)) return false
  if (!isInt(v.hadiahSiklus, 1, 7)) return false
  if (!isInt(v.skorAdiwiyata, 0, 1_000_000)) return false
  if (typeof v.sepatuEco !== 'boolean' || typeof v.pinDuta !== 'boolean' || typeof v.panelSurya !== 'boolean') return false
  if (!isRecord(v.buffBerakhir)) return false
  for (const [, expiry] of Object.entries(v.buffBerakhir)) {
    // Buff gear hanya 10 menit; toleransi jam perangkat: maks besok.
    if (!isNum(expiry, 0, nowMs + 24 * 60 * 60 * 1000)) return false
  }
  if (!isTanggalHarianValid(v.bekalDaruratTanggal, tanggalMaks)) return false
  if (!PETA_VALID.includes(v.petaAktif as (typeof PETA_VALID)[number])) return false
  if (!isTanggalHarianValid(v.ibuTanggal, tanggalMaks)) return false
  if (!isTanggalHarianValid(v.kasurTanggal, tanggalMaks)) return false
  if (v.kulkasTerakhir !== null && !isNum(v.kulkasTerakhir, 0, nowMs + 5 * 60 * 1000)) return false
  if (!isRecord(v.sampahDibawa)) return false
  for (const [, jumlah] of Object.entries(v.sampahDibawa)) {
    if (!isInt(jumlah, 1, 10_000)) return false
  }
  if (v.completedAt !== null && typeof v.completedAt !== 'string') return false
  if (typeof v.updatedAt !== 'string') return false
  const updatedMs = Date.parse(v.updatedAt)
  if (Number.isNaN(updatedMs) || updatedMs > nowMs + 5 * 60 * 1000) return false
  return true
}
