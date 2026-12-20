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
import { normalisasiDaftarKecil } from './referensi-unbound'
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
/** `disimpan_pada` server terakhir yang dikonfirmasi sesi ini (basis
 * optimistis). Selama baris server masih persis basis ini, tidak ada
 * penulis lain: kiriman berikutnya boleh langsung POST dengan basis
 * itu dan server menerimanya tanpa membandingkan jam HP. Ini menutup
 * balapan lama: simpanan sebelumnya yang mendarat di server sesudah
 * dispatch penyelesaian membuat `updatedAt` penyelesaian tampak
 * "tidak jelas lebih baru" (selisih di bawah toleransi 5 detik),
 * lalu gabungan berbasis simpanan server membuang penyelesaian itu
 * dan misi mengulang. Basis berubah hanya saat server mengonfirmasi
 * kiriman kita atau simpanan server dimuat/digabung. */
let basisServer: string | null = null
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
 * Apakah simpanan ini tampak seperti hasil "Mulai dari Awal" (atau
 * permainan yang belum berprogres)? Ekonomi kosong, tidak ada tahap
 * selesai, inventaris kosong. ceritaBaru dan lencana Perintis memang
 * dipertahankan melewati reset, jadi keduanya tidak menggagalkan
 * deteksi ini.
 */
export function tampakReset(save: CampaignSave): boolean {
  if ((save.coins ?? 0) > 0 || (save.uang ?? 0) > 0 || (save.koinDaun ?? 0) > 0) return false
  if ((save.inventaris ?? []).length > 0) return false
  const adaTahapSelesai = (progres: Record<string, { stages: { status: string }[] }> | undefined) =>
    Object.values(progres ?? {}).some((pr) => pr.stages?.some((st) => st.status === 'done'))
  if (adaTahapSelesai(save.chapters) || adaTahapSelesai(save.tugas)) return false
  return true
}

type CeritaBaru = NonNullable<CampaignSave['ceritaBaru']>

/**
 * Gabung ceritaBaru dua garis waktu (P3): garis cerita (aspek,
 * sekutu, hatiPlastik, jalanPintas, aksiWarga, pin, pilihan,
 * babBerikut, babSelesai) UTUH dari simpanan dasar yang lebih baru,
 * supaya tidak lahir keadaan yang tidak pernah dimainkan. Yang
 * digabung hanya registri monotonik (hadiahBab, misiTambahanSelesai,
 * hadiahEnding, miniTerbaik), galeri ending, lencanaCerita, dan
 * cuplikan per bab (cuplikan dasar menang per bab, yang lain mengisi
 * bab yang belum punya cuplikan). Bila dasar belum memulai cerita
 * tetapi simpanan lain sudah, garis cerita simpanan lain yang dipakai
 * utuh (dasar hanya belum menyentuh cerita baru).
 */
function gabungCeritaBaru(
  dasar: CeritaBaru | undefined,
  lain: CeritaBaru | undefined,
): CeritaBaru | undefined {
  if (!dasar) return lain
  if (!lain) return dasar
  const garis = !dasar.mulai && lain.mulai ? lain : dasar
  const cuplikan: CeritaBaru['cuplikan'] = { ...dasar.cuplikan, ...lain.cuplikan, ...garis.cuplikan }
  // Penyelesaian bab tidak boleh hilang karena gabungan: babSelesai
  // digabung dan babBerikut mengambil yang terjauh, walau variabel
  // cerita lain utuh dari garis dasar.
  const babSelesai = [...new Set([...(dasar.babSelesai ?? []), ...(lain.babSelesai ?? [])])].sort(
    (a, b) => a - b,
  )
  return {
    ...garis,
    babSelesai,
    babBerikut: Math.max(dasar.babBerikut ?? 1, lain.babBerikut ?? 1),
    cuplikan,
    miniTerbaik: gabungRekorMaks(dasar.miniTerbaik, lain.miniTerbaik),
    hadiahBab: gabungDaftar(dasar.hadiahBab, lain.hadiahBab),
    misiTambahanSelesai: gabungDaftar(dasar.misiTambahanSelesai, lain.misiTambahanSelesai),
    endingDidapat: gabungDaftar(dasar.endingDidapat, lain.endingDidapat),
    ...(garis.endingTerakhir ?? lain.endingTerakhir
      ? { endingTerakhir: garis.endingTerakhir ?? lain.endingTerakhir }
      : {}),
    hadiahEnding: gabungDaftar(dasar.hadiahEnding, lain.hadiahEnding),
    lencanaCerita: gabungDaftar(dasar.lencanaCerita, lain.lencanaCerita),
  }
}

/**
 * Penampilan hasil gabungan: pilihan yang dipakai dari simpanan
 * dasar, preset digabung per nama (nama adalah id preset; preset
 * dasar menang bila namanya sama) sampai maks 5.
 */
