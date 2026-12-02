'use client'

// Pencarian publik di header: tombol ikon kaca pembesar yang membuka
// panel pencarian (bukan kolom permanen, supaya header yang sempit
// tidak overflow). Indeks dimuat malas dari /api/cari saat panel
// pertama dibuka, lalu pencarian berjalan client-side (tanpa kata
// kunci, semua kata harus cocok di judul/deskripsi/kategori).
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Search, X } from 'lucide-react'
import type { CariItem } from '@/app/api/cari/route'

function normalisasi(teks: string): string {
  return teks
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function SiteSearch() {
  const [terbuka, setTerbuka] = useState(false)
  const [kata, setKata] = useState('')
  const [item, setItem] = useState<CariItem[] | null>(null)
  const [memuat, setMemuat] = useState(false)
  const [galat, setGalat] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Muat indeks sekali, saat panel pertama dibuka.
  useEffect(() => {
    if (!terbuka || item !== null || memuat) return
    let batal = false
    setMemuat(true)
    fetch('/api/cari', { credentials: 'same-origin' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json() as Promise<{ items: CariItem[]; error: string | null }>
      })
      .then((data) => {
        if (batal) return
        setItem(data.items)
        if (data.error) setGalat(data.error)
      })
      .catch(() => {
        if (!batal) setGalat('Pencarian belum dapat dimuat. Coba lagi nanti.')
      })
      .finally(() => {
        if (!batal) setMemuat(false)
      })
    return () => {
      batal = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terbuka])

  useEffect(() => {
    if (terbuka) inputRef.current?.focus()
  }, [terbuka])

  useEffect(() => {
    if (!terbuka) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTerbuka(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [terbuka])

  const hasil = useMemo(() => {
    if (!item) return []
    const kataKunci = normalisasi(kata)
      .split(' ')
      .filter((bagian) => bagian.length > 0)
    if (kataKunci.length === 0) return []
    return item.filter((entri) => {
      const haystack = normalisasi(`${entri.title} ${entri.description} ${entri.category}`)
      return kataKunci.every((bagian) => haystack.includes(bagian))
    })
  }, [item, kata])

  const sudahMengetik = normalisasi(kata).length > 0
  const artikel = hasil.filter((entri) => entri.kind === 'artikel')
  const video = hasil.filter((entri) => entri.kind === 'video')

  function tutup() {
    setTerbuka(false)
    setKata('')
  }

  return (
    <>
      <button
        className="adi-search-toggle"
        type="button"
        aria-label="Cari artikel dan video edukasi"
        aria-expanded={terbuka}
        aria-controls="adi-search-panel"
        onClick={() => (terbuka ? tutup() : setTerbuka(true))}
      >
        <Search aria-hidden="true" />
      </button>
      {terbuka && (
        <div className="adi-search-scrim" role="presentation" onClick={tutup}>
          <section
            className="adi-search-panel"
            id="adi-search-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Pencarian"
            data-lenis-prevent
            onClick={(event) => event.stopPropagation()}
          >
            <div className="adi-search-box">
              <Search aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                value={kata}
                onChange={(event) => setKata(event.target.value)}
                placeholder="Cari artikel atau video edukasi..."
                aria-label="Cari artikel atau video edukasi"
                autoComplete="off"
              />
              <button type="button" aria-label="Tutup pencarian" onClick={tutup}>
                <X aria-hidden="true" />
              </button>
            </div>
            <div className="adi-search-results">
              {memuat && <p className="adi-search-note">Memuat pencarian...</p>}
              {!memuat && galat && item === null && (
                <p className="adi-search-note" role="alert">
                  {galat}
                </p>
              )}
              {!memuat && item !== null && !sudahMengetik && (
                <p className="adi-search-note">
                  Ketik kata kunci untuk mencari {item.length} konten: artikel dan video edukasi.
                </p>
              )}
              {!memuat && sudahMengetik && hasil.length === 0 && (
                <p className="adi-search-note" role="status">
                  Tidak ditemukan hasil untuk &ldquo;{kata.trim()}&rdquo;. Coba kata lain.
                </p>
              )}
              {artikel.length > 0 && (
                <div className="adi-search-group">
                  <span className="adi-search-group-label">Artikel &amp; Berita</span>
                  <ul>
                    {artikel.map((entri) => (
                      <li key={`artikel-${entri.title}`}>
                        <a href={entri.href}>
                          <span className="adi-search-kind">{entri.category}</span>
                          <strong>{entri.title}</strong>
                          <small>{entri.description}</small>
                          <span className="adi-search-meta">
                            {entri.meta} <ArrowRight aria-hidden="true" />
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {video.length > 0 && (
                <div className="adi-search-group">
                  <span className="adi-search-group-label">Video Edukasi</span>
                  <ul>
                    {video.map((entri) => (
                      <li key={`video-${entri.href}`}>
                        <a href={entri.href}>
                          <span className="adi-search-kind">{entri.category}</span>
                          <strong>{entri.title}</strong>
                          <small>{entri.description}</small>
                          <span className="adi-search-meta">
                            {entri.meta ? `${entri.meta} ` : ''}
                            <ArrowRight aria-hidden="true" />
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <p className="adi-search-hint">Tekan Esc untuk menutup</p>
          </section>
        </div>
      )}
    </>
  )
}
