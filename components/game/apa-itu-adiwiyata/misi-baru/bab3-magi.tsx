'use client'

// Bab 3 cerita baru: Rumah Magi (Fase 3).
// Pos Maggot sore keemasan: ajak Mbak Rani atau sendiri, simulasi merawat
// Magi 3 hari (pilih sisa organik, porsi, kelembapan; plastik/sabun/kimia
// membuat Magi sakit tanpa hukuman keras dan bisa diperbaiki; kasgot
// terkumpul), keputusan kunci 3 jalan (jadwal setor + catatan panen /
// pinjam maggot pameran / biarkan menumpuk), adegan Pak Plastik diam-diam
// menaruh kulit buah 3 jalan, penampilan Magi berubah, penutup+hasil yang
// menyinggung Bab 4 kasgot untuk kebun.
// Progres pilihan hanya hidup di sesi bab ini. Penyelesaian dikirim sekali
// lewat dispatch SELESAI_BAB_BARU bab 3 saat tombol selesai ditekan.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { kurangiAnimasiEfektif, useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { svgAvatar } from '@/lib/apa-itu-adiwiyata/avatar-svg'
import { normalisasiPenampilan } from '@/lib/apa-itu-adiwiyata/content/penampilan'
import { LatarSampul } from './sampul-bersama'
import { GambarSampah } from './gambar-sampah'
import {
  HADIAH_DAUN_SENDIRI_BAB_BARU,
  pratinjauHasilBab,
  teksHadiahBab,
  terapkanBabUmum,
} from '@/lib/apa-itu-adiwiyata/misi-baru/cerita-baru'
import { klik, plop, benar, salah, tumbuh as bunyiTumbuh, panen } from '../suara'
import { useSuaraDialog } from '../suara-dialog'
import { MagiSvg, NpcSvg, npcAdegan, type NpcAdegan } from './tokoh-bersama'
import { PixelAvatar, namaSpritePemain } from '../pixel-avatar'
import './misi-baru.css'
import './bab23.css'

// ---- umpan balik berlapis (perbaikan rasa main) ----
// Squash and stretch, partikel, dan getar memakai Web Animations +
// navigator.vibrate langsung, tanpa kelas CSS baru. Semua animasi
// dimatikan bila pemain memilih kurangi animasi.

function getarAman(pola: number | number[] = 25): void {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(pola)
  } catch {
    // Perangkat tidak mendukung getar: diam saja.
  }
}

function squashTombol(el: HTMLElement | null): void {
  try {
    el?.animate?.(
      [
        { transform: 'scale(1, 1)' },
        { transform: 'scale(1.1, 0.88)', offset: 0.35 },
        { transform: 'scale(0.97, 1.05)', offset: 0.7 },
        { transform: 'scale(1, 1)' },
      ],
      { duration: 300, easing: 'ease-out' },
    )
  } catch {
    // Abaikan: animasi hanya pemanis.
  }
}

function guncangAkar(): void {
  try {
    const akar = document.querySelector('.mb-root') as HTMLElement | null
    akar?.animate?.(
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-5px)' },
        { transform: 'translateX(5px)' },
        { transform: 'translateX(-3px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: 260, easing: 'ease-out' },
    )
  } catch {
    // Abaikan.
  }
}

interface LedakanPartikel {
  id: number
  x: number
  y: number
  warna: string
  label?: string
}

function LapisanPartikel({ ledakan }: { ledakan: LedakanPartikel[] }) {
  return (
    <div
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 60 }}
    >
      {ledakan.map((l) => (
        <span key={l.id} style={{ position: 'absolute', left: `${l.x}%`, top: `${l.y}%` }}>
          {Array.from({ length: 12 }, (_, i) => {
            const sudut = (i / 12) * Math.PI * 2
            const jauh = 42 + (i % 4) * 16
            return (
              <span
                key={i}
                ref={(el) => {
                  try {
                    el?.animate?.(
                      [
                        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
                        {
                          transform: `translate(${Math.cos(sudut) * jauh}px, ${Math.sin(sudut) * jauh - 26}px) scale(0.3)`,
                          opacity: 0,
                        },
                      ],
                      { duration: 720, easing: 'cubic-bezier(.17,.67,.35,1)', fill: 'forwards' },
                    )
                  } catch {
                    // Abaikan.
                  }
                }}
                style={{
                  position: 'absolute',
                  width: i % 3 === 0 ? 9 : 6,
                  height: i % 3 === 0 ? 9 : 6,
                  borderRadius: i % 2 === 0 ? '50%' : 2,
                  background: i % 3 === 0 ? '#ffd75e' : l.warna,
                }}
              />
            )
          })}
          {l.label && (
            <span
              ref={(el) => {
                try {
                  el?.animate?.(
                    [
                      { transform: 'translate(-50%, 0) scale(0.8)', opacity: 0 },
                      { transform: 'translate(-50%, -34px) scale(1.08)', opacity: 1, offset: 0.3 },
                      { transform: 'translate(-50%, -58px) scale(1)', opacity: 0 },
                    ],
                    { duration: 950, easing: 'ease-out', fill: 'forwards' },
                  )
                } catch {
                  // Abaikan.
                }
              }}
              style={{
                position: 'absolute',
                transform: 'translate(-50%, 0)',
                whiteSpace: 'nowrap',
                fontWeight: 800,
                fontSize: 17,
                color: '#16324f',
                textShadow: '0 1px 0 #fdf6e3, 0 0 8px rgba(253,246,227,0.9)',
              }}
            >
              {l.label}
            </span>
          )}
        </span>
      ))}
    </div>
  )
}

function useUmpanBalik(kurangiAnimasi: boolean) {
  const [ledakan, setLedakan] = useState<LedakanPartikel[]>([])
  const idBerikut = useRef(0)
  const rayakan = useCallback(
    (warna = '#7fb069', label?: string, x = 50, y = 42) => {
      if (kurangiAnimasi) return
      const id = ++idBerikut.current
      setLedakan((s) => [...s.slice(-5), { id, x, y, warna, label }])
      window.setTimeout(() => setLedakan((s) => s.filter((l) => l.id !== id)), 1000)
    },
    [kurangiAnimasi],
  )
  const ketukAksi = useCallback(
    (e: React.PointerEvent) => {
      if (kurangiAnimasi) return
      const target = (e.target as HTMLElement | null)?.closest?.('button') as HTMLElement | null
      if (target && !target.hasAttribute('disabled')) squashTombol(target)
    },
    [kurangiAnimasi],
  )
  return { ledakan, rayakan, ketukAksi }
}

/** Deretan pin kenangan di bawah avatar: pin yang sudah didapat terlihat. */
function DeretPin({ jumlah }: { jumlah: number }) {
  if (jumlah <= 0) return null
  return (
    <span
      aria-label={`${jumlah} pin kenangan di tasmu`}
      style={{ display: 'flex', gap: 3, marginTop: 3, justifyContent: 'center' }}
    >
      {Array.from({ length: Math.min(6, jumlah) }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          style={{
            width: 15,
            height: 15,
            borderRadius: '50%',
            background: 'radial-gradient(circle at 35% 32%, #ffe89a, #f2b705 70%)',
            border: '1.6px solid #a97b00',
            color: '#6b4e00',
            fontSize: 11,
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 1px 3px rgba(22,50,79,0.35)',
          }}
        >
          {i + 1}
        </span>
      ))}
    </span>
  )
}


type Fase =
  | 'sampul'
  | 'pembuka'
  | 'pilihAjak'
  | 'reaksiAjak'
  | 'mini'
  | 'raniNilai'
  | 'pilihKeputusan'
  | 'langkahBeresin'
  | 'reaksiKeputusan'
  | 'plastikAwal'
  | 'pilihPlastik'
  | 'reaksiPlastik'
  | 'penutup'
  | 'hasil'

interface Baris {
  siapa: string
  teks: string
  grup?: boolean
}

type Ajak = 'sekutu' | 'sendiri'
type Keputusan = 'beresin' | 'pintas' | 'nanti'
type Plastik = 'dengar' | 'ceramah' | 'tawa'
type Porsi = 'sedikit' | 'sedang' | 'banyak'
type Lembap = 'kering' | 'lembap' | 'basah'
type KondisiMagi = 'sehat' | 'kenyang' | 'lemas' | 'sakit'

