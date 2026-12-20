'use client'
// Adiwiyata Simulator: Sekolahku Hijau — game pixel 33 hari, 5 bab,
// 7 peta, 16 NPC. State aditif di CampaignSave.sekolahHijau lewat
// sync existing; data lama (koin/item/bab/arkade) tidak dihapus.
// Rollback ke game lama: /game?sekolah-hijau=0 (di app/game/page.tsx).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { CampaignProvider, useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import type { CampaignSave } from '@/lib/apa-itu-adiwiyata/types'
import { BATAS_KOIN_ARKADE_HARIAN, koinArkade, koinArkadeDiberikan, tanggalHariIni } from '@/lib/apa-itu-adiwiyata/arkade'
import {
  AKSESORI, BAK, CERITA_SAHABAT, FAKTA_HIJAU, FASILITAS, ITEM, JUDUL_BAB, KAT_MAPEL,
  KOPERASI_BELI, LITTER_JENIS, MAPEL, MENU_KANTIN, MILESTONE, NAMA_HARI, NAMA_SEKOLAH,
  NPC, ORGANIK, PERISTIWA, PETA, RESEP, TANAMAN, TANTANGAN, babDariHari, fmtJam, fmtRp,
  hariDalamMinggu, namaAcc, namaItem, npcById, type PetaId, type SlotAcc,
} from '@/lib/sekolah-hijau/data'
import {
  clamp, dukungan, freshSekolahHijau, hati, indikator, normalisasiSekolahHijau,
  skorKomponen, syaratMilestone, tierEnding, NAMA_TIER, type SekolahHijauSave,
} from '@/lib/sekolah-hijau/state'
import { KUCING, OBJEK, posisiPetak, type Objek } from './peta'
import { Kompos, Kuis, Patroli, Pilah, soalAcak } from './minigame'
import { TangkapSampah } from '../tangkap-sampah'
import { KuisAdiwiyata } from '../kuis-adiwiyata'
import { Trashketball } from '../trashketball'
import './sekolah-hijau.css'
import '../game.css'

type Panel =
  | null | 'menu' | 'tas' | 'jurnal' | 'skor' | 'ponsel' | 'kantin' | 'koperasi' | 'bank'
  | 'dialog' | 'kuis' | 'pilah' | 'patroli' | 'kompos' | 'pelajaran' | 'rencana'
  | 'kerajinan' | 'aksesori' | 'rapor' | 'ending' | 'arkade' | 'bantuan' | 'tentang'
  | 'petak' | 'tong' | 'hadiah' | 'perjalanan' | 'event' | 'penilaian' | 'magi'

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

