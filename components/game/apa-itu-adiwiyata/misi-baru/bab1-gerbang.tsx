'use client'

// Bab 1 cerita baru: Gerbang Tergenang (vertical slice Fase 2).
// Naskah mengikuti rombak-misi-fase1-desain.md Bagian 2: prolog Ibu,
// botol Pak Plastik, investigasi 3 petunjuk, ajak Dimas atau sendiri,
// mini-game aliran saluran + pilah sumbatan, keputusan kunci 3 jalan,
// adegan Pak Plastik 3 jalan, penutup + layar hasil.
// Progres pilihan hanya hidup di sesi bab ini; keluar di tengah bab
// tidak menyimpan apa pun (wajar untuk Fase 2). Penyelesaian dikirim
// sekali lewat dispatch SELESAI_BAB_BARU_1 saat tombol selesai ditekan.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { svgAvatar } from '@/lib/apa-itu-adiwiyata/avatar-svg'
import {
  skorMiniBab1,
  type PilihanBab1,
  HADIAH_DAUN_SENDIRI_BAB_BARU,
  pratinjauHasilBab,
  teksHadiahBab,
} from '@/lib/apa-itu-adiwiyata/misi-baru/cerita-baru'
import { klik, plop, benar, salah, koin } from '../suara'
import { useSuaraDialog } from '../suara-dialog'
import './misi-baru.css'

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
  | 'prolog'
  | 'gerbang'
  | 'pilihBotol'
  | 'investigasi'
  | 'dimasDatang'
  | 'pilihAjak'
  | 'reaksiAjak'
  | 'mini'
  | 'pakKebun'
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

type Botol = PilihanBab1['botol']
type Ajak = PilihanBab1['ajak']
type Keputusan = PilihanBab1['keputusan']
type Plastik = PilihanBab1['plastik']

// ------------------------------------------------------------- naskah ----
// Balon maksimal 2 baris: tiap baris di bawah ini pendek dengan sengaja.

function naskahProlog(nama: string): Baris[] {
  return [
    { siapa: 'Ibu', teks: 'Tasmu sudah Ibu siapkan. Tumbler, kotak makan, payung lipat.' },
    { siapa: 'Ibu', teks: 'Hari ini hujan lagi. Hati-hati di gerbang, biasanya tergenang.' },
    { siapa: nama, teks: 'Bu, grup kelas ramai dari semalam. Katanya tiga minggu lagi ada penilaian.' },
    { siapa: 'Ibu', teks: 'Penilaian Adiwiyata. Sekolahmu mau dilihat tim penilai.' },
    { siapa: 'Ibu', teks: 'Ingat ya, bumi ini kita pinjam dari generasi mendatang.' },
    { siapa: 'Ibu', teks: 'Bukan cuma buat dinilai. Buat ditinggali.' },
    { siapa: 'Grup kelas · Sinta', teks: 'PENILAIAN MINGGU DEPAN. Kita harus kelihatan paling hijau.', grup: true },
    { siapa: 'Grup kelas · Dimas', teks: 'Gerbang banjir lagi woy. Sepatuku resmi jadi akuarium.', grup: true },
    { siapa: 'Grup kelas · Raka', teks: 'Tenang, nanti juga surut sendiri.', grup: true },
    { siapa: nama, teks: '(Raka benar sih. Biasanya juga surut.)' },
  ]
}

function naskahGerbang(nama: string): Baris[] {
  return [
    { siapa: nama, teks: 'Botol siapa ini? Stikernya sudah pudar.' },
    { siapa: 'Raka', teks: 'Wah, rajin banget. Sekalian pel lantainya, dong.' },
    { siapa: 'Teman Raka', teks: 'Hahaha. Biarin aja, nanti juga ada yang beresin.' },
    { siapa: nama, teks: '(...)' },
    { siapa: 'Magi', teks: 'Jangan dibuang lagi ya. Botol itu kasihan.' },
    { siapa: 'Magi', teks: 'Dia sudah jalan jauh. Dari tangan orang, ke tanah, ke saluran.' },
    { siapa: nama, teks: 'Kamu tahu ini botol siapa?' },
    { siapa: 'Magi', teks: 'Tahu. Tapi ceritanya panjang. Dan airnya naik terus, nih.' },
  ]
}

const PETUNJUK = [
  {
    id: 'genangan',
    label: 'Genangan',
    teks: 'Airnya tidak mengalir. Diam saja, makin tinggi.',
    gaya: { left: '8%', bottom: '16%' } as const,
  },
  {
    id: 'saluran',
    label: 'Saluran',
    teks: 'Salurannya tertutup daun dan lumpur. Ada bunyi gluk-gluk.',
    gaya: { right: '10%', bottom: '30%' } as const,
  },
  {
    id: 'jejak',
    label: 'Jejak sampah',
    teks: 'Sachet, sedotan, tutup botol. Kecil-kecil, tapi banyak.',
    gaya: { left: '38%', top: '30%' } as const,
  },
] as const

function naskahDimasDatang(nama: string): Baris[] {
  return [
    { siapa: 'Dimas', teks: 'Kamu juga kena banjir gerbang?' },
    { siapa: 'Dimas', teks: 'Tiap hujan deras begini. Kata Pak Kebun, salurannya mampet.' },
    { siapa: nama, teks: 'Bukan cuma daun. Sampah kecil ikut menyumbat.' },
    { siapa: 'Dimas', teks: 'Mau kubantu angkat tutup salurannya? Berat, lho.' },
    { siapa: 'Magi', teks: 'Airnya sudah sampai mata kaki. Sepatuku tidak punya, jadi aku aman. Kamu tidak.' },
  ]
}

function naskahReaksiAjak(ajak: Ajak, nama: string): Baris[] {
  if (ajak === 'dimas') {
    return [
      { siapa: 'Dimas', teks: 'Oke. Aku pegang senter, kamu yang angkat sumbatannya.' },
      { siapa: 'Dimas', teks: 'Kalau sepatuku basah lagi, kamu traktir gorengan. Dua. Pakai cabai.' },
    ]
  }
  return [
    { siapa: nama, teks: 'Bisa sendiri kok. Kamu masuk kelas saja.' },
    { siapa: 'Dimas', teks: 'Yakin? Ya sudah. Jangan sampai hanyut ya.' },
    { siapa: 'Magi', teks: 'Sendiri itu cepat. Tapi capeknya juga sendiri.' },
  ]
}

function naskahPakKebun(ajak: Ajak, nama: string): Baris[] {
  const baris: Baris[] = [
    { siapa: 'Pak Kebun', teks: 'Wah, sudah mengalir. Siapa yang membereskan?' },
    { siapa: nama, teks: ajak === 'dimas' ? 'Kami, Pak. Tapi salurannya masih penuh sampah kecil.' : 'Saya, Pak. Tapi salurannya masih penuh sampah kecil.' },
    { siapa: 'Pak Kebun', teks: 'Penilaian tiga minggu lagi. Gerbang ini yang pertama dilihat penilai.' },
  ]
  if (ajak === 'dimas') {
    baris.push({ siapa: 'Dimas', teks: 'Kalau cuma hari ini bersih, hujan besok banjir lagi.' })
  }
  baris.push({ siapa: 'Magi', teks: 'Pilihannya di kamu. Aku ikut saja.' })
  return baris
}

function naskahReaksiKeputusan(keputusan: Keputusan, ajak: Ajak, nama: string): Baris[] {
  if (keputusan === 'beresin') {
    const baris: Baris[] = [
      { siapa: nama, teks: 'Kita bersihkan sekalian, pasang saringan, lalu buat piket.' },
      { siapa: 'Pak Kebun', teks: 'Nah, itu baru namanya budaya. Bukan pajangan.' },
    ]
    if (ajak === 'dimas') baris.push({ siapa: 'Dimas', teks: 'Aku piket hari Selasa. Catat ya.' })
    baris.push({ siapa: 'Magi', teks: 'Pin pertama di tasmu. Kecil, tapi nyata.' })
    return baris
  }
  if (keputusan === 'pintas') {
    const baris: Baris[] = [
      { siapa: nama, teks: 'Tutup saja genangannya pakai papan dan karpet. Kelihatan rapi.' },
      { siapa: 'Pak Kebun', teks: 'Rapi sih. Tapi air di bawahnya tetap diam.' },
    ]
    if (ajak === 'dimas') baris.push({ siapa: 'Dimas', teks: 'Penilai lewat, karpet diangkat, banjir lagi. Gitu?' })
    baris.push({ siapa: 'Magi', teks: 'Karpetnya bagus. Airnya tetap sedih.' })
    return baris
  }
  return [
    { siapa: nama, teks: 'Nanti juga surut. Kita sudah terlambat masuk kelas.' },
    { siapa: 'Pak Kebun', teks: 'Ya sudah. Besok hujan lagi, kita lihat saja.' },
    { siapa: 'Magi', teks: 'Kata-kata itu... aku pernah dengar dari seseorang.' },
  ]
}

