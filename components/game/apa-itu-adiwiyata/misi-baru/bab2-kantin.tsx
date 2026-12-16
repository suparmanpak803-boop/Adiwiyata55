'use client'

// Bab 2 cerita baru: Istirahat Chaos (Fase 3).
// Kantin oranye ramai jam istirahat: singgungan Bab 1, ajak Kang Kantin
// atau sendiri, mini-game manajemen waktu antar meja ke 5 bak (ketuk meja,
// ketuk item, ketuk bak; combo; botol dikosongkan dulu; kertas berminyak
// merusak tumpukan kertas bersih), keputusan kunci 3 jalan (kurangi sumber
// wadah-tumbler / label baru isi campur / petugas yang pilah), adegan
// Pak Plastik "Percuma, nanti dicampur lagi di truk" 3 jalan, penutup+hasil.
// Progres pilihan hanya hidup di sesi bab ini. Penyelesaian dikirim sekali
// lewat dispatch SELESAI_BAB_BARU bab 2 saat tombol selesai ditekan.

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
  | 'kangDatang'
  | 'pilihAjak'
  | 'reaksiAjak'
  | 'mini'
  | 'kangNilai'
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
type BakId = 'organik' | 'anorganik' | 'kertas' | 'residu' | 'b3'

const BAK: { id: BakId; nama: string; warna: string }[] = [
  { id: 'organik', nama: 'Organik', warna: '#4d8a4f' },
  { id: 'anorganik', nama: 'Anorganik', warna: '#3b7ea1' },
  { id: 'kertas', nama: 'Kertas', warna: '#c98a2e' },
  { id: 'residu', nama: 'Residu', warna: '#7a7a7a' },
  { id: 'b3', nama: 'B3', warna: '#a13b3b' },
]

// ------------------------------------------------------------- naskah ----
// Balon maksimal 2 baris: tiap baris di bawah ini pendek dengan sengaja.

function naskahPembuka(nama: string, singgungan: string, dimasIkut: boolean): Baris[] {
  const baris: Baris[] = [
    { siapa: 'Grup kelas · Kang Kantin', teks: 'KANTIN CHAOS. Jam istirahat nanti tolong ya.', grup: true },
    { siapa: 'Magi', teks: singgungan },
    { siapa: nama, teks: 'Bel istirahat bunyi. Kantin langsung penuh.' },
    { siapa: 'Magi', teks: 'Lihat baknya. Semua bak isinya sama: campur.' },
  ]
  if (dimasIkut) {
    baris.push({ siapa: 'Dimas', teks: 'Aku bantu antrean di kasir. Kamu urus mejanya ya.' })
  }
  baris.push({ siapa: nama, teks: 'Sampah kotor dan tercampur susah didaur ulang.' })
  return baris
}

function naskahKangDatang(nama: string): Baris[] {
  return [
    { siapa: 'Kang Kantin', teks: 'Aduh, istirahat baru lima menit, meja sudah seperti habis perang gorengan.' },
    { siapa: 'Kang Kantin', teks: 'Anak-anak buru-buru. Sampah ditinggal begitu saja.' },
    { siapa: nama, teks: 'Kang, saya bantu bereskan mejanya ya.' },
    { siapa: 'Kang Kantin', teks: 'Serius? Saya jaga kasir, tidak bisa keliling.' },
    { siapa: 'Magi', teks: 'Enam meja, lima bak, satu bel yang tidak kenal ampun. Gas.' },
  ]
}

function naskahReaksiAjak(ajak: Ajak, nama: string): Baris[] {
  if (ajak === 'sekutu') {
    return [
      { siapa: nama, teks: 'Kang ikut keliling ya. Kasir biar antre sebentar.' },
      { siapa: 'Kang Kantin', teks: 'Oke. Saya tahan nampanmu. Combo-mu aman, gorenganmu jangan jatuh.' },
      { siapa: 'Kang Kantin', teks: 'Sekalian saya tunjukkan bak mana yang paling penuh.' },
    ]
  }
  return [
    { siapa: nama, teks: 'Kang jaga kasir saja. Meja biar saya yang keliling.' },
    { siapa: 'Kang Kantin', teks: 'Yakin? Enam meja itu banyak, lho.' },
    { siapa: 'Magi', teks: 'Sendiri itu cepat. Tapi capeknya juga sendiri.' },
  ]
}

function naskahKangNilai(ajak: Ajak, nama: string): Baris[] {
  const baris: Baris[] = [
    { siapa: 'Kang Kantin', teks: 'Meja bersih. Baknya juga akhirnya tidak campur.' },
    { siapa: nama, teks: 'Tapi besok istirahat, chaos lagi tidak ya?' },
    { siapa: 'Kang Kantin', teks: 'Penilaian tiga minggu lagi. Kantin pasti dilihat penilai.' },
  ]
  if (ajak === 'sekutu') {
    baris.push({ siapa: 'Kang Kantin', teks: 'Kalau cuma hari ini rapi, besok campur lagi.' })
  }
  baris.push({ siapa: 'Magi', teks: 'Pilihannya di kamu. Aku ikut saja.' })
  return baris
}

function naskahReaksiKeputusan(keputusan: Keputusan, ajak: Ajak, nama: string): Baris[] {
  if (keputusan === 'beresin') {
    const baris: Baris[] = [
      { siapa: nama, teks: 'Kita kurangi sampahnya dari sumber: wadah pakai ulang.' },
      { siapa: 'Kang Kantin', teks: 'Ada dispenser isi ulang, anak-anak bawa tumbler sendiri.' },
    ]
    if (ajak === 'sekutu') baris.push({ siapa: 'Kang Kantin', teks: 'Saya ingatkan di kasir tiap ada yang beli minum.' })
    baris.push({ siapa: 'Magi', teks: 'Pin kedua di tasmu. Kantin mulai berubah sungguhan.' })
    return baris
  }
  if (keputusan === 'pintas') {
    const baris: Baris[] = [
      { siapa: nama, teks: 'Pasang label bak yang baru dan besar. Kelihatan rapi.' },
      { siapa: 'Kang Kantin', teks: 'Labelnya bagus. Isi baknya tetap campur, sih.' },
    ]
    if (ajak === 'sekutu') baris.push({ siapa: 'Kang Kantin', teks: 'Penilai lihat label, pulang, campur lagi. Gitu?' })
    baris.push({ siapa: 'Magi', teks: 'Labelnya kinclong. Isinya tetap sedih.' })
    return baris
  }
  return [
    { siapa: nama, teks: 'Nanti saja. Petugas kebersihan yang pilah belakangan.' },
    { siapa: 'Kang Kantin', teks: 'Ya sudah. Besok istirahat, kita lihat saja.' },
    { siapa: 'Magi', teks: 'Kata-kata itu... aku pernah dengar dari seseorang.' },
  ]
}

