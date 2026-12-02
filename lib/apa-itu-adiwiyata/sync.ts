// Sinkronisasi simpanan game "Apa itu Adiwiyata" ke server (Fase 2).
// Dipakai CampaignProvider (context.tsx): kirim saat momen penting,
// migrasi simpanan lokal lama sekali saat game dibuka, antrean offline,
// dan penanda status yang dibaca HUD.
//
// PENJAGA BENTROK DUA LAPIS: klien GET dulu dan membandingkan
// `disimpan_pada` server dengan `updatedAt` lokal sebelum POST; bila
// server lebih baru, JANGAN kirim apa pun, simpan simpanan lokal sebagai
// cadangan dan tandai status 'server-lebih-baru' (pengambilan penuhnya
// Fase 3). Sejak susulan Fase 1 (commit 6f9573bd) server JUGA menolak
// kiriman yang lebih tua dengan 409 `{ error: 'server-lebih-baru' }` —
// penjaga klien tetap dipertahankan supaya tidak ada kiriman sia-sia,
// dan 409 ditangani eksplisit di bawah (tanpa antrean/coba ulang).
// Tanpa penjaga ini, main di HP kedua bisa menimpa simpanan server yang
// lebih baru secara diam-diam.
//
// Aturan bentrok "yang terbaru menang" (keputusan Fase 0 (c)) memakai jam
// server (`disimpan_pada`) lawan jam HP (`updatedAt`), dengan toleransi
// 5 detik untuk selisih jam kecil. Bila isi simpanan sama persis, tidak
// ada yang dikirim (hemat rate limit 10 kiriman/60 detik).
// Jam HP yang meleset jauh tetap bisa salah menilai — cadangan lokal
// (`aia-save-cadangan-v1`) melindungi progres dari keputusan yang salah.
//
// Modul ini tidak memakai hook React supaya logikanya bisa diuji dari
// Node: semua akses window/navigator/localStorage dibungkus penjaga.

import { hasProgress, isSaveValid } from './storage'
import type { CampaignSave } from './types'

export type StatusSinkron = 'tersimpan' | 'mengirim' | 'menunggu' | 'server-lebih-baru' | 'lokal-saja'

/** Antrean offline: SATU simpanan terakhir saja (simpanan lengkap yang
 * lebih baru selalu menggantikan yang lama — meniru pola antrean setoran
 * `adiwiyata-sheets-queue-v1`, tapi satu entri cukup karena isinya selalu
 * seluruh simpanan, bukan satu setoran). */
export const SYNC_QUEUE_KEY = 'aia-sync-antrean-v1'
/** Cadangan simpanan lokal saat server ternyata lebih baru (Fase 3). */
export const SYNC_BACKUP_KEY = 'aia-save-cadangan-v1'
/** Penanda kiriman terakhir yang berhasil: { updatedAt lokal, disimpanPada
 * server }. Dipakai supaya buka game ulang setelah unggah tidak salah
 * menilai server "lebih baru" (jam server saat unggah selalu lebih baru
 * dari `updatedAt` lokal — itu bukan bentrok, itu kiriman kita sendiri). */
export const SYNC_MARKER_KEY = 'aia-sync-terakhir-v1'

/** Selisih jam yang masih dianggap "sama" saat membandingkan waktu
 * server dengan jam HP. */
const TOLERANSI_BENTROK_MS = 5_000
/** Coba lagi maks 5 kali, lalu tetap di antrean sampai pemicu berikutnya
 * (momen penting / online lagi) — tidak ada putaran tanpa henti. */
const MAKS_PERCOBAAN = 5
const JEDA_ULANG_MS = [2_000, 5_000, 15_000, 30_000, 60_000]

type Antrean = { save: CampaignSave; percobaan: number }
type Marker = { updatedAt: string; disimpanPada: string | null }

export type HasilAmbil =
  | { hasil: 'ada'; save: CampaignSave; disimpanPada: string | null }
  | { hasil: 'tidak-ada' }
  | { hasil: 'belum-login' }
  | { hasil: 'offline' }
  | { hasil: 'tidak-tersedia' }

export type HasilKirim =
  | { hasil: 'tersimpan'; disimpanPada: string | null }
  | { hasil: 'sudah-terkini' }
  | { hasil: 'belum-login' }
  | { hasil: 'offline' }
  | { hasil: 'server-lebih-baru' }
  | { hasil: 'tidak-tersedia' }
  | { hasil: 'gagal' }

