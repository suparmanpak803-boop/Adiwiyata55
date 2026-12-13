// RPG ringan "Apa itu Adiwiyata": level pemain dihitung dari progres yang
// sudah tercatat di simpanan (tahap misi, misi selesai, lencana, spesies,
// skor arkade, pohon, pilihan cerita, teka-teki). Karena dihitung ulang
// dari progres, simpanan lama langsung punya level tanpa migrasi, dan
// level tidak bisa dinaikkan dengan mengedit satu field saja.
//
// Modul ini murni (tanpa React/DOM) supaya bisa dipakai reducer, UI jurnal
// misi, dan validasi server (plafon koin hadiah level).

export interface SumberXp {
  chapters?: Record<string, { stages?: { status?: string }[]; done?: boolean } | undefined>
  tugas?: Record<string, { stages?: { status?: string }[]; done?: boolean } | undefined>
  badges?: string[]
  species?: string[]
  arkade?: { tangkap?: number; kuis?: number; trashketball?: number }
  pohonDitanam?: number
  cerita?: Record<string, string>
  pilihanNpc?: Record<string, string>
  tekaTekiSelesai?: string[]
}

export const LEVEL_MAKS = 10

/** XP total yang dibutuhkan untuk mencapai level tertentu (level 1 = 0). */
export function xpUntukLevel(level: number): number {
  const n = Math.max(0, Math.min(LEVEL_MAKS, Math.floor(level)) - 1)
  return 80 * n + 35 * n * n
}

const GELAR_LEVEL = [
  'Siswa baru',
  'Mulai berani',
  'Pemilah pemula',
  'Teman Magi',
  'Penjaga bak',
  'Penggerak kelas',
  'Penjaga kebun',
  'Duta hijau',
  'Penjaga sekolah',
  'Pahlawan Adiwiyata',
]

export function gelarLevel(level: number): string {
  return GELAR_LEVEL[Math.max(0, Math.min(LEVEL_MAKS, Math.floor(level)) - 1)] ?? GELAR_LEVEL[0]
}

/** Hadiah sekali klaim saat mencapai level ini (level 1 tidak ada hadiah). */
export function hadiahLevel(level: number): { koinHijau: number; koinDaun: number } {
  const l = Math.floor(level)
  if (l < 2 || l > LEVEL_MAKS) return { koinHijau: 0, koinDaun: 0 }
  return { koinHijau: 10 * l, koinDaun: 15 * l }
}

function xpDariMisi(
  grup: Record<string, { stages?: { status?: string }[]; done?: boolean } | undefined> | undefined,
): number {
  if (!grup) return 0
  let xp = 0
  for (const misi of Object.values(grup)) {
    if (!misi) continue
    for (const tahap of misi.stages ?? []) {
      if (tahap?.status === 'done') xp += 40
    }
    if (misi.done) xp += 60
  }
  return xp
}

/** XP pemain dari seluruh progres yang tercatat. */
export function hitungXp(save: SumberXp): number {
  let xp = xpDariMisi(save.chapters) + xpDariMisi(save.tugas)
  xp += Math.min(20, save.badges?.length ?? 0) * 25
  xp += Math.min(20, save.species?.length ?? 0) * 10
  const arkade = save.arkade ?? {}
  const skorArkade = (arkade.tangkap ?? 0) + (arkade.kuis ?? 0) + (arkade.trashketball ?? 0)
  xp += Math.min(90, Math.floor(Math.max(0, skorArkade) / 10))
  xp += Math.min(10, Math.max(0, save.pohonDitanam ?? 0)) * 15
  xp += Math.min(12, Object.keys(save.cerita ?? {}).length) * 5
  xp += Math.min(20, Object.keys(save.pilihanNpc ?? {}).length) * 5
  xp += Math.min(3, save.tekaTekiSelesai?.length ?? 0) * 50
  return xp
}

export interface StatusLevel {
  xp: number
  level: number
  gelar: string
  /** XP yang sudah terkumpul di level ini. */
  xpDiLevel: number
  /** XP yang dibutuhkan untuk naik ke level berikut (0 bila sudah maks). */
  xpNaikLevel: number
  /** 0..1 untuk bilah progres. */
  progres: number
}

export function hitungLevel(save: SumberXp): StatusLevel {
  const xp = hitungXp(save)
  let level = 1
  while (level < LEVEL_MAKS && xp >= xpUntukLevel(level + 1)) level += 1
  const dasar = xpUntukLevel(level)
  const berikut = level < LEVEL_MAKS ? xpUntukLevel(level + 1) : dasar
  const rentang = Math.max(0, berikut - dasar)
  return {
    xp,
    level,
    gelar: gelarLevel(level),
    xpDiLevel: xp - dasar,
    xpNaikLevel: rentang,
    progres: rentang > 0 ? Math.min(1, (xp - dasar) / rentang) : 1,
  }
}

/** Total Koin Hijau hadiah level yang sah untuk level pemain saat ini.
 * Dipakai plafon koin server: hadiah hanya dihitung sampai level yang
 * benar-benar dicapai progresnya. */
export function totalHadiahLevelKoin(save: SumberXp): number {
  const { level } = hitungLevel(save)
  let total = 0
  for (let l = 2; l <= level; l += 1) total += hadiahLevel(l).koinHijau
  return total
}
