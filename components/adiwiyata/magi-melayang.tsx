'use client'

// Magi melayang — maskot interaktif yang mengambang di semua halaman portal.
// Muncul di / (portal), /admin/*, /adiwiyata/*, /edukasi, /laporan*,
// /leaderboard. TIDAK muncul di /game (game sudah punya Magi sendiri) dan
// halaman masuk/daftar (jaga tampilan login tetap bersih).
// Gestur: ketuk cepat = kesal, ketuk 2x = tertawa, usap = senang + hati,
// goyang cepat = pusing + bintang, tahan 350 mdtk lalu seret = pindah
// (posisi tersimpan per perangkat), tahan 900 mdtk = tidur, diam 15 dtk =
// bosan. Pil emosi membuka menu aksi (beri makan, menari, tidur,
// sembunyikan).

import { useCallback, useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'

const KUNCI_POS = 'magi-pos-v1'
const KUNCI_SEMBUNYI = 'magi-sembunyi-v1'

type Emosi = 'santai' | 'senang' | 'tertawa' | 'pusing' | 'kesal' | 'tidur' | 'bosan' | 'makan' | 'menari' | 'pindah'

const TEKS_EMOSI: Record<Emosi, string> = {
  santai: 'Santai',
  senang: 'Senang!',
  tertawa: 'Tertawa!',
  pusing: 'Pusing...',
  kesal: 'Kesal!',
  tidur: 'Tidur...',
  bosan: 'Bosan...',
  makan: 'Makan!',
  menari: 'Menari!',
  pindah: 'Pindah!',
}

const HATI = (
  <svg width="24" height="22" viewBox="0 0 26 24" aria-hidden="true">
    <path d="M13 22 C4 15 1 10 3 6 C5 2 10 2 13 7 C16 2 21 2 23 6 C25 10 22 15 13 22z" fill="#E05A7A" />
  </svg>
)
const BINTANG = (
  <svg width="20" height="20" viewBox="0 0 22 22" aria-hidden="true">
    <path d="M11 1 L13.5 7.5 L20.5 8 L15 12.5 L16.8 19.5 L11 16 L5.2 19.5 L7 12.5 L1.5 8 L8.5 7.5z" fill="#F2B705" stroke="#26301F" strokeWidth="1" />
  </svg>
)
const NOT = (
  <svg width="18" height="24" viewBox="0 0 20 26" aria-hidden="true">
    <path d="M7 20 a4 4 0 1 1 -2 -7.5 V3 l11 -2 v14 a4 4 0 1 1 -2 -7.5 V8 L7 10z" fill="#2E7FA8" />
  </svg>
)
const DAUN = (
  <svg width="32" height="20" viewBox="0 0 34 22" aria-hidden="true">
    <path d="M2 18 Q16 -4 32 6 Q20 22 2 18z" fill="#4D8A4F" />
    <path d="M4 17 Q18 10 30 7" stroke="#2E7D32" strokeWidth="2" fill="none" />
  </svg>
)

interface Efek {
  id: number
  isi: React.ReactNode
  x: number
  y: number
  kelas: string
}

export function MagiMelayang() {
  const pathname = usePathname()
  const [siap, setSiap] = useState(false)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const [sembunyi, setSembunyi] = useState(false)
  const [menuBuka, setMenuBuka] = useState(false)
  const [emosi, setEmosiState] = useState<Emosi>('santai')
  const [tidur, setTidur] = useState(false)
  const [kedip, setKedip] = useState(false)
  const [mengunyah, setMengunyah] = useState(false)
  const [efek, setEfek] = useState<Efek[]>([])

  const wrapRef = useRef<HTMLDivElement>(null)
  const idEfek = useRef(0)
  const emosiRef = useRef<Emosi>('santai')
  const timerKembali = useRef<ReturnType<typeof setTimeout> | null>(null)
  const timerHati = useRef<ReturnType<typeof setInterval> | null>(null)
  const timerBintang = useRef<ReturnType<typeof setInterval> | null>(null)
  const timerZzz = useRef<ReturnType<typeof setInterval> | null>(null)
  const timerMakan = useRef<ReturnType<typeof setInterval> | null>(null)
  const timerBosan = useRef<ReturnType<typeof setTimeout> | null>(null)
  const timerTidur = useRef<ReturnType<typeof setTimeout> | null>(null)
  const timerPegang = useRef<ReturnType<typeof setTimeout> | null>(null)
  const timerKetukGanda = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Gestur (disimpan di ref supaya tidak memicu render ulang).
  const g = useRef({
    menekan: false,
    diMagi: false,
    dipegang: false,
    xAwal: 0,
    yAwal: 0,
    tAwal: 0,
    xAkhir: 0,
    yAkhir: 0,
    arahTerakhir: 0,
    gantiArah: 0,
    gerakTotal: 0,
    ketukTerakhir: 0,
  })

  const tampil =
    pathname === '/' ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/adiwiyata') ||
    pathname === '/edukasi' ||
    pathname.startsWith('/laporan') ||
    pathname === '/leaderboard'

  const jepitPos = useCallback((p: { x: number; y: number }) => {
    const lebar = 104
    const tinggi = 118
    return {
      x: Math.max(4, Math.min(window.innerWidth - lebar - 4, p.x)),
      y: Math.max(4, Math.min(window.innerHeight - tinggi - 4, p.y)),
    }
  }, [])

  // Muat posisi + status sembunyi dari perangkat ini (sekali setelah mount).
  useEffect(() => {
    try {
      const simpan = window.localStorage.getItem(KUNCI_POS)
      const posAwal = simpan
        ? jepitPos(JSON.parse(simpan) as { x: number; y: number })
        : jepitPos({ x: window.innerWidth - 120, y: window.innerHeight - 140 })
      setPos(posAwal)
      setSembunyi(window.localStorage.getItem(KUNCI_SEMBUNYI) === '1')
    } catch {
      setPos(jepitPos({ x: window.innerWidth - 120, y: window.innerHeight - 140 }))
    }
    setSiap(true)
  }, [jepitPos])

  // Jaga Magi tetap di dalam viewport saat jendela berubah ukuran.
  useEffect(() => {
    const jaga = () => setPos((p) => (p ? jepitPos(p) : p))
    window.addEventListener('resize', jaga)
    return () => window.removeEventListener('resize', jaga)
  }, [jepitPos])

  const bersihkanTimer = useCallback(() => {
    if (timerHati.current) clearInterval(timerHati.current)
    if (timerBintang.current) clearInterval(timerBintang.current)
    if (timerZzz.current) clearInterval(timerZzz.current)
    if (timerMakan.current) clearInterval(timerMakan.current)
  }, [])

  const aturBosan = useCallback(() => {
    if (timerBosan.current) clearTimeout(timerBosan.current)
    if (emosiRef.current === 'santai') {
      timerBosan.current = setTimeout(() => setEmosi('bosan'), 15000)
    }
  }, [])

  const setEmosi = useCallback(
    (nama: Emosi) => {
      emosiRef.current = nama
      setEmosiState(nama)
      bersihkanTimer()
      if (timerKembali.current) clearTimeout(timerKembali.current)
      if (nama !== 'santai' && nama !== 'tidur' && nama !== 'bosan') {
        timerKembali.current = setTimeout(() => setEmosi('santai'), nama === 'pusing' ? 3000 : 2200)
      }
      aturBosan()
    },
    [aturBosan, bersihkanTimer],
  )

  // Berkedip sesekali saat santai.
  useEffect(() => {
    const iv = setInterval(() => {
      if (emosiRef.current !== 'santai') return
      setKedip(true)
      setTimeout(() => setKedip(false), 140)
    }, 3200)
    return () => clearInterval(iv)
  }, [])

  // Tutup menu bila ketuk di luar Magi.
  useEffect(() => {
    if (!menuBuka) return
    const tutup = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setMenuBuka(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuBuka(false)
    }
    document.addEventListener('pointerdown', tutup)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', tutup)
      document.removeEventListener('keydown', esc)
    }
  }, [menuBuka])

  const spawnEfek = useCallback((isi: React.ReactNode, dx: number, dy: number, kelas = '') => {
    const id = ++idEfek.current
    setEfek((daftar) => [...daftar, { id, isi, x: 52 + dx, y: 20 + dy, kelas }])
    setTimeout(() => setEfek((daftar) => daftar.filter((e) => e.id !== id)), 2000)
  }, [])

  const hati = useCallback(() => spawnEfek(HATI, -12, -8), [spawnEfek])
  const bintang = useCallback(() => {
    const id = ++idEfek.current
    setEfek((daftar) => [...daftar, { id, isi: BINTANG, x: 42, y: 0, kelas: 'mgm-bintang' }])
    setTimeout(() => setEfek((daftar) => daftar.filter((e) => e.id !== id)), 1600)
  }, [])

  const senang = useCallback(() => {
    setEmosi('senang')
    hati()
    hati()
    timerHati.current = setInterval(hati, 450)
    setTimeout(() => {
      if (timerHati.current) clearInterval(timerHati.current)
    }, 2000)
  }, [hati, setEmosi])

  const kesal = useCallback(() => {
    setEmosi('kesal')
    spawnEfek(
      <svg width="32" height="22" viewBox="0 0 34 24" aria-hidden="true">
        <ellipse cx="10" cy="16" rx="9" ry="7" fill="#D8D5B0" />
        <ellipse cx="22" cy="12" rx="10" ry="8" fill="#CFC9A8" />
        <ellipse cx="16" cy="18" rx="8" ry="6" fill="#BFB894" />
      </svg>,
      -16,
      -12,
    )
  }, [setEmosi, spawnEfek])

  const tertawa = useCallback(() => {
    setEmosi('tertawa')
    hati()
    hati()
    timerHati.current = setInterval(hati, 400)
    setTimeout(() => {
      if (timerHati.current) clearInterval(timerHati.current)
    }, 2000)
  }, [hati, setEmosi])

  const pusing = useCallback(() => {
    setEmosi('pusing')
    bintang()
    timerBintang.current = setInterval(bintang, 500)
    setTimeout(() => {
      if (timerBintang.current) clearInterval(timerBintang.current)
    }, 2800)
  }, [bintang, setEmosi])

  const makan = useCallback(() => {
    setEmosi('makan')
    setMenuBuka(false)
    spawnEfek(DAUN, 48, 22)
    let kunyah = 0
    timerMakan.current = setInterval(() => {
      kunyah++
      setMengunyah(kunyah % 2 === 1)
      spawnEfek(
        <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
          <circle cx="4" cy="4" r="3" fill="#4D8A4F" />
        </svg>,
        46 + Math.random() * 20,
        26,
      )
    }, 400)
    setTimeout(() => {
      if (timerMakan.current) clearInterval(timerMakan.current)
      setMengunyah(false)
    }, 2600)
  }, [setEmosi, spawnEfek])

  const menari = useCallback(() => {
    setEmosi('menari')
    setMenuBuka(false)
    const not = () => spawnEfek(NOT, -10, -4)
    not()
    const iv = setInterval(not, 500)
    setTimeout(() => clearInterval(iv), 3000)
  }, [setEmosi, spawnEfek])

  const mulaiTidur = useCallback(() => {
    setTidur(true)
    setEmosi('tidur')
    setMenuBuka(false)
    timerZzz.current = setInterval(() => {
      const id = ++idEfek.current
      setEfek((daftar) => [...daftar, { id, isi: <span className="mgm-zzz">Z</span>, x: 88, y: -6, kelas: 'mgm-zzz-efek' }])
      setTimeout(() => setEfek((daftar) => daftar.filter((e) => e.id !== id)), 2000)
    }, 900)
  }, [setEmosi])

  const bangun = useCallback(() => {
    setTidur(false)
    if (timerZzz.current) clearInterval(timerZzz.current)
    setEmosi('santai')
  }, [setEmosi])

  const sembunyikan = useCallback(() => {
    setMenuBuka(false)
    setSembunyi(true)
    try {
      window.localStorage.setItem(KUNCI_SEMBUNYI, '1')
    } catch {
      /* abaikan */
    }
  }, [])

  const tampilkanLagi = useCallback(() => {
    setSembunyi(false)
    try {
      window.localStorage.removeItem(KUNCI_SEMBUNYI)
    } catch {
      /* abaikan */
    }
  }, [])

  // --- Gestur pada Magi ---
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    aturBosan()
    if (tidur) {
      bangun()
      return
    }
    const s = g.current
    s.menekan = true
    s.xAwal = e.clientX
    s.yAwal = e.clientY
    s.xAkhir = e.clientX
    s.yAkhir = e.clientY
    s.gantiArah = 0
    s.gerakTotal = 0
    s.arahTerakhir = 0
    s.tAwal = Date.now()
    s.diMagi = true
    s.dipegang = false
    timerPegang.current = setTimeout(() => {
      if (!g.current.menekan) return
      g.current.dipegang = true
    }, 350)
    timerTidur.current = setTimeout(() => {
      if (g.current.menekan && !g.current.dipegang && g.current.gerakTotal < 12) mulaiTidur()
    }, 900)
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = g.current
    if (!s.menekan) return
    const dx = e.clientX - s.xAkhir
    const dy = e.clientY - s.yAkhir
    s.gerakTotal += Math.abs(dx) + Math.abs(dy)
    const arah = dx > 2 ? 1 : dx < -2 ? -1 : 0
    if (arah !== 0 && s.arahTerakhir !== 0 && arah !== s.arahTerakhir) s.gantiArah++
    if (arah !== 0) s.arahTerakhir = arah
    s.xAkhir = e.clientX
    s.yAkhir = e.clientY
    if (s.dipegang) {
      if (timerTidur.current) clearTimeout(timerTidur.current)
      const wrap = wrapRef.current
      if (wrap) {
        const r = wrap.getBoundingClientRect()
        setPos(jepitPos({ x: r.left + dx, y: r.top + dy }))
      }
      return
    }
    if (s.gerakTotal > 30 && Math.abs(dx) < 18) {
      if (emosiRef.current !== 'senang') senang()
    }
    if (s.gantiArah >= 4 && s.gerakTotal > 120) {
      if (emosiRef.current !== 'pusing') pusing()
      s.gantiArah = 0
    }
  }

  const onPointerUp = () => {
    const s = g.current
    if (!s.menekan) return
    s.menekan = false
    if (timerPegang.current) clearTimeout(timerPegang.current)
    if (timerTidur.current) clearTimeout(timerTidur.current)
    const durasi = Date.now() - s.tAwal
    if (s.dipegang) {
      s.dipegang = false
      setEmosi('pindah')
      hati()
      setPos((p) => {
        if (p) {
          try {
            window.localStorage.setItem(KUNCI_POS, JSON.stringify(p))
          } catch {
            /* abaikan */
          }
        }
        return p
      })
      return
    }
    if (durasi < 250 && s.gerakTotal < 12) {
      const sekarang = Date.now()
      if (sekarang - s.ketukTerakhir < 350) {
        if (timerKetukGanda.current) clearTimeout(timerKetukGanda.current)
        s.ketukTerakhir = 0
        tertawa()
      } else {
        s.ketukTerakhir = sekarang
        timerKetukGanda.current = setTimeout(() => kesal(), 320)
      }
    }
  }

  const onPointerCancel = () => {
    const s = g.current
    s.menekan = false
    s.dipegang = false
    if (timerPegang.current) clearTimeout(timerPegang.current)
    if (timerTidur.current) clearTimeout(timerTidur.current)
  }

  if (!tampil || !siap || !pos) return null

  if (sembunyi) {
    return (
      <button
        type="button"
        className="mgm-kembali"
        onClick={tampilkanLagi}
        aria-label="Tampilkan Magi"
        title="Tampilkan Magi"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 21 C5 16 3 11 5 7 C7 3 12 3 12 8 C12 3 17 3 19 7 C21 11 19 16 12 21z" fill="#4D8A4F" />
          <path d="M12 8 L12 20" stroke="#2E7D32" strokeWidth="1.6" />
        </svg>
      </button>
    )
  }

  const wajahMata =
    emosi === 'senang' || emosi === 'tertawa' || emosi === 'makan' || emosi === 'menari' || emosi === 'pindah'
      ? 'senang'
      : emosi
  const kelasAnimasi =
    emosi === 'santai'
      ? 'mgm-idle'
      : emosi === 'senang'
        ? 'mgm-senang'
        : emosi === 'tertawa'
          ? 'mgm-tertawa'
          : emosi === 'pusing'
            ? 'mgm-pusing'
            : emosi === 'kesal'
              ? 'mgm-kesal'
              : emosi === 'menari'
                ? 'mgm-menari'
                : emosi === 'tidur'
                  ? 'mgm-tidur'
                  : ''

  return (
    <div
      ref={wrapRef}
      className="mgm-wrap"
      style={{ left: pos.x, top: pos.y }}
      role="group"
      aria-label="Magi si larva maggot"
    >
      <div className="mgm-efek-lapisan" aria-hidden="true">
        {efek.map((e) => (
          <span key={e.id} className={`mgm-efek ${e.kelas}`} style={{ left: e.x, top: e.y }}>
            {e.isi}
          </span>
        ))}
      </div>

      <button
        type="button"
        className={`mgm-emosi${emosi === 'santai' ? '' : ` mgm-${emosi}`}`}
        onClick={() => setMenuBuka((b) => !b)}
        aria-label={`Emosi Magi: ${TEKS_EMOSI[emosi]}. Ketuk untuk aksi.`}
        aria-expanded={menuBuka}
      >
        <span className="mgm-titik" aria-hidden="true" />
        {TEKS_EMOSI[emosi]}
      </button>

      {menuBuka && (
        <div className="mgm-menu" role="menu" aria-label="Aksi Magi">
          <button type="button" role="menuitem" onClick={makan}>
            Beri makan
          </button>
          <button type="button" role="menuitem" onClick={menari}>
            Ajak menari
          </button>
          <button type="button" role="menuitem" onClick={tidur ? bangun : mulaiTidur}>
            {tidur ? 'Bangunkan' : 'Tidur'}
          </button>
          <button type="button" role="menuitem" onClick={sembunyikan}>
            Sembunyikan Magi
          </button>
        </div>
      )}

      <div
        className={`mgm-magi ${kelasAnimasi}${g.current.dipegang ? ' mgm-dipegang' : ''}`}
        role="img"
        aria-label={`Magi si larva maggot, sedang ${TEKS_EMOSI[emosi].toLowerCase()}`}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            if (tidur) bangun()
            else senang()
          }
        }}
      >
        <svg viewBox="0 0 200 140">
          <line x1="82" y1="38" x2="76" y2="22" stroke="#14532D" strokeWidth="3" strokeLinecap="round" />
          <line x1="118" y1="38" x2="124" y2="22" stroke="#14532D" strokeWidth="3" stroke-linecap="round" />
          <circle cx="76" cy="20" r="5" fill="#14532D" />
          <circle cx="124" cy="20" r="5" fill="#14532D" />
          <g aria-hidden="true">
            <path d="M100 52 L100 36" stroke="#2E7D32" strokeWidth="3" strokeLinecap="round" />
            <path d="M100 36 Q86 22 76 30 Q88 40 100 36z" fill="#4D8A4F" />
            <path d="M100 36 Q114 22 124 30 Q112 40 100 36z" fill="#5DA85F" />
          </g>
          <g style={emosi === 'kesal' ? { filter: 'sepia(.4) saturate(3) hue-rotate(-30deg)' } : undefined}>
            <ellipse cx="100" cy="88" rx="76" ry="40" fill="#FFF7E6" stroke="#14532D" strokeWidth="3" />
            <path
              d="M52 62 q8 26 0 52 M82 54 q8 34 0 68 M112 54 q8 34 0 68 M142 62 q8 26 0 52"
              stroke="#E8D9B0"
              strokeWidth="3"
              fill="none"
            />
            <ellipse cx="52" cy="112" rx="10" ry="6" fill="#FFF7E6" stroke="#14532D" strokeWidth="2" />
            <ellipse cx="148" cy="112" rx="10" ry="6" fill="#FFF7E6" stroke="#14532D" strokeWidth="2" />
          </g>
          <g>
            <ellipse cx="56" cy="94" rx="11" ry="7" fill="#F4A7A7" />
            <ellipse cx="144" cy="94" rx="11" ry="7" fill="#F4A7A7" />
          </g>
          <g style={kedip ? { opacity: 0.1 } : undefined}>
            {wajahMata === 'santai' && (
              <>
                <circle cx="78" cy="80" r="9" fill="#14532D" />
                <circle cx="122" cy="80" r="9" fill="#14532D" />
                <circle cx="81" cy="77" r="3.5" fill="#fff" />
                <circle cx="125" cy="77" r="3.5" fill="#fff" />
              </>
            )}
            {wajahMata === 'senang' && (
              <>
                <path d="M70 82 q8 -10 16 0" stroke="#14532D" strokeWidth="4" fill="none" strokeLinecap="round" />
                <path d="M114 82 q8 -10 16 0" stroke="#14532D" stroke-width="4" fill="none" strokeLinecap="round" />
              </>
            )}
            {wajahMata === 'pusing' && (
              <>
                <path
                  d="M78 80 m-7 0 a7 7 0 1 1 14 0 a4 4 0 1 1 -8 0 a2 2 0 1 1 4 0"
                  stroke="#14532D"
                  strokeWidth="3"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d="M122 80 m-7 0 a7 7 0 1 1 14 0 a4 4 0 1 1 -8 0 a2 2 0 1 1 4 0"
                  stroke="#14532D"
                  strokeWidth="3"
                  fill="none"
                  strokeLinecap="round"
                />
              </>
            )}
            {wajahMata === 'kesal' && (
              <>
                <circle cx="78" cy="82" r="9" fill="#14532D" />
                <circle cx="122" cy="82" r="9" fill="#14532D" />
                <path d="M68 70 L88 76 M132 70 L112 76" stroke="#14532D" strokeWidth="4" strokeLinecap="round" />
              </>
            )}
            {wajahMata === 'tidur' && (
              <>
                <path d="M70 82 q8 8 16 0" stroke="#14532D" strokeWidth="4" fill="none" strokeLinecap="round" />
                <path d="M114 82 q8 8 16 0" stroke="#14532D" strokeWidth="4" fill="none" strokeLinecap="round" />
              </>
            )}
            {wajahMata === 'bosan' && (
              <>
                <path d="M70 80 h16 M114 80 h16" stroke="#14532D" strokeWidth="4" strokeLinecap="round" />
              </>
            )}
          </g>
          {emosi === 'santai' || emosi === 'menari' || emosi === 'pindah' || emosi === 'tidur' || (emosi === 'makan' && mengunyah) ? (
            <path d="M86 100 q14 10 28 0" stroke="#14532D" strokeWidth="4" fill="none" strokeLinecap="round" />
          ) : null}
          {emosi === 'senang' || emosi === 'tertawa' || (emosi === 'makan' && !mengunyah) ? (
            <path d="M86 98 q14 4 28 0 q-4 16 -14 16 q-10 0 -14 -16z" fill="#B83232" />
          ) : null}
          {emosi === 'pusing' && (
            <path
              d="M86 102 q7 -6 14 0 q7 6 14 0"
              stroke="#14532D"
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
            />
          )}
          {emosi === 'kesal' && (
            <path d="M88 108 q12 -8 24 0" stroke="#14532D" strokeWidth="4" fill="none" strokeLinecap="round" />
          )}
          {emosi === 'bosan' && <ellipse cx="100" cy="104" rx="8" ry="11" fill="#5C3A21" />}
        </svg>
      </div>
    </div>
  )
}
