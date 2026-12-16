// Sinkronisasi simpanan game "Apa itu Adiwiyata" ke server — SERVER SAJA
// (keputusan user 8 Des 2026: hapus simpanan lokal dan mode offline).
// Satu-satunya simpanan adalah baris `game_saves` di akun pemain; state
// bermain hidup di memori selama tab terbuka. Bila internet putus,
// progres yang belum tersimpan hilang saat tab ditutup — itu konsekuensi
// yang sudah disetujui user, bukan bug.
//
// Yang TIDAK ada lagi di modul ini:
// - Antrean offline (`aia-sync-antrean-v1`), cadangan lokal
//   (`aia-save-cadangan-v1`), penanda kiriman lokal
//   (`aia-sync-terakhir-v1`), dan simpanan lokal (`aia-save-v1`).
//   localStorage HANYA dibaca sekali saat migrasi (lihat
//   `bacaSimpananLokalSekali` + `muatSimpananAwal`) dan kunci-kunci itu
//   dihapus HANYA setelah server mengonfirmasi simpanan migrasi.
// - Semua penanda "belum tersimpan" kini hanya di memori (status +
//   penghitung percobaan ulang); tidak ada antrean yang bertahan.
//
// PENJAGA BENTROK DUA LAPIS (dipertahankan dari Fase 1-2): klien GET dulu
// dan membandingkan `disimpan_pada` server dengan `updatedAt` memori
// sebelum POST; bila server lebih baru, JANGAN kirim apa pun dan tandai
// status 'server-lebih-baru' (pengiriman state basi itu dihentikan —
// flag `serverLebihBaru` — sampai game dibuka ulang dan simpanan server
// yang lebih baru dimuat). Server JUGA menolak kiriman yang lebih tua
// dengan 409 `{ error: 'server-lebih-baru' }`. 409 lain (K-3 anti-curang
// koin) dibedakan dari isi badan jawaban: bukan bentrok, jadi tidak
// menghentikan pengiriman — hanya ditandai 'belum-tersimpan' dan dicoba
// lagi lewat interval.
//
// Aturan bentrok "yang terbaru menang" memakai jam server
// (`disimpan_pada`) lawan jam HP (`updatedAt`), dengan toleransi 5 detik
// untuk selisih jam kecil. Bila isi simpanan sama persis, tidak ada yang
// dikirim (hemat rate limit 10 kiriman/60 detik).
//
// Modul ini tidak memakai hook React supaya logikanya bisa diuji dari
// Node: semua akses window/navigator/localStorage dibungkus penjaga.

import { freshSave, hasProgress, isSaveValid, normalisasiSave } from './storage'
import type { CampaignSave } from './types'

/** Status sinkronisasi yang benar untuk model server-saja. Tidak ada lagi
 * status bertema lokal/offline-antrean ('menunggu', 'lokal-saja'). */
export type StatusSinkron =
  | 'memuat'
  | 'tersimpan'
  | 'mengirim'
  | 'offline'
  | 'belum-tersimpan'
  | 'server-lebih-baru'
  /** 401: sesi masuk habis. Percobaan ulang otomatis tidak akan berhasil
   * sebelum pemain masuk lagi, jadi labelnya harus menyebut jalan keluar
   * itu — bukan "akan dicoba lagi" (audit A3). */
  | 'sesi-habis'
  /** 400/413 atau simpanan tidak valid: server menolak isi simpanan ini.
   * Mengirim ulang isi yang sama tidak akan lolos (audit A3). */
  | 'ditolak'

/** Kunci localStorage game yang dihapus setelah migrasi satu kali
 * berhasil. Dibaca SEKALI di `muatSimpananAwal`, tidak pernah lagi. */
const KUNCI_LOKAL_GAME = [
  'aia-save-v1',
  'aia-save-cadangan-v1',
  'aia-sync-antrean-v1',
  'aia-sync-terakhir-v1',
] as const

/** Selisih jam yang masih dianggap "sama" saat membandingkan waktu
 * server dengan jam HP. */
const TOLERANSI_BENTROK_MS = 5_000
/** Coba lagi maks 5 kali (jeda menaik), lalu berhenti — interval 60 detik
 * provider + event `online` tetap mencoba lagi. Tidak ada putaran tanpa
 * henti, dan tidak ada antrean lokal yang menumpuk. */
