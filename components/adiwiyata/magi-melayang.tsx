'use client'

// Magi melayang — maskot tunas interaktif yang mengambang di semua halaman portal.
// Desain baru (2 Des 2026, kiriman user: demo mandiri "Magi, si maskot tunas")
// menggantikan Magi lama "larva maggot". Muncul di / (portal), /admin/*,
// /adiwiyata/*, /edukasi, /laporan*, /leaderboard. TIDAK muncul di /game
// (game sudah punya Magi sendiri) dan halaman masuk/daftar (jaga tampilan
// login tetap bersih).
// Gestur (setia pada demo): seret = pindah (posisi tersimpan per perangkat),
// ketuk 1x = senang, ketuk 2x = marah, usap pelan = senang + hati, goyang cepat = pusing +
// bintang. Menu aksi lewat tombol titik tiga: Tanya Magi, Beri makan, Ajak menari,
// Tidur/Bangun (ketuk saat tidur = bangun), Sembunyikan Magi. Magi TIDAK
// jalan-jalan sendiri — tetap di tempatnya sampai diseret. Magi yang
// disembunyikan dimunculkan lagi lewat tombol daun kecil. Semua efek memakai SVG inline — tanpa emoji.

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { MagiChatPanel } from './magi-chat'

const KUNCI_POS = 'magi-pos-v1'
const KUNCI_SEMBUNYI = 'magi-sembunyi-v1'

type Mood = 'idle' | 'happy' | 'angry' | 'dizzy' | 'sleep'
type JenisEfek = 'hati' | 'bintang' | 'urat'

interface Efek {
  id: number
  jenis: JenisEfek
  x: number
  y: number
  dx: number
  r: number
}

interface Titik {
  x: number
  y: number
  t: number
  dx: number
}

const acak = (a: number, b: number) => a + Math.random() * (b - a)

const HATI_SVG = (
  <svg width="22" height="20" viewBox="0 0 26 24" aria-hidden="true">
    <path d="M13 22 C4 15 1 10 3 6 C5 2 10 2 13 7 C16 2 21 2 23 6 C25 10 22 15 13 22z" fill="#E05A7A" />
  </svg>
)
const BINTANG_SVG = (
  <svg width="20" height="20" viewBox="0 0 22 22" aria-hidden="true">
    <path
      d="M11 1 L13.5 7.5 L20.5 8 L15 12.5 L16.8 19.5 L11 16 L5.2 19.5 L7 12.5 L1.5 8 L8.5 7.5z"
      fill="#F2B705"
      stroke="#C88A00"
      strokeWidth="1"
    />
  </svg>
)
// Urat marah — bentuk salib 4 lobus membulat (pengganti emoji 💢).
const URAT_SVG = (
  <svg width="26" height="26" viewBox="-22 -22 44 44" aria-hidden="true">
    <path
      d="M0-18 C5-18 7-12 7-6 C13-6 19-4 19 2 C19 8 13 10 7 10 C7 16 5 22 0 22 C-5 22 -7 16 -7 10 C-13 10 -19 8 -19 2 C-19-4 -13-6 -7-6 C-7-12 -5-18 0-18 Z"
      fill="#E5484D"
      stroke="#B3271E"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  </svg>
)
// Bintang 5 sudut berpusat di (0,0), jari-jari luar 15 — untuk bintang di atas kepala.
const BINTANG_PATH =
  'M0 -15 L3.37 -4.64 L14.27 -4.64 L5.45 1.77 L8.82 12.14 L0 5.74 L-8.82 12.14 L-5.45 1.77 L-14.27 -4.64 L-3.37 -4.64 Z'

