'use client'

// Hari Penilaian + Galeri Ending cerita baru (Fase 3, Bagian D).
// Penilai berkeliling lokasi; tiap lokasi memperlihatkan akibat pilihan
// pemain dari save.ceritaBaru (aspek, sekutu, jalanPintas, hatiPlastik,
// aksiWarga, pin). Saat layar hasil ending ditampilkan, dispatch kontrak
// pekerja inti SELESAI_PENILAIAN_BARU tepat sekali. Ending ditampilkan
// dari endingTerakhir sesudah dispatch; sebelum itu (atau bila inti belum
// menulisnya) dihitung untuk tampilan saja mengikuti urutan Fase 1.
// GaleriEnding membaca endingDidapat, endingTerakhir, dan cuplikan:
// enam kartu, yang belum didapat berupa siluet + petunjuk. Kartu bagikan
// tanpa nama/kelas kecuali pemain memilih menyertakannya (salin teks).
// Ulang dari Bab memanggil onUlangDariBab(bab).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { svgAvatar } from '@/lib/apa-itu-adiwiyata/avatar-svg'
import { ENDING_BARU, HADIAH_KOIN_ENDING_BARU } from '@/lib/apa-itu-adiwiyata/misi-baru/cerita-baru'
import { kondisiAspek, namaSekutuTampil } from '@/lib/apa-itu-adiwiyata/misi-baru/titik-baru'
import { klik, plop, benar, koin, lencana, naikLevel } from '../suara'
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


interface Baris {
  siapa: string
  teks: string
}

// ------------------------------------------------------------ ending ----

export type EndingId =
  | 'juara-di-atas-kertas'
  | 'nanti-juga-ada-yang-beresin'
  | 'sendirian-di-tengah-lapangan'
  | 'budaya-bukan-pajangan'
  | 'dari-gerbang-ke-gang'
  | 'langkah-pertama'

interface InfoEnding {
  id: EndingId
  judul: string
  petunjuk: string
  teks: string
}

const ENDING: InfoEnding[] = [
  {
    id: 'juara-di-atas-kertas',
    judul: 'Juara di Atas Kertas',
    petunjuk: 'Sekolah yang dipoles untuk penilai, bukan dibereskan.',
    teks: 'Piagamnya didapat. Tapi di balik karpet dan lampu yang dimatikan sesaat, masalahnya masih menunggu. Cerita ini belum selesai, hanya tertunda.',
  },
  {
    id: 'nanti-juga-ada-yang-beresin',
    judul: 'Nanti Juga Ada yang Beresin',
    petunjuk: 'Terlalu sering menunda, sampai tidak ada yang beresin.',
    teks: 'Penilai pulang, sekolah kembali seperti semula. Tapi kamu sudah melihat masalahnya dari dekat. Itu awal yang tidak dimiliki semua orang.',
  },
  {
    id: 'sendirian-di-tengah-lapangan',
    judul: 'Sendirian di Tengah Lapangan',
    petunjuk: 'Beres semua, tapi dikerjakan sendirian.',
    teks: 'Sekolahnya membaik karena satu orang yang berani mulai. Bayangkan kalau lain kali ada yang ikut berdiri di sebelahmu.',
  },
  {
    id: 'budaya-bukan-pajangan',
    judul: 'Budaya, Bukan Pajangan',
    petunjuk: 'Semua aspek kuat, banyak sekutu, tanpa jalan pintas.',
    teks: 'Penilai melihat sekolah yang hidup: bersih, hijau, hemat, dan dikerjakan bersama. Ini bukan pajangan. Ini budaya.',
  },
  {
    id: 'dari-gerbang-ke-gang',
    judul: 'Dari Gerbang ke Gang',
    petunjuk: 'Kebiasaan baik yang menular keluar gerbang sekolah.',
    teks: 'Gang sebelah ikut memilah, warung ikut mengurangi kemasan, dapur rumah ikut rapi. Kebiasaan baik memang menular.',
  },
  {
    id: 'langkah-pertama',
    judul: 'Langkah Pertama',
    petunjuk: 'Campuran berani dan ragu, seperti kebanyakan cerita nyata.',
    teks: 'Tidak sempurna, tapi nyata. Satu orang berani mulai lebih dulu, walau pernah ditertawakan. Dari situ semuanya bisa tumbuh.',
  },
]

// Judul dan petunjuk siluet mengikuti daftar inti ENDING_BARU supaya
// tidak drift; teks ending di atas adalah naskah tampilannya.
for (const info of ENDING) {
  const inti = ENDING_BARU.find((e) => e.id === info.id)
  if (inti) {
    info.judul = inti.judul
    info.petunjuk = inti.petunjuk
  }
}

/** Petakan id ending dari simpanan ke id dikenal; toleran terhadap
 *  variasi penulisan pekerja inti (mis. garis bawah atau judul). */
function petakanEnding(nilai: unknown): EndingId | null {
  if (typeof nilai !== 'string' || nilai.length === 0) return null
  const norm = nilai.toLowerCase().replace(/[\s_]+/g, '-')
  const persis = ENDING.find((e) => e.id === norm)
  if (persis) return persis.id
  if (norm.includes('kertas')) return 'juara-di-atas-kertas'
  if (norm.includes('nanti')) return 'nanti-juga-ada-yang-beresin'
  if (norm.includes('sendirian')) return 'sendirian-di-tengah-lapangan'
  if (norm.includes('budaya')) return 'budaya-bukan-pajangan'
  if (norm.includes('gang')) return 'dari-gerbang-ke-gang'
  if (norm.includes('langkah')) return 'langkah-pertama'
  return null
}

interface KeadaanCerita {
  aspek: Record<string, number>
  sekutu: string[]
  hatiPlastik: number
  jalanPintas: number
  aksiWarga: number
  pin: string[]
  pilihan: Record<string, string>
  endingDidapat: EndingId[]
  endingTerakhir: EndingId | null
  hadiahEnding: string[]
  cuplikanBab: number[]
}

