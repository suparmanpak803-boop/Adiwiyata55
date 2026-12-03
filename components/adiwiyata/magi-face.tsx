// Wajah Magi (maskot tunas) untuk avatar header kotak chat "Tanya Magi"
// (3 Des 2026). Potongan wajah dari SVG Magi melayang
// (components/adiwiyata/magi-melayang.tsx): hanya kepala + daun + mata +
// pipi + mulut normal — tanpa kaki, lengan, bayangan, dan tanpa varian
// mood lain. viewBox dipotong ke area wajah saja supaya terisi penuh di
// lingkaran avatar 40px. Semua id di <defs> berawalan mgc- (bukan mgm2-)
// supaya tidak bentrok dengan Magi melayang saat keduanya tampil
// bersamaan di satu halaman. Animasi (kedip berkala + mengambang halus)
// diatur dari CSS kelas mgc-* di app/globals.css, bukan dari class mgm2-*;
// wajah tetap statis bila prefers-reduced-motion.
// Tanpa emoji. Statis kecuali mood: 'normal' (mata bulat) atau 'happy'
// (mata ^ ^ seperti mood senang Magi) saat Magi sedang menjawab.
export function MagiFace({ mood = 'normal' }: { mood?: 'normal' | 'happy' }) {
  return (
    <svg
      className="mgc-face"
      viewBox="55 60 290 290"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <path
          id="mgc-bp"
          d="M200 112C290 112 352 172 352 252C352 330 290 372 200 372C110 372 48 330 48 252C48 172 110 112 200 112Z"
        />
        <radialGradient id="mgc-body" cx="40%" cy="30%" r="80%">
          <stop offset="0" stopColor="#FFFDF7" />
          <stop offset=".6" stopColor="#FFF1D9" />
          <stop offset="1" stopColor="#FFE0B5" />
        </radialGradient>
        <linearGradient id="mgc-leaf-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#C6F3D3" />
          <stop offset="1" stopColor="#7DD9A3" />
        </linearGradient>
        <linearGradient id="mgc-leaf-b" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B9EFC9" />
          <stop offset="1" stopColor="#5FC98C" />
        </linearGradient>
        <radialGradient id="mgc-cheek">
          <stop offset="0" stopColor="#FF8FA9" stopOpacity=".85" />
          <stop offset="1" stopColor="#FF8FA9" stopOpacity="0" />
        </radialGradient>
        <clipPath id="mgc-mc">
          <path d="M178 258Q200 292 222 258Q200 266 178 258Z" />
        </clipPath>
      </defs>
      <g className="mgc-ambang">
        <use href="#mgc-bp" fill="url(#mgc-body)" stroke="#EFCB9F" strokeWidth="4" />
        <path d="M150 128C128 190 128 300 150 362" fill="none" stroke="#F6DDB6" strokeWidth="5" strokeLinecap="round" opacity=".7" />
        <path d="M250 128C272 190 272 300 250 362" fill="none" stroke="#F6DDB6" strokeWidth="5" strokeLinecap="round" opacity=".7" />
        <ellipse cx="124" cy="166" rx="34" ry="16" fill="#fff" opacity=".6" transform="rotate(-32 124 166)" />
        <path d="M200 118V88" stroke="#4FB57C" strokeWidth="7" strokeLinecap="round" fill="none" />
        <path d="M200 100C176 72 130 74 118 100C146 116 184 116 200 100Z" fill="url(#mgc-leaf-a)" stroke="#4FB57C" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M200 100C224 72 270 74 282 100C254 116 216 116 200 100Z" fill="url(#mgc-leaf-b)" stroke="#4FB57C" strokeWidth="3.5" strokeLinejoin="round" />

        <ellipse cx="108" cy="262" rx="30" ry="19" fill="url(#mgc-cheek)" />
        <ellipse cx="292" cy="262" rx="30" ry="19" fill="url(#mgc-cheek)" />

        {mood === 'happy' ? (
          <g fill="none" stroke="#3A2E4F" strokeWidth="9" strokeLinecap="round">
            <path d="M126 238Q152 204 178 238" />
            <path d="M222 238Q248 204 274 238" />
          </g>
        ) : (
          <g>
            <g className="mgc-mata">
              <ellipse cx="152" cy="228" rx="27" ry="31" fill="#3A2E4F" />
              <ellipse cx="152" cy="238" rx="19" ry="17" fill="#6A57A0" opacity=".45" />
              <circle cx="142" cy="215" r="10.5" fill="#fff" />
              <circle cx="166" cy="244" r="5.5" fill="#fff" />
            </g>
            <g className="mgc-mata">
              <ellipse cx="248" cy="228" rx="27" ry="31" fill="#3A2E4F" />
              <ellipse cx="248" cy="238" rx="19" ry="17" fill="#6A57A0" opacity=".45" />
              <circle cx="238" cy="215" r="10.5" fill="#fff" />
              <circle cx="262" cy="244" r="5.5" fill="#fff" />
            </g>
          </g>
        )}

        <path d="M178 258Q200 292 222 258Q200 266 178 258Z" fill="#C24A66" stroke="#C24A66" strokeWidth="4" strokeLinejoin="round" />
        <ellipse cx="200" cy="274" rx="10" ry="6" fill="#FF8FA6" clipPath="url(#mgc-mc)" />
      </g>
    </svg>
  )
}
