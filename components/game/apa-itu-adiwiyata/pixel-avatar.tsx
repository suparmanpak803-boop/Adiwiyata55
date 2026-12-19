'use client'

// Avatar pixel DOM bersama: sampul, dialog, Ruang Ganti, profil.
// Sprite sheet 4 kolom x 4 baris, sel 64x80. Animasi langkah/idle
// memakai steps() supaya tetap pixel. Overlay wajah berkedip acak,
// tas sekolah terlihat dipakai, lapisan aksesori 7 slot sebagai blok
// pixel yang berayun ringan (gerak sekunder, reduced-motion dihormati).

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
  const blok = (dx: number, dy: number, w: number, h: number, warna: string, kelasBlok = '') => (
    <span key={`${dx}-${dy}-${w}-${warna}`} className={`aia-pixel-blok ${kelasBlok}`} style={{ left: lebar / 2 + dx * s, top: tinggi + dy * s, width: Math.max(2, w * s), height: Math.max(2, h * s), background: warna }} />
  )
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
          backgroundImage: `url(/pixel-game/${nama}.png)`,
          backgroundSize: `${lebar * 4}px ${tinggi * 4}px`,
          transform: jalan ? undefined : `translate(${-lebar}px, ${belakang ? -tinggi * 3 : 0}px)`,
        }}
      />
      {/* Tas sekolah terlihat dipakai: ransel sisi + tali bahu, berayun. */}
      {nama !== 'magi' && blok(-22, -54, 13, 28, L.belakang ? warnaDari(L.belakang) : '#16324f', 'aia-pixel-tas')}
      {nama !== 'magi' && blok(-22, -54, 13, 8, L.belakang ? warnaDari(L.belakang) : '#2e7fa8', 'aia-pixel-tas')}
      {nama !== 'magi' && !belakang && blok(-13, -56, 5, 20, '#16324f')}
      {nama !== 'magi' && !belakang && blok(8, -56, 5, 20, '#16324f')}
      {/* Lapisan aksesori 7 slot terlihat di sprite. */}
      {L.pinggang && blok(-15, -28, 30, 5, warnaDari(L.pinggang))}
      {L.pinggang && blok(12, -23, 8, 10, warnaDari(L.pinggang), 'aia-pixel-ayun')}
      {L.depan && blok(6, -48, 9, 9, warnaDari(L.depan), 'aia-pixel-ayun')}
      {L.leher && blok(-11, -56, 22, 6, warnaDari(L.leher))}
      {L.leher && blok(-3, -50, 6, 12, warnaDari(L.leher), 'aia-pixel-ayun')}
      {L.bahu && blok(13, -62, 11, 11, warnaDari(L.bahu), 'aia-pixel-ayun')}
      {/* Wajah: mata berkedip + mulut bicara/ekspresi, di bawah aksesori wajah. */}
      {!belakang && nama !== 'magi' && (
        <>
          {blok(-11, -68, 5, kedip ? 2 : 5, '#263238')}
          {blok(6, -68, 5, kedip ? 2 : 5, '#263238')}
          {blok(-4, -59, 8, bicara ? 5 : 2, '#7a3b2e', bicara ? 'aia-pixel-bicara' : '')}
        </>
      )}
      {L.wajah && !belakang && (L.wajah.includes('masker')
        ? blok(-10, -62, 20, 7, '#bfe3d2')
        : <>{blok(-13, -71, 10, 3, '#16324f')}{blok(3, -71, 10, 3, '#16324f')}</>)}
      {L.kepala && blok(-16, -82, 32, 8, warnaDari(L.kepala))}
      {L.kepala && blok(-19, -75, 38, 4, warnaDari(L.kepala))}
      {tanda && <span className="aia-pixel-ekspresi" aria-hidden="true">{tanda}</span>}
    </span>
  )
}

export function namaSpritePemain(jenisKelamin: string | null | undefined, hijab: unknown): NamaSpriteDom {
  if (jenisKelamin === 'siswa') return 'cowok'
  return hijab ? 'hijab' : 'cewek'
}
