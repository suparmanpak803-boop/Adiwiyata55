'use client'

// Ruang main bareng co-op 2-8 pemain (Episode 1, misi pertama:
// Patroli Pilah Bersama). Ruang privat berkode, tanpa chat bebas,
// hanya emote/frasa preset. Server Cloudflare Durable Object yang
// menentukan skor; halaman ini hanya menampilkan dan mengirim gerak.
import { useCallback, useEffect, useRef, useState } from 'react'

const LEBAR = 960
const TINGGI = 540
const WARNA = ['#2e7d4f', '#3b7ea1', '#c98a2e', '#a13b3b', '#7a5ea8', '#d3968c', '#105666', '#839958']
const EMOTE: { id: string; teks: string }[] = [
  { id: 'halo', teks: 'Halo!' },
  { id: 'senang', teks: 'Senang!' },
  { id: 'semangat', teks: 'Semangat!' },
  { id: 'ayo', teks: 'Ayo!' },
  { id: 'hebat', teks: 'Hebat!' },
  { id: 'maaf', teks: 'Maaf ya' },
  { id: 'terima-kasih', teks: 'Terima kasih' },
  { id: 'istirahat', teks: 'Istirahat dulu' },
]
const BAK: { id: string; nama: string; warna: string }[] = [
  { id: 'organik', nama: 'Organik', warna: '#4d8a4f' },
  { id: 'anorganik', nama: 'Anorganik', warna: '#3b7ea1' },
  { id: 'kertas', nama: 'Kertas', warna: '#c98a2e' },
  { id: 'residu', nama: 'Residu', warna: '#7a7a7a' },
  { id: 'b3', nama: 'B3', warna: '#a13b3b' },
]

type Pemain = {
  id: string; nama: string; warna: number; hijab: boolean
  x: number; y: number; arah: string; jalan: boolean
  emote: string | null; host: boolean
}
type Benda = { id: number; kategori: string; nama: string; x: number; y: number }
type Keadaan = {
  hostId: string | null
  pemain: Pemain[]
  misi: {
    fase: string; skor: number; target: number; sisaMs: number
    benda: Benda[]; kontribusi: Record<string, number>
  }
}

function kodeAcak(): string {
  const huruf = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  let kode = ''
  const acak = new Uint8Array(6)
  crypto.getRandomValues(acak)
  for (const n of acak) kode += huruf[n % huruf.length]
  return kode
}

