'use client'

// Runner kampanye "Apa itu Adiwiyata" — Layar Awal, dunia + misi.
// Setiap kali /game dimuat (setelah gerbang nama), tampil dulu Layar Awal:
// "Lanjutkan" bila ada progres, "Mulai dari Awal" (dengan konfirmasi bila
// sudah ada progres), atau "Cara Bermain". Setelah memilih, dunia terbuka.
// Tombol "Keluar" di bar atas selalu kembali ke portal (/).
// Tab: Jelajah (dunia), Misi, Ensiklopedia, Peringkat, Profil.
// Musik latar: dunia dan layar sistem memakai mode 'menu', bab memakai
// musik babnya, tamat memakai 'tamat'.

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { BookOpen, Compass, Flag, HelpCircle, Keyboard, LogOut, Map, Maximize, Menu, MessageSquare, Minimize, Puzzle, Trophy, User, Volume2, VolumeX, X } from 'lucide-react'
import { CampaignProvider, useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { PETA, type PetaId } from '@/lib/apa-itu-adiwiyata/content/peta'
import { CHAPTERS, CHAPTER_ORDER } from '@/lib/apa-itu-adiwiyata/chapters'
import { freshDunia, majukanDunia, type PeristiwaDunia } from '@/lib/apa-itu-adiwiyata/dunia-hidup'
import { LOKASI_PEMBERI, misiSaatIni, pemberiMisi } from '@/lib/apa-itu-adiwiyata/misi'
import { hasProgress } from '@/lib/apa-itu-adiwiyata/storage'
import { TUGAS } from '@/lib/apa-itu-adiwiyata/tugas'
import type { ChapterId, TugasKaderId } from '@/lib/apa-itu-adiwiyata/types'
import { GerbangNama } from './gerbang-nama'
import { HudPeta, PenandaSinkron } from './hud-dunia'
import { LayarAwal } from './layar-awal'
import { CaraBermain } from './cara-bermain'
import { LaporanPagi } from './laporan-pagi'
import { Misi } from './misi'
import { TekaTeki } from './teka-teki'
import { hentikanSuaraDialog } from './suara-dialog'
import { Jelajah } from './jelajah'
import { Rumah } from './rumah'
import { BottomNav, type AiaTab } from './bottom-nav'
import { MisiShell } from './misi-shell'
import { Tamat } from './tamat'
import { TangkapSampah } from '../tangkap-sampah'
import { KuisAdiwiyata } from '../kuis-adiwiyata'
import { Trashketball } from '../trashketball'
import { BATAS_KOIN_ARKADE_HARIAN, koinArkade, koinArkadeDiberikan, tanggalHariIni } from '@/lib/apa-itu-adiwiyata/arkade'
import { Ensiklopedia } from './ensiklopedia'
import { Leaderboard } from './leaderboard'
import { Profil } from './profil'
import { TokoKantin } from './toko-kantin'
import { duckMusik, klik, setSuaraMuted, startMusic, stopMusic, unduckMusik, type MusicMode } from './suara'
import './apa-itu-adiwiyata.css'
// Gaya arcade (.game-*) dipakai Tangkap Sampah + Kuis di dalam runner ini.
// Tanpa import ini, semua layar arcade tampil tanpa gaya sama sekali
// (tombol polos menempel, teks tanpa kartu) seperti di screenshot user.
import '../game.css'

const MODE_BAB: MusicMode[] = ['bab1', 'bab2', 'bab3', 'bab4', 'bab5', 'bab6']

/** Judul panel slide-in kanan di layar peta (mode full-layar). */
const LABEL_PANEL: Record<Exclude<AiaTab, 'peta'>, string> = {
  misi: 'Misi',
  'teka-teki': 'Teka-Teki Bak',
  ensiklopedia: 'Ensiklopedia',
  peringkat: 'Peringkat',
  profil: 'Profil',
}

/** Tab menu (ikon + label sama seperti nav lama, supaya pemain tidak
 * perlu belajar ulang). */
const ITEM_TAB_MENU: { id: AiaTab; label: string; Icon: typeof Map }[] = [
  { id: 'peta', label: 'Jelajah', Icon: Map },
  { id: 'misi', label: 'Misi', Icon: Flag },
  { id: 'teka-teki', label: 'Teka-Teki', Icon: Puzzle },
  { id: 'ensiklopedia', label: 'Ensiklopedia', Icon: BookOpen },
  { id: 'peringkat', label: 'Peringkat', Icon: Trophy },
  { id: 'profil', label: 'Profil', Icon: User },
]

/**
 * Menu tunggal kanan atas di layar peta (HUD minimalis, Des 2026).
 * Menggantikan tiga hal sekaligus: pil "Keluar" kanan atas, tiga tombol
 * ikon di bawah kartu HUD (?/bisukan/layar penuh), dan nav vertikal
 * kanan — berlaku di SEMUA lebar layar, bukan hanya HP. Semua fungsi
 * pindah ke sini; tidak ada fungsi yang hilang.
 *
 * - Kelima tab memakai aksi yang sama seperti nav lama (klikNavPeta):
 *   Jelajah menutup panel, tab lain membuka panel slide-in yang sama.
 * - Dropdown tampil di atas panel (z 55 > panel 50) dan tombolnya
 *   tetap bisa diklik saat panel terbuka, supaya pemain bisa ganti
 *   panel dari menu.
 * - Tutup: pilih item, klik di luar menu (latar transparan), atau Esc
 *   (ditangani handler Esc runner supaya urutannya benar: Keluar >
 *   panduan > menu > panel).
 */
function MenuPeta({
  terbuka,
  onToggle,
  onTutup,
  panelKanan,
  onPilihTab,
  onBukaPanduan,
  onBukaPanduanPeta,
  muted,
  onToggleSuara,
  suaraDialog,
  onToggleSuaraDialog,
  layarPenuh,
  onToggleLayarPenuh,
  onKeluar,
}: {
  /** Dropdown sedang terbuka. */
  terbuka: boolean
  /** Buka/tutup dropdown (tombol Menu). */
  onToggle: () => void
  /** Tutup dropdown (pilih item / klik di luar / Esc). */
  onTutup: () => void
  /** Panel slide-in yang sedang terbuka (null = Jelajah). */
  panelKanan: Exclude<AiaTab, 'peta'> | null
  /** Aksi tab (sama seperti nav lama). */
  onPilihTab: (tab: AiaTab) => void
  /** Buka panduan Cara Bermain. */
  onBukaPanduan: () => void
  /** Buka dialog panduan peta (Jelajah/Rumah yang sedang aktif). */
  onBukaPanduanPeta: () => void
  /** Suara sedang dibisukan. */
  muted: boolean
  /** Bisukan/nyalakan semua suara. */
  onToggleSuara: () => void
  /** Suara dialog NPC sedang nyala. */
  suaraDialog: boolean
  /** Nyalakan/matikan suara dialog NPC saja. */
  onToggleSuaraDialog: () => void
  /** Sedang layar penuh. */
  layarPenuh: boolean
  /** Masuk/keluar layar penuh. */
  onToggleLayarPenuh: () => void
  /** Buka dialog konfirmasi Keluar (bukan langsung keluar). */
  onKeluar: () => void
}) {
  const tabAktif: AiaTab = panelKanan ?? 'peta'
  return (
    <div className="aia-menu-peta">
      <button
        type="button"
        className="aia-btn aia-btn-ghost aia-menu-peta-tombol"
        aria-haspopup="menu"
        aria-expanded={terbuka}
        aria-label="Menu game"
        onClick={() => {
          klik()
          onToggle()
        }}
      >
        <Menu aria-hidden="true" /> Menu
      </button>
      {terbuka && (
        <>
          <div className="aia-menu-peta-latar" aria-hidden="true" onClick={onTutup} />
          <div className="aia-menu-peta-daftar" role="menu" aria-label="Menu game">
            {/* Area gulir: semua item kecuali Keluar. Keluar di kaki
                dropdown yang melekat di bawah, selalu terlihat walau
                daftar 12 item lebih tinggi dari ruangnya (audit A4). */}
            <div className="aia-menu-peta-gulir">
              {ITEM_TAB_MENU.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="menuitem"
                  className={`aia-menu-peta-item${tabAktif === id ? ' active' : ''}`}
                  aria-current={tabAktif === id ? 'true' : undefined}
                  onClick={() => {
                    onPilihTab(id)
                    onTutup()
                  }}
                >
                  <Icon aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
              <div className="aia-menu-peta-pemisah" role="separator" />
              <button
                type="button"
                role="menuitem"
                className="aia-menu-peta-item"
                onClick={() => {
                  onBukaPanduan()
                  onTutup()
                }}
              >
                <HelpCircle aria-hidden="true" />
                <span>Panduan</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className="aia-menu-peta-item"
                onClick={() => {
                  onBukaPanduanPeta()
                  onTutup()
                }}
              >
                <Compass aria-hidden="true" />
                <span>Panduan peta</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className="aia-menu-peta-item"
                aria-pressed={muted}
                onClick={() => {
                  onToggleSuara()
                  onTutup()
                }}
              >
                {muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
                <span>Suara</span>
                <span className="aia-menu-peta-status">{muted ? 'Mati' : 'Nyala'}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className="aia-menu-peta-item"
                aria-pressed={suaraDialog}
                onClick={() => {
                  onToggleSuaraDialog()
                  onTutup()
                }}
              >
                <MessageSquare aria-hidden="true" />
                <span>Suara dialog</span>
                <span className="aia-menu-peta-status">{suaraDialog ? 'Nyala' : 'Mati'}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className="aia-menu-peta-item"
                aria-pressed={layarPenuh}
                onClick={() => {
                  onToggleLayarPenuh()
                  onTutup()
                }}
              >
                {layarPenuh ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}
                <span>Layar penuh</span>
                <span className="aia-menu-peta-status">{layarPenuh ? 'Nyala' : 'Mati'}</span>
              </button>
            </div>
            <div className="aia-menu-peta-kaki">
              <div className="aia-menu-peta-pemisah" role="separator" />
              <button
                type="button"
                role="menuitem"
                className="aia-menu-peta-item aia-menu-peta-item-keluar"
                onClick={() => {
                  onKeluar()
                  onTutup()
                }}
              >
                <LogOut aria-hidden="true" />
                <span>Keluar</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

/** Pill petunjuk keyboard memudar sendiri setelah 8 detik. */
const PILL_TAMPIL_MS = 8000

type Screen = 'awal' | 'peta' | 'misi' | 'teka-teki' | 'ensiklopedia' | 'peringkat' | 'profil' | 'bab' | 'tugas' | 'tamat' | 'tangkap' | 'kuis' | 'trashketball' | 'toko'

export function ApaItuAdiwiyata() {
  return (
    <CampaignProvider>
      <Shell />
    </CampaignProvider>
  )
}

function Shell() {
  const { save, dispatch, hydrated, gate, muatUlang, statusSinkron, simpanSekarang } = useCampaign()
  const router = useRouter()
  const [screen, setScreen] = useState<Screen>('awal')
  const [activeChapter, setActiveChapter] = useState<ChapterId>('gerbang')
  const [activeTugas, setActiveTugas] = useState<TugasKaderId>('bank-sampah')
  const [pesanMisi, setPesanMisi] = useState<string | null>(null)
  const [laporan, setLaporan] = useState<PeristiwaDunia[] | null>(null)
  const [tanyaKeluar, setTanyaKeluar] = useState(false)
  /** Dialog Keluar sedang menunggu kiriman terakhir (flush) selesai. */
  const [menyimpanKeluar, setMenyimpanKeluar] = useState(false)
  /** Flush Keluar sudah dicoba dan belum berhasil: tombol berubah jadi
   * "Keluar juga" supaya keluar tanpa tersimpan adalah pilihan sadar
   * kedua, bukan kejadian diam-diam (audit A2). */
  const [keluarJuga, setKeluarJuga] = useState(false)
  /** Generasi dialog Keluar: naik tiap dialog dibuka/ditutup, supaya
   * flush yang selesai setelah dialog ditutup (Tetap main / Esc)
   * tidak tetap menavigasi keluar. */
  const generasiKeluarRef = useRef(0)
  const [panduanTerbuka, setPanduanTerbuka] = useState(false)
  /** Dropdown menu tunggal kanan atas di layar peta (HUD minimalis). */
  const [menuTerbuka, setMenuTerbuka] = useState(false)
  /** Sinyal buka dialog "Panduan peta": naik tiap kali item menu dipilih;
   * peta yang aktif (Jelajah/Rumah) membuka dialognya sendiri. */
  const [sinyalPanduanPeta, setSinyalPanduanPeta] = useState(0)
  /** Panel slide-in kanan di layar peta (mode full-layar): tab yang
   * sedang dibuka di atas peta; null = tidak ada panel (Jelajah). */
  const [panelKanan, setPanelKanan] = useState<Exclude<AiaTab, 'peta'> | null>(null)
  /** State fullscreen (Fullscreen API) — ikon tombol mengikuti ini. */
  const [layarPenuh, setLayarPenuh] = useState(false)
  /** Pill petunjuk keyboard di tengah bawah peta (mode full-layar). */
  const [pillTerlihat, setPillTerlihat] = useState(false)
  const shellRef = useRef<HTMLDivElement>(null)
  const pillTimerRef = useRef<number | null>(null)
  /** Bila true, layar toko dibuka dari Booth Eco-Shop dan langsung
   * menggulir ke seksi Eco-Shop. */
  const [tokoFokusEco, setTokoFokusEco] = useState(false)
  /** Titik masuk Jelajah di peta aktif (dari portal tujuan); null = spawn
   * peta. Diatur saat pindah portal / berangkat dari Rumah. */
  const [titikMasuk, setTitikMasuk] = useState<{ x: number; y: number } | null>(null)
  const laporanRef = useRef(false)

  const bukaDialogKeluar = () => {
    klik()
    generasiKeluarRef.current += 1
    setKeluarJuga(false)
    setMenyimpanKeluar(false)
    setTanyaKeluar(true)
  }
  const tutupDialogKeluar = () => {
    generasiKeluarRef.current += 1
    setMenyimpanKeluar(false)
    setTanyaKeluar(false)
  }

  // Teks dialog Keluar mengikuti status sinkron (audit A2): jaminan
  // "tersimpan" hanya bila memang sudah tersimpan di akun.
  const teksKeluar =
    statusSinkron === 'tersimpan'
      ? 'Progresmu sudah tersimpan di akunmu.'
      : statusSinkron === 'mengirim' || statusSinkron === 'belum-tersimpan' || statusSinkron === 'memuat'
        ? 'Ada perubahan yang belum tersimpan. Keluar akan menyimpan dulu sebelum kamu pergi.'
        : statusSinkron === 'offline'
          ? 'Kamu sedang offline, jadi perubahan terakhir belum tersimpan di akunmu dan bisa hilang bila kamu keluar sekarang.'
          : statusSinkron === 'sesi-habis'
            ? 'Sesi masukmu habis, jadi perubahan terakhir belum tersimpan. Masuk lagi di tab lain dulu, jangan tutup tab ini — atau keluar juga dan perubahan itu bisa hilang.'
            : statusSinkron === 'ditolak'
              ? 'Simpanan terakhir ditolak server dan belum tersimpan di akunmu. Keluar juga berarti perubahan itu bisa hilang; simpanan akun terakhirmu tetap aman.'
              : 'Ada simpanan lebih baru di akunmu dari perangkat lain. Perubahan di layar ini tidak akan terkirim dan bisa hilang bila kamu keluar; buka ulang game untuk memakai simpanan yang lebih baru.'
  // Keadaan yang flush-nya tidak akan berhasil sekarang: tombol
  // langsung "Keluar juga" tanpa menunggu kiriman yang pasti gagal.
  const keluarTanpaFlush =
    (keluarJuga && statusSinkron !== 'tersimpan') ||
    statusSinkron === 'offline' ||
    statusSinkron === 'sesi-habis' ||
    statusSinkron === 'ditolak' ||
    statusSinkron === 'server-lebih-baru'

  const klikKeluar = async () => {
    if (menyimpanKeluar) return
    if (keluarTanpaFlush || statusSinkron === 'tersimpan') {
      router.push('/')
      return
    }
    // Flush kiriman terakhir sebelum navigasi, dibatasi 8 detik
    // supaya pemain tidak terkunci selamanya bila jaringan
    // menggantung. Gagal/timeout: dialog tetap terbuka dengan teks
    // status terbaru dan tombol "Keluar juga".
    const generasi = generasiKeluarRef.current
    setMenyimpanKeluar(true)
    const hasil = await Promise.race([
      simpanSekarang(),
      new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 8000)),
    ])
    if (generasiKeluarRef.current !== generasi) return
    setMenyimpanKeluar(false)
    if (hasil === 'tersimpan') {
      router.push('/')
    } else {
      setKeluarJuga(true)
    }
  }

  // Laporan Pagi: majukan Dunia Hidup sekali per sesi, di runner (bukan di
  // Jelajah) — Shell adalah pemilik `hydrated` dan satu-satunya tempat yang
  // jalan apa pun tab awalnya, jadi peristiwa hari baru tidak terlewat bila
  // pemain mendarat di tab lain dulu. Reducer tidak mengembalikan peristiwa,
  // jadi majukanDunia() dipanggil langsung dari save.dunia sebelum dispatch
  // dengan argumen yang sama (murni, hasilnya identik).
  useEffect(() => {
    if (!hydrated || laporanRef.current) return
    laporanRef.current = true
    const sekarang = Date.now()
    const adaMisiBelumSelesai = CHAPTER_ORDER.some((id) => !save.chapters[id].done)
    const dunia = save.dunia ?? freshDunia(sekarang)
    const { peristiwa } = majukanDunia(dunia, sekarang, adaMisiBelumSelesai)
    dispatch({ type: 'MAJUKAN_DUNIA', sekarang, adaMisiBelumSelesai })
    if (peristiwa.length > 0) setLaporan(peristiwa)
    // Sengaja hanya bergantung pada `hydrated`: sekali per sesi, memakai
    // save yang baru dimuat saat hidrasi selesai.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated])

  useEffect(() => {
    if (!hydrated) return
    if (screen === 'bab') {
      startMusic(MODE_BAB[CHAPTER_ORDER.indexOf(activeChapter)])
      return
    }
    if (screen === 'tamat') {
      startMusic('tamat')
      return
    }
    startMusic('menu')
  }, [screen, activeChapter, hydrated])

  useEffect(() => stopMusic, [])

  // Ducking musik (A2): selagi overlay dialog runner terbuka (panduan
  // Cara Bermain, konfirmasi Keluar, Laporan Pagi), musik turun −12 dB;
  // kembali normal saat semua tertutup. Dialog di Jelajah / MisiShell /
  // Rumah mengatur ducking-nya sendiri (refcount yang sama).
  const dialogRunnerTerbuka = panduanTerbuka || tanyaKeluar || (laporan !== null && laporan.length > 0)
  useEffect(() => {
    if (!dialogRunnerTerbuka) return
    duckMusik()
    return () => unduckMusik()
  }, [dialogRunnerTerbuka])

  // B-6: Esc menutup overlay teratas di runner — konfirmasi Keluar dulu,
  // lalu panduan Cara Bermain, lalu menu, lalu panel kanan di layar peta.
  // Diabaikan saat mengetik di input.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return
      if (tanyaKeluar) {
        tutupDialogKeluar()
        return
      }
      if (panduanTerbuka) {
        setPanduanTerbuka(false)
        return
      }
      if (menuTerbuka) {
        setMenuTerbuka(false)
        return
      }
      if (panelKanan) {
        setPanelKanan(null)
        return
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [tanyaKeluar, panduanTerbuka, menuTerbuka, panelKanan])

  // Kabar sesaat di baris ringkasan misi (HUD minimalis): pesanMisi tampil
  // di baris ringkasan menggantikan ringkasan misi; setelah 20 detik di
  // layar peta ia hilang sendiri supaya ringkasan misi kembali terlihat.
  // Tidak jalan di layar lain — pesan dibuat di layar arkade / saat masuk
  // dunia, dan baru dibaca saat pemain kembali ke peta.
  useEffect(() => {
    if (screen !== 'peta' || !pesanMisi) return
    const t = window.setTimeout(() => setPesanMisi(null), 20000)
    return () => window.clearTimeout(t)
  }, [screen, pesanMisi])

  // Fullscreen: ikon tombol mengikuti state browser (fullscreenchange),
  // termasuk bila pemain keluar lewat tombol Esc browser.
  useEffect(() => {
    const onPerubahan = () => setLayarPenuh(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onPerubahan)
    return () => document.removeEventListener('fullscreenchange', onPerubahan)
  }, [])

  // Mode full-layar: tidak ada scroll halaman selama di layar peta —
  // peta 100dvh + panel kanan scroll internal.
  useEffect(() => {
    if (screen !== 'peta') return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [screen])

  // Pill petunjuk keyboard: tampil saat masuk peta, memudar sendiri
  // setelah ~8 detik. Dipanggil ulang oleh hover chip / tombol (?) supaya
  // muncul lagi + timer mulai dari awal.
  const tampilkanPill = useCallback(() => {
    setPillTerlihat(true)
    if (pillTimerRef.current) window.clearTimeout(pillTimerRef.current)
    pillTimerRef.current = window.setTimeout(() => setPillTerlihat(false), PILL_TAMPIL_MS)
  }, [])
  useEffect(() => {
    if (screen !== 'peta') return
    tampilkanPill()
    return () => {
      if (pillTimerRef.current) window.clearTimeout(pillTimerRef.current)
    }
  }, [screen, tampilkanPill])

  // Shortcut global M: bisukan/nyalakan semua suara (disimpan di save,
  // sama seperti tombol bisu di HUD dunia dan Profil). Tidak bentrok:
  // tidak ada komponen game yang memakai tombol M (Jelajah memakai
  // WASD/panah/E/Enter/Spasi/Esc; Tangkap Sampah hanya panah; Kuis tidak
  // punya shortcut). Diabaikan saat mengetik di input atau bersama
  // Ctrl/Cmd/Alt.
  const mutedRef = useRef(save.muted)
  mutedRef.current = save.muted
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key.toLowerCase() !== 'm') return
      const next = !mutedRef.current
      dispatch({ type: 'SET_MUTED', muted: next })
      setSuaraMuted(next)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [dispatch])

  // B-3: dari layar lemas di MisiShell — pindah ke peta Kantin (titik
  // masuk portal gerbang) lalu langsung buka Toko Kantin.
  const keKantinDariMisi = () => {
    setTitikMasuk({ ...PETA.kantin.spawn })
    dispatch({ type: 'SET_PETA_AKTIF', peta: 'kantin' })
    setTokoFokusEco(false)
    setScreen('toko')
  }

  const gantiTab = (tab: AiaTab) => {
    setPesanMisi(null)
    // C-16: Laporan Pagi juga dibersihkan saat pindah tab, supaya tidak
    // muncul lagi saat kembali ke Jelajah (seperti pesanMisi di atas).
    setLaporan(null)
    setScreen(tab)
  }

  // Mode full-layar (layar peta): item menu tidak pindah layar — Jelajah
  // menutup panel, tab lain membuka panel slide-in di atas peta. Klik
  // tab yang sama dengan panel yang sedang terbuka = tutup panel. Klik
  // tab lain saat panel terbuka = ganti isi panel.
  const klikNavPeta = (tab: AiaTab) => {
    klik()
    if (tab === 'peta') {
      setPanelKanan(null)
      return
    }
    setPanelKanan((terbuka) => (terbuka === tab ? null : tab))
  }

  // Jalan pintas "Ke Kantin" dari peringatan Lapar/Haus rendah di HUD
  // peta: bila sudah di peta Kantin, langsung buka Toko Kantin; bila di
  // peta lain, pindah ke peta Kantin (titik masuk portal gerbang).
  // Bukan hukuman. (Dulu di Jelajah/Rumah, pindah ke runner bersama HUD.)
  const keKantinDariHud = () => {
    klik()
    if (save.petaAktif === 'kantin') {
      setTokoFokusEco(false)
      setScreen('toko')
      return
    }
    setTitikMasuk({ ...PETA.kantin.spawn })
    dispatch({ type: 'SET_PETA_AKTIF', peta: 'kantin' })
  }

  // Bisukan/nyalakan semua suara (sama seperti tombol bisu di HUD dunia
  // dan Profil, dan seperti shortcut M).
  const toggleBisukan = () => {
    const next = !save.muted
    dispatch({ type: 'SET_MUTED', muted: next })
    setSuaraMuted(next)
    if (next) hentikanSuaraDialog()
    if (!next) klik()
  }

  const toggleSuaraDialog = () => {
    const next = save.suaraDialog === false
    dispatch({ type: 'SET_SUARA_DIALOG', value: next })
    if (!next) hentikanSuaraDialog()
    klik()
  }

  // Toggle fullscreen pada shell game (fallback: documentElement).
  // Penolakan (mis. tanpa gestur pengguna) ditangkap supaya tidak crash.
  const toggleLayarPenuh = () => {
    klik()
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
      return
    }
    const target = shellRef.current ?? document.documentElement
    try {
      const hasil = target.requestFullscreen() as unknown as Promise<void> | undefined
      if (hasil && typeof hasil.catch === 'function') hasil.catch(() => {})
    } catch {
      // Fullscreen API tidak tersedia / ditolak — game tetap jalan.
    }
  }

  const mainBab = (chapterId: ChapterId) => {
    setActiveChapter(chapterId)
    setPesanMisi(null)
    setScreen('bab')
  }

  const mainTugas = (tugasId: TugasKaderId) => {
    setActiveTugas(tugasId)
    setPesanMisi(null)
    setScreen('tugas')
  }

  const mainTangkap = () => {
    setPesanMisi(null)
    setScreen('tangkap')
  }

  const mainKuis = () => {
    setPesanMisi(null)
    setScreen('kuis')
  }

  const mainTrashketball = () => {
    setPesanMisi(null)
    setScreen('trashketball')
  }

  // Selesai game arkade: ubah skor jadi Koin Hijau + simpan rekor terbaik.
  // Hanya memberi hadiah — navigasi kembali ke dunia lewat tombol "Kembali
  // ke dunia" di layar hasil game, supaya pemain sempat melihat skornya.
  // onFinished dipanggil tepat satu kali per permainan oleh komponen game,
  // jadi koin tidak dobel. `save` di closure masih keadaan sebelum hadiah.
  const selesaiTangkap = (skor: number) => {
    const koinDiminta = koinArkade('tangkap', skor)
    // F13: jepit ke sisa batas harian arkade (150 koin/hari gabungan).
    // Satu dispatch atomik ARKADE_KOIN: koin + total harian + rekor.
    const koin = koinArkadeDiberikan(koinDiminta, save.arkadeTanggal ?? null, save.arkadeKoinHariIni ?? 0, tanggalHariIni())
    const rekorBaru = skor > (save.arkade?.tangkap ?? 0)
    dispatch({ type: 'ARKADE_KOIN', game: 'tangkap', skor, koin })
    setPesanMisi(
      `Tangkap Sampah: skor ${skor}, +${koin} Koin Hijau.${rekorBaru ? ' Rekor baru!' : ''}${
        koin < koinDiminta ? ` Batas arkade hari ini tercapai (${BATAS_KOIN_ARKADE_HARIAN}/hari).` : ''
      }`,
    )
  }

  const selesaiKuis = (benar: number) => {
    const koinDiminta = koinArkade('kuis', benar)
    // F13: jepit ke sisa batas harian arkade (150 koin/hari gabungan).
    const koin = koinArkadeDiberikan(koinDiminta, save.arkadeTanggal ?? null, save.arkadeKoinHariIni ?? 0, tanggalHariIni())
    const rekorBaru = benar > (save.arkade?.kuis ?? 0)
    dispatch({ type: 'ARKADE_KOIN', game: 'kuis', skor: benar, koin })
    setPesanMisi(
      `Kuis Adiwiyata: benar ${benar}/12, +${koin} Koin Hijau.${rekorBaru ? ' Rekor baru!' : ''}${
        koin < koinDiminta ? ` Batas arkade hari ini tercapai (${BATAS_KOIN_ARKADE_HARIAN}/hari).` : ''
      }`,
    )
  }

  const selesaiTrashketball = (skor: number) => {
    const koinDiminta = koinArkade('trashketball', skor)
    // F13: jepit ke sisa batas harian arkade (150 koin/hari gabungan).
    // Satu dispatch atomik ARKADE_KOIN: koin + total harian + rekor.
    const koin = koinArkadeDiberikan(koinDiminta, save.arkadeTanggal ?? null, save.arkadeKoinHariIni ?? 0, tanggalHariIni())
    const rekorBaru = skor > (save.arkade?.trashketball ?? 0)
    dispatch({ type: 'ARKADE_KOIN', game: 'trashketball', skor, koin })
    setPesanMisi(
      `Trashketball: skor ${skor}, +${koin} Koin Hijau.${rekorBaru ? ' Rekor baru!' : ''}${
        koin < koinDiminta ? ` Batas arkade hari ini tercapai (${BATAS_KOIN_ARKADE_HARIAN}/hari).` : ''
      }`,
    )
  }

  // Dari Layar Awal: masuk dunia dengan progres yang ada (atau permainan
  // baru yang masih kosong — tidak ada yang dihapus). R8: pemain yang
  // kembali langsung diberi 1 tujuan di banner dunia (prompt Fogg di
  // saat motivasi tinggi) — bukan daftar panjang.
  const masukDunia = () => {
    klik()
    if (hasProgress(save)) {
      const berikut = misiSaatIni(save)
      if (berikut) {
        const pemberi = pemberiMisi(berikut)
        setPesanMisi(
          pemberi
            ? `Lanjutkan Misi ${CHAPTER_ORDER.indexOf(berikut) + 1} · ${LOKASI_PEMBERI[pemberi.id] ?? 'sekolah'}: Temui ${pemberi.nama}.`
            : `Lanjutkan Misi ${CHAPTER_ORDER.indexOf(berikut) + 1}: ${CHAPTERS[berikut].judul}.`,
        )
      }
    }
    setScreen('peta')
  }

  // Dari Layar Awal: hapus progres tersimpan (START_NEW) lalu masuk dunia
  // dari nol. Laporan Pagi dari save lama dibersihkan supaya tidak tampil
  // untuk dunia yang baru.
  const mulaiBaru = () => {
    dispatch({ type: 'START_NEW' })
    setLaporan(null)
    klik()
    setScreen('peta')
  }

  const bukaPanduan = () => {
    klik()
    // Tombol (?) juga memunculkan lagi pill petunjuk keyboard.
    tampilkanPill()
    setPanduanTerbuka(true)
  }

  // Item "Panduan peta" di menu: buka dialog panduan peta yang sedang
  // aktif (Jelajah atau Rumah) lewat sinyal naik — dialognya tetap
  // milik peta itu sendiri, hanya pemicunya yang pindah dari pill
  // "Panduan" di bawah peta ke menu.
  const bukaPanduanPeta = () => {
    klik()
    setSinyalPanduanPeta((n) => n + 1)
  }

  // Pindah peta: portal Jalan Pulang di sekolah -> Rumah; pintu di rumah ->
  // sekolah (peta Gerbang). Pindah antar peta sekolah lewat portal Jelajah.
  // Dispatch langsung tersimpan (provider autosave tiap state berubah).
  const pulangKeRumah = () => {
    setTitikMasuk(null)
    dispatch({ type: 'SET_PETA_AKTIF', peta: 'rumah' })
  }

  const berangkatKeSekolah = () => {
    setTitikMasuk({ ...PETA.gerbang.spawn })
    dispatch({ type: 'SET_PETA_AKTIF', peta: 'gerbang' })
  }

  const pindahPeta = (peta: PetaId, masuk: { x: number; y: number }) => {
    setTitikMasuk(masuk)
    dispatch({ type: 'SET_PETA_AKTIF', peta })
  }

  // Keluar dari bab: kembali ke dunia, kecuali tamat (ke layar tamat).
  // onChapterComplete hanya dipanggil saat bab selesai. `save` di closure
  // ini masih keadaan sebelum penyelesaian, jadi "baru selesai" artinya
  // save lama belum menandai bab ini selesai.
  const keluarBab = (tamat: boolean, baruSelesai: boolean) => {
    if (tamat) {
      setScreen('tamat')
      return
    }
    if (baruSelesai) {
      const berikut = CHAPTER_ORDER[CHAPTER_ORDER.indexOf(activeChapter) + 1] ?? null
      setPesanMisi(
        berikut
          ? `Misi selesai: ${CHAPTERS[activeChapter].judul}! +5 Skor. Berikutnya: ${CHAPTERS[berikut].judul}.`
          : `Misi selesai: ${CHAPTERS[activeChapter].judul}! +5 Skor. Semua misi selesai — kamu Pahlawan Adiwiyata!`,
      )
    }
    setScreen('peta')
  }

  // Keluar dari Misi Kader: kembali ke dunia; kabar bila baru selesai.
  const keluarTugas = (baruSelesai: boolean) => {
    if (baruSelesai) {
      setPesanMisi(`Misi Tambahan selesai: ${TUGAS[activeTugas].judul}!`)
    }
    setScreen('peta')
  }

  if (!hydrated) {
    // Gate buka game (server-saja): simpanan belum bisa dimuat, jadi
    // game belum boleh mulai. Bukan layar loading biasa — pemain harus
    // tahu kenapa dan apa yang bisa dilakukan.
    if (gate) {
      const isiGate =
        gate.alasan === 'offline'
          ? {
              judul: 'Butuh internet untuk bermain',
              pesan:
                'Game ini menyimpan progres di akunmu, jadi butuh internet. Periksa koneksimu lalu coba lagi.',
              tombol: 'Coba lagi',
            }
          : gate.alasan === 'belum-login'
            ? {
                judul: 'Kamu belum masuk',
                pesan: 'Masuk dulu supaya progres game tersimpan di akunmu.',
                tombol: 'Masuk',
              }
            : {
                judul: 'Simpanan belum bisa dimuat',
                pesan: 'Server simpanan belum bisa dihubungi. Coba lagi sebentar.',
                tombol: 'Coba lagi',
              }
      return (
        <div className="aia-shell">
          <section className="aia-card" aria-label={isiGate.judul}>
            <h2>{isiGate.judul}</h2>
            <p className="aia-muted">{isiGate.pesan}</p>
            {gate.alasan === 'belum-login' ? (
              <a href="/sign-in" className="aia-btn aia-btn-primary">
                {isiGate.tombol}
              </a>
            ) : (
              <button type="button" className="aia-btn aia-btn-primary" onClick={muatUlang}>
                {isiGate.tombol}
              </button>
            )}
          </section>
        </div>
      )
    }
    return (
      <div className="aia-shell">
        <section className="aia-card" aria-label="Memuat kampanye">
          <p className="aia-muted">Memuat progres kampanyemu...</p>
        </section>
      </div>
    )
  }

  // Gerbang nama ikut di dalam shell (seperti layar lain), supaya di laptop
  // kartunya tidak membentang selebar viewport — lebarnya dibatasi aturan
  // .aia-gerbang-nama di CSS.
  if (!save.nickname) {
    return (
      <div className="aia-shell">
        <GerbangNama />
      </div>
    )
  }

  return (
    <div className="aia-shell" data-layar={screen} ref={shellRef}>
      {/* Mode full-layar (layar peta): bar atas jadi overlay — HUD status
          kiri atas (kartu + baris ringkasan misi + penanda sinkron +
          Laporan Pagi), tombol Menu kanan atas, pill keyboard tengah
          bawah, panel slide-in kanan. Layar lain tetap memakai bar atas
          biasa di bawah ini. */}
      {screen === 'peta' ? (
        <>
          <div className="aia-hud-peta">
            <HudPeta
              lokasi={save.petaAktif === 'rumah' ? 'Rumah' : PETA[save.petaAktif].nama}
              onKeKantin={keKantinDariHud}
              pesanMisi={pesanMisi}
            />
            <PenandaSinkron />
            {/* Laporan Pagi (sekali per sesi, hanya bila ada peristiwa):
                kartu kecil di bawah tumpukan HUD — tanpa wadah banner,
                jadi tidak pernah menumpuk kartu HUD maupun tombol Menu. */}
            {laporan && laporan.length > 0 && (
              <div className="aia-laporan-pagi">
                <LaporanPagi peristiwa={laporan} onTutup={() => setLaporan(null)} />
              </div>
            )}
          </div>
          <MenuPeta
            terbuka={menuTerbuka}
            onToggle={() => setMenuTerbuka((v) => !v)}
            onTutup={() => setMenuTerbuka(false)}
            panelKanan={panelKanan}
            onPilihTab={klikNavPeta}
            onBukaPanduan={bukaPanduan}
            onBukaPanduanPeta={bukaPanduanPeta}
            muted={save.muted}
            onToggleSuara={toggleBisukan}
            suaraDialog={save.suaraDialog !== false}
            onToggleSuaraDialog={toggleSuaraDialog}
            layarPenuh={layarPenuh}
            onToggleLayarPenuh={toggleLayarPenuh}
            onKeluar={bukaDialogKeluar}
          />
          <p className={`aia-pill-keyboard${pillTerlihat ? '' : ' pudar'}`} role="note">
            WASD / panah gerak · E bicara · Spasi lanjut dialog · Esc tutup · Klik peta untuk berjalan
          </p>
          <button
            type="button"
            className="aia-chip-keyboard"
            onMouseEnter={tampilkanPill}
            onClick={tampilkanPill}
            aria-label="Tampilkan petunjuk keyboard"
            title="Petunjuk keyboard"
          >
            <Keyboard aria-hidden="true" />
          </button>
          {panelKanan && (
            <aside className="aia-panel-kanan" role="dialog" aria-modal="false" aria-label={LABEL_PANEL[panelKanan]}>
              <div className="aia-panel-kanan-kepala">
                <h2 className="aia-panel-kanan-judul">{LABEL_PANEL[panelKanan]}</h2>
                <button
                  type="button"
                  className="aia-icon-btn"
                  onClick={() => setPanelKanan(null)}
                  aria-label="Tutup panel"
                >
                  <X aria-hidden="true" />
                </button>
              </div>
              <div className="aia-panel-kanan-isi">
                {panelKanan === 'misi' && <Misi />}
                {panelKanan === 'teka-teki' && <TekaTeki />}
                {panelKanan === 'ensiklopedia' && <Ensiklopedia />}
                {panelKanan === 'peringkat' && <Leaderboard />}
                {panelKanan === 'profil' && (
                  <Profil
                    onOpenPanduan={bukaPanduan}
                    onOpenToko={() => {
                      setTokoFokusEco(false)
                      setScreen('toko')
                    }}
                  />
                )}
              </div>
            </aside>
          )}
        </>
      ) : (
        // Bar atas layar lain: tombol Keluar terlihat di semua layar —
        // KECUALI di layar misi (bab/tugas) desktop, yang tombol
        // Keluar-nya disembunyikan CSS (.aia-keluar-atas) karena rail
        // MisiShell sudah memegang Keluar di layar itu; di HP tetap
        // tampil. Keluar kembali ke portal (`/`), tempat game ini dibuka.
        <div className="aia-bar-atas" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <PenandaSinkron />
          <button
            type="button"
            className="aia-btn aia-btn-ghost aia-keluar-atas"
            style={{ minHeight: 44 }}
            onClick={bukaDialogKeluar}
            aria-label="Keluar dari game"
          >
            <LogOut aria-hidden="true" /> Keluar
          </button>
        </div>
      )}
      {tanyaKeluar && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Keluar dari game"
          style={{
            position: 'fixed',
            inset: 0,
            // B-6: konfirmasi Keluar (80) di atas semua overlay lain.
            zIndex: 80,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            background: 'rgba(0,0,0,0.5)',
          }}
        >
          <section className="aia-card" style={{ width: '100%', maxWidth: 420 }}>
            <h3 className="aia-section-title" style={{ marginTop: 0 }}>
              Keluar dari game?
            </h3>
            <p className="aia-muted" role="status">
              {menyimpanKeluar ? 'Menyimpan dulu sebelum keluar…' : teksKeluar}
            </p>
            <div className="aia-actions">
              <button
                type="button"
                className="aia-btn aia-btn-primary"
                style={{ minHeight: 44 }}
                disabled={menyimpanKeluar}
                onClick={() => void klikKeluar()}
              >
                {menyimpanKeluar ? 'Menyimpan…' : keluarTanpaFlush ? 'Keluar juga' : 'Keluar'}
              </button>
              <button
                type="button"
                className="aia-btn aia-btn-ghost"
                style={{ minHeight: 44 }}
                onClick={() => {
                  klik()
                  tutupDialogKeluar()
                }}
              >
                Tetap main
              </button>
            </div>
          </section>
        </div>
      )}
      {panduanTerbuka && <CaraBermain onTutup={() => setPanduanTerbuka(false)} />}
      {screen === 'awal' && (
        <LayarAwal onLanjutkan={masukDunia} onMulaiBaru={mulaiBaru} onBukaPanduan={bukaPanduan} />
      )}
      {screen === 'peta' && save.petaAktif === 'rumah' && (
        <Rumah onBerangkat={berangkatKeSekolah} onOpenPanduan={bukaPanduan} mintaPanduanPeta={sinyalPanduanPeta} />
      )}
      {screen === 'peta' && save.petaAktif !== 'rumah' && (
        <Jelajah
          petaId={save.petaAktif}
          masuk={titikMasuk}
          onPindahPeta={pindahPeta}
          onPlayChapter={mainBab}
          onPlayTugas={mainTugas}
          onPlayTangkap={mainTangkap}
          onPlayKuis={mainKuis}
          onPlayTrashketball={mainTrashketball}
          onOpenPanduan={bukaPanduan}
          mintaPanduanPeta={sinyalPanduanPeta}
          onOpenToko={() => {
            setTokoFokusEco(false)
            setScreen('toko')
          }}
          onOpenEcoShop={() => {
            setTokoFokusEco(true)
            setScreen('toko')
          }}
          onPulang={pulangKeRumah}
        />
      )}
      {screen === 'misi' && <Misi />}
      {screen === 'teka-teki' && <TekaTeki />}
      {screen === 'ensiklopedia' && <Ensiklopedia />}
      {screen === 'peringkat' && <Leaderboard />}
      {screen === 'profil' && <Profil onOpenPanduan={bukaPanduan} onOpenToko={() => { setTokoFokusEco(false); setScreen('toko') }} />}
      {screen === 'toko' && (
        <TokoKantin
          fokusEco={tokoFokusEco}
          onExit={() => {
            setTokoFokusEco(false)
            setScreen('peta')
          }}
        />
      )}
      {screen === 'bab' && (
        <MisiShell
          kind="bab"
          id={activeChapter}
          modeSatuKetukan={save.modeSatuKetukan}
          onExit={() => keluarBab(false, false)}
          onMissionComplete={(tamat) => keluarBab(tamat, !save.chapters[activeChapter].done)}
          onOpenPanduan={bukaPanduan}
          onKeKantin={keKantinDariMisi}
          panduanTerbuka={panduanTerbuka}
        />
      )}
      {screen === 'tugas' && (
        <MisiShell
          kind="tugas"
          id={activeTugas}
          modeSatuKetukan={save.modeSatuKetukan}
          onExit={() => keluarTugas(false)}
          onMissionComplete={() => keluarTugas(!save.tugas[activeTugas].done)}
          onOpenPanduan={bukaPanduan}
          onKeKantin={keKantinDariMisi}
          panduanTerbuka={panduanTerbuka}
        />
      )}
      {screen === 'tamat' && <Tamat onExit={() => setScreen('peta')} />}
      {screen === 'tangkap' && (
        <TangkapSampah onExit={() => setScreen('peta')} onFinished={selesaiTangkap} />
      )}
      {screen === 'kuis' && (
        <KuisAdiwiyata onExit={() => setScreen('peta')} onFinished={selesaiKuis} />
      )}
      {screen === 'trashketball' && (
        <Trashketball onExit={() => setScreen('peta')} onFinished={selesaiTrashketball} />
      )}
      {/* Mode full-layar: di layar peta BottomNav bawah diganti menu
          tunggal kanan atas (MenuPeta di atas). Di layar lain tetap
          seperti semula. */}
      {screen !== 'peta' &&
        screen !== 'bab' &&
        screen !== 'tugas' &&
        screen !== 'tamat' &&
        screen !== 'tangkap' &&
        screen !== 'kuis' &&
        screen !== 'trashketball' &&
        screen !== 'toko' &&
        screen !== 'awal' &&
        <BottomNav tab={screen} onChange={gantiTab} />}
    </div>
  )
}
