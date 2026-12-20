'use client'

// Delapan misi tambahan cerita baru (Fase 3, Bagian D). Masing-masing
// mekanik berbeda, ringkas 3-5 menit, dengan sampul, satu baris tugas,
// tombol Jeda dan Keluar. Penyelesaian dikirim sekali lewat dispatch
// kontrak pekerja inti SELESAI_MISI_TAMBAHAN_BARU {misi:id} saat tombol
// Selesai ditekan, pola Bab 1. Id persis: pensi, bank-sampah, gang,
// warung, dapur, hoaks, barang-berbahaya, perjalanan-botol.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { kurangiAnimasiEfektif, useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { svgAvatar } from '@/lib/apa-itu-adiwiyata/avatar-svg'
import { normalisasiPenampilan } from '@/lib/apa-itu-adiwiyata/content/penampilan'
import { LatarSampul } from './sampul-bersama'
import { GambarSampah } from './gambar-sampah'
import {
  HADIAH_KOIN_MISI_TAMBAHAN_BARU,
  freshCeritaBaru,
  terapkanMisiTambahan,
} from '@/lib/apa-itu-adiwiyata/misi-baru/cerita-baru'
import { klik, plop, benar as bunyiBenar, salah as bunyiSalah, koin, lencana } from '../suara'
import { useSuaraDialog } from '../suara-dialog'
import { MagiSvg, NpcSvg, npcAdegan } from './tokoh-bersama'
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


export type MisiTambahanId =
  | 'pensi'
  | 'bank-sampah'
  | 'gang'
  | 'warung'
  | 'dapur'
  | 'hoaks'
  | 'barang-berbahaya'
  | 'perjalanan-botol'

interface Baris {
  siapa: string
  teks: string
}

type TingkatHasil = 'baik' | 'sedang' | 'buruk'

interface InfoMisi {
  judul: string
  tugas: string
  efek: string
  penutup: (nama: string, tingkat: TingkatHasil) => Baris[]
}

const INFO: Record<MisiTambahanId, InfoMisi> = {
  pensi: {
    judul: 'Pensi Tanpa Gunung Sampah',
    tugas: 'Tata bak, titik isi ulang, dan relawan sebelum pensi mulai.',
    efek: 'Inovasi sekolah naik. Pensi ramai, lapangan tetap bersih.',
    penutup: (nama, tingkat) =>
      tingkat === 'baik'
        ? [
            { siapa: 'Magi', teks: 'Musiknya selesai, lapangannya tidak jadi gunung sampah.' },
            { siapa: nama, teks: 'Ternyata yang perlu cuma tempat yang tepat dan orang yang jaga.' },
          ]
        : tingkat === 'sedang'
          ? [
              { siapa: 'Magi', teks: 'Musiknya selesai. Sebagian sampah tertahan, sebagian masih berserakan.' },
              { siapa: nama, teks: 'Penataannya belum pas. Lain kali titik rawannya dijaga lebih rata.' },
            ]
          : [
              { siapa: 'Magi', teks: 'Musiknya selesai, tapi lapangannya masih penuh sampah berserakan.' },
              { siapa: nama, teks: 'Bekalnya salah tempat. Ini belum berhasil, kita belajar dari sini.' },
            ],
  },
  'bank-sampah': {
    judul: 'Bank Sampah Buka',
    tugas: 'Jaga loket: cek bersih dan kering, timbang, tolak yang kotor.',
    efek: 'Pengelolaan sampah naik. Yang bersih dan kering bernilai.',
    penutup: (nama, tingkat) =>
      tingkat === 'baik'
        ? [
            { siapa: 'Magi', teks: 'Loket tutup. Tabungan sampah kelas naik lagi.' },
            { siapa: nama, teks: 'Yang kotor ditolak bukan karena jahat, tapi karena tidak laku.' },
          ]
        : tingkat === 'sedang'
          ? [
              { siapa: 'Magi', teks: 'Loket tutup. Sebagian keputusanmu tepat, sebagian lagi meleset.' },
              { siapa: nama, teks: 'Yang bersih dan kering diterima, yang kotor ditolak. Aku masih belajar membedakannya.' },
            ]
          : [
              { siapa: 'Magi', teks: 'Loket tutup, tapi banyak keputusan yang keliru hari ini.' },
              { siapa: nama, teks: 'Tabungannya tidak naik seperti harapan. Periksa dulu sebelum menerima atau menolak.' },
            ],
  },
  gang: {
    judul: 'Gang Sebelah',
    tugas: 'Ajak warga gang memilah. Cocokkan alasan dengan keluhan mereka.',
    efek: 'Kebersihan naik dan satu aksi warga tercatat.',
    penutup: (nama) => [
      { siapa: 'Magi', teks: 'Gang sebelah mulai memilah. Baunya berkurang duluan.' },
      { siapa: nama, teks: 'Orang berubah kalau alasannya nyambung dengan hidupnya.' },
    ],
  },
  warung: {
    judul: 'Warung Bu Sari',
    tugas: 'Kurangi kemasan sekali pakai tanpa membuat warung rugi.',
    efek: 'Pengelolaan sampah naik dan satu aksi warga tercatat.',
    penutup: (nama) => [
      { siapa: 'Bu Sari', teks: 'Kemasan berkurang, untung tetap. Kamu pintar hitung.' },
      { siapa: nama, teks: 'Peduli yang bikin rugi tidak akan bertahan lama, Bu.' },
    ],
  },
  dapur: {
    judul: 'Dapur Ibu',
    tugas: 'Pilah sampah rumah dan cari sumber boros air di dapur.',
    efek: 'Konservasi air naik dan satu aksi warga tercatat.',
    penutup: () => [
      { siapa: 'Ibu', teks: 'Dapur rapi, air tidak terbuang. Terima kasih ya.' },
      { siapa: 'Ibu', teks: 'Ingat, bumi ini kita pinjam dari generasi mendatang.' },
    ],
  },
  hoaks: {
    judul: 'Hoaks di Grup Kelas',
    tugas: 'Cek fakta pesan berantai, lalu jawab dengan jujur.',
    efek: 'Inovasi naik. Grup kelas belajar mengecek sebelum menyebar.',
    penutup: (nama) => [
      { siapa: 'Magi', teks: 'Grupnya tenang lagi. Tidak ada yang dibodohi.' },
      { siapa: nama, teks: 'Jujur itu lebih kuat daripada pesan berantai.' },
    ],
  },
  'barang-berbahaya': {
    judul: 'Barang Berbahaya',
    tugas: 'Cari baterai, lampu bekas, obat kedaluwarsa, dan kaleng semprot.',
    efek: 'Kebersihan naik. Barang berbahaya masuk bak B3.',
    penutup: (nama) => [
      { siapa: 'Magi', teks: 'Empat barang berbahaya sudah aman di bak B3.' },
      { siapa: nama, teks: 'Kecil-kecil, tapi racunnya tidak main-main.' },
    ],
  },
  'perjalanan-botol': {
    judul: 'Perjalanan Botol',
    tugas: 'Ikuti satu botol sampai nasib akhirnya.',
    efek: 'Pengelolaan sampah naik. Kamu tahu beda residu dan daur ulang.',
    penutup: (nama) => [
      { siapa: 'Magi', teks: 'Botol yang sama, dua nasib yang jauh berbeda.' },
      { siapa: nama, teks: 'Yang menentukan cuma bak mana ia masuk pertama kali.' },
    ],
  },
}

// ------------------------------------------------------------ visual ----


/** Ikon gambar kecil misi tambahan (audit 18 Des sore): titik, bekal,
 * opsi, tempat, dan langkah tampil bergambar, bukan kotak teks.
 * Benda yang sudah ada gambarnya memakai GambarSampah. */
