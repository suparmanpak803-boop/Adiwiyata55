// State game Sekolahku Hijau: bentuk simpanan aditif di CampaignSave
// (field `sekolahHijau`), normalisasi defensif, indikator, skor, tier.
// Murni tanpa DOM. Data lama pemain (koin, item, bab) tidak disentuh.
import { AKSESORI, FASILITAS, ITEM, MILESTONE, NPC, PENCAPAIAN, PETA, TANAMAN, pakaianBawaan, pakaianCocok, type PetaId, type SlotAcc } from './data'

export interface Plot { id: string; tipe: 'tanah' | 'hidro' | 'kaca'; crop: string | null; tumbuh: number; butuh: number; siramHari: number; kompos: boolean; unggul: boolean; kering: number }
export interface Litter { id: string; peta: PetaId; x: number; y: number; item: string }
export interface SekolahHijauSave {
  v: 1
  mulai: boolean
  nama: string
  gender: 'L' | 'P'
  look: { kulit: number; rambut: number; warna: number; hijab: boolean; warnaHijab: number; pakaian: string }
  acc: Record<SlotAcc, string | null>
  ownedAcc: string[]
  hari: number
  menit: number
  cuaca: 'cerah' | 'berawan' | 'hujan'
  peta: PetaId
  x: number
  y: number
  dir: 'down' | 'up' | 'left' | 'right'
  energi: number
  mood: number
  pk: number; kp: number; kl: number; kr: number
  rp: number; ph: number; tabungan: number; dana: number
  inv: Record<string, number>
  keyItems: string[]
  rel: Record<string, number>
  talked: string[]
  gifted: string[]
  flags: Record<string, boolean>
  counters: Record<string, number>
  ms: string[]
  fac: Record<string, { status: 'belum' | 'bangun' | 'selesai'; selesaiHari: number }>
  plots: Plot[]
  komposter: { isi: number; siapHari: number; hasil: number }[]
  litter: Litter[]
  litterSpawned: number
  pilah7: number[]
  patroli7: number[]
  quizBenar: number
  quizJawab: number
  rapor: { hari: number; total: number; k: number[] }[]
  ach: string[]
  ledger: { hari: number; desc: string; amt: number }[]
  hargaMult: Record<string, number>
  streak: number
  streakRekor: number
  jumatHadir: number
  sidak: number
  setoranHari: number[]
  bonusNilai: number[]
  endingTier: number | null
  modeBebas: boolean
  diubahPada: number
}

export const clamp = (n: number, a = 0, b = 100) => Math.max(a, Math.min(b, Math.round(Number.isFinite(n) ? n : a)))

export function freshSekolahHijau(nama = ''): SekolahHijauSave {
  const plots: Plot[] = []
  for (let i = 0; i < 8; i++) plots.push({ id: `tanah-${i}`, tipe: 'tanah', crop: null, tumbuh: 0, butuh: 0, siramHari: -1, kompos: false, unggul: false, kering: 0 })
  for (let i = 0; i < 6; i++) plots.push({ id: `hidro-${i}`, tipe: 'hidro', crop: null, tumbuh: 0, butuh: 0, siramHari: -1, kompos: false, unggul: false, kering: 0 })
  for (let i = 0; i < 6; i++) plots.push({ id: `kaca-${i}`, tipe: 'kaca', crop: null, tumbuh: 0, butuh: 0, siramHari: -1, kompos: false, unggul: false, kering: 0 })
  const fac: SekolahHijauSave['fac'] = {}
  for (const id of Object.keys(FASILITAS)) fac[id] = { status: 'belum', selesaiHari: 0 }
  return {
    v: 1, mulai: false, nama, gender: 'P',
    look: { kulit: 1, rambut: 2, warna: 0, hijab: false, warnaHijab: 0, pakaian: 'seragam_siswi' },
    acc: { kepala: null, wajah: null, leher: 'dasi_sekolah', bahu: null, depan: null, belakang: 'ransel_hijau', pinggang: 'ikat_pinggang' },
    ownedAcc: ['topi_sekolah', 'dasi_sekolah', 'ransel_hijau', 'ikat_pinggang'],
    hari: 1, menit: 330, cuaca: 'cerah', peta: 'rumah2', x: 4, y: 4, dir: 'down',
    energi: 100, mood: 70, pk: 5, kp: 5, kl: 5, kr: 5,
    rp: 50000, ph: 0, tabungan: 0, dana: 500000,
    inv: { tumbler: 1, gembor: 1 }, keyItems: [], rel: {}, talked: [], gifted: [],
    flags: {}, counters: {}, ms: [], fac, plots,
    komposter: [{ isi: 0, siapHari: 0, hasil: 0 }, { isi: 0, siapHari: 0, hasil: 0 }, { isi: 0, siapHari: 0, hasil: 0 }],
    litter: [], litterSpawned: 0, pilah7: [], patroli7: [], quizBenar: 0, quizJawab: 0,
    rapor: [], ach: [], ledger: [], hargaMult: {}, streak: 0, streakRekor: 0,
    jumatHadir: 0, sidak: 0, setoranHari: [], bonusNilai: [0, 0, 0, 0],
    endingTier: null, modeBebas: false, diubahPada: 0,
  }
}