function bacaCerita(save: unknown): KeadaanCerita {
  const kosong: KeadaanCerita = {
    aspek: { bersih: 40, sampah: 40, hijau: 40, air: 40, energi: 40, inovasi: 40 },
    sekutu: [],
    hatiPlastik: 0,
    jalanPintas: 0,
    aksiWarga: 0,
    pin: [],
    pilihan: {},
    endingDidapat: [],
    endingTerakhir: null,
    hadiahEnding: [],
    cuplikanBab: [],
  }
  const c = (save as { ceritaBaru?: Record<string, unknown> } | null)?.ceritaBaru
  if (!c || typeof c !== 'object') return kosong
  const angka = (v: unknown, bawaan: number) =>
    typeof v === 'number' && Number.isFinite(v) ? v : bawaan
  const aspekMentah = (c.aspek ?? {}) as Record<string, unknown>
  const aspek: Record<string, number> = {}
  for (const kunci of Object.keys(kosong.aspek)) {
    aspek[kunci] = Math.max(0, Math.min(100, angka(aspekMentah[kunci], 40)))
  }
  const daftarString = (v: unknown) =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  const endingDidapat = Array.isArray(c.endingDidapat)
    ? [...new Set(c.endingDidapat.map(petakanEnding).filter((x): x is EndingId => x !== null))]
    : []
  const cuplikan = (c.cuplikan ?? {}) as Record<string, unknown>
  return {
    aspek,
    sekutu: daftarString(c.sekutu).map(namaSekutuTampil),
    hatiPlastik: Math.max(0, Math.min(6, angka(c.hatiPlastik, 0))),
    jalanPintas: Math.max(0, Math.min(6, angka(c.jalanPintas, 0))),
    aksiWarga: Math.max(0, Math.min(3, angka(c.aksiWarga, 0))),
    pin: daftarString(c.pin),
    pilihan:
      c.pilihan && typeof c.pilihan === 'object'
        ? (c.pilihan as Record<string, string>)
        : {},
    endingDidapat,
    endingTerakhir: petakanEnding(c.endingTerakhir),
    hadiahEnding: daftarString(c.hadiahEnding),
    cuplikanBab: Object.keys(cuplikan)
      .map((k) => Number(k))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 6)
      .sort((a, b) => a - b),
  }
}

/** Hitung ending untuk tampilan saja, urutan persis Fase 1. Sumber
 *  kebenaran tetap pekerja inti lewat endingTerakhir sesudah dispatch. */
function hitungEndingTampilan(c: KeadaanCerita): EndingId {
  const nilai = Object.values(c.aspek)
  const rata = nilai.reduce((a, b) => a + b, 0) / Math.max(1, nilai.length)
  if (c.jalanPintas >= 3) return 'juara-di-atas-kertas'
  if (rata < 45) return 'nanti-juga-ada-yang-beresin'
  if (c.sekutu.length <= 2) return 'sendirian-di-tengah-lapangan'
  if (
    nilai.every((v) => v >= 80) &&
    c.hatiPlastik >= 4 &&
    c.jalanPintas === 0 &&
    c.sekutu.length >= 5
  ) {
    return 'budaya-bukan-pajangan'
  }
  if (c.aksiWarga >= 3) return 'dari-gerbang-ke-gang'
  return 'langkah-pertama'
}

function epilogPlastik(hati: number, nama: string): Baris[] {
  if (hati >= 4) {
    return [
      { siapa: 'Pak Plastik', teks: 'Aku datang. Bukan buat penilai. Buat lihat sendiri.' },
      { siapa: nama, teks: 'Bapak kembali peduli?' },
      { siapa: 'Pak Plastik', teks: 'Pelan-pelan. Kali ini kalau ditertawakan, aku tidak sendirian.' },
    ]
  }
  if (hati >= 2) {
    return [
      { siapa: 'Magi', teks: 'Lihat di dekat gerbang. Ada yang memungut botol diam-diam.' },
      { siapa: nama, teks: 'Pak Plastik. Ia tidak mau dilihat, tapi ia memungut.' },
      { siapa: 'Magi', teks: 'Kadang berubah itu mulai dari diam-diam.' },
    ]
  }
  return [
    { siapa: 'Magi', teks: 'Pak Plastik tidak datang hari ini. Kursinya kosong.' },
    { siapa: nama, teks: 'Mungkin suatu hari ia berani kembali.' },
    { siapa: 'Magi', teks: 'Pintunya kita biarkan terbuka saja.' },
  ]
}

// ------------------------------------------------------------ visual ----

