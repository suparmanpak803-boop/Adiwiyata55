'use client'

// HUD dunia bersama Jelajah dan Rumah: bar Lapar/Haus + saldo + peringatan
// rendah. Dipakai di kedua peta supaya perilakunya sama.
//
// - Bar Lapar/Haus beranimasi (transisi lebar CSS 0,5 detik) saat nilainya
//   berubah, bukan lompat. Bila nilai ≤25%, isi bar berubah warna dan
//   muncul ikon + label "Rendah" — warna bukan satu-satunya sinyal.
// - Bila Lapar dan/atau Haus ≤25%, muncul peringatan lembut + tombol
//   "Ke Kantin" (jalan pintas ke Kantin/Toko, BUKAN hukuman: tidak ada
//   progres atau koin yang hilang).
// - Saldo (Rp, Koin Hijau, Koin Daun, Skor Adiwiyata) bertambah dengan
//   animasi hitung naik/turun (count-up) saat berubah, bukan lompat.
// - Teks HUD memakai var(--ink-soft): kontras 6,22:1 di mode terang dan
//   7,33:1 di mode gelap (≥4,5:1). Trek bar memakai var(--muted) supaya
//   tetap terlihat di kedua mode.

import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Award, Banknote, Check, Clock, CloudDownload, CloudOff, Coins, Flag, Leaf, LoaderCircle, MapPin, UtensilsCrossed } from 'lucide-react'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { CHAPTER_ORDER, CHAPTERS } from '@/lib/apa-itu-adiwiyata/chapters'
import { LOKASI_PEMBERI, jumlahTugasSelesai, misiSaatIni, pemberiMisi } from '@/lib/apa-itu-adiwiyata/misi'
import type { StatusSinkron } from '@/lib/apa-itu-adiwiyata/sync'
import { INFO_ASPEK, TITIK_BAB_BARU, kondisiAspek } from '@/lib/apa-itu-adiwiyata/misi-baru/titik-baru'

const AMBANG_RENDAH = 25

/** Angka yang bergerak bertahap menuju `nilai` (count-up / count-down).
 * `prefers-reduced-motion: reduce` langsung melompat ke nilai akhir.
 * Nilai awal ditampilkan apa adanya (tanpa animasi saat pertama muncul),
 * kecuali `mulaiDariNol` — dipakai angka hadiah Pos Hijau / rapor yang
 * dihitung naik dari 0 begitu layarnya tampil (R4). */
export function useAngkaAnimasi(nilai: number, durasi = 500, mulaiDariNol = false): number {
  const [tampil, setTampil] = useState(mulaiDariNol ? 0 : nilai)
  const tampilRef = useRef(mulaiDariNol ? 0 : nilai)
  const rafRef = useRef(0)
  useEffect(() => {
    const dari = tampilRef.current
    if (dari === nilai) return
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      tampilRef.current = nilai
      setTampil(nilai)
      return
    }
    const mulai = performance.now()
    const langkah = (t: number) => {
      const k = Math.min(1, (t - mulai) / durasi)
      const eased = 1 - Math.pow(1 - k, 3)
      const v = Math.round(dari + (nilai - dari) * eased)
      tampilRef.current = v
      setTampil(v)
      if (k < 1) rafRef.current = requestAnimationFrame(langkah)
    }
    rafRef.current = requestAnimationFrame(langkah)
    return () => cancelAnimationFrame(rafRef.current)
  }, [nilai, durasi])
  return tampil
}

/** Satu angka saldo dengan animasi hitung. `dariNol`: hitung naik dari 0
 * saat pertama tampil (angka hadiah Pos Hijau / rapor). */
export function AngkaAnimasi({
  nilai,
  format,
  dariNol,
}: {
  nilai: number
  format?: (v: number) => string
  dariNol?: boolean
}) {
  const tampil = useAngkaAnimasi(nilai, 500, dariNol ?? false)
  return <>{format ? format(tampil) : tampil.toLocaleString('id-ID')}</>
}

/**
 * Penanda status sinkronisasi simpanan ke server (server-saja) — teks
 * kecil dan jujur, tanpa pop-up. Dirender di bar atas game (index.tsx)
 * supaya terlihat di semua layar game, bukan hanya di peta dunia.
 * Tidak ada lagi label bertema lokal ("Hanya tersimpan di perangkat
 * ini") atau antrean offline.
 *
 * Kontras: chip berlatar solid hijau gelap #0A3323 dengan teks krem
 * #F7F4D5 — 12,48:1 di mode terang MAUPUN gelap (warna chip tetap di
 * kedua mode, jadi tidak tergantung latar game yang ramai di belakangnya).
 */