const num = (v: unknown, def: number) => (typeof v === 'number' && Number.isFinite(v) ? v : def)
const clamp01 = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0))
const isRec = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const numRec = (v: unknown, maksKunci = 120): Record<string, number> => {
  if (!isRec(v)) return {}
  const out: Record<string, number> = {}
  for (const [k, val] of Object.entries(v).slice(0, maksKunci)) {
    if (typeof val === 'number' && Number.isFinite(val)) out[k.slice(0, 60)] = val
  }
  return out
}
const strArr = (v: unknown, maks = 80): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string').map((x) => x.slice(0, 60)))].slice(0, maks) : []
const NPC_IDS = new Set(NPC.map((n) => n.id))
const ITEM_IDS = new Set(Object.keys(ITEM))
const ACC_BY_ID = new Map(AKSESORI.map((a) => [a.id, a]))
const ACH_IDS = new Set(PENCAPAIAN.map((a) => a.id))
const KEY_ITEM_IDS = new Set([
  'catatan_audit', 'denah_sekolah_lama', 'kunci_rumah_kaca_a',
  'kunci_rumah_kaca_b', 'buku_jurnal_hijau',
])
const KUNCI_AMAN = /^[a-zA-Z0-9_]{1,60}$/
const int = (v: unknown, def: number, a: number, b: number) =>
  clamp(typeof v === 'number' && Number.isFinite(v) ? v : def, a, b)

