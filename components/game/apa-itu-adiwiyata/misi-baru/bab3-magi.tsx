'use client'

// Bab 3 cerita baru: Rumah Magi (Fase 3).
// Pos Maggot sore keemasan: ajak Mbak Rani atau sendiri, simulasi merawat
// Magi 3 hari (pilih sisa organik, porsi, kelembapan; plastik/sabun/kimia
// membuat Magi sakit tanpa hukuman keras dan bisa diperbaiki; kasgot
// terkumpul), keputusan kunci 3 jalan (jadwal setor + catatan panen /
// pinjam maggot pameran / biarkan menumpuk), adegan Pak Plastik diam-diam
// menaruh kulit buah 3 jalan, penampilan Magi berubah, penutup+hasil yang
// menyinggung Bab 4 kasgot untuk kebun.
// Progres pilihan hanya hidup di sesi bab ini. Penyelesaian dikirim sekali
// lewat dispatch SELESAI_BAB_BARU bab 3 saat tombol selesai ditekan.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { svgAvatar } from '@/lib/apa-itu-adiwiyata/avatar-svg'
import {
  HADIAH_DAUN_SENDIRI_BAB_BARU,
  pratinjauHasilBab,
  teksHadiahBab,
} from '@/lib/apa-itu-adiwiyata/misi-baru/cerita-baru'
import { klik, plop, benar, salah, tumbuh as bunyiTumbuh, panen } from '../suara'
import { useSuaraDialog } from '../suara-dialog'
import './misi-baru.css'
import './bab23.css'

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
  | 'raniDatang'
  | 'pilihAjak'
  | 'reaksiAjak'
  | 'mini'
  | 'raniNilai'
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
type Porsi = 'sedikit' | 'sedang' | 'banyak'
type Lembap = 'kering' | 'lembap' | 'basah'
type KondisiMagi = 'sehat' | 'kenyang' | 'lemas' | 'sakit'

// ------------------------------------------------------------- naskah ----
// Balon maksimal 2 baris: tiap baris di bawah ini pendek dengan sengaja.

function naskahPembuka(nama: string, singgungan: string): Baris[] {
  return [
    { siapa: 'Grup kelas · Mbak Rani', teks: 'Pos Maggot butuh pakan sore ini. Ada yang bisa bantu?', grup: true },
    { siapa: 'Magi', teks: singgungan },
    { siapa: nama, teks: 'Sore keemasan di Pos Maggot. Baunya... khas. Seperti dapur yang lupa dibersihkan seminggu.' },
    { siapa: 'Magi', teks: 'Ini rumahku. Di bak besar itu keluargaku makan.' },
    { siapa: 'Magi', teks: 'Sisa organik jadi pakan kami, lalu jadi kasgot.' },
  ]
}

function naskahRaniDatang(nama: string): Baris[] {
  return [
    { siapa: 'Mbak Rani', teks: 'Kamu yang bantu kantin tadi ya? Pas sekali.' },
    { siapa: 'Mbak Rani', teks: 'Maggot butuh pakan organik, porsi pas, media lembap.' },
    { siapa: nama, teks: 'Tiga hari saya rawat, Mbak. Ajarin caranya.' },
    { siapa: 'Mbak Rani', teks: 'Hati-hati: plastik, sabun, dan kimia bikin mereka sakit.' },
    { siapa: 'Magi', teks: 'Aku percaya kamu. Keluargaku memang banyak, tapi sopan. Kebanyakan.' },
  ]
}

function naskahReaksiAjak(ajak: Ajak, nama: string): Baris[] {
  if (ajak === 'sekutu') {
    return [
      { siapa: nama, teks: 'Mbak Rani temani tiga hari ini ya.' },
      { siapa: 'Mbak Rani', teks: 'Siap. Pakan tercemar saya tahan sebelum sampai ke Magi, sekali ini.' },
      { siapa: 'Mbak Rani', teks: 'Kelembapan media juga saya bantu cek.' },
    ]
  }
  return [
    { siapa: nama, teks: 'Mbak istirahat saja. Tiga hari biar saya yang rawat.' },
    { siapa: 'Mbak Rani', teks: 'Yakin? Catat saja apa yang kamu beri tiap hari.' },
    { siapa: 'Magi', teks: 'Sendiri itu cepat. Tapi capeknya juga sendiri.' },
  ]
}

function naskahRaniNilai(ajak: Ajak, nama: string, kasgot: number): Baris[] {
  const baris: Baris[] = [
    { siapa: 'Mbak Rani', teks: `Tiga hari beres. Kasgot terkumpul ${kasgot} genggam.` },
    { siapa: nama, teks: 'Magi kelihatan lebih besar dan cerah sekarang.' },
    { siapa: 'Mbak Rani', teks: 'Penilaian sekitar dua minggu lagi. Pos ini pasti dilihat penilai.' },
  ]
  if (ajak === 'sekutu') {
    baris.push({ siapa: 'Mbak Rani', teks: 'Kalau cuma tiga hari ini rapi, minggu depan menumpuk lagi.' })
  }
  baris.push({ siapa: 'Magi', teks: 'Pilihannya di kamu. Aku ikut saja.' })
  return baris
}

function naskahReaksiKeputusan(keputusan: Keputusan, ajak: Ajak, nama: string): Baris[] {
  if (keputusan === 'beresin') {
    const baris: Baris[] = [
      { siapa: nama, teks: 'Kita buat jadwal setor sisa organik dan catatan panen.' },
      { siapa: 'Mbak Rani', teks: 'Kantin setor tiap sore, panen kasgot tercatat rapi.' },
    ]
    if (ajak === 'sekutu') baris.push({ siapa: 'Mbak Rani', teks: 'Saya pegang catatannya. Kamu ingatkan kantin ya.' })
    baris.push({ siapa: 'Magi', teks: 'Pin ketiga di tasmu. Rumahku aman sungguhan.' })
    return baris
  }
  if (keputusan === 'pintas') {
    const baris: Baris[] = [
      { siapa: nama, teks: 'Pinjam maggot dari tempat lain untuk pameran penilaian.' },
      { siapa: 'Mbak Rani', teks: 'Bak pamerannya kinclong. Maggot kita tetap lapar, sih.' },
    ]
    if (ajak === 'sekutu') baris.push({ siapa: 'Mbak Rani', teks: 'Penilai pulang, maggot pinjaman dikembalikan. Gitu?' })
    baris.push({ siapa: 'Magi', teks: 'Yang dipamerkan bukan keluargaku. Aku sedih.' })
    return baris
  }
  return [
    { siapa: nama, teks: 'Nanti saja. Sisa organik biar menumpuk dulu di pojok.' },
    { siapa: 'Mbak Rani', teks: 'Ya sudah. Tumpukannya bau, kita lihat saja.' },
    { siapa: 'Magi', teks: 'Kata-kata itu... aku pernah dengar dari seseorang.' },
  ]
}

