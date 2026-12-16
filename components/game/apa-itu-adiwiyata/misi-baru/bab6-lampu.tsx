'use client'

// Bab 6 cerita baru: Patroli Lampu (Fase 3, Bagian D).
// Malam hari di sekolah: susun rute patroli di denah (ketuk urutan ruang,
// jalur tergambar), lalu kelilingi ruang sesuai rute mematikan lampu, AC,
// proyektor, dan charger yang tertinggal menyala. Ruang yang masih dipakai
// jangan dimatikan lampunya (penalti ringan). Ajak Kak Naya atau sendiri;
// Pak Plastik bisa diajak bicara, dan datang sendiri bila hatiPlastik >= 4.
// Keputusan kunci: piket energi (beresin) / matikan hanya saat penilai
// lewat (pintas) / bukan aku yang bayar (nanti). Penutup menuju Hari
// Penilaian. Penyelesaian dikirim sekali lewat dispatch kontrak pekerja
// inti SELESAI_BAB_BARU {bab:6, pilihan:{ajak,keputusan,plastik,skorMini}}
// saat tombol Selesai ditekan, pola Bab 1.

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
import './bab6-tambahan.css'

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
  | 'keputusanAwal'
  | 'pilihKeputusan'
  | 'reaksiKeputusan'
  | 'plastikAwal'
  | 'pilihPlastik'
  | 'reaksiPlastik'
  | 'penutup'
  | 'hasil'

interface Baris {
  siapa: string
  teks: string
}

type Ajak = 'sekutu' | 'sendiri'
type Keputusan = 'beresin' | 'pintas' | 'nanti'
type Plastik = 'dengar' | 'ceramah' | 'tawa'

// ------------------------------------------------------------- naskah ----
// Balon maksimal 2 baris: tiap baris pendek dengan sengaja.

function naskahPembuka(nama: string, singgungan: string): Baris[] {
  return [
    { siapa: 'Magi', teks: singgungan },
    { siapa: 'Magi', teks: 'Sekolah malam hari beda ya. Sepi, tapi lampunya seperti lagi rapat sendiri.' },
    { siapa: nama, teks: 'Kelas kosong, AC menyala. Proyektor juga belum mati.' },
    { siapa: 'Magi', teks: 'Besok penilai datang. Malam ini kita patroli dulu.' },
    { siapa: 'Kak Naya', teks: 'Eh, kamu belum pulang? Aku lagi cek ruang OSIS.' },
    { siapa: 'Kak Naya', teks: 'Tiap malam begini. Yang menyala lebih banyak dari yang dipakai.' },
  ]
}

function naskahReaksiAjak(ajak: Ajak, nama: string): Baris[] {
  if (ajak === 'sekutu') {
    return [
      { siapa: 'Kak Naya', teks: 'Siap. Ruang yang masih dipakai kutandai, charger tertinggal kumatikan sekalian.' },
      { siapa: 'Kak Naya', teks: 'Hemat itu bukan mematikan semua. Yang perlu, tetap menyala.' },
    ]
  }
  return [
    { siapa: nama, teks: 'Bisa sendiri kok. Kak Naya pulang saja.' },
    { siapa: 'Kak Naya', teks: 'Yakin? Hati-hati, ada ruang yang masih dipakai.' },
    { siapa: 'Magi', teks: 'Sendiri lagi. Senter kita cuma satu, dan itu pun aku yang pegang.' },
  ]
}

function naskahKeputusanAwal(ajak: Ajak, nama: string): Baris[] {
  const baris: Baris[] = [
    { siapa: 'Magi', teks: 'Gelapnya sekarang jujur. Yang perlu saja yang menyala.' },
    { siapa: nama, teks: 'Tapi besok malam pasti ada lagi yang tertinggal menyala.' },
  ]
  if (ajak === 'sekutu') {
    baris.push({ siapa: 'Kak Naya', teks: 'Kalau cuma malam ini, besok kita patroli lagi dari nol.' })
  }
  baris.push({ siapa: 'Magi', teks: 'Pilihannya di kamu. Aku ikut saja.' })
  return baris
}

function naskahReaksiKeputusan(keputusan: Keputusan, ajak: Ajak, nama: string): Baris[] {
  if (keputusan === 'beresin') {
    const baris: Baris[] = [
      { siapa: nama, teks: 'Kita buat piket energi. Tiap kelas giliran cek ruangnya.' },
      { siapa: 'Magi', teks: 'Pin terakhir di tasmu. Rutenya jadi kebiasaan.' },
    ]
    if (ajak === 'sekutu') baris.push({ siapa: 'Kak Naya', teks: 'Aku buat daftarnya malam ini juga. Besok tinggal jalan.' })
    return baris
  }
  if (keputusan === 'pintas') {
    return [
      { siapa: nama, teks: 'Besok saja matikan semua pas penilai lewat. Kelihatan hemat.' },
      { siapa: 'Magi', teks: 'Kelihatan hemat dan hemat beneran itu beda, lho.' },
      { siapa: 'Kak Naya', teks: 'Penilai lewat, lampu nyala lagi. Gitu terus tiap malam?' },
    ]
  }
  return [
    { siapa: nama, teks: 'Bukan aku yang bayar listriknya. Biar saja menyala.' },
    { siapa: 'Magi', teks: 'Kata-kata itu... aku pernah dengar dari seseorang.' },
    { siapa: 'Kak Naya', teks: 'Yang bayar sekolah. Yang memakai bumi, kita semua.' },
  ]
}