function IkonMb8({ jenis, kelas = '' }: { jenis: string; kelas?: string }) {
  const gambar: Record<string, string> = {
    bak: 'bak', tumbler: 'tumbler', daun: 'daun', sedotan: 'sedotan',
    sterofoam: 'styrofoam', kresek: 'kresek', 'botol-baru': 'botol',
  }
  if (gambar[jenis]) return <GambarSampah id={gambar[jenis]} kelas={`mb8-ikon ${kelas}`} />
  const garis = '#33506e'
  const isi: Record<string, React.ReactNode> = {
    panggung: (<><path d="M6 6h36v26H6z" fill="#16324f" /><path d="M6 6l8 26H6zM42 6l-8 26h8z" fill="#a13b3b" /><circle cx="24" cy="17" r="5" fill="#f2b705" /><rect x="4" y="34" width="40" height="5" rx="2" fill="#7a5636" /></>),
    stan: (<><path d="M8 18L14 7h20l6 11z" fill="#e76f51" /><path d="M18 18l3-11h6l3 11z" fill="#fdf6e3" /><rect x="11" y="20" width="26" height="18" rx="2" fill="#fdf3d8" stroke={garis} strokeWidth="2" /><rect x="8" y="34" width="32" height="5" rx="2" fill="#7a5636" /></>),
    tribun: (<><rect x="6" y="34" width="36" height="6" rx="2" fill="#3b7ea1" /><rect x="10" y="25" width="28" height="6" rx="2" fill="#57a8c9" /><rect x="14" y="16" width="20" height="6" rx="2" fill="#bfe3f2" /><circle cx="18" cy="11" r="4" fill="#f2c79b" /><circle cx="30" cy="11" r="4" fill="#c98a5e" /></>),
    isi: (<><rect x="15" y="10" width="18" height="30" rx="6" fill="#bfe3f2" stroke="#256b8f" strokeWidth="2.5" /><rect x="19" y="4" width="10" height="8" rx="2" fill="#256b8f" /><path d="M15 24h18v10a6 6 0 0 1-6 6h-6a6 6 0 0 1-6-6z" fill="#57a8c9" /><path d="M24 15c3 4 3 6 0 8-3-2-3-4 0-8z" fill="#fff" /></>),
    relawan: (<><circle cx="24" cy="13" r="7" fill="#f2c79b" /><path d="M17 11a7 7 0 0 1 14 0z" fill="#26301f" /><path d="M12 42c1-10 6-15 12-15s11 5 12 15z" fill="#4d8a4f" /><path d="M20 28h8l-1 10h-6z" fill="#f2b705" /></>),
    keran: (<><path d="M10 12h18a8 8 0 0 1 8 8v4" fill="none" stroke={garis} strokeWidth="6" strokeLinecap="round" /><rect x="30" y="22" width="12" height="6" rx="2" fill="#93a9b5" /><path d="M36 32c4 5 4 8 0 10-4-2-4-5 0-10z" fill="#57a8c9" /><rect x="6" y="6" width="9" height="14" rx="2" fill="#93a9b5" /></>),
    ember: (<><path d="M12 16h24l-3 24H15z" fill="#3b7ea1" /><path d="M12 16a12 6 0 0 1 24 0" fill="none" stroke={garis} strokeWidth="3" /><ellipse cx="24" cy="17" rx="11" ry="3.5" fill="#bfe3f2" /></>),
    selang: (<><path d="M8 38c10-16 24-4 32-20" fill="none" stroke="#4d8a4f" strokeWidth="7" strokeLinecap="round" /><rect x="34" y="8" width="8" height="12" rx="2" transform="rotate(35 38 14)" fill="#93a9b5" /><path d="M14 30c3 4 3 6 0 8-3-2-3-4 0-8z" fill="#57a8c9" /></>),
    tandon: (<><rect x="9" y="12" width="30" height="28" rx="7" fill="#57a8c9" stroke="#256b8f" strokeWidth="2.5" /><path d="M9 24h30v9a7 7 0 0 1-7 7H16a7 7 0 0 1-7-7z" fill="#256b8f" opacity="0.55" /><path d="M34 12c5 3 7 7 6 12" fill="none" stroke="#57a8c9" strokeWidth="4" strokeLinecap="round" /></>),
    lap: (<><path d="M10 10h28v24l-7 5-7-5-7 5-7-5z" fill="#fdf6e3" stroke={garis} strokeWidth="2.5" /><path d="M10 18h28M10 26h28" stroke="#bfe3f2" strokeWidth="4" /></>),
    laci: (<><rect x="7" y="10" width="34" height="28" rx="3" fill="#c9a877" stroke="#7a5636" strokeWidth="2.5" /><path d="M7 24h34" stroke="#7a5636" strokeWidth="2.5" /><rect x="18" y="15" width="12" height="4" rx="2" fill="#7a5636" /><rect x="18" y="29" width="12" height="4" rx="2" fill="#7a5636" /></>),
    rak: (<><rect x="8" y="6" width="32" height="36" rx="2" fill="#7a5636" /><rect x="12" y="10" width="6" height="14" fill="#a13b3b" /><rect x="19" y="10" width="6" height="14" fill="#3b7ea1" /><rect x="26" y="10" width="6" height="14" fill="#f2b705" /><rect x="12" y="27" width="6" height="12" fill="#4d8a4f" /><rect x="19" y="27" width="6" height="12" fill="#e76f51" /><rect x="26" y="27" width="6" height="12" fill="#7a4a6e" /></>),
    gudang: (<><path d="M8 42V20l16-11 16 11v22z" fill="#93a9b5" stroke={garis} strokeWidth="2.5" /><rect x="17" y="26" width="14" height="16" fill="#5a7186" /><path d="M17 34h14" stroke="#bfe3f2" strokeWidth="3" /></>),
    taman: (<><path d="M14 26h20l-3 16H17z" fill="#c46a4a" /><path d="M24 26c0-9-6-11-11-12 1 7 4 11 11 12zm0 0c0-10 6-13 12-13-1 8-5 12-12 13zm0 0V12" fill="#4d8a4f" stroke="#2f6b3a" strokeWidth="2" /></>),
    uks: (<><rect x="9" y="7" width="30" height="34" rx="3" fill="#fdf6e3" stroke={garis} strokeWidth="2.5" /><path d="M20 14h8v7h7v8h-7v7h-8v-7h-7v-8h7z" fill="#a13b3b" /></>),
    kantin: (<><path d="M8 18L14 7h20l6 11z" fill="#f2b705" /><rect x="11" y="20" width="26" height="18" rx="2" fill="#fdf3d8" stroke={garis} strokeWidth="2" /><circle cx="19" cy="29" r="4" fill="#e76f51" /><circle cx="29" cy="29" r="4" fill="#7fb069" /></>),
    kelas: (<><rect x="6" y="18" width="36" height="7" rx="2" fill="#c9a877" stroke="#7a5636" strokeWidth="2" /><path d="M11 25v15M37 25v15" stroke="#7a5636" strokeWidth="4" strokeLinecap="round" /><rect x="18" y="9" width="13" height="9" rx="1.5" fill="#3b7ea1" /></>),
    parkir: (<><rect x="10" y="6" width="28" height="36" rx="5" fill="#256b8f" /><path d="M14 34l3-9a4 4 0 0 1 4-3h6a4 4 0 0 1 4 3l3 9z" fill="#fff" /><circle cx="18" cy="36" r="3" fill="#16324f" /><circle cx="30" cy="36" r="3" fill="#16324f" /></>),
    timbang: (<><rect x="10" y="34" width="28" height="7" rx="2" fill="#93a9b5" stroke={garis} strokeWidth="2" /><path d="M24 34V16M12 16h24" stroke={garis} strokeWidth="4" strokeLinecap="round" /><circle cx="24" cy="11" r="6" fill="#f2b705" stroke="#a97b00" strokeWidth="2" /></>),
    cacah: (<><path d="M10 14l9 6-9 6zM26 10l10 8-11 5zM14 32l10-4 2 10zM30 28l9 3-6 8z" fill="#57a8c9" stroke="#256b8f" strokeWidth="2" strokeLinejoin="round" /></>),
    leleh: (<><circle cx="15" cy="16" r="6" fill="#3b7ea1" /><circle cx="30" cy="13" r="5" fill="#57a8c9" /><circle cx="24" cy="27" r="7" fill="#256b8f" /><circle cx="36" cy="29" r="5" fill="#3b7ea1" /><circle cx="12" cy="33" r="5" fill="#57a8c9" /></>),
    koin: (<><circle cx="24" cy="24" r="17" fill="#7fb069" stroke="#2f6b3a" strokeWidth="3" /><circle cx="24" cy="24" r="12.5" fill="none" stroke="#e7f6e9" strokeWidth="2" strokeDasharray="3 4" /><path d="M24 33c-6-2-8-8-6-14 6 0 10 3 11 8 1 4-2 6-5 6zm0 0c0-6 2-10 6-13" fill="#e7f6e9" /></>),
    pin: (<><circle cx="24" cy="22" r="14" fill="#f2b705" stroke="#a97b00" strokeWidth="3" /><path d="M24 31c-5-2-7-7-5-12 5 0 9 3 10 7 1 4-2 5-5 5z" fill="#fdf6e3" /><path d="M18 34l-3 9 9-4 9 4-3-9" fill="#a13b3b" /></>),
    centang: (<><circle cx="24" cy="24" r="17" fill="#4d8a4f" /><path d="M15 25l6 6 12-13" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></>),
  }
  return (
    <svg className={`mb8-ikon ${kelas}`} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      {isi[jenis] ?? isi.pin}
    </svg>
  )
}

