// Kotak chat "Tanya Magi" di portal (3 Des 2026).
// Panel dialog (memakai scrim .notice-backdrop yang sudah ada) dengan daftar
// pesan, kolom ketik + kirim (Enter juga mengirim), dan saran pertanyaan.
// Pesan galat memakai teks jujur dari server (/api/magi-tanya): belum login,
// asisten belum dikonfigurasi, batas harian habis, atau coba lagi nanti.
// Tanpa emoji. Riwayat hanya di sesi ini — server tidak menyimpan apa pun.
'use client'

import { useEffect, useRef, useState } from 'react'
import { MessageCircleQuestion, SendHorizontal, X } from 'lucide-react'
import { MAGI_MAX_PERTANYAAN } from '@/lib/magi-tanya'
import { MagiFace } from './magi-face'

type Pesan = { peran: 'kamu' | 'magi' | 'galat'; teks: string }

const SAPAAN: Pesan = {
  peran: 'magi',
  teks: 'Halo! Aku Magi. Tanya soal pilah sampah, kompos, tanaman, Bank Sampah, atau game Adiwiyata, ya.',
}

const SARAN = [
  'Kulit pisang masuk bak apa?',
  'Bagaimana cara membuat kompos?',
  'Baterai bekas dibuang ke mana?',
]

// Penanda per perangkat: sekali pengguna bertanya, chip saran tidak pernah
// tampil lagi di perangkat itu (3 Des 2026, permintaan user: chip mengganggu,
// cukup muncul 1x). Nilai '1'; dihapus manual = chip muncul lagi sekali.
const KUNCI_SARAN_DIPAKAI = 'magi-saran-dipakai'

function bacaSaranDipakai(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(KUNCI_SARAN_DIPAKAI) === '1'
  } catch {
    return false
  }
}

function tandaiSaranDipakai() {
  try {
    window.localStorage.setItem(KUNCI_SARAN_DIPAKAI, '1')
  } catch {
    // localStorage tidak tersedia (mode privat dsb): chip tetap hilang
    // selama sesi ini lewat state, hanya tidak bertahan antar kunjungan.
  }
}

export function MagiChatPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [pesan, setPesan] = useState<Pesan[]>([SAPAAN])
  const [input, setInput] = useState('')
  const [memuat, setMemuat] = useState(false)
  // Inisialisasi malas + guard window: panel hanya dipasang saat open (di
  // klien), jadi tidak ada mismatch hydration; server tidak pernah merender
  // panel ini karena open awal selalu false.
  const [saranDipakai, setSaranDipakai] = useState<boolean>(bacaSaranDipakai)
  const daftarRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Chip hanya tampil bila pengguna belum pernah bertanya: penanda per
  // perangkat belum disetel DAN daftar pesan masih hanya berisi sapaan.
  const tampilkanSaran = !saranDipakai && pesan.length <= 1

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open ])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  useEffect(() => {
    daftarRef.current?.scrollTo({ top: daftarRef.current.scrollHeight })
  }, [pesan, memuat])

  async function kirim(teksMentah: string) {
    const teks = teksMentah.trim()
    if (!teks || memuat) return
    // Pertanyaan pertama (lewat chip atau ketikan): chip langsung hilang
    // dan tidak pernah muncul lagi di perangkat ini.
    tandaiSaranDipakai()
    setSaranDipakai(true)
    setInput('')
    setPesan((sebelum) => [...sebelum, { peran: 'kamu', teks }])
    setMemuat(true)
    try {
      const res = await fetch('/api/magi-tanya', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pertanyaan: teks }),
      })
      const data = (await res.json().catch(() => null)) as { jawaban?: unknown; error?: unknown } | null
      const jawaban = data?.jawaban
      if (res.ok && typeof jawaban === 'string' && jawaban.trim()) {
        setPesan((sebelum) => [...sebelum, { peran: 'magi', teks: jawaban.trim() }])
      } else {
        const galat = typeof data?.error === 'string' && data.error
          ? data.error
          : 'Magi belum bisa menjawab. Coba lagi sebentar.'
        setPesan((sebelum) => [...sebelum, { peran: 'galat', teks: galat }])
      }
    } catch {
      setPesan((sebelum) => [...sebelum, { peran: 'galat', teks: 'Tidak ada koneksi. Periksa internetmu, lalu coba lagi.' }])
    } finally {
      setMemuat(false)
      inputRef.current?.focus()
    }
  }

  if (!open) return null

  return (
    <div className="notice-backdrop" role="presentation" onClick={onClose}>
      <section className="mgc-dialog" role="dialog" aria-modal="true" aria-labelledby="magi-chat-title" data-lenis-prevent onClick={(event) => event.stopPropagation()}>
        <header className="mgc-header">
          <span className="mgc-avatar" aria-hidden="true"><MagiFace mood={memuat ? 'happy' : 'normal'} /></span>
          <span className="mgc-heading">
            <h2 id="magi-chat-title">Tanya Magi</h2>
            <small>Asisten Adiwiyata SMAN 55 — hanya seputar lingkungan</small>
          </span>
          <button className="icon-button mgc-close" aria-label="Tutup chat Magi" onClick={onClose}><X /></button>
        </header>
        <div className="mgc-list" ref={daftarRef} aria-live="polite">
          {pesan.map((item, index) => (
            <p key={index} className={`mgc-bubble mgc-bubble-${item.peran}`}>{item.teks}</p>
          ))}
          {memuat && (
            <p className="mgc-bubble mgc-bubble-magi mgc-typing" aria-label="Magi sedang mengetik">
              <span className="mgc-titik" />
              <span className="mgc-titik" />
              <span className="mgc-titik" />
            </p>
          )}
        </div>
        {tampilkanSaran && (
          <div className="mgc-chips" aria-label="Contoh pertanyaan">
            {SARAN.map((saran) => (
              <button key={saran} type="button" className="mgc-chip" disabled={memuat} onClick={() => { void kirim(saran) }}>{saran}</button>
            ))}
          </div>
        )}
        <form className="mgc-form" onSubmit={(event) => { event.preventDefault(); void kirim(input) }}>
          <label className="mgc-label" htmlFor="magi-chat-input">Tanya Magi</label>
          <span className="mgc-input-row">
            <input
              id="magi-chat-input"
              ref={inputRef}
              className="mgc-input"
              type="text"
              value={input}
              maxLength={MAGI_MAX_PERTANYAAN}
              autoComplete="off"
              placeholder="Contoh: Kulit pisang masuk bak apa?"
              disabled={memuat}
              onChange={(event) => setInput(event.target.value)}
            />
            <button className="mgc-send" type="submit" disabled={memuat || !input.trim()} aria-label="Kirim pertanyaan">
              <SendHorizontal aria-hidden="true" /><span>Kirim</span>
            </button>
          </span>
          <span className="mgc-counter" aria-live="polite">{input.length}/{MAGI_MAX_PERTANYAAN} karakter</span>
        </form>
      </section>
    </div>
  )
}

// Tombol pembuka panel — dipakai di hero portal dan di drawer.
export function MagiChatButton({ onOpen, className }: { onOpen: () => void; className?: string }) {
  return (
    <button type="button" className={className ?? 'text-button'} onClick={onOpen}>
      <MessageCircleQuestion aria-hidden="true" />Tanya Magi
    </button>
  )
}