function naskahPlastikAwal(botol: Botol, nama: string): Baris[] {
  if (botol === 'simpan') {
    return [
      { siapa: 'Pak Plastik', teks: 'Botol itu... kamu simpan?' },
      { siapa: nama, teks: 'Iya. Tadi kupungut di genangan.' },
      { siapa: 'Pak Plastik', teks: 'Cuma satu botol, kok. Tidak mengubah apa-apa.' },
    ]
  }
  return [
    { siapa: 'Pak Plastik', teks: 'Botol di tepi itu punyaku. Kamu tinggalkan saja.' },
    { siapa: nama, teks: 'Maaf. Tadi aku ragu.' },
    { siapa: 'Pak Plastik', teks: 'Tidak apa-apa. Semua orang juga begitu.' },
  ]
}

function naskahReaksiPlastik(plastik: Plastik, nama: string): Baris[] {
  if (plastik === 'dengar') {
    return [
      { siapa: nama, teks: 'Kenapa Bapak bilang begitu?' },
      { siapa: 'Pak Plastik', teks: 'Dulu aku juga memungut. Lalu ditertawakan satu sekolah.' },
      { siapa: 'Pak Plastik', teks: 'Sejak itu aku berhenti. Lebih enak cuek.' },
      { siapa: nama, teks: 'Tadi aku juga ditertawakan.' },
      { siapa: 'Pak Plastik', teks: '...Kamu tetap memungutnya.' },
    ]
  }
  if (plastik === 'ceramah') {
    return [
      { siapa: nama, teks: 'Bapak harusnya peduli. Sampah plastik itu berbahaya.' },
      { siapa: 'Pak Plastik', teks: 'Iya, iya. Ceramahmu sama seperti poster di dinding.' },
      { siapa: 'Pak Plastik', teks: 'Poster tidak pernah ditertawakan, sih.' },
    ]
  }
  return [
    { siapa: nama, teks: 'Haha, iya juga. Satu botol doang, ngapain dipungut.' },
    { siapa: 'Pak Plastik', teks: 'Nah. Kamu cepat belajar.' },
    { siapa: 'Magi', teks: 'Kata-kata itu bukan punyamu. Hati-hati.' },
  ]
}

function naskahPenutup(nama: string, keputusan: Keputusan): Baris[] {
  const barisMagi =
    keputusan === 'beresin'
      ? 'Satu gerbang beres sungguhan. Masih ada kantin, kebun, dan lain-lain.'
      : keputusan === 'pintas'
        ? 'Gerbangnya kelihatan rapi, tapi air di bawah karpet belum beres. Masih ada kantin dan lain-lain.'
        : 'Genangannya masih di sana. Kita belum beres di gerbang, dan kantin sudah menunggu.'
  return [
    { siapa: 'Magi', teks: barisMagi },
    { siapa: nama, teks: 'Penilaian tiga minggu lagi. Kita kejar yang mana dulu?' },
    { siapa: 'Grup kelas · Kang Kantin', teks: 'KANTIN CHAOS. Jam istirahat nanti tolong ya.', grup: true },
    { siapa: 'Magi', teks: 'Tuh, Bab berikutnya sudah memanggil.' },
  ]
}

// ------------------------------------------------------- mini-game ----
// Grid 5 kolom x 4 baris. Air masuk dari genangan di kiri ubin (1,0)
// dan harus keluar di kanan ubin (2,4). Ketuk ubin memutar 90 derajat;
// ubin bersumbatan: ketuk pertama mengangkat sumbatannya untuk dipilah.

const KOLOM = 5
const BARIS_GRID = 4
// arah: 0 utara, 1 timur, 2 selatan, 3 barat
const ARAH = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
] as const

type JenisUbin = 'lurus' | 'belok'
interface Ubin {
  jenis: JenisUbin
  rot: number
}

const UBIN_AWAL: Ubin[] = [
  { jenis: 'belok', rot: 1 }, { jenis: 'lurus', rot: 1 }, { jenis: 'belok', rot: 2 }, { jenis: 'lurus', rot: 0 }, { jenis: 'belok', rot: 3 },
  { jenis: 'lurus', rot: 0 }, { jenis: 'belok', rot: 0 }, { jenis: 'belok', rot: 0 }, { jenis: 'lurus', rot: 0 }, { jenis: 'belok', rot: 1 },
  { jenis: 'lurus', rot: 1 }, { jenis: 'belok', rot: 3 }, { jenis: 'lurus', rot: 0 }, { jenis: 'lurus', rot: 1 }, { jenis: 'lurus', rot: 0 },
  { jenis: 'belok', rot: 0 }, { jenis: 'lurus', rot: 1 }, { jenis: 'belok', rot: 3 }, { jenis: 'lurus', rot: 0 }, { jenis: 'belok', rot: 1 },
]

// Jalur penyelesaian yang dijamin ada + rotasi tujuannya (untuk petunjuk
// sorotan dan hitungan putaran optimal). Jalur lain juga diterima BFS.
const JALUR: { idx: number; rotTujuan: number }[] = [
  { idx: 5, rotTujuan: 1 },
  { idx: 6, rotTujuan: 2 },
  { idx: 11, rotTujuan: 0 },
  { idx: 12, rotTujuan: 1 },
  { idx: 13, rotTujuan: 1 },
  { idx: 14, rotTujuan: 1 },
]

function bukaan(ubin: Ubin): number[] {
  const dasar = ubin.jenis === 'lurus' ? [0, 2] : [0, 1]
  return dasar.map((d) => (d + ubin.rot) % 4)
}

function putaranOptimal(): number {
  return JALUR.reduce((total, langkah) => {
    const awal = UBIN_AWAL[langkah.idx]
    // ubin lurus punya dua rotasi setara (rot dan rot+2)
    const calon = awal.jenis === 'lurus'
      ? [langkah.rotTujuan, (langkah.rotTujuan + 2) % 4]
      : [langkah.rotTujuan]
    const jarak = Math.min(...calon.map((r) => (r - awal.rot + 4) % 4))
    return total + jarak
  }, 0)
}

type BakId = 'organik' | 'anorganik' | 'kertas' | 'residu' | 'b3'
const BAK: { id: BakId; nama: string; warna: string }[] = [
  { id: 'organik', nama: 'Organik', warna: '#4d8a4f' },
  { id: 'anorganik', nama: 'Anorganik', warna: '#3b7ea1' },
  { id: 'kertas', nama: 'Kertas', warna: '#c98a2e' },
  { id: 'residu', nama: 'Residu', warna: '#7a7a7a' },
  { id: 'b3', nama: 'B3', warna: '#a13b3b' },
]

interface Sumbatan {
  id: string
  idx: number
  nama: string
  bakBenar: BakId
  koreksi: string
}

// Klasifikasi sesuai audit: botol plastik Anorganik, daun Organik,
// sachet dan sedotan Residu.
const SUMBATAN: Sumbatan[] = [
  {
    id: 'daun',
    idx: 6,
    nama: 'Gumpalan daun',
    bakBenar: 'organik',
    koreksi: 'Daun itu organik, bisa jadi kompos. Bukan ke bak itu ya.',
  },
  {
    id: 'botol',
    idx: 12,
    nama: 'Botol plastik',
    bakBenar: 'anorganik',
    koreksi: 'Botol plastik masuk Anorganik. Plastik daur ulang di sana.',
  },
  {
    id: 'sachet',
    idx: 14,
    nama: 'Sachet & sedotan',
    bakBenar: 'residu',
    koreksi: 'Sachet dan sedotan itu residu, bukan plastik daur ulang. Kecil, tapi baknya beda.',
  },
]

/** BFS aliran dari genangan. Ubin bersumbatan yang belum terangkat
 *  bisa kemasukan air tapi tidak meneruskannya. */
function hitungAliran(ubin: Ubin[], sumbatanTersisa: Set<number>): Set<number> {
  const basah = new Set<number>()
  const awal = 5
  if (!bukaan(ubin[awal]).includes(3)) return basah
  const antre = [awal]
  basah.add(awal)
  while (antre.length > 0) {
    const kini = antre.shift() as number
    if (sumbatanTersisa.has(kini)) continue
    const r = Math.floor(kini / KOLOM)
    const c = kini % KOLOM
    for (const arah of bukaan(ubin[kini])) {
      const nr = r + ARAH[arah][0]
      const nc = c + ARAH[arah][1]
      if (nr < 0 || nr >= BARIS_GRID || nc < 0 || nc >= KOLOM) continue
      const tetangga = nr * KOLOM + nc
      if (basah.has(tetangga)) continue
      if (!bukaan(ubin[tetangga]).includes((arah + 2) % 4)) continue
      basah.add(tetangga)
      antre.push(tetangga)
    }
  }
  return basah
}