// ------------------------------------------------------------- naskah ----
// Balon maksimal 2 baris: tiap baris di bawah ini pendek dengan sengaja.

// Satu rangkaian pembuka saja (keluhan dialog dobel 18 Des 2026):
// dulu pembuka lalu dialog Mbak Rani datang lagi sebelum pilihan ajak.
function naskahPembuka(nama: string, singgungan: string): Baris[] {
  return [
    { siapa: 'Grup kelas · Mbak Rani', teks: 'Pos Maggot butuh pakan sore ini. Ada yang bisa bantu?', grup: true },
    { siapa: 'Magi', teks: singgungan },
    { siapa: 'Magi', teks: 'Ini rumahku. Di bak besar itu keluargaku makan.' },
    { siapa: 'Mbak Rani', teks: 'Maggot butuh pakan organik, porsi pas, media lembap.' },
    { siapa: 'Mbak Rani', teks: 'Hati-hati: plastik, sabun, dan kimia bikin mereka sakit.' },
  ]
}

function naskahReaksiAjak(ajak: Ajak, nama: string): Baris[] {
  if (ajak === 'sekutu') {
    return [
      { siapa: nama, teks: 'Mbak Rani temani tiga hari ini ya.' },
      { siapa: 'Mbak Rani', teks: 'Siap. Pakan tercemar saya tahan sebelum sampai ke Magi, sekali ini.' },
    ]
  }
  return [
    { siapa: nama, teks: 'Mbak istirahat saja. Tiga hari biar saya yang rawat.' },
    { siapa: 'Magi', teks: 'Sendiri itu cepat. Tapi capeknya juga sendiri.' },
  ]
}

function naskahRaniNilai(ajak: Ajak, nama: string, kasgot: number): Baris[] {
  const baris: Baris[] = [
    { siapa: 'Mbak Rani', teks: `Tiga hari beres. Kasgot terkumpul ${kasgot} genggam.` },
    { siapa: nama, teks: 'Magi kelihatan lebih besar dan cerah sekarang.' },
    { siapa: 'Mbak Rani', teks: 'Penilaian sekitar dua minggu lagi. Pos ini pasti dilihat penilai.' },
  ]
  if (ajak === 'sekutu') {
    baris.push({ siapa: 'Mbak Rani', teks: 'Kalau cuma tiga hari ini rapi, minggu depan menumpuk lagi.' })
  }
  baris.push({ siapa: 'Magi', teks: 'Pilihannya di kamu. Aku ikut saja.' })
  return baris
}

function naskahReaksiKeputusan(keputusan: Keputusan, ajak: Ajak, nama: string): Baris[] {
  if (keputusan === 'beresin') {
    const baris: Baris[] = [
      { siapa: nama, teks: 'Kita buat jadwal setor sisa organik dan catatan panen.' },
      { siapa: 'Mbak Rani', teks: 'Kantin setor tiap sore, panen kasgot tercatat rapi.' },
    ]
    if (ajak === 'sekutu') baris.push({ siapa: 'Mbak Rani', teks: 'Saya pegang catatannya. Kamu ingatkan kantin ya.' })
    baris.push({ siapa: 'Magi', teks: 'Pin ketiga di tasmu. Rumahku aman sungguhan.' })
    return baris
  }
  if (keputusan === 'pintas') {
    const baris: Baris[] = [
      { siapa: nama, teks: 'Pinjam maggot dari tempat lain untuk pameran penilaian.' },
      { siapa: 'Mbak Rani', teks: 'Bak pamerannya kinclong. Maggot kita tetap lapar, sih.' },
    ]
    if (ajak === 'sekutu') baris.push({ siapa: 'Mbak Rani', teks: 'Penilai pulang, maggot pinjaman dikembalikan. Gitu?' })
    baris.push({ siapa: 'Magi', teks: 'Yang dipamerkan bukan keluargaku. Aku sedih.' })
    return baris
  }
  return [
    { siapa: nama, teks: 'Nanti saja. Sisa organik biar menumpuk dulu di pojok.' },
    { siapa: 'Mbak Rani', teks: 'Ya sudah. Tumpukannya bau, kita lihat saja.' },
    { siapa: 'Magi', teks: 'Kata-kata itu... aku pernah dengar dari seseorang.' },
  ]
}

function naskahPlastikAwal(nama: string): Baris[] {
  return [
    { siapa: nama, teks: 'Eh, itu Pak Plastik di dekat bak organik?' },
    { siapa: 'Magi', teks: 'Ssst. Lihat tangannya. Dia menaruh kulit buah.' },
    { siapa: 'Pak Plastik', teks: 'Apa lihat-lihat? Ini cuma... sampah yang jatuh.' },
    { siapa: nama, teks: 'Kulit buahnya Bapak taruh di bak organik, Pak.' },
    { siapa: 'Pak Plastik', teks: 'Kebetulan saja. Bukan karena aku peduli.' },
  ]
}

function naskahReaksiPlastik(plastik: Plastik, nama: string): Baris[] {
  if (plastik === 'dengar') {
    return [
      { siapa: nama, teks: 'Tidak apa-apa, Pak. Magi senang dapat kulit buah.' },
      { siapa: 'Pak Plastik', teks: 'Dulu aku yang mulai pos ini. Lalu ditertawakan.' },
      { siapa: 'Pak Plastik', teks: 'Kadang aku masih mampir. Diam-diam saja.' },
      { siapa: nama, teks: 'Kulit buah tadi tidak diam-diam bagi Magi, Pak.' },
      { siapa: 'Pak Plastik', teks: '...Jangan bilang siapa-siapa ya.' },
    ]
  }
  if (plastik === 'ceramah') {
    return [
      { siapa: nama, teks: 'Nah, begitu dong Pak. Memilah itu memang kewajiban.' },
      { siapa: 'Pak Plastik', teks: 'Iya, iya. Ceramahmu bikin kulit buah ini terasa berat.' },
      { siapa: 'Pak Plastik', teks: 'Lain kali mungkin tidak kubawa lagi.' },
    ]
  }
  return [
    { siapa: nama, teks: 'Haha, ketahuan peduli juga akhirnya, Pak.' },
    { siapa: 'Pak Plastik', teks: 'Sudah kubilang kebetulan. Pergi dulu aku.' },
    { siapa: 'Magi', teks: 'Dia malu. Kata-kata itu bukan punyamu. Hati-hati.' },
  ]
}

function naskahPenutup(nama: string, kasgot: number, keputusan: Keputusan): Baris[] {
  const barisKeputusan =
    keputusan === 'beresin'
      ? 'Jadwal setor dan catatan panen jalan terus sesudah kita pergi.'
      : keputusan === 'pintas'
        ? 'Maggot pinjamannya pulang sesudah pameran. Yang merawat rumah ini tetap kita.'
        : 'Sisa organik masih menumpuk di pojok. Rumahku belum benar-benar beres.'
  return [
    { siapa: 'Magi', teks: `Kasgot kita ${kasgot} genggam. Kebun sekolah butuh itu.` },
    { siapa: 'Magi', teks: barisKeputusan },
    { siapa: nama, teks: 'Besok kasgotnya kita bawa ke kebun ya.' },
    { siapa: 'Grup kelas · Pak Kebun', teks: 'Petak kebun menunggu kasgot. Jangan lupa disiram.', grup: true },
    { siapa: 'Magi', teks: 'Tuh, Bab berikutnya sudah memanggil dari kebun.' },
  ]
}

// ------------------------------------------------------- mini-game ----
// Simulasi 3 hari: tiap hari pilih menu sisa organik, porsi, dan
// kelembapan media. Menu tercemar (plastik, sabun, kimia) membuat Magi
// sakit; sakit bisa diperbaiki hari berikutnya tanpa hukuman keras.
// Porsi sedang + media lembap paling pas. Kasgot terkumpul tiap hari.

interface MenuHari {
  id: string
  nama: string
  kecil: string
  tercemar?: 'plastik' | 'sabun' | 'kimia'
}

interface RencanaHari {
  hari: number
  judul: string
  menu: MenuHari[]
}

