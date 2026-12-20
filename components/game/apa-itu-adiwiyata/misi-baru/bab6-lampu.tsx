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

const BINTANG = [
  { left: '6%', top: 14 }, { left: '18%', top: 38 }, { left: '34%', top: 10 },
  { left: '52%', top: 30 }, { left: '66%', top: 12 }, { left: '82%', top: 44 },
  { left: '12%', top: 66 }, { left: '90%', top: 70 },
]


/** Ikon lampu ruang: menyala kuning berpendar, mati abu. */
function LampuRuangSvg({ nyala }: { nyala: boolean }) {
  return (
    <svg className="mb6-ruang-ikon" viewBox="0 0 60 60" aria-hidden="true">
      {nyala && <circle cx="30" cy="26" r="20" fill="rgba(255,215,94,0.45)" />}
      <circle cx="30" cy="26" r="13" fill={nyala ? '#ffd75e' : '#93a9b5'} stroke={nyala ? '#b98a00' : '#5a7186'} strokeWidth="3" />
      <path d="M25 26 q5 -7 10 0 M25 32 q5 5 10 0" stroke={nyala ? '#8a5a00' : '#5a7186'} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <rect x="24" y="40" width="12" height="9" rx="3" fill="#5a7186" />
      {nyala && <path d="M30 2 v6 M8 12 l5 5 M52 12 l-5 5" stroke="#f2b705" strokeWidth="4" strokeLinecap="round" />}
    </svg>
  )
}

