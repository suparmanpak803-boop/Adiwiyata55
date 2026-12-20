'use client'
// Ikon pixel benda Sekolahku Hijau: digambar canvas per benda (tas,
// sampah, makanan, bibit, alat), bukan kotak teks. Grid 24x24.
import { useEffect, useRef } from 'react'

type Ctx = CanvasRenderingContext2D
const R = (c: Ctx, x: number, y: number, w: number, h: number, warna: string) => { c.fillStyle = warna; c.fillRect(x, y, w, h) }
const O = '#14121f'

function botol(c: Ctx, warna: string, label: string) {
  R(c, 10, 2, 4, 3, O); R(c, 10, 5, 4, 2, warna)
  R(c, 8, 7, 8, 3, warna); R(c, 7, 10, 10, 11, warna)
  R(c, 7, 10, 2, 11, 'rgba(255,255,255,.55)'); R(c, 15, 10, 2, 11, 'rgba(0,0,0,.18)')
  R(c, 8, 14, 8, 4, label); R(c, 10, 15, 4, 1, '#fff'); R(c, 7, 21, 10, 1, O)
}
function daun(c: Ctx, warna = '#2f8f46', x = 6, y = 5, s = 1) {
  R(c, x + 2 * s, y + 8 * s, 8 * s, 3 * s, warna); R(c, x + 4 * s, y + 5 * s, 8 * s, 4 * s, warna)
  R(c, x + 7 * s, y + 2 * s, 6 * s, 4 * s, warna); R(c, x + 11 * s, y, 3 * s, 3 * s, warna)
  R(c, x + 3 * s, y + 10 * s, 9 * s, 1 * s, '#d8f2a0'); R(c, x, y + 12 * s, 4 * s, 2 * s, '#5e3b24')
}
function kertas(c: Ctx, warna = '#f4f1ea', garis = '#7a7a9a') {
  R(c, 6, 3, 12, 18, O); R(c, 7, 4, 10, 16, warna)
  R(c, 14, 4, 3, 3, '#d8d2c4')
  for (let i = 0; i < 4; i++) R(c, 9, 9 + i * 3, 6, 1, garis)
}
function tasGambar(c: Ctx) {
  R(c, 9, 2, 6, 3, O); R(c, 10, 3, 4, 2, '#f4f1ea')
  R(c, 5, 5, 14, 16, O); R(c, 6, 6, 12, 14, '#2f8f46')
  R(c, 6, 6, 12, 3, '#5cbf4f'); R(c, 8, 12, 8, 7, '#235c3a'); R(c, 8, 12, 8, 2, '#f6c945')
  daun(c, '#a4e06a', 9, 13, 0.45); R(c, 4, 9, 2, 8, '#235c3a'); R(c, 18, 9, 2, 8, '#235c3a')
}