function naskahPlastikAwal(datangSendiri: boolean, nama: string): Baris[] {
  if (datangSendiri) {
    return [
      { siapa: 'Pak Plastik', teks: 'Kudengar ada patroli lampu. Aku ikut jalan saja.' },
      { siapa: nama, teks: 'Bapak datang sendiri? Biasanya menghindar.' },
      { siapa: 'Pak Plastik', teks: 'Dulu aku juga patroli begini. Sendirian, tiap malam.' },
    ]
  }
  return [
    { siapa: 'Pak Plastik', teks: 'Patroli lampu? Rajin sekali. Buat penilai besok?' },
    { siapa: nama, teks: 'Buat sekolahnya, Pak. Lampunya banyak yang sia-sia.' },
    { siapa: 'Pak Plastik', teks: 'Satu lampu mati tidak mengubah apa-apa, kok.' },
  ]
}

function naskahReaksiPlastik(plastik: Plastik, nama: string): Baris[] {
  if (plastik === 'dengar') {
    return [
      { siapa: nama, teks: 'Dulu Bapak patroli sendirian, lalu kenapa berhenti?' },
      { siapa: 'Pak Plastik', teks: 'Ditertawakan. Katanya sok hemat, sok peduli.' },
      { siapa: 'Pak Plastik', teks: 'Malam ini kamu tidak sendirian. Itu bedanya.' },
      { siapa: nama, teks: 'Besok Hari Penilaian. Bapak mau lihat hasilnya?' },
      { siapa: 'Pak Plastik', teks: '...Mungkin. Kalau aku berani datang.' },
    ]
  }
  if (plastik === 'ceramah') {
    return [
      { siapa: nama, teks: 'Bapak harusnya ikut hemat energi. Ini demi bumi.' },
      { siapa: 'Pak Plastik', teks: 'Ceramah lagi. Poster di dinding juga bilang begitu.' },
      { siapa: 'Pak Plastik', teks: 'Poster tidak pernah jalan patroli malam-malam.' },
    ]
  }
  return [
    { siapa: nama, teks: 'Haha, iya juga. Satu lampu doang, ngapain dipatroli.' },
    { siapa: 'Pak Plastik', teks: 'Nah. Kamu cepat belajar.' },
    { siapa: 'Magi', teks: 'Kata-kata itu bukan punyamu. Hati-hati.' },
  ]
}

function naskahPenutup(nama: string, keputusan: Keputusan): Baris[] {
  const barisKeputusan =
    keputusan === 'beresin'
      ? 'Piket energinya jalan mulai malam ini, bukan cuma besok.'
      : keputusan === 'pintas'
        ? 'Besok kelihatan hemat. Malam sesudahnya, lampu bisa menyala lagi.'
        : 'Lampu-lampu itu masih menyala malam ini. Penilai akan melihatnya.'
  return [
    { siapa: 'Magi', teks: 'Besok pagi penilai berkeliling. Semua bab akan terlihat.' },
    { siapa: 'Magi', teks: barisKeputusan },
    { siapa: nama, teks: 'Gerbang, kantin, kebun, air, sampai lampu malam ini.' },
    { siapa: 'Magi', teks: 'Apa pun hasilnya, itu cerita yang kita buat sendiri.' },
    { siapa: 'Grup kelas · Sinta', teks: 'BESOK HARI PENILAIAN. Tidur cukup ya, semua.' },
  ]
}

// ------------------------------------------------------- mini-game ----
// Denah 6 ruang (3 kolom x 2 baris). Pemain menyusun rute dengan mengetuk
// urutan ruang; jalur tergambar sebagai garis di atas denah. Lalu patroli
// berjalan mengikuti rute: di tiap ruang matikan perangkat yang tertinggal.
// Ruang masih dipakai: lampunya jangan dimatikan (penalti ringan -1 dan
// bisa dinyalakan lagi). Skor 10-20: dasar 10, rute efisien sampai +5,
// ketepatan perangkat sampai +5, penalti ringan mengurangi ketepatan.

type PerangkatId = 'lampu' | 'ac' | 'proyektor' | 'charger'
const NAMA_PERANGKAT: Record<PerangkatId, string> = {
  lampu: 'Lampu',
  ac: 'AC',
  proyektor: 'Proyektor',
  charger: 'Charger tertinggal',
}

interface Ruang {
  id: string
  nama: string
  perangkat: PerangkatId[]
  /** Perangkat yang masih dipakai orang di ruang ini; jangan dimatikan. */
  dipakai?: PerangkatId
  catatanDipakai?: string
}

