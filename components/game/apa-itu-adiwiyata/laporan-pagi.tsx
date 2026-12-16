'use client'

// Laporan Pagi — ringkasan perubahan Dunia Hidup sejak kunjungan terakhir.
// Ditampilkan sekali per sesi oleh runner (index.tsx) setelah save terhidrasi,
// hanya bila majukanDunia() menghasilkan peristiwa (hari baru + ada perubahan).
// Tidak tampil bila peristiwa kosong. Bisa ditutup, 1x per sesi.
//
// Di HP tampil sebagai lembar bawah ringkas (maks. sekitar 55% layar):
// daftar kabar diringkas dan bisa digulir, tujuan hari ini + tombol
// tutup selalu terlihat di kaki lembar tanpa menggulir.

import { Bug, Droplets, Sprout, Sun, Trash2, X, type LucideIcon } from 'lucide-react'
import { CHAPTER_ORDER, CHAPTERS } from '@/lib/apa-itu-adiwiyata/chapters'
import type { JenisPeristiwaDunia, PeristiwaDunia } from '@/lib/apa-itu-adiwiyata/dunia-hidup'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { LOKASI_PEMBERI, misiSaatIni, pemberiMisi } from '@/lib/apa-itu-adiwiyata/misi'

const IKON_PERISTIWA: Record<JenisPeristiwaDunia, LucideIcon> = {
  tumbuh: Sprout,
  layu: Droplets,
  lapar: Bug,
  sampah: Trash2,
}

const MAKS_KABAR_TAMPIL = 4

export function LaporanPagi({
  peristiwa,
  onTutup,
}: {
  peristiwa: PeristiwaDunia[]
  onTutup: () => void
}) {
  // R8: satu tujuan hari ini di bawah kabar pagi — misi utama berikutnya
  // (bukan daftar). Bila semua misi utama selesai, ajak ke Misi Tambahan.
  // useCampaign di atas early return (aturan hooks).
  const { save } = useCampaign()
  if (peristiwa.length === 0) return null
  const berikut = misiSaatIni(save)
  const pemberi = berikut ? pemberiMisi(berikut) : undefined
  const tampil = peristiwa.slice(0, MAKS_KABAR_TAMPIL)
  const sisa = peristiwa.length - tampil.length
  return (
    <section className="aia-card aia-laporan-kartu" role="status" aria-label="Laporan pagi">
      <div className="aia-laporan-kepala">
        <Sun aria-hidden="true" />
        <h2 className="aia-section-title" style={{ margin: 0, flex: 1 }}>
          Laporan Pagi
        </h2>
        <button
          type="button"
          className="aia-icon-btn aia-laporan-x"
          onClick={onTutup}
          aria-label="Tutup laporan pagi"
        >
          <X aria-hidden="true" />
        </button>
      </div>
      <div className="aia-laporan-isi">
        <p className="aia-muted" style={{ margin: '4px 0 0' }}>
          Kabar sekolah sejak kunjunganmu terakhir.
        </p>
        <ul className="aia-laporan-daftar">
          {tampil.map((p, i) => {
            const Ikon = IKON_PERISTIWA[p.jenis]
            return (
              <li key={i}>
                <Ikon aria-hidden="true" />
                <span>{p.teks}</span>
              </li>
            )
          })}
          {sisa > 0 && (
            <li>
              <Sun aria-hidden="true" />
              <span>dan {sisa} kabar kecil lain di sekolah.</span>
            </li>
          )}
        </ul>
      </div>
      <div className="aia-laporan-kaki">
        <p style={{ margin: 0, fontWeight: 700 }}>
          {berikut
            ? `Tujuan hari ini: Misi ${CHAPTER_ORDER.indexOf(berikut) + 1} — ${CHAPTERS[berikut].judul}${
                pemberi ? ` (temui ${pemberi.nama} di ${LOKASI_PEMBERI[pemberi.id] ?? 'sekolah'})` : ''
              }.`
            : 'Semua misi utama selesai! Misi Tambahan masih menunggumu di dunia.'}
        </p>
        <button type="button" className="aia-btn aia-btn-aksi" style={{ minHeight: 44 }} onClick={onTutup}>
          Siap, mulai hari ini
        </button>
      </div>
    </section>
  )
}