const RENCANA: RencanaHari[] = [
  {
    hari: 1,
    judul: 'Hari 1 · Sisa kantin datang',
    menu: [
      { id: 'sayur', nama: 'Sisa sayur dan nasi', kecil: 'Dari kantin, masih segar' },
      { id: 'kulit-buah', nama: 'Kulit buah', kecil: 'Manis, Magi suka' },
      {
        id: 'campur-plastik',
        nama: 'Sisa makanan campur plastik',
        kecil: 'Ada bungkus plastik di dalamnya',
        tercemar: 'plastik',
      },
    ],
  },
  {
    hari: 2,
    judul: 'Hari 2 · Ember dari dapur',
    menu: [
      { id: 'ampas', nama: 'Ampas tahu dan sayur', kecil: 'Lembut, mudah dimakan' },
      {
        id: 'bersabun',
        nama: 'Sisa makanan bersabun',
        kecil: 'Baru dicuci, masih berbusa',
        tercemar: 'sabun',
      },
      { id: 'buah-busuk', nama: 'Buah terlalu matang', kecil: 'Sudah lembek dan manis' },
    ],
  },
  {
    hari: 3,
    judul: 'Hari 3 · Panen mendekat',
    menu: [
      {
        id: 'semprot',
        nama: 'Sayur kena semprot kimia',
        kecil: 'Bau obatnya menyengat',
        tercemar: 'kimia',
      },
      { id: 'nasi-sayur', nama: 'Nasi dan sisa sayur', kecil: 'Porsi kantin hari ini' },
      { id: 'kulit-pisang', nama: 'Kulit pisang', kecil: 'Dari meja kantin kemarin' },
    ],
  },
]

const PILIHAN_PORSI: { id: Porsi; nama: string; kecil: string }[] = [
  { id: 'sedikit', nama: 'Sedikit', kecil: 'Seperempat ember' },
  { id: 'sedang', nama: 'Sedang', kecil: 'Setengah ember' },
  { id: 'banyak', nama: 'Banyak', kecil: 'Satu ember penuh' },
]

const PILIHAN_LEMBAP: { id: Lembap; nama: string; kecil: string }[] = [
  { id: 'kering', nama: 'Kering', kecil: 'Tidak disemprot air' },
  { id: 'lembap', nama: 'Lembap', kecil: 'Semprot air secukupnya' },
  { id: 'basah', nama: 'Basah', kecil: 'Siram sampai menggenang' },
]

interface HasilHari {
  kondisi: KondisiMagi
  kasgot: number
  poin: number
  teks: string
  siapa: string
}

function nilaiHari(menu: MenuHari, porsi: Porsi, lembap: Lembap, ajak: Ajak): HasilHari {
  if (menu.tercemar) {
    const sebab =
      menu.tercemar === 'plastik'
        ? 'Ada plastik di pakannya. Magi tidak bisa mencerna plastik.'
        : menu.tercemar === 'sabun'
          ? 'Pakannya bersabun. Perut Magi perih kena sabun.'
          : 'Pakannya kena kimia. Magi pusing dan lemas.'
    return {
      kondisi: 'sakit',
      kasgot: 0,
      poin: 0,
      siapa: 'Magi',
      teks: `${sebab} Aku sakit, tapi bisa diperbaiki besok.`,
    }
  }
  let poin = 1 // menu organik aman
  if (porsi === 'sedang') poin += 1
  if (lembap === 'lembap') poin += 1
  if (porsi === 'banyak' && lembap === 'basah') {
    return {
      kondisi: 'kenyang',
      kasgot: 2,
      poin,
      siapa: ajak === 'sekutu' ? 'Mbak Rani' : 'Magi',
      teks: 'Kebanyakan dan terlalu basah. Baunya naik, Magi kekenyangan.',
    }
  }
  if (porsi === 'sedikit' || lembap === 'kering') {
    return {
      kondisi: 'lemas',
      kasgot: 1,
      poin,
      siapa: 'Magi',
      teks:
        porsi === 'sedikit'
          ? 'Pakannya kurang. Aku masih lapar, tapi tetap makan.'
          : 'Medianya kering. Aku haus, makannya jadi lambat.',
    }
  }
  return {
    kondisi: 'sehat',
    kasgot: 3,
    poin,
    siapa: 'Magi',
    teks: 'Porsi pas, media lembap. Aku makan lahap, kasgot bertambah.',
  }
}

/** Skor mini Bab 3: menyelesaikan 3 hari dasar 10, ketepatan tiap hari
 *  dan kasgot menambah sampai 20. Dijepit 10-20. */
function skorMiniBab3(selesai: boolean, poinHari: number, kasgot: number): number {
  if (!selesai) return 0
  const skor = 10 + poinHari + (kasgot >= 7 ? 1 : 0)
  return Math.max(10, Math.min(20, skor))
}

// --------------------------------------------------------- visual ----

// Gambar pilihan pakan Magi dari gambar sampah bersama: benda
// terlihat, bukan kotak teks saja.
function gambarPakan(id: string): string {
  const peta: Record<string, string> = {
    sayur: 'sayur',
    'kulit-buah': 'buah',
    'campur-plastik': 'kresek',
    ampas: 'ampas',
    bersabun: 'tisu',
    'buah-busuk': 'buah',
    semprot: 'semprot',
    'nasi-sayur': 'sisa makanan',
    'kulit-pisang': 'kulit pisang',
  }
  return peta[id] ?? id
}

function PohonSore({ gaya }: { gaya: React.CSSProperties }) {
  return (
    <svg className="mb-pohon-sore" style={gaya} viewBox="0 0 74 118" aria-hidden="true">
      <rect x="33" y="66" width="9" height="48" rx="4" fill="#6e452b" />
      <circle cx="37" cy="42" r="30" fill="#52796f" />
      <circle cx="18" cy="58" r="20" fill="#84a98c" />
      <circle cx="56" cy="58" r="20" fill="#84a98c" />
      <circle cx="37" cy="30" r="18" fill="#f6bd60" opacity="0.55" />
    </svg>
  )
}

// ------------------------------------------------------- komponen ----

/** Pembicara menonjol di lingkaran adegan (rasa main): yang bicara maju
 *  dan terang penuh, tokoh lain meredup. Model tokoh tidak diubah. */
function kelasTokohBicara(
  namaTokoh: string,
  siapaBicara: string | undefined,
  pembicaraDiPanggung: boolean,
): string {
  if (!siapaBicara) return 'mb-tokoh'
  if (siapaBicara === namaTokoh) return 'mb-tokoh mb-tokoh-bicara'
  return pembicaraDiPanggung ? 'mb-tokoh mb-tokoh-redup' : 'mb-tokoh'
}

