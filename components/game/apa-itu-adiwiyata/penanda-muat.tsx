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
  return (
    <svg
      width={ukuran}
      height={ukuran}
      viewBox="0 0 84 84"
      aria-hidden="true"
      style={{ animation: 'aia-muat-napas 1.1s ease-in-out infinite alternate' }}
    >
      <ellipse cx="42" cy="52" rx="24" ry="20" fill="#f3e3c2" />
      <ellipse cx="42" cy="40" rx="20" ry="17" fill="#f8ecd4" />
      <path d="M42 24 C40 14 34 10 28 9 C31 16 36 21 42 24 Z" fill="#7fb069" />
      <path d="M42 24 C44 14 50 10 56 9 C53 16 48 21 42 24 Z" fill="#95c47c" />
      <circle cx="35" cy="42" r="3" fill="#22304a" />
      <circle cx="49" cy="42" r="3" fill="#22304a" />
      <path d="M37 50 Q42 54 47 50" stroke="#22304a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="29" cy="48" r="3.4" fill="#f2b8a0" opacity="0.75" />
      <circle cx="55" cy="48" r="3.4" fill="#f2b8a0" opacity="0.75" />
    </svg>
  )
}

const GAYA_ANIMASI = `@keyframes aia-muat-napas{from{transform:translateY(0) scale(1)}to{transform:translateY(-5px) scale(1.04)}}@media (prefers-reduced-motion: reduce){[data-penanda-muat] svg{animation:none!important}}`

/** Penanda muat layar penuh. Tampil sesudah jeda singkat anti-kedip. */
export function PenandaMuat({ judul }: { judul: string }) {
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
        position: 'fixed', inset: 0, zIndex: 60, display: 'flex',
        flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        gap: 14, background: 'linear-gradient(180deg,#0a1f3d 0%,#123a6b 100%)',
        color: '#eaf3ff', textAlign: 'center', padding: 24,
      }}
    >
      <MagiMuat />
      <div style={{ fontWeight: 800, fontSize: 19 }}>{judul}</div>
      <div style={{ fontSize: 14, opacity: 0.85 }}>Magi menyiapkan sebentar…</div>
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