function naskahPlastikAwal(nama: string): Baris[] {
  return [
    { siapa: nama, teks: 'Eh, itu Pak Plastik di dekat bak organik?' },
    { siapa: 'Magi', teks: 'Ssst. Lihat tangannya. Dia menaruh kulit buah.' },
    { siapa: 'Pak Plastik', teks: 'Apa lihat-lihat? Ini cuma... sampah yang jatuh.' },
    { siapa: nama, teks: 'Kulit buahnya Bapak taruh di bak organik, Pak.' },
    { siapa: 'Pak Plastik', teks: 'Kebetulan saja. Bukan karena aku peduli.' },
  ]
}

function naskahReaksiPlastik(plastik: Plastik, nama: string): Baris[] {
  if (plastik === 'dengar') {
    return [
      { siapa: nama, teks: 'Tidak apa-apa, Pak. Magi senang dapat kulit buah.' },
      { siapa: 'Pak Plastik', teks: 'Dulu aku yang mulai pos ini. Lalu ditertawakan.' },
      { siapa: 'Pak Plastik', teks: 'Kadang aku masih mampir. Diam-diam saja.' },
      { siapa: nama, teks: 'Kulit buah tadi tidak diam-diam bagi Magi, Pak.' },
      { siapa: 'Pak Plastik', teks: '...Jangan bilang siapa-siapa ya.' },
    ]
  }
  if (plastik === 'ceramah') {
    return [
      { siapa: nama, teks: 'Nah, begitu dong Pak. Memilah itu memang kewajiban.' },
      { siapa: 'Pak Plastik', teks: 'Iya, iya. Ceramahmu bikin kulit buah ini terasa berat.' },
      { siapa: 'Pak Plastik', teks: 'Lain kali mungkin tidak kubawa lagi.' },
    ]
  }
  return [
    { siapa: nama, teks: 'Haha, ketahuan peduli juga akhirnya, Pak.' },
    { siapa: 'Pak Plastik', teks: 'Sudah kubilang kebetulan. Pergi dulu aku.' },
    { siapa: 'Magi', teks: 'Dia malu. Kata-kata itu bukan punyamu. Hati-hati.' },
  ]
}

function naskahPenutup(nama: string, kasgot: number, keputusan: Keputusan): Baris[] {
  const barisKeputusan =
    keputusan === 'beresin'
      ? 'Jadwal setor dan catatan panen jalan terus sesudah kita pergi.'
      : keputusan === 'pintas'
        ? 'Maggot pinjamannya pulang sesudah pameran. Yang merawat rumah ini tetap kita.'
        : 'Sisa organik masih menumpuk di pojok. Rumahku belum benar-benar beres.'
  return [
    { siapa: 'Magi', teks: `Kasgot kita ${kasgot} genggam. Kebun sekolah butuh itu.` },
    { siapa: 'Magi', teks: barisKeputusan },
    { siapa: nama, teks: 'Besok kasgotnya kita bawa ke kebun ya.' },
    { siapa: 'Grup kelas · Pak Kebun', teks: 'Petak kebun menunggu kasgot. Jangan lupa disiram.', grup: true },
    { siapa: 'Magi', teks: 'Tuh, Bab berikutnya sudah memanggil dari kebun.' },
  ]
}

// ------------------------------------------------------- mini-game ----
// Simulasi 3 hari: tiap hari pilih menu sisa organik, porsi, dan
// kelembapan media. Menu tercemar (plastik, sabun, kimia) membuat Magi
// sakit; sakit bisa diperbaiki hari berikutnya tanpa hukuman keras.
// Porsi sedang + media lembap paling pas. Kasgot terkumpul tiap hari.

interface MenuHari {
  id: string
  nama: string
  kecil: string
  tercemar?: 'plastik' | 'sabun' | 'kimia'
}

interface RencanaHari {
  hari: number
  judul: string
  menu: MenuHari[]
}

const RENCANA: RencanaHari[] = [
  {
    hari: 1,
    judul: 'Hari 1 · Sisa kantin datang',
    menu: [
      { id: 'sayur', nama: 'Sisa sayur dan nasi', kecil: 'Dari kantin, masih segar' },
      { id: 'kulit-buah', nama: 'Kulit buah', kecil: 'Manis, Magi suka' },
      {
        id: 'campur-plastik',
        nama: 'Sisa makanan campur plastik',
        kecil: 'Ada bungkus plastik di dalamnya',
        tercemar: 'plastik',
      },
    ],
  },
  {
    hari: 2,
    judul: 'Hari 2 · Ember dari dapur',
    menu: [
      { id: 'ampas', nama: 'Ampas tahu dan sayur', kecil: 'Lembut, mudah dimakan' },
      {
        id: 'bersabun',
        nama: 'Sisa makanan bersabun',
        kecil: 'Baru dicuci, masih berbusa',
        tercemar: 'sabun',
      },
      { id: 'buah-busuk', nama: 'Buah terlalu matang', kecil: 'Sudah lembek dan manis' },
    ],
  },
  {
    hari: 3,
    judul: 'Hari 3 · Panen mendekat',
    menu: [
      {
        id: 'semprot',
        nama: 'Sayur kena semprot kimia',
        kecil: 'Bau obatnya menyengat',
        tercemar: 'kimia',
      },
      { id: 'nasi-sayur', nama: 'Nasi dan sisa sayur', kecil: 'Porsi kantin hari ini' },
      { id: 'kulit-pisang', nama: 'Kulit pisang', kecil: 'Dari meja kantin kemarin' },
    ],
  },
]

