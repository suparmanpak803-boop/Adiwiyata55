'use client'

// Satu penanda muat untuk seluruh game (keluhan 18 Des 2026: hanya
// Bab 1 dan sebagian layar yang terlihat ada loading-nya, tidak
// seragam). Semua tempat yang memang memuat memakai Magi yang sama:
// chunk bab/misi/Hari Penilaian, muat progres kampanye, panel misi,
// dan rute /game. Jeda tampil 180 ms supaya muat yang cepat selesai
// tidak berkedip; muat yang lama tetap memberi tanda seketika sesudah
// jeda itu. Gaya inline supaya tidak menarik chunk layar lain.

import { useEffect, useState } from 'react'

export function MagiMuat({ ukuran = 84 }: { ukuran?: number }) {
  const lebar = Math.round((ukuran * 64) / 80)
  return (
    <span aria-hidden="true" style={{ display:'inline-block', width:lebar, height:ukuran, overflow:'hidden', position:'relative', imageRendering:'pixelated', animation:'aia-muat-napas 1.1s steps(2) infinite alternate' }}>
      <span style={{ display:'block', position:'absolute', left:0, top:0, width:lebar*4, height:ukuran*4, backgroundImage:'url(/pixel-game/magi.png)', backgroundSize:`${lebar*4}px ${ukuran*4}px`, backgroundRepeat:'no-repeat', imageRendering:'pixelated', animation:'aia-muat-jalan .56s steps(4) infinite' }} />
    </span>
  )
}

const GAYA_ANIMASI = `@keyframes aia-muat-napas{from{transform:translateY(0)}to{transform:translateY(-5px)}}@keyframes aia-muat-jalan{from{transform:translateX(0)}to{transform:translateX(-100%)}}@media (prefers-reduced-motion: reduce){[data-penanda-muat] *{animation:none!important}}`

/** Penanda muat layar penuh. Tampil sesudah jeda singkat anti-kedip. */
export function PenandaMuat({ judul }: { judul: string }) {
  const [tampil, setTampil] = useState(false)
  const [lama, setLama] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setTampil(true), 180)
    const t2 = setTimeout(() => setLama(true), 12000)
    return () => { clearTimeout(t); clearTimeout(t2) }
  }, [])
  if (!tampil) return null
  return (
    <div
      role="status"
      data-penanda-muat=""
      aria-label={`Memuat ${judul}`}
      style={{
        position: 'fixed', inset: 0, zIndex: 60, display: 'flex',
        flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        gap: 14, background: 'linear-gradient(180deg,#0a1f3d 0%,#123a6b 100%)',
        color: '#eaf3ff', textAlign: 'center', padding: 24,
      }}
    >
      <MagiMuat />
      <div style={{ fontWeight: 800, fontSize: 19 }}>{judul}</div>
      <div style={{ fontSize: 14, opacity: 0.85 }}>Magi menyiapkan sebentar…</div>
      {lama && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center', maxWidth: 320 }}>
          <div style={{ fontSize: 14, lineHeight: 1.5 }}>Memuatnya lebih lama dari biasa. Periksa koneksi, lalu coba muat ulang.</div>
          <button type="button" onClick={() => window.location.reload()} style={{ minHeight: 44, padding: '10px 22px', borderRadius: 10, border: '3px solid #0a3323', background: '#ffd75e', color: '#0a3323', fontWeight: 900, fontSize: 15 }}>Muat ulang</button>
          <a href="/" style={{ color: '#eaf3ff', fontSize: 14 }}>Kembali ke portal</a>
        </div>
      )}
      <style>{GAYA_ANIMASI}</style>
    </div>
  )
}

/** Penanda muat di dalam panel/kartu, Magi yang sama ukuran kecil. */
export function PenandaMuatPanel({ judul }: { judul: string }) {
  const [tampil, setTampil] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setTampil(true), 180)
    return () => clearTimeout(t)
  }, [])
  if (!tampil) return null
  return (
    <div
      role="status"
      data-penanda-muat=""
      aria-label={`Memuat ${judul}`}
      style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', gap: 8, padding: '28px 16px', textAlign: 'center',
      }}
    >
      <MagiMuat ukuran={56} />
      <div style={{ fontSize: 14, opacity: 0.85 }}>Magi menyiapkan sebentar…</div>
      <style>{GAYA_ANIMASI}</style>
    </div>
  )
}
