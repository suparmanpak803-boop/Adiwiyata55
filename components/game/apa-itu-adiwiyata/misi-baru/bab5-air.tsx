'use client'

// Bab 5 cerita baru: Detektif Tetes (Fase 3 Bagian C).
// Biru muda bening: ajak Sinta (menandai titik cek yang terlewat) atau
// sendiri, mini-game detektif di toilet + tempat wudu + taman (interior
// SVG sederhana), cek keran, baca meteran saat semua keran tertutup tapi
// jarum tetap jalan, temukan sumber bocor. Skor mini 10-20 (dasar
// selesai 10). Keputusan kunci 3 jalan, kilas balik Pak Plastik yang
// dulu kampanye hemat air lalu ditertawakan, penutup. Konteks wudu,
// toren, dan musim kemarau. Progres pilihan hanya hidup di sesi bab;
// penyelesaian dikirim sekali lewat dispatch SELESAI_BAB_BARU bab 5
// saat tombol Selesai ditekan.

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
import { klik, plop, benar, salah, koin } from '../suara'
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
  | 'temuan'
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
type Lokasi = 'toilet' | 'wudu' | 'taman' | 'meteran'
type LangkahMini = 'jelajah' | 'dugaan' | 'hasilMini'

// ------------------------------------------------------------- naskah ----
// Balon maksimal 2 baris: tiap baris pendek dengan sengaja.

function naskahPembuka(nama: string, singgungan: string): Baris[] {
  return [
    { siapa: 'Magi', teks: singgungan },
    { siapa: 'Sinta', teks: 'Toren kosong lagi kemarin sore. Padahal pagi masih penuh.' },
    { siapa: nama, teks: 'Musim kemarau begini, air memang cepat habis.' },
    { siapa: 'Sinta', teks: 'Tapi secepat itu? Teman-teman sampai antre wudu lama.' },
    { siapa: 'Magi', teks: 'Aku dengar bunyi tes... tes... dari arah tempat wudu.' },
    { siapa: 'Sinta', teks: 'Mau kubantu? Aku tandai titik yang belum dicek.' },
  ]
}

function naskahReaksiAjak(ajak: Ajak, nama: string): Baris[] {
  if (ajak === 'sekutu') {
    return [
      { siapa: nama, teks: 'Bantu ya, Sinta. Catatanmu pasti rapi.' },
      { siapa: 'Sinta', teks: 'Siap. Titik belum dicek kutandai kuning, dugaan yang mustahil kucoret dari catatan.' },
    ]
  }
  return [
    { siapa: nama, teks: 'Aku coba sendiri dulu. Kamu masuk kelas saja.' },
    { siapa: 'Magi', teks: 'Sendiri itu cepat. Tapi titik ceknya tidak ada yang menandai.' },
  ]
}

function naskahTemuan(nama: string): Baris[] {
  return [
    { siapa: nama, teks: 'Ketemu. Pipa di belakang bak wudu retak kecil.' },
    { siapa: 'Magi', teks: 'Airnya menyembur halus terus, siang dan malam.' },
    { siapa: nama, teks: 'Pantas toren cepat kosong, apalagi musim kemarau.' },
    { siapa: 'Magi', teks: 'Bocor kecil yang dibiarkan jadi pemborosan besar.' },
    { siapa: nama, teks: 'Sekarang sumbernya ketemu. Tinggal mau diapakan.' },
  ]
}

function naskahReaksiKeputusan(keputusan: Keputusan, ajak: Ajak, nama: string): Baris[] {
  if (keputusan === 'beresin') {
    const baris: Baris[] = [
      { siapa: nama, teks: 'Kita lapor, perbaiki pipanya, lalu pasang tong tampung.' },
      { siapa: 'Magi', teks: 'Air hujan dan bekas wudu ditampung buat menyiram taman.' },
    ]
    if (ajak === 'sekutu') baris.push({ siapa: 'Sinta', teks: 'Kucatat jadwal cek keran tiap Jumat. Biar tidak bocor lagi.' })
    baris.push({ siapa: 'Magi', teks: 'Pin kenangan baru di tasmu. Tetes kecil, tapi nyata.' })
    return baris
  }
  if (keputusan === 'pintas') {
    const baris: Baris[] = [
      { siapa: nama, teks: 'Tempel stiker Hemat Air saja di tiap keran. Kelihatan peduli.' },
      { siapa: 'Magi', teks: 'Stikernya bagus. Pipanya tetap menyembur di belakang bak.' },
    ]
    if (ajak === 'sekutu') baris.push({ siapa: 'Sinta', teks: 'Penilai lewat, stiker tetap, toren tetap kosong. Gitu?' })
    baris.push({ siapa: 'Magi', teks: 'Airnya tetap pergi, cuma sekarang ada tulisannya.' })
    return baris
  }
  return [
    { siapa: nama, teks: 'Cuma netes sedikit. Biarin saja, nanti juga berhenti.' },
    { siapa: 'Magi', teks: 'Netes sedikit, tapi tidak pernah berhenti. Itu masalahnya.' },
    { siapa: 'Magi', teks: 'Kata biarin saja itu... aku pernah dengar dari seseorang.' },
  ]
}

function naskahPlastikAwal(nama: string): Baris[] {
  return [
    { siapa: 'Pak Plastik', teks: 'Kalian mencari bocor? Dulu aku juga begitu.' },
    { siapa: nama, teks: 'Bapak pernah jadi detektif tetes juga?' },
    { siapa: 'Pak Plastik', teks: 'Aku kampanye hemat air. Poster kubuat sendiri, kutempel di mana-mana.' },
    { siapa: 'Pak Plastik', teks: 'Teman-teman tertawa. Katanya, air kan tinggal putar keran.' },
    { siapa: nama, teks: 'Lalu Bapak berhenti kampanye?' },
    { siapa: 'Pak Plastik', teks: 'Posternya kucabut sendiri. Sejak itu aku cuek soal air.' },
  ]
}

