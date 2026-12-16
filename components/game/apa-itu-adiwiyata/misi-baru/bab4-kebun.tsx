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
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { svgAvatar } from '@/lib/apa-itu-adiwiyata/avatar-svg'
import {
  HADIAH_DAUN_SENDIRI_BAB_BARU,
  pratinjauHasilBab,
  teksHadiahBab,
} from '@/lib/apa-itu-adiwiyata/misi-baru/cerita-baru'
import { klik, plop, benar, salah, siram, tumbuh, panen } from '../suara'
import { useSuaraDialog } from '../suara-dialog'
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
                fontWeight: 900,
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

type SuasanaNpc = 'senang' | 'sedih' | 'kaget' | 'biasa'

/** Ciri khas per tokoh + ekspresi, digambar di atas badan chibi dasar. */
function CiriTokoh({ tokoh, suasana = 'biasa' }: { tokoh?: string; suasana?: SuasanaNpc }) {
  const mulut =
    suasana === 'senang' ? (
      <path d="M42 49 Q50 58 58 49 Q50 53 42 49 Z" fill="#8a5a3b" />
    ) : suasana === 'sedih' ? (
      <path d="M44 54 Q50 49 56 54" stroke="#8a5a3b" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    ) : suasana === 'kaget' ? (
      <ellipse cx="50" cy="52" rx="4" ry="5" fill="#8a5a3b" />
    ) : null
  const alis =
    suasana === 'sedih' ? (
      <>
        <path d="M36 33 L45 36" stroke="#4a3226" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M64 33 L55 36" stroke="#4a3226" strokeWidth="2.2" strokeLinecap="round" />
      </>
    ) : suasana === 'kaget' || suasana === 'senang' ? (
      <>
        <path d="M36 31 Q41 28 46 31" stroke="#4a3226" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M54 31 Q59 28 64 31" stroke="#4a3226" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      </>
    ) : null
  return (
    <g aria-hidden="true">
      {alis}
      {mulut}
      {tokoh === 'Ibu' && (
        <>
          <circle cx="50" cy="8" r="9" fill="#4a3226" />
          <path d="M34 66 L66 66 L70 100 L30 100 Z" fill="#fdf6e3" opacity="0.92" />
          <circle cx="43" cy="80" r="3.4" fill="#e76f51" />
          <circle cx="57" cy="88" r="3.4" fill="#2e7fa8" />
          <circle cx="50" cy="94" r="3" fill="#f2b705" />
        </>
      )}
      {tokoh === 'Raka' && (
        <g transform="rotate(-9 50 20)">
          <path d="M26 24 Q50 4 74 24 L74 28 L26 28 Z" fill="#16324f" />
          <rect x="66" y="24" width="22" height="6" rx="3" fill="#16324f" />
        </g>
      )}
      {tokoh === 'Dimas' && (
        <>
          <path d="M30 60 L72 98" stroke="#8a5a3b" strokeWidth="6" strokeLinecap="round" />
          <rect x="60" y="88" width="20" height="17" rx="4" fill="#2e7fa8" />
          <ellipse cx="41" cy="124" rx="11" ry="4" fill="#7ec8e8" opacity="0.75" />
          <ellipse cx="59" cy="124" rx="11" ry="4" fill="#7ec8e8" opacity="0.75" />
        </>
      )}
      {(tokoh === 'Pak Kebun' || tokoh === 'Pak Plastik') && (
        <path d="M36 48 Q50 72 64 48 Q60 66 50 68 Q40 66 36 48 Z" fill={tokoh === 'Pak Kebun' ? '#9a9a9a' : '#6b6b6b'} opacity="0.9" />
      )}
      {tokoh === 'Pak Kebun' && (
        <>
          <ellipse cx="50" cy="18" rx="34" ry="9" fill="#c98a2e" />
          <path d="M34 18 Q50 -2 66 18 Z" fill="#e0aa4e" />
          <path d="M78 78 L90 112" stroke="#8a5a3b" strokeWidth="5" strokeLinecap="round" />
          <path d="M84 108 L97 108 L93 124 L86 124 Z" fill="#93a9b5" />
        </>
      )}
      {tokoh === 'Pak Plastik' && (
        <>
          <path d="M27 22 Q50 6 73 22 L73 27 L27 27 Z" fill="#7a8a99" />
          <g transform="translate(76 74) rotate(14)">
            <rect x="-5" y="0" width="10" height="24" rx="4" fill="#bfe3f2" stroke="#2e7fa8" strokeWidth="1.6" />
            <rect x="-3" y="-6" width="6" height="7" rx="2" fill="#2e7fa8" />
            <rect x="-5" y="9" width="10" height="7" fill="#f2b705" opacity="0.85" />
          </g>
        </>
      )}
      {tokoh === 'Kang Kantin' && (
        <>
          <rect x="28" y="12" width="44" height="11" rx="5" fill="#a13b3b" />
          <circle cx="72" cy="17" r="5" fill="#a13b3b" />
          <rect x="80" y="70" width="17" height="5" rx="2.5" fill="#93a9b5" transform="rotate(24 80 70)" />
        </>
      )}
      {tokoh === 'Mbak Rani' && (
        <>
          <circle cx="22" cy="94" r="7" fill="#f2b705" />
          <circle cx="78" cy="94" r="7" fill="#f2b705" />
          <path d="M38 78 Q50 70 62 78 L60 92 Q50 86 40 92 Z" fill="#7fb069" />
        </>
      )}
      {tokoh === 'Sinta' && (
        <>
          <circle cx="41" cy="40" r="9" fill="none" stroke="#16324f" strokeWidth="2.4" />
          <circle cx="59" cy="40" r="9" fill="none" stroke="#16324f" strokeWidth="2.4" />
          <path d="M50 40 L50 40" stroke="#16324f" strokeWidth="2.4" />
          <rect x="66" y="76" width="19" height="25" rx="3" fill="#fdf6e3" stroke="#2e7fa8" strokeWidth="2" transform="rotate(7 75 88)" />
          <path d="M70 84 L82 84 M70 90 L82 90" stroke="#2e7fa8" strokeWidth="2" />
        </>
      )}
      {tokoh === 'Kak Naya' && (
        <>
          <path d="M23 34 Q20 78 30 92 L38 92 Q32 60 34 34 Z" fill="#26301f" />
          <path d="M77 34 Q80 78 70 92 L62 92 Q68 60 66 34 Z" fill="#26301f" />
          <rect x="76" y="80" width="9" height="18" rx="3" fill="#f2b705" transform="rotate(-16 80 89)" />
          <circle cx="86" cy="78" r="5" fill="#ffe89a" />
        </>
      )}
      {tokoh === 'Penilai' && (
        <>
          <circle cx="41" cy="40" r="9" fill="none" stroke="#3a3a3a" strokeWidth="2.4" />
          <circle cx="59" cy="40" r="9" fill="none" stroke="#3a3a3a" strokeWidth="2.4" />
          <circle cx="50" cy="8" r="8" fill="#3a3a3a" />
          <rect x="64" y="72" width="22" height="30" rx="3" fill="#fdf6e3" stroke="#8a5a3b" strokeWidth="2.4" transform="rotate(6 75 87)" />
          <path d="M69 82 L82 82 M69 89 L82 89 M69 96 L78 96" stroke="#93a9b5" strokeWidth="2" />
        </>
      )}
      {tokoh === 'Bu Sari' && (
        <>
          <circle cx="50" cy="8" r="9" fill="#26301f" />
          <path d="M34 66 L66 66 L70 100 L30 100 Z" fill="#2e7fa8" opacity="0.9" />
          <circle cx="50" cy="82" r="5" fill="#ffd75e" />
        </>
      )}
    </g>
  )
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
            fontSize: 9,
            fontWeight: 900,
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
    { siapa: nama, teks: 'Pagi, Pak. Bibitnya sudah datang semua?' },
    { siapa: 'Pak Kebun', teks: 'Sudah. Enam bibit, tapi tempatnya tidak sama-sama enak.' },
    { siapa: 'Magi', teks: 'Kasgot dari pos maggot kubawa ke sini. Keluargaku kerja lembur, tuh.' },
    { siapa: 'Pak Kebun', teks: 'Bagus. Menanam itu gampang, Nak. Merawatnya yang menentukan.' },
    { siapa: 'Pak Kebun', teks: 'Penilai datang sekitar dua minggu lagi. Tanaman harus sempat tumbuh dan bertahan sampai sana.' },
    { siapa: nama, teks: 'Berarti hari ini harus ditata yang rapi, ya Pak.' },
    { siapa: 'Pak Kebun', teks: 'Mau kubantu? Aku bisa menandai tanaman yang kehausan.' },
  ]
}