const MAKS_PERCOBAAN = 5
const JEDA_ULANG_MS = [2_000, 5_000, 15_000, 30_000, 60_000]
/** Timeout GET pemuatan awal: Neon gratis butuh beberapa detik untuk
 * bangun setelah idle (cold start), jadi 4 detik terlalu pendek —
 * pemain yang online tetap kena gate "butuh internet". 15 detik cukup
 * untuk bangun + jawab; percobaan ulang di bawah menangani sisanya. */
const TIMEOUT_MUAT_MS = 15_000
/** Pemuatan awal dicoba ulang maks 3 kali bila server belum menjawab
 * (bukan bila perangkat benar-benar offline — yang itu langsung gate). */
const MAKS_PERCOBAAN_MUAT = 3
const JEDA_ANTAR_MUAT_MS = 1_000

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

/**
 * Hasil pemuatan simpanan awal (server-saja): 'ok' berarti simpanan
 * sudah dimuat ke memori dan game boleh mulai; 'gate' berarti game
 * BELUM boleh mulai — tampilkan layar gate (butuh internet / server
 * belum bisa dihubungi / belum login), JANGAN mulai dengan simpanan
 * lokal. Tombol "Coba lagi" di gate memanggil `muatSimpananAwal` lagi.
 */
export type KeputusanMuat =
  | { hasil: 'ok'; save: CampaignSave }
  | { hasil: 'gate'; alasan: 'offline' | 'tidak-tersedia' | 'belum-login' }

// ---------- penanda status (pub/sub kecil, dibaca HUD lewat context) ----------

let status: StatusSinkron = 'memuat'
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

// ---------- state kirim di memori (pengganti penanda + antrean lokal) ----------

/** Kiriman terakhir yang dikonfirmasi server: { updatedAt memori,
 * disimpanPada server }. Dipakai supaya kiriman yang sama tidak dikirim
 * dua kali (hemat rate limit) — pengganti marker localStorage lama. */
let terkirim: { updatedAt: string; disimpanPada: string | null } | null = null
/** True bila server terbukti lebih baru: pengiriman state memori yang
 * basi DIHENTIKAN sampai game dibuka ulang (simpanan server yang lebih
 * baru dimuat lewat `muatSimpananAwal`). */
let serverLebihBaru = false
/** Pemasok simpanan terkini (didaftarkan CampaignProvider) — dipakai
 * percobaan ulang terjadwal supaya yang dikirim selalu versi terbaru,
 * bukan salinan lama. */
let pemasokSimpanan: (() => CampaignSave | null) | null = null
let timerUlang: ReturnType<typeof setTimeout> | null = null
let percobaanUlang = 0
/** Penghitung generasi perubahan (audit A1): tiap dispatch yang mengubah
 * simpanan menaikkan `generasiPerubahan` lewat `tandaiBelumTersimpan`;
 * kiriman yang dikonfirmasi server mencatat generasi yang ikut terkirim
 * di `generasiTerkirim`. Status hanya boleh kembali 'tersimpan' bila
 * keduanya sama — kiriman lama yang selesai setelah ada perubahan baru
 * tidak boleh menyatakan perubahan baru itu sudah tersimpan. */
let generasiPerubahan = 0
let generasiTerkirim = 0

/**
 * Tandai ada perubahan simpanan yang belum terkirim ke server. Dipanggil
 * provider SEGERA saat dispatch (sebelum jeda kirim tonggak 2 detik /
 * interval 60 detik), supaya pil tidak lagi menyatakan "Tersimpan di
 * akunmu" selama perubahan masih di memori (audit A1).
 * Label penyebab yang lebih khusus (offline, sesi habis, ditolak,
 * bentrok, memuat) dipertahankan: label itu sudah jujur dan menyebut
 * jalan keluarnya; yang diganti hanya 'tersimpan'/'mengirim'.
 */
export function tandaiBelumTersimpan(): void {
  generasiPerubahan += 1
  if (status === 'tersimpan' || status === 'mengirim') {
    ubahStatus('belum-tersimpan')
  }
}

/** Catat generasi yang baru dikonfirmasi server lalu perbarui status:
 * 'tersimpan' hanya bila tidak ada perubahan yang lebih baru dari yang
 * terkirim; selain itu tetap 'belum-tersimpan' sampai kiriman berikutnya. */
function catatTerkirim(generasi: number): void {
  generasiTerkirim = Math.max(generasiTerkirim, generasi)
  ubahStatus(generasiTerkirim >= generasiPerubahan ? 'tersimpan' : 'belum-tersimpan')
}