export type HasilMigrasi =
  | { hasil: 'diunggah'; disimpanPada: string | null }
  | { hasil: 'sudah-sama' }
  | { hasil: 'server-lebih-baru' }
  | { hasil: 'tidak-ada-yang-dimigrasi' }
  | { hasil: 'belum-login' }
  | { hasil: 'offline' }
  | { hasil: 'tidak-tersedia' }
  | { hasil: 'sudah-dimigrasi' }

// ---------- penanda status (pub/sub kecil, dibaca HUD lewat context) ----------

let status: StatusSinkron = 'menunggu'
const pendengar = new Set<(s: StatusSinkron) => void>()

export function bacaStatusSinkron(): StatusSinkron {
  return status
}

export function langgananStatusSinkron(cb: (s: StatusSinkron) => void): () => void {
  pendengar.add(cb)
  return () => {
    pendengar.delete(cb)
  }
}

function ubahStatus(s: StatusSinkron): void {
  if (s === status) return
  status = s
  for (const cb of pendengar) cb(s)
}

// ---------- pembantu penyimpanan lokal (aman di luar browser) ----------

function adaWindow(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

function bacaJson<T>(kunci: string): T | null {
  try {
    if (!adaWindow()) return null
    const raw = window.localStorage.getItem(kunci)
    if (!raw) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

function tulisJson(kunci: string, nilai: unknown): void {
  try {
    if (!adaWindow()) return
    window.localStorage.setItem(kunci, JSON.stringify(nilai))
  } catch {
    // Storage penuh / tidak bisa ditulis: sinkronisasi tetap jalan di
    // memori selama tab terbuka; antrean saja yang tidak bertahan.
  }
}

function hapusKunci(kunci: string): void {
  try {
    if (!adaWindow()) return
    window.localStorage.removeItem(kunci)
  } catch {
    // Abaikan.
  }
}

function sedangOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false
}

function bacaAntrean(): Antrean | null {
  const a = bacaJson<Antrean>(SYNC_QUEUE_KEY)
  if (!a || !isSaveValid(a.save)) return null
  return a
}

function tulisAntrean(a: Antrean | null): void {
  if (a === null) hapusKunci(SYNC_QUEUE_KEY)
  else tulisJson(SYNC_QUEUE_KEY, a)
}

export function antreanTertunda(): boolean {
  return bacaAntrean() !== null
}

function bacaMarker(): Marker | null {
  const m = bacaJson<Marker>(SYNC_MARKER_KEY)
  if (!m || typeof m.updatedAt !== 'string') return null
  return m
}

function tulisMarker(m: Marker): void {
  tulisJson(SYNC_MARKER_KEY, m)
}

/** Simpan simpanan lokal sebagai cadangan (tidak pernah menghapus yang
 * asli di `aia-save-v1`). Dipakai saat server ternyata lebih baru. */
export function simpanCadanganLokal(save: CampaignSave): void {
  tulisJson(SYNC_BACKUP_KEY, save)
}

export function bacaCadanganLokal(): CampaignSave | null {
  const c = bacaJson<unknown>(SYNC_BACKUP_KEY)
  return isSaveValid(c) ? c : null
}

/** Reset penanda sekali-per-sesi (hanya untuk uji lokal). */
export function __resetSyncUntukTes(): void {
  migrasiSudahJalan = false
  timerUlang = null
  status = 'menunggu'
  pendengar.clear()
}

// ---------- perbandingan simpanan ----------

/** Isi sama persis (JSON sama) — tidak perlu kirim apa pun. */
export function simpananSama(a: CampaignSave, b: CampaignSave): boolean {
  try {
    return JSON.stringify(a) === JSON.stringify(b)
  } catch {
    return false
  }
}

/**
 * Bandingkan `updatedAt` lokal (jam HP) dengan `disimpanPada` server
 * (jam server). -1 = lokal lebih baru, 0 = sama (dalam toleransi),
 * 1 = server lebih baru (atau tanggal server tidak bisa dibaca — bila
 * ragu, server yang menang supaya tidak ada progres server yang tertimpa).
 */
export function bandingkanSimpanan(lokal: CampaignSave, disimpanPadaServer: string | null): -1 | 0 | 1 {
  if (disimpanPadaServer === null) return 1
  const tServer = new Date(disimpanPadaServer).getTime()
  const tLokal = new Date(lokal.updatedAt ?? '').getTime()
  if (Number.isNaN(tServer) || Number.isNaN(tLokal)) return 1
  const selisih = tServer - tLokal
  if (selisih > TOLERANSI_BENTROK_MS) return 1
  if (selisih < -TOLERANSI_BENTROK_MS) return -1
  return 0
}

// ---------- ambil dari server (dipakai migrasi sekarang, Fase 3 nanti) ----------

/**
 * GET /api/game/save — untuk migrasi Fase 2 dan pengambilan penuh Fase 3.
 * 401 = belum login (jangan kirim apa pun); 503 = saklar darurat mati /
 * tabel belum ada / database tidak bisa dihubungi; gagal jaringan = offline.
 * Simpanan server yang bentuknya rusak tidak dipakai (dianggap tidak tersedia).
 */
export async function ambilSimpananServer(): Promise<HasilAmbil> {
  let res: Response
  try {
    res = await fetch('/api/game/save', {
      method: 'GET',
      credentials: 'same-origin',
      headers: { 'cache-control': 'no-store' },
    })
  } catch {
    return { hasil: 'offline' }
  }
  if (res.status === 401) return { hasil: 'belum-login' }
  if (res.status === 503 || res.status >= 500) return { hasil: 'tidak-tersedia' }
  if (!res.ok) return { hasil: 'tidak-tersedia' }
  let data: unknown
  try {
    data = await res.json()
  } catch {
    return { hasil: 'tidak-tersedia' }
  }
  const d = data as { ada?: boolean; save?: unknown; disimpanPada?: string | null }
  if (!d.ada) return { hasil: 'tidak-ada' }
  if (!isSaveValid(d.save)) return { hasil: 'tidak-tersedia' }
  return {
    hasil: 'ada',
    save: d.save,
    disimpanPada: typeof d.disimpanPada === 'string' ? d.disimpanPada : null,
  }
}

// ---------- kirim ke server ----------

let timerUlang: ReturnType<typeof setTimeout> | null = null
/** Pemasok simpanan terkini (didaftarkan CampaignProvider) — dipakai
 * percobaan ulang terjadwal supaya yang dikirim selalu versi terbaru,
 * bukan salinan antrean yang sudah lama. */
let pemasokSimpanan: (() => CampaignSave | null) | null = null

export function setPemasokSimpanan(fn: () => CampaignSave | null): void {
  pemasokSimpanan = fn
}

function masukAntrean(save: CampaignSave): void {
  const lama = bacaAntrean()
  const percobaan = lama && simpananSama(lama.save, save) ? lama.percobaan + 1 : 0
  tulisAntrean({ save, percobaan })
}

function jadwalkanUlang(): void {
  const antrean = bacaAntrean()
  if (!antrean || antrean.percobaan >= MAKS_PERCOBAAN) return
  if (timerUlang !== null) return
  const jeda = JEDA_ULANG_MS[Math.min(antrean.percobaan, JEDA_ULANG_MS.length - 1)]
  timerUlang = setTimeout(() => {
    timerUlang = null
    const save = pemasokSimpanan?.() ?? bacaAntrean()?.save ?? null
    if (save) void kirimSimpanan(save)
  }, jeda)
}

/**
 * Kirim simpanan ke POST /api/game/save — selalu GET dulu sebagai penjaga
 * bentrok (server juga menolak kiriman lama dengan 409, lihat catatan
 * di atas).
 * - `paksa`: kirim walau simpanan belum punya progres — dipakai "Mulai
 *   dari Awal" supaya reset juga naik ke server; tanpa ini, server akan
 *   tetap menyimpan progres lama dan Fase 3 bisa mengembalikannya.
 * - `segera`: dipakai saat tab disembunyikan/ditutup — POST memakai
 *   keepalive supaya sempat terkirim.
 * - `serverDiketahui`: hasil GET yang sudah didapat pemanggil (migrasi),
 *   supaya tidak GET dua kali.
 * Gagal jaringan / 429 / 5xx sesaat -> masuk antrean + coba lagi dengan
 * jeda. 400/413 (simpanan tidak valid) dan 503 (saklar mati) -> TIDAK
 * masuk antrean.
 */
export async function kirimSimpanan(
  save: CampaignSave,
  opsi?: { paksa?: boolean; segera?: boolean; serverDiketahui?: HasilAmbil },
): Promise<HasilKirim> {
  if (!isSaveValid(save)) {
    ubahStatus('lokal-saja')
    return { hasil: 'tidak-tersedia' }
  }
  // Tidak ada progres yang layak dikirim (kecuali reset paksa): jangan
  // panggil server sama sekali — game baru yang kosong tidak perlu baris.
  if (!opsi?.paksa && !hasProgress(save)) return { hasil: 'sudah-terkini' }
  // Sudah terkirim dan belum berubah sejak itu: tidak ada yang perlu dikirim
  // (tanpa panggil jaringan). Antrean lama yang isinya sama ikut dibersihkan.
  const marker = bacaMarker()
  if (marker && marker.updatedAt === save.updatedAt) {
    const antrean = bacaAntrean()
    if (!antrean || antrean.save.updatedAt === save.updatedAt) tulisAntrean(null)
    ubahStatus('tersimpan')
    return { hasil: 'sudah-terkini' }
  }
  if (sedangOffline()) {
    masukAntrean(save)
    ubahStatus('menunggu')
    return { hasil: 'offline' }
  }

  ubahStatus('mengirim')
  const ambil = opsi?.serverDiketahui ?? (await ambilSimpananServer())
  if (ambil.hasil === 'belum-login') {
    // Belum login: jangan kirim apa pun, tapi simpan ke antrean supaya
    // progres ini ikut naik bila pemain masuk di sesi berikutnya.
    masukAntrean(save)
    ubahStatus('lokal-saja')
    return { hasil: 'belum-login' }
  }
  if (ambil.hasil === 'offline') {
    masukAntrean(save)
    ubahStatus('menunggu')
    jadwalkanUlang()
    return { hasil: 'offline' }
  }
  if (ambil.hasil === 'tidak-tersedia') {
    ubahStatus('lokal-saja')
    return { hasil: 'tidak-tersedia' }
  }
  if (ambil.hasil === 'ada') {
    if (simpananSama(save, ambil.save)) {
      tulisMarker({ updatedAt: save.updatedAt, disimpanPada: ambil.disimpanPada })
      tulisAntrean(null)
      ubahStatus('tersimpan')
      return { hasil: 'sudah-terkini' }
    }
    // Hanya lokal yang JELAS lebih baru yang boleh menimpa server.
    // Sama-dalam-toleransi atau server lebih baru: jangan kirim.
    if (bandingkanSimpanan(save, ambil.disimpanPada) !== -1) {
      simpanCadanganLokal(save)
      tulisAntrean(null)
      ubahStatus('server-lebih-baru')
      return { hasil: 'server-lebih-baru' }
    }
  }

  let res: Response
  try {
    res = await fetch('/api/game/save', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ save }),
      keepalive: opsi?.segera ?? false,
    })
  } catch {
    masukAntrean(save)
    ubahStatus('menunggu')
    jadwalkanUlang()
    return { hasil: 'offline' }
  }
  if (res.status === 401) {
    masukAntrean(save)
    ubahStatus('lokal-saja')
    return { hasil: 'belum-login' }
  }
  if (res.status === 400 || res.status === 413) {
    // Simpanan ditolak sebagai tidak valid: jangan antre (tidak akan
    // lolos bila dikirim ulang), simpanan server yang bagus tetap utuh.
    ubahStatus('lokal-saja')
    return { hasil: 'tidak-tersedia' }
  }
  if (res.status === 503) {
    // Saklar darurat mati / tabel belum ada: kembali ke mode lokal penuh,
    // jangan antre supaya tidak membanjiri server yang sedang dimatikan.
    ubahStatus('lokal-saja')
    return { hasil: 'tidak-tersedia' }
  }
  if (res.status === 409) {
    // Server menolak: simpanan server lebih baru (penjaga di server,
    // susulan Fase 1). Jangan antre / coba ulang — kiriman ini memang
    // tidak boleh menimpa. Simpan lokal sebagai cadangan dan tandai.
    simpanCadanganLokal(save)
    tulisAntrean(null)
    ubahStatus('server-lebih-baru')
    return { hasil: 'server-lebih-baru' }
  }
  if (res.status === 429 || res.status >= 500) {
    masukAntrean(save)
    ubahStatus('menunggu')
    jadwalkanUlang()
    return { hasil: 'gagal' }
  }
  if (!res.ok) {
    masukAntrean(save)
    ubahStatus('menunggu')
    jadwalkanUlang()
    return { hasil: 'gagal' }
  }
  let disimpanPada: string | null = null
  try {
    const data = (await res.json()) as { disimpanPada?: string | null }
    if (typeof data.disimpanPada === 'string') disimpanPada = data.disimpanPada
  } catch {
    // Badan jawaban rusak tapi status ok: anggap terkirim, tanpa penanda jam.
  }
  tulisMarker({ updatedAt: save.updatedAt, disimpanPada })
  tulisAntrean(null)
  ubahStatus('tersimpan')
  return { hasil: 'tersimpan', disimpanPada }
}

