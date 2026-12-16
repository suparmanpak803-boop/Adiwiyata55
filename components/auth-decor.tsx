// Dekorasi halaman masuk gaya login Adiwiyata (disetujui user 2 Des 2026):
// bukit hijau, bintang kuning, lima bak mini, tumbler, dan Magi di atas
// daun, ditambah 3 daun mengambang (2 Des 2026) dan sampah melayang +
// gelembung + panah daur ulang (2 Des 2026) + daun jatuh ala game
// (2 Des 2026, dari spawnDaun di lib/apa-itu-adiwiyata/partikel.ts).
// Murni hiasan: aria-hidden + pointer-events none (CSS), jadi tidak
// mengganggu fokus, klik, atau pembaca layar. Dipakai di auth-form
// (masuk/daftar) dan auth-recovery-form (lupa kata sandi). Mata Magi
// (.auth-magi-eye) berkedip lewat CSS; daun (.auth-decor-leaf)
// melayang pelan lewat CSS; daun jatuh (.auth-fall-leaf) jatuh dari
// atas layar lewat CSS.
export function AuthDecor() {
  return (
    <div className="auth-decor" aria-hidden="true">
      <div className="auth-hill" />
      <span className="auth-lily auth-lily-1" />
      <span className="auth-lily auth-lily-2" />
      <svg className="auth-lily-flower" viewBox="0 0 40 40"><g fill="#D3968C"><ellipse cx="20" cy="10" rx="6" ry="10" /><ellipse cx="10" cy="20" rx="10" ry="6" /><ellipse cx="30" cy="20" rx="10" ry="6" /><ellipse cx="20" cy="30" rx="6" ry="10" /></g><circle cx="20" cy="20" r="5" fill="#c98a2e" /></svg>
      <svg className="auth-decor-sparkles" viewBox="0 0 180 140">
        <path fill="#FBBF24" d="M60 10 L72 52 L114 64 L72 76 L60 118 L48 76 L6 64 L48 52 Z" />
        <path fill="#F59E0B" d="M140 40 L147 68 L175 75 L147 82 L140 110 L133 82 L105 75 L133 68 Z" />
        <path fill="#FBBF24" d="M30 100 L35 120 L55 125 L35 130 L30 150 L25 130 L5 125 L25 120 Z" />
      </svg>
      <svg className="auth-decor-leaf auth-decor-leaf-1" viewBox="0 0 48 48">
        <path fill="#F2B705" fillOpacity="0.65" d="M24 3 C40 11 45 27 35 40 C23 47 8 39 6 25 C4 14 12 7 24 3 Z" />
        <path d="M24 8 L21 40" stroke="#B45309" strokeOpacity="0.5" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
      <svg className="auth-decor-leaf auth-decor-leaf-2" viewBox="0 0 48 48">
        <path fill="#F59E0B" fillOpacity="0.6" d="M24 3 C40 11 45 27 35 40 C23 47 8 39 6 25 C4 14 12 7 24 3 Z" />
        <path d="M24 8 L21 40" stroke="#92400E" strokeOpacity="0.5" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
      <svg className="auth-decor-leaf auth-decor-leaf-3" viewBox="0 0 48 48">
        <path fill="#E07B39" fillOpacity="0.6" d="M24 3 C40 11 45 27 35 40 C23 47 8 39 6 25 C4 14 12 7 24 3 Z" />
        <path d="M24 8 L21 40" stroke="#9A3412" strokeOpacity="0.5" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
      {/* Sampah melayang + hiasan latar (2 Des 2026, susulan): ikon sampah
          transparan dari public/game/sampah/ + 2 daun tambahan, gelembung,
          dan panah daur ulang. Mengisi area krem di kiri-kanan kartu. */}
      <img className="auth-trash auth-trash-1 auth-trash--m" src="/game/sampah/kulit-pisang.png" alt="" draggable="false" decoding="async" />
      <img className="auth-trash auth-trash-2" src="/game/sampah/botol-plastik.png" alt="" draggable="false" decoding="async" />
      <img className="auth-trash auth-trash-3 auth-trash--m" src="/game/sampah/koran.png" alt="" draggable="false" decoding="async" />
      <img className="auth-trash auth-trash-4" src="/game/sampah/masker.png" alt="" draggable="false" decoding="async" />
      <img className="auth-trash auth-trash-5 auth-trash--m" src="/game/sampah/kaleng-minuman.png" alt="" draggable="false" decoding="async" />
      <img className="auth-trash auth-trash-6" src="/game/sampah/kantong-plastik.png" alt="" draggable="false" decoding="async" />
      <img className="auth-trash auth-trash-7" src="/game/sampah/lampu-neon.png" alt="" draggable="false" decoding="async" />
      <img className="auth-trash auth-trash-8 auth-trash--m" src="/game/sampah/baterai.png" alt="" draggable="false" decoding="async" />
      <img className="auth-trash auth-trash-9" src="/game/sampah/kardus.png" alt="" draggable="false" decoding="async" />
      <img className="auth-trash auth-trash-10" src="/game/sampah/sisa-nasi.png" alt="" draggable="false" decoding="async" />
      <svg className="auth-decor-leaf auth-decor-leaf-4" viewBox="0 0 48 48">
        <path fill="#C96F3B" fillOpacity="0.65" d="M24 3 C40 11 45 27 35 40 C23 47 8 39 6 25 C4 14 12 7 24 3 Z" />
        <path d="M24 8 L21 40" stroke="#7C2D12" strokeOpacity="0.5" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
      <svg className="auth-decor-leaf auth-decor-leaf-5" viewBox="0 0 48 48">
        <path fill="#F59E0B" fillOpacity="0.6" d="M24 3 C40 11 45 27 35 40 C23 47 8 39 6 25 C4 14 12 7 24 3 Z" />
        <path d="M24 8 L21 40" stroke="#92400E" strokeOpacity="0.5" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
      <span className="auth-decor-bubble auth-decor-bubble-1" />
      <span className="auth-decor-bubble auth-decor-bubble-2" />
      <span className="auth-decor-bubble auth-decor-bubble-3" />
      <span className="auth-decor-bubble auth-decor-bubble-4" />
      <svg className="auth-decor-recycle auth-decor-recycle-1" viewBox="0 0 48 48">
        <defs><marker id="auth-arrow-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#4d8a4f" /></marker></defs>
        <path d="M24 6 A18 18 0 0 1 41 22" fill="none" stroke="#4d8a4f" strokeOpacity="0.55" strokeWidth="3.5" strokeLinecap="round" markerEnd="url(#auth-arrow-a)" />
        <path d="M24 42 A18 18 0 0 1 7 26" fill="none" stroke="#4d8a4f" strokeOpacity="0.55" strokeWidth="3.5" strokeLinecap="round" markerEnd="url(#auth-arrow-a)" />
      </svg>
      <svg className="auth-decor-recycle auth-decor-recycle-2" viewBox="0 0 48 48">
        <defs><marker id="auth-arrow-b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#2E7D32" /></marker></defs>
        <path d="M24 6 A18 18 0 0 1 41 22" fill="none" stroke="#2E7D32" strokeOpacity="0.55" strokeWidth="3.5" strokeLinecap="round" markerEnd="url(#auth-arrow-b)" />
        <path d="M24 42 A18 18 0 0 1 7 26" fill="none" stroke="#2E7D32" strokeOpacity="0.55" strokeWidth="3.5" strokeLinecap="round" markerEnd="url(#auth-arrow-b)" />
      </svg>
      <svg className="auth-decor-bins" viewBox="0 0 230 110">
        <g>
          <rect x="8" y="45" width="26" height="55" rx="8" fill="#3b7ea1" />
          <rect x="12" y="38" width="18" height="10" rx="4" fill="#2c6280" />
          <rect x="18" y="18" width="6" height="22" rx="3" fill="#F2B705" />
        </g>
        <g>
          <rect x="44" y="55" width="30" height="45" rx="6" fill="#4d8a4f" />
          <rect x="42" y="50" width="34" height="9" rx="4" fill="#3c6e3e" />
          <rect x="80" y="55" width="30" height="45" rx="6" fill="#3b7ea1" />
          <rect x="78" y="50" width="34" height="9" rx="4" fill="#2c6280" />
          <rect x="116" y="55" width="30" height="45" rx="6" fill="#c98a2e" />
          <rect x="114" y="50" width="34" height="9" rx="4" fill="#a06e22" />
          <rect x="152" y="55" width="30" height="45" rx="6" fill="#a13b3b" />
          <rect x="150" y="50" width="34" height="9" rx="4" fill="#7e2e2e" />
          <rect x="188" y="55" width="30" height="45" rx="6" fill="#7a7a7a" />
          <rect x="186" y="50" width="34" height="9" rx="4" fill="#5f5f5f" />
        </g>
        <path fill="#F2B705" d="M60 40 q14 -18 30 -8 q-6 18 -30 8z" />
        <path fill="#E07B39" d="M170 38 q16 -14 28 -2 q-8 14 -28 2z" />
      </svg>
      <svg className="auth-decor-magi" viewBox="0 0 190 110">
        <path fill="#2E7D32" d="M10 100 q80 -30 170 -6 q-80 26 -170 6z" />
        <g>
          <ellipse cx="95" cy="72" rx="42" ry="22" fill="#FFF7E6" />
          <path d="M60 60 q6 12 0 24 M80 56 q6 16 0 32 M100 56 q6 16 0 32 M120 58 q6 14 0 28" stroke="#E8D9B0" strokeWidth="3" fill="none" />
          <circle className="auth-magi-eye" cx="128" cy="62" r="4" fill="#14532D" />
          <circle className="auth-magi-eye" cx="140" cy="66" r="4" fill="#14532D" />
          <path d="M128 76 q8 7 16 0" stroke="#14532D" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
        <path fill="#F59E0B" d="M150 44 q18 -16 30 -4 q-8 16 -30 4z" />
      </svg>
      {/* Daun jatuh ala game (2 Des 2026): adaptasi CSS dari spawnDaun di
          lib/apa-itu-adiwiyata/partikel.ts — jatuh pelan dari atas, hanyut
          + putar pelan, warna musim gugur kuning/oren (3 Des 2026, dulu
          hijau), memudar di akhir.
          Span luar = jatuh (translateY), SVG dalam = goyang + putar.
          10 daun di desktop, 4 di antaranya (--m) tampil di HP. */}
      <span className="auth-fall-leaf auth-fall-leaf-1 auth-fall-leaf--m"><svg viewBox="0 0 48 48"><path fill="#F2B705" fillOpacity="0.7" d="M24 3 C40 11 45 27 35 40 C23 47 8 39 6 25 C4 14 12 7 24 3 Z" /><path d="M24 8 L21 40" stroke="#B45309" strokeOpacity="0.5" strokeWidth="2" fill="none" strokeLinecap="round" /></svg></span>
      <span className="auth-fall-leaf auth-fall-leaf-2"><svg viewBox="0 0 48 48"><path fill="#F59E0B" fillOpacity="0.7" d="M24 3 C40 11 45 27 35 40 C23 47 8 39 6 25 C4 14 12 7 24 3 Z" /><path d="M24 8 L21 40" stroke="#92400E" strokeOpacity="0.5" strokeWidth="2" fill="none" strokeLinecap="round" /></svg></span>
      <span className="auth-fall-leaf auth-fall-leaf-3 auth-fall-leaf--m"><svg viewBox="0 0 48 48"><path fill="#E07B39" fillOpacity="0.7" d="M24 3 C40 11 45 27 35 40 C23 47 8 39 6 25 C4 14 12 7 24 3 Z" /><path d="M24 8 L21 40" stroke="#9A3412" strokeOpacity="0.5" strokeWidth="2" fill="none" strokeLinecap="round" /></svg></span>
      <span className="auth-fall-leaf auth-fall-leaf-4"><svg viewBox="0 0 48 48"><path fill="#C96F3B" fillOpacity="0.7" d="M24 3 C40 11 45 27 35 40 C23 47 8 39 6 25 C4 14 12 7 24 3 Z" /><path d="M24 8 L21 40" stroke="#7C2D12" strokeOpacity="0.5" strokeWidth="2" fill="none" strokeLinecap="round" /></svg></span>
      <span className="auth-fall-leaf auth-fall-leaf-5"><svg viewBox="0 0 48 48"><path fill="#F59E0B" fillOpacity="0.7" d="M24 3 C40 11 45 27 35 40 C23 47 8 39 6 25 C4 14 12 7 24 3 Z" /><path d="M24 8 L21 40" stroke="#92400E" strokeOpacity="0.5" strokeWidth="2" fill="none" strokeLinecap="round" /></svg></span>
      <span className="auth-fall-leaf auth-fall-leaf-6 auth-fall-leaf--m"><svg viewBox="0 0 48 48"><path fill="#F2B705" fillOpacity="0.7" d="M24 3 C40 11 45 27 35 40 C23 47 8 39 6 25 C4 14 12 7 24 3 Z" /><path d="M24 8 L21 40" stroke="#B45309" strokeOpacity="0.5" strokeWidth="2" fill="none" strokeLinecap="round" /></svg></span>
      <span className="auth-fall-leaf auth-fall-leaf-7"><svg viewBox="0 0 48 48"><path fill="#E07B39" fillOpacity="0.7" d="M24 3 C40 11 45 27 35 40 C23 47 8 39 6 25 C4 14 12 7 24 3 Z" /><path d="M24 8 L21 40" stroke="#9A3412" strokeOpacity="0.5" strokeWidth="2" fill="none" strokeLinecap="round" /></svg></span>
      <span className="auth-fall-leaf auth-fall-leaf-8"><svg viewBox="0 0 48 48"><path fill="#C96F3B" fillOpacity="0.7" d="M24 3 C40 11 45 27 35 40 C23 47 8 39 6 25 C4 14 12 7 24 3 Z" /><path d="M24 8 L21 40" stroke="#7C2D12" strokeOpacity="0.5" strokeWidth="2" fill="none" strokeLinecap="round" /></svg></span>
      <span className="auth-fall-leaf auth-fall-leaf-9 auth-fall-leaf--m"><svg viewBox="0 0 48 48"><path fill="#F59E0B" fillOpacity="0.7" d="M24 3 C40 11 45 27 35 40 C23 47 8 39 6 25 C4 14 12 7 24 3 Z" /><path d="M24 8 L21 40" stroke="#92400E" strokeOpacity="0.5" strokeWidth="2" fill="none" strokeLinecap="round" /></svg></span>
      <span className="auth-fall-leaf auth-fall-leaf-10"><svg viewBox="0 0 48 48"><path fill="#F2B705" fillOpacity="0.7" d="M24 3 C40 11 45 27 35 40 C23 47 8 39 6 25 C4 14 12 7 24 3 Z" /><path d="M24 8 L21 40" stroke="#B45309" strokeOpacity="0.5" strokeWidth="2" fill="none" strokeLinecap="round" /></svg></span>
    </div>
  )
}