/** Normalisasi defensif: field hilang/rusak diganti bawaan, progres lain utuh. */
export function normalisasiSekolahHijau(value: unknown): SekolahHijauSave | undefined {
  if (!isRec(value)) return undefined
  try {
    const f = freshSekolahHijau()
    const v = value as Partial<SekolahHijauSave>
    const look = isRec(v.look) ? v.look : f.look
    const genderNorm: 'L' | 'P' = v.gender === 'L' ? 'L' : 'P'
    const hijabNorm = genderNorm === 'P' && look.hijab === true
    const pakaianNorm = pakaianCocok(look.pakaian, genderNorm, hijabNorm)
      ? (look.pakaian as string) : pakaianBawaan(genderNorm, hijabNorm)
    const accIn = isRec(v.acc) ? v.acc : {}
    const acc = { ...f.acc }
    for (const slot of Object.keys(acc) as SlotAcc[]) {
      const a = (accIn as Record<string, unknown>)[slot]
      acc[slot] = typeof a === 'string' && ACC_BY_ID.get(a)?.slot === slot ? a : null
    }
    const fac = { ...f.fac }
    if (isRec(v.fac)) {
      for (const id of Object.keys(fac)) {
        const e = (v.fac as Record<string, unknown>)[id]
        if (isRec(e) && (e.status === 'belum' || e.status === 'bangun' || e.status === 'selesai')) {
          fac[id] = { status: e.status, selesaiHari: clamp(Number(e.selesaiHari) || 0, 0, 999) }
        }
      }
    }
    const plots = f.plots.map((p) => {
      const found = Array.isArray(v.plots) ? v.plots.find((q) => isRec(q) && q.id === p.id) : undefined
      if (!isRec(found)) return p
      return {
        ...p,
        crop: typeof found.crop === 'string' && found.crop in TANAMAN ? found.crop : null,
        tumbuh: clamp(Number(found.tumbuh) || 0, 0, 99),
        butuh: clamp(Number(found.butuh) || 0, 0, 99),
        siramHari: clamp(num(found.siramHari, -1), -1, 999),
        kompos: found.kompos === true,
        unggul: found.unggul === true,
        kering: clamp(Number(found.kering) || 0, 0, 99),
      }
    })
    const litterMentah: Litter[] = Array.isArray(v.litter)
      ? v.litter.filter(isRec).slice(0, 80).flatMap((l, i) => {
          if (typeof l.item !== 'string' || !ITEM[l.item]?.bak) return []
          const peta = (typeof l.peta === 'string' && l.peta in PETA ? l.peta : 'halaman') as PetaId
          return [{
            id: typeof l.id === 'string' && KUNCI_AMAN.test(l.id.replace(/-/g, '_')) ? l.id.slice(0, 40) : `l-${i}`,
            peta,
            x: int(l.x, 1, 0, PETA[peta].w - 1), y: int(l.y, 1, 0, PETA[peta].h - 1),
            item: l.item,
          }]
        })
      : []
    const litter: Litter[] = [...new Map(litterMentah.map((l) => [l.id, l])).values()]
    const flags: Record<string, boolean> = {}
    if (isRec(v.flags)) for (const [k, val] of Object.entries(v.flags).slice(0, 200)) if (val === true && KUNCI_AMAN.test(k)) flags[k] = true
    return {
      ...f,
      mulai: v.mulai === true,
      nama: typeof v.nama === 'string' ? v.nama.replace(/[^\p{L}\p{N} .-]/gu, '').trim().slice(0, 16) : '',
      gender: genderNorm,
      look: {
        kulit: clamp(Number(look.kulit) || 0, 0, 3), rambut: clamp(Number(look.rambut) || 0, 0, 5),
        warna: clamp(Number(look.warna) || 0, 0, 5), hijab: hijabNorm,
        warnaHijab: clamp(Number(look.warnaHijab) || 0, 0, 4), pakaian: pakaianNorm,
      },
      acc: hijabNorm ? { ...acc, kepala: null } : acc,
      ownedAcc: (() => { const o = strArr(v.ownedAcc, 40).filter((id) => ACC_BY_ID.has(id)); return o.length ? o : f.ownedAcc })(),
      hari: clamp(Number(v.hari) || 1, 1, 999),
      menit: clamp(num(v.menit, 330), 0, 1439),
      cuaca: v.cuaca === 'hujan' || v.cuaca === 'berawan' ? v.cuaca : 'cerah',
      peta: typeof v.peta === 'string' && v.peta in PETA ? (v.peta as PetaId) : 'rumah',
      x: int(v.x, 4, 1, PETA[typeof v.peta === 'string' && v.peta in PETA ? (v.peta as PetaId) : 'rumah'].w - 2), y: int(v.y, 6, 1, PETA[typeof v.peta === 'string' && v.peta in PETA ? (v.peta as PetaId) : 'rumah'].h - 2),
      dir: v.dir === 'up' || v.dir === 'left' || v.dir === 'right' ? v.dir : 'down',
      energi: clamp(num(v.energi, 100)), mood: clamp(num(v.mood, 70)),
      pk: clamp(Number(v.pk) || 0), kp: clamp(Number(v.kp) || 0),
      kl: clamp(Number(v.kl) || 0), kr: clamp(Number(v.kr) || 0),
      rp: clamp(Number(v.rp) || 0, 0, 100_000_000), ph: clamp(Number(v.ph) || 0, 0, 1_000_000),
      tabungan: clamp(Number(v.tabungan) || 0, 0, 100_000_000),
      dana: clamp(num(v.dana, 500000), 0, 100_000_000),
      inv: Object.fromEntries(Object.entries(numRec(v.inv, 60)).filter(([k]) => ITEM_IDS.has(k)).map(([k, n]) => [k, clamp(n, 0, 999)]).filter(([, n]) => (n as number) > 0).slice(0, 24)),
      keyItems: strArr(v.keyItems, 20).filter((id) => KEY_ITEM_IDS.has(id)),
      rel: Object.fromEntries(Object.entries(numRec(v.rel, 30)).filter(([k]) => NPC_IDS.has(k)).map(([k, n]) => [k, clamp(n)])),
      talked: strArr(v.talked, 30).filter((id) => NPC_IDS.has(id)), gifted: strArr(v.gifted, 30).filter((id) => NPC_IDS.has(id)),
      flags,
      counters: Object.fromEntries(
        Object.entries(numRec(v.counters, 240))
          .filter(([k]) => KUNCI_AMAN.test(k))
          .map(([k, n]) => [k, clamp(n, 0, 100000)]),
      ),
      ms: strArr(v.ms, 24).filter((id) => MILESTONE.some((m) => m.id === id)),
      fac, plots,
      komposter: f.komposter.map((k, i) => {
        const e = Array.isArray(v.komposter) ? v.komposter[i] : undefined
        return isRec(e)
          ? { isi: clamp(Number(e.isi) || 0, 0, 99), siapHari: clamp(Number(e.siapHari) || 0, 0, 999), hasil: clamp(Number(e.hasil) || 0, 0, 99) }
          : k
      }),
      litter, litterSpawned: clamp(Number(v.litterSpawned) || 0, 0, 10000),
      pilah7: (Array.isArray(v.pilah7) ? v.pilah7 : []).filter((n): n is number => typeof n === 'number').slice(-7).map(clamp01),
      patroli7: (Array.isArray(v.patroli7) ? v.patroli7 : []).filter((n): n is number => typeof n === 'number').slice(-7).map(clamp01),
      quizBenar: Math.min(clamp(Number(v.quizBenar) || 0, 0, 100000), clamp(Number(v.quizJawab) || 0, 0, 100000)),
      quizJawab: clamp(Number(v.quizJawab) || 0, 0, 100000),
      rapor: Array.isArray(v.rapor)
        ? v.rapor.filter(isRec).slice(-12).map((r) => ({
            hari: clamp(Number(r.hari) || 0, 0, 999), total: clamp(Number(r.total) || 0),
            k: [0, 1, 2, 3].map((i) => clamp(Number(Array.isArray(r.k) ? r.k[i] : 0) || 0)),
          }))
        : [],
      ach: strArr(v.ach, 30).filter((id) => ACH_IDS.has(id)),
      ledger: Array.isArray(v.ledger)
        ? v.ledger.filter(isRec).slice(-60).map((l) => ({
            hari: clamp(Number(l.hari) || 0, 0, 999),
            desc: typeof l.desc === 'string' ? l.desc.slice(0, 80) : '',
            amt: clamp(Number(l.amt) || 0, -100_000_000, 100_000_000),
          }))
        : [],
      hargaMult: Object.fromEntries(Object.entries(numRec(v.hargaMult, 30)).filter(([k]) => ITEM[k]?.jualBank).map(([k, n]) => [k, Math.max(0.5, Math.min(1.5, n))])),
      streak: clamp(Number(v.streak) || 0, 0, 999), streakRekor: Math.max(clamp(Number(v.streak) || 0, 0, 999), clamp(Number(v.streakRekor) || 0, 0, 999)),
      jumatHadir: clamp(Number(v.jumatHadir) || 0, 0, 99), sidak: clamp(Number(v.sidak) || 0, 0, 999),
      setoranHari: [...new Set((Array.isArray(v.setoranHari) ? v.setoranHari : []).filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 999))].sort((a, b) => a - b).slice(-40),
      bonusNilai: [0, 1, 2, 3].map((i) => clamp(Number(Array.isArray(v.bonusNilai) ? v.bonusNilai[i] : 0) || 0, 0, 5)),
      endingTier: typeof v.endingTier === 'number' && Number.isInteger(v.endingTier) ? clamp(v.endingTier, 0, 4) : null,
      modeBebas: v.modeBebas === true,
      diubahPada: typeof v.diubahPada === 'number' && Number.isFinite(v.diubahPada) ? Math.min(v.diubahPada, Date.now() + 300_000) : 0,
    }
  } catch {
    return undefined
  }
}