/** Ikon perangkat patroli per jenisnya. */
function PerangkatSvg({ id, mati }: { id: PerangkatId; mati: boolean }) {
  const utama = mati ? '#7d97ab' : '#f2b705'
  return (
    <svg className="mb6-perangkat-ikon" viewBox="0 0 60 60" aria-hidden="true">
      {id === 'lampu' && (
        <g>
          {!mati && <circle cx="30" cy="26" r="20" fill="rgba(255,215,94,0.4)" />}
          <circle cx="30" cy="26" r="13" fill={mati ? '#c3d2da' : '#ffd75e'} stroke="#8a5a00" strokeWidth="3" />
          <rect x="24" y="40" width="12" height="9" rx="3" fill="#5a7186" />
        </g>
      )}
      {id === 'ac' && (
        <g>
          <rect x="6" y="12" width="48" height="20" rx="7" fill="#eaf4fb" stroke="#2e7fa8" strokeWidth="3" />
          <path d="M12 26 h36" stroke="#2e7fa8" strokeWidth="3" strokeLinecap="round" />
          <circle cx="47" cy="19" r="3" fill={utama} />
          {!mati && <path d="M18 38 q-4 6 0 12 M30 38 q-4 6 0 12 M42 38 q-4 6 0 12" stroke="#57c4e8" strokeWidth="3.5" fill="none" strokeLinecap="round" />}
        </g>
      )}
      {id === 'proyektor' && (
        <g>
          <rect x="10" y="20" width="34" height="22" rx="7" fill="#33506e" stroke="#16324f" strokeWidth="3" />
          <circle cx="38" cy="31" r="8" fill={mati ? '#7d97ab' : '#ffe89a'} stroke="#16324f" strokeWidth="3" />
          {!mati && <path d="M46 25 L58 16 L58 46 L46 37 Z" fill="rgba(255,232,154,0.55)" />}
          <path d="M20 42 v8 M34 42 v8" stroke="#33506e" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {id === 'charger' && (
        <g>
          <rect x="22" y="22" width="18" height="24" rx="5" fill="#fdf6e3" stroke="#5a7186" strokeWidth="3" />
          <path d="M27 22 v-9 M35 22 v-9" stroke="#5a7186" strokeWidth="4" strokeLinecap="round" />
          <path d="M40 38 q12 2 10 12" stroke="#33506e" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M32 27 l-5 9 h6 l-4 8 l10 -11 h-6 Z" fill={utama} stroke="#8a5a00" strokeWidth="1.5" />
        </g>
      )}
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

export function Bab6Lampu({ onExit, onSelesai }: { onExit: () => void; onSelesai: (hasil: 'selesai' | 'ditolak') => void }) {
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
  // S7: pilihan kurangi animasi ikut akun, sama di semua bab.
  const kurangiAnimasi = kurangiAnimasiEfektif(save)
  const setKurangiAnimasi = (ubah: (v: boolean) => boolean) =>
    dispatch({ type: 'SET_KURANGI_ANIMASI', value: ubah(kurangiAnimasi) })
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
    () => svgAvatar(normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin), save.jenisKelamin),
    [save.penampilan, save.kostumDipakai, save.jenisKelamin],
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
    naskah && idx + 1 < naskah.length
      ? { idNpc: naskah[idx + 1].siapa, teks: naskah[idx + 1].teks }
      : null,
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
    const pilihan = { ajak, keputusan, plastik, skorMini: skorTerbaik }
    // S1: periksa penerimaan logika inti dulu; yang ditolak tidak
    // diumumkan selesai.
    const diterima = save.ceritaBaru
      ? terapkanBabUmum(save.ceritaBaru, 6, pilihan).diterima
      : false
    if (diterima) dispatch({ type: 'SELESAI_BAB_BARU', bab: 6, pilihan })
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
        return [npcAdegan('Kak Naya')]
      case 'keputusanAwal':
      case 'pilihKeputusan':
      case 'reaksiKeputusan':
        return ajak === 'sekutu' ? [npcAdegan('Kak Naya')] : []
      case 'plastikAwal':
      case 'pilihPlastik':
      case 'reaksiPlastik':
        return [npcAdegan('Pak Plastik')]
      case 'penutup':
      case 'hasil':
        return ajak === 'sekutu' ? [npcAdegan('Kak Naya')] : []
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
        <PixelAvatar nama={namaSpritePemain(save.jenisKelamin, normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin).hijab)} tinggi={160} jalan lapisan={normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin)} ekspresi={fase === 'hasil' ? 'berhasil' : 'semangat'} />
        {pinTampil && <span className="mb-pin-tas" aria-label="Pin kenangan">{pratinjau.pinAkhir}</span>}
      </div>
      <span className="mb-tokoh-nama" style={{ color: '#fdf6e3' }}>{nama === 'Kamu' ? 'Kamu' : `Kamu • ${nama}`}</span>
      <DeretPin jumlah={pinTampil ? pratinjau.pinAkhir : (ceritaAwalBab?.pin.length ?? 0)} />
    </div>
  )

  const panggung = (
    <div className={`mb-panggung mb-malam mb6-panggung${fase === 'sampul' ? ' mb6-fase-sampul' : ''}${fase === 'hasil' ? ' mb6-fase-hasil' : ''}${naskah && barisKini && !jeda ? ' mb-panggung-zona-dialog' : ''}${fase.startsWith('pilih') ? ' mb-dekor-berhenti' : ''}`} onPointerDown={ketukPanggungDialog}>
      <div className="mb-bulan" aria-hidden="true" />
      {BINTANG.map((b, i) => (
        <span key={i} className="mb-bintang" style={{ left: b.left, top: b.top }} aria-hidden="true" />
      ))}
      <div className="mb-senter" aria-hidden="true" />
      {fase !== 'sampul' && fase !== 'hasil' && (
        <div className="mb6-gedung" aria-hidden="true">
          <div className="mb-lampu-jendela">
            {jendelaNyala.map((nyala, i) => (
              <span key={i} className={`mb-jendela${nyala ? ' mb-nyala' : ''}`} />
            ))}
          </div>
          <div className="mb6-gedung-pintu" />
        </div>
      )}
      <div className="mb-tanah" aria-hidden="true" />
      {fase === 'sampul' ? (
        <div className="mb-sampul">
          <LatarSampul jenis="lampu" />
          <span className="mb-sampul-bab">Bab 6</span>
          <h1 className="mb-sampul-judul">Patroli Lampu</h1>
          <p className="mb-sampul-tugas">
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
        <div className="mb-panel mb6-panel-hasil" role="status">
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
                <NpcSvg {...npc} suasana={npc.nama === 'Pak Plastik' ? (plastik === 'dengar' ? 'senang' : 'sedih') : barisKini?.siapa === npc.nama ? 'senang' : 'biasa'} />
              </div>
              <span className="mb-tokoh-nama" style={{ color: '#fdf6e3' }}>{npc.nama}</span>
            </div>
          ))}
          {avatarPemain()}
          <div className={kelasTokohBicara('Magi', barisKini?.siapa, pembicaraDiPanggung)}>
            <div className="mb-npc-wadah mb-sampul-magi">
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
    <div className="mb-main mb6-mini">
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
                <LampuRuangSvg nyala={!lampuMati} />
                <span className="mb6-ruang-nama">{ruang.nama}</span>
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
          <div className="mb-aksi-baris mb6-aksi-rute">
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
                  <PerangkatSvg id={perangkat} mati={sudahMati} />
                  <span className="mb6-perangkat-teks">{NAMA_PERANGKAT[perangkat]}
                  <small>
                    {sudahMati ? 'Mati. Ketuk untuk menyalakan lagi.' : 'Menyala. Ketuk untuk mematikan.'}
                    {dipakai && ajak === 'sekutu' ? ' Masih dipakai, biarkan.' : ''}
                  </small></span>
                </button>
              )
            })}
          </div>
          <div className="mb-aksi-baris mb6-aksi-sticky">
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
