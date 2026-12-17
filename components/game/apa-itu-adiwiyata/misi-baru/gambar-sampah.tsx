'use client'

// Gambar sampah bersama mini-game: benda digambar, bukan kotak teks.
// Dipakai sumbatan Bab 1, item meja Bab 2, loket Bank Sampah, pilah
// Dapur Ibu, dan barang temuan Barang Berbahaya. Label nama tetap
// tampil kecil di bawah gambar oleh pemanggil; klasifikasi lima bak
// tidak berubah, ini murni gambar.

const G = 'rgba(62,45,28,0.4)'

export function idGambarSampah(idAtauNama: string): string {
  const s = idAtauNama.toLowerCase()
  if (s.includes('daun')) return 'daun'
  if (s.includes('sachet')) return 'sachet'
  if (s.includes('sedotan')) return 'sedotan'
  if (s.includes('kulit') || s.includes('pisang')) return 'kulit-pisang'
  if (s.includes('kardus')) return 'kardus'
  if (s.includes('baterai')) return 'baterai'
  if (s.includes('ampas') || s.includes('kopi')) return 'ampas'
  if (s.includes('tisu')) return 'tisu'
  if (s.includes('kertas') || s.includes('majalah') || s.includes('buku') || s.includes('tiket')) return 'kertas'
  if (s.includes('kaleng semprot') || s.includes('semprot')) return 'semprot'
  if (s.includes('kaleng')) return 'kaleng'
  if (s.includes('lampu') || s.includes('neon')) return 'lampu'
  if (s.includes('obat')) return 'obat'
  if (s.includes('kresek') || s.includes('plastik campur')) return 'kresek'
  if (s.includes('nasi') || s.includes('sayur') || s.includes('sisa')) return 'sisa-makanan'
  if (s.includes('penghapus')) return 'penghapus'
  if (s.includes('botol')) return 'botol'
  return 'botol'
}