/** Validasi bentuk untuk server: ketat dan berbatas, cermin normalisasi.
 * Simpanan sah dari klien selalu lolos; nilai di luar rentang ditolak. */
export function isSekolahHijauValid(value: unknown): boolean {
  if (!isRec(value)) return false
  const v = value as Record<string, unknown>
  const angka = (k: string, a: number, b: number) =>
    typeof v[k] === 'number' && Number.isFinite(v[k] as number) && (v[k] as number) >= a && (v[k] as number) <= b
  if (v.v !== 1 || typeof v.mulai !== 'boolean' || typeof v.modeBebas !== 'boolean') return false
  if (typeof v.nama !== 'string' || v.nama.length > 16) return false
  if (v.gender !== 'L' && v.gender !== 'P') return false
  if (!['cerah', 'berawan', 'hujan'].includes(v.cuaca as string)) return false
  if (typeof v.peta !== 'string' || !(v.peta in PETA)) return false
  if (!['down', 'up', 'left', 'right'].includes(v.dir as string)) return false
  if (!angka('hari', 1, 999) || !angka('menit', 0, 1439)) return false
  if (!angka('x', 0, 60) || !angka('y', 0, 60)) return false
  for (const k of ['energi', 'mood', 'pk', 'kp', 'kl', 'kr']) if (!angka(k, 0, 100)) return false
  if (!angka('rp', 0, 100_000_000) || !angka('ph', 0, 1_000_000)) return false
  if (!angka('tabungan', 0, 100_000_000) || !angka('dana', 0, 100_000_000)) return false
  if (!angka('quizBenar', 0, 100000) || !angka('quizJawab', 0, 100000)) return false
  if ((v.quizBenar as number) > (v.quizJawab as number)) return false
  if (!angka('streak', 0, 999) || !angka('streakRekor', 0, 999)) return false
  if (!angka('jumatHadir', 0, 99) || !angka('sidak', 0, 999)) return false
  if (!angka('litterSpawned', 0, 10000) || !angka('diubahPada', 0, Number.MAX_SAFE_INTEGER)) return false
  if (!(v.endingTier === null || (typeof v.endingTier === 'number' && Number.isInteger(v.endingTier) && v.endingTier >= 0 && v.endingTier <= 4))) return false
  if (!isRec(v.look) || !isRec(v.acc) || !isRec(v.fac)) return false
  const lookValid = v.look as Record<string, unknown>
  if (v.gender === 'L' && lookValid.hijab === true) return false
  if (lookValid.pakaian !== undefined && !pakaianCocok(lookValid.pakaian, v.gender as 'L' | 'P', lookValid.hijab === true)) return false
  if (!isRec(v.inv) || Object.keys(v.inv).length > 60) return false
  if (!Object.entries(v.inv).every(([k, n]) => ITEM_IDS.has(k) && typeof n === 'number' && n > 0 && n <= 999)) return false
  if (!isRec(v.rel) || Object.keys(v.rel).length > 30) return false
  if (!Object.entries(v.rel).every(([k, n]) => NPC_IDS.has(k) && typeof n === 'number' && n >= 0 && n <= 100)) return false
  if (!isRec(v.flags) || Object.keys(v.flags).length > 200) return false
  if (!Object.entries(v.flags).every(([k, n]) => KUNCI_AMAN.test(k) && typeof n === 'boolean')) return false
  if (!isRec(v.counters) || Object.keys(v.counters).length > 240) return false
  if (!Object.entries(v.counters).every(([k, n]) => KUNCI_AMAN.test(k) && typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 100000)) return false
  if (!isRec(v.hargaMult) || Object.keys(v.hargaMult).length > 30) return false
  if (!Object.entries(v.hargaMult).every(([k, n]) => !!ITEM[k]?.jualBank && typeof n === 'number' && n >= 0.5 && n <= 1.5)) return false
  const daftar = (k: string, maks: number, sah?: (x: string) => boolean) =>
    Array.isArray(v[k]) && (v[k] as unknown[]).length <= maks &&
    (v[k] as unknown[]).every((x) => typeof x === 'string' && x.length <= 60 && (!sah || sah(x)))
  if (!daftar('ms', 24, (id) => MILESTONE.some((m) => m.id === id))) return false
  if (!daftar('ach', 12, (id) => ACH_IDS.has(id))) return false
  if (!daftar('ownedAcc', 40, (id) => ACC_BY_ID.has(id))) return false
  if (!daftar('keyItems', 20, (id) => KEY_ITEM_IDS.has(id))) return false
  if (!daftar('talked', 30, (id) => NPC_IDS.has(id))) return false
  if (!daftar('gifted', 30, (id) => NPC_IDS.has(id))) return false
  if (!Array.isArray(v.plots) || v.plots.length !== 20) return false
  if (!Array.isArray(v.komposter) || v.komposter.length !== 3) return false
  if (!Array.isArray(v.litter) || v.litter.length > 80) return false
  if (!Array.isArray(v.pilah7) || v.pilah7.length > 7) return false
  if (!Array.isArray(v.patroli7) || v.patroli7.length > 7) return false
  if (!Array.isArray(v.rapor) || v.rapor.length > 12) return false
  if (!Array.isArray(v.ledger) || v.ledger.length > 60) return false
  if (!Array.isArray(v.setoranHari) || v.setoranHari.length > 40) return false
  if (!Array.isArray(v.bonusNilai) || v.bonusNilai.length !== 4) return false
  if (JSON.stringify(value).length > 120_000) return false
  return true
}

