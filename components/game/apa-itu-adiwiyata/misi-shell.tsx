'use client'

import { useEffect, useRef, useState, type ComponentType } from 'react'
import { ArrowLeft, Banknote, Check, Droplets, Flag, Leaf, LogOut, Pause, Play, RotateCcw, Share2, Store, UtensilsCrossed, Volume2, VolumeX } from 'lucide-react'
import { CHAPTER_ICONS, CHAPTERS, CHAPTER_ORDER } from '@/lib/apa-itu-adiwiyata/chapters'
import { TUGAS } from '@/lib/apa-itu-adiwiyata/tugas'
import { kunciCerita, PILIHAN_CERITA, pilihEpilog } from '@/lib/apa-itu-adiwiyata/content/cerita'
import { AIR_KERAN_HAUS, BEKAL_DARURAT_LAPAR, buffAktif } from '@/lib/apa-itu-adiwiyata/content/toko'
import { hariIniLokal } from '@/lib/apa-itu-adiwiyata/content/hadiah-harian'
import { dialogAwalUntuk } from '@/lib/apa-itu-adiwiyata/content/dialog'
import { INTERAKSI_MISI } from '@/lib/apa-itu-adiwiyata/content/interaksi'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { KARTU_ENSIKLOPEDIA } from '@/lib/apa-itu-adiwiyata/content/ensiklopedia'
import { REFLEKSI } from '@/lib/apa-itu-adiwiyata/content/pertanyaan'
import { SPESIES } from '@/lib/apa-itu-adiwiyata/content/spesies'
import { BAB_BADGE, LENCANA, TUGAS_BADGE } from '@/lib/apa-itu-adiwiyata/lencana'
import { TUGAS_ORDER, type ChapterId, type Report, type TugasKaderId } from '@/lib/apa-itu-adiwiyata/types'
import { PilihanCerita } from './pilihan-cerita'
import { useSuaraDialog } from './suara-dialog'
import { RaporSekolah } from './rapor-sekolah'
import { KartuBagikan } from './kartu-bagikan'
import { AngkaAnimasi } from './hud-dunia'
import { KejadianAcak } from './minigames/kejadian-acak'
import { AirEnergi } from './minigames/air-energi'
import { Inspeksi } from './minigames/inspeksi'
import { KomposKebun } from './minigames/kompos-kebun'
import { PilahSampah } from './minigames/pilah-sampah'
import { TasPagi } from './minigames/tas-pagi'
import { ZonaMaggot } from './minigames/zona-maggot'
import { BankSampah } from './minigames/bank-sampah'
import { LingkunganSehat } from './minigames/lingkungan-sehat'
import { EduLingkungan } from './minigames/edu-lingkungan'
import { InovasiHijau } from './minigames/inovasi-hijau'
import { KantinHijau } from './minigames/kantin-hijau'
import { DataHijau } from './minigames/data-hijau'
import { EcoCommunication } from './minigames/eco-communication'
import { JejaringHijau } from './minigames/jejaring-hijau'
import { bendera, duckMusik, klik, lencana, playMenang, playPop, setSuaraMuted, startMusic, unduckMusik, type MusicMode } from './suara'
import { RayakanMisi } from './rayakan-misi'
import { PixelAvatar } from './pixel-avatar'

/**
 * Props yang dipakai mini-game bab: tiap mini-game menerima chapterId,
 * stageIndex, dan onStageComplete(score). Mini-game memanggil onStageComplete
 * saat tahap selesai; kerangka misi meneruskannya ke COMPLETE_STAGE.
 * (Dipindah dari bab-shell.tsx — tipe ini dipakai 6 mini-game bab dan shell.)
 */
export interface MiniGameSlotProps {
  chapterId: ChapterId
  stageIndex: number
  onStageComplete: (score: number) => void
  /** True saat misi dijeda dari shell: mini-game membekukan timer/interval/rAF-nya. */
  terjeda?: boolean
}

/**
 * Props mini-game Misi Kader (satu tipe bersama; tiap file mini-game
 * mendefinisikan ulang tipe yang sama bentuknya secara lokal).
 */
export interface TugasMiniGameSlotProps {
  tugasId: TugasKaderId
  stageIndex: number
  onStageComplete: (score: number) => void
  /** True saat misi dijeda dari shell: mini-game membekukan timer/interval/rAF-nya. */
  terjeda?: boolean
}

const MODE_BAB: MusicMode[] = ['bab1', 'bab2', 'bab3', 'bab4', 'bab5', 'bab6']

const MINI_GAME_BAB: Record<ChapterId, ComponentType<MiniGameSlotProps & { modeSatuKetukan?: boolean }>> = {
  gerbang: TasPagi,
  kantin: PilahSampah,
  maggot: ZonaMaggot,
  kompos: KomposKebun,
  'air-energi': AirEnergi,
  biodiversitas: Inspeksi,
}

const MINI_GAME_TUGAS: Record<TugasKaderId, ComponentType<TugasMiniGameSlotProps & { modeSatuKetukan?: boolean }>> = {
  'bank-sampah': BankSampah,
  'lingkungan-sehat': LingkunganSehat,
  'edu-lingkungan': EduLingkungan,
  'inovasi-hijau': InovasiHijau,
  'kantin-hijau': KantinHijau,
  'data-hijau': DataHijau,
  'eco-communication': EcoCommunication,
  'jejaring-hijau': JejaringHijau,
}

// Bonus rapor sekolah saat bab pertama kali diselesaikan (sama seperti bab-shell).
const BONUS_RAPOR: Record<ChapterId, Partial<Report>> = {
  gerbang: { sampah: 20, hijau: 10 },
  kantin: { sampah: 20 },
  maggot: { hijau: 20 },
  kompos: { hijau: 20 },
  'air-energi': { air: 20, energi: 20 },
  biodiversitas: { biodiversitas: 20, hijau: 10 },
}

