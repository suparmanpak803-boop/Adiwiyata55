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
import { klik, plop } from '../suara'
import { useSuaraDialog } from '../suara-dialog'
import './misi-baru.css'
import './bab6-tambahan.css'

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
      { siapa: 'Pak Plastik', teks: 'Pelan-pelan. Kali ini aku tidak sendirian.' },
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

function NpcSvg({ baju, rambut, kulit = '#f2c79b' }: { baju: string; rambut: string; kulit?: string }) {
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
      <path d="M23 38 Q24 10 50 10 Q76 10 77 38 Q64 22 50 24 Q36 22 23 38 Z" fill={rambut} />
      <circle cx="41" cy="40" r="3" fill="#26301f" />
      <circle cx="59" cy="40" r="3" fill="#26301f" />
      <path d="M44 50 Q50 55 56 50" stroke="#8a5a3b" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="33" cy="47" r="4" fill="#f4a9a0" opacity="0.65" />
      <circle cx="67" cy="47" r="4" fill="#f4a9a0" opacity="0.65" />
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
          { siapa: 'Magi', teks: 'Dulu di sini banjir dan ada yang ditertawakan.' },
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
        { siapa: 'Magi', teks: 'Jam istirahat memang chaos. Pelan-pelan bisa rapi.' },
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

export function HariPenilaian({ onExit, onSelesai }: { onExit: () => void; onSelesai: () => void }) {
  const { save, dispatch } = useCampaign()
  const nama = save.nickname?.trim() ? save.nickname.trim() : 'Kamu'
  const cerita = useMemo(() => bacaCerita(save), [save])

  const [fase, setFase] = useState<FasePenilaian>('sampul')
  const [lokasiIdx, setLokasiIdx] = useState(0)
  const [idx, setIdx] = useState(0)
  const [jeda, setJeda] = useState(false)
  const terkirim = useRef(false)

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
  }, [fase, dispatch])

  const lanjutDialog = useCallback(() => {
    if (!naskah) return
    klik()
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

  const keluar = () => {
    klik()
    onExit()
  }

  const avatarPemain = (besar = false) => (
    <div className="mb-tokoh">
      <div className={`mb-avatar-wadah${besar ? ' mb-avatar-besar' : ''}`}>
        <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: avatarHtml }} style={{ width: '100%', height: '100%' }} />
        {cerita.pin.length > 0 && (
          <span className="mb-pin-tas" aria-label={`${cerita.pin.length} pin kenangan`}>{cerita.pin.length}</span>
        )}
      </div>
      <span className="mb-tokoh-nama">{nama}</span>
    </div>
  )

  const tokohBaris = (tampilPlastik: boolean) => (
    <div className="mb-tokoh-baris">
      <div className="mb-tokoh">
        <div className="mb-npc-wadah">
          <NpcSvg baju="#7a4a8c" rambut="#3a3a3a" />
        </div>
        <span className="mb-tokoh-nama">Penilai</span>
      </div>
      {tampilPlastik && cerita.hatiPlastik >= 4 && (
        <div className="mb-tokoh">
          <div className="mb-npc-wadah">
            <NpcSvg baju="#5a7186" rambut="#3a3a3a" kulit="#d9a06b" />
          </div>
          <span className="mb-tokoh-nama">Pak Plastik</span>
        </div>
      )}
      {avatarPemain()}
      <div className="mb-tokoh">
        <div className="mb-npc-wadah" style={{ width: 62, height: 84 }}>
          <MagiBerubahSvg inovasi={cerita.aspek.inovasi} />
        </div>
        <span className="mb-tokoh-nama">Magi</span>
      </div>
    </div>
  )

  return (
    <div className="mb-root">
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
        <div className="mb-panggung mb-cerah">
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
            <button type="button" className="mb-btn-kecil" onClick={keluar}>
              Keluar
            </button>
          </div>
        </div>
      )}

      {(fase === 'keliling' || fase === 'epilog') && barisKini && (
        <>
          <div className="mb-panggung mb-cerah">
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
          </div>
          <div className="mb-dialog-wadah">
            <button
              type="button"
              className="mb-dialog"
              onClick={lanjutDialog}
              aria-label={`Dialog ${barisKini.siapa}. Ketuk untuk lanjut.`}
            >
              <span className="mb-dialog-nama">{barisKini.siapa}</span>
              <p className="mb-dialog-teks">{barisKini.teks}</p>
              <span className="mb-dialog-lanjut">
                <span>Ketuk, Enter, atau Spasi untuk lanjut</span>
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
                className="mb-btn-utama"
                onClick={() => { klik(); onSelesai() }}
              >
                Selesai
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
              <button type="button" className="mb-btn-utama" onClick={() => { klik(); setJeda(false) }}>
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
    <div className="mb-root">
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
