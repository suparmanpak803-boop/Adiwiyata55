'use client'

// Panel Ruang Ganti — dibuka dari lemari di peta rumah. Pratinjau
// karakter besar berubah langsung; tab kategori: Karakter, Rambut
// (gaya + warna), Baju, Celana/Rok, Sepatu, dan 7 slot aksesoris
// (Kepala, Wajah, Leher, Bahu, Depan, Belakang, Pinggang).
// Item gratis/sudah dimiliki langsung dipakai; item berbayar dibeli
// pakai Koin Daun sekaligus dipakai (atomik di reducer
// BELI_PENAMPILAN). Koin Daun kurang -> pesan jujur, tidak ada yang
// terpotong. Penampilan ikut simpanan akun seperti progres lain.

import { useEffect, useRef, useState } from 'react'
import { Leaf, X } from 'lucide-react'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import {
  dimilikiItem,
  gayaGambarPenampilan,
  KATALOG_PENAMPILAN,
  normalisasiPenampilan,
  SLOT_AKSESORIS,
  type ItemPenampilan,
  type KategoriPenampilan,
  type SlotAksesoris,
} from '@/lib/apa-itu-adiwiyata/content/penampilan'
import { warnaKostum } from '@/lib/apa-itu-adiwiyata/content/toko'
import { gambarPemain } from '@/lib/apa-itu-adiwiyata/gambar-pemain'
import type { JenisKelamin, Penampilan } from '@/lib/apa-itu-adiwiyata/types'
import { klik, koin, playPop, salah } from './suara'

type TabId = 'karakter' | KategoriPenampilan

const TAB: { id: TabId; label: string }[] = [
  { id: 'karakter', label: 'Karakter' },
  { id: 'rambut', label: 'Rambut' },
  { id: 'baju', label: 'Baju' },
  { id: 'bawah', label: 'Celana/Rok' },
  { id: 'sepatu', label: 'Sepatu' },
  { id: 'kepala', label: 'Kepala' },
  { id: 'wajah', label: 'Wajah' },
  { id: 'leher', label: 'Leher' },
  { id: 'bahu', label: 'Bahu' },
  { id: 'depan', label: 'Depan' },
  { id: 'belakang', label: 'Belakang' },
  { id: 'pinggang', label: 'Pinggang' },
]

/** Kanvas kecil satu pilihan: tokohmu dengan item itu diterapkan. */
function KanvasMini({
  jenisKelamin,
  penampilan,
}: {
  jenisKelamin: JenisKelamin | null
  penampilan: Penampilan
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const g = canvas?.getContext('2d')
    if (!canvas || !g) return
    g.clearRect(0, 0, canvas.width, canvas.height)
    g.save()
    g.translate(canvas.width / 2, 106)
    g.scale(3.3, 3.3)
    gambarPemain(
      g,
      { x: 0, y: 0, arah: 'bawah', bergerak: false, fase: 0 },
      true,
      warnaKostum(null),
      jenisKelamin,
      false,
      0,
      gayaGambarPenampilan(penampilan, jenisKelamin),
    )
    g.restore()
  }, [jenisKelamin, penampilan])
  return <canvas ref={ref} width={168} height={176} className="rg-mini" aria-hidden="true" />
}

