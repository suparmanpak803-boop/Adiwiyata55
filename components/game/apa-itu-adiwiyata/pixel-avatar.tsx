'use client'

// Avatar CHIBI PIXEL ART DOM bersama: sampul, dialog, Ruang Ganti,
// profil. Sheet 4 kolom x 4 baris, sel native 40x50 px (160x200),
// digambar pixelated. Koreksi pengguna 20 Des 2026: chibi pixel gaya
// RPG web itch.io, bukan chibi halus. Rollback ?karakter=chibi/pixel.
// Tas ransel terlihat dipakai, aksesori 7 slot blok pixel berayun.

import { useEffect, useState } from 'react'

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
  const tanda = ekspresi === 'berhasil' ? '★' : ekspresi === 'gagal' || ekspresi === 'kesal' ? 'x' : ekspresi === 'kaget' ? '!' : ekspresi === 'berpikir' ? '?' : ekspresi === 'lelah' ? 'Z' : ekspresi === 'sedih' ? '…' : ekspresi === 'biasa' ? '' : '♪'
  const lebar = Math.round((tinggi * 64) / 80)
  const s = tinggi / 80
  const blok = (dx: number, dy: number, w: number, h: number, warna: string, kelasBlok = '', radius = 3) => (
    <span key={`${dx}-${dy}-${w}-${warna}`} className={`aia-pixel-blok ${kelasBlok}`} style={{ left: lebar / 2 + dx * s, top: tinggi + dy * s, width: Math.max(2, w * s), height: Math.max(2, h * s), background: warna, borderRadius: 0 }} />
  )
  const paramKarakter = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('karakter') : null
  const folder = paramKarakter === 'pixel' ? '/pixel-game-lama' : paramKarakter === 'chibi' ? '/chibi-game' : '/chibi-pixel-game'
  const L = lapisan ?? {}
  return (
    <span
      className={`aia-pixel-avatar aia-pixel-avatar--${ekspresi}${jalan ? ' aia-pixel-avatar--jalan' : ''}${pamer ? ' aia-pixel-avatar--pamer' : ''} ${kelas}`}
      style={{ width: lebar, height: tinggi }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <span
        className="aia-pixel-avatar-sheet"
        style={{
          width: lebar * 4,
          height: tinggi * 4,
          backgroundImage: `url(${folder}/${nama}.png)`,
          backgroundSize: `${lebar * 4}px ${tinggi * 4}px`,
          transform: jalan ? undefined : `translate(${-lebar}px, ${belakang ? -tinggi * 3 : 0}px)`,
        }}
      />
      {/* Ransel sekolah bentuk sungguhan: badan, tutup, kantong, tali bahu. */}
      {nama !== 'magi' && blok(-26.5, -43, 15, 22, L.belakang ? warnaDari(L.belakang) : '#16324f', 'aia-pixel-tas', 5)}
      {nama !== 'magi' && blok(-26.5, -43, 15, 8, L.belakang ? warnaDari(L.belakang) : '#2e7fa8', 'aia-pixel-tas', 4)}
      {nama !== 'magi' && blok(-23.6, -31.5, 9.2, 8.5, 'rgba(0,0,0,.22)', 'aia-pixel-tas', 2.6)}
      {nama !== 'magi' && !belakang && blok(-13.5, -44, 4.4, 15, '#16324f', '', 2.2)}
      {nama !== 'magi' && !belakang && blok(9.1, -44, 4.4, 15, '#16324f', '', 2.2)}
      {/* Lapisan aksesori 7 slot terlihat di sprite chibi. */}
      {L.pinggang && blok(-13.5, -34.5, 27, 4.6, warnaDari(L.pinggang), '', 2.2)}
      {L.pinggang && blok(11, -31, 9.5, 8, warnaDari(L.pinggang), 'aia-pixel-ayun', 3)}
      {L.depan && blok(4.8, -41.6, 6.4, 6.4, warnaDari(L.depan), 'aia-pixel-ayun', 4.5)}
      {L.leher && blok(-10, -45.5, 20, 5.6, warnaDari(L.leher), '', 2.8)}
      {L.leher && blok(-3, -41, 6.4, 11, warnaDari(L.leher), 'aia-pixel-ayun', 2.6)}
      {L.bahu && blok(11.2, -52.8, 9.6, 8, warnaDari(L.bahu), 'aia-pixel-ayun', 4.4)}
      {/* Wajah chibi sudah tergambar; overlay hanya kelopak kedip + mulut bicara. */}
      {!belakang && nama !== 'magi' && kedip && (
        <>
          {blok(-11, -60.6, 7.6, 9.2, '#ffd6b2', '', 3.8)}
          {blok(3.4, -60.6, 7.6, 9.2, '#ffd6b2', '', 3.8)}
        </>
      )}
      {!belakang && nama !== 'magi' && bicara && blok(-2.1, -49.6, 4.2, 5, '#8a4636', 'aia-pixel-bicara', 2.1)}
      {L.wajah && !belakang && (L.wajah.includes('masker')
        ? blok(-9.5, -52, 19, 8.5, '#bfe3d2', '', 3.6)
        : <>{blok(-12.4, -61.8, 10.4, 11.6, 'transparent', 'aia-pixel-kacamata', 5.2)}{blok(2, -61.8, 10.4, 11.6, 'transparent', 'aia-pixel-kacamata', 5.2)}</>)}
      {L.kepala && blok(-14.4, -80, 28.8, 8, warnaDari(L.kepala), '', 4.4)}
      {L.kepala && blok(-16, -73.6, 32, 3.2, warnaDari(L.kepala), '', 2)}
      {tanda && <span className="aia-pixel-ekspresi" aria-hidden="true">{tanda}</span>}
    </span>
  )
}

export function namaSpritePemain(jenisKelamin: string | null | undefined, hijab: unknown): NamaSpriteDom {
  if (jenisKelamin === 'siswa') return 'cowok'
  return hijab ? 'hijab' : 'cewek'
}