function naskahPlastikAwal(nama: string): Baris[] {
  return [
    { siapa: 'Pak Plastik', teks: 'Kamu pilah-pilah segala. Buat apa?' },
    { siapa: nama, teks: 'Biar yang bisa didaur ulang tidak ikut kotor.' },
    { siapa: 'Pak Plastik', teks: 'Percuma, nanti dicampur lagi di truk.' },
  ]
}

function naskahReaksiPlastik(plastik: Plastik, nama: string): Baris[] {
  if (plastik === 'dengar') {
    return [
      { siapa: nama, teks: 'Bapak pernah lihat sendiri dicampur di truk?' },
      { siapa: 'Pak Plastik', teks: 'Pernah. Dulu aku pilah rapi, lalu semua naik satu truk.' },
      { siapa: 'Pak Plastik', teks: 'Sejak itu aku berhenti. Buat apa capek-capek.' },
      { siapa: nama, teks: 'Pantas Bapak bilang percuma. Itu memang menyakitkan.' },
      { siapa: 'Pak Plastik', teks: '...Baru kamu yang tanya begitu.' },
    ]
  }
  if (plastik === 'ceramah') {
    return [
      { siapa: nama, teks: 'Memilah itu kewajiban kita. Truk urusan belakangan.' },
      { siapa: 'Pak Plastik', teks: 'Iya, iya. Ceramahmu sama seperti label bak baru itu.' },
      { siapa: 'Pak Plastik', teks: 'Label tidak pernah lihat isi truk, sih.' },
    ]
  }
  return [
    { siapa: nama, teks: 'Haha, iya juga. Dipilah juga percuma, dicampur lagi.' },
    { siapa: 'Pak Plastik', teks: 'Nah. Kamu cepat belajar.' },
    { siapa: 'Magi', teks: 'Kata-kata itu bukan punyamu. Hati-hati.' },
  ]
}

function naskahPenutup(nama: string, keputusan: Keputusan): Baris[] {
  const barisMagi =
    keputusan === 'beresin'
      ? 'Kantin beres sungguhan. Sisa organiknya jangan dibuang begitu saja.'
      : keputusan === 'pintas'
        ? 'Labelnya kinclong, isinya masih campur. Sisa organiknya jangan dibuang begitu saja.'
        : 'Kantinnya belum beres, tumpukannya menunggu petugas. Sisa organiknya tetap jangan dibuang begitu saja.'
  return [
    { siapa: 'Magi', teks: barisMagi },
    { siapa: nama, teks: 'Sisa makanan tadi banyak. Ke mana perginya?' },
    { siapa: 'Grup kelas · Mbak Rani', teks: 'Pos Maggot butuh pakan sore ini. Ada yang bisa bantu?', grup: true },
    { siapa: 'Magi', teks: 'Tuh, rumahku memanggil. Bab berikutnya ke sana.' },
  ]
}

// ------------------------------------------------------- mini-game ----
// Manajemen waktu: 6 meja, ketuk meja untuk mendatangi, ketuk item di
// nampan, lalu ketuk bak tujuan. Avatar bergerak antar meja dan bak.
// Botol plastik harus dikosongkan dulu sebelum masuk Anorganik. Kertas
// berminyak bukan Kertas bersih: memasukkannya ke bak Kertas merusak
// tumpukan kertas bersih yang sudah terkumpul.

interface ItemMeja {
  id: string
  nama: string
  bakBenar: BakId
  perluKosongkan?: boolean
  koreksi: string
}

interface Meja {
  id: string
  nama: string
  item: ItemMeja[]
}

// Klasifikasi sesuai audit: plastik Anorganik, sedotan Residu,
// kertas berminyak bukan Kertas bersih (masuk Residu).
const MEJA: Meja[] = [
  {
    id: 'meja1',
    nama: 'Meja 1',
    item: [
      {
        id: 'botol1',
        nama: 'Botol plastik berisi sisa teh',
        bakBenar: 'anorganik',
        perluKosongkan: true,
        koreksi: 'Botol plastik masuk Anorganik. Plastik daur ulang di sana.',
      },
    ],
  },
  {
    id: 'meja2',
    nama: 'Meja 2',
    item: [
      {
        id: 'kulit-pisang',
        nama: 'Kulit pisang',
        bakBenar: 'organik',
        koreksi: 'Kulit pisang itu organik. Magi suka yang begitu.',
      },
      {
        id: 'sedotan',
        nama: 'Sedotan plastik',
        bakBenar: 'residu',
        koreksi: 'Sedotan itu residu, bukan plastik daur ulang. Kecil, tapi baknya beda.',
      },
    ],
  },
  {
    id: 'meja3',
    nama: 'Meja 3',
    item: [
      {
        id: 'kertas-berminyak',
        nama: 'Kertas bungkus berminyak',
        bakBenar: 'residu',
        koreksi: 'Kertas berminyak bukan kertas bersih. Itu residu, jangan campur ke tumpukan kertas.',
      },
      {
        id: 'kertas-bersih',
        nama: 'Kertas bersih kering',
        bakBenar: 'kertas',
        koreksi: 'Kertas bersih dan kering masuk bak Kertas.',
      },
    ],
  },
  {
    id: 'meja4',
    nama: 'Meja 4',
    item: [
      {
        id: 'kaleng',
        nama: 'Kaleng minuman kosong',
        bakBenar: 'anorganik',
        koreksi: 'Kaleng kosong masuk Anorganik, bareng plastik daur ulang.',
      },
      {
        id: 'baterai',
        nama: 'Baterai bekas',
        bakBenar: 'b3',
        koreksi: 'Baterai itu B3, berbahaya. Bak merah, jangan campur yang lain.',
      },
    ],
  },
  {
    id: 'meja5',
    nama: 'Meja 5',
    item: [
      {
        id: 'sisa-nasi',
        nama: 'Sisa nasi dan sayur',
        bakBenar: 'organik',
        koreksi: 'Sisa nasi itu organik. Nanti jadi pakan di Pos Maggot.',
      },
      {
        id: 'sachet',
        nama: 'Sachet saus',
        bakBenar: 'residu',
        koreksi: 'Sachet itu residu, bukan plastik daur ulang.',
      },
    ],
  },
  {
    id: 'meja6',
    nama: 'Meja 6',
    item: [
      {
        id: 'botol2',
        nama: 'Botol plastik berisi sisa air',
        bakBenar: 'anorganik',
        perluKosongkan: true,
        koreksi: 'Botol plastik masuk Anorganik, sesudah dikosongkan dulu.',
      },
      {
        id: 'tisu-kotor',
        nama: 'Tisu bekas pakai',
        bakBenar: 'residu',
        koreksi: 'Tisu kotor bukan kertas bersih. Itu residu.',
      },
    ],
  },
]

