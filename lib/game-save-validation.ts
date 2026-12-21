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
import { normalisasiDaftarKecil } from './apa-itu-adiwiyata/referensi-unbound'
import { isSekolahHijauValid, normalisasiSekolahHijau } from './sekolah-hijau/state'
import {
  ENDING_BARU,
  HADIAH_KOIN_BAB_BARU,
  HADIAH_KOIN_ENDING_BARU,
  HADIAH_KOIN_MISI_TAMBAHAN_BARU,
  MISI_TAMBAHAN_BARU,
} from './apa-itu-adiwiyata/misi-baru/cerita-baru'
import {
  KATALOG_PENAMPILAN,
  PENAMPILAN_BAWAAN,
  PETA_ID_LAMA,
  SLOT_AKSESORIS,
  cariItemPenampilan,
  dimilikiItem,
  normalisasiPenampilan,
  type ItemPenampilan,
  type KategoriPenampilan,
} from './apa-itu-adiwiyata/content/penampilan'
import {
  ECO_SHOP,
  GEAR,
  HARGA_POHON_KOIN_DAUN,
  KOSTUM,
  SKOR_MISI_PERTAMA,
  SKOR_PANEL_SURYA,
  SKOR_POHON,
} from './apa-itu-adiwiyata/content/toko'
import { BAB_BADGE, LENCANA, TUGAS_BADGE } from './apa-itu-adiwiyata/lencana'
import { KARTU_ENSIKLOPEDIA } from './apa-itu-adiwiyata/content/ensiklopedia'
import { SPESIES } from './apa-itu-adiwiyata/content/spesies'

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
  if (v.daftarKecil !== undefined) {
    if (!isRecord(v.daftarKecil)) return false
    if (!isStringArray(v.daftarKecil.kucing ?? [], 10, 50)) return false
    if (!isStringArray(v.daftarKecil.tutupBotol ?? [], 20, 50)) return false
  }
  // Cerita baru rombak misi (Fase 2): field aditif opsional, boleh
  // tidak ada (simpanan lama / belum mulai); bila ada bentuk dan
  // rentangnya dijaga (lihat isCeritaBaruValid). Apa pun keadaan
  // saklar misi baru, simpanan berisi cerita baru tetap diterima.
  if (v.ceritaBaru !== undefined && !isCeritaBaruValid(v.ceritaBaru)) return false
  // Sekolahku Hijau: field aditif opsional; bila ada bentuknya dijaga.
  if (v.sekolahHijau !== undefined && !isSekolahHijauValid(v.sekolahHijau)) return false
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
// Simpanan pertama (audit 20 Des 2026 temuan 1): jendelanya hanya
// 1 hari — data game ikut akun dan permainan butuh internet, jadi
// tidak ada lagi alasan main offline sebulan sebelum sinkron
// pertama. Progres simpanan pertama juga dibatasi kredit progres
// (lihat cekSimpananServer), jadi plafon sekali-jalannya kecil.
/** Koin Hijau terbanyak yang bisa didapat dari sumber harian dalam sehari. */
export const BATAS_KOIN_HARIAN = 500
/** Skor tertinggi satu tahap (semua minigame menjepit skor ke 100). */
export const SKOR_TAHAP_MAKS = 100
/** Bonus epilog tertinggi per bab (30 bila pilihan "baik", 15 bila lain). */
export const BONUS_EPILOG_MAKS = 30
/** Jendela hari untuk simpanan pertama: satu hari permainan berat. */
export const JANELA_SIMAPAN_PERTAMA_HARI = 1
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
/**
 * Kredit progres (audit 20 Des 2026 temuan 1): milestone baru
 * (tahap/bab/misi tambahan/ending/teka-teki selesai) hanya diterima
 * server sebatas ember kredit yang terisi ulang oleh waktu SERVER —
 * bukan jam klien dan bukan jumlah kiriman. Bobot: tahap 1, teka-teki
 * 1, misi tambahan 2, bab cerita baru 3, ending 3. Ember maks 12
 * (ledakan sesi sah: mis. beberapa tahap + satu bab dalam satu
 * kiriman sesudah server sempat tidak terjangkau), terisi 1 kredit
 * per 60 detik. Menyelesaikan seluruh kampanye dari akun baru karena itu
 * butuh waktu bermain sungguhan berjam-jam yang tercatat server,
 * bukan satu POST karangan. Milestone yang sudah ada di simpanan
 * server lama tidak pernah ditagih ulang (transisi adil: simpanan
 * sah lama tidak dihapus, dan yang tak terbedakan dari karangan
 * lama menjadi garis dasar). Kelebihan milestone pada satu kiriman
 * dibatalkan dari yang paling akhir, progres lain tetap disimpan,
 * dan klien menerima simpanan hasil jepitan untuk diadopsi.
 */
export const KREDIT_PROGRES_MAKS = 12
export const KREDIT_PROGRES_MS_PER_KREDIT = 60_000
const BOBOT_MILESTONE = { tahap: 1, teka: 1, misiTambahan: 2, bab: 3, ending: 3 } as const

/** Skor arkade tertinggi yang masuk akal per game (aturan arkade
 * tidak diubah; ini hanya plafon server): Kuis 12 soal, Trashketball
 * 10 ronde maks 400 poin (lib/apa-itu-adiwiyata/arkade.ts), Tangkap
 * Sampah 60 detik — 2.000 sangat longgar di atas tangkapan manusia. */