// Label per penyebab (audit A3): gagal yang tidak sembuh sendiri
// (sesi habis, ditolak, bentrok) menyebut jalan keluarnya, bukan
// janji "akan dicoba lagi" yang tidak akan pernah berhasil.
const LABEL_SINKRON: Record<StatusSinkron, string> = {
  memuat: 'Memuat simpanan…',
  tersimpan: 'Tersimpan di akunmu',
  mengirim: 'Menyimpan…',
  offline: 'Belum tersimpan — butuh internet untuk menyimpan',
  'belum-tersimpan': 'Belum tersimpan — akan dicoba lagi',
  'server-lebih-baru':
    'Ada simpanan lebih baru di akunmu — buka ulang game untuk memakainya. Perubahan di layar ini tidak akan terkirim.',
  'sesi-habis':
    'Sesi masuk habis — perubahan belum tersimpan. Masuk lagi di tab lain, jangan tutup tab ini.',
  ditolak:
    'Simpanan ditolak server — perubahan terakhir belum tersimpan. Buka ulang game untuk memakai simpanan akun terakhir.',
}

export function PenandaSinkron() {
  const { statusSinkron } = useCampaign()
  // Chip simpan tidak permanen: status "tersimpan" tampil sebentar lalu
  // hilang supaya peta lega; status bermasalah tetap tampil sampai sembuh.
  const [sembunyi, setSembunyi] = useState(false)
  useEffect(() => {
    if (statusSinkron !== 'tersimpan') {
      setSembunyi(false)
      return
    }
    const t = setTimeout(() => setSembunyi(true), 4000)
    return () => clearTimeout(t)
  }, [statusSinkron])
  if (sembunyi) return null
  const ikon =
    statusSinkron === 'tersimpan' ? (
      <Check aria-hidden="true" />
    ) : statusSinkron === 'mengirim' || statusSinkron === 'memuat' ? (
      <LoaderCircle aria-hidden="true" />
    ) : statusSinkron === 'offline' ? (
      <CloudOff aria-hidden="true" />
    ) : statusSinkron === 'server-lebih-baru' ? (
      <CloudDownload aria-hidden="true" />
    ) : statusSinkron === 'sesi-habis' || statusSinkron === 'ditolak' ? (
      <AlertTriangle aria-hidden="true" />
    ) : (
      <Clock aria-hidden="true" />
    )
  return (
    <span role="status" className="aia-sinkron">
      {ikon}
      {LABEL_SINKRON[statusSinkron]}
    </span>
  )
}

/** Satu bar kebutuhan (Lapar / Haus) dengan peringatan bila rendah.
 * Dipakai HudStatus (baris) dan HudPeta (kartu overlay mode full-layar). */
export function BarKebutuhan({
  label,
  nilai,
  warna,
}: {
  label: 'Lapar' | 'Haus'
  nilai: number
  warna: string
}) {
  const rendah = nilai <= AMBANG_RENDAH
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <span>
        {label} <AngkaAnimasi nilai={nilai} />
      </span>
      {rendah && (
        <span
          style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 800 }}
          role="status"
        >
          <AlertTriangle aria-hidden="true" />
          <span>Rendah</span>
        </span>
      )}
      <span
        className="aia-hud-bar"
        role="progressbar"
        aria-label={rendah ? `${label} rendah` : label}
        aria-valuenow={nilai}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span style={{ width: `${nilai}%`, background: rendah ? 'var(--aia-merah)' : warna }} />
      </span>
    </span>
  )
}

/**
 * Peringatan lembut bila Lapar/Haus rendah, dengan tombol jalan pintas
 * ke Kantin. Dipakai HudStatus (baris) dan HudPeta (kartu overlay mode
 * full-layar) supaya perilakunya sama. Bukan hukuman: tidak ada progres
 * atau koin yang hilang.
 */
export function PeringatanKebutuhan({
  lapar,
  haus,
  onKeKantin,
}: {
  lapar: number
  haus: number
  /** Jalan pintas ke Kantin (peta Kantin, atau langsung Toko bila sudah di sana). */
  onKeKantin: () => void
}) {
  const laparRendah = lapar <= AMBANG_RENDAH
  const hausRendah = haus <= AMBANG_RENDAH
  if (!laparRendah && !hausRendah) return null
  const teksPeringatan =
    laparRendah && hausRendah
      ? 'Lapar dan haus mulai rendah — mampir ke Kantin, yuk.'
      : laparRendah
        ? 'Lapar mulai rendah — mampir ke Kantin, yuk.'
        : 'Haus mulai rendah — mampir ke Kantin, yuk.'
  return (
    <div className="aia-hud aia-hud-peringatan" role="status">
      <AlertTriangle aria-hidden="true" />
      <span style={{ flex: '1 1 200px', minWidth: 0 }}>{teksPeringatan}</span>
      <button
        type="button"
        className="aia-btn aia-btn-primary"
        style={{ minHeight: 44, fontSize: 15 }}
        onClick={onKeKantin}
      >
        <UtensilsCrossed aria-hidden="true" /> Ke Kantin
      </button>
    </div>
  )
}