/** Kirim ulang antrean offline dengan simpanan terkini (dipakai saat
 * event `online`). Bila tidak ada antrean, tidak melakukan apa pun. */
export async function cobaKirimAntrean(
  saveTerkini?: CampaignSave,
): Promise<HasilKirim | { hasil: 'tidak-ada-antrean' }> {
  if (!antreanTertunda()) return { hasil: 'tidak-ada-antrean' }
  const save = saveTerkini ?? bacaAntrean()?.save
  if (!save) return { hasil: 'tidak-ada-antrean' }
  return kirimSimpanan(save)
}

// ---------- migrasi simpanan lokal lama (sekali per sesi) ----------

let migrasiSudahJalan = false

/**
 * Migrasi sekali saat game dibuka setelah login (Fase 2):
 * - HP kosong (tanpa progres): tidak ada yang diunggah. Bila server bisa
 *   dihubungi dan pemain sudah login, status jadi 'tersimpan' (sinkronisasi
 *   aktif, belum ada yang perlu disimpan).
 * - Server belum punya simpanan + HP punya progres: unggah sekali.
 * - Server sudah punya + lokal lebih baru: unggah.
 * - Server sudah punya + lokal sama isinya: tidak ada yang diunggah.
 * - Server lebih baru (atau sama-dalam-toleransi tapi isinya beda):
 *   JANGAN timpa — simpan lokal sebagai cadangan, tandai 'server-lebih-baru'.
 *   Pengambilan penuhnya Fase 3.
 * - Belum login / offline / server tidak tersedia: tidak ada yang hilang,
 *   game jalan lokal seperti biasa (offline masuk antrean).
 */