export const dukungan = (s: SekolahHijauSave) =>
  Object.entries(s.flags).filter(([k, v]) => k.startsWith('dukung_') && v).length
export const hati = (s: SekolahHijauSave, npc: string) => Math.floor((s.rel[npc] ?? 0) / 10)
const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0)
const msDone = (s: SekolahHijauSave, id: string) => s.ms.includes(id)
const facDone = (s: SekolahHijauSave, id: string) => s.fac[id]?.status === 'selesai'

export function indikator(s: SekolahHijauSave) {
  const petakAktif = s.plots.filter((p) => p.crop && s.hari - p.siramHari <= 2).length
  const pot = Math.min(6, s.counters.potTerpasang ?? 0)
  const perk = ['raka', 'nadia', 'sari', 'kevin', 'ayu', 'bimo'].reduce(
    (n, id) => n + [3, 6, 9].filter((h) => hati(s, id) >= h).length, 0)
  const kebijakan = MILESTONE.filter((m) => m.komponen === 1 && msDone(s, m.id)).length
  const kegiatan = MILESTONE.filter((m) => m.komponen === 3 && msDone(s, m.id)).length
  const sisa = s.litter.length
  const sejakJumat = s.counters.hariJumatTerakhir ? Math.min(7, s.hari - s.counters.hariJumatTerakhir) : 7
  return {
    kebersihan: clamp(15 + 35 * (1 - sisa / Math.max(1, s.litterSpawned || 18)) + 15 * (msDone(s, 'kb_piket_hijau') ? 1 : 0) + 15 * (facDone(s, 'sr_tong_terpilah') ? 1 : 0) + 10 * (msDone(s, 'kb_kantin_sehat') ? 1 : 0) + 10 * Math.max(0, 1 - sejakJumat / 7)),
    hijau: clamp(10 + 30 * Math.min(1, petakAktif / 8) + 20 * (facDone(s, 'sr_taman_toga') ? 1 : 0) + 15 * (pot / 6) + 15 * (msDone(s, 'kg_tanam_bersama') ? 1 : 0) + 10 * (s.flags.rumah_kaca_buka ? 1 : 0)),
    energi: clamp(10 + 20 * (msDone(s, 'kb_hemat_energi') ? 1 : 0) + 25 * (facDone(s, 'sr_lampu_led') ? 1 : 0) + 25 * avg(s.patroli7) + 10 * (msDone(s, 'kr_audit_energi') ? 1 : 0) + 10 * (hati(s, 'kevin') >= 3 ? 1 : 0)),
    air: clamp(10 + 20 * (msDone(s, 'kb_hemat_energi') ? 1 : 0) + 30 * (facDone(s, 'sr_kran_hemat') ? 1 : 0) + 25 * (facDone(s, 'sr_pemanen_hujan') ? 1 : 0) + 10 * (facDone(s, 'sr_biopori') ? 1 : 0) + 5 * avg(s.patroli7)),
    sampah: clamp(10 + 30 * (facDone(s, 'sr_tong_terpilah') ? 1 : 0) + 20 * (msDone(s, 'kg_bank_sampah') ? 1 : 0) + 20 * avg(s.pilah7) + 10 * (msDone(s, 'kr_proyek_kompos') ? 1 : 0) + 10 * (msDone(s, 'kb_tumbler') ? 1 : 0)),
    kepatuhan: clamp(10 + 10 * kebijakan + Math.min(15, 3 * s.sidak) + 15 * (s.flags.bimo_berubah ? 1 : 0)),
    partisipasi: clamp(10 + 10 * kegiatan + 2 * Math.min(4, s.jumatHadir) + Math.min(18, perk)),
    literasi: s.quizJawab ? clamp((100 * s.quizBenar) / s.quizJawab) : 50,
  }
}

