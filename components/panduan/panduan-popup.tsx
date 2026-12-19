'use client'

// Popup panduan pengunjung baru — lima langkah yang disetujui user.
// Dimuat malas (dynamic import) dari panduan-pengunjung.tsx, jadi
// tidak ikut muatan pertama halaman. Ilustrasi mini antarmuka situs
// digambar dengan HTML/CSS, dekoratif aria-hidden, animasinya mulai
// ulang tiap langkah dibuka (key per langkah).

import { useEffect, useRef, useState } from 'react'
import { Leaf, X } from 'lucide-react'

const LANGKAH = [
  {
    judul: 'Kenali Adiwiyata',
    teks: 'Baca masalah, aksi, dan buktinya di beranda dan halaman Adiwiyata.',
  },
  {
    judul: 'Buat akun',
    teks: 'Daftar dengan email atau Google, lalu masukkan kode verifikasi dari email.',
  },
  {
    judul: 'Isi kelasmu',
    teks: 'Pilih kelas dan nomor absen di profil supaya laporanmu nyambung ke kelas.',
  },
  {
    judul: 'Pilah dan setor',
    teks: 'Pilah sampah ke lima bak di sekolah. Setoran kelas dicatat petugas kelas di portal, bukan lewat form laporan.',
  },
  {
    judul: 'Main dan naik peringkat',
    teks: 'Main game Apa itu Adiwiyata, kumpulkan Koin Hijau, lihat peringkatmu.',
  },
] as const

const BAK = [
  { nama: 'Organik', warna: '#4d8a4f' },
  { nama: 'Anorganik', warna: '#3b7ea1' },
  { nama: 'Kertas', warna: '#c98a2e' },
  { nama: 'Residu', warna: '#7a7a7a' },
  { nama: 'B3', warna: '#a13b3b' },
] as const

function Ilustrasi({ langkah }: { langkah: number }) {
  if (langkah === 0) {
    return (
      <div className="panduan-art" aria-hidden="true">
        <div className="panduan-mini-card panduan-anim-naik">
          <span className="panduan-mini-logo"><Leaf /></span>
          <span className="panduan-mini-judul">Adiwiyata SMAN 55</span>
          <span className="panduan-mini-baris is-pendek" />
          <span className="panduan-mini-baris" />
          <span className="panduan-mini-baris is-sedang" />
          <span className="panduan-mini-chip">Masalah · Aksi · Bukti</span>
        </div>
      </div>
    )
  }
  if (langkah === 1) {
    return (
      <div className="panduan-art" aria-hidden="true">
        <div className="panduan-otp">
          {['4', '8', '2'].map((digit, i) => (
            <span className="panduan-otp-sel is-isi" key={i} style={{ animationDelay: `${i * 140}ms` }}>{digit}</span>
          ))}
          <span className="panduan-otp-pisah" />
          {['9', '1', '6'].map((digit, i) => (
            <span className="panduan-otp-sel is-isi" key={i} style={{ animationDelay: `${(i + 3) * 140}ms` }}>{digit}</span>
          ))}
        </div>
        <span className="panduan-art-caption">Kode verifikasi dari email</span>
      </div>
    )
  }
  if (langkah === 2) {
    return (
      <div className="panduan-art" aria-hidden="true">
        <div className="panduan-mini-card panduan-anim-naik">
          <span className="panduan-mini-label">Kelas</span>
          <span className="panduan-mini-pilihan">
            <span>XI-B</span>
            <span className="is-dipilih">XII-E</span>
            <span>X-A</span>
          </span>
          <span className="panduan-mini-label">Nomor absen</span>
          <span className="panduan-mini-isian">12</span>
        </div>
      </div>
    )
  }
  if (langkah === 3) {
    return (
      <div className="panduan-art" aria-hidden="true">
        <div className="panduan-bak-baris">
          {BAK.map((bak, i) => (
            <span className="panduan-bak" key={bak.nama} style={{ animationDelay: `${i * 110}ms` }}>
              <span className="panduan-bak-wadah" style={{ background: bak.warna }} />
              <span className="panduan-bak-nama">{bak.nama}</span>
            </span>
          ))}
        </div>
      </div>
    )
  }
  return (
    <div className="panduan-art" aria-hidden="true">
      <div className="panduan-koin-baris">
        {['1', '2', '3'].map((peringkat, i) => (
          <span className="panduan-peringkat" key={peringkat} style={{ animationDelay: `${i * 130}ms` }}>
            <span className="panduan-koin">{peringkat}</span>
            <span className="panduan-mini-baris" style={{ width: `${120 - i * 26}px` }} />
            <span className="panduan-skor">{2450 - i * 310}</span>
          </span>
        ))}
      </div>
      <span className="panduan-art-caption">Koin Hijau dan peringkat</span>
    </div>
  )
}

