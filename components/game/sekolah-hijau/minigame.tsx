'use client'
// Empat mini-game Sekolahku Hijau: Pilah, Patroli, Kuis, Kompos.
import { useEffect, useMemo, useRef, useState } from 'react'
import { BAK, SORT_ITEMS, soalAcak, type BakId, type Soal } from '@/lib/sekolah-hijau/data'
import { sfx } from './audio'
import { IkonItem } from './ikon'

const acak = <T,>(arr: T[], n: number): T[] => {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a.slice(0, n)
}

export function Kuis({ judul, soal, onSelesai, detikPerSoal = 0 }: {
  judul: string; soal: Soal[]; onSelesai: (benar: number, total: number) => void; detikPerSoal?: number
}) {
  const [i, setI] = useState(0)
  const [pilih, setPilih] = useState<number | null>(null)
  const [benar, setBenar] = useState(0)
  const [sisa, setSisa] = useState(detikPerSoal)
  const q = soal[i]
  useEffect(() => { setSisa(detikPerSoal) }, [i, detikPerSoal])
  useEffect(() => {
    if (!detikPerSoal || pilih !== null || !q) return
    if (sisa <= 0) { setPilih(-1); sfx('gagal'); return }
    const t = window.setTimeout(() => setSisa((v) => v - 1), 1000)
    return () => window.clearTimeout(t)
  }, [sisa, pilih, detikPerSoal, q])
  if (!q) return null
  return (
    <div className="sh-panel-isi">
      <h3>{judul}</h3>
      <p className="sh-kecil">Soal {i + 1} dari {soal.length} · Benar {benar}{detikPerSoal && pilih === null ? ` · Sisa ${sisa} detik` : ''}</p>
      <p className="sh-soal">{q.q}</p>
      <div className="sh-opsi">
        {q.opsi.map((o, idx) => (
          <button key={idx} type="button" disabled={pilih !== null}
            className={`sh-btn ${pilih !== null && idx === q.jawab ? 'sh-benar' : ''} ${pilih === idx && idx !== q.jawab ? 'sh-salah' : ''}`}
            onClick={() => { setPilih(idx); if (idx === q.jawab) { setBenar((b) => b + 1); sfx('ok') } else sfx('error') }}>
            {String.fromCharCode(65 + idx)}. {o}
          </button>
        ))}
      </div>
      {pilih !== null && (
        <>
          <p className="sh-jelas">{pilih === q.jawab ? 'Benar. ' : pilih === -1 ? 'Waktu habis. ' : 'Belum tepat. '}{q.jelas}</p>
          <button type="button" className="sh-btn sh-utama" onClick={() => {
            if (i + 1 >= soal.length) onSelesai(benar, soal.length)
            else { setI(i + 1); setPilih(null) }
          }}>{i + 1 >= soal.length ? 'Lihat hasil' : 'Soal berikutnya'}</button>
        </>
      )}
    </div>
  )
}
export { soalAcak }

export function Pilah({ onSelesai }: { onSelesai: (skor: number) => void }) {
  const items = useMemo(() => acak(SORT_ITEMS, 20), [])
  const [i, setI] = useState(0)
  const [poin, setPoin] = useState(0)
  const [kombo, setKombo] = useState(0)
  const [pesan, setPesan] = useState('Masukkan tiap sampah ke tong yang benar. Tombol 1-5 juga bisa.')
  const selesai = useRef(false)
  const pilih = (bak: BakId) => {
    if (selesai.current || i >= items.length) return
    const benar = items[i].bak === bak
    const k = benar ? kombo + 1 : 0
    const tambah = benar ? 10 + (k > 0 && k % 3 === 0 ? 5 : 0) : -5
    const p = poin + tambah
    setKombo(k); setPoin(p); sfx(benar ? (k > 0 && k % 3 === 0 ? 'naik' : 'ok') : 'error')
    setPesan(benar ? `Benar, +${tambah} poin${k >= 3 ? ` (kombo ${k})` : ''}.` : `Salah, ${items[i].nama} masuk ${BAK.find((b) => b.id === items[i].bak)?.nama}.`)
    if (i + 1 >= items.length) {
      selesai.current = true
      onSelesai(Math.max(0, Math.min(100, Math.round(p / 2))))
    } else setI(i + 1)
  }
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea, select')) return
      const n = Number(e.key)
      if (n >= 1 && n <= 5) pilih(BAK[n - 1].id)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })
  return (
    <div className="sh-panel-isi">
      <h3>Mini-game Pilah Sampah</h3>
      <p className="sh-kecil">Item {Math.min(i + 1, 20)} dari 20 · Poin {poin} · Kombo {kombo}</p>
      <div className="sh-sabuk sh-sabuk-ikon" aria-live="polite">{items[i] && <IkonItem id={items[i].nama} ukuran={104} label={items[i].nama} />}<span>{items[i]?.nama ?? 'Selesai'}</span></div>
      <p>{pesan}</p>
      <div className="sh-tong-baris">
        {BAK.map((b, idx) => (
          <button key={b.id} type="button" className="sh-tong-btn" style={{ background: b.warna }}
            onClick={() => pilih(b.id)} aria-label={`Tong ${b.nama}`}>
            <IkonItem id={`tong_${b.id}`} ukuran={46} label={`Tong ${b.nama}`} /><strong>{b.huruf}</strong><span>{b.nama}</span><small>{idx + 1}</small>
          </button>
        ))}
      </div>
      <p className="sh-kecil">Skema tong di sekolah fiksi ini: hijau Organik, kuning Anorganik (plastik), biru Kertas, abu Residu, merah B3.</p>
    </div>
  )
}

