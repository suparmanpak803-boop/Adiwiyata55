'use client'

// Delapan misi tambahan cerita baru (Fase 3, Bagian D). Masing-masing
// mekanik berbeda, ringkas 3-5 menit, dengan sampul, satu baris tugas,
// tombol Jeda dan Keluar. Penyelesaian dikirim sekali lewat dispatch
// kontrak pekerja inti SELESAI_MISI_TAMBAHAN_BARU {misi:id} saat tombol
// Selesai ditekan, pola Bab 1. Id persis: pensi, bank-sampah, gang,
// warung, dapur, hoaks, barang-berbahaya, perjalanan-botol.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { svgAvatar } from '@/lib/apa-itu-adiwiyata/avatar-svg'
import { HADIAH_KOIN_MISI_TAMBAHAN_BARU } from '@/lib/apa-itu-adiwiyata/misi-baru/cerita-baru'
import { klik, plop } from '../suara'
import { useSuaraDialog } from '../suara-dialog'
import './misi-baru.css'
import './bab6-tambahan.css'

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

function MagiSvg() {
  return (
    <svg viewBox="0 0 100 110" aria-hidden="true">
      <ellipse cx="50" cy="102" rx="24" ry="5" fill="rgba(20,40,25,0.18)" />
      <path d="M50 14 Q82 34 80 68 Q78 98 50 98 Q22 98 20 68 Q18 34 50 14 Z" fill="#7fb069" />
      <path d="M50 14 Q44 2 32 0 Q38 14 50 14 Q56 0 68 0 Q62 14 50 14 Z" fill="#4d8a4f" />
      <circle cx="39" cy="56" r="4.5" fill="#26301f" />
      <circle cx="61" cy="56" r="4.5" fill="#26301f" />
      <circle cx="40.5" cy="54.5" r="1.5" fill="#fff" />
      <circle cx="62.5" cy="54.5" r="1.5" fill="#fff" />
      <path d="M42 70 Q50 77 58 70" stroke="#2f5c33" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="30" cy="66" r="5" fill="#f4a9a0" opacity="0.7" />
      <circle cx="70" cy="66" r="5" fill="#f4a9a0" opacity="0.7" />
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

function MainPensi({ onBeres }: { onBeres: (hasil: string, tingkat?: TingkatHasil) => void }) {
  const [bekalDipilih, setBekalDipilih] = useState<BekalPensi>('bak')
  const [tata, setTata] = useState<Record<string, BekalPensi[]>>({})
  const [gelombang, setGelombang] = useState(0)
  const [tertahan, setTertahan] = useState(0)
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
    if (gelombang > 0) return
    klik()
    const isi = tata[titikId] ?? []
    if (isi.includes(bekalDipilih)) {
      setTata({ ...tata, [titikId]: isi.filter((b) => b !== bekalDipilih) })
      return
    }
    if (sisaBekal(bekalDipilih) <= 0) {
      setToast({ siapa: 'Magi', teks: 'Bekal itu sudah habis. Ketuk titik yang sudah terisi untuk memindahkannya.' })
      return
    }
    setTata({ ...tata, [titikId]: [...isi, bekalDipilih] })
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
        teks: `Gelombang ${g} lewat. Tertahan sejauh ini ${totalTahan} sampah. Penonton berikutnya datang.`,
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
              className={`mb-titik${isi.length > 0 ? ' mb-terisi' : ''}`}
              onClick={() => ketukTitik(titik.id)}
              aria-label={`${titik.nama}. ${isi.length ? `Terisi ${isi.map((b) => BEKAL_PENSI.find((x) => x.id === b)?.nama).join(', ')}` : 'Masih kosong'}`}
            >
              {titik.nama}
              <small>{titik.rawan}</small>
              <small>
                {isi.length
                  ? isi.map((b) => BEKAL_PENSI.find((x) => x.id === b)?.nama).join(' + ')
                  : 'Belum dijaga'}
              </small>
            </button>
          )
        })}
      </div>
      {gelombang === 0 ? (
        <>
          <div className="mb-token-baris" role="group" aria-label="Bekal pertahanan">
            {BEKAL_PENSI.map((bekal) => (
              <button
                key={bekal.id}
                type="button"
                className={`mb-token${bekalDipilih === bekal.id ? ' mb-dipilih' : ''}`}
                aria-pressed={bekalDipilih === bekal.id}
                onClick={() => { klik(); setBekalDipilih(bekal.id) }}
              >
                {bekal.nama} (sisa {sisaBekal(bekal.id)})
              </button>
            ))}
          </div>
          <p className="mb-main-petunjuk">
            {BEKAL_PENSI.find((b) => b.id === bekalDipilih)?.guna}. Titik isi ulang paling
            berguna di stan makanan. Relawan dan bak saling melengkapi.
          </p>
          <div className="mb-aksi-baris">
            <button type="button" className="mb-btn-utama" disabled={!semuaTertata} onClick={jalanGelombang}>
              {semuaTertata ? 'Mulai pensi, gelombang 1' : 'Tata semua bekal dulu'}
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
          <div className="mb-aksi-baris">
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
]

function MainBankSampah({ onBeres }: { onBeres: (hasil: string, tingkat?: TingkatHasil) => void }) {
  const [idx, setIdx] = useState(0)
  const [diperiksa, setDiperiksa] = useState(false)
  const [totalKg, setTotalKg] = useState(0)
  const [benar, setBenar] = useState(0)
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
    if (tepat) plop(); else klik()
    if (idx >= SETORAN.length - 1) {
      const tingkat: TingkatHasil = benarBaru >= 7 ? 'baik' : benarBaru >= 4 ? 'sedang' : 'buruk'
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
        <p className="mb-loket-nama">{kini.nama}</p>
        <p className="mb-loket-info">
          Setoran {idx + 1} dari {SETORAN.length} · Tertimbang sejauh ini {totalKg} kg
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
        <div className="mb-aksi-baris">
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
    id: 'percuma',
    nama: 'Mas Dedi',
    keluhan: 'Percuma dipilah, ujungnya dicampur lagi di truk.',
    alasanBenar: 'Yang terpilah dijemput bank sampah, tidak ikut truk campur.',
    alasanLain: ['Percaya saja, pasti ada gunanya.', 'Semua gang lain sudah memilah, masa kita tidak.'],
  },
]

function MainGang({ onBeres }: { onBeres: (hasil: string) => void }) {
  const [idx, setIdx] = useState(0)
  const [salah, setSalah] = useState<Set<string>>(new Set())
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
      klik()
      setSalah(new Set(salah).add(alasan))
      setToast({ siapa: warga.nama, teks: 'Alasan itu tidak menjawab keluhanku.' })
      return
    }
    plop()
    if (idx >= WARGA_GANG.length - 1) {
      onBeres('Tiga warga gang mau mulai memilah. Masing-masing karena alasan yang nyambung dengan hidupnya.')
      return
    }
    setIdx(idx + 1)
    setSalah(new Set())
    setToast({ siapa: warga.nama, teks: 'Nah, kalau begitu saya mau coba.' })
  }

  return (
    <>
      <Toast baris={toast} />
      <div className="mb-loket">
        <p className="mb-loket-nama">{warga.nama}</p>
        <p className="mb-loket-info">&ldquo;{warga.keluhan}&rdquo;</p>
        <p className="mb-loket-info">Warga {idx + 1} dari {WARGA_GANG.length}</p>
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

function MainWarung({ onBeres }: { onBeres: (hasil: string) => void }) {
  const [dipilih, setDipilih] = useState<Set<string>>(new Set())
  const plastikMentah = OPSI_WARUNG.filter((o) => dipilih.has(o.id)).reduce((a, o) => a + o.plastik, 0)
  // Perubahan saling tumpang tindih (satu pembeli bisa kena beberapa
  // perubahan), jadi pengurangannya dijepit di 100 persen.
  const plastik = Math.min(100, plastikMentah)
  const untung = OPSI_WARUNG.filter((o) => dipilih.has(o.id)).reduce((a, o) => a + o.untung, 0)
  const cukup = plastik >= TARGET_PLASTIK && untung >= 0

  const alih = (id: string) => {
    klik()
    const baru = new Set(dipilih)
    if (baru.has(id)) baru.delete(id); else baru.add(id)
    setDipilih(baru)
  }

  return (
    <>
      <Toast
        baris={{
          siapa: 'Bu Sari',
          teks: `Kurangi kemasan plastik minimal ${TARGET_PLASTIK}%, tapi warung Ibu jangan sampai rugi.`,
        }}
      />
      <div className="mb-meter-wadah">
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
      <div className="mb-kartu-baris" role="group" aria-label="Pilihan perubahan warung">
        {OPSI_WARUNG.map((opsi) => (
          <button
            key={opsi.id}
            type="button"
            className={`mb-kartu${dipilih.has(opsi.id) ? ' mb-dipilih' : ''}`}
            aria-pressed={dipilih.has(opsi.id)}
            onClick={() => alih(opsi.id)}
          >
            {opsi.nama}
            <small>
              Plastik -{opsi.plastik}% · Untung {opsi.untung >= 0 ? `+Rp${opsi.untung} ribu` : `-Rp${Math.abs(opsi.untung)} ribu`} per minggu. {opsi.catatan}
            </small>
          </button>
        ))}
      </div>
      <div className="mb-aksi-baris">
        <button
          type="button"
          className="mb-btn-utama"
          disabled={!cukup}
          onClick={() => {
            plop()
            onBeres(`Kemasan plastik Warung Bu Sari berkurang ${plastik}% dan untungnya ${untung > 0 ? `naik Rp${untung} ribu per minggu` : 'tetap, tidak turun'}. Bu Sari mau melanjutkan.`)
          }}
        >
          {cukup ? 'Terapkan di warung' : plastik < TARGET_PLASTIK ? 'Plastiknya belum cukup berkurang' : 'Warungnya masih rugi'}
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

function MainDapur({ onBeres }: { onBeres: (hasil: string) => void }) {
  const [tahap, setTahap] = useState<'pilah' | 'air'>('pilah')
  const [idx, setIdx] = useState(0)
  const [ketemu, setKetemu] = useState<Set<string>>(new Set())
  const [sudahDicek, setSudahDicek] = useState<Set<string>>(new Set())
  const [toast, setToast] = useState<Baris>({
    siapa: 'Ibu',
    teks: 'Bantu Ibu memilah sampah dapur ini ya. Satu per satu.',
  })
  const item = ITEM_DAPUR[idx]

  const pilihBak = (bak: string) => {
    if (!item) return
    if (bak !== item.bak) {
      klik()
      setToast({
        siapa: 'Magi',
        teks:
          item.id === 'sachet'
            ? 'Sachet itu residu, bukan plastik daur ulang. Kecil, tapi baknya beda.'
            : `${item.nama} bukan masuk ${bak}. Coba ingat-ingat lagi.`,
      })
      return
    }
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
      setToast({ siapa: 'Magi', teks: `${titik.nama} itu bukan boros. Malah bagus.` })
      return
    }
    const baru = new Set(ketemu).add(titik.id)
    setKetemu(baru)
    plop()
    if (baru.size >= BOROS_AIR.filter((b) => b.boros).length) {
      onBeres('Sampah dapur terpilah ke lima bak dan tiga sumber boros air ketemu: keran menetes, selang bocor, pelampung tandon macet.')
      return
    }
    setToast({ siapa: 'Ibu', teks: `Ketemu: ${titik.nama.toLowerCase()}. Masih ada yang lain.` })
  }

  if (tahap === 'pilah' && item) {
    return (
      <>
        <Toast baris={toast} />
        <div className="mb-loket">
          <p className="mb-loket-nama">{item.nama}</p>
          <p className="mb-loket-info">Item {idx + 1} dari {ITEM_DAPUR.length}. Masuk bak mana?</p>
        </div>
        <div className="mb-token-baris" role="group" aria-label="Pilih bak">
          {BAK_DAPUR.map((bak) => (
            <button key={bak} type="button" className="mb-token" onClick={() => pilihBak(bak)}>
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
            className={`mb-titik${ketemu.has(titik.id) ? ' mb-ketemu' : sudahDicek.has(titik.id) ? ' mb-terisi' : ''}`}
            disabled={sudahDicek.has(titik.id)}
            onClick={() => ketukTitikAir(titik)}
          >
            {titik.nama}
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

function MainHoaks({ onBeres }: { onBeres: (hasil: string) => void }) {
  const [dicek, setDicek] = useState<Set<string>>(new Set())
  const [salah, setSalah] = useState<Set<string>>(new Set())
  const [toast, setToast] = useState<Baris>({
    siapa: 'Magi',
    teks: 'Jangan langsung percaya, jangan langsung menolak. Cek dulu tiga hal ini.',
  })
  const semuaDicek = dicek.size >= SUMBER_HOAKS.length

  const cek = (sumber: (typeof SUMBER_HOAKS)[number]) => {
    if (dicek.has(sumber.id)) return
    klik()
    setDicek(new Set(dicek).add(sumber.id))
    setToast({ siapa: 'Hasil cek', teks: sumber.hasil })
  }

  const jawab = (jawaban: (typeof JAWABAN_HOAKS)[number]) => {
    if (!jawaban.benar) {
      klik()
      setSalah(new Set(salah).add(jawaban.id))
      setToast({ siapa: 'Magi', teks: jawaban.reaksi.replace('Magi: ', '') })
      return
    }
    plop()
    onBeres('Grup kelas menerima jawaban jujur: foto itu lama, dan sampah terpilah memang bisa tercampur lagi. Sekarang mereka tahu cara mengecek.')
  }

  return (
    <>
      <div className="mb-chat" aria-label="Grup kelas">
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
      <Toast baris={toast} />
      <div className="mb-kartu-baris" role="group" aria-label="Langkah cek fakta">
        {SUMBER_HOAKS.map((sumber) => (
          <button
            key={sumber.id}
            type="button"
            className={`mb-kartu${dicek.has(sumber.id) ? ' mb-benar' : ''}`}
            disabled={dicek.has(sumber.id)}
            onClick={() => cek(sumber)}
          >
            {dicek.has(sumber.id) ? 'Sudah dicek: ' : ''}{sumber.nama}
            {dicek.has(sumber.id) && <small>{sumber.hasil}</small>}
          </button>
        ))}
      </div>
      {semuaDicek && (
        <>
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

function MainBarangBerbahaya({ onBeres }: { onBeres: (hasil: string) => void }) {
  const [dibuka, setDibuka] = useState<Set<string>>(new Set())
  const [masukB3, setMasukB3] = useState<Set<string>>(new Set())
  const [toast, setToast] = useState<Baris>({
    siapa: 'Magi',
    teks: 'Empat barang berbahaya tersembunyi. Ketuk tempat untuk mencari.',
  })
  const totalBerbahaya = TEMPAT_CARI.filter((t) => t.berbahaya).length
  const ketemu = TEMPAT_CARI.filter((t) => t.berbahaya && dibuka.has(t.id))

  const ketuk = (tempat: (typeof TEMPAT_CARI)[number]) => {
    if (!dibuka.has(tempat.id)) {
      klik()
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
        onBeres('Baterai bekas, lampu neon bekas, obat kedaluwarsa, dan kaleng semprot kosong sudah masuk bak B3. Tidak ada yang tercampur sampah biasa.')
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
      </p>
      <div className="mb-grid-2" role="group" aria-label="Tempat pencarian">
        {TEMPAT_CARI.map((tempat) => {
          const terbuka = dibuka.has(tempat.id)
          const diB3 = masukB3.has(tempat.id)
          return (
            <button
              key={tempat.id}
              type="button"
              className={`mb-titik${diB3 ? ' mb-terisi' : terbuka && tempat.berbahaya ? ' mb-ketemu' : ''}`}
              onClick={() => ketuk(tempat)}
              aria-label={`${tempat.nama}${terbuka ? `: ${tempat.isi}` : ''}${diB3 ? ', sudah di bak B3' : ''}`}
            >
              {tempat.nama}
              <small>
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

function MainPerjalananBotol({ onBeres }: { onBeres: (hasil: string) => void }) {
  const [tahap, setTahap] = useState<'pilih' | 'urut' | 'residu' | 'banding'>('pilih')
  const [pilihanAwal, setPilihanAwal] = useState<'anorganik' | 'residu'>('anorganik')
  const [terurut, setTerurut] = useState<string[]>([])
  const [salah, setSalah] = useState<string | null>(null)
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
      klik()
      setSalah(id)
      setToast({ siapa: 'Magi', teks: 'Belum sampai situ. Botolnya harus melewati langkah sebelumnya dulu.' })
      return
    }
    plop()
    setSalah(null)
    const baru = [...terurut, id]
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
        <div className="mb-loket">
          <p className="mb-loket-nama">Botol plastik kosong di tanganmu</p>
          <p className="mb-loket-info">Nasibnya ditentukan bak pertama yang ia masuki.</p>
        </div>
        <div className="mb-kartu-baris" role="group" aria-label="Pilih jalan botol">
          <button
            type="button"
            className="mb-kartu"
            onClick={() => { klik(); setPilihanAwal('anorganik'); setTahap('urut') }}
          >
            Masukkan ke bak Anorganik, bersih dan kosong
            <small>Susun urutan perjalanannya sampai jadi botol baru.</small>
          </button>
          <button
            type="button"
            className="mb-kartu"
            onClick={() => { klik(); setPilihanAwal('residu'); setTahap('residu') }}
          >
            Buang tercampur sisa makanan ke bak Residu
            <small>Lihat nasibnya bila botol itu jadi residu.</small>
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
        </p>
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
                {langkah.teks}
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

export function MisiTambahanBaru({
  misiId,
  onExit,
  onSelesai,
}: {
  misiId: MisiTambahanId
  onExit: () => void
  onSelesai: () => void
}) {
  const { save, dispatch } = useCampaign()
  const nama = save.nickname?.trim() ? save.nickname.trim() : 'Kamu'
  const info = INFO[misiId]

  const [fase, setFase] = useState<Fase>('sampul')
  const [idx, setIdx] = useState(0)
  const [jeda, setJeda] = useState(false)
  const [hasil, setHasil] = useState('')
  const [tingkat, setTingkat] = useState<TingkatHasil>('baik')
  const [sudahPernahHadiah] = useState(
    () => (save.ceritaBaru?.misiTambahanSelesai ?? []).includes(misiId),
  )
  const terkirim = useRef(false)

  const avatarHtml = useMemo(
    () => svgAvatar(save.penampilan, save.jenisKelamin),
    [save.penampilan, save.jenisKelamin],
  )
  const naskahPenutup = useMemo(() => info.penutup(nama, tingkat), [info, nama, tingkat])
  const barisKini = fase === 'penutup' ? naskahPenutup[Math.min(idx, naskahPenutup.length - 1)] : null
  useSuaraDialog(
    !jeda && barisKini ? `penutup:${idx}` : null,
    barisKini?.siapa ?? '',
    barisKini?.teks ?? null,
    !save.muted && save.suaraDialog !== false,
    save.volumeEfek,
  )

  const beresMain = useCallback((teksHasil: string, tingkatHasil: TingkatHasil = 'baik') => {
    setHasil(teksHasil)
    setTingkat(tingkatHasil)
    setIdx(0)
    setFase('penutup')
  }, [])

  const lanjutDialog = useCallback(() => {
    klik()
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
    dispatch({ type: 'SELESAI_MISI_TAMBAHAN_BARU', misi: misiId })
    onSelesai()
  }

  const keluar = () => {
    klik()
    onExit()
  }

  const avatarPemain = (besar = false) => (
    <div className="mb-tokoh">
      <div className={`mb-avatar-wadah${besar ? ' mb-avatar-besar' : ''}`}>
        <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: avatarHtml }} style={{ width: '100%', height: '100%' }} />
      </div>
      <span className="mb-tokoh-nama">{nama}</span>
    </div>
  )

  const isiMain = (() => {
    switch (misiId) {
      case 'pensi': return <MainPensi onBeres={beresMain} />
      case 'bank-sampah': return <MainBankSampah onBeres={beresMain} />
      case 'gang': return <MainGang onBeres={beresMain} />
      case 'warung': return <MainWarung onBeres={beresMain} />
      case 'dapur': return <MainDapur onBeres={beresMain} />
      case 'hoaks': return <MainHoaks onBeres={beresMain} />
      case 'barang-berbahaya': return <MainBarangBerbahaya onBeres={beresMain} />
      case 'perjalanan-botol': return <MainPerjalananBotol onBeres={beresMain} />
      default: return null
    }
  })()

  return (
    <div className="mb-root">
      {fase !== 'sampul' && (
        <div className="mb-topbar">
          <button type="button" className="mb-btn-kecil" onClick={() => { klik(); setJeda(true) }}>
            Jeda
          </button>
          <span className="mb-topbar-judul">{info.judul}</span>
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
          </div>
          <div className="mb-tanah" aria-hidden="true" />
          <div className="mb-sampul">
            <span className="mb-sampul-bab">Misi tambahan</span>
            <h1 className="mb-sampul-judul">{info.judul}</h1>
            <p className="mb-sampul-tugas">{info.tugas}</p>
            <div className="mb-tokoh-baris" style={{ padding: 0 }}>
              {avatarPemain(true)}
              <div className="mb-tokoh">
                <div className="mb-npc-wadah" style={{ width: 62, height: 84 }}>
                  <MagiSvg />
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
        <div className="mb-main mb-siang">
          <h2 className="mb-main-judul">{info.judul}</h2>
          <p className="mb-main-petunjuk">{info.tugas}</p>
          {isiMain}
        </div>
      )}

      {fase === 'penutup' && barisKini && (
        <>
          <div className="mb-panggung mb-cerah">
            <div className="mb-tanah" aria-hidden="true" />
            <div className="mb-tokoh-baris">
              {avatarPemain()}
              <div className="mb-tokoh">
                <div className="mb-npc-wadah" style={{ width: 62, height: 84 }}>
                  <MagiSvg />
                </div>
                <span className="mb-tokoh-nama">Magi</span>
              </div>
            </div>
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
          <div className="mb-panel" role="status" style={{ margin: 0 }}>
            <h2>{info.judul} selesai</h2>
            <p>{hasil}</p>
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">+</span>
              {info.efek}
            </div>
            <div className="mb-baris-hasil">
              <span className="mb-ikon-bulat">K</span>
              {sudahPernahHadiah
                ? `Hadiah ${HADIAH_KOIN_MISI_TAMBAHAN_BARU} Koin Hijau misi ini sudah pernah kamu terima, jadi tidak diberikan lagi.`
                : `Hadiah misi: ${HADIAH_KOIN_MISI_TAMBAHAN_BARU} Koin Hijau.`}
            </div>
            <div className="mb-panel-aksi">
              <button type="button" className="mb-btn-utama" onClick={selesaiMisi}>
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
                Keluar misi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
