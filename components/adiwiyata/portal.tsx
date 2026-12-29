'use client'

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { useKurungFokus } from '@/components/focus-trap'
import { useRouter } from 'next/navigation'
import { motion } from 'motion/react'
import { CountUp, KonfigMotion, WordReveal, fadeUpChild, revealViewport, staggerParent } from '@/components/animations'
import {
  ArrowDownRight,
  ArrowRight,
  BarChart3,
  BookOpen,
  ChevronDown,
  CircleHelp,
  Film,
  FileText,
  Gamepad2, MessageCircleQuestion, MessageSquarePlus, ClipboardList,
  GraduationCap, Handshake, Landmark,
  ImagePlus,
  Leaf,
  Menu,
  Recycle,
  ScrollText,
  Settings,
  ShieldCheck, Sprout,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import { EDU_DEFAULTS, KADER_LIST } from '@/lib/edu-defaults'
import { FAKTA_HARIAN, faktaHariIni } from '@/lib/fakta-harian'

const EDU_SECTION_ICONS: Record<string, typeof Leaf> = { sprout: Sprout, landmark: Landmark, handshake: Handshake, recycle: Recycle }
import { DEFAULT_ADIWIYATA_SITE_CONTENT } from '@/lib/adiwiyata-site-content'
import type { AdiwiyataSiteContent } from '@/lib/adiwiyata-site-content'
import UserProfileDropdown from '@/components/adiwiyata/user-profile-dropdown'
// Panel non-beranda dimuat malas (usul Antigravity 29 Des 2026): tampilan
// awal portal hanya beranda, jadi recharts (di MonitoringDashboard) dan
// lima panel lain tidak ikut JS awal /portal. Chunk-nya baru diunduh
// saat menu terkait dibuka.
import dynamic from 'next/dynamic'
const PanelMemuat = () => <p role="status" style={{ fontSize: 15, padding: '24px 0' }}>Memuat panel...</p>
const InformationAdminPanel = dynamic(() => import('@/components/adiwiyata/information-admin-panel').then((m) => m.InformationAdminPanel), { loading: PanelMemuat })
const DepositWorkspace = dynamic(() => import('@/components/adiwiyata/deposit-workspace').then((m) => m.DepositWorkspace), { loading: PanelMemuat })
const MonitoringDashboard = dynamic(() => import('@/components/adiwiyata/monitoring-dashboard').then((m) => m.MonitoringDashboard), { loading: PanelMemuat })
const SheetsSettingsPanel = dynamic(() => import('@/components/adiwiyata/sheets-settings-panel').then((m) => m.SheetsSettingsPanel), { loading: PanelMemuat })
const ClassDirectory = dynamic(() => import('@/components/adiwiyata/class-directory').then((m) => m.ClassDirectory), { loading: PanelMemuat })
const EducationVideoSettingsPanel = dynamic(() => import('@/components/adiwiyata/education-video-settings-panel').then((m) => m.EducationVideoSettingsPanel), { loading: PanelMemuat })
import type { getDepositPageData } from '@/app/actions/deposits'
import { saveTema } from '@/app/actions/profile'
import { authClient } from '@/lib/auth/client'
import type { PortalUser } from '@/lib/auth/access'
import { HomeSlider } from '@/components/adiwiyata/home-slider'
import { AdiwiyataLogoMark } from '@/components/adiwiyata/logo-mark'
import type { SliderPageData } from '@/lib/slider/data'

type View = 'beranda' | 'edukasi' | 'kelas' | 'monitoring' | 'setoran' | 'pengaturan' | 'video' | 'slider' | 'struktur' | 'leaderboard' | 'main' | 'laporan' | 'adminlaporan' | 'game' | 'dokumen' | 'syaratpetugas' | 'informasi' | 'laporankader' | 'adminusers'

import type { EducationVideo } from '@/lib/education-videos'

// PERBAIKAN tsc: sebelumnya tipe lokal di sini mendeklarasikan enabled/
// displayOrder opsional, sehingga tidak cocok dengan EducationVideo
// yang dipakai EducationVideoSettingsPanel. Sekarang memakai tipe lib.
type EducationVideoAdminData = { videos: EducationVideo[]; error: string | null }

const navigation: { id: View; label: string; icon: typeof Leaf; enabled: boolean }[] = [
  { id: 'beranda', label: 'Beranda', icon: Leaf, enabled: true },
  { id: 'edukasi', label: 'Video Edukasi', icon: GraduationCap, enabled: true },
  { id: 'kelas', label: 'Daftar Kelas & Petugas', icon: Users, enabled: true },
  { id: 'monitoring', label: 'Dashboard Monitoring', icon: BarChart3, enabled: true },
  { id: 'setoran', label: 'Input Laporan', icon: ArrowDownRight, enabled: true },
  { id: 'pengaturan', label: 'Pengaturan Sheets', icon: Settings, enabled: true },
  { id: 'video', label: 'Atur Video Edukasi', icon: Film, enabled: true },
  { id: 'dokumen', label: 'Dokumen & Arsip', icon: FileText, enabled: true },
  { id: 'syaratpetugas', label: 'Syarat dan Ketentuan Petugas', icon: ScrollText, enabled: true },
  { id: 'informasi', label: 'Atur Informasi Adiwiyata', icon: FileText, enabled: true },
  { id: 'adminusers', label: 'Akses Pengguna', icon: ShieldCheck, enabled: true },
  { id: 'slider', label: 'Slider Beranda', icon: ImagePlus, enabled: true },
  { id: 'struktur', label: 'Struktur Adiwiyata', icon: Users, enabled: true },
  { id: 'leaderboard', label: 'Leaderboard', icon: Trophy, enabled: true },
  { id: 'main', label: 'Adiwiyata Simulator', icon: Gamepad2, enabled: true },
  { id: 'laporan', label: 'Laporan & Saran', icon: MessageSquarePlus, enabled: true },
  { id: 'adminlaporan', label: 'Kelola Laporan', icon: ClipboardList, enabled: true },
  { id: 'laporankader', label: 'Laporan Kinerja Kader', icon: ClipboardList, enabled: true },
  { id: 'game', label: 'Pengaturan Game', icon: Gamepad2, enabled: true },
]

// PERBAIKAN (B-07): satu fungsi untuk navigasi desktop dan drawer.
// Sebelumnya desktop menyaring item.enabled sedangkan drawer tidak,
// sehingga item yang belum aktif tampil berbeda di keduanya.
function visibleNavigation(role: 'admin' | 'petugas' | 'pengunjung') {
  return navigation.filter((item) => item.enabled && (item.id !== 'setoran' || role !== 'pengunjung') && (item.id !== 'syaratpetugas' || role !== 'pengunjung') && (item.id !== 'pengaturan' || role === 'admin') && (item.id !== 'video' || role === 'admin') && (item.id !== 'slider' || role === 'admin') && (item.id !== 'struktur' || role === 'admin') && (item.id !== 'game' || role === 'admin') && (item.id !== 'adminlaporan' || role !== 'pengunjung') && (item.id !== 'laporankader' || role === 'petugas') && (item.id !== 'adminusers' || role === 'admin') && (item.id !== 'informasi' || role === 'admin'))
}

// Menu admin dikelompokkan terpisah di drawer portal (label MENU ADMIN).
// Daftar ini HANYA pengelompokan tampilan: penyaringan peran tetap
// sepenuhnya di visibleNavigation di atas.
const ADMIN_NAV_IDS: View[] = ['pengaturan', 'video', 'informasi', 'adminusers', 'slider', 'struktur', 'game']

function SectionContent({ section }: { section: (typeof EDU_DEFAULTS.sections)[number] }) {
  if (section.id === 'pengenalan') {
    return (
      <div className="education-copy">
        {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        <h3>Tujuan Utama Adiwiyata</h3>
        <ul>{section.goals.map((goal) => <li key={goal}>{goal}</li>)}</ul>
      </div>
    )
  }

  if (section.id === 'pilar') {
    return (
      <div className="education-copy">
        <p>{section.introduction}</p>
        <motion.div className="pillar-grid" variants={staggerParent} initial="hidden" whileInView="show" viewport={revealViewport}>
          {section.pillars.map((pillar, index) => (
            <motion.article className="pillar-card" key={pillar.title} variants={fadeUpChild} whileHover={{ y: -4 }}>
              <span className="number-chip">0{index + 1}</span>
              <h3>{pillar.title}</h3>
              <p>{pillar.text}</p>
            </motion.article>
          ))}
        </motion.div>
      </div>
    )
  }

  if (section.id === 'gerakan') {
    return (
      <div className="education-copy">
        <p>{section.introduction}</p>
        <div className="subsection-heading">
          <div><span className="eyebrow">AKSI HARIAN</span><h3>Struktur Kader Adiwiyata</h3></div>
          <span className="count-pill">{KADER_LIST.length} kader</span>
        </div>
        <p>Untuk menjalankan program harian secara terfokus, SMAN 55 Jakarta membentuk {KADER_LIST.length} kader:</p>
        <motion.ol className="kader-grid" variants={staggerParent} initial="hidden" whileInView="show" viewport={revealViewport}>
          {KADER_LIST.map((kader, index) => <motion.li key={kader} variants={fadeUpChild}><span>{String(index + 1).padStart(2, '0')}</span>{kader}</motion.li>)}
        </motion.ol>
      </div>
    )
  }

  return (
    <div className="education-copy">
      <div className="joss-callout"><span className="joss-mark">JOSS</span><div><h3>Jaga & Olah Sampah Sekolah</h3><p>{section.joss}</p></div></div>
      <motion.div className="impact-grid" variants={staggerParent} initial="hidden" whileInView="show" viewport={revealViewport}>
        {section.impact.map((item) => <motion.article className="impact-card" key={item.value} variants={fadeUpChild} whileHover={{ y: -4 }}><strong><CountUp value={Number(item.value)} /><small>{item.unit}</small></strong><p>{item.description}</p></motion.article>)}
      </motion.div>
      <div className="zero-rule"><ShieldCheck aria-hidden="true" /><div><span className="eyebrow">KEBIASAAN BAIK</span><h3>Aturan Zero Waste Harian</h3><p>{section.dailyRule}</p></div></div>
      <div className="shortcut-row"><span>Jelajahi portal</span><span className="shortcut-note"><BarChart3 aria-hidden="true" /> Lihat monitoring sekolah</span></div>
    </div>
  )
}


// Penjelajah lima bak asli SMAN 55 (17 Des 2026, arah pratinjau
// tampilan web yang disetujui pengguna): ketuk bak menampilkan isi
// dan tujuannya, warna bak tidak diubah dari warna aslinya.
const LIMA_BAK = [
  { nama: 'Organik', warna: '#4d8a4f', isi: 'Sisa makanan dan daun. Masuk Pos Maggot, jadi kasgot untuk kebun.' },
  { nama: 'Anorganik', warna: '#3b7ea1', isi: 'Plastik, kaleng, dan kaca. Bersih dan kering, setor ke Bank Sampah.' },
  { nama: 'Kertas', warna: '#c98a2e', isi: 'Kertas dan kardus kering. Basah atau berminyak tidak bisa didaur ulang.' },
  { nama: 'Residu', warna: '#7a7a7a', isi: 'Yang tidak bisa diolah lagi. Target kita: bak ini makin sepi.' },
  { nama: 'B3', warna: '#a13b3b', isi: 'Baterai, lampu, dan obat kedaluwarsa. Jangan dicampur, serahkan ke petugas.' },
]

function PenjelajahBak() {
  const [aktif, setAktif] = useState(0)
  const bak = LIMA_BAK[aktif]
  return (
    <section className="bak-explorer" aria-labelledby="bak-explorer-title">
      <div className="section-intro"><div><span className="eyebrow">SISTEM PILAH SEKOLAH KITA</span><h2 id="bak-explorer-title" aria-label="Kenali lima baknya"><WordReveal text="Kenali lima baknya" /></h2></div><p>Ketuk baknya, lihat isinya masuk ke mana.</p></div>
      <motion.div className="bak-chips" role="group" aria-label="Pilih bak sampah" variants={staggerParent} initial="hidden" whileInView="show" viewport={revealViewport}>
        {LIMA_BAK.map((item, index) => (
          <motion.button key={item.nama} type="button" variants={fadeUpChild} whileHover={{ y: -3 }} whileTap={{ scale: 0.96 }} className={index === aktif ? 'bak-chip is-active' : 'bak-chip'} aria-pressed={index === aktif} onClick={() => setAktif(index)}>
            <span className="bak-chip-dot" style={{ background: item.warna }} aria-hidden="true" />{item.nama}
          </motion.button>
        ))}
      </motion.div>
      <motion.p key={bak.nama} className="bak-note" initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.38, type: 'spring', stiffness: 260, damping: 22 }} aria-live="polite">
        <span className="bak-note-dot" style={{ background: bak.warna }} aria-hidden="true" /><strong>{bak.nama}.</strong> {bak.isi}
      </motion.p>
    </section>
  )
}