export const SKOR_ARKADE_MAKS = { tangkap: 2_000, kuis: 12, trashketball: 400 } as const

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
  /** Ember kredit progres (audit temuan 1): sisa bobot milestone
   * baru yang boleh diterima server, terisi ulang seiring waktu
   * server. Opsional: penanda lama tanpa field ini mulai dari
   * ember penuh (transisi adil, simpanan lama tidak dihapus). */
  progresKredit?: number
  /** Epoch ms server saat progresKredit terakhir dihitung. */
  progresPada?: number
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
  return {
    tanggal,
    koin: 0,
    uang: 0,
    daun: 0,
    arkadeTanggal: null,
    arkadeKoin: 0,
    progresKredit: KREDIT_PROGRES_MAKS,
    progresPada: Date.now(),
  }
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
    progresKredit:
      typeof value.progresKredit === 'number' && Number.isFinite(value.progresKredit)
        ? Math.max(0, Math.min(KREDIT_PROGRES_MAKS, value.progresKredit))
        : undefined,
    progresPada:
      typeof value.progresPada === 'number' && Number.isFinite(value.progresPada) && value.progresPada > 0
        ? value.progresPada
        : undefined,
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

/** Item penampilan per inventarisId (untuk harga/eksklusif). */
const ITEM_PER_INVENTARIS_ID = new Map<string, ItemPenampilan>()
for (const daftar of Object.values(KATALOG_PENAMPILAN)) {
  for (const item of daftar) ITEM_PER_INVENTARIS_ID.set(item.inventarisId, item)
}
/** Id lama aksesoris -> item katalog barunya. */
const ITEM_PER_ID_LAMA = new Map<string, ItemPenampilan>()
for (const slot of SLOT_AKSESORIS) {
  for (const [lama, baru] of Object.entries(PETA_ID_LAMA[slot])) {
    const item = cariItemPenampilan(slot, baru)
    if (item) ITEM_PER_ID_LAMA.set(`${slot}:${lama}`, item)
  }
}

function itemDariInventarisId(id: string): ItemPenampilan | undefined {
  return ITEM_PER_INVENTARIS_ID.get(id) ?? ITEM_PER_ID_LAMA.get(id)
}

/** Eksklusif = tidak dijual (harga null / rarity eksklusif). Item
 * seperti ini belum bisa dibuka lewat permainan, jadi kepemilikan
 * barunya tidak pernah diterima dari klien; yang sudah ada di
 * simpanan server lama dipertahankan (transisi adil). */
function itemEksklusif(item: ItemPenampilan | undefined): boolean {
  return item !== undefined && (item.harga === null || item.rarity === 'eksklusif')
}

const ID_LENCANA_DIKENAL = new Set<string>([
  ...LENCANA.map((l) => l.id),
  ...Object.values(BAB_BADGE),
  ...Object.values(TUGAS_BADGE),
])
const ID_KARTU_DIKENAL = new Set(KARTU_ENSIKLOPEDIA.map((k) => k.id))
const ID_SPESIES_DIKENAL = new Set(SPESIES.map((s) => s.id))
const ID_MISI_TAMBAHAN_DIKENAL = new Set<string>(MISI_TAMBAHAN_BARU.map((m) => m.id))
const ID_ENDING_DIKENAL = new Set<string>(ENDING_BARU.map((e) => e.id))

type Milestone = {
  kunci: string
  bobot: number
  batalkan: (save: CampaignSave) => void
}

function tahapSelesai(save: unknown, grup: 'chapters' | 'tugas', id: string, tahap: number): boolean {
  if (!isRecord(save)) return false
  const progres = isRecord(save[grup]) ? (save[grup] as Record<string, unknown>)[id] : null
  if (!isRecord(progres) || !Array.isArray(progres.stages)) return false
  const st = progres.stages[tahap]
  return isRecord(st) && st.status === 'done'
}

function daftarString(save: unknown, jalur: string[]): string[] {
  let nilai: unknown = save
  for (const kunci of jalur) {
    if (!isRecord(nilai)) return []
    nilai = nilai[kunci]
  }
  return Array.isArray(nilai) ? nilai.filter((v): v is string => typeof v === 'string') : []
}

function daftarAngka(save: unknown, jalur: string[]): number[] {
  let nilai: unknown = save
  for (const kunci of jalur) {
    if (!isRecord(nilai)) return []
    nilai = nilai[kunci]
  }
  return Array.isArray(nilai)
    ? nilai.filter((v): v is number => typeof v === 'number' && Number.isInteger(v))
    : []
}

/**
 * Milestone BARU pada kiriman ini (ada di saveBaru, tidak ada di
 * simpanan server lama), urut dari yang paling awal supaya yang
 * dibatalkan saat kredit kurang adalah yang paling akhir. Tiap
 * milestone tahu cara membatalkan dirinya di simpanan hasil jepitan
 * tanpa menghapus progres lain.
 */
