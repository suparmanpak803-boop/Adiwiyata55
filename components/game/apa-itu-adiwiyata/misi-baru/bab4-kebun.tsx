'use client'

// Bab 4 cerita baru: Yang Ditanam, Yang Dirawat (Fase 3 Bagian C).
// Kebun pagi hijau: ajak Pak Kebun (menandai tanaman haus) atau sendiri,
// mini-game strategi petak (tata bibit teduh/panas, kasgot dari Bab 3,
// mulsa, siram di waktu tepat), lompatan 2 minggu melihat hasil bertahan,
// keputusan kunci 3 jalan, Pak Plastik dan pohon terbesar yang dulu ia
// tanam, penutup. Skor mini 10-20 (dasar selesai 10). Progres pilihan
// hanya hidup di sesi bab; penyelesaian dikirim sekali lewat dispatch
// SELESAI_BAB_BARU bab 4 saat tombol Selesai ditekan.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { kurangiAnimasiEfektif, useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { svgAvatar } from '@/lib/apa-itu-adiwiyata/avatar-svg'
import { normalisasiPenampilan } from '@/lib/apa-itu-adiwiyata/content/penampilan'
import { LatarSampul } from './sampul-bersama'
import {
  HADIAH_DAUN_SENDIRI_BAB_BARU,
  pratinjauHasilBab,
  teksHadiahBab,
  terapkanBabUmum,
} from '@/lib/apa-itu-adiwiyata/misi-baru/cerita-baru'
import { klik, plop, benar, salah, siram, tumbuh, panen } from '../suara'
import { useSuaraDialog } from '../suara-dialog'
import { MagiSvg, NpcSvg, npcAdegan, type NpcAdegan } from './tokoh-bersama'
import { PixelAvatar, namaSpritePemain } from '../pixel-avatar'
import './misi-baru.css'
import './bab45.css'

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
  | 'lompatan'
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
type Zona = 'teduh' | 'panas'
type WaktuSiram = 'pagi' | 'siang' | 'sore'
type LangkahMini = 'tata' | 'rawat' | 'siram' | 'hasilMini'

// ------------------------------------------------------------- naskah ----
// Balon maksimal 2 baris: tiap baris pendek dengan sengaja.

function naskahPembuka(nama: string, singgungan: string): Baris[] {
  return [
    { siapa: 'Magi', teks: singgungan },
    { siapa: 'Pak Kebun', teks: 'Pagi! Kebunnya masih sejuk, petaknya sudah kubersihkan.' },
    { siapa: 'Pak Kebun', teks: 'Sudah. Enam bibit, tapi tempatnya tidak sama-sama enak.' },
    { siapa: 'Pak Kebun', teks: 'Bagus. Menanam itu gampang, Nak. Merawatnya yang menentukan.' },
    { siapa: 'Pak Kebun', teks: 'Penilai datang sekitar dua minggu lagi. Tanaman harus sempat tumbuh dan bertahan sampai sana.' },
    { siapa: 'Pak Kebun', teks: 'Mau kubantu? Aku bisa menandai tanaman yang kehausan.' },
  ]
}

function naskahReaksiAjak(ajak: Ajak, nama: string): Baris[] {
  if (ajak === 'sekutu') {
    return [
      { siapa: nama, teks: 'Bantu ya, Pak. Saya belum hafal mana yang haus.' },
      { siapa: 'Pak Kebun', teks: 'Siap. Yang haus kutandai, kasgotnya kutambah segenggam dari stokku.' },
    ]
  }
  return [
    { siapa: nama, teks: 'Saya coba sendiri dulu, Pak. Biar belajar.' },
    { siapa: 'Magi', teks: 'Sendiri itu cepat. Tapi tidak ada yang menandai yang haus.' },
  ]
}

function naskahLompatan(bertahan: number, nama: string): Baris[] {
  const baris: Baris[] = [
    { siapa: 'Magi', teks: 'Dua minggu lewat... lihat kebunnya sekarang!' },
  ]
  if (bertahan >= 5) {
    baris.push({ siapa: 'Pak Kebun', teks: 'Hampir semua bertahan dan tumbuh. Kerja bagus.' })
  } else if (bertahan >= 3) {
    baris.push({ siapa: 'Pak Kebun', teks: 'Sebagian tumbuh, sebagian berjuang. Begitulah kebun.' })
  } else {
    baris.push({ siapa: 'Pak Kebun', teks: 'Banyak yang layu. Tanaman memang jujur soal perawatan.' })
  }
  baris.push(
    { siapa: nama, teks: 'Ternyata yang ditanam belum tentu yang dipanen.' },
    { siapa: 'Pak Kebun', teks: 'Penilaian tinggal hitungan hari. Kebun ini mau diapakan?' },
    { siapa: 'Magi', teks: 'Pilihannya di kamu. Aku ikut saja.' },
  )
  return baris
}

function naskahReaksiKeputusan(keputusan: Keputusan, ajak: Ajak, nama: string): Baris[] {
  if (keputusan === 'beresin') {
    const baris: Baris[] = [
      { siapa: nama, teks: 'Kita buat jadwal rawat per kelas, ditempel di papan.' },
      { siapa: 'Pak Kebun', teks: 'Nah, itu baru namanya budaya. Bukan pajangan.' },
    ]
    if (ajak === 'sekutu') baris.push({ siapa: 'Pak Kebun', teks: 'Aku yang mengingatkan kelas yang bertugas.' })
    baris.push({ siapa: 'Magi', teks: 'Pin kenangan baru di tasmu. Daun kecil, tapi nyata.' })
    return baris
  }
  if (keputusan === 'pintas') {
    const baris: Baris[] = [
      { siapa: nama, teks: 'Beli pot jadi saja sehari sebelum penilaian. Langsung rapi.' },
      { siapa: 'Pak Kebun', teks: 'Rapi sih. Tapi pot itu tidak kenal tanah kebun kita.' },
    ]
    if (ajak === 'sekutu') baris.push({ siapa: 'Pak Kebun', teks: 'Penilai pulang, potnya layu, kita mulai lagi. Gitu?' })
    baris.push({ siapa: 'Magi', teks: 'Potnya mengkilap. Petaknya tetap menunggu dirawat.' })
    return baris
  }
  return [
    { siapa: nama, teks: 'Tanam dulu saja. Merawatnya belakangan, kalau sempat.' },
    { siapa: 'Pak Kebun', teks: 'Ya sudah. Tanaman tidak bisa menunggu sempat, sih.' },
    { siapa: 'Magi', teks: 'Kata belakangan itu... aku pernah dengar dari seseorang.' },
  ]
}

function naskahPlastikAwal(nama: string): Baris[] {
  return [
    { siapa: 'Pak Plastik', teks: 'Kamu tahu pohon terbesar di kebun ini?' },
    { siapa: nama, teks: 'Yang rindang itu? Kenapa, Pak?' },
    { siapa: 'Pak Plastik', teks: 'Dulu aku yang menanamnya. Waktu masih seumuran kamu.' },
    { siapa: 'Pak Plastik', teks: 'Kusiram tiap pagi. Teman-teman bilang aku kurang kerjaan.' },
    { siapa: nama, teks: 'Tapi pohonnya tumbuh besar sekali sekarang.' },
    { siapa: 'Pak Plastik', teks: 'Iya. Dia bertahan. Aku yang berhenti di tengah jalan.' },
  ]
}