// SET_REPORT mengganti nilai (bukan menambah), jadi hitung nilai baru di sini.
function tambahRapor(laporan: Report, bonus: Partial<Report>): Partial<Report> {
  const patch: Partial<Report> = {}
  if (bonus.sampah !== undefined) patch.sampah = laporan.sampah + bonus.sampah
  if (bonus.energi !== undefined) patch.energi = laporan.energi + bonus.energi
  if (bonus.air !== undefined) patch.air = laporan.air + bonus.air
  if (bonus.hijau !== undefined) patch.hijau = laporan.hijau + bonus.hijau
  if (bonus.biodiversitas !== undefined) patch.biodiversitas = laporan.biodiversitas + bonus.biodiversitas
  return patch
}

/**
 * Kerangka misi VISUAL dan LANGSUNG untuk satu misi (bab utama atau tugas kader).
 * Menggantikan tampilan BabShell lama yang ditolak user (kartu dialog teks
 * panjang + daftar "Tahap" dengan tombol Main dan status Terkunci):
 * - gambar cover + 1 baris tugas di atas,
 * - indikator progres 3 titik (bukan daftar tahap),
 * - mini-game tahap yang sedang berjalan ditampilkan langsung; setelah selesai
 *   lanjut otomatis ke tahap berikutnya dengan efek benar + 1 kalimat
 *   petunjuk Magi dari INTERAKSI_MISI,
 * - tombol "Main lagi" kecil hanya untuk tahap yang sudah selesai.
 * Logika penyelesaian dipertahankan dari bab-shell (COMPLETE_STAGE /
 * COMPLETE_CHAPTER / COMPLETE_TUGAS_STAGE / COMPLETE_TUGAS, bonus rapor,
 * lencana, kartu ensiklopedia, spesies, kejadian acak, musik).
 */