// --------------------------------------------------------- visual ----

function IkonBotol({ kelas }: { kelas?: string }) {
  return (
    <svg className={kelas} viewBox="0 0 24 40" aria-hidden="true">
      <rect x="9" y="1" width="6" height="5" rx="1.5" fill="#2e7fa8" />
      <path d="M9 6 L15 6 L17 12 L17 35 Q17 39 13 39 L11 39 Q7 39 7 35 L7 12 Z" fill="#bfe3f2" stroke="#2e7fa8" strokeWidth="1.6" />
      <rect x="7.5" y="18" width="9" height="9" fill="#f2b705" opacity="0.85" />
    </svg>
  )
}

function IkonBak({ id, kelas }: { id: BakId; kelas?: string }) {
  const jalur: Record<BakId, string> = {
    organik: 'M12 3 C6 8 5 15 12 21 C19 15 18 8 12 3 Z M12 7 L12 19',
    anorganik: 'M10 3 L14 3 L14 6 L16 9 L16 20 Q16 22 14 22 L10 22 Q8 22 8 20 L8 9 L10 6 Z',
    kertas: 'M6 4 L16 4 L19 8 L19 21 L6 21 Z M16 4 L16 8 L19 8',
    residu: 'M7 8 L17 8 L16 21 L8 21 Z M9 8 Q12 3 15 8',
    b3: 'M12 4 L21 20 L3 20 Z M12 10 L12 15 M12 17.5 L12 17.6',
  }
  return (
    <svg className={kelas} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d={jalur[id]} />
    </svg>
  )
}

function IkonSumbatan({ id, kelas }: { id: string; kelas?: string }) {
  if (id === 'botol') return <IkonBotol kelas={kelas} />
  if (id === 'daun') {
    return (
      <svg className={kelas} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3 C6 8 5 15 12 21 C19 15 18 8 12 3 Z" fill="#4d8a4f" />
        <path d="M12 7 L12 19" stroke="#2f5c33" strokeWidth="1.6" />
      </svg>
    )
  }
  return (
    <svg className={kelas} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="8" width="13" height="11" rx="2" fill="#c9ced4" stroke="#7a7a7a" strokeWidth="1.5" />
      <path d="M15 3 L19 3 L15.5 12" stroke="#a13b3b" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </svg>
  )
}