function gabungPenampilan(
  dasar: CampaignSave['penampilan'],
  lain: CampaignSave['penampilan'],
): CampaignSave['penampilan'] {
  if (!dasar) return lain
  if (!lain) return dasar
  const preset = [...(dasar.presetOutfit ?? [])]
  for (const p of lain.presetOutfit ?? []) {
    if (preset.length >= 5) break
    if (!preset.some((q) => q.nama === p.nama)) preset.push(p)
  }
  return { ...dasar, presetOutfit: preset }
}

/**
 * Gabungkan simpanan server (lebih baru) dengan simpanan layar ini di
 * latar belakang, tanpa panel penjelasan ke pemain (keputusan
 * pengguna 17 Des 2026).
 *
 * P3 (audit 18 Des 2026): ekonomi (koin, Koin Daun, uang, inventaris,
 * pohon, skor, bab/tugas lama, bestScores) dan garis cerita UTUH
 * dari simpanan yang lebih baru (dasar). Saldo maksimum + gabungan
 * inventaris yang lama menggandakan belanja (item dari satu
 * perangkat bertemu koin penuh dari perangkat lain), dan maksimum
 * per variabel cerita mengarang keadaan yang tidak pernah dimainkan.
 * Yang digabung hanya registri monotonik (lencana, kartu, spesies,
 * hadiahLevel, tekaTekiSelesai, rekor arkade), galeri ending,
 * cuplikan per bab, lencanaCerita, penampilan, dan preset per nama
 * (maks 5). Reset "Mulai dari Awal" di simpanan dasar tidak
 * dibangkitkan: progres lama simpanan lain tidak ikut kembali,
 * hanya registri cerita/galeri dan preset yang tetap digabung.
 *
 * `capWaktu` adalah updatedAt gabungan; pemanggil mengisinya dari
 * jam server (disimpanPada + 1 detik) supaya gabungan tidak tampak
 * lebih tua dari simpanan server hanya karena jam HP tertinggal (P4).
 */
export function gabungSimpanan(
  server: CampaignSave,
  lokal: CampaignSave,
  opsi?: { dasar?: 'server' | 'lokal'; capWaktu?: string },
): CampaignSave {
  const dasar = opsi?.dasar === 'lokal' ? lokal : server
  const lain = dasar === server ? lokal : server
  const ceritaBaru = gabungCeritaBaru(dasar.ceritaBaru, lain.ceritaBaru)
  // Sekolahku Hijau: ambil garis waktu yang lebih baru (diubahPada),
  // milestone dan pencapaian digabung supaya tidak mundur.
  const shDasar = dasar.sekolahHijau
  const shLain = lain.sekolahHijau
  const shBaru = !shDasar ? shLain : !shLain ? shDasar
    : (shLain.diubahPada ?? 0) > (shDasar.diubahPada ?? 0) ? shLain : shDasar
  const sekolahHijau = shBaru
    ? { ...shBaru, ms: gabungDaftar(shDasar?.ms, shLain?.ms), ach: gabungDaftar(shDasar?.ach, shLain?.ach) }
    : undefined
  const bersama = {
    ...(sekolahHijau ? { sekolahHijau } : {}),
    penampilan: gabungPenampilan(dasar.penampilan, lain.penampilan),
    ...(typeof dasar.kurangiAnimasi === 'boolean'
      ? { kurangiAnimasi: dasar.kurangiAnimasi }
      : typeof lain.kurangiAnimasi === 'boolean'
        ? { kurangiAnimasi: lain.kurangiAnimasi }
        : {}),
    ...(ceritaBaru ? { ceritaBaru } : {}),
    updatedAt: opsi?.capWaktu ?? new Date().toISOString(),
  }
  // Reset di simpanan dasar: jangan bangkitkan progres lama. Hanya
  // registri cerita/galeri (di ceritaBaru) dan preset yang digabung.
  if (tampakReset(dasar) && !tampakReset(lain)) {
    return { ...dasar, ...bersama }
  }
  // Penyelesaian bab/tugas lama juga digabung (tahap selesai dan
  // skor terbaik tidak mundur), supaya gabungan konflik tidak
  // membuat misi yang sudah selesai mengulang. Ekonomi tetap utuh
  // dari dasar.
  const gabungProgres = <T extends Record<string, { done: boolean; badgeEarned: boolean; stages: { status: string; bestScore: number }[] }>>(
    a: T | undefined,
    b: T | undefined,
  ): T | undefined => {
    if (!a) return b
    if (!b) return a
    const hasil = { ...a }
    for (const [id, prB] of Object.entries(b)) {
      const prA = hasil[id as keyof T]
      if (!prA) {
        hasil[id as keyof T] = prB as T[keyof T]
        continue
      }
      hasil[id as keyof T] = {
        ...prA,
        done: prA.done || prB.done,
        badgeEarned: prA.badgeEarned || prB.badgeEarned,
        stages: prA.stages.map((st, i) => ({
          ...st,
          status: st.status === 'done' || prB.stages[i]?.status === 'done' ? 'done' : st.status,
          bestScore: Math.max(st.bestScore, prB.stages[i]?.bestScore ?? 0),
        })),
      } as T[keyof T]
    }
    return hasil
  }
  return {
    ...dasar,
    ...bersama,
    chapters: gabungProgres(dasar.chapters, lain.chapters) ?? dasar.chapters,
    tugas: gabungProgres(dasar.tugas, lain.tugas) ?? dasar.tugas,
    bestScores: gabungRekorMaks(dasar.bestScores, lain.bestScores),
    badges: gabungDaftar(dasar.badges, lain.badges),
    unlockedCards: gabungDaftar(dasar.unlockedCards, lain.unlockedCards),
    species: gabungDaftar(dasar.species, lain.species),
    hadiahLevel: gabungDaftar(dasar.hadiahLevel, lain.hadiahLevel),
    tekaTekiSelesai: gabungDaftar(dasar.tekaTekiSelesai, lain.tekaTekiSelesai),
    daftarKecil: normalisasiDaftarKecil({
      kucing: gabungDaftar(dasar.daftarKecil?.kucing, lain.daftarKecil?.kucing),
      tutupBotol: gabungDaftar(dasar.daftarKecil?.tutupBotol, lain.daftarKecil?.tutupBotol),
    }),
    arkade: {
      tangkap: Math.max(dasar.arkade?.tangkap ?? 0, lain.arkade?.tangkap ?? 0),
      kuis: Math.max(dasar.arkade?.kuis ?? 0, lain.arkade?.kuis ?? 0),
      trashketball: Math.max(dasar.arkade?.trashketball ?? 0, lain.arkade?.trashketball ?? 0),
    },
  }
}