function naskahReaksiPlastik(plastik: Plastik, nama: string): Baris[] {
  if (plastik === 'dengar') {
    return [
      { siapa: nama, teks: 'Poster Bapak isinya apa waktu itu?' },
      { siapa: 'Pak Plastik', teks: 'Satu tetes yang dijaga, satu toren yang selamat.' },
      { siapa: 'Pak Plastik', teks: 'Stikernya masih ada di botolku. Tidak jadi kubuang.' },
      { siapa: nama, teks: 'Berarti Bapak tidak benar-benar berhenti peduli.' },
      { siapa: 'Pak Plastik', teks: '...Kamu ini detektif beneran, ya.' },
    ]
  }
  if (plastik === 'ceramah') {
    return [
      { siapa: nama, teks: 'Bapak harusnya lanjut kampanye. Air itu penting.' },
      { siapa: 'Pak Plastik', teks: 'Iya, iya. Ceramahmu sama seperti poster di dinding.' },
      { siapa: 'Pak Plastik', teks: 'Poster tidak pernah ditertawakan, sih.' },
    ]
  }
  return [
    { siapa: nama, teks: 'Haha, iya juga. Air kan tinggal putar keran.' },
    { siapa: 'Pak Plastik', teks: 'Nah. Kamu cepat belajar.' },
    { siapa: 'Magi', teks: 'Kata-kata itu bukan punyamu. Hati-hati.' },
  ]
}

function naskahPenutup(nama: string, keputusan: Keputusan): Baris[] {
  const barisMagi =
    keputusan === 'beresin'
      ? 'Pipanya diperbaiki dan air tampungan berdiri. Tinggal satu bab lagi.'
      : keputusan === 'pintas'
        ? 'Stikernya menempel, pipanya masih menyembur. Tinggal satu bab lagi.'
        : 'Sumber bocornya ketemu, tapi dibiarkan saja. Tinggal satu bab lagi.'
  return [
    { siapa: 'Magi', teks: barisMagi },
    { siapa: nama, teks: 'Besok malam kita patroli apa?' },
    { siapa: 'Grup kelas · Kak Naya', teks: 'Lampu kelas menyala terus semalaman. Siapa yang lupa?', grup: true },
    { siapa: 'Magi', teks: 'Tuh, Bab berikutnya sudah memanggil.' },
  ]
}

// ------------------------------------------------------- mini-game ----
// Detektif tetes: jelajahi toilet, tempat wudu, dan taman; ketuk titik
// cek untuk mengamati keran dan pipa. Di meteran, tutup semua keran lalu
// amati jarumnya: jarum tetap jalan berarti ada bocor tersembunyi.
// Terakhir tebak sumber bocornya. Skor selesai 10, petunjuk yang dicek
// dan ketepatan tebakan menambah sampai 20.

interface TitikCek {
  id: string
  lokasi: Exclude<Lokasi, 'meteran'>
  label: string
  gaya: { left: string; top: string }
  pengamatan: string
  pengamatanSekutu?: string
}

const TITIK_CEK: TitikCek[] = [
  {
    id: 'keran-wastafel',
    lokasi: 'toilet',
    label: 'Keran wastafel',
    gaya: { left: '30%', top: '42%' },
    pengamatan: 'Keran wastafel kering. Ditutup rapat, tidak menetes.',
  },
  {
    id: 'lantai-toilet',
    lokasi: 'toilet',
    label: 'Lantai bawah wastafel',
    gaya: { left: '62%', top: '78%' },
    pengamatan: 'Lantai agak lembap, tapi tidak ada genangan.',
    pengamatanSekutu: 'Kucatat: lantai toilet lembap saja, bukan genangan.',
  },
  {
    id: 'keran-wudu',
    lokasi: 'wudu',
    label: 'Keran wudu',
    gaya: { left: '26%', top: '46%' },
    pengamatan: 'Satu keran wudu menetes pelan, berhenti saat ditutup rapat.',
  },
  {
    id: 'bak-wudu',
    lokasi: 'wudu',
    label: 'Belakang bak wudu',
    gaya: { left: '74%', top: '64%' },
    pengamatan: 'Dinding bak basah di sisi belakang. Ada bunyi desis pelan.',
    pengamatanSekutu: 'Desis di belakang bak. Kucatat besar-besar, ini mencurigakan.',
  },
  {
    id: 'sambungan-selang',
    lokasi: 'taman',
    label: 'Sambungan selang',
    gaya: { left: '30%', top: '58%' },
    pengamatan: 'Sambungan selang kering. Tidak ada rembesan.',
  },
  {
    id: 'tanah-taman',
    lokasi: 'taman',
    label: 'Tanah dekat keran',
    gaya: { left: '70%', top: '80%' },
    pengamatan: 'Tanah becek padahal tidak hujan. Air dari mana?',
    pengamatanSekutu: 'Itu bekas siram pagi, kata Pak Kebun. Bukan bocor.',
  },
]

const DUGAAN = [
  { id: 'pipa-bak', label: 'Pipa di belakang bak tempat wudu', sumber: true },
  { id: 'keran-wastafel', label: 'Keran wastafel di toilet', sumber: false },
  { id: 'sambungan-selang', label: 'Sambungan selang di taman', sumber: false },
] as const

const TAB_LOKASI: { id: Lokasi; label: string }[] = [
  { id: 'toilet', label: 'Toilet' },
  { id: 'wudu', label: 'Tempat Wudu' },
  { id: 'taman', label: 'Taman' },
  { id: 'meteran', label: 'Meteran' },
]

// --------------------------------------------------------- visual ----

function KeranLatarSvg() {
  return (
    <svg viewBox="0 0 320 170" aria-hidden="true">
      {[70, 160, 250].map((x) => (
        <g key={x}>
          <rect x={x - 6} y="18" width="12" height="52" rx="5" fill="#7d97ab" />
          <path d={`M${x} 66 Q${x} 88 ${x + 20} 88 L${x + 20} 100`} stroke="#5a7186" strokeWidth="11" fill="none" strokeLinecap="round" />
          <rect x={x - 20} y="8" width="40" height="12" rx="6" fill="#2e7fa8" />
          <circle cx={x} cy="14" r="7" fill="#16324f" />
        </g>
      ))}
      <rect x="26" y="128" width="268" height="16" rx="8" fill="#bfe3f2" stroke="#2e7fa8" strokeWidth="3" />
      <rect x="44" y="144" width="14" height="24" fill="#7d97ab" />
      <rect x="262" y="144" width="14" height="24" fill="#7d97ab" />
    </svg>
  )
}