export function RuangBareng() {
  const [tahap, setTahap] = useState<'lobi' | 'masuk' | 'main'>('lobi')
  const [kode, setKode] = useState('')
  const [kodeMasuk, setKodeMasuk] = useState('')
  const [warna, setWarna] = useState(0)
  const [hijab, setHijab] = useState(false)
  const [pesan, setPesan] = useState<string | null>(null)
  const [keadaan, setKeadaan] = useState<Keadaan | null>(null)
  const [idSaya, setIdSaya] = useState<string | null>(null)
  const [disembunyikan, setDisembunyikan] = useState<Set<string>>(new Set())
  const wsRef = useRef<WebSocket | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const posisiRef = useRef({ x: 200, y: 320, arah: 'bawah', jalan: false })
  const tombolRef = useRef<Set<string>>(new Set())
  const joyRef = useRef<{ aktif: boolean; dx: number; dy: number }>({ aktif: false, dx: 0, dy: 0 })
  const keadaanRef = useRef<Keadaan | null>(null)
  keadaanRef.current = keadaan

  const kirim = useCallback((data: Record<string, unknown>) => {
    const ws = wsRef.current
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data))
  }, [])

  // Tutup soket saat komponen dilepas (navigasi SPA) supaya tidak
  // jadi pemain hantu di ruang (audit 21 Des).
  useEffect(() => () => { wsRef.current?.close(); wsRef.current = null }, [])

  const gabung = useCallback(async (kodeRuang: string) => {
    setTahap('masuk')
    setPesan(null)
    try {
      const res = await fetch('/api/game/multiplayer/token', { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setPesan(data.error ?? 'Main bareng belum bisa dibuka.')
        setTahap('lobi')
        return
      }
      const tampil = encodeURIComponent(JSON.stringify({ warna, hijab }))
      const ws = new WebSocket(
        `${data.wsUrl}/ruang/${kodeRuang}?token=${encodeURIComponent(data.token)}&tampil=${tampil}`,
      )
      wsRef.current?.close()
      wsRef.current = ws
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data)
          if (msg.t === 'selamat') { setIdSaya(msg.id); setKode(kodeRuang); setTahap('main') }
          else if (msg.t === 'keadaan') setKeadaan(msg)
          else if (msg.t === 'salah') setPesan(`${msg.benda} bukan bak itu. Coba bak lain.`)
          else if (msg.t === 'terima-laporan') setPesan('Laporan diterima. Terima kasih sudah menjaga ruang ini.')
        } catch { /* abaikan */ }
      }
      ws.onclose = (ev) => {
        if (wsRef.current === ws) {
          wsRef.current = null
          setTahap('lobi')
          setKeadaan(null)
          setPesan(ev.reason || 'Koneksi ruang terputus. Masuk lagi dengan kode yang sama.')
        }
      }
      ws.onerror = () => setPesan('Tidak bisa menyambung ke server ruang.')
    } catch {
      setPesan('Tidak bisa menyambung. Periksa internet lalu coba lagi.')
      setTahap('lobi')
    }
  }, [warna, hijab])

  const keluar = useCallback(() => {
    const ws = wsRef.current
    wsRef.current = null
    ws?.close()
    setTahap('lobi')
    setKeadaan(null)
    setPesan(null)
  }, [])

  // Gerak: keyboard + joystick, kirim posisi 5 kali per detik.
  useEffect(() => {
    if (tahap !== 'main') return
    const turun = (e: KeyboardEvent) => tombolRef.current.add(e.key.toLowerCase())
    const naik = (e: KeyboardEvent) => tombolRef.current.delete(e.key.toLowerCase())
    window.addEventListener('keydown', turun)
    window.addEventListener('keyup', naik)
    let akhir = performance.now()
    let kirimPada = 0
    let raf = 0
    const langkah = (kini: number) => {
      const dt = Math.min(0.05, (kini - akhir) / 1000)
      akhir = kini
      const t = tombolRef.current
      let dx = (t.has('d') || t.has('arrowright') ? 1 : 0) - (t.has('a') || t.has('arrowleft') ? 1 : 0)
      let dy = (t.has('s') || t.has('arrowdown') ? 1 : 0) - (t.has('w') || t.has('arrowup') ? 1 : 0)
      if (joyRef.current.aktif) { dx = joyRef.current.dx; dy = joyRef.current.dy }
      const p = posisiRef.current
      const panjang = Math.hypot(dx, dy)
      p.jalan = panjang > 0.15
      if (p.jalan) {
        const kecepatan = 220
        p.x = Math.min(LEBAR - 24, Math.max(24, p.x + (dx / (panjang || 1)) * kecepatan * dt * Math.min(1, panjang)))
        p.y = Math.min(TINGGI - 24, Math.max(70, p.y + (dy / (panjang || 1)) * kecepatan * dt * Math.min(1, panjang)))
        p.arah = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'kanan' : 'kiri') : dy > 0 ? 'bawah' : 'atas'
      }
      if (kini - kirimPada > 200) {
        kirimPada = kini
        kirim({ t: 'gerak', x: p.x, y: p.y, arah: p.arah, jalan: p.jalan })
      }
      gambar()
      raf = requestAnimationFrame(langkah)
    }
    raf = requestAnimationFrame(langkah)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', turun)
      window.removeEventListener('keyup', naik)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tahap, kirim, disembunyikan, idSaya])

  function gambar() {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const k = keadaanRef.current
    // Halaman kebun sekolah.
    ctx.fillStyle = '#7fb069'
    ctx.fillRect(0, 0, LEBAR, TINGGI)
    ctx.fillStyle = '#74a35f'
    for (let i = 0; i < 14; i++) ctx.fillRect((i * 173) % LEBAR, (i * 97) % TINGGI, 90, 26)
    ctx.fillStyle = '#e8dcc0'
    ctx.fillRect(0, TINGGI - 92, LEBAR, 92)
    ctx.fillRect(LEBAR / 2 - 46, 0, 92, TINGGI)
    // Pohon.
    for (const [tx, ty] of [[90, 110], [860, 110], [90, 400], [860, 400], [480, 96]] as const) {
      ctx.fillStyle = '#6b4a2f'
      ctx.fillRect(tx - 5, ty, 10, 26)
      ctx.fillStyle = '#2e7d4f'
      ctx.beginPath(); ctx.arc(tx, ty - 12, 30, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#3f9e63'
      ctx.beginPath(); ctx.arc(tx - 10, ty - 22, 18, 0, Math.PI * 2); ctx.fill()
    }
    // Lima bak di bawah.
    BAK.forEach((bak, i) => {
      const bx = 150 + i * 170
      ctx.fillStyle = bak.warna
      ctx.fillRect(bx - 34, TINGGI - 78, 68, 56)
      ctx.fillStyle = 'rgba(0,0,0,0.25)'
      ctx.fillRect(bx - 34, TINGGI - 78, 68, 10)
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 15px system-ui'
      ctx.textAlign = 'center'
      ctx.fillText(bak.nama, bx, TINGGI - 40)
    })
    // Benda misi.
    for (const benda of k?.misi.benda ?? []) {
      const bak = BAK.find((b) => b.id === benda.kategori)
      ctx.fillStyle = bak?.warna ?? '#888'
      ctx.beginPath(); ctx.arc(benda.x, benda.y, 15, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke()
      ctx.fillStyle = '#17301f'
      ctx.font = '12px system-ui'
      ctx.fillText(benda.nama, benda.x, benda.y - 22)
    }
    // Pemain (diri sendiri memakai posisi lokal supaya responsif).
    const daftar = [...(k?.pemain ?? [])].sort((a, b) => a.y - b.y)
    for (const pemain of daftar) {
      if (disembunyikan.has(pemain.id)) continue
      const saya = pemain.id === idSaya
      const x = saya ? posisiRef.current.x : pemain.x
      const y = saya ? posisiRef.current.y : pemain.y
      const goyang = pemain.jalan ? Math.sin(performance.now() / 90) * 2 : 0
      ctx.fillStyle = 'rgba(0,0,0,0.25)'
      ctx.beginPath(); ctx.ellipse(x, y + 22, 16, 5, 0, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = WARNA[pemain.warna] ?? WARNA[0]
      ctx.fillRect(x - 13, y - 6 + goyang, 26, 28)
      ctx.fillStyle = '#f2c79b'
      ctx.beginPath(); ctx.arc(x, y - 18 + goyang, 12, 0, Math.PI * 2); ctx.fill()
      if (pemain.hijab) {
        ctx.fillStyle = '#f7f4d5'
        ctx.beginPath(); ctx.arc(x, y - 20 + goyang, 14, Math.PI, Math.PI * 2); ctx.fill()
        ctx.fillRect(x - 14, y - 20 + goyang, 5, 18)
        ctx.fillRect(x + 9, y - 20 + goyang, 5, 18)
      } else {
        ctx.fillStyle = '#2b2118'
        ctx.beginPath(); ctx.arc(x, y - 22 + goyang, 12, Math.PI, Math.PI * 2); ctx.fill()
      }
      ctx.fillStyle = '#17301f'
      ctx.font = 'bold 13px system-ui'
      ctx.fillText(pemain.host ? `${pemain.nama} (pembuat)` : pemain.nama, x, y - 40 + goyang)
      if (pemain.emote) {
        const teks = EMOTE.find((e) => e.id === pemain.emote)?.teks ?? ''
        ctx.font = '13px system-ui'
        const lebar = ctx.measureText(teks).width + 16
        ctx.fillStyle = '#ffffff'
        ctx.beginPath(); ctx.roundRect(x - lebar / 2, y - 74 + goyang, lebar, 24, 10); ctx.fill()
        ctx.fillStyle = '#17301f'
        ctx.fillText(teks, x, y - 58 + goyang)
      }
    }
  }

  const saya = keadaan?.pemain.find((p) => p.id === idSaya)
  const dekatBenda = keadaan?.misi.fase === 'jalan'
    ? keadaan.misi.benda.find((b) => Math.hypot(posisiRef.current.x - b.x, posisiRef.current.y - b.y) < 84)
    : undefined
  const sisaDetik = Math.ceil((keadaan?.misi.sisaMs ?? 0) / 1000)

  if (tahap !== 'main') {
    return (
      <main style={gaya.halaman}>
        <div style={gaya.kartu}>
          <h1 style={gaya.judul}>Main Bareng</h1>
          <p style={gaya.teks}>
            Ruang teman 2-8 pemain. Buat ruang lalu bagikan kodenya ke teman,
            atau masuk dengan kode dari teman. Misi pertama: Patroli Pilah
            Bersama, pilah sampah ke lima bak yang benar sebelum waktu habis.
          </p>
          <p style={gaya.teksKecil}>
            Aman: hanya akun terverifikasi, tanpa chat bebas, hanya emote
            preset. Yang terlihat nama depan dan avatarmu saja.
          </p>
          <div style={gaya.baris}>
            <span style={gaya.teksKecil}>Warna baju:</span>
            {WARNA.map((w, i) => (
              <button key={w} type="button" aria-label={`Warna ${i + 1}`}
                onClick={() => setWarna(i)}
                style={{ ...gaya.titikWarna, background: w, outline: warna === i ? '3px solid #17301f' : 'none' }} />
            ))}
            <label style={gaya.teksKecil}>
              <input type="checkbox" checked={hijab} onChange={(e) => setHijab(e.target.checked)} /> Hijab
            </label>
          </div>
          <button type="button" style={gaya.tombolUtama} disabled={tahap === 'masuk'}
            onClick={() => gabung(kodeAcak())}>
            {tahap === 'masuk' ? 'Menyambung...' : 'Buat ruang baru'}
          </button>
          <div style={gaya.baris}>
            <input value={kodeMasuk} maxLength={6} placeholder="KODE RUANG"
              onChange={(e) => setKodeMasuk(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              style={gaya.input} aria-label="Kode ruang" />
            <button type="button" style={gaya.tombol} disabled={kodeMasuk.length !== 6 || tahap === 'masuk'}
              onClick={() => gabung(kodeMasuk)}>
              Gabung
            </button>
          </div>
          {pesan && <p role="status" style={gaya.pesan}>{pesan}</p>}
          <a href="/game" style={gaya.tautan}>Kembali ke game</a>
        </div>
      </main>
    )
  }

  return (
    <main style={gaya.halamanMain}>
      <div style={gaya.barAtas}>
        <strong>Ruang {kode}</strong>
        <button type="button" style={gaya.tombolKecil}
          onClick={() => { navigator.clipboard?.writeText(kode); setPesan('Kode ruang disalin. Bagikan ke temanmu.') }}>
          Salin kode
        </button>
        <span>{keadaan?.pemain.length ?? 1}/8 pemain</span>
        {keadaan?.misi.fase === 'jalan' && (
          <span>Misi {keadaan.misi.skor}/{keadaan.misi.target} · {Math.floor(sisaDetik / 60)}:{String(sisaDetik % 60).padStart(2, '0')}</span>
        )}
        {saya?.host && keadaan?.misi.fase !== 'jalan' && (
          <button type="button" style={gaya.tombolKecil} onClick={() => kirim({ t: 'mulai' })}>
            Mulai misi pilah
          </button>
        )}
        <button type="button" style={gaya.tombolKecil} onClick={keluar}>Keluar</button>
      </div>
      {keadaan?.misi.fase === 'selesai' && (
        <p role="status" style={gaya.pesan}>
          Misi selesai: {keadaan.misi.skor}/{keadaan.misi.target} sampah terpilah bersama.
          {saya?.host ? ' Ketuk Mulai misi pilah untuk main lagi.' : ' Tunggu pembuat ruang memulai lagi.'}
        </p>
      )}
      {pesan && <p role="status" style={gaya.pesan}>{pesan}</p>}
      <div style={gaya.panggung}>
        <canvas ref={canvasRef} width={LEBAR} height={TINGGI} style={gaya.canvas} />
        <div style={gaya.joystick}
          onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); joyRef.current.aktif = true }}
          onPointerMove={(e) => {
            if (!joyRef.current.aktif) return
            const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
            joyRef.current.dx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))
            joyRef.current.dy = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))
          }}
          onPointerUp={() => { joyRef.current = { aktif: false, dx: 0, dy: 0 } }}
          onPointerCancel={() => { joyRef.current = { aktif: false, dx: 0, dy: 0 } }}
          aria-label="Joystick gerak" role="application" />
      </div>
      {dekatBenda && (
        <div style={gaya.barisTengah}>
          <span style={gaya.teksKecil}>{dekatBenda.nama} masuk bak:</span>
          {BAK.map((bak) => (
            <button key={bak.id} type="button"
              style={{ ...gaya.tombolBak, background: bak.warna }}
              onClick={() => kirim({ t: 'pilah', benda: dekatBenda.id, bak: bak.id })}>
              {bak.nama}
            </button>
          ))}
        </div>
      )}
      <div style={gaya.barisTengah}>
        {EMOTE.map((e) => (
          <button key={e.id} type="button" style={gaya.tombolKecil}
            onClick={() => kirim({ t: 'emote', emote: e.id })}>
            {e.teks}
          </button>
        ))}
      </div>
      <div style={gaya.daftarPemain}>
        {(keadaan?.pemain ?? []).map((p) => (
          <span key={p.id} style={gaya.chipPemain}>
            <span style={{ ...gaya.titikWarna, background: WARNA[p.warna], width: 12, height: 12 }} />
            {p.nama}{p.host ? ' (pembuat)' : ''} · pilah {keadaan?.misi.kontribusi[p.id] ?? 0}
            {p.id !== idSaya && (
              <>
                <button type="button" style={gaya.tombolMini}
                  onClick={() => setDisembunyikan((s) => new Set(s).add(p.id))}>Sembunyikan</button>
                <button type="button" style={gaya.tombolMini}
                  onClick={() => kirim({ t: 'lapor', target: p.id })}>Laporkan</button>
                {saya?.host && (
                  <button type="button" style={gaya.tombolMini}
                    onClick={() => kirim({ t: 'keluarkan', target: p.id })}>Keluarkan</button>
                )}
              </>
            )}
          </span>
        ))}
      </div>
      <p style={gaya.teksKecil}>Gerak: joystick atau tombol WASD/panah. Dekati sampah lalu pilih bak yang benar.</p>
    </main>
  )
}