export function MisiShell({
  kind,
  id,
  onExit,
  onMissionComplete,
  modeSatuKetukan = false,
  onOpenPanduan,
  onKeKantin,
  panduanTerbuka = false,
}: {
  kind: 'bab' | 'tugas'
  id: ChapterId | TugasKaderId
  onExit: () => void
  onMissionComplete: (tamat: boolean) => void
  /** Bila true, mini-game memakai versi tombol (tanpa gestur). */
  modeSatuKetukan?: boolean
  /** Buka panduan Cara Bermain (overlay dari runner); bila tidak diisi, tombol "?" tidak tampil. */
  onOpenPanduan?: () => void
  /** B-3: pindah ke peta Kantin + buka Toko Kantin (dipakai tombol "Ke
      Kantin" di layar lemas); bila tidak diisi, tombol itu kembali ke peta. */
  onKeKantin?: () => void
  /** B-6: true saat panduan Cara Bermain sedang terbuka — shortcut P
      dinonaktifkan supaya jeda tidak terpicu di balik panduan. */
  panduanTerbuka?: boolean
}) {
  const { save, dispatch } = useCampaign()
  const [replayStage, setReplayStage] = useState<number | null>(null)
  const [showEvent, setShowEvent] = useState(false)
  const [eventDone, setEventDone] = useState(false)
  const [pesanSukses, setPesanSukses] = useState<string | null>(null)
  /** R4: kartu bagikan di Pos Hijau — tertutup dulu supaya tombol
   * "Selesaikan Misi" tetap langsung terlihat (≤3 detik ke lanjut). */
  const [tampilkanBagikan, setTampilkanBagikan] = useState(false)
  // Gerbang judul + jeda: misi tidak langsung memainkan tahap pertama —
  // pemain menekan "Mulai Misi" dulu; "Main lagi" langsung ke tahap itu
  // tanpa layar judul lagi. Jeda membekukan permainan lewat prop terjeda.
  const [sudahMulai, setSudahMulai] = useState(false)
  const [terjeda, setTerjeda] = useState(false)
  // Intro dialog pembuka (A-01): indeks baris DIALOG_AWAL yang sedang tampil,
  // null bila tidak sedang intro. Satu baris di satu waktu, selalu bisa dilewati
  // — bukan kartu dialog panjang seperti BabShell lama yang ditolak user.
  // Hanya misi utama; Misi Tambahan tidak punya dialog pembuka.
  const [introIdx, setIntroIdx] = useState<number | null>(null)
  const introAktif = introIdx !== null

  const chapterId = kind === 'bab' ? (id as ChapterId) : null
  const tugasId = kind === 'tugas' ? (id as TugasKaderId) : null
  const meta = kind === 'bab' ? CHAPTERS[id as ChapterId] : TUGAS[id as TugasKaderId]
  // Ikon ubin gambar panel kiri: bab memakai ikon babnya dari meta
  // (sama seperti CHAPTER_ICONS); Misi Tambahan tidak punya ikon di meta
  // (TUGAS[].icon kosong), jadi memakai Flag seperti daftar Misi Tambahan
  // di misi.tsx (.aia-bab-icon).
  const IkonMisi = chapterId ? CHAPTER_ICONS[CHAPTERS[chapterId].icon] : Flag
  const progress = kind === 'bab' ? save.chapters[id as ChapterId] : save.tugas[id as TugasKaderId]
  const tahapSelesai = progress.stages.filter((s) => s.status === 'done').length
  const semuaSelesai = tahapSelesai === 3
  const tahapBerjalan = replayStage ?? progress.stages.findIndex((s) => s.status !== 'done')
  const tampilkanGame = tahapBerjalan >= 0
  // Misi ini pertama kali diselesaikan bila progress.done masih false
  // (dipakai render epilog + pemberian bonus sekali di selesaikanMisi).
  const pertamaKali = !progress.done
  // Lemas: lapar atau haus habis -> tidak bisa mulai tahap baru. Gate ini
  // hanya menahan tombol "Mulai Misi" (misi yang sedang berjalan dan
  // Pos Hijau tidak diblokir, supaya tidak ada jalan buntu).
  const lemas = (save.lapar ?? 100) <= 0 || (save.haus ?? 100) <= 0
  /** Bekal darurat 1x per hari kalender lokal (WIB): sudah dipakai hari
   * ini -> tombolnya disabled sampai besok. */
  const bekalDaruratDipakai = (save.bekalDaruratTanggal ?? null) === hariIniLokal()
  // Titik pilihan 2 (Cerita Bercabang, hanya bab utama): tampil sebelum
  // tahap ke-3, menggantikan slot mini-game sampai pemain memilih.
  const titikPilihan2 = kind === 'bab' && chapterId ? PILIHAN_CERITA[chapterId][1] : null
  const kunciPilihan2 = titikPilihan2 && chapterId ? kunciCerita(chapterId, titikPilihan2.id) : null
  const sudahPilih2 = kunciPilihan2 ? save.cerita?.[kunciPilihan2] !== undefined : false
  const tampilkanPilihan2 = kind === 'bab' && !!titikPilihan2 && tahapBerjalan === 2 && !sudahPilih2
  // Epilog Pos Hijau (hanya bab utama; misi tugas tidak punya pilihan).
  const epilog = kind === 'bab' && chapterId ? pilihEpilog(chapterId, save.cerita ?? {}) : null
  const tahapTerakhirSelesai = Math.max(
    -1,
    ...progress.stages.map((s, i) => (s.status === 'done' ? i : -1)),
  )
  const petunjukMagi = tampilkanGame
    ? (INTERAKSI_MISI[id][tahapBerjalan]?.petunjukMagi ?? '').replace(/^Magi:\s*/, '')
    : ''
  const MiniGameBab = chapterId ? MINI_GAME_BAB[chapterId] : null
  const MiniGameTugas = tugasId ? MINI_GAME_TUGAS[tugasId] : null
  // Dialog pembuka misi utama, dengan baris Pak Plastik yang mengingat
  // statusnya (lihat dialogAwalUntuk). Null untuk Misi Tambahan.
  const dialogAwal = kind === 'bab' && chapterId ? dialogAwalUntuk(chapterId, save.pakPlastik) : null
  const barisIntro = dialogAwal && introIdx !== null ? dialogAwal[introIdx] : null
  // Apakah misi tugas ini akan melengkapi semua 8 Misi Kader bila diselesaikan.
  const lengkapiKader =
    kind === 'tugas' && tugasId
      ? TUGAS_ORDER.every((tid) => (tid === tugasId ? true : save.tugas[tid].done))
      : false
  const namaLencanaTugas =
    kind === 'tugas' && tugasId
      ? LENCANA.find((l) => l.id === TUGAS_BADGE[tugasId])?.nama ?? 'Lencana Misi Tambahan'
      : ''

  // Reset status kunjungan saat pindah misi.
  useEffect(() => {
    setReplayStage(null)
    setShowEvent(false)
    setEventDone(false)
    setPesanSukses(null)
    setTampilkanBagikan(false)
    setSudahMulai(false)
    setTerjeda(false)
    setIntroIdx(null)
  }, [kind, id])

  // Musik: bab memakai musik babnya, tugas memakai mode 'menu'.
  useEffect(() => {
    if (kind === 'bab') {
      startMusic(MODE_BAB[CHAPTER_ORDER.indexOf(id as ChapterId)])
    } else {
      startMusic('menu')
    }
  }, [kind, id])

  // Pesan sukses hilang sendiri setelah 3 detik.
  useEffect(() => {
    if (!pesanSukses) return
    const t = setTimeout(() => setPesanSukses(null), 3000)
    return () => clearTimeout(t)
  }, [pesanSukses])

  // Ducking musik (A2): selagi dialog pembuka misi, kejadian acak, atau
  // overlay jeda terbuka, musik turun −12 dB; kembali normal sesudahnya.
  const dialogShellTerbuka = introAktif || showEvent || terjeda
  // Suara dialog pembuka misi: Magi, Pak Plastik, dan Narator masing
  // masing dengan profil suaranya. Berhenti saat baris berganti.
  useSuaraDialog(
    introAktif && barisIntro ? `intro:${id}:${introIdx}` : null,
    barisIntro?.tokoh ?? '',
    barisIntro?.teks ?? null,
    !save.muted && save.suaraDialog !== false,
    save.volumeEfek,
    dialogAwal && introIdx !== null && introIdx + 1 < dialogAwal.length
      ? { idNpc: dialogAwal[introIdx + 1].tokoh, teks: dialogAwal[introIdx + 1].teks }
      : null,
  )
  useEffect(() => {
    if (!dialogShellTerbuka) return
    duckMusik()
    return () => unduckMusik()
  }, [dialogShellTerbuka])

  // "Mulai Misi" di layar "Siap main?": dipakai tombol dan shortcut
  // Enter/Spasi di bawah — satu fungsi supaya tidak ada dua salinan.
  const mulaiMisi = () => {
    klik()
    setSudahMulai(true)
    // Misi utama: tampilkan dulu dialog pembuka (satu baris di satu
    // waktu, bisa dilewati). Misi Tambahan langsung main.
    if (dialogAwal) setIntroIdx(0)
  }

  // Shortcut keyboard P: jeda/lanjutkan misi (sama seperti tombol Jeda di
  // atas — hanya aktif saat permainan sedang berjalan). Esc saat jeda =
  // lanjutkan (konsisten: Esc menutup dialog). Tidak bentrok: tidak ada
  // mini-game yang memakai tombol P, dan Esc belum dipakai di shell ini.
  // Diabaikan saat mengetik di input atau bersama Ctrl/Cmd/Alt.
  useEffect(() => {
    const bisaJeda = sudahMulai && tampilkanGame && !showEvent && !introAktif && !panduanTerbuka
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const key = e.key.toLowerCase()
      if (key === 'p' && bisaJeda) {
        klik()
        setTerjeda((v) => !v)
        return
      }
      if (key === 'escape' && terjeda) {
        klik()
        setTerjeda(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [sudahMulai, tampilkanGame, showEvent, terjeda, introAktif, panduanTerbuka])

  // Enter/Spasi di layar "Siap main?": mulai misi. Guard sama seperti
  // keyboard mini-game (abaikan bila target INPUT/TEXTAREA/SELECT/
  // contentEditable, abaikan Ctrl/Cmd/Alt, abaikan e.repeat); bila fokus
  // sudah di sebuah tombol, biarkan perilaku bawaan tombol itu — jangan
  // preventDefault, jangan mulai ganda (Enter di tombol "Mulai Misi"
  // tetap memicu klik bawaannya). Abaikan juga bila jeda/event/panduan
  // terbuka. Listener capture phase, aktif hanya saat layar "Siap main?"
  // tampil (syarat render yang sama seperti section di bawah).
  const layarSiapMain = !sudahMulai && !(lemas && tampilkanGame)
  const onKeyDownSiap = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    const target = e.target as HTMLElement | null
    const tag = target?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return
    if (tag === 'BUTTON') return
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.repeat) return
    if (terjeda || showEvent || panduanTerbuka) return
    e.preventDefault()
    mulaiMisi()
  }
  const onKeyDownSiapRef = useRef(onKeyDownSiap)
  onKeyDownSiapRef.current = onKeyDownSiap
  useEffect(() => {
    if (!layarSiapMain) return
    const h = (e: KeyboardEvent) => onKeyDownSiapRef.current(e)
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  }, [layarSiapMain])

  const selesaikanTahap = (stageIndex: number, score: number) => {
    if (kind === 'bab' && chapterId) {
      dispatch({ type: 'COMPLETE_STAGE', chapterId, stageIndex, score })
    } else if (kind === 'tugas' && tugasId) {
      dispatch({ type: 'COMPLETE_TUGAS_STAGE', tugasId, stageIndex, score })
    }
    setReplayStage(null)
    // Jumlah Koin Hijau sama seperti di reducer (F2: hanya selisih skor
    // terbaik × pengali streak + bonus Tas Kain bila selisih > 0), supaya
    // pesan suksesnya cocok dengan saldo yang masuk. `progress` di sini
    // masih keadaan sebelum dispatch, jadi bestScore-nya = terbaik lama.
    const terbaikLama = progress.stages[stageIndex]?.bestScore ?? 0
    const selisih = Math.max(0, score - terbaikLama)
    const koinTahap =
      selisih > 0
        ? selisih * (save.streak.multiplierActive ? 2 : 1) +
          ((save.inventaris ?? []).includes('tas-kain') && buffAktif(save, 'tas-kain') ? 5 : 0)
        : 0
    setPesanSukses(
      koinTahap > 0
        ? `Tahap ${stageIndex + 1} selesai! +${koinTahap} Koin Hijau.`
        : `Tahap ${stageIndex + 1} selesai! Skor terbaik tidak naik, jadi tidak ada Koin Hijau tambahan.`,
    )
    bendera()
    // Satu kejadian acak per kunjungan bab, muncul setelah tahap pertama
    // yang diselesaikan di kunjungan ini (sama seperti bab-shell).
    // C-18: eventDone ditandai SEKALIGUS saat kejadian dipicu (bukan
    // hanya saat ditutup), supaya mengulang tahap yang sama di kunjungan
    // ini tidak memicu kejadian kedua — penanda tidak lagi bergantung
    // pada jalur penutupan kartu kejadian.
    if (kind === 'bab' && !eventDone) {
      setEventDone(true)
      setShowEvent(true)
    }
  }

  const selesaikanMisi = () => {
    playMenang()
    // Hadiah misi (di atas Koin Hijau dari skor tahap): pertama kali
    // +Rp5.000 dan +20 Koin Daun. Ulangan tidak memberi hadiah lagi —
    // kalau tidak, masuk misi yang sudah selesai lalu ketuk "Selesaikan
    // Misi" bisa difarm tanpa memainkan apa pun (Gelombang C).
    if (pertamaKali) {
      dispatch({ type: 'EARN_UANG', amount: 5000 })
      dispatch({ type: 'EARN_KOIN_DAUN', amount: 20 })
    }
    if (kind === 'bab' && chapterId) {
      dispatch({ type: 'COMPLETE_CHAPTER', chapterId })
      dispatch({ type: 'EARN_BADGE', badgeId: BAB_BADGE[chapterId] })
      // Bab 5 punya dua tema (air + energi) sehingga memberi dua lencana.
      if (chapterId === 'air-energi') {
        dispatch({ type: 'EARN_BADGE', badgeId: 'pahlawan-energi' })
      }
      // Kartu ensiklopedia bab ini terbuka.
      KARTU_ENSIKLOPEDIA.filter((k) => k.babTerkait === chapterId).forEach((k) => {
        dispatch({ type: 'UNLOCK_CARD', cardId: k.id })
      })
      if (pertamaKali) {
        dispatch({ type: 'SET_REPORT', patch: tambahRapor(save.report, BONUS_RAPOR[chapterId]) })
        // Bonus epilog Cerita Bercabang, SATU KALI saat pertama selesai.
        // (pilihEpilog dihitung dari pilihan yang tersimpan; bila belum
        // memilih di titik kuncinya, bonusnya 15 koin — lihat cerita.ts.)
        const hasilEpilog = pilihEpilog(chapterId, save.cerita ?? {})
        dispatch({ type: 'EARN_COINS', amount: hasilEpilog.bonus })
        // Koleksi spesies terbuka saat Bab 6 selesai.
        if (chapterId === 'biodiversitas') {
          SPESIES.forEach((s) => dispatch({ type: 'ADD_SPECIES', id: s.id }))
        }
      }
      lencana()
      // Tamat bila semua bab lain sudah selesai (bab ini baru saja selesai).
      const tamat = CHAPTER_ORDER.every((cid) => (cid === chapterId ? true : save.chapters[cid].done))
      onMissionComplete(tamat)
      return
    }
    if (kind === 'tugas' && tugasId) {
      dispatch({ type: 'COMPLETE_TUGAS', tugasId })
      dispatch({ type: 'EARN_BADGE', badgeId: TUGAS_BADGE[tugasId] })
      // Lencana Kader Lengkap bila kedelapan Misi Kader sudah selesai.
      if (lengkapiKader) {
        dispatch({ type: 'EARN_BADGE', badgeId: 'kader-lengkap' })
      }
      lencana()
      onMissionComplete(false)
    }
  }

  return (
    <div className="aia-stack ms-bingkai">
      {/* Layar main dua kotak: panel kiri berisi ubin gambar misi +
          judul + 4 tombol (Jeda, Tanya, Suara, Keluar) — handler/state
          sama persis seperti tombol di baris progres / .game-controls.
          Panel dirender SEBELUM kolom utama supaya urutan tab keyboard
          sama dengan urutan visual (kiri ke kanan di desktop, atas ke
          bawah di HP). Tombol baris progres disembunyikan di semua
          lebar (CSS .ms-tombol-progres) dan panel yang tampil; di HP
          panel jadi strip horizontal di atas kolom utama. Kondisi
          tampilnya sama seperti rel lama: permainan sedang berjalan,
          bukan intro/event. Suara memakai pola arkade yang sama
          (save.muted + SET_MUTED + setSuaraMuted); "?" hanya tampil
          bila onOpenPanduan diisi, seperti tombol "?" baris progres. */}
      {sudahMulai && tampilkanGame && !showEvent && !introAktif && (
        <aside className="ms-panel" aria-label="Panel misi">
          <div className="ms-panel-gambar" aria-hidden="true">
            <IkonMisi />
          </div>
          <h2 className="ms-panel-judul">{meta.judul}</h2>
          <p className="ms-panel-sub">Misi · ±{meta.menit} menit</p>
          <div className="ms-panel-tombol">
            <button
              type="button"
              className="aia-btn ms-btn ms-panel-btn"
              onClick={() => {
                klik()
                setTerjeda(true)
              }}
              aria-label="Jeda permainan"
              title="Jeda (P)"
            >
              <Pause aria-hidden="true" /> Jeda
            </button>
            {onOpenPanduan && (
              <button
                type="button"
                className="aia-btn ms-btn ms-panel-btn"
                onClick={onOpenPanduan}
                aria-label="Cara bermain"
              >
                <span aria-hidden="true" className="ms-panel-tanya">?</span> Tanya
              </button>
            )}
            <button
              type="button"
              className="aia-btn ms-btn ms-panel-btn"
              aria-label={save.muted ? 'Nyalakan suara' : 'Bisukan suara'}
              aria-pressed={save.muted}
              onClick={() => {
                const next = !save.muted
                dispatch({ type: 'SET_MUTED', muted: next })
                setSuaraMuted(next)
              }}
            >
              {save.muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />} Suara
            </button>
            <button type="button" className="aia-btn ms-btn ms-panel-btn" onClick={onExit} aria-label="Keluar dari misi">
              <LogOut aria-hidden="true" /> Keluar
            </button>
          </div>
        </aside>
      )}
      <div className="ms-kolom-utama">
      <section className="aia-card ms-kartu" aria-labelledby="aia-misi-title">
        <div className="ms-hero">
          <img
            src={`/images/game/misi/${id}.jpg`}
            alt={`Gambar misi ${meta.judul}`}
            className="ms-hero-gambar"
          />
          <div className="ms-hero-teks">
            <span className="aia-kicker ms-kicker">Misi · ±{meta.menit} menit</span>
            <h2 id="aia-misi-title" className="aia-section-title ms-judul">
              {meta.judul}
            </h2>
            <p className="aia-muted" style={{ marginBottom: 12 }}>
              {meta.deskripsi}
            </p>
          </div>
        </div>
        <div
          className="aia-progress-row"
          role="progressbar"
          aria-valuenow={tahapSelesai}
          aria-valuemin={0}
          aria-valuemax={3}
          aria-label={`Progres misi: ${tahapSelesai} dari 3 tahap selesai`}
        >
          <span className="ms-titik-wrap" aria-hidden="true">
            {progress.stages.map((stage, i) => (
              <span
                key={i}
                className={`ms-titik${stage.status === 'done' ? ' ms-titik--done' : ''}${i === tahapBerjalan ? ' ms-titik--aktif' : ''}`}
              />
            ))}
          </span>
          <span className="ms-progres-teks">{tahapSelesai}/3 tahap</span>
          {onOpenPanduan && (
            <button
              type="button"
              className="aia-icon-btn ms-icon-btn"
              onClick={onOpenPanduan}
              aria-label="Cara bermain"
              style={{ fontWeight: 800, fontSize: 18, lineHeight: 1 }}
            >
              <span aria-hidden="true">?</span>
            </button>
          )}
          {sudahMulai && tampilkanGame && !showEvent && !introAktif && (
            <>
              <button
                type="button"
                className="aia-icon-btn ms-icon-btn ms-tombol-progres"
                onClick={() => {
                  klik()
                  setTerjeda(true)
                }}
                aria-label="Jeda permainan"
                title="Jeda (P)"
              >
                <Pause aria-hidden="true" />
              </button>
              <button type="button" className="aia-icon-btn ms-icon-btn ms-tombol-progres" onClick={onExit} aria-label="Keluar dari misi">
                <LogOut aria-hidden="true" />
              </button>
            </>
          )}
        </div>
        <div className="aia-progress-row ms-hud" style={{ marginTop: 10 }}>
          <span className="ms-hud-item">
            <span>
              Lapar {save.lapar ?? 100}
            </span>
            <span
              className="ms-hud-bar"
              role="progressbar"
              aria-label="Lapar"
              aria-valuenow={save.lapar ?? 100}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <span className="ms-hud-bar-isi ms-hud-bar-lapar" style={{ width: `${save.lapar ?? 100}%` }} />
            </span>
          </span>
          <span className="ms-hud-item">
            <span>
              Haus {save.haus ?? 100}
            </span>
            <span
              className="ms-hud-bar"
              role="progressbar"
              aria-label="Haus"
              aria-valuenow={save.haus ?? 100}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <span className="ms-hud-bar-isi ms-hud-bar-haus" style={{ width: `${save.haus ?? 100}%` }} />
            </span>
          </span>
          <span className="ms-hud-item">
            <Banknote aria-hidden="true" /> Rp{(save.uang ?? 0).toLocaleString('id-ID')}
          </span>
          <span className="ms-hud-item">
            <Leaf aria-hidden="true" /> {save.koinDaun ?? 0} Koin Daun
          </span>
        </div>
        {sudahMulai && tahapTerakhirSelesai >= 0 && replayStage === null && (
          <div style={{ marginTop: 10 }}>
            <button
              type="button"
              className="aia-btn aia-btn-ghost ms-btn"
              onClick={() => {
                playPop()
                setReplayStage(tahapTerakhirSelesai)
              }}
            >
              <RotateCcw aria-hidden="true" /> Main lagi
            </button>
          </div>
        )}
        {replayStage !== null && (
          <div style={{ marginTop: 10 }}>
            <button
              type="button"
              className="aia-btn aia-btn-ghost ms-btn"
              onClick={() => {
                playPop()
                setReplayStage(null)
              }}
            >
              Kembali ke{' '}
              {semuaSelesai
                ? 'Pos Hijau'
                : `Tahap ${progress.stages.findIndex((s) => s.status !== 'done') + 1}`}
            </button>
          </div>
        )}
      </section>

      {pesanSukses && (
        <div className="aia-card ms-kartu ms-sukses" role="status">
          <span className="aia-chip done">
            <Check aria-hidden="true" /> {pesanSukses}
          </span>
        </div>
      )}

      {sudahMulai && tampilkanGame && !introAktif && (
        <div className="aia-card ms-kartu ms-magi" role="status" aria-label="Petunjuk Magi">
          <span className="ms-magi-avatar" aria-hidden="true">
            <PixelAvatar nama="magi" tinggi={56} />
          </span>
          <div className="ms-magi-isi">
            <span className="aia-kicker ms-kicker">Magi</span>
            <p>{petunjukMagi}</p>
          </div>
        </div>
      )}

      {showEvent && kind === 'bab' && chapterId && (
        <section className="aia-slot" aria-label="Kejadian acak">
          <KejadianAcak
            chapterId={chapterId}
            onDone={() => {
              setShowEvent(false)
              setEventDone(true)
            }}
          />
        </section>
      )}

      {!sudahMulai && lemas && tampilkanGame && (
        <section className="aia-card ms-kartu" aria-label="Kamu lemas">
          <h3 className="aia-section-title ms-judul ms-judul--kecil">
            Kamu lemas!
          </h3>
          <p className="aia-muted" style={{ marginTop: 0 }}>
            {(save.lapar ?? 100) <= 0 ? 'Laparmu habis. ' : ''}
            {(save.haus ?? 100) <= 0 ? 'Hausmu habis. ' : ''}
            Makan atau minum dulu di Kantin sebelum mulai misi. Tidak ada yang hilang — cukup isi perutmu.
          </p>
          <div className="aia-actions">
            <button
              type="button"
              className="aia-btn ms-btn-utama"
              onClick={onKeKantin ?? onExit}
            >
              <Store aria-hidden="true" /> Ke Kantin
            </button>
            <button
              type="button"
              className="aia-btn ms-btn"
              onClick={() => {
                klik()
                dispatch({ type: 'PULIHKAN', haus: AIR_KERAN_HAUS })
                setPesanSukses(`Kamu minum air keran. Haus +${AIR_KERAN_HAUS}.`)
              }}
            >
              <Droplets aria-hidden="true" /> Air keran gratis
            </button>
            {(save.lapar ?? 100) <= 0 && (
              <button
                type="button"
                className="aia-btn ms-btn"
                disabled={bekalDaruratDipakai}
                onClick={() => {
                  klik()
                  if (bekalDaruratDipakai) return
                  dispatch({ type: 'PAKAI_BEKAL_DARURAT', hariIni: hariIniLokal() })
                  setPesanSukses(`Bekal darurat dimakan. Lapar +${BEKAL_DARURAT_LAPAR}.`)
                }}
              >
                <UtensilsCrossed aria-hidden="true" /> Bekal darurat
              </button>
            )}
            {(save.lapar ?? 100) <= 0 && bekalDaruratDipakai && (
              <p className="aia-muted" style={{ margin: 0 }}>
                Bekal darurat sudah dipakai hari ini — coba lagi besok.
              </p>
            )}
          </div>
        </section>
      )}

      {!sudahMulai && !(lemas && tampilkanGame) && (
        <section className="aia-card ms-kartu" aria-label="Mulai misi">
          <h3 className="aia-section-title ms-judul ms-judul--kecil">
            Siap main?
          </h3>
          <p className="aia-muted" style={{ marginTop: 0 }}>
            Tiga tahap, satu misi. Selesaikan semuanya untuk membuka Pos Hijau.
          </p>
          <div className="aia-actions">
            <button
              type="button"
              className="aia-btn ms-btn-utama"
              onClick={mulaiMisi}
            >
              <Play aria-hidden="true" /> Mulai Misi
            </button>
            <button type="button" className="aia-btn aia-btn-ghost ms-btn" onClick={onExit}>
              <LogOut aria-hidden="true" /> Keluar
            </button>
          </div>
        </section>
      )}

      {sudahMulai && introAktif && dialogAwal && barisIntro && (
        <section className="aia-card ms-kartu ms-dialog" aria-label="Dialog pembuka misi">
          <span className="aia-kicker ms-kicker">{barisIntro.tokoh}</span>
          <p style={{ margin: '8px 0 12px', fontSize: 17, lineHeight: 1.5 }}>{barisIntro.teks}</p>
          <div
            className="ms-titik-wrap"
            style={{ marginBottom: 12 }}
            aria-label={`Baris ${introIdx! + 1} dari ${dialogAwal.length}`}
          >
            {dialogAwal.map((_, i) => (
              <span
                key={i}
                className={`ms-titik${i === introIdx ? ' ms-titik--done ms-titik--aktif' : ''}`}
              />
            ))}
            <span className="aia-muted">
              {introIdx! + 1} dari {dialogAwal.length}
            </span>
          </div>
          <div className="aia-actions">
            <button
              type="button"
              className="aia-btn ms-btn-utama"
              onClick={() => {
                klik()
                if (introIdx! + 1 < dialogAwal.length) {
                  setIntroIdx(introIdx! + 1)
                } else {
                  setIntroIdx(null)
                }
              }}
            >
              {introIdx! + 1 < dialogAwal.length ? 'Lanjut' : 'Mulai main'}
            </button>
            <button
              type="button"
              className="aia-btn aia-btn-ghost ms-btn"
              onClick={() => {
                klik()
                setIntroIdx(null)
              }}
            >
              Lewati
            </button>
          </div>
        </section>
      )}

      {sudahMulai && tampilkanGame && !showEvent && !introAktif && (
        <section className="aia-slot" aria-label="Permainan misi">
          {/* JANGAN hapus key di bawah: tanpa key, mini-game yang sama tetap
              terpasang saat stageIndex berubah, sehingga state dalamnya
              (layar hasil + pengaman sekali-panggil) ikut terbawa dari tahap
              sebelumnya — tombol "Selesai" tahap itu jadi mati total.
              Key memaksa mini-game dipasang ulang segar tiap tahap. */}
          {tampilkanPilihan2 && titikPilihan2 && kunciPilihan2 ? (
            <PilihanCerita
              titik={titikPilihan2}
              onSelesai={(opsi) => {
                dispatch({
                  type: 'PILIH_CERITA',
                  kunci: kunciPilihan2,
                  opsi: opsi.id,
                  pakPlastik: opsi.pakPlastik,
                })
              }}
            />
          ) : (
            <>
              {kind === 'bab' && chapterId && MiniGameBab && (
                <MiniGameBab
                  key={`${kind}-${id}-${tahapBerjalan}`}
                  chapterId={chapterId}
                  stageIndex={tahapBerjalan}
                  onStageComplete={(score) => selesaikanTahap(tahapBerjalan, score)}
                  modeSatuKetukan={modeSatuKetukan}
                  terjeda={terjeda}
                />
              )}
              {kind === 'tugas' && tugasId && MiniGameTugas && (
                <MiniGameTugas
                  key={`${kind}-${id}-${tahapBerjalan}`}
                  tugasId={tugasId}
                  stageIndex={tahapBerjalan}
                  onStageComplete={(score) => selesaikanTahap(tahapBerjalan, score)}
                  modeSatuKetukan={modeSatuKetukan}
                  terjeda={terjeda}
                />
              )}
            </>
          )}
        </section>
      )}

      {sudahMulai && semuaSelesai && replayStage === null && (
        <section
          className="aia-card aia-pos-hijau ms-kartu ms-pos-hijau"
          aria-label="Pos Hijau"
          style={{ position: 'relative', overflow: 'hidden' }}
        >
          {/* Tier besar (F1): ledakan daun + bintang saat misi selesai. */}
          <RayakanMisi />
          <h3 className="ms-pos-judul">
            <Flag aria-hidden="true" /> Pos Hijau
          </h3>
          {kind === 'bab' && chapterId ? (
            <>
              <p>
                {pertamaKali
                  ? 'Ketiga tahap selesai! Ketuk Selesaikan Misi di bawah untuk mencatat misi ini selesai, memperbarui rapor sekolah, dan menerima lencana misi ini. Kalau kamu kembali ke dunia sebelum mengetuknya, misi ini belum tercatat selesai dan misi berikutnya belum terbuka.'
                  : 'Ketiga tahap selesai lagi! Misi ini sudah tercatat selesai dari penyelesaian pertamamu. Ketuk Selesaikan Misi di bawah untuk kembali ke dunia.'}
              </p>
              {pertamaKali ? (
                <p className="aia-muted">
                  Hadiah yang akan kamu terima saat mengetuk Selesaikan Misi: +Rp
                  <AngkaAnimasi nilai={5000} dariNol /> dan +
                  <AngkaAnimasi nilai={20} dariNol /> Koin Daun.
                </p>
              ) : (
                <p className="aia-muted">
                  Hadiah misi ini sudah kamu terima saat pertama menyelesaikan misi ini.
                </p>
              )}
              <RaporSekolah />
              <p>
                <strong>Refleksi:</strong> {REFLEKSI[chapterId]}
              </p>
              {epilog && (
                <>
                  <p>
                    <strong>Epilog:</strong> {epilog.teks}
                  </p>
                  <p className="aia-muted">
                    {pertamaKali
                      ? `+${epilog.bonus} Koin Hijau dari epilog ini akan kamu terima saat mengetuk Selesaikan Misi.`
                      : `Bonus epilog (+${epilog.bonus} Koin Hijau) sudah kamu terima saat pertama menyelesaikan misi ini.`}
                  </p>
                </>
              )}
              <p>
                <strong>Sekolahmu selangkah lebih hijau — dan itu karena kamu.</strong>
              </p>
            </>
          ) : (
            <>
              <p>
                {pertamaKali
                  ? `Ketiga tahap selesai! Ketuk Selesaikan Misi di bawah untuk mencatat misi ini selesai dan menerima lencana ${namaLencanaTugas}.` +
                    (lengkapiKader
                      ? ' Ini misi tambahan terakhir — kamu juga akan menerima lencana Tim Lengkap!'
                      : '') +
                    ' Kalau kamu kembali ke dunia sebelum mengetuknya, misi ini belum tercatat selesai.'
                  : `Ketiga tahap selesai lagi! Misi ini sudah tercatat selesai dari penyelesaian pertamamu, dan lencana ${namaLencanaTugas} sudah kamu punya. Ketuk Selesaikan Misi di bawah untuk kembali ke dunia.`}
              </p>
              {pertamaKali ? (
                <p className="aia-muted">
                  Hadiah yang akan kamu terima saat mengetuk Selesaikan Misi: +Rp
                  <AngkaAnimasi nilai={5000} dariNol /> dan +
                  <AngkaAnimasi nilai={20} dariNol /> Koin Daun.
                </p>
              ) : (
                <p className="aia-muted">
                  Hadiah misi ini sudah kamu terima saat pertama menyelesaikan misi ini.
                </p>
              )}
              <p>
                <strong>Satu tim lagi bergerak karena kamu.</strong>
              </p>
            </>
          )}
          <div className="aia-actions">
            <button
              type="button"
              className="aia-btn ms-btn-utama"
              onClick={selesaikanMisi}
            >
              <Check aria-hidden="true" /> Selesaikan Misi
            </button>
            <button
              type="button"
              className="aia-btn ms-btn"
              aria-expanded={tampilkanBagikan}
              onClick={() => {
                klik()
                setTampilkanBagikan((v) => !v)
              }}
            >
              <Share2 aria-hidden="true" /> {tampilkanBagikan ? 'Sembunyikan kartu' : 'Bagikan pencapaian'}
            </button>
          </div>
          {tampilkanBagikan && (
            <div style={{ marginTop: 12 }}>
              {pertamaKali && (
                <p className="aia-muted">
                  Kartu ini baru tercatat sebagai pencapaian setelah kamu mengetuk Selesaikan Misi.
                </p>
              )}
              <KartuBagikan
                nickname={save.nickname}
                coins={save.coins}
                kalimat={
                  kind === 'bab' && chapterId
                    ? REFLEKSI[chapterId]
                    : tugasId
                      ? `Misi Tambahan selesai: ${TUGAS[tugasId].judul}!`
                      : 'Misi Tambahan selesai!'
                }
              />
            </div>
          )}
        </section>
      )}

      <div className="aia-actions">
        <button type="button" className="aia-btn aia-btn-ghost ms-btn" onClick={onExit}>
          <ArrowLeft aria-hidden="true" /> Kembali ke dunia
        </button>
      </div>
      </div>


      {terjeda && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Jeda"
          style={{
            position: 'fixed',
            inset: 0,
            // B-6: Jeda (70) di atas panduan (60) dan konfirmasi mulai baru
            // (65), di bawah konfirmasi Keluar runner (80).
            zIndex: 70,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            background: 'rgba(0,0,0,0.5)',
          }}
        >
          <section className="aia-card ms-kartu" style={{ width: '100%', maxWidth: 420 }}>
            <h3 className="aia-section-title ms-judul ms-judul--kecil">
              Jeda
            </h3>
            <p className="aia-muted">Permainan dibekukan. Progres tahap yang sudah selesai tetap tersimpan.</p>
            <div className="aia-actions">
              <button
                type="button"
                className="aia-btn ms-btn-utama"
                onClick={() => {
                  klik()
                  setTerjeda(false)
                }}
              >
                <Play aria-hidden="true" /> Lanjutkan
              </button>
              <button type="button" className="aia-btn aia-btn-ghost ms-btn" onClick={onExit}>
                <LogOut aria-hidden="true" /> Keluar
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