/** Ikon titik cek: keran/pipa/genangan/selang sesuai titiknya. */
function TitikCekSvg({ id }: { id: string }) {
  if (id.startsWith('keran')) {
    return (
      <svg className="mb45-titik-ikon" viewBox="0 0 60 60" aria-hidden="true">
        <rect x="10" y="10" width="30" height="10" rx="5" fill="#2e7fa8" />
        <circle cx="25" cy="15" r="6" fill="#16324f" />
        <path d="M25 20 L25 34 Q25 42 34 42 L42 42" stroke="#5a7186" strokeWidth="9" fill="none" strokeLinecap="round" />
        <path d="M42 46 q6 8 0 13 q-6 -5 0 -13" fill="#57c4e8" stroke="#2e7fa8" strokeWidth="2" />
      </svg>
    )
  }
  if (id === 'bak-wudu') {
    return (
      <svg className="mb45-titik-ikon" viewBox="0 0 60 60" aria-hidden="true">
        <rect x="8" y="26" width="44" height="26" rx="6" fill="#bfe3f2" stroke="#2e7fa8" strokeWidth="3" />
        <path d="M14 26 L14 14 Q14 8 22 8 L34 8" stroke="#5a7186" strokeWidth="8" fill="none" strokeLinecap="round" />
        <path d="M40 34 l5 6 l-6 4 l6 6" stroke="#c0392b" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M24 40 q5 7 0 11 q-5 -4 0 -11" fill="#57c4e8" />
      </svg>
    )
  }
  if (id === 'sambungan-selang') {
    return (
      <svg className="mb45-titik-ikon" viewBox="0 0 60 60" aria-hidden="true">
        <path d="M6 44 Q22 20 38 34 Q48 42 54 30" stroke="#4d8a4f" strokeWidth="9" fill="none" strokeLinecap="round" />
        <rect x="27" y="24" width="14" height="16" rx="4" transform="rotate(38 34 32)" fill="#f2b705" stroke="#a97b00" strokeWidth="2.5" />
        <path d="M14 50 q5 6 0 10 q-5 -4 0 -10" fill="#57c4e8" />
      </svg>
    )
  }
  return (
    <svg className="mb45-titik-ikon" viewBox="0 0 60 60" aria-hidden="true">
      <ellipse cx="30" cy="42" rx="24" ry="11" fill="#57c4e8" stroke="#2e7fa8" strokeWidth="3" />
      <ellipse cx="30" cy="40" rx="13" ry="6" fill="#bfe3f2" />
      <path d="M30 12 q8 12 0 20 q-8 -8 0 -20" fill="#57c4e8" stroke="#2e7fa8" strokeWidth="2" />
    </svg>
  )
}

function TongSvg() {
  return (
    <svg viewBox="0 0 110 130" aria-hidden="true">
      <path d="M18 6 L74 6 L70 26 L24 26 Z" fill="#7d97ab" />
      <rect x="40" y="24" width="12" height="18" fill="#5a7186" />
      <rect x="18" y="42" width="74" height="80" rx="10" fill="#2e7fa8" />
      <rect x="18" y="62" width="74" height="10" fill="#bfe3f2" opacity="0.75" />
      <rect x="18" y="96" width="74" height="10" fill="#bfe3f2" opacity="0.75" />
      <text x="55" y="90" textAnchor="middle" fontSize="13" fontWeight="900" fill="#fff" fontFamily="inherit">
        TAMPUNG
      </text>
      <rect x="82" y="104" width="18" height="10" rx="4" fill="#f2b705" />
    </svg>
  )
}

/** Interior toilet sederhana: wastafel, cermin, closet. */
function AdeganToiletSvg() {
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="210" fill="#dff2fb" />
      <rect y="210" width="400" height="90" fill="#bfe3f2" />
      {[0, 1, 2, 3].map((i) => (
        <line key={`h${i}`} x1="0" y1={52 + i * 52} x2="400" y2={52 + i * 52} stroke="#a8d4ec" strokeWidth="3" />
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <line key={`v${i}`} x1={66 * i} y1="0" x2={66 * i} y2="210" stroke="#a8d4ec" strokeWidth="3" />
      ))}
      <rect x="66" y="34" width="108" height="84" rx="12" fill="#eaf7fd" stroke="#2e7fa8" strokeWidth="5" />
      <path d="M84 104 L128 48 M112 110 L148 62" stroke="#bfe3f2" strokeWidth="9" strokeLinecap="round" />
      <path d="M104 148 L104 128 Q104 116 118 116 L132 116" stroke="#5a7186" strokeWidth="11" fill="none" strokeLinecap="round" />
      <rect x="88" y="106" width="34" height="11" rx="5" fill="#2e7fa8" />
      <path d="M58 158 L182 158 L168 196 Q120 210 72 196 Z" fill="#fff" stroke="#7d97ab" strokeWidth="4" />
      <rect x="108" y="196" width="24" height="52" fill="#d7e6ef" />
      <path d="M104 214 Q92 238 104 252" stroke="#7d97ab" strokeWidth="8" fill="none" strokeLinecap="round" />
      <rect x="262" y="104" width="92" height="62" rx="10" fill="#fff" stroke="#7d97ab" strokeWidth="4" />
      <ellipse cx="308" cy="196" rx="52" ry="24" fill="#fff" stroke="#7d97ab" strokeWidth="4" />
      <ellipse cx="308" cy="192" rx="34" ry="14" fill="#bfe3f2" />
      <path d="M292 214 L324 214 L330 258 L286 258 Z" fill="#d7e6ef" />
      <rect x="296" y="92" width="24" height="10" rx="5" fill="#2e7fa8" />
    </svg>
  )
}