// Dekorasi kolam teratai hero (17 Des 2026): daun dan bunga SVG
// melayang lembut; riak muncul di titik ketuk pada hero. Murni
// hiasan aria-hidden, tidak menghalangi ketukan (pointer-events
// none di CSS), animasi mati pada prefers-reduced-motion.
function DekorKolam() {
  return (
    <div className="pond-decor" aria-hidden="true">
      <span className="pond-lily pond-lily-1" /><span className="pond-lily pond-lily-2" /><span className="pond-lily pond-lily-3" /><span className="pond-lily pond-lily-4" />
      <span className="pond-bubble pond-bubble-1" /><span className="pond-bubble pond-bubble-2" /><span className="pond-bubble pond-bubble-3" /><span className="pond-bubble pond-bubble-4" /><span className="pond-bubble pond-bubble-5" />
      <svg className="pond-flower" viewBox="0 0 40 40" focusable="false"><g fill="#D3968C"><ellipse cx="20" cy="10" rx="6" ry="10" /><ellipse cx="10" cy="20" rx="10" ry="6" /><ellipse cx="30" cy="20" rx="10" ry="6" /><ellipse cx="20" cy="30" rx="6" ry="10" /></g><circle cx="20" cy="20" r="5" fill="#c98a2e" /></svg>
      <svg className="pond-flower pond-flower-2" viewBox="0 0 40 40" focusable="false"><g fill="#D3968C"><ellipse cx="20" cy="10" rx="6" ry="10" /><ellipse cx="10" cy="20" rx="10" ry="6" /><ellipse cx="30" cy="20" rx="10" ry="6" /><ellipse cx="20" cy="30" rx="6" ry="10" /></g><circle cx="20" cy="20" r="5" fill="#c98a2e" /></svg>
    </div>
  )
}

