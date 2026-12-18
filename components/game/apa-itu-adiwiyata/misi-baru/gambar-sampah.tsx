'use client'

// Gambar sampah bersama mini-game: benda digambar, bukan kotak teks.
// Dipakai sumbatan Bab 1, item meja Bab 2, loket Bank Sampah, pilah
// Dapur Ibu, dan barang temuan Barang Berbahaya. Label nama tetap
// tampil kecil di bawah gambar oleh pemanggil; klasifikasi lima bak
// tidak berubah, ini murni gambar.

const G = 'rgba(62,45,28,0.4)'

export function idGambarSampah(idAtauNama: string): string {
  const s = idAtauNama.toLowerCase()
  if (s.includes('tumbler')) return 'tumbler'
  if (s.includes('lunch')) return 'lunch-box'
  if (s.includes('tas kain')) return 'tas-kain'
  if (s.includes('styrofoam')) return 'styrofoam'
  if (s.includes('ransel') || s === 'tas') return 'ransel'
  if (s.includes('bak')) return 'bak'
  if (s.includes('daging')) return 'daging'
  if (s.includes('minyak') || s.includes('jelantah')) return 'minyak'
  if (s.includes('buah') || s.includes('apel')) return 'buah'
  if (s.includes('rumput')) return 'rumput'
  if (s.includes('ranting')) return 'ranting'
  if (s.includes('cabai')) return 'cabai'
  if (s.includes('tomat')) return 'tomat'
  if (s.includes('terong')) return 'terong'
  if (s.includes('bayam') || s.includes('kangkung') || s.includes('sawi') || s.includes('sayur')) return 'sayur'
  if (s.includes('daun')) return 'daun'
  if (s.includes('sachet')) return 'sachet'
  if (s.includes('sedotan')) return 'sedotan'
  if (s.includes('jeruk')) return 'kulit-jeruk'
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
    case 'kulit-jeruk':
      return (
        <g>
          <path d="M48 30 C30 34 18 50 20 66 C22 82 36 90 48 84 C60 90 74 82 76 66 C78 50 66 34 48 30 Z" fill="#f28c28" stroke={G} strokeWidth="2.5" />
          <path d="M48 34 L48 80 M30 44 C38 56 40 68 36 80 M66 44 C58 56 56 68 60 80" stroke="#d96f0e" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M48 30 C50 20 58 14 68 14 C66 24 58 30 48 30 Z" fill="#4d8a4f" stroke={G} strokeWidth="2" />
          {[[34,54],[48,62],[62,54]].map(([x,y],i)=>(<circle key={i} cx={x} cy={y} r="2.4" fill="#c25e08" />))}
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

    case 'tumbler':
      return (
        <g>
          <rect x="34" y="10" width="28" height="14" rx="6" fill="#16324f" stroke={G} strokeWidth="2" />
          <path d="M48 10 q14 -8 20 2" stroke="#16324f" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M32 24 L64 24 L60 82 Q59 90 51 90 L45 90 Q37 90 36 82 Z" fill="#2e7fa8" stroke={G} strokeWidth="2.5" />
          <path d="M33 40 L63 40 L61 66 L35 66 Z" fill="#7fb069" />
          <path d="M42 30 L40 84" stroke="rgba(255,255,255,0.75)" strokeWidth="6" strokeLinecap="round" />
          <circle cx="48" cy="53" r="8" fill="#fdf6e3" />
          <path d="M48 47 q6 5 0 12 q-6 -7 0 -12" fill="#4d8a4f" />
        </g>
      )
    case 'lunch-box':
      return (
        <g>
          <rect x="14" y="34" width="68" height="42" rx="12" fill="#e76f51" stroke={G} strokeWidth="2.5" />
          <rect x="10" y="24" width="76" height="18" rx="9" fill="#f2b705" stroke={G} strokeWidth="2.5" />
          <rect x="40" y="14" width="16" height="14" rx="6" fill="#16324f" />
          <path d="M14 58 L82 58" stroke="rgba(62,45,28,0.35)" strokeWidth="4" />
          <circle cx="34" cy="67" r="7" fill="#fdf6e3" />
          <circle cx="62" cy="67" r="7" fill="#7fb069" />
          <path d="M22 30 L74 30" stroke="rgba(255,255,255,0.7)" strokeWidth="4" strokeLinecap="round" />
        </g>
      )
    case 'tas-kain':
      return (
        <g>
          <path d="M34 34 C34 16 62 16 62 34" stroke="#8a5a2b" strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M24 34 L72 34 L78 86 Q78 92 70 92 L26 92 Q18 92 18 86 Z" fill="#f4e3c1" stroke={G} strokeWidth="2.5" />
          <path d="M24 34 L72 34 L74 50 L22 50 Z" fill="#7fb069" />
          <path d="M48 58 q14 8 0 24 q-14 -16 0 -24" fill="#4d8a4f" />
          <path d="M48 62 L48 80" stroke="#2f5d33" strokeWidth="3" />
          <path d="M28 54 L26 88 M68 54 L70 88" stroke="rgba(138,90,43,0.4)" strokeWidth="3" />
        </g>
      )
    case 'styrofoam':
      return (
        <g>
          <path d="M16 40 L80 40 L74 78 Q73 86 65 86 L31 86 Q23 86 22 78 Z" fill="#f7f7f2" stroke={G} strokeWidth="2.5" />
          <rect x="12" y="28" width="72" height="16" rx="8" fill="#ffffff" stroke={G} strokeWidth="2.5" />
          <path d="M26 58 L70 58 M30 72 L66 72" stroke="#d8d8ce" strokeWidth="5" strokeLinecap="round" />
          {[[34,50],[52,50],[64,66],[40,66]].map(([x,y],i)=>(<circle key={i} cx={x} cy={y} r="3" fill="#e3e3d8" />))}
        </g>
      )
    case 'ransel':
      return (
        <g>
          <path d="M36 22 C36 10 60 10 60 22" stroke="#16324f" strokeWidth="7" fill="none" strokeLinecap="round" />
          <rect x="24" y="20" width="48" height="66" rx="16" fill="#236b4d" stroke={G} strokeWidth="2.5" />
          <rect x="34" y="52" width="28" height="26" rx="9" fill="#f2b705" stroke={G} strokeWidth="2" />
          <path d="M24 40 L72 40" stroke="rgba(255,255,255,0.55)" strokeWidth="4" />
          <circle cx="48" cy="65" r="6" fill="#16324f" />
        </g>
      )

    case 'bak':
      return (
        <g>
          <path d="M24 30 L72 30 L66 84 Q65 90 58 90 L38 90 Q31 90 30 84 Z" fill="#3b7ea1" stroke={G} strokeWidth="2.5" />
          <rect x="18" y="20" width="60" height="14" rx="7" fill="#2c6280" stroke={G} strokeWidth="2" />
          <path d="M38 44 L40 78 M48 44 L48 78 M58 44 L56 78" stroke="rgba(255,255,255,.55)" strokeWidth="5" strokeLinecap="round" />
          <circle cx="48" cy="60" r="9" fill="#fdf6e3" />
          <path d="M48 53 q7 6 0 14 q-7 -8 0 -14" fill="#4d8a4f" />
        </g>
      )
    case 'daging':
      return (
        <g>
          <path d="M24 62 C14 40 34 20 56 26 C80 32 86 56 70 72 C54 88 32 84 24 62 Z" fill="#c94f4f" stroke={G} strokeWidth="2.5" />
          <path d="M36 44 q14 -10 28 2 M34 62 q16 8 32 -4" stroke="#f3b8b8" strokeWidth="7" fill="none" strokeLinecap="round" />
          <circle cx="72" cy="76" r="10" fill="#fdf6e3" stroke={G} strokeWidth="2" />
          <circle cx="82" cy="68" r="8" fill="#fdf6e3" stroke={G} strokeWidth="2" />
        </g>
      )
    case 'minyak':
      return (
        <g>
          <path d="M48 12 C48 12 22 44 22 62 a26 24 0 0 0 52 0 C74 44 48 12 48 12 Z" fill="#f2b705" stroke={G} strokeWidth="2.5" />
          <path d="M36 58 a12 14 0 0 0 10 16" stroke="rgba(255,255,255,0.8)" strokeWidth="6" fill="none" strokeLinecap="round" />
          <ellipse cx="48" cy="90" rx="26" ry="5" fill="rgba(242,183,5,0.45)" />
        </g>
      )
    case 'buah':
      return (
        <g>
          <path d="M48 34 C40 24 22 28 20 48 C18 70 36 90 48 84 C60 90 78 70 76 48 C74 28 56 24 48 34 Z" fill="#d64541" stroke={G} strokeWidth="2.5" />
          <path d="M48 32 q2 -14 12 -18" stroke="#7a5636" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M58 16 q16 -6 20 8 q-14 8 -20 -8" fill="#4d8a4f" stroke={G} strokeWidth="2" />
          <ellipse cx="36" cy="50" rx="7" ry="14" fill="rgba(255,255,255,0.55)" transform="rotate(-14 36 50)" />
        </g>
      )
    case 'rumput':
      return (
        <g strokeLinecap="round" fill="none">
          {[24,36,48,60,72].map((x,i)=>(<path key={i} d={`M${x} 90 C ${x-8} 60 ${x+(i%2?10:-10)} 38 ${x+(i%2?16:-14)} 16`} stroke={i%2?'#5d9b52':'#3f7a45'} strokeWidth="7" />))}
          <ellipse cx="48" cy="90" rx="34" ry="6" fill="#8a5a2b" />
        </g>
      )
    case 'ranting':
      return (
        <g strokeLinecap="round" fill="none">
          <path d="M20 84 C38 62 58 40 80 16" stroke="#7a5636" strokeWidth="10" />
          <path d="M44 56 L28 40 M60 38 L74 44 M52 46 L46 26" stroke="#8a5a2b" strokeWidth="7" />
          <circle cx="26" cy="36" r="9" fill="#7fb069" /><circle cx="78" cy="48" r="8" fill="#4d8a4f" /><circle cx="44" cy="20" r="8" fill="#a98a3b" />
        </g>
      )
    case 'cabai':
      return (
        <g>
          <path d="M62 22 C78 44 70 76 38 90 C56 66 54 44 44 30 C52 24 58 22 62 22 Z" fill="#d64541" stroke={G} strokeWidth="2.5" />
          <path d="M44 30 q10 -14 26 -14 q-4 12 -14 16" fill="#4d8a4f" stroke={G} strokeWidth="2" />
          <path d="M56 38 q8 22 -6 40" stroke="rgba(255,255,255,0.6)" strokeWidth="5" fill="none" strokeLinecap="round" />
        </g>
      )
    case 'tomat':
      return (
        <g>
          <circle cx="48" cy="58" r="32" fill="#d64541" stroke={G} strokeWidth="2.5" />
          <path d="M48 28 l6 10 12 -4 -8 10 12 4 -14 4 -2 12 -6 -10 -8 10 -1 -13 -14 -3 12 -6 -7 -11 12 5 z" fill="#4d8a4f" stroke={G} strokeWidth="2" />
          <ellipse cx="34" cy="50" rx="7" ry="13" fill="rgba(255,255,255,0.55)" transform="rotate(-16 34 50)" />
        </g>
      )
    case 'terong':
      return (
        <g>
          <path d="M58 30 C80 44 78 78 52 90 C30 80 30 46 44 34 C48 30 54 28 58 30 Z" fill="#6c3483" stroke={G} strokeWidth="2.5" />
          <path d="M42 36 q8 -16 26 -12 q-2 14 -14 18 q-8 2 -12 -6" fill="#4d8a4f" stroke={G} strokeWidth="2" />
          <path d="M48 48 q-6 22 6 34" stroke="rgba(255,255,255,0.5)" strokeWidth="6" fill="none" strokeLinecap="round" />
        </g>
      )
    case 'sayur':
      return (
        <g>
          {[30,48,66].map((x,i)=>(<path key={i} d={`M${x} 88 C ${x-16} 62 ${x-12} 30 ${x} 12 C ${x+12} 30 ${x+16} 62 ${x} 88 Z`} fill={i===1?'#4d8a4f':'#7fb069'} stroke={G} strokeWidth="2" />))}
          <path d="M48 20 L48 84" stroke="#2f5d33" strokeWidth="3" />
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


// Gambar benda mini-game lama: pakai PNG sampah kiriman pengguna di
// public/game/sampah/ bila ada padanannya, selain itu ilustrasi SVG
// GambarSampah di atas. Benda tampil sebagai gambar, bukan kotak teks.
const PNG_BENDA: [string, string][] = [
  ['kulit pisang', 'kulit-pisang'], ['kulit jeruk', 'kulit-jeruk'],
  ['sisa nasi', 'sisa-nasi'], ['nasi', 'sisa-nasi'],
  ['daun kering', 'daun-kering'], ['kardus', 'kardus'], ['ranting', 'ranting'],
  ['baterai', 'baterai'], ['lampu', 'lampu-neon'], ['masker', 'masker'],
  ['sedotan', 'sedotan'], ['styrofoam', 'styrofoam'],
  ['kertas basah', 'kertas-remuk'], ['kertas hvs', 'kertas-baris'],
  ['koran', 'koran'], ['majalah', 'buku-terbuka'], ['buku', 'buku-terbuka'],
  ['kaleng', 'kaleng-minuman'], ['toples kaca', 'kaca-pecah'], ['botol kaca', 'kaca-pecah'],
  ['obat', 'obat-blister'], ['tisu', 'tisu'], ['kotak susu', 'kotak-susu'],
  ['bungkus snack', 'bungkus-snack-merah'], ['bungkus plastik', 'kantong-plastik'],
  ['kantong plastik', 'kantong-plastik'], ['gelas plastik', 'gelas-boba'],
  ['botol', 'botol-plastik'], ['ampas', 'sisa-nasi'], ['popok', 'tisu-basah'],
  ['sisa sayur', 'daun-hijau'], ['sayur sisa', 'daun-hijau'],
]

export function GambarBenda({ id, kelas }: { id: string; kelas?: string }) {
  const s = id.toLowerCase()
  const png = PNG_BENDA.find(([kunci]) => s.includes(kunci))?.[1]
  if (png) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img className={kelas} src={`/game/sampah/${png}.png`} alt="" aria-hidden="true" draggable={false} />
    )
  }
  return <GambarSampah id={id} kelas={kelas} />
}
