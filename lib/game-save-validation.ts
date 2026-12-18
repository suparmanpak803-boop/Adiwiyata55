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
import { totalHadiahLevelKoin } from './apa-itu-adiwiyata/rpg'
import { HADIAH_TEKA_TEKI } from './apa-itu-adiwiyata/content/teka-teki'
import {
  ENDING_BARU,
  HADIAH_KOIN_BAB_BARU,
  HADIAH_KOIN_ENDING_BARU,
  HADIAH_KOIN_MISI_TAMBAHAN_BARU,
  MISI_TAMBAHAN_BARU,
} from './apa-itu-adiwiyata/misi-baru/cerita-baru'
import {
  KATALOG_PENAMPILAN,
  PETA_ID_LAMA,
  SLOT_AKSESORIS,
  normalisasiPenampilan,
} from './apa-itu-adiwiyata/content/penampilan'
import { GEAR, KOSTUM } from './apa-itu-adiwiyata/content/toko'

export const SAVE_VERSION = 1 as const

/** Pesan penolakan yang ramah (sesuai rencana Fase 1). */
export const SIMPANAN_TIDAK_VALID = 'Simpanan tidak valid.'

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
const ID_PENAMPILAN_WAJIB = ['rambut', 'warnaRambut', 'baju', 'bawah', 'sepatu'] as const
const ID_PENAMPILAN_OPSIONAL = ['mata', 'ekspresi', 'alis'] as const
const SLOT_PENAMPILAN = ['kepala', 'wajah', 'leher', 'bahu', 'depan', 'belakang', 'pinggang'] as const

function isIdPenampilanValid(value: unknown): boolean {
  return typeof value === 'string' && value.length > 0 && value.length <= 40
}

/** Bentuk satu pilihan penampilan (tanpa preset di dalamnya). Field
 * chibi detail boleh tidak ada; bila ada harus berbentuk benar. */
function isPilihanPenampilanValid(value: unknown): boolean {
  if (!isRecord(value)) return false
  for (const k of ID_PENAMPILAN_WAJIB) {
    if (!isIdPenampilanValid(value[k])) return false
  }
  for (const k of ID_PENAMPILAN_OPSIONAL) {
    if (value[k] !== undefined && !isIdPenampilanValid(value[k])) return false
  }
  for (const k of SLOT_PENAMPILAN) {
    if (value[k] !== null && !isIdPenampilanValid(value[k])) return false
  }
  if (value.warnaKulit !== undefined && !isInt(value.warnaKulit, 0, 11)) return false
  if (
    value.tipeBadan !== undefined &&
    value.tipeBadan !== 'ramping' &&
    value.tipeBadan !== 'sedang' &&
    value.tipeBadan !== 'berisi'
  ) {
    return false
  }
  if (
    value.tinggi !== undefined &&
    value.tinggi !== 'pendek' &&
    value.tinggi !== 'sedang' &&
    value.tinggi !== 'tinggi'
  ) {
    return false
  }
  if (value.hijab !== undefined && value.hijab !== null) {
    if (!isRecord(value.hijab)) return false
    if (!isIdPenampilanValid(value.hijab.model) || !isIdPenampilanValid(value.hijab.warna)) return false
  }
  return true
}

function isPenampilanValid(value: unknown): boolean {
  if (!isPilihanPenampilanValid(value)) return false
  const preset = (value as Record<string, unknown>).presetOutfit
  if (preset === undefined) return true
  if (!Array.isArray(preset) || preset.length > 5) return false
  return preset.every(
    (p) =>
      isRecord(p) &&
      typeof p.nama === 'string' &&
      p.nama.length > 0 &&
      p.nama.length <= 30 &&
      isPilihanPenampilanValid(p.pilihan),
  )
}

const ASPEK_BARU_IDS = ['bersih', 'sampah', 'hijau', 'air', 'energi', 'inovasi'] as const

/** Enam aspek cerita baru, masing-masing bilangan bulat 0-100. */
function isAspekBaruValid(value: unknown): boolean {
  if (!isRecord(value)) return false
  if (Object.keys(value).length > ASPEK_BARU_IDS.length) return false
  return ASPEK_BARU_IDS.every((id) => isInt(value[id], 0, 100))
}

/** Array nomor bab cerita baru (1-6), jumlah terbatas. */
function isBabArrayValid(value: unknown): boolean {
  return Array.isArray(value) && value.length <= 6 && value.every((n) => isInt(n, 1, 6))
}

/** Satu cuplikan awal bab: hanya keadaan cerita, rentang sama seperti
 * keadaan utamanya. Ukuran dibatasi lewat batas entri pilihan dan
 * batas total cuplikan di isCeritaBaruValid. */
function isCuplikanCeritaValid(value: unknown): boolean {
  if (!isRecord(value)) return false
  if (!isAspekBaruValid(value.aspek)) return false
  if (!isStringArray(value.sekutu, 6, 50)) return false
  if (!isInt(value.hatiPlastik, 0, 6)) return false
  if (!isInt(value.jalanPintas, 0, 6)) return false
  if (!isInt(value.aksiWarga, 0, 3)) return false
  if (!isStringArray(value.pin, 20, 50)) return false
  if (!isStringRecord(value.pilihan, 50, 100)) return false
  // Fase 3: daftar misi tambahan saat cuplikan diambil; cuplikan lama
  // tanpa field ini tetap sah.
  if (value.misiTambahanSelesai !== undefined && !isStringArray(value.misiTambahanSelesai, 8, 50)) {
    return false
  }
  return true
}