export function setPemasokSimpanan(fn: () => CampaignSave | null): void {
  pemasokSimpanan = fn
}

/** Penerima simpanan hasil gabungan latar (didaftarkan provider):
 * dipanggil saat server terbukti lebih baru, supaya layar memakai
 * gabungan itu diam diam tanpa menyuruh pemain membuka ulang. */
let penerimaGabungan: ((save: CampaignSave) => void) | null = null
export function setPenerimaGabungan(fn: ((save: CampaignSave) => void) | null): void {
  penerimaGabungan = fn
}

const gabungDaftar = <T,>(a: T[] = [], b: T[] = []): T[] => [...new Set([...a, ...b])]
const gabungRekorMaks = (a: Record<string, number> = {}, b: Record<string, number> = {}) => {
  const hasil = { ...a }
  for (const [k, v] of Object.entries(b)) hasil[k] = Math.max(hasil[k] ?? 0, v)
  return hasil
}

/**
 * Gabungkan simpanan server (lebih baru) dengan simpanan layar ini di
 * latar belakang, tanpa panel penjelasan ke pemain (keputusan
 * pengguna 17 Des 2026). Dasar = server; yang diambil nilai terbaik
 * dari keduanya supaya tidak ada progres, koin, item, atau riwayat
 * yang hilang: saldo dan skor maksimum, daftar kepemilikan digabung,
 * bab/tugas selesai digabung, aspek cerita maksimum. Pilihan yang
 * bertabrakan mengikuti server yang lebih baru.
 */
export function gabungSimpanan(server: CampaignSave, lokal: CampaignSave): CampaignSave {
  const gabungProgres = <T extends { stages: { status: string; bestScore: number }[]; done: boolean; badgeEarned: boolean }>(
    a: Record<string, T>, b: Record<string, T>,
  ): Record<string, T> => {
    const hasil: Record<string, T> = { ...a }
    for (const [k, v] of Object.entries(b)) {
      const s = hasil[k]
      if (!s) { hasil[k] = v; continue }
      hasil[k] = {
        ...s,
        done: s.done || v.done,
        badgeEarned: s.badgeEarned || v.badgeEarned,
        stages: s.stages.map((st, i) => ({
          status: st.status === 'done' || v.stages[i]?.status === 'done' ? 'done'
            : st.status === 'open' || v.stages[i]?.status === 'open' ? 'open' : 'locked',
          bestScore: Math.max(st.bestScore, v.stages[i]?.bestScore ?? 0),
        })),
      } as T
    }
    return hasil
  }
  const cs = server.ceritaBaru
  const cl = lokal.ceritaBaru
  const ceritaBaru = !cs ? cl : !cl ? cs : {
    ...cs,
    mulai: cs.mulai || cl.mulai,
    babBerikut: Math.max(cs.babBerikut, cl.babBerikut),
    aspek: gabungRekorMaks(cs.aspek, cl.aspek) as typeof cs.aspek,
    sekutu: gabungDaftar(cs.sekutu, cl.sekutu),
    hatiPlastik: Math.max(cs.hatiPlastik, cl.hatiPlastik),
    jalanPintas: Math.max(cs.jalanPintas, cl.jalanPintas),
    aksiWarga: Math.max(cs.aksiWarga, cl.aksiWarga),
    pin: gabungDaftar(cs.pin, cl.pin),
    pilihan: { ...cl.pilihan, ...cs.pilihan },
    babSelesai: gabungDaftar(cs.babSelesai, cl.babSelesai),
    miniTerbaik: gabungRekorMaks(cs.miniTerbaik, cl.miniTerbaik),
    hadiahBab: gabungDaftar(cs.hadiahBab, cl.hadiahBab),
    misiTambahanSelesai: gabungDaftar(cs.misiTambahanSelesai, cl.misiTambahanSelesai),
    endingDidapat: gabungDaftar(cs.endingDidapat, cl.endingDidapat),
    hadiahEnding: gabungDaftar(cs.hadiahEnding, cl.hadiahEnding),
  }
  return {
    ...server,
    coins: Math.max(server.coins, lokal.coins),
    koinDaun: Math.max(server.koinDaun ?? 0, lokal.koinDaun ?? 0),
    uang: Math.max(server.uang ?? 0, lokal.uang ?? 0),
    skorAdiwiyata: Math.max(server.skorAdiwiyata ?? 0, lokal.skorAdiwiyata ?? 0),
    pohonDitanam: Math.max(server.pohonDitanam ?? 0, lokal.pohonDitanam ?? 0),
    lapar: Math.max(server.lapar ?? 100, lokal.lapar ?? 100),
    haus: Math.max(server.haus ?? 100, lokal.haus ?? 100),
    chapters: gabungProgres(server.chapters, lokal.chapters),
    tugas: gabungProgres(server.tugas, lokal.tugas),
    bestScores: gabungRekorMaks(server.bestScores, lokal.bestScores),
    unlockedCards: gabungDaftar(server.unlockedCards, lokal.unlockedCards),
    badges: gabungDaftar(server.badges, lokal.badges),
    species: gabungDaftar(server.species, lokal.species),
    inventaris: gabungDaftar(server.inventaris, lokal.inventaris),
    hadiahLevel: gabungDaftar(server.hadiahLevel, lokal.hadiahLevel),
    tekaTekiSelesai: gabungDaftar(server.tekaTekiSelesai, lokal.tekaTekiSelesai),
    arkade: {
      tangkap: Math.max(server.arkade?.tangkap ?? 0, lokal.arkade?.tangkap ?? 0),
      kuis: Math.max(server.arkade?.kuis ?? 0, lokal.arkade?.kuis ?? 0),
      trashketball: Math.max(server.arkade?.trashketball ?? 0, lokal.arkade?.trashketball ?? 0),
    },
    dekatNpc: gabungRekorMaks(server.dekatNpc, lokal.dekatNpc),
    pilihanNpc: { ...lokal.pilihanNpc, ...server.pilihanNpc },
    cerita: { ...lokal.cerita, ...server.cerita },
    ...(ceritaBaru ? { ceritaBaru } : {}),
    updatedAt: new Date().toISOString(),
  }
}