/** Bak berwarna warna bak asli sekolah (5 bak SMAN 55). */
const WARNA_BAK: Record<string, string> = {
  Organik: '#4d8a4f', Anorganik: '#3b7ea1', Kertas: '#c98a2e', Residu: '#7a7a7a', B3: '#a13b3b',
}
function IkonBakWarna({ warna, kelas = '' }: { warna: string; kelas?: string }) {
  return (
    <svg className={`mb8-ikon ${kelas}`} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path d="M11 15h26l-3.5 26a4 4 0 0 1-4 3.5h-11a4 4 0 0 1-4-3.5z" fill={warna} stroke="rgba(22,50,79,0.45)" strokeWidth="2" />
      <rect x="8" y="9" width="32" height="7" rx="3" fill={warna} stroke="rgba(22,50,79,0.45)" strokeWidth="2" />
      <path d="M18 22v15M24 22v16M30 22v15" stroke="rgba(255,255,255,0.55)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

function Toast({ baris }: { baris: Baris }) {
  return (
    <div className="mb-toast-terang" role="status">
      <b>{baris.siapa}: </b>
      {baris.teks}
    </div>
  )
}

// ------------------------------------------------- 1. pensi (tower defense santai) ----
// Tata pertahanan sebelum gelombang penonton datang: 3 titik rawan,
// bekal terbatas (2 set bak pilah, 1 titik isi ulang, 2 relawan).
// Lalu tiga gelombang sampah berjalan; titik yang terjaga menahan sampah.

const TITIK_PENSI = [
  { id: 'panggung', nama: 'Depan panggung', rawan: 'Sampah makanan penonton' },
  { id: 'kantin', nama: 'Stan makanan', rawan: 'Kemasan dan gelas plastik' },
  { id: 'tribun', nama: 'Tribun penonton', rawan: 'Botol dan sachet tertinggal' },
] as const

type BekalPensi = 'bak' | 'isi' | 'relawan'
const BEKAL_PENSI: { id: BekalPensi; nama: string; jumlah: number; guna: string }[] = [
  { id: 'bak', nama: 'Set bak pilah', jumlah: 2, guna: 'Menampung sampah terpilah' },
  { id: 'isi', nama: 'Titik isi ulang', jumlah: 1, guna: 'Mengurangi gelas sekali pakai' },
  { id: 'relawan', nama: 'Relawan jaga', jumlah: 2, guna: 'Mengingatkan dan memungut' },
]
const GELOMBANG = [30, 45, 60]

function MainPensi({ onBeres, rayakan }: { onBeres: (hasil: string, tingkat?: TingkatHasil) => void; rayakan: (warna?: string, label?: string, x?: number, y?: number) => void }) {
  const [bekalDipilih, setBekalDipilih] = useState<BekalPensi>('bak')
  const [tata, setTata] = useState<Record<string, BekalPensi[]>>({})
  const [gelombang, setGelombang] = useState(0)
  const [tertahan, setTertahan] = useState(0)
  const [pindahSisa, setPindahSisa] = useState(0)
  const [comboGelombang, setComboGelombang] = useState(0)
  const [toast, setToast] = useState<Baris>({
    siapa: 'Magi',
    teks: 'Pilih bekal di bawah, lalu ketuk titik untuk menaruhnya.',
  })

  const sisaBekal = (id: BekalPensi) => {
    const total = BEKAL_PENSI.find((b) => b.id === id)?.jumlah ?? 0
    const terpakai = Object.values(tata).flat().filter((b) => b === id).length
    return total - terpakai
  }
  const semuaTertata = BEKAL_PENSI.every((b) => sisaBekal(b.id) === 0)

  const ketukTitik = (titikId: string) => {
    if (gelombang > 0 && pindahSisa <= 0) {
      setToast({ siapa: 'Magi', teks: 'Bekalnya sudah terkunci untuk gelombang ini. Bertahan dulu.' })
      return
    }
    klik()
    const isi = tata[titikId] ?? []
    if (isi.includes(bekalDipilih)) {
      if (gelombang > 0 && !semuaTertata) {
        setToast({ siapa: 'Magi', teks: 'Taruh dulu bekal yang kamu angkat, baru boleh mengambil yang lain.' })
        return
      }
      setTata({ ...tata, [titikId]: isi.filter((b) => b !== bekalDipilih) })
      return
    }
    if (sisaBekal(bekalDipilih) <= 0) {
      setToast({ siapa: 'Magi', teks: 'Bekal itu sudah habis. Ketuk titik yang sudah terisi untuk memindahkannya.' })
      return
    }
    setTata({ ...tata, [titikId]: [...isi, bekalDipilih] })
    if (gelombang > 0) setPindahSisa((n) => n - 1)
  }

  const jalanGelombang = () => {
    klik()
    const g = gelombang + 1
    // Tiap titik menahan sampah sesuai bekalnya; titik kosong bocor.
    let tahan = 0
    for (const titik of TITIK_PENSI) {
      const isi = tata[titik.id] ?? []
      let daya = 0
      if (isi.includes('bak')) daya += 0.55
      if (isi.includes('relawan')) daya += 0.35
      if (isi.includes('isi')) daya += titik.id === 'kantin' ? 0.45 : 0.15
      tahan += Math.min(1, daya) * (GELOMBANG[g - 1] / TITIK_PENSI.length)
    }
    const totalTahan = tertahan + Math.round(tahan)
    setTertahan(totalTahan)
    setGelombang(g)
    const persenGelombang = tahan / GELOMBANG[g - 1]
    if (persenGelombang >= 0.75) {
      const comboBaru = comboGelombang + 1
      setComboGelombang(comboBaru)
      bunyiBenar(comboBaru)
      rayakan('#ffd75e', comboBaru >= 2 ? `Combo gelombang ${comboBaru}!` : 'Gelombang tertahan rapi', 50, 45)
    } else {
      setComboGelombang(0)
      bunyiSalah()
      guncangAkar()
    }
    if (g < GELOMBANG.length) setPindahSisa(1)
    if (g >= GELOMBANG.length) {
      const total = GELOMBANG.reduce((a, b) => a + b, 0)
      const persen = Math.round((totalTahan / total) * 100)
      plop()
      const tingkat: TingkatHasil = persen >= 75 ? 'baik' : persen >= 55 ? 'sedang' : 'buruk'
      const penutupHasil =
        tingkat === 'baik'
          ? 'Lapangan tidak jadi gunung sampah.'
          : tingkat === 'sedang'
            ? 'Sebagian lapangan masih harus dibersihkan sesudah acara.'
            : 'Banyak sampah lolos ke lapangan dan harus dipungut sesudah acara.'
      onBeres(`Dari ${total} sampah pensi, ${totalTahan} tertahan dan terpilah (${persen}%). ${penutupHasil}`, tingkat)
    } else {
      setToast({
        siapa: 'Magi',
        teks:
          g === 1
            ? `Gelombang ${g} lewat, tertahan ${totalTahan}. Relawan mulai lelah: kamu boleh memindah satu bekal sebelum gelombang berikutnya.`
            : `Gelombang ${g} lewat. Tertahan sejauh ini ${totalTahan} sampah. Penonton berikutnya lebih ramai, satu bekal boleh dipindah.`,
      })
    }
  }

  return (
    <>
      <Toast baris={toast} />
      <div className="mb-grid-3" role="group" aria-label="Titik rawan pensi">
        {TITIK_PENSI.map((titik) => {
          const isi = tata[titik.id] ?? []
          return (
            <button
              key={titik.id}
              type="button"
              className={`mb-titik mb8-titik-pensi${isi.length > 0 ? ' mb-terisi' : ''}`}
              onClick={() => ketukTitik(titik.id)}
              aria-label={`${titik.nama}. ${isi.length ? `Terisi ${isi.map((b) => BEKAL_PENSI.find((x) => x.id === b)?.nama).join(', ')}` : 'Masih kosong'}`}
            >
              <IkonMb8 jenis={titik.id === 'panggung' ? 'panggung' : titik.id === 'kantin' ? 'stan' : 'tribun'} kelas="mb8-ikon-titik" />
              <span>{titik.nama}</span>
              <small>{titik.rawan}</small>
              {isi.length > 0 ? (
                <span className="mb8-bekal-terpasang" aria-hidden="true">
                  {isi.map((b) => (
                    <IkonMb8 key={b} jenis={b} kelas="mb8-ikon-kecil" />
                  ))}
                </span>
              ) : null}
              <small>
                {isi.length
                  ? isi.map((b) => BEKAL_PENSI.find((x) => x.id === b)?.nama).join(' + ')
                  : 'Belum dijaga'}
              </small>
            </button>
          )
        })}
      </div>
      {gelombang === 0 || pindahSisa > 0 ? (
        <>
          {gelombang > 0 && (
            <p className="mb-main-petunjuk">
              Kesempatan memindah satu bekal. Pilih bekal, ketuk titik asal untuk mengambilnya, lalu ketuk titik tujuan.
            </p>
          )}
          <div className="mb-token-baris" role="group" aria-label="Bekal pertahanan">
            {BEKAL_PENSI.map((bekal) => (
              <button
                key={bekal.id}
                type="button"
                className={`mb-token mb8-token-ikon${bekalDipilih === bekal.id ? ' mb-dipilih' : ''}`}
                aria-pressed={bekalDipilih === bekal.id}
                onClick={() => { klik(); setBekalDipilih(bekal.id) }}
              >
                <IkonMb8 jenis={bekal.id} kelas="mb8-ikon-kecil" />
                {bekal.nama} (sisa {sisaBekal(bekal.id)})
              </button>
            ))}
          </div>
          <p className="mb-main-petunjuk">
            {BEKAL_PENSI.find((b) => b.id === bekalDipilih)?.guna}. Titik isi ulang paling
            berguna di stan makanan. Relawan dan bak saling melengkapi.
          </p>
          <div className="mb-aksi-baris mb8-aksi-sticky">
            <button type="button" className="mb-btn-utama" disabled={!semuaTertata} onClick={jalanGelombang}>
              {gelombang === 0
                ? semuaTertata
                  ? 'Mulai pensi, gelombang 1'
                  : 'Tata semua bekal dulu'
                : semuaTertata
                  ? `Gelombang ${gelombang + 1} datang`
                  : 'Taruh bekal yang kamu angkat dulu'}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="mb-meter-wadah">
            <span>Sampah tertahan: {tertahan}</span>
            <div className="mb-meter" aria-hidden="true">
              <div
                className="mb-meter-isi mb-hijau"
                style={{ width: `${Math.min(100, (tertahan / GELOMBANG.reduce((a, b) => a + b, 0)) * 100)}%` }}
              />
            </div>
          </div>
          <div className="mb-aksi-baris mb8-aksi-sticky">
            <button type="button" className="mb-btn-utama" onClick={jalanGelombang}>
              Gelombang {gelombang + 1} datang
            </button>
          </div>
        </>
      )}
    </>
  )
}

// ------------------------------------------------- 2. bank sampah (loket) ----

interface Setoran {
  nama: string
  bersih: boolean
  kering: boolean
  beratKg: number
  catatan: string
}
const SETORAN: Setoran[] = [
  { nama: 'Botol plastik Kelas X', bersih: true, kering: true, beratKg: 2, catatan: 'Sudah dibilas, tidak berbau.' },
  { nama: 'Kardus bekas paket', bersih: true, kering: false, beratKg: 3, catatan: 'Kena hujan semalam, masih lembap.' },
  { nama: 'Kaleng minuman', bersih: false, kering: true, beratKg: 1, catatan: 'Sisa minuman masih menetes.' },
  { nama: 'Kertas ulangan lama', bersih: true, kering: true, beratKg: 4, catatan: 'Rapi, terikat tali.' },
  { nama: 'Botol kaca sirup', bersih: true, kering: true, beratKg: 2, catatan: 'Label masih ada, isinya kosong.' },
  { nama: 'Plastik kresek campur', bersih: false, kering: false, beratKg: 1, catatan: 'Ada sisa makanan di dalamnya.' },
  { nama: 'Majalah dinding lama', bersih: true, kering: true, beratKg: 3, catatan: 'Kering, tidak berjamur.' },
  { nama: 'Botol minyak jelantah', bersih: false, kering: true, beratKg: 2, catatan: 'Dinding botol berminyak tebal.' },
  { nama: 'Botol plastik dibilas pagi ini', bersih: true, kering: false, beratKg: 2, catatan: 'Sudah bersih, tapi masih basah di dalam.' },
  { nama: 'Kardus kering tanpa lakban', bersih: true, kering: true, beratKg: 3, catatan: 'Lakbannya sudah dilepas, kering dan rapi.' },
]

function MainBankSampah({ onBeres, rayakan }: { onBeres: (hasil: string, tingkat?: TingkatHasil) => void; rayakan: (warna?: string, label?: string, x?: number, y?: number) => void }) {
  const [idx, setIdx] = useState(0)
  const [diperiksa, setDiperiksa] = useState(false)
  const [totalKg, setTotalKg] = useState(0)
  const [benar, setBenar] = useState(0)
  const [streak, setStreak] = useState(0)
  const [toast, setToast] = useState<Baris>({
    siapa: 'Magi',
    teks: 'Periksa dulu setorannya. Yang diterima hanya yang bersih dan kering.',
  })
  const kini = SETORAN[idx]

  const putuskan = (terima: boolean) => {
    if (!kini) return
    const layak = kini.bersih && kini.kering
    const tepat = terima === layak
    const kgBaru = terima && layak ? totalKg + kini.beratKg : totalKg
    const benarBaru = benar + (tepat ? 1 : 0)
    if (tepat) {
      const streakBaru = streak + 1
      setStreak(streakBaru)
      bunyiBenar(streakBaru)
      plop()
      if (streakBaru === 3 || streakBaru === 6) rayakan('#7fb069', `Keputusan tepat ${streakBaru} beruntun!`, 50, 45)
    } else {
      setStreak(0)
      bunyiSalah()
    }
    if (idx >= SETORAN.length - 1) {
      const tingkat: TingkatHasil = benarBaru >= 8 ? 'baik' : benarBaru >= 5 ? 'sedang' : 'buruk'
      const penutupHasil =
        tingkat === 'baik'
          ? 'Tabungan sampah kelas naik lagi.'
          : tingkat === 'sedang'
            ? 'Tabungannya naik sedikit; keputusan yang meleset masih terasa.'
            : 'Hampir tidak ada yang tertimbang dengan benar, tabungannya belum naik.'
      onBeres(`Loket selesai: ${kgBaru} kg sampah layak tertimbang, ${benarBaru} dari ${SETORAN.length} keputusan tepat. ${penutupHasil}`, tingkat)
      return
    }
    setTotalKg(kgBaru)
    setBenar(benarBaru)
    setIdx(idx + 1)
    setDiperiksa(false)
    setToast(
      tepat
        ? { siapa: 'Magi', teks: layak ? 'Bersih dan kering, ditimbang. Tabungan kelas naik.' : 'Tepat ditolak. Yang kotor merusak satu karung.' }
        : {
            siapa: 'Magi',
            teks: layak
              ? 'Yang itu sebenarnya bersih dan kering, sayang ditolak.'
              : 'Yang itu belum layak. Pengepul akan menolak satu karung.',
          },
    )
  }

  if (!kini) return null
  return (
    <>
      <Toast baris={toast} />
      <div className="mb-loket">
        <GambarSampah id={kini.nama} kelas="mb-loket-gambar" />
        <p className="mb-loket-nama">{kini.nama}</p>
        <p className="mb-loket-info">
          Setoran {idx + 1} dari {SETORAN.length} · Tertimbang sejauh ini {totalKg} kg
          {idx >= 8 ? ' · Ronde sulit: periksa baik-baik' : ''}
          {streak >= 3 ? ` · Tepat ${streak} beruntun` : ''}
        </p>
        {diperiksa ? (
          <p className="mb-loket-info">
            {kini.catatan} Keadaan: {kini.bersih ? 'bersih' : 'kotor'}, {kini.kering ? 'kering' : 'basah'}.
            Berat {kini.beratKg} kg.
          </p>
        ) : (
          <p className="mb-loket-info">Belum diperiksa. Jangan asal terima atau asal tolak.</p>
        )}
      </div>
      {!diperiksa ? (
        <div className="mb-aksi-baris">
          <button type="button" className="mb-btn-utama" onClick={() => { klik(); setDiperiksa(true) }}>
            Periksa setoran
          </button>
        </div>
      ) : (
        <div className="mb-aksi-baris mb8-bank-aksi">
          <button type="button" className="mb-btn-utama" onClick={() => putuskan(true)}>
            Timbang dan terima
          </button>
          <button type="button" className="mb-btn-biru" onClick={() => putuskan(false)}>
            Tolak dengan sopan
          </button>
        </div>
      )}
    </>
  )
}

// ------------------------------------------------- 3. gang (persuasi) ----

const WARGA_GANG = [
  {
    id: 'bau',
    nama: 'Pak RT',
    keluhan: 'Sampah di gang bau sekali, lalat di mana-mana.',
    alasanBenar: 'Sisa makanan dipisah jadi kompos, bau dan lalat berkurang.',
    alasanLain: ['Memilah itu kewajiban dari pemerintah.', 'Nanti dapat hadiah dari sekolah.'],
  },
  {
    id: 'ribet',
    nama: 'Bu Wati',
    keluhan: 'Memilah itu ribet, saya tidak punya waktu.',
    alasanBenar: 'Cukup dua wadah di dapur: sisa makanan dan sisanya. Semenit saja.',
    alasanLain: ['Pokoknya harus lima bak seperti di sekolah.', 'Kalau tidak memilah, gang kita kalah lomba.'],
  },
  {
    id: 'lalat',
    nama: 'Bu Haji Aminah',
    keluhan: 'Lalat dari bak gang masuk ke dapur saya terus.',
    alasanBenar: 'Sisa makanan tertutup rapat dan dijemput tiap sore, lalat kehilangan tempat makan.',
    alasanLain: ['Semprot saja gangnya tiap hari.', 'Tutup jendela dapur Ibu saja terus.'],
  },
  {
    id: 'percuma',
    nama: 'Mas Dedi',
    keluhan: 'Percuma dipilah, ujungnya dicampur lagi di truk.',
    alasanBenar: 'Yang terpilah dijemput bank sampah, tidak ikut truk campur.',
    alasanLain: ['Percaya saja, pasti ada gunanya.', 'Semua gang lain sudah memilah, masa kita tidak.'],
  },
]

function MainGang({ onBeres, rayakan }: { onBeres: (hasil: string, tingkat?: TingkatHasil) => void; rayakan: (warna?: string, label?: string, x?: number, y?: number) => void }) {
  const [idx, setIdx] = useState(0)
  const [salah, setSalah] = useState<Set<string>>(new Set())
  const [totalSalah, setTotalSalah] = useState(0)
  const [toast, setToast] = useState<Baris>({
    siapa: 'Magi',
    teks: 'Dengarkan keluhannya, lalu pilih alasan yang menjawab keluhan itu.',
  })
  const warga = WARGA_GANG[idx]
  const pilihan = useMemo(() => {
    if (!warga) return []
    // Urutan tetap tapi tidak selalu jawaban benar di atas.
    const semua = [warga.alasanBenar, ...warga.alasanLain]
    return idx % 2 === 0 ? [semua[1], semua[0], semua[2]] : [semua[2], semua[1], semua[0]]
  }, [warga, idx])

  if (!warga) return null
  const pilih = (alasan: string) => {
    if (alasan !== warga.alasanBenar) {
      bunyiSalah()
      const salahBaru = new Set(salah).add(alasan)
      setSalah(salahBaru)
      setTotalSalah((n) => n + 1)
      setToast({
        siapa: salahBaru.size >= 2 ? 'Magi' : warga.nama,
        teks:
          salahBaru.size >= 2
            ? 'Kesabarannya menipis. Dengarkan keluhannya sekali lagi, jawab persis masalah itu.'
            : 'Alasan itu tidak menjawab keluhanku.',
      })
      return
    }
    bunyiBenar(idx + 1)
    if (salah.size === 0) rayakan('#7fb069', 'Langsung nyambung!', 50, 45)
    plop()
    if (idx >= WARGA_GANG.length - 1) {
      onBeres(totalSalah >= 4 ? `Kamu salah menjawab ${totalSalah} kali. Warga gang belum yakin, tugas ini belum berhasil.` : 'Empat warga gang mau mulai memilah. Masing-masing karena alasan yang nyambung dengan hidupnya.', totalSalah >= 4 ? 'buruk' : totalSalah >= 2 ? 'sedang' : 'baik')
      return
    }
    setIdx(idx + 1)
    setSalah(new Set())
    setToast({ siapa: warga.nama, teks: 'Nah, kalau begitu saya mau coba.' })
  }

  return (
    <>
      <Toast baris={toast} />
      <div className="mb-loket mb8-warga">
        <div className="mb8-warga-avatar" aria-hidden="true">
          <NpcSvg
            {...npcAdegan(warga.nama, warga.nama === 'Pak RT'
              ? { topi: true, baju: '#4d8a4f' }
              : warga.nama === 'Bu Wati'
                ? { hijab: true, hijabWarna: '#ef6c9c', baju: '#c98a2e' }
                : warga.nama === 'Bu Haji Aminah'
                  ? { hijab: true, hijabWarna: '#fdf6e3', baju: '#7a4a6e' }
                  : { baju: '#e76f51' })}
            suasana="sedih"
          />
        </div>
        <div className="mb8-warga-teks">
          <p className="mb-loket-nama">{warga.nama}</p>
          <p className="mb-loket-info">&ldquo;{warga.keluhan}&rdquo;</p>
          <p className="mb-loket-info">Warga {idx + 1} dari {WARGA_GANG.length}</p>
        </div>
      </div>
      <div className="mb-kartu-baris" role="group" aria-label="Pilihan alasan">
        {pilihan.map((alasan) => (
          <button
            key={alasan}
            type="button"
            className={`mb-kartu${salah.has(alasan) ? ' mb-salah-goyang' : ''}`}
            disabled={salah.has(alasan)}
            onClick={() => pilih(alasan)}
          >
            {alasan}
          </button>
        ))}
      </div>
    </>
  )
}

// ------------------------------------------------- 4. warung (tanpa rugi) ----

const OPSI_WARUNG = [
  { id: 'tumbler', nama: 'Diskon bawa tumbler sendiri', plastik: 30, untung: 5, catatan: 'Pembeli senang, gelas plastik hemat.' },
  { id: 'daun', nama: 'Bungkus daun untuk gorengan', plastik: 25, untung: -10, catatan: 'Daun dibeli dari pasar, ada biaya.' },
  { id: 'isiulang', nama: 'Jual isi ulang air minum', plastik: 35, untung: 15, catatan: 'Galon isi ulang, margin bagus.' },
  { id: 'sedotan', nama: 'Sedotan hanya bila diminta', plastik: 15, untung: 5, catatan: 'Sedotan hemat, pembeli jarang protes.' },
  { id: 'sterofoam', nama: 'Ganti sterofoam ke kertas mahal', plastik: 20, untung: -25, catatan: 'Kertas food grade mahal sekali.' },
  { id: 'kresek', nama: 'Kresek berbayar Rp500', plastik: 20, untung: 10, catatan: 'Yang bawa tas belanja sendiri bertambah.' },
]
const TARGET_PLASTIK = 80

function MainWarung({ onBeres, rayakan }: { onBeres: (hasil: string, tingkat?: TingkatHasil) => void; rayakan: (warna?: string, label?: string, x?: number, y?: number) => void }) {
  const [dipilih, setDipilih] = useState<Set<string>>(new Set())
  const [bonusUntung, setBonusUntung] = useState(0)
  const [protes, setProtes] = useState(false)
  const protesSudah = useRef(false)
  const plastikMentah = OPSI_WARUNG.filter((o) => dipilih.has(o.id)).reduce((a, o) => a + o.plastik, 0)
  // Perubahan saling tumpang tindih (satu pembeli bisa kena beberapa
  // perubahan), jadi pengurangannya dijepit di 100 persen.
  const plastik = Math.min(100, plastikMentah)
  const untung = OPSI_WARUNG.filter((o) => dipilih.has(o.id)).reduce((a, o) => a + o.untung, 0) + bonusUntung
  const cukup = plastik >= TARGET_PLASTIK && untung >= 0

  const alih = (id: string) => {
    klik()
    const baru = new Set(dipilih)
    if (baru.has(id)) baru.delete(id); else baru.add(id)
    setDipilih(baru)
    if (id === 'kresek' && baru.has('kresek') && !protesSudah.current) {
      protesSudah.current = true
      setProtes(true)
      guncangAkar()
      getarAman(40)
    }
  }

  return (
    <>
      <Toast
        baris={{
          siapa: 'Bu Sari',
          teks: `Kurangi kemasan plastik minimal ${TARGET_PLASTIK}%, tapi warung Ibu jangan sampai rugi.`,
        }}
      />
      <div className="mb-meter-wadah mb8-meter-sticky">
        <span>
          Kemasan plastik berkurang: {plastik}% (target {TARGET_PLASTIK}%)
          {plastikMentah > 100 ? '. Perubahanmu tumpang tindih, jadi angkanya berhenti di 100%.' : ''}
        </span>
        <div className="mb-meter" aria-hidden="true">
          <div className={`mb-meter-isi${plastik >= TARGET_PLASTIK ? ' mb-hijau' : ''}`} style={{ width: `${Math.min(100, plastik)}%` }} />
        </div>
        <span>Untung warung per minggu: {untung >= 0 ? `naik Rp${untung} ribu` : `turun Rp${Math.abs(untung)} ribu`}</span>
        <div className="mb-meter" aria-hidden="true">
          <div
            className={`mb-meter-isi${untung < 0 ? ' mb-merah' : ' mb-hijau'}`}
            style={{ width: `${Math.max(4, Math.min(100, 50 + untung))}%` }}
          />
        </div>
      </div>
      {protes && (
        <div className="mb-loket" role="status">
          <p className="mb-loket-nama">Pembeli protes kresek berbayar</p>
          <p className="mb-loket-info">Tangani dengan cara yang menjaga warung tetap dipercaya.</p>
          <div className="mb-aksi-baris">
            <button
              type="button"
              className="mb-btn-utama"
              onClick={() => {
                setProtes(false)
                setBonusUntung((b) => b + 5)
                bunyiBenar(2)
                rayakan('#ffd75e', 'Pembeli paham, untung naik', 50, 45)
              }}
            >
              Jelaskan pelan-pelan, beri tas kain contoh
            </button>
            <button
              type="button"
              className="mb-btn-biru"
              onClick={() => {
                setProtes(false)
                setBonusUntung((b) => b - 5)
                klik()
              }}
            >
              Gratiskan kresek hari ini saja
            </button>
          </div>
        </div>
      )}
      <div className="mb-kartu-baris" role="group" aria-label="Pilihan perubahan warung">
        {OPSI_WARUNG.map((opsi) => (
          <button
            key={opsi.id}
            type="button"
            className={`mb-kartu mb8-kartu-ikon${dipilih.has(opsi.id) ? ' mb-dipilih' : ''}`}
            aria-pressed={dipilih.has(opsi.id)}
            onClick={() => alih(opsi.id)}
          >
            <IkonMb8 jenis={opsi.id === 'isiulang' ? 'isi' : opsi.id} kelas="mb8-ikon-opsi" />
            <span className="mb8-kartu-teks">
              {opsi.nama}
              <small>
                Plastik -{opsi.plastik}% · Untung {opsi.untung >= 0 ? `+Rp${opsi.untung} ribu` : `-Rp${Math.abs(opsi.untung)} ribu`} per minggu. {opsi.catatan}
              </small>
            </span>
          </button>
        ))}
      </div>
      <div className="mb-aksi-baris mb8-aksi-sticky">
        <button
          type="button"
          className="mb-btn-utama"
          disabled={!cukup}
          onClick={() => {
            plop()
            onBeres(`Kemasan plastik Warung Bu Sari berkurang ${plastik}% dan untungnya ${untung > 0 ? `naik Rp${untung} ribu per minggu` : 'tetap, tidak turun'}. Bu Sari mau melanjutkan.`, plastik >= 90 && untung >= 10 ? 'baik' : 'sedang')
          }}
        >
          {cukup
            ? plastik >= 90 && untung >= 10
              ? 'Terapkan di warung (target Warung Teladan tercapai)'
              : 'Terapkan di warung'
            : plastik < TARGET_PLASTIK
              ? 'Plastiknya belum cukup berkurang'
              : 'Warungnya masih rugi'}
        </button>
      </div>
    </>
  )
}

// ------------------------------------------------- 5. dapur (pilah + boros air) ----

const ITEM_DAPUR = [
  { id: 'kulit', nama: 'Kulit pisang', bak: 'Organik' },
  { id: 'botol', nama: 'Botol plastik bekas', bak: 'Anorganik' },
  { id: 'kardus', nama: 'Kardus mi instan', bak: 'Kertas' },
  { id: 'sachet', nama: 'Sachet bumbu', bak: 'Residu' },
  { id: 'baterai', nama: 'Baterai remot habis', bak: 'B3' },
  { id: 'ampas', nama: 'Ampas kopi', bak: 'Organik' },
  { id: 'tisu-minyak', nama: 'Tisu bekas minyak goreng', bak: 'Residu' },
  { id: 'kertas-bersih', nama: 'Kertas catatan bersih', bak: 'Kertas' },
]
const BAK_DAPUR = ['Organik', 'Anorganik', 'Kertas', 'Residu', 'B3']
const BOROS_AIR = [
  { id: 'keran', nama: 'Keran wastafel menetes', boros: true },
  { id: 'ember', nama: 'Ember tampung air hujan', boros: false },
  { id: 'selang', nama: 'Selang cuci piring bocor', boros: true },
  { id: 'tumbler', nama: 'Tumbler di meja', boros: false },
  { id: 'tandon', nama: 'Pelampung tandon macet, air meluber', boros: true },
  { id: 'lap', nama: 'Lap kering di gantungan', boros: false },
]

function MainDapur({ onBeres, rayakan }: { onBeres: (hasil: string, tingkat?: TingkatHasil) => void; rayakan: (warna?: string, label?: string, x?: number, y?: number) => void }) {
  const [tahap, setTahap] = useState<'pilah' | 'air'>('pilah')
  const [idx, setIdx] = useState(0)
  const [ketemu, setKetemu] = useState<Set<string>>(new Set())
  const [sudahDicek, setSudahDicek] = useState<Set<string>>(new Set())
  const [comboDapur, setComboDapur] = useState(0)
  const [totalSalah, setTotalSalah] = useState(0)
  const [tanyaIbuSisa, setTanyaIbuSisa] = useState(1)
  const [toast, setToast] = useState<Baris>({
    siapa: 'Ibu',
    teks: 'Bantu Ibu memilah sampah dapur ini ya. Satu per satu.',
  })
  const item = ITEM_DAPUR[idx]

  const pilihBak = (bak: string) => {
    if (!item) return
    if (bak !== item.bak) {
      bunyiSalah()
      setTotalSalah((n) => n + 1)
      setComboDapur(0)
      setToast({
        siapa: 'Magi',
        teks:
          item.id === 'sachet'
            ? 'Sachet itu residu, bukan plastik daur ulang. Kecil, tapi baknya beda.'
            : `${item.nama} bukan masuk ${bak}. Coba ingat-ingat lagi.`,
      })
      return
    }
    const comboBaru = comboDapur + 1
    setComboDapur(comboBaru)
    bunyiBenar(comboBaru)
    if (comboBaru === 4 || comboBaru === 8) rayakan('#e76f51', `Combo dapur ${comboBaru}!`, 50, 45)
    plop()
    if (idx >= ITEM_DAPUR.length - 1) {
      setTahap('air')
      setToast({ siapa: 'Ibu', teks: 'Sampahnya beres. Sekarang cari sumber boros air di dapur.' })
      return
    }
    setIdx(idx + 1)
    setToast({ siapa: 'Ibu', teks: 'Betul. Lanjut yang berikutnya.' })
  }

  const ketukTitikAir = (titik: (typeof BOROS_AIR)[number]) => {
    if (sudahDicek.has(titik.id)) return
    klik()
    setSudahDicek(new Set(sudahDicek).add(titik.id))
    if (!titik.boros) {
      setTotalSalah((n) => n + 1)
      setToast({ siapa: 'Magi', teks: `${titik.nama} itu bukan boros. Malah bagus.` })
      return
    }
    const baru = new Set(ketemu).add(titik.id)
    setKetemu(baru)
    plop()
    if (baru.size >= BOROS_AIR.filter((b) => b.boros).length) {
      onBeres(totalSalah >= 5 ? `Kamu salah ${totalSalah} kali memilah dan mengecek air. Ibu minta tugas ini diulang supaya tidak ada yang tercampur.` : 'Sampah dapur terpilah ke lima bak dan tiga sumber boros air ketemu: keran menetes, selang bocor, pelampung tandon macet.', totalSalah >= 5 ? 'buruk' : totalSalah >= 3 ? 'sedang' : 'baik')
      return
    }
    setToast({ siapa: 'Ibu', teks: `Ketemu: ${titik.nama.toLowerCase()}. Masih ada yang lain.` })
  }

  if (tahap === 'pilah' && item) {
    return (
      <>
        <Toast baris={toast} />
        <div className="mb-loket">
          <GambarSampah id={item.id} kelas="mb-loket-gambar" />
          <p className="mb-loket-nama">{item.nama}</p>
          <p className="mb-loket-info">
            Item {idx + 1} dari {ITEM_DAPUR.length}. Masuk bak mana?
            {comboDapur >= 3 ? ` Combo ${comboDapur}.` : ''}
          </p>
        </div>
        {tanyaIbuSisa > 0 && (
          <div className="mb-aksi-baris">
            <button
              type="button"
              className="mb-btn-biru"
              onClick={() => {
                setTanyaIbuSisa(0)
                klik()
                setToast({
                  siapa: 'Ibu',
                  teks:
                    item.id === 'tisu-minyak'
                      ? 'Tisu berminyak itu residu, Nak. Minyaknya merusak kertas bersih.'
                      : item.id === 'sachet'
                        ? 'Sachet itu residu. Kecil, tapi tidak bisa didaur ulang.'
                        : `Yang ini masuk bak ${item.bak}. Sekali ini Ibu bantu, berikutnya kamu sendiri ya.`,
                })
              }}
            >
              Tanya Ibu sekali
            </button>
          </div>
        )}
        <div className="mb-token-baris" role="group" aria-label="Pilih bak">
          {BAK_DAPUR.map((bak) => (
            <button
              key={bak}
              type="button"
              className="mb-token mb8-token-bak"
              style={{ borderColor: WARNA_BAK[bak], background: `${WARNA_BAK[bak]}24` }}
              onClick={() => pilihBak(bak)}
            >
              <IkonBakWarna warna={WARNA_BAK[bak]} kelas="mb8-ikon-bak" />
              Bak {bak}
            </button>
          ))}
        </div>
      </>
    )
  }
  return (
    <>
      <Toast baris={toast} />
      <p className="mb-main-petunjuk">
        Ketuk tempat yang menurutmu memboroskan air. Ketemu {ketemu.size} dari 3.
      </p>
      <div className="mb-grid-2" role="group" aria-label="Titik di dapur">
        {BOROS_AIR.map((titik) => (
          <button
            key={titik.id}
            type="button"
            className={`mb-titik mb8-titik-air${ketemu.has(titik.id) ? ' mb-ketemu' : sudahDicek.has(titik.id) ? ' mb-terisi' : ''}`}
            disabled={sudahDicek.has(titik.id)}
            onClick={() => ketukTitikAir(titik)}
          >
            <IkonMb8 jenis={titik.id} kelas="mb8-ikon-titik" />
            <span>{titik.nama}</span>
            <small>{ketemu.has(titik.id) ? 'Boros air, ketemu' : sudahDicek.has(titik.id) ? 'Aman' : 'Ketuk untuk cek'}</small>
          </button>
        ))}
      </div>
    </>
  )
}

// ------------------------------------------------- 6. hoaks (cek fakta) ----

const SUMBER_HOAKS = [
  {
    id: 'asal',
    nama: 'Cek pengirim aslinya',
    hasil: 'Pesan diteruskan berkali-kali, pengirim aslinya tidak jelas.',
  },
  {
    id: 'tanggal',
    nama: 'Cek tanggal foto',
    hasil: 'Foto gunung sampah itu dari tahun lalu, di kota lain.',
  },
  {
    id: 'petugas',
    nama: 'Tanya petugas bank sampah',
    hasil: 'Petugas bilang: yang terpilah dijemput terpisah. Tapi kalau warga mencampur lagi di bak, isinya ikut tercampur.',
  },
]
const JAWABAN_HOAKS = [
  {
    id: 'bohong',
    teks: 'Itu bohong total, sampah terpilah tidak pernah tercampur.',
    benar: false,
    reaksi: 'Magi: Hati-hati, itu juga tidak jujur. Kadang memang tercampur lagi.',
  },
  {
    id: 'jujur',
    teks: 'Foto itu lama dan dari kota lain. Jujur saja: sampah terpilah bisa tercampur lagi kalau kita mencampurnya di bak. Makanya cek dulu sebelum menyebar.',
    benar: true,
    reaksi: '',
  },
  {
    id: 'sebar',
    teks: 'Teruskan saja, biar semua waspada.',
    benar: false,
    reaksi: 'Magi: Menyebar yang belum dicek itu yang bikin hoaks hidup.',
  },
]

function MainHoaks({ onBeres, rayakan }: { onBeres: (hasil: string, tingkat?: TingkatHasil) => void; rayakan: (warna?: string, label?: string, x?: number, y?: number) => void }) {
  const [dicek, setDicek] = useState<Set<string>>(new Set())
  const [salah, setSalah] = useState<Set<string>>(new Set())
  const [ronde, setRonde] = useState(1)
  const [dicek2, setDicek2] = useState<Set<string>>(new Set())
  const [salah2, setSalah2] = useState<Set<string>>(new Set())
  const [toast, setToast] = useState<Baris>({
    siapa: 'Magi',
    teks: 'Jangan langsung percaya, jangan langsung menolak. Cek dulu tiga hal ini.',
  })
  const semuaDicek = dicek.size >= SUMBER_HOAKS.length
  const hasilCekRef = useRef<HTMLDivElement>(null)
  const pilihanRef = useRef<HTMLDivElement>(null)
  const cekSebelumnya = useRef(0)
  // Sesudah cek, gulir ke hasil cek; sesudah semua dicek, gulir ke
  // pilihan jawaban supaya pemain tidak tersesat di riwayat chat.
  useEffect(() => {
    const total = dicek.size + dicek2.size
    if (total === cekSebelumnya.current) return
    cekSebelumnya.current = total
    const target = (semuaDicek || dicek2.size >= 2) && pilihanRef.current
      ? pilihanRef.current
      : hasilCekRef.current
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [dicek.size, dicek2.size, semuaDicek])
  useEffect(() => {
    if (ronde === 2) hasilCekRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [ronde])

  const cek = (sumber: (typeof SUMBER_HOAKS)[number]) => {
    if (dicek.has(sumber.id)) return
    bunyiBenar(dicek.size + 1)
    klik()
    setDicek(new Set(dicek).add(sumber.id))
    setToast({ siapa: 'Hasil cek', teks: sumber.hasil })
  }

  const jawab = (jawaban: (typeof JAWABAN_HOAKS)[number]) => {
    if (!jawaban.benar) {
      bunyiSalah()
      setSalah(new Set(salah).add(jawaban.id))
      setToast({ siapa: 'Magi', teks: jawaban.reaksi.replace('Magi: ', '') })
      return
    }
    bunyiBenar(3)
    rayakan('#7fb069', 'Jawaban jujur terkirim', 50, 45)
    plop()
    setRonde(2)
    setToast({
      siapa: 'Magi',
      teks: 'Grup tenang sebentar. Eh, ada pesan berantai kedua masuk. Ronde dua, cek lagi.',
    })
  }

  const SUMBER2 = [
    { id: 'sumber2', nama: 'Cek siapa yang pertama menyebar', hasil: 'Akun anonim, baru dibuat kemarin.' },
    { id: 'bukti2', nama: 'Minta bukti tanggal dan tempatnya', hasil: 'Tidak ada tanggal, tidak ada nama sekolahnya.' },
  ]
  const JAWABAN2 = [
    { id: 'sebar2', teks: 'Teruskan saja, siapa tahu benar.', benar: false },
    {
      id: 'jujur2',
      teks: 'Belum ada bukti tanggal dan tempatnya. Jangan disebar dulu, kita tanya guru piket.',
      benar: true,
    },
    { id: 'ejek2', teks: 'Yang menyebar pasti bohong, ejek saja di grup.', benar: false },
  ]

  if (ronde === 2) {
    const semuaDicek2 = dicek2.size >= SUMBER2.length
    return (
      <>
        <div className="mb-chat mb8-chat-padat" aria-label="Grup kelas ronde dua">
          <div className="mb-chat-balon mb-terusan">
            <b>Diteruskan berkali-kali</b>
            SEKOLAH SEBELAH DAPAT HADIAH KARENA BAKNYA WARNA-WARNI!! Kita kalah kalau bak kita biasa saja!!
          </div>
          <div className="mb-chat-balon">
            <b>Dimas</b>
            Hah, serius? Kita ganti warna bak sekarang juga?
          </div>
        </div>
        <div ref={hasilCekRef} className="mb8-hoaks-hasil"><Toast baris={toast} /></div>
        <div className="mb-kartu-baris mb8-hoaks-kartu" role="group" aria-label="Langkah cek fakta ronde dua">
          {SUMBER2.map((sumber) => (
            <button
              key={sumber.id}
              type="button"
              className={`mb-kartu${dicek2.has(sumber.id) ? ' mb-benar' : ''}`}
              disabled={dicek2.has(sumber.id)}
              onClick={() => {
                klik()
                bunyiBenar(dicek2.size + 1)
                setDicek2(new Set(dicek2).add(sumber.id))
                setToast({ siapa: 'Hasil cek', teks: sumber.hasil })
              }}
            >
              {dicek2.has(sumber.id) ? (
                <span className="mb8-sudah-dicek"><IkonMb8 jenis="centang" kelas="mb8-ikon-kecil" /> Sudah dicek: {sumber.nama}</span>
              ) : sumber.nama}
            </button>
          ))}
        </div>
        {semuaDicek2 && (
          <>
            <div ref={pilihanRef} className="mb8-hoaks-pilihan">
            <p className="mb-main-petunjuk">Jawab pesan kedua ini dengan jujur, tanpa mengejek siapa pun.</p>
            <div className="mb-kartu-baris" role="group" aria-label="Pilihan jawaban ronde dua">
              {JAWABAN2.map((jawaban) => (
                <button
                  key={jawaban.id}
                  type="button"
                  className={`mb-kartu${salah2.has(jawaban.id) ? ' mb-salah-goyang' : ''}`}
                  disabled={salah2.has(jawaban.id)}
                  onClick={() => {
                    if (!jawaban.benar) {
                      bunyiSalah()
                      setSalah2(new Set(salah2).add(jawaban.id))
                      setToast({
                        siapa: 'Magi',
                        teks:
                          jawaban.id === 'sebar2'
                            ? 'Menyebar yang belum terbukti itu yang bikin hoaks hidup.'
                            : 'Mengejek tidak membuat grup lebih pintar. Jawab faktanya saja.',
                      })
                      return
                    }
                    bunyiBenar(4)
                    rayakan('#ffd75e', 'Dua hoaks beres!', 50, 45)
                    plop()
                    onBeres(salah.size + salah2.size >= 3 ? `Kamu memilih jawaban keliru ${salah.size + salah2.size} kali. Grup kelas belum tenang, tugas ini belum berhasil.` : 'Dua pesan berantai dicek dan dijawab jujur: foto lama tidak disebar, klaim tanpa bukti tidak diteruskan. Grup kelas belajar mengecek sebelum menyebar.', salah.size + salah2.size >= 3 ? 'buruk' : salah.size + salah2.size >= 1 ? 'sedang' : 'baik')
                  }}
                >
                  {jawaban.teks}
                </button>
              ))}
            </div>
            </div>
          </>
        )}
      </>
    )
  }

  return (
    <>
      <div className="mb-chat mb8-chat-padat" aria-label="Grup kelas">
        <div className="mb-chat-balon mb-terusan">
          <b>Diteruskan berkali-kali</b>
          PERCUMA PILAH SAMPAH!! Di sekolah ujungnya DICAMPUR LAGI jadi satu gunung!!
          Sebarkan sebelum dihapus!!
        </div>
        <div className="mb-chat-balon">
          <b>Sinta</b>
          Eh, ini beneran? Fotonya serem banget.
        </div>
        <div className="mb-chat-balon">
          <b>Raka</b>
          Tuh kan, ngapain capek-capek memilah.
        </div>
      </div>
      <div ref={hasilCekRef} className="mb8-hoaks-hasil"><Toast baris={toast} /></div>
      <div className="mb-kartu-baris mb8-hoaks-kartu" role="group" aria-label="Langkah cek fakta">
        {SUMBER_HOAKS.map((sumber) => (
          <button
            key={sumber.id}
            type="button"
            className={`mb-kartu${dicek.has(sumber.id) ? ' mb-benar' : ''}`}
            disabled={dicek.has(sumber.id)}
            onClick={() => cek(sumber)}
          >
            {dicek.has(sumber.id) ? (
              <span className="mb8-sudah-dicek"><IkonMb8 jenis="centang" kelas="mb8-ikon-kecil" /> Sudah dicek: {sumber.nama}</span>
            ) : sumber.nama}
          </button>
        ))}
      </div>
      {semuaDicek && (
        <>
          <div ref={pilihanRef} className="mb8-hoaks-pilihan">
          <p className="mb-main-petunjuk">Sekarang jawab di grup kelas. Pilih jawaban yang jujur.</p>
          <div className="mb-kartu-baris" role="group" aria-label="Pilihan jawaban">
            {JAWABAN_HOAKS.map((jawaban) => (
              <button
                key={jawaban.id}
                type="button"
                className={`mb-kartu${salah.has(jawaban.id) ? ' mb-salah-goyang' : ''}`}
                disabled={salah.has(jawaban.id)}
                onClick={() => jawab(jawaban)}
              >
                {jawaban.teks}
              </button>
            ))}
          </div>
          </div>
        </>
      )}
    </>
  )
}

// ------------------------------------------------- 7. barang berbahaya (cari + B3) ----

const TEMPAT_CARI = [
  { id: 'laci', nama: 'Laci meja guru', isi: 'Baterai bekas', berbahaya: true },
  { id: 'rak', nama: 'Rak buku perpustakaan', isi: 'Buku catatan lama', berbahaya: false },
  { id: 'gudang', nama: 'Sudut gudang', isi: 'Lampu neon bekas', berbahaya: true },
  { id: 'taman', nama: 'Pot tanaman taman', isi: 'Daun kering', berbahaya: false },
  { id: 'uks', nama: 'Lemari UKS', isi: 'Obat kedaluwarsa', berbahaya: true },
  { id: 'kantin', nama: 'Belakang stan kantin', isi: 'Kaleng semprot kosong', berbahaya: true },
  { id: 'kelas', nama: 'Kolong meja kelas', isi: 'Penghapus hilang', berbahaya: false },
  { id: 'parkir', nama: 'Pos parkir', isi: 'Tiket parkir lama', berbahaya: false },
]

function MainBarangBerbahaya({ onBeres, rayakan }: { onBeres: (hasil: string, tingkat?: TingkatHasil) => void; rayakan: (warna?: string, label?: string, x?: number, y?: number) => void }) {
  const [dibuka, setDibuka] = useState<Set<string>>(new Set())
  const [masukB3, setMasukB3] = useState<Set<string>>(new Set())
  const [comboCari, setComboCari] = useState(0)
  const [senter, setSenter] = useState(false)
  const [toast, setToast] = useState<Baris>({
    siapa: 'Magi',
    teks: 'Empat barang berbahaya tersembunyi. Ketuk tempat untuk mencari.',
  })
  const totalBerbahaya = TEMPAT_CARI.filter((t) => t.berbahaya).length
  const ketemu = TEMPAT_CARI.filter((t) => t.berbahaya && dibuka.has(t.id))

  const ketuk = (tempat: (typeof TEMPAT_CARI)[number]) => {
    if (!dibuka.has(tempat.id)) {
      klik()
      if (tempat.berbahaya) {
        const comboBaru = comboCari + 1
        setComboCari(comboBaru)
        bunyiBenar(comboBaru)
        if (comboBaru >= 2) rayakan('#a13b3b', `Ketemu ${comboBaru} beruntun!`, 50, 45)
        if (comboBaru === 2 && !senter) {
          setSenter(true)
          guncangAkar()
        }
      } else {
        setComboCari(0)
      }
      setDibuka(new Set(dibuka).add(tempat.id))
      setToast(
        tempat.berbahaya
          ? { siapa: 'Magi', teks: `Ketemu ${tempat.isi.toLowerCase()} di ${tempat.nama.toLowerCase()}. Ketuk lagi untuk memasukkannya ke bak B3.` }
          : { siapa: 'Magi', teks: `Di ${tempat.nama.toLowerCase()} cuma ada ${tempat.isi.toLowerCase()}. Aman.` },
      )
      return
    }
    if (tempat.berbahaya && !masukB3.has(tempat.id)) {
      plop()
      const baru = new Set(masukB3).add(tempat.id)
      setMasukB3(baru)
      if (baru.size >= totalBerbahaya) {
        onBeres(
        dibuka.size <= 6
          ? 'Baterai bekas, lampu neon bekas, obat kedaluwarsa, dan kaleng semprot kosong sudah masuk bak B3. Target bonus Pencari Teliti tercapai: hanya membuka sedikit tempat.'
          : 'Baterai bekas, lampu neon bekas, obat kedaluwarsa, dan kaleng semprot kosong sudah masuk bak B3. Tidak ada yang tercampur sampah biasa.',
        dibuka.size <= 6 ? 'baik' : 'sedang')
        return
      }
      setToast({ siapa: 'Magi', teks: `${tempat.isi} masuk bak B3. Tinggal ${totalBerbahaya - baru.size} lagi.` })
    }
  }

  return (
    <>
      <Toast baris={toast} />
      <p className="mb-main-petunjuk">
        Ketemu {ketemu.length} dari {totalBerbahaya} · Sudah di bak B3: {masukB3.size}
        {comboCari >= 2 ? ` · Combo cari ${comboCari}` : ''} · Target bonus: temukan semua dengan membuka paling banyak 6 tempat.
      </p>
      {senter && (
        <div className="mb-aksi-baris">
          <button
            type="button"
            className="mb-btn-utama"
            onClick={() => {
              setSenter(false)
              bunyiBenar(3)
              getarAman(30)
              rayakan('#ffd75e', 'Senter Magi menyala', 50, 45)
              setToast({ siapa: 'Magi', teks: 'Lampu gudang mati, tapi senterku menyala. Barang berbahaya berikutnya di tempat yang jarang dibuka orang.' })
            }}
          >
            Nyalakan senter Magi
          </button>
        </div>
      )}
      <div className="mb-grid-2 mb8-grid-cari" role="group" aria-label="Tempat pencarian">
        {TEMPAT_CARI.map((tempat) => {
          const terbuka = dibuka.has(tempat.id)
          const diB3 = masukB3.has(tempat.id)
          return (
            <button
              key={tempat.id}
              type="button"
              className={`mb-titik mb8-titik-cari${diB3 ? ' mb-terisi' : terbuka && tempat.berbahaya ? ' mb-ketemu' : ''}`}
              onClick={() => ketuk(tempat)}
              aria-label={`${tempat.nama}${terbuka ? `: ${tempat.isi}` : ''}${diB3 ? ', sudah di bak B3' : ''}`}
            >
              {terbuka
                ? <GambarSampah id={tempat.isi} kelas="mb-titik-gambar mb8-gambar-cari" />
                : <IkonMb8 jenis={tempat.id} kelas="mb8-ikon-titik" />}
              <span>{tempat.nama}</span>
              <small className={terbuka && tempat.berbahaya && !diB3 ? 'mb8-sub-b3' : undefined}>
                {!terbuka
                  ? 'Ketuk untuk mencari'
                  : diB3
                    ? `${tempat.isi} — sudah di bak B3`
                    : tempat.berbahaya
                      ? `${tempat.isi} — ketuk, masukkan ke B3`
                      : `${tempat.isi} — aman`}
              </small>
            </button>
          )
        })}
      </div>
    </>
  )
}

// ------------------------------------------------- 8. perjalanan botol (urutan + nasib) ----

const LANGKAH_DAUR = [
  { id: 'bak', teks: 'Botol masuk bak Anorganik, bersih dan kosong' },
  { id: 'bank', teks: 'Dijemput bank sampah, ditimbang' },
  { id: 'cacah', teks: 'Dicacah jadi serpihan plastik' },
  { id: 'leleh', teks: 'Dilelehkan jadi biji plastik' },
  { id: 'baru', teks: 'Jadi botol baru dan dipakai lagi' },
]
const NASIB_RESIDU = [
  'Botol tercampur sisa makanan di bak yang salah.',
  'Truk mengangkutnya bersama sampah campur.',
  'Di tempat pembuangan akhir, botol itu tertimbun.',
  'Plastiknya pecah jadi serpihan kecil bertahun-tahun.',
]

function MainPerjalananBotol({ onBeres, rayakan }: { onBeres: (hasil: string, tingkat?: TingkatHasil) => void; rayakan: (warna?: string, label?: string, x?: number, y?: number) => void }) {
  const [tahap, setTahap] = useState<'pilih' | 'urut' | 'residu' | 'banding'>('pilih')
  const [pilihanAwal, setPilihanAwal] = useState<'anorganik' | 'residu'>('anorganik')
  const [terurut, setTerurut] = useState<string[]>([])
  const [salah, setSalah] = useState<string | null>(null)
  const [comboUrut, setComboUrut] = useState(0)
  const [totalSalah, setTotalSalah] = useState(0)
  const [botolJatuh, setBotolJatuh] = useState(false)
  const botolSudahJatuh = useRef(false)
  const [toast, setToast] = useState<Baris>({
    siapa: 'Magi',
    teks: 'Satu botol, dua jalan. Bak pertama yang ia masuki menentukan nasibnya. Kamu yang memilih.',
  })
  // Urutan tampil diacak tetap (bukan urutan benar).
  const tampil = [LANGKAH_DAUR[2], LANGKAH_DAUR[0], LANGKAH_DAUR[4], LANGKAH_DAUR[1], LANGKAH_DAUR[3]]

  const ketukLangkah = (id: string) => {
    if (terurut.includes(id)) return
    const seharusnya = LANGKAH_DAUR[terurut.length]
    if (!seharusnya || seharusnya.id !== id) {
      bunyiSalah()
      setTotalSalah((n) => n + 1)
      setComboUrut(0)
      setSalah(id)
      setToast({ siapa: 'Magi', teks: 'Belum sampai situ. Botolnya harus melewati langkah sebelumnya dulu.' })
      return
    }
    const comboBaru = comboUrut + 1
    setComboUrut(comboBaru)
    bunyiBenar(comboBaru)
    if (comboBaru === 3) rayakan('#2e7fa8', 'Urutan tepat 3 beruntun!', 50, 45)
    plop()
    setSalah(null)
    const baru = [...terurut, id]
    if (baru.length === 2 && !botolSudahJatuh.current) {
      botolSudahJatuh.current = true
      setBotolJatuh(true)
      guncangAkar()
      getarAman(40)
    }
    setTerurut(baru)
    if (baru.length >= LANGKAH_DAUR.length) {
      setTahap('banding')
      setToast({ siapa: 'Magi', teks: 'Itu jalan daur ulang. Sekarang bandingkan jalan residunya.' })
    } else {
      setToast({ siapa: 'Magi', teks: 'Betul. Botolnya jalan terus.' })
    }
  }

  if (tahap === 'pilih') {
    return (
      <>
        <Toast baris={toast} />
        <div className="mb-loket mb8-loket-padat">
          <GambarSampah id="botol" kelas="mb-loket-gambar mb8-gambar-padat" />
          <p className="mb-loket-nama">Botol plastik kosong di tanganmu</p>
          <p className="mb-loket-info">Nasibnya ditentukan bak pertama yang ia masuki.</p>
        </div>
        <div className="mb-kartu-baris" role="group" aria-label="Pilih jalan botol">
          <button
            type="button"
            className="mb-kartu mb8-kartu-ikon"
            onClick={() => { klik(); setPilihanAwal('anorganik'); setTahap('urut') }}
          >
            <IkonBakWarna warna={WARNA_BAK.Anorganik} kelas="mb8-ikon-opsi" />
            <span className="mb8-kartu-teks">
              Masukkan ke bak Anorganik, bersih dan kosong
              <small>Susun urutan perjalanannya sampai jadi botol baru.</small>
            </span>
          </button>
          <button
            type="button"
            className="mb-kartu mb8-kartu-ikon"
            onClick={() => { klik(); setPilihanAwal('residu'); setTahap('residu') }}
          >
            <IkonBakWarna warna={WARNA_BAK.Residu} kelas="mb8-ikon-opsi" />
            <span className="mb8-kartu-teks">
              Buang tercampur sisa makanan ke bak Residu
              <small>Lihat nasibnya bila botol itu jadi residu.</small>
            </span>
          </button>
        </div>
      </>
    )
  }
  if (tahap === 'urut') {
    return (
      <>
        <Toast baris={toast} />
        <p className="mb-main-petunjuk">
          Ketuk langkah perjalanan botol sesuai urutan. Sudah {terurut.length} dari {LANGKAH_DAUR.length}.
          {comboUrut >= 2 ? ` Combo urut ${comboUrut}.` : ''}
        </p>
        {botolJatuh && (
          <div className="mb-aksi-baris">
            <button
              type="button"
              className="mb-btn-utama"
              onClick={() => {
                setBotolJatuh(false)
                bunyiBenar(comboUrut + 1)
                getarAman(30)
                rayakan('#2e7fa8', 'Botol tertangkap!', 50, 50)
                setToast({ siapa: 'Magi', teks: 'Hampir masuk selokan. Untung tertangkap, perjalanannya lanjut.' })
              }}
            >
              Tangkap botol yang hampir jatuh ke selokan
            </button>
          </div>
        )}
        <div className="mb-langkah-jalur" role="group" aria-label="Langkah perjalanan botol">
          {tampil.map((langkah) => {
            const urutan = terurut.indexOf(langkah.id)
            return (
              <button
                key={langkah.id}
                type="button"
                className={`mb-jalur-item${urutan >= 0 ? ' mb-benar' : ''}`}
                disabled={urutan >= 0}
                onClick={() => ketukLangkah(langkah.id)}
                aria-label={urutan >= 0 ? `Langkah ${urutan + 1}: ${langkah.teks}` : langkah.teks}
              >
                <span className="mb-ruang-urutan">{urutan >= 0 ? urutan + 1 : '?'}</span>
                {langkah.id === 'bak'
                  ? <IkonBakWarna warna={WARNA_BAK.Anorganik} kelas="mb8-ikon-langkah" />
                  : <IkonMb8 jenis={langkah.id === 'bank' ? 'timbang' : langkah.id === 'baru' ? 'botol-baru' : langkah.id} kelas="mb8-ikon-langkah" />}
                <span className="mb8-langkah-teks">{langkah.teks}</span>
                {salah === langkah.id && <small> (belum waktunya)</small>}
              </button>
            )
          })}
        </div>
      </>
    )
  }
  if (tahap === 'residu') {
    return (
      <>
        <Toast baris={{ siapa: 'Magi', teks: 'Kamu memilih bak Residu. Ini nasib botol itu.' }} />
        <div className="mb-loket">
          <p className="mb-loket-nama">Nasib botol residu</p>
          {NASIB_RESIDU.map((baris) => (
            <p key={baris} className="mb-loket-info">{baris}</p>
          ))}
        </div>
        <div className="mb-aksi-baris">
          <button
            type="button"
            className="mb-btn-utama"
            onClick={() => {
              klik()
              setToast({ siapa: 'Magi', teks: 'Sekarang lihat jalan lainnya: bak Anorganik.' })
              setTahap('urut')
            }}
          >
            Lihat jalan daur ulangnya
          </button>
        </div>
      </>
    )
  }
  return (
    <>
      <Toast baris={toast} />
      <div className="mb-loket">
        <p className="mb-loket-nama">Kalau botol itu jadi residu</p>
        {NASIB_RESIDU.map((baris) => (
          <p key={baris} className="mb-loket-info">{baris}</p>
        ))}
      </div>
      <div className="mb-loket">
        <p className="mb-loket-nama">Kalau botol itu didaur ulang</p>
        <p className="mb-loket-info">
          Ia kembali jadi botol baru, dan plastik lama tidak menumpuk di tanah.
        </p>
      </div>
      <div className="mb-aksi-baris">
        <button
          type="button"
          className="mb-btn-utama"
          onClick={() => {
            plop()
            onBeres(
              pilihanAwal === 'residu'
                ? 'Kamu memilih bak Residu dan melihat botol itu tertimbun bertahun-tahun, lalu mengikuti jalan daur ulangnya sampai jadi botol baru.'
                : 'Kamu memilih bak Anorganik dan mengikuti botol itu sampai jadi botol baru, lalu melihat nasib residunya yang tertimbun bertahun-tahun.',
              totalSalah >= 4 ? 'buruk' : totalSalah >= 2 || pilihanAwal === 'residu' ? 'sedang' : 'baik',
            )
          }}
        >
          Aku paham bedanya
        </button>
      </div>
    </>
  )
}

// ------------------------------------------------------- kerangka ----

type Fase = 'sampul' | 'main' | 'penutup' | 'hasil'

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

export function MisiTambahanBaru({
  misiId,
  onExit,
  onSelesai,
}: {
  misiId: MisiTambahanId
  onExit: () => void
  onSelesai: (hasil: 'selesai' | 'ulang' | 'ditolak') => void
}) {
  const { save, dispatch } = useCampaign()
  const nama = save.nickname?.trim() ? save.nickname.trim() : 'Kamu'
  const info = INFO[misiId]

  const [fase, setFase] = useState<Fase>('sampul')
  const [idx, setIdx] = useState(0)
  const [jeda, setJeda] = useState(false)
  const [konfirmasiKeluar, setKonfirmasiKeluar] = useState(false)
  const [hasil, setHasil] = useState('')
  const [tingkat, setTingkat] = useState<TingkatHasil>('baik')
  const [percobaan, setPercobaan] = useState(0)
  const [sudahPernahHadiah] = useState(
    () => (save.ceritaBaru?.misiTambahanSelesai ?? []).includes(misiId),
  )
  const [lanjutDialogKe, setLanjutDialogKe] = useState(sudahPernahHadiah ? 3 : 0)
  const terkirim = useRef(false)
  const akarRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    akarRef.current?.scrollTo?.({ top: 0 })
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [fase, misiId])
  const kurangiAnimasi = kurangiAnimasiEfektif(save)
  const { ledakan, rayakan, ketukAksi } = useUmpanBalik(kurangiAnimasi)
  const [momenDiabadikan, setMomenDiabadikan] = useState(false)

  const avatarHtml = useMemo(
    () => svgAvatar(normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin), save.jenisKelamin),
    [save.penampilan, save.kostumDipakai, save.jenisKelamin],
  )
  const naskahPenutup = useMemo(() => info.penutup(nama, tingkat), [info, nama, tingkat])
  const barisKini = fase === 'penutup' ? naskahPenutup[Math.min(idx, naskahPenutup.length - 1)] : null
  useSuaraDialog(
    !jeda && barisKini ? `penutup:${idx}` : null,
    barisKini?.siapa ?? '',
    barisKini?.teks ?? null,
    !save.muted && save.suaraDialog !== false,
    save.volumeEfek,
    fase === 'penutup' && idx + 1 < naskahPenutup.length
      ? { idNpc: naskahPenutup[idx + 1].siapa, teks: naskahPenutup[idx + 1].teks }
      : null,
  )

  const beresMain = useCallback((teksHasil: string, tingkatHasil: TingkatHasil = 'baik') => {
    if (tingkatHasil === 'buruk') {
      bunyiSalah()
      getarAman(60)
      setHasil(teksHasil)
      setTingkat(tingkatHasil)
      setFase('hasil')
      return
    }
    lencana()
    getarAman([30, 40, 60])
    rayakan(tingkatHasil === 'baik' ? '#ffd75e' : '#7fb069', tingkatHasil === 'baik' ? 'Misi beres!' : 'Misi selesai')
    setHasil(teksHasil)
    setTingkat(tingkatHasil)
    setIdx(0)
    setFase('penutup')
  }, [rayakan])

  const lanjutDialog = useCallback(() => {
    klik()
    setLanjutDialogKe((n) => n + 1)
    if (idx < naskahPenutup.length - 1) setIdx(idx + 1)
    else setFase('hasil')
  }, [idx, naskahPenutup.length])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (jeda || fase !== 'penutup') return
      if (e.key !== 'Enter' && e.key !== ' ') return
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'BUTTON' || target.tagName === 'INPUT')) return
      e.preventDefault()
      lanjutDialog()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [jeda, fase, lanjutDialog])

  const selesaiMisi = () => {
    if (terkirim.current) return
    terkirim.current = true
    klik()
    // S2: main ulang misi yang sudah selesai boleh, tanpa hadiah dan
    // tanpa efek aspek/aksi warga kedua kali (dispatch tidak dikirim).
    if (sudahPernahHadiah) {
      onSelesai('ulang')
      return
    }
    // S1: yang ditolak logika inti tidak diumumkan selesai.
    const diterima = terapkanMisiTambahan(save.ceritaBaru ?? freshCeritaBaru(), misiId).diterima
    if (diterima) dispatch({ type: 'SELESAI_MISI_TAMBAHAN_BARU', misi: misiId })
    onSelesai(diterima ? 'selesai' : 'ditolak')
  }

  // Ketuk di mana saja di panggung penutup melanjutkan dialog, kecuali tombol.
  const ketukPanggungDialog = (e: React.PointerEvent) => {
    if (fase !== 'penutup' || !barisKini || jeda || konfirmasiKeluar) return
    const target = e.target as HTMLElement | null
    if (target?.closest?.('button, a, input, select, textarea')) return
    lanjutDialog()
  }

  // Konfirmasi keluar hanya bila permainan utama sudah dilewati
  // (penutup/hasil): progres misi belum tersimpan. Sebelum itu langsung.
  const keluar = () => {
    klik()
    if (fase === 'penutup' || fase === 'hasil') {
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
    !!barisKini && [nama, 'Magi', 'Ibu', 'Bu Sari'].includes(barisKini.siapa)

  const avatarPemain = (besar = false) => (
    <div className={besar ? 'mb-tokoh' : kelasTokohBicara(nama, barisKini?.siapa, pembicaraDiPanggung)}>
      <div className={`mb-avatar-wadah${besar ? ' mb-avatar-besar' : ''}`} style={{ filter: 'drop-shadow(0 4px 6px rgba(22,50,79,0.35))' }}>
        <PixelAvatar nama={namaSpritePemain(save.jenisKelamin, normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin).hijab)} tinggi={160} jalan lapisan={normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin)} ekspresi={fase === 'hasil' ? 'berhasil' : 'semangat'} />
      </div>
      <span className="mb-tokoh-nama">{nama === 'Kamu' ? 'Kamu' : `Kamu • ${nama}`}</span>
      <DeretPin jumlah={save.ceritaBaru?.pin.length ?? 0} />
    </div>
  )

  const isiMain = (() => {
    switch (misiId) {
      case 'pensi': return <MainPensi onBeres={beresMain} rayakan={rayakan} />
      case 'bank-sampah': return <MainBankSampah onBeres={beresMain} rayakan={rayakan} />
      case 'gang': return <MainGang onBeres={beresMain} rayakan={rayakan} />
      case 'warung': return <MainWarung onBeres={beresMain} rayakan={rayakan} />
      case 'dapur': return <MainDapur onBeres={beresMain} rayakan={rayakan} />
      case 'hoaks': return <MainHoaks onBeres={beresMain} rayakan={rayakan} />
      case 'barang-berbahaya': return <MainBarangBerbahaya onBeres={beresMain} rayakan={rayakan} />
      case 'perjalanan-botol': return <MainPerjalananBotol onBeres={beresMain} rayakan={rayakan} />
      default: return null
    }
  })()

  return (
    <div ref={akarRef} className={`mb-root mb8-root${kurangiAnimasi ? ' mb-reduced' : ''}`} onPointerDownCapture={ketukAksi}>
      <LapisanPartikel ledakan={ledakan} />
      {fase !== 'sampul' && (
        <div className="mb-topbar mb8-topbar">
          {fase !== 'hasil' ? (
            <button type="button" className="mb-btn-kecil" onClick={() => { klik(); setJeda(true) }}>
              Jeda
            </button>
          ) : (
            <span className="mb8-topbar-spacer" aria-hidden="true" />
          )}
          <span className="mb-topbar-judul">{info.judul}</span>
          <button type="button" className="mb-btn-kecil" onClick={keluar}>
            Keluar
          </button>
        </div>
      )}

      {fase === 'sampul' && (
        <div className={`mb-panggung mb-cerah mb8-sampul mb8-sampul-${misiId}`}>
          <div className="mb-langit-dekor" aria-hidden="true">
            <div className="mb-matahari" />
            <div className="mb-awan" style={{ top: 18, left: '6%' }} />
          </div>
          <div className="mb-tanah" aria-hidden="true" />
          <div className="mb-sampul">
            <LatarSampul jenis={misiId} />
            <span className="mb-sampul-bab">Misi tambahan</span>
            <h1 className="mb-sampul-judul">{info.judul}</h1>
            <p className="mb-sampul-tugas">{info.tugas}</p>
            {sudahPernahHadiah && (
              <p style={{ fontWeight: 700, fontSize: 13, margin: '2px 0 8px' }}>
                Kamu sudah pernah menyelesaikan misi ini. Main lagi boleh, tanpa hadiah dan tanpa mengubah aspek lagi.
              </p>
            )}
            <div className="mb-tokoh-baris" style={{ padding: 0 }}>
              {avatarPemain(true)}
              <div className="mb-tokoh">
                <div className="mb-npc-wadah mb-sampul-magi">
                  <MagiSvg kondisi="biasa" />
                </div>
                <span className="mb-tokoh-nama">Magi</span>
              </div>
            </div>
            <button type="button" className="mb-btn-utama" onClick={() => { klik(); setFase('main') }}>
              Mulai
            </button>
            <button type="button" className="mb-btn-kecil" onClick={keluar}>
              Keluar
            </button>
          </div>
        </div>
      )}

      {fase === 'main' && (
        <div className="mb-main mb-siang mb8-main">
          <p className="mb8-subjudul">{info.tugas}</p>
          <div key={percobaan}>{isiMain}</div>
        </div>
      )}

      {fase === 'penutup' && barisKini && (
        <>
          <div className={`mb-panggung mb-cerah mb8-penutup mb8-penutup-${misiId}${!jeda ? ' mb-panggung-zona-dialog' : ''}`} onPointerDown={ketukPanggungDialog}>
            <LatarSampul jenis={misiId} />
            <div className="mb-tokoh-baris mb8-penutup-tokoh">
              {(barisKini.siapa === 'Ibu' || barisKini.siapa === 'Bu Sari') && (
                <div className={kelasTokohBicara(barisKini.siapa, barisKini.siapa, pembicaraDiPanggung)}>
                  <div className="mb-npc-wadah">
                    <NpcSvg {...npcAdegan(barisKini.siapa)} suasana="senang" />
                  </div>
                  <span className="mb-tokoh-nama">{barisKini.siapa}</span>
                </div>
              )}
              {avatarPemain()}
              <div className={kelasTokohBicara('Magi', barisKini.siapa, pembicaraDiPanggung)}>
                <div className="mb-npc-wadah mb-sampul-magi">
                  <MagiSvg kondisi={tingkat === 'baik' ? 'mekar' : tingkat === 'buruk' ? 'lemas' : 'segar'} />
                </div>
                <span className="mb-tokoh-nama">Magi</span>
              </div>
            </div>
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
            {sudahPernahHadiah && idx < naskahPenutup.length - 1 && (
              <button
                type="button"
                className="mb-lewati"
                onClick={() => { klik(); setIdx(naskahPenutup.length - 1) }}
              >
                Lewati adegan (sudah pernah dibaca)
              </button>
            )}
          </div>
        </>
      )}

      {fase === 'hasil' && (
        <div className="mb-main mb8-hasil">
          <LatarSampul jenis={misiId} />
          <div className="mb-panel mb8-panel-hasil" role="status" style={{ margin: 0 }}>
            <h2>{tingkat === 'buruk' ? `${info.judul} belum berhasil` : `${info.judul} selesai`}</h2>
            <p>{hasil}</p>
            {tingkat === 'buruk' ? (
              <div className="mb-baris-hasil">Tugas gagal karena kesalahanmu terlalu banyak. Tidak ada hadiah, aspek tidak berubah, dan lingkaran misi di peta tetap ada. Coba lagi dengan lebih teliti.</div>
            ) : (<>
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat mb8-ikon-hasil"><IkonMb8 jenis="pin" kelas="mb8-ikon-hasil-svg" /></span>
              {sudahPernahHadiah
                ? 'Main ulang: aspek dan aksi warga tidak berubah lagi.'
                : info.efek}
            </div>
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat mb8-ikon-hasil"><IkonMb8 jenis="koin" kelas="mb8-ikon-hasil-svg" /></span>
              {sudahPernahHadiah
                ? `Hadiah ${HADIAH_KOIN_MISI_TAMBAHAN_BARU} Koin Hijau misi ini sudah pernah kamu terima, jadi tidak diberikan lagi.`
                : `Hadiah misi: ${HADIAH_KOIN_MISI_TAMBAHAN_BARU} Koin Hijau.`}
            </div>
            </>)}
            <div className="mb-panel-aksi">
              {tingkat === 'buruk' ? (<>
                <button type="button" className="mb-btn-utama" onClick={() => { klik(); setPercobaan((n) => n + 1); setFase('main') }}>Coba lagi</button>
                <button type="button" className="mb-btn-biru" onClick={keluarSungguhan}>Keluar</button>
              </>) : (<>
              <button
                type="button"
                className="mb-btn-biru"
                disabled={momenDiabadikan}
                onClick={() => {
                  setMomenDiabadikan(true)
                  koin()
                  getarAman([25, 35, 25])
                  rayakan('#ffd75e', 'Momen misi diabadikan')
                }}
              >
                {momenDiabadikan ? 'Momen diabadikan di tasmu' : 'Abadikan momen misi ini'}
              </button>
              <button type="button" className="mb-btn-utama" onClick={selesaiMisi}>
                Selesai
              </button>
              </>)}
            </div>
          </div>
        </div>
      )}

      {konfirmasiKeluar && (
        <div className="mb-overlay" role="dialog" aria-modal="true" aria-label="Konfirmasi keluar">
          <div className="mb-overlay-kartu">
            <h2>Keluar sekarang?</h2>
            <p style={{ fontWeight: 600, lineHeight: 1.5 }}>Kamu sudah melewati permainan utama misi ini. Progres misi belum tersimpan dan akan hilang kalau keluar sekarang.</p>
            <div className="mb-overlay-aksi">
              <button type="button" autoFocus className="mb-btn-utama" onClick={() => { klik(); setKonfirmasiKeluar(false) }}>
                Tetap main
              </button>
              <button type="button" className="mb-btn-biru" onClick={keluarSungguhan}>
                Keluar misi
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
                Keluar misi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
