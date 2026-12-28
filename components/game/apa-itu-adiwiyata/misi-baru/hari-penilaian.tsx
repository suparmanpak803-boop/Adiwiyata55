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
import { kurangiAnimasiEfektif, useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { svgAvatar } from '@/lib/apa-itu-adiwiyata/avatar-svg'
import { normalisasiPenampilan } from '@/lib/apa-itu-adiwiyata/content/penampilan'
import { LatarSampul } from './sampul-bersama'
import { ENDING_BARU, HADIAH_KOIN_ENDING_BARU } from '@/lib/apa-itu-adiwiyata/misi-baru/cerita-baru'
import { kondisiAspek, namaSekutuTampil } from '@/lib/apa-itu-adiwiyata/misi-baru/titik-baru'
import { klik, plop, benar, koin, lencana, naikLevel } from '../suara'
import { useSuaraDialog } from '../suara-dialog'
import { MagiBerubahSvg, NpcSvg, npcAdegan, type NpcAdegan } from './tokoh-bersama'
import { PixelAvatar, namaSpritePemain } from '../pixel-avatar'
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
      className="mb-deret-pin"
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



/** Dekor latar keliling penilaian: gedung sekolah + bendera tinggi +
 *  bak pilah di sisi tanah, di belakang tokoh (bukan menimpa wajah). */
function DekorPenilaianSvg() {
  return (
    <svg className="mb-penilaian-dekor" viewBox="0 0 400 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d="M20 26 Q200 66 380 26" stroke="#16324f" strokeWidth="3.5" fill="none" />
      {['#4d8a4f', '#f2b705', '#e76f51', '#2e7fa8', '#a13b3b', '#839958'].map((w, i) => (
        <path key={w} d={`M${48 + i * 54} ${34 + Math.sin(i) * 6} L${72 + i * 54} ${38 + Math.sin(i + 1) * 6} L${60 + i * 54} ${66 + Math.sin(i) * 6} Z`} fill={w} stroke="rgba(62,45,28,0.35)" />
      ))}
      <g opacity="0.92">
        <rect x="92" y="108" width="216" height="118" rx="9" fill="#fdf3d8" stroke="rgba(62,45,28,0.35)" strokeWidth="2.5" />
        <path d="M80 108 L200 62 L320 108 Z" fill="#a13b3b" stroke="rgba(62,45,28,0.35)" strokeWidth="2.5" />
        <rect x="140" y="78" width="120" height="20" rx="6" fill="#16324f" />
        <text x="200" y="93" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fdf6e3" fontFamily="inherit">SEKOLAH HIJAU</text>
        {[116, 150, 226, 260].map((x) => [128, 164].map((y) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="24" height="26" rx="4" fill="#bfe3f2" stroke="rgba(62,45,28,0.35)" strokeWidth="2" />
        )))}
        <rect x="182" y="168" width="36" height="58" rx="6" fill="#2e7fa8" stroke="rgba(62,45,28,0.35)" strokeWidth="2.5" />
      </g>
      <circle cx="46" cy="128" r="34" fill="#4d8a4f" opacity="0.9" />
      <circle cx="356" cy="128" r="34" fill="#4d8a4f" opacity="0.9" />
      <path d="M42 226 L50 156 M350 226 L358 156" stroke="#7a5636" strokeWidth="9" strokeLinecap="round" />
      {['#4d8a4f', '#3b7ea1', '#c98a2e', '#7a7a7a', '#a13b3b'].map((w, i) => (
        <g key={w} transform={`translate(${118 + i * 42} 252) scale(0.72)`}>
          <path d="M-15 -34 L15 -34 L12 0 L-12 0 Z" fill={w} stroke="rgba(62,45,28,0.35)" strokeWidth="2" />
          <rect x="-17" y="-41" width="34" height="9" rx="4" fill={w} stroke="rgba(62,45,28,0.35)" strokeWidth="2" />
        </g>
      ))}
    </svg>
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

export function HariPenilaian({ onExit, onSelesai }: { onExit: () => void; onSelesai: (hasil: 'selesai' | 'ditolak') => void }) {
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
  const kurangiAnimasi = kurangiAnimasiEfektif(save)
  const { ledakan, rayakan, ketukAksi } = useUmpanBalik(kurangiAnimasi)
  const [lihatDekat, setLihatDekat] = useState<Set<string>>(new Set())
  const [momenDiabadikan, setMomenDiabadikan] = useState(false)
  const pernahPenilaian = cerita.endingDidapat.length > 0

  const avatarHtml = useMemo(
    () => svgAvatar(normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin), save.jenisKelamin),
    [save.penampilan, save.kostumDipakai, save.jenisKelamin],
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
    naskah && idx + 1 < naskah.length
      ? { idNpc: naskah[idx + 1].siapa, teks: naskah[idx + 1].teks }
      : null,
  )

  // Ending tampilan dihitung dari keadaan kini, bukan endingTerakhir:
  // pada penilaian ulang sesudah ulang dari bab, ending lama tidak
  // boleh tampil sesaat sebelum dispatch menulis yang baru.
  const endingId = hitungEndingTampilan(cerita)
  // Registri hadiah ending dibekukan saat masuk layar, sebelum
  // dispatch hasil mencatatnya, supaya teks hadiah jujur.
  const [hadiahEndingAwal] = useState<string[]>(() => bacaCerita(save).hadiahEnding)
  const hadiahEndingBaru = !hadiahEndingAwal.includes(endingId)
  // S1: Hari Penilaian hanya diterima logika inti sesudah Bab 6
  // tercatat selesai. Dibekukan saat masuk layar; bila belum, layar
  // hasil tidak menampilkan ending/hadiah seolah sudah tercatat.
  const [penilaianDiterima] = useState(
    () => (save.ceritaBaru?.babSelesai ?? []).includes(6),
  )
  const ending = ENDING.find((e) => e.id === endingId) ?? ENDING[ENDING.length - 1]

  // Dispatch tepat sekali saat layar hasil ending ditampilkan.
  useEffect(() => {
    if (fase !== 'hasil' || terkirim.current || !penilaianDiterima) return
    terkirim.current = true
    dispatch({ type: 'SELESAI_PENILAIAN_BARU' })
    plop()
    lencana()
    naikLevel()
    getarAman([35, 50, 35, 80])
    rayakan('#ffd75e', 'Ending ceritamu', 50, 30)
    window.setTimeout(() => rayakan('#7fb069', undefined, 28, 42), 350)
    window.setTimeout(() => rayakan('#7ec8e8', undefined, 72, 42), 650)
  }, [fase, dispatch, rayakan, penilaianDiterima])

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
        <PixelAvatar nama={namaSpritePemain(save.jenisKelamin, normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin).hijab)} tinggi={160} jalan lapisan={normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin)} ekspresi={fase === 'hasil' ? 'berhasil' : 'semangat'} />
        {cerita.pin.length > 0 && (
          <span className="mb-pin-tas" aria-label={`${cerita.pin.length} pin kenangan`}>{cerita.pin.length}</span>
        )}
      </div>
      <span className="mb-tokoh-nama">{nama === 'Kamu' ? 'Kamu' : `Kamu • ${nama}`}</span>
      <DeretPin jumlah={cerita.pin.length} />
    </div>
  )

  const sekutuLokasi: Record<string, NpcAdegan> = {
    gerbang: npcAdegan('Dimas'),
    kantin: npcAdegan('Kang Kantin', { celemek: true }),
    maggot: npcAdegan('Mbak Rani', { hijab: true }),
    kebun: npcAdegan('Pak Kebun'),
    air: npcAdegan('Sinta', { hijab: true }),
    energi: npcAdegan('Kak Naya'),
  }
  const tokohBaris = (tampilPlastik: boolean) => {
    const sekutu = fase === 'keliling' && lokasi ? sekutuLokasi[lokasi.id] : undefined
    const sekutuTampil = sekutu && cerita.sekutu.includes(sekutu.nama) ? sekutu : undefined
    const jumlahTokoh = 3 + (sekutuTampil || (tampilPlastik && cerita.hatiPlastik >= 4) ? 1 : 0)
    return (
    <div className={`mb-tokoh-baris mb-penilaian-tokoh${jumlahTokoh >= 4 ? ' mb-tokoh-4' : ' mb-tokoh-3'}`}>
      <div className={kelasTokohBicara('Penilai', barisKini?.siapa, pembicaraDiPanggung)}>
        <div className="mb-npc-wadah">
          <NpcSvg {...npcAdegan('Penilai')} suasana={barisKini?.siapa === 'Penilai' ? 'senang' : 'biasa'} />
        </div>
        <span className="mb-tokoh-nama">Penilai</span>
      </div>
      {sekutuTampil && (
        <div className={kelasTokohBicara(sekutuTampil.nama, barisKini?.siapa, pembicaraDiPanggung)}>
          <div className="mb-npc-wadah">
            <NpcSvg
              {...sekutuTampil}
              suasana={barisKini?.siapa === sekutuTampil.nama ? 'senang' : 'biasa'}
            />
          </div>
          <span className="mb-tokoh-nama">{sekutuTampil.nama}</span>
        </div>
      )}
      {tampilPlastik && cerita.hatiPlastik >= 4 && (
        <div className={kelasTokohBicara('Pak Plastik', barisKini?.siapa, pembicaraDiPanggung)}>
          <div className="mb-npc-wadah">
            <NpcSvg {...npcAdegan('Pak Plastik')} suasana="senang" />
          </div>
          <span className="mb-tokoh-nama">Pak Plastik</span>
        </div>
      )}
      {avatarPemain()}
      <div className={kelasTokohBicara('Magi', barisKini?.siapa, pembicaraDiPanggung)}>
        <div className="mb-npc-wadah mb-sampul-magi">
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
          {fase === 'hasil' ? (
            <span aria-hidden="true" style={{ width: 44, flex: 'none' }} />
          ) : (
            <button type="button" className="mb-btn-kecil" onClick={() => { klik(); setJeda(true) }}>
              Jeda
            </button>
          )}
          <span className="mb-topbar-judul">Hari Penilaian</span>
          <button type="button" className="mb-btn-kecil" onClick={keluar}>
            Keluar
          </button>
        </div>
      )}

      {fase === 'sampul' && (
        <div className={`mb-panggung mb-cerah mb-penilaian-panggung mb-penilaian-sampul${naskah && barisKini && !jeda ? ' mb-panggung-zona-dialog' : ''}`} onPointerDown={ketukPanggungDialog}>
          <div className="mb-langit-dekor" aria-hidden="true">
            <div className="mb-matahari" />
            <div className="mb-awan" style={{ top: 18, left: '6%' }} />
            <div className="mb-awan" style={{ top: 52, right: '4%', width: 92 }} />
          </div>
          <div className="mb-tanah" aria-hidden="true" />
          <div className="mb-sampul">
            <LatarSampul jenis="penilaian" />
            <span className="mb-sampul-bab">Penutup cerita</span>
            <h1 className="mb-sampul-judul">Hari Penilaian</h1>
            <p className="mb-sampul-tugas">
              Penilai berkeliling. Tiap lokasi memperlihatkan akibat pilihanmu.
            </p>
            <div className="mb-tokoh-baris mb-penilaian-sampul-tokoh" style={{ padding: 0 }}>
              {avatarPemain(true)}
              <div className="mb-tokoh">
                <div className="mb-npc-wadah mb-sampul-magi">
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
          <div className={`mb-panggung mb-cerah mb-penilaian-panggung${naskah && barisKini && !jeda ? ' mb-panggung-zona-dialog' : ''}`} onPointerDown={ketukPanggungDialog}>
            <div className="mb-langit-dekor" aria-hidden="true">
              <div className="mb-matahari" />
              <div className="mb-awan" style={{ top: 18, left: '6%' }} />
            </div>
            <DekorPenilaianSvg />
            <div className="mb-tanah" aria-hidden="true" />
            <div className="mb-lokasi-baris" aria-hidden="true" style={{ position: 'relative', zIndex: 5, paddingTop: 12 }}>
              {LOKASI.map((l, i) => (
                <span
                  key={l.id}
                  className={`mb-lokasi-titik${fase === 'epilog' || i < lokasiIdx ? ' mb-lewat' : i === lokasiIdx ? ' mb-kini' : ''}`}
                />
              ))}
            </div>
            <p className="mb-main-petunjuk" style={{ position: 'relative', zIndex: 5, color: '#16324f' }}>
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
                    className="mb-btn-kecil mb-lihat-dekat"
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

      {fase === 'hasil' && !penilaianDiterima && (
        <div className="mb-main">
          <div className="mb-panel" role="status" style={{ margin: 0 }}>
            <h2>Penilaian belum bisa dicatat</h2>
            <p>
              Bab 6 belum tercatat selesai di simpananmu, jadi ending dan hadiah
              Hari Penilaian tidak dicatat kali ini. Selesaikan Bab 6 dulu dari
              titiknya di peta, lalu kembali ke Hari Penilaian.
            </p>
            <div className="mb-panel-aksi">
              <button
                type="button"
                className="mb-btn-utama"
                onClick={() => { klik(); onSelesai('ditolak') }}
              >
                Kembali ke peta
              </button>
            </div>
          </div>
        </div>
      )}

      {fase === 'hasil' && penilaianDiterima && (
        <div className="mb-main mb-penilaian-hasil">
          <div className="mb-ending-besar" role="status">
            <span className="mb-sampul-bab">Ending ceritamu</span>
            <h2 className="mb-ending-judul">{ending.judul}</h2>
            <p className="mb-ending-teks">{ending.teks}</p>
          </div>
          <div className="mb-tokoh-baris mb-ending-tokoh" style={{ padding: 0 }}>
            {avatarPemain()}
            <div className="mb-tokoh">
              <div className="mb-npc-wadah mb-sampul-magi">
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
                onClick={() => { klik(); onSelesai('selesai') }}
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
        `Ending ceritaku di Adiwiyata Simulator: ${infoBagikan.judul}.`,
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
        <span className="mb-topbar-judul" style={{ fontSize: 22, fontWeight: 800 }}>Galeri Ending</span>
        <button type="button" className="mb-btn-kecil" onClick={() => { klik(); onExit() }}>
          Keluar
        </button>
      </div>
      <div className="mb-main mb-galeri-main">
        <p className="mb-main-petunjuk">
          {didapat.size} dari {ENDING.length} ending sudah kamu dapat. Yang belum, tampil
          sebagai siluet dengan petunjuk.
        </p>
        <div className="mb-galeri-grid">
          {[...ENDING].sort((a, b) => Number(didapat.has(b.id)) - Number(didapat.has(a.id))).map((ending) => { const i = ENDING.indexOf(ending)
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
                    className="mb-token mb-galeri-bagikan"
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
              rows={Math.min(14, Math.max(7, Math.ceil(teksBagikan.length / 38) + 2))}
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