/**
 * Kartu status overlay mode full-layar (kiri atas, di atas peta):
 * Koin Hijau, Skor Adiwiyata, lokasi peta aktif, bar Lapar (merah) /
 * Haus (biru), ringkasan misi satu baris, Rp, Koin Daun — tersusun
 * vertikal, ditambah peringatan Lapar/Haus rendah bila ada. Kartu
 * semi-transparan (lihat CSS .aia-hud-peta-kartu): teks memakai
 * var(--foreground) supaya kontras ≥4,5:1 di mode terang dan gelap.
 *
 * Ringkasan misi (HUD minimalis, Des 2026): misi utama berikutnya
 * dengan LOKASI TUJUAN di depan ("Misi n/6 · Y: Temui X") supaya
 * tujuan tetap terlihat di HP walau nama pemberi panjang, bila misi
 * utama sudah selesai tapi Misi Tambahan belum ("Misi Tambahan: x/8
 * selesai"), dan sembunyi bila semua misi selesai. Kabar sesaat
 * (pesanMisi: "Misi selesai…", hasil arkade) tampil di baris ini
 * menggantikan ringkasan. Keduanya membungkus sampai dua baris atau
 * lebih (kabar sesaat utuh) — tidak lagi dipotong ellipsis satu
 * baris dengan teks lengkap hanya di title yang tidak bisa diketuk
 * di HP (audit A5).
 */
