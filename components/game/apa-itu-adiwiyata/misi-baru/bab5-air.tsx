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
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { svgAvatar } from '@/lib/apa-itu-adiwiyata/avatar-svg'
import {
  HADIAH_DAUN_SENDIRI_BAB_BARU,
  pratinjauHasilBab,
  teksHadiahBab,
} from '@/lib/apa-itu-adiwiyata/misi-baru/cerita-baru'
import { klik, plop, benar, salah, koin } from '../suara'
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
    { siapa: nama, teks: 'Keran yang menetes bisa membuang banyak air, ya.' },
    { siapa: 'Sinta', teks: 'Makanya aku bawa buku catatan. Isinya setengah catatan, setengah coretan keran.' },
    { siapa: 'Sinta', teks: 'Mau kubantu? Aku tandai titik yang belum dicek.' },
  ]
}

function naskahReaksiAjak(ajak: Ajak, nama: string): Baris[] {
  if (ajak === 'sekutu') {
    return [
      { siapa: nama, teks: 'Bantu ya, Sinta. Catatanmu pasti rapi.' },
      { siapa: 'Sinta', teks: 'Siap. Titik belum dicek kutandai kuning, dugaan yang mustahil kucoret dari catatan.' },
      { siapa: 'Magi', teks: 'Detektif tetes berangkat! Aku bagian mendengar desis dan terlihat keren.' },
    ]
  }
  return [
    { siapa: nama, teks: 'Aku coba sendiri dulu. Kamu masuk kelas saja.' },
    { siapa: 'Sinta', teks: 'Yakin? Ya sudah. Jangan sampai torennya kering.' },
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

/** Representasi chibi sederhana NPC (bukan kloning wajah orang). */
function NpcSvg({ baju, rambut, kulit = '#f2c79b', hijab = false , tokoh, suasana = 'biasa' }: { baju: string; rambut: string; kulit?: string; hijab?: boolean ; tokoh?: string; suasana?: SuasanaNpc }) {
  return (
    <svg viewBox="0 0 100 132" aria-hidden="true">
      <ellipse cx="50" cy="126" rx="26" ry="5" fill="rgba(20,40,25,0.18)" />
      <rect x="36" y="96" width="11" height="24" rx="5" fill="#33506e" />
      <rect x="53" y="96" width="11" height="24" rx="5" fill="#33506e" />
      <ellipse cx="41" cy="122" rx="9" ry="5" fill="#26301f" />
      <ellipse cx="59" cy="122" rx="9" ry="5" fill="#26301f" />
      <path d="M28 62 Q50 52 72 62 L76 100 Q50 108 24 100 Z" fill={baju} />
      <rect x="18" y="64" width="11" height="30" rx="5.5" fill={baju} transform="rotate(8 23 64)" />
      <rect x="71" y="64" width="11" height="30" rx="5.5" fill={baju} transform="rotate(-8 76 64)" />
      <circle cx="50" cy="38" r="27" fill={kulit} />
      {hijab ? (
        <path d="M50 8 Q80 10 79 44 Q78 66 66 74 L34 74 Q22 66 21 44 Q20 10 50 8 Z M50 20 Q68 22 67 40 Q66 56 50 57 Q34 56 33 40 Q32 22 50 20 Z" fill={rambut} fillRule="evenodd" />
      ) : (
        <path d="M23 38 Q24 10 50 10 Q76 10 77 38 Q64 22 50 24 Q36 22 23 38 Z" fill={rambut} />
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

export function Bab5Air({ onExit, onSelesai }: { onExit: () => void; onSelesai: () => void }) {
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
  const [kurangiAnimasi, setKurangiAnimasi] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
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
    () => svgAvatar(save.penampilan, save.jenisKelamin),
    [save.penampilan, save.jenisKelamin],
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
    dispatch({
      type: 'SELESAI_BAB_BARU',
      bab: 5,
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
          ? [{ nama: 'Sinta', baju: '#2e7fa8', rambut: '#7ec8e8', hijab: true }]
          : []
      case 'plastikAwal':
      case 'pilihPlastik':
      case 'reaksiPlastik':
        return [{ nama: 'Pak Plastik', baju: '#5a7186', rambut: '#3a3a3a', kulit: '#d9a06b' }]
      case 'penutup':
      case 'hasil':
        return ajak === 'sekutu' ? [{ nama: 'Sinta', baju: '#2e7fa8', rambut: '#7ec8e8', hijab: true }] : []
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
    <div className={`mb-panggung mb-air-bening${naskah && barisKini && !jeda ? ' mb-panggung-zona-dialog' : ''}${fase.startsWith('pilih') ? ' mb-dekor-berhenti' : ''}`} onPointerDown={ketukPanggungDialog}>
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
          <span className="mb-sampul-bab">Bab 5</span>
          <h1 className="mb-sampul-judul" style={{ color: '#16324f', textShadow: '0 2px 0 rgba(255,255,255,0.8)' }}>
            Detektif Tetes
          </h1>
          <p className="mb-sampul-tugas" style={{ color: '#1e4468', textShadow: '0 1px 0 rgba(255,255,255,0.8)' }}>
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
          <button type="button" className="mb-btn-kecil" style={{ borderColor: 'rgba(22,50,79,0.55)', background: 'rgba(22,50,79,0.12)', color: '#16324f' }} onClick={keluar}>
            Keluar
          </button>
        </div>
      ) : fase === 'hasil' ? (
        <div className="mb-panel" role="status">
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
                <NpcSvg baju={npc.baju} rambut={npc.rambut} kulit={npc.kulit} hijab={npc.hijab} tokoh={npc.nama} suasana={npc.nama === 'Pak Plastik' ? (plastik === 'dengar' ? 'senang' : 'sedih') : barisKini?.siapa === npc.nama ? 'senang' : 'biasa'} />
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
              {sudah ? '✓' : '?'}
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
      <div className="mb45-langkah" aria-hidden="true">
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
            className="mb-btn-utama mb45-btn-lebar"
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
            <div className="mb-panel-aksi">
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
