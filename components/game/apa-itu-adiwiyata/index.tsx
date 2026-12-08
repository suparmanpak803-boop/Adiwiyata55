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
import { Keyboard, LogOut, Maximize, Minimize, Volume2, VolumeX, X } from 'lucide-react'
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
import { Jelajah } from './jelajah'
import { Rumah } from './rumah'
import { BottomNav, NavKanan, type AiaTab } from './bottom-nav'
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
  ensiklopedia: 'Ensiklopedia',
  peringkat: 'Peringkat',
  profil: 'Profil',
}

/** Pill petunjuk keyboard memudar sendiri setelah 8 detik. */
const PILL_TAMPIL_MS = 8000

type Screen = 'awal' | 'peta' | 'misi' | 'ensiklopedia' | 'peringkat' | 'profil' | 'bab' | 'tugas' | 'tamat' | 'tangkap' | 'kuis' | 'trashketball' | 'toko'

export function ApaItuAdiwiyata() {
  return (
    <CampaignProvider>
      <Shell />
    </CampaignProvider>
  )
}

function Shell() {
  const { save, dispatch, hydrated, gate, muatUlang } = useCampaign()
  const router = useRouter()
  const [screen, setScreen] = useState<Screen>('awal')
  const [activeChapter, setActiveChapter] = useState<ChapterId>('gerbang')
  const [activeTugas, setActiveTugas] = useState<TugasKaderId>('bank-sampah')
  const [pesanMisi, setPesanMisi] = useState<string | null>(null)
  const [laporan, setLaporan] = useState<PeristiwaDunia[] | null>(null)
  const [tanyaKeluar, setTanyaKeluar] = useState(false)
  const [panduanTerbuka, setPanduanTerbuka] = useState(false)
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
  // lalu panduan Cara Bermain, lalu panel kanan di layar peta. Diabaikan
  // saat mengetik di input.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return
      if (tanyaKeluar) {
        setTanyaKeluar(false)
        return
      }
      if (panduanTerbuka) {
        setPanduanTerbuka(false)
        return
      }
      if (panelKanan) {
        setPanelKanan(null)
        return
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [tanyaKeluar, panduanTerbuka, panelKanan])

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

  // Mode full-layar (layar peta): nav kanan tidak pindah layar — Jelajah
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
    if (!next) klik()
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
      `Tangkap Sampah selesai! Skor ${skor}, +${koin} Koin Hijau.${rekorBaru ? ' Rekor baru!' : ''}${
        koin < koinDiminta ? ` Batas harian arkade tercapai (${BATAS_KOIN_ARKADE_HARIAN} Koin Hijau/hari), coba lagi besok.` : ''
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
      `Kuis Adiwiyata selesai! Benar ${benar} dari 12, +${koin} Koin Hijau.${rekorBaru ? ' Rekor baru!' : ''}${
        koin < koinDiminta ? ` Batas harian arkade tercapai (${BATAS_KOIN_ARKADE_HARIAN} Koin Hijau/hari), coba lagi besok.` : ''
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
      `Trashketball selesai! Skor ${skor}, +${koin} Koin Hijau.${rekorBaru ? ' Rekor baru!' : ''}${
        koin < koinDiminta ? ` Batas harian arkade tercapai (${BATAS_KOIN_ARKADE_HARIAN} Koin Hijau/hari), coba lagi besok.` : ''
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
          `Lanjutkan: Misi ${CHAPTER_ORDER.indexOf(berikut) + 1} — ${CHAPTERS[berikut].judul}.` +
            (pemberi ? ` Temui ${pemberi.nama} di ${LOKASI_PEMBERI[pemberi.id] ?? 'sekolah'}.` : ''),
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
          ? `Misi selesai: ${CHAPTERS[activeChapter].judul}! Skor Adiwiyata +5. Misi berikutnya: ${CHAPTERS[berikut].judul}.`
          : `Misi selesai: ${CHAPTERS[activeChapter].judul}! Skor Adiwiyata +5. Semua misi selesai — kamu Pahlawan Adiwiyata!`,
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
          kiri atas, tombol Keluar kanan atas, nav vertikal kanan, pill
          keyboard tengah bawah, panel slide-in kanan. Layar lain tetap
          memakai bar atas biasa di bawah ini. */}
      {screen === 'peta' ? (
        <>
          <div className="aia-hud-peta">
            <HudPeta
              lokasi={save.petaAktif === 'rumah' ? 'Rumah' : PETA[save.petaAktif].nama}
              onKeKantin={keKantinDariHud}
            />
            <div className="aia-hud-peta-aksi">
              <button
                type="button"
                className="aia-icon-btn"
                onClick={bukaPanduan}
                aria-label="Cara bermain"
                style={{ fontWeight: 800, fontSize: 18, lineHeight: 1 }}
              >
                <span aria-hidden="true">?</span>
              </button>
              <button
                type="button"
                className="aia-icon-btn"
                onClick={toggleBisukan}
                aria-label={save.muted ? 'Nyalakan suara' : 'Bisukan suara'}
                aria-pressed={save.muted}
              >
                {save.muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
              </button>
              <button
                type="button"
                className="aia-icon-btn"
                onClick={toggleLayarPenuh}
                aria-label={layarPenuh ? 'Keluar dari layar penuh' : 'Layar penuh'}
                aria-pressed={layarPenuh}
              >
                {layarPenuh ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}
              </button>
            </div>
            <PenandaSinkron />
            {/* C-17 + BUG 2 (Des 2026): banner misi dirender DI DALAM wadah
                HUD — di layar kecil/pendek CSS menempatkannya absolut
                tepat di bawah kartu HUD (top: 100% + 12px), jadi tidak
                pernah menumpuk kartu apa pun tingginya. Di desktop ia
                tetap fixed tengah-atas lewat CSS. Tetap di luar
                percabangan Rumah/Jelajah supaya kabar "Misi selesai…"
                terlihat saat pemain sedang di Rumah. */}
            {((laporan && laporan.length > 0) || pesanMisi) && (
              <div className="aia-peta-banner">
                {laporan && laporan.length > 0 && (
                  <LaporanPagi peristiwa={laporan} onTutup={() => setLaporan(null)} />
                )}
                {pesanMisi && (
                  <div
                    className="aia-card"
                    role="status"
                    style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
                  >
                    <p style={{ margin: 0, minWidth: 0, flex: '1 1 220px' }}>{pesanMisi}</p>
                    <button type="button" className="aia-btn aia-btn-ghost" onClick={() => setPesanMisi(null)}>
                      Tutup
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
          <button
            type="button"
            className="aia-btn aia-btn-ghost aia-keluar-atas aia-keluar-peta"
            style={{ minHeight: 44 }}
            onClick={() => {
              klik()
              setTanyaKeluar(true)
            }}
            aria-label="Keluar dari game"
          >
            <LogOut aria-hidden="true" /> Keluar
          </button>
          <NavKanan tabAktif={panelKanan ?? 'peta'} onPilih={klikNavPeta} />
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
            onClick={() => {
              klik()
              setTanyaKeluar(true)
            }}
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
            <p className="aia-muted">Progresmu tersimpan otomatis.</p>
            <div className="aia-actions">
              <button
                type="button"
                className="aia-btn aia-btn-primary"
                style={{ minHeight: 44 }}
                onClick={() => router.push('/')}
              >
                Keluar
              </button>
              <button
                type="button"
                className="aia-btn aia-btn-ghost"
                style={{ minHeight: 44 }}
                onClick={() => {
                  klik()
                  setTanyaKeluar(false)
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
        <Rumah onBerangkat={berangkatKeSekolah} onOpenPanduan={bukaPanduan} />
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
          onOpenMisi={() => {
            // Mode full-layar: "Lihat semua misi" membuka panel Misi di
            // atas peta, bukan pindah layar.
            klik()
            setPanelKanan('misi')
          }}
          onOpenPanduan={bukaPanduan}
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
      {/* Mode full-layar: di layar peta BottomNav bawah diganti nav kanan
          vertikal (NavKanan di atas). Di layar lain tetap seperti semula. */}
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