/** Representasi chibi sederhana NPC (bukan kloning wajah orang). */
function NpcSvg({ baju, rambut, kulit = '#f2c79b', payung = false , tokoh, suasana = 'biasa' }: { baju: string; rambut: string; kulit?: string; payung?: boolean ; tokoh?: string; suasana?: SuasanaNpc }) {
  return (
    <svg viewBox="0 0 100 132" aria-hidden="true">
      {payung && (
        <g>
          <path d="M8 34 Q50 -6 92 34 Q71 24 50 34 Q29 24 8 34 Z" fill="#2e7fa8" />
          <path d="M50 16 L50 58" stroke="#5a4632" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      <ellipse cx="50" cy="126" rx="26" ry="5" fill="rgba(20,40,25,0.18)" />
      <rect x="36" y="96" width="11" height="24" rx="5" fill="#33475e" />
      <rect x="53" y="96" width="11" height="24" rx="5" fill="#33475e" />
      <ellipse cx="41" cy="122" rx="9" ry="5" fill="#26301f" />
      <ellipse cx="59" cy="122" rx="9" ry="5" fill="#26301f" />
      <path d="M28 62 Q50 52 72 62 L76 100 Q50 108 24 100 Z" fill={baju} />
      <rect x="18" y="64" width="11" height="30" rx="5.5" fill={baju} transform="rotate(8 23 64)" />
      <rect x="71" y="64" width="11" height="30" rx="5.5" fill={baju} transform="rotate(-8 76 64)" />
      <circle cx="50" cy="38" r="27" fill={kulit} />
      <path d="M23 38 Q24 10 50 10 Q76 10 77 38 Q64 22 50 24 Q36 22 23 38 Z" fill={rambut} />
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

function GerbangSvg() {
  return (
    <svg viewBox="0 0 420 190" aria-hidden="true" style={{ width: '100%', display: 'block' }}>
      <rect x="30" y="46" width="26" height="144" rx="4" fill="#8c5a3b" />
      <rect x="364" y="46" width="26" height="144" rx="4" fill="#8c5a3b" />
      <rect x="18" y="30" width="50" height="18" rx="6" fill="#6e452b" />
      <rect x="352" y="30" width="50" height="18" rx="6" fill="#6e452b" />
      <path d="M43 52 Q210 -14 377 52 L377 74 Q210 16 43 74 Z" fill="#1e4468" />
      <text x="210" y="52" textAnchor="middle" fontSize="21" fontWeight="900" fill="#fdf6e3" fontFamily="inherit">
        SMAN 55 JAKARTA
      </text>
      {Array.from({ length: 9 }, (_, i) => 78 + i * 33).map((x) => (
        <rect key={x} x={x} y="86" width="7" height="104" rx="3" fill="#33506e" />
      ))}
      <rect x="60" y="104" width="300" height="8" rx="4" fill="#33506e" />
      <rect x="60" y="158" width="300" height="8" rx="4" fill="#33506e" />
    </svg>
  )
}

/** Hujan digambar di satu canvas (bukan puluhan elemen DOM beranimasi)
 *  supaya HP kecil tidak patah-patah. Di layar sempit jumlah tetes
 *  separuhnya. Berhenti total saat jeda, kurangi animasi, atau pilihan
 *  tampil (prop berhenti dari pemanggil). */
function Hujan({ deras, berhenti }: { deras: 1 | 2 | 3; berhenti: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => {
    if (berhenti) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let lebar = 0
    let tinggi = 0
    const sesuaikan = () => {
      const r = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      lebar = r.width
      tinggi = r.height
      canvas.width = Math.max(1, Math.round(lebar * dpr))
      canvas.height = Math.max(1, Math.round(tinggi * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    sesuaikan()
    window.addEventListener('resize', sesuaikan)
    const jumlahDasar = deras === 1 ? 26 : deras === 2 ? 48 : 76
    const jumlah = lebar < 420 ? Math.ceil(jumlahDasar / 2) : jumlahDasar
    const tetes = Array.from({ length: jumlah }, (_, i) => ({
      x: (((i * 37.7 + deras * 11) % 100) / 100) * Math.max(lebar, 1),
      y: (((i * 53.3 + deras * 29) % 100) / 100) * Math.max(tinggi, 1),
      kecepatan: 420 + deras * 90 + (i % 5) * 36,
      panjang: 12 + deras * 4 + (i % 3) * 3,
    }))
    let raf = 0
    let terakhir = performance.now()
    const gambar = (kini: number) => {
      const dt = Math.min(0.05, (kini - terakhir) / 1000)
      terakhir = kini
      ctx.clearRect(0, 0, lebar, tinggi)
      ctx.strokeStyle = 'rgba(210, 235, 250, 0.75)'
      ctx.lineWidth = 2
      ctx.lineCap = 'round'
      ctx.beginPath()
      for (const t of tetes) {
        t.y += t.kecepatan * dt
        t.x -= t.kecepatan * 0.21 * dt
        if (t.y > tinggi + 24) {
          t.y = -24
          t.x = Math.random() * (lebar + 40)
        }
        if (t.x < -24) t.x = lebar + 24
        ctx.moveTo(t.x, t.y)
        ctx.lineTo(t.x + t.panjang * 0.21, t.y - t.panjang)
      }
      ctx.stroke()
      raf = requestAnimationFrame(gambar)
    }
    raf = requestAnimationFrame(gambar)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', sesuaikan)
    }
  }, [deras, berhenti])
  if (berhenti) return null
  return <canvas ref={canvasRef} className="mb-hujan-canvas" aria-hidden="true" />
}

/** Saringan di mulut saluran, terpasang bertahap tiga ketukan:
 *  rangka kiri, jeruji bertambah, lalu rapat dengan baut. */
function SaringanSvg({ tahap }: { tahap: number }) {
  const jeruji = [94, 110, 126, 142, 158, 174, 190]
  const jerujiTampil = tahap === 0 ? 0 : tahap === 1 ? 2 : tahap === 2 ? 5 : jeruji.length
  return (
    <svg className="mb-saringan-svg" viewBox="0 0 280 124" aria-hidden="true">
      <rect x="0" y="96" width="280" height="28" rx="8" fill="#4d6353" />
      <ellipse cx="52" cy="104" rx="42" ry="9" fill="#7ec8e8" opacity="0.8" />
      <rect x="66" y="22" width="148" height="76" rx="18" fill="#33506e" />
      <rect x="80" y="34" width="120" height="52" rx="12" fill="#16324f" />
      <path d="M80 74 Q110 62 140 74 Q170 86 200 74 L200 86 L80 86 Z" fill="#2e7fa8" opacity="0.85" />
      {tahap >= 1 && (
        <rect x="80" y="34" width={tahap === 1 ? 56 : 120} height="52" rx="12" fill="none" stroke="#cfd8dc" strokeWidth="5" />
      )}
      {jeruji.slice(0, jerujiTampil).map((x) => (
        <line key={x} x1={x} y1="36" x2={x} y2="84" stroke="#cfd8dc" strokeWidth="5" strokeLinecap="round" />
      ))}
      {tahap >= 3 && (
        <>
          <line x1="82" y1="60" x2="198" y2="60" stroke="#cfd8dc" strokeWidth="5" strokeLinecap="round" />
          {[[86, 40], [194, 40], [86, 80], [194, 80]].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="4" fill="#78909c" stroke="#455a64" strokeWidth="1.6" />
          ))}
          <path d="M58 58 C50 66 50 74 58 80 C66 74 66 66 58 58 Z" fill="#4d8a4f" />
          <rect x="222" y="56" width="12" height="26" rx="5" fill="#bfe3f2" stroke="#2e7fa8" strokeWidth="1.6" transform="rotate(18 228 69)" />
        </>
      )}
      <text x="140" y="116" textAnchor="middle" fontSize="12" fontWeight="800" fill="#fdf6e3">
        mulut saluran
      </text>
    </svg>
  )
}

function UbinSvg({ ubin, adaAir }: { ubin: Ubin; adaAir: boolean }) {
  const warnaPipa = adaAir ? '#7ec8e8' : '#93a9b5'
  const warnaInti = adaAir ? '#d9f1fc' : '#c3d2da'
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true">
      <g transform={`rotate(${ubin.rot * 90} 30 30)`}>
        {ubin.jenis === 'lurus' ? (
          <>
            <rect x="19" y="-2" width="22" height="64" rx="8" fill={warnaPipa} />
            <rect x="25" y="-2" width="10" height="64" fill={warnaInti} />
          </>
        ) : (
          <>
            <path d="M19 -2 L41 -2 L41 19 Q41 41 62 41 L62 19 Q41 19 41 -2" fill="none" />
            <path d="M30 -2 L30 30 L62 30" stroke={warnaPipa} strokeWidth="22" fill="none" />
            <path d="M30 -2 L30 30 L62 30" stroke={warnaInti} strokeWidth="10" fill="none" />
          </>
        )}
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

export function Bab1Gerbang({ onExit, onSelesai }: { onExit: () => void; onSelesai: () => void }) {
  const { save, dispatch } = useCampaign()
  const [ceritaAwalBab] = useState(() => save.ceritaBaru)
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
    (ceritaAwalBab?.babSelesai ?? []).includes(1) || (ceritaAwalBab?.hadiahBab ?? []).includes(1)
  const [riwayat, setRiwayat] = useState<Baris[]>([])
  // Petunjuk lanjut hanya tampil tiga baris pertama dialog sesi ini
  // (pemain ulang tidak perlu diajari lagi), sesudahnya panah saja.
  const [lanjutDialogKe, setLanjutDialogKe] = useState(pernahSelesaiBab ? 3 : 0)
  const sudahDibaca = useRef<Set<string>>(new Set())

  const [botol, setBotol] = useState<Botol>('simpan')
  const [ajak, setAjak] = useState<Ajak>('sendiri')
  const [keputusan, setKeputusan] = useState<Keputusan>('nanti')
  const [plastik, setPlastik] = useState<Plastik>('dengar')
  const [petunjukDitemukan, setPetunjukDitemukan] = useState<Set<string>>(new Set())
  const [barisPetunjuk, setBarisPetunjuk] = useState<Baris | null>(null)
  const [saringanKetuk, setSaringanKetuk] = useState(0)
  const [hariPiket, setHariPiket] = useState<string | null>(null)

  // mini-game
  const [ubin, setUbin] = useState<Ubin[]>(UBIN_AWAL)
  const [sumbatanSisa, setSumbatanSisa] = useState<Set<string>>(new Set(SUMBATAN.map((s) => s.id)))
  const [diangkat, setDiangkat] = useState<Sumbatan | null>(null)
  const [bakDisentuh, setBakDisentuh] = useState<BakId | null>(null)
  const [panduanSelesai, setPanduanSelesai] = useState(false)
  const [putaran, setPutaran] = useState(0)
  const [salahPilah, setSalahPilah] = useState(0)
  const [pilahBenarPertama, setPilahBenarPertama] = useState<Set<string>>(new Set())
  const [pernahSalah, setPernahSalah] = useState<Set<string>>(new Set())
  const [toast, setToast] = useState<Baris>({ siapa: 'Magi', teks: 'Putar ubinnya, sambungkan air genangan ke saluran keluar.' })
  const [miniSelesai, setMiniSelesai] = useState(false)
  const [skorTerbaik, setSkorTerbaik] = useState(0)
  const [skorPercobaan, setSkorPercobaan] = useState(0)
  const [sorotIdx, setSorotIdx] = useState<number | null>(null)
  const [comboPilah, setComboPilah] = useState(0)
  const [comboPilahTerbaik, setComboPilahTerbaik] = useState(0)
  const [daunJatuh, setDaunJatuh] = useState(false)
  const daunSudahJatuh = useRef(false)
  const [momenDiabadikan, setMomenDiabadikan] = useState(false)
  const basahTerbaik = useRef(0)
  const putaranTanpaKemajuan = useRef(0)
  const dimasSudahBicara = useRef(false)
  const terkirim = useRef(false)

  const avatarHtml = useMemo(
    () => svgAvatar(save.penampilan, save.jenisKelamin),
    [save.penampilan, save.jenisKelamin],
  )

  const naskah: Baris[] | null = useMemo(() => {
    switch (fase) {
      case 'prolog': return naskahProlog(nama)
      case 'gerbang': return naskahGerbang(nama)
      case 'dimasDatang': return naskahDimasDatang(nama)
      case 'reaksiAjak': return naskahReaksiAjak(ajak, nama)
      case 'pakKebun': return naskahPakKebun(ajak, nama)
      case 'reaksiKeputusan': return naskahReaksiKeputusan(keputusan, ajak, nama)
      case 'plastikAwal': return naskahPlastikAwal(botol, nama)
      case 'reaksiPlastik': return naskahReaksiPlastik(plastik, nama)
      case 'penutup': return naskahPenutup(nama, keputusan)
      default: return null
    }
  }, [fase, nama, ajak, keputusan, botol, plastik])

  const barisKini = naskah ? naskah[Math.min(idx, naskah.length - 1)] : null
  useSuaraDialog(
    !jeda && !lihatRiwayat && barisKini ? `${fase}:${idx}` : null,
    barisKini?.siapa ?? '',
    barisKini?.teks ?? null,
    !save.muted && save.suaraDialog !== false,
    save.volumeEfek,
  )

  // Catat baris yang tampil ke riwayat + tanda sudah dibaca (untuk Lewati).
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
      case 'prolog': keFase('gerbang'); break
      case 'gerbang': keFase('pilihBotol'); break
      case 'dimasDatang': keFase('pilihAjak'); break
      case 'reaksiAjak': keFase('mini'); break
      case 'pakKebun': keFase('pilihKeputusan'); break
      case 'reaksiKeputusan': keFase('plastikAwal'); break
      case 'plastikAwal': keFase('pilihPlastik'); break
      case 'reaksiPlastik': keFase('penutup'); break
      case 'penutup': keFase('hasil'); break
      default: break
    }
  }, [naskah, idx, fase, keFase])

  // Enter / Spasi mempercepat dialog (tombol fokus dibiarkan native).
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

  // Lewati hanya bila semua sisa baris adegan ini sudah pernah dibaca
  // dalam sesi bab ini.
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
  const sumbatanIdxSisa = useMemo(
    () => new Set(SUMBATAN.filter((s) => sumbatanSisa.has(s.id)).map((s) => s.idx)),
    [sumbatanSisa],
  )
  const basah = useMemo(() => hitungAliran(ubin, sumbatanIdxSisa), [ubin, sumbatanIdxSisa])
  const aliranKeluar = basah.has(14) && bukaan(ubin[14]).includes(1) && !sumbatanIdxSisa.has(14)

  // Panduan dua aksi pertama: putar ubin mulut saluran (idx 5) sampai
  // membuka ke genangan dan ke kanan, lalu angkat gumpalan daun
  // (idx 6). Sorotan mengikuti keadaan nyata; sesudah keduanya beres
  // panduan hilang dan pemain bebas. Toast Magi tetap seperti semula.
  const ubinAwalBenar = bukaan(ubin[5]).includes(3) && bukaan(ubin[5]).includes(1)
  const daunTersisa = sumbatanSisa.has('daun')
  const tahapPanduan: 'putar' | 'angkat' | null =
    panduanSelesai || miniSelesai || diangkat ? null : !ubinAwalBenar ? 'putar' : daunTersisa ? 'angkat' : null
  useEffect(() => {
    if (ubinAwalBenar && !daunTersisa) setPanduanSelesai(true)
  }, [ubinAwalBenar, daunTersisa])

  const periksaSelesaiMini = useCallback(
    (ubinBaru: Ubin[], sisaBaru: Set<string>, putaranBaru: number, salahBaru: number, benarPertama: Set<string>) => {
      const basahBaru = hitungAliran(ubinBaru, new Set(SUMBATAN.filter((s) => sisaBaru.has(s.id)).map((s) => s.idx)))
      const keluar = basahBaru.has(14) && bukaan(ubinBaru[14]).includes(1)
      if (keluar && sisaBaru.size === 0) {
        const skor = skorMiniBab1({
          selesai: true,
          sumbatanBenar: benarPertama.size,
          totalSumbatan: SUMBATAN.length,
          salahPilah: salahBaru,
          putaran: putaranBaru,
          putaranOptimal: putaranOptimal(),
        })
        setSkorPercobaan(skor)
        setSkorTerbaik((s) => Math.max(s, skor))
        setMiniSelesai(true)
        setSorotIdx(null)
        setToast({ siapa: nama, teks: 'Mengalir. Akhirnya mengalir.' })
        plop()
        koin()
        getarAman([30, 40, 60])
        rayakan('#7ec8e8', 'Aliran tersambung!')
        return true
      }
      return false
    },
    [nama, rayakan],
  )

  const sorotPetunjuk = useCallback(() => {
    for (const langkah of JALUR) {
      const sumbatanDiSini = SUMBATAN.find((s) => s.idx === langkah.idx && sumbatanSisa.has(s.id))
      if (sumbatanDiSini) {
        setSorotIdx(langkah.idx)
        setToast({ siapa: 'Magi', teks: `Di ubin yang menyala itu ada ${sumbatanDiSini.nama.toLowerCase()}. Ketuk untuk mengangkatnya.` })
        return
      }
      const kini = ubin[langkah.idx]
      const tujuan = { jenis: kini.jenis, rot: langkah.rotTujuan }
      const sama = bukaan(kini).slice().sort().join() === bukaan(tujuan).slice().sort().join()
      if (!sama) {
        setSorotIdx(langkah.idx)
        setToast({ siapa: 'Magi', teks: 'Ubin yang menyala itu arahnya belum pas. Ketuk untuk memutarnya.' })
        return
      }
    }
    setSorotIdx(null)
  }, [ubin, sumbatanSisa])

  const ketukUbin = (i: number) => {
    if (miniSelesai || jeda) return
    const sumbatan = SUMBATAN.find((s) => s.idx === i && sumbatanSisa.has(s.id))
    if (sumbatan) {
      klik()
      setDiangkat(sumbatan)
      setSorotIdx(null)
      if (ajak === 'dimas' && sumbatan.id === 'sachet' && !dimasSudahBicara.current) {
        dimasSudahBicara.current = true
        setToast({ siapa: 'Dimas', teks: 'Di pojok itu, ada sachet nyangkut. Kelihatan?' })
      } else {
        setToast({ siapa: 'Magi', teks: `${sumbatan.nama} terangkat. Masuk bak yang mana ya?` })
      }
      return
    }
    klik()
    const ubinBaru = ubin.map((u, j) => (j === i ? { ...u, rot: (u.rot + 1) % 4 } : u))
    const putaranBaru = putaran + 1
    setUbin(ubinBaru)
    setPutaran(putaranBaru)
    if (sorotIdx === i) setSorotIdx(null)
    const basahBaru = hitungAliran(ubinBaru, sumbatanIdxSisa)
    if (basahBaru.size > basahTerbaik.current) {
      basahTerbaik.current = basahBaru.size
      putaranTanpaKemajuan.current = 0
    } else {
      putaranTanpaKemajuan.current += 1
      if (putaranTanpaKemajuan.current >= 6) {
        putaranTanpaKemajuan.current = 0
        // sorotan petunjuk otomatis sesudah beberapa putaran buntu
        setTimeout(() => sorotPetunjuk(), 0)
      }
    }
    periksaSelesaiMini(ubinBaru, sumbatanSisa, putaranBaru, salahPilah, pilahBenarPertama)
    if (putaranBaru === 7 && !daunSudahJatuh.current) {
      daunSudahJatuh.current = true
      setDaunJatuh(true)
      guncangAkar()
      getarAman(45)
      setToast({ siapa: 'Magi', teks: 'Hujan makin deras, daun jatuh menutup mulut saluran. Singkirkan dulu, combo-mu aman.' })
    }
  }

  const ketukBak = (bak: BakId) => {
    if (!diangkat || jeda) return
    if (bak !== diangkat.bakBenar) {
      salah()
      if (ajak === 'dimas' && comboPilah > 0) {
        setToast({ siapa: 'Dimas', teks: 'Eits, nampannya kutahan. Combo-mu tidak putus, coba bak lain.' })
      }
      setComboPilah(ajak === 'dimas' ? comboPilah : 0)
      const salahBaru = salahPilah + 1
      setSalahPilah(salahBaru)
      setPernahSalah((s) => new Set(s).add((diangkat as Sumbatan).id))
      if (!(ajak === 'dimas' && comboPilah > 0)) {
        setToast({ siapa: 'Magi', teks: diangkat.koreksi })
      }
      return
    }
    const comboBaru = comboPilah + 1
    setComboPilah(comboBaru)
    setComboPilahTerbaik((c) => Math.max(c, comboBaru))
    benar(comboBaru)
    if (comboBaru >= 2) rayakan('#7fb069', `Combo pilah ${comboBaru}!`, 50, 62)
    plop()
    const sisaBaru = new Set(sumbatanSisa)
    sisaBaru.delete(diangkat.id)
    const benarPertama = new Set(pilahBenarPertama)
    if (!pernahSalah.has(diangkat.id)) benarPertama.add(diangkat.id)
    setPilahBenarPertama(benarPertama)
    setSumbatanSisa(sisaBaru)
    const pertamaTerangkat = sumbatanSisa.size === SUMBATAN.length
    setDiangkat(null)
    if (!periksaSelesaiMini(ubin, sisaBaru, putaran, salahPilah, benarPertama)) {
      if (ajak === 'dimas' && comboBaru >= 2 && sisaBaru.size > 0) {
        // Kemampuan sekutu terasa nyata: senter Dimas menyorot sumbatan
        // berikutnya begitu combo-mu jalan.
        setTimeout(() => sorotPetunjuk(), 0)
        setToast({ siapa: 'Dimas', teks: `Combo ${comboBaru}. Senterku menyorot sumbatan berikutnya, tuh yang menyala.` })
      } else {
        setToast(
          pertamaTerangkat
            ? { siapa: 'Magi', teks: 'Nah! Airnya mulai jalan.' }
            : { siapa: 'Magi', teks: 'Beres satu. Salurannya makin lega.' },
        )
      }
    }
  }

  // Bak pilah aman salah ketuk: jari menyentuh hanya menampilkan nama
  // bak besar-besar; pilihan terjadi saat jari dilepas di dalam bak
  // yang sama. Geser keluar sebelum lepas membatalkan, tanpa hukuman.
  const diDalamBak = (e: React.PointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
  }
  const mulaiSentuhBak = (bak: BakId) => (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Tanpa capture pun rect-check saat lepas tetap menjaga pilihan.
    }
    setBakDisentuh(bak)
  }
  const geserSentuhBak = (bak: BakId) => (e: React.PointerEvent<HTMLButtonElement>) => {
    if (bakDisentuh === bak && !diDalamBak(e)) setBakDisentuh(null)
  }
  const lepasSentuhBak = (bak: BakId) => (e: React.PointerEvent<HTMLButtonElement>) => {
    const memilih = bakDisentuh === bak && diDalamBak(e)
    setBakDisentuh(null)
    if (memilih) ketukBak(bak)
  }

  const ulangMini = () => {
    klik()
    setUbin(UBIN_AWAL)
    setSumbatanSisa(new Set(SUMBATAN.map((s) => s.id)))
    setDiangkat(null)
    setBakDisentuh(null)
    setPutaran(0)
    setSalahPilah(0)
    setPilahBenarPertama(new Set())
    setPernahSalah(new Set())
    setMiniSelesai(false)
    setSorotIdx(null)
    setComboPilah(0)
    setDaunJatuh(false)
    daunSudahJatuh.current = false
    basahTerbaik.current = 0
    putaranTanpaKemajuan.current = 0
    setToast({ siapa: 'Magi', teks: 'Sekali lagi. Hasil terbaikmu yang dipakai.' })
  }

  const derasHujan: 1 | 2 | 3 = putaran >= 14 ? 3 : putaran >= 7 ? 2 : 1

  // ---------------------------------------------------------- hasil ----
  const pratinjau = pratinjauHasilBab(ceritaAwalBab, 1, {
    sendiri: ajak === 'sendiri',
    keputusan,
    skorMiniSesi: skorTerbaik,
  })
  const deltaKeputusan = pratinjau.deltaKeputusan
  const bersihAwal = pratinjau.aspekAwal
  const bersihAkhir = pratinjau.aspekAkhir

  const selesaiBab = () => {
    if (terkirim.current) return
    terkirim.current = true
    klik()
    const pilihan: PilihanBab1 = { botol, ajak, keputusan, plastik, skorMini: skorTerbaik }
    dispatch({ type: 'SELESAI_BAB_BARU_1', pilihan })
    onSelesai()
  }

  const pasangSaringan = () => {
    if (saringanKetuk >= 3) return
    const berikut = saringanKetuk + 1
    setSaringanKetuk(berikut)
    if (berikut >= 3) {
      benar(1)
      plop()
      getarAman([30, 40, 60])
      rayakan('#7ec8e8', 'Saringan terpasang', 50, 68)
    } else {
      klik()
      getarAman(berikut === 1 ? 25 : [20, 30, 20])
    }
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
  const faseSesudahMini: Fase[] = ['pakKebun', 'pilihKeputusan', 'langkahBeresin', 'reaksiKeputusan', 'plastikAwal', 'pilihPlastik', 'reaksiPlastik', 'penutup', 'hasil']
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
  const diRumah = fase === 'prolog'
  const cerah = keputusan === 'beresin' && (fase === 'penutup' || fase === 'hasil')
  const tampilKarpet = keputusan === 'pintas' && ['reaksiKeputusan', 'plastikAwal', 'pilihPlastik', 'reaksiPlastik', 'penutup', 'hasil'].includes(fase)
  const tampilSaringan = keputusan === 'beresin' && ['langkahBeresin', 'reaksiKeputusan', 'plastikAwal', 'pilihPlastik', 'reaksiPlastik', 'penutup', 'hasil'].includes(fase)
  const genanganSurut = ['pakKebun', 'pilihKeputusan', 'langkahBeresin'].includes(fase) || (keputusan === 'beresin' && ['reaksiKeputusan', 'plastikAwal', 'pilihPlastik', 'reaksiPlastik', 'penutup', 'hasil'].includes(fase))
  const hujanTampil = !diRumah && fase !== 'sampul' && !cerah && fase !== 'hasil'
  const pinTampil = keputusan === 'beresin' && ['reaksiKeputusan', 'plastikAwal', 'pilihPlastik', 'reaksiPlastik', 'penutup', 'hasil'].includes(fase)
  const botolTampil = botol === 'simpan' && !['sampul', 'prolog', 'gerbang', 'pilihBotol'].includes(fase)

  const npcTampil: { nama: string; baju: string; rambut: string; kulit?: string; payung?: boolean }[] = (() => {
    switch (fase) {
      case 'prolog': return [{ nama: 'Ibu', baju: '#c96f3b', rambut: '#4a3226' }]
      case 'gerbang':
      case 'pilihBotol': return [{ nama: 'Raka', baju: '#a13b3b', rambut: '#26301f' }]
      case 'dimasDatang':
      case 'pilihAjak':
      case 'reaksiAjak': return [{ nama: 'Dimas', baju: '#f2b705', rambut: '#26301f', payung: ajak === 'dimas' }]
      case 'pakKebun':
      case 'pilihKeputusan':
      case 'langkahBeresin':
      case 'reaksiKeputusan': {
        const daftar: { nama: string; baju: string; rambut: string; kulit?: string; payung?: boolean }[] = [
          { nama: 'Pak Kebun', baju: '#4d8a4f', rambut: '#6b6b6b' },
        ]
        if (ajak === 'dimas') daftar.push({ nama: 'Dimas', baju: '#f2b705', rambut: '#26301f', payung: true })
        return daftar
      }
      case 'plastikAwal':
      case 'pilihPlastik':
      case 'reaksiPlastik': return [{ nama: 'Pak Plastik', baju: '#5a7186', rambut: '#3a3a3a', kulit: '#d9a06b' }]
      case 'penutup':
      case 'hasil': return ajak === 'dimas' ? [{ nama: 'Dimas', baju: '#f2b705', rambut: '#26301f' }] : []
      default: return []
    }
  })()
  const magiTampil = !['sampul', 'prolog', 'mini'].includes(fase)

  const pembicaraDiPanggung =
    !!barisKini &&
    (barisKini.siapa === nama || barisKini.siapa === 'Magi' || npcTampil.some((n) => n.nama === barisKini.siapa))

  const avatarPemain = (besar = false) => (
    <div className={besar ? 'mb-tokoh' : kelasTokohBicara(nama, barisKini?.siapa, pembicaraDiPanggung)}>
      <div className={`mb-avatar-wadah${besar ? ' mb-avatar-besar' : ''}`} style={{ filter: 'drop-shadow(0 4px 6px rgba(22,50,79,0.35))' }}>
        <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: avatarHtml }} style={{ width: '100%', height: '100%' }} />
        {botolTampil && <IkonBotol kelas="mb-botol-tas" />}
        {pinTampil && <span className="mb-pin-tas" aria-label="Pin kenangan">{pratinjau.pinAkhir}</span>}
      </div>
      <span className="mb-tokoh-nama">{nama}</span>
      <DeretPin jumlah={pinTampil ? pratinjau.pinAkhir : (ceritaAwalBab?.pin.length ?? 0)} />
    </div>
  )

  const panggung = (
    <div className={`mb-panggung${diRumah ? ' mb-rumah' : ''}${cerah ? ' mb-cerah' : ''}${naskah && barisKini && !jeda ? ' mb-panggung-zona-dialog' : ''}${fase.startsWith('pilih') ? ' mb-dekor-berhenti' : ''}`} onPointerDown={ketukPanggungDialog}>
      <div className="mb-langit-dekor" aria-hidden="true">
        {cerah && <div className="mb-matahari" />}
        {!diRumah && (
          <>
            <div className="mb-awan" style={{ top: 18, left: '6%' }} />
            <div className="mb-awan" style={{ top: 52, right: '4%', width: 92 }} />
          </>
        )}
      </div>
      {!diRumah && fase !== 'sampul' && (
        <div className="mb-gerbang" aria-hidden="true">
          <GerbangSvg />
        </div>
      )}
      <div className="mb-tanah" aria-hidden="true" />
      {!diRumah && fase !== 'sampul' && (
        <div className={`mb-genangan${genanganSurut ? ' mb-surut' : ''}`} aria-hidden="true" />
      )}
      {tampilKarpet && <div className="mb-karpet" aria-hidden="true" />}
      {tampilSaringan && (
        <div
          className="mb-saringan"
          aria-hidden="true"
          style={
            fase === 'langkahBeresin'
              ? {
                  clipPath: `inset(0 ${100 - (saringanKetuk / 3) * 100}% 0 0)`,
                  opacity: saringanKetuk === 0 ? 0.25 : 1,
                }
              : undefined
          }
        />
      )}
      {hujanTampil && <Hujan deras={fase === 'mini' ? derasHujan : 2} berhenti={jeda || kurangiAnimasi || fase.startsWith('pilih')} />}

      {fase === 'sampul' ? (
        <div className="mb-sampul">
          <span className="mb-sampul-bab">Bab 1</span>
          <h1 className="mb-sampul-judul">Gerbang Tergenang</h1>
          <p className="mb-sampul-tugas">Cari tahu kenapa gerbang banjir.</p>
          {pernahSelesaiBab && (
            <p style={{ fontWeight: 700, fontSize: 13, margin: '2px 0 8px' }}>
              Kamu sudah pernah menyelesaikan bab ini. Dialog bisa dilewati, mini-game bisa dikejar skor terbaiknya.
            </p>
          )}
          {avatarPemain(true)}
          <button type="button" className="mb-btn-utama" onClick={() => { klik(); keFase('prolog') }}>
            Mulai
          </button>
          <button type="button" className="mb-btn-kecil" onClick={keluar}>
            Keluar
          </button>
        </div>
      ) : fase === 'hasil' ? (
        <div className="mb-panel" role="status">
          <h2>Bab 1 selesai</h2>
          <p>Kebersihan gerbang</p>
          <p className="mb-angka-besar">{bersihAwal} → {bersihAkhir}</p>
          <div className="mb-bar-aspek" aria-hidden="true">
            <div className="mb-bar-isi" style={{ width: `${bersihAkhir}%` }} />
          </div>
          <p>
            Mini-game aliran +{pratinjau.skorMiniTerbaik}, keputusanmu {deltaKeputusan >= 0 ? `+${deltaKeputusan}` : deltaKeputusan}.
          </p>
          {keputusan === 'beresin' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">{pratinjau.pinAkhir}</span>
              Pin kenangan nomor {pratinjau.pinAkhir} terpasang di tasmu. Saringan saluran akan bekerja saat hujan berikutnya.
            </div>
          )}
          {keputusan === 'pintas' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">~</span>
              Karpet di gerbang masih basah. Air di bawahnya belum ke mana-mana.
            </div>
          )}
          {keputusan === 'nanti' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">~</span>
              Genangan masih bertahan dan sepatumu basah. Besok hujan lagi, kita lihat saja.
            </div>
          )}
          {ajak === 'dimas' ? (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">D</span>
              Dimas jadi sekutumu. Ia akan membantu di kantin nanti.
            </div>
          ) : (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">D</span>
              Dimas menyapa biasa saja. Ia tidak ikut membantu kali ini.
            </div>
          )}
          <div className="mb-baris-hasil">
            <span className="mb-ikon-bulat">B</span>
            {botol === 'simpan'
              ? 'Botol Pak Plastik tersimpan di tasmu. Ceritanya belum selesai.'
              : 'Botol yang ditinggalkan akan muncul lagi di saluran. Magi pasti mengenalinya.'}
          </div>
          {keputusan === 'beresin' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">L</span>
              Lencana kebiasaan nyata terbuka: pungut satu sampah di jalanmu hari ini, walau bukan sampahmu.
            </div>
          )}
          <div className="mb-baris-hasil">
            <span className="mb-ikon-bulat">K</span>
            {teksHadiahBab(pratinjau)}
          </div>
          <div className="mb-panel-aksi">
            <button
              type="button"
              className="mb-btn-biru"
              disabled={momenDiabadikan}
              onClick={() => {
                setMomenDiabadikan(true)
                koin()
                getarAman([25, 35, 25])
                rayakan('#ffd75e', 'Momen gerbang diabadikan')
              }}
            >
              {momenDiabadikan ? 'Momen diabadikan: gerbang sesudah hujan' : 'Abadikan momen gerbang ini'}
            </button>
          </div>
          <div className="mb-panel-aksi">
            <button type="button" className="mb-btn-utama" onClick={selesaiBab}>
              Selesai
            </button>
          </div>
        </div>
      ) : (
        <>
          {fase === 'investigasi' &&
            PETUNJUK.map((p) => {
              const sudah = petunjukDitemukan.has(p.id)
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`mb-petunjuk${sudah ? ' mb-sudah' : ''}`}
                  style={p.gaya}
                  aria-label={`Petunjuk ${p.label}${sudah ? ' (sudah dilihat)' : ''}`}
                  onClick={() => {
                    klik()
                    setPetunjukDitemukan((s) => new Set(s).add(p.id))
                    const baris = { siapa: nama, teks: p.teks }
                    setBarisPetunjuk(baris)
                    setRiwayat((r) => (r.some((x) => x.teks === p.teks) ? r : [...r, baris]))
                  }}
                >
                  {sudah ? '✓' : '?'}
                  <span className="mb-petunjuk-label">{p.label}</span>
                </button>
              )
            })}
          <div className="mb-tokoh-baris">
            {npcTampil.map((npc) => (
              <div className={kelasTokohBicara(npc.nama, barisKini?.siapa, pembicaraDiPanggung)} key={npc.nama}>
                <div className="mb-npc-wadah">
                  <NpcSvg baju={npc.baju} rambut={npc.rambut} kulit={npc.kulit} payung={npc.payung} tokoh={npc.nama} suasana={npc.nama === 'Pak Plastik' ? (plastik === 'dengar' ? 'senang' : 'sedih') : barisKini?.siapa === npc.nama ? 'senang' : 'biasa'} />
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
        </>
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
    if (fase === 'pilihBotol') {
      return (
        <div className="mb-pilihan-baris" role="group" aria-label="Pilihan botol">
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setBotol('simpan'); keFase('investigasi') }} onClick={(e) => { if (e.detail === 0) { klik(); setBotol('simpan'); keFase('investigasi') } }}>
            Simpan di tas
            <small>Botol itu ikut bersamamu.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setBotol('tinggal'); keFase('investigasi') }} onClick={(e) => { if (e.detail === 0) { klik(); setBotol('tinggal'); keFase('investigasi') } }}>
            Buang lagi ke tepi
            <small>Taruh kembali di tepi genangan.</small>
          </button>
        </div>
      )
    }
    if (fase === 'investigasi') {
      const lengkap = petunjukDitemukan.size >= PETUNJUK.length
      return (
        <div className="mb-dialog-wadah">
          <div className={`mb-dialog`} style={{ cursor: 'default' }}>
            <span className="mb-dialog-nama">{barisPetunjuk ? barisPetunjuk.siapa : 'Tugas'}</span>
            <p className="mb-dialog-teks">
              {barisPetunjuk ? barisPetunjuk.teks : 'Ketuk tiga petunjuk di gerbang: genangan, saluran, dan jejak sampah.'}
            </p>
            <span className="mb-dialog-lanjut">
              <span>Petunjuk ditemukan: {petunjukDitemukan.size} dari {PETUNJUK.length}</span>
            </span>
          </div>
          {lengkap && (
            <button type="button" className="mb-btn-utama" style={{ marginTop: 10, width: '100%' }} onClick={() => { klik(); keFase('dimasDatang') }}>
              Lanjut
            </button>
          )}
        </div>
      )
    }
    if (fase === 'pilihAjak') {
      return (
        <div className="mb-pilihan-baris" role="group" aria-label="Pilihan ajak">
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setAjak('dimas'); keFase('reaksiAjak') }} onClick={(e) => { if (e.detail === 0) { klik(); setAjak('dimas'); keFase('reaksiAjak') } }}>
            Ajak Dimas
            <small>Ia memegang senter dan menandai sumbatan.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setAjak('sendiri'); keFase('reaksiAjak') }} onClick={(e) => { if (e.detail === 0) { klik(); setAjak('sendiri'); keFase('reaksiAjak') } }}>
            Kerjakan sendiri
            <small>Lebih cepat terasa, tanpa penanda bantuan.{pratinjau.sudahPernahHadiah ? ' Hadiah bab sudah pernah diterima, tidak ada Koin Daun tambahan.' : ` Selesai pertama kali sendiri: +${HADIAH_DAUN_SENDIRI_BAB_BARU} Koin Daun.`}</small>
          </button>
        </div>
      )
    }
    if (fase === 'pilihKeputusan') {
      return (
        <div className="mb-pilihan-baris" role="group" aria-label="Keputusan kunci">
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('beresin'); keFase('langkahBeresin') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('beresin'); keFase('langkahBeresin') } }}>
            Beresin sungguhan
            <small>Bersihkan sekalian, pasang saringan, buat piket.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('pintas'); keFase('reaksiKeputusan') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('pintas'); keFase('reaksiKeputusan') } }}>
            Jalan pintas
            <small>Tutup genangan pakai papan dan karpet.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('nanti'); keFase('reaksiKeputusan') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('nanti'); keFase('reaksiKeputusan') } }}>
            Nanti saja
            <small>Sudah terlambat masuk kelas.</small>
          </button>
        </div>
      )
    }
    if (fase === 'langkahBeresin') {
      const saringanBeres = saringanKetuk >= 3
      const teksSaringan =
        saringanKetuk === 0
          ? 'Ketuk saringan untuk mulai memasang'
          : saringanKetuk === 1
            ? 'Rangkanya terpasang. Ketuk lagi'
            : saringanKetuk === 2
              ? 'Jerujinya hampir rapat. Satu ketukan lagi'
              : 'Saringan terpasang rapat'
      return (
        <div className="mb-langkah">
          <p className="mb-langkah-judul">Langkah ekstra: pasang saringan di mulut saluran.</p>
          <button
            type="button"
            className="mb-pilihan mb-saringan-langkah"
            disabled={saringanBeres}
            aria-label={`Pasang saringan, tahap ${saringanKetuk} dari 3. ${teksSaringan}`}
            onPointerDown={pasangSaringan}
            onClick={(e) => { if (e.detail === 0) pasangSaringan() }}
          >
            <SaringanSvg tahap={saringanKetuk} />
            <span>{teksSaringan} ({saringanKetuk}/3)</span>
            <small>Saringan menahan sampah kecil sebelum masuk saluran.</small>
          </button>
          <p className="mb-langkah-judul">Buat jadwal piket saluran. Ketuk hari piketmu di kalender.</p>
          <div className="mb-hari-baris" role="group" aria-label="Kalender hari piket">
            {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'].map((hari) => (
              <button
                key={hari}
                type="button"
                className={`mb-hari${hariPiket === hari ? ' mb-dipilih' : ''}`}
                aria-pressed={hariPiket === hari}
                aria-label={`Piket hari ${hari}`}
                onClick={() => { klik(); getarAman(20); setHariPiket(hari) }}
              >
                <span className="mb-kalender-atas" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
                <span>{hari}</span>
                <span className="mb-kalender-centang" aria-hidden="true">
                  {hariPiket === hari ? '✓ piketmu' : ''}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="mb-btn-utama"
            disabled={!saringanBeres || !hariPiket}
            style={{ opacity: !saringanBeres || !hariPiket ? 0.55 : 1 }}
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
            <small>Tanya kenapa ia bilang begitu.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setPlastik('ceramah'); keFase('reaksiPlastik') }} onClick={(e) => { if (e.detail === 0) { klik(); setPlastik('ceramah'); keFase('reaksiPlastik') } }}>
            Ceramahi
            <small>Jelaskan bahaya sampah plastik.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setPlastik('tawa'); keFase('reaksiPlastik') }} onClick={(e) => { if (e.detail === 0) { klik(); setPlastik('tawa'); keFase('reaksiPlastik') } }}>
            Ikut menertawakan
            <small>Satu botol memang tidak mengubah apa-apa.</small>
          </button>
        </div>
      )
    }
    return null
  })()

  const areaMini = fase === 'mini' && (
    <div className="mb-mini">
      <Hujan deras={derasHujan} berhenti={jeda || kurangiAnimasi || !!diangkat || miniSelesai} />
      <div className="mb-mini-info">
        <span>Aliran saluran</span>
        <span className="mb-mini-skor">
          Sumbatan {SUMBATAN.length - sumbatanSisa.size}/{SUMBATAN.length} · Putaran {putaran}
          {comboPilah >= 2 ? ` · Combo pilah ${comboPilah}` : ''}
        </span>
      </div>
      <div className="mb-toast" role="status">
        <b>{toast.siapa}: </b>
        {toast.teks}
      </div>
      {tahapPanduan && (
        <div className="mb-panduan-langkah" role="status">
          {tahapPanduan === 'putar'
            ? 'Langkah 1: putar ubin yang menyala ini'
            : 'Langkah 2: angkat sumbatan yang menyala ini'}
        </div>
      )}
      <div className="mb-grid-wadah">
        <div className="mb-sumber" aria-hidden="true">
          <span>GENANGAN</span>
          <span>→</span>
        </div>
        <div className="mb-grid" role="group" aria-label="Grid ubin saluran">
          {ubin.map((u, i) => {
            const sumbatan = SUMBATAN.find((s) => s.idx === i && sumbatanSisa.has(s.id))
            return (
              <button
                key={i}
                type="button"
                className={`mb-ubin${basah.has(i) ? ' mb-ada-air' : ''}${sorotIdx === i ? ' mb-sorot' : ''}${(tahapPanduan === 'putar' && i === 5) || (tahapPanduan === 'angkat' && i === 6) ? ' mb-panduan' : ''}`}
                aria-label={
                  sumbatan
                    ? `Ubin tersumbat ${sumbatan.nama}. Ketuk untuk mengangkat.`
                    : `Ubin saluran ${u.jenis}. Ketuk untuk memutar.`
                }
                onClick={() => ketukUbin(i)}
              >
                <UbinSvg ubin={u} adaAir={basah.has(i)} />
                {sumbatan && (
                  <span className={`mb-sumbatan${ajak === 'dimas' ? ' mb-terang' : ''}`}>
                    <IkonSumbatan id={sumbatan.id} kelas="mb-sumbatan-ikon" />
                    {sumbatan.nama}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <div className="mb-keluar" aria-hidden="true">
          <span>→</span>
          <span>SALURAN KELUAR</span>
        </div>
      </div>

      {daunJatuh && !miniSelesai && (
        <div className="mb-mini-aksi">
          <button
            type="button"
            className="mb-btn-utama"
            onClick={() => {
              setDaunJatuh(false)
              benar(comboPilah + 1)
              getarAman(30)
              rayakan('#7fb069', 'Daun tersingkir!', 50, 55)
              setToast({ siapa: 'Magi', teks: 'Daunnya tersingkir. Saluran bernapas lagi.' })
            }}
          >
            Singkirkan daun yang jatuh
          </button>
        </div>
      )}
      {miniSelesai ? (
        <div className="mb-panel mb-panel-mini" style={{ margin: 0 }}>
          <h2>Aliran tersambung</h2>
          <p className="mb-panel-ringkasan">
            Skor <b>{skorPercobaan}</b> dari 20 · terbaik <b>{pratinjau.skorMiniTerbaik}</b>
            {comboPilahTerbaik >= SUMBATAN.length ? ' · combo pilah penuh' : ''}
          </p>
          <div className="mb-panel-aksi">
            <button type="button" className="mb-btn-utama" onClick={() => { klik(); keFase('pakKebun') }}>
              Lanjut
            </button>
            <button type="button" className="mb-btn-biru" onClick={ulangMini}>
              Ulangi mini-game
            </button>
          </div>
          <details className="mb-rincian-skor">
            <summary>Rincian skor</summary>
            <p>Salah pilah {salahPilah} kali, putaran {putaran} kali. Boleh diulang untuk hasil terbaik.</p>
            <p>
              Target bonus: combo pilah terbaikmu {comboPilahTerbaik} dari {SUMBATAN.length}
              {comboPilahTerbaik >= SUMBATAN.length
                ? '. Sempurna, semua sumbatan terpilah beruntun tanpa salah.'
                : '. Ulangi dan pilah semuanya beruntun tanpa salah untuk combo penuh.'}
              {' '}Ronde kilat: selesaikan dengan putaran sesedikit mungkin.
            </p>
          </details>
        </div>
      ) : diangkat ? (
        <>
          <p className="mb-diangkat">{diangkat.nama} di tanganmu. Masuk bak mana?</p>
          <div
            className={`mb-bak-nama-besar${bakDisentuh ? ' mb-bak-nama-aktif' : ''}`}
            role="status"
            aria-live="polite"
          >
            {bakDisentuh
              ? `Bak ${BAK.find((b) => b.id === bakDisentuh)?.nama ?? ''}`
              : 'Sentuh bak untuk melihat namanya. Geser keluar untuk batal.'}
          </div>
          <div className="mb-bak-baris" role="group" aria-label="Pilih bak sampah">
            {BAK.map((bak) => (
              <button
                key={bak.id}
                type="button"
                className={`mb-bak${bakDisentuh === bak.id ? ' mb-bak-disentuh' : ''}`}
                style={{ background: bak.warna }}
                aria-label={`Bak ${bak.nama}`}
                onPointerDown={mulaiSentuhBak(bak.id)}
                onPointerMove={geserSentuhBak(bak.id)}
                onPointerUp={lepasSentuhBak(bak.id)}
                onPointerCancel={() => setBakDisentuh(null)}
                onClick={(e) => { if (e.detail === 0) ketukBak(bak.id) }}
              >
                <IkonBak id={bak.id} kelas="mb-bak-ikon" />
                {bak.nama}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="mb-mini-aksi">
          <button type="button" className="mb-btn-kecil" onClick={() => { klik(); sorotPetunjuk() }}>
            Petunjuk Magi
          </button>
          <button type="button" className="mb-btn-kecil" onClick={ulangMini}>
            Ulangi dari awal
          </button>
        </div>
      )}
      {!miniSelesai && (
        <p style={{ color: '#bfe3f2', fontSize: 13, fontWeight: 600, margin: 0, textAlign: 'center' }}>
          Ketuk ubin untuk memutar. Ketuk sumbatan untuk mengangkat lalu memilahnya.
          {aliranKeluar && sumbatanSisa.size > 0 ? ' Air sudah sampai keluar, tinggal sumbatannya.' : ''}
        </p>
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
          <span className="mb-topbar-judul">Bab 1 · Gerbang Tergenang</span>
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
