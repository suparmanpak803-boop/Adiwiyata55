'use client'

// Latar sampul bersama Bab 1-6, Hari Penilaian, dan 8 misi tambahan.
// Satu bahasa gambar untuk semua sampul: adegan SVG detail sesuai
// tempat misi (bukan bidang langit kosong), tokoh pemain + Magi
// berdiri di tanah adegan itu. Arah v3 tenang: bentuk sederhana,
// garis tepi hangat tipis, warna kolam teratai + navy game.

export type JenisSampul =
  | 'gerbang'
  | 'kantin'
  | 'maggot'
  | 'kebun'
  | 'air'
  | 'lampu'
  | 'penilaian'
  | 'pensi'
  | 'bank-sampah'
  | 'gang'
  | 'warung'
  | 'dapur'
  | 'hoaks'
  | 'barang-berbahaya'
  | 'perjalanan-botol'

const GARIS = 'rgba(62,45,28,0.35)'

function Awan({ x, y, s = 1, gelap = false }: { x: number; y: number; s?: number; gelap?: boolean }) {
  const isi = gelap ? 'rgba(70,90,115,0.55)' : 'rgba(255,255,255,0.88)'
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={isi}>
      <ellipse cx="0" cy="0" rx="42" ry="17" />
      <ellipse cx="-30" cy="6" rx="28" ry="13" />
      <ellipse cx="32" cy="6" rx="30" ry="14" />
      <ellipse cx="2" cy="-12" rx="26" ry="15" />
    </g>
  )
}

function Pohon({ x, y, s = 1, warna = '#4d8a4f' }: { x: number; y: number; s?: number; warna?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-5 0 L-3 -52 L3 -52 L5 0 Z" fill="#7a5636" />
      <circle cx="0" cy="-78" r="34" fill={warna} stroke={GARIS} strokeWidth="2" />
      <circle cx="-26" cy="-58" r="24" fill={warna} stroke={GARIS} strokeWidth="2" />
      <circle cx="26" cy="-58" r="24" fill={warna} stroke={GARIS} strokeWidth="2" />
      <circle cx="-12" cy="-86" r="7" fill="rgba(255,255,255,0.28)" />
      <circle cx="14" cy="-66" r="5" fill="#f2b705" opacity="0.85" />
      <circle cx="-24" cy="-52" r="5" fill="#e76f51" opacity="0.85" />
    </g>
  )
}

function Bak({ x, y, warna, s = 1 }: { x: number; y: number; warna: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-15 -34 L15 -34 L12 0 L-12 0 Z" fill={warna} stroke={GARIS} strokeWidth="2" />
      <rect x="-17" y="-41" width="34" height="9" rx="4" fill={warna} stroke={GARIS} strokeWidth="2" />
      <path d="M-9 -26 L9 -26 M-8 -16 L8 -16" stroke="rgba(255,255,255,0.55)" strokeWidth="3" strokeLinecap="round" />
    </g>
  )
}

function BakLima({ x, y, s = 0.82 }: { x: number; y: number; s?: number }) {
  const warna = ['#4d8a4f', '#3b7ea1', '#c98a2e', '#7a7a7a', '#a13b3b']
  return (
    <g>
      {warna.map((w, i) => (
        <Bak key={w} x={x + i * 38 * s} y={y} warna={w} s={s} />
      ))}
    </g>
  )
}

function GedungSekolah({ x = 200, y = 392, s = 1, malam = false }: { x?: number; y?: number; s?: number; malam?: boolean }) {
  const dinding = malam ? '#33506e' : '#fdf3d8'
  const atap = malam ? '#16324f' : '#a13b3b'
  const jendela = malam ? '#ffe89a' : '#bfe3f2'
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-128" y="-168" width="256" height="168" rx="8" fill={dinding} stroke={GARIS} strokeWidth="2.5" />
      <path d="M-142 -168 L0 -222 L142 -168 Z" fill={atap} stroke={GARIS} strokeWidth="2.5" />
      <rect x="-66" y="-196" width="132" height="24" rx="6" fill="#16324f" />
      <text x="0" y="-179" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fdf6e3" fontFamily="inherit">
        SEKOLAH HIJAU
      </text>
      {[-96, -58, 58, 96].map((jx) =>
        [-138, -92].map((jy) => (
          <g key={`${jx}-${jy}`}>
            <rect x={jx - 15} y={jy} width="30" height="34" rx="4" fill={jendela} stroke={GARIS} strokeWidth="2" />
            <path d={`M${jx} ${jy} L${jx} ${jy + 34} M${jx - 15} ${jy + 17} L${jx + 15} ${jy + 17}`} stroke={GARIS} strokeWidth="1.6" />
          </g>
        )),
      )}
      <rect x="-24" y="-66" width="48" height="66" rx="6" fill={malam ? '#1e4468' : '#2e7fa8'} stroke={GARIS} strokeWidth="2.5" />
      <circle cx="14" cy="-34" r="3.5" fill="#f2b705" />
      <path d="M-128 -46 L128 -46" stroke={malam ? '#26455f' : '#e4cf9e'} strokeWidth="6" />
    </g>
  )
}