const PILIHAN_PORSI: { id: Porsi; nama: string; kecil: string }[] = [
  { id: 'sedikit', nama: 'Sedikit', kecil: 'Seperempat ember' },
  { id: 'sedang', nama: 'Sedang', kecil: 'Setengah ember' },
  { id: 'banyak', nama: 'Banyak', kecil: 'Satu ember penuh' },
]

const PILIHAN_LEMBAP: { id: Lembap; nama: string; kecil: string }[] = [
  { id: 'kering', nama: 'Kering', kecil: 'Tidak disemprot air' },
  { id: 'lembap', nama: 'Lembap', kecil: 'Semprot air secukupnya' },
  { id: 'basah', nama: 'Basah', kecil: 'Siram sampai menggenang' },
]

interface HasilHari {
  kondisi: KondisiMagi
  kasgot: number
  poin: number
  teks: string
  siapa: string
}

function nilaiHari(menu: MenuHari, porsi: Porsi, lembap: Lembap, ajak: Ajak): HasilHari {
  if (menu.tercemar) {
    const sebab =
      menu.tercemar === 'plastik'
        ? 'Ada plastik di pakannya. Magi tidak bisa mencerna plastik.'
        : menu.tercemar === 'sabun'
          ? 'Pakannya bersabun. Perut Magi perih kena sabun.'
          : 'Pakannya kena kimia. Magi pusing dan lemas.'
    return {
      kondisi: 'sakit',
      kasgot: 0,
      poin: 0,
      siapa: 'Magi',
      teks: `${sebab} Aku sakit, tapi bisa diperbaiki besok.`,
    }
  }
  let poin = 1 // menu organik aman
  if (porsi === 'sedang') poin += 1
  if (lembap === 'lembap') poin += 1
  if (porsi === 'banyak' && lembap === 'basah') {
    return {
      kondisi: 'kenyang',
      kasgot: 2,
      poin,
      siapa: ajak === 'sekutu' ? 'Mbak Rani' : 'Magi',
      teks: 'Kebanyakan dan terlalu basah. Baunya naik, Magi kekenyangan.',
    }
  }
  if (porsi === 'sedikit' || lembap === 'kering') {
    return {
      kondisi: 'lemas',
      kasgot: 1,
      poin,
      siapa: 'Magi',
      teks:
        porsi === 'sedikit'
          ? 'Pakannya kurang. Aku masih lapar, tapi tetap makan.'
          : 'Medianya kering. Aku haus, makannya jadi lambat.',
    }
  }
  return {
    kondisi: 'sehat',
    kasgot: 3,
    poin,
    siapa: 'Magi',
    teks: 'Porsi pas, media lembap. Aku makan lahap, kasgot bertambah.',
  }
}

/** Skor mini Bab 3: menyelesaikan 3 hari dasar 10, ketepatan tiap hari
 *  dan kasgot menambah sampai 20. Dijepit 10-20. */
function skorMiniBab3(selesai: boolean, poinHari: number, kasgot: number): number {
  if (!selesai) return 0
  const skor = 10 + poinHari + (kasgot >= 7 ? 1 : 0)
  return Math.max(10, Math.min(20, skor))
}

// --------------------------------------------------------- visual ----

/** Magi berubah penampilan: tumbuh tiap hari, pucat saat sakit. */
function MagiSvg({ kondisi, tumbuh }: { kondisi: KondisiMagi; tumbuh: number }) {
  const badan = kondisi === 'sakit' ? '#b8c4a8' : kondisi === 'lemas' ? '#9db98a' : '#7fb069'
  const daun = kondisi === 'sakit' ? '#8a9a7a' : '#4d8a4f'
  return (
    <svg viewBox="0 0 100 110" aria-hidden="true">
      <ellipse cx="50" cy="102" rx="24" ry="5" fill="rgba(20,40,25,0.18)" />
      <path d="M50 14 Q82 34 80 68 Q78 98 50 98 Q22 98 20 68 Q18 34 50 14 Z" fill={badan} />
      <path d="M50 14 Q44 2 32 0 Q38 14 50 14 Q56 0 68 0 Q62 14 50 14 Z" fill={daun} />
      {tumbuh >= 2 && kondisi !== 'sakit' && (
        <path d="M50 12 Q50 -2 62 -6 Q60 8 50 12 Z" fill="#f2b705" />
      )}
      {kondisi === 'sakit' ? (
        <>
          <path d="M34 54 L44 60 M44 54 L34 60" stroke="#26301f" strokeWidth="3" strokeLinecap="round" />
          <path d="M56 54 L66 60 M66 54 L56 60" stroke="#26301f" strokeWidth="3" strokeLinecap="round" />
          <path d="M42 76 Q50 70 58 76" stroke="#5a6b4a" strokeWidth="3" fill="none" strokeLinecap="round" />
          <rect x="66" y="62" width="6" height="26" rx="3" fill="#fff" stroke="#a13b3b" strokeWidth="2" transform="rotate(24 69 75)" />
          <circle cx="74" cy="86" r="5" fill="#a13b3b" />
        </>
      ) : kondisi === 'lemas' ? (
        <>
          <path d="M34 58 Q39 54 44 58" stroke="#26301f" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M56 58 Q61 54 66 58" stroke="#26301f" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M44 72 Q50 75 56 72" stroke="#2f5c33" strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="39" cy="56" r="4.5" fill="#26301f" />
          <circle cx="61" cy="56" r="4.5" fill="#26301f" />
          <circle cx="40.5" cy="54.5" r="1.5" fill="#fff" />
          <circle cx="62.5" cy="54.5" r="1.5" fill="#fff" />
          <path
            d={kondisi === 'kenyang' ? 'M40 68 Q50 80 60 68 Q50 74 40 68 Z' : 'M42 70 Q50 77 58 70'}
            stroke="#2f5c33"
            strokeWidth="3"
            fill={kondisi === 'kenyang' ? '#2f5c33' : 'none'}
            strokeLinecap="round"
          />
          <circle cx="30" cy="66" r="5" fill="#f4a9a0" opacity="0.7" />
          <circle cx="70" cy="66" r="5" fill="#f4a9a0" opacity="0.7" />
        </>
      )}
    </svg>
  )
}

