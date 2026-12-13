'use client'

import { useEffect, useState } from 'react'
import type { OpsiCerita, TitikPilihan } from '@/lib/apa-itu-adiwiyata/content/cerita'
import { klik } from './suara'

/**
 * Satu titik Pilihan Cerita (Cerita Bercabang).
 * Menampilkan situasi + tombol-tombol opsi; setelah pemain memilih satu
 * opsi, menampilkan akibatnya + tombol "Lanjut" yang memanggil
 * `onSelesai(opsi)`. Komponen ini TIDAK memanggil dispatch — parent yang
 * menyimpan pilihan lewat aksi PILIH_CERITA di `onSelesai`.
 * Pilihan tidak pernah memblokir misi: semua opsi mengarah ke misi yang sama.
 */
export function PilihanCerita({
  titik,
  onSelesai,
  tanpaKartu = false,
}: {
  titik: TitikPilihan
  onSelesai: (opsi: OpsiCerita) => void
  /** true bila sudah berada di dalam kartu dialog (keadaan Pilih di
   * dialog NPC): tanpa kartu bersarang dan tanpa kicker, situasi jadi
   * teks dialog biasa dan opsi menggantikan area teks. */
  tanpaKartu?: boolean
}) {
  const [dipilih, setDipilih] = useState<OpsiCerita | null>(null)

  // Reset pilihan saat titik berganti (mis. pindah misi / titik lain).
  useEffect(() => {
    setDipilih(null)
  }, [titik.misi, titik.id])

  return (
    <section className={tanpaKartu ? undefined : 'aia-card'} aria-label="Pilihan cerita">
      {!tanpaKartu && <span className="aia-kicker">Pilihan</span>}
      <p className={tanpaKartu ? 'aia-pilihan-npc-tanya' : undefined} style={tanpaKartu ? undefined : { margin: '0 0 12px' }}>
        {titik.situasi}
      </p>
      {dipilih ? (
        <>
          <p className={tanpaKartu ? 'aia-dialog-teks' : undefined} style={tanpaKartu ? { margin: '0 0 12px' } : { margin: '0 0 12px' }}>{dipilih.akibat}</p>
          <div className="aia-actions" style={{ marginTop: 0 }}>
            <button
              type="button"
              className="aia-btn aia-btn-primary"
              style={{ minHeight: 44 }}
              onClick={() => {
                klik()
                onSelesai(dipilih)
              }}
            >
              Lanjut
            </button>
          </div>
        </>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {titik.opsi.map((opsi) => (
            <button
              key={opsi.id}
              type="button"
              className={`aia-btn aia-btn-block${tanpaKartu ? ' aia-pilihan-npc-btn' : ''}`}
              style={{ minHeight: tanpaKartu ? 52 : 44 }}
              onClick={() => {
                klik()
                setDipilih(opsi)
              }}
            >
              {opsi.teks}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