const gaya: Record<string, React.CSSProperties> = {
  halaman: { minHeight: '100dvh', display: 'grid', placeItems: 'center', background: '#0a3323', padding: 16, fontFamily: 'system-ui' },
  halamanMain: { minHeight: '100dvh', background: '#0a3323', color: '#f7f4d5', padding: 10, fontFamily: 'system-ui', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' },
  kartu: { background: '#f7f4d5', color: '#17301f', borderRadius: 20, padding: 20, maxWidth: 440, width: '100%', display: 'flex', flexDirection: 'column', gap: 12 },
  judul: { margin: 0, fontSize: 28 },
  teks: { margin: 0, lineHeight: 1.5 },
  teksKecil: { margin: 0, fontSize: 13, lineHeight: 1.45, opacity: 0.9 },
  baris: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' },
  barisTengah: { display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' },
  titikWarna: { width: 26, height: 26, borderRadius: '50%', border: '2px solid #ffffff', display: 'inline-block', cursor: 'pointer', padding: 0 },
  tombolUtama: { background: '#2e7d4f', color: '#ffffff', border: 'none', borderRadius: 999, padding: '13px 18px', fontSize: 16, fontWeight: 700, cursor: 'pointer', minHeight: 48 },
  tombol: { background: '#105666', color: '#ffffff', border: 'none', borderRadius: 999, padding: '12px 18px', fontWeight: 700, cursor: 'pointer', minHeight: 48 },
  tombolKecil: { background: '#f7f4d5', color: '#17301f', border: 'none', borderRadius: 999, padding: '7px 12px', fontSize: 13, fontWeight: 600, cursor: 'pointer', minHeight: 36 },
  tombolMini: { background: 'transparent', color: '#f7f4d5', border: '1px solid rgba(247,244,213,0.5)', borderRadius: 999, padding: '2px 8px', fontSize: 11, cursor: 'pointer' },
  tombolBak: { color: '#ffffff', border: 'none', borderRadius: 999, padding: '9px 13px', fontWeight: 700, cursor: 'pointer', minHeight: 40 },
  input: { flex: 1, minWidth: 130, padding: '12px 14px', borderRadius: 999, border: '2px solid #839958', fontSize: 16, letterSpacing: 3, textTransform: 'uppercase' },
  pesan: { margin: 0, background: '#fff3cd', color: '#17301f', borderRadius: 12, padding: '9px 12px', fontSize: 14 },
  tautan: { color: '#105666', fontWeight: 600 },
  barAtas: { display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', fontSize: 14 },
  panggung: { position: 'relative', width: 'min(100%, calc((100dvh - 210px) * 16 / 9))', maxWidth: 960 },
  canvas: { width: '100%', height: 'auto', display: 'block', borderRadius: 14 },
  joystick: { position: 'absolute', left: 12, bottom: 12, width: 92, height: 92, borderRadius: '50%', background: 'rgba(10,51,35,0.35)', border: '2px solid rgba(255,255,255,0.65)', touchAction: 'none' },
  daftarPemain: { display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' },
  chipPemain: { display: 'inline-flex', gap: 6, alignItems: 'center', background: 'rgba(247,244,213,0.14)', borderRadius: 999, padding: '5px 10px', fontSize: 13 },
}