function milestoneBaru(saveBaru: CampaignSave, saveLama: unknown | null): Milestone[] {
  const hasil: Milestone[] = []
  const grupTahap: { grup: 'chapters' | 'tugas'; ids: readonly string[] }[] = [
    { grup: 'chapters', ids: CHAPTER_IDS },
    { grup: 'tugas', ids: TUGAS_IDS },
  ]
  for (const { grup, ids } of grupTahap) {
    for (const id of ids) {
      for (let tahap = 0; tahap < 3; tahap += 1) {
        if (!tahapSelesai(saveBaru, grup, id, tahap)) continue
        if (tahapSelesai(saveLama, grup, id, tahap)) continue
        hasil.push({
          kunci: `${grup}:${id}:${tahap}`,
          bobot: BOBOT_MILESTONE.tahap,
          batalkan: (save) => {
            const progres = (save[grup] as Record<string, { stages: { status: string }[]; done: boolean; badgeEarned: boolean }>)[id]
            if (!progres) return
            progres.stages[tahap].status = 'open'
            progres.done = false
            progres.badgeEarned = false
          },
        })
      }
    }
  }
  const babLama = new Set(daftarAngka(saveLama, ['ceritaBaru', 'babSelesai']))
  for (const bab of [...new Set(daftarAngka(saveBaru, ['ceritaBaru', 'babSelesai']))].sort((a, b) => a - b)) {
    if (bab < 1 || bab > 6 || babLama.has(bab)) continue
    hasil.push({
      kunci: `bab:${bab}`,
      bobot: BOBOT_MILESTONE.bab,
      batalkan: (save) => {
        if (!save.ceritaBaru) return
        save.ceritaBaru.babSelesai = save.ceritaBaru.babSelesai.filter((b) => b !== bab)
        save.ceritaBaru.hadiahBab = save.ceritaBaru.hadiahBab.filter((b) => b !== bab)
        if (save.ceritaBaru.babBerikut > bab) save.ceritaBaru.babBerikut = bab
      },
    })
  }
  const misiLama = new Set(daftarString(saveLama, ['ceritaBaru', 'misiTambahanSelesai']))
  for (const misi of MISI_TAMBAHAN_BARU) {
    if (!daftarString(saveBaru, ['ceritaBaru', 'misiTambahanSelesai']).includes(misi.id)) continue
    if (misiLama.has(misi.id)) continue
    hasil.push({
      kunci: `misi-tambahan:${misi.id}`,
      bobot: BOBOT_MILESTONE.misiTambahan,
      batalkan: (save) => {
        if (!save.ceritaBaru) return
        save.ceritaBaru.misiTambahanSelesai = save.ceritaBaru.misiTambahanSelesai.filter((id) => id !== misi.id)
      },
    })
  }
  const tekaLama = new Set(daftarString(saveLama, ['tekaTekiSelesai']))
  for (const id of Object.keys(HADIAH_TEKA_TEKI)) {
    if (!daftarString(saveBaru, ['tekaTekiSelesai']).includes(id) || tekaLama.has(id)) continue
    hasil.push({
      kunci: `teka:${id}`,
      bobot: BOBOT_MILESTONE.teka,
      batalkan: (save) => {
        save.tekaTekiSelesai = (save.tekaTekiSelesai ?? []).filter((t) => t !== id)
      },
    })
  }
  const endingLama = new Set(daftarString(saveLama, ['ceritaBaru', 'endingDidapat']))
  for (const ending of ENDING_BARU) {
    if (!daftarString(saveBaru, ['ceritaBaru', 'endingDidapat']).includes(ending.id)) continue
    if (endingLama.has(ending.id)) continue
    hasil.push({
      kunci: `ending:${ending.id}`,
      bobot: BOBOT_MILESTONE.ending,
      batalkan: (save) => {
        if (!save.ceritaBaru) return
        save.ceritaBaru.endingDidapat = save.ceritaBaru.endingDidapat.filter((id) => id !== ending.id)
        save.ceritaBaru.hadiahEnding = save.ceritaBaru.hadiahEnding.filter((id) => id !== ending.id)
        save.ceritaBaru.lencanaCerita = save.ceritaBaru.lencanaCerita.filter(
          (id) => id !== `ending-${ending.id}`,
        )
        if (save.ceritaBaru.endingTerakhir === ending.id) save.ceritaBaru.endingTerakhir = undefined
      },
    })
  }
  // Sekolahku Hijau: milestone, fasilitas selesai, dan ending baru
  // masuk ember kredit yang sama (audit 21 Des: sebelumnya progres
  // game baru dipercaya penuh dari klien).
  const msLama = new Set(daftarString(saveLama, ['sekolahHijau', 'ms']))
  for (const id of daftarString(saveBaru, ['sekolahHijau', 'ms'])) {
    if (msLama.has(id)) continue
    hasil.push({
      kunci: `sh-ms:${id}`,
      bobot: 1,
      batalkan: (save) => {
        if (save.sekolahHijau) save.sekolahHijau.ms = save.sekolahHijau.ms.filter((m) => m !== id)
      },
    })
  }
  const facLama = isRecord(saveLama) && isRecord(saveLama.sekolahHijau) && isRecord(saveLama.sekolahHijau.fac)
    ? saveLama.sekolahHijau.fac : {}
  const facBaru = saveBaru.sekolahHijau?.fac ?? {}
  for (const [id, e] of Object.entries(facBaru)) {
    if (e?.status !== 'selesai') continue
    const lama = facLama[id]
    if (isRecord(lama) && lama.status === 'selesai') continue
    hasil.push({
      kunci: `sh-fac:${id}`,
      bobot: 2,
      batalkan: (save) => {
        if (save.sekolahHijau?.fac[id]) save.sekolahHijau.fac[id] = { status: 'bangun', selesaiHari: save.sekolahHijau.hari + 1 }
      },
    })
  }
  const endingLamaSh = isRecord(saveLama) && isRecord(saveLama.sekolahHijau)
    ? saveLama.sekolahHijau.endingTier : null
  if (saveBaru.sekolahHijau && saveBaru.sekolahHijau.endingTier !== null && endingLamaSh == null) {
    hasil.push({
      kunci: 'sh-ending',
      bobot: 3,
      batalkan: (save) => {
        if (save.sekolahHijau) { save.sekolahHijau.endingTier = null; save.sekolahHijau.modeBebas = false }
      },
    })
  }
  return hasil
}

