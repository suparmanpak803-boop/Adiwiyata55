'use client'

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, Check, ChevronLeft, ChevronRight, Clock3, ExternalLink, Leaf, Menu, Moon, Play, Search, Share2, Sun, X } from 'lucide-react'
import Image from 'next/image'
import { CountUp, Reveal } from '@/components/animations'
import { AdiwiyataLogoMark } from '@/components/adiwiyata/logo-mark'
import type { EducationVideo } from '@/lib/education-videos'
import { VideoQuiz } from '@/components/education/video-quiz'
import './education.css'

const categories = ['Semua', 'Pemilahan Sampah', 'Daur Ulang', 'Kompos', 'Wadah Makan Ramah Lingkungan', 'Kegiatan Adiwiyata SMAN 55']

function isNewVideo(publishedAt: string | null) {
  if (!publishedAt) return false
  const todayInJakarta = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
  const ageInDays = (Date.parse(`${todayInJakarta}T00:00:00Z`) - Date.parse(`${publishedAt}T00:00:00Z`)) / (24 * 60 * 60 * 1000)
  return ageInDays >= 0 && ageInDays <= 14
}

// "3 bulan lalu" dari publishedAt; kosong bila tanggal tidak ada atau
// di masa depan. Jumlah tontonan tidak ada di database, tidak ditampilkan.
function waktuRelatif(publishedAt: string | null): string {
  if (!publishedAt) return ''
  const hari = Math.floor((Date.now() - Date.parse(`${publishedAt}T00:00:00+07:00`)) / 86400000)
  if (!Number.isFinite(hari) || hari < 0) return ''
  if (hari === 0) return 'hari ini'
  if (hari === 1) return 'kemarin'
  if (hari < 30) return `${hari} hari lalu`
  const bulan = Math.floor(hari / 30)
  if (bulan < 12) return `${bulan} bulan lalu`
  return `${Math.floor(bulan / 12)} tahun lalu`
}

function VideoThumbnail({ video, featured = false, eager = false, hemat = true }: { video: EducationVideo; featured?: boolean; eager?: boolean; hemat?: boolean }) {
  const [failedId, setFailedId] = useState('')
  // Galeri Hemat: poster ringan mqdefault (320px) sebagai bawaan;
  // hqdefault (480px) hanya pada mode penuh. Poster selalu muat malas
  // kecuali unggulan mode penuh.
  const source = video.videoId ? `https://i.ytimg.com/vi/${video.videoId}/${hemat ? 'mqdefault' : 'hqdefault'}.jpg` : ''
  const failed = !source || failedId === video.videoId
  return (
    <div className={`education-thumbnail${featured ? ' is-featured' : ''}`}>
      {/* Thumbnail dekoratif: judul video ada sebagai teks di kartu. */}
      {!failed ? <img src={source} alt="" width={hemat ? 320 : 480} height={hemat ? 180 : 270} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailedId(video.videoId)} onLoad={(event) => { if (event.currentTarget.naturalWidth < 200) setFailedId(video.videoId) }} /> : <div className="education-thumbnail-fallback" aria-hidden="true"><Leaf aria-hidden="true" /><span>Video Adiwiyata</span></div>}
      <span className="education-play-mark" aria-hidden="true"><Play fill="currentColor" /></span>
      {video.duration && <span className="education-duration">{video.duration}</span>}
      {isNewVideo(video.publishedAt) && <span className="education-new-badge">Baru</span>}
    </div>
  )
}

// Facade pemutar: thumbnail resmi + tombol putar besar. Embed
// youtube-nocookie baru dimuat sesudah pengunjung menekan putar,
// jadi tidak ada iframe YouTube di muatan pertama halaman.
function VideoFacade({ video, onPlay, eager = false, hemat = true }: { video: EducationVideo; onPlay: () => void; eager?: boolean; hemat?: boolean }) {
  if (!video.videoId) return <VideoEmbed video={video} />
  return (
    <button type="button" className="education-facade" onClick={onPlay} aria-label={`Putar video ${video.title}`}>
      <VideoThumbnail video={video} featured eager={eager} hemat={hemat} />
      <span className="education-facade-play" aria-hidden="true"><Play fill="currentColor" /></span>
    </button>
  )
}