const RUANG: Ruang[] = [
  { id: 'kelas-x', nama: 'Kelas X', perangkat: ['lampu', 'ac', 'charger'] },
  { id: 'lab', nama: 'Lab Komputer', perangkat: ['lampu', 'ac', 'proyektor'] },
  { id: 'perpus', nama: 'Perpustakaan', perangkat: ['lampu', 'ac'], dipakai: 'lampu', catatanDipakai: 'Ada siswa belajar kelompok.' },
  { id: 'guru', nama: 'Ruang Guru', perangkat: ['lampu', 'charger'] },
  { id: 'uks', nama: 'UKS', perangkat: ['lampu', 'ac'], dipakai: 'ac', catatanDipakai: 'Ada yang istirahat, AC-nya perlu.' },
  { id: 'kelas-xii', nama: 'Kelas XII', perangkat: ['lampu', 'proyektor', 'charger'] },
]

/** Posisi tengah ruang dalam persen denah (3 kolom x 2 baris). */
function tengahRuang(idx: number): { x: number; y: number } {
  const kolom = idx % 3
  const baris = Math.floor(idx / 3)
  return { x: ((kolom + 0.5) / 3) * 100, y: ((baris + 0.5) / 2) * 100 }
}

/** Dua ruang bertetangga bila bersebelahan mendatar atau tegak. */
function bertetangga(a: number, b: number): boolean {
  const ka = a % 3
  const ba = Math.floor(a / 3)
  const kb = b % 3
  const bb = Math.floor(b / 3)
  return Math.abs(ka - kb) + Math.abs(ba - bb) === 1
}

function skorMiniBab6(rute: number[], tepat: number, totalTepat: number, penalti: number): number {
  let langkahEfisien = 0
  for (let i = 1; i < rute.length; i++) {
    if (bertetangga(rute[i - 1], rute[i])) langkahEfisien++
  }
  const bonusRute = Math.round((langkahEfisien / Math.max(1, rute.length - 1)) * 5)
  const bonusTepat = Math.round((tepat / Math.max(1, totalTepat)) * 5)
  return Math.max(10, Math.min(20, 10 + bonusRute + bonusTepat - penalti))
}

// ------------------------------------------------------------ visual ----