export function MagiMelayang() {
  const pathname = usePathname()
  const [siap, setSiap] = useState(false)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const [sembunyi, setSembunyi] = useState(false)
  const [mood, setMoodState] = useState<Mood>('idle')
  const [gelembung, setGelembung] = useState({ teks: '', tampil: false })
  const [efek, setEfek] = useState<Efek[]>([])
  const [menari, setMenari] = useState(false)
  const [menuBuka, setMenuBuka] = useState(false)
  const [chatBuka, setChatBuka] = useState(false)
  const [diseret, setDiseret] = useState(false)

  const wrapRef = useRef<HTMLDivElement>(null)
  const posRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })
  const moodRef = useRef<Mood>('idle')
  const idEfek = useRef(0)
  const timerMood = useRef<ReturnType<typeof setTimeout> | null>(null)
  const timerGelembung = useRef<ReturnType<typeof setTimeout> | null>(null)
  const timerMenari = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Timer ketuk: menunda senang dari ketukan pertama supaya ketukan kedua
  // sempat membatalkannya dan jadi marah (ketuk ganda).
  const timerKetuk = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Gestur (disimpan di ref supaya tidak memicu render ulang).
  const g = useRef({
    menekan: false,
    diseret: false,
    xAwal: 0,
    yAwal: 0,
    px: 0,
    py: 0,
    tAwal: 0,
    gerakTotal: 0,
    arahTerakhir: 0,
    terakhir: null as Titik | null,
    balik: [] as { t: number; v: number }[],
    fxTerakhir: 0,
    // True bila penekanan ini adalah ketukan kedua (timer ketuk pertama
    // masih menunggu saat pointerdown terjadi).
    ketukGanda: false,
  })

  const tampil =
    pathname === '/' ||
    pathname === '/portal' ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/adiwiyata') ||
    pathname === '/edukasi' ||
    pathname.startsWith('/laporan') ||
    pathname === '/leaderboard'

  const lebarMagi = () => (window.innerWidth <= 480 ? 84 : 96)

  const jepitPos = (p: { x: number; y: number }) => {
    const lebar = lebarMagi()
    const tinggi = 116
    return {
      x: Math.max(4, Math.min(window.innerWidth - lebar - 12, p.x)),
      y: Math.max(32, Math.min(window.innerHeight - tinggi - 4, p.y)),
    }
  }

  const aturPos = (p: { x: number; y: number }) => {
    posRef.current = p
    setPos(p)
  }

  const simpanPos = (p: { x: number; y: number }) => {
    try {
      window.localStorage.setItem(KUNCI_POS, JSON.stringify(p))
    } catch {
      /* abaikan */
    }
  }

  const bicara = (teks: string, ms = 1800) => {
    setGelembung({ teks, tampil: true })
    if (timerGelembung.current) clearTimeout(timerGelembung.current)
    timerGelembung.current = setTimeout(
      () => setGelembung((b) => ({ ...b, tampil: false })),
      ms,
    )
  }

  const kembaliSantai = () => {
    moodRef.current = 'idle'
    setMoodState('idle')
  }

  const aturMood = (m: Mood, ms: number, ucap?: string) => {
    if (timerMood.current) clearTimeout(timerMood.current)
    moodRef.current = m
    setMoodState(m)
    if (ucap) bicara(ucap, ms || 1800)
    if (ms) timerMood.current = setTimeout(kembaliSantai, ms)
  }

  const spawnEfek = (jenis: JenisEfek, n = 1) => {
    for (let i = 0; i < n; i++) {
      const id = ++idEfek.current
      const item: Efek = {
        id,
        jenis,
        x: acak(15, 75),
        y: acak(0, 30),
        dx: acak(-40, 40),
        r: acak(-25, 25),
      }
      setEfek((daftar) => [...daftar, item])
      setTimeout(() => setEfek((daftar) => daftar.filter((e) => e.id !== id)), 1400)
    }
  }

  // --- Aksi menu (tombol titik tiga) ---
  // Tanya Magi: membuka kotak chat di tempat — panel chat hidup di
  // komponen ini (root layout), jadi tidak perlu pindah ke beranda lagi.
  const tanyaMagi = () => {
    setMenuBuka(false)
    setChatBuka(true)
  }

  const batalkanKetuk = () => {
    if (timerKetuk.current) {
      clearTimeout(timerKetuk.current)
      timerKetuk.current = null
    }
  }

  const hentikanMenari = () => {
    if (timerMenari.current) {
      clearTimeout(timerMenari.current)
      timerMenari.current = null
    }
    setMenari(false)
  }

  // Bangun dari tidur: kembali santai + sapaan. Dipakai ketuk, keyboard,
  // dan tombol "Bangun" di menu.
  const bangunkan = (ucap = 'Halo lagi~') => {
    if (timerMood.current) {
      clearTimeout(timerMood.current)
      timerMood.current = null
    }
    moodRef.current = 'idle'
    setMoodState('idle')
    if (ucap) bicara(ucap, 1600)
  }

  const beriMakan = () => {
    batalkanKetuk()
    hentikanMenari()
    if (moodRef.current === 'sleep') bangunkan()
    aturMood('happy', 1800, 'Nyam nyam~ enak!')
    spawnEfek('hati', 3)
  }

  const ajakMenari = () => {
    batalkanKetuk()
    hentikanMenari()
    if (moodRef.current === 'sleep') bangunkan()
    setMenari(true)
    aturMood('happy', 3000, 'La la la~ asyik menari!')
    spawnEfek('bintang', 2)
    timerMenari.current = setTimeout(() => {
      timerMenari.current = null
      setMenari(false)
    }, 3000)
  }

  const tidurkan = () => {
    batalkanKetuk()
    hentikanMenari()
    // Tidur: tanpa timer kembali (ms 0) — bangun hanya lewat ketuk,
    // keyboard, atau tombol "Bangun" di menu.
    aturMood('sleep', 0, 'Zzz...')
  }

  // Muat posisi + status sembunyi dari perangkat ini (sekali setelah mount).
  useEffect(() => {
    const baku = { x: window.innerWidth - 108, y: window.innerHeight - 132 }
    try {
      const simpan = window.localStorage.getItem(KUNCI_POS)
      const awal = simpan ? jepitPos(JSON.parse(simpan) as { x: number; y: number }) : jepitPos(baku)
      aturPos(awal)
      setSembunyi(window.localStorage.getItem(KUNCI_SEMBUNYI) === '1')
    } catch {
      aturPos(jepitPos(baku))
    }
    setSiap(true)
    bicara('Halo, aku Magi!', 2400)
    return () => {
      if (timerMood.current) clearTimeout(timerMood.current)
      if (timerGelembung.current) clearTimeout(timerGelembung.current)
      if (timerKetuk.current) clearTimeout(timerKetuk.current)
      if (timerMenari.current) clearTimeout(timerMenari.current)
    }
    // Sengaja sekali: semua yang dipakai hanya membaca ref / setter stabil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Jaga Magi tetap di dalam viewport saat jendela berubah ukuran.
  useEffect(() => {
    const jaga = () => {
      if (posRef.current) aturPos(jepitPos(posRef.current))
    }
    window.addEventListener('resize', jaga)
    return () => window.removeEventListener('resize', jaga)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // "Tanya Magi": panel chat hidup di komponen ini (root layout), jadi
  // dibuka lewat event jendela dari mana pun Magi tampil — menu Magi
  // sendiri, tombol drawer portal, atau penanda ?tanya-magi=1 di tautan
  // lama. Efek ikut jalan tiap pindah halaman (dep. pathname) supaya
  // penanda di tautan tetap terbaca walau layout tidak dipasang ulang.
  useEffect(() => {
    const buka = () => setChatBuka(true)
    window.addEventListener('buka-tanya-magi', buka)
    const params = new URLSearchParams(window.location.search)
    if (params.get('tanya-magi') === '1') {
      setChatBuka(true)
      params.delete('tanya-magi')
      const sisa = params.toString()
      const path = window.location.pathname
      window.history.replaceState(null, '', sisa ? `${path}?${sisa}` : path)
    }
    return () => window.removeEventListener('buka-tanya-magi', buka)
  }, [pathname])

  const sembunyikan = () => {
    setMenuBuka(false)
    setSembunyi(true)
    try {
      window.localStorage.setItem(KUNCI_SEMBUNYI, '1')
    } catch {
      /* abaikan */
    }
  }

  const tampilkanLagi = () => {
    setSembunyi(false)
    try {
      window.localStorage.removeItem(KUNCI_SEMBUNYI)
    } catch {
      /* abaikan */
    }
    bicara('Halo, aku Magi!', 2000)
  }

  // --- Gestur pada Magi (setia pada demo) ---
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    setMenuBuka(false)
    const s = g.current
    // Ketukan kedua yang dimulai selagi timer ketuk pertama masih menunggu:
    // batalkan senang yang tertunda, tandai penekanan ini sebagai ketuk ganda.
    if (timerKetuk.current) {
      clearTimeout(timerKetuk.current)
      timerKetuk.current = null
      s.ketukGanda = true
    } else {
      s.ketukGanda = false
    }
    s.menekan = true
    s.diseret = false
    s.xAwal = e.clientX
    s.yAwal = e.clientY
    s.px = e.clientX
    s.py = e.clientY
    s.tAwal = performance.now()
    s.gerakTotal = 0
    s.arahTerakhir = 0
    s.terakhir = null
    s.balik = []
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = g.current
    const t = performance.now()
    // Seret: mulai mengikuti pointer begitu bergerak > 6px.
    if (s.menekan) {
      const mdx = e.clientX - s.px
      const mdy = e.clientY - s.py
      s.gerakTotal += Math.abs(mdx) + Math.abs(mdy)
      if (!s.diseret && Math.hypot(e.clientX - s.xAwal, e.clientY - s.yAwal) > 6) {
        s.diseret = true
        setDiseret(true)
        // Seret membatalkan ketuk pertama yang mungkin masih menunggu,
        // supaya senang tertunda tidak muncul di tengah seret.
        if (timerKetuk.current) {
          clearTimeout(timerKetuk.current)
          timerKetuk.current = null
        }
        s.ketukGanda = false
      }
      if (s.diseret) {
        aturPos(jepitPos({ x: posRef.current.x + mdx, y: posRef.current.y + mdy }))
      }
      s.px = e.clientX
      s.py = e.clientY
    }
    // Usap pelan / goyang cepat — dihitung dari setiap gerakan di atas Magi.
    if (s.terakhir) {
      const dx = e.clientX - s.terakhir.x
      const dy = e.clientY - s.terakhir.y
      const v = Math.hypot(dx, dy) / Math.max(t - s.terakhir.t, 1)
      let pd = s.terakhir.dx
      if (Math.abs(dx) > 3) {
        if (pd && Math.sign(dx) !== Math.sign(pd)) s.balik.push({ t, v })
        pd = dx
      }
      s.balik = s.balik.filter((r) => t - r.t < 900)
      if (s.balik.filter((r) => r.v > 0.9).length >= 4 && moodRef.current !== 'sleep') {
        // Goyang cepat: pusing. Saat tidur, goyang diabaikan.
        if (moodRef.current !== 'dizzy') {
          aturMood('dizzy', 2200, 'Pusing...')
        } else if (timerMood.current) {
          clearTimeout(timerMood.current)
          timerMood.current = setTimeout(kembaliSantai, 2200)
        }
        s.balik = []
        spawnEfek('bintang', 2)
      } else if (
        !s.menekan &&
        v < 0.9 &&
        s.balik.length >= 2 &&
        moodRef.current !== 'angry' &&
        moodRef.current !== 'dizzy' &&
        moodRef.current !== 'sleep'
      ) {
        // Usap pelan (tanpa menekan, seperti demo): senang. Saat tidur,
        // usap diabaikan supaya Magi tidak bangun tanpa sengaja.
        if (moodRef.current !== 'happy') aturMood('happy', 0, 'Hihi~ enak diusap!')
        if (timerMood.current) clearTimeout(timerMood.current)
        timerMood.current = setTimeout(kembaliSantai, 1400)
        if (t - s.fxTerakhir > 280) {
          spawnEfek('hati', 1)
          s.fxTerakhir = t
        }
      }
      s.terakhir = { x: e.clientX, y: e.clientY, t, dx: pd }
    } else {
      s.terakhir = { x: e.clientX, y: e.clientY, t, dx: 0 }
    }
  }

  const onPointerUp = () => {
    const s = g.current
    if (!s.menekan) return
    s.menekan = false
    setDiseret(false)
    const durasi = performance.now() - s.tAwal
    const ketuk = durasi < 250 && s.gerakTotal < 12
    if (s.diseret) {
      // Seret: hanya pindah + simpan posisi — bukan ketuk, jadi tidak ada
      // senang maupun marah. Batalkan juga timer ketuk yang mungkin masih
      // menunggu supaya senang tertunda tidak muncul setelah seret.
      if (timerKetuk.current) {
        clearTimeout(timerKetuk.current)
        timerKetuk.current = null
      }
      s.ketukGanda = false
      s.diseret = false
      simpanPos(posRef.current)
    } else if (ketuk && moodRef.current === 'sleep') {
      // Ketuk saat tidur = bangun (bukan marah, bukan senang).
      s.ketukGanda = false
      bangunkan('Halo lagi~')
    } else if (ketuk) {
      if (s.ketukGanda) {
        // Ketuk kedua (ketuk ganda): marah — perilaku ketuk lama.
        s.ketukGanda = false
        aturMood('angry', 1800, 'Hmph! Jangan dicolek!')
        spawnEfek('urat', 3)
      } else {
        // Ketuk pertama: tunggu 280 mdtk sebelum memicu senang, supaya
        // ketukan kedua sempat membatalkan timer ini dan jadi marah.
        timerKetuk.current = setTimeout(() => {
          timerKetuk.current = null
          // Sudah tidur (lewat menu) selagi menunggu: jangan bangunkan.
          if (moodRef.current === 'sleep') return
          aturMood('happy', 1800, 'Hihi~ senang diketuk!')
          spawnEfek('hati', 2)
        }, 280)
      }
    } else {
      // Tekan lama tanpa seret: bukan ketuk, bukan seret — tidak ada aksi.
      s.ketukGanda = false
    }
    s.terakhir = null
    s.balik = []
  }

  const onPointerCancel = () => {
    const s = g.current
    s.menekan = false
    s.diseret = false
    s.ketukGanda = false
    setDiseret(false)
    s.terakhir = null
    s.balik = []
  }

  // Panel chat dirender bersama Magi (di cabang tampil maupun sembunyi),
  // supaya "Tanya Magi" dari drawer portal tetap membuka chat walau Magi
  // sedang disembunyikan. Panel sendiri tidak tampil bila belum dibuka.
  const panelChat = <MagiChatPanel open={chatBuka} onClose={() => setChatBuka(false)} />

  if (!tampil || !siap || !pos) return null

  if (sembunyi) {
    return (
      <>
      <button
        type="button"
        className="mgm2-kembali"
        onClick={tampilkanLagi}
        aria-label="Tampilkan Magi"
        title="Tampilkan Magi"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 21 C5 16 3 11 5 7 C7 3 12 3 12 8 C12 3 17 3 19 7 C21 11 19 16 12 21z" fill="#4D8A4F" />
          <path d="M12 8 L12 20" stroke="#2E7D32" strokeWidth="1.6" />
        </svg>
      </button>
      {panelChat}
      </>
    )
  }

  // Gelembung dibalik ke kiri bila Magi di tepi kanan supaya tidak terpotong.
  const balikGelembung = pos.x + 96 + 180 > window.innerWidth
  // Menu dibuka ke kiri Magi; bila Magi di tepi kiri, dibuka ke kanan.
  const balikMenu = pos.x < 150

  return (
    <>
    <div
      ref={wrapRef}
      className={`mgm2-wrap${menari ? ' mgm2-dancing' : ''}${diseret ? ' mgm2-dragging' : ''}`}
      data-mood={mood}
      style={{ left: pos.x, top: pos.y }}
      role="group"
      aria-label="Magi, maskot tunas yang ramah"
    >
      <div className="mgm2-efek-lapisan" aria-hidden="true">
        {efek.map((f) => (
          <span
            key={f.id}
            className="mgm2-fx"
            style={
              {
                left: `${f.x}%`,
                top: `${f.y}%`,
                '--mgm2-dx': `${f.dx}px`,
                '--mgm2-r': `${f.r}deg`,
              } as React.CSSProperties
            }
          >
            {f.jenis === 'hati' ? HATI_SVG : f.jenis === 'bintang' ? BINTANG_SVG : URAT_SVG}
          </span>
        ))}
      </div>

      <button
        type="button"
        className="mgm2-menu-btn"
        onClick={() => setMenuBuka((b) => !b)}
        aria-label="Menu aksi Magi"
        aria-expanded={menuBuka}
        aria-haspopup="true"
        title="Menu aksi Magi"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <circle cx="7" cy="2.5" r="1.8" fill="currentColor" />
          <circle cx="7" cy="7" r="1.8" fill="currentColor" />
          <circle cx="7" cy="11.5" r="1.8" fill="currentColor" />
        </svg>
      </button>

      {menuBuka && (
        <div className={`mgm2-menu${balikMenu ? ' mgm2-menu-kanan' : ''}`} role="menu" aria-label="Aksi Magi">
          <button
            type="button"
            className="mgm2-menu-item"
            role="menuitem"
            onClick={tanyaMagi}
          >
            Tanya Magi
          </button>
          <button
            type="button"
            className="mgm2-menu-item"
            role="menuitem"
            onClick={() => {
              setMenuBuka(false)
              beriMakan()
            }}
          >
            Beri makan
          </button>
          <button
            type="button"
            className="mgm2-menu-item"
            role="menuitem"
            onClick={() => {
              setMenuBuka(false)
              ajakMenari()
            }}
          >
            Ajak menari
          </button>
          {mood === 'sleep' ? (
            <button
              type="button"
              className="mgm2-menu-item"
              role="menuitem"
              onClick={() => {
                setMenuBuka(false)
                bangunkan('Halo lagi~')
              }}
            >
              Bangun
            </button>
          ) : (
            <button
              type="button"
              className="mgm2-menu-item"
              role="menuitem"
              onClick={() => {
                setMenuBuka(false)
                tidurkan()
              }}
            >
              Tidur
            </button>
          )}
          <button
            type="button"
            className="mgm2-menu-item"
            role="menuitem"
            onClick={sembunyikan}
          >
            Sembunyikan Magi
          </button>
        </div>
      )}

      <div
        className={`mgm2-bubble${gelembung.tampil ? ' on' : ''}${balikGelembung ? ' mgm2-balik' : ''}`}
        role="status"
      >
        {gelembung.teks}
      </div>

      <div className="mgm2-pop">
        <div
          className="mgm2-magi"
          role="button"
          tabIndex={0}
          aria-label="Magi, maskot tunas yang ramah"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          onPointerLeave={() => {
            g.current.terakhir = null
            g.current.balik = []
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              if (moodRef.current === 'sleep') {
                bangunkan('Halo lagi~')
                return
              }
              aturMood('happy', 1500, 'Hihi~ enak diusap!')
              spawnEfek('hati', 2)
            }
          }}
        >
          <svg viewBox="0 0 400 420" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <defs>
              <path
                id="mgm2-bp"
                d="M200 112C290 112 352 172 352 252C352 330 290 372 200 372C110 372 48 330 48 252C48 172 110 112 200 112Z"
              />
              <radialGradient id="mgm2-body" cx="40%" cy="30%" r="80%">
                <stop offset="0" stopColor="#FFFDF7" />
                <stop offset=".6" stopColor="#FFF1D9" />
                <stop offset="1" stopColor="#FFE0B5" />
              </radialGradient>
              <linearGradient id="mgm2-leaf-a" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#C6F3D3" />
                <stop offset="1" stopColor="#7DD9A3" />
              </linearGradient>
              <linearGradient id="mgm2-leaf-b" x1="1" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#B9EFC9" />
                <stop offset="1" stopColor="#5FC98C" />
              </linearGradient>
              <radialGradient id="mgm2-cheek">
                <stop offset="0" stopColor="#FF8FA9" stopOpacity=".85" />
                <stop offset="1" stopColor="#FF8FA9" stopOpacity="0" />
              </radialGradient>
              <clipPath id="mgm2-mc">
                <path d="M178 258Q200 292 222 258Q200 266 178 258Z" />
              </clipPath>
            </defs>
            <ellipse className="mgm2-shadow" cx="200" cy="392" rx="100" ry="14" fill="#6FCF97" opacity=".28" />
            <g className="mgm2-float">
              <ellipse className="mgm2-foot-l" cx="152" cy="366" rx="32" ry="20" fill="#FFD3B0" stroke="#EFCB9F" strokeWidth="3" />
              <ellipse className="mgm2-foot-r" cx="248" cy="366" rx="32" ry="20" fill="#FFD3B0" stroke="#EFCB9F" strokeWidth="3" />
              <g className="mgm2-wave-l">
                <ellipse cx="66" cy="268" rx="25" ry="22" fill="url(#mgm2-body)" stroke="#EFCB9F" strokeWidth="3.5" transform="rotate(-20 66 268)" />
              </g>
              <use href="#mgm2-bp" fill="url(#mgm2-body)" stroke="#EFCB9F" strokeWidth="4" />
              <use href="#mgm2-bp" className="mgm2-tint" fill="#FF5C6C" />
              <path d="M150 128C128 190 128 300 150 362" fill="none" stroke="#F6DDB6" strokeWidth="5" strokeLinecap="round" opacity=".7" />
              <path d="M250 128C272 190 272 300 250 362" fill="none" stroke="#F6DDB6" strokeWidth="5" strokeLinecap="round" opacity=".7" />
              <ellipse cx="124" cy="166" rx="34" ry="16" fill="#fff" opacity=".6" transform="rotate(-32 124 166)" />
              <path d="M200 118V88" stroke="#4FB57C" strokeWidth="7" strokeLinecap="round" fill="none" />
              <g className="mgm2-leaf-l">
                <path d="M200 100C176 72 130 74 118 100C146 116 184 116 200 100Z" fill="url(#mgm2-leaf-a)" stroke="#4FB57C" strokeWidth="3.5" strokeLinejoin="round" />
              </g>
              <g className="mgm2-leaf-r">
                <path d="M200 100C224 72 270 74 282 100C254 116 216 116 200 100Z" fill="url(#mgm2-leaf-b)" stroke="#4FB57C" strokeWidth="3.5" strokeLinejoin="round" />
              </g>

              <ellipse className="mgm2-cheek" cx="108" cy="262" rx="30" ry="19" fill="url(#mgm2-cheek)" />
              <ellipse className="mgm2-cheek" cx="292" cy="262" rx="30" ry="19" fill="url(#mgm2-cheek)" />

              {/* mata: normal */}
              <g className="mgm2-e-normal">
                <g className="mgm2-eye">
                  <ellipse cx="152" cy="228" rx="27" ry="31" fill="#3A2E4F" />
                  <ellipse cx="152" cy="238" rx="19" ry="17" fill="#6A57A0" opacity=".45" />
                  <circle cx="142" cy="215" r="10.5" fill="#fff" />
                  <circle cx="166" cy="244" r="5.5" fill="#fff" />
                </g>
                <g className="mgm2-eye">
                  <ellipse cx="248" cy="228" rx="27" ry="31" fill="#3A2E4F" />
                  <ellipse cx="248" cy="238" rx="19" ry="17" fill="#6A57A0" opacity=".45" />
                  <circle cx="238" cy="215" r="10.5" fill="#fff" />
                  <circle cx="262" cy="244" r="5.5" fill="#fff" />
                </g>
              </g>
              {/* mata: senang ^ ^ */}
              <g className="mgm2-e-happy" fill="none" stroke="#3A2E4F" strokeWidth="9" strokeLinecap="round">
                <path d="M126 238Q152 204 178 238" />
                <path d="M222 238Q248 204 274 238" />
              </g>
              {/* mata: pusing (spiral) */}
              <g className="mgm2-e-dizzy" fill="none" stroke="#3A2E4F" strokeWidth="4.5" strokeLinecap="round">
                <path className="mgm2-spiral" d="M148 228m0 0a4 4 0 1 1 8 0a9 9 0 1 1-18 0a14 14 0 1 1 28 0a19 19 0 1 1-38 0" transform="translate(4 0)" />
                <path className="mgm2-spiral" d="M244 228m0 0a4 4 0 1 1 8 0a9 9 0 1 1-18 0a14 14 0 1 1 28 0a19 19 0 1 1-38 0" transform="translate(4 0)" />
              </g>
              {/* mata: tidur (tertutup) */}
              <g className="mgm2-e-sleep" fill="none" stroke="#3A2E4F" strokeWidth="8" strokeLinecap="round">
                <path d="M126 224Q152 240 178 224" />
                <path d="M222 224Q248 240 274 224" />
              </g>
              {/* alis marah */}
              <g className="mgm2-brows" stroke="#3A2E4F" strokeWidth="9" strokeLinecap="round">
                <path d="M118 186L180 208" />
                <path d="M282 186L220 208" />
              </g>

              {/* mulut: normal */}
              <g className="mgm2-m-normal">
                <path d="M178 258Q200 292 222 258Q200 266 178 258Z" fill="#C24A66" stroke="#C24A66" strokeWidth="4" strokeLinejoin="round" />
                <ellipse cx="200" cy="274" rx="10" ry="6" fill="#FF8FA6" clipPath="url(#mgm2-mc)" />
              </g>
              {/* mulut: senang */}
              <g className="mgm2-m-happy">
                <path d="M170 254Q200 308 230 254Z" fill="#C24A66" stroke="#C24A66" strokeWidth="4" strokeLinejoin="round" />
                <ellipse cx="200" cy="277" rx="10" ry="6" fill="#FF8FA6" />
              </g>
              {/* mulut: marah */}
              <path className="mgm2-m-angry" d="M178 280Q200 256 222 280" fill="none" stroke="#C24A66" strokeWidth="7" strokeLinecap="round" />
              {/* mulut: pusing */}
              <path className="mgm2-m-dizzy" d="M174 268q9-12 18 0t18 0t18 0" fill="none" stroke="#C24A66" strokeWidth="6" strokeLinecap="round" />
              {/* mulut: tidur */}
              <ellipse className="mgm2-m-sleep" cx="200" cy="274" rx="9" ry="11" fill="#C24A66" />

              {/* lengan kanan melambai */}
              <g className="mgm2-wave">
                <ellipse cx="344" cy="228" rx="23" ry="38" fill="url(#mgm2-body)" stroke="#EFCB9F" strokeWidth="3.5" transform="rotate(22 344 228)" />
              </g>
              {/* urat marah (SVG, pengganti emoji 💢) */}
              <g className="mgm2-vein" transform="translate(270 140)">
                <path
                  d="M0-18 C5-18 7-12 7-6 C13-6 19-4 19 2 C19 8 13 10 7 10 C7 16 5 22 0 22 C-5 22 -7 16 -7 10 C-13 10 -19 8 -19 2 C-19-4 -13-6 -7-6 C-7-12 -5-18 0-18 Z"
                  fill="#E5484D"
                  stroke="#B3271E"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </g>
              {/* bintang pusing (SVG, pengganti emoji ⭐✨) */}
              <g className="mgm2-stars mgm2-spin">
                <path d={BINTANG_PATH} fill="#F2B705" stroke="#C88A00" strokeWidth="1.5" transform="translate(200 40)" />
                <path d={BINTANG_PATH} fill="#F2B705" stroke="#C88A00" strokeWidth="1.5" transform="translate(118 130) scale(.8)" />
                <path d={BINTANG_PATH} fill="#F2B705" stroke="#C88A00" strokeWidth="1.5" transform="translate(282 130) scale(.8)" />
              </g>
              {/* huruf Z — hanya saat tidur */}
              <g className="mgm2-z" fill="#3A2E4F" fontWeight="800">
                <text x="296" y="118" fontSize="36">Z</text>
                <text x="324" y="86" fontSize="24" opacity="0.7">Z</text>
              </g>
            </g>
          </svg>
        </div>
      </div>
      <div className="mgm2-nama">Magi</div>
    </div>
    {panelChat}
    </>
  )
}