/**
 * Bentuk field ceritaBaru rombak misi (Fase 2). Field boleh tidak ada
 * (simpanan lama / cerita baru belum dimulai); bila ada, seluruh
 * bentuknya harus benar dan angkanya dalam rentang desain: aspek
 * 0-100, hatiPlastik 0-6, jalanPintas 0-6, aksiWarga 0-3. Cuplikan
 * hanya kunci bab 1-6 dan ukuran totalnya dibatasi supaya simpanan
 * tidak membengkak. Validasi ini tidak bergantung pada saklar misi
 * baru: rollback saklar tidak boleh menolak simpanan yang sudah
 * berisi cerita baru.
 */
function isCeritaBaruValid(value: unknown): boolean {
  if (!isRecord(value)) return false
  if (typeof value.mulai !== 'boolean') return false
  if (!isInt(value.babBerikut, 1, 7)) return false
  if (!isAspekBaruValid(value.aspek)) return false
  if (!isStringArray(value.sekutu, 6, 50)) return false
  if (!isInt(value.hatiPlastik, 0, 6)) return false
  if (!isInt(value.jalanPintas, 0, 6)) return false
  if (!isInt(value.aksiWarga, 0, 3)) return false
  if (!isStringArray(value.pin, 20, 50)) return false
  if (!isStringRecord(value.pilihan, 100, 100)) return false
  if (!isBabArrayValid(value.babSelesai)) return false
  if (!isNumberRecord(value.miniTerbaik, 20, 0, 20)) return false
  if (!isBabArrayValid(value.hadiahBab)) return false
  if (!isRecord(value.cuplikan)) return false
  const entriCuplikan = Object.entries(value.cuplikan)
  if (entriCuplikan.length > 6) return false
  for (const [kunci, isi] of entriCuplikan) {
    if (!['1', '2', '3', '4', '5', '6'].includes(kunci)) return false
    if (!isCuplikanCeritaValid(isi)) return false
  }
  // Batas ukuran cuplikan keseluruhan (byte JSON): enam cuplikan ramping
  // jauh di bawah ini; yang menembusnya pasti bukan cuplikan sah.
  if (JSON.stringify(value.cuplikan).length > 12_000) return false
  // Field aditif Fase 3 (misi tambahan, galeri ending, registri
  // hadiah ending, lencana cerita): boleh tidak ada di simpanan lama;
  // bila ada, bentuknya harus benar. Id tidak dikenal diterima di
  // sini (rollback/versi campuran tidak boleh mengunci simpanan),
  // tetapi plafon koin hanya menghitung id yang dikenal.
  if (value.misiTambahanSelesai !== undefined && !isStringArray(value.misiTambahanSelesai, 8, 50)) {
    return false
  }
  if (value.endingDidapat !== undefined && !isStringArray(value.endingDidapat, 20, 80)) return false
  if (
    value.endingTerakhir !== undefined &&
    (typeof value.endingTerakhir !== 'string' || value.endingTerakhir.length > 80)
  ) {
    return false
  }
  if (value.hadiahEnding !== undefined && !isStringArray(value.hadiahEnding, 20, 80)) return false
  if (value.lencanaCerita !== undefined && !isStringArray(value.lencanaCerita, 50, 80)) return false
  return true
}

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
  if (!isStringArray(v.inventaris, 300, 100)) return false
  if (v.kostumDipakai !== null && (typeof v.kostumDipakai !== 'string' || v.kostumDipakai.length > 100)) return false
  // Penampilan Ruang Ganti: boleh tidak ada (simpanan lama sebelum fitur
  // ini); bila ada, bentuknya harus benar — id string terbatas panjang,
  // slot aksesoris boleh null. Field chibi detail (mata/ekspresi/alis/
  // warnaKulit/tipeBadan/tinggi/hijab/presetOutfit) boleh tidak ada
  // (simpanan sebelum upgrade); bila ada bentuknya dijaga. Id tak
  // dikenal dinormalisasi ke bawaan di klien (normalisasiPenampilan),
  // di sini cukup bentuknya yang dijaga.
  if (v.penampilan !== undefined) {
    if (!isPenampilanValid(v.penampilan)) return false
  }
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
  // Genre baru (visual novel + RPG + puzzle): field boleh tidak ada
  // (simpanan lama); bila ada, bentuknya harus benar.
  if (v.suaraDialog !== undefined && typeof v.suaraDialog !== 'boolean') return false
  if (v.kurangiAnimasi !== undefined && typeof v.kurangiAnimasi !== 'boolean') return false
  if (v.pilihanNpc !== undefined && !isStringRecord(v.pilihanNpc, 100, 100)) return false
  if (v.dekatNpc !== undefined && !isNumberRecord(v.dekatNpc, 100, 0, 99)) return false
  if (
    v.hadiahLevel !== undefined &&
    !(Array.isArray(v.hadiahLevel) && v.hadiahLevel.length <= 20 && v.hadiahLevel.every((n) => isInt(n, 2, 10)))
  ) {
    return false
  }
  if (v.tekaTekiSelesai !== undefined && !isStringArray(v.tekaTekiSelesai, 50, 50)) return false
  // Cerita baru rombak misi (Fase 2): field aditif opsional, boleh
  // tidak ada (simpanan lama / belum mulai); bila ada bentuk dan
  // rentangnya dijaga (lihat isCeritaBaruValid). Apa pun keadaan
  // saklar misi baru, simpanan berisi cerita baru tetap diterima.
  if (v.ceritaBaru !== undefined && !isCeritaBaruValid(v.ceritaBaru)) return false
  if (v.completedAt !== null && typeof v.completedAt !== 'string') return false
  if (typeof v.updatedAt !== 'string') return false
  const updatedMs = Date.parse(v.updatedAt)
  if (Number.isNaN(updatedMs) || updatedMs > nowMs + 5 * 60 * 1000) return false
  return true
}