function naskahReaksiPlastik(plastik: Plastik, nama: string): Baris[] {
  if (plastik === 'dengar') {
    return [
      { siapa: nama, teks: 'Kenapa Bapak berhenti merawatnya?' },
      { siapa: 'Pak Plastik', teks: 'Ditertawakan tiap hari. Lama-lama aku ikut tertawa.' },
      { siapa: 'Pak Plastik', teks: 'Untung pohonnya tidak dengar. Dia tetap tumbuh.' },
      { siapa: nama, teks: 'Berarti yang Bapak tanam tidak sia-sia.' },
      { siapa: 'Pak Plastik', teks: '...Baru kali ini ada yang bilang begitu.' },
    ]
  }
  if (plastik === 'ceramah') {
    return [
      { siapa: nama, teks: 'Bapak harusnya lanjut merawat. Pohon itu penting.' },
      { siapa: 'Pak Plastik', teks: 'Iya, iya. Ceramahmu sama seperti poster di dinding.' },
      { siapa: 'Pak Plastik', teks: 'Poster tidak pernah ditertawakan, sih.' },
    ]
  }
  return [
    { siapa: nama, teks: 'Haha, iya juga. Ngapain menyiram pohon tiap pagi.' },
    { siapa: 'Pak Plastik', teks: 'Nah. Kamu cepat belajar.' },
    { siapa: 'Magi', teks: 'Kata-kata itu bukan punyamu. Hati-hati.' },
  ]
}

function naskahPenutup(nama: string, keputusan: Keputusan): Baris[] {
  const barisMagi =
    keputusan === 'beresin'
      ? 'Kebun dirawat bergiliran sekarang. Tinggal air dan lampu.'
      : keputusan === 'pintas'
        ? 'Potnya rapi untuk penilai, petaknya belum dirawat. Tinggal air dan lampu.'
        : 'Kebunnya masih menunggu dirawat. Tinggal air dan lampu, dan kebun ini belum beres.'
  return [
    { siapa: 'Magi', teks: barisMagi },
    { siapa: nama, teks: 'Besok kita cek yang mana dulu?' },
    { siapa: 'Grup kelas · Sinta', teks: 'Toren kosong lagi sore ini. Keran mana yang netes?', grup: true },
    { siapa: 'Magi', teks: 'Tuh, Bab berikutnya sudah memanggil.' },
  ]
}

// ------------------------------------------------------- mini-game ----
// Strategi petak: 3 petak teduh di bawah pohon, 3 petak panas kena
// matahari. Enam bibit punya tempat kesukaan. Sesudah ditata, pemain
// membagi kasgot (pupuk dari pos maggot Bab 3) dan mulsa daun kering,
// lalu memilih waktu siram. Lompatan 2 minggu memperlihatkan hasil
// bertahan tiap tanaman. Skor selesai 10, ketepatan menambah sampai 20.

interface Bibit {
  id: string
  nama: string
  suka: Zona
}

const BIBIT: Bibit[] = [
  { id: 'pakis', nama: 'Pakis', suka: 'teduh' },
  { id: 'sirih', nama: 'Sirih Gading', suka: 'teduh' },
  { id: 'mint', nama: 'Mint', suka: 'teduh' },
  { id: 'cabai', nama: 'Cabai', suka: 'panas' },
  { id: 'tomat', nama: 'Tomat', suka: 'panas' },
  { id: 'kemangi', nama: 'Kemangi', suka: 'panas' },
]

const PETAK: { id: number; zona: Zona }[] = [
  { id: 0, zona: 'teduh' },
  { id: 1, zona: 'teduh' },
  { id: 2, zona: 'teduh' },
  { id: 3, zona: 'panas' },
  { id: 4, zona: 'panas' },
  { id: 5, zona: 'panas' },
]

const KASGOT_TOTAL = 4
const MULSA_TOTAL = 4

type StatusTanaman = 'subur' | 'bertahan' | 'layu'

interface HasilPetak {
  petakId: number
  bibit: Bibit
  status: StatusTanaman
  keterangan: string
}

function nilaiPetak(
  petak: { id: number; zona: Zona },
  bibit: Bibit,
  adaKasgot: boolean,
  adaMulsa: boolean,
  waktu: WaktuSiram,
): HasilPetak {
  const cocok = bibit.suka === petak.zona
  const siramTepat = waktu !== 'siang'
  let status: StatusTanaman
  let keterangan: string
  if (cocok && (adaKasgot || adaMulsa) && siramTepat) {
    status = 'subur'
    keterangan = 'di tempat kesukaannya dan terawat'
  } else if (cocok && siramTepat) {
    status = 'bertahan'
    keterangan = 'di tempat kesukaannya'
  } else if (!cocok && adaKasgot && adaMulsa && siramTepat) {
    status = 'bertahan'
    keterangan = 'tertolong kasgot dan mulsa'
  } else if (cocok) {
    status = 'bertahan'
    keterangan = 'bertahan, walau siram siang membuatnya lemas'
  } else {
    status = 'layu'
    keterangan = petak.zona === 'panas' ? 'kepanasan di petak panas' : 'kurang matahari di petak teduh'
  }
  return { petakId: petak.id, bibit, status, keterangan }
}

// --------------------------------------------------------- visual ----

function PohonSvg() {
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true">
      <path d="M92 230 L96 130 L104 130 L108 230 Z" fill="#6e452b" />
      <path d="M98 150 Q70 120 52 96" stroke="#6e452b" strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M102 140 Q132 112 148 88" stroke="#6e452b" strokeWidth="9" fill="none" strokeLinecap="round" />
      <circle cx="100" cy="66" r="52" fill="#3d7a3a" />
      <circle cx="58" cy="92" r="36" fill="#4d8a4f" />
      <circle cx="142" cy="92" r="36" fill="#4d8a4f" />
      <circle cx="84" cy="48" r="14" fill="#7fb069" opacity="0.8" />
      <circle cx="128" cy="76" r="11" fill="#7fb069" opacity="0.7" />
      <circle cx="66" cy="104" r="5" fill="#f2b705" />
      <circle cx="136" cy="58" r="5" fill="#f2b705" />
      <circle cx="104" cy="96" r="5" fill="#f2b705" />
    </svg>
  )
}

function PotSvg() {
  return (
    <svg viewBox="0 0 60 74" aria-hidden="true">
      <path d="M30 34 Q14 22 12 8 Q26 10 30 24 Q34 8 48 6 Q46 22 30 34 Z" fill="#4d8a4f" />
      <rect x="10" y="32" width="40" height="10" rx="3" fill="#a13b3b" />
      <path d="M14 42 L46 42 L41 70 Q30 74 19 70 Z" fill="#c96f3b" />
      <rect x="20" y="50" width="20" height="7" rx="3" fill="#fdf6e3" opacity="0.85" />
    </svg>
  )
}