/** Representasi chibi sederhana NPC (bukan kloning wajah orang). */
function NpcSvg({ baju, rambut, kulit = '#f2c79b', kerudung = false , tokoh, suasana = 'biasa' }: { baju: string; rambut: string; kulit?: string; kerudung?: boolean ; tokoh?: string; suasana?: SuasanaNpc }) {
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
      <circle cx="50" cy="38" r="27" fill={kulit} />
      {kerudung ? (
        <path d="M20 44 Q18 8 50 8 Q82 8 80 44 L84 78 Q50 88 16 78 Z M50 16 Q72 16 74 40 Q74 62 50 62 Q26 62 26 40 Q28 16 50 16 Z" fill={rambut} fillRule="evenodd" />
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

function PohonSore({ gaya }: { gaya: React.CSSProperties }) {
  return (
    <svg className="mb-pohon-sore" style={gaya} viewBox="0 0 74 118" aria-hidden="true">
      <rect x="33" y="66" width="9" height="48" rx="4" fill="#6e452b" />
      <circle cx="37" cy="42" r="30" fill="#52796f" />
      <circle cx="18" cy="58" r="20" fill="#84a98c" />
      <circle cx="56" cy="58" r="20" fill="#84a98c" />
      <circle cx="37" cy="30" r="18" fill="#f6bd60" opacity="0.55" />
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

export function Bab3Magi({ onExit, onSelesai }: { onExit: () => void; onSelesai: () => void }) {
  const { save, dispatch } = useCampaign()
  const [ceritaAwalBab] = useState(() => save.ceritaBaru)
  const nama = save.nickname?.trim() ? save.nickname.trim() : 'Kamu'
  const cerita = save.ceritaBaru
  const keputusanBab2 = cerita?.pilihan?.['bab2-keputusan']
  const singgungan =
    keputusanBab2 === 'beresin'
      ? 'Kantin sekarang setor sisa organik tiap sore. Enak.'
      : keputusanBab2 === 'pintas'
        ? 'Label kantin kinclong, tapi sisa organik tetap campur.'
        : keputusanBab2 === 'nanti'
          ? 'Sisa organik kantin menumpuk. Sebagian sampai ke sini.'
          : 'Sesudah kantin, sekarang rumahku yang memanggil.'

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
    (ceritaAwalBab?.babSelesai ?? []).includes(3) || (ceritaAwalBab?.hadiahBab ?? []).includes(3)
  const [riwayat, setRiwayat] = useState<Baris[]>([])
  // Petunjuk lanjut hanya tampil tiga baris pertama dialog sesi ini
  // (pemain ulang tidak perlu diajari lagi), sesudahnya panah saja.
  const [lanjutDialogKe, setLanjutDialogKe] = useState(pernahSelesaiBab ? 3 : 0)
  const sudahDibaca = useRef<Set<string>>(new Set())

  const [ajak, setAjak] = useState<Ajak>('sendiri')
  const [keputusan, setKeputusan] = useState<Keputusan>('nanti')
  const [plastik, setPlastik] = useState<Plastik>('dengar')
  const [jadwalSetor, setJadwalSetor] = useState<string | null>(null)
  const [catatanPanen, setCatatanPanen] = useState(0)

  // mini-game simulasi 3 hari
  const [hariIdx, setHariIdx] = useState(0)
  const [menuTerpilih, setMenuTerpilih] = useState<MenuHari | null>(null)
  const [porsi, setPorsi] = useState<Porsi | null>(null)
  const [lembap, setLembap] = useState<Lembap | null>(null)
  const [kondisi, setKondisi] = useState<KondisiMagi>('sehat')
  const [perluRawat, setPerluRawat] = useState(false)
  const [streakSehat, setStreakSehat] = useState(0)
  const [kejadian, setKejadian] = useState<'hujan' | 'semut' | null>(null)
  const raniSudahMenahan = useRef(false)
  const [momenDiabadikan, setMomenDiabadikan] = useState(false)
  const [kasgot, setKasgot] = useState(0)
  const [poinHari, setPoinHari] = useState(0)
  const [hariSelesai, setHariSelesai] = useState(0)
  const [toast, setToast] = useState<Baris>({
    siapa: 'Magi',
    teks: 'Pilih pakanku, porsinya, dan kelembapan mediaku.',
  })
  const [miniSelesai, setMiniSelesai] = useState(false)
  const [skorTerbaik, setSkorTerbaik] = useState(0)
  const [skorPercobaan, setSkorPercobaan] = useState(0)
  const [kasgotTerbaik, setKasgotTerbaik] = useState(0)
  const terkirim = useRef(false)

  const avatarHtml = useMemo(
    () => svgAvatar(save.penampilan, save.jenisKelamin),
    [save.penampilan, save.jenisKelamin],
  )

  const kasgotHasil = miniSelesai ? kasgot : kasgotTerbaik

  const naskah: Baris[] | null = useMemo(() => {
    switch (fase) {
      case 'pembuka': return naskahPembuka(nama, singgungan)
      case 'raniDatang': return naskahRaniDatang(nama)
      case 'reaksiAjak': return naskahReaksiAjak(ajak, nama)
      case 'raniNilai': return naskahRaniNilai(ajak, nama, kasgotHasil)
      case 'reaksiKeputusan': return naskahReaksiKeputusan(keputusan, ajak, nama)
      case 'plastikAwal': return naskahPlastikAwal(nama)
      case 'reaksiPlastik': return naskahReaksiPlastik(plastik, nama)
      case 'penutup': return naskahPenutup(nama, kasgotHasil, keputusan)
      default: return null
    }
  }, [fase, nama, singgungan, ajak, keputusan, plastik, kasgotHasil])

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
      case 'pembuka': keFase('raniDatang'); break
      case 'raniDatang': keFase('pilihAjak'); break
      case 'reaksiAjak': keFase('mini'); break
      case 'raniNilai': keFase('pilihKeputusan'); break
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
  const rencanaKini = RENCANA[Math.min(hariIdx, RENCANA.length - 1)]
  const tumbuh = Math.min(3, hariSelesai)
  const sehatPersen = kondisi === 'sakit' ? 35 : kondisi === 'lemas' ? 60 : kondisi === 'kenyang' ? 80 : 100
  const kenyangPersen = kondisi === 'kenyang' ? 100 : kondisi === 'sehat' ? 75 : kondisi === 'lemas' ? 35 : 20

  const peringatanRani = (menu: MenuHari) => {
    if (ajak !== 'sekutu' || !menu.tercemar) return
    setToast({
      siapa: 'Mbak Rani',
      teks:
        menu.tercemar === 'plastik'
          ? 'Hati-hati, itu ada plastiknya. Magi bisa sakit.'
          : menu.tercemar === 'sabun'
            ? 'Hati-hati, itu bersabun. Magi bisa sakit.'
            : 'Hati-hati, itu kena kimia. Magi bisa sakit.',
    })
  }

  const beriMakan = () => {
    if (!menuTerpilih || !porsi || !lembap || jeda || miniSelesai || perluRawat || kejadian) return
    let hasil = nilaiHari(menuTerpilih, porsi, lembap, ajak)
    // Kemampuan sekutu terasa nyata: Mbak Rani menahan pakan tercemar
    // sekali, Magi hanya lemas, tidak sampai sakit.
    if (hasil.kondisi === 'sakit' && ajak === 'sekutu' && !raniSudahMenahan.current) {
      raniSudahMenahan.current = true
      hasil = {
        kondisi: 'lemas',
        kasgot: 1,
        poin: 1,
        siapa: 'Mbak Rani',
        teks: 'Berhenti, itu tercemar. Sudah saya tahan, Magi hanya lemas hari ini. Besok hati-hati ya.',
      }
      getarAman(40)
    }
    if (hasil.kondisi === 'sehat') {
      const streakBaru = streakSehat + 1
      setStreakSehat(streakBaru)
      benar(streakBaru)
      bunyiTumbuh()
      rayakan('#7fb069', streakBaru >= 2 ? `Sehat ${streakBaru} hari beruntun!` : 'Magi makan lahap', 50, 38)
    } else if (hasil.kondisi === 'sakit') {
      setStreakSehat(0)
      salah()
      guncangAkar()
    } else {
      setStreakSehat(0)
    }
    plop()
    setKondisi(hasil.kondisi)
    const kasgotBaru = kasgot + hasil.kasgot
    const poinBaru = poinHari + hasil.poin
    setKasgot(kasgotBaru)
    setPoinHari(poinBaru)
    const selesaiBaru = hariSelesai + 1
    setHariSelesai(selesaiBaru)
    setToast({ siapa: hasil.siapa, teks: hasil.teks })
    setMenuTerpilih(null)
    setPorsi(null)
    setLembap(null)
    if (selesaiBaru >= RENCANA.length) {
      const skor = skorMiniBab3(true, poinBaru, kasgotBaru)
      setSkorPercobaan(skor)
      setSkorTerbaik((s) => Math.max(s, skor))
      setKasgotTerbaik((k) => Math.max(k, kasgotBaru))
      setMiniSelesai(true)
      panen()
      getarAman([30, 40, 60])
      rayakan('#ffd75e', 'Panen kasgot!')
      return
    }
    setHariIdx(selesaiBaru)
    if (hasil.kondisi === 'sakit') setPerluRawat(true)
    // Kejadian dadakan antar hari: ronde berikutnya tidak pernah sama.
    else if (selesaiBaru === 1) setKejadian('hujan')
    else if (selesaiBaru === 2) setKejadian('semut')
  }

  const rawatMagi = () => {
    if (jeda) return
    plop()
    setPerluRawat(false)
    setKondisi('lemas')
    setToast({
      siapa: ajak === 'sekutu' ? 'Mbak Rani' : 'Magi',
      teks: 'Media diganti, pakan tercemar dibuang. Magi membaik, siap makan lagi.',
    })
  }

  const ulangMini = () => {
    klik()
    setHariIdx(0)
    setMenuTerpilih(null)
    setPorsi(null)
    setLembap(null)
    setKondisi('sehat')
    setPerluRawat(false)
    setKasgot(0)
    setPoinHari(0)
    setHariSelesai(0)
    setStreakSehat(0)
    setKejadian(null)
    raniSudahMenahan.current = false
    setMiniSelesai(false)
    setToast({ siapa: 'Magi', teks: 'Tiga hari lagi. Hasil terbaikmu yang dipakai.' })
  }

  // ---------------------------------------------------------- hasil ----
  const pratinjau = pratinjauHasilBab(ceritaAwalBab, 3, {
    sendiri: ajak === 'sendiri',
    keputusan,
    skorMiniSesi: skorTerbaik,
  })
  const deltaKeputusan = pratinjau.deltaKeputusan
  const inovasiAwal = pratinjau.aspekAwal
  const inovasiAkhir = pratinjau.aspekAkhir

  const selesaiBab = () => {
    if (terkirim.current) return
    terkirim.current = true
    klik()
    dispatch({
      type: 'SELESAI_BAB_BARU',
      bab: 3,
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
  const faseSesudahMini: Fase[] = ['raniNilai', 'pilihKeputusan', 'langkahBeresin', 'reaksiKeputusan', 'plastikAwal', 'pilihPlastik', 'reaksiPlastik', 'penutup', 'hasil']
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
  const faseAkhir = ['reaksiKeputusan', 'plastikAwal', 'pilihPlastik', 'reaksiPlastik', 'penutup', 'hasil']
  const tampilTumpukan = keputusan === 'nanti' && faseAkhir.includes(fase)
  const tampilPameran = keputusan === 'pintas' && faseAkhir.includes(fase)
  const tampilKasgot = kasgotHasil > 0 && ['raniNilai', 'pilihKeputusan', 'langkahBeresin', ...faseAkhir].includes(fase)
  const pinTampil = keputusan === 'beresin' && faseAkhir.includes(fase)
  const labelKondisi =
    kondisi === 'sakit' ? 'Magi sakit' : kondisi === 'lemas' ? 'Magi lemas' : kondisi === 'kenyang' ? 'Magi kenyang' : 'Magi sehat'

  const npcTampil: { nama: string; baju: string; rambut: string; kulit?: string; kerudung?: boolean }[] = (() => {
    switch (fase) {
      case 'raniDatang':
      case 'pilihAjak':
      case 'reaksiAjak':
      case 'raniNilai':
      case 'pilihKeputusan':
      case 'langkahBeresin':
      case 'reaksiKeputusan':
        return [{ nama: 'Mbak Rani', baju: '#2e7fa8', rambut: '#f6bd60', kerudung: true }]
      case 'plastikAwal':
      case 'pilihPlastik':
      case 'reaksiPlastik':
        return [{ nama: 'Pak Plastik', baju: '#5a7186', rambut: '#3a3a3a', kulit: '#d9a06b' }]
      case 'penutup':
      case 'hasil':
        return ajak === 'sekutu'
          ? [{ nama: 'Mbak Rani', baju: '#2e7fa8', rambut: '#f6bd60', kerudung: true }]
          : []
      default:
        return []
    }
  })()

  const pembicaraDiPanggung =
    !!barisKini &&
    (barisKini.siapa === nama || barisKini.siapa === 'Magi' || npcTampil.some((n) => n.nama === barisKini.siapa))

  const avatarPemain = (besar = false) => (
    <div className={besar ? 'mb-tokoh' : kelasTokohBicara(nama, barisKini?.siapa, pembicaraDiPanggung)}>
      <div className={`mb-avatar-wadah${besar ? ' mb-avatar-besar' : ''}`} style={{ filter: 'drop-shadow(0 4px 6px rgba(22,50,79,0.35))' }}>
        <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: avatarHtml }} style={{ width: '100%', height: '100%' }} />
        {pinTampil && <span className="mb-pin-tas" aria-label="Pin kenangan Pos Maggot">{pratinjau.pinAkhir}</span>}
      </div>
      <span className="mb-tokoh-nama">{nama}</span>
      <DeretPin jumlah={pinTampil ? pratinjau.pinAkhir : (ceritaAwalBab?.pin.length ?? 0)} />
    </div>
  )

  const magiTokoh = (
    <div className={kelasTokohBicara('Magi', barisKini?.siapa, pembicaraDiPanggung)}>
      <div
        className={`mb-npc-wadah mb-magi-besar-wadah mb-magi-tumbuh-${tumbuh}${kondisi === 'sakit' ? ' mb-magi-sakit' : ''}`}
        style={{ width: 68, height: 92 }}
      >
        <MagiSvg kondisi={kondisi} tumbuh={tumbuh} />
      </div>
      <span className="mb-status-magi">{labelKondisi}</span>
    </div>
  )

  const panggung = (
    <div className={`mb-panggung mb-maggot${naskah && barisKini && !jeda ? ' mb-panggung-zona-dialog' : ''}${fase.startsWith('pilih') ? ' mb-dekor-berhenti' : ''}`} onPointerDown={ketukPanggungDialog}>
      <div className="mb-langit-dekor" aria-hidden="true">
        <div className="mb-matahari-sore" />
        <div className="mb-awan" style={{ top: 34, right: '6%', background: 'rgba(255,255,255,0.75)' }} />
      </div>
      {fase !== 'sampul' && (
        <>
          <PohonSore gaya={{ left: '-8px' }} />
          <PohonSore gaya={{ right: '-8px' }} />
          <div className="mb-pos" aria-hidden="true">
            <div className="mb-pos-atap" />
            <div className="mb-pos-papan">POS MAGGOT</div>
          </div>
          <div
            className={`mb-bak-maggot-besar${kondisi === 'sakit' ? ' mb-sakit' : ''}${tampilPameran ? ' mb-pameran' : ''}`}
            aria-hidden="true"
          />
        </>
      )}
      <div className="mb-tanah" aria-hidden="true" />
      {tampilTumpukan && <div className="mb-tumpukan" aria-hidden="true" />}
      {tampilPameran && <div className="mb-label-baru" aria-hidden="true">MAGGOT PINJAMAN · untuk pameran</div>}
      {tampilKasgot && <div className="mb-kasgot-tumpuk" aria-hidden="true" />}

      {fase === 'sampul' ? (
        <div className="mb-sampul">
          <span className="mb-sampul-bab">Bab 3</span>
          <h1 className="mb-sampul-judul">Rumah Magi</h1>
          <p className="mb-sampul-tugas">Rawat Pos Maggot selama tiga hari.</p>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
            {pernahSelesaiBab && (
            <p style={{ fontWeight: 700, fontSize: 13, margin: '2px 0 8px' }}>
              Kamu sudah pernah menyelesaikan bab ini. Dialog bisa dilewati, mini-game bisa dikejar skor terbaiknya.
            </p>
          )}
          {avatarPemain(true)}
            {magiTokoh}
          </div>
          <button type="button" className="mb-btn-utama" onClick={() => { klik(); keFase('pembuka') }}>
            Mulai
          </button>
          <button type="button" className="mb-btn-kecil" onClick={keluar}>
            Keluar
          </button>
        </div>
      ) : fase === 'hasil' ? (
        <div className="mb-panel" role="status">
          <h2>Bab 3 selesai</h2>
          <p>Inovasi Pos Maggot</p>
          <p className="mb-angka-besar">{inovasiAwal} → {inovasiAkhir}</p>
          <div className="mb-bar-aspek" aria-hidden="true">
            <div className="mb-bar-isi" style={{ width: `${inovasiAkhir}%` }} />
          </div>
          <p>
            Simulasi 3 hari +{pratinjau.skorMiniTerbaik}, keputusanmu {deltaKeputusan >= 0 ? `+${deltaKeputusan}` : deltaKeputusan}.
          </p>
          {keputusan === 'beresin' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">{pratinjau.pinAkhir}</span>
              Pin kenangan nomor {pratinjau.pinAkhir} terpasang. Jadwal setor dan catatan panen membuat Pos Maggot hidup terus.
            </div>
          )}
          {keputusan === 'pintas' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">~</span>
              Maggot pinjaman tampil kinclong untuk pameran. Maggot sendiri tetap menunggu pakan.
            </div>
          )}
          {keputusan === 'nanti' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">~</span>
              Sisa organik menumpuk di pojok dan mulai bau. Magi menunggu.
            </div>
          )}
          {ajak === 'sekutu' ? (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">R</span>
              Mbak Rani jadi sekutumu. Ia memegang catatan panen kasgot.
            </div>
          ) : (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">R</span>
              Mbak Rani menyapa biasa saja. Kamu merawat Magi sendiri kali ini.
            </div>
          )}
          <div className="mb-baris-hasil">
            <span className="mb-ikon-bulat">K</span>
            Kasgot terkumpul {kasgotHasil} genggam. Besok dibawa ke kebun sekolah untuk Bab 4.
          </div>
          <div className="mb-baris-hasil">
            <span className="mb-ikon-bulat">M</span>
            {labelKondisi} dan lebih besar dari tiga hari lalu. Rumahnya terawat.
          </div>
          <div className="mb-baris-hasil">
            <span className="mb-ikon-bulat">K</span>
            {teksHadiahBab(pratinjau)}
          </div>
          {keputusan === 'beresin' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">L</span>
              Lencana kebiasaan nyata terbuka: coba satu cara baru mengurangi sampah minggu ini, lalu ceritakan ke satu teman.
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
                rayakan('#ffd75e', 'Momen Magi diabadikan')
              }}
            >
              {momenDiabadikan ? 'Momen diabadikan: Magi tumbuh lebih besar' : 'Abadikan momen Magi ini'}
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
                <NpcSvg baju={npc.baju} rambut={npc.rambut} kulit={npc.kulit} kerudung={npc.kerudung} tokoh={npc.nama} suasana={npc.nama === 'Pak Plastik' ? (plastik === 'dengar' ? 'senang' : 'sedih') : barisKini?.siapa === npc.nama ? 'senang' : 'biasa'} />
              </div>
              <span className="mb-tokoh-nama">{npc.nama}</span>
            </div>
          ))}
          {avatarPemain()}
          {magiTokoh}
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
            Ajak Mbak Rani
            <small>Ia mengingatkan pakan tercemar dan cek kelembapan.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setAjak('sendiri'); keFase('reaksiAjak') }} onClick={(e) => { if (e.detail === 0) { klik(); setAjak('sendiri'); keFase('reaksiAjak') } }}>
            Rawat sendiri
            <small>Tiga hari kamu yang pegang ember pakannya.{pratinjau.sudahPernahHadiah ? ' Hadiah bab sudah pernah diterima, tidak ada Koin Daun tambahan.' : ` Selesai pertama kali sendiri: +${HADIAH_DAUN_SENDIRI_BAB_BARU} Koin Daun.`}</small>
          </button>
        </div>
      )
    }
    if (fase === 'pilihKeputusan') {
      return (
        <div className="mb-pilihan-baris" role="group" aria-label="Keputusan kunci">
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('beresin'); keFase('langkahBeresin') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('beresin'); keFase('langkahBeresin') } }}>
            Beresin sungguhan
            <small>Buat jadwal setor sisa organik dan catatan panen.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('pintas'); keFase('reaksiKeputusan') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('pintas'); keFase('reaksiKeputusan') } }}>
            Jalan pintas
            <small>Pinjam maggot tempat lain untuk pameran penilaian.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('nanti'); keFase('reaksiKeputusan') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('nanti'); keFase('reaksiKeputusan') } }}>
            Nanti saja
            <small>Biarkan sisa organik menumpuk di pojok.</small>
          </button>
        </div>
      )
    }
    if (fase === 'langkahBeresin') {
      const beres = jadwalSetor !== null && catatanPanen >= 2
      return (
        <div className="mb-langkah">
          <p className="mb-langkah-judul">Langkah ekstra: buat jadwal setor sisa organik dari kantin.</p>
          <div className="mb-hari-baris" role="group" aria-label="Jadwal setor">
            {['Tiap sore', 'Senin dan Kamis', 'Tiap Jumat'].map((jadwal) => (
              <button
                key={jadwal}
                type="button"
                className={`mb-hari${jadwalSetor === jadwal ? ' mb-dipilih' : ''}`}
                aria-pressed={jadwalSetor === jadwal}
                onClick={() => { klik(); setJadwalSetor(jadwal) }}
              >
                {jadwal}
              </button>
            ))}
          </div>
          <p className="mb-langkah-judul">Catat panen kasgot di buku Pos Maggot.</p>
          <button
            type="button"
            className="mb-pilihan"
            disabled={catatanPanen >= 2}
            onClick={() => { klik(); setCatatanPanen((n) => Math.min(2, n + 1)) }}
          >
            {catatanPanen >= 2
              ? `Catatan panen lengkap: ${kasgotHasil} genggam kasgot`
              : `Ketuk untuk mencatat panen (${catatanPanen}/2)`}
            <small>Catatan membuat panen berikutnya bisa direncanakan.</small>
          </button>
          <button
            type="button"
            className="mb-btn-utama"
            disabled={!beres}
            style={{ opacity: beres ? 1 : 0.55 }}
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
            <small>Terima kulit buahnya tanpa membuatnya malu.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setPlastik('ceramah'); keFase('reaksiPlastik') }} onClick={(e) => { if (e.detail === 0) { klik(); setPlastik('ceramah'); keFase('reaksiPlastik') } }}>
            Ceramahi
            <small>Puji sambil menjelaskan kewajiban memilah.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setPlastik('tawa'); keFase('reaksiPlastik') }} onClick={(e) => { if (e.detail === 0) { klik(); setPlastik('tawa'); keFase('reaksiPlastik') } }}>
            Ikut menertawakan
            <small>Godanya karena ketahuan peduli diam-diam.</small>
          </button>
        </div>
      )
    }
    return null
  })()

  const siapBeriMakan = menuTerpilih !== null && porsi !== null && lembap !== null && !perluRawat && !kejadian
  const areaMini = fase === 'mini' && (
    <div className="mb-mini mb-mini-maggot">
      <div className="mb-mini-info">
        <span>Pos Maggot · sore keemasan</span>
        <span className="mb-mini-skor">
          Kasgot {kasgot} genggam{streakSehat >= 2 ? ` · Sehat ${streakSehat} hari beruntun` : ''}
        </span>
      </div>
      <div className="mb-toast" role="status">
        <b>{toast.siapa}: </b>
        {toast.teks}
      </div>

      <div style={{ display: 'flex', justifyContent: 'center' }}>{magiTokoh}</div>

      <div className="mb-meter-baris" aria-label="Kondisi Magi">
        <div className="mb-meter">
          <span className="mb-meter-label">Kesehatan</span>
          <div className="mb-meter-rel">
            <div className="mb-meter-isi mb-meter-sehat" style={{ width: `${sehatPersen}%` }} />
          </div>
          <span>{sehatPersen}%</span>
        </div>
        <div className="mb-meter">
          <span className="mb-meter-label">Kekenyangan</span>
          <div className="mb-meter-rel">
            <div className="mb-meter-isi mb-meter-kenyang" style={{ width: `${kenyangPersen}%` }} />
          </div>
          <span>{kenyangPersen}%</span>
        </div>
        <div className="mb-meter">
          <span className="mb-meter-label">Kasgot</span>
          <div className="mb-meter-rel">
            <div className="mb-meter-isi mb-meter-kasgot" style={{ width: `${Math.min(100, kasgot * 12)}%` }} />
          </div>
          <span>{kasgot}</span>
        </div>
      </div>

      {kejadian && !miniSelesai && (
        <div className="mb-rawat-kartu" role="status">
          <p>
            {kejadian === 'hujan'
              ? 'Hujan sore turun tiba-tiba. Bak Magi bisa kebasahan kalau tidak ditutup.'
              : 'Semut mulai berbaris menuju bak pakan. Mereka juga mau ikut makan.'}
          </p>
          <button
            type="button"
            className="mb-btn-utama"
            onClick={() => {
              const jenis = kejadian
              setKejadian(null)
              setKasgot((k) => k + 1)
              benar(2)
              getarAman(30)
              rayakan('#7fb069', 'Kasgot bonus +1', 50, 45)
              setToast({
                siapa: 'Magi',
                teks:
                  jenis === 'hujan'
                    ? 'Bak tertutup, media tetap lembap pas. Kasgot bonus satu genggam.'
                    : 'Semutnya dialihkan ke kulit buah di luar bak. Kasgot bonus satu genggam.',
              })
            }}
          >
            {kejadian === 'hujan' ? 'Tutup bak dari hujan' : 'Alihkan semut pelan-pelan'}
          </button>
        </div>
      )}
      {miniSelesai ? (
        <div className="mb-panel" style={{ margin: 0 }}>
          <h2>Tiga hari beres</h2>
          <p>
            Skor percobaan ini <b>{skorPercobaan}</b> dari 20. Skor terbaikmu <b>{pratinjau.skorMiniTerbaik}</b>.
          </p>
          <p>
            Kasgot terkumpul {kasgot} genggam. {labelKondisi} dan tumbuh lebih besar.
            Boleh diulang untuk hasil terbaik.
            {streakSehat >= 3
              ? ' Target bonus tercapai: Magi sehat tiga hari beruntun.'
              : ' Target bonus: buat Magi sehat tiga hari beruntun.'}
          </p>
          <div className="mb-panel-aksi">
            <button type="button" className="mb-btn-utama" onClick={() => { klik(); keFase('raniNilai') }}>
              Lanjut
            </button>
            <button type="button" className="mb-btn-biru" onClick={ulangMini}>
              Ulangi simulasi
            </button>
          </div>
        </div>
      ) : perluRawat ? (
        <div className="mb-rawat-kartu" role="status">
          <p>
            Magi sakit karena pakan tercemar. Tidak apa-apa, ini bisa diperbaiki:
            buang pakan tercemar, ganti media, beri air bersih.
          </p>
          <button type="button" className="mb-btn-utama" onClick={rawatMagi}>
            Rawat Magi, ganti media
          </button>
        </div>
      ) : (
        <div className="mb-hari-kartu">
          <div className="mb-hari-judul">
            {rencanaKini.judul}
            <span className="mb-hari-titik-baris" aria-label={`Hari ${hariIdx + 1} dari 3`}>
              {RENCANA.map((r, i) => (
                <span
                  key={r.hari}
                  className={`mb-hari-titik${i < hariSelesai ? ' mb-lewat' : i === hariIdx ? ' mb-aktif' : ''}`}
                />
              ))}
            </span>
          </div>

          <p className="mb-pilih-label">1 · Pilih sisa organik</p>
          <div className="mb-pilih-baris3" role="group" aria-label="Pilih sisa organik">
            {rencanaKini.menu.map((menu) => (
              <button
                key={menu.id}
                type="button"
                className={`mb-pilih-kecil${menuTerpilih?.id === menu.id ? ' mb-dipilih' : ''}`}
                aria-pressed={menuTerpilih?.id === menu.id}
                onClick={() => {
                  klik()
                  setMenuTerpilih(menu)
                  peringatanRani(menu)
                }}
              >
                {menu.nama}
                <small>{menu.kecil}</small>
              </button>
            ))}
          </div>

          <p className="mb-pilih-label">2 · Porsi pakan</p>
          <div className="mb-pilih-baris3" role="group" aria-label="Pilih porsi">
            {PILIHAN_PORSI.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`mb-pilih-kecil${porsi === p.id ? ' mb-dipilih' : ''}`}
                aria-pressed={porsi === p.id}
                onClick={() => { klik(); setPorsi(p.id) }}
              >
                {p.nama}
                <small>{p.kecil}</small>
              </button>
            ))}
          </div>

          <p className="mb-pilih-label">3 · Kelembapan media</p>
          <div className="mb-pilih-baris3" role="group" aria-label="Pilih kelembapan">
            {PILIHAN_LEMBAP.map((l) => (
              <button
                key={l.id}
                type="button"
                className={`mb-pilih-kecil${lembap === l.id ? ' mb-dipilih' : ''}`}
                aria-pressed={lembap === l.id}
                onClick={() => { klik(); setLembap(l.id) }}
              >
                {l.nama}
                <small>{l.kecil}</small>
              </button>
            ))}
          </div>

          <button
            type="button"
            className="mb-btn-utama"
            disabled={!siapBeriMakan}
            style={{ opacity: siapBeriMakan ? 1 : 0.55 }}
            onClick={beriMakan}
          >
            Beri makan Magi
          </button>
          <div className="mb-mini-aksi">
            <button type="button" className="mb-btn-kecil" onClick={ulangMini}>
              Ulangi dari Hari 1
            </button>
          </div>
        </div>
      )}
      <p style={{ color: '#ffe3c2', fontSize: 13, fontWeight: 600, margin: 0, textAlign: 'center' }}>
        Plastik, sabun, dan kimia membuat Magi sakit. Sakit bisa diperbaiki, tanpa hukuman keras.
      </p>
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
          <span className="mb-topbar-judul">Bab 3 · Rumah Magi</span>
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