// ---------------------------------------------------------------------------
// Batas kenaikan Koin Hijau (K-3, audit keamanan 7 Des 2026).
//
// Koin kampanye bisa dipalsukan satu POST karena server hanya memeriksa
// rentang 0..10.000.000. Perbaikan ini membandingkan kiriman dengan
// simpanan server sebelumnya: hanya KENAIKAN yang diperiksa (koin boleh
// berkurang karena belanja di Eco-Shop), dan batasnya dihitung dari
// ekonomi game yang sebenarnya — bukan angka tebakan:
//
// Sumber koin harian (berulang, batas per hari kalender):
// - Arkade (Tangkap + Kuis + Trashketball): maks 150/hari gabungan
//   (BATAS_KOIN_ARKADE_HARIAN, dijepit ulang di reducer ARKADE_KOIN).
// - Hadiah Harian: maks 150/hari (hari ke-7 siklus, HADIAH_HARIAN).
// - Perawatan dunia: siram 5 x 3 petak (1x/petak/hari) + beri makan
//   Magi 5 (1x/hari) + panen kasgot 20 (1x/hari) + panen tanaman 20 x
//   3 petak (tumbuh berhari-hari, jarang siap bersamaan) + bersihkan
//   sampah liar 5/item.
// - Pilah / Bank Sampah: 5 koin/item; sampah liar muncul +1/hari dan
//   dibatasi 12 sekaligus (MAKS_SAMPAH_LIAR), jadi maks 60/hari.
//   Total harian terburuk: 150 + 150 + 15 + 5 + 20 + 60 + 60 = 460.
//   BATAS_KOIN_HARIAN = 500 memberi margin 40 di atas itu.
//
// Sumber koin sekali-jalan (tidak berulang, dihitung dari simpanan
// itu sendiri lewat plafonKoinSekali):
// - Tahap misi: skor 0..100 per tahap (semua minigame menjepit skor ke
//   100), 42 tahap (6 bab x 3 + 8 tugas x 3); replay hanya membayar
//   SELISIH skor terbaik, jadi seumur hidup maks 42 x 100 = 4.200.
//   Pengali streak x2 dan bonus Tas Kain +5/tahap menaikkan plafon
//   menjadi 42 x (100 x 2 + 5) = 8.610.
// - Epilog cerita bercabang: 15/30 koin per bab, sekali per bab,
//   maks 6 x 30 = 180.
// - Bab cerita baru rombak misi: HADIAH_KOIN_BAB_BARU (60) sekali per
//   bab, tercatat di ceritaBaru.hadiahBab (Bab 1-6, maks 360).
// - Misi tambahan baru: HADIAH_KOIN_MISI_TAMBAHAN_BARU (30, usulan
//   sementara Fase 3) sekali per misi, tercatat di
//   ceritaBaru.misiTambahanSelesai (8 misi, maks 240).
// - Ending Hari Penilaian: HADIAH_KOIN_ENDING_BARU (100, usulan
//   sementara Fase 3) sekali per ending, tercatat di
//   ceritaBaru.hadiahEnding (6 ending, maks 600).
//   Tanpa ketiganya, hadiah cerita baru yang sah membuat simpanan
//   pemain ditolak 409 berulang. Id/nomor tidak dikenal diabaikan
//   supaya plafon tidak bisa dinaikkan dengan mengarang registri.
//
// Aturan (diperketat P1 audit 18 Des 2026): kenaikan <= (plafon
// sekali-jalan baru - plafon lama) + sisa jatah harian WIB menurut
// penanda server (kolom penanda_harian). Jatah tidak lagi diperbarui
// pada tiap kiriman; pemain yang simpanannya tertunda berhari-hari
// boleh menyusul sebanyak hari yang berlalu (dijepit 30 hari), tetapi
// rata-rata kenaikannya tidak melebihi BATAS_KOIN_HARIAN per hari.
// Simpanan pertama tidak punya pembanding: jendelanya 30 hari
// (pemain bisa main offline sebulan sebelum sinkron pertama), jadi
// plafonnya 8.790 + 500 x 30 = 23.790. Itu longgar tapi tetap menutup
// serangan +10.000.000; penyelewengan di bawah plafon tetap bisa
// ditindak admin lewat diblokir_leaderboard.
/** Koin Hijau terbanyak yang bisa didapat dari sumber harian dalam sehari. */
export const BATAS_KOIN_HARIAN = 500
/** Skor tertinggi satu tahap (semua minigame menjepit skor ke 100). */
export const SKOR_TAHAP_MAKS = 100
/** Bonus epilog tertinggi per bab (30 bila pilihan "baik", 15 bila lain). */
export const BONUS_EPILOG_MAKS = 30
/** Jendela hari untuk simpanan pertama (main offline sebelum sinkron). */
export const JANELA_SIMAPAN_PERTAMA_HARI = 30
/** Batas atas penskalaan hari sejak simpanan terakhir. */
export const JANELA_HARI_MAKS = 30