/** Interior tempat wudu sederhana: deretan keran, bak, toren kecil. */
function AdeganWuduSvg({ sembur = false }: { sembur?: boolean }) {
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="210" fill="#e3f6fd" />
      <rect y="210" width="400" height="90" fill="#a8d4ec" />
      {[0, 1, 2, 3].map((i) => (
        <line key={`h${i}`} x1="0" y1={52 + i * 52} x2="400" y2={52 + i * 52} stroke="#bfe3f2" strokeWidth="3" />
      ))}
      <rect x="300" y="18" width="76" height="58" rx="10" fill="#2e7fa8" />
      <text x="338" y="53" textAnchor="middle" fontSize="15" fontWeight="900" fill="#fff" fontFamily="inherit">
        TOREN
      </text>
      <path d="M338 76 L338 104 L120 104" stroke="#7d97ab" strokeWidth="9" fill="none" strokeLinecap="round" />
      {[70, 140, 210].map((x) => (
        <g key={x}>
          <rect x={x - 6} y="104" width="12" height="34" rx="5" fill="#7d97ab" />
          <path d={`M${x} 134 Q${x} 152 ${x + 18} 152 L${x + 18} 162`} stroke="#5a7186" strokeWidth="10" fill="none" strokeLinecap="round" />
          <rect x={x - 19} y="94" width="38" height="11" rx="5" fill="#2e7fa8" />
        </g>
      ))}
      <rect x="34" y="186" width="250" height="20" rx="9" fill="#fff" stroke="#7d97ab" strokeWidth="4" />
      <rect x="52" y="206" width="16" height="44" fill="#d7e6ef" />
      <rect x="250" y="206" width="16" height="44" fill="#d7e6ef" />
      <rect x="292" y="150" width="84" height="100" rx="10" fill="#bfe3f2" stroke="#2e7fa8" strokeWidth="4" />
      <path d="M292 178 Q334 166 376 178 L376 240 Q334 250 292 240 Z" fill="#7ec8e8" opacity="0.8" />
      <text x="334" y="142" textAnchor="middle" fontSize="13" fontWeight="900" fill="#16324f" fontFamily="inherit">
        BAK WUDU
      </text>
      {sembur && (
        <g stroke="#2e7fa8" strokeWidth="5" strokeLinecap="round">
          <path d="M292 196 L252 178" />
          <path d="M292 206 L246 206" />
          <path d="M292 216 L254 234" />
        </g>
      )}
    </svg>
  )
}

/** Taman sederhana: keran, selang, tanaman. */
function AdeganTamanSvg() {
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="190" fill="#cdeefb" />
      <circle cx="348" cy="44" r="26" fill="#f2b705" />
      <rect y="190" width="400" height="110" fill="#7fb069" />
      <ellipse cx="280" cy="258" rx="86" ry="20" fill="#5a7a4a" opacity="0.65" />
      <rect x="96" y="140" width="16" height="86" rx="6" fill="#7d97ab" />
      <path d="M104 146 Q104 122 128 122 L140 122" stroke="#5a7186" strokeWidth="11" fill="none" strokeLinecap="round" />
      <rect x="84" y="128" width="40" height="11" rx="5" fill="#2e7fa8" />
      <path d="M140 130 Q196 150 196 196 Q196 238 256 244" stroke="#3d7a3a" strokeWidth="11" fill="none" strokeLinecap="round" />
      <rect x="128" y="120" width="24" height="18" rx="5" fill="#f2b705" />
      {[52, 316, 356].map((x) => (
        <g key={x}>
          <path d={`M${x} 252 L${x} 216`} stroke="#3d7a3a" strokeWidth="6" strokeLinecap="round" />
          <circle cx={x} cy="204" r="20" fill="#4d8a4f" />
          <circle cx={x - 8} cy="196" r="6" fill="#f4a9a0" />
          <circle cx={x + 9} cy="208" r="6" fill="#f2b705" />
        </g>
      ))}
      <path d="M196 262 Q240 250 284 262" stroke="#6b4a2f" strokeWidth="7" fill="none" strokeLinecap="round" opacity="0.6" />
    </svg>
  )
}