export function skorKomponen(s: SekolahHijauSave) {
  const ind = indikator(s)
  const I = [ind.kepatuhan, ind.literasi, ind.partisipasi, (ind.kebersihan + ind.hijau + ind.energi + ind.air + ind.sampah) / 5]
  const k = [1, 2, 3, 4].map((komp, i) => {
    const selesai = MILESTONE.filter((m) => m.komponen === komp && msDone(s, m.id)).length
    return clamp(100 * (selesai / 6) * (0.6 + 0.4 * (I[i] / 100)) + (s.bonusNilai[i] ?? 0))
  })
  return { k, total: clamp(k.reduce((a, b) => a + b, 0) / 4), ind }
}

export function tierEnding(total: number, k: number[]): number {
  if (total < 40) return 0
  if (total < 60) return 1
  if (total < 75) return 2
  if (total < 90) return 3
  return Math.min(...k) >= 70 ? 4 : 3
}
export const NAMA_TIER = [
  'Belum Lolos, Semangat Hijau Tetap Menyala',
  'Rekomendasi Adiwiyata Tingkat Kabupaten/Kota',
  'Rekomendasi Adiwiyata Tingkat Provinsi',
  'Rekomendasi Adiwiyata Tingkat Nasional',
  'Rekomendasi Adiwiyata Mandiri',
]