export function RuangGanti({ onTutup }: { onTutup: () => void }) {
  const { save, dispatch } = useCampaign()
  const [tab, setTab] = useState<TabId>('rambut')
  const [pesan, setPesan] = useState<string | null>(null)
  const pratinjauRef = useRef<HTMLCanvasElement>(null)
  const saveRef = useRef(save)
  saveRef.current = save

  const penampilan = normalisasiPenampilan(save.penampilan, save.kostumDipakai)
  const inventaris = save.inventaris ?? []
  const koinDaun = save.koinDaun ?? 0

  // Pratinjau besar: tokoh bergoyang halus di tempat (diam bila
  // prefers-reduced-motion), langsung berubah mengikuti pilihan.
  useEffect(() => {
    const canvas = pratinjauRef.current
    const g = canvas?.getContext('2d')
    if (!canvas || !g) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let fase = 0
    let terakhir = performance.now()
    const gambar = (t: number) => {
      const dt = Math.min(0.05, Math.max(0, (t - terakhir) / 1000))
      terakhir = t
      if (!reduced) fase += dt * 6
      const s = saveRef.current
      g.clearRect(0, 0, canvas.width, canvas.height)
      g.save()
      g.translate(canvas.width / 2, 336)
      g.scale(10.8, 10.8)
      gambarPemain(
        g,
        { x: 0, y: 0, arah: 'bawah', bergerak: !reduced, fase },
        reduced,
        warnaKostum(s.kostumDipakai),
        s.jenisKelamin,
        false,
        0,
        gayaGambarPenampilan(normalisasiPenampilan(s.penampilan, s.kostumDipakai), s.jenisKelamin),
      )
      g.restore()
      raf = requestAnimationFrame(gambar)
    }
    raf = requestAnimationFrame(gambar)
    return () => cancelAnimationFrame(raf)
  }, [])

  // Esc menutup panel (pola dialog game yang lain).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onTutup()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onTutup])

  const pilihItem = (kategori: KategoriPenampilan, item: ItemPenampilan) => {
    const dipakai = penampilan[kategori] === item.id
    if (dipakai) {
      // Ketuk item aksesoris yang sedang dipakai = melepasnya.
      if (SLOT_AKSESORIS.includes(kategori as SlotAksesoris)) {
        klik()
        dispatch({ type: 'PAKAI_PENAMPILAN', kategori, id: null })
        setPesan(`Kamu melepas ${item.nama}.`)
      } else {
        klik()
      }
      return
    }
    if (dimilikiItem(inventaris, item)) {
      klik()
      dispatch({ type: 'PAKAI_PENAMPILAN', kategori, id: item.id })
      setPesan(`Kamu memakai ${item.nama}.`)
      return
    }
    if (koinDaun < item.harga) {
      salah()
      setPesan(
        `Koin Daunmu belum cukup untuk ${item.nama}. Butuh ${item.harga} Koin Daun, kamu punya ${koinDaun}. Kumpulkan lagi dari Bank Sampah dan misi, ya.`,
      )
      return
    }
    koin()
    dispatch({ type: 'BELI_PENAMPILAN', kategori, id: item.id })
    setPesan(`Kamu membeli dan memakai ${item.nama} (${item.harga} Koin Daun).`)
  }

  const lepasSlot = (slot: SlotAksesoris, label: string) => {
    klik()
    dispatch({ type: 'PAKAI_PENAMPILAN', kategori: slot, id: null })
    setPesan(`Aksesoris ${label} dilepas.`)
  }

  const labelStatus = (kategori: KategoriPenampilan, item: ItemPenampilan): string => {
    if (penampilan[kategori] === item.id) return 'Dipakai'
    if (item.harga === 0) return 'Gratis'
    if (dimilikiItem(inventaris, item)) return 'Sudah punya'
    return `${item.harga} Koin Daun`
  }

  const gridKategori = (kategori: KategoriPenampilan) => (
    <div className="rg-grid">
      {SLOT_AKSESORIS.includes(kategori as SlotAksesoris) && penampilan[kategori] !== null && (
        <button
          type="button"
          className="rg-item"
          onClick={() => lepasSlot(kategori as SlotAksesoris, TAB.find((t) => t.id === kategori)?.label ?? kategori)}
          aria-label={`Lepas aksesoris ${TAB.find((t) => t.id === kategori)?.label ?? kategori}`}
        >
          <KanvasMini
            jenisKelamin={save.jenisKelamin}
            penampilan={{ ...penampilan, [kategori]: null }}
          />
          <strong>Tanpa {TAB.find((t) => t.id === kategori)?.label}</strong>
          <small>Lepas</small>
        </button>
      )}
      {KATALOG_PENAMPILAN[kategori].map((item) => {
        const dipakai = penampilan[kategori] === item.id
        return (
          <button
            key={item.id}
            type="button"
            className={dipakai ? 'rg-item rg-item--dipakai' : 'rg-item'}
            aria-pressed={dipakai}
            aria-label={`${item.nama}, ${labelStatus(kategori, item)}`}
            onClick={() => pilihItem(kategori, item)}
          >
            <KanvasMini
              jenisKelamin={save.jenisKelamin}
              penampilan={{ ...penampilan, [kategori]: item.id }}
            />
            <strong>{item.nama}</strong>
            <small className={dipakai ? 'rg-status-dipakai' : item.harga > 0 && !dimilikiItem(inventaris, item) ? 'rg-harga' : undefined}>
              {labelStatus(kategori, item)}
            </small>
          </button>
        )
      })}
    </div>
  )

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ruang Ganti"
      className="rg-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        background: 'rgba(0,0,0,0.5)',
      }}
    >
      <section className="aia-card rg-panel" aria-labelledby="aia-ruang-ganti-title">
        <div className="rg-kepala">
          <div>
            <span className="aia-kicker">Di rumah · Lemari</span>
            <h2 id="aia-ruang-ganti-title" className="aia-section-title" style={{ margin: 0 }}>
              Ruang Ganti
            </h2>
          </div>
          <span className="aia-chip" aria-label={`Koin Daun kamu ${koinDaun}`}>
            <Leaf aria-hidden="true" style={{ width: 16, height: 16, verticalAlign: -3 }} /> {koinDaun} Koin Daun
          </span>
          <button type="button" className="aia-icon-btn rg-tutup" onClick={onTutup} aria-label="Tutup Ruang Ganti">
            <X aria-hidden="true" />
          </button>
        </div>

        <div className="rg-isi">
          <div className="rg-pratinjau">
            <div className="rg-panggung">
              <canvas
                ref={pratinjauRef}
                width={440}
                height={524}
                className="rg-kanvas-besar"
                role="img"
                aria-label="Pratinjau karaktermu dengan penampilan yang dipilih"
              />
            </div>
            <p>{save.nickname || 'Karaktermu'}</p>
          </div>

          <div className="rg-kanan">
            <div className="rg-tab" role="tablist" aria-label="Kategori penampilan">
              {TAB.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  className={tab === t.id ? 'rg-tab-btn rg-tab-btn--aktif' : 'rg-tab-btn'}
                  onClick={() => {
                    klik()
                    setTab(t.id)
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {pesan && (
              <p className="aia-muted rg-pesan" role="status" aria-live="polite">
                {pesan}
              </p>
            )}

            {tab === 'karakter' && (
              <>
                <p className="aia-muted" style={{ marginTop: 0 }}>
                  Karakter bisa diganti kapan saja di sini. Penampilanmu tetap sama.
                </p>
                <div className="rg-grid">
                  {(
                    [
                      { id: 'siswa' as const, nama: 'Siswa', deskripsi: 'Celana panjang' },
                      { id: 'siswi' as const, nama: 'Siswi', deskripsi: 'Rok' },
                    ]
                  ).map((pilihan) => {
                    const dipilih = save.jenisKelamin === pilihan.id
                    return (
                      <button
                        key={pilihan.id}
                        type="button"
                        className={dipilih ? 'rg-item rg-item--dipakai' : 'rg-item'}
                        aria-pressed={dipilih}
                        onClick={() => {
                          klik()
                          dispatch({ type: 'PILIH_KARAKTER', jenisKelamin: pilihan.id })
                          setPesan(`Karaktermu sekarang ${pilihan.nama}.`)
                        }}
                      >
                        <KanvasMini jenisKelamin={pilihan.id} penampilan={penampilan} />
                        <strong>{pilihan.nama}</strong>
                        <small className={dipilih ? 'rg-status-dipakai' : undefined}>
                          {dipilih ? 'Dipakai' : pilihan.deskripsi}
                        </small>
                      </button>
                    )
                  })}
                </div>
              </>
            )}

            {tab === 'rambut' && (
              <>
                <h3 className="rg-subjudul">Gaya Rambut</h3>
                {gridKategori('rambut')}
                <h3 className="rg-subjudul">Warna Rambut</h3>
                {gridKategori('warnaRambut')}
              </>
            )}

            {tab !== 'karakter' && tab !== 'rambut' && gridKategori(tab)}
          </div>
        </div>

        <div className="aia-actions">
          <button
            type="button"
            className="aia-btn aia-btn-aksi"
            onClick={() => {
              playPop()
              onTutup()
            }}
          >
            Selesai
          </button>
        </div>
      </section>
    </div>
  )
}
