'use client'
// Adiwiyata Simulator: Sekolahku Hijau — game pixel 33 hari, 5 bab,
// 8 peta (rumah dua lantai), 16 NPC. State aditif di CampaignSave.sekolahHijau lewat
// sync existing; data lama (koin/item/bab/arkade) tidak dihapus.
// Tampilan hanya game baru; data akun lama tetap tersimpan, tidak ditampilkan.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { CampaignProvider, useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import type { CampaignSave } from '@/lib/apa-itu-adiwiyata/types'
import {
  ADEGAN_PERISTIWA, AKSESORI, BAK, CERITA_SAHABAT, FAKTA_HIJAU, FASILITAS, ITEM, JUDUL_BAB,
  KALIMAT_GURU, KAT_MAPEL, KEJADIAN_ACAK, KOMENTAR_AKSESORI, KOPERASI_BELI, LITTER_JENIS,
  MAPEL, MENU_KANTIN, MILESTONE, NAMA_HARI, NAMA_SEKOLAH, NPC, ORGANIK, PAKAIAN, PERISTIWA, PETA,
  RESEP, TANAMAN, TANTANGAN, babDariHari, fmtJam, fmtRp, hariDalamMinggu, kalimatCuacaNpc,
  kategoriPakaian, multHargaBank, namaAcc, pakaianBawaan, pakaianById, pakaianCocok,
  namaItem, npcById, posisiNpc, type PetaId, type SlotAcc,
} from '@/lib/sekolah-hijau/data'
import {
  clamp, dukungan, freshSekolahHijau, hati, indikator, normalisasiSekolahHijau,
  skorKomponen, syaratMilestone, tierEnding, NAMA_TIER, type SekolahHijauSave,
} from '@/lib/sekolah-hijau/state'
import { DINDING, KUCING, RUANG_RUMAH, objekPeta, posisiPetak, type Objek } from './peta'
import { AUDIO_BAWAAN, aturAudio, audioBerhenti, bgm, sfx, type BgmId, type PengaturanAudio } from './audio'
import { Kompos, Kuis, Patroli, Pilah, soalAcak } from './minigame'
import { IkonItem, gambarIkon } from './ikon'
import './sekolah-hijau.css'
import '../game.css'

type Panel =
  | null | 'menu' | 'tas' | 'jurnal' | 'skor' | 'ponsel' | 'kantin' | 'koperasi' | 'bank'
  | 'dialog' | 'kuis' | 'pilah' | 'patroli' | 'kompos' | 'pelajaran' | 'rencana'
  | 'kerajinan' | 'aksesori' | 'rapor' | 'ending' | 'arkade' | 'bantuan' | 'tentang'
  | 'petak' | 'tong' | 'hadiah' | 'perjalanan' | 'event' | 'penilaian' | 'magi'
  | 'bazar' | 'kejadian' | 'pengaturan'

const KULIT = ['#f7d6b5', '#e0a878', '#b57545', '#7a4a2a']
const WARNA_RAMBUT = ['#14121f', '#16324f', '#3b2418', '#5e3b24', '#7a1f2b', '#8a5a36']
const WARNA_HIJAB = ['#f4f1ea', '#b8b8cc', '#a4e06a', '#2d2b45', '#e8c88a']
const RAMBUT = ['Pendek', 'Belah tengah', 'Panjang', 'Kuncir', 'Keriting', 'Berhijab']
const clone = (s: SekolahHijauSave): SekolahHijauSave => JSON.parse(JSON.stringify(s)) as SekolahHijauSave
const rngHari = (hari: number, n: number) => {
  let x = (hari * 2654435761 + n * 40503) >>> 0
  x ^= x << 13; x ^= x >> 17; x ^= x << 5
  return (x >>> 0) / 4294967296
}

/** Waypoint NPC: tiap tokoh berjalan sungguhan antar titik kecil di
 * sekitar titik jadwalnya, berhenti sebentar di tiap titik, lalu
 * lanjut. Rute disaring dari objek solid dan dinding rumah supaya
 * tidak menembus perabot; posisi hasil fungsi ini yang dipakai
 * gambar, tabrakan pemain, dan target interaksi, jadi ketiganya
 * selalu sepakat soal di mana NPC berada. */
type PosisiVisualNpc = { x: number; y: number; dir: 'up' | 'down' | 'left' | 'right'; bergerak: boolean }
type RuasNpc = {
  dari: { x: number; y: number }; ke: { x: number; y: number }
  jarak: number; jalan: number; dir: PosisiVisualNpc['dir']
}
type RuteNpc = { ruas: RuasNpc[]; total: number; geserFase: number } | null
// Rute waypoint deterministik per (NPC, peta, titik jadwal, tong
// terpilah): objek peta dan dinding statis, jadi rute yang sama
// tidak perlu dibangun ulang tiap frame. Yang berubah hanya fase
// waktu. Cache dibatasi; penuh berarti dikosongkan lalu diisi lagi
// (hasil bangun ulang identik karena deterministik).
const cacheRuteNpc = new Map<string, RuteNpc>()
const MAKS_CACHE_RUTE_NPC = 256
const KECEPATAN_NPC = 0.55 // tile/detik
const JEDA_NPC = 1.8 // detik berhenti di tiap titik

function ruteNpc(
  npcId: string,
  pn: { peta: PetaId; x: number; y: number },
  tongTerpilah: boolean,
): RuteNpc {
  const kunci = `${npcId}|${pn.peta}|${pn.x}|${pn.y}|${tongTerpilah ? 1 : 0}`
  const tersimpan = cacheRuteNpc.get(kunci)
  if (tersimpan !== undefined) return tersimpan
  const m = PETA[pn.peta]
  const objek = objekPeta(pn.peta, tongTerpilah)
  const bebas = (x: number, y: number) => {
    if (x < 1.1 || y < 1.3 || x > m.w - 1.7 || y > m.h - 1.7) return false
    for (const o of objek) {
      if (x + 0.5 > o.x - 0.28 && x + 0.5 < o.x + (o.w ?? 1) + 0.28
        && y + 0.5 > o.y - 0.28 && y + 0.5 < o.y + (o.h ?? 1) + 0.28) return false
    }
    for (const d of DINDING[pn.peta] ?? []) {
      if (x + 0.5 > d.x - 0.3 && x + 0.5 < d.x + d.w + 0.3
        && y + 0.5 > d.y - 0.3 && y + 0.5 < d.y + d.h + 0.3) return false
    }
    return true
  }
  // Pola rute beda per tokoh: segitiga, bolak-balik, atau kotak kecil.
  let hash = 0
  for (const ch of npcId) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  const pola: [number, number][][] = [
    [[0, 0], [1.3, 0], [1.3, 0.9], [0, 0.9]],
    [[0, 0], [-1.2, 0.3], [0.4, 1.0], [1.2, 0.2]],
    [[0, 0], [0, 1.1], [1.2, 1.1], [1.2, 0]],
    [[0, 0], [1.4, 0.4], [0.2, 1.0], [-1.1, 0.4]],
  ]
  const calon = pola[hash % pola.length].map(([dx, dy]) => ({ x: pn.x + dx, y: pn.y + dy }))
  // Titik dan ruas jalan antar titik harus bebas; yang nabrak dibuang.
  const rute: { x: number; y: number }[] = [{ x: pn.x, y: pn.y }]
  for (const t of calon.slice(1)) {
    const dari = rute[rute.length - 1]
    let ok = bebas(t.x, t.y)
    for (let i = 1; ok && i < 8; i++) {
      const f = i / 8
      ok = bebas(dari.x + (t.x - dari.x) * f, dari.y + (t.y - dari.y) * f)
    }
    if (ok) rute.push(t)
  }
  let hasil: RuteNpc = null
  if (rute.length >= 2) {
    const ruas = rute.map((t, i) => {
      const ke = rute[(i + 1) % rute.length]
      const jarak = Math.hypot(ke.x - t.x, ke.y - t.y)
      const dx = ke.x - t.x
      const dy = ke.y - t.y
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')
      return { dari: t, ke, jarak, jalan: jarak / KECEPATAN_NPC, dir } as RuasNpc
    })
    hasil = {
      ruas,
      total: ruas.reduce((a, r) => a + r.jalan + JEDA_NPC, 0),
      geserFase: hash % 97,
    }
  }
  if (cacheRuteNpc.size >= MAKS_CACHE_RUTE_NPC) cacheRuteNpc.clear()
  cacheRuteNpc.set(kunci, hasil)
  return hasil
}

function posisiVisualNpc(
  npcId: string,
  pn: { peta: PetaId; x: number; y: number },
  now: number,
  kurangiGerakan: boolean,
  tongTerpilah: boolean,
): PosisiVisualNpc {
  const diam: PosisiVisualNpc = { x: pn.x, y: pn.y, dir: 'down', bergerak: false }
  if (kurangiGerakan) return diam
  const rute = ruteNpc(npcId, pn, tongTerpilah)
  if (!rute) return diam
  let t = ((now / 1000 + rute.geserFase) % rute.total + rute.total) % rute.total
  for (const r of rute.ruas) {
    if (t < JEDA_NPC) return { x: r.dari.x, y: r.dari.y, dir: 'down', bergerak: false }
    t -= JEDA_NPC
    if (t < r.jalan) {
      const f = r.jarak === 0 ? 0 : t / r.jalan
      return {
        x: r.dari.x + (r.ke.x - r.dari.x) * f,
        y: r.dari.y + (r.ke.y - r.dari.y) * f,
        dir: r.dir,
        bergerak: true,
      }
    }
    t -= r.jalan
  }
  return diam
}

function spawnLitter(s: SekolahHijauSave) {
  const titik: [PetaId, number][] = [['halaman', 8], ['kantin', 4], ['kelas', 4], ['kebun', 2]]
  let n = 0
  for (const [peta, jumlah] of titik) {
    for (let i = 0; i < jumlah; i++) {
      n++
      const r = rngHari(s.hari, n * 7)
      const r2 = rngHari(s.hari, n * 13)
      let lx = 2 + Math.floor(r * (PETA[peta].w - 4))
      let ly = 3 + Math.floor(r2 * (PETA[peta].h - 5))
      // Jangan spawn di atas objek solid atau petak tanam.
      for (let coba = 0; coba < 6; coba++) {
        const nabrak = objekPeta(peta, true).some((o) => lx >= o.x && lx < o.x + (o.w ?? 1) && ly >= o.y && ly < o.y + (o.h ?? 1))
        if (!nabrak) break
        lx = 2 + ((lx + 3) % (PETA[peta].w - 4))
        ly = 3 + ((ly + 2) % (PETA[peta].h - 5))
      }
      s.litter.push({
        id: `l${s.hari}-${n}`, peta, x: lx, y: ly,
        item: LITTER_JENIS[Math.floor(rngHari(s.hari, n * 29) * LITTER_JENIS.length)],
      })
    }
  }
  s.litterSpawned = 18
}

function tambahItem(s: SekolahHijauSave, id: string, n: number) {
  s.inv[id] = Math.max(0, (s.inv[id] ?? 0) + n)
  if (!s.inv[id]) delete s.inv[id]
}
function catat(s: SekolahHijauSave, desc: string, amt: number) {
  s.ledger = [...s.ledger.slice(-59), { hari: s.hari, desc, amt }]
}
function beriPh(s: SekolahHijauSave, n: number) {
  const bonus = s.mood >= 70 ? Math.ceil(n * 1.1) : n
  s.ph += bonus
  return bonus
}

/** Slot tas 24 jenis (PDF Bagian 6): jenis baru butuh slot kosong. */
function bisaTambah(s: SekolahHijauSave, id: string): boolean {
  if ((s.inv[id] ?? 0) > 0) return true
  return Object.keys(s.inv).filter((k) => (s.inv[k] ?? 0) > 0).length < 24
}
/** Catat progres Tantangan Mingguan minggu berjalan. */
function catatTantangan(s: SekolahHijauSave, jenis: 'tumbler' | 'pilah' | 'patroli' | 'kebun', n = 1) {
  const minggu = Math.min(5, Math.ceil(s.hari / 7))
  const kunci = minggu === 5 ? `tant5_${jenis}` : `tant${minggu}`
  const cocok = (minggu === 1 && jenis === 'tumbler') || (minggu === 2 && jenis === 'pilah')
    || (minggu === 3 && jenis === 'patroli') || (minggu === 4 && jenis === 'kebun') || minggu === 5
  if (cocok) s.counters[kunci] = (s.counters[kunci] ?? 0) + n
}
function progresTantangan(s: SekolahHijauSave): { kini: number; target: number } {
  const minggu = Math.min(5, Math.ceil(s.hari / 7))
  if (minggu === 5) {
    return {
      kini: Math.min(5, s.counters.tant5_tumbler ?? 0) + Math.min(10, s.counters.tant5_pilah ?? 0),
      target: 15,
    }
  }
  return { kini: s.counters[`tant${minggu}`] ?? 0, target: [5, 15, 2, 10][minggu - 1] }
}
const NADA_NPC: Record<string, number> = {
  ibu: 587, naya: 880, raka: 494, nadia: 659, sari: 740, kevin: 523, ayu: 784,
  bimo: 392, bu_ratna: 554, pak_kepsek: 349, pak_sarpras: 415, bu_tini: 622,
  bu_yuni: 698, pak_joko: 440, bu_sulastri: 466, kak_laras: 587,
}

/** Tujuan aktif satu baris untuk HUD. */
function tujuan(s: SekolahHijauSave): string {
  if (!s.mulai) return 'Mulai permainan'
  if (s.hari >= 33 && s.endingTier === null) return 'Hari 33: pengumuman hasil di halaman'
  if (s.hari === 32) return 'Hari Penilaian: temui Bu Sulastri di halaman'
  const ms = MILESTONE.find((m) => !s.ms.includes(m.id) && s.hari >= m.bukaHari && syaratMilestone(s, m.id))
  if (ms) return ms.id.startsWith('kb_')
    ? `Milestone siap disahkan: ${ms.judul} — temui Pak Kepsek`
    : `Milestone hampir selesai: ${ms.judul}`
  const berikut = MILESTONE.find((m) => !s.ms.includes(m.id) && s.hari >= m.bukaHari)
  if ((s.peta === 'rumah' || s.peta === 'rumah2') && s.menit < 420 && hariDalamMinggu(s.hari) < 5) return 'Sarapan, isi tumbler, lalu berangkat dari pintu depan'
  if (berikut) return `${berikut.judul}: ${berikut.langkah}`
  return 'Rawat kebun, pilah sampah, dan bantu tim'
}

export function SekolahHijau() {
  return (
    <CampaignProvider>
      <Shell />
    </CampaignProvider>
  )
}

/** Pratinjau lokal untuk QA tampilan (rute bergate env, tanpa akun). */
export function PratinjauSekolahHijau() {
  // Parameter QA hanya di rute pratinjau dev (404 di produksi):
  // ?layar=main&hari=20&peta=halaman&panel=bazar&preset=penuh&npc=sari
  // Dibaca sesudah mount agar tidak hydration mismatch.
  const [q, setQ] = useState<URLSearchParams | null>(null)
  const [g, setG] = useState<SekolahHijauSave | null>(null)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    setQ(params)
    setG(buatStatePratinjau(params))
  }, [])
  if (!q || !g) return <LayarMuat langkah={0} total={0} label="Menyiapkan pratinjau" />
  const panelAwal = (q.get('panel') as Panel) || null
  return (
    <Dunia
      gAwal={g} pratinjau simpanLokal={setG}
      layarAwal={q.get('layar') === 'main' || panelAwal ? 'main' : q.get('layar') === 'buat' ? 'buat' : 'judul'}
      panelAwal={panelAwal}
      npcAwal={q.get('npc') || undefined}
      petakAwal={q.get('petak') || undefined}
      objAwalId={q.get('objek') || undefined}
    />
  )
}

function buatStatePratinjau(q: URLSearchParams): SekolahHijauSave {
  {
    const f = freshSekolahHijau('Den')
    f.mulai = true
    f.look.hijab = q.get('hijab') === '1'
    if (q.get('preset') === 'penuh') {
      f.rp = 250000; f.ph = 200; f.dana = 2000000; f.tabungan = 50000
      f.inv = {
        tumbler: 2, gembor: 1, kotak_makan: 1, sarung_tangan: 1, voucher_kantin: 2,
        bibit_kangkung: 3, bibit_selada: 3, kompos: 4, media_tanam: 3, kain_flanel_sumbu: 2,
        nutrisi_ab: 3, kerajinan_kertas: 6, kangkung: 6, selada: 6, tomat: 5, cabai: 5,
        botol_plastik: 12, gelas_plastik: 6, kaleng_minuman: 5, kardus: 5, kertas_bekas: 8,
        kulit_pisang: 4, daun_kering: 6, baterai_bekas: 2, sachet_plastik: 3, pot_kreatif: 2,
        poster_kampanye: 1, bandul_timbangan: 1, gorengan: 2, buah_potong: 2,
      }
      for (const n of NPC) f.rel[n.id] = 65
      f.ms = MILESTONE.slice(0, 18).map((m) => m.id)
      for (const id of Object.keys(f.fac)) f.fac[id] = { status: 'selesai', selesaiHari: 24 }
      f.flags = { tim: true, audit_selesai: true, sq_tumbler_sari: true, tumbler_terisi: true, rumah_kaca_buka: true, kantin_tanpa_plastik: true }
      f.keyItems = ['catatan_audit', 'denah_sekolah_lama', 'kunci_rumah_kaca_a', 'kunci_rumah_kaca_b', 'buku_jurnal_hijau']
      f.ownedAcc = AKSESORI.map((a) => a.id)
      f.counters = { auditTotal: 8, tanamTotal: 12, siramHariBerbeda: 4, panenTotal: 6, jualBankTotal: 20, pilahTerbaik: 90, patroliTerbaik: 90, plastikDitunjuk: 12, materiPlh: 3, kuisLulus: 2, komposRacik60: 1, komposDipakai: 2, hidroPasang: 1, hidroPanen: 1, posterDitempel: 1, kerjaBakti: 1, bazarPenjualan: 60000 }
      f.setoranHari = [16, 17, 18, 19, 20]
      f.jumatHadir = 3
      f.plots[0].crop = 'kangkung'; f.plots[0].tumbuh = 3; f.plots[0].butuh = 3; f.plots[0].siramHari = 20
      f.plots[1].crop = 'bayam'; f.plots[1].tumbuh = 2; f.plots[1].butuh = 4
    }
    const hari = Number(q.get('hari'))
    if (hari >= 1 && hari <= 40) f.hari = hari
    if (q.has('menit')) {
      const menit = Number(q.get('menit'))
      if (menit >= 0 && menit < 1440) f.menit = menit
    }
    const peta = q.get('peta') as PetaId | null
    if (peta && peta in PETA) { f.peta = peta; f.x = 10; f.y = 9 }
    const qx = Number(q.get('x')), qy = Number(q.get('y'))
    if (q.has('x') && qx >= 0 && qx < 40) f.x = qx
    if (q.has('y') && qy >= 0 && qy < 30) f.y = qy
    const qdir = q.get('dir')
    if (qdir === 'up' || qdir === 'down' || qdir === 'left' || qdir === 'right') f.dir = qdir
    spawnLitter(f)
    return f
  }
}


/* Mode horizontal 16:9 (prinsip skill gamedev/Godot teks saja:
   viewport tetap, HUD di zona aman jempol, loading jujur). */
async function masukHorizontal(): Promise<boolean> {
  let ok = false
  try {
    const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> }
    if (!document.fullscreenElement) {
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions).catch(() => el.requestFullscreen())
      else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen()
    }
    ok = !!document.fullscreenElement
  } catch { /* browser menolak: fallback putar HP */ }
  try {
    const o = screen.orientation as ScreenOrientation & { lock?: (t: string) => Promise<void> }
    if (o?.lock) { await o.lock('landscape'); ok = true }
  } catch { /* iOS/iframe: orientasi tidak bisa dikunci */ }
  return ok
}
const TIPS_MUAT = [
  'Plastik masuk bak Anorganik kuning di sekolah ini.',
  'Isi tumbler sebelum berangkat, streak tumbler menambah poin.',
  'Dekati kucing di halaman, tekan A untuk mengelus.',
  'Kompos yang matang mempercepat pertumbuhan kebun.',
  'Tekan A di bangku untuk duduk dan memulihkan mood.',
  'Baterai bekas masuk bak B3 merah, bukan bak biasa.',
]
function LayarMuat({ langkah, total, label, g }: { langkah: number; total: number; label: string; g?: SekolahHijauSave }) {
  const [tips, setTips] = useState(0)
  const [frame, setFrame] = useState(0)
  useEffect(() => { const t = setInterval(() => setTips((v) => (v + 1) % TIPS_MUAT.length), 2400); return () => clearInterval(t) }, [])
  useEffect(() => { const t = setInterval(() => setFrame((v) => v + 1), 420); return () => clearInterval(t) }, [])
  const persen = total > 0 ? Math.round((langkah / total) * 100) : null
  const gMuat = g ?? freshSekolahHijau()
  const tahap = ['Menyiapkan layar', 'Menyiapkan peta dan tokoh', 'Siap bermain']
  return (
    <div className="sh-shell sh-muat" role="status" aria-live="polite" aria-label={`Memuat Episode 1 Sekolahku Hijau. ${label}`}>
      <div className="sh-muat-panggung sh-muat-baru">
        <SampulPixel g={gMuat} />
        <div className="sh-muat-panel">
          <p className="sh-muat-kecil">EPISODE 1 · ADIWIYATA SIMULATOR</p>
          <h1>Sekolahku Hijau</h1>
          <div className="sh-muat-jejak" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <span key={i} className={(persen !== null ? persen / 100 : (frame % 7) / 6) * 6 >= i ? 'lewat' : ''} />
            ))}
            <i className="sh-muat-magi-jalan" style={{ left: `${persen !== null ? persen : 8 + (frame % 7) * 13}%` }} />
          </div>
          <div className="sh-muat-bar" aria-hidden="true"><i style={persen === null ? undefined : { width: `${persen}%` }} className={persen === null ? 'sh-muat-jalan' : ''} /></div>
          <p className="sh-muat-label">{label}{persen !== null ? ` · ${persen}%` : ''}</p>
          {total > 0 && (
            <ol className="sh-muat-tahap">
              {tahap.slice(0, total + 1).map((t, i) => (
                <li key={t} className={i < langkah ? 'selesai' : i === langkah ? 'kini' : ''}>{i < langkah ? '✓ ' : i === langkah ? '› ' : '· '}{t}</li>
              ))}
            </ol>
          )}
          <p className="sh-muat-tips">Tips Magi: {TIPS_MUAT[tips]}</p>
          <p className="sh-muat-putar">Putar HP mendatar untuk layar 16:9 penuh.</p>
        </div>
      </div>
    </div>
  )
}

function Shell() {
  const { save, dispatch, hydrated, gate, muatUlang, statusSinkron, simpanSekarang } = useCampaign()
  if (!hydrated) {
    if (gate) {
      return (
        <div className="sh-shell sh-tengah">
          <section className="sh-kartu" aria-label="Simpanan belum bisa dimuat">
            <h2>{gate.alasan === 'belum-login' ? 'Kamu belum masuk' : 'Butuh internet untuk bermain'}</h2>
            <p>Progres Sekolahku Hijau tersimpan di akunmu, jadi simpanan harus dimuat dulu.</p>
            {gate.alasan === 'belum-login'
              ? <a className="sh-btn sh-utama" href="/sign-in">Masuk</a>
              : <button type="button" className="sh-btn sh-utama" onClick={muatUlang}>Coba lagi</button>}
            <Link className="sh-btn" href="/portal">Kembali ke portal</Link>
          </section>
        </div>
      )
    }
    return <LayarMuat langkah={0} total={0} label="Memuat simpanan akunmu" />
  }
  return (
    <Dunia
      gAwal={save.sekolahHijau ?? freshSekolahHijau(save.nickname ?? '')}
      save={save}
      dispatch={dispatch}
      statusSinkron={statusSinkron}
      simpanSekarang={simpanSekarang}
    />
  )
}

interface DuniaProps {
  gAwal: SekolahHijauSave
  pratinjau?: boolean
  simpanLokal?: (g: SekolahHijauSave) => void
  save?: CampaignSave
  dispatch?: ReturnType<typeof useCampaign>['dispatch']
  statusSinkron?: string
  simpanSekarang?: () => Promise<unknown>
  layarAwal?: 'judul' | 'buat' | 'main'
  panelAwal?: Panel
  npcAwal?: string
  petakAwal?: string
  objAwalId?: string
}

interface Pengaturan extends PengaturanAudio {
  kurangiGerakan: boolean
  timerMati: boolean
  teksBesar: boolean
  kidal: boolean
}
const PENGATURAN_BAWAAN: Pengaturan = {
  ...AUDIO_BAWAAN, kurangiGerakan: false, timerMati: false, teksBesar: false, kidal: false,
}

function Dunia({ gAwal, pratinjau, simpanLokal, save, dispatch, statusSinkron, simpanSekarang, layarAwal, panelAwal, npcAwal, petakAwal, objAwalId }: DuniaProps) {
  const [g, setG] = useState<SekolahHijauSave>(() => normalisasiSekolahHijau(gAwal) ?? freshSekolahHijau())
  const [layar, setLayar] = useState<'judul' | 'buat' | 'main'>(layarAwal ?? 'judul')
  const [panel, setPanel] = useState<Panel>(panelAwal ?? null)
  const [toast, setToast] = useState<string[]>([])
  const [npcAktif, setNpcAktif] = useState<string | null>(npcAwal ?? null)
  const [objAktif, setObjAktif] = useState<Objek | null>(() => objAwalId ? objekPeta(gAwal.peta, true).find((o) => o.id === objAwalId) ?? { id: objAwalId, label: objAwalId, x: 0, y: 0, warna: '#888' } : null)
  const [petakAktif, setPetakAktif] = useState<string | null>(petakAwal ?? null)
  const [duduk, setDuduk] = useState(false)
  const [pos, setPos] = useState({ x: g.x, y: g.y, dir: g.dir })
  const posRef = useRef(pos)
  const setPosSync = (p: typeof pos) => { posRef.current = p; setPos(p) }
  const gRef = useRef(g)
  gRef.current = g
  const pengaturanRef = useRef(PENGATURAN_BAWAAN)
  const panelRef = useRef(panel)
  panelRef.current = panel
  const layarRef = useRef(layar)
  layarRef.current = layar
  const keysRef = useRef<Set<string>>(new Set())
  const joyRef = useRef({ x: 0, y: 0, aktif: false })
  const velRef = useRef({ x: 0, y: 0 })
  const promptRef = useRef('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [prompt, setPrompt] = useState('')
  const [misiTerbuka, setMisiTerbuka] = useState(false)
  const [filterJurnal, setFilterJurnal] = useState<'siap' | 'semua' | 'terkunci' | 'selesai'>('siap')
  const [kompJurnal, setKompJurnal] = useState(0)
  const [detailJurnal, setDetailJurnal] = useState<string | null>(null)
  const [appPonsel, setAppPonsel] = useState<string | null>(null)
  const [threadPesan, setThreadPesan] = useState<string | null>(null)
  const [balasanPesan, setBalasanPesan] = useState<Record<string, string[]>>({})
  const [fotoPonsel, setFotoPonsel] = useState(0)
  const [notifPonsel, setNotifPonsel] = useState(false)
  const [alarmPonsel, setAlarmPonsel] = useState(true)
  const [muat, setMuat] = useState<{ langkah: number; label: string } | null>(null)
  const mulaiMain = useCallback(async (aksi?: () => void) => {
    setMuat({ langkah: 0, label: 'Menyiapkan layar horizontal 16:9' })
    const terkunci = await masukHorizontal()
    setMuat({ langkah: 1, label: terkunci ? 'Layar horizontal aktif, menyiapkan peta' : 'Browser tidak mengizinkan kunci orientasi, putar HP mendatar' })
    aksi?.()
    setLayar('main')
    await new Promise((r) => setTimeout(r, 650))
    setMuat({ langkah: 2, label: 'Menyiapkan karakter dan HUD' })
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    setMuat(null)
  }, [])
  const targetRef = useRef<{ jenis: 'npc' | 'objek' | 'litter' | 'petak' | 'kucing'; id: string; label: string; x: number; y: number } | null>(null)
  const simpanTimer = useRef<number | null>(null)
  // Keluar game (unmount): hentikan BGM, lepas kunci landscape dan
  // fullscreen supaya portal tidak tampil mendatar bermusik (audit 21 Des).
  useEffect(() => () => {
    audioBerhenti()
    try { (screen.orientation as ScreenOrientation & { unlock?: () => void }).unlock?.() } catch { /* abaikan */ }
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    if (simpanTimer.current) window.clearTimeout(simpanTimer.current)
  }, [])
  const [pengaturan, setPengaturan] = useState<Pengaturan>(PENGATURAN_BAWAAN)
  const [audioAktif, setAudioAktif] = useState(false)
  const [ceritaLangkah, setCeritaLangkah] = useState(0)
  const [pilihanCerita, setPilihanCerita] = useState<number | null>(null)
  const [ceritaKey, setCeritaKey] = useState('')
  const [eventLangkah, setEventLangkah] = useState(0)
  const [pilihanEvent, setPilihanEvent] = useState<number | null>(null)
  const [kejadianAktif, setKejadianAktif] = useState<string | null>(null)
  const [pilihanKejadian, setPilihanKejadian] = useState<number | null>(null)
  const [responsDialog, setResponsDialog] = useState('')
  const [reaksiNpc, setReaksiNpc] = useState<{ npc: string; ekspresi: Ekspresi; simbol: string; n: number } | null>(null)
  const detailRef = useRef<Record<string, number>>({})
  const [bazarJenis, setBazarJenis] = useState<string[]>([])
  const [modaJalan, setModaJalan] = useState<'jalan' | 'sepeda' | 'angkot' | null>(null)
  const tidurPaksaRef = useRef(false)
  const kejadianAktifRef = useRef<string | null>(null)
  kejadianAktifRef.current = kejadianAktif
  // Event dan kejadian wajib dipilih dulu sebelum panel boleh ditutup
  const panelWajib = (panel === 'event' && pilihanEvent === null && !!ADEGAN_PERISTIWA[g.hari])
    || (panel === 'kejadian' && pilihanKejadian === null)
  const panelWajibRef = useRef(false)
  panelWajibRef.current = panelWajib

  // Pengaturan tersimpan lokal (volume, aksesibilitas)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('sh_pengaturan_v1')
      if (raw) setPengaturan({ ...PENGATURAN_BAWAAN, ...(JSON.parse(raw) as Partial<Pengaturan>) })
    } catch { /* penyimpanan diblokir: pakai bawaan */ }
  }, [])
  useEffect(() => { aturAudio(pengaturan); pengaturanRef.current = pengaturan }, [pengaturan])
  const ubahPengaturan = (p: Partial<Pengaturan>) => {
    setPengaturan((prev) => {
      const next = { ...prev, ...p }
      try { window.localStorage.setItem('sh_pengaturan_v1', JSON.stringify(next)) } catch { /* abaikan */ }
      return next
    })
  }
  // Audio mulai setelah gestur pertama; BGM mengikuti layar dan peta
  useEffect(() => {
    const aktifkan = () => setAudioAktif(true)
    window.addEventListener('pointerdown', aktifkan, { once: true })
    window.addEventListener('keydown', aktifkan, { once: true })
    return () => { window.removeEventListener('pointerdown', aktifkan); window.removeEventListener('keydown', aktifkan) }
  }, [])
  useEffect(() => {
    if (!audioAktif) return
    const id: BgmId = layar !== 'main' ? 'judul'
      : panel === 'ending' ? 'ending'
      : panel === 'event' || panel === 'penilaian' || panel === 'kejadian' ? 'event'
      : (g.peta === 'rumah' || g.peta === 'rumah2') ? (g.menit >= 1140 ? 'malam' : 'rumah')
      : g.peta === 'kebun' ? 'kebun' : 'sekolah'
    bgm(id)
  }, [audioAktif, layar, panel, g.peta, g.menit])
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) {
        audioBerhenti()
        if (!pratinjau) void simpanSekarang?.()
      } else if (audioAktif) {
        bgm(layar !== 'main' ? 'judul' : gRef.current.peta === 'kebun' ? 'kebun' : (gRef.current.peta === 'rumah' || gRef.current.peta === 'rumah2') ? 'rumah' : 'sekolah')
      }
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [audioAktif, layar, pratinjau, simpanSekarang])
  // Reset langkah dialog saat tokoh/panel berganti
  useEffect(() => {
    setCeritaLangkah(0); setPilihanCerita(null); setResponsDialog(''); setCeritaKey('')
  }, [npcAktif])
  useEffect(() => {
    if (panel === 'event') {
      const tersimpan = gRef.current.counters[`eventPilihan_${gRef.current.hari}`]
      setPilihanEvent(tersimpan ? tersimpan - 1 : null)
      setEventLangkah(tersimpan ? (ADEGAN_PERISTIWA[gRef.current.hari]?.baris.length ?? 1) - 1 : 0)
    }
    if (panel === 'kejadian') {
      const id = kejadianAktifRef.current
      const tersimpan = id ? gRef.current.counters[`kejadianPilihan_${id}`] : undefined
      setPilihanKejadian(tersimpan ? tersimpan - 1 : null)
    }
    if (panel !== 'perjalanan') setModaJalan(null)
    if (panel !== 'dialog') { setResponsDialog(''); setCeritaLangkah(0); setPilihanCerita(null); setCeritaKey('') }
    if (panel !== 'bazar') setBazarJenis([])
  }, [panel])

  const beriToast = useCallback((teks: string) => {
    setToast((t) => [...t.slice(-1), teks])
    window.setTimeout(() => setToast((t) => t.slice(1)), 3600)
  }, [])
  const lihatDetail = (id: string, baris: string[]) => {
    const n = detailRef.current[id] ?? 0
    detailRef.current[id] = n + 1
    beriToast(baris[n % baris.length])
    sfx('blip', 560 + (n % 3) * 60)
  }

  const kirimSimpanan = useCallback((next: SekolahHijauSave) => {
    if (pratinjau) { simpanLokal?.(next); return }
    if (simpanTimer.current) window.clearTimeout(simpanTimer.current)
    simpanTimer.current = window.setTimeout(() => {
      dispatch?.({ type: 'SET_SEKOLAH_HIJAU', state: next })
    }, 600)
  }, [dispatch, pratinjau, simpanLokal])

  /** Semua perubahan state lewat sini: milestone, dukungan, pencapaian, simpan. */
  const ubah = useCallback((fn: (s: SekolahHijauSave) => void, pesan?: string) => {
    {
      const s = clone(gRef.current)
      s.x = posRef.current.x; s.y = posRef.current.y; s.dir = posRef.current.dir
      fn(s)
      // Dukungan tokoh (Bagian 11 PDF)
      const c = s.counters
      if ((s.rel.bu_ratna ?? 0) >= 10) s.flags.dukung_bu_ratna = true
      if ((s.rel.nadia ?? 0) >= 10 && s.flags.sq_tumbler_sari) s.flags.dukung_nadia = true
      if ((s.rel.raka ?? 0) >= 20 || (c.hadiahGorenganRaka ?? 0) >= 1) s.flags.dukung_raka = true
      if (s.flags.sq_tumbler_sari) s.flags.dukung_sari = true
      if ((c.patroliTerbaik ?? 0) >= 60) s.flags.dukung_kevin = true
      if ((c.posterDibuat ?? 0) >= 1 || (s.rel.ayu ?? 0) >= 20) s.flags.dukung_ayu = true
      if ((c.plastikDitunjuk ?? 0) >= 10) s.flags.dukung_bu_tini = true
      if (s.flags.kranDiperbaiki && (c.patroliTotal ?? 0) >= 1) s.flags.dukung_pak_sarpras = true
      if ((s.rel.bimo ?? 0) >= 60) { s.flags.dukung_bimo = true; s.flags.bimo_berubah = true }
      // Milestone: kb disahkan Pak Kepsek (flag sahkanHariIni), lain otomatis
      for (const m of MILESTONE) {
        if (s.ms.includes(m.id) || s.hari < m.bukaHari) continue
        if (!syaratMilestone(s, m.id)) continue
        if (m.id.startsWith('kb_') && !s.flags.sahkanHariIni) continue
        s.ms.push(m.id)
        const ph = beriPh(s, m.hadiahPh)
        if (m.id === 'kb_visi_misi' && !s.ownedAcc.includes('lencana_duta_hijau')) s.ownedAcc.push('lencana_duta_hijau')
        if (m.id === 'kg_bank_sampah' && !s.ownedAcc.includes('selempang_tim')) s.ownedAcc.push('selempang_tim')
        if (m.id === 'kb_dana_hijau') { s.dana += 750000; catat(s, 'Hibah Dana Hijau', 750000) }
        if (m.id === 'kb_kantin_sehat') s.flags.kantin_tanpa_plastik = true
        window.setTimeout(() => { beriToast(`Milestone selesai: ${m.judul} (+${ph} PH)`); sfx('sukses') }, 50)
      }
      s.flags.sahkanHariIni = false
      // Pencapaian
      const achBaru: [string, boolean][] = [
        ['pemilah_handal', (c.pilahBenarTotal ?? 0) >= 30], ['streak_10', s.streakRekor >= 10],
        ['panen_pertama', (c.panenTotal ?? 0) >= 1], ['pembeli_bijak', (c.beliTotal ?? 0) >= 10],
        ['sahabat_semua', ['raka', 'nadia', 'sari', 'kevin', 'ayu', 'bimo'].every((id) => hati(s, id) >= 3)],
        ['detektif_rumah_kaca', !!s.flags.rumah_kaca_buka], ['patroli_pertama', (c.patroliTotal ?? 0) >= 1],
        ['nasabah_bank', s.tabungan > 0], ['perajin', (c.craftTotal ?? 0) >= 3],
        ['penanam', (c.tanamTotal ?? 0) >= 10], ['kuis_cerdas', s.quizBenar >= 20],
        ['duta_hijau', s.ms.length >= 12],
      ]
      const achTerbuka = achBaru.filter(([id, ok]) => ok && !s.ach.includes(id)).map(([id]) => id)
      if (achTerbuka.length) {
        s.ach.push(...achTerbuka)
        window.setTimeout(() => beriToast(`${achTerbuka.length} pencapaian baru terbuka. Lihat di Ponsel.`), 80)
      }
      // Tantangan Mingguan selesai
      {
        const minggu = Math.min(5, Math.ceil(s.hari / 7))
        const prog = progresTantangan(s)
        if (s.mulai && prog.kini >= prog.target && !s.flags[`tantSelesai_${minggu}`]) {
          s.flags[`tantSelesai_${minggu}`] = true
          const hadiah = beriPh(s, TANTANGAN[minggu - 1].hadiahPh)
          window.setTimeout(() => { beriToast(`Tantangan ${TANTANGAN[minggu - 1].nama} selesai (+${hadiah} PH).`); sfx('naik') }, 90)
        }
      }
      s.energi = clamp(s.energi); s.mood = clamp(s.mood)
      // Pingsan bila energi habis (PDF Bagian 9): UKS atau kasur, +90 menit
      if (s.mulai && s.energi <= 0) {
        s.energi = 40
        s.mood = clamp(s.mood - 5)
        s.menit = Math.min(1439, s.menit + 90)
        if (s.peta === 'rumah' || s.peta === 'rumah2') { s.peta = 'rumah2'; s.x = 4; s.y = 4 } else { s.peta = 'kelas'; s.x = 4; s.y = 9 }
        window.setTimeout(() => { setPosSync({ x: s.x, y: s.y, dir: 'down' }); setPanel(null); beriToast('Kamu pingsan kelelahan dan dibawa beristirahat. Energi pulih sebagian.'); sfx('gagal') }, 60)
      }
      // Peringatan pukul 23.00
      if (s.menit >= 1380 && !s.flags.peringatan23) {
        s.flags.peringatan23 = true
        window.setTimeout(() => beriToast('Sudah pukul 23.00. Tidur sekarang, atau tidur paksa pukul 24.00.'), 70)
      }
      // Belum berangkat sampai 07.30 hari sekolah: berangkat otomatis
      if (s.mulai && hariDalamMinggu(s.hari) < 5 && (s.peta === 'rumah' || s.peta === 'rumah2') && s.menit >= 450 && s.menit < 720 && !s.flags.sudahSekolah && s.hari <= 33) {
        if (s.rp >= 4000) { s.rp -= 4000; catat(s, 'Angkot berangkat otomatis', -4000); s.menit += 15 }
        else { s.menit += 10; s.energi = clamp(s.energi - 2) }
        s.peta = 'halaman'; s.x = 15; s.y = 16
        tibaSekolah(s)
        window.setTimeout(() => { setPosSync({ x: 15, y: 16, dir: 'up' }); setPanel(null); beriToast('Ibu menegur: sudah lewat 07.30, kamu diberangkatkan otomatis ke sekolah.'); sfx('bel') }, 60)
      }
      // Gerbang tutup: pulang otomatis pukul 17.00 (Sabtu 15.00)
      if (s.mulai && s.peta !== 'rumah' && s.peta !== 'rumah2' && ((hariDalamMinggu(s.hari) < 5 && s.menit >= 1020) || (hariDalamMinggu(s.hari) === 5 && s.menit >= 900))) {
        const sabtu = hariDalamMinggu(s.hari) === 5
        s.peta = 'rumah'
        if (!sabtu) s.menit = Math.max(s.menit, 1050)
        s.x = 4; s.y = 13
        window.setTimeout(() => { setPosSync({ x: 4, y: 13, dir: 'up' }); setPanel(null); beriToast('Gerbang sekolah tutup, kamu pulang ke rumah.'); sfx('pintu') }, 60)
      }
      s.pk = clamp(s.pk); s.kp = clamp(s.kp); s.kl = clamp(s.kl); s.kr = clamp(s.kr)
      s.rp = Math.max(0, Math.round(s.rp)); s.ph = Math.max(0, Math.round(s.ph))
      s.diubahPada = Date.now()
      gRef.current = s
      setG(s)
      kirimSimpanan(s)
    }
    if (pesan) { beriToast(pesan); sfx('ok') }
  }, [beriToast, kirimSimpanan])

  const majuWaktu = (s: SekolahHijauSave, menit: number) => {
    s.menit += menit
    if (s.menit >= 1440) s.menit = 1439
  }

  const tidur = useCallback((paksa = false) => {
    ubah((s) => {
      const jamTidur = s.menit
      // Rapor Minggu 20.00 + tagihan + hibah mingguan
      if (hariDalamMinggu(s.hari) === 6 && !s.flags[`rapor_${s.hari}`]) {
        s.flags[`rapor_${s.hari}`] = true
        const { k, total, ind } = skorKomponen(s)
        s.rapor = [...s.rapor.slice(-11), { hari: s.hari, total, k }]
        const hemat = Math.round(((ind.energi + ind.air) / 2) * 3000)
        s.dana += hemat
        if (s.ms.includes('kb_dana_hijau')) s.dana += 100000
        catat(s, 'Penghematan dan hibah mingguan ke Dana Hijau', hemat)
        window.setTimeout(() => setPanel('rapor'), 300)
      }
      // Tanaman malam
      for (const p of s.plots) {
        if (!p.crop) continue
        const disiram = p.siramHari === s.hari || (s.cuaca === 'hujan' && p.tipe === 'tanah')
        if (disiram) { p.tumbuh += 1; p.kering = 0 } else {
          p.kering += 1
          if (p.kering >= 3) {
            window.setTimeout(() => beriToast(`Tanaman ${TANAMAN[p.crop as string]?.nama ?? ''} layu karena tidak disiram 3 hari.`), 100)
            p.crop = null; p.tumbuh = 0; p.kering = 0
          }
        }
      }
      // Litter malam: separuh dibersihkan Pak Sarpras
      s.litter = s.litter.filter((_, i) => i % 2 === 0)
      // Pembangunan selesai
      for (const [id, f] of Object.entries(s.fac)) {
        if (f.status === 'bangun' && s.hari + 1 >= f.selesaiHari) {
          f.status = 'selesai'
          window.setTimeout(() => beriToast(`Sarana selesai dibangun: ${MILESTONE.find((m) => m.id === id)?.judul ?? id}`), 120)
        }
      }
      // Hari baru
      s.hari += 1
      s.menit = paksa ? 390 : 330
      s.energi = paksa ? 50 : jamTidur <= 1320 ? 100 : Math.max(40, 100 - 15 * Math.floor((jamTidur - 1320) / 60))
      s.mood = clamp(s.mood + (paksa ? -10 : jamTidur <= 1320 ? 5 : -3))
      s.rp += hariDalamMinggu(s.hari) >= 5 ? 20000 : 15000
      catat(s, 'Uang saku pagi', hariDalamMinggu(s.hari) >= 5 ? 20000 : 15000)
      const rCuaca = rngHari(s.hari, 3)
      s.cuaca = s.hari === 25 ? 'hujan' : s.hari === 17 ? 'cerah' : rCuaca < 0.2 ? 'hujan' : rCuaca < 0.45 ? 'berawan' : 'cerah'
      s.talked = []; s.gifted = []
      s.flags.tumbler_terisi = false
      s.flags.sarapan = false; s.flags.bekalDibawa = false; s.flags.makanMalam = false
      s.flags.belajarHariIni = false; s.flags.bantuIbu = false; s.flags.rapatHariIni = false
      s.flags.sidakHariIni = false; s.flags.patroliHariIni = false; s.flags.bacaHariIni = false
      s.flags.sudahSekolah = false; s.flags.peringatan23 = false; s.flags.jalanSabtu = false
      delete s.inv.bekal
      if (hariDalamMinggu(s.hari) === 0) {
        for (const id of Object.keys(ITEM)) {
          if (ITEM[id].jualBank) s.hargaMult[id] = multHargaBank(s.hari, id)
        }
        if (hati(s, 'sari') >= 3) tambahItem(s, 'bibit_kangkung', 2)
        if (hati(s, 'ayu') >= 3) s.ph += 2
      }
      s.peta = 'rumah2'; s.x = 4; s.y = 4
      spawnLitter(s)
      if (s.litter.length > 36) s.litter = s.litter.slice(-36)
      window.setTimeout(() => {
        setPosSync({ x: 4, y: 4, dir: 'down' })
        sfx('bel')
        if (PERISTIWA[s.hari] && !s.modeBebas) setPanel('event')
        else if (hariDalamMinggu(s.hari) < 5 && s.hari <= 33 && rngHari(s.hari, 77) < 0.4) {
          const idx = Math.floor(rngHari(s.hari, 91) * KEJADIAN_ACAK.length)
          const kj = KEJADIAN_ACAK.find((k, i) => i >= idx && !s.counters[`kejadian_${k.id}`]) ?? KEJADIAN_ACAK[idx]
          setKejadianAktif(kj.id)
          setPanel('kejadian')
        } else beriToast(`Hari ${s.hari} (${NAMA_HARI[hariDalamMinggu(s.hari)]}). Fakta hijau: ${FAKTA_HIJAU[(s.hari - 1) % FAKTA_HIJAU.length]}`)
      }, 150)
    })
    setPanel(null)
  }, [ubah, beriToast])

  // Tidur paksa pukul 24.00
  useEffect(() => {
    if (layar === 'main' && g.mulai && g.menit >= 1439 && !tidurPaksaRef.current) {
      tidurPaksaRef.current = true
      beriToast('Pukul 24.00, kamu tertidur paksa.')
      const t = window.setTimeout(() => { tidur(true); tidurPaksaRef.current = false }, 600)
      return () => window.clearTimeout(t)
    }
  }, [g.menit, g.mulai, layar, tidur, beriToast])

  // NPC yang hadir di peta ini
  const npcDiPeta = useMemo(() => NPC
    .map((n) => ({ npc: n, posisi: posisiNpc(n.id, g.hari, g.menit, g.modeBebas) }))
    .filter((e) => e.posisi && e.posisi.peta === g.peta),
  [g.peta, g.hari, g.menit, g.modeBebas])

  // Gerak + target interaksi + gambar canvas
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const s = gRef.current
      if (layarRef.current === 'main' && !panelRef.current) {
        let vx = joyRef.current.x, vy = joyRef.current.y
        const k = keysRef.current
        if (k.has('a') || k.has('arrowleft')) vx -= 1
        if (k.has('d') || k.has('arrowright')) vx += 1
        if (k.has('w') || k.has('arrowup')) vy -= 1
        if (k.has('s') || k.has('arrowdown')) vy += 1
        const len = Math.hypot(vx, vy)
        const lari = k.has('shift') || len > 0.92
        const maks = lari ? 6.6 : 4.7
        const tvx = len > 0.15 ? (vx / Math.max(1, len)) * maks : 0
        const tvy = len > 0.15 ? (vy / Math.max(1, len)) * maks : 0
        const licin = Math.min(1, dt * 11)
        velRef.current.x += (tvx - velRef.current.x) * licin
        velRef.current.y += (tvy - velRef.current.y) * licin
        if (Math.hypot(velRef.current.x, velRef.current.y) > 0.25) {
          const p = posRef.current
          const nx = p.x + velRef.current.x * dt
          const ny = p.y + velRef.current.y * dt
          const tabrak = (x: number, y: number) => {
            const m = PETA[s.peta]
            if (x < 1.2 || y < 1.4 || x > m.w - 1.2 || y > m.h - 1.1) return true
            for (const o of objekPeta(s.peta, s.fac.sr_tong_terpilah.status === 'selesai')) {
              if (x > o.x - 0.45 && x < o.x + (o.w ?? 1) - 0.55 && y > o.y - 0.2 && y < o.y + (o.h ?? 1) - 0.55) return true
            }
            for (const d of DINDING[s.peta] ?? []) {
              if (x > d.x - 0.32 && x < d.x + d.w + 0.32 && y > d.y - 0.32 && y < d.y + d.h + 0.32) return true
            }
            for (const n of NPC) {
              const pn = posisiNpc(n.id, s.hari, s.menit, s.modeBebas)
              if (!pn || pn.peta !== s.peta) continue
              const pv = posisiVisualNpc(n.id, pn, now, pengaturanRef.current.kurangiGerakan, s.fac.sr_tong_terpilah.status === 'selesai')
              if (Math.hypot(pv.x + 0.5 - x, pv.y + 0.5 - y) < 0.62) return true
            }
            return false
          }
          const dir = len > 0.15 ? (Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : vy > 0 ? 'down' : 'up') : posRef.current.dir
          const posBaru = {
            x: tabrak(nx, p.y) ? p.x : nx,
            y: tabrak(p.x, ny) ? p.y : ny,
            dir: dir as typeof p.dir,
          }
          posRef.current = posBaru
          if (posBaru.dir !== p.dir) setPosSync(posBaru)
          setDuduk(false)
        }
      }
      // Target terdekat
      const p = posRef.current
      let best: typeof targetRef.current = null
      let bestD = 1.9
      const cek = (jenis: NonNullable<typeof best>['jenis'], id: string, label: string, x: number, y: number) => {
        const d = Math.hypot(x - p.x, y - p.y)
        if (d < bestD) { bestD = d; best = { jenis, id, label, x, y } }
      }
      for (const n of NPC) {
        const pn = posisiNpc(n.id, s.hari, s.menit, s.modeBebas)
        if (!pn || pn.peta !== s.peta) continue
        const pv = posisiVisualNpc(n.id, pn, now, pengaturanRef.current.kurangiGerakan, s.fac.sr_tong_terpilah.status === 'selesai')
        cek('npc', n.id, `Bicara dengan ${n.nama}`, pv.x, pv.y)
      }
      for (const o of objekPeta(s.peta, s.fac.sr_tong_terpilah.status === 'selesai')) cek('objek', o.id, o.label, o.x + ((o.w ?? 1) - 1) / 2, o.y + ((o.h ?? 1) - 1) / 2)
      for (const l of s.litter) if (l.peta === s.peta) cek('litter', l.id, `Pungut ${namaItem(l.item)}`, l.x, l.y)
      if (s.peta === 'kebun') for (const pl of s.plots) {
        if (pl.tipe === 'hidro' && !(s.counters.hidroPasang ?? 0)) continue
        if (pl.tipe === 'kaca' && !s.flags.rumah_kaca_buka) continue
        const pp = posisiPetak(pl.id)
        cek('petak', pl.id, pl.crop ? `Petak ${TANAMAN[pl.crop]?.nama ?? pl.crop}` : 'Petak tanam kosong', pp.x, pp.y)
      }
      for (const [id, kcg] of Object.entries(KUCING)) if (kcg.peta === s.peta) cek('kucing', id, `Kucing ${kcg.nama}`, kcg.x, kcg.y)
      targetRef.current = best
      const labelPrompt = best ? (best as { label: string }).label : ''
      if (labelPrompt !== promptRef.current) { promptRef.current = labelPrompt; setPrompt(labelPrompt) }
      gambar(canvasRef.current, s, posRef.current, now, pengaturanRef.current.kurangiGerakan, best ? { x: (best as {x:number}).x, y: (best as {y:number}).y } : null)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  // Keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable]')) return
      const key = e.key.toLowerCase()
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault()
      keysRef.current.add(key)
      if (key === 'e' || key === 'enter' || key === ' ') {
        if (layarRef.current === 'main' && !panelRef.current) interaksi()
      }
      if (panelWajibRef.current) return
      if (key === 'escape' || key === 'q') setPanel(null)
      if (key === 'i') setPanel('tas')
      if (key === 'j') setPanel('jurnal')
      if (key === 'p') setPanel('ponsel')
      if (key === 'k') setPanel('skor')
    }
    const up = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase())
    const blur = () => keysRef.current.clear()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g, npcDiPeta])

  const pindahPeta = (peta: PetaId, x: number, y: number) => {
    const s = gRef.current
    if (peta === 'bank' && s.hari < 16) { beriToast('Bank Sampah belum dibuka. Papan di pintu: Segera Dibuka, peresmian hari 16.'); return }
    if (hariDalamMinggu(s.hari) === 6 && peta !== 'rumah' && peta !== 'rumah2') { beriToast('Sekolah libur hari Minggu.'); return }
    sfx('pintu')
    ubah((st) => { st.peta = peta; st.x = x; st.y = y })
    setPosSync({ x, y, dir: 'down' })
    beriToast(PETA[peta].nama)
  }

  const tibaSekolah = (s: SekolahHijauSave) => {
    const pertamaHariIni = !s.flags.sudahSekolah
    s.flags.sudahSekolah = true
    if (hariDalamMinggu(s.hari) < 5 && pertamaHariIni) {
      if (s.menit > 450) {
        s.mood = clamp(s.mood - 8)
        window.setTimeout(() => beriToast('Terlambat berat: KBM pertama terlewat, Pak Sarpras menegurmu.'), 120)
      } else if (s.menit > 420) {
        s.mood = clamp(s.mood - 5)
        window.setTimeout(() => beriToast('Terlambat ringan. Besok berangkat lebih pagi ya.'), 120)
      }
      if (s.flags.tumbler_terisi) {
        s.streak += 1
        s.streakRekor = Math.max(s.streakRekor, s.streak)
        if (s.streak === 5) s.ph += 10
        if (s.streak === 10) tambahItem(s, 'voucher_kantin', 1)
        if (s.streak === 15) s.ph += 25
        if (s.streak === 20) tambahItem(s, 'voucher_kantin', 2)
        s.counters.tumblerHari = (s.counters.tumblerHari ?? 0) + 1
        catatTantangan(s, 'tumbler')
      } else s.streak = 0
      if (hariDalamMinggu(s.hari) === 4 && s.menit <= 420 && s.counters.jumatHariTerakhir !== s.hari) {
        s.jumatHadir += 1
        s.counters.jumatHariTerakhir = s.hari
        s.counters.hariJumatTerakhir = s.hari
        s.ph += 5
        window.setTimeout(() => beriToast('Tercatat hadir Jumat Bersih (+5 PH).'), 100)
      }
    }
    if (s.hari >= 1 && !s.flags.tim && s.menit >= 600) {
      s.flags.tim = true
      window.setTimeout(() => beriToast('Bu Ratna mengajakmu masuk Tim Adiwiyata di sekretariat. Kamu resmi anggota tim.'), 150)
    }
  }

  const tajamHint = (item: string) => item === 'botol_kaca' || item === 'kaleng_minuman'
    ? ' hati-hati, tepinya tajam' + ((gRef.current.inv.sarung_tangan) ? ', sarung tanganmu melindungi' : ', sarung tangan koperasi lebih aman')
    : item === 'sachet' || item === 'sedotan' || item === 'tisu' ? ', ini residu masuk tong abu'
    : item === 'baterai_bekas' ? ', ini B3 masuk kotak merah' : ''
  function interaksi() {
    const t = targetRef.current
    const s = gRef.current
    if (!t) { beriToast('Tidak ada yang bisa diinteraksi di dekat sini. Dekati tokoh atau objek.'); return }
    if (t.jenis === 'npc') { setNpcAktif(t.id); setPanel('dialog'); sfx('blip', NADA_NPC[t.id] ?? 660); return }
    if (t.jenis === 'litter') {
      const l = s.litter.find((x) => x.id === t.id)
      if (!l) return
      if (!bisaTambah(s, l.item)) { beriToast('Tas penuh (24 jenis). Pilah atau setor dulu.'); sfx('error'); return }
      ubah((st) => {
        st.litter = st.litter.filter((x) => x.id !== t.id)
        tambahItem(st, l.item, 1)
        majuWaktu(st, 1)
        const tajam = l.item === 'botol_kaca' || l.item === 'kaleng_minuman'
        st.energi -= tajam && !(st.inv.sarung_tangan) ? 3 : hati(st, 'raka') >= 3 ? 0 : 1
        st.counters.pungutTotal = (st.counters.pungutTotal ?? 0) + 1
        if (l.item === 'botol_plastik' || l.item === 'gelas_plastik') st.counters.pungutPlastik = (st.counters.pungutPlastik ?? 0) + 1
      }, `Memungut ${namaItem(l.item)}${tajamHint(l.item)}. Pilah di tong lima bak atau setor ke bank sampah.`)
      return
    }
    if (t.jenis === 'petak') { setPetakAktif(t.id); setPanel('petak'); return }
    if (t.jenis === 'kucing') {
      const kcg = KUCING[t.id]
      const pertamaKucing = g.counters[`kucingHari_${t.id}`] !== g.hari
      const aksiKucing = [
        `Kamu mengelus ${kcg.nama} pelan. Ia mendengkur, ekornya melingkar di kakimu.`,
        `${kcg.nama} mengejar daun kering yang kamu gerakkan. Ia melompat, lalu pura-pura cuek.`,
        `Kamu menuang air bersih di mangkuk ${kcg.nama}. Ia minum, lalu menggesekkan kepala ke tanganmu.`,
        `${kcg.nama} tidur di pangkuanmu sebentar. Napasnya pelan, dunia terasa tenang.`,
        `${kcg.nama} mengeong sekali, seolah bercerita soal halaman sekolah hari ini.`,
      ]
      const nKucing = detailRef.current[`kucing_${t.id}`] ?? 0
      detailRef.current[`kucing_${t.id}`] = nKucing + 1
      ubah((st) => {
        if (st.counters[`kucingHari_${t.id}`] !== st.hari) {
          st.counters[`kucingHari_${t.id}`] = st.hari
          st.mood = clamp(st.mood + 3)
          st.counters[`kucing_${t.id}`] = (st.counters[`kucing_${t.id}`] ?? 0) + 1
        }
        majuWaktu(st, 3)
      }, aksiKucing[nKucing % aksiKucing.length] + (pertamaKucing ? ' Mood +3.' : ''))
      sfx('blip', 980)
      return
    }
    const obj = objekPeta(s.peta, s.fac.sr_tong_terpilah.status === 'selesai').find((o) => o.id === t.id)
    if (!obj) return
    setObjAktif(obj)
    aksiObjek(obj)
  }

  const auditTitik = (id: string, nama: string) => {
    ubah((s) => {
      if (!s.flags[`audit_${id}`]) {
        s.flags[`audit_${id}`] = true
        s.counters.auditTotal = (s.counters.auditTotal ?? 0) + 1
        if ((s.counters.auditTotal ?? 0) >= 8 && !s.flags.audit_selesai) {
          s.flags.audit_selesai = true
          if (!s.keyItems.includes('catatan_audit')) s.keyItems.push('catatan_audit')
          window.setTimeout(() => beriToast('Audit Awal selesai 8 titik. Kamu mendapat Catatan Audit.'), 100)
        }
      }
      majuWaktu(s, 5)
    }, `Audit: ${nama} dicatat (${Math.min(8, (gRef.current.counters.auditTotal ?? 0) + (gRef.current.flags[`audit_${id}`] ? 0 : 1))}/8).`)
  }

  function aksiObjek(obj: Objek) {
    const s = gRef.current
    if (obj.warp) { pindahPeta(obj.warp.peta, obj.warp.x, obj.warp.y); return }
    switch (obj.id) {
      case 'pintu_depan': setPanel('perjalanan'); return
      case 'gerbang':
        ubah((st) => { st.peta = 'rumah'; st.x = 4; st.y = 13; st.menit = Math.max(st.menit, 1050) })
        setPosSync({ x: 4, y: 13, dir: 'up' })
        beriToast('Pulang ke rumah. Malam ini bisa belajar, bantu Ibu, makan malam, lalu tidur.')
        return
      case 'kasur':
        if (s.menit < 1140) { beriToast('Tidur boleh mulai pukul 19.00. Gunakan Tunggu di menu bila ingin melewati waktu.'); return }
        tidur(s.menit >= 1439)
        return
      case 'meja_makan': setPanel('menu'); beriToast('Pilih aksi rumah di menu: sarapan, bekal, atau makan malam.'); return
      case 'wastafel_rumah': case 'wastafel_kantin': case 'wastafel_kamar_mandi': case 'wastafel_atas': {
        const nW = detailRef.current[obj.id] ?? 0
        detailRef.current[obj.id] = nW + 1
        if (nW % 3 === 1) {
          ubah((st) => { st.mood = clamp(st.mood + 1); majuWaktu(st, 2) }, 'Cuci tangan pakai sabun sampai bersih. Segar. Mood +1.')
        } else if (nW % 3 === 2) {
          lihatDetail(obj.id + '_lihat', ['Cermin wastafel berembun. Ada stiker hemat air: tutup kran saat menyabun.', 'Air mengalir jernih. Tidak ada bocor di wastafel ini.'])
        } else {
          ubah((st) => { st.flags.tumbler_terisi = true; majuWaktu(st, 2) }, 'Tumbler terisi penuh dari kran isi ulang.')
        }
        return
      }
      case 'tong_rumah':
        if (s.flags.bantuIbu) { beriToast('Sudah bantu Ibu memilah hari ini.'); return }
        ubah((st) => {
          st.flags.bantuIbu = true; st.kp = clamp(st.kp + 1); beriPh(st, 2)
          st.rel.ibu = clamp((st.rel.ibu ?? 0) + 2); majuWaktu(st, 15); st.energi -= 2
        }, 'Membantu Ibu memilah sampah rumah. Kepedulian +1, relasi Ibu +2.')
        return
      case 'lemari': setPanel('aksesori'); return
      case 'meja_belajar': case 'meja_belajar_bersama':
        if (s.flags.belajarHariIni) { beriToast('Sudah belajar mandiri hari ini.'); return }
        ubah((st) => { st.flags.belajarHariIni = true; st.pk = clamp(st.pk + 3); st.energi -= 10; majuWaktu(st, 60) }, 'Belajar mandiri 60 menit. Pengetahuan +3.')
        return
      case 'rak_buku_rumah': lihatDetail(obj.id, [
        'Buku tentang kebun dan daur ulang. Fakta hari ini: ' + FAKTA_HIJAU[(s.hari - 1) % FAKTA_HIJAU.length],
        'Ada buku resep bekal sehat dan atlas tanaman toga di rak ini.',
        'Pembatas buku daun kering terselip di bab komposter.',
      ]); return
      case 'sofa': case 'sofa_tamu': case 'sofa_atas': case 'kursi_balkon': case 'bantal_baca': case 'bangku_halaman': case 'bangku_koridor': case 'bangku_kebun': case 'meja_kantin1': case 'meja_kantin2': {
        setDuduk(true)
        const dapatMood = g.counters.dudukHari === g.hari ? (g.counters.dudukJumlah ?? 0) < 3 : true
        ubah((st) => {
          if (st.counters.dudukHari !== st.hari) { st.counters.dudukHari = st.hari; st.counters.dudukJumlah = 0 }
          st.counters.dudukJumlah = (st.counters.dudukJumlah ?? 0) + 1
          if ((st.counters.dudukJumlah ?? 0) <= 3) st.mood = clamp(st.mood + 2)
          majuWaktu(st, 5)
         }, (dapatMood ? 'Mood +2. ' : '') + ({
          sofa: 'Duduk di sofa ruang keluarga. Bantalnya empuk, terdengar suara dapur Ibu.',
          sofa_tamu: 'Duduk di sofa ruang tamu. Di meja ada majalah dan vas bunga segar.',
          sofa_atas: 'Duduk di sofa ruang santai lantai 2. Angin dari balkon masuk pelan.',
          kursi_balkon: 'Duduk di balkon. Tanaman Ibu bergoyang, langit sore terlihat jelas.',
          bantal_baca: 'Duduk di bantal baca ruang belajar. Buku cerita Naya terbuka di sampingmu.',
          bangku_halaman: 'Duduk di bangku halaman. Angin lewat, daun pohon bergoyang di atasmu.',
          bangku_koridor: 'Duduk di bangku koridor. Teman-teman lewat sambil menyapa.',
          bangku_kebun: 'Duduk di bangku kebun. Bau tanah basah dan daun mint tercium.',
          meja_kantin1: 'Duduk di meja kantin. Aroma gorengan Bu Tini menggoda.',
          meja_kantin2: 'Duduk di meja kantin dekat jendela. Antrean mulai ramai.',
        } as Record<string, string>)[obj.id] + ' Bergerak untuk berdiri.')
        return
      }
      // --- Rumah dua lantai: interaksi ruang khusus ---
      case 'tv_keluarga': {
        if (g.counters.tvHari === g.hari) { beriToast('TV sudah ditonton hari ini. Ibu bilang mata juga perlu istirahat.'); return }
        ubah((st) => { st.counters.tvHari = st.hari; st.mood = clamp(st.mood + 3); majuWaktu(st, 20) }, 'Nonton berita lingkungan bareng keluarga. Mood +3. Ibu: matikan TV kalau tidak ditonton ya.')
        return
      }
      case 'foto_keluarga': lihatDetail(obj.id, [
        'Foto keluarga di ruang tamu: kamu, Ibu, dan Naya di kebun sekolah tahun lalu.',
        'Di foto lama, Naya masih kecil memegang bibit kangkung. Ibu tersenyum lebar.',
        'Bingkai foto dibersihkan Ibu tiap Minggu. Debunya tidak sempat menumpuk.',
      ]); return
      case 'rak_sepatu': lihatDetail(obj.id, [
        'Sepatu sekolahmu sudah disemir. Payung tergantung siap kalau hujan.',
        'Sepatu Naya berjejer rapi, yang paling kecil di depan.',
        'Di rak ada tas belanja kain Ibu, pengganti kantong plastik.',
      ]); return
      case 'pot_tamu': case 'tanaman_balkon': {
        const kunci = obj.id === 'pot_tamu' ? 'siramTamuHari' : 'siramBalkonHari'
        if (g.counters[kunci] === g.hari) { beriToast('Tanaman ini sudah disiram hari ini. Tanahnya masih lembap.'); return }
        ubah((st) => { st.counters[kunci] = st.hari; st.mood = clamp(st.mood + 2); st.rel.ibu = clamp((st.rel.ibu ?? 0) + 1); majuWaktu(st, 5) }, 'Menyiram tanaman secukupnya, tidak berlebihan. Mood +2, relasi Ibu +1.')
        return
      }
      case 'rak_mainan_bawah': case 'rak_mainan': case 'boneka_naya': lihatDetail(obj.id, [
        'Mainan Naya tersusun menurut warna. Boneka kelincinya duduk paling depan.',
        'Ada gambar Naya: rumah dua lantai, pohon besar, dan Magi berdaun mint.',
        'Naya berpesan bonekanya jangan dipindah. Kamu mengembalikannya persis semula.',
      ]); return
      case 'kompor': {
        const ibuDiDapur = posisiNpc('ibu', s.hari, s.menit, s.modeBebas)?.peta === 'rumah'
        if (g.counters.bantuMasakHari === g.hari) { beriToast('Sudah bantu masak hari ini. Panci terakhir sedang dicuci Ibu.'); return }
        ubah((st) => { st.counters.bantuMasakHari = st.hari; st.rel.ibu = clamp((st.rel.ibu ?? 0) + 2); st.kp = clamp(st.kp + 1); st.energi = clamp(st.energi + 5); majuWaktu(st, 20) },
          ibuDiDapur ? 'Membantu Ibu memasak: mencuci sayur, mengaduk, dan memilah sisa dapur ke tong organik. Relasi Ibu +2.' : 'Kamu memasak telur dan sayur sederhana sendiri, lalu membersihkan kompor. Kepedulian +1.')
        return
      }
      case 'kulkas': lihatDetail(obj.id, [
        'Kulkas berisi sayur, telur, dan bekal besok. Ibu menempel daftar belanja hemat di pintunya.',
        'Ada selada dari kebun sekolah. Ibu menyimpannya paling depan supaya tidak terlupa.',
        'Stiker di kulkas: tutup rapat, hemat listrik. Kamu menutupnya sampai bunyi klik.',
      ]); return
      case 'rak_bumbu': lihatDetail(obj.id, [
        'Rak bumbu Ibu: kunyit, jahe, bawang, dan cabai kering dalam toples kaca bekas selai.',
        'Toples bumbu diberi label tulisan tangan Ibu supaya tidak tertukar.',
      ]); return
      case 'meja_dapur': setPanel('menu'); beriToast('Siapkan sarapan atau bekal dari menu rumah.'); return
      case 'dispenser': {
        ubah((st) => { st.flags.tumbler_terisi = true; majuWaktu(st, 2) }, 'Mengisi tumbler dari dispenser. Galon isi ulang, bukan botol sekali pakai.')
        return
      }
      case 'lemari_piring': lihatDetail(obj.id, [
        'Piring dan gelas kaca tersusun rapi. Gelas plastik tidak ada di lemari ini.',
        'Kotak makan dan tumbler cadangan Ibu simpan di rak bawah.',
      ]); return
      case 'bak_mandi': case 'bak_mandi_atas': case 'shower': {
        if (g.counters.mandiHari === g.hari) { beriToast('Sudah mandi hari ini. Hemat air ya, cukup cuci muka dan tangan.'); return }
        ubah((st) => { st.counters.mandiHari = st.hari; st.mood = clamp(st.mood + 3); st.energi = clamp(st.energi + 5); majuWaktu(st, 15) }, 'Mandi segar dengan gayung, air secukupnya tidak dibuang-buang. Mood +3, energi +5.')
        return
      }
      case 'kloset': case 'kloset_atas': lihatDetail(obj.id, [
        'Selesai. Jangan lupa cuci tangan pakai sabun di wastafel.',
        'Ada stiker kecil Ibu: siram secukupnya, hemat air.',
      ]); return
      case 'mesin_cuci': case 'keranjang_cuci': case 'jemuran': case 'jemuran_balkon': {
        if (g.counters.bantuCuciHari === g.hari) { beriToast('Cucian hari ini sudah beres. Jemuran tinggal menunggu kering.'); return }
        ubah((st) => { st.counters.bantuCuciHari = st.hari; st.rel.ibu = clamp((st.rel.ibu ?? 0) + 2); st.kp = clamp(st.kp + 1); st.energi -= 3; majuWaktu(st, 20) }, 'Membantu Ibu mencuci dan menjemur. Air bilasan terakhir dipakai menyiram tanaman. Relasi Ibu +2.')
        return
      }
      case 'poster_kamar': lihatDetail(obj.id, [
        'Postermu: lima bak pilah dan gambar Magi. Di sudutnya foto tim Adiwiyata.',
        'Jadwal pelajaran dan target Episode 1 tertempel di samping poster.',
      ]); return
      case 'cermin_kamar': lihatDetail(obj.id, [
        'Cermin kamarmu. Seragam rapi, tas siap, tumbler jangan lupa.',
        'Ada stiker daun di sudut cermin, hadiah Naya.',
      ]); return
      case 'kotak_simpan': lihatDetail(obj.id, [
        'Kotak simpanmu: kartu pos, tutup botol koleksi, dan benih kering dari kebun.',
        'Di dasar kotak ada catatan targetmu: sekolah hijau, rumah juga hijau.',
      ]); return
      case 'papan_jadwal': lihatDetail(obj.id, [
        `Papan jadwal keluarga. Hari ${s.hari}: ${tujuan(s)}`,
        'Jadwal piket rumah: kamu siram tanaman, Naya rapikan mainan, Ibu masak.',
        'Ada catatan Ibu: rapat orang tua dan jadwal ambil rapor ditempel di sini.',
      ]); return
      case 'rak_buku_belajar': case 'rak_buku_santai': lihatDetail(obj.id, [
        'Rak buku ruang belajar: buku pelajaran, atlas, dan buku cerita Naya.',
        'Majalah lingkungan lama Ibu masih disimpan, halamannya ditandai daun kering.',
        'Buku resep bekal sehat terbuka di halaman gado-gado.',
      ]); return
      case 'kasur_ibu': case 'kasur_naya': {
        const siapa = obj.id === 'kasur_ibu' ? 'Ibu' : 'Naya'
        const kunci = obj.id === 'kasur_ibu' ? 'rapiKasurIbuHari' : 'rapiKasurNayaHari'
        if (g.counters[kunci] === g.hari) { beriToast(`Kasur ${siapa} sudah rapi hari ini.`); return }
        ubah((st) => { st.counters[kunci] = st.hari; st.mood = clamp(st.mood + 2); if (obj.id === 'kasur_ibu') st.rel.ibu = clamp((st.rel.ibu ?? 0) + 1); if (obj.id === 'kasur_naya') st.rel.naya = clamp((st.rel.naya ?? 0) + 1); majuWaktu(st, 5) }, `Merapikan selimut dan bantal ${siapa}. Kamar terasa lebih tenang. Mood +2.`)
        return
      }
      case 'lemari_ibu': case 'lemari_naya': {
        beriToast(obj.id === 'lemari_ibu' ? 'Itu lemari Ibu. Barang pribadi tidak dibuka tanpa izin.' : 'Itu lemari Naya. Minta izin dulu kalau mau pinjam sesuatu.')
        return
      }
      case 'meja_rias': lihatDetail(obj.id, [
        'Meja rias Ibu rapi: sisir, bedak, dan foto kecil keluarga.',
        'Ada vas bunga kering dari kebun sekolah pemberianmu.',
      ]); return
      case 'foto_ibu': lihatDetail(obj.id, [
        'Foto lama Ibu saat muda, berdiri di depan pohon besar. Senyumnya sama seperti sekarang.',
        'Di belakang foto tertulis: tanam pohon, panen teduh.',
      ]); return
      case 'kotak_jahit': lihatDetail(obj.id, [
        'Kotak jahit Ibu: benang warna-warni, kancing cadangan, dan perca kain.',
        'Ibu menjahit tas belanja dari kain bekas. Tidak ada yang terbuang percuma.',
      ]); return
      case 'meja_naya': lihatDetail(obj.id, [
        'Meja gambar Naya penuh krayon dan gambar rumah dua lantai.',
        'Gambar terbaru Naya: kamu, Ibu, dan Magi menyiram tanaman balkon.',
      ]); return
      case 'meja_santai': lihatDetail(obj.id, [
        'Meja ruang santai: teh hangat dan camilan singkong rebus.',
        'Di meja ada buku yang sedang dibaca Ibu, pembatasnya daun kering.',
      ]); return
      case 'audit_tong': auditTitik('tong', 'tong tanpa pilah'); return
      case 'audit_sampah': auditTitik('sampah', 'sampah berserakan di halaman'); return
      case 'audit_saluran': auditTitik('saluran', 'saluran tersumbat daun dan plastik'); return
      case 'audit_kran':
        auditTitik('kran', 'kran toilet bocor')
        ubah((st) => { st.flags.kranDiperbaiki = true }, 'Kamu menutup kran rapat dan melapor ke Pak Sarpras. Kran diperbaiki.')
        return
      case 'audit_lampu': auditTitik('lampu', 'lampu menyala siang hari'); return
      case 'audit_ac': auditTitik('ac', 'AC menyala dengan pintu terbuka'); return
      case 'audit_kantin': auditTitik('kantin', 'gelas plastik sekali pakai di kantin'); return
      case 'audit_kebun': auditTitik('kebun', 'kebun kering belum disiram'); return
      case 'tong_organik': case 'tong_anorganik': case 'tong_kertas': case 'tong_residu': case 'tong_b3': case 'tong_campur':
        setPanel('tong'); return
      case 'papan_pengumuman': setPanel('jurnal'); return
      case 'tiang_bendera': lihatDetail(obj.id, [
        `Apel di lapangan ${NAMA_SEKOLAH}. Hari ${s.hari} dari 33, Bab ${babDariHari(s.hari)} ${JUDUL_BAB[babDariHari(s.hari) - 1]}.`,
        'Bendera berkibar. Di bawahnya ada pot bunga yang disiram piket pagi ini.',
        s.cuaca === 'hujan' ? 'Hujan membasahi lapangan. Apel dipindah ke aula bila deras.' : 'Lapangan cerah. Garis kapur lapangan baru digambar ulang.',
      ]); return
      case 'rak_sepeda': lihatDetail(obj.id, [
        `Sepeda siap. Sudah ${(s.counters.naikSepeda ?? 0)} kali berangkat naik sepeda.`,
        'Ban dan rem sepeda dicek. Belnya berbunyi nyaring.',
        'Di rak ada sepeda teman-teman dengan stiker daun hijau.',
      ]); return
      case 'booth_bazar': {
        if (hariDalamMinggu(s.hari) !== 5 || s.hari < 20) {
          beriToast('Bazar Hijau dibuka hari Sabtu mulai hari 20 (Bazar 1) dan hari 27 (penutup). Siapkan kerajinan kertas, panen, atau kompos.')
          return
        }
        setPanel('bazar')
        return
      }
      case 'pot_spot':
        if (!(s.inv.pot_kreatif ?? 0)) { beriToast('Bawa Pot Kreatif dari kerajinan untuk dipasang di sini (maks 6).'); return }
        ubah((st) => { tambahItem(st, 'pot_kreatif', -1); st.counters.potTerpasang = Math.min(6, (st.counters.potTerpasang ?? 0) + 1); majuWaktu(st, 10) }, 'Pot kreatif terpasang. Indikator hijau naik.')
        return
      case 'papan_tulis': case 'meja_pemain': setPanel('pelajaran'); return
      case 'mading':
        if (!(s.inv.poster_kampanye ?? 0)) { beriToast('Buat Poster Kampanye di rak kerajinan sekretariat, lalu tempel di sini.'); return }
        ubah((st) => { tambahItem(st, 'poster_kampanye', -1); st.counters.posterDitempel = (st.counters.posterDitempel ?? 0) + 1; majuWaktu(st, 15) }, 'Poster kampanye ditempel di mading hijau.')
        return
      case 'rak_perpus':
        if (s.flags.bacaHariIni) { beriToast('Sudah membaca materi hari ini.'); return }
        ubah((st) => { st.flags.bacaHariIni = true; st.counters.materiPlh = (st.counters.materiPlh ?? 0) + 1; st.pk = clamp(st.pk + 1); majuWaktu(st, 20) }, `Membaca materi lingkungan (${Math.min(3, (s.counters.materiPlh ?? 0) + 1)}/3 untuk PLH). Pengetahuan +1.`)
        return
      case 'rak_denah':
        if (s.hari < 8) { beriToast('Rak arsip lama. Ada denah tua, tapi belum waktunya dibuka bersama Kevin (Bab 2).'); return }
        ubah((st) => {
          if (!st.keyItems.includes('denah_sekolah_lama')) st.keyItems.push('denah_sekolah_lama')
          st.flags.denahDitemukan = true; majuWaktu(st, 15)
        }, 'Bersama Kevin kamu menemukan Denah Sekolah lama bertanda silang di bak air tua kebun.')
        return
      case 'uks':
        if (g.counters.uksHari === g.hari) { beriToast('Sudah istirahat di UKS hari ini. Makan dan tidur malam lebih manjur.'); return }
        ubah((st) => { st.counters.uksHari = st.hari; st.energi = clamp(st.energi + 20); majuWaktu(st, 30) }, 'Istirahat di UKS. Energi +20.'); return
      case 'meja_kepsek': {
        const pn = posisiNpc('pak_kepsek', s.hari, s.menit, s.modeBebas)
        if (!pn || pn.peta !== s.peta) { beriToast('Pak Kepsek sedang tidak di ruangannya. Cek lagi pada jam sekolah.'); return }
        setNpcAktif('pak_kepsek'); setPanel('dialog'); return
      }
      case 'lab_ipa': {
        const pn = posisiNpc('bu_ratna', s.hari, s.menit, s.modeBebas)
        if (!pn || pn.peta !== s.peta) { beriToast('Bu Ratna sedang tidak di lab IPA. Temui beliau saat hadir di gedung kelas atau sekretariat.'); return }
        setNpcAktif('bu_ratna'); setPanel('dialog'); return
      }
      case 'konter_tini': setPanel('kantin'); return
      case 'konter_yuni': setPanel('koperasi'); return
      case 'loket_bank': case 'timbangan': case 'papan_harga': case 'buku_tabungan': case 'rak_pilah': setPanel('bank'); return
      case 'kotak_b3': {
        const n = (s.inv.baterai_bekas ?? 0) + (s.inv.lampu_neon_bekas ?? 0)
        if (!n) { beriToast('Kotak B3 kosong dari tasmu. Baterai dan lampu neon bekas masuk sini, +5 PH per item.'); return }
        ubah((st) => { tambahItem(st, 'baterai_bekas', -(st.inv.baterai_bekas ?? 0)); tambahItem(st, 'lampu_neon_bekas', -(st.inv.lampu_neon_bekas ?? 0)); beriPh(st, n * 5); majuWaktu(st, 5) }, `${n} sampah B3 disetor aman. +${n * 5} PH.`)
        return
      }
      case 'rumah_kaca': {
        if (s.flags.rumah_kaca_buka) { beriToast('Rumah kaca terbuka: 6 petak kaca dan bank benih Kak Laras. Tanam di petak kaca di bawahnya.'); return }
        const punyaA = s.keyItems.includes('kunci_rumah_kaca_a')
        const punyaB = s.keyItems.includes('kunci_rumah_kaca_b')
        if (punyaA && punyaB) {
          ubah((st) => {
            st.flags.rumah_kaca_buka = true
            tambahItem(st, 'bibit_unggul', 6)
            if (!st.keyItems.includes('buku_jurnal_hijau')) st.keyItems.push('buku_jurnal_hijau')
            majuWaktu(st, 30)
          }, 'Rumah kaca dibuka bersama tim. Isinya bank benih dan Buku Jurnal Hijau Kak Laras: Adiwiyata itu bukan lomba, tapi kebiasaan. Dapat 6 Bibit Unggul dan 6 petak kaca.')
        } else beriToast(`Rumah kaca terkunci. Plakat: Buka bila sekolah sudah siap. Kunci A ${punyaA ? 'sudah' : 'belum'} (bak air tua, perlu denah), kunci B ${punyaB ? 'sudah' : 'belum'} (bandul Pak Joko, tukar bandul baru dari koperasi).`)
        return
      }
      case 'bak_air':
        if (!s.flags.denahDitemukan) { beriToast('Bak air tua di kebun. Airnya jernih, ada yang berkilau di bawahnya tapi belum jelas.'); return }
        ubah((st) => { if (!st.keyItems.includes('kunci_rumah_kaca_a')) st.keyItems.push('kunci_rumah_kaca_a'); majuWaktu(st, 10) }, 'Di bawah bak air tua ada bagian kunci A rumah kaca, persis tanda silang denah.')
        return
      case 'komposter_0': case 'komposter_1': case 'komposter_2': {
        const idx = Number(obj.id.slice(-1))
        const k = s.komposter[idx]
        if (k.hasil > 0 && s.hari >= k.siapHari) {
          ubah((st) => { tambahItem(st, 'kompos', st.komposter[idx].hasil); st.komposter[idx] = { isi: 0, siapHari: 0, hasil: 0 }; majuWaktu(st, 5) }, 'Kompos matang diambil dari komposter.')
          return
        }
        if (k.hasil > 0) { beriToast(`Kompos sedang matang, siap hari ${k.siapHari}.`); return }
        const organik = ORGANIK.reduce((n, id) => n + (s.inv[id] ?? 0), 0)
        if (organik < 4) { beriToast(`Komposter butuh 4 sampah organik, tasmu punya ${organik}. Pungut kulit pisang, sisa sayur, daun kering, atau ampas teh.`); return }
        setObjAktif(obj); setPanel('kompos'); return
      }
      case 'pasang_hidro':
        if (s.counters.hidroPasang) { beriToast('Modul hidroponik terpasang. Tanam selada atau sawi di petak hidro baris atas.'); return }
        if (!(s.inv.modul_hidroponik ?? 0)) { beriToast('Buat Modul Hidroponik Botol di rak kerajinan: 4 botol plastik + kain flanel + media tanam.'); return }
        ubah((st) => { tambahItem(st, 'modul_hidroponik', -1); st.counters.hidroPasang = 1; majuWaktu(st, 20) }, 'Modul hidroponik terpasang, 6 petak hidro aktif.')
        return
      case 'spot_biopori': beriToast(s.fac.sr_biopori.status === 'selesai' ? 'Biopori aktif meresapkan air hujan.' : 'Spot biopori. Bangun dari Papan Rencana sekretariat mulai hari 22.'); return
      case 'taman_toga': lihatDetail(obj.id, [
        'Taman toga Sari: jahe, kunyit, dan daun mint tumbuh rapi.',
        'Daun mint dipetik sedikit, baunya segar sekali.',
        'Papan kecil Sari: siram pagi, jangan injak bedengan.',
      ]); return
      case 'papan_strategi': setPanel('skor'); return
      case 'papan_rencana': setPanel('rencana'); return
      case 'meja_rapat': {
        const dow = hariDalamMinggu(s.hari)
        if (![1, 3, 5].includes(dow)) { beriToast('Rapat Tim Selasa, Kamis, dan Sabtu. Hari lain meja rapat kosong.'); return }
        if (s.flags.rapatHariIni) { beriToast('Sudah rapat tim hari ini.'); return }
        ubah((st) => {
          st.flags.rapatHariIni = true; st.kl = clamp(st.kl + 2); st.energi -= 3
          majuWaktu(st, Math.max(30, 60 - (hati(st, 'nadia') >= 3 ? 20 : 0) - Math.floor(st.kl / 40) * 10))
        }, 'Rapat Tim Adiwiyata selesai. Kepemimpinan +2.')
        return
      }
      case 'brankas': setPanel('skor'); beriToast(`Dana Hijau saat ini ${fmtRp(s.dana)}. Donasi dan patungan ada di panel Skor.`); return
      case 'rak_kerajinan': setPanel('kerajinan'); return
      case 'komputer_kevin': lihatDetail(obj.id, [
        'Komputer Kevin menampilkan grafik hemat energi sekolah minggu ini.',
        'Di layar ada catatan Kevin soal lampu koridor yang sering lupa dimatikan.',
      ]); return
      default: lihatDetail(obj.id, [
        obj.label + '. Ketuk lagi untuk melihat detail lain.',
        obj.label + (s.cuaca === 'hujan' ? ' basah kena hujan, hati-hati licin.' : ' terlihat terawat hari ini.'),
      ])
    }
  }

  const skor = skorKomponen(g)
  const ind = skor.ind
  const dow = hariDalamMinggu(g.hari)

  if (layar === 'judul') {
    return (
      <div className="sh-shell sh-judul" data-testid="sh-judul">
        <div className="sh-judul-kartu sh-sampul">
          <SampulPixel g={g} kurangiGerakan={pengaturan.kurangiGerakan} />
          <p className="sh-sampul-kicker">Episode 1 · {NAMA_SEKOLAH} · 33 hari · 5 bab</p>
          <h1>Adiwiyata Simulator</h1>
          <h2>Sekolahku Hijau</h2>
          <p className="sh-sampul-cerita">Kamu siswa baru kelas X. Rawat kebun, pilah lima bak, bantu kantin dan bank sampah, lalu ungkap misteri Rumah Kaca Terkunci sebelum Hari Penilaian.</p>
          <div className="sh-sampul-bab" aria-label={`Progres bab ${babDariHari(g.hari)} dari 5`}>
            {JUDUL_BAB.map((judul, i) => (
              <span key={judul} className={i + 1 < babDariHari(g.hari) ? 'lewat' : i + 1 === babDariHari(g.hari) ? 'kini' : ''} title={`Bab ${i + 1} ${judul}`}>{i + 1}</span>
            ))}
            <small>Bab {babDariHari(g.hari)} · {JUDUL_BAB[babDariHari(g.hari) - 1]}</small>
          </div>
          {g.mulai ? (
            <>
              <div className="sh-sampul-lanjut">
                <span>Hari {g.hari} {NAMA_HARI[dow]}</span><span>Skor {skor.total}</span><span>{g.ms.length}/24 milestone</span>
              </div>
              <p className="sh-sampul-berikut"><strong>Berikutnya:</strong> {tujuan(g)}</p>
              <button type="button" className="sh-btn sh-utama sh-besar sh-sampul-main" onClick={() => void mulaiMain(() => setPosSync({ x: g.x, y: g.y, dir: g.dir }))}>
                Lanjutkan Hari {g.hari}
              </button>
            </>
          ) : (
            <button type="button" className="sh-btn sh-utama sh-besar sh-sampul-main" onClick={() => setLayar('buat')}>
              Mulai Hari 1
            </button>
          )}
          <div className="sh-sampul-grid">
            {g.mulai && <button type="button" className="sh-btn" onClick={() => setLayar('buat')}>Game Baru</button>}
            <button type="button" className="sh-btn" onClick={() => setPanel('bantuan')}>Cara Bermain</button>
            <button type="button" className="sh-btn" onClick={() => setPanel('tentang')}>Tentang</button>
            <Link className="sh-btn" href="/game/bareng">Main Bareng</Link>
            <Link className="sh-btn" href="/portal">Portal</Link>
          </div>
          <div className="sh-episode-grid" aria-label="Daftar episode">
            <div className="sh-episode aktif"><strong>Episode 1 · Sekolahku Hijau</strong><span>33 hari · 5 bab · {g.mulai ? `hari ${g.hari}` : 'belum mulai'}</span></div>
            <div className="sh-episode terkunci" aria-label="Episode 2 terkunci"><strong>[Kunci] Episode 2 · Benih Misterius</strong><span>{g.flags.episode1_selesai ? 'Episode 1 selesai. Episode 2 sedang disiapkan, progresmu tersimpan untuk lanjut.' : 'Terkunci. Selesaikan Episode 1 sampai Hari Penilaian untuk membuka kelanjutannya.'}</span></div>
          </div>
          {g.mulai && <p className="sh-kecil">Game Baru mengganti progres Episode 1 saja; data akunmu tetap aman.</p>}
          {statusSinkron && <p className="sh-kecil">Status simpanan akun: {statusSinkron}</p>}
          {panel === 'bantuan' && <PanelBantuan tutup={() => setPanel(null)} />}
          {panel === 'tentang' && <PanelTentang tutup={() => setPanel(null)} />}
        </div>
        <Toast toast={toast} />
        {muat && <LayarMuat langkah={muat.langkah} total={2} label={muat.label} g={g} />}
      </div>
    )
  }

  if (layar === 'buat') {
    return (
      <BuatKarakter
        awal={g}
        batal={() => setLayar('judul')}
        mulai={(baru) => {
          baru.diubahPada = Date.now()
          spawnLitter(baru)
          setPanel(null); setNpcAktif(null); setObjAktif(null); setPetakAktif(null)
          setCeritaLangkah(0); setPilihanCerita(null); setCeritaKey('')
          setEventLangkah(0); setPilihanEvent(null)
          setKejadianAktif(null); setPilihanKejadian(null)
          setResponsDialog(''); setBazarJenis([]); setModaJalan(null); setDuduk(false)
          gRef.current = baru
          setG(baru)
          kirimSimpanan(baru)
          setPosSync({ x: 4, y: 4, dir: 'down' })
          setPanel('event')
          void mulaiMain()
        }}
      />
    )
  }

  return (
    <div className={`sh-shell ${pengaturan.kidal ? 'sh-kidal' : ''} ${pengaturan.teksBesar ? 'sh-teks-besar' : ''}`} data-testid="sh-main" data-hari={g.hari} data-peta={g.peta} onClickCapture={(e) => { if ((e.target as HTMLElement).closest('button')) sfx('klik') }}>
      <header className="sh-hud">
        <div className="sh-hud-atas">
          <span className="sh-chip sh-chip-hari">Hari {g.hari} {NAMA_HARI[dow]} · Bab {babDariHari(g.hari)}</span>
          <span className="sh-chip">{fmtJam(g.menit)}<span className="sh-cuaca-teks"> {g.cuaca}</span></span>
          <span className="sh-chip sh-hud-ikon"><IkonItem id="koin" ukuran={18} label="Uang dan Poin Hijau" />{fmtRp(g.rp)} · {g.ph} PH</span>
        </div>
        <div className="sh-bar-baris">
          <label><IkonItem id="energi" ukuran={18} label="Energi" />{g.energi}<span className="sh-bar"><i style={{ width: `${g.energi}%`, background: 'linear-gradient(90deg,#2f8f46,#a4e06a)' }} /></span></label>
          <label><IkonItem id="mood" ukuran={18} label="Mood" />{g.mood}<span className="sh-bar"><i style={{ width: `${g.mood}%`, background: 'linear-gradient(90deg,#c94f7c,#f2a7c3)' }} /></span></label>
          <span className="sh-skor-kecil">Skor {skor.total}</span>
          <span className="sh-chip sh-chip-peta">{PETA[g.peta].nama}</span>
        </div>
      </header>

      <div className="sh-panggung">
        <canvas ref={canvasRef} className="sh-canvas" aria-label={`Peta ${PETA[g.peta].nama}`} />
        {!panel && (
          <button type="button" className={`sh-tujuan-chip${misiTerbuka ? ' sh-tujuan-terbuka' : ''}`} aria-expanded={misiTerbuka} aria-label={misiTerbuka ? 'Lipat misi' : 'Lihat misi lengkap'} onClick={() => setMisiTerbuka((v) => !v)}>
            <span className="sh-tujuan-label">{g.hari < 16 && tujuan(g).toLowerCase().includes('bank') ? '[Kunci] Misi' : g.energi < 30 ? '[!] Misi' : 'Misi'}</span>
            <span className="sh-tujuan-teks">{misiTerbuka ? tujuan(g) : (tujuan(g).length > 44 ? `${tujuan(g).slice(0, 44).trimEnd()}…` : tujuan(g))}</span>
            <span className="sh-tujuan-panah" aria-hidden="true">{misiTerbuka ? '▴' : '▾'}</span>
          </button>
        )}
        {prompt && !panel && <div className="sh-prompt" aria-live="polite"><span className="sh-prompt-tombol">A</span>{prompt}</div>}
        <Joystick joyRef={joyRef} />
        <div className="sh-tombol-aksi">
          <button type="button" className="sh-btn-b" aria-label="Batal atau tutup" disabled={panelWajib} onClick={() => { if (!panelWajib) setPanel(null) }}>B</button>
          <button type="button" className="sh-btn-a" aria-label="Interaksi" onClick={interaksi}>A</button>
        </div>
      </div>

      <nav className="sh-nav" aria-label="Menu cepat" aria-disabled={panelWajib} style={panelWajib ? { opacity: 0.45, pointerEvents: 'none' } : undefined}>
        <button type="button" onClick={() => setPanel('tas')}><IkonItem id="tas" ukuran={26} label="Tas" />Tas</button>
        <button type="button" onClick={() => setPanel('jurnal')}><IkonItem id="jurnal" ukuran={26} label="Jurnal" />Jurnal</button>
        <button type="button" onClick={() => setPanel('skor')}><IkonItem id="skor" ukuran={26} label="Skor" />Skor</button>
        <button type="button" onClick={() => setPanel('ponsel')}><IkonItem id="ponsel" ukuran={26} label="Ponsel" />Ponsel</button>
        <button type="button" onClick={() => setPanel('magi')}><IkonItem id="magi" ukuran={26} label="Magi" />Magi</button>
        <button type="button" onClick={() => setPanel('menu')}><IkonItem id="menu" ukuran={26} label="Menu" />Menu</button>
      </nav>

      {panel && (
        <div className="sh-overlay" role="dialog" aria-modal="true">
          <div className={`sh-panel${panel === 'ponsel' ? ' sh-panel-ponsel' : ''}`}>
            {!panelWajib && <button type="button" className="sh-tutup" aria-label="Tutup panel" onClick={() => setPanel(null)}>Tutup</button>}
            {renderPanel()}
          </div>
        </div>
      )}
      <div className="sh-putar-hint">Putar HP mendatar untuk 16:9 penuh</div>
      <Toast toast={toast} />
      {muat && <LayarMuat langkah={muat.langkah} total={2} label={muat.label} g={g} />}
    </div>
  )

  function renderPanel() {
    switch (panel) {
      case 'bantuan': return <PanelBantuan tutup={() => setPanel(null)} />
      case 'tentang': return <PanelTentang tutup={() => setPanel(null)} />
      case 'event': {
        const ev = PERISTIWA[g.hari]
        const adegan = ADEGAN_PERISTIWA[g.hari]
        const terlewat = Object.keys(PERISTIWA).map(Number)
          .filter((d) => d < g.hari && !g.counters[`eventPilihan_${d}`] && !g.counters[`eventTerlewat_${d}`])
          .sort((a, b) => a - b)
        const barisTampil = adegan ? adegan.baris.slice(0, eventLangkah + 1) : []
        const adeganSelesai = !adegan || eventLangkah >= adegan.baris.length - 1
        return (
          <div className="sh-panel-isi">
            <p className="sh-kecil">Hari {g.hari} · {NAMA_HARI[dow]} · Bab {babDariHari(g.hari)} {JUDUL_BAB[babDariHari(g.hari) - 1]}</p>
            <h3>{ev?.judul ?? 'Hari Baru'}</h3>
            <p>{ev?.teks ?? 'Hari baru di sekolah hijau.'}</p>
            {terlewat.length > 0 && (
              <details className="sh-jelas sh-terlewat">
                <summary>Ringkasan {terlewat.length} peristiwa terlewat (ketuk untuk buka)</summary>
                {terlewat.map((d) => <p key={d}><strong>Hari {d} · {PERISTIWA[d].judul}:</strong> {PERISTIWA[d].teks}</p>)}
              </details>
            )}
            {barisTampil.map((b, i) => {
              const pisah = b.indexOf(': ')
              return (
                <p key={i} className="sh-dialog-teks">
                  <strong>{pisah > 0 ? b.slice(0, pisah) : ''}</strong>{pisah > 0 ? `: ${b.slice(pisah + 2)}` : b}
                </p>
              )
            })}
            {!adeganSelesai && (
              <button type="button" className="sh-btn sh-utama" onClick={() => { setEventLangkah(eventLangkah + 1); sfx('blip', 740) }}>Lanjut</button>
            )}
            {adeganSelesai && adegan && pilihanEvent === null && (
              <div className="sh-menu-grid">
                {adegan.pilihan.map((p, i) => (
                  <button key={i} type="button" className="sh-btn" onClick={() => {
                    setPilihanEvent(i)
                    ubah((s) => {
                      if (s.counters[`eventPilihan_${s.hari}`]) return
                      s.counters[`eventPilihan_${s.hari}`] = i + 1
                      for (const d of terlewat) s.counters[`eventTerlewat_${d}`] = 1
                      s.mood = clamp(s.mood + p.mood); beriPh(s, p.ph)
                      const e = p.efek
                      if (e.rp) { s.rp = Math.max(0, s.rp + e.rp); catat(s, ev?.judul ?? 'Peristiwa', e.rp) }
                      if (e.energi) s.energi = clamp(s.energi + e.energi)
                      if (e.pk) s.pk = clamp(s.pk + e.pk)
                      if (e.kp) s.kp = clamp(s.kp + e.kp)
                      if (e.kl) s.kl = clamp(s.kl + e.kl)
                      if (e.kr) s.kr = clamp(s.kr + e.kr)
                      if (e.relNpc && e.rel) s.rel[e.relNpc] = clamp((s.rel[e.relNpc] ?? 0) + e.rel)
                      if (e.item && bisaTambah(s, e.item)) tambahItem(s, e.item, 1)
                      if (e.keyItem && !s.keyItems.includes(e.keyItem)) s.keyItems.push(e.keyItem)
                      if (e.flag) s.flags[e.flag] = true
                      if (e.counter) s.counters[e.counter] = (s.counters[e.counter] ?? 0) + (e.counterN ?? 1)
                    })
                  }}>{p.teks}</button>
                ))}
              </div>
            )}
            {pilihanEvent !== null && adegan && <p className="sh-jelas">{adegan.pilihan[pilihanEvent].balas}</p>}
            <div className="sh-alur">
              <div className="sh-sampul-bab" aria-label={`Bab ${babDariHari(g.hari)} dari 5`}>
                {JUDUL_BAB.map((judul, i) => (
                  <span key={judul} className={i + 1 < babDariHari(g.hari) ? 'lewat' : i + 1 === babDariHari(g.hari) ? 'kini' : ''}>{i + 1}</span>
                ))}
                <small>Hari {g.hari}/33 · Bab {babDariHari(g.hari)} {JUDUL_BAB[babDariHari(g.hari) - 1]}</small>
              </div>
              <p><strong>Berikutnya:</strong> {g.hari >= 33 ? 'Pengumuman hasil, lalu Mode Bebas: kebun, bazar, dan cerita sahabat terus berjalan.'
                : g.hari === 32 ? 'Besok pengumuman hasil di halaman. Semua kebiasaanmu dinilai.'
                : PERISTIWA[g.hari + 1] ? `Besok: ${PERISTIWA[g.hari + 1].judul}. ${tujuan(g)}`
                : tujuan(g)}</p>
              {!g.flags.rumah_kaca_buka && <p className="sh-kecil">Misteri Rumah Kaca: {g.keyItems.includes('kunci_rumah_kaca_a') ? 'kunci A ketemu' : 'kunci A belum ketemu'} · {g.keyItems.includes('kunci_rumah_kaca_b') ? 'kunci B ketemu' : 'kunci B belum ketemu'}.</p>}
            </div>
            <p className="sh-jelas">Fakta Hijau: {FAKTA_HIJAU[(g.hari - 1) % FAKTA_HIJAU.length]}</p>
            {(adeganSelesai && (pilihanEvent !== null || !adegan)) && (
              <button type="button" className="sh-btn sh-utama" onClick={() => setPanel(null)}>Mulai hari ini</button>
            )}
          </div>
        )
      }
      case 'magi':
        return (
          <div className="sh-panel-isi sh-tengah-teks">
            <MagiBesar />
            <h3>Magi</h3>
            <p>Magi krem berdaun mint menemanimu. Matanya ungu gelap, pipinya pink. Kata Magi: {tujuan(g)}.</p>
            <p className="sh-kecil">Indikator terlemahmu sekarang perlu perhatian. Cek panel Skor untuk rinciannya.</p>
            <button type="button" className="sh-btn sh-utama" onClick={() => setPanel('skor')}>Lihat Skor</button>
          </div>
        )
      case 'menu':
        return (
          <div className="sh-panel-isi">
            <h3>Menu Jeda</h3>
            {(g.hari < 16 || g.energi < 30 || !g.flags.tumbler_terisi) && (
              <div className="sh-peringatan" role="note">
                {g.hari < 16 && <p>[Kunci] Bank Sampah terkunci, buka hari 16. Sekarang hari {g.hari}.</p>}
                {g.energi < 30 && <p>[!] Energi rendah ({Math.round(g.energi)}). Makan atau istirahat dulu.</p>}
                {!g.flags.tumbler_terisi && <p>[!] Tumbler kosong. Isi di wastafel atau kantin.</p>}
              </div>
            )}
            <div className="sh-menu-grid">
              <button type="button" className="sh-btn" title="Inventaris (I)" onClick={() => setPanel('tas')}><IkonItem id="tas" ukuran={20} label="" />Tas</button>
              <button type="button" className="sh-btn" title="Jurnal Misi (J)" onClick={() => setPanel('jurnal')}><IkonItem id="jurnal" ukuran={20} label="" />Jurnal</button>
              <button type="button" className="sh-btn" title="Skor Adiwiyata (K)" onClick={() => setPanel('skor')}><IkonItem id="skor" ukuran={20} label="" />Skor</button>
              <button type="button" className="sh-btn" title="Ponsel (P)" onClick={() => setPanel('ponsel')}><IkonItem id="ponsel" ukuran={20} label="" />Ponsel</button>
              <button type="button" className="sh-btn" title="Aksesori dan Hijab" onClick={() => setPanel('aksesori')}><IkonItem id="flanel" ukuran={20} label="" />Aksesori</button>
              <button type="button" className="sh-btn" title="Mini-game Pilah" onClick={() => setPanel('pilah')}><IkonItem id="tong_organik" ukuran={20} label="" />Pilah</button>
              <button type="button" className="sh-btn" title="Mini-game Patroli" onClick={() => setPanel('patroli')}><IkonItem id="lampu" ukuran={20} label="" />Patroli</button>
              <button type="button" className="sh-btn" title="Mini-game Kuis" onClick={() => setPanel('kuis')}><IkonItem id="buku" ukuran={20} label="" />Kuis</button>
              <button type="button" className="sh-btn" title="Tunggu sampai segmen berikut" onClick={tunggu}><IkonItem id="energi" ukuran={20} label="" />Tunggu</button>
              <button type="button" className="sh-btn" title="Sarapan di rumah" onClick={aksiRumahSarapan}><IkonItem id="gorengan" ukuran={20} label="" />Sarapan</button>
              <button type="button" className="sh-btn" title="Bawa bekal" onClick={aksiBekal}><IkonItem id="kotak_makan" ukuran={20} label="" />Bekal</button>
              <button type="button" className="sh-btn" title="Makan malam" onClick={aksiMakanMalam}><IkonItem id="buah" ukuran={20} label="" />Makan</button>
              <button type="button" className="sh-btn" title="Simpan sekarang" onClick={async () => { await simpanSekarang?.(); beriToast('Simpanan dikirim ke akun.') }}><IkonItem id="jurnal" ukuran={20} label="" />Simpan</button>
              <button type="button" className="sh-btn" title="Pengaturan dan Suara" onClick={() => setPanel('pengaturan')}><IkonItem id="menu" ukuran={20} label="" />Atur</button>
              <button type="button" className="sh-btn" title="Cara Bermain" onClick={() => setPanel('bantuan')}><IkonItem id="magi" ukuran={20} label="" />Bantuan</button>
              <button type="button" className="sh-btn" title="Ke Judul" onClick={() => { setPanel(null); setLayar('judul') }}><IkonItem id="daun" ukuran={20} label="" />Judul</button>
              <Link className="sh-btn" title="Main bareng teman 2-8 pemain" href="/game/bareng"><IkonItem id="daun" ukuran={20} label="" />Bareng</Link>
            </div>
            <Link className="sh-btn sh-keluar-portal" href="/portal">Keluar ke Portal</Link>
          </div>
        )
      case 'bazar': return panelBazar()
      case 'kejadian': return panelKejadian()
      case 'pengaturan': return panelPengaturan()
      case 'tas': return panelTas()
      case 'jurnal': return panelJurnal()
      case 'skor': return panelSkor()
      case 'ponsel': return panelPonsel()
      case 'kantin': return panelKantin()
      case 'koperasi': return panelKoperasi()
      case 'bank': return panelBank()
      case 'dialog': return panelDialog()
      case 'hadiah': return panelHadiah()
      case 'petak': return panelPetak()
      case 'tong': return panelTong()
      case 'rencana': return panelRencana()
      case 'kerajinan': return panelKerajinan()
      case 'aksesori': return panelAksesori()
      case 'perjalanan': return panelPerjalanan()
      case 'rapor': return panelRapor()
      case 'ending': return panelEnding()
      case 'pelajaran': return panelPelajaran()
      case 'penilaian': return panelPenilaian()
      case 'kuis':
        if (g.counters.kuisHari === g.hari) return panelSudahHariIni('Kuis Hijau')
        return <KuisPanel judul="Kuis Hijau" kat={null} jumlah={5} detik={pengaturan.timerMati ? 0 : 15 + Math.floor(g.pk / 20)} onSelesai={(benar, total) => {
          ubah((s) => {
            s.counters.kuisHari = s.hari
            s.quizBenar += benar; s.quizJawab += total
            s.counters.kuisBenarTotal = (s.counters.kuisBenarTotal ?? 0) + benar
            if (benar >= 4) s.counters.kuisLulus = (s.counters.kuisLulus ?? 0) + 1
            beriPh(s, benar * 2); majuWaktu(s, 15)
          }, `Kuis selesai: benar ${benar}/${total}.`)
          setPanel(null)
        }} />
      case 'pilah':
        if (g.counters.pilahHari === g.hari) return panelSudahHariIni('Pilah Sampah')
        return <Pilah onSelesai={(skorPilah) => {
          ubah((s) => {
            s.counters.pilahHari = s.hari
            s.pilah7 = [...s.pilah7.slice(-6), skorPilah / 100]
            s.counters.pilahTerbaik = Math.max(s.counters.pilahTerbaik ?? 0, skorPilah)
            s.counters.pilahBenarTotal = (s.counters.pilahBenarTotal ?? 0) + Math.round(skorPilah / 5)
            catatTantangan(s, 'pilah', Math.round(skorPilah / 5))
            if (skorPilah >= 70) s.kp = clamp(s.kp + 1)
            beriPh(s, Math.floor(skorPilah / 10)); majuWaktu(s, 20); s.energi -= 8
          }, `Pilah Sampah skor ${skorPilah}.`)
          setPanel(null)
        }} />
      case 'patroli':
        if (g.counters.patroliHari === g.hari) return panelSudahHariIni('Patroli Hemat')
        return <Patroli timerMati={pengaturan.timerMati} onSelesai={(skorPatroli) => {
          ubah((s) => {
            s.counters.patroliHari = s.hari
            s.patroli7 = [...s.patroli7.slice(-6), skorPatroli / 100]
            s.counters.patroliTerbaik = Math.max(s.counters.patroliTerbaik ?? 0, skorPatroli)
            s.counters.patroliTotal = (s.counters.patroliTotal ?? 0) + 1
            if (skorPatroli >= 70) catatTantangan(s, 'patroli')
            s.kp = clamp(s.kp + 1)
            beriPh(s, Math.floor(skorPatroli / 20)); majuWaktu(s, 20); s.energi -= 6
          }, `Patroli Hemat skor ${skorPatroli}.`)
          setPanel(null)
        }} />
      case 'kompos':
        return <Kompos onSelesai={(skorKompos) => {
          const idx = objAktif ? Number(objAktif.id.slice(-1)) : 0
          ubah((s) => {
            let sisa = 4
            for (const id of ORGANIK) {
              const ambil = Math.min(s.inv[id] ?? 0, sisa)
              tambahItem(s, id, -ambil); sisa -= ambil
              if (!sisa) break
            }
            s.komposter[idx] = { isi: 4, siapHari: s.hari + 2, hasil: skorKompos >= 60 ? 2 : 1 }
            if (skorKompos >= 60) s.counters.komposRacik60 = (s.counters.komposRacik60 ?? 0) + 1
            majuWaktu(s, 15); s.energi -= 5
          }, `Racik Kompos skor ${skorKompos}. Kompos siap 2 hari lagi di komposter.`)
          setPanel(null)
        }} />
      default: return null
    }
  }

  function panelSudahHariIni(nama: string) {
    return (
      <div className="sh-panel-isi">
        <h3>{nama}</h3>
        <p>Sudah dimainkan hari ini. Mini-game menu bisa dimainkan lagi besok, supaya Poin Hijau dan indikator diraih dari kebiasaan harian, bukan pengulangan.</p>
        <button type="button" className="sh-btn sh-utama" onClick={() => setPanel(null)}>Kembali</button>
      </div>
    )
  }
  function tunggu() {
    const segmen = [420, 570, 600, 720, 765, 855, 1020, 1140, 1320]
    const berikut = segmen.find((m) => m > g.menit)
    if (!berikut) { beriToast('Sudah malam. Pulang dan tidur di kasur rumah.'); return }
    ubah((s) => { s.menit = berikut }, `Menunggu sampai pukul ${fmtJam(berikut)}.`)
    setPanel(null)
  }
  function aksiRumahSarapan() {
    if (g.peta !== 'rumah') { beriToast('Sarapan di rumah, di meja makan.'); return }
    if (g.flags.sarapan) { beriToast('Sudah sarapan hari ini.'); return }
    ubah((s) => { s.flags.sarapan = true; s.energi = clamp(s.energi + 10); s.mood = clamp(s.mood + 2); majuWaktu(s, 15) }, 'Sarapan bersama Ibu dan Naya. Energi +10.')
    setPanel(null)
  }
  function aksiBekal() {
    if (g.peta !== 'rumah') { beriToast('Bekal dibuat di rumah.'); return }
    if (!(g.inv.kotak_makan ?? 0)) { beriToast('Butuh Kotak Makan. Beli di koperasi Bu Yuni.'); return }
    if (g.flags.bekalDibawa) { beriToast('Sudah bawa bekal hari ini.'); return }
    ubah((s) => { s.flags.bekalDibawa = true; tambahItem(s, 'bekal', 1); s.kp = clamp(s.kp + 1); beriPh(s, 1); majuWaktu(s, 5) }, 'Bekal masuk tas. Makan dari panel Tas saat istirahat.')
    setPanel(null)
  }
  function aksiMakanMalam() {
    if (g.peta !== 'rumah' || g.menit < 1080) { beriToast('Makan malam di rumah mulai pukul 18.00.'); return }
    if (g.flags.makanMalam) { beriToast('Sudah makan malam.'); return }
    ubah((s) => { s.flags.makanMalam = true; s.energi = clamp(s.energi + 20); s.mood = clamp(s.mood + 3); majuWaktu(s, 20) }, 'Makan malam bersama keluarga. Energi +20.')
    setPanel(null)
  }

  function panelBazar() {
    if (dow !== 5 || g.hari < 20) {
      return (
        <div className="sh-panel-isi">
          <h3>Bazar Hijau</h3>
          <p>Booth bazar tutup. Bazar Hijau dibuka hari Sabtu mulai hari 20 dan edisi penutup hari 27, pukul 09.00-13.00 di halaman.</p>
          <button type="button" className="sh-btn sh-utama" onClick={() => setPanel(null)}>Kembali</button>
        </div>
      )
    }
    const barang: [string, number][] = [
      ['kerajinan_kertas', 12000], ['kompos', 3000], ['kangkung', 3000], ['bayam', 3000],
      ['sawi', 3500], ['selada', 4000], ['tomat', 4500], ['cabai', 6000],
    ]
    const sesiHariIni = g.counters.bazarSesiHari === g.hari ? (g.counters.bazarSesi ?? 0) : 0
    const dipilih = bazarJenis.filter((id) => barang.some(([b]) => b === id))
    const accDaur = AKSESORI.filter((a) => a.daurUlang && Object.values(g.acc).includes(a.id))
    const jualSesi = () => {
      if (g.menit < 540) { beriToast('Sesi penjualan mulai pukul 09.00. Tunggu di menu sampai segmen berikutnya.'); return }
      if (g.menit >= 780) { beriToast('Bazar tutup pukul 13.00. Sesi penjualan hari ini selesai.'); return }
      if (!dipilih.length) { beriToast('Pilih dulu barang yang dipajang, maksimal 6 jenis.'); return }
      if (sesiHariIni >= 4) { beriToast('Empat sesi penjualan hari ini sudah selesai.'); return }
      const stokAda = dipilih.some((id) => (g.inv[id] ?? 0) > 0)
      if (!stokAda) { beriToast('Booth kosong. Bawa kerajinan kertas, hasil panen, atau kompos.'); sfx('error'); return }
      ubah((s) => {
        let jual = 0
        for (const id of dipilih.slice(0, 6)) {
          const harga = barang.find(([b]) => b === id)?.[1] ?? 0
          const n = Math.min(s.inv[id] ?? 0, 3)
          if (n > 0) { tambahItem(s, id, -n); jual += n * harga }
        }
        const total = Math.round(jual * (hati(s, 'ayu') >= 9 ? 1.2 : 1))
        s.rp += Math.round(total * 0.7)
        s.dana += Math.round(total * 0.3)
        s.counters.bazarPenjualan = (s.counters.bazarPenjualan ?? 0) + total
        s.counters.bazarSesiHari = s.hari
        s.counters.bazarSesi = sesiHariIni + 1
        catat(s, `Bazar sesi ${sesiHariIni + 1} (70 persen)`, Math.round(total * 0.7))
        majuWaktu(s, 30)
        if (!s.ownedAcc.includes('hidung_badut')) s.ownedAcc.push('hidung_badut')
        window.setTimeout(() => beriToast(`Sesi ${sesiHariIni + 1} terjual ${fmtRp(total)}: 70 persen untukmu, 30 persen Dana Hijau.`), 60)
      })
      sfx('jual')
    }
    return (
      <div className="sh-panel-isi">
        <h3>Bazar Hijau {g.hari >= 27 ? 'Edisi Penutup' : ''}</h3>
        <p className="sh-kecil">
          Booth satu, pajang maksimal 6 jenis. Empat sesi penjualan pukul 09.00-13.00,
          tiap sesi 30 menit terjual sampai 3 per jenis. Hasil 70 persen untukmu,
          30 persen Dana Hijau{hati(g, 'ayu') >= 9 ? ', ditambah promosi Ayu 20 persen' : ''}.
          Sesi hari ini: {sesiHariIni}/4 · Total penjualan bazar {fmtRp(g.counters.bazarPenjualan ?? 0)}
        </p>
        <ul className="sh-daftar">
          {barang.map(([id, harga]) => {
            const aktif = dipilih.includes(id)
            return (
              <li key={id}>
                <span><strong>{namaItem(id)}</strong> · {fmtRp(harga)} · stok {g.inv[id] ?? 0}</span>
                <button type="button" aria-pressed={aktif}
                  className={`sh-btn sh-kecil-btn ${aktif ? 'sh-dipilih' : ''}`}
                  onClick={() => {
                    if (aktif) setBazarJenis(dipilih.filter((x) => x !== id))
                    else if (dipilih.length >= 6) beriToast('Maksimal 6 jenis barang dipajang.')
                    else setBazarJenis([...dipilih, id])
                  }}>{aktif ? 'Dipajang' : 'Pajang'}</button>
              </li>
            )
          })}
        </ul>
        <div className="sh-baris-btn">
          <button type="button" className="sh-btn sh-utama" disabled={sesiHariIni >= 4} onClick={jualSesi}>
            Jual sesi {Math.min(4, sesiHariIni + 1)} dari 4 (30 menit)
          </button>
          <button type="button" className="sh-btn" onClick={() => {
            if (g.flags.kostumMenang) { beriToast('Kamu sudah memenangkan lomba kostum daur ulang.'); return }
            if (accDaur.length < 3) {
              beriToast(`Lomba kostum butuh minimal 3 aksesori daur ulang terpasang, kamu memakai ${accDaur.length}. Buat mahkota daun, kalung, burung kertas, atau sayap kertas.`)
              return
            }
            ubah((s) => {
              s.flags.kostumMenang = true
              if (!s.ownedAcc.includes('jubah_perca')) s.ownedAcc.push('jubah_perca')
              beriPh(s, 20); majuWaktu(s, 30)
            }, 'Kostum daur ulangmu menang lomba. Dapat Jubah Perca dan +20 PH.')
            sfx('sukses')
          }}>Ikut lomba kostum daur ulang ({accDaur.length}/3 aksesori)</button>
        </div>
        <p className="sh-kecil">Hadiah bazar pertama: Hidung Badut. Milestone Bazar Hijau butuh total penjualan Rp 50.000.</p>
      </div>
    )
  }

  function panelKejadian() {
    const kj = KEJADIAN_ACAK.find((k) => k.id === kejadianAktif) ?? KEJADIAN_ACAK[0]
    return (
      <div className="sh-panel-isi">
        <p className="sh-kecil">Kejadian hari ini · Hari {g.hari} ({NAMA_HARI[dow]})</p>
        <h3>{kj.judul}</h3>
        <p className="sh-dialog-teks">{kj.teks}</p>
        {pilihanKejadian === null ? (
          <div className="sh-menu-grid">
            {kj.pilihan.map((p, i) => (
              <button key={i} type="button" className="sh-btn" onClick={() => {
                setPilihanKejadian(i)
                ubah((s) => {
                  if (s.counters[`kejadianPilihan_${kj.id}`]) return
                  s.counters[`kejadianPilihan_${kj.id}`] = i + 1
                  s.counters[`kejadian_${kj.id}`] = 1
                  if (p.mood) s.mood = clamp(s.mood + p.mood)
                  if (p.ph) beriPh(s, p.ph)
                  if (p.rp) { s.rp = Math.max(0, s.rp + p.rp); catat(s, kj.judul, p.rp) }
                  if (p.energi) s.energi = clamp(s.energi + p.energi)
                  if (p.kp) s.kp = clamp(s.kp + p.kp)
                  if (p.relNpc && p.rel) s.rel[p.relNpc] = clamp((s.rel[p.relNpc] ?? 0) + p.rel)
                  if (p.item && bisaTambah(s, p.item)) tambahItem(s, p.item, 1)
                  majuWaktu(s, 15)
                })
              }}>{p.teks}</button>
            ))}
          </div>
        ) : (
          <>
            <p className="sh-jelas">{kj.pilihan[pilihanKejadian].balas}</p>
            <button type="button" className="sh-btn sh-utama" onClick={() => setPanel(null)}>Lanjut hari ini</button>
          </>
        )}
      </div>
    )
  }

  function panelPengaturan() {
    const geser = (label: string, kunci: 'master' | 'musik' | 'efek') => (
      <label className="sh-label">{label}: {Math.round(pengaturan[kunci] * 100)} persen
        <input type="range" min={0} max={100} value={Math.round(pengaturan[kunci] * 100)}
          onChange={(e) => { setAudioAktif(true); ubahPengaturan({ [kunci]: Number(e.target.value) / 100 }) }} />
      </label>
    )
    const saklar = (label: string, kunci: 'bisu' | 'kurangiGerakan' | 'timerMati' | 'teksBesar' | 'kidal') => (
      <button type="button" aria-pressed={pengaturan[kunci]}
        className={`sh-btn ${pengaturan[kunci] ? 'sh-dipilih' : ''}`}
        onClick={() => { setAudioAktif(true); ubahPengaturan({ [kunci]: !pengaturan[kunci] }) }}>
        {label}: {pengaturan[kunci] ? 'nyala' : 'mati'}
      </button>
    )
    return (
      <div className="sh-panel-isi">
        <h3>Pengaturan dan Suara</h3>
        <p className="sh-kecil">Musik dan efek disintesis langsung dengan WebAudio, tanpa file audio. Pengaturan tersimpan di perangkat ini.</p>
        {geser('Volume utama', 'master')}
        {geser('Volume musik', 'musik')}
        {geser('Volume efek', 'efek')}
        <div className="sh-menu-grid">
          {saklar('Bisukan semua suara', 'bisu')}
          {saklar('Kurangi gerakan dan hujan', 'kurangiGerakan')}
          {saklar('Matikan timer mini-game', 'timerMati')}
          {saklar('Teks lebih besar', 'teksBesar')}
          {saklar('Tata letak kidal', 'kidal')}
        </div>
        <button type="button" className="sh-btn" onClick={() => { setAudioAktif(true); sfx('sukses') }}>Coba bunyi</button>
      </div>
    )
  }

  function panelTas() {
    const entri = Object.entries(g.inv).filter(([, n]) => n > 0)
    return (
      <div className="sh-panel-isi">
        <h3>Tas dan Inventaris</h3>
        <AdeganTokoh g={g} aksi="tas" label={`${g.nama || 'Kamu'} membuka tas punggung dan memeriksa isinya`} kurangiGerakan={pengaturan.kurangiGerakan} />
        <p className="sh-kecil">{fmtRp(g.rp)} · {g.ph} PH · Tabungan bank {fmtRp(g.tabungan)} · Dana Hijau {fmtRp(g.dana)}</p>
        {entri.length === 0 && <p>Tas kosong.</p>}
        <ul className="sh-daftar">
          {entri.map(([id, n]) => (
            <li key={id}><span className="sh-item-baris"><IkonItem id={id} ukuran={40} label={namaItem(id)} /><span>{namaItem(id)} x{n}{ITEM[id]?.bak ? ` · tong ${BAK.find((b) => b.id === ITEM[id].bak)?.nama}` : ''}</span></span>
              {id === 'bekal' && <button type="button" className="sh-btn sh-kecil-btn" onClick={() => {
                ubah((s) => { tambahItem(s, 'bekal', -1); s.energi = clamp(s.energi + 30); s.mood = clamp(s.mood + 4); majuWaktu(s, 15) }, 'Makan bekal dari rumah. Energi +30.')
              }}>Makan</button>}
              {(id === 'gorengan' || id === 'buah_potong') && <button type="button" className="sh-btn sh-kecil-btn" onClick={() => {
                ubah((s) => { tambahItem(s, id, -1); if (id === 'gorengan' && !s.flags.kantin_tanpa_plastik) tambahItem(s, 'bungkus_kertas', 1); s.energi = clamp(s.energi + (id === 'gorengan' ? 8 : 10)); s.mood = clamp(s.mood + 4); majuWaktu(s, 5) }, `Makan ${namaItem(id)}.`)
              }}>Makan</button>}
            </li>
          ))}
        </ul>
        {g.keyItems.length > 0 && <p className="sh-kecil">Item kunci: {g.keyItems.join(', ')}</p>}
      </div>
    )
  }

  function panelJurnal() {
    const minggu = Math.min(5, Math.ceil(g.hari / 7))
    const tant = TANTANGAN[minggu - 1]
    const namaKomp = ['Semua', 'Kebijakan', 'Kurikulum', 'Kegiatan', 'Sarana']
    type StatusJ = 'selesai' | 'siap' | 'kurang' | 'terkunci'
    const semua = MILESTONE.map((m) => {
      const status: StatusJ = g.ms.includes(m.id) ? 'selesai'
        : g.hari < m.bukaHari ? 'terkunci'
        : syaratMilestone(g, m.id) ? 'siap' : 'kurang'
      return { m, status }
    })
    const hitung = {
      siap: semua.filter((e) => e.status === 'siap' || e.status === 'kurang').length,
      terkunci: semua.filter((e) => e.status === 'terkunci').length,
      selesai: semua.filter((e) => e.status === 'selesai').length,
    }
    const filterEfektif = filterJurnal === 'siap' && hitung.siap === 0 ? 'semua' : filterJurnal
    const tampil = semua.filter(({ m, status }) =>
      (kompJurnal === 0 || m.komponen === kompJurnal) &&
      (filterEfektif === 'semua' || (filterEfektif === 'siap' ? status === 'siap' || status === 'kurang' : status === filterEfektif)))
      .sort((a, b) => ({ siap: 0, kurang: 1, terkunci: 2, selesai: 3 }[a.status] - { siap: 0, kurang: 1, terkunci: 2, selesai: 3 }[b.status]) || a.m.bukaHari - b.m.bukaHari)
    const fokus = semua.find((e) => e.status === 'siap') ?? semua.find((e) => e.status === 'kurang')
    const labelStatus: Record<StatusJ, string> = { selesai: 'Selesai', siap: 'Siap', kurang: '[!] Kurang syarat', terkunci: '[Kunci] Terkunci' }
    const tab = (id: typeof filterJurnal, teks: string) => (
      <button key={id} type="button" aria-pressed={filterJurnal === id}
        className={`sh-jurnal-tab${filterJurnal === id ? ' aktif' : ''}`}
        onClick={() => setFilterJurnal(id)}>{teks}</button>
    )
    return (
      <div className="sh-panel-isi sh-jurnal">
        <h3>Jurnal Misi — Bab {babDariHari(g.hari)} {JUDUL_BAB[babDariHari(g.hari) - 1]}</h3>
        <div className="sh-episode-grid">
          <div className="sh-episode aktif"><strong>Episode 1</strong><span>Hari {Math.min(g.hari, 33)}/33</span></div>
          <div className="sh-episode terkunci"><strong>[Kunci] Episode 2</strong><span>{g.flags.episode1_selesai ? 'Siap lanjut saat rilis' : 'Selesaikan Episode 1 dulu'}</span></div>
        </div>
        <AdeganTokoh g={g} aksi="jurnal" label={`${g.nama || 'Kamu'} duduk membuka buku jurnal dan membaca misi`} kurangiGerakan={pengaturan.kurangiGerakan} />
        <div className="sh-jurnal-ringkas">
          <span><strong>{g.ms.length}/24</strong> milestone</span>
          <span><strong>{hitung.siap}</strong> bisa dikerjakan</span>
          <span><strong>{dukungan(g)}/9</strong> dukungan</span>
          <span>Streak tumbler <strong>{g.streak}</strong> hari</span>
        </div>
        {fokus && (
          <p className="sh-jurnal-fokus"><strong>Fokus berikutnya:</strong> {fokus.m.judul} — {fokus.m.langkah} <small>(dari {fokus.m.pemberi})</small></p>
        )}
        <p className="sh-kecil">Tantangan minggu {tant.minggu}: {tant.nama} — {tant.syarat} (hadiah {tant.hadiahPh} PH).</p>
        <div className="sh-jurnal-tabs" role="tablist" aria-label="Saring misi menurut status">
          {tab('siap', `Dikerjakan (${hitung.siap})`)}
          {tab('terkunci', `Terkunci (${hitung.terkunci})`)}
          {tab('selesai', `Selesai (${hitung.selesai})`)}
          {tab('semua', 'Semua (24)')}
        </div>
        <div className="sh-jurnal-komp" aria-label="Saring menurut komponen">
          {namaKomp.map((nama, i) => (
            <button key={nama} type="button" aria-pressed={kompJurnal === i}
              className={`sh-jurnal-chip${kompJurnal === i ? ' aktif' : ''}`}
              onClick={() => setKompJurnal(i)}>{i === 0 ? nama : `K${i} ${nama}`}</button>
          ))}
        </div>
        {tampil.length === 0 && <p className="sh-kecil">Tidak ada misi di saringan ini. Coba tab atau komponen lain.</p>}
        <ul className="sh-jurnal-daftar">
          {tampil.map(({ m, status }) => {
            const terbuka = detailJurnal === m.id
            return (
              <li key={m.id} className={`sh-jurnal-kartu ${status}`}>
                <button type="button" className="sh-jurnal-kepala" aria-expanded={terbuka}
                  onClick={() => setDetailJurnal(terbuka ? null : m.id)}>
                  <span className={`sh-jurnal-badge ${status}`}>{labelStatus[status]}</span>
                  <span className="sh-jurnal-judul">{m.judul}</span>
                  <span className="sh-jurnal-meta">K{m.komponen} · hari {m.bukaHari}</span>
                  <span aria-hidden="true">{terbuka ? '▴' : '▾'}</span>
                </button>
                {terbuka && (
                  <div className="sh-jurnal-detail">
                    <p>{status === 'terkunci'
                      ? `Belum terbuka. Buka hari ${m.bukaHari}, sekarang hari ${g.hari} (tunggu ${m.bukaHari - g.hari} hari lagi). Syarat nanti: ${m.langkah}.`
                      : status === 'kurang'
                        ? `Kurang syarat: ${m.langkah}. Selesaikan itu dulu, baru misi ini tuntas.`
                        : status === 'selesai' ? `Sudah tuntas. ${m.langkah}.`
                        : `Siap dikerjakan sekarang: ${m.langkah}.`}</p>
                    <p className="sh-kecil">Pemberi: {m.pemberi} · Komponen {m.komponen} {namaKomp[m.komponen]} · Hadiah {m.hadiahPh} PH</p>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        <button type="button" className="sh-btn" onClick={() => {
          if (g.flags.sidakHariIni) { beriToast('Sidak sudah dilakukan hari ini.'); return }
          if (!g.flags.tim) { beriToast('Sidak dilakukan Tim Adiwiyata. Masuk tim dulu lewat Bu Ratna.'); return }
          ubah((s) => { s.flags.sidakHariIni = true; s.sidak += 1; s.energi -= 4; majuWaktu(s, 30) }, `Sidak kebersihan selesai (total ${g.sidak + 1}). Indikator kepatuhan naik.`)
        }}>Lakukan Sidak (30 menit)</button>
      </div>
    )
  }

  function panelSkor() {
    const namaInd: [string, number][] = [
      ['Kebersihan', ind.kebersihan], ['Hijau', ind.hijau], ['Energi', ind.energi], ['Air', ind.air],
      ['Sampah', ind.sampah], ['Kepatuhan', ind.kepatuhan], ['Partisipasi', ind.partisipasi], ['Literasi', ind.literasi],
    ]
    return (
      <div className="sh-panel-isi">
        <h3>Skor Adiwiyata: {skor.total}</h3>
        <div className="sh-skor-grid">
          {skor.k.map((v, i) => (
            <div key={i} className="sh-skor-kotak"><strong>K{i + 1} {v}</strong>
              <span>{['Kebijakan', 'Kurikulum', 'Kegiatan', 'Sarana'][i]}</span>
              <span className="sh-bar"><i style={{ width: `${v}%`, background: '#2f8f46' }} /></span>
            </div>
          ))}
        </div>
        <ul className="sh-daftar">
          {namaInd.map(([nama, v]) => <li key={nama}><span>{nama}</span><strong>{v}</strong></li>)}
        </ul>
        <p>Dana Hijau: <strong>{fmtRp(g.dana)}</strong> · Atribut: Pengetahuan {g.pk}, Kepedulian {g.kp}, Kepemimpinan {g.kl}, Kreativitas {g.kr}</p>
        <div className="sh-baris-btn">
          <button type="button" className="sh-btn" onClick={() => {
            if (g.rp < 5000) { beriToast('Uangmu kurang dari Rp 5.000 untuk donasi.'); return }
            ubah((s) => { s.rp -= 5000; s.dana += 5000; catat(s, 'Donasi Dana Hijau', -5000) }, 'Donasi Rp 5.000 masuk Dana Hijau.')
          }}>Donasi Rp 5.000 ke Dana Hijau</button>
          <button type="button" className="sh-btn" onClick={() => setPanel('rapor')}>Rapor Hijau</button>
        </div>
      </div>
    )
  }

  function panelRapor() {
    const terakhir = g.rapor[g.rapor.length - 1]
    return (
      <div className="sh-panel-isi">
        <h3>Rapor Hijau</h3>
        {terakhir
          ? <p>Rapor hari {terakhir.hari}: total <strong>{terakhir.total}</strong>, komponen {terakhir.k.join(' · ')}.</p>
          : <p>Belum ada rapor. Rapor dibacakan tiap Minggu pukul 20.00.</p>}
        <p>Skor sekarang {skor.total} (K1 {skor.k[0]}, K2 {skor.k[1]}, K3 {skor.k[2]}, K4 {skor.k[3]}).</p>
        <p className="sh-jelas">Bu Ratna: {skor.total < 40 ? 'Awal yang berani. Fokus satu milestone dulu, hasilnya akan mengikuti.' : skor.total < 75 ? 'Kemajuan nyata. Jaga konsistensi pilah, kebun, dan patroli.' : 'Tim ini sudah jadi contoh. Pertahankan sampai hari penilaian.'}</p>
        <p className="sh-kecil">Dana Hijau {fmtRp(g.dana)}. Penghematan energi dan air masuk dana tiap Minggu malam.</p>
      </div>
    )
  }

  function panelPonsel() {
    const baterai = Math.max(8, Math.min(100, Math.round(g.energi)))
    const pesanMasuk: Record<string, { nama: string; ikon: string; teks: string; jam: string }> = {
      ratna: { nama: 'Bu Ratna', ikon: 'jurnal', teks: tujuan(g), jam: '06:00' },
      magi: { nama: 'Magi', ikon: 'magi', teks: `Fakta hari ini: ${FAKTA_HIJAU[(g.hari - 1) % FAKTA_HIJAU.length]}`, jam: '05:45' },
      joko: { nama: 'Pak Joko', ikon: 'bandul_timbangan', teks: g.hari >= 16 ? 'Bank sampah buka, harga minggu ini sudah ditempel.' : 'Bank sampah buka mulai Bab 3 ya.', jam: 'Kemarin' },
    }
    const aplikasi: { id: string; nama: string; ikon: string; warna: string; lencana?: number }[] = [
      { id: 'pesan', nama: 'Pesan', ikon: 'ponsel', warna: '#2f8f46', lencana: 2 },
      { id: 'kamera', nama: 'Kamera', ikon: 'lampu', warna: '#4a4a6a' },
      { id: 'galeri', nama: 'Galeri', ikon: 'buah', warna: '#e56b9a', lencana: fotoPonsel || undefined },
      { id: 'peta', nama: 'Peta', ikon: 'daun', warna: '#5cbf4f' },
      { id: 'dompet', nama: 'Dompet', ikon: 'koin', warna: '#f6c945' },
      { id: 'kontak', nama: 'Kontak', ikon: 'hati', warna: '#c94f7c' },
      { id: 'jam', nama: 'Jam', ikon: 'energi', warna: '#16324f' },
      { id: 'cuaca', nama: 'Cuaca', ikon: 'tumbler', warna: '#4aa3d6' },
      { id: 'jurnal', nama: 'Jurnal', ikon: 'jurnal', warna: '#235c3a' },
      { id: 'skor', nama: 'Skor', ikon: 'skor', warna: '#e8a33d' },
      { id: 'magi', nama: 'Magi', ikon: 'magi', warna: '#7fe3b0' },
      { id: 'pengaturan', nama: 'Atur', ikon: 'menu', warna: '#7a7a9a' },
    ]
    const bukaApp = (id: string) => {
      sfx('klik')
      if (id === 'jurnal' || id === 'skor' || id === 'magi' || id === 'pengaturan') { setPanel(id as Panel); return }
      setThreadPesan(null); setAppPonsel(id)
    }
    const isiApp = () => {
      if (appPonsel === 'pesan' && threadPesan && pesanMasuk[threadPesan]) {
        const t = pesanMasuk[threadPesan]
        return (
          <div className="sh-hp-app">
            <div className="sh-hp-app-kepala"><button type="button" className="sh-hp-kembali" aria-label="Kembali ke daftar pesan" onClick={() => setThreadPesan(null)}>‹</button><IkonItem id={t.ikon} ukuran={24} label="" /><strong>{t.nama}</strong><span className="sh-hp-online">online</span></div>
            <div className="sh-hp-chat">
              <div className="sh-hp-gelembung masuk">{t.teks}<small>{t.jam}</small></div>
              {(balasanPesan[threadPesan] ?? []).map((b, i) => <div key={i} className="sh-hp-gelembung keluar">{b}<small>{fmtJam(g.menit)} ✓✓</small></div>)}
            </div>
            <div className="sh-hp-balas">
              {['Siap, terima kasih!', 'Baik, aku kerjakan.', 'Nanti aku kabari ya.'].map((b) => (
                <button key={b} type="button" onClick={() => setBalasanPesan((r) => ({ ...r, [threadPesan]: [...(r[threadPesan] ?? []), b] }))}>{b}</button>
              ))}
            </div>
          </div>
        )
      }
      if (appPonsel === 'pesan') return (
        <div className="sh-hp-app">
          <div className="sh-hp-app-kepala"><button type="button" className="sh-hp-kembali" aria-label="Kembali" onClick={() => setAppPonsel(null)}>‹</button><strong>Pesan</strong></div>
          <ul className="sh-hp-daftar">
            {Object.entries(pesanMasuk).map(([id, t]) => (
              <li key={id}><button type="button" onClick={() => setThreadPesan(id)}>
                <span className="sh-hp-avatar"><IkonItem id={t.ikon} ukuran={26} label="" /></span>
                <span className="sh-hp-daftar-teks"><strong>{t.nama}</strong><small>{(balasanPesan[id]?.length ? 'Kamu: ' : '') + (balasanPesan[id]?.[balasanPesan[id].length - 1] ?? t.teks)}</small></span>
                <span className="sh-hp-daftar-jam">{t.jam}</span>
              </button></li>
            ))}
          </ul>
        </div>
      )
      if (appPonsel === 'kamera') return (
        <div className="sh-hp-app sh-hp-kamera">
          <div className="sh-hp-visor">
            <span className="sh-hp-visor-label">{PETA[g.peta].nama} · {fmtJam(g.menit)}</span>
            <span className="sh-hp-fokus" aria-hidden="true" />
            <IkonItem id="daun" ukuran={54} label="" />
          </div>
          <div className="sh-hp-kamera-mode"><span>Video</span><strong>Foto</strong><span>Potret</span></div>
          <div className="sh-hp-kamera-bawah">
            <button type="button" className="sh-hp-galeri-mini" aria-label="Buka galeri" onClick={() => setAppPonsel('galeri')}><IkonItem id="buah" ukuran={26} label="" />{fotoPonsel > 0 && <em>{fotoPonsel}</em>}</button>
            <button type="button" className="sh-hp-rana" aria-label="Ambil foto" onClick={() => { setFotoPonsel((n) => n + 1); sfx('blip', 880); beriToast('Foto tersimpan di Galeri ponsel.') }} />
            <button type="button" className="sh-hp-kembali" aria-label="Kembali" onClick={() => setAppPonsel(null)}>‹</button>
          </div>
        </div>
      )
      if (appPonsel === 'galeri') return (
        <div className="sh-hp-app">
          <div className="sh-hp-app-kepala"><button type="button" className="sh-hp-kembali" aria-label="Kembali" onClick={() => setAppPonsel(null)}>‹</button><strong>Galeri</strong><span className="sh-hp-online">{fotoPonsel} foto</span></div>
          <div className="sh-hp-galeri">
            {Array.from({ length: Math.max(6, fotoPonsel) }, (_, i) => (
              <div key={i} className={`sh-hp-foto f${i % 6}`}><IkonItem id={['daun', 'buah', 'magi', 'tumbler', 'bibit', 'tong_organik'][i % 6]} ukuran={30} label="" /></div>
            ))}
          </div>
          <p className="sh-hp-catatan">Pencapaian ({g.ach.length}/12): {g.ach.join(', ') || 'belum ada'}.</p>
        </div>
      )
      if (appPonsel === 'peta') return (
        <div className="sh-hp-app">
          <div className="sh-hp-app-kepala"><button type="button" className="sh-hp-kembali" aria-label="Kembali" onClick={() => setAppPonsel(null)}>‹</button><strong>Peta Sekolah</strong></div>
          <AdeganTokoh g={g} aksi="peta" kecil label={`${g.nama || 'Kamu'} membuka peta sekolah`} kurangiGerakan={pengaturan.kurangiGerakan} />
          <ul className="sh-hp-daftar">
            {(Object.keys(PETA) as (keyof typeof PETA)[]).map((id) => {
              const diSini = NPC.filter((n) => posisiNpc(n.id, g.hari, g.menit, g.modeBebas)?.peta === id).length
              const terkunci = id === 'bank' && g.hari < 16
              const tutup = id === 'kantin' && g.menit > 16 * 60
              return (
                <li key={id}><span className="sh-hp-baris-statis">
                  <span className="sh-hp-avatar"><IkonItem id={terkunci ? 'bandul_timbangan' : id === g.peta ? 'daun' : 'kertas'} ukuran={24} label="" /></span>
                  <span className="sh-hp-daftar-teks"><strong>{terkunci ? '[Kunci] ' : tutup ? '[!] ' : ''}{PETA[id].nama}</strong>
                    <small>{terkunci ? `Terkunci, buka hari 16 (sekarang hari ${g.hari})` : tutup ? 'Kantin dan koperasi sudah tutup, buka lagi besok pagi' : id === g.peta ? 'Kamu di sini' : `${diSini} orang di sana`}</small></span>
                  {id === g.peta && <span className="sh-hp-titik" aria-hidden="true" />}
                </span></li>
              )
            })}
            {!g.flags.rumah_kaca_buka && <li><span className="sh-hp-baris-statis"><span className="sh-hp-daftar-teks"><strong>[Kunci] Rumah Kaca</strong><small>Terkunci, butuh kunci A dari bak air tua dan kunci B dari Pak Joko</small></span></span></li>}
          </ul>
        </div>
      )
      if (appPonsel === 'dompet') return (
        <div className="sh-hp-app">
          <div className="sh-hp-app-kepala"><button type="button" className="sh-hp-kembali" aria-label="Kembali" onClick={() => setAppPonsel(null)}>‹</button><strong>Dompet Hijau</strong></div>
          <div className="sh-hp-saldo"><small>Saldo</small><strong>{fmtRp(g.rp)}</strong><span>{g.ph} Poin Hijau · Tabungan {fmtRp(g.tabungan ?? 0)}</span></div>
          <ul className="sh-hp-daftar">
            {[...g.ledger].reverse().slice(0, 8).map((l, i) => (
              <li key={i}><span className="sh-hp-baris-statis"><span className="sh-hp-daftar-teks"><strong>{l.desc}</strong><small>Hari {l.hari}</small></span><span className={l.amt >= 0 ? 'sh-hp-plus' : 'sh-hp-minus'}>{l.amt >= 0 ? '+' : ''}{fmtRp(l.amt)}</span></span></li>
            ))}
            {g.ledger.length === 0 && <li><span className="sh-hp-baris-statis">Belum ada transaksi.</span></li>}
          </ul>
        </div>
      )
      if (appPonsel === 'kontak') return (
        <div className="sh-hp-app">
          <div className="sh-hp-app-kepala"><button type="button" className="sh-hp-kembali" aria-label="Kembali" onClick={() => setAppPonsel(null)}>‹</button><strong>Kontak</strong></div>
          <ul className="sh-hp-daftar">
            {NPC.map((n) => (
              <li key={n.id}><span className="sh-hp-baris-statis">
                <span className="sh-hp-avatar">{n.nama.slice(0, 1)}</span>
                <span className="sh-hp-daftar-teks"><strong>{n.nama}</strong><small>{n.peran} · {posisiNpc(n.id, g.hari, g.menit, g.modeBebas) ? PETA[posisiNpc(n.id, g.hari, g.menit, g.modeBebas)!.peta].nama : 'tidak di sekolah'}</small></span>
                <span className="sh-hp-hati">♥ {hati(g, n.id)}</span>
              </span></li>
            ))}
          </ul>
        </div>
      )
      if (appPonsel === 'jam') return (
        <div className="sh-hp-app sh-hp-tengah-app">
          <div className="sh-hp-app-kepala"><button type="button" className="sh-hp-kembali" aria-label="Kembali" onClick={() => setAppPonsel(null)}>‹</button><strong>Jam</strong></div>
          <div className="sh-hp-jam-besar">{fmtJam(g.menit)}</div>
          <p className="sh-hp-catatan">{NAMA_HARI[dow]} · Hari {g.hari} · Bab {babDariHari(g.hari)}</p>
          <button type="button" className="sh-hp-alarm" aria-pressed={alarmPonsel} onClick={() => setAlarmPonsel((v) => !v)}>
            <span>Alarm bangun 05:30</span><span className={`sh-hp-saklar${alarmPonsel ? ' nyala' : ''}`}><i /></span>
          </button>
          <p className="sh-hp-catatan">Streak tumbler {g.streak} hari · sampah dipungut {g.counters.pungutTotal ?? 0} · dipilah benar {g.counters.pilahBenarTotal ?? 0}.</p>
        </div>
      )
      if (appPonsel === 'cuaca') return (
        <div className="sh-hp-app sh-hp-tengah-app">
          <div className="sh-hp-app-kepala"><button type="button" className="sh-hp-kembali" aria-label="Kembali" onClick={() => setAppPonsel(null)}>‹</button><strong>Cuaca</strong></div>
          <IkonItem id={g.cuaca === 'hujan' ? 'tumbler' : 'lampu'} ukuran={64} label="" />
          <div className="sh-hp-jam-besar">{g.cuaca}</div>
          <p className="sh-hp-catatan">{PETA[g.peta].nama} · {fmtJam(g.menit)}. {g.cuaca === 'hujan' ? 'Bawa payung, saluran air perlu dicek.' : 'Hari baik untuk kebun dan patroli.'}</p>
        </div>
      )
      return null
    }
    return (
      <div className="sh-hp">
        <div className="sh-hp-layar">
          <button type="button" className="sh-hp-status" aria-label="Notifikasi" aria-expanded={notifPonsel} onClick={() => setNotifPonsel((v) => !v)}>
            <span className="sh-hp-status-jam">{fmtJam(g.menit)}</span>
            <span className="sh-hp-kamera-depan" aria-hidden="true" />
            <span className="sh-hp-status-kanan">
              <span className="sh-hp-sinyal" aria-hidden="true"><i /><i /><i /><i /></span>
              <span aria-hidden="true">WiFi</span>
              <span className="sh-hp-baterai" aria-label={`Baterai ${baterai} persen`}><i style={{ width: `${baterai}%` }} /></span>
              <span>{baterai}%</span>
            </span>
          </button>
          {notifPonsel && (
            <div className="sh-hp-notif">
              <strong>Notifikasi</strong>
              <button type="button" onClick={() => { setNotifPonsel(false); setAppPonsel('pesan'); setThreadPesan('ratna') }}><IkonItem id="jurnal" ukuran={22} label="" /><span><strong>Bu Ratna</strong><small>{tujuan(g)}</small></span></button>
              <button type="button" onClick={() => { setNotifPonsel(false); setAppPonsel('pesan'); setThreadPesan('magi') }}><IkonItem id="magi" ukuran={22} label="" /><span><strong>Magi</strong><small>{FAKTA_HIJAU[(g.hari - 1) % FAKTA_HIJAU.length]}</small></span></button>
              <button type="button" onClick={() => { setNotifPonsel(false); setAppPonsel('jam') }}><IkonItem id="energi" ukuran={22} label="" /><span><strong>Alarm</strong><small>{alarmPonsel ? 'Bangun 05:30 aktif' : 'Alarm mati'}</small></span></button>
            </div>
          )}
          {appPonsel ? isiApp() : (
            <div className="sh-hp-beranda">
              <div className="sh-hp-widget">
                <AdeganTokoh g={g} aksi="ponsel" kecil label={`${g.nama || 'Kamu'} memegang ponsel dengan dua tangan`} kurangiGerakan={pengaturan.kurangiGerakan} />
                <div><div className="sh-hp-widget-jam">{fmtJam(g.menit)}</div><div>{NAMA_HARI[dow]}, Hari {g.hari} · {g.cuaca}</div></div>
                <div className="sh-hp-widget-misi"><strong>Misi</strong><span>{tujuan(g)}</span></div>
              </div>
              <div className="sh-hp-aplikasi">
                {aplikasi.map((a) => (
                  <button key={a.id} type="button" className="sh-hp-app-ikon" onClick={() => bukaApp(a.id)}>
                    <span className="sh-hp-ikon-kotak" style={{ background: a.warna }}>
                      <IkonItem id={a.ikon} ukuran={26} label="" />
                      {!!a.lencana && <em>{a.lencana}</em>}
                    </span>
                    <span>{a.nama}</span>
                  </button>
                ))}
              </div>
              <div className="sh-hp-dock">
                {aplikasi.slice(0, 4).map((a) => (
                  <button key={a.id} type="button" aria-label={a.nama} onClick={() => bukaApp(a.id)}>
                    <span className="sh-hp-ikon-kotak" style={{ background: a.warna }}><IkonItem id={a.ikon} ukuran={26} label="" /></span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <button type="button" className="sh-hp-home" aria-label="Ke layar utama ponsel" onClick={() => { setAppPonsel(null); setThreadPesan(null); setNotifPonsel(false) }}><span /></button>
        </div>
      </div>
    )
  }

  function panelKantin() {
    const pnTini = posisiNpc('bu_tini', g.hari, g.menit, g.modeBebas)
    if (!pnTini || pnTini.peta !== g.peta) {
      return <div className="sh-panel-isi"><h3>Kantin Bu Tini</h3><p>[!] Kantin tutup. Bu Tini hadir di kantin pada jam sekolah sampai pukul 15.00. Datang lagi besok pagi.</p><button type="button" className="sh-btn sh-utama" onClick={() => setPanel(null)}>Kembali</button></div>
    }
    return (
      <div className="sh-panel-isi">
        <h3>Kantin Bu Tini</h3>
        <KedaiHidup jenis="kantin" cuaca={g.cuaca} menit={g.menit} kurangiGerakan={pengaturan.kurangiGerakan} beriToast={beriToast} />
        <p className="sh-kecil">{fmtRp(g.rp)} · Voucher kantin: {g.inv.voucher_kantin ?? 0} (potongan Rp 10.000 untuk menu minimal Rp 10.000, otomatis dipakai bila ada)</p>
        {g.flags.kantin_tanpa_plastik && <p className="sh-jelas">Kantin tanpa plastik sekali pakai aktif: gelas dan botol diganti pakai ulang dan isi ulang.</p>}
        <ul className="sh-daftar">
          {MENU_KANTIN.filter((m) => !(g.flags.kantin_tanpa_plastik && (m.id === 'es_teh' || m.id === 'air_botol'))).map((m) => (
            <li key={m.id}>
              <span className="sh-item-baris"><IkonItem id={m.sampah ?? m.id} ukuran={40} label={m.nama} /><span><strong>{m.nama}</strong> · {fmtRp(m.harga)}<br /><small>Energi +{m.energi}, Mood +{m.mood}{m.sampah ? `, menghasilkan ${namaItem(m.sampah)}` : ', tanpa sampah'}</small></span></span>
              <button type="button" className="sh-btn sh-kecil-btn" onClick={() => {
                const pakaiVoucher = (g.inv.voucher_kantin ?? 0) > 0 && m.harga >= 10000
                const bayar = pakaiVoucher ? m.harga - 10000 : m.harga
                if (g.rp < bayar) { beriToast(`Uang tidak cukup, kurang ${fmtRp(bayar - g.rp)}.`); return }
                ubah((s) => {
                  s.rp -= bayar
                  if (pakaiVoucher) tambahItem(s, 'voucher_kantin', -1)
                  const masukTas = m.id === 'gorengan' || m.id === 'buah_potong'
                  if (!masukTas) { s.energi = clamp(s.energi + m.energi); s.mood = clamp(s.mood + m.mood) }
                  if (m.sampah && !masukTas && !s.flags.kantin_tanpa_plastik) tambahItem(s, m.sampah, 1)
                  if (m.id === 'isi_ulang' || m.id === 'es_teh_tumbler') s.flags.tumbler_terisi = true
                  if (m.id === 'gorengan' || m.id === 'buah_potong') tambahItem(s, m.id, 1)
                  catat(s, `Kantin: ${m.nama}`, -bayar); majuWaktu(s, (m.id === 'gorengan' || m.id === 'buah_potong') ? 5 : 15)
                }, `${pakaiVoucher ? 'Voucher kantin dipakai, potongan Rp 10.000. ' : ''}${(m.id === 'gorengan' || m.id === 'buah_potong') ? `${m.nama} masuk tas. Makan dari panel Tas atau jadikan hadiah teman.` : `${m.nama} dinikmati di kantin.${m.sampah ? ` Dapat ${namaItem(m.sampah)}, pilah yang benar ya.` : ''}`}`); sfx('beli')
              }}>Beli</button>
            </li>
          ))}
        </ul>
        <p className="sh-kecil">Bu Tini membeli hasil panen 100 persen harga: jual dari panel Koperasi atau booth bazar Sabtu.</p>
      </div>
    )
  }

  function panelKoperasi() {
    const pnYuni = posisiNpc('bu_yuni', g.hari, g.menit, g.modeBebas)
    if (!pnYuni || pnYuni.peta !== g.peta) {
      return <div className="sh-panel-isi"><h3>Koperasi Bu Yuni</h3><p>[!] Koperasi tutup. Bu Yuni hadir di koperasi pada jam sekolah sampai pukul 16.00. Datang lagi besok pagi.</p><button type="button" className="sh-btn sh-utama" onClick={() => setPanel(null)}>Kembali</button></div>
    }
    const jualPanen = Object.entries(TANAMAN).filter(([id]) => (g.inv[id] ?? 0) > 0)
    return (
      <div className="sh-panel-isi">
        <h3>Koperasi Bu Yuni</h3>
        <KedaiHidup jenis="koperasi" cuaca={g.cuaca} menit={g.menit} kurangiGerakan={pengaturan.kurangiGerakan} beriToast={beriToast} />
        <p className="sh-kecil">{fmtRp(g.rp)} · {g.ph} PH · Tukar 30 PH jadi Voucher Kantin</p>
        <button type="button" className="sh-btn" onClick={() => {
          if (g.ph < 30) { beriToast('Poin Hijau kurang dari 30.'); return }
          ubah((s) => { s.ph -= 30; tambahItem(s, 'voucher_kantin', 1) }, 'Voucher Kantin ditukar.')
        }}>Tukar 30 PH ke Voucher Kantin</button>
        <h4>Beli</h4>
        <ul className="sh-daftar">
          {KOPERASI_BELI.map(({ id, harga }) => (
            <li key={id}><span className="sh-item-baris"><IkonItem id={id} ukuran={40} label={namaItem(id)} /><span>{namaItem(id)} · {fmtRp(harga)} (punya {g.inv[id] ?? 0})</span></span>
              <button type="button" className="sh-btn sh-kecil-btn" onClick={() => {
                if (g.rp < harga) { beriToast(`Uang tidak cukup, kurang ${fmtRp(harga - g.rp)}.`); sfx('error'); return }
                if (!bisaTambah(g, id)) { beriToast('Tas penuh (24 jenis).'); return }
                ubah((s) => { s.rp -= harga; tambahItem(s, id, 1); s.counters.beliTotal = (s.counters.beliTotal ?? 0) + 1; catat(s, `Koperasi: ${namaItem(id)}`, -harga); majuWaktu(s, 5) }, `${namaItem(id)} dibeli.`)
              }}>Beli</button></li>
          ))}
        </ul>
        <h4>Aksesori</h4>
        <ul className="sh-daftar">
          {AKSESORI.filter((a) => (a.hargaRp || a.hargaPh) && !g.ownedAcc.includes(a.id)).map((a) => (
            <li key={a.id}><span>{a.nama} ({a.slot}) · {a.hargaRp ? fmtRp(a.hargaRp) : `${a.hargaPh} PH`}</span>
              <button type="button" className="sh-btn sh-kecil-btn" onClick={() => {
                if (a.hargaRp && g.rp < a.hargaRp) { beriToast('Uang tidak cukup.'); return }
                if (a.hargaPh && g.ph < a.hargaPh) { beriToast('Poin Hijau tidak cukup.'); return }
                ubah((s) => { if (a.hargaRp) s.rp -= a.hargaRp; if (a.hargaPh) s.ph -= a.hargaPh; s.ownedAcc.push(a.id) }, `${a.nama} dibeli. Pakai di panel Aksesori.`)
              }}>Beli</button></li>
          ))}
        </ul>
        <h4>Jual ke Koperasi dan Kantin</h4>
        <ul className="sh-daftar">
          {Object.entries(g.inv).filter(([id, n]) => n > 0 && (ITEM[id]?.jualKoperasi || TANAMAN[id])).map(([id, n]) => {
            const harga = TANAMAN[id] ? TANAMAN[id].jualKantin : (ITEM[id].jualKoperasi ?? 0)
            return (
              <li key={id}><span className="sh-item-baris"><IkonItem id={id} ukuran={40} label={namaItem(id)} /><span>{namaItem(id)} x{n} · {fmtRp(harga)} per item{TANAMAN[id] ? ' (kantin 100 persen)' : ''}</span></span>
                <button type="button" className="sh-btn sh-kecil-btn" onClick={() => {
                  ubah((s) => { tambahItem(s, id, -n); s.rp += harga * n; catat(s, `Jual ${namaItem(id)}`, harga * n); majuWaktu(s, 5) }, `Terjual ${n} ${namaItem(id)} senilai ${fmtRp(harga * n)}.`)
                }}>Jual semua</button></li>
            )
          })}
          {jualPanen.length === 0 && <li><span>Belum ada hasil panen atau barang jualan.</span></li>}
        </ul>
      </div>
    )
  }

  function panelBank() {
    const pnJoko = posisiNpc('pak_joko', g.hari, g.menit, g.modeBebas)
    if (g.hari < 16 || !pnJoko || pnJoko.peta !== g.peta) {
      return <div className="sh-panel-isi"><h3>Bank Sampah Pak Joko</h3><p>{g.hari < 16 ? `[Kunci] Bank Sampah terkunci. Peresmian hari 16, sekarang hari ${g.hari}. Sambil menunggu, kumpulkan botol, kaleng, dan kardus di tas.` : '[!] Pak Joko sedang tidak di bank sampah. Datang pada jam sekolah.'}</p><button type="button" className="sh-btn sh-utama" onClick={() => setPanel(null)}>Kembali</button></div>
    }
    const bisaJual = Object.entries(g.inv).filter(([id, n]) => n > 0 && ITEM[id]?.jualBank)
    const harga = (id: string) => Math.max(50, Math.round(((ITEM[id].jualBank ?? 0) * (g.hargaMult[id] ?? 1)) / 50) * 50)
    const total = bisaJual.reduce((sum, [id, n]) => sum + harga(id) * n, 0)
    const totalItem = bisaJual.reduce((sum, [, n]) => sum + n, 0)
    const setor = (keTabungan: boolean) => {
      if (!totalItem) { beriToast('Tidak ada sampah daur ulang di tas. Residu tidak diterima bank sampah.'); return }
      ubah((s) => {
        for (const [id, n] of bisaJual) tambahItem(s, id, -n)
        if (keTabungan) s.tabungan += total; else s.rp += total
        s.dana += Math.floor((total * 0.1) / 100) * 100
        s.counters.jualBankTotal = (s.counters.jualBankTotal ?? 0) + totalItem
        if (!s.setoranHari.includes(s.hari)) s.setoranHari.push(s.hari)
        catatTantangan(s, 'pilah', totalItem)
        catat(s, keTabungan ? 'Setor bank sampah ke tabungan' : 'Setor bank sampah tunai', total)
        majuWaktu(s, 10)
      }, `Setor ${totalItem} item senilai ${fmtRp(total)}${keTabungan ? ' ke Tabungan Hijau' : ' tunai'}. Sepuluh persen nilai masuk Dana Hijau dari bank.`)
      sfx('timbang')
      setPanel(null)
    }
    return (
      <div className="sh-panel-isi">
        <h3>Bank Sampah Pak Joko</h3>
        <KedaiHidup jenis="bank" cuaca={g.cuaca} menit={g.menit} kurangiGerakan={pengaturan.kurangiGerakan} beriToast={beriToast} />
        <p className="sh-kecil">Tabungan Hijau {fmtRp(g.tabungan)} · Setor pada {g.setoranHari.length} hari berbeda · Harga berubah tiap Senin</p>
        <ul className="sh-daftar">
          {Object.entries(ITEM).filter(([, d]) => d.jualBank).map(([id, d]) => (
            <li key={id}><span className="sh-item-baris"><IkonItem id={id} ukuran={40} label={d.nama} /><span>{d.nama} (punya {g.inv[id] ?? 0})</span></span><strong>{fmtRp(harga(id))}{(g.hargaMult[id] ?? 1) > 1 ? ' naik +10%' : (g.hargaMult[id] ?? 1) < 1 ? ' turun -10%' : ' tetap'}</strong></li>
          ))}
        </ul>
        <p>Total setor sekarang: <strong>{fmtRp(total)}</strong> dari {totalItem} item. Residu (sachet, sedotan, tisu) tidak diterima. B3 masuk Kotak B3.</p>
        <div className="sh-baris-btn">
          <button type="button" className="sh-btn sh-utama" onClick={() => setor(true)}>Setor ke Tabungan</button>
          <button type="button" className="sh-btn" onClick={() => setor(false)}>Setor Tunai</button>
          <button type="button" className="sh-btn" onClick={() => {
            if (g.tabungan <= 0) { beriToast('Tabungan kosong.'); return }
            ubah((s) => { s.rp += s.tabungan; catat(s, 'Tarik Tabungan Hijau', s.tabungan); s.tabungan = 0 }, 'Tabungan Hijau ditarik tunai.')
          }}>Tarik Tabungan</button>
        </div>
      </div>
    )
  }

  function panelDialog() {
    const npc = npcById(npcAktif ?? '')
    if (!npc) return <p>Tokoh tidak ditemukan.</p>
    const rel = g.rel[npc.id] ?? 0
    const h = hati(g, npc.id)
    const baris = npc.sapa[(g.hari + (g.counters[`talk_${npc.id}`] ?? 0)) % npc.sapa.length]
    const cerita = CERITA_SAHABAT[npc.id]?.find((c) => h >= c.hati && !g.flags[`cerita_${npc.id}_${c.hati}`])
    const kunciCerita = cerita ? `${npc.id}_${cerita.hati}` : ''
    const ngobrol = () => {
      ubah((s) => {
        s.counters[`talk_${npc.id}`] = (s.counters[`talk_${npc.id}`] ?? 0) + 1
        if (!s.talked.includes(npc.id)) { s.talked.push(npc.id); s.rel[npc.id] = clamp((s.rel[npc.id] ?? 0) + 3) }
        majuWaktu(s, 5)
      })
    }
    const komentarAcc = Object.entries(KOMENTAR_AKSESORI).find(
      ([accId, k]) => k.npc === npc.id && Object.values(g.acc).includes(accId) && !g.flags[`komentar_${accId}`])
    const ekspresi: Ekspresi = reaksiNpc && reaksiNpc.npc === npc.id ? reaksiNpc.ekspresi
      : cerita ? 'senang'
      : g.cuaca === 'hujan' && (npc.id === 'bimo' || npc.id === 'bu_tini') ? 'khawatir'
      : rel >= 60 ? 'senang' : rel < 10 && g.hari > 3 ? 'sedih' : 'netral'
    const bereaksi = (eks: Ekspresi, teks: string) => {
      const simbol = eks === 'senang' ? '♥' : eks === 'marah' || eks === 'terkejut' ? '!' : eks === 'kesal' ? '?' : '…'
      setReaksiNpc({ npc: npc.id, ekspresi: eks, simbol, n: Date.now() })
      setResponsDialog(teks)
    }
    const posisiKini = posisiNpc(npc.id, g.hari, g.menit, g.modeBebas)
    if (!posisiKini || posisiKini.peta !== g.peta) {
      return (
        <div className="sh-panel-isi">
          <h3>{npc.nama}</h3>
          <p>{npc.nama} sedang tidak ada di {PETA[g.peta].nama} pukul {fmtJam(g.menit)}.
            {posisiKini ? ` Beliau sedang di ${PETA[posisiKini.peta].nama}.` : ' Beliau sedang tidak di sekolah.'}
            Temui saat beliau hadir di peta yang sama.</p>
          <button type="button" className="sh-btn sh-utama" onClick={() => setPanel(null)}>Kembali</button>
        </div>
      )
    }
    return (
      <div className="sh-panel-isi">
        <div className="sh-dialog-kepala">
          <PotretNpc npc={npc} ekspresi={ekspresi} />
          <div><h3>{npc.nama}</h3><p className="sh-kecil">{npc.peran} · Hati {h} · Relasi {rel}/100</p>
            <p className="sh-kecil">{posisiKini ? `Sedang di ${PETA[posisiKini.peta].nama}` : 'Sedang tidak di sekolah'} · {fmtJam(g.menit)} · {g.cuaca}</p></div>
        </div>
        <AdeganTokoh g={g} aksi="dialog" npcId={npc.id} npcWarna={npc.warna} npcHijab={npc.hijab} npcNama={npc.nama} npcEkspresi={ekspresi} label={`${g.nama || 'Kamu'} berbicara berhadapan dengan ${npc.nama}`} kurangiGerakan={pengaturan.kurangiGerakan} />
        <p className="sh-dialog-teks">{baris}</p>
        <p className="sh-kecil">{kalimatCuacaNpc(npc.id, g.cuaca)}</p>
        {responsDialog && <p className="sh-jelas">{responsDialog}</p>}
        {komentarAcc && (
          <div className="sh-jelas">
            <p>{npc.nama}: {komentarAcc[1].teks}</p>
            <button type="button" className="sh-btn sh-kecil-btn" onClick={() => {
              ubah((s) => {
                s.flags[`komentar_${komentarAcc[0]}`] = true
                s.rel[npc.id] = clamp((s.rel[npc.id] ?? 0) + 2)
              }, `Komentar ${npc.nama} soal aksesori ${namaAcc(komentarAcc[0])}. Relasi +2.`)
            }}>Terima kasih</button>
          </div>
        )}
        {cerita && (
          <div className="sh-jelas">
            <strong>Cerita Sahabat hati {cerita.hati}: {cerita.judul}</strong>
            {cerita.baris.slice(0, ceritaLangkah + 1).map((b, i) => (
              <p key={i}><strong>{b.startsWith('K:') ? (g.nama || 'Kamu') : npc.nama}:</strong> {b.slice(3)}</p>
            ))}
            {ceritaLangkah < cerita.baris.length - 1 && (
              <button type="button" className="sh-btn sh-utama" onClick={() => {
                if (kunciCerita !== ceritaKey) { setCeritaKey(kunciCerita); setCeritaLangkah(1); setPilihanCerita(null) }
                else setCeritaLangkah(ceritaLangkah + 1)
                sfx('blip', NADA_NPC[npc.id] ?? 660)
              }}>Lanjut cerita</button>
            )}
            {ceritaLangkah >= cerita.baris.length - 1 && pilihanCerita === null && (
              <div className="sh-menu-grid">
                {cerita.pilihan.map((p, i) => (
                  <button key={i} type="button" className="sh-btn" onClick={() => { setPilihanCerita(i); setReaksiNpc({ npc: npc.id, ekspresi: p.rel >= 0 ? 'senang' : 'sedih', simbol: p.rel >= 0 ? '♥' : '…', n: Date.now() }) }}>{p.teks}</button>
                ))}
              </div>
            )}
            {pilihanCerita !== null && (
              <>
                <p>{cerita.pilihan[pilihanCerita].balas}</p>
                <button type="button" className="sh-btn sh-utama" onClick={() => {
                  const p = cerita.pilihan[pilihanCerita]
                  ubah((s) => {
                    s.flags[`cerita_${npc.id}_${cerita.hati}`] = true
                    s.rel[npc.id] = clamp((s.rel[npc.id] ?? 0) + 5 + p.rel)
                    s.mood = clamp(s.mood + p.mood); majuWaktu(s, 20)
                    if (npc.id === 'nadia' && cerita.hati === 6 && !s.flags.hibahOsis) { s.flags.hibahOsis = true; s.dana += 100000 }
                    if (npc.id === 'ayu' && cerita.hati === 3 && !s.ownedAcc.includes('plester_pipi')) s.ownedAcc.push('plester_pipi')
                    if (npc.id === 'bimo' && cerita.hati === 9) s.flags.bimo_berubah = true
                  }, `Cerita ${cerita.judul} selesai. Relasi naik.`)
                  setCeritaLangkah(0); setPilihanCerita(null); setCeritaKey('')
                  sfx('sukses')
                }}>Selesai cerita</button>
              </>
            )}
          </div>
        )}
        <div className="sh-menu-grid">
          <button type="button" className="sh-btn" onClick={() => { ngobrol(); bereaksi('senang', `${npc.nama} tersenyum sambil bercerita.`); sfx('blip', NADA_NPC[npc.id] ?? 660) }}>Ngobrol{g.talked.includes(npc.id) ? '' : ' (relasi +3 hari ini)'}</button>
          <button type="button" className="sh-btn" disabled={g.counters[`setuju_${npc.id}`] === g.hari} onClick={() => {
            bereaksi('senang', `${npc.nama} tersenyum: Senang kamu setuju. Tim hijau butuh orang seperti kamu.`)
            ubah((s) => { s.counters[`setuju_${npc.id}`] = s.hari; s.mood = clamp(s.mood + 1); majuWaktu(s, 2) })
          }}>Setuju dan dukung{g.counters[`setuju_${npc.id}`] === g.hari ? ' (sudah hari ini)' : ''}</button>
          <button type="button" className="sh-btn" disabled={g.counters[`tanya_${npc.id}`] === g.hari} onClick={() => {
            bereaksi('terkejut', `${npc.nama} menjelaskan lebih jauh soal ${tujuan(g).toLowerCase()}`)
            ubah((s) => { s.counters[`tanya_${npc.id}`] = s.hari; s.pk = clamp(s.pk + 1); majuWaktu(s, 5) })
          }}>Tanya soal tujuan tim{g.counters[`tanya_${npc.id}`] === g.hari ? ' (sudah hari ini)' : ''}</button>
          <button type="button" className="sh-btn" onClick={() => {
            const kabar = g.cuaca === 'hujan'
              ? (npc.id === 'bimo' || npc.id === 'bu_tini' ? ['khawatir', `${npc.nama} khawatir: Hujan begini, saluran dan kebun harus dicek.`] : ['sedih', `${npc.nama} menghela napas: Hujan, jemuran dan sepatu basah semua.`])
              : rel >= 60 ? ['senang', `${npc.nama} ceria: Kabarku baik, apalagi tim kita makin kompak.`]
              : rel < 10 ? ['sedih', `${npc.nama} pelan: Biasa saja. Kita jarang ngobrol ya.`]
              : ['netral', `${npc.nama}: Kabarku baik. Hari ${g.hari}, ${g.cuaca}, tetap semangat.`]
            bereaksi(kabar[0] as Ekspresi, kabar[1]); sfx('blip', NADA_NPC[npc.id] ?? 660)
          }}>Tanya kabar</button>
          <button type="button" className="sh-btn" disabled={g.counters[`canda_${npc.id}`] === g.hari} onClick={() => {
            const serius = npc.id === 'pak_kepsek' || npc.id === 'bu_sulastri' || npc.id === 'bu_ratna'
            ubah((st) => { st.counters[`canda_${npc.id}`] = st.hari; if (!serius) st.mood = clamp(st.mood + 1); majuWaktu(st, 2) })
            if (serius) { bereaksi('kesal', `${npc.nama} menatap datar: Bercandanya nanti dulu, fokus ke tugas hijau kita.`); sfx('error') }
            else { bereaksi('senang', `${npc.nama} tertawa: Hahaha, bisa saja kamu. Mood +1.`); sfx('sukses') }
          }}>Bercanda{g.counters[`canda_${npc.id}`] === g.hari ? ' (sudah hari ini)' : ''}</button>
          <button type="button" className="sh-btn" disabled={g.counters[`puji_${npc.id}`] === g.hari} onClick={() => {
            ubah((st) => { st.counters[`puji_${npc.id}`] = st.hari; st.rel[npc.id] = clamp((st.rel[npc.id] ?? 0) + 1); majuWaktu(st, 2) })
            bereaksi('senang', `${npc.nama} tersipu senang: Makasih ya, kamu juga hebat. Relasi +1.`); sfx('sukses')
          }}>Puji{g.counters[`puji_${npc.id}`] === g.hari ? ' (sudah hari ini)' : ''}</button>
          <button type="button" className="sh-btn" onClick={() => {
            const tips = g.energi < 35 ? 'Energimu rendah. Makan di kantin atau duduk istirahat dulu.'
              : g.cuaca === 'hujan' ? 'Hujan: cek saluran, tong, dan kebun. Sampah basah cepat bau.'
              : `Fokus hari ini: ${tujuan(g)} Cek Jurnal untuk syarat lengkapnya.`
            bereaksi('terkejut', `${npc.nama} memberi tips: ${tips}`); sfx('blip', 880)
          }}>Minta tips</button>
          <button type="button" className="sh-btn" onClick={() => setPanel('hadiah')}>Beri hadiah</button>
          {dow === 5 && npc.sahabat && (
            <button type="button" className="sh-btn" onClick={() => {
              if (rel < 10) { beriToast('Jalan-jalan Sabtu butuh relasi minimal 10.'); return }
              if (g.flags.jalanSabtu === true) { beriToast('Sudah jalan-jalan Sabtu ini.'); return }
              ubah((s) => { s.flags.jalanSabtu = true; s.rel[npc.id] = clamp((s.rel[npc.id] ?? 0) + 6); s.mood = clamp(s.mood + 6); s.energi -= 6; majuWaktu(s, 120) }, `Jalan-jalan Sabtu bersama ${npc.nama} ke taman kota. Relasi +6, Mood +6.`)
              setPanel(null)
            }}>Jalan-jalan Sabtu (2 jam)</button>
          )}
          {npc.id === 'sari' && !g.flags.sq_tumbler_sari && (
            <button type="button" className="sh-btn sh-utama" onClick={() => {
              if ((g.inv.tumbler ?? 0) < 2 && g.rp < 25000) { beriToast('Sari butuh tumbler. Beli di koperasi Rp 25.000 atau bawa tumbler cadangan.'); return }
              ubah((s) => {
                if ((s.inv.tumbler ?? 0) >= 2) tambahItem(s, 'tumbler', -1)
                else { s.rp -= 25000; catat(s, 'Tumbler untuk Sari', -25000) }
                s.flags.sq_tumbler_sari = true
                s.rel.sari = clamp((s.rel.sari ?? 0) + 8); majuWaktu(s, 15)
              }, 'Sari menerima tumbler dengan senang. Misi Tumbler untuk Sari selesai.')
            }}>Beri Sari tumbler</button>
          )}
          {npc.id === 'bu_tini' && (
            <button type="button" className="sh-btn" disabled={g.counters.tunjukPlastikHari === g.hari} onClick={() => {
              const plastik = (g.inv.botol_plastik ?? 0) + (g.inv.gelas_plastik ?? 0)
              ubah((s) => { s.counters.tunjukPlastikHari = s.hari; s.counters.plastikDitunjuk = Math.max(s.counters.plastikDitunjuk ?? 0, plastik + (s.counters.pungutPlastik ?? 0)); majuWaktu(s, 10) },
                plastik >= 10 ? 'Bu Tini melihat tumpukan plastik kantin dan mulai setuju gelas pakai ulang.' : `Kamu menunjukkan ${plastik} sampah plastik. Kumpulkan sampai 10 untuk meyakinkan Bu Tini.`)
            }}>Tunjukkan sampah plastik kantin</button>
          )}
          {npc.id === 'pak_kepsek' && (
            <button type="button" className="sh-btn sh-utama" onClick={() => {
              const siap = MILESTONE.filter((m) => m.id.startsWith('kb_') && !g.ms.includes(m.id) && g.hari >= m.bukaHari && syaratMilestone(g, m.id))
              if (!siap.length) { beriToast('Belum ada kebijakan yang syaratnya terpenuhi. Cek Jurnal Misi.'); return }
              ubah((s) => { s.flags.sahkanHariIni = true; majuWaktu(s, 15) }, `Pak Kepsek mengesahkan: ${siap.map((m) => m.judul).join(', ')}.`)
            }}>Minta pengesahan kebijakan</button>
          )}
          {npc.id === 'pak_joko' && !g.keyItems.includes('kunci_rumah_kaca_b') && (
            <button type="button" className="sh-btn" onClick={() => {
              if (!(g.inv.bandul_timbangan ?? 0)) { beriToast('Bandul timbangan Pak Joko ternyata potongan kunci B. Tukar dengan Bandul Timbangan baru dari koperasi.'); return }
              ubah((s) => { tambahItem(s, 'bandul_timbangan', -1); s.keyItems.push('kunci_rumah_kaca_b'); majuWaktu(s, 15) }, 'Pak Joko tertawa: bandulnya memang kunci B rumah kaca. Kamu mendapat kunci B.')
            }}>Tukar bandul timbangan</button>
          )}
          {(npc.id === 'pak_joko' || npc.id === 'pak_sarpras') && dow === 5 && (
            <button type="button" className="sh-btn sh-utama" disabled={g.counters.kerjaBaktiHari === g.hari} onClick={() => {
              ubah((s) => {
                s.counters.kerjaBaktiHari = s.hari
                s.counters.kerjaBakti = (s.counters.kerjaBakti ?? 0) + 1
                s.kp = clamp(s.kp + 2); s.energi -= 10; beriPh(s, 5)
                s.rel[npc.id] = clamp((s.rel[npc.id] ?? 0) + 3)
                s.counters.pungutTotal = (s.counters.pungutTotal ?? 0) + 4
                majuWaktu(s, 60)
              }, `Kerja bakti warga bersama ${npc.nama} selesai (total ${g.counters.kerjaBakti ?? 0} kali sebelumnya). Kepedulian +2, +5 PH.`)
              sfx('sukses')
            }}>Ikut kerja bakti warga Sabtu (1 jam){g.counters.kerjaBaktiHari === g.hari ? ' — sudah hari ini' : ''}</button>
          )}
          {npc.id === 'bu_sulastri' && g.hari === 32 && (
            <button type="button" className="sh-btn sh-utama" onClick={() => setPanel('penilaian')}>Mulai Hari Penilaian (4 pos)</button>
          )}
          {npc.id === 'bu_sulastri' && g.hari >= 33 && g.endingTier === null && !g.modeBebas && (
            <button type="button" className="sh-btn sh-utama" onClick={() => setPanel('ending')}>Dengar pengumuman hasil</button>
          )}
          {npc.id === 'raka' && hati(g, 'raka') >= 6 && (
            <button type="button" className="sh-btn" disabled={g.counters.ploggingHari === g.hari} onClick={() => {
              ubah((s) => {
                s.counters.ploggingHari = s.hari
                s.counters.pungutTotal = (s.counters.pungutTotal ?? 0) + 3
                tambahItem(s, 'botol_plastik', 1); tambahItem(s, 'daun_kering', 1); tambahItem(s, 'kertas_bekas', 1)
                s.mood = clamp(s.mood + 4); s.energi -= 3; majuWaktu(s, 20)
              }, 'Plogging bareng Raka: 3 sampah terpungut. Besok bisa lagi.')
              setPanel(null)
            }}>Plogging bareng Raka</button>
          )}
        </div>
      </div>
    )
  }

  function panelHadiah() {
    const npc = npcById(npcAktif ?? '')
    if (!npc) return null
    const pnHadiah = posisiNpc(npc.id, g.hari, g.menit, g.modeBebas)
    if (!pnHadiah || pnHadiah.peta !== g.peta) {
      return (
        <div className="sh-panel-isi">
          <h3>Beri hadiah ke {npc.nama}</h3>
          <p>{npc.nama} sedang tidak ada di {PETA[g.peta].nama}. Hadiah diberikan langsung saat bertemu.</p>
          <button type="button" className="sh-btn sh-utama" onClick={() => setPanel(null)}>Kembali</button>
        </div>
      )
    }
    const entri = Object.entries(g.inv).filter(([, n]) => n > 0)
    return (
      <div className="sh-panel-isi">
        <h3>Beri hadiah ke {npc.nama}</h3>
        <p className="sh-kecil">Satu hadiah per tokoh per hari. Yang disukai +8, biasa +3, tidak disukai -4.</p>
        {g.gifted.includes(npc.id) && <p>Sudah memberi hadiah ke {npc.nama} hari ini.</p>}
        <ul className="sh-daftar">
          {entri.map(([id, n]) => (
            <li key={id}><span className="sh-item-baris"><IkonItem id={id} ukuran={40} label={namaItem(id)} /><span>{namaItem(id)} x{n}</span></span>
              <button type="button" className="sh-btn sh-kecil-btn" disabled={g.gifted.includes(npc.id)} onClick={() => {
                const delta = npc.suka.includes(id) ? 8 : npc.tidakSuka.includes(id) ? -4 : 3
                ubah((s) => {
                  tambahItem(s, id, -1)
                  s.gifted.push(npc.id)
                  s.rel[npc.id] = clamp((s.rel[npc.id] ?? 0) + delta)
                  if (npc.id === 'raka' && id === 'gorengan') s.counters.hadiahGorenganRaka = 1
                  majuWaktu(s, 5)
                }, delta > 0 ? `${npc.nama} senang menerima ${namaItem(id)}. Relasi +${delta}.` : `${npc.nama} kurang suka ${namaItem(id)}. Relasi ${delta}.`)
                setReaksiNpc({ npc: npc.id, ekspresi: delta >= 8 ? 'terkejut' : delta > 0 ? 'senang' : 'kesal', simbol: delta > 0 ? '♥' : '?', n: Date.now() })
                setResponsDialog(delta >= 8 ? `${npc.nama} terkejut senang: Wah, ini kesukaanku. Makasih banyak.` : delta > 0 ? `${npc.nama} tersenyum: Makasih ya.` : `${npc.nama} kesal pelan: Hmm, ini bukan seleraku.`)
                setPanel('dialog')
              }}>Beri</button></li>
          ))}
          {entri.length === 0 && <li><span>Tas kosong.</span></li>}
        </ul>
        <button type="button" className="sh-btn" onClick={() => setPanel('dialog')}>Kembali</button>
      </div>
    )
  }

  function panelPetak() {
    const plot = g.plots.find((p) => p.id === petakAktif)
    if (!plot) return null
    const matang = plot.crop && plot.tumbuh >= plot.butuh
    return (
      <div className="sh-panel-isi">
        <h3>Petak {plot.tipe} {plot.id}</h3>
        {plot.crop
          ? <p>{TANAMAN[plot.crop]?.nama} tumbuh {plot.tumbuh}/{plot.butuh} hari{plot.kompos ? ', sudah diberi kompos' : ''}{plot.unggul ? ', bibit unggul' : ''}. {matang ? 'Siap panen.' : plot.siramHari === g.hari ? 'Sudah disiram hari ini.' : 'Belum disiram hari ini.'}</p>
          : <p>Petak kosong. Pilih bibit untuk ditanam.</p>}
        {!plot.crop && (
          <ul className="sh-daftar">
            {Object.entries(TANAMAN).filter(([, t]) => t.boleh.includes(plot.tipe)).map(([id, t]) => {
              const bibit = `bibit_${id}`
              return (
                <li key={id}><span>{t.nama} · {t.hari} hari · hasil {t.hasil} · jual kantin {fmtRp(t.jualKantin)} (bibit punya {g.inv[bibit] ?? 0})</span>
                  <button type="button" className="sh-btn sh-kecil-btn" onClick={() => {
                    if (!(g.inv[bibit] ?? 0) && !(g.inv.bibit_unggul ?? 0)) { beriToast(`Butuh ${namaItem(bibit)}. Beli di koperasi.`); return }
                    if (plot.tipe === 'hidro' && !(g.inv.nutrisi_ab ?? 0)) { beriToast('Petak hidro butuh 1 Nutrisi AB per penanaman.'); return }
                    ubah((s) => {
                      const p = s.plots.find((q) => q.id === plot.id)
                      if (!p) return
                      const unggul = !(s.inv[bibit] ?? 0)
                      tambahItem(s, unggul ? 'bibit_unggul' : bibit, -1)
                      if (plot.tipe === 'hidro') tambahItem(s, 'nutrisi_ab', -1)
                      p.crop = id; p.tumbuh = 0; p.kompos = false; p.unggul = unggul; p.kering = 0
                      p.butuh = Math.max(2, t.hari - (hati(s, 'sari') >= 6 ? 1 : 0) - (plot.tipe === 'kaca' ? 1 : 0))
                      s.counters.tanamTotal = (s.counters.tanamTotal ?? 0) + 1
                      majuWaktu(s, 3); s.energi -= 2
                    }, `${t.nama} ditanam${plot.tipe === 'hidro' ? ' di hidroponik' : ''}. Siram tiap hari.`)
                    setPanel(null)
                  }}>Tanam</button></li>
              )
            })}
          </ul>
        )}
        {plot.crop && (
          <div className="sh-baris-btn">
            <button type="button" className="sh-btn" onClick={() => {
              ubah((s) => {
                const p = s.plots.find((q) => q.id === plot.id)
                if (!p) return
                if (p.siramHari !== s.hari) {
                  s.counters.siramTotal = (s.counters.siramTotal ?? 0) + 1
                  if (s.counters.siramHariTerakhir !== s.hari) {
                    s.counters.siramHariBerbeda = (s.counters.siramHariBerbeda ?? 0) + 1
                    s.counters.siramHariTerakhir = s.hari
                  }
                }
                p.siramHari = s.hari; catatTantangan(s, 'kebun'); majuWaktu(s, 3); s.energi -= 2
              }, 'Petak disiram dengan gembor.'); sfx('siram')
              setPanel(null)
            }}>Siram</button>
            <button type="button" className="sh-btn" disabled={plot.kompos} onClick={() => {
              if (!(g.inv.kompos ?? 0)) { beriToast('Butuh Kompos. Racik di komposter atau beli di koperasi.'); return }
              ubah((s) => {
                const p = s.plots.find((q) => q.id === plot.id)
                if (!p) return
                tambahItem(s, 'kompos', -1); p.kompos = true; p.tumbuh += 1
                s.counters.komposDipakai = (s.counters.komposDipakai ?? 0) + 1
                majuWaktu(s, 3)
              }, 'Kompos diberikan: tumbuh lebih cepat, hasil +1.')
              setPanel(null)
            }}>Beri kompos</button>
            <button type="button" className="sh-btn sh-utama" disabled={!matang} onClick={() => {
              const t = TANAMAN[plot.crop as string]
              let hasil = t.hasil + (plot.kompos ? 1 : 0) + (hati(g, 'sari') >= 9 ? 1 : 0)
              if (plot.unggul) hasil = Math.ceil(hasil * 1.5)
              ubah((s) => {
                const p = s.plots.find((q) => q.id === plot.id)
                if (!p || !p.crop) return
                tambahItem(s, p.crop, hasil)
                s.counters.panenTotal = (s.counters.panenTotal ?? 0) + 1
                catatTantangan(s, 'kebun')
                if (p.tipe === 'hidro') s.counters.hidroPanen = (s.counters.hidroPanen ?? 0) + 1
                p.crop = null; p.tumbuh = 0; p.kompos = false; p.unggul = false
                majuWaktu(s, 3); s.energi -= 2
              }, `Panen ${hasil} ${t.nama}. Jual ke kantin lewat koperasi atau bazar Sabtu.`)
              setPanel(null)
            }}>Panen{matang ? '' : ' (belum matang)'}</button>
          </div>
        )}
      </div>
    )
  }

  function panelTong() {
    const bakObj = objAktif?.id.replace('tong_', '')
    const entri = Object.entries(g.inv).filter(([id, n]) => n > 0 && ITEM[id]?.bak)
    if (g.fac.sr_tong_terpilah.status !== 'selesai') {
      return (
        <div className="sh-panel-isi">
          <h3>Tong Campur</h3>
          <p className="sh-jelas">
            Sekolah belum punya tong terpilah. Tong campur ini mencampur semua sampah,
            jadi tidak ada Poin Hijau dari membuang di sini. Tong lima bak muncul di halaman,
            kantin, dan koridor setelah fasilitas Tong Terpilah dibangun dari Papan Rencana
            sekretariat mulai hari 22. Sementara itu, pilah lewat mini-game Pilah Sampah
            dan setor daur ulang ke bank sampah mulai hari 16.
          </p>
          <div className="sh-tong-baris">
            {BAK.map((b) => (
              <div key={b.id} className="sh-tong-btn" style={{ background: b.warna, opacity: 0.55 }}>
                <IkonItem id={`tong_${b.id}`} ukuran={34} label={`Tong ${b.nama}`} /><strong>{b.huruf}</strong><span>{b.nama}</span><small>{b.isi}</small>
              </div>
            ))}
          </div>
          <p className="sh-kecil">Skema tong di sekolah fiksi ini nanti: hijau Organik, kuning Anorganik (plastik), biru Kertas, abu Residu, merah B3.</p>
          <ul className="sh-daftar">
            {entri.map(([id, n]) => (
              <li key={id}><span className="sh-item-baris"><IkonItem id={id} ukuran={40} label={namaItem(id)} /><span>{namaItem(id)} x{n}</span></span>
                <button type="button" className="sh-btn sh-kecil-btn" onClick={() => {
                  ubah((s) => { tambahItem(s, id, -1); s.counters.sampahCampur = (s.counters.sampahCampur ?? 0) + 1; majuWaktu(s, 2) },
                    `${namaItem(id)} dibuang ke tong campur tanpa PH. Simpan daur ulang untuk bank sampah lebih menguntungkan.`)
                }}>Buang campur</button></li>
            ))}
            {entri.length === 0 && <li><span>Tidak ada sampah di tas.</span></li>}
          </ul>
          <button type="button" className="sh-btn sh-utama" onClick={() => setPanel('pilah')}>Latihan mini-game Pilah Sampah</button>
        </div>
      )
    }
    return (
      <div className="sh-panel-isi">
        <h3>Tong Lima Bak {NAMA_SEKOLAH}</h3>
        <div className="sh-tong-baris">
          {BAK.map((b) => (
            <div key={b.id} className="sh-tong-btn" style={{ background: b.warna }}>
              <IkonItem id={`tong_${b.id}`} ukuran={34} label={`Tong ${b.nama}`} /><strong>{b.huruf}</strong><span>{b.nama}</span><small>{b.isi}</small>
            </div>
          ))}
        </div>
        <p className="sh-kecil">Pilih item dari tas untuk dimasukkan ke tong yang benar. Benar +1 PH. Plastik masuk Anorganik kuning.</p>
        <ul className="sh-daftar">
          {entri.map(([id, n]) => (
            <li key={id}><span className="sh-item-baris"><IkonItem id={id} ukuran={40} label={namaItem(id)} /><span>{namaItem(id)} x{n}</span></span>
              <span className="sh-baris-btn">
                {BAK.map((b) => (
                  <button key={b.id} type="button" className="sh-btn sh-kecil-btn" style={{ borderColor: b.warna }}
                    aria-label={`Masukkan ${namaItem(id)} ke tong ${b.nama}`}
                    onClick={() => {
                      if (ITEM[id].bak !== b.id) {
                        ubah((s) => {
                          tambahItem(s, id, -1); majuWaktu(s, 2)
                          s.counters.salahTong = (s.counters.salahTong ?? 0) + 1
                        }, `${namaItem(id)} masuk tong ${b.nama}. Sepertinya kurang tepat, tidak ada Poin Hijau. Ingat skema lima bak sebelum membuang.`)
                        sfx('error')
                        return
                      }
                      ubah((s) => {
                        tambahItem(s, id, -1); beriPh(s, 1); majuWaktu(s, 2)
                        s.counters.pilahBenarTotal = (s.counters.pilahBenarTotal ?? 0) + 1
                        catatTantangan(s, 'pilah')
                      }, `${namaItem(id)} masuk tong ${b.nama} yang benar. +1 PH.`)
                    }}>{b.huruf}</button>
                ))}
              </span></li>
          ))}
          {entri.length === 0 && <li><span>Tidak ada sampah di tas. Pungut sampah berserakan di halaman, kantin, kelas, dan kebun.</span></li>}
        </ul>
        {bakObj && <p className="sh-kecil">Kamu berdiri di dekat tong {bakObj}.</p>}
      </div>
    )
  }

  function panelRencana() {
    return (
      <div className="sh-panel-isi">
        <h3>Papan Rencana Sarana Hijau</h3>
        <p className="sh-kecil">Dana Hijau {fmtRp(g.dana)} · Uang pribadi {fmtRp(g.rp)} · Aktif mulai hari 22, selesai sebelum hari 32</p>
        <ul className="sh-daftar">
          {Object.entries(FASILITAS).map(([id, f]) => {
            const m = MILESTONE.find((x) => x.id === id)
            const status = g.fac[id].status
            const biaya = id === 'sr_lampu_led' && hati(g, 'kevin') >= 6 ? 400000 : f.biaya
            const syaratOk = (!f.syaratMs || g.ms.includes(f.syaratMs)) && (!f.syaratFac || g.fac[f.syaratFac].status === 'selesai')
            const alasan = g.hari < 22 ? 'Papan aktif hari 22'
              : status !== 'belum' ? status === 'selesai' ? 'Sudah selesai' : `Sedang dibangun, selesai hari ${g.fac[id].selesaiHari}`
              : !syaratOk ? `Prasyarat belum terpenuhi (${f.syaratMs ?? f.syaratFac})`
              : g.hari + f.hari > 32 ? 'Tidak sempat selesai sebelum penilaian'
              : g.dana + g.rp < biaya ? 'Dana dan patungan belum cukup'
              : ''
            return (
              <li key={id}>
                <span><strong>{m?.judul}</strong> · {fmtRp(biaya)} · {f.hari} hari<br /><small>{alasan || 'Siap dibangun dari Dana Hijau, kekurangan ditutup patungan pribadi'}</small></span>
                <button type="button" className="sh-btn sh-kecil-btn" disabled={!!alasan} onClick={() => {
                  ubah((s) => {
                    const dariDana = Math.min(s.dana, biaya)
                    s.dana -= dariDana
                    s.rp -= biaya - dariDana
                    s.fac[id] = { status: 'bangun', selesaiHari: s.hari + f.hari }
                    catat(s, `Bangun ${m?.judul}`, -(biaya - dariDana))
                    majuWaktu(s, 15)
                  }, `${m?.judul} mulai dibangun, selesai hari ${g.hari + f.hari}.`)
                }}>Bangun</button>
              </li>
            )
          })}
        </ul>
      </div>
    )
  }

  function panelKerajinan() {
    return (
      <div className="sh-panel-isi">
        <h3>Rak Kerajinan</h3>
        <ul className="sh-daftar">
          {RESEP.map((r) => {
            const bahan = Object.entries(r.bahan)
            const cukup = bahan.every(([id, n]) => (g.inv[id] ?? 0) >= (r.id === 'poster_kampanye' && hati(g, 'ayu') >= 6 ? 1 : n))
            return (
              <li key={r.id}>
                <span className="sh-item-baris"><IkonItem id={r.hasil.replace('acc:','')} ukuran={40} label={r.nama} /><span><strong>{r.nama}</strong> · {r.menit} menit<br />
                  <small>{bahan.map(([id, n]) => `${namaItem(id)} ${g.inv[id] ?? 0}/${n}`).join(' · ')}</small></span></span>
                <button type="button" className="sh-btn sh-kecil-btn" disabled={!cukup} onClick={() => {
                  ubah((s) => {
                    for (const [id, n] of bahan) tambahItem(s, id, -(r.id === 'poster_kampanye' && hati(s, 'ayu') >= 6 ? 1 : n))
                    if (r.hasil.startsWith('acc:')) {
                      const accId = r.hasil.slice(4)
                      if (!s.ownedAcc.includes(accId)) s.ownedAcc.push(accId)
                    } else tambahItem(s, r.hasil, 1)
                    if (r.id === 'poster_kampanye') s.counters.posterDibuat = (s.counters.posterDibuat ?? 0) + 1
                    s.counters.craftTotal = (s.counters.craftTotal ?? 0) + 1
                    s.kr = clamp(s.kr + 1); s.energi -= 5; majuWaktu(s, r.menit)
                  }, `${r.nama} selesai dibuat. Kreativitas +1.`)
                }}>Buat</button>
              </li>
            )
          })}
        </ul>
        <p className="sh-kecil">Kompos dibuat lewat komposter di kebun: 4 sampah organik, mini-game Racik Kompos, siap 2 hari.</p>
      </div>
    )
  }

  function panelAksesori() {
    const slotNama: Record<SlotAcc, string> = { kepala: 'Kepala', wajah: 'Wajah', leher: 'Leher', bahu: 'Bahu', depan: 'Depan', belakang: 'Belakang', pinggang: 'Pinggang' }
    const kategori = kategoriPakaian(g.gender, g.look.hijab)
    const katalog = PAKAIAN.filter((p) => p.kategori === kategori)
    const gantiHijab = (pakai: boolean) => {
      ubah((st) => {
        st.look.hijab = pakai
        // Pakaian ikut kategori baru, gaya yang sama dipertahankan
        // (seragam_siswi <-> seragam_siswi_hijab, dst).
        const calon = pakai ? `${st.look.pakaian}_hijab` : st.look.pakaian.replace(/_hijab$/, '')
        st.look.pakaian = pakaianCocok(calon, st.gender, pakai) ? calon : pakaianBawaan(st.gender, pakai)
        if (pakai) st.acc.kepala = null
      }, pakai ? 'Hijab dipakai. Pakaian diganti ke katalog siswi berhijab.' : 'Hijab dilepas. Pakaian diganti ke katalog siswi.')
    }
    const rambutTampil = g.gender === 'L' ? [0, 1, 4] : g.look.hijab ? [] : [0, 1, 2, 3, 4, 5]
    return (
      <div className="sh-panel-isi">
        <h3>Ruang Ganti</h3>
        <AvatarPratinjau g={g} />
        <p className="sh-kecil">
          Tokohmu {g.gender === 'P' ? 'siswi' : 'siswa'}{g.look.hijab ? ' berhijab' : ''}.
          Katalog di bawah hanya pakaian {kategori === 'siswa' ? 'siswa' : kategori === 'siswi_hijab' ? 'siswi berhijab (lengan panjang, rok panjang)' : 'siswi'}.
        </p>
        <h4>Pakaian: {pakaianById(g.look.pakaian).nama}</h4>
        <div className="sh-baris-btn">
          {katalog.map((p) => (
            <button key={p.id} type="button" title={p.keterangan}
              className={`sh-btn sh-kecil-btn ${g.look.pakaian === p.id ? 'sh-dipilih' : ''}`}
              onClick={() => ubah((st) => {
                if (pakaianCocok(p.id, st.gender, st.look.hijab)) st.look.pakaian = p.id
              }, `${p.nama} dipakai.`)}>
              <span aria-hidden="true" style={{ display: 'inline-block', width: 12, height: 12, borderRadius: 3, background: `linear-gradient(180deg, ${p.atas} 55%, ${p.bawah} 55%)`, border: '1px solid rgba(0,0,0,.35)', verticalAlign: -1, marginRight: 5 }} />
              {p.nama}
            </button>
          ))}
        </div>
        {g.gender === 'P' && (
          <>
            <h4>Hijab</h4>
            <div className="sh-baris-btn">
              <button type="button" className={`sh-btn sh-kecil-btn ${g.look.hijab ? 'sh-dipilih' : ''}`} onClick={() => gantiHijab(true)}>Berhijab</button>
              <button type="button" className={`sh-btn sh-kecil-btn ${!g.look.hijab ? 'sh-dipilih' : ''}`} onClick={() => gantiHijab(false)}>Tanpa hijab</button>
              {g.look.hijab && WARNA_HIJAB.map((w, i) => (
                <button key={w} type="button" className={`sh-btn sh-kecil-btn ${g.look.warnaHijab === i ? 'sh-dipilih' : ''}`} style={{ background: w, color: i === 3 ? '#f4f1ea' : '#16372a' }} aria-label={`Warna hijab ${i + 1}`}
                  onClick={() => ubah((st) => { st.look.warnaHijab = i })}>Hijab {i + 1}</button>
              ))}
            </div>
          </>
        )}
        {rambutTampil.length > 0 && (
          <>
            <h4>Model rambut</h4>
            <div className="sh-baris-btn">
              {rambutTampil.map((i) => (
                <button key={RAMBUT[i]} type="button" className={`sh-btn sh-kecil-btn ${g.look.rambut === i ? 'sh-dipilih' : ''}`}
                  onClick={() => { if (i === 5) gantiHijab(true); ubah((st) => { st.look.rambut = i }) }}>{RAMBUT[i]}</button>
              ))}
            </div>
          </>
        )}
        {(Object.keys(slotNama) as SlotAcc[]).map((slot) => (
          <div key={slot}>
            <h4>{slotNama[slot]}: {slot === 'kepala' && g.look.hijab ? 'tertutup hijab' : g.acc[slot] ? namaAcc(g.acc[slot] as string) : 'kosong'}</h4>
            {slot === 'kepala' && g.look.hijab ? (
              <p className="sh-kecil">[Kunci] Aksesori kepala tidak dipakai di atas hijab. Lepas hijab dulu bila ingin memakai topi atau bando.</p>
            ) : (
              <div className="sh-baris-btn">
                <button type="button" className="sh-btn sh-kecil-btn" onClick={() => ubah((s) => { s.acc[slot] = null })}>Lepas</button>
                {AKSESORI.filter((a) => a.slot === slot && g.ownedAcc.includes(a.id)).map((a) => (
                  <button key={a.id} type="button" className={`sh-btn sh-kecil-btn ${g.acc[slot] === a.id ? 'sh-dipilih' : ''}`}
                    onClick={() => ubah((s) => { s.acc[slot] = a.id }, `${a.nama} dipakai.`)}>{a.nama}</button>
                ))}
              </div>
            )}
          </div>
        ))}
        <p className="sh-kecil">Aksesori lain dibeli di koperasi, dibuat di rak kerajinan, atau hadiah milestone dan bazar. Tiga aksesori daur ulang memenangkan lomba kostum bazar.</p>
      </div>
    )
  }

  function panelPerjalanan() {
    const berangkat = (moda: 'jalan' | 'sepeda' | 'angkot') => {
      if (modaJalan) return
      if (hariDalamMinggu(g.hari) === 6) { beriToast('Sekolah libur hari Minggu. Jalan-jalan dan rawat rumah saja.'); return }
      if (moda === 'angkot' && g.rp < 4000) { beriToast('Uang tidak cukup untuk angkot Rp 4.000. Naik sepeda saja.'); return }
      setModaJalan(moda)
      sfx(moda === 'sepeda' ? 'naik' : 'pintu')
      window.setTimeout(() => { setModaJalan(null); berangkatSebenarnya(moda) }, pengaturan.kurangiGerakan ? 300 : 1900)
    }
    const berangkatSebenarnya = (moda: 'jalan' | 'sepeda' | 'angkot') => {
      if (hariDalamMinggu(g.hari) === 6) { beriToast('Sekolah libur hari Minggu. Jalan-jalan dan rawat rumah saja.'); return }
      if (moda === 'angkot' && g.rp < 4000) { beriToast('Uang tidak cukup untuk angkot Rp 4.000. Naik sepeda saja.'); return }
      ubah((s) => {
        const pertama = s.counters.berangkatHari !== s.hari
        s.counters.berangkatHari = s.hari
        if (moda === 'jalan') { majuWaktu(s, 20); s.energi -= 4; if (pertama) beriPh(s, 2) }
        if (moda === 'sepeda') {
          majuWaktu(s, 10); s.energi -= 2; if (pertama) beriPh(s, 2)
          if (pertama) s.counters.naikSepeda = (s.counters.naikSepeda ?? 0) + 1
          if (s.counters.naikSepeda === 10 && !s.ownedAcc.includes('helm_sepeda')) {
            s.ownedAcc.push('helm_sepeda')
            window.setTimeout(() => beriToast('Ibu memberi Helm Sepeda setelah 10 kali berangkat naik sepeda.'), 100)
          }
        }
        if (moda === 'angkot') { majuWaktu(s, 15); s.rp -= 4000; catat(s, 'Angkot ke sekolah', -4000) }
        s.peta = 'halaman'
        tibaSekolah(s)
      }, 'Tiba di halaman sekolah.')
      setPosSync({ x: 15, y: 16, dir: 'up' })
      setPanel(null)
    }
    return (
      <div className="sh-panel-isi">
        <h3>Berangkat ke {NAMA_SEKOLAH}</h3>
        <p className="sh-kecil">Pukul {fmtJam(g.menit)} · Tumbler {g.flags.tumbler_terisi ? 'terisi' : 'belum terisi'} · Streak {g.streak}</p>
        {modaJalan && (
          <div className="sh-perjalanan" aria-live="polite">
            <div className={`sh-perjalanan-tokoh ${modaJalan}`} />
            <p>{modaJalan === 'sepeda' ? 'Mengayuh sepeda ke sekolah...' : modaJalan === 'angkot' ? 'Naik angkot ke sekolah...' : 'Berjalan kaki ke sekolah...'}</p>
          </div>
        )}
        <div className="sh-menu-grid">
          <button type="button" className="sh-btn" disabled={!!modaJalan} onClick={() => berangkat('jalan')}>Jalan kaki 20 menit, Energi -4, +2 PH</button>
          <button type="button" className="sh-btn sh-utama" disabled={!!modaJalan} onClick={() => berangkat('sepeda')}>Sepeda 10 menit, Energi -2, +2 PH</button>
          <button type="button" className="sh-btn" disabled={!!modaJalan} onClick={() => berangkat('angkot')}>Angkot 15 menit, Rp 4.000</button>
        </div>
      </div>
    )
  }

  function panelPelajaran() {
    if (dow >= 5) return <div className="sh-panel-isi"><h3>Tidak ada pelajaran</h3><p>Akhir pekan tidak ada KBM. Sabtu sekolah buka untuk kebun, bank sampah, dan sekretariat.</p></div>
    if (g.menit < 420 || g.menit >= 855) return <div className="sh-panel-isi"><h3>Di luar jam pelajaran</h3><p>KBM berjalan pukul 07.00-14.15. Datang ke kelas pada jam pelajaran untuk belajar.</p></div>
    const blok = g.menit < 570 ? 0 : g.menit < 720 ? 1 : 2
    if (g.counters[`pelajaran_${blok}`] === g.hari) return panelSudahHariIni(`Pelajaran blok ${'ABC'[blok]}`)
    const mapelAsli = MAPEL[dow][blok]
    const mapel = g.ms.includes('kr_plh_mulok') && ((dow === 3 && blok === 2) || (dow === 4 && blok === 1)) ? 'PLH' : mapelAsli
    const akhirBlok = [570, 720, 855][blok]
    const terlambatRingan = g.menit > 420 && blok === 0
    return (
      <PelajaranPanel
        key={`${g.hari}-${blok}`}
        mapel={mapel} blok={blok} jumlah={terlambatRingan ? 2 : 3}
        detik={pengaturan.timerMati ? 0 : 15 + Math.floor(g.pk / 20)}
        onSelesai={(benar, total) => {
          ubah((s) => {
            s.counters[`pelajaran_${blok}`] = s.hari
            s.quizBenar += benar; s.quizJawab += total
            s.counters.kuisBenarTotal = (s.counters.kuisBenarTotal ?? 0) + benar
            s.pk = clamp(s.pk + 1 + benar)
            s.energi -= 8
            s.mood = clamp(s.mood + (benar >= 2 ? 3 : benar === 0 ? -3 : 0))
            s.menit = Math.max(s.menit + 30, akhirBlok)
          }, `Pelajaran ${mapel} selesai: benar ${benar}/${total}. Pengetahuan naik.`)
          setPanel(null)
        }}
      />
    )
  }

  function panelPenilaian() {
    return <PenilaianFlow onSelesai={(bonus) => {
      ubah((s) => {
        s.bonusNilai = bonus
        s.counters.penilaianSelesai = 1
        majuWaktu(s, 240)
      }, 'Empat pos penilaian selesai. Besok pengumuman hasil di halaman.')
      setPanel(null)
    }} />
  }

  function panelEnding() {
    const tier = tierEnding(skor.total, skor.k)
    const sahabatDekat = NPC.filter((n) => n.sahabat && (g.rel[n.id] ?? 0) >= 60)
    const atribut: [string, number][] = [['Siswa Berprestasi', g.pk], ['Penjaga Bumi', g.kp], ['Pemimpin Hijau', g.kl], ['Inovator Hijau', g.kr]]
    const terbaik = atribut.sort((a, b) => b[1] - a[1])[0]
    return (
      <div className="sh-panel-isi sh-tengah-teks">
        <h3>Pengumuman Hasil · Akhir Episode 1</h3>
        <MagiBesar />
        <p>Skor akhir <strong>{skor.total}</strong> (K1 {skor.k[0]}, K2 {skor.k[1]}, K3 {skor.k[2]}, K4 {skor.k[3]})</p>
        <h4>{NAMA_TIER[tier]}</h4>
        <p>{tier === 0 ? 'Tim diminta melanjutkan perbaikan. Semangat hijau tetap menyala, tidak ada kata menyerah.' : 'Rekomendasi tim penilai diberikan. Bu Sulastri tersenyum hangat, Pak Kepsek bangga, Bu Ratna menyebut nama seluruh tim.'}</p>
        {g.flags.rumah_kaca_buka && <p>Kak Laras membacakan halaman terakhir Jurnal Hijau: Adiwiyata itu bukan lomba, tapi kebiasaan. Rumah kaca kini milik adik kelas berikutnya.</p>}
        {sahabatDekat.length > 0 && <p>Epilog sahabat: {sahabatDekat.map((n) => n.nama).join(', ')} merayakan bersamamu di kebun.</p>}
        <div className="sh-alur sh-episode-akhir">
          <strong>Akhir Episode 1 — tapi ceritanya belum selesai.</strong>
          <p>Di halaman terakhir Jurnal Hijau ada amplop tanpa nama: benih hitam kecil dan catatan, “Tanam saat sekolah siap menjaga yang tidak terlihat.” Magi menatap rumah kaca. Daun mint-nya bergetar, padahal tidak ada angin.</p>
          <p><strong>[Kunci] Episode 2 · Benih Misterius</strong> sedang disiapkan. Progres yang siap dibawa lanjut: skor {skor.total}, {g.ms.length}/24 milestone, {sahabatDekat.length} sahabat dekat, Dana Hijau {fmtRp(g.dana)}, {g.ph} PH.</p>
        </div>
        <p>Penghargaan pribadi: <strong>{terbaik[0]}</strong>. Statistik: {g.ms.length}/24 milestone, panen {g.counters.panenTotal ?? 0} kali, setor bank {g.counters.jualBankTotal ?? 0} item, {g.ph} PH.</p>
        <div className="sh-baris-btn">
          <button type="button" className="sh-btn sh-utama" onClick={() => {
            ubah((s) => { s.endingTier = tier; s.modeBebas = true; s.flags.episode1_selesai = true; s.flags.episode2_siap = true; s.hari += 1; s.menit = 330; s.peta = 'rumah2'; spawnLitter(s) }, 'Mode Bebas: hari terus berjalan, rapor mingguan tetap ada.')
            setPosSync({ x: 4, y: 4, dir: 'down' }); setPanel(null)
          }}>Mode Bebas sambil menunggu Episode 2</button>
          <button type="button" className="sh-btn" onClick={() => { setPanel(null); setLayar('buat') }}>Main Lagi (game baru)</button>
        </div>
      </div>
    )
  }
}


function Toast({ toast }: { toast: string[] }) {
  return (
    <div className="sh-toast" aria-live="polite">
      {toast.map((t, i) => <div key={i}>{t}</div>)}
    </div>
  )
}

/** Sampul pixel hidup: gedung sekolah, rumah kaca misterius, lima bak,
 * tokoh utama + Magi berbadan utuh, kucing, awan bergerak. */
function SampulPixel({ g, kurangiGerakan }: { g: SekolahHijauSave; kurangiGerakan?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [frame, setFrame] = useState(0)
  useEffect(() => {
    if (kurangiGerakan) return
    const id = window.setInterval(() => setFrame((f) => f + 1), 700)
    return () => window.clearInterval(id)
  }, [kurangiGerakan])
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = false
    const R = (x: number, y: number, w: number, h: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h) }
    const geserAwan = (frame * 9) % 700 - 40
    const langit = ctx.createLinearGradient(0, 0, 0, 210)
    langit.addColorStop(0, '#7ec8e8'); langit.addColorStop(0.65, '#cdeeb0'); langit.addColorStop(1, '#f7f4d5')
    ctx.fillStyle = langit; ctx.fillRect(0, 0, 640, 300)
    ctx.fillStyle = '#f6c945'; ctx.beginPath(); ctx.arc(568, 46, 27, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#e8a33d'; ctx.lineWidth = 4; ctx.stroke()
    for (const [ax, ay, s] of [[70, 38, 1], [330, 26, 0.75], [500, 74, 0.6]] as [number, number, number][]) {
      const x = ((ax + geserAwan) % 700) - 30
      ctx.fillStyle = 'rgba(255,255,255,.92)'
      ctx.beginPath(); ctx.ellipse(x, ay, 44 * s, 15 * s, 0, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.ellipse(x + 28 * s, ay + 5 * s, 34 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill()
    }
    // bukit + tanah + jalan
    ctx.fillStyle = '#5cbf4f'; ctx.beginPath(); ctx.ellipse(80, 258, 240, 78, 0, Math.PI, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#2f8f46'; ctx.beginPath(); ctx.ellipse(560, 262, 260, 84, 0, Math.PI, Math.PI * 2); ctx.fill()
    R(0, 224, 640, 76, '#7ec850')
    for (let i = 0; i < 46; i++) R((i * 67) % 640, 238 + (i * 29) % 54, 5, 3, i % 3 ? 'rgba(20,90,40,.35)' : '#f2a7c3')
    ctx.fillStyle = '#e8d9b0'; ctx.beginPath()
    ctx.moveTo(292, 300); ctx.lineTo(338, 300); ctx.lineTo(326, 218); ctx.lineTo(304, 218); ctx.closePath(); ctx.fill()
    for (let i = 0; i < 5; i++) R(300 + i * 2, 226 + i * 15, 30 - i * 2, 4, 'rgba(160,130,80,.5)')
    // gedung sekolah
    R(196, 118, 238, 104, '#f7f4d5'); R(196, 118, 238, 104, 'rgba(0,0,0,0)')
    ctx.strokeStyle = '#16372a'; ctx.lineWidth = 5; ctx.strokeRect(196, 118, 238, 104)
    ctx.fillStyle = '#0a3323'; ctx.beginPath()
    ctx.moveTo(182, 120); ctx.lineTo(315, 66); ctx.lineTo(448, 120); ctx.closePath(); ctx.fill()
    R(238, 88, 154, 26, '#f7f4d5'); ctx.strokeStyle = '#16372a'; ctx.lineWidth = 3; ctx.strokeRect(238, 88, 154, 26)
    ctx.fillStyle = '#16372a'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center'
    ctx.fillText('SEKOLAH HIJAU', 315, 106)
    for (let i = 0; i < 4; i++) {
      const wx = 214 + i * 54
      R(wx, 134, 36, 40, '#9ad9f2'); ctx.strokeRect(wx, 134, 36, 40)
      R(wx + 16, 134, 4, 40, '#f7f4d5'); R(wx, 152, 36, 4, '#f7f4d5')
      R(wx + 4, 138, 10, 14, 'rgba(255,255,255,.65)')
    }
    R(296, 178, 38, 44, '#7a4a2a'); R(300, 182, 13, 36, '#9ad9f2'); R(317, 182, 13, 36, '#9ad9f2')
    R(288, 216, 54, 7, '#b8b8cc')
    // bendera
    R(462, 92, 5, 130, '#7a7a9a')
    const kibar = Math.sin(frame * 1.4) * 4
    ctx.fillStyle = '#c63b3b'; ctx.beginPath()
    ctx.moveTo(467, 94); ctx.quadraticCurveTo(492, 90 + kibar, 516, 96 + kibar); ctx.lineTo(516, 110 + kibar); ctx.quadraticCurveTo(492, 104 + kibar, 467, 108); ctx.closePath(); ctx.fill()
    ctx.fillStyle = '#f4f1ea'; ctx.beginPath()
    ctx.moveTo(467, 108); ctx.quadraticCurveTo(492, 104 + kibar, 516, 110 + kibar); ctx.lineTo(516, 122 + kibar); ctx.quadraticCurveTo(492, 117 + kibar, 467, 120); ctx.closePath(); ctx.fill()
    // rumah kaca misterius kiri
    ctx.fillStyle = 'rgba(154,217,242,.72)'; ctx.beginPath()
    ctx.moveTo(34, 222); ctx.lineTo(34, 150); ctx.quadraticCurveTo(92, 104, 150, 150); ctx.lineTo(150, 222); ctx.closePath(); ctx.fill()
    ctx.strokeStyle = '#235c3a'; ctx.lineWidth = 5; ctx.stroke()
    ctx.lineWidth = 3
    for (const gx of [62, 92, 122]) { ctx.beginPath(); ctx.moveTo(gx, 222); ctx.lineTo(gx, gx === 92 ? 122 : 138); ctx.stroke() }
    ctx.beginPath(); ctx.moveTo(34, 182); ctx.lineTo(150, 182); ctx.stroke()
    R(78, 178, 28, 44, 'rgba(22,55,42,.75)')
    ctx.fillStyle = '#f6c945'; ctx.beginPath(); ctx.arc(98, 201, 5, 0, Math.PI * 2); ctx.fill()
    for (const [dx, dy] of [[52, 204], [128, 198], [64, 164]] as [number, number][]) {
      ctx.fillStyle = '#2f8f46'; ctx.beginPath(); ctx.ellipse(dx, dy, 15, 8, -0.5, 0, Math.PI * 2); ctx.fill()
    }
    if (frame % 3 === 0) { R(140, 126, 5, 5, '#fff6c9'); R(44, 140, 4, 4, '#fff6c9') }
    // pohon kanan + kebun
    R(548, 176, 14, 52, '#7a4a2a')
    for (const [dx, dy, r] of [[528, 150, 34], [568, 136, 40], [600, 158, 30], [556, 168, 34]] as [number, number, number][]) {
      ctx.fillStyle = '#2f8f46'; ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = 'rgba(164,224,106,.55)'; ctx.beginPath(); ctx.arc(dx - 10, dy - 10, r * 0.45, 0, Math.PI * 2); ctx.fill()
    }
    for (let i = 0; i < 4; i++) {
      R(486 + i * 36, 244, 30, 16, '#8a5a36')
      ctx.fillStyle = '#5cbf4f'; ctx.beginPath(); ctx.ellipse(501 + i * 36, 240, 13, 8, 0, 0, Math.PI * 2); ctx.fill()
    }
    // lima bak
    const bakWarna = ['#4d8a4f', '#3b7ea1', '#c98a2e', '#7a7a7a', '#a13b3b']
    bakWarna.forEach((c, i) => {
      const x = 38 + i * 34
      R(x, 244, 28, 34, c); R(x - 2, 238, 32, 8, '#16372a'); R(x + 5, 252, 5, 20, 'rgba(255,255,255,.45)')
      ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.ellipse(x + 17, 262, 7, 4, -0.6, 0, Math.PI * 2); ctx.fill()
    })
    // tokoh utama berbadan utuh melambai
    const cx = 252, bob = frame % 2 ? -3 : 0
    const kulit = KULIT[g.look.kulit], rambut = WARNA_RAMBUT[g.look.warna]
    const pakaianSampul = pakaianById(g.look.pakaian)
    ctx.fillStyle = 'rgba(20,18,31,.3)'; ctx.beginPath(); ctx.ellipse(cx, 292, 34, 7, 0, 0, Math.PI * 2); ctx.fill()
    R(cx - 16, 252 + bob, 12, 30, pakaianSampul.bawah); R(cx + 5, 252 + bob, 12, 30, pakaianSampul.bawah)
    R(cx - 20, 280 + bob, 19, 8, '#14121f'); R(cx + 3, 280 + bob, 19, 8, '#14121f')
    if (pakaianSampul.bawahan !== 'celana') { ctx.fillStyle = pakaianSampul.bawah; ctx.beginPath(); ctx.moveTo(cx - 24, 236 + bob); ctx.lineTo(cx + 24, 236 + bob); ctx.lineTo(cx + 31, 262 + bob); ctx.lineTo(cx - 31, 262 + bob); ctx.closePath(); ctx.fill() }
    R(cx - 34, 204 + bob, 16, 42, '#2f8f46'); R(cx - 34, 204 + bob, 16, 12, '#5cbf4f')
    R(cx - 25, 202 + bob, 50, 42, 'rgba(20,18,31,.85)'); R(cx - 22, 205 + bob, 44, 37, pakaianSampul.atas)
    R(cx - 7, 205 + bob, 14, 11, pakaianSampul.aksen); R(cx - 3, 216 + bob, 6, 20, pakaianSampul.aksen)
    ctx.strokeStyle = pakaianSampul.atas; ctx.lineWidth = 13; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(cx - 22, 212 + bob); ctx.lineTo(cx - 36, 240 + bob); ctx.stroke()
    const lambai = Math.sin(frame * 1.8) * 7
    ctx.beginPath(); ctx.moveTo(cx + 22, 212 + bob); ctx.lineTo(cx + 40, 188 + bob + lambai); ctx.stroke(); ctx.lineCap = 'butt'
    R(cx - 42, 236 + bob, 12, 11, kulit); R(cx + 34, 180 + bob + lambai, 12, 11, kulit)
    const hy = 176 + bob
    if (g.look.hijab) {
      const hw = WARNA_HIJAB[g.look.warnaHijab]
      R(cx - 25, hy - 22, 50, 56, 'rgba(20,18,31,.85)'); R(cx - 22, hy - 19, 44, 40, hw); R(cx - 22, hy + 18, 44, 16, hw)
      R(cx - 15, hy - 11, 30, 32, kulit)
    } else {
      R(cx - 20, hy - 20, 40, 42, 'rgba(20,18,31,.85)'); R(cx - 17, hy - 17, 34, 36, kulit)
      R(cx - 20, hy - 24, 40, 17, rambut); R(cx - 13, hy - 28, 22, 8, rambut)
      if (g.look.rambut === 2 || g.look.rambut === 1) { R(cx - 24, hy - 20, 10, 50, rambut); R(cx + 14, hy - 20, 10, 50, rambut) }
      if (g.look.rambut === 3) { R(cx + 16, hy - 22, 11, 40, rambut); R(cx + 13, hy - 26, 15, 9, '#e56b9a') }
    }
    R(cx - 11, hy + 1, 6, 9, '#14121f'); R(cx + 6, hy + 1, 6, 9, '#14121f')
    R(cx - 4, hy + 14, 9, 4, '#a14a3a')
    R(cx - 17, hy + 10, 8, 5, 'rgba(242,167,195,.9)'); R(cx + 10, hy + 10, 8, 5, 'rgba(242,167,195,.9)')
    // Magi berbadan utuh melayang
    const mx = 372, my = 238 + (frame % 2 ? -7 : 0)
    ctx.fillStyle = 'rgba(20,18,31,.25)'; ctx.beginPath(); ctx.ellipse(mx, 292, 26, 6, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = 'rgba(127,227,176,.75)'
    ctx.beginPath(); ctx.ellipse(mx - 30, my - 16, 22, 10, -0.7 + Math.sin(frame * 2) * 0.18, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(mx + 30, my - 16, 22, 10, 0.7 - Math.sin(frame * 2) * 0.18, 0, Math.PI * 2); ctx.fill()
    R(mx - 18, my + 22, 11, 18, '#235c3a'); R(mx + 8, my + 22, 11, 18, '#235c3a')
    ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.ellipse(mx, my, 30, 34, 0, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#14121f'; ctx.lineWidth = 4; ctx.stroke()
    ctx.fillStyle = '#7fe3b0'; ctx.beginPath(); ctx.ellipse(mx + 10, my - 38, 18, 9, -0.5, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#235c3a'; ctx.lineWidth = 3; ctx.stroke()
    ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 11; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(mx - 26, my + 4); ctx.lineTo(mx - 42, my + 18); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(mx + 26, my + 4); ctx.lineTo(mx + 42, my - 8 + lambai); ctx.stroke(); ctx.lineCap = 'butt'
    R(mx - 14, my - 8, 8, 12, '#4b2a6b'); R(mx + 7, my - 8, 8, 12, '#4b2a6b')
    R(mx - 11, my - 5, 3, 4, '#fff'); R(mx + 10, my - 5, 3, 4, '#fff')
    ctx.strokeStyle = '#14121f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(mx, my + 7, 8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke()
    R(mx - 24, my + 6, 11, 7, '#f2a7c3'); R(mx + 14, my + 6, 11, 7, '#f2a7c3')
    // kucing
    const kx = 430, ky = 278
    ctx.strokeStyle = '#f0803c'; ctx.lineWidth = 7; ctx.beginPath()
    ctx.moveTo(kx - 18, ky); ctx.quadraticCurveTo(kx - 34, ky - 18 + Math.sin(frame * 1.6) * 5, kx - 26, ky - 30); ctx.stroke()
    ctx.fillStyle = '#f0803c'; ctx.beginPath(); ctx.ellipse(kx, ky, 24, 14, 0, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.arc(kx + 22, ky - 12, 14, 0, Math.PI * 2); ctx.fill()
    R(kx + 12, ky - 30, 8, 10, '#f0803c'); R(kx + 26, ky - 30, 8, 10, '#f0803c')
    R(kx + 17, ky - 14, 4, 6, '#14121f'); R(kx + 27, ky - 14, 4, 6, '#14121f')
  }, [g, frame])
  return <canvas ref={ref} width={640} height={300} className="sh-sampul-pixel" role="img" aria-label="Sekolah Hijau Nusantara: gedung sekolah, rumah kaca terkunci, lima bak pilah, tokoh utama melambai bersama Magi dan kucing" />
}

function MagiBesar() {
  return (
    <div className="sh-magi" aria-label="Magi, maskot krem berdaun mint" role="img">
      <span className="sh-magi-daun" />
      <span className="sh-magi-mata kiri" /><span className="sh-magi-mata kanan" />
      <span className="sh-magi-pipi kiri" /><span className="sh-magi-pipi kanan" />
      <span className="sh-magi-mulut" />
    </div>
  )
}
type Ekspresi = 'netral' | 'senang' | 'khawatir' | 'kaget' | 'marah' | 'kesal' | 'sedih' | 'terkejut'
// Ciri potret per tokoh: kulit, rambut, gaya, kacamata/topi
const CIRI_NPC: Record<string, { kulit: string; rambut: string; gaya: string; kacamata?: boolean; topi?: string; khas?: string }> = {
  ibu: { kulit: '#e0a878', rambut: '#3b2418', gaya: 'hijab' , khas: 'celemek' },
  naya: { kulit: '#f7d6b5', rambut: '#14121f', gaya: 'kuncir' , khas: 'pita' },
  raka: { kulit: '#b57545', rambut: '#14121f', gaya: 'pendek' , khas: 'ikat-kepala' },
  nadia: { kulit: '#f7d6b5', rambut: '#14121f', gaya: 'hijab', kacamata: true , khas: 'papan-klip' },
  sari: { kulit: '#e0a878', rambut: '#3b2418', gaya: 'hijab' , khas: 'pin-daun' },
  kevin: { kulit: '#f7d6b5', rambut: '#14121f', gaya: 'pendek', kacamata: true , khas: 'headphone' },
  ayu: { kulit: '#e0a878', rambut: '#5e3b24', gaya: 'panjang' , khas: 'pita' },
  bimo: { kulit: '#b57545', rambut: '#14121f', gaya: 'keriting' , khas: 'hoodie' },
  bu_ratna: { kulit: '#e0a878', rambut: '#3b2418', gaya: 'hijab', kacamata: true , khas: 'pin-daun' },
  pak_kepsek: { kulit: '#b57545', rambut: '#4a4a6a', gaya: 'pendek', kacamata: true , khas: 'dasi' },
  pak_sarpras: { kulit: '#7a4a2a', rambut: '#14121f', gaya: 'pendek', topi: '#8a5a36' , khas: 'kumis' },
  bu_tini: { kulit: '#e0a878', rambut: '#3b2418', gaya: 'hijab' , khas: 'celemek' },
  bu_yuni: { kulit: '#f7d6b5', rambut: '#14121f', gaya: 'hijab', kacamata: true , khas: 'kalung-kunci' },
  pak_joko: { kulit: '#b57545', rambut: '#14121f', gaya: 'pendek', topi: '#f0803c' , khas: 'kumis' },
  bu_sulastri: { kulit: '#e0a878', rambut: '#4a4a6a', gaya: 'hijab', kacamata: true , khas: 'bros' },
  kak_laras: { kulit: '#f7d6b5', rambut: '#3b2418', gaya: 'hijab' , khas: 'pin-daun' },
}

function gambarPotret(
  ctx: CanvasRenderingContext2D, ukuran: number,
  opsi: { kulit: string; rambut: string; gaya: string; hijab?: string; baju: string; ekspresi: Ekspresi; kacamata?: boolean; topi?: string; khas?: string; accKepala?: string | null; accWajah?: string | null },
) {
  const u = ukuran / 48 // satuan pixel potret 48x48
  const px = (x: number, y: number, w: number, h: number, warna: string) => {
    ctx.fillStyle = warna
    ctx.fillRect(Math.round(x * u), Math.round(y * u), Math.ceil(w * u), Math.ceil(h * u))
  }
  // Latar lembut
  px(0, 0, 48, 48, '#d8f2a0')
  px(0, 36, 48, 12, '#a4e06a')
  // Bahu dan baju
  px(10, 38, 28, 10, opsi.baju)
  px(10, 38, 28, 3, 'rgba(255,255,255,0.35)')
  px(21, 38, 6, 10, 'rgba(20,18,31,0.18)')
  // Leher dan wajah
  px(21, 33, 6, 6, opsi.kulit)
  px(14, 10, 20, 24, opsi.kulit)
  px(14, 30, 20, 4, 'rgba(122,74,42,0.18)')
  if (opsi.hijab || opsi.gaya === 'hijab') {
    const warna = opsi.hijab ?? '#f4f1ea'
    px(11, 5, 26, 9, warna)
    px(11, 5, 5, 30, warna)
    px(32, 5, 5, 30, warna)
    px(11, 32, 26, 7, warna)
    px(11, 5, 26, 3, 'rgba(255,255,255,0.5)')
    // Wajah tetap terlihat di tengah
    px(15, 11, 18, 21, opsi.kulit)
  } else if (opsi.gaya === 'panjang') {
    px(12, 6, 24, 10, opsi.rambut)
    px(12, 6, 5, 30, opsi.rambut)
    px(31, 6, 5, 30, opsi.rambut)
    px(16, 12, 16, 20, opsi.kulit)
  } else if (opsi.gaya === 'kuncir') {
    px(13, 6, 22, 9, opsi.rambut)
    px(34, 8, 5, 16, opsi.rambut)
    px(33, 6, 4, 4, '#e56b9a')
  } else if (opsi.gaya === 'keriting') {
    for (const [x, y] of [[13, 7], [19, 5], [26, 5], [32, 7], [12, 12], [33, 12]] as [number, number][]) {
      px(x, y, 7, 7, opsi.rambut)
    }
  } else {
    px(13, 6, 22, 8, opsi.rambut)
    px(13, 12, 4, 6, opsi.rambut)
    px(31, 12, 4, 6, opsi.rambut)
  }
  if (opsi.topi) {
    px(12, 4, 24, 6, opsi.topi)
    px(9, 10, 30, 3, opsi.topi)
  }
  if (opsi.accKepala) {
    px(12, 3, 24, 5, '#f6c945')
    px(20, 0, 8, 4, '#2f8f46')
  }
  // Alis menurut ekspresi: marah/kesal miring ke tengah, sedih naik tengah
  const e = opsi.ekspresi
  if (e === 'marah' || e === 'kesal') {
    px(17, 17, 4, 2, '#2d2b45'); px(20, 19, 4, 2, '#2d2b45')
    px(28, 17, 4, 2, '#2d2b45'); px(25, 19, 4, 2, '#2d2b45')
  } else if (e === 'sedih') {
    px(18, 19, 4, 2, '#2d2b45'); px(21, 17, 3, 2, '#2d2b45')
    px(27, 19, 4, 2, '#2d2b45'); px(25, 17, 3, 2, '#2d2b45')
  } else {
    const alisY = e === 'kaget' || e === 'terkejut' ? 16 : e === 'khawatir' ? 19 : 18
    px(18, alisY, 5, 2, '#2d2b45')
    px(26, alisY, 5, 2, '#2d2b45')
  }
  // Mata
  const mataH = e === 'kaget' || e === 'terkejut' ? 6 : e === 'sedih' ? 3 : 4
  px(19, 21, 3, mataH, '#14121f')
  px(27, 21, 3, mataH, '#14121f')
  px(20, 21, 1, 1, '#ffffff')
  px(28, 21, 1, 1, '#ffffff')
  if (e === 'sedih') { px(30, 25, 2, 4, '#4aa3d6'); px(30, 29, 2, 2, '#9ad9f2') }
  if (e === 'khawatir') { px(34, 14, 2, 4, '#4aa3d6') }
  if (e === 'marah') { px(36, 8, 2, 6, '#c63b3b'); px(34, 10, 6, 2, '#c63b3b') }
  if (e === 'terkejut' || e === 'kaget') { px(37, 6, 3, 7, '#e8a33d'); px(37, 15, 3, 3, '#e8a33d') }
  if (e === 'senang') { px(36, 8, 2, 2, '#e56b9a'); px(34, 12, 2, 2, '#f6c945'); px(39, 13, 2, 2, '#e56b9a') }
  if (opsi.kacamata || opsi.accWajah === 'kacamata_bulat') {
    ctx.strokeStyle = '#14121f'
    ctx.lineWidth = Math.max(1.5, u)
    ctx.strokeRect(17 * u, 19 * u, 7 * u, 8 * u)
    ctx.strokeRect(25 * u, 19 * u, 7 * u, 8 * u)
    px(24, 22, 1, 1, '#14121f')
  }
  if (opsi.accWajah === 'masker_kain') px(17, 26, 15, 7, '#9ad9f2')
  if (opsi.accWajah === 'plester_pipi') px(29, 26, 5, 2, '#f2a7c3')
  // Pipi dan mulut
  px(16, 26, 4, 3, opsi.ekspresi === 'marah' ? 'rgba(198,59,59,0.75)' : 'rgba(242,167,195,0.8)')
  px(29, 26, 4, 3, 'rgba(242,167,195,0.8)')
  if (opsi.ekspresi === 'senang') {
    px(21, 28, 7, 2, '#7a1f2b')
    px(22, 30, 5, 2, '#c63b3b')
  } else if (opsi.ekspresi === 'kaget' || opsi.ekspresi === 'terkejut') {
    px(22, 28, 5, 5, '#7a1f2b')
  } else if (opsi.ekspresi === 'marah') {
    px(20, 29, 9, 3, '#7a1f2b'); px(21, 29, 2, 2, '#ffffff'); px(26, 29, 2, 2, '#ffffff')
  } else if (opsi.ekspresi === 'kesal') {
    px(21, 30, 8, 2, '#7a1f2b'); px(27, 29, 2, 1, '#7a1f2b')
  } else if (opsi.ekspresi === 'sedih') {
    px(21, 31, 7, 2, '#7a1f2b'); px(20, 30, 2, 1, '#7a1f2b'); px(27, 30, 2, 1, '#7a1f2b')
  } else if (opsi.ekspresi === 'khawatir') {
    px(21, 30, 7, 2, '#7a1f2b')
    px(21, 29, 2, 1, '#7a1f2b')
    px(27, 29, 2, 1, '#7a1f2b')
  } else {
    px(22, 29, 5, 2, '#7a1f2b')
  }
  // Ciri khas tokoh supaya potret tidak tertukar antar NPC
  if (opsi.khas === 'ikat-kepala') { px(13, 9, 22, 4, '#c63b3b'); px(13, 12, 22, 1, '#f6c945') }
  if (opsi.khas === 'headphone') { px(11, 8, 26, 4, '#16324f'); px(10, 15, 5, 11, '#16324f'); px(33, 15, 5, 11, '#16324f'); px(11, 18, 3, 5, '#4aa3d6'); px(34, 18, 3, 5, '#4aa3d6') }
  if (opsi.khas === 'pita') { px(30, 5, 6, 5, '#e56b9a'); px(37, 5, 6, 5, '#e56b9a'); px(35, 6, 4, 4, '#f6c945') }
  if (opsi.khas === 'pin-daun') { px(31, 40, 6, 4, '#5cbf4f'); px(32, 39, 2, 6, '#2f8f46') }
  if (opsi.khas === 'celemek') { px(17, 40, 14, 8, '#fff8e6'); px(17, 40, 14, 2, '#e56b9a'); px(22, 44, 4, 3, '#f6c945') }
  if (opsi.khas === 'papan-klip') { px(33, 34, 11, 13, '#c98a5a'); px(35, 36, 7, 9, '#fff8e6'); px(36, 38, 5, 1, '#7a7a9a'); px(36, 41, 5, 1, '#7a7a9a') }
  if (opsi.khas === 'hoodie') { px(12, 34, 24, 5, 'rgba(20,18,31,0.35)'); px(21, 39, 2, 6, '#f4f1ea'); px(26, 39, 2, 6, '#f4f1ea') }
  if (opsi.khas === 'dasi') { px(22, 38, 4, 3, '#c63b3b'); px(23, 41, 3, 7, '#c63b3b') }
  if (opsi.khas === 'kumis') { px(19, 27, 11, 2, 'rgba(20,18,31,0.65)') }
  if (opsi.khas === 'kalung-kunci') { px(20, 38, 8, 2, '#f6c945'); px(23, 40, 3, 5, '#f6c945') }
  if (opsi.khas === 'bros') { px(30, 40, 5, 5, '#f6c945'); px(32, 41, 2, 2, '#c63b3b') }
  // Bingkai
  ctx.strokeStyle = '#14121f'
  ctx.lineWidth = Math.max(2, u * 1.5)
  ctx.strokeRect(1, 1, ukuran - 2, ukuran - 2)
}

/** Adegan pixel tokoh utama melakukan aksinya sungguhan: membuka buku
 * jurnal, membuka tas, memegang ponsel, membuka peta, berdialog.
 * Tokoh memakai kulit/rambut/hijab pilihan pemain, mata menunduk ke
 * benda yang dipegang, benda beranimasi membuka/berkilau per frame. */
function AdeganTokoh({ g, aksi, label, kecil, npcId, npcWarna, npcHijab, npcNama, npcEkspresi, kurangiGerakan }: {
  g: SekolahHijauSave
  aksi: 'jurnal' | 'tas' | 'ponsel' | 'peta' | 'dialog'
  label: string
  kecil?: boolean
  npcId?: string
  npcWarna?: string
  npcHijab?: string
  npcNama?: string
  npcEkspresi?: Ekspresi
  kurangiGerakan?: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [frame, setFrame] = useState(2)
  useEffect(() => {
    if (kurangiGerakan) { setFrame(2); return }
    setFrame(0)
    const urut = [0, 1, 2, 2, 3, 2]
    let i = 0
    const id = window.setInterval(() => { i = (i + 1) % urut.length; setFrame(urut[i]) }, 620)
    return () => window.clearInterval(id)
  }, [aksi, kurangiGerakan])
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = false
    gambarAdeganTokoh(ctx, g, aksi, frame, npcWarna, npcHijab, npcId, npcEkspresi)
  }, [g, aksi, frame, npcWarna, npcHijab, npcId, npcEkspresi])
  return (
    <figure className={`sh-adegan${kecil ? ' sh-adegan-kecil' : ''}`}>
      <canvas ref={ref} width={320} height={150} role="img" aria-label={label} />
      {!kecil && <figcaption>{label}</figcaption>}
      {kecil && npcNama && <figcaption>{npcNama}</figcaption>}
    </figure>
  )
}

function gambarAdeganTokoh(ctx: CanvasRenderingContext2D, g: SekolahHijauSave, aksi: string, frame: number, npcWarna?: string, npcHijab?: string, npcId?: string, npcEkspresi?: Ekspresi) {
  const R = (x: number, y: number, w: number, h: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h) }
  const kulit = KULIT[g.look.kulit]
  const rambut = WARNA_RAMBUT[g.look.warna]
  const hijab = g.look.hijab ? WARNA_HIJAB[g.look.warnaHijab] : undefined
  const pakaianAdegan = pakaianById(g.look.pakaian)
  // ruangan: dinding krem, jendela, poster daun, lantai kayu, karpet
  R(0, 0, 320, 150, '#f2e3c2')
  R(0, 104, 320, 46, '#c98a5a')
  for (let i = 0; i < 8; i++) R(i * 42, 104, 2, 46, 'rgba(90,50,20,.35)')
  R(0, 102, 320, 4, '#8a5a36')
  R(18, 14, 62, 58, '#9ad9f2'); R(18, 14, 62, 58, 'rgba(255,255,255,.18)')
  R(14, 10, 70, 6, '#7a4a2a'); R(14, 70, 70, 6, '#7a4a2a'); R(45, 10, 5, 66, '#7a4a2a')
  ctx.fillStyle = '#f6c945'; ctx.beginPath(); ctx.arc(66, 28, 9, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#2f8f46'; ctx.beginPath(); ctx.ellipse(30, 64, 18, 9, 0, 0, Math.PI * 2); ctx.fill()
  R(246, 16, 52, 64, '#fff8e6'); R(246, 16, 52, 64, 'rgba(0,0,0,0)')
  ctx.strokeStyle = '#235c3a'; ctx.lineWidth = 3; ctx.strokeRect(246, 16, 52, 64)
  ctx.fillStyle = '#5cbf4f'; ctx.beginPath(); ctx.ellipse(272, 42, 15, 9, -0.6, 0, Math.PI * 2); ctx.fill()
  R(254, 60, 36, 4, '#b8b8cc'); R(254, 68, 26, 4, '#b8b8cc')
  // tanaman pot kanan bawah + karpet
  R(286, 116, 24, 20, '#a14a3a'); R(284, 112, 28, 7, '#7a2f22')
  for (const [dx, dy] of [[292, 96], [300, 88], [308, 97]] as [number, number][]) {
    ctx.fillStyle = '#2f8f46'; ctx.beginPath(); ctx.ellipse(dx, dy, 9, 5, dx % 2 ? 0.6 : -0.6, 0, Math.PI * 2); ctx.fill()
  }
  ctx.fillStyle = 'rgba(47,143,70,.5)'; ctx.beginPath(); ctx.ellipse(160, 134, 105, 13, 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = 'rgba(20,18,31,.28)'; ctx.beginPath(); ctx.ellipse(150, 132, 52, 8, 0, 0, Math.PI * 2); ctx.fill()

  const cx = aksi === 'dialog' ? 108 : 150
  const bob = frame === 3 ? -2 : 0
  const duduk = aksi === 'jurnal'
  // kaki: duduk bersila untuk jurnal, berdiri untuk lainnya
  if (duduk) {
    R(cx - 34, 120, 30, 12, pakaianAdegan.bawah); R(cx + 6, 120, 30, 12, pakaianAdegan.bawah)
    R(cx - 40, 126, 18, 8, '#14121f'); R(cx + 24, 126, 18, 8, '#14121f')
    ctx.fillStyle = pakaianAdegan.bawah; ctx.beginPath()
    ctx.moveTo(cx - 26, 96 + bob); ctx.lineTo(cx + 26, 96 + bob); ctx.lineTo(cx + 38, 122); ctx.lineTo(cx - 38, 122); ctx.closePath(); ctx.fill()
  } else {
    R(cx - 18, 96 + bob, 13, 30, pakaianAdegan.bawah); R(cx + 6, 96 + bob, 13, 30, pakaianAdegan.bawah)
    R(cx - 22, 124, 20, 8, '#14121f'); R(cx + 4, 124, 20, 8, '#14121f')
    if (pakaianAdegan.bawahan !== 'celana') {
      ctx.fillStyle = pakaianAdegan.bawah; ctx.beginPath()
      ctx.moveTo(cx - 24, 88 + bob); ctx.lineTo(cx + 24, 88 + bob); ctx.lineTo(cx + 32, 112 + bob); ctx.lineTo(cx - 32, 112 + bob); ctx.closePath(); ctx.fill()
    }
  }
  // badan seragam condong sedikit ke benda
  R(cx - 27, 58 + bob, 54, 42, 'rgba(20,18,31,.85)')
  R(cx - 24, 61 + bob, 48, 37, pakaianAdegan.atas)
  R(cx - 7, 61 + bob, 14, 12, pakaianAdegan.aksen); R(cx - 3, 73 + bob, 6, 22, pakaianAdegan.aksen)
  R(cx - 24, 61 + bob, 48, 7, 'rgba(255,255,255,.5)')
  // kepala menunduk ke benda (dialog: menatap lawan bicara)
  const hy = 30 + bob + (aksi === 'dialog' ? 0 : 3)
  if (hijab) {
    R(cx - 26, hy - 18, 52, 58, 'rgba(20,18,31,.85)')
    R(cx - 23, hy - 15, 46, 42, hijab)
    R(cx - 23, hy + 22, 46, 18, hijab)
    R(cx - 23, hy - 15, 46, 9, 'rgba(255,255,255,.35)')
    R(cx - 15, hy - 8, 30, 32, kulit)
  } else {
    R(cx - 21, hy - 16, 42, 42, 'rgba(20,18,31,.85)')
    R(cx - 18, hy - 13, 36, 36, kulit)
    R(cx - 20, hy - 19, 40, 17, rambut)
    R(cx - 13, hy - 22, 22, 7, rambut)
    if (g.look.rambut === 2 || g.look.rambut === 1) { R(cx - 24, hy - 16, 10, 52, rambut); R(cx + 14, hy - 16, 10, 52, rambut) }
    if (g.look.rambut === 3) { R(cx + 16, hy - 18, 11, 42, rambut); R(cx + 13, hy - 22, 15, 9, '#e56b9a') }
    if (g.look.rambut === 4) {
      for (const [dx, dy] of [[-20, -20], [-6, -26], [9, -24], [18, -14], [-23, -6]] as [number, number][]) {
        ctx.fillStyle = rambut; ctx.beginPath(); ctx.arc(cx + dx + 5, hy + dy + 5, 9, 0, Math.PI * 2); ctx.fill()
      }
    }
  }
  const mataY = hy + 8 + (aksi === 'dialog' ? 0 : 3)
  const mataX = aksi === 'dialog' ? 4 : 0
  R(cx - 11 + mataX, mataY, 6, 8, '#14121f'); R(cx + 6 + mataX, mataY, 6, 8, '#14121f')
  R(cx - 9 + mataX, mataY + 1, 2, 3, '#fff'); R(cx + 8 + mataX, mataY + 1, 2, 3, '#fff')
  R(cx - 4 + mataX, hy + 19, 9, 3, '#a14a3a')
  R(cx - 17, hy + 14, 8, 5, 'rgba(242,167,195,.85)'); R(cx + 10, hy + 14, 8, 5, 'rgba(242,167,195,.85)')

  const lengan = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.strokeStyle = pakaianAdegan.atas; ctx.lineWidth = 13; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke()
    ctx.strokeStyle = 'rgba(20,18,31,.35)'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(x1, y1 + 6); ctx.lineTo(x2, y2 + 6); ctx.stroke(); ctx.lineCap = 'butt'
    R(x2 - 6, y2 - 5, 12, 11, kulit)
  }

  if (aksi === 'jurnal') {
    // buku di pangkuan: tertutup -> membuka -> terbuka dibaca -> halaman dibalik
    const bx = cx, by = 104 + bob
    lengan(cx - 24, 68 + bob, bx - 34, by - 2)
    lengan(cx + 24, 68 + bob, bx + 34, by - 2)
    if (frame === 0) {
      R(bx - 38, by - 16, 76, 30, '#16372a'); R(bx - 34, by - 20, 68, 30, '#235c3a')
      ctx.fillStyle = '#a4e06a'; ctx.beginPath(); ctx.ellipse(bx, by - 6, 13, 7, -0.6, 0, Math.PI * 2); ctx.fill()
      R(bx - 16, by + 2, 32, 4, '#f6c945')
    } else {
      const buka = frame === 1 ? 0.55 : 1
      const w = 42 * buka
      ctx.fillStyle = '#16372a'; ctx.beginPath()
      ctx.moveTo(bx - w - 4, by - 18); ctx.lineTo(bx, by - 10); ctx.lineTo(bx + w + 4, by - 18)
      ctx.lineTo(bx + w + 4, by + 16); ctx.lineTo(bx, by + 22); ctx.lineTo(bx - w - 4, by + 16); ctx.closePath(); ctx.fill()
      ctx.fillStyle = '#fff8e6'; ctx.beginPath()
      ctx.moveTo(bx - w, by - 15); ctx.lineTo(bx - 2, by - 8); ctx.lineTo(bx - 2, by + 18); ctx.lineTo(bx - w, by + 13); ctx.closePath(); ctx.fill()
      ctx.beginPath()
      ctx.moveTo(bx + w, by - 15); ctx.lineTo(bx + 2, by - 8); ctx.lineTo(bx + 2, by + 18); ctx.lineTo(bx + w, by + 13); ctx.closePath(); ctx.fill()
      if (frame >= 2) {
        for (let i = 0; i < 4; i++) {
          R(bx - w + 6, by - 8 + i * 6, w - 14 - (i % 2) * 7, 3, i === 0 ? '#2f8f46' : '#b8b8cc')
          R(bx + 8, by - 8 + i * 6, w - 14 - ((i + 1) % 2) * 7, 3, i === 1 ? '#e8a33d' : '#b8b8cc')
        }
        ctx.fillStyle = '#5cbf4f'; ctx.beginPath(); ctx.ellipse(bx - w + 12, by + 10, 7, 4, -0.6, 0, Math.PI * 2); ctx.fill()
        R(bx + w - 12, by - 15, 6, 20, '#c63b3b')
      }
      if (frame === 3) {
        ctx.fillStyle = 'rgba(255,248,230,.92)'; ctx.beginPath()
        ctx.moveTo(bx + 2, by - 8); ctx.quadraticCurveTo(bx + 24, by - 30, bx + w - 4, by - 14)
        ctx.lineTo(bx + 2, by + 18); ctx.closePath(); ctx.fill()
        ctx.strokeStyle = '#b8b8cc'; ctx.lineWidth = 2; ctx.stroke()
      }
    }
    // pensil di tangan kanan
    ctx.strokeStyle = '#f6c945'; ctx.lineWidth = 5; ctx.beginPath()
    ctx.moveTo(bx + 36, by - 8); ctx.lineTo(bx + 46, by + 6); ctx.stroke()
  } else if (aksi === 'tas') {
    const tx = cx + 62, ty = 78
    lengan(cx - 24, 68 + bob, cx - 34, 96 + bob)
    lengan(cx + 24, 68 + bob, tx - 18, ty + 8)
    R(tx - 34, ty - 6, 68, 58, 'rgba(20,18,31,.85)')
    R(tx - 30, ty - 2, 60, 50, '#2f8f46')
    const flap = frame === 0 ? 0 : frame === 1 ? -14 : -26
    ctx.fillStyle = '#5cbf4f'; ctx.beginPath()
    ctx.moveTo(tx - 30, ty - 2); ctx.lineTo(tx + 30, ty - 2); ctx.lineTo(tx + 30, ty + 16 + flap); ctx.lineTo(tx - 30, ty + 16 + flap); ctx.closePath(); ctx.fill()
    if (frame >= 1) {
      R(tx - 22, ty - 22, 16, 24, '#fff8e6'); R(tx - 22, ty - 22, 16, 7, '#235c3a')
      R(tx + 2, ty - 28, 11, 30, '#9ad9f2'); R(tx + 2, ty - 32, 11, 7, '#2a62a3')
      R(tx + 16, ty - 16, 13, 18, '#f6c945')
    }
    R(tx - 16, ty + 24, 32, 18, '#235c3a')
    ctx.fillStyle = '#a4e06a'; ctx.beginPath(); ctx.ellipse(tx, ty + 32, 9, 5, -0.6, 0, Math.PI * 2); ctx.fill()
    R(tx - 38, ty + 18, 10, 24, '#235c3a')
  } else if (aksi === 'ponsel') {
    lengan(cx - 24, 68 + bob, cx - 15, 92 + bob)
    lengan(cx + 24, 68 + bob, cx + 15, 92 + bob)
    const glow = frame === 3 ? 'rgba(154,217,242,.55)' : 'rgba(154,217,242,.28)'
    ctx.fillStyle = glow; ctx.beginPath(); ctx.ellipse(cx, 84 + bob, 34, 30, 0, 0, Math.PI * 2); ctx.fill()
    R(cx - 17, 58 + bob, 34, 56, '#101418')
    R(cx - 13, 63 + bob, 26, 42, frame === 0 ? '#2a3a4a' : '#d8f2a0')
    if (frame >= 1) {
      R(cx - 9, 68 + bob, 18, 5, '#2f8f46'); R(cx - 9, 77 + bob, 13, 4, '#7a7a9a'); R(cx - 9, 84 + bob, 16, 4, '#7a7a9a')
      ctx.fillStyle = '#5cbf4f'; ctx.beginPath(); ctx.ellipse(cx, 97 + bob, 7, 4, -0.6, 0, Math.PI * 2); ctx.fill()
    }
    R(cx - 4, 106 + bob, 8, 4, '#7a7a9a')
  } else if (aksi === 'peta') {
    const bx = cx + 18, by = 86 + bob
    lengan(cx - 24, 68 + bob, bx - 52, by)
    lengan(cx + 24, 68 + bob, bx + 52, by)
    const w = frame === 0 ? 26 : frame === 1 ? 44 : 56
    R(bx - w - 3, by - 27, (w + 3) * 2, 58, '#8a5a36')
    R(bx - w, by - 24, w * 2, 52, '#fff3d6')
    if (frame >= 1) {
      ctx.strokeStyle = '#9ad9f2'; ctx.lineWidth = 6; ctx.beginPath()
      ctx.moveTo(bx - w + 6, by + 18); ctx.quadraticCurveTo(bx, by - 8, bx + w - 8, by + 6); ctx.stroke()
      ctx.strokeStyle = '#c98a5a'; ctx.lineWidth = 4; ctx.setLineDash([6, 5]); ctx.beginPath()
      ctx.moveTo(bx - w + 10, by - 14); ctx.lineTo(bx + w - 14, by + 16); ctx.stroke(); ctx.setLineDash([])
      for (const [dx, dy, c] of [[-34, -12, '#2f8f46'], [0, 8, '#e8a33d'], [34, -8, '#c63b3b']] as [number, number, string][]) {
        if (Math.abs(dx) < w - 8) {
          ctx.fillStyle = c; ctx.beginPath(); ctx.arc(bx + dx, by + dy - (frame === 3 && dx === 0 ? 4 : 0), 7, 0, Math.PI * 2); ctx.fill()
          R(bx + dx - 2, by + dy + 4, 4, 8, c)
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx + dx, by + dy - (frame === 3 && dx === 0 ? 4 : 0), 3, 0, Math.PI * 2); ctx.fill()
        }
      }
    }
  } else {
    // dialog: tokoh berhadapan, gelembung bicara bergantian
    lengan(cx - 24, 68 + bob, cx - 36, 94 + bob)
    lengan(cx + 24, 68 + bob, cx + 40, 82 + bob - (frame === 3 ? 8 : 0))
    const nx = 226
    ctx.fillStyle = 'rgba(20,18,31,.25)'; ctx.beginPath(); ctx.ellipse(nx, 132, 42, 8, 0, 0, Math.PI * 2); ctx.fill()
    R(nx - 16, 96, 12, 30, '#2d2b45'); R(nx + 5, 96, 12, 30, '#2d2b45')
    R(nx - 20, 124, 19, 8, '#14121f'); R(nx + 3, 124, 19, 8, '#14121f')
    // Lengan NPC: satu di sisi badan, satu bergestur saat bicara
    ctx.strokeStyle = npcWarna ?? '#4aa3d6'; ctx.lineWidth = 12; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(nx + 20, 68); ctx.lineTo(nx + 30, 92); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(nx - 20, 68); ctx.lineTo(nx - 38, frame % 2 ? 76 : 84); ctx.stroke()
    ctx.lineCap = 'butt'
    R(nx + 25, 88, 11, 11, CIRI_NPC[npcId ?? '']?.kulit ?? '#e0a878')
    R(nx - 44, (frame % 2 ? 70 : 78), 11, 11, CIRI_NPC[npcId ?? '']?.kulit ?? '#e0a878')
    R(nx - 25, 58, 50, 42, 'rgba(20,18,31,.85)')
    R(nx - 22, 61, 44, 37, npcWarna ?? '#4aa3d6')
    // Ciri tokoh yang sama dengan potret dialog: kulit, gaya rambut,
    // kacamata, topi, dan ciri khas, bukan tokoh generik.
    const ciriNpc = CIRI_NPC[npcId ?? ''] ?? { kulit: '#e0a878', rambut: '#14121f', gaya: 'pendek' }
    if (npcHijab) {
      R(nx - 22, 10, 44, 52, 'rgba(20,18,31,.85)')
      R(nx - 19, 13, 38, 36, npcHijab); R(nx - 19, 44, 38, 15, npcHijab)
      R(nx - 19, 13, 38, 7, 'rgba(255,255,255,.35)')
      R(nx - 13, 19, 26, 30, ciriNpc.kulit)
    } else {
      R(nx - 19, 14, 38, 40, 'rgba(20,18,31,.85)')
      R(nx - 16, 17, 32, 34, ciriNpc.kulit)
      if (ciriNpc.gaya === 'panjang') {
        R(nx - 20, 10, 40, 16, ciriNpc.rambut)
        R(nx - 22, 12, 9, 48, ciriNpc.rambut); R(nx + 13, 12, 9, 48, ciriNpc.rambut)
      } else if (ciriNpc.gaya === 'kuncir') {
        R(nx - 18, 11, 36, 15, ciriNpc.rambut)
        R(nx + 15, 12, 10, 34, ciriNpc.rambut); R(nx + 13, 8, 13, 9, '#e56b9a')
      } else if (ciriNpc.gaya === 'keriting') {
        for (const [dx, dy] of [[-19, 9], [-7, 5], [6, 5], [15, 10], [-21, 19], [16, 19]] as [number, number][]) {
          ctx.fillStyle = ciriNpc.rambut; ctx.beginPath(); ctx.arc(nx + dx + 6, dy + 8, 9, 0, Math.PI * 2); ctx.fill()
        }
      } else {
        R(nx - 18, 11, 36, 15, ciriNpc.rambut)
        R(nx - 18, 22, 6, 10, ciriNpc.rambut); R(nx + 12, 22, 6, 10, ciriNpc.rambut)
      }
    }
    if (ciriNpc.topi) { R(nx - 17, 4, 34, 10, ciriNpc.topi); R(nx - 22, 13, 44, 5, ciriNpc.topi) }
    if (ciriNpc.khas === 'ikat-kepala') { R(nx - 18, 18, 36, 7, '#c63b3b') }
    if (ciriNpc.khas === 'headphone') { R(nx - 20, 12, 40, 6, '#16324f'); R(nx - 23, 24, 8, 18, '#16324f'); R(nx + 15, 24, 8, 18, '#16324f') }
    if (ciriNpc.khas === 'pita') { R(nx + 8, 6, 10, 8, '#e56b9a'); R(nx + 19, 6, 10, 8, '#e56b9a'); R(nx + 16, 8, 6, 6, '#f6c945') }
    // Alis, mata, dan mulut mengikuti ekspresi dialog saat ini
    const eksNpc = npcEkspresi ?? 'netral'
    if (eksNpc === 'marah' || eksNpc === 'kesal') {
      R(nx - 14, 29, 8, 3, '#2d2b45'); R(nx - 8, 32, 7, 3, '#2d2b45')
      R(nx + 7, 29, 8, 3, '#2d2b45'); R(nx + 2, 32, 7, 3, '#2d2b45')
    } else {
      const alisYNpc = eksNpc === 'terkejut' || eksNpc === 'kaget' ? 27 : 29
      R(nx - 14, alisYNpc, 9, 3, '#2d2b45'); R(nx + 5, alisYNpc, 9, 3, '#2d2b45')
    }
    const mataHNpc = eksNpc === 'terkejut' || eksNpc === 'kaget' ? 10 : eksNpc === 'sedih' ? 5 : 8
    R(nx - 13, 34, 6, mataHNpc, '#14121f'); R(nx + 4, 34, 6, mataHNpc, '#14121f')
    R(nx - 11, 35, 2, 3, '#fff'); R(nx + 6, 35, 2, 3, '#fff')
    if (ciriNpc.kacamata) {
      ctx.strokeStyle = '#14121f'; ctx.lineWidth = 2.5
      ctx.strokeRect(nx - 16, 31, 13, 14); ctx.strokeRect(nx + 1, 31, 13, 14)
      R(nx - 3, 36, 4, 2, '#14121f')
    }
    R(nx - 16, 43, 7, 5, 'rgba(242,167,195,.85)'); R(nx + 8, 43, 7, 5, 'rgba(242,167,195,.85)')
    if (eksNpc === 'senang') { R(nx - 6, 46, 12, 3, '#7a1f2b'); R(nx - 4, 49, 8, 3, '#c63b3b') }
    else if (eksNpc === 'terkejut' || eksNpc === 'kaget') R(nx - 4, 45, 9, 9, '#7a1f2b')
    else if (eksNpc === 'marah') { R(nx - 7, 47, 15, 5, '#7a1f2b'); R(nx - 5, 47, 4, 3, '#fff'); R(nx + 2, 47, 4, 3, '#fff') }
    else if (eksNpc === 'sedih') { R(nx - 5, 50, 11, 3, '#7a1f2b'); R(nx - 7, 48, 3, 2, '#7a1f2b'); R(nx + 5, 48, 3, 2, '#7a1f2b') }
    else if (eksNpc === 'kesal' || eksNpc === 'khawatir') R(nx - 5, 48, 12, 3, '#7a1f2b')
    else R(nx - 5, 46, 10, 3, '#7a1f2b')
    if (ciriNpc.khas === 'kumis') R(nx - 8, 44, 17, 3, 'rgba(20,18,31,.65)')
    if (ciriNpc.khas === 'pin-daun') { R(nx + 12, 68, 10, 6, '#5cbf4f'); R(nx + 15, 66, 3, 10, '#2f8f46') }
    if (ciriNpc.khas === 'celemek') { R(nx - 13, 66, 26, 32, '#fff8e6'); R(nx - 13, 66, 26, 5, '#e56b9a') }
    if (ciriNpc.khas === 'dasi') { R(nx - 4, 61, 8, 6, '#c63b3b'); R(nx - 3, 67, 6, 16, '#c63b3b') }
    if (ciriNpc.khas === 'bros') { R(nx + 11, 66, 8, 8, '#f6c945') }
    const dariKamu = frame % 2 === 0
    const gx = dariKamu ? 128 : 168
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#16372a'; ctx.lineWidth = 3
    ctx.beginPath(); ctx.roundRect(gx, 12, 72, 34, 12); ctx.fill(); ctx.stroke()
    ctx.beginPath()
    if (dariKamu) { ctx.moveTo(gx + 14, 44); ctx.lineTo(gx + 4, 58); ctx.lineTo(gx + 30, 45) }
    else { ctx.moveTo(gx + 52, 44); ctx.lineTo(gx + 64, 58); ctx.lineTo(gx + 40, 45) }
    ctx.closePath(); ctx.fill(); ctx.stroke()
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i <= frame % 3 ? '#2f8f46' : '#b8b8cc'
      ctx.beginPath(); ctx.arc(gx + 20 + i * 16, 29, 5, 0, Math.PI * 2); ctx.fill()
    }
  }
}

function PotretNpc({ npc, ekspresi }: { npc: (typeof NPC)[number]; ekspresi: Ekspresi }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = false
    const ciri = CIRI_NPC[npc.id] ?? { kulit: '#e0a878', rambut: '#14121f', gaya: 'pendek' }
    gambarPotret(ctx, 96, {
      kulit: ciri.kulit, rambut: ciri.rambut, gaya: ciri.gaya,
      hijab: npc.hijab, baju: npc.warna, ekspresi,
      kacamata: ciri.kacamata, topi: ciri.topi, khas: ciri.khas,
    })
  }, [npc, ekspresi])
  const simbol: Record<Ekspresi, string> = { netral: '', senang: '♥', khawatir: '…', kaget: '!', marah: '!', kesal: '?', sedih: '…', terkejut: '!' }
  return (
    <span className={`sh-potret-wrap sh-emosi-${ekspresi}`}>
      <canvas ref={ref} width={96} height={96} className="sh-potret-canvas" role="img" aria-label={`Potret ${npc.nama}, ekspresi ${ekspresi}`} />
      {simbol[ekspresi] && <span className="sh-gelembung-emosi" aria-hidden="true">{simbol[ekspresi]}</span>}
    </span>
  )
}

function AvatarPratinjau({ g }: { g: SekolahHijauSave }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = false
    gambarPotret(ctx, 96, {
      kulit: KULIT[g.look.kulit], rambut: WARNA_RAMBUT[g.look.warna],
      gaya: ['pendek', 'pendek', 'panjang', 'kuncir', 'keriting', 'hijab'][g.look.rambut],
      hijab: g.look.hijab ? WARNA_HIJAB[g.look.warnaHijab] : undefined,
      baju: pakaianById(g.look.pakaian).atas, ekspresi: 'senang',
      accKepala: g.acc.kepala, accWajah: g.acc.wajah,
    })
  }, [g])
  return (
    <div className="sh-avatar" aria-label="Pratinjau avatar" role="img">
      <canvas ref={ref} width={96} height={96} className="sh-potret-canvas sh-potret-besar" />
      <small>{g.nama || 'Kamu'} · {g.gender === 'P' ? 'Siswi' : 'Siswa'}{g.look.hijab ? ' berhijab' : ''} · {pakaianById(g.look.pakaian).nama}</small>
    </div>
  )
}

function BuatKarakter({ awal, batal, mulai }: { awal: SekolahHijauSave; batal: () => void; mulai: (g: SekolahHijauSave) => void }) {
  const [nama, setNama] = useState(awal.nama || '')
  const [gender, setGender] = useState<'L' | 'P'>('P')
  const [kulit, setKulit] = useState(1)
  const [rambut, setRambut] = useState(2)
  const [warna, setWarna] = useState(0)
  const [hijab, setHijab] = useState(awal.look.hijab)
  const [warnaHijab, setWarnaHijab] = useState(0)
  const [pakaian, setPakaian] = useState('seragam_siswi')
  const pilihGender = (gd: 'L' | 'P') => {
    setGender(gd)
    if (gd === 'L') { setHijab(false); setRambut(0); setPakaian('seragam_siswa') }
    else { setRambut(2); setPakaian(hijab ? 'seragam_siswi_hijab' : 'seragam_siswi') }
  }
  const pilihHijab = (pakai: boolean) => {
    setHijab(pakai)
    const calon = pakai ? `${pakaian}_hijab` : pakaian.replace(/_hijab$/, '')
    setPakaian(pakaianCocok(calon, 'P', pakai) ? calon : pakaianBawaan('P', pakai))
  }
  const [galat, setGalat] = useState('')
  const pratinjau: SekolahHijauSave = {
    ...freshSekolahHijau(nama), gender, look: { kulit, rambut, warna, hijab: gender === 'P' && hijab, warnaHijab, pakaian },
  }
  return (
    <div className="sh-shell sh-judul">
      <div className="sh-judul-kartu">
        <h2>Buat Karakter</h2>
        <AvatarPratinjau g={pratinjau} />
        <label className="sh-label">Nama (1-16 karakter)
          <input value={nama} maxLength={16} onChange={(e) => setNama(e.target.value)} placeholder="Nama panggilanmu" />
        </label>
        <div className="sh-baris-btn">
          <button type="button" className={`sh-btn ${gender === 'P' ? 'sh-dipilih' : ''}`} onClick={() => pilihGender('P')}>Siswi</button>
          <button type="button" className={`sh-btn ${gender === 'L' ? 'sh-dipilih' : ''}`} onClick={() => pilihGender('L')}>Siswa</button>
          {gender === 'P' && <button type="button" className={`sh-btn ${hijab ? 'sh-dipilih' : ''}`} onClick={() => pilihHijab(!hijab)}>{hijab ? 'Berhijab' : 'Tanpa hijab'}</button>}
        </div>
        <p className="sh-kecil">Warna kulit</p>
        <div className="sh-baris-btn">
          {KULIT.map((w, i) => <button key={w} type="button" className={`sh-btn sh-kecil-btn ${kulit === i ? 'sh-dipilih' : ''}`} style={{ background: w, color: i >= 2 ? '#f4f1ea' : '#16372a' }} onClick={() => setKulit(i)}>Kulit {i + 1}</button>)}
        </div>
        {!(gender === 'P' && hijab) && <>
          <p className="sh-kecil">Model rambut</p>
          <div className="sh-baris-btn">
            {(gender === 'L' ? [0, 1, 4] : [0, 1, 2, 3, 4, 5]).map((i) => <button key={RAMBUT[i]} type="button" className={`sh-btn sh-kecil-btn ${rambut === i ? 'sh-dipilih' : ''}`} onClick={() => { setRambut(i); if (i === 5) pilihHijab(true) }}>{RAMBUT[i]}</button>)}
          </div>
        </>}
        <p className="sh-kecil">Pakaian {gender === 'L' ? 'siswa' : hijab ? 'siswi berhijab' : 'siswi'}</p>
        <div className="sh-baris-btn">
          {PAKAIAN.filter((p) => p.kategori === kategoriPakaian(gender, gender === 'P' && hijab)).map((p) => (
            <button key={p.id} type="button" title={p.keterangan} className={`sh-btn sh-kecil-btn ${pakaian === p.id ? 'sh-dipilih' : ''}`} onClick={() => setPakaian(p.id)}>{p.nama}</button>
          ))}
        </div>
        <p className="sh-kecil">{hijab ? 'Warna hijab' : 'Warna rambut'}</p>
        <div className="sh-baris-btn">
          {(hijab ? WARNA_HIJAB : WARNA_RAMBUT).map((w, i) => (
            <button key={w} type="button" className="sh-btn sh-kecil-btn" style={{ background: w, color: i <= 2 ? '#f4f1ea' : '#16372a' }}
              onClick={() => (hijab ? setWarnaHijab(i) : setWarna(i))}>Warna {i + 1}</button>
          ))}
        </div>
        {galat && <p className="sh-galat">{galat}</p>}
        <button type="button" className="sh-btn sh-utama sh-besar" onClick={() => {
          const bersih = nama.trim()
          if (!bersih) { setGalat('Nama tidak boleh kosong.'); return }
          if (!/^[\p{L}\p{N} .-]+$/u.test(bersih)) { setGalat('Nama hanya huruf, angka, spasi, titik, dan tanda hubung.'); return }
          const baru = freshSekolahHijau(bersih)
          baru.mulai = true
          baru.gender = gender
          baru.look = { kulit, rambut, warna, hijab: gender === 'P' && hijab, warnaHijab, pakaian: pakaianCocok(pakaian, gender, gender === 'P' && hijab) ? pakaian : pakaianBawaan(gender, gender === 'P' && hijab) }
          mulai(baru)
        }}>Mulai Hari 1</button>
        <button type="button" className="sh-btn" onClick={batal}>Kembali</button>
      </div>
    </div>
  )
}

function Joystick({ joyRef }: { joyRef: React.MutableRefObject<{ x: number; y: number; aktif: boolean }> }) {
  const ref = useRef<HTMLDivElement>(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const gerak = (e: React.PointerEvent) => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2)
    let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2)
    const len = Math.hypot(dx, dy)
    if (len > 1) { dx /= len; dy /= len }
    if (len < 0.2) { dx = 0; dy = 0 }
    joyRef.current = { x: dx, y: dy, aktif: true }
    setKnob({ x: dx * 27, y: dy * 27 })
  }
  const lepas = () => { joyRef.current = { x: 0, y: 0, aktif: false }; setKnob({ x: 0, y: 0 }) }
  return (
    <div ref={ref} className="sh-joystick" role="application" aria-label="Joystick gerak"
      onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); gerak(e) }}
      onPointerMove={(e) => { if (joyRef.current.aktif) gerak(e) }}
      onPointerUp={lepas} onPointerCancel={lepas}>
      <span className="sh-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  )
}


// Kedai hidup + shift tugas: pesanan majemuk, stok terbatas, kembalian,
// kesabaran pelanggan, level naik, gagal adil (pelanggan pergi, bukan
// game over). Latihan di dalam panel; ekonomi inti tetap lewat daftar
// transaksi di bawahnya. Aset gambar sendiri di canvas.
type ItemKedai = { id: string; nama: string; harga: number; tolak?: boolean }
const ITEM_KEDAI: Record<'kantin' | 'koperasi' | 'bank', ItemKedai[]> = {
  kantin: [
    { id: 'gorengan', nama: 'Gorengan', harga: 2000 },
    { id: 'gelas_plastik', nama: 'Es teh', harga: 3000 },
    { id: 'tumbler', nama: 'Es teh tumbler', harga: 2500 },
    { id: 'buah_potong', nama: 'Buah potong', harga: 5000 },
    { id: 'botol_plastik', nama: 'Air botol', harga: 4000 },
    { id: 'kotak_makan', nama: 'Bekal sehat', harga: 8000 },
  ],
  koperasi: [
    { id: 'bibit_kangkung', nama: 'Bibit', harga: 2000 },
    { id: 'kompos', nama: 'Kompos', harga: 3000 },
    { id: 'kain_flanel', nama: 'Kain flanel', harga: 2000 },
    { id: 'nutrisi_ab', nama: 'Nutrisi AB', harga: 6000 },
    { id: 'sarung_tangan', nama: 'Sarung tangan', harga: 8000 },
    { id: 'kotak_makan', nama: 'Kotak makan', harga: 20000 },
  ],
  bank: [
    { id: 'botol_plastik', nama: 'Botol plastik', harga: 500 },
    { id: 'kaleng_minuman', nama: 'Kaleng', harga: 700 },
    { id: 'kardus', nama: 'Kardus', harga: 1000 },
    { id: 'kertas_bekas', nama: 'Kertas bekas', harga: 400 },
    { id: 'botol_kaca', nama: 'Botol kaca', harga: 800 },
    { id: 'sachet', nama: 'Sachet residu', harga: 0, tolak: true },
  ],
}
const PELANGGAN_KEDAI = [
  { nama: 'Nadia', warna: '#e56b9a', hijab: '#f2a7c3', sabar: 1.2, sifat: 'sabar' },
  { nama: 'Raka', warna: '#2a62a3', hijab: '', sabar: 0.75, sifat: 'buru-buru' },
  { nama: 'Sari', warna: '#2f8f46', hijab: '#a4e06a', sabar: 1.1, sifat: 'ramah' },
  { nama: 'Dimas', warna: '#f0803c', hijab: '', sabar: 0.9, sifat: 'lapar' },
  { nama: 'Laras', warna: '#6a3b8f', hijab: '#d8c8f2', sabar: 1, sifat: 'teliti' },
  { nama: 'Bimo', warna: '#c63b3b', hijab: '', sabar: 0.85, sifat: 'tidak sabaran' },
]
const acakKedai = (seed: number) => {
  let x = (seed * 2654435761) >>> 0
  x ^= x << 13; x ^= x >> 17; x ^= x << 5
  return (x >>> 0) / 4294967296
}

function KedaiHidup({ jenis, cuaca, menit, kurangiGerakan, beriToast }: {
  jenis: 'kantin' | 'koperasi' | 'bank'; cuaca: string; menit: number
  kurangiGerakan: boolean; beriToast: (t: string) => void
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const menu = ITEM_KEDAI[jenis]
  const bisaPesan = menu.filter((m) => !m.tolak)
  const target = 8
  const [level, setLevel] = useState(1)
  const [nomor, setNomor] = useState(0)
  const [fase, setFase] = useState<'rakit' | 'bayar' | 'selesai'>('rakit')
  const [nampan, setNampan] = useState<string[]>([])
  const [stok, setStok] = useState<Record<string, number>>(() => Object.fromEntries(menu.map((m) => [m.id, 3])))
  const [sabar, setSabar] = useState(50)
  const [skor, setSkor] = useState(0)
  const [streak, setStreak] = useState(0)
  const [benar, setBenar] = useState(0)
  const [pergi, setPergi] = useState(0)
  const [salah, setSalah] = useState(0)
  const [isiUlang, setIsiUlang] = useState(3)
  const [reaksi, setReaksi] = useState<{ emosi: string; simbol: string; teks: string; n: number }>({ emosi: 'netral', simbol: '', teks: '', n: 0 })
  const stateRef = useRef({ hati: 0 })
  const kini = PELANGGAN_KEDAI[nomor % PELANGGAN_KEDAI.length]
  const sabarMaks = Math.round(Math.max(26, 52 - level * 4) * kini.sabar)
  // Pesanan majemuk deterministik per pelanggan+level
  const pesanan: ItemKedai[] = (() => {
    const jumlah = level <= 1 ? 1 + Math.floor(acakKedai(nomor * 7 + level) * 2)
      : level === 2 ? 2 : level === 3 ? 2 + Math.floor(acakKedai(nomor * 11) * 2) : 3
    const hasil: ItemKedai[] = []
    for (let i = 0; i < jumlah; i++) {
      hasil.push(bisaPesan[Math.floor(acakKedai(nomor * 31 + level * 97 + i * 13 + jenis.length) * bisaPesan.length)])
    }
    return hasil
  })()
  const total = pesanan.reduce((s, m) => s + m.harga, 0)
  const dibayar = [5000, 10000, 20000, 50000, 100000].find((d) => d >= total) ?? 100000
  const kembalianBenar = jenis === 'bank' ? total : dibayar - total
  const opsiKembalian = (() => {
    const langkah = jenis === 'bank' ? 200 : 1000
    const opsi = [kembalianBenar, kembalianBenar + langkah, Math.max(0, kembalianBenar - langkah)]
    const unik = [...new Set(opsi)]
    while (unik.length < 3) unik.push(kembalianBenar + langkah * (unik.length + 1))
    return unik.sort((a, b) => acakKedai(a + nomor * 17) - acakKedai(b + nomor * 17))
  })()
  const diproses = benar + pergi

  const pelangganBerikut = (pesan: { emosi: string; simbol: string; teks: string }) => {
    setReaksi({ ...pesan, n: Date.now() })
    setNampan([])
    setFase('rakit')
    if (diproses + 1 >= target) { setFase('selesai'); return }
    setNomor((n) => n + 1)
  }
  // Kesabaran berjalan; habis = pelanggan pergi marah (gagal adil)
  useEffect(() => {
    if (fase === 'selesai') return
    setSabar(sabarMaks)
    const iv = window.setInterval(() => setSabar((s) => Math.max(0, s - 0.25)), 250)
    return () => window.clearInterval(iv)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nomor, level, fase === 'selesai'])
  useEffect(() => {
    if (sabar > 0 || fase === 'selesai') return
    setPergi((n) => n + 1); setStreak(0); sfx('error')
    pelangganBerikut({ emosi: 'marah', simbol: '!', teks: `${kini.nama} pergi kesal, antrean terlalu lama.` })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sabar <= 0])

  const ambil = (m: ItemKedai) => {
    if (fase !== 'rakit') return
    if (m.tolak) {
      setSalah((n) => n + 1); setSabar((s) => Math.max(1, s - 5)); sfx('error')
      setReaksi({ emosi: 'kesal', simbol: '?', teks: 'Sachet itu residu, bank sampah tidak menerimanya. Masuk tong abu.', n: Date.now() })
      return
    }
    if ((stok[m.id] ?? 0) <= 0) { beriToast(`Stok ${m.nama} habis. Isi ulang stok dulu.`); return }
    if (nampan.length >= 4) { beriToast('Nampan penuh, maksimal 4 item. Ketuk item di nampan untuk melepas.'); return }
    setStok((s) => ({ ...s, [m.id]: (s[m.id] ?? 0) - 1 }))
    setNampan((n) => [...n, m.id]); sfx('blip', 620)
  }
  const lepas = (idx: number) => {
    const id = nampan[idx]
    setStok((s) => ({ ...s, [id]: (s[id] ?? 0) + 1 }))
    setNampan((n) => n.filter((_, i) => i !== idx))
  }
  const sajikan = () => {
    const a = [...nampan].sort().join(',')
    const b = pesanan.map((m) => m.id).sort().join(',')
    if (a !== b) {
      setSalah((n) => n + 1); setSabar((s) => Math.max(1, s - 6)); sfx('error')
      setReaksi({ emosi: 'kesal', simbol: '?', teks: `${kini.nama}: Pesananku belum pas, cek lagi gelembung pesanannya.`, n: Date.now() })
      return
    }
    setFase('bayar'); sfx('blip', 740)
    setReaksi({ emosi: 'senang', simbol: '♥', teks: jenis === 'bank' ? `${kini.nama} menyetor rapi. Hitung nilai setornya.` : `${kini.nama}: Pas. Ini uangnya, kembaliannya berapa?`, n: Date.now() })
  }
  const bayar = (nilai: number) => {
    if (nilai !== kembalianBenar) {
      setSalah((n) => n + 1); setSabar((s) => Math.max(1, s - 5)); sfx('error')
      setReaksi({ emosi: 'kesal', simbol: '?', teks: `${kini.nama}: Hitung lagi ya, itu belum tepat.`, n: Date.now() })
      return
    }
    const poin = 100 + streak * 15 + Math.ceil(sabar)
    setSkor((s) => s + poin); setStreak((s) => s + 1); setBenar((n) => n + 1)
    stateRef.current.hati = performance.now(); sfx('sukses')
    pelangganBerikut({ emosi: 'senang', simbol: '♥', teks: `${kini.nama} senang. +${poin} poin shift.` })
  }
  const isiStok = () => {
    if (isiUlang <= 0) { beriToast('Isi ulang stok shift ini sudah habis.'); return }
    setIsiUlang((n) => n - 1)
    setStok((s) => Object.fromEntries(menu.map((m) => [m.id, (s[m.id] ?? 0) + 2])))
    setSabar((s) => Math.max(1, s - 4)); sfx('beli')
    setReaksi({ emosi: 'terkejut', simbol: '!', teks: 'Stok diisi ulang, tapi antrean menunggu. Kesabaran berkurang sedikit.', n: Date.now() })
  }
  const shiftBerikut = (naik: boolean) => {
    if (naik) setLevel((l) => Math.min(6, l + 1))
    setNomor(0); setBenar(0); setPergi(0); setSalah(0); setStreak(0); setSkor(0)
    setIsiUlang(3); setNampan([]); setFase('rakit')
    setStok(Object.fromEntries(menu.map((m) => [m.id, 3])))
    setReaksi({ emosi: 'netral', simbol: '', teks: naik ? 'Shift berikutnya: pesanan lebih ramai, pelanggan lebih tidak sabar.' : 'Shift diulang dari awal.', n: Date.now() })
  }
  const nilaiShift = benar >= 8 && salah <= 2 ? 'S' : benar >= 7 ? 'A' : benar >= 5 ? 'B' : benar >= 3 ? 'C' : 'D'
  const sabarPersen = Math.max(0, Math.min(100, sabar / sabarMaks * 100))

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let raf = 0
    const W = 640, H = 300
    const orang = (x: number, y: number, skala: number, warna: string, hijab: string, langkah: number, kulit = '#e0a878', emosi = '') => {
      const u = skala
      ctx.fillStyle = 'rgba(20,18,31,.3)'
      ctx.beginPath(); ctx.ellipse(x, y + 52 * u, 22 * u, 6 * u, 0, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#2d2b45'
      ctx.fillRect(x - 13 * u, y + 28 * u + Math.max(0, langkah) * 4 * u, 10 * u, 22 * u)
      ctx.fillRect(x + 3 * u, y + 28 * u + Math.max(0, -langkah) * 4 * u, 10 * u, 22 * u)
      ctx.fillStyle = warna; ctx.fillRect(x - 19 * u, y - 6 * u, 38 * u, 38 * u)
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x - 19 * u, y - 6 * u, 38 * u, 7 * u)
      ctx.fillStyle = warna
      const ayun = emosi === 'marah' ? 10 : 5
      ctx.fillRect(x - 27 * u, y - 2 * u - langkah * ayun * u, 9 * u, 28 * u)
      ctx.fillRect(x + 18 * u, y - 2 * u + langkah * ayun * u, 9 * u, 28 * u)
      if (hijab) {
        ctx.fillStyle = hijab; ctx.fillRect(x - 19 * u, y - 42 * u, 38 * u, 44 * u)
        ctx.fillStyle = kulit; ctx.fillRect(x - 12 * u, y - 36 * u, 24 * u, 26 * u)
      } else {
        ctx.fillStyle = kulit; ctx.fillRect(x - 15 * u, y - 40 * u, 30 * u, 32 * u)
        ctx.fillStyle = '#14121f'; ctx.fillRect(x - 16 * u, y - 44 * u, 32 * u, 13 * u)
      }
      ctx.fillStyle = '#14121f'
      if (emosi === 'marah' || emosi === 'kesal') {
        ctx.save(); ctx.translate(x - 6 * u, y - 27 * u); ctx.rotate(0.6); ctx.fillRect(-5 * u, -1.5 * u, 10 * u, 3 * u); ctx.restore()
        ctx.save(); ctx.translate(x + 7 * u, y - 27 * u); ctx.rotate(-0.6); ctx.fillRect(-5 * u, -1.5 * u, 10 * u, 3 * u); ctx.restore()
        ctx.fillRect(x - 5 * u, y - 13 * u, 10 * u, 3 * u)
      } else if (emosi === 'sedih') {
        ctx.fillRect(x - 8 * u, y - 22 * u, 4 * u, 3 * u); ctx.fillRect(x + 5 * u, y - 22 * u, 4 * u, 3 * u)
        ctx.fillRect(x - 5 * u, y - 12 * u, 10 * u, 2 * u)
        ctx.fillStyle = '#4aa3d6'; ctx.fillRect(x + 11 * u, y - 19 * u, 3 * u, 6 * u)
      } else {
        ctx.fillRect(x - 8 * u, y - 24 * u, 4 * u, 6 * u)
        ctx.fillRect(x + 5 * u, y - 24 * u, 4 * u, 6 * u)
        if (emosi === 'senang') { ctx.fillStyle = '#7a1f2b'; ctx.fillRect(x - 5 * u, y - 15 * u, 11 * u, 4 * u) }
      }
      ctx.fillStyle = emosi === 'marah' ? 'rgba(198,59,59,.75)' : 'rgba(242,167,195,.85)'
      ctx.fillRect(x - 14 * u, y - 17 * u, 7 * u, 4 * u)
      ctx.fillRect(x + 8 * u, y - 17 * u, 7 * u, 4 * u)
    }
    const gambarKedai = (now: number) => {
      const malam = menit >= 17 * 60 || menit < 6 * 60
      ctx.fillStyle = malam ? '#4a3428' : '#f2e3c2'; ctx.fillRect(0, 0, W, H)
      ctx.fillStyle = malam ? '#5e3b24' : '#c08a52'; ctx.fillRect(0, 228, W, 72)
      ctx.strokeStyle = 'rgba(90,58,36,.5)'; ctx.lineWidth = 2
      for (let x = 0; x < W; x += 64) { ctx.beginPath(); ctx.moveTo(x, 228); ctx.lineTo(x - 22, H); ctx.stroke() }
      ctx.fillStyle = malam ? '#16324f' : '#9ad9f2'; ctx.fillRect(28, 34, 150, 118)
      ctx.strokeStyle = '#5e3b24'; ctx.lineWidth = 8; ctx.strokeRect(28, 34, 150, 118)
      ctx.beginPath(); ctx.moveTo(103, 34); ctx.lineTo(103, 152); ctx.stroke()
      if (cuaca === 'hujan') {
        ctx.strokeStyle = 'rgba(220,240,255,.85)'; ctx.lineWidth = 2
        for (let i = 0; i < 26; i++) {
          const rx = 36 + ((i * 53 + (kurangiGerakan ? 0 : now / 7)) % 134)
          const ry = 40 + ((i * 37 + (kurangiGerakan ? 0 : now / 4)) % 104)
          ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 11); ctx.stroke()
        }
      } else {
        ctx.fillStyle = malam ? '#f4f1ea' : '#f6c945'
        ctx.beginPath(); ctx.arc(140, 66, malam ? 15 : 21, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,.9)'
        ctx.beginPath(); ctx.ellipse(72, 66, 30, 11, 0, 0, Math.PI * 2); ctx.fill()
      }
      // detail ruangan per jenis
      if (jenis === 'kantin') {
        ctx.fillStyle = '#8a5a36'; ctx.fillRect(36, 196, 110, 12); ctx.fillRect(48, 208, 10, 34); ctx.fillRect(124, 208, 10, 34)
        ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.ellipse(74, 192, 22, 7, 0, 0, Math.PI * 2); ctx.fill()
        ctx.save(); ctx.translate(62, 172); ctx.scale(1.1, 1.1); gambarIkon(ctx, 'gorengan'); ctx.restore()
        ctx.save(); ctx.translate(104, 168); ctx.scale(1.1, 1.1); gambarIkon(ctx, 'gelas_plastik'); ctx.restore()
      } else if (jenis === 'koperasi') {
        ctx.fillStyle = '#8a5a36'; ctx.fillRect(24, 168, 150, 9); ctx.fillRect(24, 206, 150, 9)
        for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(34 + i * 36, 140); ctx.scale(1.15, 1.15); gambarIkon(ctx, menu[i].id); ctx.restore() }
        for (let i = 0; i < 3; i++) { ctx.fillStyle = '#f6c945'; ctx.fillRect(40 + i * 44, 182, 26, 13) }
      } else {
        ctx.fillStyle = '#4a4a6a'; ctx.fillRect(44, 188, 86, 52)
        ctx.fillStyle = '#9ad9f2'; ctx.fillRect(56, 196, 62, 22)
        ctx.fillStyle = '#16372a'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center'
        ctx.fillText(`${total}`, 87, 212)
        ctx.fillStyle = '#c08a52'; ctx.fillRect(140, 196, 44, 46)
        ctx.save(); ctx.translate(150, 172); ctx.scale(1.1, 1.1); gambarIkon(ctx, 'botol_plastik'); ctx.restore()
      }
      ctx.fillStyle = '#16372a'; ctx.fillRect(216, 30, 196, 74)
      ctx.strokeStyle = '#8a5a36'; ctx.lineWidth = 6; ctx.strokeRect(216, 30, 196, 74)
      ctx.fillStyle = '#f4f1ea'; ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'left'
      ctx.fillText(jenis === 'kantin' ? 'MENU HARI INI' : jenis === 'koperasi' ? 'KOPERASI HIJAU' : 'BANK SAMPAH', 232, 58)
      ctx.font = '13px sans-serif'; ctx.fillStyle = '#d8f2a0'
      ctx.fillText(`Shift level ${level} · Skor ${skor}`, 232, 84)
      for (let i = 0; i < 3; i++) {
        ctx.save(); ctx.translate(452 + i * 56, 44); ctx.scale(1.7, 1.7); gambarIkon(ctx, menu[i].id); ctx.restore()
      }
      ctx.fillStyle = '#8a5a36'; ctx.fillRect(440, 92, 176, 9)
      for (const lx of [150, 320, 490]) {
        ctx.strokeStyle = '#3b2418'; ctx.lineWidth = 3
        ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, 26); ctx.stroke()
        const g = ctx.createRadialGradient(lx, 40, 3, lx, 40, malam ? 105 : 72)
        g.addColorStop(0, malam ? 'rgba(255,214,140,.75)' : 'rgba(255,230,160,.5)')
        g.addColorStop(1, 'rgba(255,230,160,0)')
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, 40, malam ? 105 : 72, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = '#f6c945'; ctx.beginPath(); ctx.arc(lx, 38, 13, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = '#c9633a'; ctx.beginPath(); ctx.arc(lx, 34, 17, Math.PI, 0); ctx.fill()
      }
      orang(500, 168, 1.05, jenis === 'bank' ? '#f0803c' : '#2f8f46', jenis === 'kantin' ? '#f2a7c3' : '', 0, '#e0a878', reaksi.emosi)
      ctx.fillStyle = '#8a5a36'; ctx.fillRect(392, 196, 228, 66)
      ctx.fillStyle = '#a8743f'; ctx.fillRect(384, 186, 244, 16)
      ctx.fillStyle = 'rgba(154,217,242,.5)'; ctx.fillRect(404, 150, 92, 38)
      ctx.strokeStyle = '#5e3b24'; ctx.lineWidth = 4; ctx.strokeRect(404, 150, 92, 38)
      for (let i = 0; i < 3; i++) {
        ctx.save(); ctx.translate(414 + i * 28, 156); ctx.scale(1.05, 1.05); gambarIkon(ctx, menu[i].id); ctx.restore()
      }
      if (!kurangiGerakan) {
        ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3
        for (let i = 0; i < 3; i++) {
          const sx = 428 + i * 26, faseUap = (now / 900 + i * 0.33) % 1
          ctx.globalAlpha = 1 - faseUap
          ctx.beginPath(); ctx.moveTo(sx, 146 - faseUap * 26)
          ctx.quadraticCurveTo(sx + 6, 136 - faseUap * 26, sx, 126 - faseUap * 26); ctx.stroke()
        }
        ctx.globalAlpha = 1
      }
      const t = kurangiGerakan ? 0 : now
      for (let i = 2; i >= 0; i--) {
        const p = PELANGGAN_KEDAI[(nomor + i) % PELANGGAN_KEDAI.length]
        const slotX = 322 - i * 92
        const emosiDepan = i === 0 ? (sabarPersen < 25 ? 'marah' : sabarPersen < 50 ? 'kesal' : reaksi.emosi) : ''
        const goyang = i === 0 && emosiDepan === 'marah' && !kurangiGerakan ? Math.sin(t / 60) * 3 : 0
        const langkah = kurangiGerakan ? 0 : Math.sin(t / 180 + i * 2) * (i === 0 ? 0.12 : 0.5)
        orang(slotX + goyang, 196, 1.02, p.warna, p.hijab, langkah, '#e0a878', emosiDepan)
        if (i === 0 && fase !== 'selesai') {
          const lebar = Math.max(64, pesanan.length * 38 + 16)
          ctx.fillStyle = '#ffffff'
          ctx.beginPath(); ctx.roundRect(slotX - lebar / 2, 84, lebar, 48, 14); ctx.fill()
          ctx.beginPath(); ctx.moveTo(slotX - 6, 130); ctx.lineTo(slotX + 8, 130); ctx.lineTo(slotX, 144); ctx.closePath(); ctx.fill()
          pesanan.forEach((m, j) => {
            ctx.save(); ctx.translate(slotX - lebar / 2 + 10 + j * 38, 90); ctx.scale(1.45, 1.45); gambarIkon(ctx, m.id); ctx.restore()
          })
          // bar kesabaran di atas pelanggan
          ctx.fillStyle = 'rgba(20,18,31,.55)'; ctx.fillRect(slotX - 38, 70, 76, 9)
          ctx.fillStyle = sabarPersen > 50 ? '#5cbf4f' : sabarPersen > 25 ? '#f6c945' : '#c63b3b'
          ctx.fillRect(slotX - 36, 72, 72 * sabarPersen / 100, 5)
          if (emosiDepan === 'marah' || emosiDepan === 'kesal') {
            ctx.fillStyle = '#c63b3b'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center'
            ctx.fillText(emosiDepan === 'marah' ? '!' : '?', slotX + 46, 84)
          }
        }
      }
      const sejakHati = now - stateRef.current.hati
      if (stateRef.current.hati && sejakHati < 1400) {
        ctx.globalAlpha = 1 - sejakHati / 1400
        ctx.fillStyle = '#e56b9a'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center'
        ctx.fillText('♥', 322, 96 - sejakHati / 22)
        ctx.globalAlpha = 1
      }
      if (!kurangiGerakan) raf = requestAnimationFrame(gambarKedai)
    }
    raf = requestAnimationFrame(gambarKedai)
    return () => cancelAnimationFrame(raf)
  }, [nomor, cuaca, menit, kurangiGerakan, jenis, level, skor, sabarPersen, reaksi.emosi, fase, total, menu, pesanan])

  return (
    <div className="sh-kedai">
      <canvas ref={ref} width={640} height={300} className="sh-kedai-canvas" role="img"
        aria-label={`Shift ${jenis} level ${level}: ${kini.nama} memesan ${pesanan.map((m) => m.nama).join(', ')}`} />
      <div className="sh-kedai-isi">
        <div className="sh-kedai-status">
          <span>Level {level}</span><span>Skor {skor}</span><span>Beruntun {streak}</span>
          <span>{jenis === 'bank' ? 'Penyetor' : 'Dilayani'} {benar}/{target}</span>
          {pergi > 0 && <span className="sh-kedai-pergi">Pergi {pergi}</span>}
        </div>
        {fase === 'selesai' ? (
          <div className="sh-kedai-selesai">
            <strong>Shift selesai, nilai {nilaiShift}</strong>
            <span>Benar {benar}, pergi {pergi}, salah {salah}, skor {skor}. {nilaiShift === 'S' || nilaiShift === 'A' ? 'Antrean rapi, pelanggan senang.' : 'Coba lagi, perhatikan gelembung pesanan dan stok.'}</span>
            <div className="sh-baris-btn">
              <button type="button" className="sh-btn sh-utama" onClick={() => shiftBerikut(true)}>Shift level {Math.min(6, level + 1)}</button>
              <button type="button" className="sh-btn" onClick={() => shiftBerikut(false)}>Ulangi level {level}</button>
            </div>
          </div>
        ) : (
          <>
            <div className="sh-kedai-sabar" aria-label={`Kesabaran ${kini.nama} ${Math.ceil(sabar)} detik`}>
              <span>{kini.nama} ({kini.sifat})</span>
              <span className="sh-bar"><i style={{ width: `${sabarPersen}%`, background: sabarPersen > 50 ? '#5cbf4f' : sabarPersen > 25 ? '#f6c945' : '#c63b3b' }} /></span>
              <span>{Math.ceil(sabar)} dtk</span>
            </div>
            {reaksi.teks && <p key={reaksi.n} className={`sh-kedai-reaksi sh-emosi-${reaksi.emosi}`}>{reaksi.simbol && <b>{reaksi.simbol}</b>} {reaksi.teks}</p>}
            <p className="sh-kedai-pesanan">
              {jenis === 'bank' ? 'Setoran yang diterima: ' : 'Pesanan: '}
              {pesanan.map((m, i) => {
                const sudah = nampan.filter((id) => id === m.id).length
                const perlu = pesanan.filter((x) => x.id === m.id).length
                return <span key={i} className={sudah >= perlu ? 'sh-pesanan-ok' : ''}>{m.nama}{sudah >= perlu ? ' ✓' : ''}{i < pesanan.length - 1 ? ' + ' : ''}</span>
              })}
              {' '}· Total {fmtRp(total)}
            </p>
            {fase === 'rakit' ? (
              <>
                <div className="sh-kedai-grid">
                  {menu.map((m) => (
                    <button key={m.id} type="button" className={`sh-kedai-item ${m.tolak ? 'sh-kedai-tolak' : ''}`}
                      disabled={!m.tolak && (stok[m.id] ?? 0) <= 0} onClick={() => ambil(m)}
                      aria-label={`Ambil ${m.nama}, stok ${stok[m.id] ?? 0}`}>
                      <IkonItem id={m.id} ukuran={30} label="" />
                      <span>{m.nama}</span>
                      <small>{m.tolak ? 'residu, tolak' : `${fmtRp(m.harga)} · stok ${stok[m.id] ?? 0}`}</small>
                    </button>
                  ))}
                </div>
                <div className="sh-kedai-nampan" aria-label="Isi nampan">
                  <span>{jenis === 'bank' ? 'Karung:' : 'Nampan:'}</span>
                  {nampan.length === 0 && <small>kosong, ketuk item di atas</small>}
                  {nampan.map((id, i) => (
                    <button key={i} type="button" className="sh-nampan-chip" onClick={() => lepas(i)} aria-label={`Lepas ${menu.find((m) => m.id === id)?.nama}`}>
                      <IkonItem id={id} ukuran={20} label="" />{menu.find((m) => m.id === id)?.nama} ×
                    </button>
                  ))}
                </div>
                <div className="sh-baris-btn">
                  <button type="button" className="sh-btn sh-utama sh-kedai-saji" onClick={sajikan}>
                    {jenis === 'bank' ? `Terima setoran ${kini.nama}` : `Sajikan ke ${kini.nama}`}
                  </button>
                  <button type="button" className="sh-btn" onClick={isiStok} disabled={isiUlang <= 0}>
                    Isi ulang stok ({isiUlang})
                  </button>
                </div>
              </>
            ) : (
              <div className="sh-kedai-bayar">
                <p>{jenis === 'bank'
                  ? `Nilai setor ${kini.nama} berapa?`
                  : `Total ${fmtRp(total)}, ${kini.nama} membayar ${fmtRp(dibayar)}. Kembaliannya?`}</p>
                <div className="sh-baris-btn">
                  {opsiKembalian.map((o) => (
                    <button key={o} type="button" className="sh-btn sh-utama" onClick={() => bayar(o)}>{fmtRp(o)}</button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function PanelBantuan({ tutup }: { tutup: () => void }) {
  return (
    <div className="sh-panel-isi">
      <h3>Cara Bermain</h3>
      <ul className="sh-daftar-teks">
        <li>Gerak: joystick di kiri bawah, atau WASD dan tombol panah. Tahan Shift untuk lari.</li>
        <li>Interaksi: tombol A, atau E, Enter, Spasi. Batal dan tutup: tombol B atau Esc.</li>
        <li>Menu cepat: Tas (I), Jurnal (J), Ponsel (P), Skor (K).</li>
        <li>Satu hari: bangun di rumah, sarapan, isi tumbler, berangkat, pelajaran, istirahat, sore bebas, pulang, tidur.</li>
        <li>Waktu maju lewat aksi. Bila buntu, pakai Tunggu di menu.</li>
        <li>Tong lima bak: hijau Organik, kuning Anorganik (plastik), biru Kertas, abu Residu, merah B3.</li>
        <li>Selesaikan 24 milestone dalam 33 hari. Hari 32 penilaian empat pos, hari 33 ending.</li>
        <li>Progres tersimpan di akun. Rumahmu dua lantai: naik tangga di ruang keluarga untuk ke kamar, ruang belajar, dan balkon.</li>
      </ul>
      <button type="button" className="sh-btn sh-utama" onClick={tutup}>Mengerti</button>
    </div>
  )
}
function PanelTentang({ tutup }: { tutup: () => void }) {
  return (
    <div className="sh-panel-isi">
      <h3>Tentang</h3>
      <p>Adiwiyata Simulator: Sekolahku Hijau versi 1.0, sekolah fiksi {NAMA_SEKOLAH}.</p>
      <p>Game ini fiksi edukasi. Cerita dan tokohnya fiksi, prosedur penilaian Adiwiyata di dalam game adalah penyederhanaan. Untuk pedoman resmi, baca pedoman Adiwiyata dari kementerian lingkungan hidup yang berlaku.</p>
      <p>Skema warna tong adalah skema tong di sekolah ini. Tanpa emoji di UI, semua ikon digambar pixel dan teks.</p>
      <button type="button" className="sh-btn sh-utama" onClick={tutup}>Tutup</button>
    </div>
  )
}

function KuisPanel({ judul, kat, jumlah, detik, onSelesai }: {
  judul: string; kat: string | null; jumlah: number; detik: number
  onSelesai: (benar: number, total: number) => void
}) {
  const soal = useMemo(() => soalAcak(kat, jumlah), [kat, jumlah])
  return <Kuis judul={judul} soal={soal} detikPerSoal={detik} onSelesai={onSelesai} />
}

function PelajaranPanel({ mapel, blok, jumlah, detik, onSelesai }: {
  mapel: string; blok: number; jumlah: number; detik: number
  onSelesai: (benar: number, total: number) => void
}) {
  const [mulai, setMulai] = useState(false)
  const soal = useMemo(() => soalAcak(KAT_MAPEL[mapel] ?? null, jumlah), [mapel, jumlah])
  if (!mulai) {
    return (
      <div className="sh-panel-isi">
        <h3>Pelajaran {mapel} (blok {'ABC'[blok]})</h3>
        <p className="sh-dialog-teks">Guru: {KALIMAT_GURU[mapel] ?? 'Kita kaitkan pelajaran hari ini dengan lingkungan sekolah.'}</p>
        <p className="sh-kecil">{jumlah} soal pilihan ganda. Pengetahuan naik dari kehadiran dan jawaban benar.</p>
        <button type="button" className="sh-btn sh-utama" onClick={() => { setMulai(true); sfx('bel') }}>Mulai pelajaran</button>
      </div>
    )
  }
  return <Kuis judul={`Pelajaran ${mapel} (blok ${'ABC'[blok]})`} soal={soal} detikPerSoal={detik} onSelesai={onSelesai} />
}

function PenilaianFlow({ onSelesai }: { onSelesai: (bonus: number[]) => void }) {
  const [pos, setPos] = useState(0)
  const [bonus, setBonus] = useState<number[]>([])
  const soalPos = useMemo(() => soalAcak('adiwiyata', 5), [pos])
  const namaPos = ['Pos Kebijakan (wawancara Bu Sulastri)', 'Pos Kurikulum (observasi Kak Laras)', 'Pos Kegiatan (demonstrasi pilah)', 'Pos Sarana (inspeksi dipandu kamu)']
  if (pos >= 4) return null
  if (pos === 2) {
    return (
      <div>
        <p className="sh-kecil">{namaPos[pos]}</p>
        <Pilah onSelesai={(skor) => {
          const b = [...bonus, Math.min(5, Math.floor(skor / 20))]
          setBonus(b)
          if (pos + 1 >= 4) onSelesai(b); else setPos(pos + 1)
        }} />
      </div>
    )
  }
  return (
    <div>
      <p className="sh-kecil">{namaPos[pos]}</p>
      <Kuis key={pos} judul={namaPos[pos]} soal={soalPos} detikPerSoal={20} onSelesai={(benar) => {
        const b = [...bonus, Math.min(5, benar)]
        setBonus(b)
        if (pos + 1 >= 4) onSelesai(b); else setPos(pos + 1)
      }} />
    </div>
  )
}

// --- Gambar dunia pixel detail di canvas ---
function gambar(canvas: HTMLCanvasElement | null, s: SekolahHijauSave, pos: { x: number; y: number; dir: string }, now: number, kurangiGerakan = false, target: { x: number; y: number } | null = null) {
  if (!canvas) return
  const parent = canvas.parentElement
  if (!parent) return
  const w = parent.clientWidth, h = parent.clientHeight
  if (!w || !h) return
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.imageSmoothingEnabled = false
  const m = PETA[s.peta]
  // Tile ringkas: landscape ~10,5 tile setinggi layar, portrait ~10,5
  // selebar panggung 16:9, jadi dunia terlihat luas dan HUD/kontrol
  // tidak menutup permainan. Dibatasi 30-40px supaya tetap terbaca.
  const tile = Math.round(Math.max(30, Math.min(40, w < h ? w / 10.5 : h / 10.5)))
  const lihatX = pos.dir === 'left' ? -tile * 0.32 : pos.dir === 'right' ? tile * 0.32 : 0
  const lihatY = pos.dir === 'up' ? -tile * 0.22 : pos.dir === 'down' ? tile * 0.22 : 0
  const camTujuanX = Math.max(0, Math.min(Math.max(0, m.w * tile - w), pos.x * tile - w / 2 + lihatX))
  const camTujuanY = Math.max(0, Math.min(Math.max(0, m.h * tile - h), pos.y * tile - h / 2 + tile * 0.4 + lihatY))
  // Kamera halus (lerp), snap saat ganti peta
  if (canvas.dataset.petaKamera !== s.peta || kurangiGerakan) {
    if (canvas.dataset.petaKamera && !kurangiGerakan) canvas.dataset.fadeMulai = String(now)
    canvas.dataset.petaKamera = s.peta
    canvas.dataset.camX = String(camTujuanX); canvas.dataset.camY = String(camTujuanY)
  }
  const dtKamera = Math.min(0.05, Math.max(0.001, (now - Number(canvas.dataset.nowLalu ?? now)) / 1000))
  canvas.dataset.nowLalu = String(now)
  const kKamera = kurangiGerakan ? 1 : 1 - Math.exp(-7 * dtKamera)
  const camX = Number(canvas.dataset.camX ?? camTujuanX) + (camTujuanX - Number(canvas.dataset.camX ?? camTujuanX)) * kKamera
  const camY = Number(canvas.dataset.camY ?? camTujuanY) + (camTujuanY - Number(canvas.dataset.camY ?? camTujuanY)) * kKamera
  canvas.dataset.camX = String(camX); canvas.dataset.camY = String(camY)
  const ox = m.w * tile < w ? (w - m.w * tile) / 2 : -camX
  const oy = m.h * tile < h ? (h - m.h * tile) / 2 : -camY
  const antri: { y: number; f: () => void }[] = []
  const px = (x: number) => ox + x * tile
  const py = (y: number) => oy + y * tile
  const R = (x: number, y: number, rw: number, rh: number, warna: string) => { ctx.fillStyle = warna; ctx.fillRect(px(x), py(y), rw * tile, rh * tile) }
  const acak = (x: number, y: number, n: number) => ((x * 73856093) ^ (y * 19349663) ^ (n * 83492791)) >>> 0
  // Latar luar peta: langit/tanah jauh bertekstur
  ctx.fillStyle = m.indoor ? '#3b2418' : '#2f7a3e'; ctx.fillRect(0, 0, w, h)
  // Lantai per peta bertekstur
  const palet: Record<string, [string, string, string]> = {
    rumah: ['#e8c88a', '#dcb87e', '#c9a05e'], rumah2: ['#ecd2a0', '#e2c28c', '#c9a05e'], halaman: ['#a8cf8e', '#9ac47e', '#7fae63'],
    kelas: ['#e6ddc8', '#d9cdb2', '#b8a888'], kantin: ['#f2e3c2', '#e6d3ac', '#c9ae7e'],
    kebun: ['#6fbf57', '#63ad4e', '#4d8f3e'], bank: ['#d8d2c4', '#c9c0aa', '#a89c80'],
    sekretariat: ['#dfe8d2', '#ccd8ba', '#a8ba92'],
  }
  const [f1, f2, f3] = palet[s.peta] ?? palet.halaman
  const tx0 = Math.max(0, Math.floor(-ox / tile) - 1), tx1 = Math.min(m.w - 1, Math.ceil((w - ox) / tile) + 1)
  const ty0 = Math.max(0, Math.floor(-oy / tile) - 1), ty1 = Math.min(m.h - 1, Math.ceil((h - oy) / tile) + 1)
  R(0, 0, m.w, m.h, f1)
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
    const a = acak(x, y, 1)
    // Bercak warna organik besar, bukan papan catur
    if (a % 4 === 0) { ctx.fillStyle = f2; ctx.globalAlpha = m.indoor ? 0.4 : 0.85; ctx.beginPath(); ctx.ellipse(px(x + 0.5), py(y + 0.55), tile * 0.62, tile * 0.4, (a % 7) / 7, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1 }
    if (a % 9 === 0 && !m.indoor) { ctx.fillStyle = f3; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.ellipse(px(x + 0.35), py(y + 0.4), tile * 0.34, tile * 0.2, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1 }
    if (m.indoor) {
      R(x, y + 0.97, 1, 0.03, 'rgba(90,60,30,.28)'); R(x + 0.97, y, 0.03, 1, 'rgba(90,60,30,.16)')
      if (s.peta === 'rumah' || s.peta === 'rumah2') { // papan kayu memanjang
        if (y % 2 === 0) R(x, y + 0.5, 1, 0.025, 'rgba(90,60,30,.2)')
        if (a % 4 === 0) R(x + 0.12, y + 0.24 + (a % 40) / 90, 0.55, 0.04, 'rgba(90,60,30,.3)')
      } else { // ubin: motif titik tengah + kilau
        if ((x + y) % 2 === 0) R(x + 0.44, y + 0.44, 0.12, 0.12, 'rgba(120,95,60,.22)')
        if (a % 6 === 0) R(x + 0.15, y + 0.15, 0.3, 0.05, 'rgba(255,255,255,.4)')
      }
      if (s.peta === 'kantin' && (x * 3 + y) % 7 === 0) R(x + 0.38, y + 0.38, 0.24, 0.24, 'rgba(198,59,59,.16)')
    } else {
      // rumput rapat: rumpun helai, bunga, kerikil, bercak tanah
      const rumpun = a % 5 === 0 ? 0 : 1 + (a % 3)
      for (let i = 0; i < rumpun; i++) {
        const gx = x + 0.12 + ((a >> (i * 4)) % 70) / 100, gy = y + 0.45 + ((a >> (i * 3 + 2)) % 42) / 100
        R(gx, gy, 0.05, 0.15, i % 2 ? 'rgba(47,143,70,.75)' : 'rgba(61,163,85,.75)')
        R(gx + 0.065, gy + 0.04, 0.045, 0.11, 'rgba(92,191,79,.7)')
      }
      if (a % 11 === 0) {
        const fx = x + 0.3 + (a % 40) / 100, fy = y + 0.35 + (a % 30) / 100
        R(fx, fy + 0.1, 0.05, 0.18, '#235c3a')
        ctx.fillStyle = ['#f6c945', '#f2a7c3', '#ffffff', '#e56b9a'][a % 4]
        ctx.beginPath(); ctx.arc(px(fx + 0.03), py(fy), tile * 0.085, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = '#f0803c'; ctx.beginPath(); ctx.arc(px(fx + 0.03), py(fy), tile * 0.035, 0, Math.PI * 2); ctx.fill()
      }
      if (a % 19 === 0) R(x + 0.22, y + 0.68, 0.5, 0.18, 'rgba(94,59,36,.4)')
      if (a % 13 === 0) { ctx.fillStyle = 'rgba(160,155,140,.8)'; ctx.beginPath(); ctx.ellipse(px(x + 0.7), py(y + 0.78), tile * 0.11, tile * 0.06, 0, 0, Math.PI * 2); ctx.fill() }
    }
  }
  // Jalan setapak halaman/kebun
  if (s.peta === 'halaman' || s.peta === 'kebun') {
    const jalan: [number, number, number, number][] = s.peta === 'halaman'
      ? [[5, 3, 21, 1.4], [14.6, 3, 1.8, 16], [5, 12, 21, 1.4]]
      : [[2, 8.4, 24, 1.4], [12.4, 3, 1.6, 13]]
    for (const [jx, jy, jw, jh] of jalan) {
      R(jx - 0.08, jy - 0.08, jw + 0.16, jh + 0.16, '#b89a6a')
      R(jx, jy, jw, jh, '#ecdfc2')
      const langkah = 0.92
      for (let sx = jx; sx < jx + jw - 0.2; sx += langkah) for (let sy = jy; sy < jy + jh - 0.2; sy += langkah) {
        const a = acak(Math.round(sx * 10), Math.round(sy * 10), 3)
        ctx.fillStyle = ['#e2d2ae', '#e9dcbc', '#dcc9a0'][a % 3]
        ctx.beginPath(); ctx.roundRect(px(sx + 0.05), py(sy + 0.05), tile * (langkah - 0.1), tile * (langkah - 0.1), tile * 0.14); ctx.fill()
        if (a % 5 === 0) R(sx + 0.2, sy + 0.55, 0.3, 0.06, 'rgba(120,95,60,.35)')
      }
    }
  }
  if (s.peta === 'rumah' || s.peta === 'rumah2') {
    // Warna lantai per ruang supaya denah terbaca sekilas di HP
    const zona: [number, number, number, number, string][] = s.peta === 'rumah'
      ? [[1, 1.6, 7, 13, 'rgba(42,98,163,.13)'], [8.3, 1.6, 7.7, 7, 'rgba(198,59,59,.10)'], [16.3, 1.6, 6.7, 7, 'rgba(240,128,60,.14)'], [8.3, 8.8, 7.7, 5.8, 'rgba(138,90,54,.13)'], [16.3, 8.8, 3.7, 5.8, 'rgba(74,163,214,.20)'], [20.3, 8.8, 2.7, 5.8, 'rgba(154,217,242,.20)']]
      : [[1, 1.6, 7, 7, 'rgba(42,98,163,.13)'], [1, 8.8, 7, 5.8, 'rgba(106,59,143,.12)'], [8.3, 1.6, 7.7, 7, 'rgba(229,107,154,.13)'], [8.3, 8.8, 7.7, 5.8, 'rgba(47,143,70,.12)'], [16.3, 1.6, 6.7, 7, 'rgba(246,201,69,.16)'], [16.3, 8.8, 3.7, 5.8, 'rgba(74,163,214,.20)'], [20.3, 8.8, 2.7, 5.8, 'rgba(92,191,79,.16)']]
    for (const [zx, zy, zw, zh, zwarna] of zona) R(zx, zy, zw, zh, zwarna)
    // Ubin kamar mandi + balkon
    for (let y = 9; y < 15; y++) for (let x = 16; x < 23; x++) {
      if ((x + y) % 2 === 0) R(x + 0.06, y + 0.06, 0.88, 0.88, 'rgba(255,255,255,.20)')
    }
    // Karpet ruang keluarga / santai dan ruang tamu / kamar
    const karpet = (kx: number, ky: number, kw: number, kh: number, warna: string) => {
      R(kx, ky, kw, kh, warna); R(kx + 0.22, ky + 0.22, kw - 0.44, kh - 0.44, 'rgba(255,255,255,.35)'); R(kx + 0.45, ky + 0.45, kw - 0.9, kh - 0.9, warna)
      for (let i = 0; i < Math.floor(kw); i++) for (let j = 0; j < Math.floor(kh); j++) {
        ctx.fillStyle = 'rgba(255,246,224,.5)'; ctx.save()
        ctx.translate(px(kx + 0.8 + i * 0.95), py(ky + 0.8 + j * 0.95)); ctx.rotate(Math.PI / 4)
        ctx.fillRect(-tile * 0.09, -tile * 0.09, tile * 0.18, tile * 0.18); ctx.restore()
      }
    }
    if (s.peta === 'rumah') { karpet(2.2, 6.4, 4.6, 3.4, '#2a62a3'); karpet(9.4, 6.2, 4.4, 2.2, '#a83a4a') }
    else { karpet(2.2, 3.6, 4.6, 3.2, '#2a62a3'); karpet(9.4, 12.2, 4.4, 2.2, '#2f8f46') }
    // Dinding dalam berpintu (celah = pintu antar ruang)
    for (const d of DINDING[s.peta] ?? []) {
      R(d.x - 0.07, d.y - 0.07, d.w + 0.14, d.h + 0.14, 'rgba(59,36,24,.65)')
      R(d.x, d.y, d.w, d.h, '#e8d5ae')
      if (d.w > d.h) R(d.x, d.y, d.w, 0.1, '#a9713f'); else R(d.x, d.y, 0.1, d.h, '#a9713f')
    }
    // Label nama ruang kecil di lantai
    ctx.textAlign = 'center'
    for (const r of RUANG_RUMAH[s.peta]) {
      ctx.font = `bold ${Math.max(8, tile * 0.24)}px sans-serif`
      const tw = ctx.measureText(r.nama).width + 12
      ctx.fillStyle = 'rgba(255,250,235,.82)'
      ctx.beginPath(); ctx.roundRect(px(r.x) - tw / 2, py(r.y) - tile * 0.19, tw, tile * 0.38, tile * 0.19); ctx.fill()
      ctx.fillStyle = r.warna; ctx.fillText(r.nama, px(r.x), py(r.y) + tile * 0.09)
    }
  }
  // Dinding tepi berdetail: bata/panel, jendela, lis
  const dinding = m.indoor ? '#c9a05e' : '#235c3a'
  if (m.indoor) {
    // Dinding belakang tinggi: cat krem, wainscot kayu, lis, bayangan ke lantai
    R(0, 0, m.w, 1.55, '#f0e2c4')
    for (let x = 0; x < m.w; x++) if (acak(x, 0, 8) % 3 === 0) R(x + 0.2, 0.25, 0.5, 0.5, 'rgba(201,160,94,.18)')
    R(0, 1.08, m.w, 0.47, '#a9713f')
    for (let x = 0; x < m.w; x++) R(x + 0.06, 1.14, 0.88, 0.35, 'rgba(255,255,255,.14)')
    R(0, 1.02, m.w, 0.09, '#5e3b24'); R(0, 1.55, m.w, 0.16, 'rgba(59,36,24,.4)')
    // poster + jam dinding + papan nama ruangan
    for (let x = 2; x < m.w - 2; x += 5) {
      const a = acak(x, 1, 6)
      R(x, 0.22, 0.85, 0.68, '#f4f1ea'); R(x + 0.07, 0.29, 0.71, 0.54, ['#a4e06a', '#9ad9f2', '#f2a7c3', '#f6c945'][a % 4])
      R(x + 0.16, 0.4, 0.5, 0.09, 'rgba(20,18,31,.55)'); R(x + 0.16, 0.56, 0.36, 0.07, 'rgba(20,18,31,.4)')
      ctx.fillStyle = '#2f8f46'; ctx.beginPath(); ctx.arc(px(x + 0.62), py(0.68), tile * 0.11, 0, Math.PI * 2); ctx.fill()
    }
    ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.arc(px(m.w / 2), py(0.55), tile * 0.34, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#16372a'; ctx.lineWidth = 3; ctx.stroke()
    const jarum = (s.menit / 60) * Math.PI / 6 - Math.PI / 2
    ctx.strokeStyle = '#14121f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px(m.w / 2), py(0.55)); ctx.lineTo(px(m.w / 2) + Math.cos(jarum) * tile * 0.2, py(0.55) + Math.sin(jarum) * tile * 0.2); ctx.stroke()
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px(m.w / 2), py(0.55)); ctx.lineTo(px(m.w / 2) + Math.cos((s.menit % 60) * Math.PI / 30 - Math.PI / 2) * tile * 0.28, py(0.55) + Math.sin((s.menit % 60) * Math.PI / 30 - Math.PI / 2) * tile * 0.28); ctx.stroke()
  }
  R(0, m.h - 0.7, m.w, 0.7, dinding)
  R(0, 0, 0.55, m.h, dinding); R(m.w - 0.55, 0, 0.55, m.h, dinding)
  R(0.55, 0, 0.22, m.h, 'rgba(59,36,24,.28)'); R(m.w - 0.77, 0, 0.22, m.h, 'rgba(59,36,24,.28)')
  R(0, m.h - 0.85, m.w, 0.16, 'rgba(59,36,24,.3)')
  for (let x = 1; x < m.w - 1; x += 2) {
    if (m.indoor && x % 4 === 1) { // jendela kaca + tirai + cahaya masuk
      R(x, 0.14, 1.35, 0.82, '#f4f1ea'); R(x + 0.09, 0.22, 1.17, 0.66, '#bfe6f7')
      R(x + 0.2, 0.24, 0.26, 0.6, 'rgba(255,255,255,.7)'); R(x + 0.63, 0.22, 0.08, 0.66, '#f4f1ea'); R(x + 0.09, 0.52, 1.17, 0.06, '#f4f1ea')
      R(x, 0.14, 0.24, 0.82, '#e56b9a'); R(x + 1.11, 0.14, 0.24, 0.82, '#e56b9a')
      ctx.fillStyle = 'rgba(255,240,190,.28)'
      ctx.beginPath(); ctx.moveTo(px(x + 0.1), py(1.0)); ctx.lineTo(px(x + 1.3), py(1.0)); ctx.lineTo(px(x + 1.9), py(2.6)); ctx.lineTo(px(x + 0.6), py(2.6)); ctx.closePath(); ctx.fill()
    } else { // pagar + semak bunga
      R(x, 0.25, 0.14, 0.55, '#f4f1ea'); R(x + 0.7, 0.25, 0.14, 0.55, '#f4f1ea'); R(x, 0.42, 1.4, 0.1, '#d8d2c4')
      if (x % 4 === 1) { R(x + 0.3, 0.55, 0.7, 0.3, '#2f8f46'); R(x + 0.45, 0.5, 0.16, 0.16, '#f2a7c3'); R(x + 0.75, 0.62, 0.14, 0.14, '#f6c945') }
    }
  }
  // Fasad gedung halaman di belakang pintu-pintu atas
  if (s.peta === 'halaman') {
    R(3.4, 0.85, 24.2, 1.75, '#f2e3c2')
    for (let i = 0; i < 24; i++) R(3.4 + i, 0.85, 1, 0.34, i % 2 ? '#b5502e' : '#c9633a')
    R(3.4, 1.19, 24.2, 0.1, '#8a3b22')
    for (let x = 4.2; x < 27; x += 2.1) {
      if ([6,12,18,24].some(d => Math.abs(x - d) < 1.2)) continue
      R(x, 1.45, 1.15, 0.85, '#f4f1ea'); R(x + 0.08, 1.53, 0.99, 0.69, '#9ad9f2')
      R(x + 0.55, 1.53, 0.07, 0.69, '#f4f1ea'); R(x + 0.16, 1.56, 0.2, 0.6, 'rgba(255,255,255,.6)')
    }
    R(13.2, 1.38, 4.6, 0.42, '#235c3a')
    ctx.fillStyle = '#f4f1ea'; ctx.font = `bold ${Math.max(9, tile*0.26)}px sans-serif`; ctx.textAlign = 'center'
    ctx.fillText('SEKOLAH HIJAU', px(15.5), py(1.68))
  }
  // --- Dekor padat per peta (visual, tidak menghalangi jalan) ---
  const semak = (x: number, y: number, skala = 1) => {
    ctx.fillStyle = 'rgba(20,50,30,.3)'; ctx.beginPath(); ctx.ellipse(px(x + 0.5), py(y + 0.78), tile * 0.44 * skala, tile * 0.13, 0, 0, Math.PI * 2); ctx.fill()
    for (const [dx, dy, r, warna] of [[0.5, 0.5, 0.36, '#235c3a'], [0.3, 0.42, 0.27, '#2f8f46'], [0.7, 0.4, 0.26, '#3da355'], [0.5, 0.3, 0.24, '#5cbf4f']] as [number, number, number, string][]) {
      ctx.fillStyle = warna; ctx.beginPath(); ctx.arc(px(x + dx), py(y + dy), tile * r * skala, 0, Math.PI * 2); ctx.fill()
    }
    for (let i = 0; i < 5; i++) { const a = acak(Math.round(x * 10), i, 11); ctx.fillStyle = ['#f2a7c3', '#f6c945', '#ffffff'][a % 3]; ctx.beginPath(); ctx.arc(px(x + 0.25 + (a % 50) / 100), py(y + 0.28 + (a % 35) / 100), tile * 0.05, 0, Math.PI * 2); ctx.fill() }
  }
  const potTanaman = (x: number, y: number) => {
    ctx.fillStyle = 'rgba(20,18,31,.28)'; ctx.beginPath(); ctx.ellipse(px(x + 0.5), py(y + 0.92), tile * 0.3, tile * 0.09, 0, 0, Math.PI * 2); ctx.fill()
    R(x + 0.3, y + 0.62, 0.4, 0.32, '#b5502e'); R(x + 0.26, y + 0.56, 0.48, 0.12, '#c9633a')
    for (const [dx, dy, r] of [[0.5, 0.34, 0.26], [0.34, 0.44, 0.19], [0.66, 0.42, 0.19]] as [number, number, number][]) {
      ctx.fillStyle = '#2f8f46'; ctx.beginPath(); ctx.arc(px(x + dx), py(y + dy), tile * r, 0, Math.PI * 2); ctx.fill()
    }
    ctx.fillStyle = '#5cbf4f'; ctx.beginPath(); ctx.arc(px(x + 0.44), py(y + 0.26), tile * 0.15, 0, Math.PI * 2); ctx.fill()
  }
  const lampuTaman = (x: number, y: number) => {
    ctx.fillStyle = 'rgba(20,50,30,.3)'; ctx.beginPath(); ctx.ellipse(px(x + 0.5), py(y + 0.95), tile * 0.26, tile * 0.09, 0, 0, Math.PI * 2); ctx.fill()
    R(x + 0.46, y + 0.05, 0.09, 0.9, '#2d2b45'); R(x + 0.36, y + 0.88, 0.3, 0.1, '#2d2b45')
    const nyala = s.menit >= 1020 || s.menit < 360
    if (nyala) { const g = ctx.createRadialGradient(px(x + 0.5), py(y), 2, px(x + 0.5), py(y), tile * 1.5); g.addColorStop(0, 'rgba(255,230,160,.5)'); g.addColorStop(1, 'rgba(255,230,160,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px(x + 0.5), py(y), tile * 1.5, 0, Math.PI * 2); ctx.fill() }
    R(x + 0.34, y - 0.22, 0.33, 0.3, nyala ? '#ffe9a8' : '#d8eef7'); R(x + 0.3, y - 0.3, 0.42, 0.1, '#16372a')
  }
  const bedengBunga = (x: number, y: number, lebar: number) => {
    R(x, y + 0.55, lebar, 0.4, '#5e3b24'); R(x, y + 0.5, lebar, 0.12, '#8a5a36')
    for (let i = 0; i < lebar * 3; i++) {
      const fx = x + 0.25 + i * (lebar - 0.4) / Math.max(1, lebar * 3 - 1)
      R(fx, y + 0.3, 0.05, 0.28, '#235c3a')
      ctx.fillStyle = ['#e56b9a', '#f6c945', '#ffffff', '#f0803c'][i % 4]
      ctx.beginPath(); ctx.arc(px(fx + 0.03), py(y + 0.26), tile * 0.11, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#fff6c9'; ctx.beginPath(); ctx.arc(px(fx + 0.03), py(y + 0.26), tile * 0.04, 0, Math.PI * 2); ctx.fill()
    }
  }
  if (!m.indoor) {
    for (let x = 1.6; x < m.w - 1.6; x += 3.1) { semak(x, 0.55, 0.95); semak(x + 1.4, m.h - 1.75, 0.9) }
    for (let y = 3.4; y < m.h - 2.4; y += 3.4) { semak(0.75, y, 0.9); semak(m.w - 1.8, y + 1.2, 0.9) }
    if (s.peta === 'halaman') {
      bedengBunga(4.2, 4.7, 4.6); bedengBunga(21.2, 4.7, 4.6); bedengBunga(4.2, 13.7, 3.6); bedengBunga(22.4, 13.7, 3.6)
      lampuTaman(13.4, 5.2); lampuTaman(16.8, 5.2); lampuTaman(13.4, 11.2); lampuTaman(16.8, 11.2); lampuTaman(5.2, 9.6); lampuTaman(24.2, 9.6)
      // plaza bendera: lingkaran paving
      ctx.strokeStyle = 'rgba(184,154,106,.8)'; ctx.lineWidth = tile * 0.14
      ctx.beginPath(); ctx.ellipse(px(15.5), py(8.6), tile * 2.1, tile * 1.15, 0, 0, Math.PI * 2); ctx.stroke()
      ctx.strokeStyle = 'rgba(47,143,70,.55)'; ctx.lineWidth = tile * 0.07
      ctx.beginPath(); ctx.ellipse(px(15.5), py(8.6), tile * 1.55, tile * 0.82, 0, 0, Math.PI * 2); ctx.stroke()
    }
    if (s.peta === 'kebun') {
      bedengBunga(3.4, 6.1, 3.4); bedengBunga(21.5, 11.6, 4.2); bedengBunga(4.4, 15.8, 4.6)
      lampuTaman(11.4, 7.4); lampuTaman(15.2, 10.6); lampuTaman(23.4, 7.2)
    }
  } else {
    potTanaman(1.1, m.h - 2.1); potTanaman(m.w - 2.1, m.h - 2.1); potTanaman(1.1, 1.9); potTanaman(m.w - 2.1, 1.9)
    // karpet/runner tengah ruangan
    const karpetWarna: Record<string, string> = { rumah: '#c63b3b', rumah2: '#2f8f46', kelas: '#2a62a3', kantin: '#c9633a', bank: '#2f8f46', sekretariat: '#235c3a' }
    const kw = karpetWarna[s.peta] ?? '#2f8f46'
    if (s.peta !== 'rumah' && s.peta !== 'rumah2') {
      const kx = m.w / 2 - 3.6, ky = m.h / 2 + 0.9
      R(kx, ky, 7.2, 2.9, kw); R(kx + 0.22, ky + 0.22, 6.76, 2.46, 'rgba(255,255,255,.16)'); R(kx + 0.45, ky + 0.45, 6.3, 2.0, kw)
      for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) {
        ctx.fillStyle = 'rgba(255,246,224,.55)'; ctx.save()
        ctx.translate(px(kx + 0.95 + i * 0.92), py(ky + 0.95 + j * 1.0)); ctx.rotate(Math.PI / 4)
        ctx.fillRect(-tile * 0.11, -tile * 0.11, tile * 0.22, tile * 0.22); ctx.restore()
      }
    }
    if (s.peta === 'kantin') {
      // lampu gantung + papan menu
      for (const lx of [5, 9, 14, 18]) {
        R(lx, 1.55, 0.05, 0.55, '#2d2b45')
        ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(px(lx + 0.03), py(2.28), tile * 0.17, 0, Math.PI * 2); ctx.fill()
        ctx.strokeStyle = '#c9633a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px(lx + 0.03), py(2.28), tile * 0.2, Math.PI, 0); ctx.stroke()
      }
    }
    if (s.peta === 'kelas') {
      // sudut baca: bantal lantai + rak rendah visual
      for (const [bx, by, bw] of [[21.5, 13.6, '#e56b9a'], [22.6, 13.9, '#f6c945'], [21.9, 14.7, '#4aa3d6']] as [number, number, string][]) {
        ctx.fillStyle = bw; ctx.beginPath(); ctx.ellipse(px(bx), py(by), tile * 0.42, tile * 0.26, 0.2, 0, Math.PI * 2); ctx.fill()
      }
    }
  }
  // Kursi di sekeliling meja kantin/makan/rapat
  for (const o of objekPeta(s.peta, s.fac.sr_tong_terpilah.status === 'selesai')) {
    if (!o.id.includes('meja_kantin') && o.id !== 'meja_makan' && o.id !== 'meja_rapat') continue
    const ow = o.w ?? 1
    for (const [cx2, cy2] of [[o.x + 0.25, o.y - 0.55], [o.x + ow - 0.75, o.y - 0.55], [o.x + 0.25, o.y + 0.95], [o.x + ow - 0.75, o.y + 0.95]] as [number, number][]) {
      R(cx2, cy2, 0.5, 0.42, '#8a5a36'); R(cx2 + 0.05, cy2 + 0.05, 0.4, 0.3, '#c08a52')
      R(cx2, cy2 - 0.14, 0.5, 0.14, '#5e3b24')
    }
  }
  // Pohon berlapis + bayangan
  if (!m.indoor) {
    for (const [tx, ty, skala] of [[3, 4, 1.25], [26, 5, 1.4], [5, 16, 1.1], [25, 16, 1.3], [13, 4, 1], [21, 16, 1.05], [8.5, 16.5, 0.95], [18.5, 16.5, 1.1]] as [number, number, number][]) {
      if (tx >= m.w - 2 || ty >= m.h - 2) continue
      antri.push({ y: ty + 1.3, f: () => {
      const goyang = kurangiGerakan ? 0 : Math.sin(now / 900 + tx) * 0.03
      ctx.fillStyle = 'rgba(20,50,30,.3)'; ctx.beginPath(); ctx.ellipse(px(tx + 0.7), py(ty + 1.25), tile * 0.75 * skala, tile * 0.2, 0, 0, Math.PI * 2); ctx.fill()
      R(tx + 0.42, ty + 0.55, 0.18, 0.7, '#5e3b24'); R(tx + 0.47, ty + 0.6, 0.06, 0.6, '#8a5a36')
      const daunLapis: [number, number, number, string][] = [[0.5, 0.28, 0.62, '#1e4d2e'], [0.32, 0.12, 0.45, '#235c3a'], [0.68, 0.1, 0.42, '#2f8f46'], [0.5, -0.05, 0.4, '#3da355']]
      const pemainDiBelakang = Math.abs(pos.x - (tx + 0.5)) < 1.15 && pos.y < ty + 1.25 && pos.y > ty - 0.6
      ctx.globalAlpha = pemainDiBelakang ? 0.42 : 1
      for (const [dx, dy, r, warna] of daunLapis) {
        ctx.fillStyle = warna; ctx.beginPath(); ctx.arc(px(tx + dx + goyang), py(ty + dy), tile * r * skala, 0, Math.PI * 2); ctx.fill()
      }
      ctx.globalAlpha = 1
      R(tx + 0.28, ty + 0.18, 0.14, 0.14, '#f0803c'); R(tx + 0.72, ty + 0.34, 0.13, 0.13, '#f6c945'); R(tx + 0.55, ty + 0.02, 0.12, 0.12, '#f2a7c3')
      } })
    }
  }
  // Petak kebun detail
  if (s.peta === 'kebun') {
    for (const p of s.plots) {
      if (p.tipe === 'hidro' && !(s.counters.hidroPasang ?? 0)) continue
      if (p.tipe === 'kaca' && !s.flags.rumah_kaca_buka) continue
      const pp = posisiPetak(p.id)
      R(pp.x + 0.04, pp.y + 0.1, 0.92, 0.84, 'rgba(20,50,30,.3)')
      if (p.tipe === 'tanah') {
        // bedeng kayu berbingkai: sisi depan berplank, tanah beralur gundukan
        R(pp.x - 0.02, pp.y + 0.78, 1.04, 0.2, '#5e3b24')
        for (let i = 0; i < 4; i++) R(pp.x + 0.03 + i * 0.25, pp.y + 0.8, 0.2, 0.16, i % 2 ? '#7a4a2a' : '#8a5a36')
        R(pp.x - 0.02, pp.y + 0.78, 1.04, 0.05, '#a9743f')
        R(pp.x, pp.y, 1, 0.82, '#8a5a36')
        R(pp.x + 0.06, pp.y + 0.06, 0.88, 0.7, '#33200f')
        // gundukan tanah 3x3 siap tanam, bukan garis bilah peti
        for (let baris = 0; baris < 3; baris++) for (let kolom = 0; kolom < 3; kolom++) {
          const gx = pp.x + 0.24 + kolom * 0.26, gy = pp.y + 0.2 + baris * 0.22
          ctx.fillStyle = '#1f1208'; ctx.beginPath(); ctx.ellipse(px(gx), py(gy + 0.045), tile * 0.115, tile * 0.055, 0, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = '#6b4423'; ctx.beginPath(); ctx.ellipse(px(gx), py(gy), tile * 0.11, tile * 0.075, 0, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = '#8a5f36'; ctx.beginPath(); ctx.ellipse(px(gx - 0.03), py(gy - 0.03), tile * 0.06, tile * 0.035, -0.4, 0, Math.PI * 2); ctx.fill()
          if (!p.crop) R(gx - 0.02, gy - 0.015, 0.04, 0.04, '#2e1a0e')
        }
        // kerikil + butir tanah deterministik per petak
        const biji = Math.round(pp.x * 10 + pp.y)
        for (let i = 0; i < 9; i++) {
          const a = acak(biji, i, 7)
          R(pp.x + 0.12 + (a % 72) / 100, pp.y + 0.1 + ((a >> 5) % 58) / 100, 0.045, 0.04, i % 3 ? '#a98a68' : '#c9b18c')
        }
        // bingkai kayu atas + tiang sudut berpaku
        R(pp.x, pp.y, 1, 0.09, '#c08a52'); R(pp.x, pp.y + 0.73, 1, 0.09, '#c08a52')
        R(pp.x, pp.y, 0.09, 0.82, '#a9743f'); R(pp.x + 0.91, pp.y, 0.09, 0.82, '#a9743f')
        for (const [nx, ny] of [[0.02, 0.02], [0.93, 0.02], [0.02, 0.75], [0.93, 0.75]] as [number, number][]) R(pp.x + nx, pp.y + ny, 0.05, 0.05, '#d8d2c4')
        // papan nama kecil di sudut petak kosong
        if (!p.crop) {
          R(pp.x + 0.84, pp.y + 0.58, 0.045, 0.26, '#6b4423')
          R(pp.x + 0.74, pp.y + 0.44, 0.24, 0.16, '#f4f1ea'); R(pp.x + 0.74, pp.y + 0.44, 0.24, 0.04, '#2f8f46')
          ctx.fillStyle = '#2f8f46'; ctx.beginPath(); ctx.ellipse(px(pp.x + 0.86), py(pp.y + 0.54), tile * 0.05, tile * 0.03, -0.6, 0, Math.PI * 2); ctx.fill()
        }
      } else if (p.tipe === 'hidro') {
        R(pp.x, pp.y + 0.25, 1, 0.45, '#f4f1ea'); R(pp.x + 0.05, pp.y + 0.32, 0.9, 0.3, '#9ad9f2')
        R(pp.x + 0.15, pp.y + 0.7, 0.1, 0.25, '#7a7a9a'); R(pp.x + 0.75, pp.y + 0.7, 0.1, 0.25, '#7a7a9a')
      } else {
        R(pp.x, pp.y, 1, 0.92, 'rgba(154,217,242,.55)'); ctx.strokeStyle = '#f4f1ea'; ctx.lineWidth = 2
        ctx.strokeRect(px(pp.x) + 1, py(pp.y) + 1, tile - 2, tile * 0.92 - 2)
        R(pp.x + 0.15, pp.y + 0.1, 0.16, 0.6, 'rgba(255,255,255,.6)')
      }
      if (p.crop) {
        const tahap = p.butuh ? Math.min(1, p.tumbuh / p.butuh) : 0
        const siap = tahap >= 1
        R(pp.x + 0.47, pp.y + 0.55 - tahap * 0.25, 0.07, 0.3 + tahap * 0.25, '#235c3a')
        const daunW = siap && Math.floor(now / 400) % 2 ? '#d8f2a0' : '#2f8f46'
        for (const [dx, dy] of [[0.3, 0.42], [0.58, 0.36], [0.44, 0.22]] as [number, number][]) {
          ctx.fillStyle = daunW; ctx.beginPath(); ctx.ellipse(px(pp.x + dx), py(pp.y + dy - tahap * 0.12), tile * (0.1 + tahap * 0.1), tile * 0.07, dx > 0.5 ? -0.6 : 0.6, 0, Math.PI * 2); ctx.fill()
        }
        if (siap) R(pp.x + 0.42, pp.y + 0.3, 0.18, 0.18, '#f0803c')
      }
    }
  }
  if (s.peta === 'kebun') {
      // orang-orangan sawah detail: tiang, jerami, tambalan, syal, gagak
      const oy2 = kurangiGerakan ? 0 : Math.sin(now / 900) * 0.02
      ctx.fillStyle = 'rgba(20,50,30,.32)'; ctx.beginPath(); ctx.ellipse(px(11), py(6.78), tile * 0.55, tile * 0.14, 0, 0, Math.PI * 2); ctx.fill()
      R(10.93, 5.15, 0.14, 1.62, '#6b4423'); R(10.97, 5.15, 0.05, 1.62, '#8a5a36')
      R(10.3, 5.52 + oy2, 1.4, 0.13, '#6b4423')
      // jerami tangan menjuntai di ujung palang
      for (const sx of [10.3, 11.56]) for (let i = 0; i < 4; i++) R(sx + i * 0.045, 5.6 + oy2, 0.035, 0.2 + (i % 2) * 0.09, i % 2 ? '#e8c88a' : '#d9a94e')
      // baju kotak-kotak + tambalan + kancing
      R(10.6, 5.32 + oy2, 0.8, 0.95, '#4aa3d6'); R(10.6, 5.32 + oy2, 0.8, 0.18, '#2a62a3')
      for (let i = 0; i < 3; i++) R(10.6, 5.62 + i * 0.22 + oy2, 0.8, 0.045, 'rgba(255,255,255,.35)')
      for (let i = 0; i < 2; i++) R(10.84 + i * 0.24, 5.32 + oy2, 0.045, 0.95, 'rgba(255,255,255,.3)')
      R(11.08, 5.86 + oy2, 0.24, 0.24, '#f0803c'); R(11.08, 5.86 + oy2, 0.24, 0.05, '#c95f24')
      R(10.96, 5.58 + oy2, 0.08, 0.08, '#f6c945'); R(10.96, 5.82 + oy2, 0.08, 0.08, '#f6c945')
      // jerami leher + syal merah
      for (let i = 0; i < 5; i++) R(10.74 + i * 0.11, 5.24 + oy2, 0.05, 0.16, '#e8c88a')
      R(10.68, 5.3 + oy2, 0.64, 0.13, '#c63b3b'); R(11.18, 5.4 + oy2, 0.14, 0.34, '#a52f2f')
      // kepala karung goni berjahit
      ctx.fillStyle = '#f2d492'; ctx.beginPath(); ctx.arc(px(11), py(5.02 + oy2), tile * 0.31, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = '#b98a4a'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3])
      ctx.beginPath(); ctx.arc(px(11), py(5.02 + oy2), tile * 0.26, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([])
      R(10.83, 4.94 + oy2, 0.09, 0.11, '#14121f'); R(11.09, 4.94 + oy2, 0.09, 0.11, '#14121f')
      R(10.9, 5.13 + oy2, 0.2, 0.045, '#a14a3a'); R(10.96, 5.1 + oy2, 0.035, 0.1, '#a14a3a'); R(11.06, 5.1 + oy2, 0.035, 0.1, '#a14a3a')
      ctx.fillStyle = 'rgba(242,167,195,.85)'
      ctx.beginPath(); ctx.arc(px(10.78), py(5.1 + oy2), tile * 0.07, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(px(11.22), py(5.1 + oy2), tile * 0.07, 0, Math.PI * 2); ctx.fill()
      // topi jerami beranyam + pita
      R(10.48, 4.72 + oy2, 1.04, 0.15, '#e8c88a'); R(10.48, 4.82 + oy2, 1.04, 0.05, '#c9a05e')
      R(10.72, 4.42 + oy2, 0.56, 0.32, '#dcb87e'); R(10.72, 4.62 + oy2, 0.56, 0.1, '#2f8f46')
      for (let i = 0; i < 4; i++) R(10.8 + i * 0.13, 4.44 + oy2, 0.04, 0.18, 'rgba(138,90,54,.55)')
      // gagak kecil bertengger di palang
      const gx = 10.42, gy = 5.34 + oy2
      ctx.fillStyle = '#2d2b45'; ctx.beginPath(); ctx.ellipse(px(gx), py(gy), tile * 0.16, tile * 0.12, -0.3, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(px(gx + 0.14), py(gy - 0.12), tile * 0.09, 0, Math.PI * 2); ctx.fill()
      R(gx + 0.22, gy - 0.14, 0.12, 0.05, '#f6c945'); R(gx + 0.13, gy - 0.15, 0.04, 0.04, '#fff')
      R(gx - 0.3, gy + 0.02, 0.18, 0.07, '#14121f')
  }
  // Objek: siluet per benda, bukan kotak polos
  const gambarObjek = (o: Objek) => {
    const ow = o.w ?? 1, oh = o.h ?? 1, x = o.x, y = o.y, id = o.id
    ctx.fillStyle = 'rgba(20,18,31,.28)'; ctx.beginPath()
    ctx.ellipse(px(x + ow / 2), py(y + oh - 0.02), tile * ow * 0.46, tile * 0.13, 0, 0, Math.PI * 2); ctx.fill()
    const kotak = (warna: string, atas?: string) => {
      R(x + 0.05, y + 0.08, ow - 0.1, oh - 0.12, '#14121f')
      R(x + 0.1, y + 0.13, ow - 0.2, oh - 0.22, warna)
      R(x + 0.1, y + 0.13, ow - 0.2, 0.16, atas ?? 'rgba(255,255,255,.35)')
      R(x + 0.1, y + oh - 0.24, ow - 0.2, 0.14, 'rgba(0,0,0,.18)')
    }
    if (id === 'tangga_naik' || id === 'tangga_turun') {
      // Tangga kayu: anak tangga, pegangan, panah arah lantai
      const naik = id === 'tangga_naik'
      R(x - 0.28, y - 0.1, ow + 0.56, oh + 0.2, '#5e3b24')
      for (let i = 0; i < 7; i++) {
        const ty = y + 0.12 + i * (oh - 0.24) / 7
        R(x - 0.16, ty, ow + 0.32, (oh - 0.24) / 7 - 0.05, i % 2 ? '#c08a52' : '#a9713f')
        R(x - 0.16, ty, ow + 0.32, 0.07, 'rgba(255,255,255,.45)')
      }
      ctx.strokeStyle = '#3b2418'; ctx.lineWidth = Math.max(3, tile * 0.09)
      ctx.beginPath(); ctx.moveTo(px(x - 0.34), py(y + oh - 0.1)); ctx.lineTo(px(x - 0.34), py(y + 0.15)); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(px(x + ow + 0.34), py(y + oh - 0.1)); ctx.lineTo(px(x + ow + 0.34), py(y + 0.15)); ctx.stroke()
      for (let i = 0; i < 4; i++) { R(x - 0.39, y + 0.5 + i * 0.85, 0.1, 0.55, '#8a5a36'); R(x + ow + 0.29, y + 0.5 + i * 0.85, 0.1, 0.55, '#8a5a36') }
      const denyutT = kurangiGerakan ? 0 : Math.sin(now / 380) * 0.08
      ctx.fillStyle = '#f6c945'; ctx.beginPath()
      const ay = naik ? y - 0.32 + denyutT : y + oh + 0.32 - denyutT
      ctx.moveTo(px(x + ow / 2), py(ay + (naik ? -0.22 : 0.22)))
      ctx.lineTo(px(x + ow / 2 - 0.24), py(ay + (naik ? 0.12 : -0.12)))
      ctx.lineTo(px(x + ow / 2 + 0.24), py(ay + (naik ? 0.12 : -0.12)))
      ctx.closePath(); ctx.fill()
      ctx.fillStyle = '#14121f'; ctx.font = `bold ${Math.max(9, tile * 0.3)}px sans-serif`; ctx.textAlign = 'center'
      ctx.fillText(naik ? 'Lantai 2' : 'Lantai 1', px(x + ow / 2), py(y + oh / 2 + 0.1))
      return
    }
    if (id === 'tv_keluarga') {
      R(x + 0.1, y + 0.78, ow - 0.2, 0.18, '#5e3b24')
      R(x + 0.05, y + 0.02, ow - 0.1, 0.78, '#14121f')
      const nyalaTv = s.menit >= 1020 || hariDalamMinggu(s.hari) >= 5
      R(x + 0.16, y + 0.12, ow - 0.32, 0.58, nyalaTv ? '#4aa3d6' : '#4a4a6a')
      if (nyalaTv) {
        R(x + 0.3, y + 0.22, 0.7, 0.3, '#a4e06a'); R(x + 1.25, y + 0.3, 0.55, 0.14, '#f4f1ea')
        ctx.fillStyle = '#f6c945'; ctx.beginPath(); ctx.arc(px(x + ow - 0.55), py(y + 0.3), tile * 0.13, 0, Math.PI * 2); ctx.fill()
      } else R(x + 0.3, y + 0.18, 0.35, 0.45, 'rgba(255,255,255,.25)')
      return
    }
    if (id === 'kulkas' || id === 'dispenser') {
      kotak(o.warna); R(x + 0.14, y + 0.42, ow - 0.28, 0.06, '#7a7a9a')
      R(x + ow - 0.3, y + 0.2, 0.08, 0.3, '#4a4a6a')
      if (id === 'kulkas') { R(x + 0.22, y + 0.18, 0.3, 0.2, '#f6c945'); R(x + 0.3, y + 0.55, 0.34, 0.26, '#f4f1ea') }
      else { R(x + 0.3, y - 0.28, 0.4, 0.42, 'rgba(74,163,214,.75)'); R(x + 0.36, y + 0.55, 0.12, 0.14, '#c63b3b'); R(x + 0.56, y + 0.55, 0.12, 0.14, '#2a62a3') }
      return
    }
    if (id === 'kompor') {
      kotak('#4a4a6a'); R(x + 0.14, y + 0.18, ow - 0.28, 0.42, '#2d2b45')
      for (const [bx, by] of [[0.38, 0.38], [1.05, 0.38], [0.38, 0.72], [1.05, 0.72]] as [number, number][]) {
        ctx.strokeStyle = '#14121f'; ctx.lineWidth = 3
        ctx.beginPath(); ctx.arc(px(x + bx), py(y + by), tile * 0.17, 0, Math.PI * 2); ctx.stroke()
      }
      R(x + 0.72, y + 0.08, 0.72, 0.34, '#7a7a9a'); R(x + 0.8, y + 0.14, 0.56, 0.12, '#f0803c')
      if (!kurangiGerakan) for (let i = 0; i < 3; i++) {
        const uap = ((now / 700 + i * 0.33) % 1)
        ctx.fillStyle = `rgba(255,255,255,${0.55 - uap * 0.45})`
        ctx.beginPath(); ctx.arc(px(x + 0.92 + i * 0.2 + Math.sin(now / 300 + i) * 0.05), py(y - 0.05 - uap * 0.45), tile * (0.08 + uap * 0.08), 0, Math.PI * 2); ctx.fill()
      }
      for (let i = 0; i < 3; i++) { ctx.fillStyle = '#f6c945'; ctx.beginPath(); ctx.arc(px(x + 0.35 + i * 0.55), py(y + 0.88), tile * 0.07, 0, Math.PI * 2); ctx.fill() }
      return
    }
    if (id.startsWith('bak_mandi') || id === 'shower' || id.startsWith('kloset')) {
      if (id.startsWith('bak_mandi')) {
        R(x + 0.02, y + 0.14, ow - 0.04, 0.72, '#f4f1ea'); R(x + 0.14, y + 0.24, ow - 0.28, 0.5, '#4aa3d6')
        const gelombangB = kurangiGerakan ? 0 : Math.sin(now / 420 + x) * 0.04
        R(x + 0.28, y + 0.4 + gelombangB, ow - 0.8, 0.08, 'rgba(255,255,255,.8)')
        R(x + 0.2, y + 0.86, 0.12, 0.12, '#7a7a9a'); R(x + ow - 0.32, y + 0.86, 0.12, 0.12, '#7a7a9a')
        R(x + ow - 0.24, y + 0.02, 0.09, 0.3, '#7a7a9a')
      } else if (id === 'shower') {
        R(x + 0.44, y - 0.3, 0.1, 0.85, '#7a7a9a'); R(x + 0.2, y - 0.34, 0.58, 0.14, '#b8b8cc')
        if (!kurangiGerakan) for (let i = 0; i < 5; i++) {
          const jatuh = ((now / 450 + i * 0.2) % 1)
          R(x + 0.26 + i * 0.12, y - 0.1 + jatuh * 0.85, 0.045, 0.14, 'rgba(74,163,214,.75)')
        }
        R(x + 0.14, y + 0.78, 0.72, 0.16, '#d8eef7')
      } else {
        R(x + 0.18, y + 0.05, 0.64, 0.34, '#f4f1ea'); R(x + 0.24, y + 0.36, 0.52, 0.5, '#e8e2d2')
        ctx.fillStyle = '#9ad9f2'; ctx.beginPath(); ctx.ellipse(px(x + 0.5), py(y + 0.58), tile * 0.19, tile * 0.13, 0, 0, Math.PI * 2); ctx.fill()
        R(x + 0.42, y + 0.14, 0.16, 0.07, '#7a7a9a')
      }
      return
    }
    if (id === 'mesin_cuci' || id.startsWith('jemuran') || id === 'keranjang_cuci') {
      if (id === 'mesin_cuci') {
        kotak('#d8eef7')
        ctx.fillStyle = '#16324f'; ctx.beginPath(); ctx.arc(px(x + 0.5), py(y + 0.56), tile * 0.3, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = '#9ad9f2'; ctx.beginPath(); ctx.arc(px(x + 0.5), py(y + 0.6), tile * 0.23, 0, Math.PI * 2); ctx.fill()
        const putar = kurangiGerakan ? 0.6 : now / 500
        for (let i = 0; i < 3; i++) R(x + 0.5 + Math.cos(putar + i * 2.1) * 0.15 - 0.07, y + 0.6 + Math.sin(putar + i * 2.1) * 0.13 - 0.06, 0.14, 0.12, ['#f2a7c3', '#f6c945', '#a4e06a'][i])
        R(x + 0.18, y + 0.16, 0.4, 0.1, '#4aa3d6')
      } else if (id === 'keranjang_cuci') {
        R(x + 0.12, y + 0.34, 0.76, 0.52, '#c98a2e')
        for (let i = 0; i < 3; i++) R(x + 0.2, y + 0.46 + i * 0.14, 0.6, 0.05, 'rgba(59,36,24,.5)')
        R(x + 0.24, y + 0.14, 0.3, 0.26, '#f2a7c3'); R(x + 0.52, y + 0.1, 0.3, 0.3, '#9ad9f2')
      } else {
        R(x + 0.05, y + 0.18, ow - 0.1, 0.06, '#7a7a9a')
        R(x + 0.12, y + 0.18, 0.08, 0.72, '#7a7a9a'); R(x + ow - 0.2, y + 0.18, 0.08, 0.72, '#7a7a9a')
        const goyangJ = kurangiGerakan ? 0 : Math.sin(now / 600 + x) * 0.04
        const baju: [number, string][] = [[0.25, '#e56b9a'], [0.75, '#4aa3d6'], [1.25, '#f6c945']]
        for (const [bx, bw] of baju) if (bx < ow - 0.3) {
          R(x + bx, y + 0.24 + goyangJ, 0.42, 0.5, bw); R(x + bx - 0.08, y + 0.3 + goyangJ, 0.12, 0.24, bw); R(x + bx + 0.38, y + 0.3 + goyangJ, 0.12, 0.24, bw)
        }
      }
      return
    }
    if (id.startsWith('foto_') || id === 'poster_kamar' || id === 'papan_jadwal' || id === 'cermin_kamar') {
      R(x + 0.08, y - 0.18, ow - 0.16, 0.95, '#5e3b24')
      R(x + 0.16, y - 0.1, ow - 0.32, 0.79, id === 'cermin_kamar' ? '#bfe6f7' : '#f4f1ea')
      if (id === 'cermin_kamar') { R(x + 0.28, y - 0.02, 0.16, 0.55, 'rgba(255,255,255,.75)'); R(x + 0.58, y + 0.5, 0.14, 0.14, '#2f8f46') }
      else if (id === 'papan_jadwal') { for (let i = 0; i < 4; i++) R(x + 0.26, y + 0.02 + i * 0.16, 0.5 - (i % 2) * 0.14, 0.07, ['#c63b3b', '#2a62a3', '#2f8f46', '#c98a2e'][i]) }
      else {
        ctx.fillStyle = '#a4e06a'; ctx.beginPath(); ctx.arc(px(x + 0.36), py(y + 0.18), tile * 0.17, 0, Math.PI * 2); ctx.fill()
        R(x + 0.24, y + 0.38, 0.2, 0.28, '#e56b9a'); R(x + 0.5, y + 0.42, 0.18, 0.24, '#2a62a3')
        ctx.fillStyle = '#f7d6b5'; ctx.beginPath(); ctx.arc(px(x + 0.34), py(y + 0.3), tile * 0.1, 0, Math.PI * 2); ctx.fill()
        ctx.beginPath(); ctx.arc(px(x + 0.59), py(y + 0.34), tile * 0.09, 0, Math.PI * 2); ctx.fill()
      }
      return
    }
    if (id === 'boneka_naya' || id === 'bantal_baca' || id === 'kursi_balkon' || id === 'pot_tamu' || id === 'tanaman_balkon' || id.startsWith('kotak_')) {
      if (id === 'boneka_naya') {
        ctx.fillStyle = '#f2a7c3'; ctx.beginPath(); ctx.ellipse(px(x + 0.5), py(y + 0.62), tile * 0.3, tile * 0.28, 0, 0, Math.PI * 2); ctx.fill()
        ctx.beginPath(); ctx.arc(px(x + 0.5), py(y + 0.28), tile * 0.24, 0, Math.PI * 2); ctx.fill()
        R(x + 0.3, y - 0.22, 0.13, 0.34, '#f2a7c3'); R(x + 0.57, y - 0.22, 0.13, 0.34, '#f2a7c3')
        R(x + 0.34, y - 0.16, 0.06, 0.22, '#e56b9a'); R(x + 0.61, y - 0.16, 0.06, 0.22, '#e56b9a')
        R(x + 0.4, y + 0.24, 0.07, 0.09, '#14121f'); R(x + 0.54, y + 0.24, 0.07, 0.09, '#14121f'); R(x + 0.46, y + 0.36, 0.09, 0.06, '#c63b3b')
      } else if (id === 'bantal_baca') {
        ctx.fillStyle = o.warna; ctx.beginPath(); ctx.ellipse(px(x + 0.5), py(y + 0.62), tile * 0.44, tile * 0.3, 0.15, 0, Math.PI * 2); ctx.fill()
        R(x + 0.28, y + 0.34, 0.44, 0.3, '#f4f1ea'); R(x + 0.48, y + 0.34, 0.05, 0.3, '#7a7a9a')
      } else if (id === 'kursi_balkon') {
        R(x + 0.16, y + 0.08, 0.68, 0.5, '#8a5a36'); R(x + 0.16, y + 0.52, 0.68, 0.24, '#c08a52')
        R(x + 0.2, y + 0.76, 0.1, 0.2, '#5e3b24'); R(x + 0.7, y + 0.76, 0.1, 0.2, '#5e3b24')
        R(x + 0.28, y + 0.2, 0.44, 0.28, '#a4e06a')
      } else if (id.startsWith('kotak_')) {
        kotak(o.warna); R(x + 0.12, y + 0.34, ow - 0.24, 0.08, '#3b2418'); R(x + 0.42, y + 0.42, 0.16, 0.14, '#f6c945')
      } else {
        R(x + 0.3, y + 0.6, 0.4, 0.34, '#b5502e'); R(x + 0.26, y + 0.54, 0.48, 0.12, '#c9633a')
        for (const [dx, dy, r] of [[0.5, 0.32, 0.27], [0.33, 0.44, 0.19], [0.67, 0.42, 0.19]] as [number, number, number][]) {
          ctx.fillStyle = '#2f8f46'; ctx.beginPath(); ctx.arc(px(x + dx), py(y + dy), tile * r, 0, Math.PI * 2); ctx.fill()
        }
        ctx.fillStyle = '#f2a7c3'; ctx.beginPath(); ctx.arc(px(x + 0.62), py(y + 0.28), tile * 0.07, 0, Math.PI * 2); ctx.fill()
      }
      return
    }
    if (id.startsWith('tong_') || id === 'kotak_b3') {
      R(x + 0.12, y + 0.05, ow - 0.24, 0.16, '#14121f'); R(x + 0.18, y + 0.08, ow - 0.36, 0.1, o.warna)
      R(x + 0.18, y + 0.24, ow - 0.36, oh - 0.3, o.warna)
      R(x + 0.24, y + 0.28, 0.1, oh - 0.42, 'rgba(255,255,255,.5)')
      R(x + 0.3, y + 0.42, ow - 0.6, 0.34, '#f4f1ea')
      ctx.save(); ctx.translate(px(x + 0.22), py(y + 0.4)); ctx.scale(tile / 24, tile / 24)
      gambarIkon(ctx, id === 'kotak_b3' ? 'baterai_bekas' : id); ctx.restore()
      return
    }
    if (id === 'kasur' || id === 'kasur_ibu' || id === 'kasur_naya') {
      kotak(o.warna); R(x + 0.16, y + 0.2, 0.55, oh - 0.36, '#f4f1ea'); R(x + 0.8, y + 0.2, ow - 0.95, oh - 0.36, id === 'kasur_ibu' ? '#f2a7c3' : id === 'kasur_naya' ? '#ffe9a8' : '#9ad9f2')
      for (let i = 0; i < 3; i++) R(x + 0.9 + i * 0.3, y + 0.32, 0.16, 0.16, '#fff6e0')
      return
    }
    if (id.includes('sofa') || id.includes('bangku')) {
      R(x + 0.05, y + 0.18, ow - 0.1, 0.34, o.warna); R(x + 0.05, y + 0.48, ow - 0.1, 0.3, o.warna)
      R(x + 0.12, y + 0.24, ow - 0.24, 0.1, 'rgba(255,255,255,.4)')
      for (let i = 1; i < ow * 2; i++) R(x + i * 0.5, y + 0.2, 0.05, 0.56, 'rgba(0,0,0,.22)')
      R(x + 0.12, y + 0.78, 0.1, 0.18, '#3b2418'); R(x + ow - 0.22, y + 0.78, 0.1, 0.18, '#3b2418')
      return
    }
    if (id.includes('pintu') || id.includes('gerbang')) {
      R(x + 0.08, y - 0.25, ow - 0.16, oh + 0.25, '#3b2418')
      R(x + 0.16, y - 0.16, ow - 0.32, oh + 0.12, o.warna)
      R(x + ow / 2 - 0.03, y - 0.16, 0.06, oh + 0.12, 'rgba(0,0,0,.3)')
      R(x + 0.24, y + 0.02, ow / 2 - 0.34, 0.34, '#9ad9f2'); R(x + ow / 2 + 0.1, y + 0.02, ow / 2 - 0.34, 0.34, '#9ad9f2')
      ctx.fillStyle = '#f6c945'; ctx.beginPath(); ctx.arc(px(x + ow / 2 - 0.14), py(y + 0.58), tile * 0.07, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(px(x + ow / 2 + 0.14), py(y + 0.58), tile * 0.07, 0, Math.PI * 2); ctx.fill()
      const denyut = kurangiGerakan ? 0.5 : 0.5 + Math.sin(now / 350) * 0.18
      ctx.strokeStyle = `rgba(246,201,69,${denyut})`; ctx.lineWidth = 3
      ctx.beginPath(); ctx.ellipse(px(x + ow / 2), py(y + oh + 0.12), tile * ow * 0.42, tile * 0.14, 0, 0, Math.PI * 2); ctx.stroke()
      return
    }
    if (id === 'tiang_bendera') {
      R(x + 0.3, y + 0.75, 0.4, 0.22, '#7a7a9a'); R(x + 0.46, y - 1.15, 0.09, 2.05, '#d8d8e8')
      const kibar = kurangiGerakan ? 0 : Math.sin(now / 280) * 0.07
      R(x + 0.55, y - 1.12 + kibar, 0.85, 0.3, '#c63b3b'); R(x + 0.55, y - 0.82 + kibar * 1.6, 0.85, 0.3, '#f4f1ea')
      ctx.fillStyle = '#f6c945'; ctx.beginPath(); ctx.arc(px(x + 0.5), py(y - 1.22), tile * 0.09, 0, Math.PI * 2); ctx.fill()
      return
    }
    if (id.includes('papan') || id.includes('mading')) {
      R(x + 0.12, y + 0.75, 0.12, 0.25, '#5e3b24'); R(x + ow - 0.24, y + 0.75, 0.12, 0.25, '#5e3b24')
      kotak(o.warna); R(x + 0.2, y + 0.24, ow - 0.4, oh - 0.42, id.includes('tulis') || id.includes('strategi') ? '#16372a' : '#f4f1ea')
      for (let i = 0; i < 3; i++) R(x + 0.3, y + 0.34 + i * 0.17, (ow - 0.6) * (0.85 - i * 0.18), 0.06, id.includes('tulis') || id.includes('strategi') ? '#d8f2a0' : '#7a7a9a')
      if (id.includes('mading')) { R(x + 0.3, y + 0.3, 0.3, 0.36, '#f6c945'); R(x + ow - 0.62, y + 0.3, 0.3, 0.36, '#9ad9f2') }
      return
    }
    if (id.includes('rak') || id.includes('lemari')) {
      kotak(o.warna)
      for (let rak = 0; rak < 2; rak++) {
        R(x + 0.16, y + 0.42 + rak * 0.34, ow - 0.32, 0.06, '#3b2418')
        for (let i = 0; i < Math.floor(ow * 4); i++) {
          const bw = 0.13 + (acak(i, rak, 2) % 3) * 0.04
          R(x + 0.2 + i * (ow - 0.4) / Math.floor(ow * 4), y + 0.2 + rak * 0.34, bw, 0.22, ['#c63b3b', '#2a62a3', '#f6c945', '#2f8f46', '#e56b9a'][acak(i, rak, 5) % 5])
        }
      }
      return
    }
    if (id.includes('konter') || id === 'booth_bazar') {
      for (let i = 0; i < ow * 2; i++) R(x + i * 0.5, y - 0.12, 0.5, 0.3, i % 2 ? '#f4f1ea' : o.warna)
      kotak(o.warna); R(x + 0.18, y + 0.34, ow - 0.36, 0.3, 'rgba(154,217,242,.75)')
      for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(px(x + 0.25 + i * (ow - 0.7) / 2), py(y + 0.3)); ctx.scale(tile / 36, tile / 36); gambarIkon(ctx, ['gorengan', 'buah_potong', 'gelas_plastik'][i]); ctx.restore() }
      return
    }
    if (id.includes('meja')) {
      R(x + 0.05, y + 0.22, ow - 0.1, 0.42, o.warna); R(x + 0.05, y + 0.22, ow - 0.1, 0.12, 'rgba(255,255,255,.45)')
      R(x + 0.14, y + 0.64, 0.1, 0.3, '#5e3b24'); R(x + ow - 0.24, y + 0.64, 0.1, 0.3, '#5e3b24')
      ctx.save(); ctx.translate(px(x + ow / 2 - 0.28), py(y + 0.08)); ctx.scale(tile / 42, tile / 42)
      gambarIkon(ctx, id.includes('kantin') || id.includes('makan') ? 'kotak_makan' : id.includes('belajar') || id.includes('pemain') ? 'jurnal' : 'tumbler'); ctx.restore()
      return
    }
    if (id.includes('wastafel') || id === 'bak_air' || id.includes('audit_kran') || id.includes('audit_saluran')) {
      kotak('#d8eef7'); R(x + 0.18, y + 0.3, ow - 0.36, 0.4, '#4aa3d6')
      const gelombang = kurangiGerakan ? 0 : Math.sin(now / 400 + x) * 0.04
      R(x + 0.26, y + 0.42 + gelombang, ow - 0.65, 0.07, 'rgba(255,255,255,.75)')
      R(x + ow / 2 - 0.05, y + 0.02, 0.1, 0.3, '#7a7a9a'); R(x + ow / 2 - 0.05, y + 0.02, 0.3, 0.09, '#7a7a9a')
      return
    }
    if (id === 'rak_sepeda') {
      R(x + 0.05, y + 0.72, ow - 0.1, 0.1, '#4a4a6a')
      for (let i = 0; i < 2; i++) {
        const bx = x + 0.35 + i * 0.95
        ctx.strokeStyle = '#14121f'; ctx.lineWidth = 3
        ctx.beginPath(); ctx.arc(px(bx), py(y + 0.68), tile * 0.24, 0, Math.PI * 2); ctx.stroke()
        ctx.beginPath(); ctx.arc(px(bx + 0.62), py(y + 0.68), tile * 0.24, 0, Math.PI * 2); ctx.stroke()
        ctx.strokeStyle = i ? '#c63b3b' : '#2a62a3'; ctx.lineWidth = 3
        ctx.beginPath(); ctx.moveTo(px(bx), py(y + 0.68)); ctx.lineTo(px(bx + 0.3), py(y + 0.34)); ctx.lineTo(px(bx + 0.62), py(y + 0.68)); ctx.lineTo(px(bx + 0.18), py(y + 0.68)); ctx.stroke()
        R(bx + 0.22, y + 0.26, 0.24, 0.08, '#14121f')
      }
      return
    }
    if (id === 'rumah_kaca') {
      R(x, y, ow, oh, 'rgba(154,217,242,.5)')
      ctx.strokeStyle = '#f4f1ea'; ctx.lineWidth = 3; ctx.strokeRect(px(x) + 2, py(y) + 2, ow * tile - 4, oh * tile - 4)
      for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(px(x + i), py(y)); ctx.lineTo(px(x + i), py(y + oh)); ctx.stroke() }
      R(x + 0.2, y + 0.15, 0.25, oh - 0.4, 'rgba(255,255,255,.55)')
      for (let i = 0; i < 4; i++) { ctx.fillStyle = '#2f8f46'; ctx.beginPath(); ctx.arc(px(x + 0.5 + i * 0.65), py(y + oh - 0.45), tile * 0.26, 0, Math.PI * 2); ctx.fill() }
      if (!s.flags.rumah_kaca_buka) { R(x + ow / 2 - 0.18, y + oh / 2 - 0.1, 0.36, 0.42, '#f6c945'); R(x + ow / 2 - 0.06, y + oh / 2 + 0.02, 0.12, 0.16, '#14121f') }
      return
    }
    if (id.includes('komposter')) {
      kotak('#5e3b24'); for (let i = 0; i < 3; i++) R(x + 0.16, y + 0.3 + i * 0.2, ow - 0.32, 0.07, '#3b2418')
      ctx.save(); ctx.translate(px(x + 0.24), py(y - 0.12)); ctx.scale(tile / 46, tile / 46); gambarIkon(ctx, 'daun_kering'); ctx.restore()
      return
    }
    if (id === 'timbangan') {
      R(x + 0.15, y + 0.62, 0.7, 0.3, '#4a4a6a'); R(x + 0.44, y + 0.2, 0.12, 0.45, '#7a7a9a')
      R(x + 0.08, y + 0.14, 0.84, 0.1, '#b8b8cc'); R(x + 0.05, y + 0.24, 0.34, 0.08, '#f6c945'); R(x + 0.62, y + 0.24, 0.34, 0.08, '#f6c945')
      ctx.save(); ctx.translate(px(x + 0.62), py(y - 0.12)); ctx.scale(tile / 60, tile / 60); gambarIkon(ctx, 'botol_plastik'); ctx.restore()
      return
    }
    if (id === 'brankas' || id === 'komputer_kevin' || id.includes('audit_lampu') || id.includes('audit_ac')) {
      kotak(o.warna)
      if (id === 'brankas') { ctx.strokeStyle = '#14121f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px(x + 0.5), py(y + 0.5), tile * 0.24, 0, Math.PI * 2); ctx.stroke(); R(x + 0.46, y + 0.3, 0.08, 0.4, '#14121f'); R(x + 0.3, y + 0.46, 0.4, 0.08, '#14121f') }
      else if (id === 'komputer_kevin') { R(x + 0.16, y + 0.2, 0.68, 0.46, '#16324f'); R(x + 0.22, y + 0.26, 0.4, 0.07, '#a4e06a'); R(x + 0.22, y + 0.4, 0.55, 0.07, '#9ad9f2'); R(x + 0.3, y + 0.74, 0.4, 0.1, '#14121f') }
      else if (id.includes('lampu')) { ctx.fillStyle = '#fff6c9'; ctx.beginPath(); ctx.arc(px(x + 0.5), py(y + 0.42), tile * 0.3, 0, Math.PI * 2); ctx.fill(); R(x + 0.42, y + 0.68, 0.16, 0.18, '#7a7a9a') }
      else { for (let i = 0; i < 3; i++) R(x + 0.2, y + 0.3 + i * 0.16, 0.6, 0.07, '#4aa3d6') }
      return
    }
    if (id.includes('taman') || id.includes('pot_spot') || id.includes('hidro') || id.includes('biopori')) {
      R(x + 0.05, y + 0.55, ow - 0.1, 0.4, '#5e3b24')
      for (let i = 0; i < Math.floor(ow * 3); i++) {
        const fx = x + 0.2 + i * (ow - 0.4) / Math.max(1, Math.floor(ow * 3) - 1)
        R(fx, y + 0.34, 0.06, 0.28, '#235c3a')
        ctx.fillStyle = ['#2f8f46', '#e56b9a', '#f6c945'][i % 3]; ctx.beginPath(); ctx.arc(px(fx + 0.03), py(y + 0.3), tile * 0.14, 0, Math.PI * 2); ctx.fill()
      }
      return
    }
    // Umum: volume + ikon benda terkait
    kotak(o.warna)
    const ikonId = id.includes('uks') ? 'mood' : id.includes('audit') ? 'jurnal' : id.includes('buku') ? 'jurnal' : 'daun_kering'
    ctx.save(); ctx.translate(px(x + ow / 2 - 0.3), py(y + oh / 2 - 0.34)); ctx.scale(tile / 40, tile / 40); gambarIkon(ctx, ikonId); ctx.restore()
    if (o.huruf) {
      ctx.fillStyle = '#14121f'; ctx.font = `bold ${Math.max(11, tile * 0.4)}px monospace`; ctx.textAlign = 'center'
      ctx.fillText(o.huruf, px(x + ow / 2), py(y + oh * 0.82))
    }
  }
  for (const o of objekPeta(s.peta, s.fac.sr_tong_terpilah.status === 'selesai')) antri.push({ y: o.y + (o.h ?? 1), f: () => gambarObjek(o) })
  // Sampah berserakan: gambar bendanya + kilau
  for (const l of s.litter) {
    if (l.peta !== s.peta) continue
    ctx.fillStyle = 'rgba(20,18,31,.25)'; ctx.beginPath(); ctx.ellipse(px(l.x + 0.5), py(l.y + 0.82), tile * 0.3, tile * 0.1, 0, 0, Math.PI * 2); ctx.fill()
    ctx.save(); ctx.translate(px(l.x + 0.16), py(l.y + 0.12)); ctx.scale(tile / 34, tile / 34); gambarIkon(ctx, l.item); ctx.restore()
    if (!kurangiGerakan && Math.floor(now / 600 + l.x) % 3 === 0) R(l.x + 0.78, l.y + 0.18, 0.1, 0.1, '#fff6c9')
  }
  // Kucing detail: badan, belang, telinga, ekor goyang, mata kedip
  for (const kcg of Object.values(KUCING)) {
    if (kcg.peta !== s.peta) continue
    antri.push({ y: kcg.y + 1, f: () => {
    const cx = kcg.x + 0.5, cy = kcg.y + 0.62
    const warnaK = kcg.nama === 'Abu' ? '#9a9ab0' : kcg.nama === 'Belang' ? '#f4f1ea' : '#f0803c'
    ctx.fillStyle = 'rgba(20,18,31,.3)'; ctx.beginPath(); ctx.ellipse(px(cx), py(cy + 0.24), tile * 0.36, tile * 0.11, 0, 0, Math.PI * 2); ctx.fill()
    const ekor = kurangiGerakan ? 0 : Math.sin(now / 320 + kcg.x) * 0.12
    ctx.strokeStyle = warnaK; ctx.lineWidth = tile * 0.13; ctx.beginPath()
    ctx.moveTo(px(cx - 0.3), py(cy)); ctx.quadraticCurveTo(px(cx - 0.55), py(cy - 0.25 + ekor), px(cx - 0.42), py(cy - 0.48 + ekor)); ctx.stroke()
    ctx.fillStyle = warnaK; ctx.beginPath(); ctx.ellipse(px(cx), py(cy), tile * 0.36, tile * 0.23, 0, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.arc(px(cx + 0.32), py(cy - 0.2), tile * 0.21, 0, Math.PI * 2); ctx.fill()
    R(cx + 0.16, cy - 0.48, 0.13, 0.16, warnaK); R(cx + 0.38, cy - 0.48, 0.13, 0.16, warnaK)
    R(cx + 0.19, cy - 0.44, 0.07, 0.09, '#f2a7c3'); R(cx + 0.41, cy - 0.44, 0.07, 0.09, '#f2a7c3')
    if (kcg.nama !== 'Abu') { R(cx - 0.18, cy - 0.18, 0.1, 0.3, kcg.nama === 'Belang' ? '#f0803c' : '#c95f24'); R(cx + 0.02, cy - 0.2, 0.1, 0.32, kcg.nama === 'Belang' ? '#2d2b45' : '#c95f24') }
    const kedip = Math.floor(now / 2400 + kcg.x) % 12 === 0
    R(cx + 0.24, cy - 0.24, 0.07, kedip ? 0.02 : 0.1, '#14121f'); R(cx + 0.4, cy - 0.24, 0.07, kedip ? 0.02 : 0.1, '#14121f')
    R(cx + 0.33, cy - 0.12, 0.07, 0.05, '#e56b9a')
    R(cx - 0.22, cy + 0.18, 0.16, 0.1, warnaK); R(cx + 0.14, cy + 0.18, 0.16, 0.1, warnaK)
    } })
  }
  // Tokoh pixel: kaki melangkah, lengan ayun, tas, wajah per arah
  const tokoh = (x: number, y: number, warna: string, hijab: string | undefined, nama: string, kulit: string, accKepala?: string | null, dir: string = 'down', idTokoh = '', bergerak = false, gayaRambut = 'pendek', warnaRambut = '#14121f', perempuan = false, warnaBawah = '#2d3a6b', pakaiRok?: boolean) => {
    const rokTokoh = pakaiRok ?? (perempuan && idTokoh !== 'ibu' && !idTokoh.startsWith('bu_') && idTokoh !== 'kak_laras')
    const cx = x + 0.5, cy = y + 0.5
    // Skala tokoh 1,1x dari tile: proporsional, tidak raksasa di layar HP
    ctx.save()
    const squash = bergerak && !kurangiGerakan ? Math.sin(now / 115 + x * 2) * 0.045 : (kurangiGerakan ? 0 : Math.sin(now / 900 + x * 3) * 0.012)
    const skalaTokoh = ({ naya: 0.82, raka: 1.02, bimo: 1.05, pak_kepsek: 1.08, pak_sarpras: 1.06, pak_joko: 1.04, ibu: 1.0, bu_tini: 1.02 } as Record<string, number>)[idTokoh] ?? 1
    ctx.translate(px(cx), py(cy + 0.58)); ctx.scale(1.18 * skalaTokoh * (1 + squash), 1.18 * skalaTokoh * (1 - squash)); ctx.translate(-px(cx), -py(cy + 0.58))
    const fase = bergerak && !kurangiGerakan ? Math.sin(now / 115 + x * 2) : 0
    const bob = bergerak && !kurangiGerakan ? Math.abs(Math.sin(now / 130 + x * 2)) * 0.045 : (kurangiGerakan ? 0 : Math.sin(now / 700 + x * 3) * 0.018)
    ctx.fillStyle = 'rgba(20,18,31,.35)'; ctx.beginPath(); ctx.ellipse(px(cx), py(cy + 0.5), tile * 0.32, tile * 0.11, 0, 0, Math.PI * 2); ctx.fill()
    // Profil samping sungguhan saat jalan kiri/kanan: badan sempit
    // menghadap arah jalan, kaki melangkah bergantian ke depan-belakang,
    // lengan mengayun berlawanan, satu mata + hidung, tas di punggung.
    if (dir === 'left' || dir === 'right') {
      const f = dir === 'right' ? 1 : -1
      const rambutS = idTokoh === 'pemain' ? warnaRambut : (CIRI_NPC[idTokoh]?.rambut ?? warnaRambut)
      const gayaS = idTokoh === 'pemain' ? gayaRambut : (CIRI_NPC[idTokoh]?.gaya ?? gayaRambut)
      const garis = (x1: number, y1: number, x2: number, y2: number, lebar: number, warnaG: string) => {
        ctx.strokeStyle = warnaG; ctx.lineWidth = tile * lebar; ctx.lineCap = 'round'
        ctx.beginPath(); ctx.moveTo(px(x1), py(y1)); ctx.lineTo(px(x2), py(y2)); ctx.stroke(); ctx.lineCap = 'butt'
      }
      const langkahX = fase * 0.24
      const angkat1 = Math.max(0, fase) * 0.09, angkat2 = Math.max(0, -fase) * 0.09
      // kaki jauh (gelap) lalu kaki dekat: paha + betis menekuk
      const kaki = (depan: number, angkat: number, warnaKaki: string) => {
        const lututX = cx + f * depan * 0.55, lututY = cy + 0.42 - bob - angkat * 0.5
        const kakiX = cx + f * depan, kakiY = cy + 0.56 - angkat
        garis(cx, cy + 0.3 - bob, lututX, lututY, 0.15, warnaKaki)
        garis(lututX, lututY, kakiX, kakiY, 0.13, warnaKaki)
        R(kakiX - (f > 0 ? 0.04 : 0.16), kakiY - 0.02, 0.2, 0.09, '#14121f')
        R(kakiX - (f > 0 ? 0.04 : 0.16), kakiY - 0.02, 0.2, 0.035, '#f4f1ea')
      }
      kaki(-langkahX, angkat2, '#23213a')
      // tas punggung di sisi belakang badan
      const tasSiswa: Record<string, string> = { naya: '#e56b9a', raka: '#f0803c', nadia: '#2a62a3', sari: '#5cbf4f', kevin: '#6a3b8f', ayu: '#f2a7c3', bimo: '#4a4a6a' }
      if (idTokoh === 'pemain' || tasSiswa[idTokoh]) {
        const tx = cx - f * 0.34 - 0.13
        ctx.fillStyle = 'rgba(20,18,31,.85)'; ctx.beginPath(); ctx.roundRect(px(tx - 0.03), py(cy - 0.16 - bob), tile * 0.32, tile * 0.56, tile * 0.1); ctx.fill()
        ctx.fillStyle = tasSiswa[idTokoh] ?? '#2f8f46'; ctx.beginPath(); ctx.roundRect(px(tx), py(cy - 0.12 - bob), tile * 0.26, tile * 0.48, tile * 0.09); ctx.fill()
        R(tx, cy - 0.12 - bob, 0.26, 0.13, 'rgba(255,255,255,.35)')
        R(tx + 0.04, cy + 0.1 - bob, 0.18, 0.18, '#235c3a')
        R(tx + 0.09, cy - 0.24 - bob, 0.08, 0.14, '#9ad9f2')
      }
      // lengan jauh mengayun berlawanan kaki dekat
      const ayunX = fase * 0.2
      garis(cx - f * 0.04, cy - 0.02 - bob, cx + f * ayunX, cy + 0.3 - bob, 0.13, 'rgba(0,0,0,.28)')
      R(cx + f * ayunX - 0.06, cy + 0.28 - bob, 0.12, 0.12, kulit)
      // badan profil sempit, sedikit condong ke arah jalan
      ctx.fillStyle = 'rgba(20,18,31,.85)'; ctx.beginPath()
      ctx.moveTo(px(cx - 0.22), py(cy - 0.14 - bob)); ctx.lineTo(px(cx + f * 0.24), py(cy - 0.14 - bob))
      ctx.lineTo(px(cx + f * 0.18), py(cy + 0.36 - bob)); ctx.lineTo(px(cx - 0.18), py(cy + 0.36 - bob)); ctx.closePath(); ctx.fill()
      ctx.fillStyle = warna; ctx.beginPath()
      ctx.moveTo(px(cx - 0.18), py(cy - 0.1 - bob)); ctx.lineTo(px(cx + f * 0.2), py(cy - 0.1 - bob))
      ctx.lineTo(px(cx + f * 0.15), py(cy + 0.32 - bob)); ctx.lineTo(px(cx - 0.15), py(cy + 0.32 - bob)); ctx.closePath(); ctx.fill()
      R(cx + f * 0.1 - 0.05, cy - 0.1 - bob, 0.1, 0.34, 'rgba(255,255,255,.3)')
      if (dir === 'right' || dir === 'left') R(cx + f * 0.13 - 0.035, cy - 0.04 - bob, 0.07, 0.24, '#c63b3b')
      if (rokTokoh) {
        ctx.fillStyle = warnaBawah; ctx.beginPath()
        ctx.moveTo(px(cx - 0.19), py(cy + 0.26 - bob)); ctx.lineTo(px(cx + f * 0.2), py(cy + 0.26 - bob))
        ctx.lineTo(px(cx + f * 0.3), py(cy + 0.5 - bob)); ctx.lineTo(px(cx - 0.28), py(cy + 0.5 - bob)); ctx.closePath(); ctx.fill()
      }
      kaki(langkahX, angkat1, '#2d2b45')
      // lengan dekat di atas badan, ayun berlawanan lengan jauh
      garis(cx + f * 0.03, cy - 0.02 - bob, cx - f * ayunX, cy + 0.3 - bob, 0.14, warna)
      R(cx - f * ayunX - 0.06, cy + 0.28 - bob, 0.12, 0.12, kulit)
      // kepala profil: wajah menghadap arah jalan
      const hx = cx + f * 0.06, hyS = cy - 0.42 - bob
      if (hijab) {
        // drape hijab jatuh ke punggung, bukaan wajah di depan
        ctx.fillStyle = 'rgba(20,18,31,.85)'; ctx.beginPath()
        ctx.moveTo(px(hx - f * 0.3), py(hyS - 0.34)); ctx.lineTo(px(hx + f * 0.24), py(hyS - 0.34))
        ctx.lineTo(px(hx + f * 0.2), py(hyS + 0.3)); ctx.lineTo(px(hx - f * 0.42), py(hyS + 0.52)); ctx.closePath(); ctx.fill()
        ctx.fillStyle = hijab; ctx.beginPath()
        ctx.moveTo(px(hx - f * 0.26), py(hyS - 0.3)); ctx.lineTo(px(hx + f * 0.2), py(hyS - 0.3))
        ctx.lineTo(px(hx + f * 0.17), py(hyS + 0.26)); ctx.lineTo(px(hx - f * 0.37), py(hyS + 0.47)); ctx.closePath(); ctx.fill()
        R(hx - f * 0.26 - (f > 0 ? 0 : 0), hyS - 0.3, 0.46, 0.1, 'rgba(255,255,255,.3)')
        R(hx + f * 0.02 - 0.11, hyS - 0.2, 0.3, 0.42, kulit)
      } else {
        R(hx - 0.24, hyS - 0.3, 0.5, 0.56, 'rgba(20,18,31,.85)')
        R(hx - 0.2, hyS - 0.26, 0.42, 0.5, kulit)
        // massa rambut di belakang kepala + poni depan
        const bx = hx - f * 0.2 - 0.11
        R(bx, hyS - 0.34, 0.24, gayaS === 'panjang' ? 0.95 : 0.58, rambutS)
        R(hx - 0.24, hyS - 0.36, 0.5, 0.22, rambutS)
        R(hx + f * 0.12 - 0.08, hyS - 0.2, 0.16, 0.14, rambutS)
        if (gayaS === 'kuncir') {
          const goyangK = fase * 0.08
          garis(hx - f * 0.22, hyS - 0.26, hx - f * (0.4 + goyangK), hyS + 0.34, 0.16, rambutS)
          R(hx - f * 0.3 - 0.07, hyS - 0.36, 0.14, 0.12, '#e56b9a')
        }
        if (gayaS === 'keriting') {
          for (const [dx, dy] of [[-0.26, -0.34], [-0.06, -0.44], [0.14, -0.36], [-0.3, -0.12]] as [number, number][]) {
            ctx.fillStyle = rambutS; ctx.beginPath(); ctx.arc(px(hx + f * dx + 0.05), py(hyS + dy + 0.06), tile * 0.13, 0, Math.PI * 2); ctx.fill()
          }
        }
        R(hx - f * 0.08 - 0.05, hyS - 0.04, 0.1, 0.14, kulit)
      }
      // hidung, satu mata, mulut, pipi di sisi depan wajah
      R(hx + f * 0.22 - 0.035, hyS + 0.02, 0.09, 0.09, kulit)
      const kedipS = Math.floor(now / 2600 + x * 7) % 14 === 0
      R(hx + f * 0.1 - 0.04, hyS - 0.02, 0.08, kedipS ? 0.025 : 0.13, '#14121f')
      if (!kedipS) R(hx + f * 0.11 - 0.02, hyS, 0.03, 0.04, '#fff')
      R(hx + f * 0.14 - 0.04, hyS + 0.15, 0.09, 0.04, '#a14a3a')
      R(hx + f * 0.02 - 0.05, hyS + 0.09, 0.1, 0.07, 'rgba(242,167,195,.8)')
      if (accKepala) { R(hx - 0.26, hyS - 0.42, 0.54, 0.14, '#f6c945'); R(hx + f * 0.2 - 0.1, hyS - 0.3, 0.24, 0.05, '#e8a33d') }
      if (CIRI_NPC[idTokoh]?.topi) { R(hx - 0.26, hyS - 0.4, 0.54, 0.13, '#235c3a'); R(hx + f * 0.18 - 0.08, hyS - 0.3, 0.3, 0.05, '#235c3a') }
      const propSamping: Record<string, string> = { ibu: 'kotak_makan', naya: 'buku', raka: 'botol_plastik', nadia: 'jurnal', sari: 'gembor', kevin: 'ponsel', ayu: 'poster_kampanye', bimo: 'daun_kering', bu_ratna: 'jurnal', pak_kepsek: 'kertas_bekas', pak_sarpras: 'lampu', bu_tini: 'gorengan', bu_yuni: 'koin', pak_joko: 'bandul_timbangan', bu_sulastri: 'jurnal', kak_laras: 'bibit_selada' }
      if (propSamping[idTokoh]) { ctx.save(); ctx.translate(px(cx + f * 0.3), py(cy + 0.14 - bob + Math.sin(now / 420 + x) * 0.03)); ctx.scale(tile / 56, tile / 56); gambarIkon(ctx, propSamping[idTokoh]); ctx.restore() }
      if (CIRI_NPC[idTokoh]?.kacamata) { ctx.strokeStyle = '#14121f'; ctx.lineWidth = 2; ctx.strokeRect(px(hx + f * 0.02), py(hyS - 0.07), tile * 0.2, tile * 0.2); ctx.beginPath(); ctx.moveTo(px(hx - f * 0.18), py(hyS)); ctx.lineTo(px(hx + f * 0.02), py(hyS)); ctx.stroke() }
      if (['pak_kepsek', 'pak_sarpras', 'pak_joko'].includes(idTokoh)) R(hx + f * 0.08 - 0.09, hyS + 0.17, 0.2, 0.1, 'rgba(20,18,31,.55)')
      const dekatS = Math.hypot(cx - pos.x, cy - pos.y) < 3.2 || idTokoh === 'pemain'
      if (dekatS) {
        ctx.font = `bold ${Math.max(9, tile * 0.28)}px sans-serif`; ctx.textAlign = 'center'
        const tw = ctx.measureText(nama).width + 10
        ctx.fillStyle = 'rgba(10,51,35,.85)'
        ctx.beginPath(); ctx.roundRect(px(cx) - tw / 2, py(cy - 1.12 - bob), tw, tile * 0.38, 7); ctx.fill()
        ctx.fillStyle = '#f4f1ea'; ctx.fillText(nama, px(cx), py(cy - 1.12 - bob) + tile * 0.27)
      }
      ctx.restore()
      return
    }
    // kaki + sepatu
    const langkah = fase * 0.14
    R(cx - 0.2, cy + 0.28 + Math.max(0, langkah), 0.15, 0.24, idTokoh === 'pemain' && !rokTokoh ? warnaBawah : '#2d2b45')
    R(cx + 0.06, cy + 0.28 + Math.max(0, -langkah), 0.15, 0.24, idTokoh === 'pemain' && !rokTokoh ? warnaBawah : '#2d2b45')
    R(cx - 0.23, cy + 0.5 + Math.max(0, langkah), 0.2, 0.09, '#14121f')
    R(cx + 0.04, cy + 0.5 + Math.max(0, -langkah), 0.2, 0.09, '#14121f')
    // tas samping sebagian (tas belakang digambar SESUDAH badan,
    // kalau sebelum badan tasnya tertutup baju dan tampak kotak krem)
    if (dir === 'left' || dir === 'right') { const sisi = dir === 'left' ? 0.18 : -0.42; R(cx + sisi, cy - 0.04 - bob, 0.26, 0.48, '#2f8f46'); R(cx + sisi, cy - 0.04 - bob, 0.26, 0.12, '#5cbf4f'); R(cx + sisi + 0.04, cy + 0.16 - bob, 0.18, 0.2, '#235c3a') }
    // outline gelap supaya tokoh lepas dari latar
    R(cx - 0.35, cy - 0.14 - bob, 0.7, 0.54, 'rgba(20,18,31,.85)')
    // badan seragam + kerah + kancing/dasi
    R(cx - 0.31, cy - 0.1 - bob, 0.62, 0.46, warna)
    if (rokTokoh) {
      // rok trapesium di atas kaki, warna sesuai pakaian
      ctx.fillStyle = warnaBawah; ctx.beginPath()
      ctx.moveTo(px(cx - 0.3), py(cy + 0.3 - bob)); ctx.lineTo(px(cx + 0.3), py(cy + 0.3 - bob))
      ctx.lineTo(px(cx + 0.4), py(cy + 0.52 - bob)); ctx.lineTo(px(cx - 0.4), py(cy + 0.52 - bob)); ctx.closePath(); ctx.fill()
      R(cx - 0.4, cy + 0.48 - bob, 0.8, 0.05, 'rgba(255,255,255,.35)')
    }
    R(cx - 0.31, cy - 0.1 - bob, 0.62, 0.1, 'rgba(255,255,255,.35)')
    R(cx - 0.31, cy + 0.28 - bob, 0.62, 0.09, 'rgba(0,0,0,.2)')
    if (dir === 'down') { R(cx - 0.13, cy - 0.1 - bob, 0.26, 0.12, '#c63b3b'); R(cx - 0.035, cy + 0.02 - bob, 0.07, 0.26, '#c63b3b'); R(cx - 0.24, cy - 0.08 - bob, 0.09, 0.34, '#235c3a'); R(cx + 0.15, cy - 0.08 - bob, 0.09, 0.34, '#235c3a') }
    // detail pakaian per peran + tali tas siswa (depan)
    if (dir === 'down') {
      const tasDepan: Record<string, string> = { naya: '#e56b9a', raka: '#f0803c', nadia: '#2a62a3', sari: '#5cbf4f', kevin: '#6a3b8f', ayu: '#f2a7c3', bimo: '#4a4a6a' }
      if (tasDepan[idTokoh]) { R(cx - 0.27, cy - 0.1 - bob, 0.1, 0.42, tasDepan[idTokoh]); R(cx + 0.17, cy - 0.1 - bob, 0.1, 0.42, tasDepan[idTokoh]); R(cx - 0.05, cy + 0.16 - bob, 0.1, 0.08, '#f6c945') }
      if (idTokoh === 'bu_tini' || idTokoh === 'ibu') { R(cx - 0.2, cy + 0.02 - bob, 0.4, 0.34, '#f4f1ea'); R(cx - 0.2, cy + 0.02 - bob, 0.4, 0.07, '#e56b9a'); R(cx - 0.12, cy + 0.2 - bob, 0.24, 0.12, '#d8e6cf') }
      if (idTokoh === 'pak_sarpras' || idTokoh === 'pak_joko') { R(cx - 0.31, cy - 0.1 - bob, 0.16, 0.46, '#f0803c'); R(cx + 0.15, cy - 0.1 - bob, 0.16, 0.46, '#f0803c'); R(cx - 0.28, cy + 0.12 - bob, 0.1, 0.05, '#f4f1ea'); R(cx + 0.18, cy + 0.12 - bob, 0.1, 0.05, '#f4f1ea') }
      if (idTokoh === 'pak_kepsek' || idTokoh === 'bu_sulastri') { R(cx - 0.31, cy - 0.1 - bob, 0.18, 0.46, 'rgba(0,0,0,.3)'); R(cx + 0.13, cy - 0.1 - bob, 0.18, 0.46, 'rgba(0,0,0,.3)'); R(cx - 0.04, cy + 0.02 - bob, 0.08, 0.3, '#c63b3b') }
      if (idTokoh === 'bu_ratna' || idTokoh === 'kak_laras') { for (let i = 0; i < 4; i++) R(cx - 0.24 + i * 0.14, cy + 0.08 + (i % 2) * 0.14 - bob, 0.06, 0.06, 'rgba(216,242,160,.8)') }
      if (idTokoh === 'raka') { R(cx - 0.31, cy + 0.14 - bob, 0.62, 0.08, '#f4f1ea') }
      if (idTokoh === 'kevin') { R(cx + 0.12, cy + 0.02 - bob, 0.13, 0.1, '#f4f1ea') }
      if (idTokoh !== 'pemain') R(cx - 0.28, cy - 0.04 - bob, 0.12, 0.07, '#f6c945')
    }
    // lengan ayun + tangan; NPC dekat pemain melambai/berkegiatan
    const ayun = fase * 0.16
    const dekatPemain = idTokoh !== 'pemain' && Math.hypot(cx - pos.x, cy - pos.y) < 2.6 && !kurangiGerakan
    const lambai = dekatPemain ? Math.sin(now / 160 + x * 5) * 0.14 : 0
    R(cx - 0.43, cy - 0.06 - bob + ayun, 0.14, 0.36, warna); R(cx - 0.43, cy + 0.28 - bob + ayun, 0.14, 0.12, kulit)
    if (!bergerak && ['bu_ratna', 'pak_kepsek', 'bu_sulastri', 'nadia'].includes(idTokoh) && dir === 'down' && !dekatPemain) {
      // pose peran: lengan menyilang di dada
      R(cx - 0.34, cy + 0.08 - bob, 0.68, 0.13, warna); R(cx - 0.34, cy + 0.2 - bob, 0.68, 0.13, warna)
      R(cx - 0.38, cy + 0.06 - bob, 0.13, 0.16, kulit); R(cx + 0.26, cy + 0.18 - bob, 0.13, 0.16, kulit)
    } else if (dekatPemain && dir === 'down') {
      // lengan kanan terangkat melambai
      R(cx + 0.3, cy - 0.42 - bob + lambai, 0.14, 0.38, warna); R(cx + 0.3, cy - 0.54 - bob + lambai, 0.14, 0.13, kulit)
    } else {
      R(cx + 0.3, cy - 0.06 - bob - ayun, 0.14, 0.36, warna); R(cx + 0.3, cy + 0.28 - bob - ayun, 0.14, 0.12, kulit)
    }
    // Punggung: tas pemain penuh berdetail di atas baju; NPC jahitan baju
    if (dir === 'up' && idTokoh === 'pemain') {
      // tali bahu dari leher ke tas
      R(cx - 0.3, cy - 0.16 - bob, 0.13, 0.2, '#235c3a'); R(cx + 0.17, cy - 0.16 - bob, 0.13, 0.2, '#235c3a')
      ctx.fillStyle = 'rgba(20,18,31,.85)'; ctx.beginPath(); ctx.roundRect(px(cx - 0.34), py(cy - 0.14 - bob), tile * 0.68, tile * 0.58, tile * 0.14); ctx.fill()
      ctx.fillStyle = '#2f8f46'; ctx.beginPath(); ctx.roundRect(px(cx - 0.3), py(cy - 0.1 - bob), tile * 0.6, tile * 0.5, tile * 0.12); ctx.fill()
      // tutup tas + resleting + gesper
      ctx.fillStyle = '#5cbf4f'; ctx.beginPath(); ctx.roundRect(px(cx - 0.3), py(cy - 0.1 - bob), tile * 0.6, tile * 0.17, tile * 0.1); ctx.fill()
      R(cx - 0.3, cy + 0.05 - bob, 0.6, 0.045, '#16372a')
      R(cx - 0.05, cy + 0.02 - bob, 0.1, 0.11, '#f6c945')
      // kantong depan + lambang daun
      ctx.fillStyle = '#235c3a'; ctx.beginPath(); ctx.roundRect(px(cx - 0.19), py(cy + 0.14 - bob), tile * 0.38, tile * 0.22, tile * 0.07); ctx.fill()
      ctx.fillStyle = '#a4e06a'; ctx.beginPath(); ctx.ellipse(px(cx), py(cy + 0.24 - bob), tile * 0.09, tile * 0.055, -0.6, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = '#16372a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(px(cx - 0.07), py(cy + 0.29 - bob)); ctx.lineTo(px(cx + 0.07), py(cy + 0.19 - bob)); ctx.stroke()
      // kantong botol samping + tumbler menyembul
      R(cx + 0.3, cy + 0.14 - bob, 0.13, 0.24, '#235c3a'); R(cx + 0.325, cy + 0.02 - bob, 0.08, 0.16, '#9ad9f2'); R(cx + 0.325, cy - 0.01 - bob, 0.08, 0.05, '#2a62a3')
      R(cx - 0.43, cy + 0.16 - bob, 0.13, 0.22, '#235c3a')
      // gantungan kunci daun bergoyang
      const goyangKunci = bergerak && !kurangiGerakan ? Math.sin(now / 160) * 0.04 : 0
      ctx.fillStyle = '#f2a7c3'; ctx.beginPath(); ctx.arc(px(cx - 0.36 + goyangKunci), py(cy + 0.08 - bob), tile * 0.055, 0, Math.PI * 2); ctx.fill()
    } else if (dir === 'up' && ['naya', 'raka', 'nadia', 'sari', 'kevin', 'ayu', 'bimo'].includes(idTokoh)) {
      const warnaTas = ({ naya: '#e56b9a', raka: '#f0803c', nadia: '#2a62a3', sari: '#5cbf4f', kevin: '#6a3b8f', ayu: '#f2a7c3', bimo: '#4a4a6a' } as Record<string, string>)[idTokoh]
      R(cx - 0.3, cy - 0.16 - bob, 0.12, 0.2, warnaTas); R(cx + 0.18, cy - 0.16 - bob, 0.12, 0.2, warnaTas)
      ctx.fillStyle = 'rgba(20,18,31,.85)'; ctx.beginPath(); ctx.roundRect(px(cx - 0.33), py(cy - 0.13 - bob), tile * 0.66, tile * 0.56, tile * 0.13); ctx.fill()
      ctx.fillStyle = warnaTas; ctx.beginPath(); ctx.roundRect(px(cx - 0.29), py(cy - 0.09 - bob), tile * 0.58, tile * 0.48, tile * 0.11); ctx.fill()
      R(cx - 0.29, cy - 0.09 - bob, 0.58, 0.15, 'rgba(255,255,255,.35)')
      R(cx - 0.17, cy + 0.14 - bob, 0.34, 0.2, 'rgba(0,0,0,.22)')
      R(cx - 0.05, cy + 0.04 - bob, 0.1, 0.1, '#f6c945')
      R(cx + 0.29, cy + 0.12 - bob, 0.11, 0.22, 'rgba(0,0,0,.25)'); R(cx + 0.315, cy + 0.0 - bob, 0.07, 0.15, '#9ad9f2')
    } else if (dir === 'up') {
      // punggung baju NPC: kerah, jahitan tengah, sabuk
      R(cx - 0.16, cy - 0.14 - bob, 0.32, 0.09, 'rgba(0,0,0,.25)')
      R(cx - 0.025, cy - 0.05 - bob, 0.05, 0.32, 'rgba(0,0,0,.18)')
      R(cx - 0.31, cy + 0.24 - bob, 0.62, 0.07, 'rgba(0,0,0,.28)')
      R(cx - 0.24, cy + 0.02 - bob, 0.16, 0.14, 'rgba(255,255,255,.22)')
    }
    // benda khas NPC di tangan
    const propNpc: Record<string, string> = { ibu: 'kotak_makan', naya: 'buku', raka: 'botol_plastik', nadia: 'jurnal', sari: 'gembor', kevin: 'ponsel', ayu: 'poster_kampanye', bimo: 'daun_kering', bu_ratna: 'jurnal', pak_kepsek: 'kertas_bekas', pak_sarpras: 'lampu', bu_tini: 'gorengan', bu_yuni: 'koin', pak_joko: 'bandul_timbangan', bu_sulastri: 'jurnal', kak_laras: 'bibit_selada' }
    if (propNpc[idTokoh] && dir === 'down') {
      const angkatProp = kurangiGerakan ? 0 : Math.sin(now / 420 + x * 3) * 0.035
      ctx.save(); ctx.translate(px(cx + 0.33), py(cy + 0.18 - bob + angkatProp)); ctx.scale(tile / 54, tile / 54); gambarIkon(ctx, propNpc[idTokoh]); ctx.restore()
    }
    // kepala
    const hy = cy - 0.42 - bob
    if (hijab) {
      R(cx - 0.38, hy - 0.34, 0.76, 0.86, 'rgba(20,18,31,.85)')
      R(cx - 0.34, hy - 0.3, 0.68, 0.62, hijab)
      R(cx - 0.34, hy - 0.3, 0.68, 0.14, 'rgba(255,255,255,.35)')
      R(cx - 0.3, hy + 0.24, 0.6, 0.22, hijab)
      R(cx - 0.34, hy + 0.05, 0.09, 0.4, 'rgba(0,0,0,.14)'); R(cx + 0.25, hy + 0.05, 0.09, 0.4, 'rgba(0,0,0,.14)')
      R(cx - 0.12, hy - 0.32, 0.24, 0.07, 'rgba(255,255,255,.5)')
      if (dir === 'up') {
        // lipatan hijab belakang + bros kecil
        for (let i = 0; i < 3; i++) R(cx - 0.2 + i * 0.16, hy - 0.12, 0.05, 0.5, i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.16)')
        ctx.fillStyle = '#f6c945'; ctx.beginPath(); ctx.arc(px(cx), py(hy + 0.34), tile * 0.06, 0, Math.PI * 2); ctx.fill()
      }
      if (dir !== 'up') {
        const geser = dir === 'left' ? -0.1 : dir === 'right' ? 0.1 : 0
        R(cx - 0.21 + geser, hy - 0.2, 0.42, 0.44, kulit)
      }
    } else {
      R(cx - 0.3, hy - 0.3, 0.6, 0.58, 'rgba(20,18,31,.85)')
      R(cx - 0.27, hy - 0.26, 0.54, 0.52, kulit)
      const rambut = idTokoh === 'pemain' ? warnaRambut : (CIRI_NPC[idTokoh]?.rambut ?? warnaRambut)
      const gaya = idTokoh === 'pemain' ? gayaRambut : (CIRI_NPC[idTokoh]?.gaya ?? gayaRambut)
      if (dir === 'up') {
        // rambut belakang membulat berhelai, telinga + leher terlihat
        R(cx - 0.34, hy - 0.02, 0.09, 0.16, kulit); R(cx + 0.25, hy - 0.02, 0.09, 0.16, kulit)
        R(cx - 0.09, hy + 0.2, 0.18, 0.14, kulit)
        // rambut belakang sampai bahu saja supaya tas punggung tetap terlihat
        const panjangRambut = gaya === 'panjang' ? 0.64 : gaya === 'kuncir' ? 0.5 : 0.54
        ctx.fillStyle = rambut; ctx.beginPath()
        ctx.roundRect(px(cx - 0.29), py(hy - 0.34), tile * 0.58, tile * panjangRambut, [tile * 0.24, tile * 0.24, tile * 0.1, tile * 0.1]); ctx.fill()
        // helai rambut: garis terang/gelap mengikuti bentuk kepala
        for (let i = 0; i < 5; i++) {
          const hx = cx - 0.2 + i * 0.1
          ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.22)'; ctx.lineWidth = 1.6
          ctx.beginPath(); ctx.moveTo(px(hx), py(hy - 0.28))
          ctx.quadraticCurveTo(px(hx + (i - 2) * 0.03), py(hy + 0.02), px(hx), py(hy - 0.34 + panjangRambut - 0.06)); ctx.stroke()
        }
        // kilau atas + ujung rambut bergerigi
        ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(px(cx - 0.1), py(hy - 0.24), tile * 0.16, tile * 0.06, -0.35, 0, Math.PI * 2); ctx.fill()
        for (let i = 0; i < 4; i++) R(cx - 0.26 + i * 0.14, hy - 0.36 + panjangRambut, 0.1, i % 2 ? 0.07 : 0.12, rambut)
        if (gaya === 'kuncir') {
          R(cx - 0.1, hy - 0.02, 0.2, 0.6, rambut); R(cx - 0.12, hy - 0.08, 0.24, 0.12, '#e56b9a')
          R(cx - 0.04, hy + 0.02, 0.05, 0.5, 'rgba(255,255,255,.3)')
        }
        if (gaya === 'keriting') {
          for (const [dx, dy] of [[-0.3, -0.3], [-0.12, -0.4], [0.08, -0.4], [0.24, -0.28], [-0.32, -0.05], [0.26, -0.05], [-0.2, 0.14], [0.14, 0.14]] as [number, number][]) {
            ctx.fillStyle = rambut; ctx.beginPath(); ctx.arc(px(cx + dx + 0.06), py(hy + dy + 0.06), tile * 0.13, 0, Math.PI * 2); ctx.fill()
          }
        }
      } else {
        R(cx - 0.29, hy - 0.34, 0.58, 0.26, rambut)
        R(cx - 0.2, hy - 0.38, 0.32, 0.09, rambut)
        R(cx - 0.14, hy - 0.3, 0.2, 0.07, 'rgba(255,255,255,.25)')
        if (gaya === 'panjang') { R(cx - 0.34, hy - 0.3, 0.14, 0.8, rambut); R(cx + 0.2, hy - 0.3, 0.14, 0.8, rambut); R(cx - 0.32, hy - 0.1, 0.05, 0.55, 'rgba(255,255,255,.28)'); R(cx + 0.22, hy - 0.1, 0.05, 0.55, 'rgba(255,255,255,.28)') }
        else if (gaya === 'kuncir') {
          R(cx - 0.29, hy - 0.3, 0.13, 0.4, rambut); R(cx + 0.16, hy - 0.3, 0.13, 0.4, rambut)
          const sisiK = dir === 'left' ? -0.48 : 0.34
          R(cx + sisiK, hy - 0.28, 0.15, 0.55, rambut); R(cx + sisiK - 0.02, hy - 0.34, 0.19, 0.13, '#e56b9a')
        } else if (gaya === 'keriting') {
          for (const [dx, dy] of [[-0.3, -0.36], [-0.12, -0.44], [0.08, -0.44], [0.22, -0.34], [-0.34, -0.16], [0.26, -0.16]] as [number, number][]) {
            ctx.fillStyle = rambut; ctx.beginPath(); ctx.arc(px(cx + dx + 0.07), py(hy + dy + 0.07), tile * 0.13, 0, Math.PI * 2); ctx.fill()
          }
        } else if (gaya === 'belah') {
          R(cx - 0.29, hy - 0.3, 0.14, 0.46, rambut); R(cx + 0.15, hy - 0.3, 0.14, 0.46, rambut)
          R(cx - 0.025, hy - 0.34, 0.05, 0.2, kulit)
        } else {
          R(cx - 0.29, hy - 0.3, 0.12, 0.34, rambut); R(cx + 0.17, hy - 0.3, 0.12, 0.34, rambut)
          // poni bergerigi
          for (let i = 0; i < 4; i++) R(cx - 0.24 + i * 0.13, hy - 0.12, 0.1, i % 2 ? 0.07 : 0.12, rambut)
        }
      }
    }
    if (accKepala) { R(cx - 0.32, hy - 0.4, 0.64, 0.15, '#f6c945'); R(cx - 0.32, hy - 0.27, 0.64, 0.06, '#e8a33d') }
    if (CIRI_NPC[idTokoh]?.topi && dir !== 'up') { R(cx - 0.34, hy - 0.38, 0.68, 0.14, '#235c3a'); R(cx - 0.2, hy - 0.52, 0.4, 0.16, '#2f8f46') }
    if (dir !== 'up') {
      const geser = dir === 'left' ? -0.11 : dir === 'right' ? 0.11 : 0
      const kedip = Math.floor(now / 2600 + x * 7) % 14 === 0
      const pupilX = idTokoh === 'pemain' ? 0 : Math.max(-0.035, Math.min(0.035, (pos.x - cx) * 0.02))
      const pupilY = idTokoh === 'pemain' ? 0 : Math.max(-0.02, Math.min(0.035, (pos.y - cy) * 0.015))
      R(cx - 0.16 + geser + pupilX, hy - 0.02 + pupilY, 0.09, kedip ? 0.025 : 0.13, '#14121f')
      R(cx + 0.08 + geser + pupilX, hy - 0.02 + pupilY, 0.09, kedip ? 0.025 : 0.13, '#14121f')
      if (!kedip) { R(cx - 0.14 + geser, hy, 0.035, 0.045, '#fff'); R(cx + 0.1 + geser, hy, 0.035, 0.045, '#fff') }
      R(cx - 0.05 + geser, hy + 0.16, 0.11, 0.045, '#a14a3a')
      R(cx - 0.26 + geser, hy + 0.1, 0.11, 0.07, 'rgba(242,167,195,.8)')
      R(cx + 0.16 + geser, hy + 0.1, 0.11, 0.07, 'rgba(242,167,195,.8)')
      R(cx - 0.17 + geser, hy - 0.09, 0.11, 0.035, 'rgba(20,18,31,.7)'); R(cx + 0.07 + geser, hy - 0.09, 0.11, 0.035, 'rgba(20,18,31,.7)')
      R(cx - 0.015 + geser, hy + 0.07, 0.035, 0.07, 'rgba(0,0,0,.18)')
      if (['pak_kepsek', 'pak_sarpras', 'pak_joko'].includes(idTokoh)) { R(cx - 0.14 + geser, hy + 0.2, 0.29, 0.09, 'rgba(20,18,31,.5)') }
      if (idTokoh === 'naya' || idTokoh === 'ayu') { R(cx + 0.14, hy - 0.36, 0.13, 0.1, '#e56b9a'); R(cx + 0.19, hy - 0.33, 0.04, 0.04, '#f6c945') }
      if (idTokoh === 'raka') R(cx - 0.29, hy - 0.24, 0.58, 0.09, '#c63b3b')
      if (idTokoh === 'kevin') { R(cx - 0.34, hy - 0.14, 0.1, 0.24, '#16324f'); R(cx + 0.24, hy - 0.14, 0.1, 0.24, '#16324f'); R(cx - 0.34, hy - 0.2, 0.68, 0.07, '#16324f') }
      if (CIRI_NPC[idTokoh]?.kacamata) { ctx.strokeStyle = '#14121f'; ctx.lineWidth = 2; ctx.strokeRect(px(cx - 0.22 + geser), py(hy - 0.07), tile * 0.2, tile * 0.2); ctx.strokeRect(px(cx + 0.03 + geser), py(hy - 0.07), tile * 0.2, tile * 0.2); ctx.beginPath(); ctx.moveTo(px(cx - 0.02 + geser), py(hy)); ctx.lineTo(px(cx + 0.03 + geser), py(hy)); ctx.stroke() }
    }
    // label nama hanya dekat pemain (atau pemain sendiri)
    const dekat = Math.hypot(cx - pos.x, cy - pos.y) < 3.2 || idTokoh === 'pemain'
    if (dekat) {
      ctx.font = `bold ${Math.max(9, tile * 0.28)}px sans-serif`; ctx.textAlign = 'center'
      const tw = ctx.measureText(nama).width + 10
      ctx.fillStyle = 'rgba(10,51,35,.85)'
      ctx.beginPath(); ctx.roundRect(px(cx) - tw / 2, py(cy - 1.12 - bob), tw, tile * 0.38, 7); ctx.fill()
      ctx.fillStyle = '#f4f1ea'; ctx.fillText(nama, px(cx), py(cy - 1.12 - bob) + tile * 0.27)
    }
    ctx.restore()
  }
  const jangkarNpc = NPC
    .map((n) => ({ n, pn: posisiNpc(n.id, s.hari, s.menit, s.modeBebas) }))
    .filter((e) => e.pn && e.pn.peta === s.peta)
  for (const { n, pn } of jangkarNpc) {
    if (!pn) continue
    const pv = posisiVisualNpc(n.id, pn, now, kurangiGerakan, s.fac.sr_tong_terpilah.status === 'selesai')
    const goyang = pv.x - pn.x
    const goyangY = pv.y - pn.y
    const dxPemain = pos.x - (pv.x + 0.5)
    const dyPemain = pos.y - (pv.y + 0.5)
    // Saat berhenti dan pemain dekat, NPC menoleh ke pemain; saat
    // berjalan arah hadap mengikuti arah waypoint-nya.
    const dirNpc = !pv.bergerak && Math.hypot(dxPemain, dyPemain) < 2.4
      ? (Math.abs(dxPemain) > Math.abs(dyPemain) ? (dxPemain > 0 ? 'right' : 'left') : dyPemain > 0 ? 'down' : 'up')
      : pv.dir
    const perempuanNpc = ['ibu', 'naya', 'nadia', 'sari', 'ayu', 'bu_ratna', 'bu_tini', 'bu_yuni', 'bu_sulastri', 'kak_laras'].includes(n.id)
    antri.push({ y: pv.y + 1.05, f: () => tokoh(pv.x, pv.y, n.warna, n.hijab, n.nama, CIRI_NPC[n.id]?.kulit ?? '#e0a878', null, dirNpc, n.id, pv.bergerak, CIRI_NPC[n.id]?.gaya ?? 'pendek', CIRI_NPC[n.id]?.rambut ?? '#14121f', perempuanNpc) })
    const emote = n.id === 'raka' && (s.inv.gorengan ?? 0) > 0 ? '!'
      : n.id === 'bu_tini' && (s.inv.botol_plastik ?? 0) > 0 ? '?'
      : s.energi < 25 && n.id === 'bu_ratna' ? 'z'
      : null
    if (emote) antri.push({ y: pn.y + goyangY + 1.06, f: () => {
      const ex = px(pn.x + goyang + 1.0), ey = py(pn.y + goyangY - 0.95)
      ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.arc(ex, ey, tile * 0.27, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = '#14121f'; ctx.lineWidth = 1.5; ctx.stroke()
      ctx.fillStyle = '#14121f'; ctx.font = `bold ${Math.max(11, tile * 0.42)}px sans-serif`; ctx.textAlign = 'center'
      ctx.fillText(emote, ex, ey + tile * 0.15)
    } })
  }
  // Pemain (bergerak bila posisi berubah dari frame lalu disimpan di canvas dataset)
  const kunciPos = `${pos.x.toFixed(2)},${pos.y.toFixed(2)}`
  const pemainBergerak = canvas.dataset.posTerakhir !== undefined && canvas.dataset.posTerakhir !== kunciPos
  canvas.dataset.posTerakhir = kunciPos
  const pakaianPemain = pakaianById(s.look.pakaian)
  antri.push({ y: pos.y + 0.55, f: () => tokoh(pos.x - 0.5, pos.y - 0.5, pakaianPemain.atas,
    s.look.hijab ? WARNA_HIJAB[s.look.warnaHijab] : undefined,
    s.nama || 'Kamu', KULIT[s.look.kulit], s.look.hijab ? null : s.acc.kepala, pos.dir, 'pemain', pemainBergerak,
    ['pendek', 'belah', 'panjang', 'kuncir', 'keriting', 'hijab'][s.look.rambut], WARNA_RAMBUT[s.look.warna], s.gender === 'P',
    pakaianPemain.bawah, pakaianPemain.bawahan !== 'celana') })
  // Sortir kedalaman: yang lebih selatan digambar belakangan
  antri.sort((a, b) => a.y - b.y)
  for (const a of antri) a.f()
  // Debu langkah pemain
  if (pemainBergerak && !kurangiGerakan) {
    for (let i = 0; i < 3; i++) {
      const t = ((now / 260) + i / 3) % 1
      ctx.fillStyle = `rgba(230,220,195,${0.5 * (1 - t)})`
      ctx.beginPath(); ctx.ellipse(px(pos.x) + (i - 1) * tile * 0.18, py(pos.y + 0.55) - t * tile * 0.22, tile * (0.09 + t * 0.12), tile * 0.06, 0, 0, Math.PI * 2); ctx.fill()
    }
  }
  // Cincin target interaksi berdenyut
  if (target) {
    const denyut = kurangiGerakan ? 0 : Math.sin(now / 240) * 0.07
    ctx.strokeStyle = 'rgba(246,201,69,.95)'; ctx.lineWidth = 3.5
    ctx.beginPath(); ctx.ellipse(px(target.x + 0.5), py(target.y + 1.02), tile * (0.52 + denyut), tile * (0.2 + denyut * 0.4), 0, 0, Math.PI * 2); ctx.stroke()
    ctx.fillStyle = '#f6c945'
    const ay = py(target.y - 0.55) + (kurangiGerakan ? 0 : Math.sin(now / 240) * 4)
    ctx.beginPath(); ctx.moveTo(px(target.x + 0.5) - 8, ay); ctx.lineTo(px(target.x + 0.5) + 8, ay); ctx.lineTo(px(target.x + 0.5), ay + 11); ctx.closePath(); ctx.fill()
  }
  // Magi pendamping berbadan utuh kecil di belakang-samping pemain,
  // bukan wajah besar melayang di samping kepala. Bayangan di tanah
  // menegaskan ia melayang rendah mengikuti pemain.
  const belakangX = pos.dir === 'left' ? 0.95 : pos.dir === 'right' ? -0.95 : -0.92
  const belakangY = pos.dir === 'up' ? 0.28 : pos.dir === 'down' ? -0.95 : -0.62
  const mx = px(pos.x + belakangX), my = py(pos.y + belakangY) + (kurangiGerakan ? 0 : Math.sin(now / 320) * 2.5)
  const mr = tile * 0.21
  ctx.fillStyle = 'rgba(20,18,31,.28)'; ctx.beginPath(); ctx.ellipse(mx, py(pos.y + belakangY + 0.52), mr * 0.95, mr * 0.32, 0, 0, Math.PI * 2); ctx.fill()
  if (!kurangiGerakan) for (let i = 0; i < 3; i++) {
    ctx.fillStyle = `rgba(246,201,69,${0.5 - i * 0.14})`
    ctx.fillRect(mx - mr - 4 - i * 6, my + mr * 0.9 + Math.sin(now / 240 + i) * 2.5, 3.5, 3.5)
  }
  // sayap daun mengepak di punggung
  const kepakMagi = kurangiGerakan ? 0.4 : Math.abs(Math.sin(now / 110)) * 0.55 + 0.25
  ctx.fillStyle = 'rgba(164,232,200,.92)'
  ctx.beginPath(); ctx.ellipse(mx - mr * 1.05, my + mr * 0.55, mr * 0.72 * kepakMagi + mr * 0.3, mr * 0.42, -0.65, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.ellipse(mx + mr * 1.05, my + mr * 0.55, mr * 0.72 * kepakMagi + mr * 0.3, mr * 0.42, 0.65, 0, Math.PI * 2); ctx.fill()
  // badan jubah daun + kaki mungil
  ctx.fillStyle = '#2f8f46'; ctx.beginPath()
  ctx.moveTo(mx - mr * 0.72, my + mr * 0.55); ctx.quadraticCurveTo(mx, my + mr * 0.25, mx + mr * 0.72, my + mr * 0.55)
  ctx.lineTo(mx + mr * 0.5, my + mr * 1.55); ctx.quadraticCurveTo(mx, my + mr * 1.78, mx - mr * 0.5, my + mr * 1.55); ctx.closePath(); ctx.fill()
  ctx.fillStyle = '#5cbf4f'; ctx.beginPath(); ctx.ellipse(mx, my + mr * 1.05, mr * 0.34, mr * 0.5, 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#f6c945'; ctx.beginPath(); ctx.arc(mx, my + mr * 0.72, mr * 0.17, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#fff6e0'
  ctx.beginPath(); ctx.ellipse(mx - mr * 0.85, my + mr * 0.95, mr * 0.3, mr * 0.2, 0.6, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.ellipse(mx + mr * 0.85, my + mr * 0.95, mr * 0.3, mr * 0.2, -0.6, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#235c3a'
  ctx.beginPath(); ctx.ellipse(mx - mr * 0.34, my + mr * 1.78, mr * 0.3, mr * 0.16, 0, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.ellipse(mx + mr * 0.34, my + mr * 1.78, mr * 0.3, mr * 0.16, 0, 0, Math.PI * 2); ctx.fill()
  // kepala krem + daun mint
  ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = '#14121f'; ctx.lineWidth = 1.5; ctx.stroke()
  ctx.fillStyle = '#7fe3b0'; ctx.beginPath(); ctx.ellipse(mx + mr * 0.22, my - mr * 1.12, mr * 0.58, mr * 0.3, -0.5, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = '#235c3a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(mx - mr * 0.18, my - mr * 0.88); ctx.lineTo(mx + mr * 0.62, my - mr * 1.3); ctx.stroke()
  const kedipMagi = Math.floor(now / 2800) % 13 === 0
  ctx.fillStyle = '#4b2a6b'
  ctx.beginPath(); ctx.ellipse(mx - mr * 0.36, my - mr * 0.08, mr * 0.17, kedipMagi ? 1 : mr * 0.26, 0, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.ellipse(mx + mr * 0.36, my - mr * 0.08, mr * 0.17, kedipMagi ? 1 : mr * 0.26, 0, 0, Math.PI * 2); ctx.fill()
  if (!kedipMagi) { ctx.fillStyle = '#fff'; ctx.fillRect(mx - mr * 0.44, my - mr * 0.28, 2.2, 2.2); ctx.fillRect(mx + mr * 0.28, my - mr * 0.28, 2.2, 2.2) }
  ctx.fillStyle = '#f2a7c3'
  ctx.beginPath(); ctx.arc(mx - mr * 0.66, my + mr * 0.34, mr * 0.24, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(mx + mr * 0.66, my + mr * 0.34, mr * 0.24, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = '#14121f'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(mx, my + mr * 0.26, mr * 0.3, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke()
  // Kupu-kupu beterbangan di atas bunga (luar ruangan, siang)
  if (!m.indoor && !kurangiGerakan && s.menit > 360 && s.menit < 1050 && s.cuaca !== 'hujan') {
    for (let i = 0; i < 5; i++) {
      const bx = ((i * 211 + now / 26) % (w + 60)) - 30
      const by = h * 0.3 + Math.sin(now / 420 + i * 2.4) * 46 + i * 34
      const kepak = Math.abs(Math.sin(now / 90 + i * 3)) * 0.75 + 0.25
      ctx.fillStyle = ['#f2a7c3', '#f6c945', '#9ad9f2', '#e56b9a', '#ffffff'][i]
      ctx.beginPath(); ctx.ellipse(bx - 6 * kepak, by, 7 * kepak, 5, -0.5, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.ellipse(bx + 6 * kepak, by, 7 * kepak, 5, 0.5, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#2d2b45'; ctx.fillRect(bx - 1.2, by - 5, 2.4, 10)
    }
    // burung jauh melintas sesekali
    const burungT = (now / 14000) % 1
    if (burungT < 0.24) {
      const bx = burungT / 0.24 * (w + 80) - 40, by = 54 + Math.sin(now / 500) * 10
      ctx.strokeStyle = 'rgba(45,43,69,.75)'; ctx.lineWidth = 2.4
      for (const [ox2, oy2] of [[0, 0], [26, 9], [52, 2]] as [number, number][]) {
        const kepak = Math.sin(now / 130 + ox2) * 5
        ctx.beginPath(); ctx.moveTo(bx + ox2 - 9, by + oy2 + kepak); ctx.quadraticCurveTo(bx + ox2, by + oy2 - 4, bx + ox2 + 9, by + oy2 + kepak); ctx.stroke()
      }
    }
  }
  // Daun jatuh / kupu-kupu terbatas di luar ruangan
  if (!m.indoor && !kurangiGerakan) {
    for (let i = 0; i < 14; i++) {
      const lx = ((i * 173 + now / 38) % (w + 40)) - 20
      const ly = ((i * 97 + now / 55) % (h + 30)) - 15
      ctx.fillStyle = i % 3 ? 'rgba(92,191,79,.75)' : 'rgba(246,201,69,.8)'
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(now / 600 + i); ctx.fillRect(-4, -2, 8, 4); ctx.restore()
    }
  }
  // Cahaya hangat + vignette lembut
  const cahaya = ctx.createRadialGradient(w / 2, h * 0.42, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.78)
  cahaya.addColorStop(0, 'rgba(255,246,210,.10)'); cahaya.addColorStop(0.62, 'rgba(0,0,0,0)'); cahaya.addColorStop(1, 'rgba(10,35,22,.34)')
  ctx.fillStyle = cahaya; ctx.fillRect(0, 0, w, h)
  // Tint waktu dan cuaca
  const menit = s.menit
  let tint = ''
  if (menit < 390) tint = 'rgba(255,170,120,0.16)'
  else if (menit >= 990 && menit < 1080) tint = 'rgba(255,190,100,0.14)'
  else if (menit >= 1080 && menit < 1140) tint = 'rgba(60,50,110,0.24)'
  else if (menit >= 1140) tint = 'rgba(20,25,70,0.36)'
  if (s.cuaca === 'berawan') tint = 'rgba(120,130,150,0.12)'
  if (s.cuaca === 'hujan') tint = 'rgba(40,60,90,0.2)'
  if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, 0, w, h) }
  const fadeMulai = Number(canvas.dataset.fadeMulai ?? 0)
  if (fadeMulai && now - fadeMulai < 320) {
    ctx.fillStyle = `rgba(10,51,35,${0.85 * (1 - (now - fadeMulai) / 320)})`
    ctx.fillRect(0, 0, w, h)
  }
  if (s.cuaca === 'hujan' && !m.indoor) {
    ctx.strokeStyle = 'rgba(154,217,242,0.7)'; ctx.lineWidth = 1.5; ctx.beginPath()
    for (let i = 0; i < (kurangiGerakan ? 30 : 100); i++) {
      const rx = (i * 97 + now / 6) % w, ry = (i * 61 + now / 3) % h
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 12)
    }
    ctx.stroke()
  }
}