function naskahReaksiAjak(ajak: Ajak, nama: string): Baris[] {
  if (ajak === 'sekutu') {
    return [
      { siapa: nama, teks: 'Bantu ya, Pak. Saya belum hafal mana yang haus.' },
      { siapa: 'Pak Kebun', teks: 'Siap. Yang haus kutandai, kasgotnya kutambah segenggam dari stokku.' },
      { siapa: 'Magi', teks: 'Tim kebun berangkat! Aku bagian menyemangati dan mengawasi ulat.' },
    ]
  }
  return [
    { siapa: nama, teks: 'Saya coba sendiri dulu, Pak. Biar belajar.' },
    { siapa: 'Pak Kebun', teks: 'Boleh. Kalau bingung, panggil saja. Aku di dekat pohon.' },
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

/** Representasi chibi sederhana NPC (bukan kloning wajah orang). */
function NpcSvg({ baju, rambut, kulit = '#f2c79b', topi = false , tokoh, suasana = 'biasa' }: { baju: string; rambut: string; kulit?: string; topi?: boolean ; tokoh?: string; suasana?: SuasanaNpc }) {
  return (
    <svg viewBox="0 0 100 132" aria-hidden="true">
      <ellipse cx="50" cy="126" rx="26" ry="5" fill="rgba(20,40,25,0.18)" />
      <rect x="36" y="96" width="11" height="24" rx="5" fill="#4a5a3a" />
      <rect x="53" y="96" width="11" height="24" rx="5" fill="#4a5a3a" />
      <ellipse cx="41" cy="122" rx="9" ry="5" fill="#26301f" />
      <ellipse cx="59" cy="122" rx="9" ry="5" fill="#26301f" />
      <path d="M28 62 Q50 52 72 62 L76 100 Q50 108 24 100 Z" fill={baju} />
      <rect x="18" y="64" width="11" height="30" rx="5.5" fill={baju} transform="rotate(8 23 64)" />
      <rect x="71" y="64" width="11" height="30" rx="5.5" fill={baju} transform="rotate(-8 76 64)" />
      <circle cx="50" cy="38" r="27" fill={kulit} />
      <path d="M23 38 Q24 10 50 10 Q76 10 77 38 Q64 22 50 24 Q36 22 23 38 Z" fill={rambut} />
      {topi && (
        <g>
          <path d="M22 30 Q50 4 78 30 Z" fill="#c98a2e" />
          <ellipse cx="50" cy="31" rx="38" ry="7" fill="#a97b2e" />
        </g>
      )}
      <circle cx="41" cy="40" r="3" fill="#26301f" />
      <circle cx="59" cy="40" r="3" fill="#26301f" />
      <path d="M44 50 Q50 55 56 50" stroke="#8a5a3b" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="33" cy="47" r="4" fill="#f4a9a0" opacity="0.65" />
      <circle cx="67" cy="47" r="4" fill="#f4a9a0" opacity="0.65" />
      <CiriTokoh tokoh={tokoh} suasana={suasana} />
    </svg>
  )
}

function MagiSvg({ kondisi = 'biasa' }: { kondisi?: 'biasa' | 'segar' | 'lemas' | 'mekar' }) {
  const badan = kondisi === 'lemas' ? '#9db98a' : kondisi === 'biasa' ? '#7fb069' : '#a8d08d'
  return (
    <svg viewBox="0 0 100 110" aria-hidden="true">
      <ellipse cx="50" cy="102" rx="24" ry="5" fill="rgba(20,40,25,0.18)" />
      {(kondisi === 'mekar' || kondisi === 'segar') && (
        <circle cx="50" cy="58" r="42" fill="rgba(255,215,94,0.3)" />
      )}
      <path d="M50 14 Q82 34 80 68 Q78 98 50 98 Q22 98 20 68 Q18 34 50 14 Z" fill={badan} />
      <path d="M50 14 Q44 2 32 0 Q38 14 50 14 Q56 0 68 0 Q62 14 50 14 Z" fill={kondisi === 'lemas' ? '#7a9a6a' : '#4d8a4f'} />
      {kondisi === 'mekar' && (
        <>
          <circle cx="50" cy="9" r="6" fill="#f4a9a0" />
          <circle cx="42" cy="13" r="5" fill="#f7c3bb" />
          <circle cx="58" cy="13" r="5" fill="#f7c3bb" />
          <circle cx="50" cy="11" r="3" fill="#ffd75e" />
        </>
      )}
      {kondisi === 'segar' && <circle cx="50" cy="10" r="4" fill="#f7c3bb" />}
      <circle cx="39" cy="56" r="4.5" fill="#26301f" />
      <circle cx="61" cy="56" r="4.5" fill="#26301f" />
      <circle cx="40.5" cy="54.5" r="1.5" fill="#fff" />
      <circle cx="62.5" cy="54.5" r="1.5" fill="#fff" />
      {kondisi === 'lemas' ? (
        <path d="M42 74 Q50 68 58 74" stroke="#2f5c33" strokeWidth="3" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M42 70 Q50 77 58 70" stroke="#2f5c33" strokeWidth="3" fill="none" strokeLinecap="round" />
      )}
      <circle cx="30" cy="66" r="5" fill="#f4a9a0" opacity={kondisi === 'lemas' ? 0.35 : 0.7} />
      <circle cx="70" cy="66" r="5" fill="#f4a9a0" opacity={kondisi === 'lemas' ? 0.35 : 0.7} />
    </svg>
  )
}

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

export function Bab4Kebun({ onExit, onSelesai }: { onExit: () => void; onSelesai: () => void }) {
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
  const [kurangiAnimasi, setKurangiAnimasi] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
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
    () => svgAvatar(save.penampilan, save.jenisKelamin),
    [save.penampilan, save.jenisKelamin],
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
    dispatch({
      type: 'SELESAI_BAB_BARU',
      bab: 4,
      pilihan: { ajak, keputusan, plastik, skorMini: skorTerbaik },
    })
    onSelesai()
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
        return [{ nama: 'Pak Kebun', baju: '#4d8a4f', rambut: '#6b6b6b', topi: true }]
      case 'plastikAwal':
      case 'pilihPlastik':
      case 'reaksiPlastik':
        return [{ nama: 'Pak Plastik', baju: '#5a7186', rambut: '#3a3a3a', kulit: '#d9a06b' }]
      case 'penutup':
      case 'hasil':
        return ajak === 'sekutu' ? [{ nama: 'Pak Kebun', baju: '#4d8a4f', rambut: '#6b6b6b', topi: true }] : []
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
        <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: avatarHtml }} style={{ width: '100%', height: '100%' }} />
        {pinTampil && (
          <span className="mb-pin-tas" aria-label="Pin kenangan">
            {pratinjau.pinAkhir}
          </span>
        )}
      </div>
      <span className="mb-tokoh-nama">{nama}</span>
      <DeretPin jumlah={pinTampil ? pratinjau.pinAkhir : (ceritaAwalBab?.pin.length ?? 0)} />
    </div>
  )

  const panggung = (
    <div className={`mb-panggung mb-kebun-pagi${naskah && barisKini && !jeda ? ' mb-panggung-zona-dialog' : ''}${fase.startsWith('pilih') ? ' mb-dekor-berhenti' : ''}`} onPointerDown={ketukPanggungDialog}>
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
        <div className="mb-panel" role="status">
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
                <NpcSvg baju={npc.baju} rambut={npc.rambut} kulit={npc.kulit} topi={npc.topi} tokoh={npc.nama} suasana={npc.nama === 'Pak Plastik' ? (plastik === 'dengar' ? 'senang' : 'sedih') : barisKini?.siapa === npc.nama ? 'senang' : 'biasa'} />
              </div>
              <span className="mb-tokoh-nama">{npc.nama}</span>
            </div>
          ))}
          {avatarPemain()}
          {magiTampil && (
            <div className={kelasTokohBicara('Magi', barisKini?.siapa, pembicaraDiPanggung)}>
              <div className="mb-npc-wadah" style={{ width: 62, height: 84 }}>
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
          <span className="mb45-petak-kosong">petak kosong</span>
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
            className="mb-btn-utama mb45-btn-lebar"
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
              Kasgot · sisa {kasgotSisa}
              <small>Pupuk dari pos maggot Bab 3, menyuburkan tanah.</small>
            </button>
            <button
              type="button"
              className={`mb45-alat${alat === 'mulsa' ? ' mb-aktif' : ''}`}
              aria-pressed={alat === 'mulsa'}
              onClick={() => { klik(); setAlat('mulsa') }}
            >
              Mulsa · sisa {mulsaSisa}
              <small>Daun kering penutup tanah, menjaga lembap.</small>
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
          <button type="button" className="mb-btn-utama mb45-btn-lebar" onClick={() => keLangkah('siram')}>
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
            className="mb-btn-utama mb45-btn-lebar"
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
            <div className="mb-panel-aksi">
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