export default function PanduanPopup({ onTutup }: { onTutup: () => void }) {
  const [langkah, setLangkah] = useState(0)
  const kartuRef = useRef<HTMLDivElement>(null)
  const utamaRef = useRef<HTMLElement | null>(null)
  const terakhir = langkah === LANGKAH.length - 1
  const isi = LANGKAH[langkah]

  useEffect(() => {
    utamaRef.current?.focus()
    const overflowAsli = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflowAsli
    }
  }, [])

  useEffect(() => {
    utamaRef.current?.focus()
  }, [langkah])

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault()
      onTutup()
      return
    }
    if (event.key === 'ArrowRight' && !terakhir) {
      event.preventDefault()
      setLangkah((nilai) => Math.min(nilai + 1, LANGKAH.length - 1))
      return
    }
    if (event.key === 'ArrowLeft' && langkah > 0) {
      event.preventDefault()
      setLangkah((nilai) => Math.max(nilai - 1, 0))
      return
    }
    if (event.key !== 'Tab') return
    const kartu = kartuRef.current
    if (!kartu) return
    const fokusabel = [...kartu.querySelectorAll<HTMLElement>('button, a[href]')].filter(
      (el) => !el.hasAttribute('disabled'),
    )
    if (!fokusabel.length) return
    const pertama = fokusabel[0]
    const terakhirEl = fokusabel[fokusabel.length - 1]
    if (event.shiftKey && document.activeElement === pertama) {
      event.preventDefault()
      terakhirEl.focus()
    } else if (!event.shiftKey && document.activeElement === terakhirEl) {
      event.preventDefault()
      pertama.focus()
    }
  }

  return (
    <div className="panduan-latar" onClick={onTutup}>
      <div
        aria-describedby="panduan-teks"
        aria-labelledby="panduan-judul"
        aria-modal="true"
        className="panduan-kartu"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={onKeyDown}
        ref={kartuRef}
        role="dialog"
      >
        <span className="panduan-pil">{langkah + 1} / {LANGKAH.length}</span>
        <button aria-label="Tutup panduan" className="panduan-tutup" onClick={onTutup} type="button">
          <X aria-hidden="true" />
        </button>
        <Ilustrasi key={langkah} langkah={langkah} />
        <div aria-live="polite" className="panduan-isi">
          <h2 id="panduan-judul">{langkah + 1}. {isi.judul}</h2>
          <p id="panduan-teks">{isi.teks}</p>
        </div>
        <p className="panduan-catatan">
          Kartu ajakan panduan hanya tampil sekali. Penandanya disimpan di
          penyimpanan peramban perangkat ini, bukan di akunmu.
        </p>
        <div className="panduan-tombol-baris">
          {langkah > 0 && (
            <button className="panduan-kembali" onClick={() => setLangkah((nilai) => nilai - 1)} type="button">
              Kembali
            </button>
          )}
          {terakhir ? (
            <a
              className="panduan-utama"
              href="/sign-up"
              onClick={onTutup}
              ref={(el) => {
                utamaRef.current = el
              }}
            >
              Mulai
            </a>
          ) : (
            <button
              className="panduan-utama"
              onClick={() => setLangkah((nilai) => nilai + 1)}
              ref={(el) => {
                utamaRef.current = el
              }}
              type="button"
            >
              Lanjut
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