function riakKolam(event: ReactPointerEvent<HTMLElement>) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const host = event.currentTarget
  const rect = host.getBoundingClientRect()
  const ripple = document.createElement('span')
  ripple.className = 'pond-ripple'
  ripple.style.left = `${event.clientX - rect.left - 5}px`
  ripple.style.top = `${event.clientY - rect.top - 5}px`
  host.appendChild(ripple)
  window.setTimeout(() => ripple.remove(), 1150)
}

// Sorotan halus kartu hidup (20 Des 2026): pola kartu sorotan dari
// referensi design MIT diterjemahkan sendiri, tanpa kode mentah.
// Cahaya krem mengikuti pointer lewat variabel CSS; sentuhan tidak
// menggerakkannya (sorotan tetap di tengah saat diketuk) dan gerak
// hanya opacity, jadi ringan di HP A22.
function ikutiSorot(event: ReactPointerEvent<HTMLButtonElement>) {
  if (event.pointerType === 'touch') return
  const host = event.currentTarget
  const rect = host.getBoundingClientRect()
  host.style.setProperty('--sorot-x', `${event.clientX - rect.left}px`)
  host.style.setProperty('--sorot-y', `${event.clientY - rect.top}px`)
}

function EducationSections() {
  const [openSections, setOpenSections] = useState<string[]>(['pengenalan'])

  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 767px)')
    const sync = () => setOpenSections(mobile.matches ? ['pengenalan'] : EDU_DEFAULTS.sections.map((section) => section.id))
    sync()
    mobile.addEventListener('change', sync)
    return () => mobile.removeEventListener('change', sync)
  }, [])

  const toggle = (id: string) => setOpenSections((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])

  return (
    <section className="education-section" id="edukasi" aria-labelledby="education-title">
      <div className="section-intro">
        <div><span className="eyebrow">BELAJAR & BERGERAK</span><h2 id="education-title" aria-label="Kenali gerakan Adiwiyata"><WordReveal text="Kenali gerakan Adiwiyata" /></h2></div>
        <p>Merawat lingkungan dimulai dari memahaminya.</p>
      </div>
      <motion.div className="education-list" variants={staggerParent} initial="hidden" whileInView="show" viewport={revealViewport}>
        {EDU_DEFAULTS.sections.map((section, index) => {
          const isOpen = openSections.includes(section.id); const Icon = EDU_SECTION_ICONS[section.icon] ?? Leaf
          return (
            <motion.article className={`education-card education-card-${index + 1}${isOpen ? ' is-open' : ''}`} key={section.id} variants={fadeUpChild}>
              <button className="education-trigger" type="button" aria-expanded={isOpen} aria-controls={`education-content-${section.id}`} onClick={() => toggle(section.id)}>
                <span className="education-icon" aria-hidden="true"><Icon size={20} /></span>
                <span className="education-heading"><small>0{index + 1} / 04</small><strong>{section.title}</strong></span>
                <ChevronDown className="accordion-chevron" aria-hidden="true" />
              </button>
              {isOpen && <div className="education-content" id={`education-content-${section.id}`}><SectionContent section={section} /></div>}
            </motion.article>
          )
        })}
      </motion.div>
    </section>
  )
}