/** Syarat milestone (langkah ringkas PDF dipetakan ke counter/flag game). */
export function syaratMilestone(s: SekolahHijauSave, id: string): boolean {
  const c = s.counters
  const ind = indikator(s)
  switch (id) {
    case 'kb_visi_misi': return !!s.flags.audit_selesai && dukungan(s) >= 2
    case 'kb_tumbler': return !!s.flags.sq_tumbler_sari && (s.inv.tumbler ?? 0) > 0 && (s.inv.kotak_makan ?? 0) > 0 && !!s.flags.dukung_bu_tini && dukungan(s) >= 3
    case 'kb_piket_hijau': return s.sidak >= 2 && dukungan(s) >= 3
    case 'kb_hemat_energi': return (c.patroliTerbaik ?? 0) >= 60 && dukungan(s) >= 3
    case 'kb_kantin_sehat': return (c.plastikDitunjuk ?? 0) >= 10 && msDone(s, 'kb_tumbler') && dukungan(s) >= 4
    case 'kb_dana_hijau': return msDone(s, 'kb_visi_misi') && dukungan(s) >= 5
    case 'kr_plh_mulok': return (c.materiPlh ?? 0) >= 3 && (c.kuisLulus ?? 0) >= 1
    case 'kr_proyek_kompos': return (c.komposRacik60 ?? 0) >= 1 && (c.komposDipakai ?? 0) >= 1
    case 'kr_proyek_hidroponik': return (c.hidroPasang ?? 0) >= 1 && (c.hidroPanen ?? 0) >= 1
    case 'kr_audit_energi': return (c.patroliTerbaik ?? 0) >= 70 && (c.kuisBenarTotal ?? 0) >= 2
    case 'kr_kampanye_media': return (c.posterDitempel ?? 0) >= 1
    case 'kr_ekonomi_sirkular': return (c.jualBankTotal ?? 0) >= 10 && s.tabungan >= 3000 && (c.kuisBenarTotal ?? 0) >= 2
    case 'kg_jumat_bersih': return s.jumatHadir >= 3
    case 'kg_bank_sampah': return s.setoranHari.length >= 5
    case 'kg_tanam_bersama': return (c.tanamTotal ?? 0) >= 6 && (c.siramHariBerbeda ?? 0) >= 2
    case 'kg_bazar_hijau': return (c.bazarPenjualan ?? 0) >= 50000
    case 'kg_kerja_sama_warga': return (c.kerjaBakti ?? 0) >= 1 && (c.pilahTerbaik ?? 0) >= 70
    case 'kg_lomba_kelas': return s.hari >= 21 && ind.kebersihan >= 60 && ind.hijau >= 40
    default: return facDone(s, id)
  }
}
