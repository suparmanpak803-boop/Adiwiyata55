// Karakter hidup Adiwiyata Simulator — state machine kosmetik data-driven.
// Semua di sini murni tampilan: tidak mengubah mekanik, kontrol, hitbox,
// keseimbangan, simpanan, atau ekonomi. Animasi selalu bisa dibatalkan
// input pada frame yang sama (pemanggil menghentikan emote/idle saat
// pemain bergerak).

export type EkspresiHidup =
  | 'biasa' | 'senang' | 'antusias' | 'kaget' | 'takut' | 'marah' | 'sedih'
  | 'malu' | 'bingung' | 'bangga' | 'fokus' | 'ngantuk' | 'usil'
  | 'berpikir' | 'tertawa' | 'lelah' | 'semangat' | 'berhasil' | 'gagal' | 'kesal'
  | 'tegas' | 'lega'

export type EmoteId =
  | 'lambai' | 'angguk' | 'tepuk' | 'tertawa' | 'menangis' | 'menari'
  | 'bersorak' | 'angkat-bahu' | 'menunjuk' | 'membungkuk' | 'jempol'
  | 'facepalm' | 'tidur'

export interface EmoteDef {
  id: EmoteId
  label: string
  tanda: string
  ekspresi: EkspresiHidup
  durasi: number // detik; tidur loop sampai dibatalkan input
  gerak: 'lengan' | 'angguk' | 'geleng' | 'lompat' | 'goyang' | 'tunduk' | 'diam'
}

export const EMOTE: EmoteDef[] = [
  { id: 'lambai', label: 'Lambai', tanda: '♪', ekspresi: 'senang', durasi: 1.6, gerak: 'lengan' },
  { id: 'angguk', label: 'Angguk', tanda: '✓', ekspresi: 'senang', durasi: 1.2, gerak: 'angguk' },
  { id: 'tepuk', label: 'Tepuk tangan', tanda: '✦', ekspresi: 'antusias', durasi: 1.6, gerak: 'lengan' },
  { id: 'tertawa', label: 'Tertawa', tanda: '♪', ekspresi: 'tertawa', durasi: 1.8, gerak: 'goyang' },
  { id: 'menangis', label: 'Menangis', tanda: '…', ekspresi: 'sedih', durasi: 2.2, gerak: 'tunduk' },
  { id: 'menari', label: 'Menari', tanda: '♪', ekspresi: 'semangat', durasi: 3.2, gerak: 'goyang' },
  { id: 'bersorak', label: 'Bersorak', tanda: '★', ekspresi: 'berhasil', durasi: 1.8, gerak: 'lompat' },
  { id: 'angkat-bahu', label: 'Angkat bahu', tanda: '?', ekspresi: 'bingung', durasi: 1.4, gerak: 'angguk' },
  { id: 'menunjuk', label: 'Menunjuk', tanda: '!', ekspresi: 'fokus', durasi: 1.4, gerak: 'lengan' },
  { id: 'membungkuk', label: 'Membungkuk', tanda: '✓', ekspresi: 'bangga', durasi: 1.6, gerak: 'tunduk' },
  { id: 'jempol', label: 'Jempol', tanda: '★', ekspresi: 'bangga', durasi: 1.4, gerak: 'lengan' },
  { id: 'facepalm', label: 'Facepalm', tanda: 'x', ekspresi: 'kesal', durasi: 1.6, gerak: 'geleng' },
  { id: 'tidur', label: 'Tidur', tanda: 'Z', ekspresi: 'ngantuk', durasi: 999, gerak: 'diam' },
]

export type IdleId =
  | 'napas' | 'lihat-sekitar' | 'garuk' | 'rapikan-baju' | 'cek-aksesori'
  | 'regang' | 'nguap' | 'duduk' | 'main-aksesori' | 'lihat-jam' | 'tari-kecil'

interface IdleDef { id: IdleId; bobot: number; tanda: string; ekspresi: EkspresiHidup }

const IDLE_RINGAN: IdleDef[] = [
  { id: 'lihat-sekitar', bobot: 4, tanda: '', ekspresi: 'biasa' },
  { id: 'garuk', bobot: 2, tanda: '?', ekspresi: 'bingung' },
  { id: 'rapikan-baju', bobot: 2, tanda: '', ekspresi: 'fokus' },
  { id: 'cek-aksesori', bobot: 2, tanda: '✦', ekspresi: 'senang' },
]
const IDLE_PANJANG: IdleDef[] = [
  { id: 'regang', bobot: 3, tanda: '', ekspresi: 'semangat' },
  { id: 'nguap', bobot: 2, tanda: 'Z', ekspresi: 'ngantuk' },
  { id: 'duduk', bobot: 2, tanda: '', ekspresi: 'biasa' },
  { id: 'main-aksesori', bobot: 2, tanda: '✦', ekspresi: 'usil' },
  { id: 'lihat-jam', bobot: 2, tanda: '?', ekspresi: 'fokus' },
  { id: 'tari-kecil', bobot: 1, tanda: '♪', ekspresi: 'semangat' },
]