/** Batas percobaan gabung konflik berturut-turut (P4): sesudah ini
 * berhenti dan tandai status, jangan berputar membanjiri server. */
const MAKS_PERCOBAAN_GABUNG = 2
let percobaanGabung = 0
let gabungTerakhirPada = 0

/**
 * Server lebih baru: ambil, gabungkan, pakai diam diam, lalu kirim
 * gabungannya. Pemain tidak disuruh membuka ulang dan tidak melihat
 * panel penjelasan.
 *
 * P4: percobaan gabung dibatasi maks 2 kali berturut-turut dan cap
 * waktu gabungan diambil dari jam server (disimpanPada + 1 detik),
 * bukan jam HP, jadi HP yang jamnya tertinggal tidak membuat
 * gabungan tampak lebih tua lalu berputar tanpa henti. Gabungan
 * dikirim melewati penjaga GET klien (server tetap penengah akhir
 * lewat 409-nya).
 *
 * `resetDiminta`: kiriman paksa "Mulai dari Awal" yang ditolak 409
 * karena jam HP tertinggal. Reset adalah kehendak eksplisit pemain,
 * jadi garis dasarnya simpanan lokal yang direset itu; progres lama
 * server tidak dibangkitkan.
 */
async function tanganiServerLebihBaru(
  lokal: CampaignSave,
  opsi?: { resetDiminta?: boolean },
): Promise<HasilKirim> {
  // Sesudah semenit tanpa percobaan, penghitung mulai lagi: batas ini
  // menghentikan putaran rapat, bukan mengunci pemain selamanya
  // (interval 60 detik provider boleh mencoba gabung lagi nanti).
  if (Date.now() - gabungTerakhirPada > 60_000) percobaanGabung = 0
  if (percobaanGabung >= MAKS_PERCOBAAN_GABUNG) {
    serverLebihBaru = true
    ubahStatus('server-lebih-baru')
    return { hasil: 'server-lebih-baru' }
  }
  const ambil = await ambilSimpananServer()
  if (ambil.hasil !== 'ada') {
    // Gagal ambil (offline/server mati) bukan putaran gabung: jangan
    // habiskan jatah percobaan untuk itu.
    serverLebihBaru = true
    ubahStatus('server-lebih-baru')
    return { hasil: 'server-lebih-baru' }
  }
  percobaanGabung += 1
  gabungTerakhirPada = Date.now()
  const server = normalisasiSave(ambil.save)
  const tServer = ambil.disimpanPada ? new Date(ambil.disimpanPada).getTime() : NaN
  const capWaktu = Number.isNaN(tServer)
    ? new Date().toISOString()
    : new Date(tServer + 1_000).toISOString()
  const gabungan = gabungSimpanan(server, lokal, {
    dasar: opsi?.resetDiminta && tampakReset(lokal) ? 'lokal' : 'server',
    capWaktu,
  })
  serverLebihBaru = false
  penerimaGabungan?.(gabungan)
  terkirim = null
  basisServer = ambil.disimpanPada
  return kirimSimpananSatu(gabungan, { lewatiPenjagaBentrok: true })
}

