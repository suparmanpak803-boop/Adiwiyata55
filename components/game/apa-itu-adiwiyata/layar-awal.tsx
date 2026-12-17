'use client'

// Layar Awal — tampil setiap kali /game dimuat (setelah gerbang nama).
// Pemain memilih: lanjutkan progres tersimpan, mulai dari awal (dengan
// konfirmasi bila sudah ada progres), atau baca Cara Bermain. Sebelum layar
// ini ada, runner langsung membuka dunia setelah nama terisi, sehingga
// pemain yang kembali tidak pernah ditawari pilihan.

import { useEffect, useRef, useState } from 'react'
import { BookOpen, Flag, MapPin, Play, RotateCcw } from 'lucide-react'
import { CHAPTER_ORDER, CHAPTERS } from '@/lib/apa-itu-adiwiyata/chapters'
import { BAK } from '@/lib/apa-itu-adiwiyata/content/bak'
import { warnaKostum } from '@/lib/apa-itu-adiwiyata/content/toko'
import { gambarPemain, rr } from '@/lib/apa-itu-adiwiyata/gambar-pemain'
import { misiSaatIni, pemberiMisi, LOKASI_PEMBERI } from '@/lib/apa-itu-adiwiyata/misi'
import { hadiahBerikutnya, hariIniLokal } from '@/lib/apa-itu-adiwiyata/content/hadiah-harian'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { hasProgress } from '@/lib/apa-itu-adiwiyata/storage'
import { TUGAS_ORDER } from '@/lib/apa-itu-adiwiyata/types'
import { TITIK_BAB_BARU } from '@/lib/apa-itu-adiwiyata/misi-baru/titik-baru'
import { HadiahHarian } from './hadiah-harian'
import { klik, playPop } from './suara'
import { WARNA_MAGI } from '@/lib/apa-itu-adiwiyata/content/identitas-tokoh'
import { fontLabelCanvas } from '@/lib/apa-itu-adiwiyata/font-canvas'

/**
 * Hero sampul Layar Awal (R1) — digambar ke canvas sekali saat mount,
 * tanpa aset eksternal: langit pagi + matahari kiri atas, chibi siswa,
 * Magi, dan 5 bak pilah warna sistem SMAN 55. Label bak ditulis di pil
 * putih dengan teks gelap (kontras ≥4,5:1), bukan putih di atas warna bak.
 */