/** Server lebih baru: ambil, gabungkan, pakai diam diam, lalu kirim
 * gabungannya. Pemain tidak disuruh membuka ulang dan tidak melihat
 * panel penjelasan. */
async function tanganiServerLebihBaru(lokal: CampaignSave): Promise<HasilKirim> {
  const ambil = await ambilSimpananServer()
  if (ambil.hasil !== 'ada') {
    serverLebihBaru = true
    ubahStatus('server-lebih-baru')
    return { hasil: 'server-lebih-baru' }
  }
  const gabungan = gabungSimpanan(normalisasiSave(ambil.save), lokal)
  serverLebihBaru = false
  penerimaGabungan?.(gabungan)
  terkirim = null
  return kirimSimpanan(gabungan)
}

/** Reset semua state memori sinkronisasi (hanya untuk uji lokal). */
export function __resetSyncUntukTes(): void {
  if (timerUlang !== null) {
    clearTimeout(timerUlang)
    timerUlang = null
  }
  percobaanUlang = 0
  terkirim = null
  generasiPerubahan = 0
  generasiTerkirim = 0
  serverLebihBaru = false
  pemasokSimpanan = null
  status = 'memuat'
  pendengar.clear()
}

function sedangOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false
}

function batalkanUlang(): void {
  if (timerUlang !== null) {
    clearTimeout(timerUlang)
    timerUlang = null
  }
}

/** Jadwalkan satu percobaan ulang kirim (backoff, maks 5 kali). Dipakai
 * untuk 429 / 5xx / 503 — BUKAN untuk offline (yang itu ditangani event
 * `online` + interval 60 detik provider). */
function jadwalkanUlang(): void {
  if (timerUlang !== null || percobaanUlang >= MAKS_PERCOBAAN) return
  const jeda = JEDA_ULANG_MS[Math.min(percobaanUlang, JEDA_ULANG_MS.length - 1)]
  percobaanUlang += 1
  timerUlang = setTimeout(() => {
    timerUlang = null
    const save = pemasokSimpanan?.() ?? null
    if (save) void kirimSimpanan(save)
  }, jeda)
}

// ---------- migrasi lokal satu kali ----------

/**
 * Baca simpanan lokal SEKALI (hanya kunci `aia-save-v1`). Dipakai
 * `muatSimpananAwal` saat game pertama dibuka setelah perubahan ini.
 * Mengembalikan null bila tidak ada, rusak, atau bukan di browser.
 * Setelah migrasi, kunci lokal TIDAK PERNAH dibaca lagi.
 */
function bacaSimpananLokalSekali(): CampaignSave | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    const raw = window.localStorage.getItem(KUNCI_LOKAL_GAME[0])
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    return isSaveValid(parsed) ? normalisasiSave(parsed) : null
  } catch {
    return null
  }
}

