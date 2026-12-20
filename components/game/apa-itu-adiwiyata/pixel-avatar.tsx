'use client'

// Avatar pixel DOM bersama: sampul, dialog, Ruang Ganti, profil.
// Sheet 4 kolom x 4 baris, digambar pixelated. Chibi dibatalkan
// pengguna 20 Des 2026; pilihan kunjungan ?karakter=chibi-pixel/chibi.
// Tas ransel terlihat dipakai, aksesori 7 slot blok pixel berayun.

import { useEffect, useRef, useState } from 'react'
import {
  ekspresiDariTeks, gambarPotretDialogPixel, muatAsetPixel,
  type EkspresiDialog,
} from '@/lib/apa-itu-adiwiyata/pixel'

export type NamaSpriteDom = 'cewek' | 'cowok' | 'hijab' | 'magi' | 'npc'

export interface LapisanDom {
  kepala?: string | null
  wajah?: string | null
  leher?: string | null
  bahu?: string | null
  depan?: string | null
  belakang?: string | null
  pinggang?: string | null
}

function warnaDari(id: string): string {
  let n = 0
  for (const c of id) n = (n * 31 + c.charCodeAt(0)) % 360
  return `hsl(${n} 62% 46%)`
}

export function PixelAvatar({
  nama,
  tinggi = 96,
  jalan = false,
  kelas = '',
  label,
  ekspresi = 'biasa',
  belakang = false,
  lapisan,
  bicara = false,
  pamer = false,
}: {
  nama: NamaSpriteDom
  tinggi?: number
  jalan?: boolean
  kelas?: string
  label?: string
  belakang?: boolean
  bicara?: boolean
  /** Pose pamer Ruang Ganti: putar pelan + ekspresi ceria. */
  pamer?: boolean
  lapisan?: LapisanDom
  ekspresi?: 'biasa' | 'senang' | 'kaget' | 'sedih' | 'kesal' | 'berpikir' | 'tertawa' | 'lelah' | 'semangat' | 'berhasil' | 'gagal'
}) {
  const [kedip, setKedip] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let hidup = true
    let t1: ReturnType<typeof setTimeout>
    let t2: ReturnType<typeof setTimeout>
    const jadwal = () => {
      t1 = setTimeout(() => {
        if (!hidup) return
        setKedip(true)
        t2 = setTimeout(() => { if (hidup) { setKedip(false); jadwal() } }, 140)
      }, 2000 + Math.random() * 4000)
    }
    jadwal()
    return () => { hidup = false; clearTimeout(t1); clearTimeout(t2) }
  }, [])
  // Pratinjau besar (Ruang Ganti/sampul) diskala kelipatan bulat
  // sprite 80px supaya wajah pixel tegas, tidak buram pecahan.
  const tinggiTampil = tinggi >= 160 ? Math.max(160, Math.round(tinggi / 80) * 80) : tinggi
  const lebar = Math.round((tinggiTampil * 64) / 80)
  const s = tinggiTampil / 80
  const blok = (dx: number, dy: number, w: number, h: number, warna: string, kelasBlok = '', radius = 3) => (
    <span key={`${dx}-${dy}-${w}-${h}-${warna}-${kelasBlok}`} className={`aia-pixel-blok ${kelasBlok}`} style={{ left: lebar / 2 + dx * s, top: tinggiTampil + dy * s, width: Math.max(2, w * s), height: Math.max(2, h * s), background: warna, borderRadius: 0 }} />
  )
  const paramKarakter = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('karakter') : null
  const folder = paramKarakter === 'chibi-pixel' ? '/chibi-pixel-game' : paramKarakter === 'chibi' ? '/chibi-game' : '/pixel-game'
  const L = lapisan ?? {}
  return (
    <span
      className={`aia-pixel-avatar aia-pixel-avatar--${ekspresi}${jalan ? ' aia-pixel-avatar--jalan' : ''}${pamer ? ' aia-pixel-avatar--pamer' : ''} ${kelas}`}
      style={{ width: lebar, height: tinggiTampil }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <span
        className="aia-pixel-avatar-sheet"
        style={{
          width: lebar * 4,
          height: tinggiTampil * 4,
          backgroundImage: `url(${folder}/${nama}.png)`,
          backgroundSize: `${lebar * 4}px ${tinggiTampil * 4}px`,
          transform: jalan ? undefined : `translate(${-lebar}px, ${belakang ? -tinggiTampil * 3 : 0}px)`,
        }}
      />
      {/* Tas sesuai arah: depan hanya tepi tas + tali bahu ramping;
          belakang tas penuh lebih sempit dari badan. Bukan blok besar
          menempel di sisi badan. */}
      {nama !== 'magi' && belakang && blok(-7.6, -50, 15.2, 16, L.belakang ? warnaDari(L.belakang) : '#16324f', 'aia-pixel-tas', 4)}
      {nama !== 'magi' && belakang && blok(-7.6, -50, 15.2, 5.2, L.belakang ? warnaDari(L.belakang) : '#2e7fa8', 'aia-pixel-tas', 3)}
      {nama !== 'magi' && belakang && blok(-4, -40.5, 8, 5.4, 'rgba(0,0,0,.22)', 'aia-pixel-tas', 2.2)}
      {nama !== 'magi' && belakang && blok(-1.2, -47.6, 2.4, 2.4, '#f2b705', 'aia-pixel-tas', 1)}
      {nama !== 'magi' && !belakang && blok(-10.8, -46, 1.7, 8, L.belakang ? warnaDari(L.belakang) : '#16324f', 'aia-pixel-tas', 1)}
      {nama !== 'magi' && !belakang && blok(9.1, -46, 1.7, 8, L.belakang ? warnaDari(L.belakang) : '#16324f', 'aia-pixel-tas', 1)}
      {nama !== 'magi' && !belakang && blok(-9.3, -51.5, 1.7, 13.5, L.belakang ? warnaDari(L.belakang) : '#16324f', '', 1)}
      {nama !== 'magi' && !belakang && blok(7.6, -51.5, 1.7, 13.5, L.belakang ? warnaDari(L.belakang) : '#16324f', '', 1)}
      {/* Lapisan aksesori 7 slot mengikuti anatomi sprite. */}
      {L.pinggang && blok(-10.5, -35.2, 21, 3.8, warnaDari(L.pinggang), '', 1.9)}
      {L.pinggang && blok(8.2, -33.4, 6.2, 5.6, warnaDari(L.pinggang), 'aia-pixel-ayun', 2.2)}
      {L.depan && blok(4.6, -46.1, 3.2, 3.2, warnaDari(L.depan), 'aia-pixel-ayun', 1.6)}
      {L.leher && blok(-8, -54.5, 16, 4.6, warnaDari(L.leher), '', 2.3)}
      {L.leher && blok(-2.7, -50.5, 5.4, 9.5, warnaDari(L.leher), 'aia-pixel-ayun', 2.2)}
      {L.bahu && blok(9.2, -43.5, 6.8, 7.2, warnaDari(L.bahu), 'aia-pixel-ayun', 2.8)}
      {/* Wajah anime sprite: mata y11, mulut y14 dari atas.
          Overlay lama jatuh di pipi/dada; ini posisi anatominya. */}
      {!belakang && nama !== 'magi' && tinggiTampil >= 120 && !kedip && (
        <>
          {blok(-4.55, -70.7, 2.9, 3.4, nama === 'npc' ? '#e29266' : '#fbd0a8', '', 1)}
          {blok(1.65, -70.7, 2.9, 3.4, nama === 'npc' ? '#e29266' : '#fbd0a8', '', 1)}
          {blok(-4.25, -70.3, 2.3, 0.8, '#2d1b12', '', 0.4)}
          {blok(1.95, -70.3, 2.3, 0.8, '#2d1b12', '', 0.4)}
          {blok(-4.05, -69.6, 1.9, 2.5, '#4a2c1c', '', 0.4)}
          {blok(2.15, -69.6, 1.9, 2.5, '#4a2c1c', '', 0.4)}
          {blok(-3.65, -69.1, 0.75, 0.95, '#ffffff', '', 0.4)}
          {blok(2.55, -69.1, 0.75, 0.95, '#ffffff', '', 0.4)}
          {blok(-4.8, -71.9, 3.4, 0.8, '#4a3220', '', 0.4)}
          {blok(1.4, -71.9, 3.4, 0.8, '#4a3220', '', 0.4)}
          {!bicara && blok(-1.7, -66.7, 0.85, 0.8, '#964a3a', '', 0.4)}
          {!bicara && blok(-0.85, -66, 1.7, 0.8, '#964a3a', '', 0.4)}
          {!bicara && blok(0.85, -66.7, 0.85, 0.8, '#964a3a', '', 0.4)}
        </>
      )}
      {!belakang && nama !== 'magi' && kedip && (
        <>
          {blok(-4.55, -70.7, 2.9, 3.4, nama === 'npc' ? '#e29266' : '#fbd0a8', '', 1.2)}
          {blok(1.65, -70.7, 2.9, 3.4, nama === 'npc' ? '#e29266' : '#fbd0a8', '', 1.2)}
          {blok(-4.4, -68.7, 2.6, 0.85, '#3a2418', '', 0.4)}
          {blok(1.8, -68.7, 2.6, 0.85, '#3a2418', '', 0.4)}
        </>
      )}
      {!belakang && nama !== 'magi' && bicara && blok(-0.95, -67, 1.9, 2.3, '#8a4636', 'aia-pixel-bicara', 0.8)}
      {L.wajah && !belakang && (L.wajah.includes('masker')
        ? blok(-6.2, -67.4, 12.4, 5.2, '#bfe3d2', '', 2.2)
        : <>{blok(-6.1, -71.2, 5.8, 5.4, 'transparent', 'aia-pixel-kacamata', 1.6)}{blok(0.3, -71.2, 5.8, 5.4, 'transparent', 'aia-pixel-kacamata', 1.6)}</>)}
      {L.kepala && blok(-7.8, -78.5, 15.6, 6.2, warnaDari(L.kepala), '', 3.2)}
      {L.kepala && blok(-9.2, -73.2, 18.4, 2.4, warnaDari(L.kepala), '', 1.4)}
    </span>
  )
}