export async function migrasiSimpananLokal(save: CampaignSave): Promise<HasilMigrasi> {
  if (migrasiSudahJalan) return { hasil: 'sudah-dimigrasi' }
  migrasiSudahJalan = true

  const ambil = await ambilSimpananServer()
  if (ambil.hasil === 'belum-login') {
    ubahStatus('lokal-saja')
    return { hasil: 'belum-login' }
  }
  if (ambil.hasil === 'offline') {
    if (hasProgress(save)) masukAntrean(save)
    ubahStatus('menunggu')
    return { hasil: 'offline' }
  }
  if (ambil.hasil === 'tidak-tersedia') {
    ubahStatus('lokal-saja')
    return { hasil: 'tidak-tersedia' }
  }
  if (!hasProgress(save)) {
    // Permainan baru: tidak ada yang diunggah. Bila server sudah punya
    // simpanan, Fase 3 yang akan mengambilnya — Fase 2 tidak menimpa
    // apa pun di sini.
    ubahStatus('tersimpan')
    return { hasil: 'tidak-ada-yang-dimigrasi' }
  }
  if (ambil.hasil === 'tidak-ada') {
    const kirim = await kirimSimpanan(save, { serverDiketahui: ambil })
    if (kirim.hasil === 'tersimpan') return { hasil: 'diunggah', disimpanPada: kirim.disimpanPada }
    if (kirim.hasil === 'offline' || kirim.hasil === 'gagal') return { hasil: 'offline' }
    if (kirim.hasil === 'belum-login') return { hasil: 'belum-login' }
    if (kirim.hasil === 'server-lebih-baru') return { hasil: 'server-lebih-baru' }
    return { hasil: 'tidak-tersedia' }
  }
  // Server sudah punya simpanan.
  if (simpananSama(save, ambil.save)) {
    tulisMarker({ updatedAt: save.updatedAt, disimpanPada: ambil.disimpanPada })
    ubahStatus('tersimpan')
    return { hasil: 'sudah-sama' }
  }
  if (bandingkanSimpanan(save, ambil.disimpanPada) === -1) {
    const kirim = await kirimSimpanan(save, { serverDiketahui: ambil })
    if (kirim.hasil === 'tersimpan') return { hasil: 'diunggah', disimpanPada: kirim.disimpanPada }
    if (kirim.hasil === 'offline' || kirim.hasil === 'gagal') return { hasil: 'offline' }
    if (kirim.hasil === 'belum-login') return { hasil: 'belum-login' }
    if (kirim.hasil === 'server-lebih-baru') return { hasil: 'server-lebih-baru' }
    return { hasil: 'tidak-tersedia' }
  }
  simpanCadanganLokal(save)
  ubahStatus('server-lebih-baru')
  return { hasil: 'server-lebih-baru' }
}