function HeroAwal() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const W = 640
    const H = 360
    canvas.width = W * dpr
    canvas.height = H * dpr
    ctx.scale(dpr, dpr)
    // Langit pagi.
    const langit = ctx.createLinearGradient(0, 0, 0, 250)
    langit.addColorStop(0, '#a8d8f0')
    langit.addColorStop(1, '#eaf7d9')
    ctx.fillStyle = langit
    ctx.fillRect(0, 0, W, 250)
    // Matahari + glow di kiri atas (sesuai art-direction-brief).
    const glow = ctx.createRadialGradient(84, 48, 8, 84, 48, 120)
    glow.addColorStop(0, 'rgba(255,243,196,0.95)')
    glow.addColorStop(1, 'rgba(255,243,196,0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, 230, 190)
    ctx.fillStyle = '#ffd54a'
    ctx.beginPath()
    ctx.arc(84, 48, 26, 0, Math.PI * 2)
    ctx.fill()
    // Awan.
    ctx.fillStyle = 'rgba(255,255,255,0.9)'
    for (const [cx, cy, s] of [
      [300, 62, 1],
      [470, 96, 0.8],
      [210, 116, 0.7],
    ] as const) {
      ctx.beginPath()
      ctx.ellipse(cx, cy, 34 * s, 12 * s, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(cx + 22 * s, cy + 4 * s, 24 * s, 10 * s, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    // Rumput + bunga kecil.
    ctx.fillStyle = '#93cc6f'
    ctx.fillRect(0, 250, W, 110)
    ctx.fillStyle = '#ffffff'
    for (const [fx, fy] of [
      [40, 340],
      [600, 338],
      [330, 344],
      [520, 352],
    ] as const) {
      ctx.beginPath()
      ctx.arc(fx, fy, 3, 0, Math.PI * 2)
      ctx.fill()
    }
    // 5 bak pilah di kanan (zona chibi di kiri tetap kosong).
    BAK.forEach((b, i) => {
      const x = 170 + i * 94
      const y = 232
      ctx.fillStyle = b.warna
      rr(ctx, x, y, 84, 62, 8)
      ctx.fill()
      ctx.fillStyle = 'rgba(0,0,0,0.18)'
      ctx.fillRect(x + 3, y + 3, 78, 10)
      ctx.fillStyle = '#ffffff'
      rr(ctx, x - 4, y + 66, 92, 34, 17)
      ctx.fill()
      ctx.fillStyle = '#1c2b12'
      ctx.font = fontLabelCanvas(21)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(b.nama, x + 42, y + 84)
    })
    // Chibi siswa di kiri, Magi di sampingnya, keduanya menapak di
    // garis tanah rumput dengan bayangan alas.
    ctx.fillStyle = 'rgba(20,40,25,0.22)'
    ctx.beginPath()
    ctx.ellipse(88, 334, 30, 7, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(148, 342, 17, 5, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.save()
    ctx.translate(88, 296)
    ctx.scale(2.1, 2.1)
    gambarPemain(
      ctx,
      { x: 0, y: 0, arah: 'bawah', bergerak: false, fase: 0 },
      false,
      warnaKostum(null),
      'siswa',
    )
    ctx.restore()
    ctx.fillStyle = WARNA_MAGI.badan
    ctx.beginPath()
    ctx.ellipse(148, 332, 15, 11, 0, 0, Math.PI * 2)
    ctx.fill()
    // Segmen + antena daun, sama dengan Magi peta/adegan.
    ctx.strokeStyle = WARNA_MAGI.segmen
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(148, 326, 11, Math.PI * 0.2, Math.PI * 0.8)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(148, 333, 13, Math.PI * 0.2, Math.PI * 0.8)
    ctx.stroke()
    ctx.strokeStyle = WARNA_MAGI.daun
    ctx.lineWidth = 2.4
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(143, 323)
    ctx.quadraticCurveTo(138, 315, 136, 311)
    ctx.moveTo(153, 323)
    ctx.quadraticCurveTo(158, 315, 160, 311)
    ctx.stroke()
    ctx.fillStyle = WARNA_MAGI.daun
    ctx.beginPath()
    ctx.ellipse(135, 310, 5, 3, -0.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(161, 310, 5, 3, 0.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#26301f'
    ctx.beginPath()
    ctx.arc(143, 330, 1.8, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(152, 330, 1.8, 0, Math.PI * 2)
    ctx.fill()
  }, [])
  return (
    <canvas
      ref={ref}
      className="aia-hero-kanvas la-hero-kanvas"
      role="img"
      aria-label="Sampul game: pagi di Gerbang sekolah, tokoh chibi berdiri di depan lima bak pilah warna-warni, Magi si larva maggot di sampingnya."
    />
  )
}

export function LayarAwal({
  onLanjutkan,
  onMulaiBaru,
  onBukaPanduan,
  misiBaru = false,
}: {
  /** Masuk dunia dengan progres yang ada (atau mulai permainan baru yang masih kosong). */
  onLanjutkan: () => void
  /** Hapus progres tersimpan (START_NEW) lalu masuk dunia dari nol. */
  onMulaiBaru: () => void
  /** Buka panduan Cara Bermain. */
  onBukaPanduan: () => void
  /** Cerita baru Pekan Penilaian aktif: kartu Lanjutkan menyebut bab
   * berikutnya cerita itu, bukan misi lama (R2). */
  misiBaru?: boolean
}) {
  const { save, dispatch } = useCampaign()
  const [tanyaBaru, setTanyaBaru] = useState(false)
  // Hadiah Harian di Layar Awal: tampil bila belum diklaim hari ini, di
  // bawah tombol Lanjutkan/Mulai. Klaim bersifat opsional — tombol "Lewati"
  // selalu ada, dan kartu tetap menampilkan hasil bila baru saja diklaim
  // (supaya pesan "Kamu mendapat ..." tidak hilang sebelum pemain masuk).
  const [tampilkanHadiah, setTampilkanHadiah] = useState(true)
  const [klaimSelesai, setKlaimSelesai] = useState(false)
  const { bisaKlaim } = hadiahBerikutnya(save.hadiahTerakhir ?? null, save.hadiahSiklus ?? 1, hariIniLokal())
  const progres = hasProgress(save)
  const misiUtama = CHAPTER_ORDER.filter((id) => save.chapters[id].done).length
  const misiKader = TUGAS_ORDER.filter((id) => save.tugas[id].done).length
  // R8: satu tujuan saat kembali main — misi utama berikutnya (bukan
  // daftar panjang). Bila semua misi utama selesai, sorotan jadi
  // perayaan singkat.
  const berikut = misiSaatIni(save)
  const nomorBerikut = berikut ? CHAPTER_ORDER.indexOf(berikut) + 1 : 0
  const pemberiBerikut = berikut ? pemberiMisi(berikut) : undefined
  const tahapBerikut = berikut ? save.chapters[berikut].stages.filter((s) => s.status === 'done').length : 0
  // R2: tujuan cerita baru berikutnya untuk kartu Lanjutkan.
  const babBerikutBaru = save.ceritaBaru?.babBerikut ?? 1
  const titikBabBerikut = TITIK_BAB_BARU.find((t) => t.bab === babBerikutBaru)
  const babBaruSelesai = save.ceritaBaru?.babSelesai.length ?? 0
  const tambahanBaruSelesai = save.ceritaBaru?.misiTambahanSelesai.length ?? 0
  // Pemilih karakter: tampil untuk permainan baru, DAN kapan pun karakter
  // belum pernah dipilih (jenisKelamin null) walau sudah ada progres —
  // pemain yang dulu terlewat (klaim hadiah harian / dunia maju sebelum
  // memilih) tetap bisa memilih, tidak terkunci jadi bawaan. Tombol
  // masuk dunia terkunci sampai karakter dipilih bila masih null.
  const tampilPemilih = !progres || save.jenisKelamin === null
  const perluPilihKarakter = save.jenisKelamin === null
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

  return (
    <section className="aia-card aia-layar-awal la-kartu" aria-labelledby="aia-awal-title">
      <div className="la-hero">
        <HeroAwal />
        <div className="la-hero-teks">
          <span className="aia-kicker la-kicker">Kampanye · Adiwiyata 55</span>
          <h2 id="aia-awal-title" className="aia-judul-hero la-judul">
            Apa itu <em>Adiwiyata?</em>
          </h2>
          <p className="aia-muted">
            Kamu siswa baru yang ditugaskan menjadikan sekolahmu Adiwiyata. Jelajahi sekolah, temui warga sekolah,
            dan selesaikan 6 misi bersama Magi si larva maggot. Tidak ada yang benar-benar sampah.
          </p>
        </div>
      </div>
      {progres ? (
        <section className="aia-card aia-spotlight la-spotlight" aria-label="Lanjutkan petualanganmu" style={{ marginTop: 12 }}>
          <span className="aia-kicker la-kicker">Lanjutkan petualanganmu</span>
          {misiBaru ? (
            <>
              <strong style={{ fontSize: 17, lineHeight: 1.4 }}>
                <Flag aria-hidden="true" style={{ width: 16, height: 16, verticalAlign: -2 }} />{' '}
                {titikBabBerikut
                  ? `Lanjutkan cerita Pekan Penilaian: ${titikBabBerikut.label}`
                  : 'Cerita Pekan Penilaian: Hari Penilaian menunggu di plaza Gerbang'}
              </strong>
              <p className="aia-muted" style={{ marginBottom: 0 }}>
                {titikBabBerikut
                  ? 'Masuk dunia lalu berjalanlah ke titik bab itu di peta sekolah. '
                  : 'Masuk dunia lalu datangi titik Hari Penilaian di plaza Gerbang. '}
                Bab {babBaruSelesai}/6 · Misi tambahan {tambahanBaruSelesai}/8 · {save.coins} Koin
                Hijau. Misi lama tetap bisa dimainkan selama masa peralihan.
              </p>
            </>
          ) : berikut ? (
            <>
              <strong style={{ fontSize: 17, lineHeight: 1.4 }}>
                <Flag aria-hidden="true" style={{ width: 16, height: 16, verticalAlign: -2 }} /> Lanjutkan: Misi{' '}
                {nomorBerikut} — {CHAPTERS[berikut].judul}
              </strong>
              <p className="aia-muted" style={{ marginBottom: 0 }}>
                {pemberiBerikut && (
                  <>
                    <MapPin aria-hidden="true" style={{ width: 14, height: 14, verticalAlign: -2 }} /> Temui{' '}
                    {pemberiBerikut.nama} di {LOKASI_PEMBERI[pemberiBerikut.id] ?? 'sekolah'}
                    {tahapBerikut > 0 ? ` · Tahap ${tahapBerikut}/3 selesai` : ' · Tahap 0/3'}
                    {'. '}
                  </>
                )}
                Misi utama {misiUtama}/6 · Misi Tambahan {misiKader}/8 · {save.coins} Koin Hijau
              </p>
            </>
          ) : (
            <>
              <strong style={{ fontSize: 17, lineHeight: 1.4 }}>
                Semua misi utama selesai — kamu Pahlawan Adiwiyata!
              </strong>
              <p className="aia-muted" style={{ marginBottom: 0 }}>
                Misi utama 6/6 · Misi Tambahan {misiKader}/8 · {save.coins} Koin Hijau
              </p>
            </>
          )}
        </section>
      ) : (
        <p className="aia-muted" role="status">
          {misiBaru
            ? 'Cerita pertamamu: Bab 1 · Gerbang tergenang. Masuk dunia lalu berjalanlah ke titiknya di gerbang sekolah.'
            : `Misi pertamamu: Misi 1 — ${CHAPTERS.gerbang.judul}. Temui Pak Plastik di Gerbang.`}
        </p>
      )}
      {tampilPemilih && (
        <div style={{ marginTop: 4 }}>
          <p className="aia-label la-label" id="aia-pilih-karakter-label" style={{ marginBottom: 8 }}>
            Pilih karaktermu
          </p>
          <div role="group" aria-labelledby="aia-pilih-karakter-label" className="la-karakter-grup">
            {PILIHAN_KARAKTER.map((pilihan) => {
              const dipilih = save.jenisKelamin === pilihan.id
              return (
                <button
                  key={pilihan.id}
                  type="button"
                  className={dipilih ? 'aia-btn la-karakter la-karakter--dipilih' : 'aia-btn la-karakter'}
                  aria-pressed={dipilih}
                  onClick={() => {
                    klik()
                    dispatch({ type: 'PILIH_KARAKTER', jenisKelamin: pilihan.id })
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
          {perluPilihKarakter && (
            <p className="aia-muted" role="status" style={{ marginTop: 8 }}>
              Pilih karakter dulu untuk mulai.
            </p>
          )}
        </div>
      )}
      <div className="aia-actions" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
        {progres ? (
          <button
            type="button"
            className="aia-btn aia-btn-aksi aia-btn-block la-btn-utama"
            disabled={perluPilihKarakter}
            onClick={() => {
              playPop()
              onLanjutkan()
            }}
          >
            <Play aria-hidden="true" /> Lanjutkan Petualangan
          </button>
        ) : (
          <button
            type="button"
            className="aia-btn aia-btn-aksi aia-btn-block la-btn-utama"
            disabled={perluPilihKarakter}
            onClick={() => {
              playPop()
              onLanjutkan()
            }}
          >
            <Play aria-hidden="true" /> Mulai Petualangan
          </button>
        )}
        {progres && (
          <button
            type="button"
            className="aia-btn aia-btn-ghost aia-btn-block la-btn-hantu"
            disabled={perluPilihKarakter}
            onClick={() => {
              klik()
              setTanyaBaru(true)
            }}
          >
            <RotateCcw aria-hidden="true" /> Mulai dari Awal
          </button>
        )}
        <button
          type="button"
          className="aia-btn aia-btn-ghost aia-btn-block la-btn-hantu"
          onClick={() => {
            klik()
            onBukaPanduan()
          }}
        >
          <BookOpen aria-hidden="true" /> Cara Bermain
        </button>
      </div>

      {tampilkanHadiah && (bisaKlaim || klaimSelesai) && (
        <div style={{ marginTop: 12 }}>
          <HadiahHarian onLewati={() => setTampilkanHadiah(false)} onKlaim={() => setKlaimSelesai(true)} />
        </div>
      )}

      {tanyaBaru && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mulai dari awal"
          style={{
            position: 'fixed',
            inset: 0,
            // B-6: konfirmasi mulai baru (65) di atas panduan (60), di bawah Jeda (70).
            zIndex: 65,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            background: 'rgba(0,0,0,0.5)',
          }}
        >
          <section className="aia-card la-dialog" style={{ width: '100%', maxWidth: 420 }}>
            <h3 className="aia-section-title" style={{ marginTop: 0 }}>
              Mulai dari awal?
            </h3>
            <p className="aia-muted">
              Mulai dari awal menghapus progres misi lama, koin, uang, Koin Daun,
              dan inventarismu, termasuk item penampilan berbayar yang sudah kamu
              beli. Penampilan yang sedang kamu pakai dan preset outfitmu tetap
              tersimpan, tetapi preset yang memakai item berbayar baru bisa dimuat
              penuh sesudah item itu dibeli lagi. Cerita baru Pekan Penilaian,
              galeri ending, dan lencana Perintis juga tetap tersimpan di akunmu,
              jadi cerita itu tidak ikut tereset. Mau mengulang
              cerita dari Bab 1? Pakai Galeri Ending &gt; Ulang dari Bab 1 di dalam
              game; koin dan galerimu tetap, hadiah tidak diberikan dua kali. Yakin
              mulai dari awal?
            </p>
            <div className="aia-actions">
              <button
                type="button"
                className="aia-btn aia-btn-danger la-btn-bahaya"
                onClick={() => {
                  playPop()
                  setTanyaBaru(false)
                  onMulaiBaru()
                }}
              >
                Ya, mulai baru
              </button>
              <button
                type="button"
                className="aia-btn aia-btn-ghost la-btn-hantu"
                onClick={() => {
                  klik()
                  setTanyaBaru(false)
                }}
              >
                Batal
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}
