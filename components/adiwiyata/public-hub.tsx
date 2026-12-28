'use client'

import { useEffect, useRef, useState } from 'react'
import { useKurungFokus } from '@/components/focus-trap'
import Link from 'next/link'
import { motion } from 'motion/react'
import { Reveal, WordReveal, fadeUpChild, revealViewport, staggerParent } from '@/components/animations'
import { ArrowRight, BookOpen, CalendarDays, ChevronDown, Leaf, Menu, Moon, Sun, X } from 'lucide-react'
import { AdiwiyataLogoMark } from '@/components/adiwiyata/logo-mark'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import { SiteSearch } from '@/components/adiwiyata/site-search'

const GreenActionQuiz = dynamic(() => import('@/components/adiwiyata/green-action-quiz').then((m) => m.GreenActionQuiz))
const AliranLimaBak = dynamic(() => import('@/components/adiwiyata/aliran-lima-bak').then((m) => m.AliranLimaBak))
const AboutSection = dynamic(() => import('@/components/adiwiyata/about-section').then((m) => m.AboutSection))
import { HomeSlider } from '@/components/adiwiyata/home-slider'
import type { SliderPageData } from '@/lib/slider/data'
import type { AdiwiyataDocument } from '@/lib/documents'
import { DEFAULT_ADIWIYATA_SITE_CONTENT, type AdiwiyataSiteContent } from '@/lib/adiwiyata-site-content'
const StrukturPohon = dynamic(() => import('@/components/adiwiyata/struktur-pohon').then((m) => m.StrukturPohon))
import type { StrukturPetugas } from '@/lib/struktur-petugas-data'
import type { ProgresTeratai } from '@/lib/progres-teratai'
import './header-footer.css'