export function namaSpritePemain(jenisKelamin: string | null | undefined, hijab: unknown): NamaSpriteDom {
  if (jenisKelamin === 'siswa') return 'cowok'
  return hijab ? 'hijab' : 'cewek'
}


/** Potret dialog setengah badan besar: kepala sampai pinggang,
 * ekspresi dan pose tubuh berubah mengikuti isi dialog. */
export function PotretDialog({
  nama,
  namaTokoh,
  teks,
  ekspresi,
  lapisan,
  kelas = '',
}: {
  nama: NamaSpriteDom
  namaTokoh: string
  teks?: string
  ekspresi?: EkspresiDialog
  lapisan?: LapisanDom
  kelas?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const ekspresiFinal = ekspresi ?? ekspresiDariTeks(teks ?? '', 'senang')
  useEffect(() => {
    muatAsetPixel()
    const canvas = ref.current
    if (!canvas) return
    const g = canvas.getContext('2d')
    if (!g) return
    const kurangi = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    const mulai = performance.now()
    const gambar = (sekarang: number) => {
      const detik = kurangi ? 1.2 : (sekarang - mulai) / 1000
      g.clearRect(0, 0, canvas.width, canvas.height)
      g.imageSmoothingEnabled = false
      // Sprite 232px dipotong di pinggang: potret terbaca besar,
      // lengan dan tali tas tetap masuk bingkai 112px, tidak terpotong.
      gambarPotretDialogPixel(
        g, nama, namaTokoh, canvas.width / 2, 244, 232,
        ekspresiFinal, detik, lapisan ? {
          kepala: lapisan.kepala ?? null, wajah: lapisan.wajah ?? null,
          leher: lapisan.leher ?? null, bahu: lapisan.bahu ?? null,
          depan: lapisan.depan ?? null, belakang: lapisan.belakang ?? null,
          pinggang: lapisan.pinggang ?? null, sepatu: 'hitam', baju: 'seragam',
        } : undefined,
      )
      if (!kurangi) raf = requestAnimationFrame(gambar)
    }
    raf = requestAnimationFrame(gambar)
    return () => cancelAnimationFrame(raf)
  }, [nama, namaTokoh, ekspresiFinal, lapisan])
  return (
    <canvas
      ref={ref}
      className={`aia-potret-dialog ${kelas}`}
      width={112}
      height={150}
      role="img"
      aria-label={`Potret ${namaTokoh} berekspresi ${ekspresiFinal}`}
    />
  )
}

export { ekspresiDariTeks }
export type { EkspresiDialog }