function skorTahapTerbaik(bestScores: unknown, kunci: string): number {
  if (!isRecord(bestScores)) return 0
  const nilai = bestScores[kunci]
  if (typeof nilai !== 'number' || !Number.isFinite(nilai)) return 0
  return Math.min(Math.max(0, Math.floor(nilai)), SKOR_TAHAP_MAKS)
}

/**
 * Plafon koin sekali-jalan sebuah simpanan: jumlah Koin Hijau terbanyak
 * yang mungkin didapat dari progres tahap + epilog yang tercatat di
 * simpanan itu. Kunci tahap yang tidak dikenal diabaikan (penyerang
 * tidak bisa menaikkan plafon dengan menambah kunci palsu di
 * bestScores); skor per tahap dijepit ke 100. Pengali streak x2 dan
 * bonus Tas Kain +5 dipakai tanpa syarat — ini batas ATAS, bukan
 * hitungan persis.
 */
export function plafonKoinSekali(save: unknown): number {
  if (!isRecord(save)) return 0
  let plafon = 0
  const terbaik = save.bestScores
  // P2: registri hanya menaikkan plafon bila ada progres pendukungnya
  // di simpanan yang sama. Skor tahap di bestScores harus didukung
  // tahap yang tercatat selesai (atau bestScore tahap itu sendiri);
  // mengarang bestScores saja tidak lagi menaikkan plafon.
  const skorTahapDidukung = (
    progres: unknown,
    id: string,
    tahap: number,
    kunci: string,
  ): number => {
    const skor = skorTahapTerbaik(terbaik, kunci)
    if (skor <= 0) return 0
    const bab = isRecord(progres) && isRecord(progres[id]) ? progres[id] : null
    const stages = bab && Array.isArray(bab.stages) ? bab.stages : []
    const st = isRecord(stages[tahap]) ? stages[tahap] : null
    if (!st) return 0
    const terbaikTahap =
      typeof st.bestScore === 'number' && Number.isFinite(st.bestScore)
        ? Math.min(Math.max(0, Math.floor(st.bestScore)), SKOR_TAHAP_MAKS)
        : 0
    if (st.status === 'done') return Math.max(skor, terbaikTahap)
    return Math.min(skor, terbaikTahap)
  }
  for (const bab of CHAPTER_IDS) {
    for (let tahap = 0; tahap < 3; tahap++) {
      const skor = skorTahapDidukung(save.chapters, bab, tahap, `${bab}:${tahap}`)
      plafon += skor * 2 + (skor > 0 ? 5 : 0)
    }
  }
  for (const tugas of TUGAS_IDS) {
    for (let tahap = 0; tahap < 3; tahap++) {
      const skor = skorTahapDidukung(save.tugas, tugas, tahap, `tugas:${tugas}:${tahap}`)
      plafon += skor * 2 + (skor > 0 ? 5 : 0)
    }
  }
  const chapters = isRecord(save.chapters) ? save.chapters : {}
  for (const bab of CHAPTER_IDS) {
    if (isRecord(chapters[bab]) && chapters[bab].done === true) plafon += BONUS_EPILOG_MAKS
  }
  // Hadiah naik level (RPG): hanya sampai level yang dicapai progresnya,
  // dihitung dari progres simpanan itu sendiri (lihat rpg.ts).
  plafon += totalHadiahLevelKoin(save as Parameters<typeof totalHadiahLevelKoin>[0])
  // Hadiah Teka-Teki Bak: sekali per level, id tidak dikenal diabaikan.
  const teka = Array.isArray(save.tekaTekiSelesai) ? save.tekaTekiSelesai : []
  for (const id of new Set(teka)) {
    if (typeof id === 'string') plafon += HADIAH_TEKA_TEKI[id] ?? 0
  }
  // Hadiah cerita baru rombak misi, dibaca dari registri di simpanan
  // itu sendiri: bab sekali per bab unik 1-6, misi tambahan sekali
  // per id misi yang dikenal, ending sekali per id ending yang
  // dikenal. Nomor/id karangan diabaikan supaya plafon tidak bisa
  // dinaikkan dengan mengarang registri.
  const ceritaBaru = isRecord(save.ceritaBaru) ? save.ceritaBaru : {}
  const hadiahBab = Array.isArray(ceritaBaru.hadiahBab) ? ceritaBaru.hadiahBab : []
  // P2: hadiah bab hanya dihitung bila babnya punya progres
  // pendukung: tercatat selesai, punya cuplikan awal, skor mini
  // terbaik, atau pilihan cerita bab itu. Sesudah ulang dari bab
  // awal, babSelesai menyusut tetapi cuplikan/miniTerbaik/pilihan
  // tetap ada, jadi pemain sah tidak kehilangan plafonnya.
  const babSelesai = new Set(Array.isArray(ceritaBaru.babSelesai) ? ceritaBaru.babSelesai : [])
  const cuplikan = isRecord(ceritaBaru.cuplikan) ? ceritaBaru.cuplikan : {}
  const miniTerbaik = isRecord(ceritaBaru.miniTerbaik) ? ceritaBaru.miniTerbaik : {}
  const pilihanCerita = isRecord(ceritaBaru.pilihan) ? ceritaBaru.pilihan : {}
  for (const bab of new Set(hadiahBab)) {
    if (typeof bab !== 'number' || !Number.isInteger(bab) || bab < 1 || bab > 6) continue
    const didukung =
      babSelesai.has(bab) ||
      isRecord(cuplikan[String(bab)]) ||
      (typeof miniTerbaik[`bab${bab}`] === 'number' && (miniTerbaik[`bab${bab}`] as number) > 0) ||
      Object.keys(pilihanCerita).some((k) => k.startsWith(`bab${bab}-`))
    if (didukung) plafon += HADIAH_KOIN_BAB_BARU
  }
  const idMisiDikenal = new Set<string>(MISI_TAMBAHAN_BARU.map((m) => m.id))
  const misiSelesai = Array.isArray(ceritaBaru.misiTambahanSelesai)
    ? ceritaBaru.misiTambahanSelesai
    : []
  for (const id of new Set(misiSelesai)) {
    if (typeof id === 'string' && idMisiDikenal.has(id)) {
      plafon += HADIAH_KOIN_MISI_TAMBAHAN_BARU
    }
  }
  const idEndingDikenal = new Set<string>(ENDING_BARU.map((e) => e.id))
  const hadiahEnding = Array.isArray(ceritaBaru.hadiahEnding) ? ceritaBaru.hadiahEnding : []
  // P2: hadiah ending hanya dihitung bila endingnya ada di galeri.
  const endingDidapat = new Set(
    Array.isArray(ceritaBaru.endingDidapat) ? ceritaBaru.endingDidapat : [],
  )
  for (const id of new Set(hadiahEnding)) {
    if (typeof id === 'string' && idEndingDikenal.has(id) && endingDidapat.has(id)) {
      plafon += HADIAH_KOIN_ENDING_BARU
    }
  }
  return plafon
}