function RumahKecil({ x, y, s = 1, dinding = '#f7e3bd', atap = '#a13b3b' }: { x: number; y: number; s?: number; dinding?: string; atap?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-52" y="-84" width="104" height="84" rx="6" fill={dinding} stroke={GARIS} strokeWidth="2.5" />
      <path d="M-62 -84 L0 -128 L62 -84 Z" fill={atap} stroke={GARIS} strokeWidth="2.5" />
      <rect x="-14" y="-46" width="28" height="46" rx="4" fill="#7a5636" stroke={GARIS} strokeWidth="2" />
      <rect x="-42" y="-68" width="24" height="24" rx="3" fill="#bfe3f2" stroke={GARIS} strokeWidth="2" />
      <rect x="20" y="-68" width="24" height="24" rx="3" fill="#ffe9a8" stroke={GARIS} strokeWidth="2" />
      <path d="M-52 -20 L52 -20" stroke="rgba(62,45,28,0.22)" strokeWidth="5" />
    </g>
  )
}

function Tanah({ warnaAtas = '#7fae6d', warnaBawah = '#4d7a52', jalan = true }: { warnaAtas?: string; warnaBawah?: string; jalan?: boolean }) {
  return (
    <g>
      <rect x="0" y="408" width="400" height="232" fill={warnaBawah} />
      <path d="M0 408 Q110 384 220 402 Q320 418 400 398 L400 452 Q280 470 150 456 Q60 448 0 460 Z" fill={warnaAtas} />
      {jalan && <path d="M168 640 L188 452 L214 452 L248 640 Z" fill="#e8dcc0" opacity="0.92" />}
      {jalan && <path d="M196 640 L199 452 M222 640 L210 452" stroke="rgba(122,86,54,0.35)" strokeWidth="4" />}
      {[28, 74, 330, 372].map((x) => (
        <path key={x} d={`M${x} 470 q4 -18 10 -22 M${x + 10} 472 q-2 -16 -9 -21`} stroke="#3f6d46" strokeWidth="4" fill="none" strokeLinecap="round" />
      ))}
      {[52, 120, 300, 356].map((x, i) => (
        <circle key={x} cx={x} cy={492 + (i % 2) * 26} r="5" fill={i % 2 ? '#f2b705' : '#e76f51'} opacity="0.9" />
      ))}
    </g>
  )
}

function Langit({ malam = false, mendung = false }: { malam?: boolean; mendung?: boolean }) {
  return (
    <g>
      <rect x="0" y="0" width="400" height="640" fill={malam ? '#12283f' : mendung ? '#8fb4c9' : '#8fd0ee'} />
      <rect x="0" y="0" width="400" height="640" fill={malam ? 'rgba(22,50,79,0.35)' : 'rgba(255,255,255,0.14)'} />
      {malam ? (
        <g>
          <circle cx="332" cy="84" r="30" fill="#fdf6e3" />
          <circle cx="320" cy="76" r="26" fill="#12283f" opacity="0.9" />
          {[
            [42, 60], [96, 110], [150, 52], [214, 92], [268, 48], [356, 150], [66, 176], [300, 196],
          ].map(([x, y]) => (
            <path key={`${x}-${y}`} d={`M${x} ${y - 7} L${x + 2} ${y - 2} L${x + 7} ${y} L${x + 2} ${y + 2} L${x} ${y + 7} L${x - 2} ${y + 2} L${x - 7} ${y} L${x - 2} ${y - 2} Z`} fill="#ffe89a" />
          ))}
        </g>
      ) : (
        <g>
          <circle cx="336" cy="82" r="34" fill="#ffe89a" />
          <circle cx="336" cy="82" r="46" fill="rgba(242,183,5,0.25)" />
        </g>
      )}
      <Awan x={84} y={86} s={0.95} gelap={mendung || malam} />
      <Awan x={268} y={142} s={0.72} gelap={mendung || malam} />
      <Awan x={118} y={196} s={0.58} gelap={mendung || malam} />
      {/* Lapisan tengah: bukit, siluet gedung, dan pohon jauh supaya
          tengah sampul tidak kosong di HP. */}
      <path d="M0 430 Q70 356 150 398 Q230 438 310 392 Q360 364 400 392 L400 430 Z" fill={malam ? 'rgba(30,68,104,0.75)' : 'rgba(127,176,105,0.55)'} />
      <g fill={malam ? 'rgba(38,69,95,0.9)' : 'rgba(70,97,122,0.38)'}>
        <rect x="18" y="330" width="34" height="92" rx="4" />
        <rect x="58" y="306" width="26" height="116" rx="4" />
        <rect x="318" y="318" width="30" height="104" rx="4" />
        <rect x="354" y="342" width="28" height="80" rx="4" />
      </g>
      <g fill={malam ? 'rgba(255,232,154,0.85)' : 'rgba(255,255,255,0.65)'}>
        {[28, 66, 328, 362].map((x) => [348, 374, 400].map((y) => <rect key={`${x}-${y}`} x={x} y={y} width="9" height="11" rx="2" />))}
      </g>
      <Pohon x={104} y={438} s={0.62} warna={malam ? '#2f5d46' : '#5d9a63'} />
      <Pohon x={298} y={438} s={0.58} warna={malam ? '#2f5d46' : '#5d9a63'} />
      <path d="M150 286 q10 -9 20 0 q10 -9 20 0 M216 262 q8 -8 16 0 q8 -8 16 0" stroke={malam ? 'rgba(253,246,227,0.7)' : 'rgba(22,50,79,0.55)'} strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </g>
  )
}