// PERBAIKAN: tombol "Panduan" di menu sebelumnya membuka OperationalNotice
// ("Fitur monitoring belum dibuka") — bukan panduan. Dialog ini berisi
// panduan penggunaan portal yang sebenarnya.
function GuideDialog({ onClose, role }: { onClose: () => void; role: 'admin' | 'petugas' | 'pengunjung' }) {
  const guideRef = useRef<HTMLElement>(null)
  useKurungFokus(true, guideRef)
  return <div className="notice-backdrop" role="presentation" onClick={onClose}><section ref={guideRef} className="notice-dialog" role="dialog" aria-modal="true" aria-labelledby="guide-title" data-lenis-prevent onClick={(event) => event.stopPropagation()}><button className="icon-button notice-close" aria-label="Tutup panduan" onClick={onClose}><X /></button><span className="notice-icon"><CircleHelp aria-hidden="true" /></span><span className="eyebrow">PANDUAN</span><h2 id="guide-title">Cara memakai portal</h2><div className="guide-body">
    <h3>Masuk</h3>
    <p>Ketuk &ldquo;Lanjutkan dengan Google&rdquo;, lalu pilih akun Gmail kamu. Menu yang tampil menyesuaikan peranmu.</p>
    <h3>Menu utama</h3>
    <ul>
      <li><strong>Beranda</strong>: ringkasan gerakan dan data lingkungan sekolah.</li>
      <li><strong>Edukasi</strong>: video dan materi tentang pilah sampah dan lingkungan.</li>
      <li><strong>Daftar Kelas &amp; Petugas</strong>: setoran sampah tiap kelas dan daftar petugas.</li>
      <li><strong>Dashboard Monitoring</strong>: pantauan data sampah sekolah.</li>
      <li><strong>Dokumen &amp; Arsip</strong>: dokumen dan arsip kegiatan Adiwiyata.</li>
      <li><strong>Adiwiyata Simulator</strong>: bermain game edukasi Adiwiyata; skormu masuk Leaderboard.</li>
      <li><strong>Leaderboard</strong>: peringkat pemain dan kelas.</li>
      <li><strong>Laporan &amp; Saran</strong>: kirim saran untuk program Adiwiyata.</li>
    </ul>
    {role === 'petugas' && <><h3>Khusus petugas</h3>
    <ul>
      <li><strong>Input Laporan</strong>: kirim setoran atau laporan sampah untuk kelas yang kamu ampu.</li>
      <li><strong>Laporan Kinerja Kader</strong>: isi laporan kinerja kader.</li>
      <li><strong>Kelola Laporan</strong>: lihat dan kelola laporan yang masuk.</li>
      <li><strong>Syarat dan Ketentuan Petugas</strong>: syarat, tugas, dan ketentuan untuk petugas.</li>
    </ul>
    <p>Akses petugas bisa diberi tanggal berakhir oleh admin. Bila tanggalnya lewat, akunmu kembali jadi pengunjung.</p></>}
    {role === 'pengunjung' && <><h3>Khusus pengunjung</h3>
    <p>Kamu bisa memakai semua menu di atas. Menu <strong>Input Laporan</strong> dan menu admin hanya untuk petugas dan admin.</p></>}
    {role === 'admin' && <><h3>Khusus admin</h3>
    <ul>
      <li><strong>Input Laporan</strong> dan <strong>Kelola Laporan</strong>, sama seperti petugas.</li>
      <li><strong>Pengaturan Game</strong>: atur permainan. Bila game tidak bisa dibuka, buka <strong>Diagnostik Sistem</strong> lalu ketuk &ldquo;Perbaiki Tabel&rdquo;.</li>
      <li><strong>Akses Pengguna</strong>: tambah admin atau petugas, dan atur masa berlaku akses petugas.</li>
      <li><strong>Pengaturan Sheets, Atur Video Edukasi, Atur Informasi Adiwiyata, Slider Beranda, Struktur Adiwiyata</strong>: kelola konten dan data portal.</li>
    </ul>
    <p>Di menu samping, ketujuh menu admin itu dikelompokkan di bawah label MENU ADMIN.</p></>}
    <h3>Butuh bantuan?</h3>
    <p>Ketuk tombol titik tiga di <strong>Magi</strong>, lalu pilih <strong>Tanya Magi</strong>, untuk bertanya soal pilah sampah, kompos, tanaman, atau game Adiwiyata. Atau hubungi kader Adiwiyata atau admin sekolah.</p>
  </div><button className="primary-button" onClick={onClose}>Tutup panduan <ArrowRight aria-hidden="true" /></button></section></div>
}