function NpcSvg({ baju, rambut, kulit = '#f2c79b' , tokoh, suasana = 'biasa' }: { baju: string; rambut: string; kulit?: string ; tokoh?: string; suasana?: SuasanaNpc }) {
  return (
    <svg viewBox="0 0 100 132" aria-hidden="true">
      <ellipse cx="50" cy="126" rx="26" ry="5" fill="rgba(10,24,48,0.35)" />
      <rect x="36" y="96" width="11" height="24" rx="5" fill="#22334a" />
      <rect x="53" y="96" width="11" height="24" rx="5" fill="#22334a" />
      <ellipse cx="41" cy="122" rx="9" ry="5" fill="#141c26" />
      <ellipse cx="59" cy="122" rx="9" ry="5" fill="#141c26" />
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

const BINTANG = [
  { left: '6%', top: 14 }, { left: '18%', top: 38 }, { left: '34%', top: 10 },
  { left: '52%', top: 30 }, { left: '66%', top: 12 }, { left: '82%', top: 44 },
  { left: '12%', top: 66 }, { left: '90%', top: 70 },
]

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

export function Bab6Lampu({ onExit, onSelesai }: { onExit: () => void; onSelesai: () => void }) {
  const { save, dispatch } = useCampaign()
  const [ceritaAwalBab] = useState(() => save.ceritaBaru)
  const keputusanBab5 = ceritaAwalBab?.pilihan?.['bab5-keputusan']
  const singgungan =
    keputusanBab5 === 'beresin'
      ? 'Pipa wudu sudah diperbaiki, toren tidak cepat kosong lagi.'
      : keputusanBab5 === 'pintas'
        ? 'Stiker Hemat Air menempel di keran, pipanya masih menyembur pelan.'
        : keputusanBab5 === 'nanti'
          ? 'Keran di tempat wudu masih menetes sampai malam ini.'
          : 'Sesudah detektif tetes, sekarang patroli lampu.'
  const nama = save.nickname?.trim() ? save.nickname.trim() : 'Kamu'
  const cerita = save.ceritaBaru
  const hatiPlastik = cerita?.hatiPlastik ?? 0
  const plastikDatangSendiri = hatiPlastik >= 4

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
    (ceritaAwalBab?.babSelesai ?? []).includes(6) || (ceritaAwalBab?.hadiahBab ?? []).includes(6)
  const [riwayat, setRiwayat] = useState<Baris[]>([])
  // Petunjuk lanjut hanya tampil tiga baris pertama dialog sesi ini
  // (pemain ulang tidak perlu diajari lagi), sesudahnya panah saja.
  const [lanjutDialogKe, setLanjutDialogKe] = useState(pernahSelesaiBab ? 3 : 0)
  const sudahDibaca = useRef<Set<string>>(new Set())

  const [ajak, setAjak] = useState<Ajak>('sendiri')
  const [keputusan, setKeputusan] = useState<Keputusan>('nanti')
  const [plastik, setPlastik] = useState<Plastik>('dengar')

  // mini-game patroli
  const [tahapMini, setTahapMini] = useState<'rute' | 'patroli' | 'selesai'>('rute')
  const [rute, setRute] = useState<number[]>([])
  const [posisiRute, setPosisiRute] = useState(0)
  /** Kunci `${ruangId}:${perangkat}` yang sudah dimatikan. */
  const [mati, setMati] = useState<Set<string>>(new Set())
  const [penalti, setPenalti] = useState(0)
  const [toast, setToast] = useState<Baris>({
    siapa: 'Magi',
    teks: 'Susun rute patroli: ketuk ruang satu per satu, urutan kunjunganmu.',
  })
  const [skorTerbaik, setSkorTerbaik] = useState(0)
  const [comboPatroli, setComboPatroli] = useState(0)
  const [comboPatroliTerbaik, setComboPatroliTerbaik] = useState(0)
  const [siswaKembali, setSiswaKembali] = useState(false)
  const siswaSudahKembali = useRef(false)
  const [momenDiabadikan, setMomenDiabadikan] = useState(false)
  const [skorPercobaan, setSkorPercobaan] = useState(0)
  const terkirim = useRef(false)

  const avatarHtml = useMemo(
    () => svgAvatar(save.penampilan, save.jenisKelamin),
    [save.penampilan, save.jenisKelamin],
  )

  const naskah: Baris[] | null = useMemo(() => {
    switch (fase) {
      case 'pembuka': return naskahPembuka(nama, singgungan)
      case 'reaksiAjak': return naskahReaksiAjak(ajak, nama)
      case 'keputusanAwal': return naskahKeputusanAwal(ajak, nama)
      case 'reaksiKeputusan': return naskahReaksiKeputusan(keputusan, ajak, nama)
      case 'plastikAwal': return naskahPlastikAwal(plastikDatangSendiri, nama)
      case 'reaksiPlastik': return naskahReaksiPlastik(plastik, nama)
      case 'penutup': return naskahPenutup(nama, keputusan)
      default: return null
    }
  }, [fase, nama, singgungan, ajak, keputusan, plastik, plastikDatangSendiri])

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
    sudahDibaca.current.add(`${fase}:${idx}`)
    setRiwayat((r) => (r[r.length - 1]?.teks === barisKini.teks ? r : [...r, barisKini]))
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
      case 'keputusanAwal': keFase('pilihKeputusan'); break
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
  const ruangKini = tahapMini === 'patroli' ? RUANG[rute[posisiRute]] : null

  const ketukRuangRute = (i: number) => {
    if (jeda || tahapMini !== 'rute') return
    klik()
    if (rute.includes(i)) {
      // Ketuk ruang terakhir untuk membatalkan langkah itu.
      if (rute[rute.length - 1] === i) setRute(rute.slice(0, -1))
      return
    }
    const baru = [...rute, i]
    setRute(baru)
    if (baru.length === RUANG.length) {
      setToast({
        siapa: ajak === 'sekutu' ? 'Kak Naya' : 'Magi',
        teks: 'Rute lengkap. Sekarang jalan mengikuti urutanmu.',
      })
    }
  }

  const mulaiPatroli = () => {
    if (rute.length !== RUANG.length) return
    klik()
    if (ajak === 'sekutu') {
      const pertamaCek = RUANG[rute[0]]
      if (pertamaCek.perangkat.includes('charger') && pertamaCek.dipakai !== 'charger') {
        setMati((m) => new Set(m).add(`${pertamaCek.id}:charger`))
      }
    }
    setTahapMini('patroli')
    setPosisiRute(0)
    const pertama = RUANG[rute[0]]
    setToast({
      siapa: 'Magi',
      teks: ajak === 'sekutu' && pertama.dipakai
        ? `${pertama.nama}: ${pertama.catatanDipakai} ${NAMA_PERANGKAT[pertama.dipakai]}nya biarkan menyala.`
        : ajak === 'sekutu' && pertama.perangkat.includes('charger')
          ? `Kita di ${pertama.nama}. Charger tertinggal sudah kumatikan, sisanya giliranmu.`
          : `Kita di ${pertama.nama}. Matikan yang tertinggal menyala.`,
    })
  }

  const ketukPerangkat = (perangkat: PerangkatId) => {
    if (jeda || !ruangKini) return
    const kunci = `${ruangKini.id}:${perangkat}`
    klik()
    if (mati.has(kunci)) {
      // Nyalakan lagi (mis. sadar ruang masih dipakai).
      const baru = new Set(mati)
      baru.delete(kunci)
      setMati(baru)
      setToast({ siapa: nama, teks: `${NAMA_PERANGKAT[perangkat]} di ${ruangKini.nama} dinyalakan lagi.` })
      return
    }
    const baru = new Set(mati)
    baru.add(kunci)
    setMati(baru)
    if (ruangKini.dipakai === perangkat) {
      salah()
      setComboPatroli(0)
      guncangAkar()
      setPenalti((p) => p + 1)
      setToast({
        siapa: 'Magi',
        teks: `Eh, ${ruangKini.catatanDipakai} ${NAMA_PERANGKAT[perangkat]}nya masih dipakai. Nyalakan lagi ya.`,
      })
    } else {
      const comboBaru = comboPatroli + 1
      setComboPatroli(comboBaru)
      setComboPatroliTerbaik((c) => Math.max(c, comboBaru))
      benar(comboBaru)
      if (comboBaru === 4 || comboBaru === 8) {
        rayakan('#ffd75e', `Combo patroli ${comboBaru}!`, 50, 45)
        getarAman(35)
      }
      plop()
      setToast({
        siapa: comboBaru >= 4 ? 'Kak Naya' : 'Magi',
        teks:
          comboBaru >= 4
            ? `Combo ${comboBaru}. Patroli kita seperti sudah hafal denah.`
            : `${NAMA_PERANGKAT[perangkat]} ${ruangKini.nama} mati. Hemat satu.`,
      })
    }
  }

  const ruangBerikutnya = () => {
    if (jeda || !ruangKini) return
    klik()
    if (posisiRute < rute.length - 1) {
      const berikut = posisiRute + 1
      setPosisiRute(berikut)
      if (berikut === 2 && !siswaSudahKembali.current) {
        siswaSudahKembali.current = true
        setSiswaKembali(true)
        guncangAkar()
        getarAman(40)
      }
      const ruang = RUANG[rute[berikut]]
      setToast({
        siapa: ajak === 'sekutu' && ruang.dipakai ? 'Kak Naya' : 'Magi',
        teks: ajak === 'sekutu' && ruang.dipakai
          ? `${ruang.nama}: ${ruang.catatanDipakai} ${NAMA_PERANGKAT[ruang.dipakai]}nya biarkan menyala.`
          : `Lanjut ke ${ruang.nama}. Cek yang tertinggal menyala.`,
      })
      return
    }
    // Patroli selesai: hitung ketepatan.
    let tepat = 0
    let totalTepat = 0
    for (const ruang of RUANG) {
      for (const perangkat of ruang.perangkat) {
        totalTepat++
        const kunci = `${ruang.id}:${perangkat}`
        const seharusnyaMati = ruang.dipakai !== perangkat
        if (mati.has(kunci) === seharusnyaMati) tepat++
      }
    }
    const skor = skorMiniBab6(rute, tepat, totalTepat, penalti)
    setSkorPercobaan(skor)
    setSkorTerbaik((s) => Math.max(s, skor))
    setTahapMini('selesai')
    plop()
    koin()
    getarAman([30, 40, 60])
    rayakan('#ffd75e', 'Sekolah tidur tenang')
    setToast({ siapa: 'Magi', teks: 'Patroli selesai. Sekolahnya tidur dengan tenang.' })
  }

  const ulangMini = () => {
    klik()
    setTahapMini('rute')
    setRute([])
    setPosisiRute(0)
    setMati(new Set())
    setPenalti(0)
    setComboPatroli(0)
    setSiswaKembali(false)
    siswaSudahKembali.current = false
    setToast({ siapa: 'Magi', teks: 'Sekali lagi. Hasil terbaikmu yang dipakai.' })
  }

  const jendelaNyala = useMemo(() => {
    // Jendela panggung mengikuti lampu ruang yang belum dimatikan.
    return RUANG.map((ruang) => !mati.has(`${ruang.id}:lampu`))
  }, [mati])

  // ---------------------------------------------------------- hasil ----
  const pratinjau = pratinjauHasilBab(ceritaAwalBab, 6, {
    sendiri: ajak === 'sendiri',
    keputusan,
    skorMiniSesi: skorTerbaik,
  })
  const deltaKeputusan = pratinjau.deltaKeputusan
  const energiAwal = pratinjau.aspekAwal
  const energiAkhir = pratinjau.aspekAkhir

  const selesaiBab = () => {
    if (terkirim.current) return
    terkirim.current = true
    klik()
    dispatch({
      type: 'SELESAI_BAB_BARU',
      bab: 6,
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
  const faseSesudahMini: Fase[] = ['keputusanAwal', 'pilihKeputusan', 'reaksiKeputusan', 'plastikAwal', 'pilihPlastik', 'reaksiPlastik', 'penutup', 'hasil']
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
  const npcTampil: { nama: string; baju: string; rambut: string; kulit?: string }[] = (() => {
    switch (fase) {
      case 'pembuka':
      case 'pilihAjak':
      case 'reaksiAjak':
        return [{ nama: 'Kak Naya', baju: '#2e7fa8', rambut: '#26301f' }]
      case 'keputusanAwal':
      case 'pilihKeputusan':
      case 'reaksiKeputusan':
        return ajak === 'sekutu' ? [{ nama: 'Kak Naya', baju: '#2e7fa8', rambut: '#26301f' }] : []
      case 'plastikAwal':
      case 'pilihPlastik':
      case 'reaksiPlastik':
        return [{ nama: 'Pak Plastik', baju: '#5a7186', rambut: '#3a3a3a', kulit: '#d9a06b' }]
      case 'penutup':
      case 'hasil':
        return ajak === 'sekutu' ? [{ nama: 'Kak Naya', baju: '#2e7fa8', rambut: '#26301f' }] : []
      default:
        return []
    }
  })()
  const pinTampil = keputusan === 'beresin' && ['reaksiKeputusan', 'plastikAwal', 'pilihPlastik', 'reaksiPlastik', 'penutup', 'hasil'].includes(fase)

  const pembicaraDiPanggung =
    !!barisKini &&
    (barisKini.siapa === nama || barisKini.siapa === 'Magi' || npcTampil.some((n) => n.nama === barisKini.siapa))

  const avatarPemain = (besar = false) => (
    <div className={besar ? 'mb-tokoh' : kelasTokohBicara(nama, barisKini?.siapa, pembicaraDiPanggung)}>
      <div className={`mb-avatar-wadah${besar ? ' mb-avatar-besar' : ''}`} style={{ filter: 'drop-shadow(0 4px 6px rgba(22,50,79,0.35))' }}>
        <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: avatarHtml }} style={{ width: '100%', height: '100%' }} />
        {pinTampil && <span className="mb-pin-tas" aria-label="Pin kenangan">{pratinjau.pinAkhir}</span>}
      </div>
      <span className="mb-tokoh-nama" style={{ color: '#fdf6e3' }}>{nama}</span>
      <DeretPin jumlah={pinTampil ? pratinjau.pinAkhir : (ceritaAwalBab?.pin.length ?? 0)} />
    </div>
  )

  const panggung = (
    <div className={`mb-panggung mb-malam${naskah && barisKini && !jeda ? ' mb-panggung-zona-dialog' : ''}${fase.startsWith('pilih') ? ' mb-dekor-berhenti' : ''}`} onPointerDown={ketukPanggungDialog}>
      <div className="mb-bulan" aria-hidden="true" />
      {BINTANG.map((b, i) => (
        <span key={i} className="mb-bintang" style={{ left: b.left, top: b.top }} aria-hidden="true" />
      ))}
      <div className="mb-senter" aria-hidden="true" />
      {fase !== 'sampul' && (
        <div className="mb-lampu-jendela" aria-hidden="true">
          {jendelaNyala.map((nyala, i) => (
            <span key={i} className={`mb-jendela${nyala ? ' mb-nyala' : ''}`} />
          ))}
        </div>
      )}
      <div className="mb-tanah" aria-hidden="true" />
      {fase === 'sampul' ? (
        <div className="mb-sampul">
          <span className="mb-sampul-bab">Bab 6</span>
          <h1 className="mb-sampul-judul" style={{ color: '#fdf6e3' }}>Patroli Lampu</h1>
          <p className="mb-sampul-tugas" style={{ color: '#ffe9a8' }}>
            Kelilingi sekolah malam ini, matikan yang sia-sia menyala.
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
          <button type="button" className="mb-btn-kecil" onClick={keluar}>
            Keluar
          </button>
        </div>
      ) : fase === 'hasil' ? (
        <div className="mb-panel" role="status">
          <h2>Bab 6 selesai</h2>
          <p>Energi sekolah</p>
          <p className="mb-angka-besar">{energiAwal} → {energiAkhir}</p>
          <div className="mb-bar-aspek" aria-hidden="true">
            <div className="mb-bar-isi" style={{ width: `${energiAkhir}%` }} />
          </div>
          <p>
            Patroli lampu +{pratinjau.skorMiniTerbaik}, keputusanmu {deltaKeputusan >= 0 ? `+${deltaKeputusan}` : deltaKeputusan}.
          </p>
          {keputusan === 'beresin' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">{pratinjau.pinAkhir}</span>
              Piket energi terbentuk dan pin kenangan terpasang di tasmu.
            </div>
          )}
          {keputusan === 'pintas' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">~</span>
              Besok semua dimatikan saat penilai lewat. Malam berikutnya, siapa yang tahu.
            </div>
          )}
          {keputusan === 'nanti' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">~</span>
              Lampu-lampu itu tetap menyala malam ini. Tagihannya urusan sekolah.
            </div>
          )}
          <div className="mb-baris-hasil">
            <span className="mb-ikon-bulat">N</span>
            {ajak === 'sekutu'
              ? 'Kak Naya jadi sekutumu. Daftar piketnya ia pegang.'
              : 'Kak Naya menyapa biasa saja. Patroli malam ini kamu sendiri.'}
          </div>
          <div className="mb-baris-hasil">
            <span className="mb-ikon-bulat">P</span>
            {plastikDatangSendiri
              ? 'Pak Plastik datang sendiri malam ini. Itu belum pernah terjadi.'
              : 'Pak Plastik masih menjaga jarak. Besok penilai datang.'}
          </div>
          <div className="mb-baris-hasil">
            <span className="mb-ikon-bulat">K</span>
            {teksHadiahBab(pratinjau)}
          </div>
          {keputusan === 'beresin' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">L</span>
              Lencana kebiasaan nyata terbuka: matikan satu lampu atau kipas yang tidak dipakai hari ini.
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
                rayakan('#ffd75e', 'Momen patroli diabadikan')
              }}
            >
              {momenDiabadikan ? 'Momen diabadikan: sekolah tidur dengan tenang' : 'Abadikan momen patroli ini'}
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
                <NpcSvg baju={npc.baju} rambut={npc.rambut} kulit={npc.kulit} tokoh={npc.nama} suasana={npc.nama === 'Pak Plastik' ? (plastik === 'dengar' ? 'senang' : 'sedih') : barisKini?.siapa === npc.nama ? 'senang' : 'biasa'} />
              </div>
              <span className="mb-tokoh-nama" style={{ color: '#fdf6e3' }}>{npc.nama}</span>
            </div>
          ))}
          {avatarPemain()}
          <div className={kelasTokohBicara('Magi', barisKini?.siapa, pembicaraDiPanggung)}>
            <div className="mb-npc-wadah" style={{ width: 62, height: 84 }}>
              <MagiSvg kondisi={pinTampil ? 'mekar' : keputusan === 'nanti' && fase === 'penutup' ? 'lemas' : 'biasa'} />
            </div>
            <span className="mb-tokoh-nama" style={{ color: '#fdf6e3' }}>Magi</span>
          </div>
        </div>
      )}
    </div>
  )

  const areaBawah = (() => {
    if (fase === 'sampul' || fase === 'hasil' || fase === 'mini') return null
    if (naskah && barisKini) {
      return (
        <div className="mb-dialog-wadah">
          <button
            type="button"
            className="mb-dialog"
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
            Ajak Kak Naya
            <small>Ia menandai ruang yang masih dipakai orang.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setAjak('sendiri'); keFase('reaksiAjak') }} onClick={(e) => { if (e.detail === 0) { klik(); setAjak('sendiri'); keFase('reaksiAjak') } }}>
            Patroli sendiri
            <small>Lebih cepat terasa, tanpa penanda bantuan.{pratinjau.sudahPernahHadiah ? ' Hadiah bab sudah pernah diterima, tidak ada Koin Daun tambahan.' : ` Selesai pertama kali sendiri: +${HADIAH_DAUN_SENDIRI_BAB_BARU} Koin Daun.`}</small>
          </button>
        </div>
      )
    }
    if (fase === 'pilihKeputusan') {
      return (
        <div className="mb-pilihan-baris" role="group" aria-label="Keputusan kunci">
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('beresin'); keFase('reaksiKeputusan') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('beresin'); keFase('reaksiKeputusan') } }}>
            Buat piket energi
            <small>Tiap kelas giliran mengecek ruangnya tiap sore.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('pintas'); keFase('reaksiKeputusan') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('pintas'); keFase('reaksiKeputusan') } }}>
            Matikan saat penilai lewat
            <small>Besok kelihatan hemat. Sesudah itu, terserah.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('nanti'); keFase('reaksiKeputusan') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('nanti'); keFase('reaksiKeputusan') } }}>
            Bukan aku yang bayar
            <small>Listrik sekolah, bukan urusanku.</small>
          </button>
        </div>
      )
    }
    if (fase === 'pilihPlastik') {
      return (
        <div className="mb-pilihan-baris" role="group" aria-label="Tanggapan untuk Pak Plastik">
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setPlastik('dengar'); keFase('reaksiPlastik') }} onClick={(e) => { if (e.detail === 0) { klik(); setPlastik('dengar'); keFase('reaksiPlastik') } }}>
            Dengarkan
            <small>Tanya kenapa ia berhenti patroli dulu.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setPlastik('ceramah'); keFase('reaksiPlastik') }} onClick={(e) => { if (e.detail === 0) { klik(); setPlastik('ceramah'); keFase('reaksiPlastik') } }}>
            Ceramahi
            <small>Jelaskan pentingnya hemat energi.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setPlastik('tawa'); keFase('reaksiPlastik') }} onClick={(e) => { if (e.detail === 0) { klik(); setPlastik('tawa'); keFase('reaksiPlastik') } }}>
            Ikut menertawakan
            <small>Satu lampu memang tidak mengubah apa-apa.</small>
          </button>
        </div>
      )
    }
    return null
  })()

  const areaMini = fase === 'mini' && (
    <div className="mb-main">
      <h2 className="mb-main-judul">
        {tahapMini === 'rute' ? 'Susun rute patroli' : tahapMini === 'patroli' ? `Patroli: ${ruangKini?.nama ?? ''}` : 'Patroli selesai'}
      </h2>
      <div className="mb-toast-terang" role="status">
        <b>{toast.siapa}: </b>
        {toast.teks}
      </div>
      <div className="mb-denah-wadah">
        <svg className="mb-jalur-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {rute.length > 1 && (
            <polyline
              points={rute.map((i) => `${tengahRuang(i).x},${tengahRuang(i).y}`).join(' ')}
              fill="none"
              stroke="#f2b705"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="3 2"
            />
          )}
        </svg>
        <div className="mb-denah" role="group" aria-label="Denah ruang sekolah">
          {RUANG.map((ruang, i) => {
            const urutan = rute.indexOf(i)
            const lampuMati = mati.has(`${ruang.id}:lampu`)
            const sedang = tahapMini === 'patroli' && rute[posisiRute] === i
            const sudahDikunjungi = tahapMini !== 'rute' && urutan >= 0 && urutan < posisiRute
            return (
              <button
                key={ruang.id}
                type="button"
                className={`mb-ruang${lampuMati ? ' mb-beres' : ' mb-nyala'}${urutan >= 0 ? ' mb-di-rute' : ''}${sedang ? ' mb-sedang' : ''}`}
                aria-label={`${ruang.nama}${urutan >= 0 ? `, urutan rute ${urutan + 1}` : ''}${ruang.dipakai && ajak === 'sekutu' ? ', masih dipakai' : ''}`}
                disabled={tahapMini !== 'rute'}
                onClick={() => ketukRuangRute(i)}
              >
                {urutan >= 0 && <span className="mb-ruang-urutan">{urutan + 1}</span>}
                {ruang.nama}
                <small>
                  {tahapMini === 'rute'
                    ? urutan >= 0
                      ? 'Di rute'
                      : 'Ketuk untuk rute'
                    : lampuMati
                      ? 'Lampu mati'
                      : sudahDikunjungi
                        ? 'Sudah dilewati'
                        : 'Lampu menyala'}
                </small>
                {ruang.dipakai && ajak === 'sekutu' && <small>Masih dipakai</small>}
              </button>
            )
          })}
        </div>
      </div>

      {tahapMini === 'rute' && (
        <>
          <p className="mb-main-petunjuk">
            Ketuk enam ruang sesuai urutan kunjunganmu. Rute yang berurutan ke ruang
            sebelah lebih hemat langkah. Ketuk ruang terakhir untuk membatalkan.
          </p>
          <div className="mb-aksi-baris">
            <button type="button" className="mb-btn-utama" disabled={rute.length !== RUANG.length} onClick={mulaiPatroli}>
              Mulai patroli ({rute.length}/{RUANG.length})
            </button>
            <button type="button" className="mb-btn-biru" disabled={rute.length === 0} onClick={() => { klik(); setRute([]) }}>
              Hapus rute
            </button>
          </div>
        </>
      )}

      {tahapMini === 'patroli' && ruangKini && (
        <>
          {siswaKembali && (
            <button
              type="button"
              className="mb-btn-utama"
              onClick={() => {
                setSiswaKembali(false)
                benar(comboPatroli + 1)
                getarAman(30)
                rayakan('#ffd75e', 'Charger diambil pemiliknya', 50, 50)
                setToast({
                  siapa: 'Magi',
                  teks: 'Siswa itu mengambil chargernya dan berjanji mematikan lampu kelasnya besok. Combo patroli lanjut.',
                })
              }}
            >
              Sambut siswa yang kembali mengambil charger
            </button>
          )}
          <p className="mb-main-petunjuk">
            Ruang {posisiRute + 1} dari {rute.length}: {ruangKini.nama}
            {comboPatroli >= 3 ? ` · Combo patroli ${comboPatroli}` : ''}. Ketuk perangkat
            untuk mematikan atau menyalakannya lagi.
            {ruangKini.dipakai && ajak !== 'sekutu' ? ' Perhatikan, mungkin ada orang di dalam.' : ''}
          </p>
          <div className="mb-perangkat-baris" role="group" aria-label={`Perangkat di ${ruangKini.nama}`}>
            {ruangKini.perangkat.map((perangkat) => {
              const sudahMati = mati.has(`${ruangKini.id}:${perangkat}`)
              const dipakai = ruangKini.dipakai === perangkat
              return (
                <button
                  key={perangkat}
                  type="button"
                  className={`mb-perangkat ${sudahMati ? 'mb-mati' : 'mb-nyala'}${dipakai && ajak === 'sekutu' ? ' mb-dipakai' : ''}`}
                  aria-pressed={sudahMati}
                  onClick={() => ketukPerangkat(perangkat)}
                >
                  {NAMA_PERANGKAT[perangkat]}
                  <small>
                    {sudahMati ? 'Mati. Ketuk untuk menyalakan lagi.' : 'Menyala. Ketuk untuk mematikan.'}
                    {dipakai && ajak === 'sekutu' ? ' Masih dipakai, biarkan.' : ''}
                  </small>
                </button>
              )
            })}
          </div>
          <div className="mb-aksi-baris">
            <button type="button" className="mb-btn-utama" onClick={ruangBerikutnya}>
              {posisiRute < rute.length - 1 ? 'Ruang berikutnya' : 'Selesaikan patroli'}
            </button>
          </div>
        </>
      )}

      {tahapMini === 'selesai' && (
        <div className="mb-panel" style={{ margin: 0 }}>
          <h2>Sekolahnya gelap dengan jujur</h2>
          <p>
            Skor patroli ini <b>{skorPercobaan}</b> dari 20. Skor terbaikmu <b>{pratinjau.skorMiniTerbaik}</b>.
            Combo patroli terbaik {comboPatroliTerbaik}.
            {rute.every((r, i) => i === 0 || bertetangga(rute[i - 1], r))
              ? ' Target bonus tercapai: rute selalu ke ruang sebelah.'
              : ' Target bonus: susun rute yang selalu pindah ke ruang sebelah.'}
          </p>
          <p>
            {penalti > 0
              ? `Kamu sempat mematikan yang masih dipakai ${penalti} kali. Tidak apa-apa, itu pelajaran patroli.`
              : 'Tidak ada ruang terpakai yang kamu matikan. Rapi.'}
          </p>
          <div className="mb-panel-aksi">
            <button type="button" className="mb-btn-utama" onClick={() => { klik(); keFase('keputusanAwal') }}>
              Lanjut
            </button>
            <button type="button" className="mb-btn-biru" onClick={ulangMini}>
              Ulangi patroli
            </button>
          </div>
        </div>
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
          <span className="mb-topbar-judul">Bab 6 · Patroli Lampu</span>
          <button type="button" className="mb-btn-kecil" onClick={keluar}>
            Keluar
          </button>
        </div>
      )}
      {fase === 'mini' ? areaMini : panggung}
      {areaBawah}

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