function FotoPublik({ src, alt, className, width = 800, height = 600 }: { src: string; alt: string; className?: string; width?: number; height?: number }) {
  if (src.startsWith('/')) {
    return <Image className={className} src={src} alt={alt} width={width} height={height} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px" loading="lazy" />
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={className} src={src} alt={alt} loading="lazy" />
}

// Tahap 1 desain SubQ (28 Des 2026): tiap kartu program memuat tiga
// baris Masalah, Aksi, Bukti. Aksi memakai deskripsi kegiatan yang
// sudah tercatat, Bukti memakai tanggal dan foto yang benar-benar
// ada; tidak ada foto, tanggal, atau angka yang dikarang. Baris
// Masalah adalah bingkai kebutuhan umum per kategori, bukan klaim
// kejadian tertentu.
const MASALAH_PER_KATEGORI: Record<string, string> = {
  Penghijauan: 'Area hijau sekolah perlu tanaman yang dibibitkan, ditanam, dan dirawat berkelanjutan.',
  Hidroponik: 'Tanaman hidroponik hanya tumbuh baik bila nutrisi, pH, dan suhu air dipantau rutin.',
  Kebersihan: 'Area sekolah yang dipakai setiap hari cepat kotor bila tidak dibersihkan terjadwal.',
  'Pengelolaan Sampah': 'Sampah warga sekolah harus dipilah dan dikelola supaya tidak menumpuk.',
}

function BarisMasalahAksiBukti({ item }: { item: AdiwiyataSiteContent['activities'][number] }) {
  const jumlahFoto = item.images?.length ?? 0
  return <dl className="adi-mab">
    <div><dt>Masalah</dt><dd>{MASALAH_PER_KATEGORI[item.category] ?? 'Lingkungan sekolah perlu dirawat bersama oleh warga sekolah.'}</dd></div>
    <div><dt>Aksi</dt><dd>{item.description}</dd></div>
    <div><dt>Bukti</dt><dd>{jumlahFoto > 0 ? `${jumlahFoto} foto dokumentasi kegiatan, tercatat ${item.date}.` : `Kegiatan tercatat ${item.date}; foto dokumentasi belum dilampirkan.`}</dd></div>
  </dl>
}


// Tahap 2 desain SubQ: teratai mekar sebagai progres laporan
// terverifikasi. Delapan kelopak; kelopak terbuka sebanyak serah
// terima piket yang sudah diverifikasi guru (maksimal 8 tampil,
// angka aslinya tetap ditulis apa adanya). Data nyata dari server,
// tanpa angka karangan; bagian ini hilang bila data tidak ada.
function TerataiMekar({ progres }: { progres: ProgresTeratai }) {
  const terbuka = Math.min(8, progres.piketTerverifikasi)
  return <section className="adi-teratai" aria-labelledby="adi-teratai-judul">
    <div className="adi-teratai-visual" aria-hidden="true">
      <span className="adi-teratai-riak" /><span className="adi-teratai-riak adi-teratai-riak-2" />
      <svg viewBox="0 0 200 120" className="adi-teratai-svg" role="presentation">
        <ellipse cx="52" cy="98" rx="44" ry="13" className="adi-daun" />
        <ellipse cx="150" cy="102" rx="38" ry="11" className="adi-daun adi-daun-2" />
        {Array.from({ length: 8 }, (_, i) => {
          const sudut = -70 + i * 20
          const mekar = i < terbuka
          return <path key={i} d="M100 96 C 88 70, 90 44, 100 26 C 110 44, 112 70, 100 96 Z"
            className={`adi-kelopak${mekar ? ' is-mekar' : ''}`}
            transform={`rotate(${mekar ? sudut : sudut * 0.18} 100 96)`} />
        })}
        <circle cx="100" cy="92" r="7" className="adi-teratai-inti" />
      </svg>
    </div>
    <div className="adi-teratai-teks">
      <span className="adi-eyebrow">TERATAI PROGRES</span>
      <h2 id="adi-teratai-judul">Teratai mekar tiap laporan terverifikasi</h2>
      <p>{progres.piketTerverifikasi > 0
        ? `${progres.piketTerverifikasi} serah terima piket bak sudah diverifikasi guru${progres.timbangan30Hari > 0 ? ` dan ${progres.timbangan30Hari} catatan timbangan masuk 30 hari terakhir` : ''}. Satu kelopak terbuka untuk tiap laporan terverifikasi.`
        : 'Kuncupnya masih tertutup: belum ada serah terima piket yang terverifikasi guru. Kelopak pertama terbuka pada laporan terverifikasi pertama.'}</p>
      <div className="adi-teratai-aksi">
        <Link className="adi-primary adi-riak" href="/bak">Lihat Lima Bak dan piket <ArrowRight aria-hidden="true" /></Link>
        <Link className="adi-secondary adi-riak" href="/adiwiyata/program">Program dan kegiatan</Link>
      </div>
    </div>
  </section>
}

type Section = 'beranda' | 'tentang' | 'profil' | 'program' | 'dokumentasi' | 'struktur' | 'publikasi' | 'dokumen'
type PublicDocument = Pick<AdiwiyataDocument, 'title' | 'description' | 'url' | 'category'>

const footerLinks: { label: string; href: string; section?: Section }[] = [
  { label: 'Beranda', href: '/adiwiyata', section: 'beranda' },
  { label: 'Tentang Kami', href: '/adiwiyata/tentang', section: 'tentang' },
  { label: 'Profil', href: '/adiwiyata/profil', section: 'profil' },
  { label: 'Program & Kegiatan', href: '/adiwiyata/program', section: 'program' },
  { label: 'Kader & Dokumentasi', href: '/adiwiyata/dokumentasi', section: 'dokumentasi' },
  { label: 'Struktur Petugas Adiwiyata', href: '/adiwiyata/struktur', section: 'struktur' },
  { label: 'Artikel & Berita', href: '/adiwiyata/publikasi', section: 'publikasi' },
  { label: 'Dokumen & Arsip', href: '/adiwiyata/dokumen', section: 'dokumen' },
  { label: 'Video Edukasi', href: '/edukasi' },
  { label: 'Lima Bak dan Kebiasaan', href: '/bak' },
  { label: 'Kartu Kebiasaan Rumah', href: '/kartu-rumah' },
  { label: 'Portal Adiwiyata', href: '/' },
  { label: 'Kebijakan Privasi', href: '/privasi' },
]

const navigation: { id: Section; label: string }[] = [
  { id: 'beranda', label: 'Beranda' }, { id: 'tentang', label: 'Tentang Kami' }, { id: 'profil', label: 'Profil' }, { id: 'program', label: 'Program & kegiatan' },
  { id: 'dokumentasi', label: 'Kader Adiwiyata' }, { id: 'struktur', label: 'Struktur Adiwiyata' }, { id: 'publikasi', label: 'Artikel & berita' }, { id: 'dokumen', label: 'Dokumen & arsip' },
]


export function AdiwiyataPublicHub({ section = 'beranda', documents = [], content = DEFAULT_ADIWIYATA_SITE_CONTENT, sliderData = { slides: [], settings: { intervalDetik: 5, transisi: 'fade', autoplay: true, tampilPanah: true, tampilDots: true } }, structure = null, tautanPortal = '/portal', progresTeratai = null }: { section?: Section; documents?: PublicDocument[]; content?: AdiwiyataSiteContent; sliderData?: SliderPageData; structure?: StrukturPetugas | null; tautanPortal?: string; progresTeratai?: ProgresTeratai | null }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [headerState, setHeaderState] = useState<'atas' | 'ringkas' | 'sembunyi'>('atas')
  const [darkMode, setDarkMode] = useState<boolean | null>(null)
  const [filter, setFilter] = useState('Semua')
  const [lightbox, setLightbox] = useState<{ src: string; caption: string } | null>(null)
  const lightboxRef = useRef<HTMLDivElement | null>(null)
  useKurungFokus(lightbox !== null, lightboxRef)
  const [openKaders, setOpenKaders] = useState<Set<number>>(new Set())
  const toggleKader = (index: number) => setOpenKaders((prev) => { const next = new Set(prev); if (next.has(index)) next.delete(index); else next.add(index); return next })
  const galleryPhotos = content.activities.flatMap((activity) => (activity.images ?? []).map((src) => ({ src, caption: activity.title })))

  useEffect(() => {
    let lastY = window.scrollY
    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        const y = window.scrollY
        if (menuOpen || y < 24) setHeaderState('atas')
        else if (y > lastY + 6 && y > 160) setHeaderState('sembunyi')
        else if (y < lastY - 4) setHeaderState('ringkas')
        lastY = y
        ticking = false
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [menuOpen])

  useEffect(() => {
    const currentTheme = document.documentElement.dataset.theme
    setDarkMode(currentTheme ? currentTheme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches)
  }, [])

  useEffect(() => {
    if (darkMode !== null) document.documentElement.dataset.theme = darkMode ? 'dark' : 'light'
  }, [darkMode])
  const toggleTema = () => {
    setDarkMode((value) => {
      const next = !value
      try { localStorage.setItem('adiwiyata-tema-tamu', next ? 'dark' : 'light') } catch { /* penyimpanan ditolak browser */ }
      return next
    })
  }
  useEffect(() => {
    if (!lightbox) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setLightbox(null) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [lightbox])
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      document.querySelector<HTMLButtonElement>('.adi-menu-toggle')?.focus()
    }
    document.addEventListener('keydown', onKey)
    // Menu mobile adalah panel setinggi layar: kunci gulir latar
    // selama terbuka (audit 28 Des 2026 wilayah 1). Hanya di lebar
    // <=700px; di desktop nav hanya dropdown, gulir tidak dikunci.
    // Nilai overflow lama dipulihkan persis saat menu ditutup.
    const lebarMobile = window.matchMedia('(max-width: 700px)')
    const overflowLama = document.body.style.overflow
    const terapkanKunci = () => {
      document.body.style.overflow = lebarMobile.matches ? 'hidden' : overflowLama
    }
    terapkanKunci()
    lebarMobile.addEventListener('change', terapkanKunci)
    return () => {
      document.removeEventListener('keydown', onKey)
      lebarMobile.removeEventListener('change', terapkanKunci)
      document.body.style.overflow = overflowLama
    }
  }, [menuOpen])
  const title = section === 'beranda' ? 'Beranda' : section === 'tentang' ? 'Tentang Kami' : content.pages[section].title
  const categories = ['Semua', ...Array.from(new Set(content.activities.map((activity) => activity.category)))]
  const visibleActivities = content.activities.filter((activity) => filter === 'Semua' || activity.category === filter)

  return <main className="adi-site" id="isi-utama" tabIndex={-1}>
    <header className={`adi-header adi-header-${headerState}`}>
      <Link className="adi-brand" href="/adiwiyata" aria-label="Adiwiyata 55, beranda"><span className="adi-brand-mark"><AdiwiyataLogoMark /></span><span><strong>Adiwiyata <i>55</i></strong><small>SMAN 55 JAKARTA</small></span></Link>
      <button className="adi-theme-toggle" type="button" aria-label={darkMode ? 'Aktifkan tema terang' : 'Aktifkan tema gelap'} aria-pressed={darkMode === true} onClick={toggleTema}>{darkMode ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}</button>
      <Link className="adi-main-game adi-riak" href="/game">Main Game</Link>
      {tautanPortal === '/sign-in' && <Link className="adi-masuk adi-riak" href="/sign-in">Masuk</Link>}
      <SiteSearch />
      <button className="adi-menu-toggle" aria-label={menuOpen ? 'Tutup navigasi' : 'Buka navigasi'} aria-expanded={menuOpen} aria-controls="adi-nav" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
      <nav id="adi-nav" className={menuOpen ? 'adi-nav is-open' : 'adi-nav'} aria-label="Navigasi Adiwiyata">{navigation.map((item) => <Link key={item.id} href={item.id === 'beranda' ? '/adiwiyata' : `/adiwiyata/${item.id}`} aria-current={section === item.id ? 'page' : undefined} onClick={() => setMenuOpen(false)}>{item.id === 'beranda' ? 'Beranda' : item.id === 'tentang' ? item.label : content.pages[item.id].title}</Link>)}{tautanPortal !== '/sign-in' && <Link className="adi-nav-portal" href={tautanPortal}>Portal Adiwiyata <ArrowRight aria-hidden="true" /></Link>}<button className="adi-nav-tema" type="button" aria-pressed={darkMode === true} onClick={toggleTema}>{darkMode ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />} {darkMode ? 'Tema terang' : 'Tema gelap'}</button></nav>
    </header>
    {/* Latar menu mobile (CSS hanya menampilkannya <=700px): ketuk
        di luar panel menutup menu, sama seperti Escape. */}
    {menuOpen && <div className="adi-nav-latar" aria-hidden="true" onClick={() => setMenuOpen(false)} />}

    {section === 'beranda' ? <>
      <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>Adiwiyata SMAN 55 Jakarta</h1>
      <HomeSlider {...sliderData} />
      {progresTeratai && <TerataiMekar progres={progresTeratai} />}
      <div className="adi-marquee" aria-hidden="true"><div className="adi-marquee-track"><span>PILAH • TANAM • RAWAT • BANK SAMPAH • MAGGOT • KOMPOS •&nbsp;</span><span>PILAH • TANAM • RAWAT • BANK SAMPAH • MAGGOT • KOMPOS •&nbsp;</span></div></div>
      <section className="adi-section" id="kegiatan"><div className="adi-section-heading"><div><span className="adi-eyebrow">{content.home.activitiesEyebrow}</span><h2 aria-label={content.home.activitiesTitle}><WordReveal text={content.home.activitiesTitle} /></h2></div><Link href="/adiwiyata/dokumentasi">{content.home.activitiesLink} <ArrowRight aria-hidden="true" /></Link></div><motion.div className="adi-activity-grid" variants={staggerParent} initial="hidden" whileInView="show" viewport={revealViewport}>{content.activities.slice(0, 3).map((item, index) => <motion.article className={`adi-activity-card activity-${index + 1}${item.images?.length ? ' has-photo' : ''}`} key={item.title} variants={fadeUpChild} whileHover={{ y: -4 }}>{item.images?.[0] ? <FotoPublik className="adi-activity-photo" src={item.images[0]} alt="" /> : null}<span className="adi-card-index" aria-hidden="true">0{index + 1}</span><span className="adi-tag">{item.category}</span><h3>{item.title}</h3><BarisMasalahAksiBukti item={item} /><span className="adi-card-date"><CalendarDays aria-hidden="true" />{item.date}</span>{(() => { const docUrl = documents.find((doc) => doc.title === item.title || (item.title.includes('Drainase') && doc.title.includes('Drainase')))?.url; return docUrl ? <a href={docUrl} target="_blank" rel="noreferrer">Baca dokumen <ArrowRight aria-hidden="true" /></a> : <a href="/adiwiyata/dokumen">Lihat arsip dokumen <ArrowRight aria-hidden="true" /></a> })()}</motion.article>)}</motion.div></section>
      <AliranLimaBak />
      <Reveal><GreenActionQuiz /></Reveal>
      <Reveal><section className="adi-profile-strip"><span className="adi-profile-icon"><BookOpen aria-hidden="true" /></span><div><span className="adi-eyebrow">{content.home.profileEyebrow}</span><h2 aria-label={content.home.profileTitle}><WordReveal text={content.home.profileTitle} /></h2><p>{content.home.profileDescription}</p></div><Link className="adi-round-link" href="/adiwiyata/profil" aria-label="Buka profil Adiwiyata"><ArrowRight aria-hidden="true" /></Link></section></Reveal>
    </> : <section className="adi-inner-page"><div className="adi-breadcrumb"><Link href="/adiwiyata">Beranda</Link><span>/</span><span>{title}</span></div><div className="adi-page-heading"><span className="adi-eyebrow">PUSAT INFORMASI ADIWIYATA</span><h1 aria-label={title}><WordReveal text={title} /></h1><p>{section === 'tentang' ? 'Adiwiyata 55 adalah platform digital berbasis web untuk memantau program Adiwiyata di SMAN 55 Jakarta. Platform ini menggantikan pencatatan volume sampah manual berbasis kertas dengan sistem digital yang transparan dan akurat, yang bisa dipantau kapan saja.' : content.pages[section].intro}</p></div>
      {section === 'tentang' && <AboutSection />}
      {section === 'profil' && <div className="adi-profile-content"><article><span className="adi-eyebrow">{content.pages.profil.historyEyebrow}</span><h2 aria-label={content.pages.profil.historyTitle}><WordReveal text={content.pages.profil.historyTitle} /></h2><p>{content.pages.profil.historyBody}</p></article><article><span className="adi-eyebrow">{content.pages.profil.programsEyebrow}</span><h2 aria-label={content.pages.profil.programsTitle}><WordReveal text={content.pages.profil.programsTitle} /></h2><p>{content.pages.profil.programsBody}</p><Link href="/adiwiyata/program">Lihat daftar kegiatan <ArrowRight aria-hidden="true" /></Link><Link href="/adiwiyata/dokumen">Telusuri sumber dokumen <ArrowRight aria-hidden="true" /></Link></article><div className="adi-source-note"><strong>{content.pages.profil.noteTitle}</strong><p>{content.pages.profil.noteBody}</p></div></div>}
      {section === 'program' && <><h2 className="adi-subtitle adi-subtitle-first">Kegiatan apa saja yang dijalankan di SMAN 55?</h2><div className="adi-filters" role="group" aria-label="Filter kategori kegiatan">{categories.map((category) => <button type="button" className={filter === category ? 'is-active' : ''} key={category} onClick={() => setFilter(category)}>{category}</button>)}</div><motion.div className="adi-activity-grid" variants={staggerParent} initial="hidden" whileInView="show" viewport={revealViewport}>{visibleActivities.map((item, index) => <motion.article className={`adi-activity-card activity-${index % 3 + 1}${item.images?.length ? ' has-photo' : ''}`} key={item.title} variants={fadeUpChild} whileHover={{ y: -4 }}>{item.images?.[0] ? <FotoPublik className="adi-activity-photo" src={item.images[0]} alt="" /> : null}<span className="adi-card-index">{String(index + 1).padStart(2, '0')}</span><span className="adi-tag">{item.category}</span><h2>{item.title}</h2><BarisMasalahAksiBukti item={item} /><span className="adi-card-date"><CalendarDays aria-hidden="true" />{item.date}</span></motion.article>)}</motion.div><p className="adi-gallery-intro">Tanggal di kartu adalah waktu kegiatan tercatat. Kegiatan ini dijalankan oleh kader Adiwiyata. Kenali <Link href="/adiwiyata/dokumentasi">kader Adiwiyata dan uraian tugasnya</Link>, dan baca latar belakang programnya di <Link href="/adiwiyata/profil">profil sekolah</Link>.</p></>}
      {section === 'struktur' && <>{structure ? <StrukturPohon data={structure} /> : <div className="adi-source-note"><strong>Struktur organisasi hanya untuk warga sekolah yang sudah login.</strong><p>Masuk dengan akun sekolah untuk melihat susunan pengurus dan koordinator kader. <Link href="/sign-in">Masuk <ArrowRight aria-hidden="true" /></Link></p></div>}</>}
      {section === 'dokumentasi' && <><h2 className="adi-subtitle adi-subtitle-first">Bidang kader Adiwiyata apa saja?</h2><p className="adi-gallery-intro">Ketuk nama bidang untuk melihat uraian tugas kader di bidang itu.</p><motion.div className="adi-division-grid" variants={staggerParent} initial="hidden" whileInView="show" viewport={revealViewport}>{content.divisions.map((division, index) => { const isOpen = openKaders.has(index); return <motion.article className="adi-division-card" key={division.name} variants={fadeUpChild} whileHover={{ y: -4 }}><span className="adi-card-index">{String(index + 1).padStart(2, '0')}</span><span className="adi-tag">{division.focus}</span><h2><button type="button" className="adi-division-toggle" aria-expanded={isOpen} onClick={() => toggleKader(index)}><span>{division.name}</span><ChevronDown aria-hidden="true" /></button></h2>{isOpen && <><p>{division.duties}</p>{division.tasks?.length ? <><span className="adi-tasks-label">Uraian tugas</span><ol>{division.tasks.map((task) => <li key={task}>{task}</li>)}</ol></> : null}</>}</motion.article> })}</motion.div><h2 className="adi-subtitle" aria-label="Dokumentasi kegiatan"><WordReveal text="Dokumentasi kegiatan" /></h2><p className="adi-gallery-intro">Foto dokumentasi kegiatan lingkungan warga SMAN 55 Jakarta. Ketuk foto untuk memperbesar.</p><motion.div className="adi-gallery" variants={staggerParent} initial="hidden" whileInView="show" viewport={revealViewport}>{galleryPhotos.map((photo) => <motion.button type="button" className="adi-gallery-card" key={photo.src} variants={fadeUpChild} whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }} onClick={() => setLightbox(photo)}><FotoPublik src={photo.src} alt={`Dokumentasi ${photo.caption}`} width={600} height={450} /><span>{photo.caption}</span></motion.button>)}</motion.div><p className="adi-gallery-intro">Foto-foto di atas mendokumentasikan kegiatan yang dijalankan kader. Lihat <Link href="/adiwiyata/program">daftar program dan kegiatan</Link> serta <Link href="/adiwiyata/dokumen">arsip dokumen resmi</Link> program Adiwiyata.</p></>}
      {section === 'publikasi' && <><h2 className="adi-subtitle adi-subtitle-first">Kabar dan arsip kegiatan Adiwiyata</h2><p className="adi-gallery-intro">Artikel di bawah adalah arsip kabar kegiatan yang sudah berjalan; tanggal tiap kegiatan tercantum di kartunya.</p><motion.div className="adi-article-grid" variants={staggerParent} initial="hidden" whileInView="show" viewport={revealViewport}>{content.articles.map((article) => <motion.article className="adi-article-card" key={article.title} variants={fadeUpChild} whileHover={{ y: -4 }}><span className="adi-tag">{article.category}</span><span className="adi-card-date"><CalendarDays aria-hidden="true" />{article.date}</span><h2>{article.title}</h2><p>{article.description}</p><small>Oleh {article.source} · Diterbitkan {article.date}</small><Link href="/adiwiyata/dokumen">Lihat arsip sumber <ArrowRight aria-hidden="true" /></Link></motion.article>)}</motion.div><p className="adi-gallery-intro">Kabar di atas merangkum kegiatan yang sudah berjalan. Lihat <Link href="/adiwiyata/program">program dan kegiatan</Link> yang mendasarinya, atau baca <Link href="/adiwiyata/profil">profil Adiwiyata SMAN 55 Jakarta</Link>.</p></>}
      {section === 'dokumen' && <><div className="adi-source-note"><strong>{content.pages.dokumen.noteTitle}</strong><p>{content.pages.dokumen.noteBody}</p></div><h2 className="adi-subtitle adi-subtitle-first">Dokumen apa saja yang tersedia?</h2><motion.div className="adi-doc-grid" variants={staggerParent} initial="hidden" whileInView="show" viewport={revealViewport}>{documents.length ? documents.map((doc) => { const isImage = /\.(jpe?g|png|webp|gif|avif)$/i.test(doc.url.split('?')[0]); return <motion.article className="adi-doc-card" key={doc.title} variants={fadeUpChild} whileHover={{ y: -4 }}>{isImage ? <a className="adi-doc-photo-link" href={doc.url} target="_blank" rel="noreferrer"><FotoPublik className="adi-doc-photo" src={doc.url} alt={`Dokumentasi ${doc.title}`} /></a> : null}<span className="adi-tag">{doc.category}</span><strong>{doc.title}</strong><small>{doc.description || 'Dokumen kegiatan Adiwiyata SMAN 55 Jakarta.'}</small><a className="adi-doc-link" href={doc.url} target="_blank" rel="noreferrer">Buka dokumen <ArrowRight aria-hidden="true" /></a></motion.article> }) : <div className="adi-doc-empty"><p>Belum ada dokumen yang dipublikasikan.</p><Link className="adi-secondary" href="/adiwiyata/dokumentasi">Lihat dokumentasi kegiatan</Link></div>}</motion.div><div className="adi-actions"><Link className="adi-primary" href="/adiwiyata">Kembali ke Beranda</Link><Link className="adi-secondary" href={tautanPortal}>{tautanPortal === '/sign-in' ? 'Masuk portal Adiwiyata' : 'Ke Dashboard Portal'}</Link></div></>}
    </section>}
    <footer className="adi-footer"><div className="adi-footer-main"><div className="adi-footer-brand"><Link className="adi-brand" href="/adiwiyata" aria-label="Adiwiyata 55, beranda"><span className="adi-brand-mark"><AdiwiyataLogoMark /></span><span><strong>Adiwiyata <i>55</i></strong><small>SMAN 55 JAKARTA</small></span></Link><p>{content.home.footerText}</p></div><nav className="adi-footer-nav" aria-label="Navigasi footer Adiwiyata"><span className="adi-footer-nav-title">Navigasi</span><ul>{footerLinks.map((item) => { const href = item.label === 'Portal Adiwiyata' ? tautanPortal : item.href; const label = item.label === 'Portal Adiwiyata' && tautanPortal === '/sign-in' ? 'Masuk Portal Adiwiyata' : item.label; return <li key={item.href}><Link href={href} aria-current={item.section !== undefined && item.section === section ? 'page' : undefined}>{label}</Link></li> })}</ul></nav><address className="adi-footer-contact"><span className="adi-footer-nav-title">Kontak</span><p>Jl. Potlot II No. 2, RT.2/RW.3, Duren Tiga, Kec. Pancoran, Kota Jakarta Selatan, DKI Jakarta 12760</p><a href="tel:+62217996120">(021) 7996120</a><a href="mailto:sman55jaksel@gmail.com">sman55jaksel@gmail.com</a></address></div><div className="adi-footer-bottom"><p>© {new Date().getFullYear()} Adiwiyata SMAN 55 Jakarta</p><Link href={tautanPortal}>{tautanPortal === '/sign-in' ? 'Masuk portal Adiwiyata' : 'Kembali ke portal Adiwiyata'} <ArrowRight aria-hidden="true" /></Link></div></footer>
    {lightbox && <div ref={lightboxRef} className="adi-lightbox" role="dialog" aria-modal="true" aria-label={lightbox.caption} data-lenis-prevent onClick={() => setLightbox(null)}><button type="button" aria-label="Tutup pratinjau foto" onClick={() => setLightbox(null)}><X aria-hidden="true" /></button><img src={lightbox.src} alt={lightbox.caption} /><p>{lightbox.caption}</p></div>}
  </main>
}