// Syarat dan Ketentuan Petugas — halaman statis berpoin untuk petugas
// (dan admin). Daftar tugas tiap kader diambil dari
// DEFAULT_ADIWIYATA_SITE_CONTENT (sumber yang sama dengan halaman
// Kader Adiwiyata): satu baris fokus + ringkasan per kader, tanpa
// Berkas SK dan jalurnya dihapus (2 Des 2026) atas permintaan user.
// SK asli tetap tersimpan di arsip user.
function SyaratPetugasView() {
  const kader = DEFAULT_ADIWIYATA_SITE_CONTENT.divisions
  return (
    <section className="portal-bento" aria-labelledby="syarat-petugas-title">
      <div className="bento-heading"><div><span className="eyebrow">KHUSUS PETUGAS</span><h2 id="syarat-petugas-title">Syarat dan Ketentuan Petugas</h2></div><p>Ketentuan bagi petugas Adiwiyata SMAN 55 Jakarta. Baca dan pahami sebelum menjalankan tugas.</p></div>
      <ol className="syarat-list">
        <li><article className="syarat-card"><span className="syarat-index" aria-hidden="true">01</span><h3>Siapa petugas</h3><p>Petugas adalah warga sekolah yang ditetapkan admin sebagai petugas, beserta kelas yang diampu dan masa berlaku aksesnya. Pengunjung tidak memiliki akses petugas dan hanya bisa memakai menu umum.</p></article></li>
        <li><article className="syarat-card"><span className="syarat-index" aria-hidden="true">02</span><h3>Susunan tim</h3><p>Tim Kader Adiwiyata dipimpin Pengarah (Kepala Sekolah), didampingi 4 Penanggung jawab, Ketua, dan Wakil Ketua, serta 15 koordinator kader, satu koordinator untuk tiap kader. Nama lengkap pengurus dan koordinator ada di <a href="/adiwiyata/struktur">halaman Struktur Adiwiyata</a>.</p></article></li>
        <li><article className="syarat-card"><span className="syarat-index" aria-hidden="true">03</span><h3>Tugas umum kader</h3><p>Kader adalah motor gerakan di kelas dan di sekolah: mencatat setoran sampah, mengingatkan teman, dan memimpin aksi harian.</p></article></li>
        <li><article className="syarat-card"><span className="syarat-index" aria-hidden="true">04</span><h3>Tugas tiap kader</h3><p>Setiap kader memiliki fokus dan ringkasan tugas sebagai berikut. Uraian tugas bernomor lengkap ada di <a href="/adiwiyata/dokumentasi">halaman Kader Adiwiyata</a>.</p>
          <ol className="syarat-kader-list">
            {kader.map((division, index) => (
              <li key={division.name}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><span><strong>{division.name}</strong>{', '}{division.focus}: {division.duties}</span></li>
            ))}
          </ol>
        </article></li>
        <li><article className="syarat-card"><span className="syarat-index" aria-hidden="true">05</span><h3>Laporan kinerja</h3><p>Petugas mencatat aksi nyata yang dilakukan lewat formulir Laporan Kinerja Kader: pilih kader, lalu pilih tugas yang dikerjakan, dan kirim laporan untuk dicatat sekolah sebagai bukti kegiatan kader.</p></article></li>
        <li><article className="syarat-card"><span className="syarat-index" aria-hidden="true">06</span><h3>Poin dan leaderboard</h3><p>Poin diperoleh dari game dan aksi, dengan batas 300 poin per hari. Leaderboard menampilkan peringkat sesuai pengaturan tampil yang dipilih, yaitu nama atau inisial.</p></article></li>
        <li><article className="syarat-card"><span className="syarat-index" aria-hidden="true">07</span><h3>Masa berlaku dan perubahan peran</h3><p>Akses petugas berlaku sampai tanggal yang ditetapkan admin. Bila tanggalnya lewat, akun kembali menjadi pengunjung dan menu petugas tidak lagi tampil. Admin berhak meninjau dan mengubah peran serta masa berlaku kapan saja.</p></article></li>
        <li><article className="syarat-card"><span className="syarat-index" aria-hidden="true">08</span><h3>Kerahasiaan data</h3><p>Nama pengurus dan koordinator kader serta dokumen SK hanya untuk petugas dan admin. Jangan menyebarkan data pribadi warga sekolah ke luar sekolah.</p></article></li>
      </ol>
      <p className="syarat-note">Syarat dan ketentuan ini mengikuti SK Kepala SMA Negeri 55 Jakarta Nomor 027 Tahun 2026.</p>
    </section>
  )
}

export type ProfileStats = { setoran: number; hariTumbler: number }