export function HudPeta({
  lokasi,
  onKeKantin,
  pesanMisi,
  misiBaru = false,
}: {
  /** Nama peta aktif saat ini (Rumah / Gerbang / Kantin / Kebun / Pos Maggot / Taman). */
  lokasi: string
  /** Jalan pintas ke Kantin (peta Kantin, atau langsung Toko bila sudah di sana). */
  onKeKantin: () => void
  /** Kabar sesaat dari runner (null = tidak ada): tampil di baris
   * ringkasan misi menggantikan ringkasan. */
  pesanMisi: string | null
  /** Cerita baru aktif: ringkasan mengarah ke bab berikutnya, bukan misi lama. */
  misiBaru?: boolean
}) {
  const { save } = useCampaign()
  const lapar = save.lapar ?? 100
  const haus = save.haus ?? 100
  const misiAktif = misiSaatIni(save)
  const pemberiAktif = misiAktif ? pemberiMisi(misiAktif) : undefined
  const kaderSelesai = jumlahTugasSelesai(save)
  const babBerikutBaru = save.ceritaBaru?.babBerikut ?? 1
  const titikBabBerikut = TITIK_BAB_BARU.find((t) => t.bab === babBerikutBaru)
  const ringkasanCeritaBaru = !misiBaru
    ? null
    : titikBabBerikut
      ? `${titikBabBerikut.labelPeta}: ke titiknya di peta`
      : !save.ceritaBaru?.endingTerakhir
        ? 'Hari Penilaian di plaza Gerbang'
        : null
  const ringkasanMisi =
    pesanMisi ??
    ringkasanCeritaBaru ??
    (misiAktif
      ? pemberiAktif
        ? `Misi ${CHAPTER_ORDER.indexOf(misiAktif) + 1}/6 · ${LOKASI_PEMBERI[pemberiAktif.id] ?? 'sekolah'}: Temui ${pemberiAktif.nama}`
        : `Misi ${CHAPTER_ORDER.indexOf(misiAktif) + 1}/6: ${CHAPTERS[misiAktif].judul}`
      : kaderSelesai < 8
        ? `Misi Tambahan: ${kaderSelesai}/8 selesai`
        : null)
  // Sekolah Hidup (D6): label kondisi lokasi ini baris tetap di kartu
  // HUD — selalu terlihat di kamera mana pun, menggantikan label di
  // koordinat dunia yang bisa berada di luar pandangan. Elemen tanahnya
  // (genangan keruh/sampah vs petak bunga/kupu-kupu) digambar Jelajah.
  const idAspekLokasi: Record<string, (typeof INFO_ASPEK)[number]['id']> = {
    Gerbang: 'bersih',
    Kantin: 'sampah',
    'Pos Maggot': 'inovasi',
    Kebun: 'hijau',
    Taman: 'air',
  }
  const aspekLokasi = misiBaru
    ? INFO_ASPEK.find((a) => a.id === idAspekLokasi[lokasi])
    : undefined
  const kondisiLokasi = aspekLokasi
    ? kondisiAspek(save.ceritaBaru?.aspek[aspekLokasi.id] ?? 40)
    : null
  const warnaKondisi =
    kondisiLokasi === 'asri' ? '#2f7d32' : kondisiLokasi === 'kumuh' ? '#8d6e63' : '#2e7fa8'
  return (
    <div
      className="aia-hud-peta-kartu"
      aria-label="Status pemain"
      style={{ boxSizing: 'border-box' }}
    >
      <span className="aia-hud-peta-baris">
        <Coins aria-hidden="true" /> <AngkaAnimasi nilai={save.coins} /> Koin Hijau
      </span>
      <span className="aia-hud-peta-baris aia-hud-detail">
        <Award aria-hidden="true" /> Skor Adiwiyata: <AngkaAnimasi nilai={save.skorAdiwiyata ?? 0} />
      </span>
      <span className="aia-hud-peta-baris">
        <MapPin aria-hidden="true" /> {lokasi}
      </span>
      {kondisiLokasi && (
        <span className="aia-hud-peta-baris aia-hud-detail" role="status">
          <Leaf aria-hidden="true" />
          <span>
            Sekolah Hidup: <strong>{kondisiLokasi}</strong>
          </span>
          <span
            aria-hidden="true"
            style={{
              width: 12,
              height: 12,
              borderRadius: '50%',
              background: warnaKondisi,
              border: '2px solid rgba(255,255,255,0.9)',
              boxShadow: '0 1px 3px rgba(10,35,55,0.45)',
              flex: 'none',
            }}
          />
        </span>
      )}
      <span className={lapar <= AMBANG_RENDAH ? 'aia-hud-peta-baris' : 'aia-hud-peta-baris aia-hud-detail'}>
        <BarKebutuhan label="Lapar" nilai={lapar} warna="#e65100" />
      </span>
      <span className={haus <= AMBANG_RENDAH ? 'aia-hud-peta-baris' : 'aia-hud-peta-baris aia-hud-detail'}>
        <BarKebutuhan label="Haus" nilai={haus} warna="#1e88e5" />
      </span>
      {ringkasanMisi && (
        <span
          className={`aia-hud-peta-baris aia-hud-peta-baris-misi${pesanMisi ? ' aia-hud-peta-baris-kabar' : ''}`}
          role="status"
        >
          <Flag aria-hidden="true" />
          <span className="aia-hud-peta-teks-misi">{ringkasanMisi}</span>
        </span>
      )}
      <span className="aia-hud-peta-baris aia-hud-detail">
        <Banknote aria-hidden="true" /> Rp <AngkaAnimasi nilai={save.uang ?? 0} />
      </span>
      <span className="aia-hud-peta-baris aia-hud-detail">
        <Leaf aria-hidden="true" /> <AngkaAnimasi nilai={save.koinDaun ?? 0} /> Koin Daun
      </span>
      <PeringatanKebutuhan lapar={lapar} haus={haus} onKeKantin={onKeKantin} />
    </div>
  )
}

/**
 * Baris HUD kedua (Lapar/Haus/Rp/Koin Daun) + peringatan lembut bila
 * Lapar/Haus rendah, dengan tombol jalan pintas ke Kantin.
 */
export function HudStatus({
  lapar,
  haus,
  uang,
  koinDaun,
  onKeKantin,
}: {
  lapar: number
  haus: number
  uang: number
  koinDaun: number
  /** Jalan pintas ke Kantin (peta Kantin, atau langsung Toko bila sudah di sana). */
  onKeKantin: () => void
}) {
  return (
    <>
      <div className="aia-hud">
        <BarKebutuhan label="Lapar" nilai={lapar} warna="#e65100" />
        <BarKebutuhan label="Haus" nilai={haus} warna="#1e88e5" />
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Banknote aria-hidden="true" /> Rp
          <AngkaAnimasi nilai={uang} />
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Leaf aria-hidden="true" /> <AngkaAnimasi nilai={koinDaun} /> Koin Daun
        </span>
      </div>

      <PeringatanKebutuhan lapar={lapar} haus={haus} onKeKantin={onKeKantin} />
    </>
  )
}