function Isi({ id }: { id: string }) {
  switch (id) {
    case 'daun':
      return (
        <g>
          {[
            [34, 58, -28, '#4d8a4f'],
            [56, 44, 18, '#7fb069'],
            [48, 66, 42, '#3f7a45'],
            [66, 64, -12, '#a98a3b'],
          ].map(([x, y, r, w], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
              <path d="M0 -26 C16 -12 16 12 0 28 C-16 12 -16 -12 0 -26 Z" fill={w as string} stroke={G} strokeWidth="2" />
              <path d="M0 -20 L0 24" stroke="rgba(38,48,31,0.55)" strokeWidth="2.4" />
            </g>
          ))}
        </g>
      )
    case 'sachet':
      return (
        <g>
          <g transform="rotate(-10 42 52)">
            <rect x="16" y="24" width="52" height="56" rx="7" fill="#c9ced4" stroke={G} strokeWidth="2.5" />
            <path d="M16 34 L68 34 M16 70 L68 70" stroke="#8a939c" strokeWidth="5" strokeDasharray="5 4" />
            <circle cx="42" cy="52" r="13" fill="#e76f51" />
            <path d="M34 52 q8 -9 16 0 q-8 8 -16 0" fill="#fdf6e3" />
          </g>
          <path d="M66 78 L86 18" stroke="#a13b3b" strokeWidth="8" strokeLinecap="round" />
          <path d="M86 18 L94 22" stroke="#a13b3b" strokeWidth="8" strokeLinecap="round" />
        </g>
      )
    case 'sedotan':
      return (
        <g>
          <path d="M30 84 L62 20" stroke="#e76f51" strokeWidth="11" strokeLinecap="round" />
          <path d="M62 20 L82 26" stroke="#e76f51" strokeWidth="11" strokeLinecap="round" />
          <path d="M38 68 L70 14" stroke="rgba(255,255,255,0.55)" strokeWidth="4" strokeLinecap="round" />
          <path d="M58 86 L82 34" stroke="#2e7fa8" strokeWidth="9" strokeLinecap="round" opacity="0.85" />
        </g>
      )
    case 'kulit-pisang':
      return (
        <g>
          <path d="M48 22 C44 44 30 58 14 66 C30 74 44 68 48 52 C52 68 66 74 82 66 C66 58 52 44 48 22 Z" fill="#f2c230" stroke={G} strokeWidth="2.5" />
          <path d="M48 30 C46 52 40 70 28 82 M48 30 C50 52 56 70 68 82 M48 34 L48 84" stroke="#d9a40f" strokeWidth="6" fill="none" strokeLinecap="round" />
          <rect x="42" y="12" width="12" height="14" rx="4" fill="#7a5636" />
        </g>
      )
    case 'kardus':
      return (
        <g>
          <path d="M18 38 L48 24 L78 38 L78 76 L48 90 L18 76 Z" fill="#c98a4e" stroke={G} strokeWidth="2.5" />
          <path d="M18 38 L48 52 L78 38 M48 52 L48 90" stroke={G} strokeWidth="2.5" fill="none" />
          <path d="M18 38 L34 18 L64 18 L78 38 L48 52 Z" fill="#e0aa6e" stroke={G} strokeWidth="2.5" />
          <path d="M34 64 L62 64" stroke="rgba(62,45,28,0.5)" strokeWidth="5" strokeLinecap="round" />
        </g>
      )
    case 'baterai':
      return (
        <g transform="rotate(-14 48 50)">
          <rect x="24" y="26" width="48" height="56" rx="9" fill="#37474f" stroke={G} strokeWidth="2.5" />
          <rect x="38" y="16" width="20" height="12" rx="4" fill="#93a9b5" stroke={G} strokeWidth="2" />
          <rect x="24" y="26" width="48" height="20" fill="#f2b705" />
          <path d="M52 34 L40 58 L48 58 L42 74 L60 50 L51 50 Z" fill="#16324f" />
        </g>
      )
    case 'ampas':
      return (
        <g>
          <path d="M18 62 Q48 34 78 62 Q72 86 48 86 Q24 86 18 62 Z" fill="#5d4037" stroke={G} strokeWidth="2.5" />
          {[[34, 58], [50, 50], [64, 60], [42, 68], [58, 70]].map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y} rx="8" ry="6" fill="#7a5636" stroke="#3e2723" strokeWidth="2" transform={`rotate(${i * 28} ${x} ${y})`} />
          ))}
          <path d="M38 34 q6 -10 0 -18 M58 34 q6 -10 0 -18" stroke="#b0a090" strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      )
    case 'tisu':
      return (
        <g>
          <path d="M24 66 C14 44 34 26 50 34 C58 18 80 26 78 44 C90 54 80 76 62 74 C54 88 30 86 24 66 Z" fill="#f5f2ea" stroke={G} strokeWidth="2.5" />
          <path d="M34 52 q14 -10 28 0 M40 68 q12 -8 24 -2" stroke="#c9c2b2" strokeWidth="4" fill="none" strokeLinecap="round" />
          <circle cx="58" cy="56" r="9" fill="rgba(201,138,46,0.55)" />
        </g>
      )
    case 'kertas':
      return (
        <g transform="rotate(-6 48 50)">
          <path d="M28 14 L62 14 L76 30 L76 84 L28 84 Z" fill="#fdfaf0" stroke={G} strokeWidth="2.5" />
          <path d="M62 14 L62 30 L76 30" fill="#e8e0c8" stroke={G} strokeWidth="2.5" />
          <path d="M38 42 L66 42 M38 56 L66 56 M38 70 L56 70" stroke="#93a9b5" strokeWidth="5" strokeLinecap="round" />
        </g>
      )
    case 'kaleng':
      return (
        <g>
          <path d="M30 26 L66 26 L62 84 L34 84 Z" fill="#c9ced4" stroke={G} strokeWidth="2.5" />
          <ellipse cx="48" cy="26" rx="18" ry="7" fill="#e8edf1" stroke={G} strokeWidth="2.5" />
          <rect x="31" y="44" width="34" height="22" fill="#2e7fa8" />
          <circle cx="48" cy="55" r="8" fill="#fdf6e3" />
          <path d="M38 32 L36 78" stroke="rgba(255,255,255,0.7)" strokeWidth="5" strokeLinecap="round" />
        </g>
      )
    case 'semprot':
      return (
        <g>
          <rect x="32" y="34" width="34" height="52" rx="9" fill="#e76f51" stroke={G} strokeWidth="2.5" />
          <rect x="38" y="20" width="22" height="16" rx="5" fill="#37474f" />
          <path d="M60 24 L78 16 M64 32 L84 30 M60 40 L76 48" stroke="#93a9b5" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 6" />
          <rect x="32" y="54" width="34" height="16" fill="#fdf6e3" />
          <path d="M42 62 L56 62" stroke="#a13b3b" strokeWidth="5" strokeLinecap="round" />
        </g>
      )
    case 'lampu':
      return (
        <g>
          <path d="M22 74 L74 22" stroke="#e8f2f8" strokeWidth="17" strokeLinecap="round" />
          <path d="M22 74 L74 22" stroke="#93a9b5" strokeWidth="17" strokeLinecap="round" strokeDasharray="0 999" opacity="0.25" />
          <path d="M16 80 L28 68 M68 28 L80 16" stroke="#7a8a99" strokeWidth="10" strokeLinecap="round" />
          <path d="M34 62 L62 34" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
        </g>
      )
    case 'obat':
      return (
        <g>
          <rect x="28" y="30" width="40" height="54" rx="10" fill="#f5f2ea" stroke={G} strokeWidth="2.5" />
          <rect x="34" y="18" width="28" height="15" rx="5" fill="#a13b3b" stroke={G} strokeWidth="2" />
          <path d="M48 44 L48 68 M36 56 L60 56" stroke="#a13b3b" strokeWidth="9" strokeLinecap="round" />
        </g>
      )
    case 'kresek':
      return (
        <g>
          <path d="M34 30 C28 52 24 70 30 86 L66 86 C72 70 68 52 62 30 C54 40 42 40 34 30 Z" fill="rgba(180,220,240,0.85)" stroke={G} strokeWidth="2.5" />
          <path d="M34 30 C36 16 44 12 48 22 C52 12 60 16 62 30" stroke={G} strokeWidth="4" fill="none" />
          <circle cx="44" cy="62" r="10" fill="rgba(231,111,81,0.65)" />
          <circle cx="58" cy="74" r="8" fill="rgba(127,176,105,0.7)" />
        </g>
      )
    case 'sisa-makanan':
      return (
        <g>
          <path d="M14 58 Q48 84 82 58 L76 78 Q48 92 20 78 Z" fill="#2e7fa8" stroke={G} strokeWidth="2.5" />
          <ellipse cx="48" cy="56" rx="34" ry="13" fill="#fdfaf0" stroke={G} strokeWidth="2" />
          {[[34, 52], [48, 48], [62, 53], [42, 58], [56, 59]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="6" fill={i % 2 ? '#7fb069' : '#e76f51'} />
          ))}
        </g>
      )
    case 'penghapus':
      return (
        <g transform="rotate(-16 48 52)">
          <rect x="18" y="36" width="60" height="32" rx="8" fill="#f8bbd0" stroke={G} strokeWidth="2.5" />
          <rect x="18" y="36" width="24" height="32" rx="8" fill="#2e7fa8" />
        </g>
      )
    default:
      return (
        <g>
          <rect x="40" y="8" width="16" height="12" rx="4" fill="#2e7fa8" stroke={G} strokeWidth="2" />
          <path d="M40 20 L56 20 L64 36 L64 78 Q64 88 54 88 L42 88 Q32 88 32 78 L32 36 Z" fill="#bfe3f2" stroke="#2e7fa8" strokeWidth="3" />
          <rect x="32" y="50" width="32" height="20" fill="#f2b705" opacity="0.92" />
          <path d="M40 28 L40 80" stroke="rgba(255,255,255,0.85)" strokeWidth="6" strokeLinecap="round" />
          <path d="M32 42 L64 42" stroke="rgba(46,127,168,0.5)" strokeWidth="3" />
        </g>
      )
  }
}

export function GambarSampah({ id, kelas }: { id: string; kelas?: string }) {
  return (
    <svg className={kelas} viewBox="0 0 96 96" aria-hidden="true" focusable="false">
      <ellipse cx="48" cy="90" rx="30" ry="5" fill="rgba(20,40,25,0.18)" />
      <Isi id={idGambarSampah(id)} />
    </svg>
  )
}