function TunasSvg({ status, kelas }: { status?: StatusTanaman; kelas?: string }) {
  const daun = status === 'layu' ? '#c9a83a' : status === 'bertahan' ? '#7fb069' : '#3d7a3a'
  const miring = status === 'layu' ? 'rotate(14 30 56)' : undefined
  return (
    <svg className={kelas} viewBox="0 0 60 60" aria-hidden="true">
      <g transform={miring}>
        <path d="M30 58 L30 30" stroke="#4a6b3a" strokeWidth="4" strokeLinecap="round" />
        <path d="M30 36 Q12 34 8 16 Q26 16 30 30 Z" fill={daun} />
        <path d="M30 30 Q48 28 52 10 Q34 10 30 24 Z" fill={daun} opacity="0.85" />
        <circle cx="30" cy="14" r="6" fill={daun} />
      </g>
    </svg>
  )
}


/** Ikon bibit per tanaman untuk kartu baki: bentuk daun/buahnya beda. */
function BibitSvg({ id }: { id: string }) {
  return (
    <svg className="mb45-bibit-ikon" viewBox="0 0 60 60" aria-hidden="true">
      <path d="M18 50 L42 50 L38 58 L22 58 Z" fill="#7a5636" />
      <path d="M30 50 L30 34" stroke="#4a6b3a" strokeWidth="4" strokeLinecap="round" />
      {id === 'pakis' && (
        <g stroke="#2f7a4a" strokeWidth="4" fill="none" strokeLinecap="round">
          <path d="M30 36 Q16 30 10 14 M30 34 Q24 20 26 8 M30 34 Q38 20 36 8 M30 36 Q44 30 50 14" />
          <path d="M18 24 l-6 -2 M22 16 l-6 -3 M42 24 l6 -2 M38 16 l6 -3" strokeWidth="3" />
        </g>
      )}
      {id === 'sirih' && (
        <g fill="#4d8a4f" stroke="#2f5c33" strokeWidth="2">
          <path d="M30 36 C16 30 12 16 20 10 C27 5 32 14 30 24 C28 14 33 5 40 10 C48 16 44 30 30 36 Z" />
          <path d="M30 24 C24 20 22 13 26 10 M30 24 C36 20 38 13 34 10" fill="none" stroke="#fdf6e3" strokeWidth="3" />
        </g>
      )}
      {id === 'mint' && (
        <g fill="#57a047" stroke="#2f5c33" strokeWidth="2">
          <circle cx="20" cy="24" r="9" /><circle cx="40" cy="24" r="9" /><circle cx="30" cy="14" r="10" />
          <path d="M24 20 l4 5 M36 20 l-4 5 M30 8 v10" stroke="#dff2d2" strokeWidth="2.5" fill="none" />
        </g>
      )}
      {id === 'cabai' && (
        <g>
          <path d="M30 34 Q14 32 10 18 Q26 18 30 28 Q34 18 50 18 Q46 32 30 34 Z" fill="#3d7a3a" />
          <path d="M22 30 q-4 12 4 18 q3 -10 0 -18 Z" fill="#c0392b" />
          <path d="M38 30 q4 12 -4 18 q-3 -10 0 -18 Z" fill="#e76f51" />
        </g>
      )}
      {id === 'tomat' && (
        <g>
          <path d="M30 32 Q14 30 10 16 Q26 16 30 26 Q34 16 50 16 Q46 30 30 32 Z" fill="#3d7a3a" />
          <circle cx="21" cy="38" r="9" fill="#c0392b" /><circle cx="39" cy="38" r="9" fill="#e05252" />
          <circle cx="18" cy="35" r="3" fill="#ffb3a0" /><circle cx="36" cy="35" r="3" fill="#ffb3a0" />
        </g>
      )}
      {id === 'kemangi' && (
        <g>
          <path d="M30 38 Q12 36 8 22 Q24 22 30 32 Q36 22 52 22 Q48 36 30 38 Z" fill="#4d8a4f" />
          <path d="M30 34 L30 10" stroke="#5a4a7a" strokeWidth="4" strokeLinecap="round" />
          <circle cx="30" cy="8" r="5" fill="#8e6cc8" /><circle cx="24" cy="16" r="4" fill="#8e6cc8" /><circle cx="36" cy="16" r="4" fill="#8e6cc8" />
        </g>
      )}
    </svg>
  )
}