export function AdiwiyataPortal({ user, depositData, sheetsConfig, educationVideoData, sliderData, profileStats, adiwiyataContent }: { user: PortalUser; depositData: Awaited<ReturnType<typeof getDepositPageData>>; sheetsConfig: { url: string; configured: boolean } | null; educationVideoData: EducationVideoAdminData | null; sliderData: SliderPageData; profileStats?: ProfileStats | null; adiwiyataContent: AdiwiyataSiteContent | null }) {
  const router = useRouter()
  const [view, setView] = useState<View>('beranda')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const drawerRef = useRef<HTMLElement | null>(null)
  useKurungFokus(drawerOpen, drawerRef)
  // Tema: awal dari pilihan akun (kolom tema) bila sudah diatur;
  // bila belum, null dan efek mount di bawah memakai preferensi perangkat.
  const [dark, setDark] = useState<boolean | null>(user.tema === 'gelap' ? true : user.tema === 'terang' ? false : null)
  const [guideOpen, setGuideOpen] = useState(false)
  /** Fakta hari ini ("1 hari 1 fakta"): dihitung di klien setelah mount
   * supaya tidak ada selisih tanggal server (UTC) vs perangkat (WIB). */
  const [fakta, setFakta] = useState(FAKTA_HARIAN[0])
  useEffect(() => {
    setFakta(faktaHariIni())
  }, [])
  // "Tanya Magi" dari drawer: panel chat kini hidup di Magi melayang
  // (root layout), jadi drawer hanya mengirim event jendela.
  const [signingOut, setSigningOut] = useState(false)
  // Salinan pengguna lokal: diperbarui saat kelas disimpan dari
  // dropdown, supaya badge trigger berubah tanpa muat ulang.
  const [profileUser, setProfileUser] = useState(user)
  // Nama tampilan: awal dari nama tampilan akun (kolom nama_tampilan),
  // bila belum diatur memakai nama akun. Server adalah sumber kebenaran —
  // tidak ada lagi simpanan lokal per-perangkat yang bisa menimpanya.
  const [displayName, setDisplayName] = useState(user.namaTampilan ?? user.name)
  // Filter kelas awal dashboard monitoring, diisi dari riwayat kelas
  // di dropdown. Null berarti tampilkan semua kelas.
  const [monitoringClassFilter, setMonitoringClassFilter] = useState<string | null>(null)

  async function handleSignOut() {
    if (signingOut) return
    setSigningOut(true)
    try {
      // L-08: coba cabut sesi di server hingga 3 kali sebelum memakai
      // fallback /api/logout (yang hanya menghapus cookie lokal).
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const result = await authClient.signOut() as { error?: unknown } | undefined
          if (!result || !result.error) break
        } catch {
          // Coba lagi.
        }
        await new Promise((resolve) => setTimeout(resolve, 500))
      }
    } finally {
      await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => undefined)
      window.location.replace('/sign-in')
    }
  }

  function handleDisplayNameChange(next: string) {
    setDisplayName(next)
  }

  // Riwayat kelas di dropdown: buka dashboard monitoring yang sudah
  // difilter ke kelas itu. Dropdown menutup dirinya sendiri.
  function handleOpenClassHistory(className: string) {
    setMonitoringClassFilter(className)
    selectView('monitoring')
  }

  // Kelas disimpan dari dropdown: perbarui pengguna lokal supaya badge
  // langsung berubah, lalu segarkan data server.
  function handleClassSaved(className: string | null, nomorAbsen: number | null) {
    setProfileUser((current) => ({ ...current, className, nomorAbsen }))
    router.refresh()
  }

  // Pilihan tema ikut akun: dibalik dari tombol, langsung berlaku
  // lokal, lalu disimpan ke akun tanpa memblokir UI (bila simpan
  // gagal, tema tetap berlaku selama sesi ini).
  function handleToggleDark() {
    const next = !(dark ?? false)
    setDark(next)
    void saveTema(next ? 'gelap' : 'terang')
  }

  useEffect(() => {
    // Hanya bila akun belum punya pilihan tema: ikuti preferensi
    // perangkat. Nilai akun ('gelap'/'terang') tidak boleh ditimpa.
    if (user.tema === 'gelap' || user.tema === 'terang') return
    setDark(window.matchMedia('(prefers-color-scheme: dark)').matches)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (dark !== null) document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') { setDrawerOpen(false); setGuideOpen(false) } }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const selectView = (next: View) => {
    setDrawerOpen(false)
    // Pindah dari dashboard monitoring berarti filter kelas awal tidak
    // lagi berlaku; kembali ke monitoring nanti menampilkan semua kelas.
    if (next !== 'monitoring') setMonitoringClassFilter(null)
    if (next === 'edukasi') { router.push('/edukasi'); return }
    if (next === 'slider') { router.push('/admin/slider'); return }
    if (next === 'struktur') { router.push('/admin/struktur'); return }
    if (next === 'dokumen') { router.push(user.role === 'admin' ? '/admin/dokumen' : '/adiwiyata/dokumen'); return }
    if (next === 'leaderboard') { router.push('/leaderboard'); return }
    if (next === 'main') { router.push('/game'); return }
    if (next === 'laporan') { router.push('/laporan'); return }
    if (next === 'game') { router.push('/admin/game'); return }
    if (next === 'adminlaporan') { router.push('/admin/laporan'); return }
    if (next === 'laporankader') { router.push('/laporan-kader'); return }
    if (next === 'adminusers') { router.push('/admin/petugas'); return }
    setView(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Alur cerita A (Masalah → Aksi → Bukti): angka nyata di hero dan kartu
  // bukti, dihitung dari total setoran seluruh sekolah.
  const totals = depositData.totals ?? null
  const totalKg = totals ? Number(totals.total_kg || 0) : 0
  const pilahKg = totals ? Number(totals.organic || 0) + Number(totals.inorganic || 0) + Number(totals.paper || 0) : 0
  const residualKg = totals ? Number(totals.residual || 0) : 0
  const pilahPct = totalKg > 0 ? Math.round((pilahKg / totalKg) * 100) : 0
  const formatKg = (value: number) => new Intl.NumberFormat('id-ID').format(Math.round(value))

  // Drawer portal: menu admin dikelompokkan di bawah label MENU ADMIN.
  // Desktop nav tetap memakai visibleNavigation(user.role) utuh.
  const drawerNav = visibleNavigation(user.role)
  const drawerMainNav = drawerNav.filter((item) => !ADMIN_NAV_IDS.includes(item.id))
  const drawerAdminNav = drawerNav.filter((item) => ADMIN_NAV_IDS.includes(item.id))

  return (
    <KonfigMotion>
    <main className="portal-shell" id="isi-utama" tabIndex={-1}>
      <header className="topbar">
        <div className="topbar-inner">
          <button className="icon-button menu-trigger" aria-label="Buka menu navigasi" aria-expanded={drawerOpen} onClick={() => setDrawerOpen(true)}><Menu /></button>
          <div className="brand-lockup"><a className="brand-emblem" href="/portal" aria-label="Kembali ke beranda portal Adiwiyata"><AdiwiyataLogoMark /></a><button type="button" className="brand-text" onClick={() => selectView('beranda')} aria-label="Adiwiyata 55 SMAN 55 Jakarta, kembali ke beranda"><span><strong>Adiwiyata <span>55</span></strong><small>SMAN 55 JAKARTA</small></span></button></div>
          <nav className="desktop-nav" aria-label="Navigasi utama"><a className="nav-link" href="/adiwiyata">INFORMASI ADIWIYATA</a><a className="nav-link" href="/adiwiyata/tentang">TENTANG KAMI</a>{visibleNavigation(user.role).map((item) => <button aria-current={view === item.id ? 'page' : undefined} className={view === item.id ? 'nav-link active' : 'nav-link'} key={item.id} onClick={() => selectView(item.id)}>{item.label}</button>)}</nav>
          <div className="topbar-actions"><UserProfileDropdown user={profileUser} displayName={displayName} onDisplayNameChange={handleDisplayNameChange} classes={depositData.classes} dark={dark ?? false} onToggleDark={handleToggleDark} onSignOut={() => { void handleSignOut() }} onOpenClassHistory={handleOpenClassHistory} profileStats={profileStats ?? null} onClassSaved={handleClassSaved} /></div>
        </div>
      </header>

      {drawerOpen && <div className="drawer-scrim" onClick={() => setDrawerOpen(false)}><aside ref={drawerRef} className="nav-drawer" role="dialog" aria-modal="true" aria-label="Menu navigasi" data-lenis-prevent onClick={(event) => event.stopPropagation()}><div className="drawer-header"><span className="eyebrow">MENU UTAMA</span><button className="icon-button" aria-label="Tutup menu" onClick={() => setDrawerOpen(false)}><X /></button></div><nav><a className="drawer-link" href="/adiwiyata"><Leaf aria-hidden="true" /><span>INFORMASI ADIWIYATA</span><ArrowRight className="drawer-arrow" aria-hidden="true" /></a><a className="drawer-link" href="/adiwiyata/tentang"><BookOpen aria-hidden="true" /><span>TENTANG KAMI</span><ArrowRight className="drawer-arrow" aria-hidden="true" /></a>{drawerMainNav.map((item) => { const Icon = item.icon; return <button key={item.id} aria-current={view === item.id ? 'page' : undefined} className={view === item.id ? 'drawer-link active' : 'drawer-link'} onClick={() => selectView(item.id)}><Icon aria-hidden="true" /><span>{item.label}</span></button> })}{drawerAdminNav.length > 0 && <div className="drawer-group"><span className="drawer-group-label"><ShieldCheck aria-hidden="true" />MENU ADMIN</span>{drawerAdminNav.map((item) => { const Icon = item.icon; return <button key={item.id} aria-current={view === item.id ? 'page' : undefined} className={view === item.id ? 'drawer-link active' : 'drawer-link'} onClick={() => selectView(item.id)}><Icon aria-hidden="true" /><span>{item.label}</span></button> })}</div>}<button className="drawer-link" onClick={() => { setDrawerOpen(false); window.dispatchEvent(new CustomEvent('buka-tanya-magi')) }}><MessageCircleQuestion aria-hidden="true" /><span>Tanya Magi</span><ArrowRight className="drawer-arrow" aria-hidden="true" /></button><a className="drawer-link" href="/bak"><Leaf aria-hidden="true" /><span>LIMA BAK DAN KEBIASAAN</span><ArrowRight className="drawer-arrow" aria-hidden="true" /></a><a className="drawer-link" href="/b3"><Leaf aria-hidden="true" /><span>MODUL LIMBAH B3</span><ArrowRight className="drawer-arrow" aria-hidden="true" /></a><a className="drawer-link" href="/kartu-rumah"><BookOpen aria-hidden="true" /><span>KARTU KEBIASAAN RUMAH</span><ArrowRight className="drawer-arrow" aria-hidden="true" /></a><button className="drawer-link" onClick={() => { setDrawerOpen(false); setGuideOpen(true) }}><CircleHelp aria-hidden="true" /><span>Panduan</span><ArrowRight className="drawer-arrow" aria-hidden="true" /></button></nav><div className="drawer-footer"><a className="brand-emblem" href="/portal" aria-label="Kembali ke beranda portal Adiwiyata"><AdiwiyataLogoMark /></a><span>Peduli lingkungan,<br />mulai dari sekolah.</span></div></aside></div>}

      {view === 'pengaturan' ? <SheetsSettingsPanel initialUrl={sheetsConfig?.url ?? ''} initiallyConfigured={sheetsConfig?.configured ?? false} /> : view === 'video' ? <EducationVideoSettingsPanel data={educationVideoData ?? { videos: [], error: null }} /> : view === 'informasi' ? <InformationAdminPanel initialContent={adiwiyataContent ?? DEFAULT_ADIWIYATA_SITE_CONTENT} asMain={false} /> : view === 'monitoring' ? <MonitoringDashboard summary={depositData.sheetsSummary} initialError={depositData.sheetsError} classes={depositData.classes} role={user.role} initialClassName={monitoringClassFilter} /> : view === 'setoran' ? <DepositWorkspace data={depositData} defaultClassName={profileUser.className} /> : view === 'kelas' ? <ClassDirectory classes={depositData.classes} isAdmin={user.role === 'admin'} /> : view === 'syaratpetugas' ? <SyaratPetugasView /> : <>
        <section className="hero-section pond-hero" onPointerDown={riakKolam}>
          <DekorKolam />
          <div className="hero-top">
          <div className="hero-copy"><span className="hero-kicker">MASALAH DI SEKOLAH KITA</span><span className="hero-magi" aria-hidden="true"><svg viewBox="0 0 68 60" focusable="false"><path d="M34 4C52 4 64 16 64 30c0 16-12 26-30 26S4 46 4 30C4 16 16 4 34 4Z" fill="#839958" stroke="currentColor" strokeWidth="2" /><ellipse cx="24" cy="26" rx="4.5" ry="6" fill="currentColor" /><ellipse cx="44" cy="26" rx="4.5" ry="6" fill="currentColor" /><path d="M26 40q8 8 16 0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg></span><h1 aria-label="Sampah menumpuk. Saatnya memilah."><WordReveal text="Sampah menumpuk." /><br /><em><WordReveal text="Saatnya memilah." /></em></h1><p>{totalKg > 0 ? <>Sekolah kita sudah memilah <strong>{formatKg(pilahKg)} kg</strong> sampah, tapi <strong>{formatKg(residualKg)} kg</strong> masih berakhir sebagai residu. Bersama warga SMAN 55 Jakarta, rawat lingkungan mulai hari ini. Bumi ini kita pinjam dari generasi mendatang.</> : <>Sekolah kita memilah sampah setiap hari, tapi sebagian masih berakhir sebagai residu. Bersama warga SMAN 55 Jakarta, rawat lingkungan mulai hari ini. Bumi ini kita pinjam dari generasi mendatang.</>}</p><div className="hero-actions"><button className="primary-button" onClick={() => document.getElementById('edukasi')?.scrollIntoView({ behavior: 'smooth' })}>Jelajahi Adiwiyata <ArrowDownRight aria-hidden="true" /></button><button className="text-button" onClick={() => selectView('edukasi')}>Video edukasi <ArrowRight aria-hidden="true" /></button></div><div className="hero-caption"><span className="hero-caption-line" /> <span>MASALAH · AKSI · BUKTI</span></div></div>
          <div className="hero-logo" aria-hidden="true"><span className="hero-logo-ring" /><img className="hero-logo-img" src="/adiwiyata-logo-128.png" alt="" /></div>
          </div>
          <div className="hero-art"><HomeSlider slides={sliderData.slides} settings={sliderData.settings} /></div>
          <div className="hero-bottom"><span>01 · MASALAH</span><span>GULIR UNTUK MENJELAJAHI <ChevronDown aria-hidden="true" /></span></div>
        </section>
        <div className="home-marquee" aria-hidden="true"><span>PILAH • TANAM • RAWAT • BANK SAMPAH • MAGGOT • KOMPOS •&nbsp;</span><span aria-hidden="true">PILAH • TANAM • RAWAT • BANK SAMPAH • MAGGOT • KOMPOS •&nbsp;</span></div>
        <motion.div className="hero-stats" variants={staggerParent} initial="hidden" whileInView="show" viewport={revealViewport} aria-label="Angka gerakan Adiwiyata">
          <motion.div className="hero-stat" variants={fadeUpChild} whileHover={{ y: -4, rotate: -0.6 }}><strong><CountUp value={Math.round(pilahKg)} /> kg</strong><span>SAMPAH TERPILAH</span></motion.div>
          <motion.div className="hero-stat" variants={fadeUpChild} whileHover={{ y: -4, rotate: 0.6 }}><strong><CountUp value={depositData.classes.length} /></strong><span>KELAS IKUT SERTA</span></motion.div>
          <motion.div className="hero-stat" variants={fadeUpChild} whileHover={{ y: -4, rotate: -0.6 }}><strong><CountUp value={5} /> bak</strong><span>SISTEM PILAH</span></motion.div>
        </motion.div>
        <PenjelajahBak />
        <EducationSections />
        <section className="portal-bento" aria-labelledby="portal-title"><div className="bento-heading"><div><span className="eyebrow">JAWABAN KAMI</span><h2 id="portal-title" aria-label="Gerakan yang bisa kita mulai"><WordReveal text="Gerakan yang bisa kita mulai" /></h2></div><p>Jawaban kami atas masalah sampah: gerakan yang bisa diikuti, bukti yang bisa dilihat, dan orang-orang di baliknya.</p></div><motion.div className="bento-grid" variants={staggerParent} initial="hidden" whileInView="show" viewport={revealViewport}><motion.button className="bento-card bento-class" variants={fadeUpChild} whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }} onClick={() => selectView('kelas')}><span className="bento-icon"><Users aria-hidden="true" /></span><span className="eyebrow">ORANG-ORANGNYA</span><strong>Kenali kelas<br />dan kadernya.</strong><span className="bento-link">Buka daftar kelas <ArrowRight aria-hidden="true" /></span><span className="bento-decoration"><CountUp value={depositData.classes.length} /></span></motion.button><motion.button className="bento-card bento-monitor" variants={fadeUpChild} whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }} onClick={() => selectView('monitoring')}><span className="bento-icon"><BarChart3 aria-hidden="true" /></span><span className="eyebrow">BUKTI NYATA</span><strong>{totalKg > 0 ? <>{pilahPct}% sampah<br />sudah terpilah.</> : <>Pantau aksi<br />bersama.</>}</strong><span className="bento-link">Lihat dashboard <ArrowRight aria-hidden="true" /></span></motion.button><motion.article className="bento-card bento-note" variants={fadeUpChild} whileHover={{ y: -4 }}><span className="eyebrow">KOMITMEN KITA</span><strong>Lebih bijak<br />memilah.</strong><p>Kenali jenis sampah, kurangi yang sekali pakai, dan bawa wadah makan dari rumah.</p><Leaf className="bento-leaf" aria-hidden="true" /></motion.article></motion.div></section>
        <div className="bak-ribbon" aria-hidden="true"><div className="bak-ribbon-track">{[...LIMA_BAK, ...LIMA_BAK, ...LIMA_BAK, ...LIMA_BAK].map((bak, index) => <span key={`${bak.nama}-${index}`} className="bak-ribbon-item" style={{ background: bak.warna }}><span>{bak.nama}</span></span>)}</div></div>
        <motion.section className="bumi-quote" aria-label="Bumi ini kita pinjam dari generasi mendatang" initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={revealViewport} transition={{ duration: 0.55 }}>
          <DekorKolam />
          <span className="eyebrow bumi-quote-eyebrow">KOMITMEN KITA</span>
          <blockquote>Bumi ini kita pinjam dari generasi mendatang.</blockquote>
          <p>Setiap bak yang terpilah hari ini adalah titipan yang kita kembalikan lebih bersih.</p>
        </motion.section>
        <motion.section className="live-cards" aria-label="Main game dan Tanya Magi" variants={staggerParent} initial="hidden" whileInView="show" viewport={revealViewport}>
          <motion.button type="button" className="live-card live-card-game" variants={fadeUpChild} whileHover={{ y: -6, rotate: -0.7 }} whileTap={{ scale: 0.97 }} onPointerMove={ikutiSorot} onClick={() => selectView('main')}>
            <span className="live-card-icon"><Gamepad2 aria-hidden="true" /></span>
            <span className="eyebrow">APA ITU ADIWIYATA</span>
            <strong>Main gamenya,<br />jelajahi sekolahnya.</strong>
            <span className="live-card-text">Petualangan Pekan Penilaian, misi memilah, dan Koin Hijau menunggumu.</span>
            <span className="bento-link">Mulai main <ArrowRight aria-hidden="true" /></span>
          </motion.button>
          <motion.button type="button" className="live-card live-card-magi" variants={fadeUpChild} whileHover={{ y: -6, rotate: 0.7 }} whileTap={{ scale: 0.97 }} onPointerMove={ikutiSorot} onClick={() => window.dispatchEvent(new CustomEvent('buka-tanya-magi'))}>
            <span className="live-card-icon"><MessageCircleQuestion aria-hidden="true" /></span>
            <span className="eyebrow">TANYA MAGI</span>
            <strong>Bingung memilah?<br />Tanya Magi saja.</strong>
            <span className="live-card-text">Soal pilah sampah, kompos, tanaman, hemat air, sampai game Adiwiyata.</span>
            <span className="bento-link">Mulai bertanya <ArrowRight aria-hidden="true" /></span>
          </motion.button>
        </motion.section>
        <section className="story-cta" aria-labelledby="story-cta-title"><span className="eyebrow">FAKTA HARI INI</span><h2 id="story-cta-title" aria-label={fakta}><WordReveal text={fakta} /></h2><p>Gerakan ini butuh kamu. Mainkan gamenya, kirim laporanmu, dan ajak kelasmu memilah lebih baik minggu ini.</p><div className="hero-actions"><button className="primary-button" onClick={() => selectView('main')}>Main Adiwiyata Simulator <ArrowRight aria-hidden="true" /></button><button className="text-button" onClick={() => selectView('laporan')}>Kirim Laporan <ArrowRight aria-hidden="true" /></button></div></section>
      </>}

      <footer className="site-footer"><div className="footer-brand"><a className="brand-emblem" href="/portal" aria-label="Kembali ke beranda portal Adiwiyata"><AdiwiyataLogoMark /></a><span><strong>SMAN 55 Jakarta</strong><small>PROGRAM ADIWIYATA</small></span></div><p>Merawat lingkungan dimulai dari kebiasaan bersama.</p><a href="/privasi">Kebijakan Privasi</a><span className="footer-mark">ADIWIYATA <span>·</span> JAKARTA</span></footer>

      {guideOpen && <GuideDialog role={user.role} onClose={() => setGuideOpen(false)} />}
    </main>
    </KonfigMotion>
  )
}