function MeteranSvg({ jarumJalan }: { jarumJalan: boolean }) {
  const garis = Array.from({ length: 12 }, (_, i) => (i * 360) / 12)
  return (
    <svg className="mb45-meteran" viewBox="0 0 200 200" role="img" aria-label={jarumJalan ? 'Meteran air, jarumnya berputar' : 'Meteran air, jarumnya diam'}>
      <circle cx="100" cy="100" r="92" fill="#16324f" />
      <circle cx="100" cy="100" r="80" fill="#fdf6e3" />
      {garis.map((sudut) => (
        <line
          key={sudut}
          x1="100"
          y1="28"
          x2="100"
          y2={sudut % 90 === 0 ? '42' : '36'}
          stroke="#5a7186"
          strokeWidth={sudut % 90 === 0 ? 5 : 3}
          strokeLinecap="round"
          transform={`rotate(${sudut} 100 100)`}
        />
      ))}
      <g className={`mb45-jarum${jarumJalan ? ' mb45-jalan' : ''}`}>
        <path d="M100 100 L100 38" stroke="#a13b3b" strokeWidth="7" strokeLinecap="round" />
        <path d="M100 100 L100 122" stroke="#a13b3b" strokeWidth="7" strokeLinecap="round" opacity="0.55" />
      </g>
      <circle cx="100" cy="100" r="11" fill="#16324f" />
      <text x="100" y="152" textAnchor="middle" fontSize="14" fontWeight="900" fill="#16324f" fontFamily="inherit">
        METERAN AIR
      </text>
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

export function Bab5Air({ onExit, onSelesai }: { onExit: () => void; onSelesai: (hasil: 'selesai' | 'ditolak') => void }) {
  const { save, dispatch } = useCampaign()
  const [ceritaAwalBab] = useState(() => save.ceritaBaru)
  const keputusanBab4 = ceritaAwalBab?.pilihan?.['bab4-keputusan']
  const singgungan =
    keputusanBab4 === 'beresin'
      ? 'Jadwal rawat kebun jalan. Tanaman yang disiram bergiliran tumbuh segar.'
      : keputusanBab4 === 'pintas'
        ? 'Pot-pot jadi di kebun masih rapi, tapi petaknya tetap menunggu dirawat.'
        : keputusanBab4 === 'nanti'
          ? 'Tanaman kebun banyak yang layu karena merawatnya ditunda.'
          : 'Sesudah kebun, sekarang air yang memanggil.'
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
    (ceritaAwalBab?.babSelesai ?? []).includes(5) || (ceritaAwalBab?.hadiahBab ?? []).includes(5)
  const [riwayat, setRiwayat] = useState<Baris[]>([])
  // Petunjuk lanjut hanya tampil tiga baris pertama dialog sesi ini
  // (pemain ulang tidak perlu diajari lagi), sesudahnya panah saja.
  const [lanjutDialogKe, setLanjutDialogKe] = useState(pernahSelesaiBab ? 3 : 0)
  const sudahDibaca = useRef<Set<string>>(new Set())

  const [ajak, setAjak] = useState<Ajak>('sendiri')
  const [keputusan, setKeputusan] = useState<Keputusan>('nanti')
  const [plastik, setPlastik] = useState<Plastik>('dengar')
  const [langkahBeresin, setLangkahBeresin] = useState<Set<string>>(new Set())
  const terkirim = useRef(false)

  // mini-game detektif tetes
  const [langkah, setLangkah] = useState<LangkahMini>('jelajah')
  const [lokasi, setLokasi] = useState<Lokasi>('wudu')
  const [dicek, setDicek] = useState<Set<string>>(new Set())
  const [semuaTertutup, setSemuaTertutup] = useState(false)
  const [meteranDiamati, setMeteranDiamati] = useState(false)
  const [tebakan, setTebakan] = useState(0)
  const [comboPetunjuk, setComboPetunjuk] = useState(0)
  const [antreWudu, setAntreWudu] = useState(false)
  const antreSudah = useRef(false)
  const [momenDiabadikan, setMomenDiabadikan] = useState(false)
  const [skorPercobaan, setSkorPercobaan] = useState(0)
  const [skorTerbaik, setSkorTerbaik] = useState(0)
  const [toast, setToast] = useState<Baris>({
    siapa: 'Magi',
    teks: 'Ketuk titik cek di tiap lokasi. Keran mana yang menetes?',
  })

  const avatarHtml = useMemo(
    () => svgAvatar(normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin), save.jenisKelamin),
    [save.penampilan, save.kostumDipakai, save.jenisKelamin],
  )

  const naskah: Baris[] | null = useMemo(() => {
    switch (fase) {
      case 'pembuka': return naskahPembuka(nama, singgungan)
      case 'reaksiAjak': return naskahReaksiAjak(ajak, nama)
      case 'temuan': return naskahTemuan(nama)
      case 'reaksiKeputusan': return naskahReaksiKeputusan(keputusan, ajak, nama)
      case 'plastikAwal': return naskahPlastikAwal(nama)
      case 'reaksiPlastik': return naskahReaksiPlastik(plastik, nama)
      case 'penutup': return naskahPenutup(nama, keputusan)
      default: return null
    }
  }, [fase, nama, singgungan, ajak, keputusan, plastik])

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
      case 'temuan': keFase('pilihKeputusan'); break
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
  const ketukTitik = (titik: TitikCek) => {
    if (jeda) return
    klik()
    const pertama = !dicek.has(titik.id)
    if (pertama) {
      setDicek((s) => new Set(s).add(titik.id))
      const comboBaru = comboPetunjuk + 1
      setComboPetunjuk(comboBaru)
      benar(comboBaru)
      if (comboBaru === 3 || comboBaru === 6) {
        rayakan('#7ec8e8', `Petunjuk ${comboBaru} terkumpul!`, 50, 45)
        getarAman(30)
      }
      // Kejadian dadakan: antrean wudu datang di tengah penyelidikan.
      if (comboBaru === 3 && !antreSudah.current) {
        antreSudah.current = true
        setAntreWudu(true)
        guncangAkar()
      }
    }
    setToast({
      siapa: ajak === 'sekutu' && titik.pengamatanSekutu ? 'Sinta' : nama,
      teks: ajak === 'sekutu' && titik.pengamatanSekutu ? titik.pengamatanSekutu : titik.pengamatan,
    })
  }

  const tutupSemuaKeran = () => {
    if (jeda) return
    klik()
    setSemuaTertutup(true)
    setToast({
      siapa: ajak === 'sekutu' ? 'Sinta' : 'Magi',
      teks: 'Semua keran sudah ditutup rapat. Sekarang amati meterannya.',
    })
  }

  const amatiMeteran = () => {
    if (jeda || !semuaTertutup) return
    plop()
    setMeteranDiamati(true)
    setToast({
      siapa: ajak === 'sekutu' ? 'Sinta' : nama,
      teks: 'Semua keran tertutup, tapi jarum meteran tetap jalan. Ada bocor tersembunyi!',
    })
  }

  const tebakSumber = (dugaan: (typeof DUGAAN)[number]) => {
    if (jeda) return
    const tebakanBaru = tebakan + 1
    setTebakan(tebakanBaru)
    if (!dugaan.sumber) {
      salah()
      setToast({
        siapa: 'Magi',
        teks:
          dugaan.id === 'keran-wastafel'
            ? 'Keran wastafel kering, bukan dari sini. Coba ingat petunjuk desisnya.'
            : 'Sambungan selang kering, bukan dari sini. Coba ingat petunjuk desisnya.',
      })
      return
    }
    plop()
    // dasar selesai 10, titik cek sampai +6, tebakan pertama +4,
    // kedua +2, ketiga dan seterusnya +0; dijepit 10-20.
    const skor = Math.max(
      10,
      Math.min(20, 10 + Math.min(dicek.size, 6) + (tebakanBaru === 1 ? 4 : tebakanBaru === 2 ? 2 : 0)),
    )
    setSkorPercobaan(skor)
    setSkorTerbaik((s) => Math.max(s, skor))
    setLangkah('hasilMini')
    benar(4)
    koin()
    getarAman([30, 40, 60])
    rayakan('#7ec8e8', tebakanBaru === 1 ? 'Tebakan pertama tepat!' : 'Sumber bocor ketemu!')
    setToast({ siapa: nama, teks: 'Ketemu! Pipa belakang bak wudu menyembur halus.' })
  }

  const ulangMini = () => {
    klik()
    setLangkah('jelajah')
    setLokasi('wudu')
    setDicek(new Set())
    setSemuaTertutup(false)
    setMeteranDiamati(false)
    setTebakan(0)
    setComboPetunjuk(0)
    setAntreWudu(false)
    antreSudah.current = false
    setToast({ siapa: 'Magi', teks: 'Sekali lagi. Hasil terbaikmu yang dipakai.' })
  }

  // ---------------------------------------------------------- hasil ----
  const pratinjau = pratinjauHasilBab(ceritaAwalBab, 5, {
    sendiri: ajak === 'sendiri',
    keputusan,
    skorMiniSesi: skorTerbaik,
  })
  const deltaKeputusan = pratinjau.deltaKeputusan
  const airAwal = pratinjau.aspekAwal
  const airAkhir = pratinjau.aspekAkhir

  const selesaiBab = () => {
    if (terkirim.current) return
    terkirim.current = true
    klik()
    const pilihan = { ajak, keputusan, plastik, skorMini: skorTerbaik }
    // S1: periksa penerimaan logika inti dulu; yang ditolak tidak
    // diumumkan selesai.
    const diterima = save.ceritaBaru
      ? terapkanBabUmum(save.ceritaBaru, 5, pilihan).diterima
      : false
    if (diterima) dispatch({ type: 'SELESAI_BAB_BARU', bab: 5, pilihan })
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
  const faseSesudahMini: Fase[] = ['temuan', 'pilihKeputusan', 'langkahBeresin', 'reaksiKeputusan', 'plastikAwal', 'pilihPlastik', 'reaksiPlastik', 'penutup', 'hasil']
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
  const tampilTong = keputusan === 'beresin' && sesudahKeputusan
  const tampilStiker = keputusan === 'pintas' && sesudahKeputusan
  const genanganBesar = keputusan === 'nanti' && sesudahKeputusan
  const pinTampil = keputusan === 'beresin' && sesudahKeputusan
  const kilasBalik = ['plastikAwal', 'pilihPlastik', 'reaksiPlastik'].includes(fase)
  const tetesTampil = !['sampul', 'hasil'].includes(fase) && !tampilTong

  const npcTampil: { nama: string; baju: string; rambut: string; kulit?: string; hijab?: boolean }[] = (() => {
    switch (fase) {
      case 'pembuka':
      case 'pilihAjak':
      case 'reaksiAjak':
      case 'temuan':
      case 'pilihKeputusan':
      case 'langkahBeresin':
      case 'reaksiKeputusan':
        return ajak === 'sekutu' || fase === 'pembuka' || fase === 'pilihAjak'
          ? [npcAdegan('Sinta', { hijab: true })]
          : []
      case 'plastikAwal':
      case 'pilihPlastik':
      case 'reaksiPlastik':
        return [npcAdegan('Pak Plastik')]
      case 'penutup':
      case 'hasil':
        return ajak === 'sekutu' ? [npcAdegan('Sinta', { hijab: true })] : []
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
    <div className={`mb-panggung mb-air-bening${fase === 'sampul' ? ' mb45-fase-sampul' : ''}${fase === 'hasil' ? ' mb45-fase-hasil' : ''}${naskah && barisKini && !jeda ? ' mb-panggung-zona-dialog' : ''}${fase.startsWith('pilih') ? ' mb-dekor-berhenti' : ''}`} onPointerDown={ketukPanggungDialog}>
      <div className="mb-langit-dekor" aria-hidden="true">
        <div className="mb-awan" style={{ top: 20, left: '6%' }} />
        <div className="mb-awan" style={{ top: 54, right: '5%', width: 92 }} />
      </div>
      <div className="mb-air-dinding" aria-hidden="true" />
      <div className="mb-air-keran-latar" aria-hidden="true">
        <KeranLatarSvg />
      </div>
      <div className="mb-air-lantai" aria-hidden="true" />
      {fase !== 'sampul' && (
        <div className={`mb-air-genangan${genanganBesar ? ' mb-besar' : ''}`} aria-hidden="true" />
      )}
      {tetesTampil && !kurangiAnimasi && (
        <>
          <span className="mb-air-tetes-jatuh" style={{ left: '47%', top: '34%' }} aria-hidden="true" />
          <span className="mb-air-tetes-jatuh" style={{ left: '47%', top: '34%', animationDelay: '0.75s' }} aria-hidden="true" />
        </>
      )}
      {tampilStiker && (
        <div className="mb-air-stiker" aria-hidden="true">
          HEMAT AIR
          <br />
          <span style={{ fontSize: 11 }}>satu tetes berarti</span>
        </div>
      )}
      {tampilTong && (
        <div className="mb-air-tong" aria-hidden="true">
          <TongSvg />
        </div>
      )}
      {kilasBalik && <div className="mb-air-kilas" aria-hidden="true" />}
      {kilasBalik && <div className="mb-air-kilas-label">Kilas balik · cerita Pak Plastik</div>}

      {fase === 'sampul' ? (
        <div className="mb-sampul">
          <LatarSampul jenis="air" />
          <span className="mb-sampul-bab">Bab 5</span>
          <h1 className="mb-sampul-judul">
            Detektif Tetes
          </h1>
          <p className="mb-sampul-tugas">
            Cari sumber tetes yang membuat toren cepat kosong.
          </p>
          {pernahSelesaiBab && (
            <p style={{ fontWeight: 700, fontSize: 13, margin: '2px 0 8px' }}>
              Kamu sudah pernah menyelesaikan bab ini. Dialog bisa dilewati, mini-game bisa dikejar skor terbaiknya.
            </p>
          )}
          {avatarPemain(true)}
          <button type="button" className="mb-btn-utama" onClick={() => { klik(); keFase('pembuka') }}>
            Mulai
          </button>
          <button type="button" className="mb-btn-kecil mb45-keluar-pekat" style={{ borderColor: '#ffffff', background: '#16324f', color: '#ffffff' }} onClick={keluar}>
            Keluar
          </button>
        </div>
      ) : fase === 'hasil' ? (
        <div className="mb-panel mb45-panel-hasil" role="status">
          <h2>Bab 5 selesai</h2>
          <p>Air sekolah</p>
          <p className="mb-angka-besar">
            {airAwal} → {airAkhir}
          </p>
          <div className="mb-bar-aspek" aria-hidden="true">
            <div className="mb-bar-isi" style={{ width: `${airAkhir}%` }} />
          </div>
          <p>
            Penyelidikan tetes +{pratinjau.skorMiniTerbaik}, keputusanmu {deltaKeputusan >= 0 ? `+${deltaKeputusan}` : deltaKeputusan}.
          </p>
          {keputusan === 'beresin' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">{pratinjau.pinAkhir}</span>
              Pin kenangan terpasang di tasmu. Pipa diperbaiki dan tong tampung air hujan serta bekas wudu sudah berdiri.
            </div>
          )}
          {keputusan === 'pintas' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">~</span>
              Stiker Hemat Air menempel di tiap keran. Pipa di belakang bak masih menyembur pelan.
            </div>
          )}
          {keputusan === 'nanti' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">~</span>
              Genangan di tempat wudu membesar dan toren tetap cepat kosong, apalagi musim kemarau.
            </div>
          )}
          {ajak === 'sekutu' ? (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">S</span>
              Sinta jadi sekutumu. Buku catatannya menyimpan jadwal cek keran tiap Jumat.
            </div>
          ) : (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">S</span>
              Sinta menyapa biasa saja di kelas. Ia tidak ikut menandai titik cek kali ini.
            </div>
          )}
          <div className="mb-baris-hasil">
            <span className="mb-ikon-bulat">K</span>
            {teksHadiahBab(pratinjau)}
          </div>
          {keputusan === 'beresin' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">L</span>
              Lencana kebiasaan nyata terbuka: tutup keran rapat-rapat dan laporkan satu keran bocor yang kamu temukan.
            </div>
          )}
          <div className="mb-panel-aksi">
            <button
              type="button"
              className="mb-btn-biru"
              disabled={momenDiabadikan}
              onClick={() => {
                setMomenDiabadikan(true)
                koin()
                getarAman([25, 35, 25])
                rayakan('#7ec8e8', 'Momen detektif diabadikan')
              }}
            >
              {momenDiabadikan ? 'Momen diabadikan: meteran berhenti berputar' : 'Abadikan momen detektif ini'}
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
            Ajak Sinta
            <small>Ia menandai titik cek yang terlewat di buku catatannya.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setAjak('sendiri'); keFase('reaksiAjak') }} onClick={(e) => { if (e.detail === 0) { klik(); setAjak('sendiri'); keFase('reaksiAjak') } }}>
            Selidiki sendiri
            <small>Lebih cepat terasa, tanpa penanda titik cek.{pratinjau.sudahPernahHadiah ? ' Hadiah bab sudah pernah diterima, tidak ada Koin Daun tambahan.' : ` Selesai pertama kali sendiri: +${HADIAH_DAUN_SENDIRI_BAB_BARU} Koin Daun.`}</small>
          </button>
        </div>
      )
    }
    if (fase === 'pilihKeputusan') {
      return (
        <div className="mb-pilihan-baris" role="group" aria-label="Keputusan kunci">
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('beresin'); keFase('langkahBeresin') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('beresin'); keFase('langkahBeresin') } }}>
            Beresin sungguhan
            <small>Lapor, perbaiki pipa, tampung air hujan dan bekas wudu.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('pintas'); keFase('reaksiKeputusan') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('pintas'); keFase('reaksiKeputusan') } }}>
            Jalan pintas
            <small>Tempel stiker Hemat Air saja di tiap keran.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('nanti'); keFase('reaksiKeputusan') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('nanti'); keFase('reaksiKeputusan') } }}>
            Nanti saja
            <small>Cuma netes sedikit, biarin saja.</small>
          </button>
        </div>
      )
    }
    if (fase === 'langkahBeresin') {
      const langkahDaftar = [
        { id: 'lapor', label: 'Lapor ke tata usaha', kecil: 'Tunjukkan pipa retak di belakang bak wudu.' },
        { id: 'perbaiki', label: 'Bantu perbaiki pipa', kecil: 'Tutup keran induk, ganti sambungan yang retak.' },
        { id: 'tampung', label: 'Pasang tong tampung', kecil: 'Air hujan dan bekas wudu untuk menyiram taman.' },
      ]
      const beres = langkahDaftar.every((l) => langkahBeresin.has(l.id))
      return (
        <div className="mb-langkah">
          <p className="mb-langkah-judul">Langkah ekstra: bereskan sumber bocornya.</p>
          {langkahDaftar.map((l) => {
            const sudah = langkahBeresin.has(l.id)
            return (
              <button
                key={l.id}
                type="button"
                className="mb-pilihan"
                aria-pressed={sudah}
                disabled={sudah}
                onClick={() => {
                  klik()
                  setLangkahBeresin((s) => new Set(s).add(l.id))
                }}
              >
                {sudah ? `Selesai: ${l.label}` : l.label}
                <small>{l.kecil}</small>
              </button>
            )
          })}
          <button
            type="button"
            className="mb-btn-utama"
            disabled={!beres}
            style={{ opacity: beres ? 1 : 0.55 }}
            onClick={() => { klik(); keFase('reaksiKeputusan') }}
          >
            {beres ? 'Selesai, lanjut' : `Selesaikan dulu (${langkahBeresin.size}/3)`}
          </button>
        </div>
      )
    }
    if (fase === 'pilihPlastik') {
      return (
        <div className="mb-pilihan-baris" role="group" aria-label="Tanggapan untuk Pak Plastik">
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setPlastik('dengar'); keFase('reaksiPlastik') }} onClick={(e) => { if (e.detail === 0) { klik(); setPlastik('dengar'); keFase('reaksiPlastik') } }}>
            Dengarkan
            <small>Tanya isi poster kampanye hemat airnya dulu.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setPlastik('ceramah'); keFase('reaksiPlastik') }} onClick={(e) => { if (e.detail === 0) { klik(); setPlastik('ceramah'); keFase('reaksiPlastik') } }}>
            Ceramahi
            <small>Jelaskan pentingnya hemat air.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setPlastik('tawa'); keFase('reaksiPlastik') }} onClick={(e) => { if (e.detail === 0) { klik(); setPlastik('tawa'); keFase('reaksiPlastik') } }}>
            Ikut menertawakan
            <small>Air memang tinggal putar keran.</small>
          </button>
        </div>
      )
    }
    return null
  })()

  const adeganLokasi = (loc: Exclude<Lokasi, 'meteran'>) => (
    <div className="mb45-adegan">
      {loc === 'toilet' && <AdeganToiletSvg />}
      {loc === 'wudu' && <AdeganWuduSvg sembur={langkah === 'hasilMini'} />}
      {loc === 'taman' && <AdeganTamanSvg />}
      {langkah === 'hasilMini' && loc === 'wudu' && (
        <span className="mb45-sembur" style={{ left: '72%', top: '66%' }} aria-hidden="true" />
      )}
      {langkah === 'jelajah' &&
        TITIK_CEK.filter((t) => t.lokasi === loc).map((titik) => {
          const sudah = dicek.has(titik.id)
          return (
            <button
              key={titik.id}
              type="button"
              className={`mb45-titik${sudah ? ' mb-sudah' : ajak === 'sekutu' ? ' mb-denyut' : ''}`}
              style={titik.gaya}
              aria-label={`Titik cek ${titik.label}${sudah ? ' (sudah dicek)' : ''}`}
              onClick={() => ketukTitik(titik)}
            >
              <TitikCekSvg id={titik.id} />
              <span className="mb45-titik-lencana" aria-hidden="true">{sudah ? '✓' : '?'}</span>
              <small>{titik.label}</small>
            </button>
          )
        })}
    </div>
  )

  const areaMini = fase === 'mini' && (
    <div className="mb-mini mb45-mini-biru">
      <div className="mb-mini-info">
        <span>Detektif tetes</span>
        <span className="mb-mini-skor">Petunjuk dicek {dicek.size}/{TITIK_CEK.length}</span>
      </div>
      <div className="mb45-langkah mb45-langkah-3" aria-hidden="true">
        {(
          [
            ['jelajah', '1 · Cek keran'],
            ['dugaan', '2 · Tebak sumber'],
            ['hasilMini', 'Ketemu'],
          ] as [LangkahMini, string][]
        ).map(([id, label]) => {
          const urutan: LangkahMini[] = ['jelajah', 'dugaan', 'hasilMini']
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

      {langkah === 'jelajah' && (
        <>
          <div className="mb45-tabs" role="group" aria-label="Pilih lokasi penyelidikan">
            {TAB_LOKASI.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`mb45-tab${lokasi === tab.id ? ' mb-aktif' : ''}`}
                aria-pressed={lokasi === tab.id}
                onClick={() => { klik(); setLokasi(tab.id) }}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {lokasi !== 'meteran' ? (
            <>
              {adeganLokasi(lokasi)}
              <p className="mb45-petunjuk-teks">
                Ketuk titik cek untuk mengamati keran dan pipa di{' '}
                {lokasi === 'toilet' ? 'toilet' : lokasi === 'wudu' ? 'tempat wudu' : 'taman'}.
                {ajak === 'sekutu' ? ' Titik kuning berdenyut adalah tanda Sinta: belum dicek.' : ''}
              </p>
            </>
          ) : (
            <div className="mb45-meteran-wadah">
              <MeteranSvg jarumJalan={meteranDiamati && !jeda && !kurangiAnimasi} />
              <p className="mb45-meteran-status" role="status">
                {!semuaTertutup
                  ? 'Meteran mencatat air yang mengalir. Tutup semua keran dulu, baru kita amati.'
                  : meteranDiamati
                    ? 'Semua keran tertutup, tapi jarumnya tetap jalan. Air masih mengalir ke suatu tempat.'
                    : 'Semua keran sudah tertutup rapat. Amati jarum meterannya.'}
              </p>
              {!semuaTertutup && (
                <button type="button" className="mb-btn-utama mb45-btn-lebar" onClick={tutupSemuaKeran}>
                  Tutup semua keran
                </button>
              )}
              {semuaTertutup && !meteranDiamati && (
                <button type="button" className="mb-btn-utama mb45-btn-lebar" onClick={amatiMeteran}>
                  Amati jarum meteran
                </button>
              )}
            </div>
          )}
          {antreWudu && (
            <button
              type="button"
              className="mb-btn-utama mb45-btn-lebar"
              onClick={() => {
                setAntreWudu(false)
                benar(comboPetunjuk + 1)
                getarAman(30)
                rayakan('#7ec8e8', 'Antrean tertib, petunjuk bonus', 50, 50)
                setToast({
                  siapa: ajak === 'sekutu' ? 'Sinta' : 'Magi',
                  teks: 'Antrean wudu tertib. Sambil menunggu, ada yang bilang desisnya paling keras di belakang bak.',
                })
              }}
            >
              Atur antrean wudu sebentar
            </button>
          )}
          <div className="mb45-ceklist">
            <span>
              {meteranDiamati
                ? 'Meteran membuktikan ada bocor tersembunyi.'
                : 'Petunjuk meteran: tutup semua keran, lalu lihat jarumnya.'}
            </span>
            <span className="mb45-cek-skor">
              {dicek.size}/{TITIK_CEK.length} titik{comboPetunjuk >= 3 ? ` · Combo petunjuk ${comboPetunjuk}` : ''}
            </span>
          </div>
          <button
            type="button"
            className="mb-btn-utama mb45-btn-lebar mb45-lanjut-sticky"
            disabled={!meteranDiamati}
            onClick={() => {
              klik()
              setLangkah('dugaan')
              setToast({ siapa: 'Magi', teks: 'Jarum jalan padahal semua tertutup. Sumbernya di mana?' })
            }}
          >
            {meteranDiamati ? 'Cari sumber bocornya' : 'Buktikan dulu lewat meteran'}
          </button>
        </>
      )}

      {langkah === 'dugaan' && (
        <>
          <p className="mb45-judul-langkah">Di mana sumber bocornya?</p>
          {adeganLokasi('wudu')}
          <div className="mb-pilihan-baris" style={{ padding: 0, background: 'transparent' }} role="group" aria-label="Dugaan sumber bocor">
            {DUGAAN.map((dugaan) => {
              const dicoretSinta = ajak === 'sekutu' && dugaan.id === 'sambungan-selang'
              return (
                <button
                  key={dugaan.id}
                  type="button"
                  className="mb-pilihan"
                  disabled={dicoretSinta}
                  style={dicoretSinta ? { opacity: 0.55, textDecoration: 'line-through' } : undefined}
                  onClick={() => tebakSumber(dugaan)}
                >
                  {dugaan.label}
                  {dicoretSinta && <small>Dicoret Sinta: sambungannya kering, tercatat rapi.</small>}
                </button>
              )
            })}
          </div>
          <p className="mb45-petunjuk-teks">
            Ingat petunjukmu: {dicek.size} dari {TITIK_CEK.length} titik sudah dicek
            {dicek.has('bak-wudu') ? ', termasuk desis di belakang bak wudu' : ''}.
          </p>
        </>
      )}

      {langkah === 'hasilMini' && (
        <>
          <p className="mb45-judul-langkah">Sumber bocor ketemu</p>
          {adeganLokasi('wudu')}
          <div className="mb-panel" style={{ margin: 0 }}>
            <h2>Pipa belakang bak wudu retak</h2>
            <p>
              Skor percobaan ini <b>{skorPercobaan}</b> dari 20. Skor terbaikmu <b>{pratinjau.skorMiniTerbaik}</b>.
            </p>
            <p>
              Petunjuk dicek {dicek.size} dari {TITIK_CEK.length}, tebakan sumber {tebakan} kali.
              Boleh diulang menyelidiki untuk hasil terbaik.
              {dicek.size >= TITIK_CEK.length && tebakan === 1
                ? ' Target bonus tercapai: detektif tetes sempurna.'
                : ' Target bonus: cek semua titik, lalu tebak tepat pada tebakan pertama.'}
            </p>
            <div className="mb-panel-aksi mb45-aksi-sticky">
              <button type="button" className="mb-btn-utama" onClick={() => { klik(); keFase('temuan') }}>
                Lanjut
              </button>
              <button type="button" className="mb-btn-biru" onClick={ulangMini}>
                Ulangi penyelidikan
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
          <span className="mb-topbar-judul">Bab 5 · Detektif Tetes</span>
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