function acakBenih(benih: number): number {
  const x = Math.sin(benih * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

/** Idle berlapis: 0-5 dtk napas/mikro, 5-15 variasi kecil, >15 idle
 * panjang. Pilihan berbobot dari benih+slot waktu, tidak sama dua slot
 * berturut (slot digeser bila hasilnya sama dengan slot sebelumnya). */
export function idleBerlapis(detikIdle: number, benih: number): { id: IdleId; tanda: string; ekspresi: EkspresiHidup; lapisan: 0 | 1 | 2 } {
  if (detikIdle < 5) return { id: 'napas', tanda: '', ekspresi: 'biasa', lapisan: 0 }
  const lapisan = detikIdle < 15 ? 1 : 2
  const daftar = lapisan === 1 ? IDLE_RINGAN : IDLE_PANJANG
  const slot = Math.floor((detikIdle - (lapisan === 1 ? 5 : 15)) / 4)
  const pilih = (s: number) => {
    const total = daftar.reduce((a, d) => a + d.bobot, 0)
    let r = acakBenih(benih + s * 17.31 + lapisan * 101) * total
    for (const d of daftar) { r -= d.bobot; if (r <= 0) return d }
    return daftar[0]
  }
  let hasil = pilih(slot)
  if (slot > 0 && hasil.id === pilih(slot - 1).id) hasil = pilih(slot + 7)
  return { id: hasil.id, tanda: hasil.tanda, ekspresi: hasil.ekspresi, lapisan: lapisan as 1 | 2 }
}

/** Kedip acak 2-6 detik per karakter (benih beda = tidak serempak),
 * sesekali kedip ganda. Mengembalikan 0..1 keterbukaan mata. */
export function keterbukaanMata(detik: number, benih: number): number {
  const periode = 2 + acakBenih(benih) * 4
  const fase = (detik + benih * 0.37) % periode
  const kedip = (t: number) => (t < 0.16 ? Math.abs(t / 0.08 - 1) : 1)
  if (fase < 0.16) return kedip(fase)
  if (acakBenih(benih + 5) > 0.78 && fase > 0.28 && fase < 0.44) return kedip(fase - 0.28)
  return 1
}

export type ReaksiKejadian =
  | 'menang' | 'gagal' | 'misi-selesai' | 'item' | 'healing' | 'respawn'
  | 'suara-keras' | 'basah' | 'angin' | 'panas' | 'silau'

/** Tabel event -> reaksi (prioritas + cooldown), kosmetik saja. */
export const REAKSI: Record<ReaksiKejadian, { ekspresi: EkspresiHidup; tanda: string; prioritas: number; cooldown: number }> = {
  menang: { ekspresi: 'berhasil', tanda: '★', prioritas: 90, cooldown: 3 },
  gagal: { ekspresi: 'gagal', tanda: 'x', prioritas: 90, cooldown: 3 },
  'misi-selesai': { ekspresi: 'bangga', tanda: '★', prioritas: 80, cooldown: 3 },
  item: { ekspresi: 'antusias', tanda: '✦', prioritas: 60, cooldown: 2 },
  healing: { ekspresi: 'senang', tanda: '✦', prioritas: 50, cooldown: 2 },
  respawn: { ekspresi: 'kaget', tanda: '!', prioritas: 70, cooldown: 2 },
  'suara-keras': { ekspresi: 'kaget', tanda: '!', prioritas: 65, cooldown: 4 },
  basah: { ekspresi: 'kaget', tanda: '~', prioritas: 40, cooldown: 5 },
  angin: { ekspresi: 'biasa', tanda: '', prioritas: 20, cooldown: 6 },
  panas: { ekspresi: 'lelah', tanda: '…', prioritas: 30, cooldown: 8 },
  silau: { ekspresi: 'fokus', tanda: '', prioritas: 25, cooldown: 6 },
}

export type RutinitasNpc = 'menyapu' | 'menyiram' | 'ngobrol' | 'duduk' | 'patroli' | 'berdiri'

/** Rutinitas ringan NPC dari peran/nama, kontekstual dengan dunia sekolah. */
export function rutinitasNpc(nama: string, bergerak: boolean): RutinitasNpc {
  if (bergerak) return 'patroli'
  if (/Kebun|Jaka/.test(nama)) return 'menyiram'
  if (/Satpam|Jaga|Sehat/.test(nama)) return 'patroli'
  if (/Kantin|Sari|Dewi|Bu |Ibu/.test(nama)) return 'ngobrol'
  if (/Kak|Dimas|Bimo|Yoga|Raka|Fajar|Sinta|Rani|Dara|Lala|Naya|Penilai/.test(nama)) return 'ngobrol'
  if (/Bersih|Petugas|Kebersihan/.test(nama)) return 'menyapu'
  return 'ngobrol'
}

/** LOD animasi dari jarak ke pemain (px dunia): 0 penuh, 1 sedang
 * (tanpa fisika aksesori/detail wajah), 2 jauh (update kasar). */
export function lodAnimasi(jarak: number): 0 | 1 | 2 {
  if (jarak < 340) return 0
  if (jarak < 640) return 1
  return 2
}