function Papan({ x, y, teks, lebar = 132, warna = '#16324f' }: { x: number; y: number; teks: string; lebar?: number; warna?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-4" y="0" width="8" height="64" fill="#7a5636" />
      <rect x={-lebar / 2} y="-44" width={lebar} height="46" rx="9" fill={warna} stroke="rgba(255,255,255,0.65)" strokeWidth="2.5" />
      <text x="0" y="-16" textAnchor="middle" fontSize={teks.length > 12 ? 15 : 18} fontWeight="800" fill="#fdf6e3" fontFamily="inherit">
        {teks}
      </text>
    </g>
  )
}

function Adegan({ jenis }: { jenis: JenisSampul }) {
  switch (jenis) {
    case 'gerbang':
      return (
        <g>
          <Langit mendung />
          <GedungSekolah x={200} y={402} s={0.82} />
          <Pohon x={36} y={430} s={1.05} />
          <Pohon x={366} y={430} s={1.05} />
          <Tanah warnaAtas="#7d97ab" warnaBawah="#55707f" />
          <g>
            <rect x="52" y="300" width="34" height="150" rx="8" fill="#839958" stroke={GARIS} strokeWidth="2.5" />
            <rect x="314" y="300" width="34" height="150" rx="8" fill="#839958" stroke={GARIS} strokeWidth="2.5" />
            <circle cx="69" cy="292" r="17" fill="#f2b705" stroke={GARIS} strokeWidth="2.5" />
            <circle cx="331" cy="292" r="17" fill="#f2b705" stroke={GARIS} strokeWidth="2.5" />
            <path d="M52 322 Q200 272 348 322 L348 352 Q200 304 52 352 Z" fill="#16324f" stroke={GARIS} strokeWidth="2.5" />
            <text x="200" y="334" textAnchor="middle" fontSize="21" fontWeight="800" fill="#fdf6e3" fontFamily="inherit">GERBANG SEKOLAH</text>
            {[104, 140, 176, 212, 248, 284].map((x) => (
              <path key={x} d={`M${x} 352 L${x} 442`} stroke="#33506e" strokeWidth="7" strokeLinecap="round" />
            ))}
            <ellipse cx="200" cy="500" rx="138" ry="34" fill="rgba(126,200,232,0.72)" />
            <ellipse cx="200" cy="492" rx="92" ry="20" fill="rgba(255,255,255,0.35)" />
            {[92, 150, 238, 306].map((x, i) => (
              <ellipse key={x} cx={x} cy={486 + i * 10} rx={26 - i * 3} ry="7" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="3" />
            ))}
          </g>
        </g>
      )
    case 'kantin':
      return (
        <g>
          <Langit />
          <GedungSekolah x={200} y={390} s={0.72} />
          <Tanah warnaAtas="#d9c49a" warnaBawah="#a9855a" />
          {[70, 200, 330].map((x, i) => (
            <g key={x} transform={`translate(${x} 438)`}>
              <path d="M-62 -92 L62 -92 L48 -128 L-48 -128 Z" fill={i === 1 ? '#2e7fa8' : '#e76f51'} stroke={GARIS} strokeWidth="2.5" />
              <path d="M-62 -92 L-38 -92 L-44 -128 L-48 -128 Z M-12 -92 L12 -92 L10 -128 L-10 -128 Z M38 -92 L62 -92 L48 -128 L44 -128 Z" fill="rgba(255,255,255,0.75)" />
              <rect x="-56" y="-88" width="112" height="62" rx="7" fill="#fdf3d8" stroke={GARIS} strokeWidth="2.5" />
              <rect x="-62" y="-34" width="124" height="14" rx="5" fill="#7a5636" />
              {[-34, 0, 34].map((jx) => (
                <g key={jx}>
                  <rect x={jx - 11} y="-76" width="22" height="28" rx="5" fill={jx === 0 ? '#f2b705' : '#bfe3f2'} stroke={GARIS} strokeWidth="2" />
                  <circle cx={jx} cy="-84" r="7" fill="#e76f51" />
                </g>
              ))}
            </g>
          ))}
          <BakLima x={104} y={548} s={0.9} />
          <Pohon x={28} y={452} s={0.9} />
          <Pohon x={376} y={452} s={0.9} />
        </g>
      )
    case 'maggot':
      return (
        <g>
          <Langit />
          <Pohon x={42} y={438} s={1.2} />
          <Pohon x={362} y={438} s={1.15} />
          <Tanah />
          <g transform="translate(200 438)">
            <path d="M-118 -118 L118 -118 L92 -164 L-92 -164 Z" fill="#4d8a4f" stroke={GARIS} strokeWidth="2.5" />
            <rect x="-104" y="-116" width="208" height="104" rx="9" fill="#fdf3d8" stroke={GARIS} strokeWidth="2.5" />
            <text x="0" y="-132" textAnchor="middle" fontSize="20" fontWeight="800" fill="#fdf6e3" fontFamily="inherit">POS MAGGOT</text>
            {[-66, 0, 66].map((x, i) => (
              <g key={x} transform={`translate(${x} -8)`}>
                <path d="M-27 -48 L27 -48 L21 0 L-21 0 Z" fill={i === 1 ? '#839958' : '#2e7fa8'} stroke={GARIS} strokeWidth="2.5" />
                <ellipse cx="0" cy="-50" rx="28" ry="9" fill="#6b4e2e" />
                {[-14, 0, 14].map((dx) => (
                  <ellipse key={dx} cx={dx} cy="-54" rx="8" ry="5" fill="#f7e8b0" stroke={GARIS} />
                ))}
              </g>
            ))}
          </g>
          <Papan x={76} y={486} teks="SISA ORGANIK" lebar={126} warna="#4d8a4f" />
          <Bak x={332} y={536} warna="#4d8a4f" s={1.15} />
          {[96, 140, 276, 318].map((x, i) => (
            <path key={x} d={`M${x} ${500 + i * 12} q14 -18 28 -6 q-14 14 -28 6`} fill="#7fb069" stroke={GARIS} />
          ))}
        </g>
      )
    case 'kebun':
      return (
        <g>
          <Langit />
          <GedungSekolah x={288} y={388} s={0.52} />
          <Pohon x={48} y={442} s={1.25} />
          <Tanah warnaAtas="#8fbf74" warnaBawah="#557c46" jalan={false} />
          {[0, 1, 2].map((r) => (
            <g key={r} transform={`translate(0 ${452 + r * 54})`}>
              <path d="M18 34 L382 34 L364 0 L36 0 Z" fill="#7a5636" stroke={GARIS} strokeWidth="2" />
              <path d="M42 24 L358 24 M58 12 L342 12" stroke="#5d4028" strokeWidth="5" strokeLinecap="round" />
              {[70, 132, 200, 268, 330].map((x, i) => (
                <g key={x} transform={`translate(${x} 8)`}>
                  <path d="M0 0 C-2 -18 -14 -24 -24 -22 C-16 -8 -6 -2 0 0 C6 -2 16 -8 24 -22 C14 -24 2 -18 0 0" fill={i % 2 ? '#7fb069' : '#4d8a4f'} stroke={GARIS} />
                  <circle cx="0" cy="-18" r="6" fill={i % 2 ? '#f2b705' : '#e76f51'} />
                </g>
              ))}
            </g>
          ))}
          <Papan x={200} y={296} teks="KEBUN SEKOLAH" lebar={158} warna="#4d8a4f" />
          <g transform="translate(300 486) scale(0.85)">
            <path d="M-24 -28 L24 -28 L18 18 L-18 18 Z" fill="#2e7fa8" stroke={GARIS} strokeWidth="2.5" />
            <path d="M24 -20 L52 -42 M-24 -18 C-44 -34 -34 -52 -18 -46" stroke="#2e7fa8" strokeWidth="8" fill="none" strokeLinecap="round" />
          </g>
        </g>
      )
    case 'air':
      return (
        <g>
          <Langit />
          <GedungSekolah x={128} y={398} s={0.6} />
          <Tanah warnaAtas="#9fc7a8" warnaBawah="#5d8a72" />
          <g transform="translate(266 438)">
            <path d="M-58 -238 L58 -238 L48 -142 L-48 -142 Z" fill="#2e7fa8" stroke={GARIS} strokeWidth="3" />
            <ellipse cx="0" cy="-238" rx="58" ry="15" fill="#57a8c9" stroke={GARIS} strokeWidth="2.5" />
            <text x="0" y="-188" textAnchor="middle" fontSize="19" fontWeight="800" fill="#fdf6e3" fontFamily="inherit">TOREN</text>
            <path d="M-42 -142 L-58 0 M42 -142 L58 0 M-50 -72 L50 -72" stroke="#33506e" strokeWidth="9" strokeLinecap="round" />
            <path d="M0 -142 L0 -54 Q0 -34 -28 -34 L-72 -34" stroke="#33506e" strokeWidth="11" fill="none" strokeLinecap="round" />
            <path d="M-86 -34 L-58 -34 L-64 -8 L-80 -8 Z" fill="#93a9b5" stroke={GARIS} strokeWidth="2.5" />
            {[0, 1, 2].map((i) => (
              <path key={i} d={`M-72 ${14 + i * 30} q10 14 0 24 q-10 -10 0 -24`} fill="#57c4e8" stroke="#2e7fa8" strokeWidth="2" />
            ))}
          </g>
          <ellipse cx="198" cy="548" rx="104" ry="26" fill="rgba(87,196,232,0.55)" />
          <Papan x={200} y={292} teks="HEMAT AIR" lebar={124} warna="#2e7fa8" />
          <Pohon x={334} y={448} s={0.9} />
        </g>
      )
    case 'lampu':
      return (
        <g>
          <Langit malam />
          <GedungSekolah x={200} y={414} s={0.92} malam />
          <Tanah warnaAtas="#33506e" warnaBawah="#1e3448" />
          {[56, 344].map((x) => (
            <g key={x} transform={`translate(${x} 548)`}>
              <path d="M0 0 L0 -132" stroke="#93a9b5" strokeWidth="8" strokeLinecap="round" />
              <circle cx="0" cy="-146" r="20" fill="#ffe89a" />
              <circle cx="0" cy="-146" r="38" fill="rgba(255,232,154,0.24)" />
              <path d="M-24 -166 Q0 -184 24 -166 L18 -150 L-18 -150 Z" fill="#16324f" stroke={GARIS} strokeWidth="2" />
            </g>
          ))}
          <path d="M120 640 L200 452 L286 640 Z" fill="rgba(255,232,154,0.16)" />
          <Pohon x={28} y={452} s={1} warna="#2f5d46" />
          <Pohon x={374} y={452} s={1} warna="#2f5d46" />
        </g>
      )
    case 'penilaian':
      return (
        <g>
          <Langit />
          <GedungSekolah x={200} y={406} s={0.94} />
          <Pohon x={34} y={446} s={1.1} />
          <Pohon x={368} y={446} s={1.1} />
          <Tanah />
          <path d="M28 190 Q200 240 372 190" stroke="#16324f" strokeWidth="4" fill="none" />
          {['#4d8a4f', '#f2b705', '#e76f51', '#2e7fa8', '#a13b3b', '#839958'].map((w, i) => (
            <path key={w} d={`M${52 + i * 54} ${202 + Math.sin(i) * 8} L${78 + i * 54} ${208 + Math.sin(i + 1) * 8} L${65 + i * 54} ${240 + Math.sin(i) * 8} Z`} fill={w} stroke={GARIS} />
          ))}
          <BakLima x={104} y={550} s={0.92} />
          <Papan x={200} y={292} teks="ADIWIYATA" lebar={140} warna="#4d8a4f" />
        </g>
      )
    case 'pensi':
      return (
        <g>
          <Langit />
          <Tanah warnaAtas="#7fae6d" warnaBawah="#4d6353" jalan={false} />
          <g transform="translate(200 446)">
            <rect x="-150" y="-196" width="300" height="196" rx="12" fill="#16324f" stroke={GARIS} strokeWidth="3" />
            <path d="M-150 -196 L-104 -196 L-118 0 L-150 0 Z M150 -196 L104 -196 L118 0 L150 0 Z" fill="#a13b3b" />
            <path d="M-104 -196 Q0 -160 104 -196 L104 -168 Q0 -136 -104 -168 Z" fill="#c44b4b" />
            <text x="0" y="-116" textAnchor="middle" fontSize="30" fontWeight="800" fill="#ffe89a" fontFamily="inherit">PENSI</text>
            <text x="0" y="-86" textAnchor="middle" fontSize="17" fontWeight="800" fill="#fdf6e3" fontFamily="inherit">TANPA GUNUNG SAMPAH</text>
            {[-72, -36, 0, 36, 72].map((x, i) => (
              <circle key={x} cx={x} cy="-48" r="10" fill={['#f2b705', '#57c4e8', '#e76f51', '#7fb069', '#f2b705'][i]} />
            ))}
            <rect x="-164" y="-20" width="328" height="20" rx="6" fill="#7a5636" />
          </g>
          {[-1, 1].map((s) => (
            <g key={s} transform={`translate(${200 + s * 164} 520)`}>
              <rect x="-24" y="-74" width="48" height="74" rx="7" fill="#26301f" stroke={GARIS} strokeWidth="2.5" />
              <circle cx="0" cy="-48" r="15" fill="#57c4e8" />
              <circle cx="0" cy="-16" r="10" fill="#f2b705" />
            </g>
          ))}
          <BakLima x={104} y={584} s={0.78} />
        </g>
      )
    case 'bank-sampah':
      return (
        <g>
          <Langit />
          <GedungSekolah x={318} y={392} s={0.56} />
          <Pohon x={40} y={444} s={1.05} />
          <Tanah warnaAtas="#d9c49a" warnaBawah="#8a9a68" />
          <g transform="translate(176 446)">
            <path d="M-118 -132 L118 -132 L92 -176 L-92 -176 Z" fill="#4d8a4f" stroke={GARIS} strokeWidth="2.5" />
            <rect x="-106" y="-130" width="212" height="118" rx="9" fill="#fdf3d8" stroke={GARIS} strokeWidth="2.5" />
            <text x="0" y="-146" textAnchor="middle" fontSize="21" fontWeight="800" fill="#fdf6e3" fontFamily="inherit">BANK SAMPAH</text>
            <rect x="-82" y="-104" width="164" height="58" rx="7" fill="#bfe3f2" stroke={GARIS} strokeWidth="2.5" />
            <path d="M0 -104 L0 -46 M-82 -75 L82 -75" stroke={GARIS} strokeWidth="2" />
            <rect x="-92" y="-42" width="184" height="16" rx="6" fill="#7a5636" />
            <g transform="translate(52 -24)">
              <rect x="-30" y="-8" width="60" height="18" rx="5" fill="#93a9b5" stroke={GARIS} strokeWidth="2" />
              <path d="M0 -8 L0 -42 M-24 -42 L24 -42" stroke="#33506e" strokeWidth="5" strokeLinecap="round" />
              <circle cx="0" cy="-48" r="10" fill="#f2b705" stroke={GARIS} strokeWidth="2" />
            </g>
          </g>
          {[66, 306].map((x, i) => (
            <g key={x} transform={`translate(${x} 548)`}>
              <path d="M-30 0 C-38 -42 -20 -66 0 -66 C20 -66 38 -42 30 0 Z" fill={i ? '#c98a2e' : '#839958'} stroke={GARIS} strokeWidth="2.5" />
              <path d="M-18 -58 Q0 -46 18 -58" stroke={GARIS} strokeWidth="4" fill="none" />
            </g>
          ))}
          <BakLima x={116} y={590} s={0.72} />
        </g>
      )
    case 'gang':
      return (
        <g>
          <Langit />
          <RumahKecil x={62} y={430} s={1.18} dinding="#f7e3bd" atap="#a13b3b" />
          <RumahKecil x={338} y={430} s={1.18} dinding="#dcedc8" atap="#2e7fa8" />
          <RumahKecil x={128} y={404} s={0.82} dinding="#ffe0b2" atap="#c98a2e" />
          <RumahKecil x={274} y={404} s={0.82} dinding="#f8bbd0" atap="#7a4a6e" />
          <Tanah warnaAtas="#cbb98f" warnaBawah="#8a7a5a" />
          <path d="M142 640 L182 430 L220 430 L268 640 Z" fill="#e8dcc0" />
          <path d="M196 640 L199 430 M224 640 L212 430" stroke="rgba(122,86,54,0.35)" strokeWidth="4" />
          <path d="M24 286 Q200 338 376 286" stroke="#33506e" strokeWidth="3.5" fill="none" />
          {['#e76f51', '#f2b705', '#2e7fa8', '#4d8a4f', '#a13b3b'].map((w, i) => (
            <rect key={w} x={76 + i * 52} y={300 + Math.sin(i * 1.4) * 10} width="30" height="38" rx="4" fill={w} opacity="0.92" stroke={GARIS} />
          ))}
          <BakLima x={104} y={566} s={0.86} />
          <Pohon x={368} y={500} s={0.82} />
          <Pohon x={30} y={510} s={0.78} />
        </g>
      )
    case 'warung':
      return (
        <g>
          <Langit />
          <RumahKecil x={52} y={424} s={0.95} />
          <Pohon x={360} y={446} s={1.05} />
          <Tanah warnaAtas="#d9c49a" warnaBawah="#8a9a68" />
          <g transform="translate(200 448)">
            <path d="M-132 -126 L132 -126 L104 -176 L-104 -176 Z" fill="#e76f51" stroke={GARIS} strokeWidth="2.5" />
            <path d="M-132 -126 L-88 -126 L-100 -176 L-104 -176 Z M-44 -126 L0 -126 L0 -176 L-34 -176 Z M44 -126 L88 -126 L100 -176 L68 -176 Z" fill="rgba(255,255,255,0.78)" />
            <rect x="-116" y="-124" width="232" height="112" rx="9" fill="#fdf3d8" stroke={GARIS} strokeWidth="2.5" />
            <rect x="-76" y="-112" width="152" height="34" rx="8" fill="#16324f" />
            <text x="0" y="-88" textAnchor="middle" fontSize="21" fontWeight="800" fill="#fdf6e3" fontFamily="inherit">WARUNG BU SARI</text>
            {[-78, -40, 0, 40, 78].map((x, i) => (
              <g key={x} transform={`translate(${x} -18)`}>
                <rect x="-14" y="-44" width="28" height="44" rx="7" fill={['#f2b705', '#57c4e8', '#7fb069', '#e76f51', '#c98a2e'][i]} stroke={GARIS} strokeWidth="2" />
                <rect x="-9" y="-54" width="18" height="11" rx="4" fill="#7a5636" />
              </g>
            ))}
            <rect x="-126" y="-14" width="252" height="16" rx="6" fill="#7a5636" />
          </g>
          <Bak x={72} y={556} warna="#3b7ea1" s={1.05} />
          <Bak x={328} y={556} warna="#4d8a4f" s={1.05} />
        </g>
      )
    case 'dapur':
      return (
        <g>
          <rect x="0" y="0" width="400" height="640" fill="#f3dfba" />
          <rect x="0" y="0" width="400" height="640" fill="#f8ecd2" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={i} d={`M0 ${92 + i * 58} L400 ${92 + i * 58}`} stroke="rgba(169,133,90,0.28)" strokeWidth="3" />
          ))}
          <g transform="translate(88 196)">
            <rect x="-58" y="-76" width="116" height="132" rx="10" fill="#bfe3f2" stroke="#a9855a" strokeWidth="8" />
            <path d="M0 -76 L0 56 M-58 -10 L58 -10" stroke="#a9855a" strokeWidth="7" />
            <circle cx="30" cy="-44" r="17" fill="#ffe89a" />
            <path d="M-58 42 Q-20 8 12 34 Q38 52 58 34 L58 56 L-58 56 Z" fill="#7fb069" />
          </g>
          <g transform="translate(292 178)">
            <rect x="-76" y="-62" width="152" height="104" rx="9" fill="#839958" stroke={GARIS} strokeWidth="2.5" />
            <path d="M0 -62 L0 42 M-76 -10 L76 -10" stroke={GARIS} strokeWidth="3" />
            {[-38, 38].map((x) => [-36, 16].map((y) => <circle key={`${x}-${y}`} cx={x + (x < 0 ? 24 : -24)} cy={y} r="5" fill="#f2b705" />))}
          </g>
          <g transform="translate(200 330)">
            <rect x="-150" y="18" width="300" height="12" rx="5" fill="#a9855a" stroke={GARIS} strokeWidth="2" />
            {[-112, -66, -20, 28, 76, 118].map((x, i) => (
              <g key={x} transform={`translate(${x} 18)`}>
                <rect x="-15" y={-44 - (i % 3) * 8} width="30" height={44 + (i % 3) * 8} rx="7" fill={['#e76f51', '#f2b705', '#57c4e8', '#7fb069', '#c98a2e', '#ef6c9c'][i]} stroke={GARIS} strokeWidth="2" />
                <rect x="-9" y={-54 - (i % 3) * 8} width="18" height="11" rx="4" fill="#7a5636" />
              </g>
            ))}
            <path d="M-132 74 L132 74" stroke="rgba(169,133,90,0.4)" strokeWidth="4" strokeLinecap="round" strokeDasharray="3 12" />
          </g>
          <rect x="0" y="408" width="400" height="232" fill="#a9855a" />
          <path d="M0 408 L400 408 L400 452 L0 452 Z" fill="#c9a877" />
          <g transform="translate(104 500)">
            <rect x="-78" y="-52" width="156" height="72" rx="10" fill="#93a9b5" stroke={GARIS} strokeWidth="2.5" />
            <rect x="-62" y="-38" width="124" height="42" rx="8" fill="#bfe3f2" stroke={GARIS} strokeWidth="2" />
            <path d="M0 -52 L0 -88 Q0 -104 24 -104 L48 -104" stroke="#33506e" strokeWidth="10" fill="none" strokeLinecap="round" />
            <path d="M48 -96 q9 13 0 22 q-9 -9 0 -22" fill="#57c4e8" />
          </g>
          <g transform="translate(300 500)">
            <rect x="-72" y="-48" width="144" height="68" rx="9" fill="#37474f" stroke={GARIS} strokeWidth="2.5" />
            {[-36, 36].map((x) => (
              <g key={x}>
                <circle cx={x} cy="-24" r="19" fill="#26301f" stroke="#93a9b5" strokeWidth="4" />
                <circle cx={x} cy="-24" r="8" fill="#e76f51" opacity="0.85" />
              </g>
            ))}
            <path d="M-48 -62 Q0 -86 48 -62 L42 -48 L-42 -48 Z" fill="#c98a2e" stroke={GARIS} strokeWidth="2.5" />
          </g>
          <BakLima x={104} y={600} s={0.72} />
        </g>
      )
    case 'hoaks':
      return (
        <g>
          <rect x="0" y="0" width="400" height="640" fill="#dcebf5" />
          <rect x="0" y="408" width="400" height="232" fill="#8a9a68" />
          <g transform="translate(200 300)">
            <rect x="-154" y="-142" width="308" height="196" rx="12" fill="#2f5d46" stroke="#7a5636" strokeWidth="10" />
            <text x="0" y="-96" textAnchor="middle" fontSize="25" fontWeight="800" fill="#fdf6e3" fontFamily="inherit">CEK FAKTA DULU</text>
            <path d="M-112 -62 L72 -62 M-112 -28 L112 -28 M-112 6 L42 6" stroke="rgba(253,246,227,0.75)" strokeWidth="7" strokeLinecap="round" />
            <circle cx="104" cy="18" r="25" fill="none" stroke="#f2b705" strokeWidth="8" />
            <path d="M122 36 L146 60" stroke="#f2b705" strokeWidth="10" strokeLinecap="round" />
          </g>
          <g transform="translate(82 500) rotate(-8)">
            <rect x="-38" y="-76" width="76" height="132" rx="14" fill="#16324f" stroke={GARIS} strokeWidth="3" />
            <rect x="-29" y="-58" width="58" height="88" rx="7" fill="#eaf4fb" />
            <rect x="-21" y="-46" width="42" height="18" rx="8" fill="#bfe3f2" />
            <rect x="-21" y="-18" width="34" height="18" rx="8" fill="#dcedc8" />
            <circle cx="0" cy="42" r="7" fill="#f2b705" />
          </g>
          <g transform="translate(318 492) rotate(7)">
            <path d="M-58 -42 Q0 -66 58 -42 L58 28 Q0 50 -58 28 Z" fill="#ffffff" stroke={GARIS} strokeWidth="2.5" />
            <path d="M-38 -18 L38 -18 M-38 4 L22 4" stroke="#93a9b5" strokeWidth="7" strokeLinecap="round" />
            <path d="M-18 42 L-30 70 L8 48" fill="#ffffff" stroke={GARIS} strokeWidth="2.5" />
          </g>
          <Pohon x={368} y={452} s={0.82} />
          <Bak x={200} y={584} warna="#3b7ea1" s={0.95} />
        </g>
      )
    case 'barang-berbahaya':
      return (
        <g>
          <Langit />
          <GedungSekolah x={200} y={392} s={0.7} />
          <Tanah warnaAtas="#cbb98f" warnaBawah="#7d8a72" />
          <g transform="translate(200 452)">
            <rect x="-132" y="-150" width="264" height="150" rx="11" fill="#fdf3d8" stroke={GARIS} strokeWidth="3" />
            {[0, 1, 2].map((r) => (
              <rect key={r} x="-132" y={-102 + r * 50} width="264" height="10" fill="#7a5636" />
            ))}
            <g transform="translate(-84 -104)">
              <rect x="-18" y="-34" width="36" height="58" rx="7" fill="#f2b705" stroke={GARIS} strokeWidth="2.5" />
              <rect x="-8" y="-44" width="16" height="11" rx="3" fill="#37474f" />
              <path d="M4 -26 L-8 2 L2 2 L-5 20 L14 -8 L3 -8 Z" fill="#16324f" />
            </g>
            <g transform="translate(0 -104)">
              <circle cx="0" cy="-22" r="27" fill="#ffe89a" stroke={GARIS} strokeWidth="2.5" />
              <path d="M-12 2 L12 2 L8 24 L-8 24 Z" fill="#93a9b5" stroke={GARIS} strokeWidth="2" />
              <path d="M-12 -24 Q0 -38 12 -24" stroke="#c98a2e" strokeWidth="4" fill="none" />
            </g>
            <g transform="translate(84 -104)">
              <rect x="-17" y="-42" width="34" height="66" rx="9" fill="#e76f51" stroke={GARIS} strokeWidth="2.5" />
              <rect x="-11" y="-56" width="22" height="15" rx="4" fill="#37474f" />
              <path d="M-17 -16 L17 -16" stroke="#fdf6e3" strokeWidth="8" />
            </g>
            {[-84, 0, 84].map((x, i) => (
              <g key={x} transform={`translate(${x} -4)`}>
                <rect x="-24" y="-34" width="48" height="34" rx="7" fill={['#a13b3b', '#7a7a7a', '#2e7fa8'][i]} stroke={GARIS} strokeWidth="2.5" />
                <path d="M-24 -17 L24 -17" stroke="rgba(255,255,255,0.65)" strokeWidth="5" />
              </g>
            ))}
          </g>
          <g transform="translate(200 330)">
            <path d="M0 -42 L42 34 L-42 34 Z" fill="#f2b705" stroke="#8a5a00" strokeWidth="5" strokeLinejoin="round" />
            <text x="0" y="24" textAnchor="middle" fontSize="42" fontWeight="900" fill="#16324f" fontFamily="inherit">!</text>
          </g>
          <Bak x={72} y={562} warna="#a13b3b" s={1.15} />
          <Bak x={328} y={562} warna="#a13b3b" s={1.15} />
        </g>
      )
    case 'perjalanan-botol':
      return (
        <g>
          <Langit />
          <Pohon x={42} y={442} s={1.15} />
          <Pohon x={362} y={442} s={1.1} />
          <Tanah warnaAtas="#8fbf74" warnaBawah="#4d7a72" jalan={false} />
          <path d="M-20 560 C90 500 70 452 170 452 C270 452 250 536 420 500 L420 640 L-20 640 Z" fill="#57a8c9" opacity="0.88" />
          <path d="M-20 566 C90 508 76 466 170 466 C262 466 252 540 420 506" stroke="rgba(255,255,255,0.65)" strokeWidth="6" fill="none" />
          <path d="M54 640 C120 540 250 560 330 452" stroke="#e8dcc0" strokeWidth="30" fill="none" strokeLinecap="round" opacity="0.92" />
          <g transform="translate(200 392) rotate(14)">
            <rect x="-30" y="-66" width="60" height="118" rx="22" fill="#bfe3f2" stroke="#2e7fa8" strokeWidth="4" />
            <rect x="-15" y="-92" width="30" height="30" rx="7" fill="#2e7fa8" />
            <rect x="-30" y="-24" width="60" height="38" fill="#f2b705" opacity="0.92" />
            <path d="M-18 -52 L-18 34" stroke="rgba(255,255,255,0.8)" strokeWidth="8" strokeLinecap="round" />
          </g>
          <BakLima x={104} y={574} s={0.82} />
          <Papan x={312} y={470} teks="DAUR ULANG" lebar={128} warna="#2e7fa8" />
        </g>
      )
  }
}

export function LatarSampul({ jenis }: { jenis: JenisSampul }) {
  return (
    <div className="mb-sampul-latar" aria-hidden="true">
      <svg viewBox="0 0 400 640" preserveAspectRatio="xMidYMid slice" focusable="false">
        <Adegan jenis={jenis} />
        <rect x="0" y="0" width="400" height="250" fill="rgba(10,34,54,0.34)" />
        <rect x="0" y="500" width="400" height="140" fill="rgba(10,34,54,0.16)" />
      </svg>
    </div>
  )
}