export function gambarIkon(c: Ctx, id: string) {
  // Tanpa clearRect: fungsi ini juga dipanggil di canvas dunia dengan
  // transformasi skala; clearRect akan menghapus benda di belakang ikon.
  const n = id.toLowerCase()
  if (n.startsWith('tong_')) {
    const warnaTong: Record<string,string> = { tong_organik:'#2f8f46', tong_anorganik:'#f6c945', tong_kertas:'#2a62a3', tong_residu:'#7a7a9a', tong_b3:'#c63b3b' }
    R(c,5,4,14,3,O); R(c,6,7,12,14,warnaTong[n] ?? '#2f8f46'); R(c,8,9,2,10,'rgba(255,255,255,.45)')
    R(c,9,11,6,5,'#f4f1ea')
    if (n.includes('anorganik')) { R(c,11,10,2,2,'#2a62a3'); R(c,10,12,4,4,'#9ad9f2') }
    else if (n.includes('kertas')) { R(c,10,11,4,5,'#ffffff'); R(c,11,13,2,1,'#7a7a9a'); R(c,11,15,2,1,'#7a7a9a') }
    else if (n.includes('residu')) { R(c,10,11,4,5,'#f0803c'); R(c,10,11,4,1,'#c63b3b') }
    else if (n.includes('b3')) { R(c,11,11,2,5,'#16324f'); R(c,11,11,2,2,'#f6c945') }
    else daun(c,'#2f8f46',8,11,0.35)
    return
  }
  if (n.includes('tas') && !n.includes('kertas')) return tasGambar(c)
  if (n.includes('botol_plastik') || n.includes('botol plastik')) return botol(c, '#9ad9f2', '#2a62a3')
  if (n.includes('botol_kaca') || n.includes('botol kaca')) return botol(c, '#2f8f46', '#f4f1ea')
  if (n.includes('gelas')) { R(c, 7, 4, 10, 2, '#c63b3b'); R(c, 8, 6, 8, 14, '#9ad9f2'); R(c, 9, 10, 6, 9, '#f0803c'); R(c, 13, 2, 2, 8, '#e56b9a'); R(c, 8, 20, 8, 1, O); return }
  if (n.includes('kaleng') || n.includes('pylox')) { R(c, 7, 4, 10, 17, O); R(c, 8, 5, 8, 15, n.includes('pylox') ? '#c63b3b' : '#b8b8cc'); R(c, 8, 9, 8, 5, '#f6c945'); R(c, 10, 5, 2, 15, 'rgba(255,255,255,.6)'); R(c, 10, 2, 4, 2, '#7a7a9a'); return }
  if (n.includes('baterai')) { R(c, 9, 2, 6, 2, O); R(c, 7, 4, 10, 17, O); R(c, 8, 5, 8, 7, '#f6c945'); R(c, 8, 12, 8, 8, '#16324f'); R(c, 11, 7, 2, 5, '#c63b3b'); R(c, 10, 9, 4, 2, '#c63b3b'); return }
  if (n.includes('lampu') || n.includes('neon')) { R(c, 4, 9, 16, 5, O); R(c, 5, 10, 14, 3, '#fff6c9'); R(c, 3, 10, 2, 3, '#7a7a9a'); R(c, 19, 10, 2, 3, '#7a7a9a'); R(c, 8, 6, 2, 2, '#f6c945'); R(c, 14, 15, 2, 2, '#f6c945'); return }
  if (n.includes('kardus') || n.includes('bungkus')) { R(c, 4, 8, 16, 12, O); R(c, 5, 9, 14, 10, '#c08a52'); R(c, 5, 9, 14, 3, '#e8c88a'); R(c, 11, 9, 2, 10, '#8a5a36'); R(c, 7, 14, 4, 3, '#f4f1ea'); return }
  if (n.includes('kertas') || n.includes('koran') || n.includes('majalah') || n.includes('poster') || n.includes('kerajinan')) return kertas(c, n.includes('poster') ? '#d8f2a0' : '#f4f1ea', n.includes('poster') ? '#2f8f46' : '#7a7a9a')
  if (n.includes('tisu')) { R(c, 5, 6, 13, 13, '#fff'); R(c, 5, 6, 13, 13, 'rgba(0,0,0,0)'); c.strokeStyle = O; c.strokeRect(5.5, 6.5, 12, 12); R(c, 8, 10, 7, 1, '#d8d2c4'); R(c, 7, 14, 9, 1, '#d8d2c4'); return }
  if (n.includes('sedotan')) { R(c, 15, 2, 3, 5, '#e56b9a'); R(c, 12, 7, 3, 14, '#e56b9a'); R(c, 12, 10, 3, 2, '#fff'); R(c, 12, 15, 3, 2, '#fff'); return }
  if (n.includes('sachet')) { R(c, 6, 5, 12, 14, O); R(c, 7, 6, 10, 12, '#f0803c'); R(c, 7, 6, 10, 2, '#c63b3b'); R(c, 9, 11, 6, 4, '#fff'); return }
  if (n.includes('kulit_pisang') || n.includes('pisang')) { R(c, 11, 4, 3, 4, '#5e3b24'); R(c, 4, 8, 5, 9, '#f6c945'); R(c, 10, 8, 4, 12, '#ffe9a8'); R(c, 15, 8, 5, 9, '#f6c945'); R(c, 6, 16, 3, 4, '#e8a33d'); R(c, 15, 16, 3, 4, '#e8a33d'); return }
  if (n.includes('daun') || n.includes('sayur') || n.includes('ampas') || n.includes('organik')) return daun(c, n.includes('ampas') ? '#5e3b24' : '#2f8f46')
  if (n.includes('tumbler')) { R(c, 8, 3, 8, 3, '#235c3a'); R(c, 7, 6, 10, 15, '#2f8f46'); R(c, 8, 7, 2, 13, 'rgba(255,255,255,.5)'); daun(c, '#d8f2a0', 8, 10, 0.5); return }
  if (n.includes('kotak_makan') || n.includes('bekal')) { R(c, 4, 8, 16, 11, O); R(c, 5, 9, 14, 9, '#e56b9a'); R(c, 4, 6, 16, 3, '#c63b3b'); R(c, 10, 4, 4, 2, O); R(c, 8, 12, 8, 2, '#fff'); return }
  if (n.includes('gorengan')) { R(c, 5, 10, 7, 7, '#e8a33d'); R(c, 12, 8, 7, 8, '#f0b85a'); R(c, 8, 15, 8, 6, '#c97e2e'); R(c, 7, 12, 2, 2, '#8a5a36'); R(c, 15, 11, 2, 2, '#8a5a36'); return }
  if (n.includes('buah')) { R(c, 6, 12, 12, 7, '#9ad9f2'); R(c, 7, 9, 4, 4, '#f0803c'); R(c, 12, 8, 4, 5, '#e56b9a'); R(c, 16, 10, 3, 3, '#f6c945'); daun(c, '#2f8f46', 10, 2, 0.4); return }
  if (n.includes('voucher') || n.includes('kupon')) { R(c, 3, 7, 18, 10, O); R(c, 4, 8, 16, 8, '#f6c945'); R(c, 6, 10, 7, 1, O); R(c, 6, 13, 5, 1, O); R(c, 16, 10, 3, 4, '#c63b3b'); return }
  if (n.includes('gembor')) { R(c, 8, 8, 9, 11, '#4aa3d6'); R(c, 3, 6, 6, 3, '#2a62a3'); R(c, 2, 5, 3, 3, '#16324f'); R(c, 17, 9, 4, 3, '#2a62a3'); R(c, 10, 5, 5, 3, '#16324f'); R(c, 5, 12, 2, 3, '#9ad9f2'); return }
  if (n.includes('sarung')) { R(c, 8, 4, 8, 12, '#f6c945'); R(c, 5, 8, 4, 7, '#f6c945'); R(c, 8, 16, 8, 5, '#e8a33d'); R(c, 10, 6, 1, 7, '#c97e2e'); R(c, 13, 6, 1, 7, '#c97e2e'); return }
  if (n.includes('bibit') || n.includes('unggul')) { R(c, 6, 10, 12, 10, '#c08a52'); R(c, 6, 10, 12, 3, '#8a5a36'); daun(c, '#5cbf4f', 7, 1, 0.55); R(c, 9, 15, 2, 2, '#5e3b24'); R(c, 13, 16, 2, 2, '#5e3b24'); return }
  if (n.includes('kompos') || n.includes('media')) { R(c, 5, 12, 14, 8, '#5e3b24'); R(c, 7, 9, 10, 4, '#8a5a36'); daun(c, '#2f8f46', 8, 1, 0.5); return }
  if (n.includes('flanel') || n.includes('kain')) { R(c, 5, 6, 14, 12, '#f4f1ea'); c.strokeStyle = '#e56b9a'; c.strokeRect(5.5, 6.5, 13, 11); R(c, 8, 9, 8, 1, '#e56b9a'); R(c, 8, 13, 8, 1, '#e56b9a'); return }
  if (n.includes('nutrisi')) return botol(c, '#a4e06a', '#235c3a')
  if (n.includes('bandul')) { R(c, 10, 3, 4, 3, O); R(c, 7, 8, 10, 4, '#7a7a9a'); R(c, 6, 12, 12, 8, '#4a4a6a'); R(c, 10, 14, 4, 3, '#f6c945'); return }
  if (n.includes('tomat')) { R(c, 6, 8, 12, 12, '#c63b3b'); R(c, 8, 10, 3, 5, 'rgba(255,255,255,.5)'); daun(c, '#2f8f46', 8, 1, 0.5); return }
  if (n.includes('cabai')) { R(c, 8, 7, 5, 12, '#c63b3b'); R(c, 10, 18, 6, 3, '#c63b3b'); R(c, 8, 4, 6, 4, '#2f8f46'); return }
  if (n.includes('kangkung') || n.includes('bayam') || n.includes('sawi') || n.includes('selada')) { daun(c, '#2f8f46', 3, 4, 0.8); daun(c, '#5cbf4f', 10, 7, 0.7); return }
  if (n.includes('hidroponik') || n.includes('modul')) { R(c, 3, 13, 18, 5, '#f4f1ea'); c.strokeStyle = O; c.strokeRect(3.5, 13.5, 17, 4); daun(c, '#5cbf4f', 4, 5, 0.5); daun(c, '#2f8f46', 11, 4, 0.55); R(c, 5, 19, 14, 2, '#4aa3d6'); return }
  if (n.includes('pot')) { R(c, 6, 11, 12, 3, '#c63b3b'); R(c, 7, 14, 10, 7, '#e56b9a'); daun(c, '#2f8f46', 7, 2, 0.6); return }
  if (n.includes('obat')) { R(c, 8, 5, 8, 16, '#f4f1ea'); c.strokeStyle = O; c.strokeRect(8.5, 5.5, 7, 15); R(c, 11, 9, 2, 7, '#c63b3b'); R(c, 9, 11, 6, 2, '#c63b3b'); return }
  if (n.includes('jurnal') || n.includes('buku')) { R(c, 6, 3, 12, 18, '#235c3a'); R(c, 8, 5, 8, 14, '#f4f1ea'); daun(c, '#2f8f46', 8, 7, 0.5); return }
  if (n.includes('ponsel') || n.includes('hp')) { R(c, 7, 2, 10, 20, O); R(c, 8, 4, 8, 15, '#9ad9f2'); R(c, 10, 20, 4, 1, '#f4f1ea'); daun(c, '#2f8f46', 8, 7, 0.45); return }
  if (n.includes('skor') || n.includes('piala')) { R(c, 6, 3, 12, 9, '#f6c945'); R(c, 4, 5, 3, 5, '#e8a33d'); R(c, 17, 5, 3, 5, '#e8a33d'); R(c, 10, 12, 4, 5, '#e8a33d'); R(c, 7, 17, 10, 3, '#8a5a36'); return }
  if (n.includes('menu')) { R(c, 4, 6, 16, 3, '#f4f1ea'); R(c, 4, 11, 16, 3, '#f4f1ea'); R(c, 4, 16, 16, 3, '#f4f1ea'); return }
  if (n.includes('koin') || n.includes('uang') || n.includes('rp')) { R(c, 6, 6, 12, 12, '#f6c945'); R(c, 8, 8, 8, 8, '#ffe9a8'); daun(c, '#2f8f46', 8, 8, 0.45); return }
  if (n.includes('energi')) { R(c, 12, 2, 5, 9, '#f6c945'); R(c, 8, 10, 7, 4, '#f6c945'); R(c, 7, 13, 5, 9, '#e8a33d'); return }
  if (n.includes('mood') || n.includes('hati')) { R(c, 5, 7, 6, 6, '#e56b9a'); R(c, 13, 7, 6, 6, '#e56b9a'); R(c, 7, 12, 10, 5, '#e56b9a'); R(c, 10, 17, 4, 4, '#e56b9a'); return }
  if (n.includes('magi')) { R(c, 5, 6, 14, 14, '#fff6e0'); daun(c, '#7fe3b0', 9, 0, 0.5); R(c, 8, 11, 3, 4, '#4b2a6b'); R(c, 14, 11, 3, 4, '#4b2a6b'); R(c, 6, 16, 3, 2, '#f2a7c3'); R(c, 16, 16, 3, 2, '#f2a7c3'); return }
  if (n.includes('tong') || n.includes('bak')) { R(c, 6, 5, 12, 3, O); R(c, 7, 8, 10, 13, '#2f8f46'); R(c, 9, 11, 2, 7, 'rgba(255,255,255,.4)'); daun(c, '#d8f2a0', 8, 11, 0.45); return }
  // Cadangan: kantong sampah terikat
  R(c, 10, 3, 4, 3, '#4a4a6a'); R(c, 6, 7, 12, 13, '#2d2b45'); R(c, 8, 9, 3, 8, 'rgba(255,255,255,.35)'); R(c, 6, 20, 12, 1, O)
}

export function IkonItem({ id, ukuran = 40, label }: { id: string; ukuran?: number; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current; if (!cv) return
    const c = cv.getContext('2d'); if (!c) return
    c.imageSmoothingEnabled = false
    c.clearRect(0, 0, ukuran, ukuran); c.save(); c.scale(ukuran / 24, ukuran / 24); gambarIkon(c, id); c.restore()
  }, [id, ukuran])
  return <canvas ref={ref} width={ukuran} height={ukuran} className="sh-ikon" role="img" aria-label={label ?? id} />
}