const TITIK_PATROLI = [
  { label: 'Lampu menyala, kelas kosong', boros: true },
  { label: 'AC menyala, pintu terbuka', boros: true },
  { label: 'Kran menetes', boros: true },
  { label: 'Kipas menyala, tidak ada orang', boros: true },
  { label: 'Komputer standby semalaman', boros: true },
  { label: 'Lampu koridor menyala siang hari', boros: true },
  { label: 'Lampu menyala saat pelajaran', boros: false },
  { label: 'Kran sedang dipakai mencuci tangan', boros: false },
  { label: 'Proyektor sedang dipakai guru', boros: false },
  { label: 'Kipas menyala, siswa di kelas', boros: false },
]
export function Patroli({ onSelesai, timerMati = false }: { onSelesai: (skor: number) => void; timerMati?: boolean }) {
  const titik = useMemo(() => acak(TITIK_PATROLI, 10), [])
  const [dipilih, setDipilih] = useState<Set<number>>(new Set())
  const [sisa, setSisa] = useState(45)
  const selesai = useRef(false)
  const akhir = (sel: Set<number>) => {
    if (selesai.current) return
    selesai.current = true
    let benar = 0, salah = 0
    sel.forEach((i) => { if (titik[i].boros) benar++; else salah++ })
    onSelesai(Math.max(0, Math.min(100, Math.round(((benar - salah) / 6) * 100))))
  }
  useEffect(() => {
    if (timerMati) return
    const t = window.setInterval(() => setSisa((v) => {
      if (v <= 1) { window.clearInterval(t); akhir(dipilih); return 0 }
      return v - 1
    }), 1000)
    return () => window.clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dipilih, timerMati])
  return (
    <div className="sh-panel-isi">
      <h3>Mini-game Patroli Hemat</h3>
      <p className="sh-kecil">Ketuk 6 titik yang benar-benar boros. {timerMati ? 'Tanpa timer.' : `Sisa ${sisa} detik.`} Salah ketuk mengurangi skor.</p>
      <div className="sh-patroli-grid">
        {titik.map((t, i) => (
          <button key={i} type="button" aria-pressed={dipilih.has(i)}
            className={`sh-btn ${dipilih.has(i) ? 'sh-dipilih' : ''}`}
            onClick={() => { sfx('klik'); setDipilih((prev) => { const n = new Set(prev); if (n.has(i)) n.delete(i); else n.add(i); return n }) }}>
            {t.label}
          </button>
        ))}
      </div>
      <button type="button" className="sh-btn sh-utama" onClick={() => akhir(dipilih)}>Selesai patroli ({dipilih.size} dipilih)</button>
    </div>
  )
}

export function Kompos({ onSelesai }: { onSelesai: (skor: number) => void }) {
  const [lapisan, setLapisan] = useState<string[]>([])
  const [lembap, setLembap] = useState(50)
  const [aduk, setAduk] = useState(0)
  const hijau = lapisan.filter((l) => l === 'hijau').length
  return (
    <div className="sh-panel-isi">
      <h3>Mini-game Racik Kompos</h3>
      <p className="sh-kecil">Susun 6 lapisan: hijau (basah, sisa sayur) dan cokelat (kering, daun). Seimbang bila 2-4 lapisan hijau, kelembapan 40-60 seperti spons diperas, dan diaduk minimal 2 kali.</p>
      <div className="sh-lapisan" aria-live="polite">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className={`sh-lapis ${lapisan[i] ?? 'kosong'}`}>{lapisan[i] === 'hijau' ? 'Hijau' : lapisan[i] === 'cokelat' ? 'Cokelat' : '...'}</div>
        ))}
      </div>
      <div className="sh-baris-btn">
        <button type="button" className="sh-btn" disabled={lapisan.length >= 6} onClick={() => { sfx('tanam'); setLapisan([...lapisan, 'hijau']) }}>Tambah Hijau</button>
        <button type="button" className="sh-btn" disabled={lapisan.length >= 6} onClick={() => { sfx('tanam'); setLapisan([...lapisan, 'cokelat']) }}>Tambah Cokelat</button>
        <button type="button" className="sh-btn" disabled={!lapisan.length} onClick={() => setLapisan(lapisan.slice(0, -1))}>Hapus lapisan</button>
      </div>
      <label className="sh-label">Kelembapan: {lembap}
        <input type="range" min={0} max={100} value={lembap} onChange={(e) => setLembap(Number(e.target.value))} />
      </label>
      <div className="sh-baris-btn">
        <button type="button" className="sh-btn" onClick={() => { sfx('siram'); setAduk(aduk + 1) }}>Aduk ({aduk} kali)</button>
        <button type="button" className="sh-btn sh-utama" disabled={lapisan.length < 6} onClick={() => {
          let skor = 100
          if (hijau < 2 || hijau > 4) skor -= 20
          if (lembap < 40 || lembap > 60) skor -= 20
          if (aduk < 2) skor -= 20
          onSelesai(Math.max(0, skor))
        }}>Selesai meracik</button>
      </div>
    </div>
  )
}