function spawnLitter(s: SekolahHijauSave) {
  const titik: [PetaId, number][] = [['halaman', 8], ['kantin', 4], ['kelas', 4], ['kebun', 2]]
  let n = 0
  for (const [peta, jumlah] of titik) {
    for (let i = 0; i < jumlah; i++) {
      n++
      const r = rngHari(s.hari, n * 7)
      const r2 = rngHari(s.hari, n * 13)
      s.litter.push({
        id: `l${s.hari}-${n}`, peta,
        x: 2 + Math.floor(r * (PETA[peta].w - 4)),
        y: 3 + Math.floor(r2 * (PETA[peta].h - 5)),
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
  if (s.peta === 'rumah' && s.menit < 420 && hariDalamMinggu(s.hari) < 5) return 'Sarapan, isi tumbler, lalu berangkat dari pintu depan'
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
  const [g, setG] = useState<SekolahHijauSave>(() => {
    const f = freshSekolahHijau('Den')
    f.mulai = true
    spawnLitter(f)
    return f
  })
  return <Dunia gAwal={g} pratinjau simpanLokal={setG} />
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
            <Link className="sh-btn" href="/">Kembali ke portal</Link>
          </section>
        </div>
      )
    }
    return <div className="sh-shell sh-tengah"><p>Memuat simpanan akunmu...</p></div>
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
}

function Dunia({ gAwal, pratinjau, simpanLokal, save, dispatch, statusSinkron, simpanSekarang }: DuniaProps) {
  const [g, setG] = useState<SekolahHijauSave>(() => normalisasiSekolahHijau(gAwal) ?? freshSekolahHijau())
  const [layar, setLayar] = useState<'judul' | 'buat' | 'main'>(gAwal.mulai ? 'judul' : 'judul')
  const [panel, setPanel] = useState<Panel>(null)
  const [toast, setToast] = useState<string[]>([])
  const [npcAktif, setNpcAktif] = useState<string | null>(null)
  const [objAktif, setObjAktif] = useState<Objek | null>(null)
  const [petakAktif, setPetakAktif] = useState<string | null>(null)
  const [arkade, setArkade] = useState<null | 'tangkap' | 'kuis' | 'trashketball'>(null)
  const [duduk, setDuduk] = useState(false)
  const [pos, setPos] = useState({ x: g.x, y: g.y, dir: g.dir })
  const posRef = useRef(pos)
  posRef.current = pos
  const gRef = useRef(g)
  gRef.current = g
  const panelRef = useRef(panel)
  panelRef.current = panel
  const layarRef = useRef(layar)
  layarRef.current = layar
  const keysRef = useRef<Set<string>>(new Set())
  const joyRef = useRef({ x: 0, y: 0, aktif: false })
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [prompt, setPrompt] = useState('')
  const targetRef = useRef<{ jenis: 'npc' | 'objek' | 'litter' | 'petak' | 'kucing'; id: string; label: string } | null>(null)
  const simpanTimer = useRef<number | null>(null)

  const beriToast = useCallback((teks: string) => {
    setToast((t) => [...t.slice(-2), teks])
    window.setTimeout(() => setToast((t) => t.slice(1)), 4200)
  }, [])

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
      if (s.flags.tim) s.flags.dukung_bu_ratna = true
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
        window.setTimeout(() => beriToast(`Milestone selesai: ${m.judul} (+${ph} PH)`), 50)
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
      for (const [id, ok] of achBaru) {
        if (ok && !s.ach.includes(id)) {
          s.ach.push(id)
          window.setTimeout(() => beriToast('Pencapaian baru terbuka. Lihat di Ponsel.'), 80)
        }
      }
      s.energi = clamp(s.energi); s.mood = clamp(s.mood)
      s.pk = clamp(s.pk); s.kp = clamp(s.kp); s.kl = clamp(s.kl); s.kr = clamp(s.kr)
      s.rp = Math.max(0, Math.round(s.rp)); s.ph = Math.max(0, Math.round(s.ph))
      s.diubahPada = Date.now()
      gRef.current = s
      setG(s)
      kirimSimpanan(s)
    }
    if (pesan) beriToast(pesan)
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
      delete s.inv.bekal
      if (hariDalamMinggu(s.hari) === 0) {
        for (const id of Object.keys(ITEM)) {
          if (ITEM[id].jualBank) s.hargaMult[id] = [0.9, 1, 1.1][Math.floor(rngHari(s.hari, id.length * 7) * 3)]
        }
        if (hati(s, 'sari') >= 3) tambahItem(s, 'bibit_kangkung', 2)
        if (hati(s, 'ayu') >= 3) s.ph += 2
      }
      s.peta = 'rumah'
      spawnLitter(s)
      if (s.litter.length > 36) s.litter = s.litter.slice(-36)
      window.setTimeout(() => {
        setPos({ x: 4, y: 6, dir: 'down' })
        if (PERISTIWA[s.hari] && !s.modeBebas) setPanel('event')
        else beriToast(`Hari ${s.hari} (${NAMA_HARI[hariDalamMinggu(s.hari)]}). Fakta hijau: ${FAKTA_HIJAU[(s.hari - 1) % FAKTA_HIJAU.length]}`)
      }, 150)
    })
    setPanel(null)
  }, [ubah, beriToast])

  // NPC yang hadir di peta ini
  const npcDiPeta = useMemo(() => NPC.filter((n) => {
    if (n.peta !== g.peta) return false
    if ((n.id === 'bu_sulastri' || n.id === 'kak_laras') && g.hari < 32 && !g.modeBebas) return false
    if (n.id === 'pak_joko' && g.hari < 16) return false
    return true
  }), [g.peta, g.hari, g.modeBebas])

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
        if (len > 0.15) {
          const lari = k.has('shift') || len > 0.9
          const speed = (lari ? 6.4 : 4.4) * dt
          const p = posRef.current
          const nx = p.x + (vx / Math.max(1, len)) * speed
          const ny = p.y + (vy / Math.max(1, len)) * speed
          const tabrak = (x: number, y: number) => {
            const m = PETA[s.peta]
            if (x < 1.2 || y < 1.4 || x > m.w - 1.2 || y > m.h - 1.1) return true
            for (const o of OBJEK[s.peta]) {
              if (x > o.x - 0.45 && x < o.x + (o.w ?? 1) - 0.55 && y > o.y - 0.2 && y < o.y + (o.h ?? 1) - 0.55) return true
            }
            return false
          }
          const dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : vy > 0 ? 'down' : 'up'
          setPos({
            x: tabrak(nx, p.y) ? p.x : nx,
            y: tabrak(p.x, ny) ? p.y : ny,
            dir: dir as typeof p.dir,
          })
          setDuduk(false)
        }
      }
      // Target terdekat
      const p = posRef.current
      let best: typeof targetRef.current = null
      let bestD = 1.9
      const cek = (jenis: NonNullable<typeof best>['jenis'], id: string, label: string, x: number, y: number) => {
        const d = Math.hypot(x - p.x, y - p.y)
        if (d < bestD) { bestD = d; best = { jenis, id, label } }
      }
      for (const n of NPC) if (n.peta === s.peta && !((n.id === 'bu_sulastri' || n.id === 'kak_laras') && s.hari < 32)) cek('npc', n.id, `Bicara dengan ${n.nama}`, n.x, n.y)
      for (const o of OBJEK[s.peta]) cek('objek', o.id, o.label, o.x + ((o.w ?? 1) - 1) / 2, o.y)
      for (const l of s.litter) if (l.peta === s.peta) cek('litter', l.id, `Pungut ${namaItem(l.item)}`, l.x, l.y)
      if (s.peta === 'kebun') for (const pl of s.plots) {
        if (pl.tipe === 'hidro' && !(s.counters.hidroPasang ?? 0)) continue
        if (pl.tipe === 'kaca' && !s.flags.rumah_kaca_buka) continue
        const pp = posisiPetak(pl.id)
        cek('petak', pl.id, pl.crop ? `Petak ${TANAMAN[pl.crop]?.nama ?? pl.crop}` : 'Petak tanam kosong', pp.x, pp.y)
      }
      for (const [id, kcg] of Object.entries(KUCING)) if (kcg.peta === s.peta) cek('kucing', id, `Kucing ${kcg.nama}`, kcg.x, kcg.y)
      targetRef.current = best
      setPrompt(best ? (best as { label: string }).label : '')
      gambar(canvasRef.current, s, posRef.current, now)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  // Keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault()
      keysRef.current.add(key)
      if (key === 'e' || key === 'enter' || key === ' ') {
        if (layarRef.current === 'main' && !panelRef.current) interaksi()
      }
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
    if (hariDalamMinggu(s.hari) === 6 && peta !== 'rumah') { beriToast('Sekolah libur hari Minggu.'); return }
    ubah((st) => { st.peta = peta; st.x = x; st.y = y })
    setPos({ x, y, dir: 'down' })
    beriToast(PETA[peta].nama)
  }

  const tibaSekolah = (s: SekolahHijauSave) => {
    if (hariDalamMinggu(s.hari) < 5) {
      if (s.flags.tumbler_terisi) {
        s.streak += 1
        s.streakRekor = Math.max(s.streakRekor, s.streak)
        if (s.streak === 5) s.ph += 10
        if (s.streak === 10) tambahItem(s, 'voucher_kantin', 1)
        if (s.streak === 15) s.ph += 25
        if (s.streak === 20) tambahItem(s, 'voucher_kantin', 2)
        s.counters.tumblerHari = (s.counters.tumblerHari ?? 0) + 1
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

  function interaksi() {
    const t = targetRef.current
    const s = gRef.current
    if (!t) { beriToast('Tidak ada yang bisa diinteraksi di dekat sini. Dekati tokoh atau objek.'); return }
    if (t.jenis === 'npc') { setNpcAktif(t.id); setPanel('dialog'); return }
    if (t.jenis === 'litter') {
      const l = s.litter.find((x) => x.id === t.id)
      if (!l) return
      const totalInv = Object.values(s.inv).reduce((a, b) => a + b, 0)
      if (totalInv >= 99) { beriToast('Tas penuh. Pilah atau setor dulu.'); return }
      ubah((st) => {
        st.litter = st.litter.filter((x) => x.id !== t.id)
        tambahItem(st, l.item, 1)
        majuWaktu(st, 1)
        const tajam = l.item === 'botol_kaca' || l.item === 'kaleng_minuman'
        st.energi -= tajam && !(st.inv.sarung_tangan) ? 3 : hati(st, 'raka') >= 3 ? 0 : 1
        st.counters.pungutTotal = (st.counters.pungutTotal ?? 0) + 1
      }, `Memungut ${namaItem(l.item)}. Pilah di tong lima bak atau setor ke bank sampah.`)
      return
    }
    if (t.jenis === 'petak') { setPetakAktif(t.id); setPanel('petak'); return }
    if (t.jenis === 'kucing') {
      const kcg = KUCING[t.id]
      ubah((st) => {
        st.mood = clamp(st.mood + 3)
        st.counters[`kucing_${t.id}`] = (st.counters[`kucing_${t.id}`] ?? 0) + 1
        majuWaktu(st, 3)
      }, `Kamu mengelus ${kcg.nama}. Ia mendengkur senang. Mood +3. Beri gorengan atau buah dari tas untuk hadiah relasi tim.`)
      return
    }
    const obj = OBJEK[s.peta].find((o) => o.id === t.id)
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
        ubah((st) => { st.peta = 'rumah'; st.menit = Math.max(st.menit, 1050) })
        setPos({ x: 10, y: 11, dir: 'up' })
        beriToast('Pulang ke rumah. Malam ini bisa belajar, bantu Ibu, makan malam, lalu tidur.')
        return
      case 'kasur':
        if (s.menit < 1140) { beriToast('Tidur boleh mulai pukul 19.00. Gunakan Tunggu di menu bila ingin melewati waktu.'); return }
        tidur(s.menit >= 1439)
        return
      case 'meja_makan': setPanel('menu'); beriToast('Pilih aksi rumah di menu: sarapan, bekal, atau makan malam.'); return
      case 'wastafel_rumah': case 'wastafel_kantin':
        ubah((st) => { st.flags.tumbler_terisi = true; majuWaktu(st, 2) }, 'Tumbler terisi penuh.')
        return
      case 'tong_rumah':
        if (s.flags.bantuIbu) { beriToast('Sudah bantu Ibu memilah hari ini.'); return }
        ubah((st) => {
          st.flags.bantuIbu = true; st.kp = clamp(st.kp + 1); beriPh(st, 2)
          st.rel.ibu = clamp((st.rel.ibu ?? 0) + 2); majuWaktu(st, 15); st.energi -= 2
        }, 'Membantu Ibu memilah sampah rumah. Kepedulian +1, relasi Ibu +2.')
        return
      case 'lemari': setPanel('aksesori'); return
      case 'meja_belajar':
        if (s.flags.belajarHariIni) { beriToast('Sudah belajar mandiri hari ini.'); return }
        ubah((st) => { st.flags.belajarHariIni = true; st.pk = clamp(st.pk + 3); st.energi -= 10; majuWaktu(st, 60) }, 'Belajar mandiri 60 menit. Pengetahuan +3.')
        return
      case 'rak_buku_rumah': beriToast('Buku tentang kebun dan daur ulang. Fakta hari ini: ' + FAKTA_HIJAU[(s.hari - 1) % FAKTA_HIJAU.length]); return
      case 'sofa': case 'bangku_halaman': case 'bangku_koridor': case 'bangku_kebun': case 'meja_kantin1': case 'meja_kantin2':
        setDuduk(true)
        ubah((st) => { st.mood = clamp(st.mood + 2); majuWaktu(st, 5) }, 'Duduk santai sebentar. Mood +2. Bergerak untuk berdiri.')
        return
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
      case 'tong_organik': case 'tong_anorganik': case 'tong_kertas': case 'tong_residu': case 'tong_b3': case 'tong_kantin':
        setPanel('tong'); return
      case 'papan_pengumuman': setPanel('jurnal'); return
      case 'tiang_bendera': beriToast(`Apel di lapangan ${NAMA_SEKOLAH}. Hari ${s.hari} dari 33, Bab ${babDariHari(s.hari)} ${JUDUL_BAB[babDariHari(s.hari) - 1]}.`); return
      case 'rak_sepeda': beriToast(`Sepeda siap. Sudah ${(s.counters.naikSepeda ?? 0)} kali berangkat naik sepeda.`); return
      case 'booth_bazar': {
        if (hariDalamMinggu(s.hari) !== 5) { beriToast('Bazar Hijau dibuka hari Sabtu di halaman. Siapkan kerajinan kertas, panen, atau kompos.'); return }
        ubah((st) => {
          let jual = 0
          for (const [id, harga] of [['kerajinan_kertas', 12000], ['kompos', 3000], ['kangkung', 3000], ['bayam', 3000], ['sawi', 3500], ['selada', 4000], ['tomat', 4500], ['cabai', 6000]] as [string, number][]) {
            const n = Math.min(st.inv[id] ?? 0, 3)
            if (n > 0) { tambahItem(st, id, -n); jual += n * harga }
          }
          if (!jual) { window.setTimeout(() => beriToast('Booth kosong. Bawa kerajinan kertas, hasil panen, atau kompos.'), 50); return }
          const bonus = hati(st, 'ayu') >= 9 ? 1.2 : 1
          const total = Math.round(jual * bonus)
          st.rp += Math.round(total * 0.7)
          st.dana += Math.round(total * 0.3)
          st.counters.bazarPenjualan = (st.counters.bazarPenjualan ?? 0) + total
          catat(st, 'Penjualan Bazar Hijau (70 persen)', Math.round(total * 0.7))
          majuWaktu(st, 120)
          if (!st.ownedAcc.includes('hidung_badut')) st.ownedAcc.push('hidung_badut')
          window.setTimeout(() => beriToast(`Bazar terjual ${fmtRp(total)}: 70 persen untukmu, 30 persen Dana Hijau. Dapat Hidung Badut.`), 80)
        })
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
      case 'uks': ubah((st) => { st.energi = clamp(st.energi + 20); majuWaktu(st, 30) }, 'Istirahat di UKS. Energi +20.'); return
      case 'meja_kepsek': setNpcAktif('pak_kepsek'); setPanel('dialog'); return
      case 'lab_ipa': setNpcAktif('bu_ratna'); setPanel('dialog'); return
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
      case 'taman_toga': beriToast('Taman toga Sari: jahe, kunyit, dan daun mint tumbuh rapi.'); return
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
      case 'komputer_kevin': setPanel('menu'); beriToast('Komputer Kevin: buka mini-game Patroli Hemat dari menu.'); return
      default: beriToast(obj.label)
    }
  }

  const skor = skorKomponen(g)
  const ind = skor.ind
  const dow = hariDalamMinggu(g.hari)

  if (arkade && !pratinjau) {
    const selesai = (game: 'tangkap' | 'kuis' | 'trashketball') => (skorArkade: number) => {
      if (!save || !dispatch) return
      const diminta = koinArkade(game, skorArkade)
      const koin = koinArkadeDiberikan(diminta, save.arkadeTanggal ?? null, save.arkadeKoinHariIni ?? 0, tanggalHariIni())
      dispatch({ type: 'ARKADE_KOIN', game, skor: skorArkade, koin })
      beriToast(`Arkade selesai: +${koin} Koin Hijau${koin < diminta ? ` (batas ${BATAS_KOIN_ARKADE_HARIAN}/hari)` : ''}. Aturan dan skor arkade lama tidak berubah.`)
    }
    return (
      <div className="sh-shell">
        {arkade === 'tangkap' && <TangkapSampah onExit={() => setArkade(null)} onFinished={selesai('tangkap')} />}
        {arkade === 'kuis' && <KuisAdiwiyata onExit={() => setArkade(null)} onFinished={selesai('kuis')} />}
        {arkade === 'trashketball' && <Trashketball onExit={() => setArkade(null)} onFinished={selesai('trashketball')} />}
      </div>
    )
  }

  if (layar === 'judul') {
    return (
      <div className="sh-shell sh-judul" data-testid="sh-judul">
        <div className="sh-judul-kartu">
          <p className="sh-kecil">{NAMA_SEKOLAH} · 33 hari · 5 bab</p>
          <h1>Adiwiyata Simulator</h1>
          <h2>Sekolahku Hijau</h2>
          <MagiBesar />
          <p>Kamu siswa baru kelas X. Dalam 33 hari, bantu Tim Adiwiyata meraih rekomendasi predikat Sekolah Adiwiyata, rawat kebun, pilah sampah lima bak, dan ungkap misteri Rumah Kaca Terkunci.</p>
          {g.mulai && (
            <button type="button" className="sh-btn sh-utama sh-besar" onClick={() => { setLayar('main'); setPos({ x: g.x, y: g.y, dir: g.dir }) }}>
              Lanjutkan Hari {g.hari} ({NAMA_HARI[dow]}) · Skor {skor.total}
            </button>
          )}
          <button type="button" className={`sh-btn sh-besar ${g.mulai ? '' : 'sh-utama'}`} onClick={() => setLayar('buat')}>
            {g.mulai ? 'Game Baru (progres Sekolahku Hijau diganti, data lama tetap)' : 'Mulai Game Baru'}
          </button>
          <div className="sh-baris-btn">
            <button type="button" className="sh-btn" onClick={() => setPanel('bantuan')}>Cara Bermain</button>
            <button type="button" className="sh-btn" onClick={() => setPanel('tentang')}>Tentang</button>
            <button type="button" className="sh-btn" onClick={() => setPanel('arkade')}>Arkade Lama</button>
          </div>
          <Link className="sh-btn" href="/game?sekolah-hijau=0">Buka Game Lama (rollback)</Link>
          <Link className="sh-btn" href="/">Keluar ke Portal</Link>
          {statusSinkron && <p className="sh-kecil">Status simpanan akun: {statusSinkron}</p>}
          {panel === 'bantuan' && <PanelBantuan tutup={() => setPanel(null)} />}
          {panel === 'tentang' && <PanelTentang tutup={() => setPanel(null)} />}
          {panel === 'arkade' && (
            <div className="sh-panel-isi">
              <h3>Arkade Lama</h3>
              <p>Tiga arkade lama tetap bisa dimainkan dengan aturan, skor, dan batas koin yang sama.</p>
              {pratinjau ? <p className="sh-kecil">Di pratinjau lokal arkade dimatikan karena butuh akun.</p> : (
                <div className="sh-baris-btn">
                  <button type="button" className="sh-btn" onClick={() => setArkade('tangkap')}>Tangkap Sampah</button>
                  <button type="button" className="sh-btn" onClick={() => setArkade('kuis')}>Kuis Adiwiyata</button>
                  <button type="button" className="sh-btn" onClick={() => setArkade('trashketball')}>Trashketball</button>
                </div>
              )}
              <button type="button" className="sh-btn" onClick={() => setPanel(null)}>Tutup</button>
            </div>
          )}
        </div>
        <Toast toast={toast} />
      </div>
    )
  }

  if (layar === 'buat') {
    return (
      <BuatKarakter
        awal={g}
        batal={() => setLayar('judul')}
        mulai={(baru) => {
          spawnLitter(baru)
          setG(baru)
          kirimSimpanan(baru)
          setPos({ x: 4, y: 6, dir: 'down' })
          setLayar('main')
          setPanel('event')
        }}
      />
    )
  }

  return (
    <div className="sh-shell" data-testid="sh-main" data-hari={g.hari} data-peta={g.peta}>
      <header className="sh-hud">
        <div className="sh-hud-atas">
          <strong>Hari {g.hari} ({NAMA_HARI[dow]}) · Bab {babDariHari(g.hari)}</strong>
          <span>{fmtJam(g.menit)} · {g.cuaca}</span>
          <span>{fmtRp(g.rp)} · {g.ph} PH</span>
          <span className="sh-skor-kecil">Skor {skor.total}</span>
          <button type="button" className="sh-btn sh-kecil-btn" onClick={() => setPanel('menu')} aria-label="Menu">Menu</button>
        </div>
        <div className="sh-bar-baris">
          <label>Energi {g.energi}<span className="sh-bar"><i style={{ width: `${g.energi}%`, background: '#5cbf4f' }} /></span></label>
          <label>Mood {g.mood}<span className="sh-bar"><i style={{ width: `${g.mood}%`, background: '#e56b9a' }} /></span></label>
        </div>
        <p className="sh-tujuan">{tujuan(g)}</p>
      </header>

      <div className="sh-panggung">
        <canvas ref={canvasRef} className="sh-canvas" aria-label={`Peta ${PETA[g.peta].nama}`} />
        {prompt && !panel && <div className="sh-prompt" aria-live="polite">E / tombol A: {prompt}</div>}
        <Joystick joyRef={joyRef} />
        <div className="sh-tombol-aksi">
          <button type="button" className="sh-btn-b" aria-label="Batal atau tutup" onClick={() => setPanel(null)}>B</button>
          <button type="button" className="sh-btn-a" aria-label="Interaksi" onClick={interaksi}>A</button>
        </div>
      </div>

      <nav className="sh-nav" aria-label="Menu cepat">
        <button type="button" onClick={() => setPanel('tas')}>Tas</button>
        <button type="button" onClick={() => setPanel('jurnal')}>Jurnal</button>
        <button type="button" onClick={() => setPanel('skor')}>Skor</button>
        <button type="button" onClick={() => setPanel('ponsel')}>Ponsel</button>
        <button type="button" onClick={() => setPanel('magi')}>Magi</button>
        <button type="button" onClick={() => setPanel('menu')}>Menu</button>
      </nav>

      {panel && (
        <div className="sh-overlay" role="dialog" aria-modal="true">
          <div className="sh-panel">
            <button type="button" className="sh-tutup" aria-label="Tutup panel" onClick={() => setPanel(null)}>Tutup</button>
            {renderPanel()}
          </div>
        </div>
      )}
      <Toast toast={toast} />
    </div>
  )

  function renderPanel() {
    switch (panel) {
      case 'bantuan': return <PanelBantuan tutup={() => setPanel(null)} />
      case 'tentang': return <PanelTentang tutup={() => setPanel(null)} />
      case 'event': {
        const ev = PERISTIWA[g.hari]
        return (
          <div className="sh-panel-isi">
            <p className="sh-kecil">Hari {g.hari} · {NAMA_HARI[dow]} · Bab {babDariHari(g.hari)} {JUDUL_BAB[babDariHari(g.hari) - 1]}</p>
            <h3>{ev?.judul ?? 'Hari Baru'}</h3>
            <p>{ev?.teks ?? 'Hari baru di sekolah hijau.'}</p>
            <p className="sh-jelas">Fakta Hijau: {FAKTA_HIJAU[(g.hari - 1) % FAKTA_HIJAU.length]}</p>
            <button type="button" className="sh-btn sh-utama" onClick={() => setPanel(null)}>Mulai hari ini</button>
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
            <div className="sh-menu-grid">
              <button type="button" className="sh-btn" onClick={() => setPanel('tas')}>Inventaris (I)</button>
              <button type="button" className="sh-btn" onClick={() => setPanel('jurnal')}>Jurnal Misi (J)</button>
              <button type="button" className="sh-btn" onClick={() => setPanel('skor')}>Skor Adiwiyata (K)</button>
              <button type="button" className="sh-btn" onClick={() => setPanel('ponsel')}>Ponsel (P)</button>
              <button type="button" className="sh-btn" onClick={() => setPanel('aksesori')}>Aksesori dan Hijab</button>
              <button type="button" className="sh-btn" onClick={() => setPanel('pilah')}>Mini-game Pilah</button>
              <button type="button" className="sh-btn" onClick={() => setPanel('patroli')}>Mini-game Patroli</button>
              <button type="button" className="sh-btn" onClick={() => setPanel('kuis')}>Mini-game Kuis</button>
              <button type="button" className="sh-btn" onClick={() => setPanel('arkade')}>Arkade Lama</button>
              <button type="button" className="sh-btn" onClick={tunggu}>Tunggu sampai segmen berikut</button>
              <button type="button" className="sh-btn" onClick={aksiRumahSarapan}>Sarapan di rumah</button>
              <button type="button" className="sh-btn" onClick={aksiBekal}>Bawa bekal</button>
              <button type="button" className="sh-btn" onClick={aksiMakanMalam}>Makan malam</button>
              <button type="button" className="sh-btn" onClick={async () => { await simpanSekarang?.(); beriToast('Simpanan dikirim ke akun.') }}>Simpan sekarang</button>
              <button type="button" className="sh-btn" onClick={() => setPanel('bantuan')}>Cara Bermain</button>
              <button type="button" className="sh-btn" onClick={() => { setPanel(null); setLayar('judul') }}>Ke Judul</button>
            </div>
            <Link className="sh-btn" href="/game?sekolah-hijau=0">Game lama (rollback)</Link>
            <Link className="sh-btn" href="/">Keluar ke Portal</Link>
          </div>
        )
      case 'arkade':
        return (
          <div className="sh-panel-isi">
            <h3>Arkade Lama</h3>
            <p>Aturan, skor, dan batas koin harian arkade lama tidak berubah.</p>
            {pratinjau ? <p className="sh-kecil">Di pratinjau lokal arkade dimatikan karena butuh akun.</p> : (
              <div className="sh-baris-btn">
                <button type="button" className="sh-btn" onClick={() => setArkade('tangkap')}>Tangkap Sampah</button>
                <button type="button" className="sh-btn" onClick={() => setArkade('kuis')}>Kuis Adiwiyata</button>
                <button type="button" className="sh-btn" onClick={() => setArkade('trashketball')}>Trashketball</button>
              </div>
            )}
          </div>
        )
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
        return <Kuis judul="Kuis Hijau" soal={soalAcak(null, 5)} onSelesai={(benar, total) => {
          ubah((s) => {
            s.quizBenar += benar; s.quizJawab += total
            s.counters.kuisBenarTotal = (s.counters.kuisBenarTotal ?? 0) + benar
            if (benar >= 4) s.counters.kuisLulus = (s.counters.kuisLulus ?? 0) + 1
            beriPh(s, benar * 2); majuWaktu(s, 15)
          }, `Kuis selesai: benar ${benar}/${total}.`)
          setPanel(null)
        }} />
      case 'pilah':
        return <Pilah onSelesai={(skorPilah) => {
          ubah((s) => {
            s.pilah7 = [...s.pilah7.slice(-6), skorPilah / 100]
            s.counters.pilahTerbaik = Math.max(s.counters.pilahTerbaik ?? 0, skorPilah)
            s.counters.pilahBenarTotal = (s.counters.pilahBenarTotal ?? 0) + Math.round(skorPilah / 5)
            if (skorPilah >= 70) s.kp = clamp(s.kp + 1)
            beriPh(s, Math.floor(skorPilah / 10)); majuWaktu(s, 20); s.energi -= 8
          }, `Pilah Sampah skor ${skorPilah}.`)
          setPanel(null)
        }} />
      case 'patroli':
        return <Patroli onSelesai={(skorPatroli) => {
          ubah((s) => {
            s.patroli7 = [...s.patroli7.slice(-6), skorPatroli / 100]
            s.counters.patroliTerbaik = Math.max(s.counters.patroliTerbaik ?? 0, skorPatroli)
            s.counters.patroliTotal = (s.counters.patroliTotal ?? 0) + 1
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

  function panelTas() {
    const entri = Object.entries(g.inv).filter(([, n]) => n > 0)
    return (
      <div className="sh-panel-isi">
        <h3>Tas dan Inventaris</h3>
        <p className="sh-kecil">{fmtRp(g.rp)} · {g.ph} PH · Tabungan bank {fmtRp(g.tabungan)} · Dana Hijau {fmtRp(g.dana)}</p>
        {entri.length === 0 && <p>Tas kosong.</p>}
        <ul className="sh-daftar">
          {entri.map(([id, n]) => (
            <li key={id}><span>{namaItem(id)} x{n}{ITEM[id]?.bak ? ` · tong ${BAK.find((b) => b.id === ITEM[id].bak)?.nama}` : ''}</span>
              {id === 'bekal' && <button type="button" className="sh-btn sh-kecil-btn" onClick={() => {
                ubah((s) => { tambahItem(s, 'bekal', -1); s.energi = clamp(s.energi + 30); s.mood = clamp(s.mood + 4); majuWaktu(s, 15) }, 'Makan bekal dari rumah. Energi +30.')
              }}>Makan</button>}
              {(id === 'gorengan' || id === 'buah_potong') && <button type="button" className="sh-btn sh-kecil-btn" onClick={() => {
                ubah((s) => { tambahItem(s, id, -1); s.energi = clamp(s.energi + (id === 'gorengan' ? 8 : 10)); s.mood = clamp(s.mood + 4); majuWaktu(s, 5) }, `Makan ${namaItem(id)}.`)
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
    return (
      <div className="sh-panel-isi">
        <h3>Jurnal Misi — Bab {babDariHari(g.hari)} {JUDUL_BAB[babDariHari(g.hari) - 1]}</h3>
        <p className="sh-jelas">Tantangan Mingguan {tant.minggu}: {tant.nama} — {tant.syarat} (hadiah {tant.hadiahPh} PH). Streak tumbler {g.streak} hari, rekor {g.streakRekor}.</p>
        <p className="sh-kecil">Dukungan tokoh: {dukungan(g)}/9 · Milestone {g.ms.length}/24 · Audit {Math.min(8, g.counters.auditTotal ?? 0)}/8</p>
        {[1, 2, 3, 4].map((komp) => (
          <div key={komp}>
            <h4>Komponen {komp} — {['Kebijakan', 'Kurikulum', 'Kegiatan Partisipatif', 'Sarana'][komp - 1]}</h4>
            <ul className="sh-daftar">
              {MILESTONE.filter((m) => m.komponen === komp).map((m) => {
                const done = g.ms.includes(m.id)
                const siap = !done && g.hari >= m.bukaHari && syaratMilestone(g, m.id)
                return (
                  <li key={m.id} className={done ? 'sh-selesai' : ''}>
                    <span><strong>{done ? 'Selesai' : siap ? 'Siap' : `Hari ${m.bukaHari}+`} · {m.judul}</strong><br />
                      <small>{m.langkah} (pemberi: {m.pemberi})</small></span>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
        <button type="button" className="sh-btn" onClick={() => {
          if (g.flags.sidakHariIni) { beriToast('Sidak sudah dilakukan hari ini.'); return }
          if (!g.ms.some((id) => id.startsWith('kb_'))) { beriToast('Sidak butuh minimal 1 kebijakan selesai.'); return }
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
    return (
      <div className="sh-panel-isi">
        <h3>Ponsel</h3>
        <h4>Pesan</h4>
        <ul className="sh-daftar">
          <li><span>Bu Ratna: {tujuan(g)}</span></li>
          <li><span>Magi: Fakta hari ini — {FAKTA_HIJAU[(g.hari - 1) % FAKTA_HIJAU.length]}</span></li>
          {g.hari >= 16 && <li><span>Pak Joko: Bank sampah buka, harga minggu ini sudah ditempel.</span></li>}
        </ul>
        <h4>Dompet</h4>
        <ul className="sh-daftar">
          {[...g.ledger].reverse().slice(0, 12).map((l, i) => (
            <li key={i}><span>Hari {l.hari} · {l.desc}</span><strong>{l.amt >= 0 ? '+' : ''}{fmtRp(l.amt)}</strong></li>
          ))}
          {g.ledger.length === 0 && <li><span>Belum ada transaksi.</span></li>}
        </ul>
        <h4>Jejak Hijau dan Pencapaian</h4>
        <p className="sh-kecil">Indeks perkiraan sederhana, bukan angka ilmiah: streak tumbler {g.streak}, sampah dipungut {g.counters.pungutTotal ?? 0}, dipilah benar {g.counters.pilahBenarTotal ?? 0}, kompos dipakai {g.counters.komposDipakai ?? 0}.</p>
        <p className="sh-kecil">Pencapaian ({g.ach.length}/12): {g.ach.join(', ') || 'belum ada'}</p>
        <h4>Kontak dan Hubungan</h4>
        <ul className="sh-daftar">
          {NPC.map((n) => (
            <li key={n.id}><span>{n.nama} — {n.peran}</span><strong>Hati {hati(g, n.id)} ({g.rel[n.id] ?? 0})</strong></li>
          ))}
        </ul>
      </div>
    )
  }

  function panelKantin() {
    return (
      <div className="sh-panel-isi">
        <h3>Kantin Bu Tini</h3>
        <p className="sh-kecil">{fmtRp(g.rp)} · Voucher kantin: {g.inv.voucher_kantin ?? 0} (potongan Rp 10.000, otomatis dipakai bila ada dan belanja di atas potongan)</p>
        {g.flags.kantin_tanpa_plastik && <p className="sh-jelas">Kantin tanpa plastik sekali pakai aktif: gelas dan botol diganti pakai ulang dan isi ulang.</p>}
        <ul className="sh-daftar">
          {MENU_KANTIN.filter((m) => !(g.flags.kantin_tanpa_plastik && (m.id === 'es_teh' || m.id === 'air_botol'))).map((m) => (
            <li key={m.id}>
              <span><strong>{m.nama}</strong> · {fmtRp(m.harga)}<br /><small>Energi +{m.energi}, Mood +{m.mood}{m.sampah ? `, menghasilkan ${namaItem(m.sampah)}` : ', tanpa sampah'}</small></span>
              <button type="button" className="sh-btn sh-kecil-btn" onClick={() => {
                const pakaiVoucher = (g.inv.voucher_kantin ?? 0) > 0 && m.harga > 10000
                const bayar = pakaiVoucher ? m.harga - 10000 : m.harga
                if (g.rp < bayar) { beriToast(`Uang tidak cukup, kurang ${fmtRp(bayar - g.rp)}.`); return }
                ubah((s) => {
                  s.rp -= bayar
                  if (pakaiVoucher) tambahItem(s, 'voucher_kantin', -1)
                  s.energi = clamp(s.energi + m.energi); s.mood = clamp(s.mood + m.mood)
                  if (m.sampah && !s.flags.kantin_tanpa_plastik) tambahItem(s, m.sampah, 1)
                  if (m.id === 'isi_ulang' || m.id === 'es_teh_tumbler') s.flags.tumbler_terisi = true
                  if (m.id === 'gorengan') tambahItem(s, 'gorengan', 0)
                  catat(s, `Kantin: ${m.nama}`, -bayar); majuWaktu(s, 15)
                }, `${m.nama} dinikmati di kantin.${m.sampah ? ` Dapat ${namaItem(m.sampah)}, pilah yang benar ya.` : ''}`)
              }}>Beli</button>
            </li>
          ))}
        </ul>
        <p className="sh-kecil">Bu Tini membeli hasil panen 100 persen harga: jual dari panel Koperasi atau booth bazar Sabtu.</p>
      </div>
    )
  }

  function panelKoperasi() {
    const jualPanen = Object.entries(TANAMAN).filter(([id]) => (g.inv[id] ?? 0) > 0)
    return (
      <div className="sh-panel-isi">
        <h3>Koperasi Bu Yuni</h3>
        <p className="sh-kecil">{fmtRp(g.rp)} · {g.ph} PH · Tukar 30 PH jadi Voucher Kantin</p>
        <button type="button" className="sh-btn" onClick={() => {
          if (g.ph < 30) { beriToast('Poin Hijau kurang dari 30.'); return }
          ubah((s) => { s.ph -= 30; tambahItem(s, 'voucher_kantin', 1) }, 'Voucher Kantin ditukar.')
        }}>Tukar 30 PH ke Voucher Kantin</button>
        <h4>Beli</h4>
        <ul className="sh-daftar">
          {KOPERASI_BELI.map(({ id, harga }) => (
            <li key={id}><span>{namaItem(id)} · {fmtRp(harga)} (punya {g.inv[id] ?? 0})</span>
              <button type="button" className="sh-btn sh-kecil-btn" onClick={() => {
                if (g.rp < harga) { beriToast(`Uang tidak cukup, kurang ${fmtRp(harga - g.rp)}.`); return }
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
              <li key={id}><span>{namaItem(id)} x{n} · {fmtRp(harga)} per item{TANAMAN[id] ? ' (kantin 100 persen)' : ''}</span>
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
        catat(s, keTabungan ? 'Setor bank sampah ke tabungan' : 'Setor bank sampah tunai', total)
        majuWaktu(s, 10)
      }, `Setor ${totalItem} item senilai ${fmtRp(total)}${keTabungan ? ' ke Tabungan Hijau' : ' tunai'}. Sepuluh persen nilai masuk Dana Hijau dari bank.`)
      setPanel(null)
    }
    return (
      <div className="sh-panel-isi">
        <h3>Bank Sampah Pak Joko</h3>
        <p className="sh-kecil">Tabungan Hijau {fmtRp(g.tabungan)} · Setor pada {g.setoranHari.length} hari berbeda · Harga berubah tiap Senin</p>
        <ul className="sh-daftar">
          {Object.entries(ITEM).filter(([, d]) => d.jualBank).map(([id, d]) => (
            <li key={id}><span>{d.nama} (punya {g.inv[id] ?? 0})</span><strong>{fmtRp(harga(id))}{(g.hargaMult[id] ?? 1) > 1 ? ' naik' : (g.hargaMult[id] ?? 1) < 1 ? ' turun' : ''}</strong></li>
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
    const ngobrol = () => {
      ubah((s) => {
        s.counters[`talk_${npc.id}`] = (s.counters[`talk_${npc.id}`] ?? 0) + 1
        if (!s.talked.includes(npc.id)) { s.talked.push(npc.id); s.rel[npc.id] = clamp((s.rel[npc.id] ?? 0) + 3) }
        majuWaktu(s, 5)
      })
    }
    return (
      <div className="sh-panel-isi">
        <div className="sh-dialog-kepala">
          <PotretNpc warna={npc.warna} hijab={npc.hijab} />
          <div><h3>{npc.nama}</h3><p className="sh-kecil">{npc.peran} · Hati {h} · Relasi {rel}/100</p></div>
        </div>
        <p className="sh-dialog-teks">{baris}</p>
        <p className="sh-kecil">{npc.cuaca}</p>
        {cerita && (
          <div className="sh-jelas">
            <strong>Cerita Sahabat: {cerita.judul}</strong>
            {cerita.baris.map((b, i) => <p key={i}>{b}</p>)}
            <button type="button" className="sh-btn sh-utama" onClick={() => {
              ubah((s) => {
                s.flags[`cerita_${npc.id}_${cerita.hati}`] = true
                s.rel[npc.id] = clamp((s.rel[npc.id] ?? 0) + 5)
                s.mood = clamp(s.mood + 4); majuWaktu(s, 20)
                if (npc.id === 'nadia' && cerita.hati === 6 && !s.flags.hibahOsis) { s.flags.hibahOsis = true; s.dana += 100000 }
                if (npc.id === 'ayu' && cerita.hati === 3 && !s.ownedAcc.includes('plester_pipi')) s.ownedAcc.push('plester_pipi')
              }, `Cerita ${cerita.judul} selesai. Relasi naik.`)
            }}>Dengarkan dan dukung</button>
          </div>
        )}
        <div className="sh-menu-grid">
          <button type="button" className="sh-btn" onClick={ngobrol}>Ngobrol{g.talked.includes(npc.id) ? '' : ' (relasi +3 hari ini)'}</button>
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
            <button type="button" className="sh-btn" onClick={() => {
              const plastik = (g.inv.botol_plastik ?? 0) + (g.inv.gelas_plastik ?? 0)
              ubah((s) => { s.counters.plastikDitunjuk = Math.max(s.counters.plastikDitunjuk ?? 0, plastik + (s.counters.pungutPlastik ?? 0)); majuWaktu(s, 10) },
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
          {npc.id === 'bu_sulastri' && g.hari === 32 && (
            <button type="button" className="sh-btn sh-utama" onClick={() => setPanel('penilaian')}>Mulai Hari Penilaian (4 pos)</button>
          )}
          {npc.id === 'bu_sulastri' && g.hari >= 33 && (
            <button type="button" className="sh-btn sh-utama" onClick={() => setPanel('ending')}>Dengar pengumuman hasil</button>
          )}
          {npc.id === 'raka' && hati(g, 'raka') >= 6 && (
            <button type="button" className="sh-btn" onClick={() => {
              ubah((s) => {
                s.counters.pungutTotal = (s.counters.pungutTotal ?? 0) + 3
                tambahItem(s, 'botol_plastik', 1); tambahItem(s, 'daun_kering', 1); tambahItem(s, 'kertas_bekas', 1)
                s.mood = clamp(s.mood + 4); s.energi -= 3; majuWaktu(s, 20)
              }, 'Plogging bareng Raka: 3 sampah terpungut.')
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
    const entri = Object.entries(g.inv).filter(([, n]) => n > 0)
    return (
      <div className="sh-panel-isi">
        <h3>Beri hadiah ke {npc.nama}</h3>
        <p className="sh-kecil">Satu hadiah per tokoh per hari. Yang disukai +8, biasa +3, tidak disukai -4.</p>
        {g.gifted.includes(npc.id) && <p>Sudah memberi hadiah ke {npc.nama} hari ini.</p>}
        <ul className="sh-daftar">
          {entri.map(([id, n]) => (
            <li key={id}><span>{namaItem(id)} x{n}</span>
              <button type="button" className="sh-btn sh-kecil-btn" disabled={g.gifted.includes(npc.id)} onClick={() => {
                const delta = npc.suka.includes(id) ? 8 : npc.tidakSuka.includes(id) ? -4 : 3
                ubah((s) => {
                  tambahItem(s, id, -1)
                  s.gifted.push(npc.id)
                  s.rel[npc.id] = clamp((s.rel[npc.id] ?? 0) + delta)
                  if (npc.id === 'raka' && id === 'gorengan') s.counters.hadiahGorenganRaka = 1
                  majuWaktu(s, 5)
                }, delta > 0 ? `${npc.nama} senang menerima ${namaItem(id)}. Relasi +${delta}.` : `${npc.nama} kurang suka ${namaItem(id)}. Relasi ${delta}.`)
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
                p.siramHari = s.hari; majuWaktu(s, 3); s.energi -= 2
              }, 'Petak disiram dengan gembor.')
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
    return (
      <div className="sh-panel-isi">
        <h3>Tong Lima Bak {NAMA_SEKOLAH}</h3>
        <div className="sh-tong-baris">
          {BAK.map((b) => (
            <div key={b.id} className="sh-tong-btn" style={{ background: b.warna }}>
              <strong>{b.huruf}</strong><span>{b.nama}</span><small>{b.isi}</small>
            </div>
          ))}
        </div>
        <p className="sh-kecil">Pilih item dari tas untuk dimasukkan ke tong yang benar. Benar +1 PH. Plastik masuk Anorganik kuning.</p>
        <ul className="sh-daftar">
          {entri.map(([id, n]) => (
            <li key={id}><span>{namaItem(id)} x{n}</span>
              <span className="sh-baris-btn">
                {BAK.map((b) => (
                  <button key={b.id} type="button" className="sh-btn sh-kecil-btn" style={{ borderColor: b.warna }}
                    aria-label={`Masukkan ${namaItem(id)} ke tong ${b.nama}`}
                    onClick={() => {
                      if (ITEM[id].bak !== b.id) {
                        beriToast(`Salah tong. ${namaItem(id)} masuk ${BAK.find((x) => x.id === ITEM[id].bak)?.nama}, bukan ${b.nama}. Item kembali ke tas.`)
                        return
                      }
                      ubah((s) => {
                        tambahItem(s, id, -1); beriPh(s, 1); majuWaktu(s, 2)
                        s.counters.pilahBenarTotal = (s.counters.pilahBenarTotal ?? 0) + 1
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
                <span><strong>{r.nama}</strong> · {r.menit} menit<br />
                  <small>{bahan.map(([id, n]) => `${namaItem(id)} ${g.inv[id] ?? 0}/${n}`).join(' · ')}</small></span>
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
    return (
      <div className="sh-panel-isi">
        <h3>Avatar, Hijab, dan Aksesori</h3>
        <AvatarPratinjau g={g} />
        <div className="sh-baris-btn">
          <button type="button" className="sh-btn" onClick={() => ubah((s) => { s.look.hijab = !s.look.hijab }, g.look.hijab ? 'Hijab dilepas.' : 'Hijab dipakai.')}>
            {g.look.hijab ? 'Lepas hijab' : 'Pakai hijab'}
          </button>
          {WARNA_HIJAB.map((w, i) => (
            <button key={w} type="button" className="sh-btn sh-kecil-btn" style={{ background: w }} aria-label={`Warna hijab ${i + 1}`}
              onClick={() => ubah((s) => { s.look.hijab = true; s.look.warnaHijab = i })}>Hijab {i + 1}</button>
          ))}
          {RAMBUT.map((r, i) => (
            <button key={r} type="button" className="sh-btn sh-kecil-btn" onClick={() => ubah((s) => { s.look.rambut = i; if (i === 5) s.look.hijab = true })}>{r}</button>
          ))}
        </div>
        {(Object.keys(slotNama) as SlotAcc[]).map((slot) => (
          <div key={slot}>
            <h4>{slotNama[slot]}: {g.acc[slot] ? namaAcc(g.acc[slot] as string) : 'kosong'}</h4>
            <div className="sh-baris-btn">
              <button type="button" className="sh-btn sh-kecil-btn" onClick={() => ubah((s) => { s.acc[slot] = null })}>Lepas</button>
              {AKSESORI.filter((a) => a.slot === slot && g.ownedAcc.includes(a.id)).map((a) => (
                <button key={a.id} type="button" className={`sh-btn sh-kecil-btn ${g.acc[slot] === a.id ? 'sh-dipilih' : ''}`}
                  onClick={() => ubah((s) => { s.acc[slot] = a.id }, `${a.nama} dipakai.`)}>{a.nama}</button>
              ))}
            </div>
          </div>
        ))}
        <p className="sh-kecil">Aksesori lain dibeli di koperasi, dibuat di rak kerajinan, atau hadiah milestone dan bazar. Tiga aksesori daur ulang memenangkan lomba kostum bazar.</p>
      </div>
    )
  }

  function panelPerjalanan() {
    const berangkat = (moda: 'jalan' | 'sepeda' | 'angkot') => {
      if (hariDalamMinggu(g.hari) === 6) { beriToast('Sekolah libur hari Minggu. Jalan-jalan dan rawat rumah saja.'); return }
      if (moda === 'angkot' && g.rp < 4000) { beriToast('Uang tidak cukup untuk angkot Rp 4.000. Naik sepeda saja.'); return }
      ubah((s) => {
        if (moda === 'jalan') { majuWaktu(s, 20); s.energi -= 4; beriPh(s, 2) }
        if (moda === 'sepeda') {
          majuWaktu(s, 10); s.energi -= 2; beriPh(s, 2)
          s.counters.naikSepeda = (s.counters.naikSepeda ?? 0) + 1
          if (s.counters.naikSepeda === 10 && !s.ownedAcc.includes('helm_sepeda')) {
            s.ownedAcc.push('helm_sepeda')
            window.setTimeout(() => beriToast('Ibu memberi Helm Sepeda setelah 10 kali berangkat naik sepeda.'), 100)
          }
        }
        if (moda === 'angkot') { majuWaktu(s, 15); s.rp -= 4000; catat(s, 'Angkot ke sekolah', -4000) }
        s.peta = 'halaman'
        tibaSekolah(s)
      }, 'Tiba di halaman sekolah.')
      setPos({ x: 15, y: 16, dir: 'up' })
      setPanel(null)
    }
    return (
      <div className="sh-panel-isi">
        <h3>Berangkat ke {NAMA_SEKOLAH}</h3>
        <p className="sh-kecil">Pukul {fmtJam(g.menit)} · Tumbler {g.flags.tumbler_terisi ? 'terisi' : 'belum terisi'} · Streak {g.streak}</p>
        <div className="sh-menu-grid">
          <button type="button" className="sh-btn" onClick={() => berangkat('jalan')}>Jalan kaki 20 menit, Energi -4, +2 PH</button>
          <button type="button" className="sh-btn sh-utama" onClick={() => berangkat('sepeda')}>Sepeda 10 menit, Energi -2, +2 PH</button>
          <button type="button" className="sh-btn" onClick={() => berangkat('angkot')}>Angkot 15 menit, Rp 4.000</button>
        </div>
      </div>
    )
  }

  function panelPelajaran() {
    if (dow >= 5) return <div className="sh-panel-isi"><h3>Tidak ada pelajaran</h3><p>Akhir pekan tidak ada KBM. Sabtu sekolah buka untuk kebun, bank sampah, dan sekretariat.</p></div>
    const blok = g.menit < 570 ? 0 : g.menit < 720 ? 1 : 2
    const mapelAsli = MAPEL[dow][blok]
    const mapel = g.ms.includes('kr_plh_mulok') && ((dow === 3 && blok === 2) || (dow === 4 && blok === 1)) ? 'PLH' : mapelAsli
    const akhirBlok = [570, 720, 855][blok]
    return (
      <Kuis
        judul={`Pelajaran ${mapel} (blok ${'ABC'[blok]})`}
        soal={soalAcak(KAT_MAPEL[mapel] ?? null, 3)}
        onSelesai={(benar, total) => {
          ubah((s) => {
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
        <h3>Pengumuman Hasil</h3>
        <MagiBesar />
        <p>Skor akhir <strong>{skor.total}</strong> (K1 {skor.k[0]}, K2 {skor.k[1]}, K3 {skor.k[2]}, K4 {skor.k[3]})</p>
        <h4>{NAMA_TIER[tier]}</h4>
        <p>{tier === 0 ? 'Tim diminta melanjutkan perbaikan. Semangat hijau tetap menyala, tidak ada kata menyerah.' : 'Rekomendasi tim penilai diberikan. Bu Sulastri tersenyum hangat, Pak Kepsek bangga, Bu Ratna menyebut nama seluruh tim.'}</p>
        {g.flags.rumah_kaca_buka && <p>Kak Laras membacakan halaman terakhir Jurnal Hijau: Adiwiyata itu bukan lomba, tapi kebiasaan. Rumah kaca kini milik adik kelas berikutnya.</p>}
        {sahabatDekat.length > 0 && <p>Epilog sahabat: {sahabatDekat.map((n) => n.nama).join(', ')} merayakan bersamamu di kebun.</p>}
        <p>Penghargaan pribadi: <strong>{terbaik[0]}</strong>. Statistik: {g.ms.length}/24 milestone, panen {g.counters.panenTotal ?? 0} kali, setor bank {g.counters.jualBankTotal ?? 0} item, {g.ph} PH.</p>
        <div className="sh-baris-btn">
          <button type="button" className="sh-btn sh-utama" onClick={() => {
            ubah((s) => { s.endingTier = tier; s.modeBebas = true; s.hari += 1; s.menit = 330; s.peta = 'rumah'; spawnLitter(s) }, 'Mode Bebas: hari terus berjalan, rapor mingguan tetap ada.')
            setPos({ x: 4, y: 6, dir: 'down' }); setPanel(null)
          }}>Lanjut Mode Bebas</button>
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
function PotretNpc({ warna, hijab }: { warna: string; hijab?: string }) {
  return (
    <div className="sh-potret" style={{ background: warna }} aria-hidden="true">
      {hijab && <span className="sh-potret-hijab" style={{ background: hijab }} />}
      <span className="sh-potret-wajah" />
    </div>
  )
}
function AvatarPratinjau({ g }: { g: SekolahHijauSave }) {
  return (
    <div className="sh-avatar" aria-label="Pratinjau avatar" role="img">
      <span className="sh-avatar-kepala" style={{ background: g.look.hijab ? WARNA_HIJAB[g.look.warnaHijab] : WARNA_RAMBUT[g.look.warna] }} />
      <span className="sh-avatar-wajah" style={{ background: KULIT[g.look.kulit] }} />
      <span className="sh-avatar-badan" />
      <span className="sh-avatar-tas" />
      <small>{g.nama || 'Kamu'}{g.look.hijab ? ' · berhijab' : ''} · {Object.values(g.acc).filter(Boolean).length} aksesori dipakai</small>
    </div>
  )
}

function BuatKarakter({ awal, batal, mulai }: { awal: SekolahHijauSave; batal: () => void; mulai: (g: SekolahHijauSave) => void }) {
  const [nama, setNama] = useState(awal.nama || '')
  const [gender, setGender] = useState<'L' | 'P'>('P')
  const [kulit, setKulit] = useState(1)
  const [rambut, setRambut] = useState(2)
  const [warna, setWarna] = useState(0)
  const [hijab, setHijab] = useState(false)
  const [warnaHijab, setWarnaHijab] = useState(0)
  const [galat, setGalat] = useState('')
  const pratinjau: SekolahHijauSave = {
    ...freshSekolahHijau(nama), gender, look: { kulit, rambut, warna, hijab, warnaHijab },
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
          <button type="button" className={`sh-btn ${gender === 'P' ? 'sh-dipilih' : ''}`} onClick={() => setGender('P')}>Siswi</button>
          <button type="button" className={`sh-btn ${gender === 'L' ? 'sh-dipilih' : ''}`} onClick={() => setGender('L')}>Siswa</button>
          <button type="button" className={`sh-btn ${hijab ? 'sh-dipilih' : ''}`} onClick={() => setHijab(!hijab)}>{hijab ? 'Berhijab' : 'Tanpa hijab'}</button>
        </div>
        <p className="sh-kecil">Warna kulit</p>
        <div className="sh-baris-btn">
          {KULIT.map((w, i) => <button key={w} type="button" className={`sh-btn sh-kecil-btn ${kulit === i ? 'sh-dipilih' : ''}`} style={{ background: w }} onClick={() => setKulit(i)}>Kulit {i + 1}</button>)}
        </div>
        <p className="sh-kecil">Model rambut</p>
        <div className="sh-baris-btn">
          {RAMBUT.map((r, i) => <button key={r} type="button" className={`sh-btn sh-kecil-btn ${rambut === i ? 'sh-dipilih' : ''}`} onClick={() => { setRambut(i); if (i === 5) setHijab(true) }}>{r}</button>)}
        </div>
        <p className="sh-kecil">{hijab ? 'Warna hijab' : 'Warna rambut'}</p>
        <div className="sh-baris-btn">
          {(hijab ? WARNA_HIJAB : WARNA_RAMBUT).map((w, i) => (
            <button key={w} type="button" className="sh-btn sh-kecil-btn" style={{ background: w }}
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
          baru.look = { kulit, rambut, warna, hijab, warnaHijab }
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
    setKnob({ x: dx * 34, y: dy * 34 })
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
        <li>Progres tersimpan di akun. Game lama tetap ada lewat tautan rollback dan arkade lama di menu.</li>
      </ul>
      <button type="button" className="sh-btn sh-utama" onClick={tutup}>Mengerti</button>
    </div>
  )
}
function PanelTentang({ tutup }: { tutup: () => void }) {
  return (
    <div className="sh-panel-isi">
      <h3>Tentang</h3>
      <p>Adiwiyata Simulator: Sekolahku Hijau versi 1.0, dibuat Tim Pengembang untuk {NAMA_SEKOLAH}.</p>
      <p>Game ini fiksi edukasi. Cerita dan tokohnya fiksi, prosedur penilaian Adiwiyata di dalam game adalah penyederhanaan. Untuk pedoman resmi, baca pedoman Adiwiyata dari kementerian lingkungan hidup yang berlaku.</p>
      <p>Skema warna tong adalah skema tong di sekolah ini. Tanpa emoji di UI, semua ikon digambar pixel dan teks.</p>
      <button type="button" className="sh-btn sh-utama" onClick={tutup}>Tutup</button>
    </div>
  )
}

function PenilaianFlow({ onSelesai }: { onSelesai: (bonus: number[]) => void }) {
  const [pos, setPos] = useState(0)
  const [bonus, setBonus] = useState<number[]>([])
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
      <Kuis key={pos} judul={namaPos[pos]} soal={soalAcak('adiwiyata', 5)} onSelesai={(benar) => {
        const b = [...bonus, Math.min(5, benar)]
        setBonus(b)
        if (pos + 1 >= 4) onSelesai(b); else setPos(pos + 1)
      }} />
    </div>
  )
}

// --- Gambar dunia pixel di canvas ---
function gambar(canvas: HTMLCanvasElement | null, s: SekolahHijauSave, pos: { x: number; y: number; dir: string }, now: number) {
  if (!canvas) return
  const parent = canvas.parentElement
  if (!parent) return
  const w = parent.clientWidth, h = parent.clientHeight
  if (!w || !h) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
  }
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.imageSmoothingEnabled = false
  const m = PETA[s.peta]
  const tile = Math.max(26, Math.min(44, Math.floor(Math.min(w, h) / 11)))
  const camX = Math.max(0, Math.min(m.w * tile - w, pos.x * tile - w / 2))
  const camY = Math.max(0, Math.min(m.h * tile - h, pos.y * tile - h / 2))
  const ox = m.w * tile < w ? (w - m.w * tile) / 2 : -camX
  const oy = m.h * tile < h ? (h - m.h * tile) / 2 : -camY
  const lantai = m.indoor ? ['#e8c88a', '#dcb87e'] : ['#5cbf4f', '#4da843']
  if (s.peta === 'halaman') { lantai[0] = '#a4c98a'; lantai[1] = '#97bb7d' }
  if (s.peta === 'kebun') { lantai[0] = '#6fbf57'; lantai[1] = '#63ad4e' }
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    ctx.fillStyle = (x + y) % 2 ? lantai[0] : lantai[1]
    ctx.fillRect(ox + x * tile, oy + y * tile, tile, tile)
    if (!m.indoor && (x * 7 + y * 13) % 11 === 0) {
      ctx.fillStyle = '#2f8f46'
      ctx.fillRect(ox + x * tile + tile * 0.3, oy + y * tile + tile * 0.6, 3, 6)
      ctx.fillRect(ox + x * tile + tile * 0.55, oy + y * tile + tile * 0.5, 3, 7)
    }
  }
  // Dinding tepi
  ctx.fillStyle = m.indoor ? '#8a5a36' : '#235c3a'
  ctx.fillRect(ox, oy, m.w * tile, tile * 0.7)
  ctx.fillRect(ox, oy + (m.h - 0.7) * tile, m.w * tile, tile * 0.7)
  ctx.fillRect(ox, oy, tile * 0.5, m.h * tile)
  ctx.fillRect(ox + (m.w - 0.5) * tile, oy, tile * 0.5, m.h * tile)
  if (!m.indoor) {
    // Pohon dekorasi
    for (const [tx, ty] of [[3, 4], [26, 5], [5, 17], [25, 17], [14, 4]] as [number, number][]) {
      if (tx >= m.w - 2 || ty >= m.h - 2) continue
      ctx.fillStyle = '#5e3b24'
      ctx.fillRect(ox + tx * tile + tile * 0.42, oy + ty * tile + tile * 0.55, tile * 0.16, tile * 0.45)
      ctx.fillStyle = '#235c3a'
      ctx.beginPath(); ctx.arc(ox + (tx + 0.5) * tile, oy + (ty + 0.35) * tile, tile * 0.55, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#2f8f46'
      ctx.beginPath(); ctx.arc(ox + (tx + 0.35) * tile, oy + (ty + 0.25) * tile, tile * 0.35, 0, Math.PI * 2); ctx.fill()
    }
  }
  // Petak kebun
  if (s.peta === 'kebun') {
    for (const p of s.plots) {
      if (p.tipe === 'hidro' && !(s.counters.hidroPasang ?? 0)) continue
      if (p.tipe === 'kaca' && !s.flags.rumah_kaca_buka) continue
      const pp = posisiPetak(p.id)
      ctx.fillStyle = p.tipe === 'tanah' ? '#5e3b24' : p.tipe === 'hidro' ? '#4aa3d6' : '#9ad9f2'
      ctx.fillRect(ox + pp.x * tile + 2, oy + pp.y * tile + 2, tile - 4, tile - 4)
      if (p.crop) {
        const tahap = p.butuh ? Math.min(1, p.tumbuh / p.butuh) : 0
        ctx.fillStyle = tahap >= 1 && Math.floor(now / 400) % 2 ? '#d8f2a0' : '#2f8f46'
        const r = 3 + tahap * tile * 0.32
        ctx.beginPath(); ctx.arc(ox + (pp.x + 0.5) * tile, oy + (pp.y + 0.55) * tile, r, 0, Math.PI * 2); ctx.fill()
      }
    }
  }
  // Objek
  for (const o of OBJEK[s.peta]) {
    const ow = (o.w ?? 1) * tile, oh = (o.h ?? 1) * tile
    ctx.fillStyle = 'rgba(20,18,31,0.25)'
    ctx.fillRect(ox + o.x * tile + 3, oy + o.y * tile + oh - 5, ow - 6, 5)
    ctx.fillStyle = o.warna
    ctx.fillRect(ox + o.x * tile + 2, oy + o.y * tile + 2, ow - 4, oh - 4)
    ctx.strokeStyle = '#14121f'; ctx.lineWidth = 2
    ctx.strokeRect(ox + o.x * tile + 2, oy + o.y * tile + 2, ow - 4, oh - 4)
    ctx.fillStyle = 'rgba(255,255,255,0.35)'
    ctx.fillRect(ox + o.x * tile + 4, oy + o.y * tile + 4, ow - 8, 5)
    if (o.huruf) {
      ctx.fillStyle = '#14121f'
      ctx.font = `bold ${Math.max(11, tile * 0.42)}px monospace`
      ctx.textAlign = 'center'
      ctx.fillText(o.huruf, ox + o.x * tile + ow / 2, oy + o.y * tile + oh * 0.72)
    }
    if (o.warp) {
      ctx.fillStyle = '#ffe9a8'
      ctx.fillRect(ox + o.x * tile + ow / 2 - 3, oy + o.y * tile + oh / 2, 6, 6)
    }
  }
  // Litter
  for (const l of s.litter) {
    if (l.peta !== s.peta) continue
    ctx.fillStyle = ITEM[l.item]?.bak === 'organik' ? '#8a5a36' : ITEM[l.item]?.bak === 'b3' ? '#c63b3b' : '#f4f1ea'
    ctx.fillRect(ox + l.x * tile + tile * 0.35, oy + l.y * tile + tile * 0.55, tile * 0.3, tile * 0.22)
    ctx.strokeStyle = '#14121f'; ctx.lineWidth = 1
    ctx.strokeRect(ox + l.x * tile + tile * 0.35, oy + l.y * tile + tile * 0.55, tile * 0.3, tile * 0.22)
  }
  // Kucing
  for (const kcg of Object.values(KUCING)) {
    if (kcg.peta !== s.peta) continue
    const cx = ox + (kcg.x + 0.5) * tile, cy = oy + (kcg.y + 0.6) * tile
    ctx.fillStyle = '#f0803c'
    ctx.beginPath(); ctx.ellipse(cx, cy, tile * 0.32, tile * 0.2, 0, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.arc(cx + tile * 0.3, cy - tile * 0.18, tile * 0.18, 0, Math.PI * 2); ctx.fill()
    ctx.fillRect(cx + tile * 0.16, cy - tile * 0.42, 4, 6)
    ctx.fillRect(cx + tile * 0.38, cy - tile * 0.42, 4, 6)
  }
  const tokoh = (x: number, y: number, warna: string, hijab: string | undefined, nama: string, kulit: string, accKepala?: string | null) => {
    const cx = ox + (x + 0.5) * tile, cy = oy + (y + 0.5) * tile
    const jalan = Math.sin(now / 140 + x) * 1.5
    ctx.fillStyle = 'rgba(20,18,31,0.35)'
    ctx.beginPath(); ctx.ellipse(cx, cy + tile * 0.42, tile * 0.3, tile * 0.1, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = warna
    ctx.fillRect(cx - tile * 0.34, cy - tile * 0.02 + jalan * 0.3, tile * 0.68, tile * 0.58)
    ctx.fillStyle = '#2d2b45'
    ctx.fillRect(cx - tile * 0.24, cy + tile * 0.4, tile * 0.18, tile * 0.18)
    ctx.fillRect(cx + tile * 0.06, cy + tile * 0.4, tile * 0.18, tile * 0.18)
    if (hijab) {
      ctx.fillStyle = hijab
      ctx.beginPath(); ctx.arc(cx, cy - tile * 0.28, tile * 0.34, 0, Math.PI * 2); ctx.fill()
      ctx.fillRect(cx - tile * 0.34, cy - tile * 0.28, tile * 0.68, tile * 0.3)
    }
    ctx.fillStyle = kulit
    ctx.beginPath(); ctx.arc(cx, cy - tile * 0.3, tile * 0.31, 0, Math.PI * 2); ctx.fill()
    if (!hijab) {
      ctx.fillStyle = '#14121f'
      ctx.beginPath(); ctx.arc(cx, cy - tile * 0.38, tile * 0.24, Math.PI, Math.PI * 2); ctx.fill()
    }
    if (accKepala) {
      ctx.fillStyle = '#f6c945'
      ctx.fillRect(cx - tile * 0.3, cy - tile * 0.62, tile * 0.6, tile * 0.14)
    }
    ctx.fillStyle = '#14121f'
    ctx.fillRect(cx - tile * 0.11, cy - tile * 0.3, 3, 4)
    ctx.fillRect(cx + tile * 0.08, cy - tile * 0.3, 3, 4)
    ctx.font = `bold ${Math.max(10, tile * 0.32)}px sans-serif`
    ctx.textAlign = 'center'
    ctx.fillStyle = 'rgba(20,18,31,0.75)'
    const tw = ctx.measureText(nama).width + 8
    ctx.fillRect(cx - tw / 2, cy - tile * 0.98, tw, tile * 0.4)
    ctx.fillStyle = '#f4f1ea'
    ctx.fillText(nama, cx, cy - tile * 0.98 + tile * 0.3)
  }
  for (const n of NPC) {
    if (n.peta !== s.peta) continue
    if ((n.id === 'bu_sulastri' || n.id === 'kak_laras') && s.hari < 32 && !s.modeBebas) continue
    if (n.id === 'pak_joko' && s.hari < 16) continue
    tokoh(n.x, n.y, n.warna, n.hijab, n.nama, '#e0a878')
  }
  // Pemain + Magi krem daun mint mata ungu pipi pink
  tokoh(pos.x - 0.5, pos.y - 0.5, s.peta === 'rumah' ? '#4aa3d6' : '#f4f1ea',
    s.look.hijab ? WARNA_HIJAB[s.look.warnaHijab] : undefined,
    s.nama || 'Kamu', KULIT[s.look.kulit], s.acc.kepala)
  const mx = ox + (pos.x + 0.85) * tile, my = oy + (pos.y - 0.85) * tile + Math.sin(now / 300) * 3
  ctx.fillStyle = '#fff6e0'
  ctx.beginPath(); ctx.arc(mx, my, tile * 0.3, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = '#14121f'; ctx.lineWidth = 1.5; ctx.stroke()
  ctx.fillStyle = '#7fe3b0'
  ctx.beginPath(); ctx.ellipse(mx, my - tile * 0.36, tile * 0.16, tile * 0.09, -0.5, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#4b2a6b'
  ctx.beginPath(); ctx.arc(mx - tile * 0.11, my - 2, 3.5, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(mx + tile * 0.11, my - 2, 3.5, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#f2a7c3'
  ctx.beginPath(); ctx.arc(mx - tile * 0.2, my + tile * 0.1, 4, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(mx + tile * 0.2, my + tile * 0.1, 4, 0, Math.PI * 2); ctx.fill()
  // Tint waktu dan cuaca
  const menit = s.menit
  let tint = ''
  if (!m.indoor || true) {
    if (menit < 390) tint = 'rgba(255,170,120,0.18)'
    else if (menit >= 990 && menit < 1080) tint = 'rgba(255,190,100,0.15)'
    else if (menit >= 1080 && menit < 1140) tint = 'rgba(60,50,110,0.25)'
    else if (menit >= 1140) tint = 'rgba(20,25,70,0.38)'
  }
  if (s.cuaca === 'berawan') tint = 'rgba(120,130,150,0.12)'
  if (s.cuaca === 'hujan') tint = 'rgba(40,60,90,0.2)'
  if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, 0, w, h) }
  if (s.cuaca === 'hujan' && !m.indoor) {
    ctx.strokeStyle = 'rgba(154,217,242,0.7)'; ctx.lineWidth = 1.5
    ctx.beginPath()
    for (let i = 0; i < 70; i++) {
      const rx = (i * 97 + now / 6) % w, ry = (i * 61 + now / 3) % h
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 12)
    }
    ctx.stroke()
  }
}