function NpcSvg({ baju, rambut, kulit = '#f2c79b' , tokoh, suasana = 'biasa', hijab = false, celemek = false }: { baju: string; rambut: string; kulit?: string ; tokoh?: string; suasana?: SuasanaNpc; hijab?: boolean; celemek?: boolean }) {
  return (
    <svg viewBox="0 0 100 132" aria-hidden="true">
      <ellipse cx="50" cy="126" rx="26" ry="5" fill="rgba(20,40,25,0.18)" />
      <rect x="36" y="96" width="11" height="24" rx="5" fill="#33475e" />
      <rect x="53" y="96" width="11" height="24" rx="5" fill="#33475e" />
      <ellipse cx="41" cy="122" rx="9" ry="5" fill="#26301f" />
      <ellipse cx="59" cy="122" rx="9" ry="5" fill="#26301f" />
      <path d="M28 62 Q50 52 72 62 L76 100 Q50 108 24 100 Z" fill={baju} />
      <rect x="18" y="64" width="11" height="30" rx="5.5" fill={baju} transform="rotate(8 23 64)" />
      <rect x="71" y="64" width="11" height="30" rx="5.5" fill={baju} transform="rotate(-8 76 64)" />
      {celemek && <path d="M34 66 L66 66 L70 100 L30 100 Z" fill="#fdf6e3" opacity="0.92" />}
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

/** Magi berubah di Hari Penilaian: lebih terang, ada kuncup bunga. */
function MagiBerubahSvg({ inovasi = 40 }: { inovasi?: number }) {
  const mekar = inovasi >= 70
  const kuncup = inovasi >= 45 && !mekar
  return (
    <svg viewBox="0 0 100 110" aria-hidden="true">
      <ellipse cx="50" cy="102" rx="24" ry="5" fill="rgba(20,40,25,0.18)" />
      {mekar && <circle cx="50" cy="58" r="42" fill="rgba(255,215,94,0.35)" />}
      <path d="M50 14 Q82 34 80 68 Q78 98 50 98 Q22 98 20 68 Q18 34 50 14 Z" fill="#a8d08d" />
      <path d="M50 14 Q44 2 32 0 Q38 14 50 14 Q56 0 68 0 Q62 14 50 14 Z" fill="#4d8a4f" />
      {mekar && (
        <>
          <circle cx="50" cy="10" r="6" fill="#f4a9a0" />
          <circle cx="42" cy="14" r="5" fill="#f7c3bb" />
          <circle cx="58" cy="14" r="5" fill="#f7c3bb" />
          <circle cx="50" cy="12" r="3" fill="#ffd75e" />
        </>
      )}
      {kuncup && <circle cx="50" cy="10" r="4" fill="#f7c3bb" />}
      <circle cx="39" cy="56" r="4.5" fill="#26301f" />
      <circle cx="61" cy="56" r="4.5" fill="#26301f" />
      <circle cx="40.5" cy="54.5" r="1.5" fill="#fff" />
      <circle cx="62.5" cy="54.5" r="1.5" fill="#fff" />
      {inovasi >= 45 ? (
        <path d="M42 70 Q50 77 58 70" stroke="#2f5c33" strokeWidth="3" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M42 74 Q50 68 58 74" stroke="#2f5c33" strokeWidth="3" fill="none" strokeLinecap="round" />
      )}
      <circle cx="30" cy="66" r="5" fill="#f4a9a0" opacity="0.7" />
      <circle cx="70" cy="66" r="5" fill="#f4a9a0" opacity="0.7" />
    </svg>
  )
}

// --------------------------------------------------- Hari Penilaian ----

interface Lokasi {
  id: string
  nama: string
  aspek?: string
  baris: (c: KeadaanCerita, nama: string) => Baris[]
}

function tingkat(nilai: number): 'kuat' | 'sedang' | 'lemah' {
  const kondisi = kondisiAspek(nilai)
  return kondisi === 'asri' ? 'kuat' : kondisi === 'biasa' ? 'sedang' : 'lemah'
}

const LABEL_KONDISI: Record<string, string> = {
  kumuh: 'perlu perhatian',
  biasa: 'mulai membaik',
  asri: 'asri',
}

const LOKASI: Lokasi[] = [
  {
    id: 'gerbang',
    nama: 'Gerbang',
    aspek: 'bersih',
    baris: (c, nama) => {
      const t = tingkat(c.aspek.bersih)
      if (t === 'kuat') {
        return [
          { siapa: 'Penilai', teks: 'Gerbangnya bersih, salurannya mengalir. Ada saringannya.' },
          { siapa: 'Magi', teks: 'Dulu di sini banjir, sepatu jadi akuarium, dan ada yang ditertawakan.' },
          { siapa: nama, teks: 'Sekarang ada piket salurannya, Bu.' },
        ]
      }
      if (t === 'sedang') {
        return [
          { siapa: 'Penilai', teks: 'Gerbangnya cukup rapi. Salurannya masih perlu dijaga.' },
          { siapa: 'Magi', teks: 'Tidak banjir hari ini. Itu sudah kemajuan.' },
        ]
      }
      return [
        { siapa: 'Penilai', teks: 'Genangannya masih ada. Salurannya tersumbat sampah kecil.' },
        { siapa: nama, teks: 'Kami tahu masalahnya sekarang. Tinggal berani membereskan.' },
      ]
    },
  },
  {
    id: 'kantin',
    nama: 'Kantin',
    aspek: 'sampah',
    baris: (c) => {
      const t = tingkat(c.aspek.sampah)
      if (t === 'kuat') {
        return [
          { siapa: 'Penilai', teks: 'Lima baknya dipakai dengan benar. Sedotan masuk residu.' },
          c.sekutu.includes('Kang Kantin')
            ? { siapa: 'Kang Kantin', teks: 'Antrean pilahnya sekarang jalan sendiri, Bu.' }
            : { siapa: 'Magi', teks: 'Antrean pilahnya jalan sendiri sekarang.' },
        ]
      }
      if (t === 'sedang') {
        return [
          { siapa: 'Penilai', teks: 'Bak pilahnya ada, sebagian isinya masih tercampur.' },
          { siapa: 'Magi', teks: 'Yang penting orang mulai berhenti dan berpikir dulu.' },
        ]
      }
      return [
        { siapa: 'Penilai', teks: 'Sampahnya masih banyak yang tercampur di kantin.' },
        { siapa: 'Magi', teks: 'Jam istirahat memang chaos. Gorengan beterbangan, baknya ikut bingung.' },
      ]
    },
  },
  {
    id: 'maggot',
    nama: 'Pos Maggot',
    aspek: 'inovasi',
    baris: (c) => {
      const t = tingkat(c.aspek.inovasi)
      if (t === 'kuat') {
        return [
          { siapa: 'Penilai', teks: 'Sisa organiknya jadi pakan dan kasgot. Inovatif.' },
          { siapa: 'Magi', teks: 'Itu rumahku. Sampah jadi kehidupan di sini.' },
        ]
      }
      if (t === 'sedang') {
        return [
          { siapa: 'Penilai', teks: 'Pos maggotnya jalan, walau belum stabil.' },
          { siapa: 'Magi', teks: 'Aku makan cukup. Kadang menunya perlu diperbaiki.' },
        ]
      }
      return [
        { siapa: 'Penilai', teks: 'Pos maggotnya kurang terawat.' },
        { siapa: 'Magi', teks: 'Aku agak kurus, tapi masih semangat.' },
      ]
    },
  },
  {
    id: 'kebun',
    nama: 'Kebun',
    aspek: 'hijau',
    baris: (c) => {
      const t = tingkat(c.aspek.hijau)
      if (t === 'kuat') {
        return [
          { siapa: 'Penilai', teks: 'Tanamannya terawat, bukan cuma ditanam lalu ditinggal.' },
          c.sekutu.includes('Pak Kebun')
            ? { siapa: 'Pak Kebun', teks: 'Ada jadwal siramnya sekarang, Bu.' }
            : { siapa: 'Magi', teks: 'Ada jadwal siramnya sekarang.' },
        ]
      }
      if (t === 'sedang') {
        return [
          { siapa: 'Penilai', teks: 'Kebunnya hidup, sebagian petak masih kosong.' },
          { siapa: 'Magi', teks: 'Yang dirawat tumbuh. Yang ditinggal, ya begitu.' },
        ]
      }
      return [
        { siapa: 'Penilai', teks: 'Banyak tanaman layu di kebun ini.' },
        { siapa: 'Magi', teks: 'Menanam itu mudah. Merawatnya yang menentukan.' },
      ]
    },
  },
  {
    id: 'air',
    nama: 'Keran dan Tempat Wudu',
    aspek: 'air',
    baris: (c) => {
      const t = tingkat(c.aspek.air)
      if (t === 'kuat') {
        return [
          { siapa: 'Penilai', teks: 'Kerannya tidak ada yang menetes. Meterannya wajar.' },
          c.sekutu.includes('Sinta')
            ? { siapa: 'Sinta', teks: 'Bocor kecil langsung dilaporkan sekarang.' }
            : { siapa: 'Magi', teks: 'Bocor kecil langsung dilaporkan sekarang.' },
        ]
      }
      if (t === 'sedang') {
        return [
          { siapa: 'Penilai', teks: 'Sebagian keran sudah diperbaiki, sebagian belum.' },
          { siapa: 'Magi', teks: 'Tetes kecil yang dibiarkan jadi pemborosan besar.' },
        ]
      }
      return [
        { siapa: 'Penilai', teks: 'Masih ada keran menetes dan toren meluber.' },
        { siapa: 'Magi', teks: 'Airnya jalan terus, walau tidak ada yang memakai.' },
      ]
    },
  },
  {
    id: 'energi',
    nama: 'Ruang Kelas',
    aspek: 'energi',
    baris: (c) => {
      const t = tingkat(c.aspek.energi)
      if (t === 'kuat') {
        return [
          { siapa: 'Penilai', teks: 'Ruang kosong lampunya mati, AC-nya mati. Ada piket energinya.' },
          c.sekutu.includes('Kak Naya')
            ? { siapa: 'Kak Naya', teks: 'Patroli malamnya sekarang jadi kebiasaan, Bu.' }
            : { siapa: 'Magi', teks: 'Patroli malamnya sekarang jadi kebiasaan.' },
        ]
      }
      if (t === 'sedang') {
        return [
          { siapa: 'Penilai', teks: 'Sebagian ruang hemat, sebagian masih menyala kosong.' },
          { siapa: 'Magi', teks: 'Malam ini kita patroli lagi ya.' },
        ]
      }
      return [
        { siapa: 'Penilai', teks: 'Banyak lampu dan AC menyala di ruang kosong.' },
        { siapa: 'Magi', teks: 'Yang menyala lebih banyak dari yang dipakai.' },
      ]
    },
  },
  {
    id: 'warga',
    nama: 'Luar Gerbang',
    baris: (c, nama) => {
      const baris: Baris[] = []
      if (c.aksiWarga >= 3) {
        baris.push({ siapa: 'Penilai', teks: 'Gang sebelah memilah, warung mengurangi kemasan.' })
        baris.push({ siapa: 'Magi', teks: 'Kebiasaan baiknya menular keluar gerbang.' })
      } else if (c.aksiWarga >= 1) {
        baris.push({ siapa: 'Penilai', teks: 'Ada warga sekitar yang mulai ikut memilah.' })
        baris.push({ siapa: nama, teks: 'Baru mulai, Bu. Tapi sudah mulai.' })
      } else {
        baris.push({ siapa: 'Penilai', teks: 'Di luar gerbang belum terlihat perubahan.' })
        baris.push({ siapa: 'Magi', teks: 'Gang sebelah menunggu diajak, mungkin.' })
      }
      if (c.sekutu.length >= 4) {
        baris.push({ siapa: 'Penilai', teks: `Sekutumu banyak: ${c.sekutu.join(', ')}.` })
      } else if (c.sekutu.length >= 1) {
        baris.push({ siapa: 'Magi', teks: `Yang ikut jalan bersamamu: ${c.sekutu.join(', ')}.` })
      } else {
        baris.push({ siapa: 'Magi', teks: 'Kamu jalan sendiri sejauh ini. Itu berat, lho.' })
      }
      if (c.pin.length > 0) {
        baris.push({ siapa: 'Penilai', teks: `Pin di tasmu ada ${c.pin.length}. Tiap pin ada ceritanya ya.` })
      }
      if (c.jalanPintas > 0) {
        baris.push({ siapa: 'Magi', teks: 'Ada beberapa hal yang dipoles untuk hari ini. Kita tahu yang mana.' })
      }
      return baris
    },
  },
]

const NAMA_ASPEK: Record<string, string> = {
  bersih: 'Kebersihan',
  sampah: 'Pengelolaan sampah',
  hijau: 'Penghijauan',
  air: 'Konservasi air',
  energi: 'Konservasi energi',
  inovasi: 'Inovasi',
}

type FasePenilaian = 'sampul' | 'keliling' | 'epilog' | 'hasil'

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

export function HariPenilaian({ onExit, onSelesai }: { onExit: () => void; onSelesai: () => void }) {
  const { save, dispatch } = useCampaign()
  const nama = save.nickname?.trim() ? save.nickname.trim() : 'Kamu'
  const cerita = useMemo(() => bacaCerita(save), [save])

  const [fase, setFase] = useState<FasePenilaian>('sampul')
  const [lokasiIdx, setLokasiIdx] = useState(0)
  const [idx, setIdx] = useState(0)
  const [jeda, setJeda] = useState(false)
  const [konfirmasiKeluar, setKonfirmasiKeluar] = useState(false)
  const [lanjutDialogKe, setLanjutDialogKe] = useState(0)
  const terkirim = useRef(false)
  const [kurangiAnimasi] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const { ledakan, rayakan, ketukAksi } = useUmpanBalik(kurangiAnimasi)
  const [lihatDekat, setLihatDekat] = useState<Set<string>>(new Set())
  const [momenDiabadikan, setMomenDiabadikan] = useState(false)
  const pernahPenilaian = cerita.endingDidapat.length > 0

  const avatarHtml = useMemo(
    () => svgAvatar(save.penampilan, save.jenisKelamin),
    [save.penampilan, save.jenisKelamin],
  )

  const lokasi = LOKASI[lokasiIdx]
  const naskah: Baris[] | null = useMemo(() => {
    if (fase === 'keliling' && lokasi) return lokasi.baris(cerita, nama)
    if (fase === 'epilog') return epilogPlastik(cerita.hatiPlastik, nama)
    return null
  }, [fase, lokasi, cerita, nama])
  const barisKini = naskah ? naskah[Math.min(idx, naskah.length - 1)] : null
  useSuaraDialog(
    !jeda && barisKini ? `${fase}:${lokasiIdx}:${idx}` : null,
    barisKini?.siapa ?? '',
    barisKini?.teks ?? null,
    !save.muted && save.suaraDialog !== false,
    save.volumeEfek,
  )

  // Ending tampilan dihitung dari keadaan kini, bukan endingTerakhir:
  // pada penilaian ulang sesudah ulang dari bab, ending lama tidak
  // boleh tampil sesaat sebelum dispatch menulis yang baru.
  const endingId = hitungEndingTampilan(cerita)
  // Registri hadiah ending dibekukan saat masuk layar, sebelum
  // dispatch hasil mencatatnya, supaya teks hadiah jujur.
  const [hadiahEndingAwal] = useState<string[]>(() => bacaCerita(save).hadiahEnding)
  const hadiahEndingBaru = !hadiahEndingAwal.includes(endingId)
  const ending = ENDING.find((e) => e.id === endingId) ?? ENDING[ENDING.length - 1]

  // Dispatch tepat sekali saat layar hasil ending ditampilkan.
  useEffect(() => {
    if (fase !== 'hasil' || terkirim.current) return
    terkirim.current = true
    dispatch({ type: 'SELESAI_PENILAIAN_BARU' })
    plop()
    lencana()
    naikLevel()
    getarAman([35, 50, 35, 80])
    rayakan('#ffd75e', 'Ending ceritamu', 50, 30)
    window.setTimeout(() => rayakan('#7fb069', undefined, 28, 42), 350)
    window.setTimeout(() => rayakan('#7ec8e8', undefined, 72, 42), 650)
  }, [fase, dispatch, rayakan])

  const lanjutDialog = useCallback(() => {
    if (!naskah) return
    klik()
    setLanjutDialogKe((n) => n + 1)
    if (idx < naskah.length - 1) {
      setIdx(idx + 1)
      return
    }
    setIdx(0)
    if (fase === 'keliling') {
      if (lokasiIdx < LOKASI.length - 1) setLokasiIdx(lokasiIdx + 1)
      else setFase('epilog')
    } else if (fase === 'epilog') {
      setFase('hasil')
    }
  }, [naskah, idx, fase, lokasiIdx])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (jeda || !naskah) return
      if (e.key !== 'Enter' && e.key !== ' ') return
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'BUTTON' || target.tagName === 'INPUT')) return
      e.preventDefault()
      lanjutDialog()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [jeda, naskah, lanjutDialog])

  // Ketuk di mana saja di panggung melanjutkan dialog, kecuali tombol.
  const ketukPanggungDialog = (e: React.PointerEvent) => {
    if (!naskah || !barisKini || jeda || konfirmasiKeluar) return
    const target = e.target as HTMLElement | null
    if (target?.closest?.('button, a, input, select, textarea')) return
    lanjutDialog()
  }

  // Konfirmasi keluar hanya bila keliling penilaian sudah berjalan:
  // progresnya belum tersimpan. Di sampul keluar langsung.
  const keluar = () => {
    klik()
    if (fase !== 'sampul') {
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

  const pembicaraDiPanggung =
    !!barisKini &&
    [nama, 'Magi', 'Penilai', 'Pak Plastik', 'Dimas', 'Kang Kantin', 'Mbak Rani', 'Pak Kebun', 'Sinta', 'Kak Naya'].includes(barisKini.siapa)

  const avatarPemain = (besar = false) => (
    <div className={besar ? 'mb-tokoh' : kelasTokohBicara(nama, barisKini?.siapa, pembicaraDiPanggung)}>
      <div className={`mb-avatar-wadah${besar ? ' mb-avatar-besar' : ''}`} style={{ filter: 'drop-shadow(0 4px 6px rgba(22,50,79,0.35))' }}>
        <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: avatarHtml }} style={{ width: '100%', height: '100%' }} />
        {cerita.pin.length > 0 && (
          <span className="mb-pin-tas" aria-label={`${cerita.pin.length} pin kenangan`}>{cerita.pin.length}</span>
        )}
      </div>
      <span className="mb-tokoh-nama">{nama}</span>
      <DeretPin jumlah={cerita.pin.length} />
    </div>
  )

  const sekutuLokasi: Record<string, { nama: string; baju: string; rambut: string; hijab?: boolean; celemek?: boolean }> = {
    gerbang: { nama: 'Dimas', baju: '#f2b705', rambut: '#26301f' },
    kantin: { nama: 'Kang Kantin', baju: '#e76f51', rambut: '#26301f', celemek: true },
    maggot: { nama: 'Mbak Rani', baju: '#2e7fa8', rambut: '#f6bd60', hijab: true },
    kebun: { nama: 'Pak Kebun', baju: '#4d8a4f', rambut: '#6b6b6b' },
    air: { nama: 'Sinta', baju: '#2e7fa8', rambut: '#7ec8e8', hijab: true },
    energi: { nama: 'Kak Naya', baju: '#2e7fa8', rambut: '#26301f' },
  }
  const tokohBaris = (tampilPlastik: boolean) => {
    const sekutu = fase === 'keliling' && lokasi ? sekutuLokasi[lokasi.id] : undefined
    const sekutuTampil = sekutu && cerita.sekutu.includes(sekutu.nama) ? sekutu : undefined
    return (
    <div className="mb-tokoh-baris">
      <div className={kelasTokohBicara('Penilai', barisKini?.siapa, pembicaraDiPanggung)}>
        <div className="mb-npc-wadah">
          <NpcSvg baju="#7a4a8c" rambut="#3a3a3a" tokoh="Penilai" suasana={barisKini?.siapa === 'Penilai' ? 'senang' : 'biasa'} />
        </div>
        <span className="mb-tokoh-nama">Penilai</span>
      </div>
      {sekutuTampil && (
        <div className={kelasTokohBicara(sekutuTampil.nama, barisKini?.siapa, pembicaraDiPanggung)}>
          <div className="mb-npc-wadah">
            <NpcSvg
              baju={sekutuTampil.baju}
              rambut={sekutuTampil.rambut}
              hijab={sekutuTampil.hijab}
              celemek={sekutuTampil.celemek}
              tokoh={sekutuTampil.nama}
              suasana={barisKini?.siapa === sekutuTampil.nama ? 'senang' : 'biasa'}
            />
          </div>
          <span className="mb-tokoh-nama">{sekutuTampil.nama}</span>
        </div>
      )}
      {tampilPlastik && cerita.hatiPlastik >= 4 && (
        <div className={kelasTokohBicara('Pak Plastik', barisKini?.siapa, pembicaraDiPanggung)}>
          <div className="mb-npc-wadah">
            <NpcSvg baju="#5a7186" rambut="#3a3a3a" kulit="#d9a06b" tokoh="Pak Plastik" suasana="senang" />
          </div>
          <span className="mb-tokoh-nama">Pak Plastik</span>
        </div>
      )}
      {avatarPemain()}
      <div className={kelasTokohBicara('Magi', barisKini?.siapa, pembicaraDiPanggung)}>
        <div className="mb-npc-wadah" style={{ width: 62, height: 84 }}>
          <MagiBerubahSvg inovasi={cerita.aspek.inovasi} />
        </div>
        <span className="mb-tokoh-nama">Magi</span>
      </div>
    </div>
    )
  }

  // Momen ekstra per lokasi: akibat pilihan bab terkait, dilihat dari dekat.
  const detailDekat = (id: string): string => {
    const p = cerita.pilihan
    switch (id) {
      case 'gerbang':
        return p['bab1-keputusan'] === 'beresin'
          ? 'Saringan saluran bersih, jadwal piket ditempel di pos satpam. Sepatu Dimas kering hari ini.'
          : p['bab1-keputusan'] === 'pintas'
            ? 'Karpet gerbang masih lembap di tepinya. Di bawahnya air diam-diam menunggu.'
            : 'Genangan kecil masih ada di sudut gerbang. Sepatu yang lewat harus melompat.'
      case 'kantin':
        return p['bab2-keputusan'] === 'beresin'
          ? 'Dispenser isi ulang antre, tumbler warna-warni berjejer. Sedotan hanya keluar bila diminta.'
          : p['bab2-keputusan'] === 'pintas'
            ? 'Label baknya kinclong. Di dalam bak kertas, ada kertas berminyak yang nyasar.'
            : 'Meja kantin mulai penuh lagi. Petugas kebersihan memilah sendirian di belakang.'
      case 'maggot':
        return p['bab3-keputusan'] === 'beresin'
          ? 'Jadwal setor sisa organik ditempel, catatan panen kasgot terisi rapi tiap sore.'
          : p['bab3-keputusan'] === 'pintas'
            ? 'Bak pamerannya rapi, tapi maggot aslinya menunggu pakan yang rutin.'
            : 'Sisa organik menumpuk di pojok. Baunya sampai ke koridor.'
      case 'kebun':
        return p['bab4-keputusan'] === 'beresin'
          ? 'Papan jadwal rawat per kelas terisi tanda tangan. Petaknya hijau bergiliran disiram.'
          : p['bab4-keputusan'] === 'pintas'
            ? 'Pot-pot jadi masih rapi, tapi tanah petak aslinya kering dan menunggu dirawat.'
            : 'Beberapa petak layu. Yang ditanam belum tentu yang dipanen.'
      case 'air':
        return p['bab5-keputusan'] === 'beresin'
          ? 'Pipa belakang bak wudu kering, tong tampung penuh, jadwal cek keran Jumat ditempel Sinta.'
          : p['bab5-keputusan'] === 'pintas'
            ? 'Stiker Hemat Air menempel rapi. Di belakang bak, desis pelan masih terdengar.'
            : 'Keran masih menetes. Ember di bawahnya hampir penuh, toren cepat kosong.'
      case 'energi':
        return p['bab6-keputusan'] === 'beresin'
          ? 'Daftar piket energi ditempel di tiap kelas. Ruang kosong gelap dan tenang.'
          : p['bab6-keputusan'] === 'pintas'
            ? 'Lampu mati saat penilai lewat. Nanti malam, kita lihat menyala lagi atau tidak.'
            : 'AC ruang kosong masih menyala. Yang memakai bumi, kita semua, kata Kak Naya.'
      default:
        return cerita.aksiWarga >= 3
          ? 'Di gang sebelah, dua wadah pilah berdiri di depan rumah. Warung Bu Sari memajang tas kain.'
          : 'Di luar gerbang, gang sebelah masih seperti biasa. Menunggu diajak, mungkin.'
    }
  }

  return (
    <div className={`mb-root${kurangiAnimasi ? ' mb-reduced' : ''}`} onPointerDownCapture={ketukAksi}>
      <LapisanPartikel ledakan={ledakan} />
      {fase !== 'sampul' && (
        <div className="mb-topbar">
          <button type="button" className="mb-btn-kecil" onClick={() => { klik(); setJeda(true) }}>
            Jeda
          </button>
          <span className="mb-topbar-judul">Hari Penilaian</span>
          <button type="button" className="mb-btn-kecil" onClick={keluar}>
            Keluar
          </button>
        </div>
      )}

      {fase === 'sampul' && (
        <div className={`mb-panggung mb-cerah${naskah && barisKini && !jeda ? ' mb-panggung-zona-dialog' : ''}`} onPointerDown={ketukPanggungDialog}>
          <div className="mb-langit-dekor" aria-hidden="true">
            <div className="mb-matahari" />
            <div className="mb-awan" style={{ top: 18, left: '6%' }} />
            <div className="mb-awan" style={{ top: 52, right: '4%', width: 92 }} />
          </div>
          <div className="mb-tanah" aria-hidden="true" />
          <div className="mb-sampul">
            <span className="mb-sampul-bab">Penutup cerita</span>
            <h1 className="mb-sampul-judul">Hari Penilaian</h1>
            <p className="mb-sampul-tugas">
              Penilai berkeliling. Tiap lokasi memperlihatkan akibat pilihanmu.
            </p>
            <div className="mb-tokoh-baris" style={{ padding: 0 }}>
              {avatarPemain(true)}
              <div className="mb-tokoh">
                <div className="mb-npc-wadah" style={{ width: 62, height: 84 }}>
                  <MagiBerubahSvg inovasi={cerita.aspek.inovasi} />
                </div>
                <span className="mb-tokoh-nama">Magi</span>
              </div>
            </div>
            <button
              type="button"
              className="mb-btn-utama"
              onClick={() => { klik(); setLokasiIdx(0); setIdx(0); setFase('keliling') }}
            >
              Sambut penilai
            </button>
            {pernahPenilaian && (
              <button
                type="button"
                className="mb-btn-biru"
                onClick={() => { klik(); setIdx(0); setFase('epilog') }}
              >
                Lewati keliling (sudah pernah dibaca)
              </button>
            )}
            <button type="button" className="mb-btn-kecil" onClick={keluar}>
              Keluar
            </button>
          </div>
        </div>
      )}

      {(fase === 'keliling' || fase === 'epilog') && barisKini && (
        <>
          <div className={`mb-panggung mb-cerah${naskah && barisKini && !jeda ? ' mb-panggung-zona-dialog' : ''}`} onPointerDown={ketukPanggungDialog}>
            <div className="mb-langit-dekor" aria-hidden="true">
              <div className="mb-matahari" />
              <div className="mb-awan" style={{ top: 18, left: '6%' }} />
            </div>
            <div className="mb-tanah" aria-hidden="true" />
            <div className="mb-lokasi-baris" aria-hidden="true" style={{ position: 'relative', zIndex: 5, paddingTop: 12 }}>
              {LOKASI.map((l, i) => (
                <span
                  key={l.id}
                  className={`mb-lokasi-titik${fase === 'epilog' || i < lokasiIdx ? ' mb-lewat' : i === lokasiIdx ? ' mb-kini' : ''}`}
                />
              ))}
            </div>
            <p className="mb-main-petunjuk" style={{ position: 'relative', zIndex: 5, color: '#16324f', padding: '8px 12px 0' }}>
              {fase === 'epilog' ? 'Di dekat gerbang' : `${lokasi?.nama ?? ''}${lokasi?.aspek ? ` · ${NAMA_ASPEK[lokasi.aspek]}: ${LABEL_KONDISI[kondisiAspek(cerita.aspek[lokasi.aspek])]}` : ''}`}
            </p>
            {tokohBaris(fase === 'epilog')}
            {fase === 'keliling' && lokasi && (
              <div style={{ position: 'relative', zIndex: 5, padding: '0 14px 10px', textAlign: 'center' }}>
                {lihatDekat.has(lokasi.id) ? (
                  <p
                    role="status"
                    style={{
                      margin: 0,
                      fontWeight: 700,
                      fontSize: 13.5,
                      color: '#16324f',
                      background: 'rgba(253,246,227,0.92)',
                      borderRadius: 12,
                      padding: '8px 12px',
                    }}
                  >
                    {detailDekat(lokasi.id)}
                  </p>
                ) : (
                  <button
                    type="button"
                    className="mb-btn-kecil"
                    onClick={() => {
                      benar(lihatDekat.size + 1)
                      getarAman(25)
                      rayakan('#7fb069', 'Dilihat dari dekat', 50, 55)
                      setLihatDekat((s) => new Set(s).add(lokasi.id))
                    }}
                  >
                    Lihat {lokasi.nama} lebih dekat
                  </button>
                )}
              </div>
            )}
          </div>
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
          </div>
        </>
      )}

      {fase === 'hasil' && (
        <div className="mb-main">
          <div className="mb-ending-besar" role="status">
            <span className="mb-sampul-bab">Ending ceritamu</span>
            <h2 className="mb-ending-judul">{ending.judul}</h2>
            <p className="mb-ending-teks">{ending.teks}</p>
          </div>
          <div className="mb-tokoh-baris" style={{ padding: 0 }}>
            {avatarPemain()}
            <div className="mb-tokoh">
              <div className="mb-npc-wadah" style={{ width: 62, height: 84 }}>
                <MagiBerubahSvg inovasi={cerita.aspek.inovasi} />
              </div>
              <span className="mb-tokoh-nama" style={{ color: '#fdf6e3' }}>Magi</span>
            </div>
          </div>
          <p className="mb-main-petunjuk">
            {cerita.aspek.inovasi >= 70
              ? 'Magi berubah: kuncup bunga di kepalanya mekar. Sampah jadi kehidupan, memang.'
              : cerita.aspek.inovasi >= 45
                ? 'Magi biasa saja, kuncup kecil di kepalanya belum mekar. Ia menunggu pakan yang bersih dan rutin.'
                : 'Magi lemas, belum ada bunga di kepalanya. Pos Maggot butuh pakan yang benar dan perawatan rutin.'}
          </p>
          <div className="mb-aspek-grid" aria-label="Keadaan enam aspek">
            {Object.entries(cerita.aspek).map(([kunci, nilai]) => {
              const kondisi = kondisiAspek(nilai)
              return (
                <div key={kunci} className="mb-aspek-kartu">
                  {NAMA_ASPEK[kunci] ?? kunci}: {LABEL_KONDISI[kondisi]}
                  <div className="mb-meter" aria-hidden="true">
                    <div
                      className="mb-meter-isi mb-hijau"
                      style={{ width: `${kondisi === 'asri' ? 90 : kondisi === 'biasa' ? 55 : 25}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
          <div className="mb-panel" style={{ margin: 0 }}>
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">S</span>
              Sekutu yang ikut jalan: {cerita.sekutu.length > 0 ? cerita.sekutu.join(', ') : 'belum ada'}.
            </div>
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">P</span>
              Pin kenangan di tasmu: {cerita.pin.length}.
            </div>
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">W</span>
              Aksi warga di luar sekolah: {cerita.aksiWarga} dari 3.
            </div>
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">K</span>
              {hadiahEndingBaru
                ? `Hadiah ending: ${HADIAH_KOIN_ENDING_BARU} Koin Hijau, dan lencana ending ini tersimpan di galerimu.`
                : `Hadiah ${HADIAH_KOIN_ENDING_BARU} Koin Hijau untuk ending ini sudah pernah kamu terima; lencananya tetap di galerimu.`}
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
                  rayakan('#ffd75e', 'Momen penilaian diabadikan')
                }}
              >
                {momenDiabadikan ? 'Momen diabadikan: semua sekutu di gerbang' : 'Abadikan momen penilaian ini'}
              </button>
              <button
                type="button"
                className="mb-btn-utama"
                onClick={() => { klik(); onSelesai() }}
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {konfirmasiKeluar && (
        <div className="mb-overlay" role="dialog" aria-modal="true" aria-label="Konfirmasi keluar">
          <div className="mb-overlay-kartu">
            <h2>Keluar sekarang?</h2>
            <p style={{ fontWeight: 600, lineHeight: 1.5 }}>Keliling penilaianmu belum selesai. Progresnya belum tersimpan dan akan hilang kalau keluar sekarang.</p>
            <div className="mb-overlay-aksi">
              <button type="button" autoFocus className="mb-btn-utama" onClick={() => { klik(); setKonfirmasiKeluar(false) }}>
                Tetap main
              </button>
              <button type="button" className="mb-btn-biru" onClick={keluarSungguhan}>
                Keluar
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
              <button type="button" className="mb-btn-biru" onClick={keluar}>
                Keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ----------------------------------------------------- Galeri Ending ----

export function GaleriEnding({
  onExit,
  onUlangDariBab,
}: {
  onExit: () => void
  onUlangDariBab: (bab: number) => void
}) {
  const { save } = useCampaign()
  const nama = save.nickname?.trim() ? save.nickname.trim() : ''
  const cerita = useMemo(() => bacaCerita(save), [save])
  const didapat = useMemo(() => {
    const set = new Set<EndingId>(cerita.endingDidapat)
    if (cerita.endingTerakhir) set.add(cerita.endingTerakhir)
    return set
  }, [cerita])

  const [endingBagikan, setEndingBagikan] = useState<EndingId | null>(
    () => cerita.endingTerakhir ?? cerita.endingDidapat[0] ?? null,
  )
  const [sertakanNama, setSertakanNama] = useState(false)
  const [sertakanKelas, setSertakanKelas] = useState(false)
  const [kelas, setKelas] = useState('')
  const [tersalin, setTersalin] = useState(false)
  const [babKonfirmasi, setBabKonfirmasi] = useState<number | null>(null)
  const teksRef = useRef<HTMLTextAreaElement | null>(null)

  const infoBagikan = ENDING.find((e) => e.id === endingBagikan && didapat.has(e.id)) ?? null
  const teksBagikan = infoBagikan
    ? [
        `Ending ceritaku di Apa itu Adiwiyata: ${infoBagikan.judul}.`,
        infoBagikan.teks,
        sertakanNama && nama ? `— ${nama}${sertakanKelas && kelas.trim() ? `, kelas ${kelas.trim()}` : ''}` : '',
        'Peduli menang karena satu orang berani melakukannya lebih dulu.',
      ]
        .filter(Boolean)
        .join('\n')
    : ''

  const salin = async () => {
    klik()
    setTersalin(false)
    try {
      await navigator.clipboard.writeText(teksBagikan)
      setTersalin(true)
      plop()
    } catch {
      // Cadangan: pilih teksnya supaya pemain bisa menyalin sendiri.
      teksRef.current?.focus()
      teksRef.current?.select()
    }
  }

  return (
    <div
      className="mb-root"
      onPointerDownCapture={(e) => {
        const target = (e.target as HTMLElement | null)?.closest?.('button') as HTMLElement | null
        if (target && !target.hasAttribute('disabled')) squashTombol(target)
      }}
    >
      <div className="mb-topbar">
        <span className="mb-topbar-judul">Galeri Ending</span>
        <button type="button" className="mb-btn-kecil" onClick={() => { klik(); onExit() }}>
          Keluar
        </button>
      </div>
      <div className="mb-main">
        <p className="mb-main-petunjuk">
          {didapat.size} dari {ENDING.length} ending sudah kamu dapat. Yang belum, tampil
          sebagai siluet dengan petunjuk.
        </p>
        <div className="mb-galeri-grid">
          {ENDING.map((ending, i) => {
            const punya = didapat.has(ending.id)
            const terakhir = cerita.endingTerakhir === ending.id
            return (
              <div key={ending.id} className={`mb-galeri-kartu${punya ? '' : ' mb-siluet'}`}>
                {punya ? (
                  <span className="mb-ending-ikon" aria-hidden="true">{i + 1}</span>
                ) : (
                  <span className="mb-siluet-ikon" aria-hidden="true">?</span>
                )}
                <h3>{punya ? ending.judul : 'Ending belum didapat'}</h3>
                <p>{punya ? ending.teks : ending.petunjuk}</p>
                {terakhir && <p><b>Ending terakhirmu</b></p>}
                {punya && (
                  <button
                    type="button"
                    className="mb-token"
                    aria-pressed={endingBagikan === ending.id}
                    onClick={() => { klik(); setEndingBagikan(ending.id); setTersalin(false) }}
                  >
                    {endingBagikan === ending.id ? 'Dipilih untuk dibagikan' : 'Bagikan ending ini'}
                  </button>
                )}
              </div>
            )
          })}
        </div>

        {infoBagikan && (
          <>
            <h2 className="mb-main-judul">Kartu bagikan</h2>
            <p className="mb-main-petunjuk">
              Tanpa nama dan kelas, kecuali kamu memilih menyertakannya.
            </p>
            <label className="mb-centang-baris">
              <input
                type="checkbox"
                checked={sertakanNama}
                onChange={(e) => { setSertakanNama(e.target.checked); setTersalin(false) }}
              />
              Sertakan namaku{nama ? ` (${nama})` : ''}
            </label>
            <label className="mb-centang-baris">
              <input
                type="checkbox"
                checked={sertakanKelas}
                disabled={!sertakanNama}
                onChange={(e) => { setSertakanKelas(e.target.checked); setTersalin(false) }}
              />
              Sertakan kelasku
            </label>
            {sertakanNama && sertakanKelas && (
              <input
                type="text"
                value={kelas}
                maxLength={20}
                placeholder="Kelas, mis. XII-E"
                aria-label="Kelas untuk kartu bagikan"
                className="mb-bagikan-teks"
                style={{ minHeight: 52 }}
                onChange={(e) => { setKelas(e.target.value); setTersalin(false) }}
              />
            )}
            <textarea
              ref={teksRef}
              className="mb-bagikan-teks"
              value={teksBagikan}
              readOnly
              aria-label="Teks kartu bagikan"
            />
            <div className="mb-aksi-baris">
              <button type="button" className="mb-btn-utama" onClick={salin}>
                {tersalin ? 'Tersalin' : 'Salin teks'}
              </button>
            </div>
          </>
        )}

        <h2 className="mb-main-judul">Ulang dari Bab</h2>
        <p className="mb-main-petunjuk">
          Mengulang memakai cuplikan keadaan cerita di awal bab itu. Progres bab
          sesudahnya ikut mundur dan harus dimainkan lagi. Koin, item, lencana, dan
          galeri endingmu tetap, dan hadiah bab tidak diberikan dua kali.
        </p>
        <div className="mb-token-baris" role="group" aria-label="Ulang dari bab">
          {[1, 2, 3, 4, 5, 6].map((bab) => {
            const ada = cerita.cuplikanBab.includes(bab)
            return (
              <button
                key={bab}
                type="button"
                className="mb-token"
                disabled={!ada}
                onClick={() => { klik(); setBabKonfirmasi(bab) }}
                aria-label={ada ? `Ulang dari Bab ${bab}` : `Bab ${bab} belum punya cuplikan`}
              >
                Bab {bab}{ada ? '' : ' (belum ada)'}
              </button>
            )
          })}
        </div>
      </div>
      {babKonfirmasi !== null && (
        <div className="mb-overlay" role="dialog" aria-modal="true" aria-label="Konfirmasi ulang dari bab">
          <div className="mb-overlay-kartu">
            <h2>Ulang dari Bab {babKonfirmasi}?</h2>
            <p>
              Cerita kembali ke awal Bab {babKonfirmasi}.
              {babKonfirmasi < 6
                ? ` Bab ${babKonfirmasi + 1} sampai 6 dan Hari Penilaian sesudahnya ikut mundur dan harus dimainkan lagi.`
                : ' Hari Penilaian sesudahnya ikut mundur dan harus dimainkan lagi.'}{' '}
              Koin, item, lencana, dan galeri endingmu tetap tersimpan. Hadiah bab
              yang sudah pernah diterima tidak diberikan lagi.
            </p>
            <div className="mb-overlay-aksi">
              <button
                type="button"
                className="mb-btn-utama"
                onClick={() => { klik(); const bab = babKonfirmasi; setBabKonfirmasi(null); onUlangDariBab(bab) }}
              >
                Ya, ulang dari Bab {babKonfirmasi}
              </button>
              <button type="button" className="mb-btn-biru" onClick={() => { klik(); setBabKonfirmasi(null) }}>
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
