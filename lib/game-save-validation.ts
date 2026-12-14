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
// Aturan: kenaikan <= (plafon sekali-jalan baru - plafon lama) +
// BATAS_KOIN_HARIAN x hari-sejak-simpanan-terakhir (dijepit 1..30
// hari, sama dengan batas majukan dunia 30 hari). Pemain yang kembali
// setelah berhari-hari boleh naik sebanyak hari yang berlalu —
// hadiah harian/arkade/perawatan memang dibatasi per hari main.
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
  for (const bab of CHAPTER_IDS) {
    for (let tahap = 0; tahap < 3; tahap++) {
      const skor = skorTahapTerbaik(terbaik, `${bab}:${tahap}`)
      plafon += skor * 2 + (skor > 0 ? 5 : 0)
    }
  }
  for (const tugas of TUGAS_IDS) {
    for (let tahap = 0; tahap < 3; tahap++) {
      const skor = skorTahapTerbaik(terbaik, `tugas:${tugas}:${tahap}`)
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
  for (const bab of new Set(hadiahBab)) {
    if (typeof bab === 'number' && Number.isInteger(bab) && bab >= 1 && bab <= 6) {
      plafon += HADIAH_KOIN_BAB_BARU
    }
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
  for (const id of new Set(hadiahEnding)) {
    if (typeof id === 'string' && idEndingDikenal.has(id)) {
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

/** Hari penuh sejak `disimpanPada` sampai `now`, dijepit 1..30. */
function hariSejakSimpanan(disimpanPada: Date | string | null | undefined, now: Date): number {
  if (disimpanPada === null || disimpanPada === undefined) return 1
  const t = new Date(disimpanPada).getTime()
  if (Number.isNaN(t)) return 1
  const hari = Math.floor((now.getTime() - t) / 86_400_000)
  return Math.min(JANELA_HARI_MAKS, Math.max(1, hari))
}

export type HasilCekKoin = {
  ok: boolean
  kenaikan: number
  batas: number
  hari: number
  koinLama: number
  koinBaru: number
}

/**
 * Apakah kenaikan Koin Hijau dari simpanan lama ke simpanan baru masih
 * dalam batas wajar? Koin yang berkurang (belanja) selalu lolos.
 * `saveLama = null` berarti simpanan pertama (belum ada baris server):
 * jendela 30 hari dipakai sebagai ganti hari sejak simpanan terakhir.
 * Murni (tidak menyentuh DB) supaya bisa diuji unit.
 */
export function cekKenaikanKoin(
  saveBaru: unknown,
  saveLama: unknown | null,
  disimpanPadaLama: Date | string | null | undefined,
  now = new Date(),
): HasilCekKoin {
  const koinBaru = koinSaldo(saveBaru)
  const plafonBaru = plafonKoinSekali(saveBaru)
  if (saveLama === null || saveLama === undefined) {
    const hari = JANELA_SIMAPAN_PERTAMA_HARI
    const batas = plafonBaru + BATAS_KOIN_HARIAN * hari
    return { ok: koinBaru <= batas, kenaikan: koinBaru, batas, hari, koinLama: 0, koinBaru }
  }
  const koinLama = koinSaldo(saveLama)
  const kenaikan = koinBaru - koinLama
  const hari = hariSejakSimpanan(disimpanPadaLama, now)
  const batas = Math.max(0, plafonBaru - plafonKoinSekali(saveLama)) + BATAS_KOIN_HARIAN * hari
  return { ok: kenaikan <= batas, kenaikan, batas, hari, koinLama, koinBaru }
}
