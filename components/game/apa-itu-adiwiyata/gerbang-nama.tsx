'use client'

// Gerbang nama: pemain baru mengisi nama panggilan + memilih karakter
// (Siswa/Siswi) sekali sebelum masuk dunia. Pilihan karakter ada di
// layar yang sama dengan nama supaya tidak terlewat — sebelumnya
// pemilih hanya ada di Layar Awal dan bisa hilang selamanya begitu ada
// progres (klaim hadiah harian / dunia maju), mengunci karakter jadi
// bawaan. Setelah nama + karakter tersimpan, runner menampilkan
// Layar Awal.

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut, Play } from 'lucide-react'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import type { JenisKelamin } from '@/lib/apa-itu-adiwiyata/types'
import { klik, playPop } from './suara'

const PILIHAN_KARAKTER = [
  {
    id: 'siswa' as const,
    nama: 'Siswa',
    deskripsi: 'Seragam putih, dasi abu-abu, celana panjang abu-abu.',
  },
  {
    id: 'siswi' as const,
    nama: 'Siswi',
    deskripsi: 'Seragam putih, dasi abu-abu, rok abu-abu.',
  },
]

export function GerbangNama() {
  const { save, dispatch } = useCampaign()
  const router = useRouter()
  const [nickname, setNickname] = useState('')
  // Karakter yang sudah tersimpan (mis. mulai dari awal) terpilih sejak
  // awal; permainan baru wajib memilih dulu sebelum bisa mulai.
  const [karakter, setKarakter] = useState<JenisKelamin | null>(save.jenisKelamin)

  const siap = nickname.trim().length > 0 && karakter !== null

  const mulai = () => {
    const nama = nickname.trim()
    if (!nama || !karakter) return
    playPop()
    dispatch({ type: 'PILIH_KARAKTER', jenisKelamin: karakter })
    dispatch({ type: 'SET_NICKNAME', nickname: nama })
  }

  return (
    <section className="aia-card aia-gerbang-nama" aria-labelledby="aia-nama-title">
      <span className="aia-kicker">Kampanye · Adiwiyata 55</span>
      <h2 id="aia-nama-title" className="aia-section-title">
        Adiwiyata Simulator
      </h2>
      <p className="aia-muted">
        Kamu siswa baru yang ditugaskan menjadikan sekolahmu Adiwiyata. Jelajahi sekolah, temui warga sekolah,
        dan selesaikan 6 misi bersama Magi si larva maggot. Tidak ada yang benar-benar sampah.
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          mulai()
        }}
      >
        <label className="aia-label" htmlFor="aia-nickname">
          Nama panggilanmu
        </label>
        <input
          id="aia-nickname"
          className="aia-input"
          type="text"
          value={nickname}
          onChange={(event) => setNickname(event.target.value)}
          placeholder="Contoh: Dimas"
          maxLength={20}
          autoComplete="nickname"
        />
        <p className="aia-label la-label" id="aia-pilih-karakter-label" style={{ marginTop: 16, marginBottom: 8 }}>
          Pilih karaktermu
        </p>
        <div role="group" aria-labelledby="aia-pilih-karakter-label" className="la-karakter-grup">
          {PILIHAN_KARAKTER.map((pilihan) => {
            const dipilih = karakter === pilihan.id
            return (
              <button
                key={pilihan.id}
                type="button"
                className={dipilih ? 'aia-btn la-karakter la-karakter--dipilih' : 'aia-btn la-karakter'}
                aria-pressed={dipilih}
                onClick={() => {
                  klik()
                  setKarakter(pilihan.id)
                }}
              >
                <strong>
                  {pilihan.nama}
                  {dipilih && <span className="aia-chip done"> Dipilih</span>}
                </strong>
                <span className="aia-muted" style={{ fontWeight: 400 }}>
                  {pilihan.deskripsi}
                </span>
              </button>
            )
          })}
        </div>
        {!siap && (
          <p className="aia-muted" role="status" style={{ marginTop: 8 }}>
            Isi nama dan pilih karakter dulu untuk mulai.
          </p>
        )}
        <div className="aia-actions">
          <button type="submit" className="aia-btn aia-btn-primary aia-btn-block" disabled={!siap}>
            <Play aria-hidden="true" /> Mulai Petualangan
          </button>
          {/* Keluar: di layar ini belum ada progres apa pun, jadi langsung
              kembali ke portal tanpa konfirmasi. */}
          <button
            type="button"
            className="aia-btn aia-btn-ghost aia-btn-block"
            onClick={() => {
              klik()
              router.push('/')
            }}
          >
            <LogOut aria-hidden="true" /> Keluar
          </button>
        </div>
      </form>
    </section>
  )
}