function VideoEmbed({ video }: { video: EducationVideo }) {
  if (!video.videoId) return <div className="education-embed-fallback" role="status"><Leaf aria-hidden="true" /><strong>Video belum ditautkan</strong><span>Admin dapat menambahkan tautan YouTube pada baris video di sheet Video_Edukasi.</span></div>
  return <iframe className="education-iframe" src={`https://www.youtube-nocookie.com/embed/${video.videoId}?autoplay=1&rel=0&cc_load_policy=1`} title={video.title} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
}

function keyPoints(video: EducationVideo) {
  const pointsByCategory: Record<string, string[]> = {
    'Pemilahan Sampah': ['Kenali jenis sampah sebelum membuangnya.', 'Pisahkan sampah organik, anorganik, dan bahan berbahaya.', 'Mulai memilah dari kelas dan rumah.'],
    'Daur Ulang': ['Pilih bahan yang bisa didaur ulang.', 'Pastikan kemasan bersih dan kering.', 'Gunakan kembali barang sebelum mendaur ulangnya.'],
    Kompos: ['Pilih sisa organik yang sesuai untuk kompos.', 'Jaga campuran tetap seimbang dan tidak terlalu basah.', 'Manfaatkan kompos untuk tanaman sekolah.'],
    'Wadah Makan Ramah Lingkungan': ['Bawa wadah makan dan tumbler dari rumah.', 'Gunakan berulang kali dan rawat agar tetap bersih.', 'Tolak alat makan sekali pakai bila tidak diperlukan.'],
    'Kegiatan Adiwiyata SMAN 55': ['Aksi lingkungan dilakukan bersama warga sekolah.', 'Kebiasaan kecil yang konsisten memberi dampak.', 'Jaga kebersihan dan rawat fasilitas bersama.'],
  }
  return pointsByCategory[video.category] ?? pointsByCategory['Pemilahan Sampah']
}