function koinSaldo(save: unknown): number {
  if (!isRecord(save)) return 0
  const koin = save.coins
  return typeof koin === 'number' && Number.isFinite(koin) ? Math.floor(koin) : 0
}

/** Tanggal kalender WIB (UTC+7) YYYY-MM-DD dari waktu server. */
export function tanggalWIB(now: Date): string {
  return new Date(now.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

/** Selisih hari kalender dari `dari` ke `sampai` (YYYY-MM-DD), boleh negatif. */
function selisihHariKalender(dari: string, sampai: string): number {
  const a = Date.parse(`${dari}T00:00:00Z`)
  const b = Date.parse(`${sampai}T00:00:00Z`)
  if (Number.isNaN(a) || Number.isNaN(b)) return 0
  return Math.round((b - a) / 86_400_000)
}

/**
 * Penanda harian server (P1, audit 18 Des 2026): total kenaikan
 * harian yang SUDAH diberikan pada tanggal WIB `tanggal`, disimpan
 * di kolom `penanda_harian` baris game_saves (dibuat sendiri oleh
 * route, tanpa migrasi manual). Tanpa penanda ini batas 500/hari
 * bisa dipakai ulang pada tiap kiriman karena jendela lama selalu
 * minimal 1 hari.
 */
export interface PenandaHarian {
  tanggal: string
  /** Kenaikan Koin Hijau dari sumber harian yang sudah diberikan. */
  koin: number
  /** Kenaikan uang (Rp) yang sudah diberikan. */
  uang: number
  /** Kenaikan Koin Daun yang sudah diberikan. */
  daun: number
  /** Penghitung arkade tertinggi yang pernah diterima server. */
  arkadeTanggal: string | null
  arkadeKoin: number
}

/** Batas kenaikan uang per hari: uang saku Ibu 5.000 + hadiah harian
 * 5.000 + setor bank sampah stok lama (dibatasi koin 500/hari, jadi
 * maks sekitar 100 sampah x Rp500) — 75.000 memberi margin di atas
 * permainan sah terberat. */
export const BATAS_UANG_HARIAN = 75_000
/** Batas kenaikan Koin Daun per hari: hadiah harian maks 25, ditambah
 * sumber sekali-jalan yang bisa terkumpul dalam sehari speedrun
 * (misi lama 14 x 20, bab sendiri 6 x 10, hadiah level maks 540) —
 * 1.000 di atas total sah itu. */
export const BATAS_DAUN_HARIAN = 1_000

function penandaKosong(tanggal: string): PenandaHarian {
  return { tanggal, koin: 0, uang: 0, daun: 0, arkadeTanggal: null, arkadeKoin: 0 }
}

/** Penanda dari JSONB mentah; null bila belum ada/rusak. */
export function normalisasiPenanda(value: unknown): PenandaHarian | null {
  if (!isRecord(value)) return null
  if (!isTanggalValid(value.tanggal)) return null
  const angka = (v: unknown, maks: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(maks, Math.floor(v))) : 0
  return {
    tanggal: value.tanggal,
    koin: angka(value.koin, BATAS_KOIN_HARIAN),
    uang: angka(value.uang, BATAS_UANG_HARIAN),
    daun: angka(value.daun, BATAS_DAUN_HARIAN),
    arkadeTanggal: isTanggalValid(value.arkadeTanggal) ? value.arkadeTanggal : null,
    arkadeKoin: angka(value.arkadeKoin, 150),
  }
}

interface JendelaHarian {
  /** Sisa jatah kenaikan untuk kiriman ini. */
  jatah: number
  /** Hari kalender berlalu sejak penanda (0 = hari yang sama). */
  hariBerlalu: number
}

/**
 * Jatah kenaikan satu mata uang untuk kiriman ini. Penanda hari yang
 * sama: sisa batas hari itu. Penanda beberapa hari lalu: sisa hari
 * itu ditambah batas penuh tiap hari antaranya sampai hari ini,
 * dijepit 30 hari — pemain yang simpanannya tertunda berhari-hari
 * (server mati) tetap bisa menyusul, tetapi rata-rata kenaikannya
 * tidak pernah melebihi batas per hari. Tanpa penanda (simpanan lama
 * sebelum penanda ada): hari dihitung dari simpanan server terakhir.
 */
function jendelaHarian(
  penanda: PenandaHarian | null,
  terpakai: number,
  batasPerHari: number,
  disimpanPadaLama: Date | string | null | undefined,
  hariIni: string,
): JendelaHarian {
  if (penanda) {
    const hariBerlalu = Math.min(30, Math.max(0, selisihHariKalender(penanda.tanggal, hariIni)))
    return {
      jatah: Math.max(0, batasPerHari * (hariBerlalu + 1) - terpakai),
      hariBerlalu,
    }
  }
  const t = disimpanPadaLama ? new Date(disimpanPadaLama).getTime() : NaN
  const hariBerlalu = Number.isNaN(t)
    ? 0
    : Math.min(30, Math.max(0, selisihHariKalender(tanggalWIB(new Date(t)), hariIni)))
  return { jatah: batasPerHari * (hariBerlalu + 1), hariBerlalu }
}

/**
 * Terpakai hari ini sesudah kenaikan `kenaikan` diterima: kenaikan
 * diatribusikan dulu ke jatah hari-hari lalu, sisanya ke hari ini,
 * supaya kiriman berikutnya di hari yang sama berbagi satu batas.
 */
function terpakaiSesudah(
  penanda: PenandaHarian | null,
  terpakai: number,
  batasPerHari: number,
  jendela: JendelaHarian,
  kenaikan: number,
): number {
  if (jendela.hariBerlalu === 0 && penanda) {
    return Math.min(batasPerHari, terpakai + Math.max(0, kenaikan))
  }
  const jatahHariLalu = Math.max(0, jendela.jatah - batasPerHari)
  return Math.max(0, Math.min(batasPerHari, kenaikan - jatahHariLalu))
}

export type HasilCekKoin = {
  ok: boolean
  kenaikan: number
  batas: number
  hari: number
  koinLama: number
  koinBaru: number
  /** Bagian kenaikan yang dihitung ke jatah harian (di luar plafon
   * sekali-jalan). */
  bagianHarian: number
  /** Penanda harian baru bila kiriman diterima. */
  penandaBaru: PenandaHarian
}

/**
 * Apakah kenaikan Koin Hijau dari simpanan lama ke simpanan baru masih
 * dalam batas wajar? Koin yang berkurang (belanja) selalu lolos.
 * `saveLama = null` berarti simpanan pertama (belum ada baris server):
 * jendela 30 hari dipakai sebagai ganti hari sejak simpanan terakhir.
 * Murni (tidak menyentuh DB) supaya bisa diuji unit.
 *
 * P1: bagian kenaikan di luar plafon sekali-jalan dibatasi sisa
 * jatah harian WIB menurut penanda server, bukan 500 baru pada tiap
 * kiriman. Hadiah bab 60 + misi 30 + ending 100 masuk plafon
 * sekali-jalan dan arkade 150 masuk jatah harian, jadi hari sah
 * terberat tetap lolos dalam satu kiriman maupun beberapa kiriman.
 */
export function cekKenaikanKoin(
  saveBaru: unknown,
  saveLama: unknown | null,
  disimpanPadaLama: Date | string | null | undefined,
  now = new Date(),
  penanda: PenandaHarian | null = null,
): HasilCekKoin {
  const hariIni = tanggalWIB(now)
  const koinBaru = koinSaldo(saveBaru)
  const plafonBaru = plafonKoinSekali(saveBaru)
  if (saveLama === null || saveLama === undefined) {
    const hari = JANELA_SIMAPAN_PERTAMA_HARI
    const batas = plafonBaru + BATAS_KOIN_HARIAN * hari
    const penandaBaru = penandaKosong(hariIni)
    // Saldo migrasi di atas plafon sekali-jalan dianggap sudah
    // memakai jatah hari ini sebatas itu, supaya kiriman berikutnya
    // hari ini tidak langsung dapat 500 lagi.
    penandaBaru.koin = Math.max(0, Math.min(BATAS_KOIN_HARIAN, koinBaru - plafonBaru))
    return {
      ok: koinBaru <= batas,
      kenaikan: koinBaru,
      batas,
      hari,
      koinLama: 0,
      koinBaru,
      bagianHarian: penandaBaru.koin,
      penandaBaru,
    }
  }
  const koinLama = koinSaldo(saveLama)
  const kenaikan = koinBaru - koinLama
  const deltaPlafon = Math.max(0, plafonBaru - plafonKoinSekali(saveLama))
  const bagianHarian = Math.max(0, kenaikan - deltaPlafon)
  const jendela = jendelaHarian(penanda, penanda?.koin ?? 0, BATAS_KOIN_HARIAN, disimpanPadaLama, hariIni)
  const penandaBaru: PenandaHarian = {
    ...(penanda ?? penandaKosong(hariIni)),
    tanggal: hariIni,
    koin: terpakaiSesudah(penanda, penanda?.koin ?? 0, BATAS_KOIN_HARIAN, jendela, bagianHarian),
  }
  return {
    ok: bagianHarian <= jendela.jatah,
    kenaikan,
    batas: deltaPlafon + jendela.jatah,
    hari: jendela.hariBerlalu + 1,
    koinLama,
    koinBaru,
    bagianHarian,
    penandaBaru,
  }
}

function saldoAngka(save: unknown, kunci: string): number {
  if (!isRecord(save)) return 0
  const nilai = save[kunci]
  return typeof nilai === 'number' && Number.isFinite(nilai) ? Math.floor(nilai) : 0
}

/** Id inventaris yang dikenal katalog: gear, kostum toko, item Ruang
 * Ganti, dan id aksesoris lama era v1 yang kepemilikannya tetap sah. */
const ID_INVENTARIS_DIKENAL: Set<string> = (() => {
  const ids = new Set<string>()
  for (const g of GEAR) ids.add(g.id)
  for (const k of KOSTUM) ids.add(k.id)
  for (const daftar of Object.values(KATALOG_PENAMPILAN)) {
    for (const item of daftar) ids.add(item.inventarisId)
  }
  for (const slot of SLOT_AKSESORIS) {
    for (const lama of Object.keys(PETA_ID_LAMA[slot])) ids.add(`${slot}:${lama}`)
  }
  return ids
})()

export type HasilCekSimpanan = {
  ok: boolean
  /** True bila saldo berlebih dijepit ke batas yang diizinkan.
   * Progres/penyelesaian tetap disimpan; yang dikurangi hanya
   * kenaikan saldo di atas batas, bukan seluruh simpanan. */
  dijepit?: boolean
  /** Alasan penjepitan untuk log: 'koin' | 'uang' | 'daun'. */
  alasan?: 'koin' | 'uang' | 'daun'
  /** Simpanan yang boleh disimpan: sama dengan kiriman, kecuali
   * penghitung arkade dijepit naik dan id tak dikenal dibuang. */
  save: CampaignSave
  penandaBaru: PenandaHarian
  cekKoin: HasilCekKoin
  kenaikanUang: number
  batasUang: number
  kenaikanDaun: number
  batasDaun: number
}

/**
 * Pemeriksaan server menyeluruh atas satu kiriman simpanan (P1+P2):
 * - kenaikan Koin Hijau dibatasi penanda harian WIB (cekKenaikanKoin);
 * - kenaikan uang dan Koin Daun dibatasi jendela harian yang sama;
 * - penghitung arkade harian tidak boleh turun pada tanggal yang
 *   sama: nilai tersimpan dijepit naik ke tertinggi yang pernah
 *   diterima server (bukan ditolak, supaya pemain sah yang reset
 *   atau ganti perangkat tidak terkunci; koin arkade sesudah itu
 *   tetap dibatasi jatah harian);
 * - id inventaris dan pilihan penampilan/preset yang tidak dikenal
 *   katalog dibuang/dinormalisasi ke bawaan, bukan menolak simpanan,
 *   supaya simpanan lama pemain sah tidak terkunci.
 * Murni: route yang membaca/menulis penanda ke DB.
 */
export function cekSimpananServer(
  saveBaru: CampaignSave,
  saveLama: unknown | null,
  disimpanPadaLama: Date | string | null | undefined,
  penanda: PenandaHarian | null,
  now = new Date(),
): HasilCekSimpanan {
  const hariIni = tanggalWIB(now)
  const cekKoin = cekKenaikanKoin(saveBaru, saveLama, disimpanPadaLama, now, penanda)
  const penandaBaru: PenandaHarian = { ...cekKoin.penandaBaru }

  // Uang dan Koin Daun: simpanan pertama (migrasi) tidak dibatasi
  // terhadap nol; sesudah itu kenaikan per jendela harian dibatasi.
  let kenaikanUang = 0
  let batasUang = BATAS_UANG_HARIAN
  let kenaikanDaun = 0
  let batasDaun = BATAS_DAUN_HARIAN
  let okUang = true
  let okDaun = true
  if (saveLama !== null && saveLama !== undefined) {
    kenaikanUang = Math.max(0, saldoAngka(saveBaru, 'uang') - saldoAngka(saveLama, 'uang'))
    const jendelaUang = jendelaHarian(penanda, penanda?.uang ?? 0, BATAS_UANG_HARIAN, disimpanPadaLama, hariIni)
    batasUang = jendelaUang.jatah
    okUang = kenaikanUang <= batasUang
    penandaBaru.uang = terpakaiSesudah(penanda, penanda?.uang ?? 0, BATAS_UANG_HARIAN, jendelaUang, kenaikanUang)

    kenaikanDaun = Math.max(0, saldoAngka(saveBaru, 'koinDaun') - saldoAngka(saveLama, 'koinDaun'))
    const jendelaDaun = jendelaHarian(penanda, penanda?.daun ?? 0, BATAS_DAUN_HARIAN, disimpanPadaLama, hariIni)
    batasDaun = jendelaDaun.jatah
    okDaun = kenaikanDaun <= batasDaun
    penandaBaru.daun = terpakaiSesudah(penanda, penanda?.daun ?? 0, BATAS_DAUN_HARIAN, jendelaDaun, kenaikanDaun)
  }

  // Penghitung arkade: jepit naik pada tanggal yang sama, dan jangan
  // biarkan tanggalnya mundur melewati yang sudah diterima server.
  const save: CampaignSave = { ...saveBaru }
  const arkadeTanggalBaru = typeof save.arkadeTanggal === 'string' ? save.arkadeTanggal : null
  const arkadeKoinBaru = Math.max(0, Math.min(150, Math.floor(save.arkadeKoinHariIni ?? 0)))
  const lamaArkadeTanggal =
    penanda?.arkadeTanggal ??
    (isRecord(saveLama) && typeof saveLama.arkadeTanggal === 'string' ? saveLama.arkadeTanggal : null)
  const lamaArkadeKoin =
    penanda?.arkadeTanggal != null
      ? penanda.arkadeKoin
      : isRecord(saveLama)
        ? Math.max(0, Math.min(150, Math.floor(saldoAngka(saveLama, 'arkadeKoinHariIni'))))
        : 0
  if (lamaArkadeTanggal && arkadeTanggalBaru && arkadeTanggalBaru < lamaArkadeTanggal) {
    save.arkadeTanggal = lamaArkadeTanggal
    save.arkadeKoinHariIni = lamaArkadeKoin
  } else if (lamaArkadeTanggal && arkadeTanggalBaru === lamaArkadeTanggal) {
    save.arkadeKoinHariIni = Math.max(arkadeKoinBaru, lamaArkadeKoin)
  }
  const arkadeTanggalTersimpan = typeof save.arkadeTanggal === 'string' ? save.arkadeTanggal : null
  if (arkadeTanggalTersimpan) {
    if (!penandaBaru.arkadeTanggal || arkadeTanggalTersimpan > penandaBaru.arkadeTanggal) {
      penandaBaru.arkadeTanggal = arkadeTanggalTersimpan
      penandaBaru.arkadeKoin = Math.max(0, Math.min(150, Math.floor(save.arkadeKoinHariIni ?? 0)))
    } else if (arkadeTanggalTersimpan === penandaBaru.arkadeTanggal) {
      penandaBaru.arkadeKoin = Math.max(
        penandaBaru.arkadeKoin,
        Math.max(0, Math.min(150, Math.floor(save.arkadeKoinHariIni ?? 0))),
      )
    }
  }

  // Inventaris/penampilan/preset: hanya id katalog yang disimpan.
  save.inventaris = (save.inventaris ?? []).filter((id) => ID_INVENTARIS_DIKENAL.has(id))
  if (save.penampilan) {
    save.penampilan = normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin)
  }
  if (save.kostumDipakai !== null && !KOSTUM.some((k) => k.id === save.kostumDipakai)) {
    save.kostumDipakai = null
  }

  // Saldo berlebih dijepit, BUKAN menolak seluruh simpanan: menolak
  // membuat penyelesaian misi yang sah ikut hilang dan mengulang
  // sesudah muat ulang. Kenaikan yang diizinkan tetap masuk, sisanya
  // dipotong, registri hadiah sekali-jalan tetap tercatat sehingga
  // hadiah tidak bisa diklaim dobel besok.
  const dijepit = !(cekKoin.ok && okUang && okDaun)
  if (!cekKoin.ok) {
    save.coins = Math.max(0, cekKoin.koinLama + cekKoin.batas)
  }
  if (!okUang && saveLama !== null && saveLama !== undefined) {
    save.uang = Math.max(0, saldoAngka(saveLama, 'uang') + batasUang)
  }
  if (!okDaun && saveLama !== null && saveLama !== undefined) {
    save.koinDaun = Math.max(0, saldoAngka(saveLama, 'koinDaun') + batasDaun)
  }
  return {
    ok: true,
    ...(dijepit
      ? {
          dijepit: true,
          alasan: !cekKoin.ok ? ('koin' as const) : !okUang ? ('uang' as const) : ('daun' as const),
        }
      : {}),
    save,
    penandaBaru,
    cekKoin,
    kenaikanUang,
    batasUang,
    kenaikanDaun,
    batasDaun,
  }
}