/** Hapus keempat kunci lokal game. HANYA dipanggil setelah server
 * mengonfirmasi simpanan (migrasi berhasil, atau simpanan server yang
 * lebih baru sudah dimuat) — tidak pernah saat server belum bisa
 * dikonfirmasi, supaya progres lokal tidak hilang sia-sia. */
function hapusKunciLokalGame(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    for (const kunci of KUNCI_LOKAL_GAME) window.localStorage.removeItem(kunci)
  } catch {
    // Abaikan: kunci lama yang tertinggal tidak dibaca lagi.
  }
}

/** Apakah simpanan lokal ini berisi sesuatu yang layak dimigrasi (progres,
 * nama panggilan, karakter, atau pengaturan)? Save segar tidak berisi
 * apa-apa — tidak perlu diunggah. Sengaja TIDAK membandingkan JSON dengan
 * freshSave(): `dunia` berisi timestamp, jadi dua save segar tidak pernah
 * sama persis. */
function adaIsiLokal(save: CampaignSave): boolean {
  if (hasProgress(save)) return true
  if (save.nickname !== '') return true
  if (save.jenisKelamin !== null) return true
  const segar = freshSave()
  return (
    save.muted !== segar.muted ||
    save.volumeMusik !== segar.volumeMusik ||
    save.volumeEfek !== segar.volumeEfek ||
    save.modeSatuKetukan !== segar.modeSatuKetukan
  )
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

// ---------- ambil dari server ----------

/**
 * GET /api/game/save — untuk pemuatan simpanan awal dan penjaga bentrok
 * sebelum kirim. 401 = belum login (jangan kirim apa pun); 503 = saklar
 * darurat mati / tabel belum ada / database tidak bisa dihubungi; timeout
 * atau gagal jaringan saat online = tidak-tersedia (server lambat/mati);
 * 'offline' hanya bila browser memang menyatakan offline. Simpanan server
 * yang bentuknya rusak tidak dipakai (dianggap tidak tersedia — pemanggil
 * menampilkan gate, bukan crash).
 * `timeoutMs` (opsional): bila GET tidak selesai dalam waktu itu,
 * dianggap tidak-tersedia (bukan offline).
 */
export async function ambilSimpananServer(opsi?: { timeoutMs?: number }): Promise<HasilAmbil> {
  const controller =
    typeof AbortController !== 'undefined' && opsi?.timeoutMs ? new AbortController() : null
  const timer = controller && opsi?.timeoutMs ? setTimeout(() => controller.abort(), opsi.timeoutMs) : null
  let res: Response
  try {
    res = await fetch('/api/game/save', {
      method: 'GET',
      credentials: 'same-origin',
      headers: { 'cache-control': 'no-store' },
      ...(controller ? { signal: controller.signal } : {}),
    })
  } catch (error) {
    // Abort = timeout kita sendiri (server lambat/bangun), BUKAN perangkat
    // offline — jangan salahkan koneksi pengguna.
    if (error instanceof Error && error.name === 'AbortError') return { hasil: 'tidak-tersedia' }
    // Gagal jaringan lain: 'offline' hanya bila browser memang menyatakan
    // offline; bila online tapi server tidak terjangkau, itu
    // 'tidak-tersedia' (server lambat/mati), bukan salah koneksi pengguna.
    return { hasil: sedangOffline() ? 'offline' : 'tidak-tersedia' }
  } finally {
    if (timer !== null) clearTimeout(timer)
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

/**
 * Kirim simpanan ke POST /api/game/save — GET dulu sebagai penjaga
 * bentrok, KECUALI bila `paksa` (server yang menjadi penengah akhir
 * lewat 409-nya; lihat di bawah). Server juga menolak kiriman lama
 * dengan 409, lihat catatan di atas.
 * - `paksa`: kirim walau simpanan belum punya progres — dipakai "Mulai
 *   dari Awal" dan migrasi lokal supaya reset / nama juga naik ke server;
 *   tanpa ini, server akan tetap menyimpan progres lama.
 * - `segera`: dipakai saat tab disembunyikan/ditutup — POST memakai
 *   keepalive supaya sempat terkirim.
 * - `serverDiketahui`: hasil GET yang sudah didapat pemanggil (pemuatan
 *   awal / migrasi), supaya tidak GET dua kali.
 * Gagal jaringan -> status 'offline' (tanpa antrean; percobaan ulang
 * lewat event `online` + interval 60 detik). 429 / 5xx / 503 -> coba lagi
 * dengan backoff (maks 5 kali, status 'mengirim' selama itu, lalu
 * 'belum-tersimpan' — perubahan TIDAK dibuang, hanya menunggu giliran
 * berikutnya). 401 -> status 'sesi-habis' (masuk lagi dulu). 400/413
 * (simpanan ditolak) -> status 'ditolak', TIDAK dicoba ulang.
 * 409 bentrok -> hentikan pengiriman state basi itu. 409 K-3 (koin) ->
 * bukan bentrok: status 'belum-tersimpan', interval mencoba lagi nanti.
 */
export async function kirimSimpanan(
  save: CampaignSave,
  opsi?: { paksa?: boolean; segera?: boolean; serverDiketahui?: HasilAmbil },
): Promise<HasilKirim> {
  if (!isSaveValid(save)) {
    // Isi simpanan tidak valid: mengirim ulang tidak akan lolos.
    ubahStatus('ditolak')
    return { hasil: 'tidak-tersedia' }
  }
  // Generasi perubahan yang ikut dalam kiriman ini; perubahan yang
  // datang selama kiriman berjalan menaikkan generasi dan tidak boleh
  // ikut dinyatakan tersimpan saat kiriman ini selesai (audit A1).
  const generasiKirim = generasiPerubahan
  // Tidak ada progres yang layak dikirim (kecuali reset/migrasi paksa):
  // jangan panggil server sama sekali — game baru yang kosong tidak
  // perlu baris. Keadaan kosong ini memang keadaan "tersimpan" yang
  // dirancang (sama seperti simpanan segar hasil pemuatan awal), jadi
  // penanda kotor dari aksi tanpa progres dibersihkan di sini.
  if (!opsi?.paksa && !hasProgress(save)) {
    catatTerkirim(generasiKirim)
    return { hasil: 'sudah-terkini' }
  }
  // Sudah terkirim dan belum berubah sejak itu: tidak ada yang perlu
  // dikirim (tanpa panggil jaringan).
  if (terkirim && terkirim.updatedAt === save.updatedAt) {
    catatTerkirim(generasiKirim)
    return { hasil: 'sudah-terkini' }
  }
  // Server terbukti lebih baru: JANGAN kirim state basi ini — dan jangan
  // mengulang tanpa henti. Muat ulang game untuk memakai simpanan server.
  if (serverLebihBaru) {
    return tanganiServerLebihBaru(save)
  }
  if (sedangOffline()) {
    ubahStatus('offline')
    return { hasil: 'offline' }
  }

  ubahStatus('mengirim')
  // `paksa` (reset "Mulai dari Awal" / migrasi): pemain MEMINTA eksplisit
  // agar simpanan ini menggantikan simpanan server — penjaga GET klien
  // dilewati, server yang menjadi penengah akhir lewat 409-nya (server
  // yang JELAS lebih baru tetap ditolak; dalam toleransi 5 detik, kiriman
  // paksa diizinkan supaya reset yang diklik cepat setelah buka game
  // tidak ditolak sia-sia oleh jam yang hampir sama).
  const ambil = opsi?.paksa
    ? null
    : (opsi?.serverDiketahui ?? (await ambilSimpananServer()))
  if (ambil !== null) {
    if (ambil.hasil === 'belum-login') {
      // Sesi habis: coba ulang otomatis tidak akan berhasil sebelum
      // pemain masuk lagi — label menyebut jalan keluarnya (A3).
      batalkanUlang()
      ubahStatus('sesi-habis')
      return { hasil: 'belum-login' }
    }
    if (ambil.hasil === 'offline') {
      ubahStatus('offline')
      return { hasil: 'offline' }
    }
    if (ambil.hasil === 'tidak-tersedia') {
      jadwalkanUlang()
      ubahStatus(percobaanUlang >= MAKS_PERCOBAAN ? 'belum-tersimpan' : 'mengirim')
      return { hasil: 'tidak-tersedia' }
    }
    if (ambil.hasil === 'ada') {
      if (simpananSama(save, ambil.save)) {
        terkirim = { updatedAt: save.updatedAt, disimpanPada: ambil.disimpanPada }
        batalkanUlang()
        percobaanUlang = 0
        // Isi sama persis dengan server: semua generasi yang ada di
        // simpanan ini memang sudah tersimpan.
        catatTerkirim(generasiPerubahan)
        return { hasil: 'sudah-terkini' }
      }
      // Hanya simpanan yang JELAS lebih baru yang boleh menimpa server.
      // Sama-dalam-toleransi atau server lebih baru: jangan kirim.
      if (bandingkanSimpanan(save, ambil.disimpanPada) !== -1) {
        batalkanUlang()
        return tanganiServerLebihBaru(save)
      }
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
  } catch (error) {
    // Gagal jaringan saat kirim: 'offline' hanya bila browser memang
    // menyatakan offline; bila online tapi server tidak terjangkau, coba
    // lagi nanti (bukan salah koneksi pengguna).
    if (!(error instanceof Error && error.name === 'AbortError') && sedangOffline()) {
      ubahStatus('offline')
      return { hasil: 'offline' }
    }
    jadwalkanUlang()
    ubahStatus(percobaanUlang >= MAKS_PERCOBAAN ? 'belum-tersimpan' : 'mengirim')
    return { hasil: 'tidak-tersedia' }
  }
  if (res.status === 401) {
    batalkanUlang()
    ubahStatus('sesi-habis')
    return { hasil: 'belum-login' }
  }
  if (res.status === 400 || res.status === 413) {
    // Simpanan ditolak sebagai tidak valid: jangan coba ulang (tidak akan
    // lolos bila dikirim ulang), simpanan server yang bagus tetap utuh.
    // Label 'ditolak' membedakannya dari gagal sementara (A3).
    batalkanUlang()
    ubahStatus('ditolak')
    return { hasil: 'tidak-tersedia' }
  }
  if (res.status === 503) {
    // Saklar darurat mati / tabel belum ada: coba lagi nanti dengan
    // backoff, jangan membanjiri server yang sedang dimatikan.
    jadwalkanUlang()
    ubahStatus(percobaanUlang >= MAKS_PERCOBAAN ? 'belum-tersimpan' : 'mengirim')
    return { hasil: 'tidak-tersedia' }
  }
  if (res.status === 409) {
    // Bedakan dua 409 dari isi badan jawaban: 'server-lebih-baru'
    // (bentrok — hentikan pengiriman) vs K-3 anti-curang koin (bukan
    // bentrok — interval mencoba lagi nanti, simpanan server tetap utuh).
    let bentrok = false
    try {
      const data = (await res.json()) as { error?: unknown }
      bentrok = data.error === 'server-lebih-baru'
    } catch {
      bentrok = false
    }
    if (bentrok) {
      batalkanUlang()
      return tanganiServerLebihBaru(save)
    }
    batalkanUlang()
    ubahStatus('belum-tersimpan')
    return { hasil: 'gagal' }
  }
  if (res.status === 429 || res.status >= 500) {
    jadwalkanUlang()
    ubahStatus(percobaanUlang >= MAKS_PERCOBAAN ? 'belum-tersimpan' : 'mengirim')
    return { hasil: 'gagal' }
  }
  if (!res.ok) {
    jadwalkanUlang()
    ubahStatus(percobaanUlang >= MAKS_PERCOBAAN ? 'belum-tersimpan' : 'mengirim')
    return { hasil: 'gagal' }
  }
  let disimpanPada: string | null = null
  try {
    const data = (await res.json()) as { disimpanPada?: string | null }
    if (typeof data.disimpanPada === 'string') disimpanPada = data.disimpanPada
  } catch {
    // Badan jawaban rusak tapi status ok: anggap terkirim, tanpa penanda jam.
  }
  terkirim = { updatedAt: save.updatedAt, disimpanPada }
  batalkanUlang()
  percobaanUlang = 0
  // Hanya generasi yang ikut kiriman ini yang dinyatakan tersimpan;
  // perubahan yang datang selama kiriman berjalan tetap belum
  // tersimpan sampai kiriman berikutnya (A1).
  catatTerkirim(generasiKirim)
  return { hasil: 'tersimpan', disimpanPada }
}

// ---------- pemuatan simpanan awal + migrasi lokal satu kali ----------

/**
 * Pemuatan simpanan awal saat game dibuka (server-saja) + migrasi lokal
 * satu kali:
 * - Belum login / server tidak tersedia / offline (termasuk timeout):
 *   GATE — game belum boleh mulai, kunci lokal TIDAK dihapus.
 * - Server kosong + lokal segar/kosong: permainan segar, kunci lokal
 *   dihapus (tidak ada yang hilang).
 * - Server kosong + lokal berisi (progres, nama, atau pengaturan):
 *   unggah lokal sekali; HANYA bila server mengonfirmasi (POST 200)
 *   kunci lokal dihapus dan simpanan lokal dipakai. Bila unggah gagal
 *   -> GATE, kunci lokal TIDAK dihapus (coba lagi nanti, progres aman).
 * - Server ada + lokal jelas lebih baru: unggah lokal sekali (aturan
 *   yang sama: gagal -> gate, kunci tidak dihapus; 409 balapan ->
 *   ambil ulang server dan pakai server).
 * - Selain itu (server lebih baru, sama, atau lokal kosong): pakai
 *   simpanan server (dinormalisasi murni di memori — TIDAK PERNAH
 *   ditulis ke localStorage), lalu hapus kunci lokal.
 * Simpanan server yang bentuknya rusak -> gate (bukan crash).
 */
export async function muatSimpananAwal(): Promise<KeputusanMuat> {
  ubahStatus('memuat')
  // Pemuatan awal: server yang lambat/bangun (Neon cold start) dicoba
  // ulang sampai 3 kali sebelum gate tampil — percobaan pertama
  // membangunkan database, percobaan berikutnya cepat. Perangkat yang
  // benar-benar offline langsung gate tanpa menunggu.
  let ambil: HasilAmbil = { hasil: 'tidak-tersedia' }
  for (let percobaan = 0; percobaan < MAKS_PERCOBAAN_MUAT; percobaan++) {
    ambil = await ambilSimpananServer({ timeoutMs: TIMEOUT_MUAT_MS })
    if (ambil.hasil === 'ada' || ambil.hasil === 'tidak-ada' || ambil.hasil === 'belum-login') break
    if (ambil.hasil === 'offline') break
    if (percobaan < MAKS_PERCOBAAN_MUAT - 1) {
      await new Promise((resolve) => setTimeout(resolve, JEDA_ANTAR_MUAT_MS))
    }
  }
  if (ambil.hasil === 'belum-login') return { hasil: 'gate', alasan: 'belum-login' }
  if (ambil.hasil === 'offline') return { hasil: 'gate', alasan: 'offline' }
  if (ambil.hasil === 'tidak-tersedia') return { hasil: 'gate', alasan: 'tidak-tersedia' }

  const lokal = bacaSimpananLokalSekali()

  if (ambil.hasil === 'tidak-ada') {
    if (lokal === null || !adaIsiLokal(lokal)) {
      hapusKunciLokalGame()
      catatTerkirim(generasiPerubahan)
      return { hasil: 'ok', save: freshSave() }
    }
    const kirim = await kirimSimpanan(lokal, { paksa: true, serverDiketahui: ambil })
    if (kirim.hasil === 'tersimpan' || kirim.hasil === 'sudah-terkini') {
      hapusKunciLokalGame()
      return { hasil: 'ok', save: lokal }
    }
    return { hasil: 'gate', alasan: kirim.hasil === 'offline' ? 'offline' : 'tidak-tersedia' }
  }

  // Server sudah punya simpanan.
  const server = normalisasiSave(ambil.save)
  if (lokal !== null && adaIsiLokal(lokal) && bandingkanSimpanan(lokal, ambil.disimpanPada) === -1) {
    const kirim = await kirimSimpanan(lokal, { paksa: true, serverDiketahui: ambil })
    if (kirim.hasil === 'tersimpan' || kirim.hasil === 'sudah-terkini') {
      hapusKunciLokalGame()
      return { hasil: 'ok', save: lokal }
    }
    if (kirim.hasil === 'server-lebih-baru') {
      // Balapan: perangkat lain menyimpan di tengah jalan. Ambil ulang
      // server dan pakai simpanan yang lebih baru itu.
      const ulang = await ambilSimpananServer({ timeoutMs: TIMEOUT_MUAT_MS })
      if (ulang.hasil === 'ada') {
        const serverBaru = normalisasiSave(ulang.save)
        terkirim = { updatedAt: serverBaru.updatedAt, disimpanPada: ulang.disimpanPada }
        serverLebihBaru = false
        hapusKunciLokalGame()
        catatTerkirim(generasiPerubahan)
        return { hasil: 'ok', save: serverBaru }
      }
    }
    return { hasil: 'gate', alasan: kirim.hasil === 'offline' ? 'offline' : 'tidak-tersedia' }
  }
  terkirim = { updatedAt: server.updatedAt, disimpanPada: ambil.disimpanPada }
  serverLebihBaru = false
  hapusKunciLokalGame()
  catatTerkirim(generasiPerubahan)
  return { hasil: 'ok', save: server }
}