export function EducationVideosPage({ videos, loadError, initialVideoId = '' }: { videos: EducationVideo[]; loadError: string | null; initialVideoId?: string }) {
  const [category, setCategory] = useState('Semua')
  const [search, setSearch] = useState('')
  const [activeVideo, setActiveVideo] = useState<EducationVideo | null>(() => videos.find((video) => video.videoId && video.videoId === initialVideoId) ?? null)
  const [shareMessage, setShareMessage] = useState('')
  const [announcement, setAnnouncement] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [darkMode, setDarkMode] = useState<boolean | null>(null)
  const [playing, setPlaying] = useState(false)
  // Mode hemat kuota bawaan aktif: poster ringan, video tidak dimuat
  // sebelum tombol putar ditekan, transkrip bisa dibaca tanpa video.
  const [modeHemat, setModeHemat] = useState(true)
  const rowRef = useRef<HTMLDivElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  // View hanya dicatat saat video benar-benar diputar, sekali per
  // pembukaan dialog, bukan saat kartu/dialog sekadar dibuka.
  const viewTercatatRef = useRef<Set<string>>(new Set())
  const dialogRef = useRef<HTMLDialogElement>(null)
  const menuDialogRef = useRef<HTMLDialogElement>(null)
  const featuredVideo = videos[0] ?? null
  const filteredVideos = useMemo(() => videos.filter((video) => (category === 'Semua' || video.category === category) && video.title.toLocaleLowerCase('id').includes(search.trim().toLocaleLowerCase('id'))), [videos, category, search])
  const relatedVideos = useMemo(() => {
    if (!activeVideo) return []
    const otherVideos = videos.filter((video) => video !== activeVideo)
    const sameCategory = otherVideos.filter((video) => video.category === activeVideo.category)
    return (sameCategory.length ? sameCategory : otherVideos).slice(0, 3)
  }, [videos, activeVideo])
  const nextVideo = activeVideo ? videos[(videos.indexOf(activeVideo) + 1) % Math.max(videos.length, 1)] : null

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (activeVideo && !dialog.open) { dialog.showModal(); dialog.querySelector<HTMLButtonElement>('.education-dialog-close')?.focus() }
    if (!activeVideo && dialog.open) dialog.close()
  }, [activeVideo])

  useEffect(() => {
    const savedTheme = document.documentElement.dataset.theme
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    setDarkMode(savedTheme ? savedTheme === 'dark' : prefersDark)
  }, [])

  useEffect(() => {
    if (darkMode !== null) document.documentElement.dataset.theme = darkMode ? 'dark' : 'light'
  }, [darkMode])

  useEffect(() => {
    const dialog = menuDialogRef.current
    if (!dialog) return
    if (menuOpen && !dialog.open) dialog.showModal()
    if (!menuOpen && dialog.open) dialog.close()
  }, [menuOpen])

  function updateShareUrl(video: EducationVideo, method: 'pushState' | 'replaceState') {
    const url = new URL(window.location.href)
    if (video.videoId) url.searchParams.set('video', video.videoId)
    else url.searchParams.delete('video')
    window.history[method](null, '', `${url.pathname}${url.search}${url.hash}`)
  }

  function catatViewSaatPutar(video: EducationVideo) {
    if (!video.videoId || viewTercatatRef.current.has(video.videoId)) return
    viewTercatatRef.current.add(video.videoId)
    void fetch('/api/education-videos/view', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ videoId: video.videoId, title: video.title }),
    }).catch(() => undefined)
  }

  function openVideo(video: EducationVideo, method: 'pushState' | 'replaceState' = 'pushState', langsungPutar = false) {
    if (method === 'pushState') openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    viewTercatatRef.current = new Set()
    setPlaying(langsungPutar)
    setActiveVideo(video)
    setShareMessage('')
    updateShareUrl(video, method)
    if (langsungPutar) catatViewSaatPutar(video)
  }

  function closeVideo() {
    setPlaying(false)
    setActiveVideo(null)
    openerRef.current?.focus()
    setShareMessage('')
    const url = new URL(window.location.href)
    url.searchParams.delete('video')
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
  }

  async function copyVideoLink() {
    if (!activeVideo?.videoId) return
    const url = new URL(window.location.href)
    url.searchParams.set('video', activeVideo.videoId)
    try {
      await navigator.clipboard.writeText(url.toString())
      setShareMessage('Tautan video berhasil disalin.')
    } catch {
      setShareMessage('Browser belum mengizinkan penyalinan tautan. Salin alamat halaman ini secara manual.')
    }
  }

  function shareOnWhatsApp() {
    if (!activeVideo?.videoId) return
    const url = new URL(`/edukasi?video=${activeVideo.videoId}`, window.location.origin)
    const shareUrl = `https://wa.me/?text=${encodeURIComponent(`${activeVideo.title}: ${url.toString()}`)}`
    window.open(shareUrl, '_blank', 'noopener,noreferrer')
  }

  function geserGaleri(arah: 1 | -1) {
    const row = rowRef.current
    if (!row) return
    const kartu = row.querySelector<HTMLElement>('.education-video-card')
    const jarak = kartu ? kartu.offsetWidth + 16 : row.clientWidth * 0.8
    row.scrollBy({ left: arah * jarak, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAnnouncement(search.trim() ? `Hasil pencarian untuk ${search.trim()}.` : 'Menampilkan semua video.')
  }

  return (
    <main className="education-site" id="isi-utama" tabIndex={-1} data-theme={darkMode === null ? undefined : darkMode ? 'dark' : 'light'}>
      <header className="education-header"><button className="education-menu-toggle" type="button" aria-label="Buka menu navigasi" aria-expanded={menuOpen} aria-controls="education-navigation-drawer" onClick={() => setMenuOpen(true)}><Menu aria-hidden="true" /></button><a className="education-brand" href="/adiwiyata" aria-label="Adiwiyata 55, beranda"><span className="education-brand-mark"><AdiwiyataLogoMark /></span><span><strong>Adiwiyata <i>55</i></strong><small>VIDEO EDUKASI</small></span></a><nav className="education-main-nav" aria-label="Navigasi edukasi"><a className="is-current" href="/edukasi" aria-current="page">Edukasi</a><a href="/sign-in">Portal Adiwiyata <ExternalLink aria-hidden="true" /></a></nav><div className="education-header-controls"><button className="education-theme-toggle" type="button" aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'} onClick={() => setDarkMode((value) => !(value ?? false))}>{darkMode ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}</button></div></header>
      <dialog ref={menuDialogRef} className="education-menu-dialog" aria-labelledby="education-menu-title" onCancel={(event) => { event.preventDefault(); setMenuOpen(false) }} onClick={(event) => { if (event.target === event.currentTarget) setMenuOpen(false) }}><div className="education-menu-drawer" id="education-navigation-drawer"><div className="education-menu-drawer-heading"><strong id="education-menu-title">MENU UTAMA</strong><button className="education-theme-toggle" type="button" aria-label="Tutup menu" onClick={() => setMenuOpen(false)}><X aria-hidden="true" /></button></div><nav><a href="/adiwiyata">Beranda Adiwiyata <ArrowRight aria-hidden="true" /></a>{featuredVideo ? <a href="#video-pilihan" onClick={() => setMenuOpen(false)}>Video unggulan <ArrowRight aria-hidden="true" /></a> : <a href="#pustaka-video" onClick={() => setMenuOpen(false)}>Pustaka video <ArrowRight aria-hidden="true" /></a>}<a href="/sign-in">Portal Adiwiyata <ExternalLink aria-hidden="true" /></a></nav></div></dialog>

      <section className="education-hero" aria-labelledby="education-page-title"><div className="education-hero-copy"><span className="education-overline">BELAJAR · MEMILAH · BERGERAK</span><h1 id="education-page-title">Video Edukasi<br /><em>Lingkungan</em></h1><p>Kenali cara memilah sampah, mengurangi barang sekali pakai, dan ikut bergerak bersama Adiwiyata SMAN 55 Jakarta.</p>{videos.length === 0 ? <a className="education-primary-link adi-riak" href="/adiwiyata#kegiatan">Lihat cara memilah sampah <ArrowRight aria-hidden="true" /></a> : <a className="education-primary-link adi-riak" href={featuredVideo ? '#video-pilihan' : '#pustaka-video'}>Mulai belajar <ArrowRight aria-hidden="true" /></a>}</div><div className="education-hero-art" aria-hidden="true"><span className="education-art-ring" />{/* Logo tampil 168px; berkas asli 640px/98 KB. Lewat optimizer
    next/image supaya HP mengunduh versi seukuran tampilnya
    (audit performa 28 Des 2026). */}
<Image className="education-art-logo" src="/adiwiyata-logo.png" alt="" width={336} height={336} sizes="168px" /><span className="education-art-caption">AKSI KECIL<br />DAMPAK BAIK</span></div><span className="education-hero-index">EDUKASI LINGKUNGAN · SMAN 55 JAKARTA</span></section>

      {featuredVideo ? <section className="education-featured-section" id="video-pilihan" aria-labelledby="featured-heading"><div className="education-section-heading"><div><span className="education-overline">PILIHAN UNTUKMU</span><h2 id="featured-heading">Video unggulan</h2></div><span className="education-featured-count">01 / {String(videos.length).padStart(2, '0')}</span></div><Reveal><article className="education-featured-card"><div className="education-featured-media"><VideoFacade eager={!modeHemat} hemat={modeHemat} video={featuredVideo} onPlay={() => openVideo(featuredVideo, 'pushState', true)} /></div><div className="education-featured-copy"><span className="education-category-label">{featuredVideo.category}</span>{isNewVideo(featuredVideo.publishedAt) && <span className="education-new-badge">Baru</span>}<h3>{featuredVideo.title}</h3><p>{featuredVideo.description || 'Video edukasi untuk mengenal langkah sederhana menjaga lingkungan.'}</p><div className="education-featured-meta"><span><Clock3 aria-hidden="true" />{featuredVideo.duration || 'Durasi tidak tersedia'}</span><button className="education-text-link" type="button" onClick={() => openVideo(featuredVideo)}>Ringkasan & kuis <ArrowRight aria-hidden="true" /></button></div></div></article></Reveal></section> : null}

      <section className="education-library" id="pustaka-video" aria-labelledby="video-library-heading"><div className="education-section-heading"><div className="education-gallery-head"><img className="education-youtube-logo" src="/youtube-logo.svg" alt="" width={48} height={48} /><div><h2 id="video-library-heading">Pustaka video</h2><p>Pilihan video lingkungan dari pengelola Adiwiyata SMAN 55 Jakarta. Gambar sampul dimuat dari YouTube; video baru diputar lewat youtube-nocookie sesudah tombol putar ditekan.</p></div></div>{videos.length > 0 && <span className="education-library-count"><CountUp value={filteredVideos.length} /> video</span>}</div>{videos.length > 0 && <div className="education-hemat-bar"><div role="group" aria-label="Pilihan hemat kuota"><button type="button" className={modeHemat ? 'education-filter-chip is-active' : 'education-filter-chip'} aria-pressed={modeHemat} onClick={() => setModeHemat(true)}>Hemat kuota</button><button type="button" className={!modeHemat ? 'education-filter-chip is-active' : 'education-filter-chip'} aria-pressed={!modeHemat} onClick={() => setModeHemat(false)}>Poster penuh</button></div><p>{modeHemat ? 'Mode hemat: gambar sampul kecil, video baru dimuat sesudah tombol putar ditekan, dan transkrip bisa dibaca tanpa memutar video. Untuk kualitas video terendah, buka di YouTube lalu pilih 144p atau 240p pada pengaturan pemutar.' : 'Mode poster penuh: gambar sampul lebih besar dan tajam, memakai kuota lebih banyak.'}</p></div>}
        {videos.length > 0 && <div className="education-filter-tools"><div className="education-filter-chips" role="group" aria-label="Filter kategori video">{categories.map((item) => <button className={category === item ? 'education-filter-chip is-active' : 'education-filter-chip'} key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}</div><form className="education-search" role="search" onSubmit={submitSearch}><label className="sr-only" htmlFor="education-video-search">Cari judul video</label><Search aria-hidden="true" /><input id="education-video-search" type="search" placeholder="Cari judul video" value={search} onChange={(event) => setSearch(event.target.value)} /><button type="submit">Cari</button></form></div>}<p className="sr-only" aria-live="polite">{announcement}</p>
        {loadError && videos.length === 0 ? <div className="education-empty-state" role="status"><span className="education-empty-icon"><Leaf aria-hidden="true" /></span><h3>Video edukasi belum dapat dimuat</h3><p>Materi belum dapat dimuat saat ini. Silakan kembali lagi nanti, atau hubungi pengelola Adiwiyata SMAN 55.</p></div> : videos.length === 0 ? <div className="education-empty-state" role="status"><span className="education-empty-icon"><Leaf aria-hidden="true" /></span><h3>Belum ada video yang diterbitkan</h3><p>Pengelola belum menerbitkan video edukasi di halaman ini. Struktur hematnya sudah siap: poster ringan, video dimuat hanya sesudah tombol putar ditekan, dan transkrip wajib sebelum video ditayangkan. Sambil menunggu, belajar limbah B3 lewat modul teks yang ringan, atau baca materi memilah sampah di beranda Adiwiyata.</p><a className="education-primary-button education-empty-reset adi-riak" href="/b3">Buka Modul Limbah B3</a><a className="education-primary-button education-empty-reset adi-riak" href="/adiwiyata">Ke beranda Adiwiyata</a><div className="education-topik-grid" aria-label="Materi teks yang sudah bisa dipelajari sekarang"><a className="education-topik-card adi-riak" href="/bak"><span className="education-topik-label">LIMA BAK</span><strong>Memilah sampah lima bak</strong><span>Organik, anorganik, kertas, residu, dan B3, plus timbangan dan piket bak.</span></a><a className="education-topik-card adi-riak" href="/b3"><span className="education-topik-label">LIMBAH B3</span><strong>Modul Limbah B3</strong><span>Materi teks, skenario, dan kuis B3 yang ringan dibuka di HP.</span></a><a className="education-topik-card adi-riak" href="/adiwiyata/program"><span className="education-topik-label">PROGRAM</span><strong>Program dan kegiatan</strong><span>Masalah, aksi, dan bukti kegiatan lingkungan warga sekolah.</span></a></div></div> : filteredVideos.length ? <div className="education-row-wrap"><button type="button" className="education-row-arrow education-row-arrow--prev" aria-label="Video sebelumnya" onClick={() => geserGaleri(-1)}><ChevronLeft aria-hidden="true" /></button><div className="education-video-row" ref={rowRef}>{filteredVideos.map((video, index) => <button className="education-video-card" key={`${video.videoId}-${video.title}`} type="button" onClick={() => openVideo(video)} aria-label={`Buka pemutar video: ${video.title}`}><VideoThumbnail eager={!modeHemat && index < 3} hemat={modeHemat} video={video} /><span className="education-video-card-copy"><strong>{video.title}</strong><span className="education-card-meta">{video.category}{waktuRelatif(video.publishedAt) ? ` · ${waktuRelatif(video.publishedAt)}` : ''} · {(video.transkrip ?? '').trim() ? 'Ada transkrip' : 'Belum ada transkrip'}</span></span></button>)}</div><button type="button" className="education-row-arrow education-row-arrow--next" aria-label="Video berikutnya" onClick={() => geserGaleri(1)}><ChevronRight aria-hidden="true" /></button></div> : <div className="education-empty-state"><span className="education-empty-icon"><Search aria-hidden="true" /></span><h3>Video belum ditemukan</h3><p>Coba kata pencarian atau kategori yang berbeda, atau kembali ke semua topik.</p><button className="education-primary-button education-empty-reset" type="button" onClick={() => { setCategory(categories[0]); setSearch('') }}>Lihat semua video</button></div>}
      </section>

      <Reveal><section className="education-callout"><div className="education-callout-mark"><Leaf aria-hidden="true" /></div><div><span className="education-overline">LANGKAH KECIL, DAMPAK BESAR</span><h2>Peduli bumi dimulai dari kebiasaan kita.</h2><p>Pilah sampah dari sumbernya, gunakan kembali, dan ajak teman bergerak bersama.</p></div><a href="/adiwiyata/program">Lihat program Adiwiyata <ArrowRight aria-hidden="true" /></a><a href="/sign-in">Jelajahi portal Adiwiyata <ArrowRight aria-hidden="true" /></a></section></Reveal>

      <footer className="education-footer"><a className="education-brand" href="/adiwiyata" aria-label="Adiwiyata 55, beranda"><span className="education-brand-mark"><AdiwiyataLogoMark /></span><span><strong>Adiwiyata <i>55</i></strong><small>SMAN 55 JAKARTA</small></span></a><p>Belajar peduli, bergerak bersama, menjaga bumi.</p><a href="/privasi">Kebijakan Privasi</a><span>© {new Date().getFullYear()} Adiwiyata SMAN 55 Jakarta</span></footer>

      <dialog ref={dialogRef} className="education-dialog" aria-labelledby="video-dialog-title" onKeyDown={(event) => { if (event.key === 'Escape') { event.preventDefault(); closeVideo() } }} onCancel={(event) => { event.preventDefault(); closeVideo() }} onClick={(event) => { if (event.target === event.currentTarget) closeVideo() }}>
        {activeVideo && <div className="education-dialog-scroll" data-lenis-prevent><div className="education-dialog-top"><span className="education-overline">VIDEO EDUKASI · {activeVideo.category}</span><button className="education-dialog-close" type="button" aria-label="Tutup pemutar video" onClick={closeVideo}><X aria-hidden="true" /></button></div><div className="education-dialog-player">{playing ? <VideoEmbed video={activeVideo} /> : <VideoFacade eager={!modeHemat} hemat={modeHemat} video={activeVideo} onPlay={() => { setPlaying(true); catatViewSaatPutar(activeVideo) }} />}</div><div className="education-dialog-content"><div className="education-dialog-title-row"><div><h2 id="video-dialog-title">{activeVideo.title}</h2><p>{activeVideo.description}</p></div>{activeVideo.duration && <span className="education-duration-text"><Clock3 aria-hidden="true" />{activeVideo.duration}</span>}</div><section className="education-key-points" aria-labelledby="key-points-title"><span className="education-overline">PENGINGAT UMUM</span><h3 id="key-points-title">Pengingat umum topik ini</h3><p className="education-key-points-note">Poin berikut pengingat umum kategori {activeVideo.category}, bukan ringkasan isi video ini.</p><ul>{keyPoints(activeVideo).map((point) => <li key={point}><Check aria-hidden="true" />{point}</li>)}</ul></section><section className="education-transkrip" aria-labelledby="transkrip-title"><span className="education-overline">BACA TANPA VIDEO</span><h3 id="transkrip-title">Transkrip</h3>{(activeVideo.transkrip ?? '').trim() ? <div className="education-transkrip-isi">{activeVideo.transkrip.split(/\n{2,}/).map((paragraf, i) => <p key={i}>{paragraf}</p>)}</div> : <p className="education-transkrip-kosong">Transkrip video ini belum tersedia. Transkrip wajib diisi pengelola sebelum video dipakai untuk belajar, supaya bisa dibaca tanpa memutar video dan hemat kuota.</p>}{activeVideo.videoId && <p className="education-transkrip-catatan">Hemat kuota saat menonton: buka video di YouTube lalu pilih kualitas 144p atau 240p pada pengaturan pemutar, atau unduh saat memakai Wi-Fi. <a href={`https://www.youtube.com/watch?v=${activeVideo.videoId}`} target="_blank" rel="noopener noreferrer">Buka di YouTube</a></p>}</section><div className="education-share-row"><button className="education-outline-button" type="button" disabled={!activeVideo.videoId} onClick={() => { void copyVideoLink() }}><Share2 aria-hidden="true" />Bagikan tautan</button>{activeVideo.videoId && <button className="education-outline-button" type="button" onClick={shareOnWhatsApp}><Share2 aria-hidden="true" />WhatsApp</button>}<span className="education-share-feedback" role="status" aria-live="polite">{shareMessage}</span></div><VideoQuiz />
        {relatedVideos.length > 0 && <section className="education-related" aria-labelledby="related-heading"><div className="education-subheading"><span className="education-overline">LANJUTKAN BELAJAR</span><h3 id="related-heading">Video terkait</h3></div><div className="education-related-list">{relatedVideos.map((video) => <button type="button" key={`${video.videoId}-${video.title}`} onClick={() => openVideo(video, 'replaceState')}><VideoThumbnail video={video} hemat={modeHemat} /><span><small>{video.category}</small><strong>{video.title}</strong></span><ArrowRight aria-hidden="true" /></button>)}</div></section>}
        <div className="education-next-row">{nextVideo && videos.length > 1 ? <button className="education-primary-button" type="button" onClick={() => openVideo(nextVideo, 'replaceState')}>Video berikutnya <ArrowRight aria-hidden="true" /></button> : <span>Itu dia materi yang tersedia untuk saat ini.</span>}</div></div></div>}
      </dialog>
    </main>
  )
}