/** Reset semua state memori sinkronisasi (hanya untuk uji lokal). */
export function __resetSyncUntukTes(): void {
  if (timerUlang !== null) {
    clearTimeout(timerUlang)
    timerUlang = null
  }
  percobaanUlang = 0
  percobaanGabung = 0
  gabungTerakhirPada = 0
  terkirim = null
  basisServer = null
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
// Satu POST aktif pada satu waktu: kiriman bersamaan (timer, interval,
// visibilitychange, pagehide) diantrekan supaya POST lama tidak mendarat
// sesudah POST baru dan menimpa progres terbaru (audit semua game).
let antreanKirim: Promise<unknown> = Promise.resolve()
export function kirimSimpanan(
  save: CampaignSave,
  opsi?: Parameters<typeof kirimSimpananSatu>[1],
): Promise<HasilKirim> {
  const jalan = antreanKirim.then(() => kirimSimpananSatu(save, opsi))
  antreanKirim = jalan.catch(() => undefined)
  return jalan
}

async function kirimSimpananSatu(
  save: CampaignSave,
  opsi?: {
    paksa?: boolean
    segera?: boolean
    serverDiketahui?: HasilAmbil
    /** Gabungan konflik: lewati penjaga GET klien (cap waktunya dari
     * jam server, jadi perbandingan jam HP tidak berlaku); server
     * tetap penengah akhir lewat 409-nya (P4). */
    lewatiPenjagaBentrok?: boolean
  },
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
  if (!opsi?.paksa && !opsi?.lewatiPenjagaBentrok && !hasProgress(save)) {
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
  // Basis server yang sudah dikonfirmasi sesi ini: tidak perlu GET
  // penjaga sama sekali. Server memeriksa basis itu di dalam
  // transaksi; bila baris server sudah berubah oleh penulis lain,
  // jawabannya 409 bentrok dan gabungan latar yang menangani.
  // GET penjaga hanya untuk kiriman pertama tanpa basis.
  const ambil =
    opsi?.paksa || opsi?.lewatiPenjagaBentrok || basisServer !== null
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
        basisServer = ambil.disimpanPada
        batalkanUlang()
        percobaanUlang = 0
        percobaanGabung = 0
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
      body: JSON.stringify({ save, basisDisimpanPada: basisServer }),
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
      return tanganiServerLebihBaru(save, {
        resetDiminta: opsi?.paksa === true && tampakReset(save),
      })
    }
    // Bukan bentrok: jangan telan diam-diam. Jadwalkan percobaan
    // ulang berbackoff; interval provider tetap mencoba sesudahnya.
    jadwalkanUlang()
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
    const data = (await res.json()) as {
      disimpanPada?: string | null
      dijepit?: boolean
      save?: unknown
    }
    if (typeof data.disimpanPada === 'string') disimpanPada = data.disimpanPada
    // Saldo berlebih dijepit server, progres tetap tersimpan. Pakai
    // simpanan terkoreksi itu di layar supaya saldo tidak tampak
    // lebih besar dari yang diakui server — hanya bila tidak ada
    // perubahan lebih baru selama kiriman berjalan.
    if (data.dijepit && isSaveValid(data.save) && generasiKirim === generasiPerubahan) {
      penerimaGabungan?.(normalisasiSave(data.save))
    }
  } catch {
    // Badan jawaban rusak tapi status ok: anggap terkirim, tanpa penanda jam.
  }
  terkirim = { updatedAt: save.updatedAt, disimpanPada }
  if (disimpanPada) basisServer = disimpanPada
  batalkanUlang()
  percobaanUlang = 0
  percobaanGabung = 0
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
        basisServer = ulang.disimpanPada
        serverLebihBaru = false
        hapusKunciLokalGame()
        catatTerkirim(generasiPerubahan)
        return { hasil: 'ok', save: serverBaru }
      }
    }
    return { hasil: 'gate', alasan: kirim.hasil === 'offline' ? 'offline' : 'tidak-tersedia' }
  }
  terkirim = { updatedAt: server.updatedAt, disimpanPada: ambil.disimpanPada }
  basisServer = ambil.disimpanPada
  serverLebihBaru = false
  hapusKunciLokalGame()
  catatTerkirim(generasiPerubahan)
  return { hasil: 'ok', save: server }
}