const TOTAL_ITEM = MEJA.reduce((n, m) => n + m.item.length, 0)
const WAKTU_AWAL = 90

/** Skor mini Bab 2: menyelesaikan semua meja dasar 10, combo, ketepatan,
 *  dan sisa waktu menambah sampai 20. Dijepit 10-20. */
function skorMiniBab2(selesai: boolean, comboTerbaik: number, salah: number, sisaWaktu: number): number {
  if (!selesai) return 0
  let skor = 10
  skor += comboTerbaik >= 6 ? 4 : comboTerbaik >= 4 ? 3 : comboTerbaik >= 2 ? 1 : 0
  skor += salah === 0 ? 4 : salah <= 2 ? 2 : salah <= 4 ? 1 : 0
  skor += sisaWaktu >= 35 ? 2 : sisaWaktu >= 15 ? 1 : 0
  return Math.max(10, Math.min(20, skor))
}

// --------------------------------------------------------- visual ----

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

/** Representasi chibi sederhana NPC (bukan kloning wajah orang). */
function NpcSvg({ baju, rambut, kulit = '#f2c79b', celemek = false , tokoh, suasana = 'biasa' }: { baju: string; rambut: string; kulit?: string; celemek?: boolean ; tokoh?: string; suasana?: SuasanaNpc }) {
  return (
    <svg viewBox="0 0 100 132" aria-hidden="true">
      <ellipse cx="50" cy="126" rx="26" ry="5" fill="rgba(20,40,25,0.18)" />
      <rect x="36" y="96" width="11" height="24" rx="5" fill="#33475e" />
      <rect x="53" y="96" width="11" height="24" rx="5" fill="#33475e" />
      <ellipse cx="41" cy="122" rx="9" ry="5" fill="#26301f" />
      <ellipse cx="59" cy="122" rx="9" ry="5" fill="#26301f" />
      <path d="M28 62 Q50 52 72 62 L76 100 Q50 108 24 100 Z" fill={baju} />
      {celemek && <path d="M38 66 L62 66 L66 100 Q50 105 34 100 Z" fill="#fdf6e3" />}
      <rect x="18" y="64" width="11" height="30" rx="5.5" fill={baju} transform="rotate(8 23 64)" />
      <rect x="71" y="64" width="11" height="30" rx="5.5" fill={baju} transform="rotate(-8 76 64)" />
      <circle cx="50" cy="38" r="27" fill={kulit} />
      <path d="M23 38 Q24 10 50 10 Q76 10 77 38 Q64 22 50 24 Q36 22 23 38 Z" fill={rambut} />
      {celemek && <path d="M24 30 Q50 8 76 30 L76 22 Q50 2 24 22 Z" fill="#f2b705" />}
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

function SiswaMini({ baju, jeda }: { baju: string; jeda: string }) {
  return (
    <svg className="mb-siswa-mini" viewBox="0 0 100 132" aria-hidden="true" style={{ animationDelay: jeda }}>
      <rect x="36" y="96" width="11" height="24" rx="5" fill="#33475e" />
      <rect x="53" y="96" width="11" height="24" rx="5" fill="#33475e" />
      <path d="M28 62 Q50 52 72 62 L76 100 Q50 108 24 100 Z" fill={baju} />
      <circle cx="50" cy="38" r="27" fill="#f2c79b" />
      <path d="M23 38 Q24 10 50 10 Q76 10 77 38 Q64 22 50 24 Q36 22 23 38 Z" fill="#26301f" />
      <circle cx="41" cy="40" r="3" fill="#26301f" />
      <circle cx="59" cy="40" r="3" fill="#26301f" />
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

export function Bab2Kantin({ onExit, onSelesai }: { onExit: () => void; onSelesai: () => void }) {
  const { save, dispatch } = useCampaign()
  const [ceritaAwalBab] = useState(() => save.ceritaBaru)
  const nama = save.nickname?.trim() ? save.nickname.trim() : 'Kamu'
  const cerita = save.ceritaBaru
  const dimasIkut = (cerita?.sekutu ?? []).some((x) => x.toLowerCase() === 'dimas')
  const keputusanBab1 = cerita?.pilihan?.['bab1-keputusan']
  const botolBab1 = cerita?.pilihan?.['bab1-botol']
  const singgungan =
    keputusanBab1 === 'beresin'
      ? 'Saringan gerbang bekerja. Sekarang giliran kantin.'
      : keputusanBab1 === 'pintas'
        ? 'Karpet gerbang masih basah dan berbau. Kantin juga chaos.'
        : keputusanBab1 === 'nanti'
          ? 'Sepatumu masih basah dari genangan gerbang. Kantin menunggu.'
          : 'Sesudah gerbang, sekarang kantin yang memanggil.'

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
    (ceritaAwalBab?.babSelesai ?? []).includes(2) || (ceritaAwalBab?.hadiahBab ?? []).includes(2)
  const [riwayat, setRiwayat] = useState<Baris[]>([])
  // Petunjuk lanjut hanya tampil tiga baris pertama dialog sesi ini
  // (pemain ulang tidak perlu diajari lagi), sesudahnya panah saja.
  const [lanjutDialogKe, setLanjutDialogKe] = useState(pernahSelesaiBab ? 3 : 0)
  const sudahDibaca = useRef<Set<string>>(new Set())

  const [ajak, setAjak] = useState<Ajak>('sendiri')
  const [keputusan, setKeputusan] = useState<Keputusan>('nanti')
  const [plastik, setPlastik] = useState<Plastik>('dengar')
  const [langkahBeresin, setLangkahBeresin] = useState<Set<string>>(new Set())

  // mini-game
  const [sisaItem, setSisaItem] = useState<Set<string>>(
    () => new Set(MEJA.flatMap((m) => m.item.map((i) => i.id))),
  )
  const [mejaTerpilih, setMejaTerpilih] = useState<string | null>(null)
  const [itemTerpilih, setItemTerpilih] = useState<ItemMeja | null>(null)
  const [botolKosong, setBotolKosong] = useState<Set<string>>(new Set())
  const [posisi, setPosisi] = useState<{ left: string; top: string }>({ left: '44%', top: '36%' })
  const [waktu, setWaktu] = useState(WAKTU_AWAL)
  const [combo, setCombo] = useState(0)
  const [comboTerbaik, setComboTerbaik] = useState(0)
  const [salahPilah, setSalahPilah] = useState(0)
  const [kertasKotor, setKertasKotor] = useState(false)
  const [isiBak, setIsiBak] = useState<Record<BakId, number>>({
    organik: 0, anorganik: 0, kertas: 0, residu: 0, b3: 0,
  })
  const [toast, setToast] = useState<Baris>({
    siapa: 'Magi',
    teks: 'Ketuk meja untuk mendatangi, ketuk itemnya, lalu ketuk bak tujuan.',
  })
  const [miniSelesai, setMiniSelesai] = useState(false)
  const [skorTerbaik, setSkorTerbaik] = useState(0)
  const [skorPercobaan, setSkorPercobaan] = useState(0)
  const comboDiselamatkan = useRef(false)
  const [tumpahan, setTumpahan] = useState(false)
  const tumpahanSudah = useRef(false)
  const kangSudahBantu = useRef(false)
  const dimasSudahBantu = useRef(false)
  const [momenDiabadikan, setMomenDiabadikan] = useState(false)
  const terkirim = useRef(false)

  const avatarHtml = useMemo(
    () => svgAvatar(save.penampilan, save.jenisKelamin),
    [save.penampilan, save.jenisKelamin],
  )

  const naskah: Baris[] | null = useMemo(() => {
    switch (fase) {
      case 'pembuka': return naskahPembuka(nama, singgungan, dimasIkut)
      case 'kangDatang': return naskahKangDatang(nama)
      case 'reaksiAjak': return naskahReaksiAjak(ajak, nama)
      case 'kangNilai': return naskahKangNilai(ajak, nama)
      case 'reaksiKeputusan': return naskahReaksiKeputusan(keputusan, ajak, nama)
      case 'plastikAwal': return naskahPlastikAwal(nama)
      case 'reaksiPlastik': return naskahReaksiPlastik(plastik, nama)
      case 'penutup': return naskahPenutup(nama, keputusan)
      default: return null
    }
  }, [fase, nama, singgungan, dimasIkut, ajak, keputusan, plastik])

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
      case 'pembuka': keFase('kangDatang'); break
      case 'kangDatang': keFase('pilihAjak'); break
      case 'reaksiAjak': keFase('mini'); break
      case 'kangNilai': keFase('pilihKeputusan'); break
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
  // Waktu istirahat berjalan selama mini-game, berhenti saat jeda.
  // Habis waktu bukan hukuman keras: bonus waktu hilang, main lanjut.
  useEffect(() => {
    if (fase === 'mini' && dimasIkut && waktu === 15 && !dimasSudahBantu.current && !miniSelesai) {
      dimasSudahBantu.current = true
      setWaktu((w) => w + 10)
      setToast({ siapa: 'Dimas', teks: 'Antrean kasir kutahan. Kamu dapat sepuluh detik lagi, gas!' })
      rayakan('#f2b705', '+10 detik dari Dimas', 50, 30)
    }
  }, [fase, dimasIkut, waktu, miniSelesai, rayakan])

  useEffect(() => {
    if (fase !== 'mini' || jeda || miniSelesai || waktu <= 0) return
    const t = setTimeout(() => setWaktu((w) => Math.max(0, w - 1)), 1000)
    return () => clearTimeout(t)
  }, [fase, jeda, miniSelesai, waktu])

  const mejaKini = MEJA.find((m) => m.id === mejaTerpilih) ?? null
  const itemDiMeja = mejaKini ? mejaKini.item.filter((i) => sisaItem.has(i.id)) : []
  const terpilah = TOTAL_ITEM - sisaItem.size

  const posisiMeja = (i: number) => ({
    left: `${6 + (i % 3) * 33}%`,
    top: i < 3 ? '2%' : '46%',
  })

  const ketukMeja = (meja: Meja, i: number) => {
    if (jeda || miniSelesai) return
    klik()
    setMejaTerpilih(meja.id)
    setItemTerpilih(null)
    setPosisi(posisiMeja(i))
    const sisa = meja.item.filter((it) => sisaItem.has(it.id))
    if (sisa.length === 0) {
      setToast({ siapa: 'Magi', teks: `${meja.nama} sudah bersih. Meja lain menunggu.` })
    } else {
      setToast({ siapa: 'Magi', teks: `${meja.nama}: ada ${sisa.map((s) => s.nama.toLowerCase()).join(' dan ')}. Ketuk itemnya.` })
    }
  }

  const ketukItem = (item: ItemMeja) => {
    if (jeda || miniSelesai) return
    klik()
    setItemTerpilih(item)
    if (item.perluKosongkan && !botolKosong.has(item.id)) {
      setToast({ siapa: 'Magi', teks: 'Botolnya masih berisi. Kosongkan dulu di wastafel, baru masuk bak.' })
    } else {
      setToast({ siapa: 'Magi', teks: `${item.nama} di tanganmu. Antar ke bak yang mana?` })
    }
  }

  const kosongkanBotol = () => {
    if (!itemTerpilih || jeda) return
    plop()
    setBotolKosong((s) => new Set(s).add((itemTerpilih as ItemMeja).id))
    setPosisi({ left: '44%', top: '70%' })
    setToast({ siapa: 'Magi', teks: 'Sisa minumannya dibuang ke wastafel. Botol kosong siap dipilah.' })
  }

  const ketukBak = (bak: BakId) => {
    if (!itemTerpilih || jeda || miniSelesai) return
    const item = itemTerpilih
    setPosisi({ left: '44%', top: '70%' })
    if (item.perluKosongkan && !botolKosong.has(item.id)) {
      klik()
      setToast({ siapa: 'Magi', teks: 'Eits, botolnya masih berisi. Kosongkan dulu, baru masuk bak.' })
      return
    }
    if (bak !== item.bakBenar) {
      salah()
      setSalahPilah((n) => n + 1)
      if (item.id === 'kertas-berminyak' && bak === 'kertas') {
        setKertasKotor(true)
        setToast({
          siapa: 'Magi',
          teks: 'Aduh, kertas berminyak merusak tumpukan kertas bersih. Itu residu, bukan kertas bersih.',
        })
      } else {
        setToast({ siapa: 'Magi', teks: item.koreksi })
      }
      if (ajak === 'sekutu' && combo > 0 && !comboDiselamatkan.current) {
        comboDiselamatkan.current = true
        setToast((t) => ({
          siapa: 'Kang Kantin',
          teks: `${t.teks} Tenang, nampannya saya tahan. Combo-mu aman sekali ini.`,
        }))
      } else {
        setCombo(0)
      }
      return
    }
    const comboBaru = combo + 1
    benar(comboBaru)
    if (comboBaru === 3 || comboBaru === 5 || comboBaru === 8) {
      rayakan('#e76f51', `Combo ${comboBaru}!`, 50, 58)
      getarAman(35)
    }
    plop()
    setCombo(comboBaru)
    setComboTerbaik((c) => Math.max(c, comboBaru))
    setIsiBak((isi) => ({ ...isi, [bak]: isi[bak] + 1 }))
    const sisaBaru = new Set(sisaItem)
    sisaBaru.delete(item.id)
    // Kemampuan sekutu terasa nyata: combo 5 membuat Kang Kantin ikut
    // memilah satu item dari meja lain untukmu.
    let bantuanKang = ''
    if (ajak === 'sekutu' && comboBaru >= 5 && !kangSudahBantu.current && sisaBaru.size > 1) {
      kangSudahBantu.current = true
      const itemBantuan = MEJA.flatMap((m) => m.item).find((it) => sisaBaru.has(it.id) && !it.perluKosongkan)
      if (itemBantuan) {
        sisaBaru.delete(itemBantuan.id)
        setIsiBak((isi) => ({ ...isi, [itemBantuan.bakBenar]: isi[itemBantuan.bakBenar] + 1 }))
        bantuanKang = ` Kang ikut memilah ${itemBantuan.nama.toLowerCase()} dari meja sebelah.`
      }
    }
    setSisaItem(sisaBaru)
    setItemTerpilih(null)
    if (sisaBaru.size === 0) {
      const skor = skorMiniBab2(true, Math.max(comboTerbaik, comboBaru), salahPilah, waktu)
      setSkorPercobaan(skor)
      setSkorTerbaik((s) => Math.max(s, skor))
      setMiniSelesai(true)
      setToast({ siapa: nama, teks: 'Semua meja bersih, semua bak tidak campur.' })
      koin()
      getarAman([30, 40, 60])
      rayakan('#ffd75e', 'Kantin beres!')
      return
    }
    const mejaSisa = MEJA.filter((m) => m.item.some((it) => sisaBaru.has(it.id)))
    // Kejadian dadakan: tumpahan es teh di tengah istirahat.
    if (!tumpahanSudah.current && TOTAL_ITEM - sisaBaru.size >= Math.ceil(TOTAL_ITEM / 2)) {
      tumpahanSudah.current = true
      setTumpahan(true)
      guncangAkar()
      getarAman(45)
      setToast({ siapa: 'Magi', teks: 'Es teh tumpah di lantai kantin. Lap dulu, dapat bonus waktu dan combo tetap jalan.' })
      return
    }
    setToast({
      siapa: comboBaru >= 3 ? 'Kang Kantin' : 'Magi',
      teks:
        (comboBaru >= 3
          ? `Combo ${comboBaru}. Cepat sekali. Tinggal ${mejaSisa.length} meja lagi.`
          : `Beres satu. Tinggal ${sisaBaru.size} item di ${mejaSisa.length} meja.`) + bantuanKang,
    })
  }

  const ulangMini = () => {
    klik()
    setSisaItem(new Set(MEJA.flatMap((m) => m.item.map((i) => i.id))))
    setMejaTerpilih(null)
    setItemTerpilih(null)
    setBotolKosong(new Set())
    setPosisi({ left: '44%', top: '36%' })
    setWaktu(ajak === 'sekutu' ? WAKTU_AWAL + 15 : WAKTU_AWAL)
    setCombo(0)
    setComboTerbaik(0)
    setSalahPilah(0)
    setKertasKotor(false)
    setIsiBak({ organik: 0, anorganik: 0, kertas: 0, residu: 0, b3: 0 })
    setMiniSelesai(false)
    setTumpahan(false)
    tumpahanSudah.current = false
    kangSudahBantu.current = false
    dimasSudahBantu.current = false
    comboDiselamatkan.current = false
    setToast({ siapa: 'Magi', teks: 'Sekali lagi. Hasil terbaikmu yang dipakai.' })
  }

  // Ajak Kang Kantin memberi waktu ekstra di percobaan pertama.
  const mulaiMini = () => {
    setWaktu(ajak === 'sekutu' ? WAKTU_AWAL + 15 : WAKTU_AWAL)
  }

  // ---------------------------------------------------------- hasil ----
  const pratinjau = pratinjauHasilBab(ceritaAwalBab, 2, {
    sendiri: ajak === 'sendiri',
    keputusan,
    skorMiniSesi: skorTerbaik,
  })
  const deltaKeputusan = pratinjau.deltaKeputusan
  const sampahAwal = pratinjau.aspekAwal
  const sampahAkhir = pratinjau.aspekAkhir

  const selesaiBab = () => {
    if (terkirim.current) return
    terkirim.current = true
    klik()
    dispatch({
      type: 'SELESAI_BAB_BARU',
      bab: 2,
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
    if (fase === 'reaksiAjak' && idx === naskah.length - 1) mulaiMini()
    lanjutDialog()
  }

  // Konfirmasi keluar hanya bila mini-game sudah dilewati: progres fase
  // sesudahnya belum tersimpan dan akan hilang. Sebelum itu langsung.
  const faseSesudahMini: Fase[] = ['kangNilai', 'pilihKeputusan', 'langkahBeresin', 'reaksiKeputusan', 'plastikAwal', 'pilihPlastik', 'reaksiPlastik', 'penutup', 'hasil']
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
  const tampilLabel = keputusan === 'pintas' && faseAkhir.includes(fase)
  const tampilDispenser = keputusan === 'beresin' && ['langkahBeresin', ...faseAkhir].includes(fase)
  const pinTampil = keputusan === 'beresin' && faseAkhir.includes(fase)

  const npcTampil: { nama: string; baju: string; rambut: string; kulit?: string; celemek?: boolean }[] = (() => {
    switch (fase) {
      case 'pembuka':
        return dimasIkut ? [{ nama: 'Dimas', baju: '#f2b705', rambut: '#26301f' }] : []
      case 'kangDatang':
      case 'pilihAjak':
      case 'reaksiAjak':
      case 'kangNilai':
      case 'pilihKeputusan':
      case 'langkahBeresin':
      case 'reaksiKeputusan':
        return [{ nama: 'Kang Kantin', baju: '#e76f51', rambut: '#26301f', celemek: true }]
      case 'plastikAwal':
      case 'pilihPlastik':
      case 'reaksiPlastik':
        return [{ nama: 'Pak Plastik', baju: '#5a7186', rambut: '#3a3a3a', kulit: '#d9a06b' }]
      case 'penutup':
      case 'hasil':
        return ajak === 'sekutu'
          ? [{ nama: 'Kang Kantin', baju: '#e76f51', rambut: '#26301f', celemek: true }]
          : []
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
        {pinTampil && <span className="mb-pin-tas" aria-label="Pin kenangan kantin">{pratinjau.pinAkhir}</span>}
      </div>
      <span className="mb-tokoh-nama">{nama}</span>
      <DeretPin jumlah={pinTampil ? pratinjau.pinAkhir : (ceritaAwalBab?.pin.length ?? 0)} />
    </div>
  )

  const panggung = (
    <div className={`mb-panggung mb-kantin${naskah && barisKini && !jeda ? ' mb-panggung-zona-dialog' : ''}${fase.startsWith('pilih') ? ' mb-dekor-berhenti' : ''}`} onPointerDown={ketukPanggungDialog}>
      <div className="mb-langit-dekor" aria-hidden="true">
        <div className="mb-lampu-gantung" style={{ left: '16%' }} />
        <div className="mb-lampu-gantung" style={{ left: '50%' }} />
        <div className="mb-lampu-gantung" style={{ left: '84%' }} />
      </div>
      {fase !== 'sampul' && (
        <>
          <div className="mb-spanduk-kantin" aria-hidden="true">KANTIN SMAN 55</div>
          <div className="mb-etalase" aria-hidden="true">
            <span style={{ fontSize: 13, fontWeight: 900, color: '#8c4a2f' }}>roti</span>
            <span style={{ fontSize: 13, fontWeight: 900, color: '#8c4a2f' }}>mie</span>
            <span style={{ fontSize: 13, fontWeight: 900, color: '#8c4a2f' }}>jus</span>
            <span style={{ fontSize: 13, fontWeight: 900, color: '#8c4a2f' }}>donat</span>
          </div>
          <div className="mb-antrean" aria-hidden="true">
            <SiswaMini baju="#2e7fa8" jeda="0s" />
            <SiswaMini baju="#4d8a4f" jeda="0.7s" />
            <SiswaMini baju="#a13b3b" jeda="1.3s" />
            <SiswaMini baju="#f2b705" jeda="0.4s" />
          </div>
        </>
      )}
      <div className="mb-tanah" aria-hidden="true" />
      {tampilTumpukan && <div className="mb-tumpukan" aria-hidden="true" />}
      {tampilLabel && <div className="mb-label-baru" aria-hidden="true">LABEL BARU · isi tetap campur</div>}
      {tampilDispenser && <div className="mb-dispenser" aria-hidden="true" />}

      {fase === 'sampul' ? (
        <div className="mb-sampul">
          <span className="mb-sampul-bab">Bab 2</span>
          <h1 className="mb-sampul-judul">Istirahat Chaos</h1>
          <p className="mb-sampul-tugas">Bereskan meja kantin sebelum istirahat habis.</p>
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
          <h2>Bab 2 selesai</h2>
          <p>Pengelolaan sampah kantin</p>
          <p className="mb-angka-besar">{sampahAwal} → {sampahAkhir}</p>
          <div className="mb-bar-aspek" aria-hidden="true">
            <div className="mb-bar-isi" style={{ width: `${sampahAkhir}%` }} />
          </div>
          <p>
            Mini-game kantin +{pratinjau.skorMiniTerbaik}, keputusanmu {deltaKeputusan >= 0 ? `+${deltaKeputusan}` : deltaKeputusan}.
          </p>
          {keputusan === 'beresin' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">{pratinjau.pinAkhir}</span>
              Pin kenangan nomor {pratinjau.pinAkhir} terpasang. Dispenser isi ulang dan wadah pakai ulang mengurangi sampah dari sumbernya.
            </div>
          )}
          {keputusan === 'pintas' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">~</span>
              Label bak baru kinclong, tetapi isinya tetap campur di dalam.
            </div>
          )}
          {keputusan === 'nanti' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">~</span>
              Tumpukan tercampur menunggu petugas. Besok istirahat, chaos lagi.
            </div>
          )}
          {ajak === 'sekutu' ? (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">K</span>
              Kang Kantin jadi sekutumu. Ia mengingatkan tumbler di kasir.
            </div>
          ) : (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">K</span>
              Kang Kantin menyapa biasa saja. Ia tetap di kasir kali ini.
            </div>
          )}
          <div className="mb-baris-hasil">
            <span className="mb-ikon-bulat">B</span>
            {botolBab1 === 'tinggal'
              ? 'Botol yang dulu ditinggalkan muncul lagi di meja kantin. Magi mengenalinya.'
              : 'Botol Pak Plastik masih di tasmu. Ceritanya belum selesai.'}
          </div>
          <div className="mb-baris-hasil">
            <span className="mb-ikon-bulat">M</span>
            Sisa organik kantin menunggu di Pos Maggot. Rumah Magi bab berikutnya.
          </div>
          <div className="mb-baris-hasil">
            <span className="mb-ikon-bulat">K</span>
            {teksHadiahBab(pratinjau)}
          </div>
          {keputusan === 'beresin' && (
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">L</span>
              Lencana kebiasaan nyata terbuka: pilah sampahmu ke bak yang benar hari ini, dan bawa tumbler sendiri.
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
                rayakan('#ffd75e', 'Momen kantin diabadikan')
              }}
            >
              {momenDiabadikan ? 'Momen diabadikan: antrean pilah pertama' : 'Abadikan momen kantin ini'}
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
                <NpcSvg baju={npc.baju} rambut={npc.rambut} kulit={npc.kulit} celemek={npc.celemek} tokoh={npc.nama} suasana={npc.nama === 'Pak Plastik' ? (plastik === 'dengar' ? 'senang' : 'sedih') : barisKini?.siapa === npc.nama ? 'senang' : 'biasa'} />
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
            onPointerDown={() => {
              if (fase === 'reaksiAjak' && idx === naskah.length - 1) mulaiMini()
              lanjutDialog()
            }}
            onClick={(e) => {
              if (e.detail !== 0) return
              if (fase === 'reaksiAjak' && idx === naskah.length - 1) mulaiMini()
              lanjutDialog()
            }}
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
            Ajak Kang Kantin
            <small>Ia keliling bersamamu, combo tidak gampang putus.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setAjak('sendiri'); keFase('reaksiAjak') }} onClick={(e) => { if (e.detail === 0) { klik(); setAjak('sendiri'); keFase('reaksiAjak') } }}>
            Kerjakan sendiri
            <small>Kang tetap di kasir, kamu keliling sendiri.{pratinjau.sudahPernahHadiah ? ' Hadiah bab sudah pernah diterima, tidak ada Koin Daun tambahan.' : ` Selesai pertama kali sendiri: +${HADIAH_DAUN_SENDIRI_BAB_BARU} Koin Daun.`}</small>
          </button>
        </div>
      )
    }
    if (fase === 'pilihKeputusan') {
      return (
        <div className="mb-pilihan-baris" role="group" aria-label="Keputusan kunci">
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('beresin'); keFase('langkahBeresin') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('beresin'); keFase('langkahBeresin') } }}>
            Beresin sungguhan
            <small>Kurangi sumbernya: wadah pakai ulang dan tumbler.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('pintas'); keFase('reaksiKeputusan') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('pintas'); keFase('reaksiKeputusan') } }}>
            Jalan pintas
            <small>Pasang label bak baru, isi tetap campur.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setKeputusan('nanti'); keFase('reaksiKeputusan') }} onClick={(e) => { if (e.detail === 0) { klik(); setKeputusan('nanti'); keFase('reaksiKeputusan') } }}>
            Nanti saja
            <small>Biar petugas yang memilah belakangan.</small>
          </button>
        </div>
      )
    }
    if (fase === 'langkahBeresin') {
      const langkah = [
        { id: 'dispenser', teks: 'Pasang dispenser isi ulang', kecil: 'Anak-anak isi tumbler, bukan beli botol baru.' },
        { id: 'wadah', teks: 'Sediakan wadah pakai ulang', kecil: 'Makanan tidak lagi dibungkus sekali pakai.' },
        { id: 'kasir', teks: 'Ingatkan tumbler di kasir', kecil: 'Kang Kantin menyapa yang bawa tumbler.' },
      ]
      const beres = langkahBeresin.size >= langkah.length
      return (
        <div className="mb-langkah">
          <p className="mb-langkah-judul">Langkah ekstra: kurangi sampah dari sumbernya. Ketuk ketiganya.</p>
          {langkah.map((l) => {
            const sudah = langkahBeresin.has(l.id)
            return (
              <button
                key={l.id}
                type="button"
                className="mb-pilihan"
                aria-pressed={sudah}
                disabled={sudah}
                onClick={() => { klik(); setLangkahBeresin((s) => new Set(s).add(l.id)) }}
              >
                {sudah ? '✓ ' : ''}{l.teks}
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
            <small>Tanya kenapa ia bilang percuma.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setPlastik('ceramah'); keFase('reaksiPlastik') }} onClick={(e) => { if (e.detail === 0) { klik(); setPlastik('ceramah'); keFase('reaksiPlastik') } }}>
            Ceramahi
            <small>Jelaskan kewajiban memilah sampah.</small>
          </button>
          <button type="button" className="mb-pilihan" onPointerDown={() => { klik(); setPlastik('tawa'); keFase('reaksiPlastik') }} onClick={(e) => { if (e.detail === 0) { klik(); setPlastik('tawa'); keFase('reaksiPlastik') } }}>
            Ikut menertawakan
            <small>Dipilah juga percuma, dicampur lagi di truk.</small>
          </button>
        </div>
      )
    }
    return null
  })()

  const waktuTotal = ajak === 'sekutu' ? WAKTU_AWAL + 15 : WAKTU_AWAL
  const areaMini = fase === 'mini' && (
    <div className="mb-mini mb-mini-kantin">
      <div className="mb-mini-info">
        <span>Kantin jam istirahat</span>
        {combo >= 2 && <span className="mb-combo">Combo {combo}</span>}
        <span className="mb-mini-skor">
          Terpilah {terpilah}/{TOTAL_ITEM} · {waktu} dtk
        </span>
      </div>
      <div className="mb-waktu-bar" aria-hidden="true">
        <div className="mb-waktu-isi" style={{ width: `${Math.max(0, Math.min(100, (waktu / waktuTotal) * 100))}%` }} />
      </div>
      <div className="mb-toast" role="status">
        <b>{toast.siapa}: </b>
        {toast.teks}
        {waktu === 0 && !miniSelesai ? ' Istirahat hampir habis, tetap lanjut ya.' : ''}
      </div>

      <div className="mb-lantai-kantin">
        <div className="mb-meja-baris" role="group" aria-label="Meja kantin">
          {MEJA.map((meja, i) => {
            const sisa = meja.item.filter((it) => sisaItem.has(it.id)).length
            const beres = sisa === 0
            return (
              <button
                key={meja.id}
                type="button"
                className={`mb-meja${mejaTerpilih === meja.id ? ' mb-dipilih' : ''}${beres ? ' mb-beres' : ''}`}
                aria-label={`${meja.nama}${beres ? ' sudah bersih' : `, ${sisa} item belum dipilah`}. Ketuk untuk mendatangi.`}
                onClick={() => ketukMeja(meja, i)}
              >
                <span className="mb-meja-isi" aria-hidden="true">{beres ? '✓' : '▭'}</span>
                {meja.nama}
                <span>{beres ? 'bersih' : `${sisa} item`}</span>
              </button>
            )
          })}
        </div>
        <div
          className="mb-avatar-bergerak"
          style={{ left: posisi.left, top: posisi.top }}
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: avatarHtml }}
        />
      </div>

      {tumpahan && !miniSelesai && (
        <div className="mb-mini-aksi">
          <button
            type="button"
            className="mb-btn-utama"
            onClick={() => {
              setTumpahan(false)
              setWaktu((w) => w + 5)
              setCombo((c) => c + 1)
              setComboTerbaik((c) => Math.max(c, combo + 1))
              benar(combo + 1)
              getarAman(30)
              rayakan('#7ec8e8', 'Tumpahan beres, +5 detik', 50, 55)
              setToast({ siapa: 'Kang Kantin', teks: 'Lantai kering lagi. Bonus lima detik, lanjut memilah.' })
            }}
          >
            Lap tumpahan es teh
          </button>
        </div>
      )}
      {miniSelesai ? (
        <div className="mb-panel" style={{ margin: 0 }}>
          <h2>Kantin beres</h2>
          <p>
            Skor percobaan ini <b>{skorPercobaan}</b> dari 20. Skor terbaikmu <b>{pratinjau.skorMiniTerbaik}</b>.
          </p>
          <p>
            Combo terbaik {comboTerbaik}, salah pilah {salahPilah} kali, sisa waktu {waktu} detik.
            Boleh diulang untuk hasil terbaik.
            {comboTerbaik >= 6
              ? ' Target bonus combo 6 tercapai, nampanmu tidak pernah berhenti.'
              : ' Target bonus: kejar combo 6 tanpa putus.'}
          </p>
          <div className="mb-panel-aksi">
            <button type="button" className="mb-btn-utama" onClick={() => { klik(); keFase('kangNilai') }}>
              Lanjut
            </button>
            <button type="button" className="mb-btn-biru" onClick={ulangMini}>
              Ulangi mini-game
            </button>
          </div>
        </div>
      ) : (
        <>
          {mejaKini && (
            <div className="mb-nampan">
              <p className="mb-nampan-judul">
                {itemDiMeja.length > 0 ? `Nampan ${mejaKini.nama} — ketuk itemnya` : `${mejaKini.nama} sudah bersih`}
              </p>
              <div className="mb-item-baris">
                {itemDiMeja.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`mb-item-chip${itemTerpilih?.id === item.id ? ' mb-dipilih' : ''}`}
                    aria-pressed={itemTerpilih?.id === item.id}
                    onClick={() => ketukItem(item)}
                  >
                    {item.nama}
                    {item.perluKosongkan && botolKosong.has(item.id) ? ' (sudah kosong)' : ''}
                  </button>
                ))}
              </div>
              {itemTerpilih?.perluKosongkan && !botolKosong.has(itemTerpilih.id) && (
                <button
                  type="button"
                  className="mb-btn-biru"
                  style={{ marginTop: 10, width: '100%' }}
                  onClick={kosongkanBotol}
                >
                  Kosongkan botol di wastafel dulu
                </button>
              )}
            </div>
          )}
          <div className="mb-tumpukan-kertas" role="status">
            <span className={`mb-kertas-lembar${kertasKotor ? ' mb-kotor' : ''}`} aria-hidden="true" />
            {kertasKotor
              ? 'Tumpukan kertas bersih rusak kena kertas berminyak. Kertas berminyak itu residu.'
              : 'Tumpukan kertas bersih terjaga. Jauhkan kertas berminyak dari bak Kertas.'}
          </div>
          <div className="mb-bak-baris" role="group" aria-label="Pilih bak tujuan">
            {BAK.map((bak) => (
              <button
                key={bak.id}
                type="button"
                className="mb-bak"
                style={{ background: bak.warna }}
                aria-label={`Bak ${bak.nama}, sudah berisi ${isiBak[bak.id]} item`}
                onClick={() => ketukBak(bak.id)}
              >
                <IkonBak id={bak.id} kelas="mb-bak-ikon" />
                {bak.nama}
                <span className="mb-bak-isi">{isiBak[bak.id]} item</span>
              </button>
            ))}
          </div>
          <div className="mb-mini-aksi">
            <button type="button" className="mb-btn-kecil" onClick={ulangMini}>
              Ulangi dari awal
            </button>
          </div>
          <p style={{ color: '#ffe3c2', fontSize: 13, fontWeight: 600, margin: 0, textAlign: 'center' }}>
            Ketuk meja, ketuk item, lalu ketuk bak tujuan. Pilah beruntun tanpa salah untuk combo.
          </p>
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
          <span className="mb-topbar-judul">Bab 2 · Istirahat Chaos</span>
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