export type HasilCekSimpanan = {
  ok: boolean
  /** True bila ada yang dijepit/dibatalkan server. Klien mengadopsi
   * `save` hasil jepitan; progres sah lain tetap disimpan. */
  dijepit?: boolean
  /** Alasan penjepitan untuk log. */
  alasan?: 'koin' | 'uang' | 'daun' | 'progres' | 'inventaris' | 'skor'
  /** Simpanan yang boleh disimpan sesudah semua pagar server. */
  save: CampaignSave
  penandaBaru: PenandaHarian
  cekKoin: HasilCekKoin
  kenaikanUang: number
  batasUang: number
  kenaikanDaun: number
  batasDaun: number
  /** Bobot milestone baru yang dibatalkan karena kredit kurang. */
  bobotProgresDibatalkan: number
}

const KATEGORI_PENAMPILAN: KategoriPenampilan[] = [
  'rambut',
  'warnaRambut',
  'mata',
  'ekspresi',
  'alis',
  'baju',
  'bawah',
  'sepatu',
  ...SLOT_AKSESORIS,
]

/**
 * Pemeriksaan server menyeluruh atas satu kiriman simpanan
 * (P1+P2 audit 18 Des 2026, temuan 1 audit 20 Des 2026):
 * - milestone progres baru dibatasi ember kredit waktu server
 *   (penanda.progresKredit); kelebihan dibatalkan dari yang paling
 *   akhir, simpanan lama menjadi garis dasar tanpa ditagih ulang;
 * - kenaikan Koin Hijau dibatasi penanda harian WIB (cekKenaikanKoin,
 *   batas 500/hari) dan simpanan pertama hanya jendela 1 hari;
 * - kenaikan uang dan Koin Daun dibatasi jendela harian yang sama,
 *   termasuk simpanan pertama (uang <= 75.000, daun <= 1.000);
 * - skor arkade dijepit ke maksimum masuk akal per game, skor tahap
 *   dan bestScores ke 100 dengan kunci yang dikenal, rapor ke 100;
 * - Skor Adiwiyata dijepit ke turunan sahnya (pohon/panel/bab lama
 *   selesai), pohon baru dibatasi anggaran Koin Daun, panel surya
 *   baru dibatasi anggaran Koin Hijau;
 * - inventaris: id tak dikenal dibuang, item eksklusif baru dibuang
 *   (yang lama dipertahankan), item berbayar baru dibatasi anggaran
 *   mata uangnya (harga total <= saldo lama + kenaikan yang
 *   diizinkan - saldo akhir); penampilan/preset yang memakai item
 *   belum dimiliki dikembalikan ke bawaan/kosong;
 * - registri lencana/kartu/spesies/misi/ending hanya id yang dikenal
 *   dan didukung progresnya;
 * - penghitung arkade harian tidak boleh turun pada tanggal yang
 *   sama: nilai tersimpan dijepit naik ke tertinggi yang pernah
 *   diterima server.
 * Saldo/progres berlebih dijepit, BUKAN menolak seluruh simpanan:
 * menolak membuat penyelesaian misi yang sah ikut hilang. Murni:
 * route yang membaca/menulis penanda ke DB.
 */