function PetakKosongSvg() {
  return (
    <svg className="mb45-petak-kosong-ikon" viewBox="0 0 60 44" aria-hidden="true">
      <ellipse cx="30" cy="32" rx="22" ry="9" fill="#54381f" />
      <ellipse cx="30" cy="29" rx="15" ry="6" fill="#2f2013" />
      <path d="M30 12 v14 M23 19 h14" stroke="#ffe89a" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

function AlatSvg({ id }: { id: 'kasgot' | 'mulsa' }) {
  return id === 'kasgot' ? (
    <svg className="mb45-alat-ikon" viewBox="0 0 60 60" aria-hidden="true">
      <path d="M16 22 C12 38 16 52 30 52 C44 52 48 38 44 22 Z" fill="#8c5a3b" stroke="#54381f" strokeWidth="3" />
      <path d="M20 22 Q30 12 40 22" fill="none" stroke="#54381f" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="30" cy="38" rx="10" ry="7" fill="#54381f" />
      <circle cx="25" cy="35" r="2.5" fill="#f3dfba" /><circle cx="34" cy="40" r="2.5" fill="#f3dfba" />
    </svg>
  ) : (
    <svg className="mb45-alat-ikon" viewBox="0 0 60 60" aria-hidden="true">
      <path d="M12 44 Q10 24 30 14 Q34 34 22 46 Z" fill="#c98a2e" stroke="#8a5a1e" strokeWidth="2.5" />
      <path d="M48 44 Q50 24 30 14 Q26 34 38 46 Z" fill="#a9711f" stroke="#8a5a1e" strokeWidth="2.5" />
      <path d="M16 50 Q30 40 44 50 L40 56 L20 56 Z" fill="#7a5636" />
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

export function Bab4Kebun({ onExit, onSelesai }: { onExit: () => void; onSelesai: (hasil: 'selesai' | 'ditolak') => void }) {
  const { save, dispatch } = useCampaign()
  const [ceritaAwalBab] = useState(() => save.ceritaBaru)
  const keputusanBab3 = ceritaAwalBab?.pilihan?.['bab3-keputusan']
  const singgungan =
    keputusanBab3 === 'beresin'
      ? 'Jadwal setor Pos Maggot jalan terus, kasgotnya tercatat rapi.'
      : keputusanBab3 === 'pintas'
        ? 'Maggot pinjaman sudah pulang. Kasgot yang ini hasil maggot kita sendiri.'
        : keputusanBab3 === 'nanti'
          ? 'Pos Maggot kemarin dibiarkan menumpuk, kasgotnya jadi sedikit. Kita bagi yang ada.'
          : 'Sesudah Pos Maggot, sekarang kebun yang memanggil.'
  const nama = save.nickname?.trim() ? save.nickname.trim() : 'Kamu'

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
    (ceritaAwalBab?.babSelesai ?? []).includes(4) || (ceritaAwalBab?.hadiahBab ?? []).includes(4)
  const [riwayat, setRiwayat] = useState<Baris[]>([])
  // Petunjuk lanjut hanya tampil tiga baris pertama dialog sesi ini
  // (pemain ulang tidak perlu diajari lagi), sesudahnya panah saja.
  const [lanjutDialogKe, setLanjutDialogKe] = useState(pernahSelesaiBab ? 3 : 0)
  const sudahDibaca = useRef<Set<string>>(new Set())

  const [ajak, setAjak] = useState<Ajak>('sendiri')
  const [keputusan, setKeputusan] = useState<Keputusan>('nanti')
  const [plastik, setPlastik] = useState<Plastik>('dengar')
  const [papanKetuk, setPapanKetuk] = useState(0)
  const [hariRawat, setHariRawat] = useState<string | null>(null)
  const terkirim = useRef(false)

  // mini-game strategi petak
  const [langkah, setLangkah] = useState<LangkahMini>('tata')
  const [tanaman, setTanaman] = useState<Record<number, string>>({})
  const [bibitDipilih, setBibitDipilih] = useState<string | null>(null)
  const [kasgotDi, setKasgotDi] = useState<Set<number>>(new Set())
  const [mulsaDi, setMulsaDi] = useState<Set<number>>(new Set())
  const [alat, setAlat] = useState<'kasgot' | 'mulsa'>('kasgot')
  const [waktu, setWaktu] = useState<WaktuSiram | null>(null)
  const [hasil, setHasil] = useState<HasilPetak[]>([])
  const [skorPercobaan, setSkorPercobaan] = useState(0)
  const [skorTerbaik, setSkorTerbaik] = useState(0)
  const [toast, setToast] = useState<Baris>({
    siapa: 'Pak Kebun',
    teks: 'Pilih bibit, lalu ketuk petak tempat menanamnya.',
  })
  const [streakCocok, setStreakCocok] = useState(0)
  const [ulat, setUlat] = useState(0)
  const [mulsaEkstra, setMulsaEkstra] = useState(0)
  const [momenDiabadikan, setMomenDiabadikan] = useState(false)

  const avatarHtml = useMemo(
    () => svgAvatar(normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin), save.jenisKelamin),
    [save.penampilan, save.kostumDipakai, save.jenisKelamin],
  )

  const bertahan = hasil.filter((h) => h.status !== 'layu').length

  const naskah: Baris[] | null = useMemo(() => {
    switch (fase) {
      case 'pembuka': return naskahPembuka(nama, singgungan)
      case 'reaksiAjak': return naskahReaksiAjak(ajak, nama)
      case 'lompatan': return naskahLompatan(bertahan, nama)
      case 'reaksiKeputusan': return naskahReaksiKeputusan(keputusan, ajak, nama)
      case 'plastikAwal': return naskahPlastikAwal(nama)
      case 'reaksiPlastik': return naskahReaksiPlastik(plastik, nama)
      case 'penutup': return naskahPenutup(nama, keputusan)
      default: return null
    }
  }, [fase, nama, singgungan, ajak, keputusan, plastik, bertahan])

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
      case 'lompatan': keFase('pilihKeputusan'); break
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
  const bibitDiPetak = (petakId: number): Bibit | null =>
    BIBIT.find((b) => b.id === tanaman[petakId]) ?? null
  const tertanam = Object.keys(tanaman).length
  const kasgotTotal = KASGOT_TOTAL + (ajak === 'sekutu' ? 1 : 0)
  const kasgotSisa = kasgotTotal - kasgotDi.size
  const mulsaSisa = MULSA_TOTAL + mulsaEkstra - mulsaDi.size

  const ketukBibit = (bibit: Bibit) => {
    if (jeda) return
    klik()
    if (Object.values(tanaman).includes(bibit.id)) {
      setToast({ siapa: 'Magi', teks: `${bibit.nama} sudah tertanam. Ketuk petaknya kalau mau dipindah.` })
      return
    }
    setBibitDipilih((kini) => (kini === bibit.id ? null : bibit.id))
    setToast({
      siapa: 'Pak Kebun',
      teks: `${bibit.nama} suka tempat ${bibit.suka}. Ketuk petak untuk menanamnya.`,
    })
  }

  const ketukPetakTata = (petakId: number) => {
    if (jeda) return
    const penghuni = bibitDiPetak(petakId)
    if (penghuni && !bibitDipilih) {
      klik()
      setTanaman((t) => {
        const baru = { ...t }
        delete baru[petakId]
        return baru
      })
      setBibitDipilih(penghuni.id)
      setToast({ siapa: 'Magi', teks: `${penghuni.nama} dicabut pelan-pelan. Mau dipindah ke mana?` })
      return
    }
    if (!bibitDipilih) {
      klik()
      setToast({ siapa: 'Pak Kebun', teks: 'Pilih bibitnya dulu di baki atas, baru ketuk petak.' })
      return
    }
    const bibit = BIBIT.find((b) => b.id === bibitDipilih) as Bibit
    plop()
    setTanaman((t) => {
      const baru = { ...t }
      for (const kunci of Object.keys(baru)) {
        if (baru[Number(kunci)] === bibit.id) delete baru[Number(kunci)]
      }
      baru[petakId] = bibit.id
      return baru
    })
    setBibitDipilih(null)
    const zona = PETAK[petakId].zona
    if (bibit.suka === zona) {
      const streakBaru = streakCocok + 1
      setStreakCocok(streakBaru)
      benar(streakBaru)
      tumbuh()
      if (streakBaru >= 3) rayakan('#7fb069', `Cocok ${streakBaru} beruntun!`, 50, 50)
    } else {
      setStreakCocok(0)
    }
    setToast({
      siapa: ajak === 'sekutu' ? 'Pak Kebun' : 'Magi',
      teks:
        bibit.suka === zona
          ? `${bibit.nama} di petak ${zona}. Kelihatannya betah di situ.`
          : `${bibit.nama} di petak ${zona}. Hmm, dia sukanya ${bibit.suka}.`,
    })
  }

  const ketukPetakRawat = (petakId: number) => {
    if (jeda) return
    const bibit = bibitDiPetak(petakId)
    if (!bibit) return
    const kumpulan = alat === 'kasgot' ? kasgotDi : mulsaDi
    const sisa = alat === 'kasgot' ? kasgotSisa : mulsaSisa
    const atur = alat === 'kasgot' ? setKasgotDi : setMulsaDi
    if (kumpulan.has(petakId)) {
      klik()
      atur((s) => {
        const baru = new Set(s)
        baru.delete(petakId)
        return baru
      })
      setToast({ siapa: 'Magi', teks: `${alat === 'kasgot' ? 'Kasgot' : 'Mulsa'} di ${bibit.nama} diambil lagi.` })
      return
    }
    if (sisa <= 0) {
      klik()
      setToast({
        siapa: 'Magi',
        teks: alat === 'kasgot' ? 'Kasgotnya habis. Ambil dari petak lain kalau mau memindah.' : 'Mulsanya habis. Ambil dari petak lain kalau mau memindah.',
      })
      return
    }
    plop()
    atur((s) => new Set(s).add(petakId))
    setToast({
      siapa: ajak === 'sekutu' ? 'Pak Kebun' : 'Magi',
      teks:
        alat === 'kasgot'
          ? `Kasgot untuk ${bibit.nama}. Pupuk dari pos maggot, tanahnya jadi subur.`
          : `Mulsa daun kering di ${bibit.nama}. Tanahnya lembap lebih lama.`,
    })
  }

  const keLangkah = (berikut: LangkahMini) => {
    klik()
    setLangkah(berikut)
    if (berikut === 'rawat') {
      setUlat(3)
      guncangAkar()
      setToast({
        siapa: 'Magi',
        teks: 'Kasgot dan mulsa terbatas. Eh, ada ulat di daun. Ketuk tombolnya tiga kali untuk memindahkannya pelan-pelan.',
      })
    } else if (berikut === 'siram') {
      setToast({
        siapa: ajak === 'sekutu' ? 'Pak Kebun' : 'Magi',
        teks:
          ajak === 'sekutu'
            ? 'Yang kutandai haus itu yang kepanasan tanpa mulsa. Siram kapan enaknya?'
            : 'Kapan waktu menyiram yang paling enak untuk tanaman?',
      })
    }
  }

  const lihatDuaMinggu = () => {
    if (!waktu || jeda) return
    siram()
    plop()
    const hasilBaru = PETAK.map((petak) =>
      nilaiPetak(
        petak,
        bibitDiPetak(petak.id) as Bibit,
        kasgotDi.has(petak.id),
        mulsaDi.has(petak.id),
        waktu,
      ),
    )
    const cocok = PETAK.filter((p) => (bibitDiPetak(p.id) as Bibit).suka === p.zona).length
    const mulsaPanas = PETAK.filter((p) => p.zona === 'panas' && mulsaDi.has(p.id)).length
    // dasar selesai 10, tempat kesukaan sampai +6, perawatan sampai +2,
    // waktu siram tepat +2; dijepit 10-20.
    const skor = Math.max(
      10,
      Math.min(
        20,
        10 + cocok + (kasgotDi.size >= 3 ? 1 : 0) + (mulsaPanas >= 2 ? 1 : 0) + (waktu !== 'siang' ? 2 : 0),
      ),
    )
    setHasil(hasilBaru)
    setSkorPercobaan(skor)
    setSkorTerbaik((s) => Math.max(s, skor))
    setLangkah('hasilMini')
    panen()
    getarAman([30, 40, 60])
    rayakan('#7fb069', hasilBaru.every((h) => h.status !== 'layu') ? 'Semua tanaman bertahan!' : 'Kebun dua minggu kemudian')
    setToast({ siapa: 'Magi', teks: 'Dua minggu kemudian... ini hasil kebunmu!' })
  }

  const ulangMini = () => {
    klik()
    setTanaman({})
    setBibitDipilih(null)
    setKasgotDi(new Set())
    setMulsaDi(new Set())
    setAlat('kasgot')
    setWaktu(null)
    setHasil([])
    setStreakCocok(0)
    setUlat(0)
    setMulsaEkstra(0)
    setLangkah('tata')
    setToast({ siapa: 'Pak Kebun', teks: 'Sekali lagi. Hasil terbaikmu yang dipakai.' })
  }

  // ---------------------------------------------------------- hasil ----
  const pratinjau = pratinjauHasilBab(ceritaAwalBab, 4, {
    sendiri: ajak === 'sendiri',
    keputusan,
    skorMiniSesi: skorTerbaik,
  })
  const deltaKeputusan = pratinjau.deltaKeputusan
  const hijauAwal = pratinjau.aspekAwal
  const hijauAkhir = pratinjau.aspekAkhir

  const selesaiBab = () => {
    if (terkirim.current) return
    terkirim.current = true
    klik()
    const pilihan = { ajak, keputusan, plastik, skorMini: skorTerbaik }
    // S1: periksa penerimaan logika inti dulu; yang ditolak tidak
    // diumumkan selesai.
    const diterima = save.ceritaBaru
      ? terapkanBabUmum(save.ceritaBaru, 4, pilihan).diterima
      : false
    if (diterima) dispatch({ type: 'SELESAI_BAB_BARU', bab: 4, pilihan })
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
  const faseSesudahMini: Fase[] = ['lompatan', 'pilihKeputusan', 'langkahBeresin', 'reaksiKeputusan', 'plastikAwal', 'pilihPlastik', 'reaksiPlastik', 'penutup', 'hasil']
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
  const sesudahKeputusan = ['reaksiKeputusan', 'plastikAwal', 'pilihPlastik', 'reaksiPlastik', 'penutup', 'hasil'].includes(fase)
  const tampilPapan = keputusan === 'beresin' && (fase === 'langkahBeresin' || sesudahKeputusan)
  const tampilPot = keputusan === 'pintas' && sesudahKeputusan
  const tampilKering = keputusan === 'nanti' && sesudahKeputusan
  const pinTampil = keputusan === 'beresin' && sesudahKeputusan

  const npcTampil: { nama: string; baju: string; rambut: string; kulit?: string; topi?: boolean }[] = (() => {
    switch (fase) {
      case 'pembuka':
      case 'pilihAjak':
      case 'reaksiAjak':
      case 'lompatan':
      case 'pilihKeputusan':
      case 'langkahBeresin':
      case 'reaksiKeputusan':
        return [npcAdegan('Pak Kebun', { topi: true })]
      case 'plastikAwal':
      case 'pilihPlastik':
      case 'reaksiPlastik':
        return [npcAdegan('Pak Plastik')]
      case 'penutup':
      case 'hasil':
        return ajak === 'sekutu' ? [npcAdegan('Pak Kebun', { topi: true })] : []
      default:
        return []
    }
  })()
  const magiTampil = !['sampul', 'mini'].includes(fase)

  const pembicaraDiPanggung =
    !!barisKini &&
    (barisKini.siapa === nama || barisKini.siapa === 'Magi' || npcTampil.some((n) => n.nama === barisKini.siapa))

  const avatarPemain = (besar = false) => (
    <div className={besar ? 'mb-tokoh' : kelasTokohBicara(nama, barisKini?.siapa, pembicaraDiPanggung)}>
      <div className={`mb-avatar-wadah${besar ? ' mb-avatar-besar' : ''}`} style={{ filter: 'drop-shadow(0 4px 6px rgba(22,50,79,0.35))' }}>
        <PixelAvatar nama={namaSpritePemain(save.jenisKelamin, normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin).hijab)} tinggi={160} jalan lapisan={normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin)} ekspresi={fase === 'hasil' ? 'berhasil' : 'semangat'} />
        {pinTampil && (
          <span className="mb-pin-tas" aria-label="Pin kenangan">
            {pratinjau.pinAkhir}
          </span>
        )}
      </div>
      <span className="mb-tokoh-nama">{nama === 'Kamu' ? 'Kamu' : `Kamu • ${nama}`}</span>
      <DeretPin jumlah={pinTampil ? pratinjau.pinAkhir : (ceritaAwalBab?.pin.length ?? 0)} />
    </div>
  )

  const panggung = (
    <div className={`mb-panggung mb-kebun-pagi${fase === 'sampul' ? ' mb45-fase-sampul' : ''}${fase === 'hasil' ? ' mb45-fase-hasil' : ''}${naskah && barisKini && !jeda ? ' mb-panggung-zona-dialog' : ''}${fase.startsWith('pilih') ? ' mb-dekor-berhenti' : ''}`} onPointerDown={ketukPanggungDialog}>
      <div className="mb-langit-dekor" aria-hidden="true">
        <div className="mb-kebun-matahari" />
        <div className="mb-awan" style={{ top: 26, left: '8%' }} />
        <div className="mb-awan" style={{ top: 64, left: '38%', width: 88 }} />
      </div>
      <div className="mb-kebun-pohon" aria-hidden="true">
        <PohonSvg />
      </div>
      <div className="mb-kebun-tanah" aria-hidden="true" />
      {fase !== 'sampul' && !tampilKering && <div className="mb-kebun-petak-latar" aria-hidden="true" />}
      {tampilKering && <div className="mb-kebun-kering" aria-hidden="true" />}
      {tampilPapan && (
        <div className="mb-kebun-papan" aria-hidden="true">
          Jadwal Rawat Kebun
          <br />
          {hariRawat ? `Kelasmu: ${hariRawat}` : 'per kelas, bergantian'}
        </div>
      )}
      {tampilPot && (
        <div className="mb-kebun-pot-baris" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <span className="mb-kebun-pot" key={i}>
              <PotSvg />
            </span>
          ))}
        </div>
      )}

      {fase === 'sampul' ? (
        <div className="mb-sampul">
          <LatarSampul jenis="kebun" />
          <span className="mb-sampul-bab">Bab 4</span>
          <h1 className="mb-sampul-judul">Yang Ditanam, Yang Dirawat</h1>
          <p className="mb-sampul-tugas">Tata bibit di kebun supaya bertahan sampai penilaian.</p>
          {pernahSelesaiBab && (
            <p style={{ fontWeight: 700, fontSize: 13, margin: '2px 0 8px' }}>
              Kamu sudah pernah menyelesaikan bab ini. Dialog bisa dilewati, mini-game bisa dikejar skor terbaiknya.
            </p>
          )}
          {avatarPemain(true)}
          <button type="button" className="mb-btn-utama" onClick={() => { klik(); keFase('pembuka') }}>
            Mulai
          </button>
          <button type="button" className="mb-btn-kecil" onClick={keluar}>
            Keluar
          </button>
        </div>
      ) : fase === 'hasil' ? (
        <div className="mb-panel mb45-panel-hasil" role="status">
          <h2>Bab 4 selesai</h2>
          <p>Hijau kebun sekolah</p>
          <p className="mb-angka-besar">
            {hijauAwal} → {hijauAkhir}
          </p>
          <div className="mb-bar-aspek" aria-hidden="true">
            <div className="mb-bar-isi" style={{ width: `${hijauAkhir}%` }} />
          </div>
          <p>
            Strategi petak +{pratinjau.skorMiniTerbaik}, keputusanmu {deltaKeputusan >= 0 ? `+${deltaKeputusan}` : deltaKeputusan}.
          </p>
          {keputusan === 'beresin' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">{pratinjau.pinAkhir}</span>
              Pin kenangan terpasang di tasmu. Jadwal rawat per kelas sudah ditempel di papan kebun.
            </div>
          )}
          {keputusan === 'pintas' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">~</span>
              Pot-pot jadi berjajar rapi untuk penilai. Petak kebunnya masih menunggu dirawat.
            </div>
          )}
          {keputusan === 'nanti' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">~</span>
              Tanah petak mengering dan daun mulai layu. Merawat belakangan ternyata tetap harus dibayar.
            </div>
          )}
          {ajak === 'sekutu' ? (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">P</span>
              Pak Kebun jadi sekutumu. Ia menandai tanaman haus dan mengingatkan jadwal rawat.
            </div>
          ) : (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">P</span>
              Pak Kebun menyapa biasa saja dari dekat pohon. Ia tidak ikut menandai yang haus kali ini.
            </div>
          )}
          <div className="mb-baris-hasil">
            <span className="mb-ikon-bulat">K</span>
            {teksHadiahBab(pratinjau)}
          </div>
          {keputusan === 'beresin' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">L</span>
              Lencana kebiasaan nyata terbuka: siram atau rawat satu tanaman di sekolah atau rumah hari ini.
            </div>
          )}
          <div className="mb-panel-aksi">
            <button
              type="button"
              className="mb-btn-biru"
              disabled={momenDiabadikan}
              onClick={() => {
                setMomenDiabadikan(true)
                panen()
                getarAman([25, 35, 25])
                rayakan('#7fb069', 'Momen kebun diabadikan')
              }}
            >
              {momenDiabadikan ? 'Momen diabadikan: petak hijau pertama' : 'Abadikan momen kebun ini'}
            </button>
          </div>
          <div className="mb-panel-aksi">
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
          {magiTampil && (
            <div className={kelasTokohBicara('Magi', barisKini?.siapa, pembicaraDiPanggung)}>
              <div className="mb-npc-wadah mb-sampul-magi">
                <MagiSvg kondisi={pinTampil ? 'mekar' : keputusan === 'nanti' && fase === 'penutup' ? 'lemas' : 'biasa'} />
              </div>
              <span className="mb-tokoh-nama">Magi</span>
            </div>
          )}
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
            Ajak Pak Kebun
            <small>Ia bisa menandai tanaman yang kehausan.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setAjak('sendiri'); keFase('reaksiAjak') }} onClick={(e) => { if (e.detail === 0) { klik(); setAjak('sendiri'); keFase('reaksiAjak') } }}>
            Kerjakan sendiri
            <small>Lebih cepat terasa, tanpa penanda tanaman haus.{pratinjau.sudahPernahHadiah ? ' Hadiah bab sudah pernah diterima, tidak ada Koin Daun tambahan.' : ` Selesai pertama kali sendiri: +${HADIAH_DAUN_SENDIRI_BAB_BARU} Koin Daun.`}</small>
          </button>
        </div>
      )
    }
    if (fase === 'pilihKeputusan') {
      return (
        <div className="mb-pilihan-baris" role="group" aria-label="Keputusan kunci">
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('beresin'); keFase('langkahBeresin') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('beresin'); keFase('langkahBeresin') } }}>
            Beresin sungguhan
            <small>Buat jadwal rawat kebun per kelas.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('pintas'); keFase('reaksiKeputusan') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('pintas'); keFase('reaksiKeputusan') } }}>
            Jalan pintas
            <small>Beli pot jadi sehari sebelum penilaian.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('nanti'); keFase('reaksiKeputusan') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('nanti'); keFase('reaksiKeputusan') } }}>
            Nanti saja
            <small>Tanam dulu, merawatnya belakangan.</small>
          </button>
        </div>
      )
    }
    if (fase === 'langkahBeresin') {
      const papanBeres = papanKetuk >= 3
      return (
        <div className="mb-langkah">
          <p className="mb-langkah-judul">Langkah ekstra: pasang papan jadwal rawat di kebun.</p>
          <button
            type="button"
            className="mb-pilihan"
            disabled={papanBeres}
            onClick={() => { klik(); setPapanKetuk((n) => Math.min(3, n + 1)) }}
          >
            {papanBeres ? 'Papan jadwal terpasang' : `Ketuk untuk memasang papan (${papanKetuk}/3)`}
            <small>Tiap kelas kebagian hari menyiram dan mengecek tanaman.</small>
          </button>
          <p className="mb-langkah-judul">Kelasmu kebagian rawat hari apa?</p>
          <div className="mb-hari-baris" role="group" aria-label="Hari rawat kelas">
            {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'].map((hari) => (
              <button
                key={hari}
                type="button"
                className={`mb-hari${hariRawat === hari ? ' mb-dipilih' : ''}`}
                aria-pressed={hariRawat === hari}
                onClick={() => { klik(); setHariRawat(hari) }}
              >
                {hari}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="mb-btn-utama"
            disabled={!papanBeres || !hariRawat}
            style={{ opacity: !papanBeres || !hariRawat ? 0.55 : 1 }}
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
            <small>Tanya kenapa ia berhenti merawat pohonnya.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setPlastik('ceramah'); keFase('reaksiPlastik') }} onClick={(e) => { if (e.detail === 0) { klik(); setPlastik('ceramah'); keFase('reaksiPlastik') } }}>
            Ceramahi
            <small>Jelaskan pentingnya merawat pohon.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setPlastik('tawa'); keFase('reaksiPlastik') }} onClick={(e) => { if (e.detail === 0) { klik(); setPlastik('tawa'); keFase('reaksiPlastik') } }}>
            Ikut menertawakan
            <small>Menyiram pohon tiap pagi memang kurang kerjaan.</small>
          </button>
        </div>
      )
    }
    return null
  })()

  const petakTampil = (petak: { id: number; zona: Zona }) => {
    const bibit = bibitDiPetak(petak.id)
    const hasilPetak = hasil.find((h) => h.petakId === petak.id)
    const haus =
      ajak === 'sekutu' &&
      langkah !== 'tata' &&
      langkah !== 'hasilMini' &&
      petak.zona === 'panas' &&
      !mulsaDi.has(petak.id) &&
      !!bibit
    const isi = (
      <>
        {bibit ? (
          <TunasSvg
            status={langkah === 'hasilMini' ? hasilPetak?.status : undefined}
            kelas={`mb45-tunas${langkah === 'hasilMini' ? (hasilPetak?.status === 'subur' ? ' mb45-besar' : hasilPetak?.status === 'bertahan' ? ' mb45-sedang' : ' mb45-kecil') : ''}`}
          />
        ) : (
          <><PetakKosongSvg /><span className="mb45-petak-kosong">petak kosong</span></>
        )}
        <span className="mb45-petak-nama">{bibit ? bibit.nama : ' '}</span>
        <span className="mb45-chip-baris">
          {kasgotDi.has(petak.id) && <span className="mb45-chip mb45-chip-kasgot">kasgot</span>}
          {mulsaDi.has(petak.id) && <span className="mb45-chip mb45-chip-mulsa">mulsa</span>}
          {haus && <span className="mb45-chip mb45-chip-haus">haus</span>}
          {langkah === 'hasilMini' && hasilPetak && (
            <span className="mb45-chip mb45-chip-status">{hasilPetak.status}</span>
          )}
        </span>
      </>
    )
    if (langkah === 'hasilMini') {
      return (
        <div key={petak.id} className={`mb45-petak mb45-${petak.zona}`} role="img" aria-label={`${bibit?.nama ?? 'Petak kosong'}: ${hasilPetak?.status ?? ''}, ${hasilPetak?.keterangan ?? ''}`}>
          {isi}
        </div>
      )
    }
    return (
      <button
        key={petak.id}
        type="button"
        className={`mb45-petak mb45-${petak.zona}`}
        aria-label={
          langkah === 'tata'
            ? `Petak ${petak.zona}${bibit ? ` berisi ${bibit.nama}` : ' kosong'}`
            : `Petak ${petak.zona} berisi ${bibit?.nama ?? ''}${haus ? ', ditandai haus' : ''}`
        }
        onClick={() => (langkah === 'tata' ? ketukPetakTata(petak.id) : ketukPetakRawat(petak.id))}
      >
        {isi}
      </button>
    )
  }

  const gridPetak = (
    <>
      <div className="mb45-zona-label">Baris teduh, di bawah pohon</div>
      <div className="mb45-petak-grid">{PETAK.filter((p) => p.zona === 'teduh').map(petakTampil)}</div>
      <div className="mb45-zona-label">Baris panas, kena matahari</div>
      <div className="mb45-petak-grid">{PETAK.filter((p) => p.zona === 'panas').map(petakTampil)}</div>
    </>
  )

  const areaMini = fase === 'mini' && (
    <div className="mb-mini mb45-mini-hijau">
      <div className="mb-mini-info">
        <span>Strategi petak kebun</span>
        <span className="mb-mini-skor">Tertanam {tertanam}/6</span>
      </div>
      <div className="mb45-langkah" aria-hidden="true">
        {(
          [
            ['tata', '1 · Tata bibit'],
            ['rawat', '2 · Kasgot + mulsa'],
            ['siram', '3 · Waktu siram'],
            ['hasilMini', '2 minggu lagi'],
          ] as [LangkahMini, string][]
        ).map(([id, label]) => {
          const urutan: LangkahMini[] = ['tata', 'rawat', 'siram', 'hasilMini']
          const posisi = urutan.indexOf(langkah)
          const posisiChip = urutan.indexOf(id)
          return (
            <span
              key={id}
              className={`mb45-langkah-chip${id === langkah ? ' mb-aktif' : posisiChip < posisi ? ' mb-selesai' : ''}`}
            >
              {label}
            </span>
          )
        })}
      </div>
      <div className="mb-toast" role="status">
        <b>{toast.siapa}: </b>
        {toast.teks}
      </div>

      {langkah === 'tata' && (
        <>
          <p className="mb45-judul-langkah">Tata enam bibit di petaknya</p>
          <div className="mb45-tray" role="group" aria-label="Baki bibit">
            {BIBIT.map((bibit) => {
              const sudah = Object.values(tanaman).includes(bibit.id)
              return (
                <button
                  key={bibit.id}
                  type="button"
                  className={`mb45-bibit${bibitDipilih === bibit.id ? ' mb-dipilih' : ''}${sudah ? ' mb-sudah-tanam' : ''}`}
                  aria-pressed={bibitDipilih === bibit.id}
                  aria-label={`Bibit ${bibit.nama}, suka ${bibit.suka}${sudah ? ', sudah tertanam' : ''}`}
                  onClick={() => ketukBibit(bibit)}
                >
                  <BibitSvg id={bibit.id} />
                  {bibit.nama}
                  <small className={bibit.suka === 'teduh' ? 'mb45-suka-teduh' : 'mb45-suka-panas'}>
                    suka {bibit.suka}
                  </small>
                </button>
              )
            })}
          </div>
          {gridPetak}
          <p className="mb45-petunjuk-teks">
            Ketuk bibit lalu ketuk petak. Ketuk petak berisi untuk memindahkan tanamannya.
          </p>
          <button
            type="button"
            className="mb-btn-utama mb45-btn-lebar mb45-lanjut-sticky"
            disabled={tertanam < 6}
            onClick={() => keLangkah('rawat')}
          >
            {tertanam < 6 ? `Tanam dulu keenam bibit (${tertanam}/6)` : 'Selesai menata, lanjut merawat'}
          </button>
        </>
      )}

      {langkah === 'rawat' && (
        <>
          <p className="mb45-judul-langkah">Bagi kasgot dan mulsa</p>
          <div className="mb45-alat-baris" role="group" aria-label="Pilih bahan perawatan">
            <button
              type="button"
              className={`mb45-alat${alat === 'kasgot' ? ' mb-aktif' : ''}`}
              aria-pressed={alat === 'kasgot'}
              onClick={() => { klik(); setAlat('kasgot') }}
            >
              <AlatSvg id="kasgot" />
              <span>Kasgot · sisa {kasgotSisa}
              <small>Pupuk dari pos maggot Bab 3, menyuburkan tanah.</small></span>
            </button>
            <button
              type="button"
              className={`mb45-alat${alat === 'mulsa' ? ' mb-aktif' : ''}`}
              aria-pressed={alat === 'mulsa'}
              onClick={() => { klik(); setAlat('mulsa') }}
            >
              <AlatSvg id="mulsa" />
              <span>Mulsa · sisa {mulsaSisa}
              <small>Daun kering penutup tanah, menjaga lembap.</small></span>
            </button>
          </div>
          {gridPetak}
          <p className="mb45-petunjuk-teks">
            Pilih bahan, lalu ketuk petak untuk memberi. Ketuk lagi untuk mengambilnya kembali.
            {ajak === 'sekutu' ? ' Tanda haus dari Pak Kebun: tanaman panas tanpa mulsa.' : ''}
          </p>
          {ulat > 0 && (
            <button
              type="button"
              className="mb-btn-biru"
              onClick={() => {
                const sisaUlat = ulat - 1
                setUlat(sisaUlat)
                benar(3 - sisaUlat)
                getarAman(25)
                if (sisaUlat === 0) {
                  setMulsaEkstra(1)
                  rayakan('#7fb069', 'Ulat pindah, mulsa bonus +1', 50, 50)
                  setToast({ siapa: 'Pak Kebun', teks: 'Ulatnya pindah ke daun liar. Ini mulsa bonus segenggam.' })
                } else {
                  setToast({ siapa: 'Magi', teks: `Ulatnya bergerak. Tinggal ${sisaUlat} ketukan lagi, pelan-pelan saja.` })
                }
              }}
            >
              Pindahkan ulat pelan-pelan ({3 - ulat}/3)
            </button>
          )}
          <button type="button" className="mb-btn-utama mb45-btn-lebar mb45-lanjut-sticky" onClick={() => keLangkah('siram')}>
            Lanjut ke waktu siram
          </button>
        </>
      )}

      {langkah === 'siram' && (
        <>
          <p className="mb45-judul-langkah">Siramnya kapan?</p>
          {gridPetak}
          <div className="mb45-waktu-baris" role="group" aria-label="Pilih waktu siram">
            <button
              type="button"
              className={`mb45-waktu mb45-pagi${waktu === 'pagi' ? ' mb-dipilih' : ''}`}
              aria-pressed={waktu === 'pagi'}
              onClick={() => { klik(); setWaktu('pagi'); setToast({ siapa: 'Magi', teks: 'Pagi masih sejuk. Air sempat meresap sebelum panas.' }) }}
            >
              Pagi
              <small>sebelum matahari tinggi</small>
            </button>
            <button
              type="button"
              className={`mb45-waktu mb45-siang${waktu === 'siang' ? ' mb-dipilih' : ''}`}
              aria-pressed={waktu === 'siang'}
              onClick={() => { klik(); setWaktu('siang'); setToast({ siapa: 'Magi', teks: 'Siang terik. Airnya cepat menguap, daun ikut lemas.' }) }}
            >
              Siang
              <small>matahari lagi terik-teriknya</small>
            </button>
            <button
              type="button"
              className={`mb45-waktu mb45-sore${waktu === 'sore' ? ' mb-dipilih' : ''}`}
              aria-pressed={waktu === 'sore'}
              onClick={() => { klik(); setWaktu('sore'); setToast({ siapa: 'Magi', teks: 'Sore sudah teduh. Tanah lembap sampai malam.' }) }}
            >
              Sore
              <small>matahari mulai turun</small>
            </button>
          </div>
          <button
            type="button"
            className="mb-btn-utama mb45-btn-lebar mb45-lanjut-sticky"
            disabled={!waktu}
            onClick={lihatDuaMinggu}
          >
            {waktu ? 'Lihat kebun 2 minggu lagi' : 'Pilih waktu siram dulu'}
          </button>
        </>
      )}

      {langkah === 'hasilMini' && (
        <>
          <p className="mb45-judul-langkah">Dua minggu kemudian</p>
          {gridPetak}
          <div className="mb-panel" style={{ margin: 0 }}>
            <h2>{bertahan} dari 6 tanaman bertahan</h2>
            <p>
              Skor percobaan ini <b>{skorPercobaan}</b> dari 20. Skor terbaikmu <b>{pratinjau.skorMiniTerbaik}</b>.
              {hasil.every((h) => h.status === 'subur')
                ? ' Target bonus tercapai: semua petak subur.'
                : ' Target bonus: buat semua petak subur.'}
            </p>
            <p>
              {hasil
                .filter((h) => h.status === 'layu')
                .map((h) => `${h.bibit.nama} layu, ${h.keterangan}.`)
                .join(' ') || 'Tidak ada yang layu. Kebunnya hijau semua.'}
            </p>
            <p>Boleh diulang menata untuk hasil terbaik.</p>
            <div className="mb-panel-aksi mb45-aksi-sticky">
              <button type="button" className="mb-btn-utama" onClick={() => { klik(); keFase('lompatan') }}>
                Lanjut
              </button>
              <button type="button" className="mb-btn-biru" onClick={ulangMini}>
                Ulangi menata petak
              </button>
            </div>
          </div>
        </>
      )}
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
          <span className="mb-topbar-judul">Bab 4 · Yang Ditanam, Yang Dirawat</span>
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
