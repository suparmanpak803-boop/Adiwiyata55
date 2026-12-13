'use client'

// Teka-Teki Bak: puzzle logika memilah barang ke 5 bak asli SMAN 55
// berdasarkan petunjuk. Ketuk barang, lalu ketuk bak tujuannya. Ada
// urungkan, ulang dari awal, dan petunjuk tambahan. Hadiah Koin Hijau
// diberikan sekali per level; level yang sudah selesai boleh dimainkan
// lagi tanpa hadiah berulang.

import { useMemo, useState } from 'react'
import Image from 'next/image'
import { Check, Lightbulb, RotateCcw, Undo2 } from 'lucide-react'
import { BINS } from '@/lib/waste-items'
import { TEKA_TEKI } from '@/lib/apa-itu-adiwiyata/content/teka-teki'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import type { TongSampah } from '@/lib/apa-itu-adiwiyata/types'
import { benar, klik, salah } from './suara'

type Penempatan = Record<string, TongSampah>

export function TekaTeki() {
  const { save, dispatch } = useCampaign()
  const [levelId, setLevelId] = useState(TEKA_TEKI[0].id)
  const level = TEKA_TEKI.find((l) => l.id === levelId) ?? TEKA_TEKI[0]
  const [penempatan, setPenempatan] = useState<Penempatan>({})
  const [riwayat, setRiwayat] = useState<Penempatan[]>([])
  const [dipilih, setDipilih] = useState<string | null>(null)
  const [pesan, setPesan] = useState<string | null>(null)
  const [petunjukTerbuka, setPetunjukTerbuka] = useState(0)

  const sudahSelesai = (save.tekaTekiSelesai ?? []).includes(level.id)
  const semuaTerisi = level.barang.every((b) => penempatan[b.ikon])
  const jumlahBenar = useMemo(
    () => level.barang.filter((b) => penempatan[b.ikon] === b.bak).length,
    [level, penempatan],
  )

  const gantiLevel = (id: string) => {
    klik()
    setLevelId(id)
    setPenempatan({})
    setRiwayat([])
    setDipilih(null)
    setPesan(null)
    setPetunjukTerbuka(0)
  }

  const tempatkan = (bak: TongSampah) => {
    if (!dipilih) return
    klik()
    setRiwayat((r) => [...r, penempatan])
    setPenempatan((p) => ({ ...p, [dipilih]: bak }))
    setDipilih(null)
    setPesan(null)
  }

  const periksa = () => {
    if (jumlahBenar === level.barang.length) {
      benar()
      if (sudahSelesai) {
        setPesan('Betul semua. Level ini sudah pernah kamu selesaikan, jadi hadiahnya tidak berulang.')
      } else {
        dispatch({ type: 'SELESAI_TEKA_TEKI', id: level.id })
        setPesan(`Betul semua. Kamu dapat ${level.hadiahKoin} Koin Hijau dan pengalaman tambahan.`)
      }
    } else {
      salah()
      setPesan(
        `${jumlahBenar} dari ${level.barang.length} barang sudah di bak yang benar. Baca lagi petunjuknya, lalu geser yang masih ragu.`,
      )
    }
  }

  const bukaPetunjuk = () => {
    klik()
    const belumBenar = level.barang.find((b) => penempatan[b.ikon] !== b.bak)
    if (!belumBenar) {
      setPesan('Semua barang sudah di bak yang benar. Tinggal periksa saja.')
      return
    }
    const labelBak = BINS.find((b) => b.id === belumBenar.bak)?.label ?? belumBenar.bak
    setPetunjukTerbuka((n) => n + 1)
    setPesan(`Petunjuk tambahan: ${belumBenar.nama} masuk bak ${labelBak}.`)
  }

  return (
    <div className="aia-stack">
      <section className="aia-card" aria-label="Teka-Teki Bak">
        <span className="aia-kicker">Teka-teki</span>
        <h2 className="aia-section-title" style={{ marginTop: 0 }}>
          Teka-Teki Bak
        </h2>
        <p className="aia-muted">
          Tempatkan tiap barang ke bak yang benar. Petunjuknya ada di bawah daftar barang. Tidak ada
          hukuman kalau salah, kamu bisa menggeser barangnya lagi.
        </p>
        <div className="aia-teka-level" role="group" aria-label="Pilih level teka-teki">
          {TEKA_TEKI.map((l, i) => {
            const selesai = (save.tekaTekiSelesai ?? []).includes(l.id)
            return (
              <button
                key={l.id}
                type="button"
                className={`aia-btn${l.id === level.id ? ' aia-btn-primary' : ''}`}
                style={{ minHeight: 44 }}
                aria-pressed={l.id === level.id}
                onClick={() => gantiLevel(l.id)}
              >
                {selesai ? <Check aria-hidden="true" /> : null} Level {i + 1}
              </button>
            )
          })}
        </div>
      </section>

      <section className="aia-card" aria-label={level.judul}>
        <span className="aia-kicker">{level.tingkat}</span>
        <h3 className="aia-section-title" style={{ marginTop: 0 }}>
          {level.judul}
        </h3>
        <p>{level.cerita}</p>
        <p className="aia-muted">
          Hadiah sekali selesai: {level.hadiahKoin} Koin Hijau.
          {sudahSelesai ? ' Level ini sudah kamu selesaikan.' : ''}
        </p>

        <div className="aia-teka-barang">
          {level.barang.map((barang) => {
            const bakDipilih = penempatan[barang.ikon]
            const labelBak = bakDipilih ? BINS.find((b) => b.id === bakDipilih)?.label : null
            return (
              <button
                key={barang.ikon}
                type="button"
                className={`aia-teka-item${dipilih === barang.ikon ? ' dipilih' : ''}`}
                aria-pressed={dipilih === barang.ikon}
                aria-label={`${barang.nama}${labelBak ? `, sekarang di bak ${labelBak}` : ', belum ditempatkan'}`}
                onClick={() => {
                  klik()
                  setDipilih(dipilih === barang.ikon ? null : barang.ikon)
                }}
              >
                <Image
                  src={`/game/sampah/${barang.ikon}.png`}
                  alt=""
                  width={44}
                  height={44}
                  unoptimized
                />
                <span>{barang.nama}</span>
                <span className="aia-teka-item-bak">{labelBak ?? 'Belum masuk bak'}</span>
              </button>
            )
          })}
        </div>

        <p className="aia-muted" aria-live="polite">
          {dipilih
            ? 'Sekarang ketuk bak tujuannya.'
            : 'Ketuk satu barang dulu, lalu ketuk bak tujuannya.'}
        </p>
        <div className="aia-teka-bak" role="group" aria-label="Pilih bak tujuan">
          {BINS.map((bak) => (
            <button
              key={bak.id}
              type="button"
              className="aia-teka-bak-btn"
              style={{ borderColor: bak.color, minHeight: 52 }}
              disabled={!dipilih}
              onClick={() => tempatkan(bak.id)}
            >
              <span className="aia-teka-bak-warna" style={{ background: bak.color }} aria-hidden="true" />
              {bak.label}
            </button>
          ))}
        </div>

        <h4 className="aia-jurnal-judul">Petunjuk</h4>
        <ul className="aia-teka-petunjuk">
          {level.petunjuk.map((petunjuk) => (
            <li key={petunjuk}>{petunjuk}</li>
          ))}
        </ul>

        {pesan && (
          <p className="aia-teka-pesan" role="status" aria-live="polite">
            {pesan}
          </p>
        )}

        <div className="aia-actions">
          <button
            type="button"
            className="aia-btn aia-btn-aksi"
            style={{ minHeight: 44 }}
            disabled={!semuaTerisi}
            onClick={periksa}
          >
            <Check aria-hidden="true" /> Periksa
          </button>
          <button
            type="button"
            className="aia-btn"
            style={{ minHeight: 44 }}
            disabled={riwayat.length === 0}
            onClick={() => {
              klik()
              setPenempatan(riwayat[riwayat.length - 1])
              setRiwayat((r) => r.slice(0, -1))
              setPesan(null)
            }}
          >
            <Undo2 aria-hidden="true" /> Urungkan
          </button>
          <button
            type="button"
            className="aia-btn"
            style={{ minHeight: 44 }}
            onClick={() => {
              klik()
              setRiwayat((r) => [...r, penempatan])
              setPenempatan({})
              setDipilih(null)
              setPesan(null)
            }}
          >
            <RotateCcw aria-hidden="true" /> Ulangi
          </button>
          <button type="button" className="aia-btn" style={{ minHeight: 44 }} onClick={bukaPetunjuk}>
            <Lightbulb aria-hidden="true" /> Petunjuk tambahan
            {petunjukTerbuka > 0 ? ` (${petunjukTerbuka})` : ''}
          </button>
        </div>
      </section>
    </div>
  )
}