export function cekSimpananServer(
  saveBaru: CampaignSave,
  saveLama: unknown | null,
  disimpanPadaLama: Date | string | null | undefined,
  penanda: PenandaHarian | null,
  now = new Date(),
): HasilCekSimpanan {
  const hariIni = tanggalWIB(now)
  const pertama = saveLama === null || saveLama === undefined
  // Kloning dalam: pagar di bawah mengubah simpanan hasil, kiriman
  // asli pemanggil tidak boleh ikut berubah.
  const save: CampaignSave = JSON.parse(JSON.stringify(saveBaru)) as CampaignSave
  let dijepit = false
  let alasan: HasilCekSimpanan['alasan']
  const tandaiJepit = (a: NonNullable<HasilCekSimpanan['alasan']>) => {
    dijepit = true
    if (!alasan) alasan = a
  }

  // --- Kredit progres: milestone baru sebatas ember waktu server. ---
  const kreditAwal =
    penanda?.progresKredit !== undefined ? penanda.progresKredit : KREDIT_PROGRES_MAKS
  const kreditPadaAwal = penanda?.progresPada ?? now.getTime()
  const terisiUlang = Math.max(0, now.getTime() - kreditPadaAwal) / KREDIT_PROGRES_MS_PER_KREDIT
  let kredit = Math.min(KREDIT_PROGRES_MAKS, kreditAwal + terisiUlang)
  let bobotProgresDibatalkan = 0
  for (const milestone of milestoneBaru(save, saveLama)) {
    if (kredit >= milestone.bobot) {
      kredit -= milestone.bobot
    } else {
      milestone.batalkan(save)
      bobotProgresDibatalkan += milestone.bobot
      tandaiJepit('progres')
    }
  }

  // --- Skor tahap/bestScores/rapor/arkade: plafon masuk akal. Skor
  // tahap yang belum selesai tidak boleh melebihi skor lama tahap
  // itu (reducer hanya mencatat bestScore saat tahap selesai), kalau
  // tidak skor karangan ikut menaikkan plafon koin sekali-jalan. ---
  const skorTahapLama = (grup: 'chapters' | 'tugas', id: string, tahap: number): number => {
    if (!isRecord(saveLama) || !isRecord(saveLama[grup])) return 0
    const progres = (saveLama[grup] as Record<string, unknown>)[id]
    if (!isRecord(progres) || !Array.isArray(progres.stages)) return 0
    const st = progres.stages[tahap]
    return isRecord(st) && typeof st.bestScore === 'number'
      ? Math.max(0, Math.min(SKOR_TAHAP_MAKS, Math.floor(st.bestScore)))
      : 0
  }
  for (const grup of ['chapters', 'tugas'] as const) {
    const ids = grup === 'chapters' ? CHAPTER_IDS : TUGAS_IDS
    for (const id of ids) {
      const progres = (save[grup] as Record<string, { stages: { status: string; bestScore: number }[] }>)[id]
      if (!progres) continue
      progres.stages.forEach((tahap, indeks) => {
        const maks =
          tahap.status === 'done' ? SKOR_TAHAP_MAKS : skorTahapLama(grup, id, indeks)
        const dijepitSkor = Math.max(0, Math.min(maks, Math.floor(tahap.bestScore || 0)))
        if (dijepitSkor !== tahap.bestScore) tandaiJepit('skor')
        tahap.bestScore = dijepitSkor
      })
    }
  }
  const kunciSkorDikenal = new Map<string, number>()
  for (const id of CHAPTER_IDS) {
    for (let t = 0; t < 3; t += 1) {
      kunciSkorDikenal.set(
        `${id}:${t}`,
        save.chapters[id]?.stages[t]?.bestScore ?? 0,
      )
    }
  }
  for (const id of TUGAS_IDS) {
    for (let t = 0; t < 3; t += 1) {
      kunciSkorDikenal.set(`tugas:${id}:${t}`, save.tugas[id]?.stages[t]?.bestScore ?? 0)
    }
  }
  const bestScoresBersih: Record<string, number> = {}
  for (const [kunci, nilai] of Object.entries(save.bestScores ?? {})) {
    const maks = kunciSkorDikenal.get(kunci)
    if (maks === undefined) {
      tandaiJepit('skor')
      continue
    }
    // bestScores tidak boleh melebihi skor tahap pendukungnya.
    const bersih = Math.max(0, Math.min(maks, Math.floor(nilai || 0)))
    if (bersih !== nilai) tandaiJepit('skor')
    if (bersih > 0) bestScoresBersih[kunci] = bersih
  }
  save.bestScores = bestScoresBersih
  for (const kunci of ['sampah', 'energi', 'air', 'hijau', 'biodiversitas'] as const) {
    const nilai = Math.max(0, Math.min(100, Math.round(save.report[kunci] || 0)))
    if (nilai !== save.report[kunci]) tandaiJepit('skor')
    save.report[kunci] = nilai
  }
  save.arkade = {
    tangkap: Math.max(0, Math.min(SKOR_ARKADE_MAKS.tangkap, Math.floor(save.arkade?.tangkap || 0))),
    kuis: Math.max(0, Math.min(SKOR_ARKADE_MAKS.kuis, Math.floor(save.arkade?.kuis || 0))),
    trashketball: Math.max(
      0,
      Math.min(SKOR_ARKADE_MAKS.trashketball, Math.floor(save.arkade?.trashketball || 0)),
    ),
  }
  if (
    save.arkade.tangkap !== saveBaru.arkade?.tangkap ||
    save.arkade.kuis !== saveBaru.arkade?.kuis ||
    save.arkade.trashketball !== saveBaru.arkade?.trashketball
  ) {
    tandaiJepit('skor')
  }
  if (save.ceritaBaru) {
    const miniBersih: Record<string, number> = {}
    for (const [kunci, nilai] of Object.entries(save.ceritaBaru.miniTerbaik ?? {})) {
      if (!/^bab[1-6]$/.test(kunci)) continue
      miniBersih[kunci] = Math.max(0, Math.min(20, Math.floor(nilai || 0)))
    }
    save.ceritaBaru.miniTerbaik = miniBersih
    save.ceritaBaru.misiTambahanSelesai = [
      ...new Set(save.ceritaBaru.misiTambahanSelesai ?? []),
    ].filter((id) => ID_MISI_TAMBAHAN_DIKENAL.has(id))
    save.ceritaBaru.endingDidapat = [...new Set(save.ceritaBaru.endingDidapat ?? [])].filter((id) =>
      ID_ENDING_DIKENAL.has(id),
    )
    save.ceritaBaru.hadiahEnding = [...new Set(save.ceritaBaru.hadiahEnding ?? [])].filter(
      (id) => ID_ENDING_DIKENAL.has(id) && save.ceritaBaru!.endingDidapat.includes(id),
    )
    save.ceritaBaru.hadiahBab = [...new Set(save.ceritaBaru.hadiahBab ?? [])].filter(
      (bab) => Number.isInteger(bab) && bab >= 1 && bab <= 6,
    )
    save.ceritaBaru.lencanaCerita = [...new Set(save.ceritaBaru.lencanaCerita ?? [])].filter((id) => {
      if (!id.startsWith('ending-')) return true
      return save.ceritaBaru!.endingDidapat.includes(id.slice('ending-'.length))
    })
  }
  save.tekaTekiSelesai = [...new Set(save.tekaTekiSelesai ?? [])].filter(
    (id) => id in HADIAH_TEKA_TEKI,
  )
  // Daftar Kecilku kosmetik tanpa koin: hanya id dikenal yang disimpan.
  save.daftarKecil = normalisasiDaftarKecil(save.daftarKecil)
  if (save.sekolahHijau) save.sekolahHijau = normalisasiSekolahHijau(save.sekolahHijau)
  // Delta ekonomi/hari Sekolahku Hijau dibatasi terhadap simpanan
  // lama + waktu server berlalu (audit 21 Des). Garis dasar: simpanan
  // lama yang sudah ada tidak ditagih mundur; kemunculan pertama
  // dibandingkan ke nilai awal game baru.
  if (save.sekolahHijau) {
    const sh = save.sekolahHijau
    const shLamaMentah = isRecord(saveLama) ? saveLama.sekolahHijau : undefined
    const shLama = shLamaMentah ? normalisasiSekolahHijau(shLamaMentah) : undefined
    const menitBerlalu = disimpanPadaLama
      ? Math.max(0, (now.getTime() - new Date(disimpanPadaLama).getTime()) / 60_000)
      : 0
    const dasar = shLama ?? { hari: 1, rp: 50_000, ph: 0, tabungan: 0, dana: 500_000 }
    const jepitNaik = (nilai: number, lama: number, maksNaik: number) => Math.min(nilai, lama + maksNaik)
    const hariBaru = jepitNaik(sh.hari, dasar.hari, Math.floor(2 + menitBerlalu * 2))
    const rpBaru = jepitNaik(sh.rp, dasar.rp, Math.floor(500_000 + menitBerlalu * 100_000))
    const phBaru = jepitNaik(sh.ph, dasar.ph, Math.floor(200 + menitBerlalu * 20))
    const tabBaru = jepitNaik(sh.tabungan, dasar.tabungan, Math.floor(500_000 + menitBerlalu * 100_000))
    const danaBaru = jepitNaik(sh.dana, dasar.dana, Math.floor(1_000_000 + menitBerlalu * 100_000))
    if (hariBaru !== sh.hari || rpBaru !== sh.rp || phBaru !== sh.ph || tabBaru !== sh.tabungan || danaBaru !== sh.dana) {
      sh.hari = hariBaru; sh.rp = rpBaru; sh.ph = phBaru; sh.tabungan = tabBaru; sh.dana = danaBaru
      tandaiJepit('progres')
    }
  }

  // --- Registri koleksi: hanya id dikenal dan didukung progres. ---
  const babSelesaiLama = CHAPTER_IDS.filter((id) => save.chapters[id]?.done)
  save.badges = [...new Set(save.badges ?? [])].filter((id) => {
    if (!ID_LENCANA_DIKENAL.has(id)) return false
    for (const [babId, lencanaId] of Object.entries(BAB_BADGE)) {
      if (id === lencanaId) return save.chapters[babId as (typeof CHAPTER_IDS)[number]]?.done === true
    }
    for (const [tugasId, lencanaId] of Object.entries(TUGAS_BADGE)) {
      if (id === lencanaId) return save.tugas[tugasId as (typeof TUGAS_IDS)[number]]?.done === true
    }
    if (id === 'perintis') return babSelesaiLama.length === CHAPTER_IDS.length || save.completedAt !== null
    if (id === 'kader-lengkap') return TUGAS_IDS.every((t) => save.tugas[t]?.done)
    if (id === 'streak-5-hari') return (save.streak?.count ?? 0) >= 5
    return true
  })
  save.unlockedCards = [...new Set(save.unlockedCards ?? [])].filter((id) => ID_KARTU_DIKENAL.has(id))
  save.species = [...new Set(save.species ?? [])].filter((id) => ID_SPESIES_DIKENAL.has(id))
  const completedAtLama = isRecord(saveLama) ? saveLama.completedAt : null
  if (
    save.completedAt !== null &&
    completedAtLama == null &&
    babSelesaiLama.length < CHAPTER_IDS.length
  ) {
    save.completedAt = null
    tandaiJepit('progres')
  }

  // Streak tidak bisa melompat melebihi hari yang berlalu di server.
  if (save.streak) {
    const streakLama = pertama ? 0 : saldoAngka(isRecord(saveLama) ? saveLama.streak : null, 'count')
    const hariBerlalu = pertama
      ? 0
      : jendelaHarian(penanda, 0, 1, disimpanPadaLama, hariIni).hariBerlalu
    const streakMaks = streakLama + hariBerlalu + 1
    if (save.streak.count > streakMaks) {
      save.streak.count = streakMaks
      tandaiJepit('progres')
    }
    if (save.streak.count < 5) save.streak.multiplierActive = false
  }

  // --- Saldo: uang dan Koin Daun dulu (termasuk simpanan pertama),
  // lalu pohon, baru Koin Hijau — plafon koin membaca XP dari pohon
  // dan progres, jadi keduanya harus sudah dijepit sebelum dihitung.
  const penandaBaru: PenandaHarian = {
    ...(penanda ?? penandaKosong(hariIni)),
    tanggal: hariIni,
    progresKredit: kredit,
    progresPada: now.getTime(),
  }

  let kenaikanUang = 0
  let batasUang = BATAS_UANG_HARIAN
  let kenaikanDaun = 0
  let batasDaun = BATAS_DAUN_HARIAN
  if (pertama) {
    // Simpanan pertama dibatasi satu hari permainan berat, sama
    // seperti jendela harian sesudahnya.
    kenaikanUang = Math.max(0, saldoAngka(save, 'uang'))
    kenaikanDaun = Math.max(0, saldoAngka(save, 'koinDaun'))
    if (save.uang > BATAS_UANG_HARIAN) {
      save.uang = BATAS_UANG_HARIAN
      tandaiJepit('uang')
    }
    if (save.koinDaun > BATAS_DAUN_HARIAN) {
      save.koinDaun = BATAS_DAUN_HARIAN
      tandaiJepit('daun')
    }
    penandaBaru.uang = Math.min(BATAS_UANG_HARIAN, kenaikanUang)
    penandaBaru.daun = Math.min(BATAS_DAUN_HARIAN, kenaikanDaun)
  } else {
    kenaikanUang = Math.max(0, saldoAngka(save, 'uang') - saldoAngka(saveLama, 'uang'))
    const jendelaUang = jendelaHarian(penanda, penanda?.uang ?? 0, BATAS_UANG_HARIAN, disimpanPadaLama, hariIni)
    batasUang = jendelaUang.jatah
    penandaBaru.uang = terpakaiSesudah(penanda, penanda?.uang ?? 0, BATAS_UANG_HARIAN, jendelaUang, kenaikanUang)
    if (kenaikanUang > batasUang) {
      save.uang = Math.max(0, saldoAngka(saveLama, 'uang') + batasUang)
      tandaiJepit('uang')
    }

    kenaikanDaun = Math.max(0, saldoAngka(save, 'koinDaun') - saldoAngka(saveLama, 'koinDaun'))
    const jendelaDaun = jendelaHarian(penanda, penanda?.daun ?? 0, BATAS_DAUN_HARIAN, disimpanPadaLama, hariIni)
    batasDaun = jendelaDaun.jatah
    penandaBaru.daun = terpakaiSesudah(penanda, penanda?.daun ?? 0, BATAS_DAUN_HARIAN, jendelaDaun, kenaikanDaun)
    if (kenaikanDaun > batasDaun) {
      save.koinDaun = Math.max(0, saldoAngka(saveLama, 'koinDaun') + batasDaun)
      tandaiJepit('daun')
    }
  }

  // Anggaran belanja yang masuk akal pada kiriman ini: saldo lama +
  // kenaikan maksimum yang diizinkan - saldo akhir. Item baru yang
  // total harganya melebihi anggaran ini tidak mungkin dibeli sah.
  const anggaranDaun = Math.max(
    0,
    (pertama ? 0 : saldoAngka(saveLama, 'koinDaun')) + batasDaun - save.koinDaun,
  )

  // Pohon baru: 100 Koin Daun per pohon dari anggaran daun.
  const pohonLama = pertama ? 0 : saldoAngka(saveLama, 'pohonDitanam')
  const pohonBaruMaks = pohonLama + Math.floor(anggaranDaun / HARGA_POHON_KOIN_DAUN)
  if (save.pohonDitanam > pohonBaruMaks) {
    save.pohonDitanam = pohonBaruMaks
    tandaiJepit('inventaris')
  }
  const anggaranDaunSisa = Math.max(
    0,
    anggaranDaun - Math.max(0, save.pohonDitanam - pohonLama) * HARGA_POHON_KOIN_DAUN,
  )

  const cekKoin = cekKenaikanKoin(save, saveLama, disimpanPadaLama, now, penanda)
  penandaBaru.koin = cekKoin.penandaBaru.koin
  penandaBaru.arkadeTanggal = cekKoin.penandaBaru.arkadeTanggal
  penandaBaru.arkadeKoin = cekKoin.penandaBaru.arkadeKoin
  if (!cekKoin.ok) {
    save.coins = Math.max(0, cekKoin.koinLama + cekKoin.batas)
    tandaiJepit('koin')
  }
  const anggaranKoin = Math.max(0, cekKoin.koinLama + cekKoin.batas - save.coins)

  // Panel surya baru: sekali beli dari anggaran Koin Hijau. Sepatu/pin
  // adalah buff berbayar yang bisa dibeli ulang; benderanya saja
  // tidak memberi ekonomi permanen, jadi tidak ditagih di sini.
  const panelLama = isRecord(saveLama) && saveLama.panelSurya === true
  const hargaPanel = ECO_SHOP.find((i) => i.id === 'panel-surya')?.hargaKoinHijau ?? 200
  let anggaranKoinSisa = anggaranKoin
  if (save.panelSurya && !panelLama) {
    if (anggaranKoinSisa >= hargaPanel) {
      anggaranKoinSisa -= hargaPanel
    } else {
      save.panelSurya = false
      tandaiJepit('inventaris')
    }
  }

  // Skor Adiwiyata: turunan sah pohon + panel + bab lama selesai.
  // Nilai lama yang lebih tinggi dari turunan (simpanan lama tak
  // terbedakan) dipertahankan sebagai garis dasar, tidak dihapus.
  const skorTurunan =
    save.pohonDitanam * SKOR_POHON +
    (save.panelSurya ? SKOR_PANEL_SURYA : 0) +
    babSelesaiLama.length * SKOR_MISI_PERTAMA
  const skorLama = pertama ? 0 : saldoAngka(saveLama, 'skorAdiwiyata')
  const skorMaks = Math.max(skorTurunan, skorLama)
  if (save.skorAdiwiyata > skorMaks) {
    save.skorAdiwiyata = skorMaks
    tandaiJepit('skor')
  }

  // --- Inventaris: dikenal, eksklusif baru dibuang, berbayar baru
  // dibatasi anggaran mata uangnya. ---
  const inventarisLama = new Set(daftarString(saveLama, ['inventaris']))
  const hargaKoinItem = (id: string): number => {
    const item = itemDariInventarisId(id)
    if (!item || item.harga === null) return 0
    // Kostum toko dibayar Koin Daun di Toko Kantin (hargaKoinDaun)
    // dan Koin Hijau di Ruang Ganti; tagih jalur yang lebih murah
    // supaya pembelian sah lewat jalur mana pun tidak dibatalkan.
    if (KOSTUM.some((k) => k.id === id)) return 0
    return item.harga
  }
  const hargaDaunItem = (id: string): number => {
    const gear = GEAR.find((g) => g.id === id)
    if (gear) return gear.hargaKoinDaun
    const kostum = KOSTUM.find((k) => k.id === id)
    if (kostum) return 0 // ditagih lewat anggaran koin di bawah bila perlu
    return 0
  }
  let sisaKoin = anggaranKoinSisa
  let sisaDaun = anggaranDaunSisa
  const inventarisBersih: string[] = []
  for (const id of [...new Set(save.inventaris ?? [])]) {
    if (!ID_INVENTARIS_DIKENAL.has(id)) {
      tandaiJepit('inventaris')
      continue
    }
    const sudahPunya = inventarisLama.has(id)
    const item = itemDariInventarisId(id)
    if (!sudahPunya && itemEksklusif(item)) {
      tandaiJepit('inventaris')
      continue
    }
    if (!sudahPunya) {
      const kostum = KOSTUM.find((k) => k.id === id)
      if (kostum) {
        // Kostum bisa dibeli Koin Daun (toko) atau Koin Hijau (Ruang
        // Ganti): terima bila salah satu anggaran cukup.
        if (sisaDaun >= kostum.hargaKoinDaun) {
          sisaDaun -= kostum.hargaKoinDaun
        } else if (item && item.harga !== null && sisaKoin >= item.harga) {
          sisaKoin -= item.harga
        } else {
          tandaiJepit('inventaris')
          continue
        }
      } else {
        const hargaKoin = hargaKoinItem(id)
        const hargaDaun = hargaDaunItem(id)
        if (hargaKoin > sisaKoin || hargaDaun > sisaDaun) {
          tandaiJepit('inventaris')
          continue
        }
        sisaKoin -= hargaKoin
        sisaDaun -= hargaDaun
      }
    }
    inventarisBersih.push(id)
  }
  save.inventaris = inventarisBersih
  if (save.kostumDipakai !== null && !save.inventaris.includes(save.kostumDipakai)) {
    save.kostumDipakai = null
  }

  // Penampilan/preset: item berbayar/eksklusif yang tidak dimiliki
  // dikembalikan ke bawaan (kategori) atau dikosongkan (slot).
  // Pratinjau coba-dulu di Ruang Ganti adalah state lokal dan tidak
  // ikut simpanan, jadi pagar ini tidak mengganggu pratinjau.
  if (save.penampilan) {
    save.penampilan = normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin)
    const bersihkanPilihan = (pilihan: Record<string, unknown>) => {
      for (const kategori of KATEGORI_PENAMPILAN) {
        const id = pilihan[kategori]
        if (typeof id !== 'string') continue
        const item = cariItemPenampilan(kategori, id)
        if (!item) continue
        if (dimilikiItem(save.inventaris, item)) continue
        pilihan[kategori] = SLOT_AKSESORIS.includes(kategori as (typeof SLOT_AKSESORIS)[number])
          ? null
          : PENAMPILAN_BAWAAN[kategori]
        tandaiJepit('inventaris')
      }
    }
    bersihkanPilihan(save.penampilan as unknown as Record<string, unknown>)
    for (const preset of save.penampilan.presetOutfit ?? []) {
      bersihkanPilihan(preset.pilihan as unknown as Record<string, unknown>)
    }
    if (save.kostumDipakai !== null && save.penampilan.baju !== save.kostumDipakai) {
      save.kostumDipakai = KOSTUM.some((k) => k.id === save.penampilan.baju)
        ? save.penampilan.baju
        : null
    }
  }

  // Penghitung arkade: jepit naik pada tanggal yang sama, dan jangan
  // biarkan tanggalnya mundur melewati yang sudah diterima server.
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
  if (arkadeTanggalBaru && arkadeTanggalBaru > hariIni) {
    // Tanggal masa depan tidak boleh mereset penghitung harian.
    save.arkadeTanggal = lamaArkadeTanggal && lamaArkadeTanggal <= hariIni ? lamaArkadeTanggal : hariIni
    save.arkadeKoinHariIni = Math.max(arkadeKoinBaru, lamaArkadeTanggal === save.arkadeTanggal ? lamaArkadeKoin : 0)
    tandaiJepit('progres')
  } else if (lamaArkadeTanggal && arkadeTanggalBaru && arkadeTanggalBaru < lamaArkadeTanggal) {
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

  return {
    ok: true,
    ...(dijepit ? { dijepit: true, alasan: alasan ?? ('progres' as const) } : {}),
    save,
    penandaBaru,
    cekKoin,
    kenaikanUang,
    batasUang,
    kenaikanDaun,
    batasDaun,
    bobotProgresDibatalkan,
  }
}