export function Bab3Magi({ onExit, onSelesai }: { onExit: () => void; onSelesai: (hasil: 'selesai' | 'ditolak') => void }) {
  const { save, dispatch } = useCampaign()
  const [ceritaAwalBab] = useState(() => save.ceritaBaru)
  const nama = save.nickname?.trim() ? save.nickname.trim() : 'Kamu'
  const cerita = save.ceritaBaru
  const keputusanBab2 = cerita?.pilihan?.['bab2-keputusan']
  const singgungan =
    keputusanBab2 === 'beresin'
      ? 'Kantin sekarang setor sisa organik tiap sore. Enak.'
      : keputusanBab2 === 'pintas'
        ? 'Label kantin kinclong, tapi sisa organik tetap campur.'
        : keputusanBab2 === 'nanti'
          ? 'Sisa organik kantin menumpuk. Sebagian sampai ke sini.'
          : 'Sesudah kantin, sekarang rumahku yang memanggil.'

  const [fase, setFase] = useState<Fase>('sampul')
  const [idx, setIdx] = useState(0)
  const [jeda, setJeda] = useState(false)
  const [konfirmasiKeluar, setKonfirmasiKeluar] = useState(false)
  const [lihatRiwayat, setLihatRiwayat] = useState(false)
  // S7: pilihan kurangi animasi ikut akun, sama di semua bab.
  const kurangiAnimasi = kurangiAnimasiEfektif(save)
  const setKurangiAnimasi = (ubah: (v: boolean) => boolean) =>
    dispatch({ type: 'SET_KURANGI_ANIMASI', value: ubah(kurangiAnimasi) })
  const { ledakan, rayakan, ketukAksi } = useUmpanBalik(kurangiAnimasi)
  // Pemain ulang (termasuk ulang dari galeri): bab yang hadiahnya sudah
  // pernah diterima berarti dialognya sudah pernah dibaca, jadi tombol
  // lewati selalu tampil jelas sejak adegan pertama.
  const pernahSelesaiBab =
    (ceritaAwalBab?.babSelesai ?? []).includes(3) || (ceritaAwalBab?.hadiahBab ?? []).includes(3)
  const [riwayat, setRiwayat] = useState<Baris[]>([])
  // Petunjuk lanjut hanya tampil tiga baris pertama dialog sesi ini
  // (pemain ulang tidak perlu diajari lagi), sesudahnya panah saja.
  const [lanjutDialogKe, setLanjutDialogKe] = useState(pernahSelesaiBab ? 3 : 0)
  const sudahDibaca = useRef<Set<string>>(new Set())

  const [ajak, setAjak] = useState<Ajak>('sendiri')
  const [keputusan, setKeputusan] = useState<Keputusan>('nanti')
  const [plastik, setPlastik] = useState<Plastik>('dengar')
  const [jadwalSetor, setJadwalSetor] = useState<string | null>(null)
  const [catatanPanen, setCatatanPanen] = useState(0)

  // mini-game simulasi 3 hari
  const [hariIdx, setHariIdx] = useState(0)
  const [menuTerpilih, setMenuTerpilih] = useState<MenuHari | null>(null)
  const [porsi, setPorsi] = useState<Porsi | null>(null)
  const [lembap, setLembap] = useState<Lembap | null>(null)
  const [kondisi, setKondisi] = useState<KondisiMagi>('sehat')
  const [perluRawat, setPerluRawat] = useState(false)
  const [streakSehat, setStreakSehat] = useState(0)
  const [kejadian, setKejadian] = useState<'hujan' | 'semut' | null>(null)
  const raniSudahMenahan = useRef(false)
  const [momenDiabadikan, setMomenDiabadikan] = useState(false)
  const [kasgot, setKasgot] = useState(0)
  const [poinHari, setPoinHari] = useState(0)
  const [hariSelesai, setHariSelesai] = useState(0)
  const [toast, setToast] = useState<Baris>({
    siapa: 'Magi',
    teks: 'Pilih pakanku, porsinya, dan kelembapan mediaku.',
  })
  const [miniSelesai, setMiniSelesai] = useState(false)
  const [skorTerbaik, setSkorTerbaik] = useState(0)
  const [skorPercobaan, setSkorPercobaan] = useState(0)
  const [kasgotTerbaik, setKasgotTerbaik] = useState(0)
  const terkirim = useRef(false)

  const avatarHtml = useMemo(
    () => svgAvatar(normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin), save.jenisKelamin),
    [save.penampilan, save.kostumDipakai, save.jenisKelamin],
  )

  const kasgotHasil = miniSelesai ? kasgot : kasgotTerbaik

  const naskah: Baris[] | null = useMemo(() => {
    switch (fase) {
      case 'pembuka': return naskahPembuka(nama, singgungan)
      case 'reaksiAjak': return naskahReaksiAjak(ajak, nama)
      case 'raniNilai': return naskahRaniNilai(ajak, nama, kasgotHasil)
      case 'reaksiKeputusan': return naskahReaksiKeputusan(keputusan, ajak, nama)
      case 'plastikAwal': return naskahPlastikAwal(nama)
      case 'reaksiPlastik': return naskahReaksiPlastik(plastik, nama)
      case 'penutup': return naskahPenutup(nama, kasgotHasil, keputusan)
      default: return null
    }
  }, [fase, nama, singgungan, ajak, keputusan, plastik, kasgotHasil])

  const barisKini = naskah ? naskah[Math.min(idx, naskah.length - 1)] : null
  useSuaraDialog(
    !jeda && !lihatRiwayat && barisKini ? `${fase}:${idx}` : null,
    barisKini?.siapa ?? '',
    barisKini?.teks ?? null,
    !save.muted && save.suaraDialog !== false,
    save.volumeEfek,
    naskah && idx + 1 < naskah.length
      ? { idNpc: naskah[idx + 1].siapa, teks: naskah[idx + 1].teks }
      : null,
  )

  useEffect(() => {
    if (!naskah || !barisKini) return
    const kunci = `${fase}:${idx}`
    if (sudahDibaca.current.has(kunci)) return
    sudahDibaca.current.add(kunci)
    setRiwayat((r) => [...r, barisKini])
  }, [fase, idx, naskah, barisKini])

  const keFase = useCallback((berikut: Fase) => {
    setIdx(0)
    setFase(berikut)
  }, [])

  const lanjutDialog = useCallback(() => {
    if (!naskah) return
    klik()
    setLanjutDialogKe((n) => n + 1)
    if (idx < naskah.length - 1) {
      setIdx(idx + 1)
      return
    }
    switch (fase) {
      case 'pembuka': keFase('pilihAjak'); break
      case 'reaksiAjak': keFase('mini'); break
      case 'raniNilai': keFase('pilihKeputusan'); break
      case 'reaksiKeputusan': keFase('plastikAwal'); break
      case 'plastikAwal': keFase('pilihPlastik'); break
      case 'reaksiPlastik': keFase('penutup'); break
      case 'penutup': keFase('hasil'); break
      default: break
    }
  }, [naskah, idx, fase, keFase])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (jeda || lihatRiwayat || !naskah) return
      if (e.key !== 'Enter' && e.key !== ' ') return
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'BUTTON' || target.tagName === 'INPUT')) return
      e.preventDefault()
      lanjutDialog()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [jeda, lihatRiwayat, naskah, lanjutDialog])

  const sisaSudahDibaca = naskah
    ? idx < naskah.length - 1 &&
      (pernahSelesaiBab ||
        naskah.slice(idx + 1).every((_, i) => sudahDibaca.current.has(`${fase}:${idx + 1 + i}`)))
    : false
  const lewatiDibaca = () => {
    if (!naskah) return
    klik()
    setIdx(naskah.length - 1)
  }

  // ------------------------------------------------------ mini-game ----
  const rencanaKini = RENCANA[Math.min(hariIdx, RENCANA.length - 1)]
  const tumbuh = Math.min(3, hariSelesai)
  const sehatPersen = kondisi === 'sakit' ? 35 : kondisi === 'lemas' ? 60 : kondisi === 'kenyang' ? 80 : 100
  const kenyangPersen = kondisi === 'kenyang' ? 100 : kondisi === 'sehat' ? 75 : kondisi === 'lemas' ? 35 : 20

  const peringatanRani = (menu: MenuHari) => {
    if (ajak !== 'sekutu' || !menu.tercemar) return
    setToast({
      siapa: 'Mbak Rani',
      teks:
        menu.tercemar === 'plastik'
          ? 'Hati-hati, itu ada plastiknya. Magi bisa sakit.'
          : menu.tercemar === 'sabun'
            ? 'Hati-hati, itu bersabun. Magi bisa sakit.'
            : 'Hati-hati, itu kena kimia. Magi bisa sakit.',
    })
  }

  const beriMakan = () => {
    if (!menuTerpilih || !porsi || !lembap || jeda || miniSelesai || perluRawat || kejadian) return
    let hasil = nilaiHari(menuTerpilih, porsi, lembap, ajak)
    // Kemampuan sekutu terasa nyata: Mbak Rani menahan pakan tercemar
    // sekali, Magi hanya lemas, tidak sampai sakit.
    if (hasil.kondisi === 'sakit' && ajak === 'sekutu' && !raniSudahMenahan.current) {
      raniSudahMenahan.current = true
      hasil = {
        kondisi: 'lemas',
        kasgot: 1,
        poin: 1,
        siapa: 'Mbak Rani',
        teks: 'Berhenti, itu tercemar. Sudah saya tahan, Magi hanya lemas hari ini. Besok hati-hati ya.',
      }
      getarAman(40)
    }
    if (hasil.kondisi === 'sehat') {
      const streakBaru = streakSehat + 1
      setStreakSehat(streakBaru)
      benar(streakBaru)
      bunyiTumbuh()
      rayakan('#7fb069', streakBaru >= 2 ? `Sehat ${streakBaru} hari beruntun!` : 'Magi makan lahap', 50, 38)
    } else if (hasil.kondisi === 'sakit') {
      setStreakSehat(0)
      salah()
      guncangAkar()
    } else {
      setStreakSehat(0)
    }
    plop()
    setKondisi(hasil.kondisi)
    const kasgotBaru = kasgot + hasil.kasgot
    const poinBaru = poinHari + hasil.poin
    setKasgot(kasgotBaru)
    setPoinHari(poinBaru)
    const selesaiBaru = hariSelesai + 1
    setHariSelesai(selesaiBaru)
    setToast({ siapa: hasil.siapa, teks: hasil.teks })
    setMenuTerpilih(null)
    setPorsi(null)
    setLembap(null)
    if (selesaiBaru >= RENCANA.length) {
      const skor = skorMiniBab3(true, poinBaru, kasgotBaru)
      setSkorPercobaan(skor)
      setSkorTerbaik((s) => Math.max(s, skor))
      setKasgotTerbaik((k) => Math.max(k, kasgotBaru))
      setMiniSelesai(true)
      panen()
      getarAman([30, 40, 60])
      rayakan('#ffd75e', 'Panen kasgot!')
      return
    }
    setHariIdx(selesaiBaru)
    if (hasil.kondisi === 'sakit') setPerluRawat(true)
    // Kejadian dadakan antar hari: ronde berikutnya tidak pernah sama.
    else if (selesaiBaru === 1) setKejadian('hujan')
    else if (selesaiBaru === 2) setKejadian('semut')
  }

  const rawatMagi = () => {
    if (jeda) return
    plop()
    setPerluRawat(false)
    setKondisi('lemas')
    setToast({
      siapa: ajak === 'sekutu' ? 'Mbak Rani' : 'Magi',
      teks: 'Media diganti, pakan tercemar dibuang. Magi membaik, siap makan lagi.',
    })
  }

  const ulangMini = () => {
    klik()
    setHariIdx(0)
    setMenuTerpilih(null)
    setPorsi(null)
    setLembap(null)
    setKondisi('sehat')
    setPerluRawat(false)
    setKasgot(0)
    setPoinHari(0)
    setHariSelesai(0)
    setStreakSehat(0)
    setKejadian(null)
    raniSudahMenahan.current = false
    setMiniSelesai(false)
    setToast({ siapa: 'Magi', teks: 'Tiga hari lagi. Hasil terbaikmu yang dipakai.' })
  }

  // ---------------------------------------------------------- hasil ----
  const pratinjau = pratinjauHasilBab(ceritaAwalBab, 3, {
    sendiri: ajak === 'sendiri',
    keputusan,
    skorMiniSesi: skorTerbaik,
  })
  const deltaKeputusan = pratinjau.deltaKeputusan
  const inovasiAwal = pratinjau.aspekAwal
  const inovasiAkhir = pratinjau.aspekAkhir

  const selesaiBab = () => {
    if (terkirim.current) return
    terkirim.current = true
    klik()
    const pilihan = { ajak, keputusan, plastik, skorMini: skorTerbaik }
    // S1: periksa penerimaan logika inti dulu; yang ditolak tidak
    // diumumkan selesai.
    const diterima = save.ceritaBaru
      ? terapkanBabUmum(save.ceritaBaru, 3, pilihan).diterima
      : false
    if (diterima) dispatch({ type: 'SELESAI_BAB_BARU', bab: 3, pilihan })
    onSelesai(diterima ? 'selesai' : 'ditolak')
  }

  // Ketuk di mana saja di panggung melanjutkan dialog, kecuali ketukan
  // pada tombol/tautan di dalamnya (Jeda, Keluar, pilihan, petunjuk).
  const ketukPanggungDialog = (e: React.PointerEvent) => {
    if (!naskah || !barisKini || jeda || lihatRiwayat || konfirmasiKeluar) return
    const target = e.target as HTMLElement | null
    if (target?.closest?.('button, a, input, select, textarea')) return
    lanjutDialog()
  }

  // Konfirmasi keluar hanya bila mini-game sudah dilewati: progres fase
  // sesudahnya belum tersimpan dan akan hilang. Sebelum itu langsung.
  const faseSesudahMini: Fase[] = ['raniNilai', 'pilihKeputusan', 'langkahBeresin', 'reaksiKeputusan', 'plastikAwal', 'pilihPlastik', 'reaksiPlastik', 'penutup', 'hasil']
  const keluar = () => {
    klik()
    if (faseSesudahMini.includes(fase)) {
      setJeda(false)
      setKonfirmasiKeluar(true)
      return
    }
    onExit()
  }
  const keluarSungguhan = () => {
    klik()
    onExit()
  }

  // --------------------------------------------------------- render ----
  const faseAkhir = ['reaksiKeputusan', 'plastikAwal', 'pilihPlastik', 'reaksiPlastik', 'penutup', 'hasil']
  const tampilTumpukan = keputusan === 'nanti' && faseAkhir.includes(fase)
  const tampilPameran = keputusan === 'pintas' && faseAkhir.includes(fase)
  const tampilKasgot = kasgotHasil > 0 && ['raniNilai', 'pilihKeputusan', 'langkahBeresin', ...faseAkhir].includes(fase)
  const pinTampil = keputusan === 'beresin' && faseAkhir.includes(fase)
  const labelKondisi =
    kondisi === 'sakit' ? 'Magi sakit' : kondisi === 'lemas' ? 'Magi lemas' : kondisi === 'kenyang' ? 'Magi kenyang' : 'Magi sehat'

  const npcTampil: { nama: string; baju: string; rambut: string; kulit?: string; kerudung?: boolean }[] = (() => {
    switch (fase) {
      case 'pembuka':
      case 'pilihAjak':
      case 'reaksiAjak':
      case 'raniNilai':
      case 'pilihKeputusan':
      case 'langkahBeresin':
      case 'reaksiKeputusan':
        return [npcAdegan('Mbak Rani', { kerudung: true })]
      case 'plastikAwal':
      case 'pilihPlastik':
      case 'reaksiPlastik':
        return [npcAdegan('Pak Plastik')]
      case 'penutup':
      case 'hasil':
        return ajak === 'sekutu'
          ? [npcAdegan('Mbak Rani', { kerudung: true })]
          : []
      default:
        return []
    }
  })()

  const pembicaraDiPanggung =
    !!barisKini &&
    (barisKini.siapa === nama || barisKini.siapa === 'Magi' || npcTampil.some((n) => n.nama === barisKini.siapa))

  const avatarPemain = (besar = false) => (
    <div className={besar ? 'mb-tokoh' : kelasTokohBicara(nama, barisKini?.siapa, pembicaraDiPanggung)}>
      <div className={`mb-avatar-wadah${besar ? ' mb-avatar-besar' : ''}`} style={{ filter: 'drop-shadow(0 4px 6px rgba(22,50,79,0.35))' }}>
        <PixelAvatar nama={namaSpritePemain(save.jenisKelamin, normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin).hijab)} tinggi={160} jalan lapisan={normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin)} ekspresi={fase === 'hasil' ? 'berhasil' : 'semangat'} />
        {pinTampil && <span className="mb-pin-tas" aria-label="Pin kenangan Pos Maggot">{pratinjau.pinAkhir}</span>}
      </div>
      <span className="mb-tokoh-nama">{nama === 'Kamu' ? 'Kamu' : `Kamu • ${nama}`}</span>
      <DeretPin jumlah={pinTampil ? pratinjau.pinAkhir : (ceritaAwalBab?.pin.length ?? 0)} />
    </div>
  )

  const magiTokoh = (
    <div className={kelasTokohBicara('Magi', barisKini?.siapa, pembicaraDiPanggung)}>
      <div
        className={`mb-npc-wadah mb-magi-besar-wadah mb-magi-tumbuh-${tumbuh}${kondisi === 'sakit' ? ' mb-magi-sakit' : ''}`}
        style={{ width: 68, height: 92 }}
      >
        <MagiSvg kondisi={kondisi} tumbuh={tumbuh} />
      </div>
      <span className="mb-status-magi">{labelKondisi}</span>
    </div>
  )

  const panggung = (
    <div className={`mb-panggung mb-maggot${fase === 'hasil' ? ' mb123-hasil' : ''}${naskah && barisKini && !jeda ? ' mb-panggung-zona-dialog' : ''}${fase.startsWith('pilih') ? ' mb-dekor-berhenti' : ''}`} onPointerDown={ketukPanggungDialog}>
      <div className="mb-langit-dekor" aria-hidden="true">
        <div className="mb-matahari-sore" />
        <div className="mb-awan" style={{ top: 34, right: '6%', background: 'rgba(255,255,255,0.75)' }} />
      </div>
      {fase !== 'sampul' && (
        <>
          <PohonSore gaya={{ left: '-8px' }} />
          <PohonSore gaya={{ right: '-8px' }} />
          <div className="mb-pos" aria-hidden="true">
            <div className="mb-pos-atap" />
            <div className="mb-pos-papan">POS MAGGOT</div>
          </div>
          <div
            className={`mb-bak-maggot-besar${kondisi === 'sakit' ? ' mb-sakit' : ''}${tampilPameran ? ' mb-pameran' : ''}`}
            aria-hidden="true"
          />
        </>
      )}
      <div className="mb-tanah" aria-hidden="true" />
      {tampilTumpukan && <div className="mb-tumpukan" aria-hidden="true" />}
      {tampilPameran && <div className="mb-label-baru" aria-hidden="true">MAGGOT PINJAMAN · untuk pameran</div>}
      {tampilKasgot && <div className="mb-kasgot-tumpuk" aria-hidden="true" />}

      {fase === 'sampul' ? (
        <div className="mb-sampul mb123-sampul">
          <LatarSampul jenis="maggot" />
          <span className="mb-sampul-bab">Bab 3</span>
          <h1 className="mb-sampul-judul">Rumah Magi</h1>
          <p className="mb-sampul-tugas">Rawat Pos Maggot selama tiga hari.</p>
          <div className="mb123-sampul-tokoh" style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
            {pernahSelesaiBab && (
            <p style={{ fontWeight: 700, fontSize: 13, margin: '2px 0 8px' }}>
              Kamu sudah pernah menyelesaikan bab ini. Dialog bisa dilewati, mini-game bisa dikejar skor terbaiknya.
            </p>
          )}
          {avatarPemain(true)}
            {magiTokoh}
          </div>
          <button type="button" className="mb-btn-utama" onClick={() => { klik(); keFase('pembuka') }}>
            Mulai
          </button>
          <button type="button" className="mb-btn-kecil" onClick={keluar}>
            Keluar
          </button>
        </div>
      ) : fase === 'hasil' ? (
        <div className="mb-panel mb123-panel-hasil" role="status">
          <h2>Bab 3 selesai</h2>
          <p>Inovasi Pos Maggot</p>
          <p className="mb-angka-besar">{inovasiAwal} → {inovasiAkhir}</p>
          <div className="mb-bar-aspek" aria-hidden="true">
            <div className="mb-bar-isi" style={{ width: `${inovasiAkhir}%` }} />
          </div>
          <p>
            Simulasi 3 hari +{pratinjau.skorMiniTerbaik}, keputusanmu {deltaKeputusan >= 0 ? `+${deltaKeputusan}` : deltaKeputusan}.
          </p>
          {keputusan === 'beresin' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat mb123-ikon-pin">{pratinjau.pinAkhir}</span>
              Pin kenangan nomor {pratinjau.pinAkhir} terpasang. Jadwal setor dan catatan panen membuat Pos Maggot hidup terus.
            </div>
          )}
          {keputusan === 'pintas' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat mb123-ikon-gambar"><MagiSvg /></span>
              Maggot pinjaman tampil kinclong untuk pameran. Maggot sendiri tetap menunggu pakan.
            </div>
          )}
          {keputusan === 'nanti' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat mb123-ikon-gambar"><GambarSampah id="sisa makanan" /></span>
              Sisa organik menumpuk di pojok dan mulai bau. Magi menunggu.
            </div>
          )}
          {ajak === 'sekutu' ? (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat mb123-ikon-gambar"><NpcSvg {...npcAdegan('Mbak Rani', { kerudung: true })} /></span>
              Mbak Rani jadi sekutumu. Ia memegang catatan panen kasgot.
            </div>
          ) : (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat mb123-ikon-gambar"><NpcSvg {...npcAdegan('Mbak Rani', { kerudung: true })} /></span>
              Mbak Rani menyapa biasa saja. Kamu merawat Magi sendiri kali ini.
            </div>
          )}
          <div className="mb-baris-hasil">
            <span className="mb-ikon-bulat mb123-ikon-gambar"><GambarSampah id="ampas" /></span>
            Kasgot terkumpul {kasgotHasil} genggam. Besok dibawa ke kebun sekolah untuk Bab 4.
          </div>
          <div className="mb-baris-hasil">
            <span className="mb-ikon-bulat mb123-ikon-gambar"><MagiSvg kondisi={kondisi} /></span>
            {labelKondisi} dan lebih besar dari tiga hari lalu. Rumahnya terawat.
          </div>
          <div className="mb-baris-hasil">
            <span className="mb-ikon-bulat mb123-ikon-gambar"><GambarSampah id="daun" /></span>
            {teksHadiahBab(pratinjau)}
          </div>
          {keputusan === 'beresin' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat mb123-ikon-gambar"><GambarSampah id="tas kain" /></span>
              Lencana kebiasaan nyata terbuka: coba satu cara baru mengurangi sampah minggu ini, lalu ceritakan ke satu teman.
            </div>
          )}
          <div className="mb123-aksi-tempel">
            <button
              type="button"
              className="mb-btn-biru"
              disabled={momenDiabadikan}
              onClick={() => {
                setMomenDiabadikan(true)
                panen()
                getarAman([25, 35, 25])
                rayakan('#ffd75e', 'Momen Magi diabadikan')
              }}
            >
              {momenDiabadikan ? 'Momen diabadikan: Magi tumbuh lebih besar' : 'Abadikan momen Magi ini'}
            </button>
            <button type="button" className="mb-btn-utama" onClick={selesaiBab}>
              Selesai
            </button>
          </div>
        </div>
      ) : (
        <div className="mb-tokoh-baris">
          {npcTampil.map((npc) => (
            <div className={kelasTokohBicara(npc.nama, barisKini?.siapa, pembicaraDiPanggung)} key={npc.nama}>
              <div className="mb-npc-wadah">
                <NpcSvg {...npc} suasana={npc.nama === 'Pak Plastik' ? (plastik === 'dengar' ? 'senang' : 'sedih') : barisKini?.siapa === npc.nama ? 'senang' : 'biasa'} />
              </div>
              <span className="mb-tokoh-nama">{npc.nama}</span>
            </div>
          ))}
          {avatarPemain()}
          {magiTokoh}
        </div>
      )}
    </div>
  )

  const areaBawah = (() => {
    if (fase === 'sampul' || fase === 'hasil') return null
    if (naskah && barisKini) {
      return (
        <div className="mb-dialog-wadah">
          <button
            type="button"
            className={`mb-dialog${barisKini.grup ? ' mb-dialog-grup' : ''}`}
            onPointerDown={lanjutDialog} onClick={(e) => { if (e.detail === 0) lanjutDialog() }}
            aria-label={`Dialog ${barisKini.siapa}. Ketuk untuk lanjut.`}
          >
            <span className="mb-dialog-nama">{barisKini.siapa}</span>
            <p className="mb-dialog-teks">{barisKini.teks}</p>
            <span className={`mb-dialog-lanjut${lanjutDialogKe < 3 ? '' : ' mb-dialog-lanjut-ringan'}`}>
              {lanjutDialogKe < 3 && (
                <>
                  <span className="mb-petunjuk-sentuh">Ketuk untuk lanjut</span>
                  <span className="mb-petunjuk-tombol">Ketuk, Enter, atau Spasi untuk lanjut</span>
                </>
              )}
              <span className="mb-dialog-panah" aria-hidden="true">▼</span>
            </span>
          </button>
          {sisaSudahDibaca && (
            <button type="button" className="mb-lewati" onClick={lewatiDibaca}>
              {pernahSelesaiBab ? 'Lewati adegan (sudah pernah dibaca)' : 'Lewati yang sudah dibaca'}
            </button>
          )}
        </div>
      )
    }
    if (fase === 'pilihAjak') {
      return (
        <div className="mb-pilihan-baris" role="group" aria-label="Pilihan ajak">
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setAjak('sekutu'); keFase('reaksiAjak') }} onClick={(e) => { if (e.detail === 0) { klik(); setAjak('sekutu'); keFase('reaksiAjak') } }}>
            Ajak Mbak Rani
            <small>Ia mengingatkan pakan tercemar dan cek kelembapan.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setAjak('sendiri'); keFase('reaksiAjak') }} onClick={(e) => { if (e.detail === 0) { klik(); setAjak('sendiri'); keFase('reaksiAjak') } }}>
            Rawat sendiri
            <small>Tiga hari kamu yang pegang ember pakannya.{pratinjau.sudahPernahHadiah ? ' Hadiah bab sudah pernah diterima, tidak ada Koin Daun tambahan.' : ` Selesai pertama kali sendiri: +${HADIAH_DAUN_SENDIRI_BAB_BARU} Koin Daun.`}</small>
          </button>
        </div>
      )
    }
    if (fase === 'pilihKeputusan') {
      return (
        <div className="mb-pilihan-baris" role="group" aria-label="Keputusan kunci">
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('beresin'); keFase('langkahBeresin') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('beresin'); keFase('langkahBeresin') } }}>
            Beresin sungguhan
            <small>Buat jadwal setor sisa organik dan catatan panen.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('pintas'); keFase('reaksiKeputusan') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('pintas'); keFase('reaksiKeputusan') } }}>
            Jalan pintas
            <small>Pinjam maggot tempat lain untuk pameran penilaian.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('nanti'); keFase('reaksiKeputusan') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('nanti'); keFase('reaksiKeputusan') } }}>
            Nanti saja
            <small>Biarkan sisa organik menumpuk di pojok.</small>
          </button>
        </div>
      )
    }
    if (fase === 'langkahBeresin') {
      const beres = jadwalSetor !== null && catatanPanen >= 2
      return (
        <div className="mb-langkah">
          <p className="mb-langkah-judul">Langkah ekstra: buat jadwal setor sisa organik dari kantin.</p>
          <div className="mb-hari-baris" role="group" aria-label="Jadwal setor">
            {['Tiap sore', 'Senin dan Kamis', 'Tiap Jumat'].map((jadwal) => (
              <button
                key={jadwal}
                type="button"
                className={`mb-hari${jadwalSetor === jadwal ? ' mb-dipilih' : ''}`}
                aria-pressed={jadwalSetor === jadwal}
                onClick={() => { klik(); setJadwalSetor(jadwal) }}
              >
                {jadwal}
              </button>
            ))}
          </div>
          <p className="mb-langkah-judul">Catat panen kasgot di buku Pos Maggot.</p>
          <button
            type="button"
            className="mb-pilihan"
            disabled={catatanPanen >= 2}
            onClick={() => { klik(); setCatatanPanen((n) => Math.min(2, n + 1)) }}
          >
            {catatanPanen >= 2
              ? `Catatan panen lengkap: ${kasgotHasil} genggam kasgot`
              : `Ketuk untuk mencatat panen (${catatanPanen}/2)`}
            <small>Catatan membuat panen berikutnya bisa direncanakan.</small>
          </button>
          <button
            type="button"
            className="mb-btn-utama"
            disabled={!beres}
            style={{ opacity: beres ? 1 : 0.55 }}
            onClick={() => { klik(); keFase('reaksiKeputusan') }}
          >
            Selesai, lanjut
          </button>
        </div>
      )
    }
    if (fase === 'pilihPlastik') {
      return (
        <div className="mb-pilihan-baris" role="group" aria-label="Tanggapan untuk Pak Plastik">
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setPlastik('dengar'); keFase('reaksiPlastik') }} onClick={(e) => { if (e.detail === 0) { klik(); setPlastik('dengar'); keFase('reaksiPlastik') } }}>
            Dengarkan
            <small>Terima kulit buahnya tanpa membuatnya malu.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setPlastik('ceramah'); keFase('reaksiPlastik') }} onClick={(e) => { if (e.detail === 0) { klik(); setPlastik('ceramah'); keFase('reaksiPlastik') } }}>
            Ceramahi
            <small>Puji sambil menjelaskan kewajiban memilah.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setPlastik('tawa'); keFase('reaksiPlastik') }} onClick={(e) => { if (e.detail === 0) { klik(); setPlastik('tawa'); keFase('reaksiPlastik') } }}>
            Ikut menertawakan
            <small>Godanya karena ketahuan peduli diam-diam.</small>
          </button>
        </div>
      )
    }
    return null
  })()

  const siapBeriMakan = menuTerpilih !== null && porsi !== null && lembap !== null && !perluRawat && !kejadian
  const kurangPilih = [
    menuTerpilih === null ? 'pakan' : null,
    porsi === null ? 'porsi' : null,
    lembap === null ? 'kelembapan' : null,
  ].filter((x): x is string => x !== null)
  const areaMini = fase === 'mini' && (
    <div className="mb-mini mb-mini-maggot">
      <div className="mb-mini-info">
        <span>Pos Maggot · sore keemasan</span>
        <span className="mb-mini-skor">
          Kasgot {kasgot} genggam{streakSehat >= 2 ? ` · Sehat ${streakSehat} hari beruntun` : ''}
        </span>
      </div>
      <div className="mb-toast" role="status">
        <b>{toast.siapa}: </b>
        {toast.teks}
      </div>

      <div className="mb123-magi-mini">{magiTokoh}</div>

      <div className="mb-meter-baris" aria-label="Kondisi Magi">
        <div className="mb-meter">
          <span className="mb-meter-label">Kesehatan</span>
          <div className="mb-meter-rel">
            <div className="mb-meter-isi mb-meter-sehat" style={{ width: `${sehatPersen}%` }} />
          </div>
          <span>{sehatPersen}%</span>
        </div>
        <div className="mb-meter">
          <span className="mb-meter-label">Kekenyangan</span>
          <div className="mb-meter-rel">
            <div className="mb-meter-isi mb-meter-kenyang" style={{ width: `${kenyangPersen}%` }} />
          </div>
          <span>{kenyangPersen}%</span>
        </div>
        <div className="mb-meter">
          <span className="mb-meter-label">Kasgot</span>
          <div className="mb-meter-rel">
            <div className="mb-meter-isi mb-meter-kasgot" style={{ width: `${Math.min(100, kasgot * 12)}%` }} />
          </div>
          <span>{kasgot}</span>
        </div>
      </div>

      {kejadian && !miniSelesai && (
        <div className="mb-rawat-kartu" role="status">
          <p>
            {kejadian === 'hujan'
              ? 'Hujan sore turun tiba-tiba. Bak Magi bisa kebasahan kalau tidak ditutup.'
              : 'Semut mulai berbaris menuju bak pakan. Mereka juga mau ikut makan.'}
          </p>
          <button
            type="button"
            className="mb-btn-utama"
            onClick={() => {
              const jenis = kejadian
              setKejadian(null)
              setKasgot((k) => k + 1)
              benar(2)
              getarAman(30)
              rayakan('#7fb069', 'Kasgot bonus +1', 50, 45)
              setToast({
                siapa: 'Magi',
                teks:
                  jenis === 'hujan'
                    ? 'Bak tertutup, media tetap lembap pas. Kasgot bonus satu genggam.'
                    : 'Semutnya dialihkan ke kulit buah di luar bak. Kasgot bonus satu genggam.',
              })
            }}
          >
            {kejadian === 'hujan' ? 'Tutup bak dari hujan' : 'Alihkan semut pelan-pelan'}
          </button>
        </div>
      )}
      {miniSelesai ? (
        <div className="mb-panel" style={{ margin: 0 }}>
          <h2>Tiga hari beres</h2>
          <p>
            Skor percobaan ini <b>{skorPercobaan}</b> dari 20. Skor terbaikmu <b>{pratinjau.skorMiniTerbaik}</b>.
          </p>
          <p>
            Kasgot terkumpul {kasgot} genggam. {labelKondisi} dan tumbuh lebih besar.
            Boleh diulang untuk hasil terbaik.
            {streakSehat >= 3
              ? ' Target bonus tercapai: Magi sehat tiga hari beruntun.'
              : ' Target bonus: buat Magi sehat tiga hari beruntun.'}
          </p>
          <div className="mb-panel-aksi">
            <button type="button" className="mb-btn-utama" onClick={() => { klik(); keFase('raniNilai') }}>
              Lanjut
            </button>
            <button type="button" className="mb-btn-biru" onClick={ulangMini}>
              Ulangi simulasi
            </button>
          </div>
        </div>
      ) : perluRawat ? (
        <div className="mb-rawat-kartu" role="status">
          <p>
            Magi sakit karena pakan tercemar. Tidak apa-apa, ini bisa diperbaiki:
            buang pakan tercemar, ganti media, beri air bersih.
          </p>
          <button type="button" className="mb-btn-utama" onClick={rawatMagi}>
            Rawat Magi, ganti media
          </button>
        </div>
      ) : (
        <div className="mb-hari-kartu">
          <div className="mb-hari-judul">
            {rencanaKini.judul}
            <span className="mb-hari-titik-baris" aria-label={`Hari ${hariIdx + 1} dari 3`}>
              {RENCANA.map((r, i) => (
                <span
                  key={r.hari}
                  className={`mb-hari-titik${i < hariSelesai ? ' mb-lewat' : i === hariIdx ? ' mb-aktif' : ''}`}
                />
              ))}
            </span>
          </div>

          <p className="mb-pilih-label">1 · Pilih sisa organik</p>
          <div className="mb-pilih-baris3" role="group" aria-label="Pilih sisa organik">
            {rencanaKini.menu.map((menu) => (
              <button
                key={menu.id}
                type="button"
                className={`mb-pilih-kecil${menuTerpilih?.id === menu.id ? ' mb-dipilih' : ''}`}
                aria-pressed={menuTerpilih?.id === menu.id}
                onClick={() => {
                  klik()
                  setMenuTerpilih(menu)
                  peringatanRani(menu)
                }}
              >
                <GambarSampah id={gambarPakan(menu.id)} kelas="mb123-pilih-gambar" />
                <span>{menu.nama}</span>
                <small>{menu.kecil}</small>
              </button>
            ))}
          </div>

          <p className="mb-pilih-label">2 · Porsi pakan</p>
          <div className="mb-pilih-baris3" role="group" aria-label="Pilih porsi">
            {PILIHAN_PORSI.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`mb-pilih-kecil${porsi === p.id ? ' mb-dipilih' : ''}`}
                aria-pressed={porsi === p.id}
                onClick={() => { klik(); setPorsi(p.id) }}
              >
                <GambarSampah
                  id="bak"
                  kelas={`mb123-pilih-gambar ${p.id === 'sedikit' ? 'mb123-ember-kecil' : p.id === 'sedang' ? 'mb123-ember-sedang' : 'mb123-ember-besar'}`}
                />
                <span>{p.nama}</span>
                <small>{p.kecil}</small>
              </button>
            ))}
          </div>

          <p className="mb-pilih-label">3 · Kelembapan media</p>
          <div className="mb-pilih-baris3" role="group" aria-label="Pilih kelembapan">
            {PILIHAN_LEMBAP.map((l) => (
              <button
                key={l.id}
                type="button"
                className={`mb-pilih-kecil${lembap === l.id ? ' mb-dipilih' : ''}`}
                aria-pressed={lembap === l.id}
                onClick={() => { klik(); setLembap(l.id) }}
              >
                <GambarSampah
                  id={l.id === 'kering' ? 'daun' : 'minyak'}
                  kelas={`mb123-pilih-gambar ${l.id === 'lembap' ? 'mb123-ember-sedang' : ''}`}
                />
                <span>{l.nama}</span>
                <small>{l.kecil}</small>
              </button>
            ))}
          </div>

          <div className="mb123-beri-makan-tempel">
            <p className={`mb123-kurang-pilih${kurangPilih.length === 0 ? ' mb123-siap' : ''}`} role="status">
              {kurangPilih.length > 0
                ? `Masih kurang: pilih ${kurangPilih.join(', ')} dulu.`
                : 'Siap. Ketuk Beri makan Magi.'}
            </p>
            <button
              type="button"
              className={`mb-btn-utama${siapBeriMakan ? '' : ' mb123-nonaktif'}`}
              disabled={!siapBeriMakan}
              onClick={beriMakan}
            >
              Beri makan Magi
            </button>
          </div>
          <div className="mb-mini-aksi">
            <button type="button" className="mb-btn-kecil" onClick={ulangMini}>
              Ulangi dari Hari 1
            </button>
          </div>
        </div>
      )}
      <p style={{ color: '#ffe3c2', fontSize: 13, fontWeight: 600, margin: 0, textAlign: 'center' }}>
        Plastik, sabun, dan kimia membuat Magi sakit. Sakit bisa diperbaiki, tanpa hukuman keras.
      </p>
    </div>
  )

  return (
    <div className={`mb-root${kurangiAnimasi ? ' mb-reduced' : ''}`} onPointerDownCapture={ketukAksi}>
      <LapisanPartikel ledakan={ledakan} />
      {fase !== 'sampul' && (
        <div className="mb-topbar">
          <button type="button" className="mb-btn-kecil" onClick={() => { klik(); setJeda(true) }}>
            Jeda
          </button>
          <span className="mb-topbar-judul">Bab 3 · Rumah Magi</span>
          <button type="button" className="mb-btn-kecil" onClick={keluar}>
            Keluar
          </button>
        </div>
      )}
      {fase === 'mini' ? areaMini : panggung}
      {fase !== 'mini' && areaBawah}

      {konfirmasiKeluar && (
        <div className="mb-overlay" role="dialog" aria-modal="true" aria-label="Konfirmasi keluar">
          <div className="mb-overlay-kartu">
            <h2>Keluar sekarang?</h2>
            <p style={{ fontWeight: 600, lineHeight: 1.5 }}>Kamu sudah melewati mini-game bab ini. Progres bab belum tersimpan dan akan hilang kalau keluar sekarang.</p>
            <div className="mb-overlay-aksi">
              <button type="button" autoFocus className="mb-btn-utama" onClick={() => { klik(); setKonfirmasiKeluar(false) }}>
                Tetap main
              </button>
              <button type="button" className="mb-btn-biru" onClick={keluarSungguhan}>
                Keluar bab
              </button>
            </div>
          </div>
        </div>
      )}

      {jeda && (
        <div className="mb-overlay" role="dialog" aria-modal="true" aria-label="Jeda">
          <div className="mb-overlay-kartu">
            <h2>Jeda</h2>
            <div className="mb-overlay-aksi">
              <button type="button" autoFocus className="mb-btn-utama" onClick={() => { klik(); setJeda(false) }}>
                Lanjut
              </button>
              <button
                type="button"
                className="mb-toggle-baris"
                aria-pressed={kurangiAnimasi}
                onClick={() => { klik(); setKurangiAnimasi((v) => !v) }}
              >
                Kurangi animasi
                <span className={`mb-toggle-pill${kurangiAnimasi ? ' mb-nyala' : ''}`}>
                  {kurangiAnimasi ? 'Nyala' : 'Mati'}
                </span>
              </button>
              <button
                type="button"
                className="mb-btn-biru"
                onClick={() => { klik(); setJeda(false); setLihatRiwayat(true) }}
              >
                Riwayat dialog
              </button>
              <button type="button" className="mb-btn-biru" onClick={keluar}>
                Keluar bab
              </button>
            </div>
          </div>
        </div>
      )}

      {lihatRiwayat && (
        <div className="mb-overlay" role="dialog" aria-modal="true" aria-label="Riwayat dialog">
          <div className="mb-overlay-kartu">
            <h2>Riwayat dialog</h2>
            <div className="mb-riwayat">
              {riwayat.length === 0 && <p>Belum ada dialog yang dibaca.</p>}
              {riwayat.map((r, i) => (
                <div className="mb-riwayat-baris" key={i}>
                  <b>{r.siapa}</b>
                  {r.teks}
                </div>
              ))}
            </div>
            <div className="mb-overlay-aksi" style={{ marginTop: 14 }}>
              <button type="button" className="mb-btn-utama" onClick={() => { klik(); setLihatRiwayat(false) }}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
