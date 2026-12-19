// Avatar SVG chibi detail untuk panel Ruang Ganti — porting model
// pratinjau yang disetujui pengguna (ruang-ganti-pratinjau): kepala
// besar ciri khas chibi, garis tepi tipis hangat, mata/alis lembut,
// bibir siswa senyum sederhana satu garis (bibir lembut hanya siswi),
// rambut + hijab siswi sampai dada, hijab tidak full (ramping
// mengikuti bahu, berhenti di dada atas), helai depan merapat ke wajah
// menyambung rapi ke poni, latar rambut belakang sewarna, topi OSIS
// menutupi kepala penuh, sepatu dua membulat terpisah.
// Urutan lapisan mengikuti katalog-aksesori.json: belakang, rambut
// belakang, badan, pinggang, leher, depan, bahu, wajah, rambut depan,
// kepala. Topi/helm menyembunyikan rambut atas saja (rambut samping
// tetap keluar) dan duduk di atas hijab.

import {
  gayaGambarPenampilan,
  normalisasiPenampilan,
  SET_BONUS,
  SLOT_AKSESORIS,
  type SetBonus,
} from './content/penampilan'
import type { JenisKelamin, Penampilan } from './types'

const GARIS = '#5a4632'

function gelap(hex: string, f = 0.82): string {
  const n = parseInt(hex.slice(1), 16)
  return `rgb(${Math.round(((n >> 16) & 255) * f)},${Math.round(((n >> 8) & 255) * f)},${Math.round((n & 255) * f)})`
}
function terang(hex: string, f = 1.35): string {
  const n = parseInt(hex.slice(1), 16)
  const c = (v: number) => Math.min(255, Math.round(v * f))
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`
}

interface LapisanRambut {
  atas: string
  samping: string
  belakang: string
}

function lapisanRambut(gaya: string, r: string): LapisanRambut {
  const kilau = `<path d="M66 28 C84 15 116 15 134 29" stroke="${terang(r, 1.65)}" stroke-width="5" fill="none" opacity="0.85"/>`
  const cap = `<path d="M100 8 C62 8 46 34 47 66 C58 44 76 34 100 34 C124 34 142 44 153 66 C154 34 138 8 100 8 Z" fill="${r}"/>${kilau}`
  const belakangPanjang = `<path d="M100 6 C58 6 42 38 44 78 C45 112 44 140 48 160 C62 169 138 169 152 160 C156 140 155 112 156 78 C158 38 142 6 100 6 Z" fill="${r}"/>`
  const helai = `<path d="M50 48 C44 92 46 128 54 150 C58 155 65 152 64 144 C60 108 60 78 66 52 Z" fill="${r}"/>
    <path d="M150 48 C156 92 154 128 146 150 C142 155 135 152 136 144 C140 108 140 78 134 52 Z" fill="${r}"/>
    <path d="M53 76 C51 104 52 126 56 142 M147 76 C149 104 148 126 144 142" stroke="${terang(r, 1.55)}" stroke-width="3" fill="none" opacity="0.65" stroke-linecap="round"/>`
  switch (gaya) {
    case 'belah-samping':
      return { atas: cap + `<path d="M50 58 C66 34 104 26 150 44 C118 34 82 40 62 62 Z" fill="${gelap(r, 0.85)}"/>`, samping: '', belakang: '' }
    case 'belah-tengah':
      return {
        atas: `<path d="M100 8 C62 8 46 34 47 66 C58 42 78 32 97 34 C99 26 101 26 103 34 C122 32 142 42 153 66 C154 34 138 8 100 8 Z" fill="${r}"/>${kilau}`,
        samping: '',
        belakang: '',
      }
    case 'spiky':
      return { atas: `<path d="M48 62 L54 26 L70 44 L80 12 L96 38 L108 8 L120 38 L136 16 L142 44 L154 30 L152 62 C124 44 76 44 48 62 Z" fill="${r}"/>`, samping: '', belakang: '' }
    case 'keriting':
      return {
        atas:
          (
            [
              [62, 40, 17],
              [84, 26, 19],
              [108, 24, 19],
              [132, 36, 17],
              [50, 58, 14],
              [150, 58, 14],
              [100, 40, 20],
            ] as const
          )
            .map(([x, y, rad]) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${r}"/>`)
            .join('') + kilau,
        samping: '',
        belakang: '',
      }
    case 'pompadour':
      return { atas: `<path d="M48 64 C44 20 70 2 100 2 C130 2 156 20 152 64 C126 46 74 46 48 64 Z" fill="${r}"/>${kilau}`, samping: '', belakang: '' }
    case 'cepak':
      return { atas: `<path d="M48 58 C50 22 150 22 152 58 C124 42 76 42 48 58 Z" fill="${r}"/>`, samping: '', belakang: '' }
    case 'mohawk':
      return { atas: `<path d="M86 58 C84 22 92 2 100 0 C108 2 116 22 114 58 C106 50 94 50 86 58 Z" fill="${r}"/>`, samping: '', belakang: '' }
    case 'undercut':
      return {
        atas: `<path d="M52 58 C52 18 78 6 104 8 C136 10 152 26 150 58 C122 42 80 42 52 58 Z" fill="${r}"/>
          <path d="M48 58 L52 58 L52 78 L48 74 Z M148 58 L152 58 L152 74 L148 78 Z" fill="${r}" opacity="0.45"/>${kilau}`,
        samping: '',
        belakang: '',
      }
    case 'quiff':
      return { atas: cap + `<path d="M62 44 C66 14 96 2 122 8 C142 13 150 28 146 44 C120 30 88 32 62 44 Z" fill="${r}"/>`, samping: '', belakang: '' }
    case 'botak':
      return { atas: `<ellipse cx="82" cy="30" rx="17" ry="8" fill="rgba(255,255,255,0.55)" transform="rotate(-18 82 30)"/>`, samping: '', belakang: '' }
    case 'panjang':
      return { atas: cap, samping: helai, belakang: belakangPanjang }
    case 'sebahu':
      return {
        atas: cap,
        samping: `<path d="M50 48 C45 84 47 112 54 128 C59 132 65 129 64 122 C60 96 60 74 66 52 Z" fill="${r}"/>
          <path d="M150 48 C155 84 153 112 146 128 C141 132 135 129 136 122 C140 96 140 74 134 52 Z" fill="${r}"/>`,
        belakang: `<path d="M100 6 C58 6 42 38 44 74 C45 100 45 120 50 134 C64 141 136 141 150 134 C155 120 155 100 156 74 C158 38 142 6 100 6 Z" fill="${r}"/>`,
      }
    case 'bob':
      return {
        atas: `<path d="M100 6 C56 6 42 38 44 78 C45 104 52 120 66 124 L68 88 C60 70 66 44 100 40 C134 44 140 70 132 88 L134 124 C148 120 155 104 156 78 C158 38 144 6 100 6 Z" fill="${r}"/>${kilau}`,
        samping: '',
        belakang: '',
      }
    case 'poni':
      return {
        atas: `<path d="M100 8 C60 8 45 36 46 70 L154 70 C155 36 140 8 100 8 Z" fill="${r}"/>
          <path d="M46 62 L154 62 L154 72 C120 64 80 64 46 72 Z" fill="${r}"/>${kilau}`,
        samping: helai,
        belakang: belakangPanjang,
      }
    case 'bergelombang':
      return {
        atas: cap,
        samping: [0, 1, 2]
          .map((i) => `<circle cx="50" cy="${76 + i * 26}" r="13" fill="${r}"/><circle cx="150" cy="${76 + i * 26}" r="13" fill="${r}"/>`)
          .join(''),
        belakang: belakangPanjang,
      }
    case 'kepang':
      return {
        atas: cap,
        samping:
          `<path d="M50 48 C45 84 47 110 54 126 C59 130 65 127 64 120 C60 94 60 72 66 52 Z" fill="${r}"/>` +
          [0, 1, 2, 3]
            .map(
              (i) =>
                `<ellipse cx="${152 + (i % 2 ? 6 : -6)}" cy="${76 + i * 22}" rx="11" ry="14" fill="${r}" transform="rotate(${i % 2 ? 24 : -24} ${152 + (i % 2 ? 6 : -6)} ${76 + i * 22})"/>`,
            )
            .join('') +
          `<circle cx="152" cy="168" r="6" fill="#e91e63"/>`,
        belakang: belakangPanjang,
      }
    case 'kuncir':
      return {
        atas: cap,
        samping: `<path d="M142 34 C168 52 172 104 158 148 C150 158 140 150 142 132 C144 96 138 62 128 44 Z" fill="${r}"/>
          <circle cx="140" cy="36" r="8" fill="#e91e63"/>`,
        belakang: '',
      }
    case 'kuncir-dua':
      return {
        atas: cap,
        samping: `<path d="M58 34 C32 52 28 104 42 148 C50 158 60 150 58 132 C56 96 62 62 72 44 Z" fill="${r}"/>
          <path d="M142 34 C168 52 172 104 158 148 C150 158 140 150 142 132 C144 96 138 62 128 44 Z" fill="${r}"/>
          <circle cx="60" cy="36" r="8" fill="#e91e63"/><circle cx="140" cy="36" r="8" fill="#e91e63"/>`,
        belakang: '',
      }
    case 'sanggul':
      return {
        atas: cap + `<circle cx="100" cy="2" r="17" fill="${r}"/>`,
        samping: `<path d="M50 48 C46 80 48 104 54 118 C59 122 64 119 63 112 C60 88 60 68 66 52 Z" fill="${r}"/>
          <path d="M150 48 C154 80 152 104 146 118 C141 122 136 119 137 112 C140 88 140 68 134 52 Z" fill="${r}"/>`,
        belakang: '',
      }
    default:
      // 'rapi' dan gaya tak dikenal.
      return {
        atas: `<path d="M100 8 C62 8 46 34 47 66 C58 44 68 37 80 39 C88 32 95 37 100 33 C105 37 112 32 120 39 C132 37 142 44 153 66 C154 34 138 8 100 8 Z" fill="${r}"/>
          <path d="M47 66 C52 42 76 28 108 30 C86 35 64 46 56 68 Z" fill="${gelap(r, 0.85)}"/>${kilau}`,
        samping: '',
        belakang: '',
      }
  }
}

function mataSvg(id: string, siswi: boolean, kedip: boolean): string {
  if (kedip && (id === 'bulat' || id === 'tegas')) {
    return [-1, 1]
      .map((s) => `<path d="M${100 + s * 21 - 10} 72 q10 8 20 0" stroke="#2b1d12" stroke-width="4" fill="none" stroke-linecap="round"/>`)
      .join('')
  }
  switch (id) {
    case 'senang':
      return [-1, 1]
        .map((s) => `<path d="M${100 + s * 21 - 10} 76 q10 -13 20 0" stroke="#2b1d12" stroke-width="4.4" fill="none" stroke-linecap="round"/>`)
        .join('')
    case 'kedip':
      return `<ellipse cx="79" cy="72" rx="9.6" ry="11.4" fill="#ffffff"/><circle cx="79" cy="74" r="6.6" fill="#5d4037"/><circle cx="79" cy="74" r="3.2" fill="#1a120b"/><circle cx="76.4" cy="69.6" r="2.6" fill="#ffffff"/>
        <path d="M69.4 69.4 q9.6 -9.6 19.2 0" stroke="#2b1d12" stroke-width="3.2" fill="none" stroke-linecap="round"/>
        <path d="M111 76 q10 -13 20 0" stroke="#2b1d12" stroke-width="4.4" fill="none" stroke-linecap="round"/>`
    case 'mengantuk':
      return [-1, 1]
        .map((s) => `<path d="M${100 + s * 21 - 10} 70 q10 8 20 0" stroke="#2b1d12" stroke-width="4.4" fill="none" stroke-linecap="round"/>`)
        .join('')
    case 'tegas':
      return [-1, 1]
        .map(
          (s) => `<ellipse cx="${100 + s * 21}" cy="74" rx="9" ry="9" fill="#ffffff"/><circle cx="${100 + s * 21}" cy="75" r="5.6" fill="#5d4037"/><circle cx="${100 + s * 21}" cy="75" r="2.8" fill="#1a120b"/>
            <path d="M${100 + s * 33} 58 L${100 + s * 10} 66" stroke="#2b1d12" stroke-width="4.6" stroke-linecap="round"/>`,
        )
        .join('')
    case 'bintang':
      return [-1, 1]
        .map((s) => {
          const cx = 100 + s * 21
          let p = ''
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 5
            const rad = i % 2 ? 5.4 : 12
            p += `${(cx + Math.cos(a) * rad).toFixed(1)},${(72 + Math.sin(a) * rad).toFixed(1)} `
          }
          return `<polygon points="${p}" fill="#ffb300" stroke="#c49002" stroke-width="1.6"/>`
        })
        .join('')
    case 'hati':
      return [-1, 1]
        .map(
          (s) =>
            `<path d="M${100 + s * 21} 84 C${100 + s * 21 - 15} 70 ${100 + s * 21 - 7} 56 ${100 + s * 21} 66 C${100 + s * 21 + 7} 56 ${100 + s * 21 + 15} 70 ${100 + s * 21} 84 Z" fill="#ec407a"/>`,
        )
        .join('')
    default:
      return [-1, 1]
        .map((s) => {
          const cx = 100 + s * 21
          return `<ellipse cx="${cx}" cy="72" rx="9.6" ry="11.4" fill="#ffffff"/>
            <circle cx="${cx}" cy="74" r="6.6" fill="#5d4037"/>
            <circle cx="${cx}" cy="74" r="3.2" fill="#1a120b"/>
            <circle cx="${cx - 2.6}" cy="69.6" r="2.6" fill="#ffffff"/>
            <circle cx="${cx + 3}" cy="78" r="1.5" fill="#ffffff" opacity="0.9"/>
            <path d="M${cx - 9.6} 69.4 q9.6 -9.6 19.2 0" stroke="#2b1d12" stroke-width="3.2" fill="none" stroke-linecap="round"/>${
              siswi
                ? `<path d="M${cx + s * 10.6} 65 l${s * 5} -3.6 M${cx + s * 9} 61.6 l${s * 4} -4.6" stroke="#2b1d12" stroke-width="3" stroke-linecap="round"/>`
                : ''
            }`
        })
        .join('')
  }
}

function alisSvg(id: string, r: string): string {
  const w = gelap(r, 0.9)
  switch (id) {
    case 'tebal':
      return `<path d="M64 59 q12 -7 25 -2 M111 57 q13 -5 25 2" stroke="${w}" stroke-width="6" fill="none" stroke-linecap="round"/>`
    case 'tipis':
      return `<path d="M68 57 q10 -5 20 -2 M112 55 q10 -3 20 2" stroke="${w}" stroke-width="2" fill="none" stroke-linecap="round"/>`
    case 'melengkung':
      return `<path d="M66 60 q11 -11 22 -4 M112 56 q11 -7 22 4" stroke="${w}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`
    case 'lurus':
      return `<path d="M66 56 L88 56 M112 56 L134 56" stroke="${w}" stroke-width="3.6" stroke-linecap="round"/>`
    case 'tegas':
      return `<path d="M64 52 L89 62 M136 52 L111 62" stroke="${w}" stroke-width="4.4" stroke-linecap="round"/>`
    case 'sedih':
      return `<path d="M66 62 L88 53 M134 62 L112 53" stroke="${w}" stroke-width="3.6" stroke-linecap="round"/>`
    case 'terkejut':
      return `<path d="M66 50 q11 -7 22 -3 M112 47 q11 -4 22 3" stroke="${w}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`
    default:
      return `<path d="M66 58 q11 -6 22 -2 M112 56 q11 -4 22 2" stroke="${w}" stroke-width="3.2" fill="none" stroke-linecap="round" opacity="0.85"/>`
  }
}

function ekspresiSvg(id: string, siswi: boolean): string {
  switch (id) {
    case 'tertawa':
      return `<path d="M86 94 q14 16 28 0 q-3 16 -14 16 q-11 0 -14 -16 Z" fill="#7b1f1f"/><ellipse cx="100" cy="106" rx="7" ry="3.6" fill="#ef9a9a"/>`
    case 'datar':
      return `<path d="M90 100 L110 100" stroke="#8d5a44" stroke-width="3.4" stroke-linecap="round"/>`
    case 'kaget':
      return `<ellipse cx="100" cy="100" rx="7" ry="9" fill="#7b1f1f"/>`
    case 'sedih':
      return `<path d="M90 104 q10 -8 20 0" stroke="#8d5a44" stroke-width="3.4" fill="none" stroke-linecap="round"/>`
    case 'lidah':
      return `<path d="M88 96 q12 10 24 0" stroke="#8d5a44" stroke-width="3.4" fill="none" stroke-linecap="round"/>
        <path d="M94 102 h12 v10 a6 6 0 0 1 -12 0 Z" fill="#f48fb1"/>`
    case 'cemberut':
      return `<path d="M104 102 q7 -6 13 -1" stroke="#8d5a44" stroke-width="3.4" fill="none" stroke-linecap="round"/>`
    default:
      // Senyum: bibir lembut hanya siswi; siswa senyum sederhana satu garis.
      return siswi
        ? `<path d="M91 98 q4.5 -3.2 9 0 q4.5 -3.2 9 0 q-2.2 6.4 -9 6.4 q-6.8 0 -9 -6.4 Z" fill="#d98a7d"/>
            <path d="M91 98 q9 3.6 18 0" stroke="#b4655a" stroke-width="1.8" fill="none"/>`
        : `<path d="M90 97 q10 8 20 0" stroke="#8d5a44" stroke-width="3" fill="none" stroke-linecap="round"/>`
  }
}

function hijabSvg(model: string, warna: string): string {
  const gel = gelap(warna === '#f5f5f0' ? '#d8d8ce' : warna, 0.82)
  const muka = `M100 16 C132 16 146 40 145 70 C144 98 126 118 100 120 C74 118 56 98 55 70 C54 40 68 16 100 16 Z`
  if (model === 'pashmina') {
    return `<path d="M100 2 C60 2 45 32 46 68 C47 96 45 118 42 136 C60 150 92 158 118 156 L152 140 C155 118 153 94 154 68 C155 32 140 2 100 2 Z ${muka}" fill="${warna}" fill-rule="evenodd" stroke="rgba(38,48,31,0.18)" stroke-width="1.6"/>
      <path d="M52 96 C84 122 122 132 152 128 M58 78 C88 104 124 114 150 110" stroke="${gel}" stroke-width="3.4" fill="none"/>`
  }
  if (model === 'instan') {
    return `<path d="M100 2 C62 2 47 30 48 64 C49 90 48 112 46 128 C62 140 138 140 154 128 C152 112 151 90 152 64 C153 30 138 2 100 2 Z ${muka}" fill="${warna}" fill-rule="evenodd" stroke="rgba(38,48,31,0.18)" stroke-width="1.6"/>
      <path d="M64 128 q36 9 72 0" stroke="${gel}" stroke-width="3.4" fill="none"/>`
  }
  // Segi empat: ramping mengikuti bahu, berhenti di dada atas.
  return `<path d="M100 2 C60 2 45 32 46 68 C47 96 45 120 42 140 C56 154 78 162 100 164 C122 162 144 154 158 140 C155 120 153 96 154 68 C155 32 140 2 100 2 Z ${muka}" fill="${warna}" fill-rule="evenodd" stroke="rgba(38,48,31,0.18)" stroke-width="1.6"/>
    <path d="M54 104 C58 126 56 142 52 152 M146 104 C142 126 144 142 148 152 M74 156 q26 7 52 0" stroke="${gel}" stroke-width="3.4" fill="none"/>`
}

function hijabBelakangSvg(model: string, warna: string): string {
  const gel = gelap(warna === '#f5f5f0' ? '#d8d8ce' : warna, 0.82)
  if (model === 'pashmina') {
    // Pashmina: drape diagonal, satu sisi menjuntai lebih panjang.
    return `<path d="M100 2 C60 2 45 32 46 68 C47 96 45 118 42 136 C60 150 92 158 118 156 L152 140 C155 118 153 94 154 68 C155 32 140 2 100 2 Z" fill="${warna}" stroke="rgba(38,48,31,0.18)" stroke-width="1.6"/>
      <path d="M52 96 C84 122 122 132 152 128 M58 78 C88 104 124 114 150 110" stroke="${gel}" stroke-width="3.4" fill="none" opacity="0.8"/>`
  }
  if (model === 'instan') {
    // Instan: lebih pendek dan membulat, berhenti di bahu.
    return `<path d="M100 2 C62 2 47 30 48 64 C49 90 48 112 46 128 C62 140 138 140 154 128 C152 112 151 90 152 64 C153 30 138 2 100 2 Z" fill="${warna}" stroke="rgba(38,48,31,0.18)" stroke-width="1.6"/>
      <path d="M64 128 q36 9 72 0" stroke="${gel}" stroke-width="3.4" fill="none" opacity="0.8"/>`
  }
  // Segi empat: ramping mengikuti bahu, berhenti di dada atas.
  return `<path d="M100 2 C60 2 45 32 46 68 C47 96 45 120 42 140 C56 154 78 162 100 164 C122 162 144 154 158 140 C155 120 153 96 154 68 C155 32 140 2 100 2 Z" fill="${warna}" stroke="rgba(38,48,31,0.18)" stroke-width="1.6"/>
    <path d="M64 40 C58 84 58 124 64 152 M136 40 C142 84 142 124 136 152" stroke="${gel}" stroke-width="3.4" fill="none" opacity="0.8"/>`
}

/** Item kepala yang menyembunyikan rambut atas (rambut samping tetap). */
const TOPI_KEPALA = new Set(['topi-osis', 'peci-hitam', 'caping-petani', 'helm-sepeda'])

/** Gambar aksesoris slot depan/pinggang/leher/bahu/wajah/kepala
 * (koordinat pratinjau 200x250). */
function aksesorisSvg(id: string): string {
  switch (id) {
    case 'topi-osis':
      return `<path d="M44 54 C44 14 70 2 100 2 C130 2 156 14 156 54 L156 58 L44 58 Z" fill="#f5f5f0" stroke="rgba(38,48,31,.3)" stroke-width="2"/>
        <path d="M100 4 L100 56 M66 14 C74 30 76 44 76 56 M134 14 C126 30 124 44 124 56" stroke="rgba(38,48,31,.16)" stroke-width="2.4" fill="none"/>
        <path d="M38 56 L162 56 C171 56 173 65 164 68 L36 68 C27 65 29 56 38 56 Z" fill="#78909c"/>
        <path d="M100 18 q11 10 0 21 q-11 -11 0 -21" fill="#2e7d32"/>`
    case 'peci-hitam':
      return `<path d="M54 52 L60 14 C80 6 120 6 140 14 L146 52 C118 60 82 60 54 52 Z" fill="#212121"/>
        <path d="M56 47 C82 55 118 55 144 47" stroke="#ffd54a" stroke-width="3" fill="none"/>`
    case 'caping-petani':
      return `<path d="M100 -6 L178 46 C136 60 64 60 22 46 Z" fill="#d7b98a" stroke="#b08d57" stroke-width="2"/>
        <path d="M100 -6 L142 52 M100 -6 L58 52 M100 -6 L100 54" stroke="#b08d57" stroke-width="2.4"/>
        <path d="M56 52 q44 46 88 0" stroke="#c62828" stroke-width="3.6" fill="none"/>`
    case 'helm-sepeda':
      return `<path d="M46 56 C46 16 72 2 100 2 C128 2 154 16 154 56 L146 60 C120 50 80 50 54 60 Z" fill="#76ff03" stroke="#33691e" stroke-width="2"/>
        ${[-36, -18, 0, 18, 36].map((x) => `<rect x="${100 + x - 4}" y="16" width="8" height="26" rx="4" fill="#33691e"/>`).join('')}
        <path d="M54 60 L84 96 M146 60 L116 96" stroke="#37474f" stroke-width="3.4"/><rect x="92" y="94" width="16" height="9" rx="3" fill="#90a4ae"/>`
    case 'telinga-kucing':
      return `<path d="M52 52 C62 16 138 16 148 52" stroke="#5d4037" stroke-width="7" fill="none"/>
        <path d="M56 40 L46 4 L84 26 Z" fill="#8d6e63"/><path d="M58 34 L53 15 L76 27 Z" fill="#f8bbd0"/>
        <path d="M144 40 L154 4 L116 26 Z" fill="#8d6e63"/><path d="M142 34 L147 15 L124 27 Z" fill="#f8bbd0"/>`
    case 'telinga-kelinci':
      return `<path d="M62 40 C50 2 58 -34 72 -36 C84 -34 84 6 78 38 Z" fill="#ffffff" stroke="rgba(38,48,31,.25)"/>
        <path d="M138 40 C150 2 142 -34 128 -36 C116 -34 116 6 122 38 Z" fill="#ffffff" stroke="rgba(38,48,31,.25)"/>
        <path d="M66 32 C60 4 64 -20 71 -22 C77 -18 76 8 73 32 Z M134 32 C140 4 136 -20 129 -22 C123 -18 124 8 127 32 Z" fill="#f8bbd0"/>
        <path d="M54 50 C66 22 134 22 146 50" stroke="#b0bec5" stroke-width="6" fill="none"/>`
    case 'tanduk-rusa-berdaun':
      return `<path d="M66 40 C48 26 40 4 44 -18 M54 24 C44 20 36 10 34 -2 M60 32 C50 30 42 24 38 14" stroke="#8d6e63" stroke-width="6" fill="none" stroke-linecap="round"/>
        <path d="M134 40 C152 26 160 4 156 -18 M146 24 C156 20 164 10 166 -2 M140 32 C150 30 158 24 162 14" stroke="#8d6e63" stroke-width="6" fill="none" stroke-linecap="round"/>
        <circle cx="44" cy="-20" r="5" fill="#66bb6a"/><circle cx="156" cy="-20" r="5" fill="#66bb6a"/>
        <circle cx="30" cy="30" r="3" fill="#fff59d"/><circle cx="172" cy="44" r="3" fill="#fff59d"/>`
    case 'mahkota-daun-emas':
      return `<path d="M50 50 C62 18 138 18 150 50" stroke="#c49002" stroke-width="5" fill="none"/>
        ${[-54, -36, -18, 0, 18, 36, 54]
          .map((a) => {
            const cx = 100 + Math.sin((a * Math.PI) / 180) * 49
            const cy = 48 - Math.cos((a * Math.PI) / 180) * 25
            return `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="7" ry="13" fill="#ffd54a" stroke="#c49002" transform="rotate(${a} ${cx.toFixed(1)} ${cy.toFixed(1)})"/>`
          })
          .join('')}
        <circle cx="100" cy="38" r="7" fill="#2e7d32" stroke="#ffd54a" stroke-width="2.6"/>`
    case 'kacamata-bulat':
      return `<circle cx="79" cy="72" r="16" fill="rgba(200,230,255,.25)" stroke="#212121" stroke-width="3.6"/>
        <circle cx="121" cy="72" r="16" fill="rgba(200,230,255,.25)" stroke="#212121" stroke-width="3.6"/>
        <path d="M95 69 q5 -4 10 0 M63 66 L52 60 M137 66 L148 60" stroke="#212121" stroke-width="3.6" fill="none"/>
        <path d="M71 80 L83 62 M113 80 L125 62" stroke="rgba(255,255,255,.85)" stroke-width="3.2"/>`
    case 'kacamata-aviator':
      return `<path d="M62 62 h34 v10 c0 12 -8 20 -17 20 c-9 0 -17 -8 -17 -20 Z M104 62 h34 v10 c0 12 -8 20 -17 20 c-9 0 -17 -8 -17 -20 Z" fill="rgba(141,110,99,.55)" stroke="#c49002" stroke-width="3"/>
        <path d="M96 64 q4 -4 8 0 M62 64 L50 58 M138 64 L150 58" stroke="#c49002" stroke-width="3" fill="none"/>`
    case 'kacamata-lab':
      return `<rect x="56" y="56" width="88" height="34" rx="14" fill="rgba(200,230,255,.4)" stroke="#43a047" stroke-width="5"/>
        <path d="M56 66 L44 60 M144 66 L156 60" stroke="#43a047" stroke-width="6"/>
        <ellipse cx="82" cy="78" rx="12" ry="6" fill="rgba(255,255,255,.55)"/>`
    case 'masker-kain-daun':
      return `<path d="M68 82 C84 74 116 74 132 82 C130 102 118 114 100 115 C82 114 70 102 68 82 Z" fill="#43a047"/>
        <path d="M68 85 L54 74 M132 85 L146 74" stroke="#2e7d32" stroke-width="3.4"/>
        <path d="M84 92 q5 5 0 10 q-5 -5 0 -10 M110 90 q5 5 0 10 q-5 -5 0 -10" fill="#a5d6a7"/>`
    case 'hidung-badut':
      return `<circle cx="100" cy="88" r="11" fill="#e53935"/><circle cx="96" cy="84" r="3.6" fill="#ffffff"/>`
    case 'plester-stiker-pipi':
      return `<path d="M56 84 l16 12 M72 84 l-16 12" stroke="#ffe0b2" stroke-width="7" stroke-linecap="round"/>
        <path d="M138 78 l3.4 7 7.6 1 -5.6 5.2 1.4 7.6 -6.8 -3.8 -6.8 3.8 1.4 -7.6 -5.6 -5.2 7.6 -1 Z" fill="#ffd54a" stroke="#c49002"/>`
    case 'kumis-kucing':
      return `<path d="M40 84 L64 88 M42 94 L64 94 M44 104 L64 100 M160 84 L136 88 M158 94 L136 94 M156 104 L136 100" stroke="#5d4037" stroke-width="2.6" stroke-linecap="round"/>`
    case 'kacamata-hati':
      return `<path d="M79 90 C58 74 64 52 79 60 C94 52 100 74 79 90 Z" fill="rgba(248,187,217,.55)" stroke="#ec407a" stroke-width="4"/>
        <path d="M121 90 C100 74 106 52 121 60 C136 52 142 74 121 90 Z" fill="rgba(248,187,217,.55)" stroke="#ec407a" stroke-width="4"/>
        <path d="M96 64 q4 -4 8 0" stroke="#ec407a" stroke-width="4" fill="none"/>`
    case 'syal-hijau-adiwiyata':
      return `<path d="M66 116 C84 108 116 108 134 116 L130 130 C112 122 88 122 70 130 Z" fill="#2e7d32"/>
        <path d="M118 128 L130 128 L126 158 L114 154 Z" fill="#2e7d32"/><path d="M116 150 l10 3 M115 142 l11 3" stroke="#a5d6a7" stroke-width="2.6"/>`
    case 'hasduk-pramuka':
      return `<path d="M72 112 L128 112 L100 156 Z" fill="#ffffff"/><path d="M72 112 L100 156 L86 112 Z" fill="#c62828"/>
        <circle cx="100" cy="124" r="6" fill="#5d4037"/>`
    case 'dasi-sekolah':
      return `<path d="M92 114 L108 114 L105 152 L100 160 L95 152 Z" fill="#78909c"/><path d="M91 106 L109 106 L107 117 L93 117 Z" fill="#546e7a"/>`
    case 'kerah-pelaut':
      return `<path d="M62 114 L138 114 L146 140 L100 128 L54 140 Z" fill="#1a237e"/>
        <path d="M60 128 L100 118 L140 128 M58 134 L100 124 L142 134" stroke="#ffffff" stroke-width="2.6" fill="none"/>
        <path d="M100 128 l-12 -8 v16 Z M100 128 l12 -8 v16 Z" fill="#c62828"/><circle cx="100" cy="128" r="4.4" fill="#8e1414"/>`
    case 'kalung-liontin-daun':
      return `<path d="M78 112 q22 26 44 0" stroke="#c49002" stroke-width="2.6" fill="none"/>
        <path d="M100 132 q9 9 0 18 q-9 -9 0 -18" fill="#ffd54a" stroke="#c49002" stroke-width="2"/>`
    case 'choker-manik':
      return `<path d="M76 110 q24 12 48 0" stroke="#212121" stroke-width="4.4" fill="none"/>
        ${[-18, -9, 0, 9, 18]
          .map(
            (x, i) =>
              `<circle cx="${100 + x}" cy="${(114 + Math.cos(x / 18) * 3).toFixed(1)}" r="3.6" fill="${['#ff8a65', '#ffd54a', '#81d4fa', '#a5d6a7', '#f48fb1'][i]}"/>`,
          )
          .join('')}`
    case 'headphone-leher':
      return `<path d="M62 104 C70 134 130 134 138 104" stroke="#263238" stroke-width="8" fill="none"/>
        <rect x="48" y="92" width="22" height="32" rx="10" fill="#2e7d32"/><rect x="130" y="92" width="22" height="32" rx="10" fill="#2e7d32"/>
        <circle cx="141" cy="112" r="3.2" fill="#69f0ae"/>`
    case 'medali-juara':
      return `<path d="M82 116 L100 156 L118 116 L130 121 L100 168 L70 121 Z" fill="#2e7d32"/>
        <path d="M91 118 L100 156 L109 118 L115 120 L100 162 L85 120 Z" fill="#ffffff"/>
        <circle cx="100" cy="176" r="15" fill="#ffd54a" stroke="#c49002" stroke-width="2.8"/>
        <path d="M100 167 q7 6 0 12 q-7 -6 0 -12 M100 179 l0 6" stroke="#8d6e00" stroke-width="2.6" fill="none"/>`
    case 'burung-pleci':
      return `<ellipse cx="148" cy="112" rx="14" ry="11" fill="#9ccc65"/>
        <circle cx="158" cy="102" r="9" fill="#aed581"/><circle cx="160" cy="101" r="4.4" fill="#ffffff"/>
        <circle cx="160" cy="101" r="2.3" fill="#212121"/><path d="M167 102 l9 2.6 l-9 3.8 Z" fill="#ffb300"/>
        <path d="M137 115 q-15 5 -20 18 q13 2 23 -8 Z" fill="#7cb342"/>`
    case 'kucing-tidur':
      return `<ellipse cx="50" cy="118" rx="21" ry="12" fill="#fb8c00"/>
        <circle cx="36" cy="112" r="10.5" fill="#ffa726"/>
        <path d="M29 105 l-2.6 -9 l9 5 Z M43 104 l2.6 -9 l6.4 7.6 Z" fill="#fb8c00"/>
        <path d="M32 112 q3.6 3 7.2 0" stroke="#6d4c00" stroke-width="2.2" fill="none"/>
        <path d="M68 122 q12 10 7 25" stroke="#fb8c00" stroke-width="6" fill="none" stroke-linecap="round"/>`
    case 'beruang-mini':
      return `<circle cx="48" cy="104" r="13" fill="#a1887f"/><circle cx="38" cy="94" r="6" fill="#a1887f"/><circle cx="58" cy="94" r="6" fill="#a1887f"/>
        <ellipse cx="48" cy="124" rx="13" ry="15" fill="#a1887f"/><ellipse cx="48" cy="126" rx="7.6" ry="9" fill="#d7ccc8"/>
        <circle cx="44" cy="102" r="2" fill="#212121"/><circle cx="52" cy="102" r="2" fill="#212121"/>
        <rect x="52" y="106" width="9" height="7" rx="2" fill="#ffcc80"/>`
    case 'kupu-kupu':
      return `<ellipse cx="140" cy="96" rx="15" ry="10" fill="#64b5f6" transform="rotate(-28 140 96)"/>
        <ellipse cx="164" cy="96" rx="15" ry="10" fill="#64b5f6" transform="rotate(28 164 96)"/>
        <ellipse cx="143" cy="110" rx="11" ry="8" fill="#90caf9" transform="rotate(24 143 110)"/>
        <ellipse cx="161" cy="110" rx="11" ry="8" fill="#90caf9" transform="rotate(-24 161 110)"/>
        <rect x="149" y="88" width="6" height="26" rx="3" fill="#37474f"/>`
    case 'tote-bag-daur-ulang':
      return `<path d="M128 128 C140 108 158 108 166 128" stroke="#8d6e63" stroke-width="4" fill="none"/>
        <path d="M122 128 L172 128 L166 182 L128 182 Z" fill="#efe3c8" stroke="rgba(38,48,31,.3)"/>
        <path d="M147 140 q9 9 0 18 q-9 -9 0 -18" fill="#43a047"/>
        <text x="147" y="172" font-size="8.6" font-weight="800" fill="#5d4037" text-anchor="middle">Bawa Tas Sendiri</text>`
    case 'bibit-mini':
      return `<path d="M136 108 L164 108 L159 132 L141 132 Z" fill="#b3e5fc" opacity="0.9"/>
        <path d="M137.4 118 L162.6 118 L159 132 L141 132 Z" fill="#6d4c41"/>
        <path d="M150 108 C150 96 143 91 136 93 C138 102 144 106 150 108 C150 96 157 91 164 93 C162 102 156 106 150 108" fill="#43a047"/>`
    case 'burung-hantu-mini':
      return `<ellipse cx="148" cy="106" rx="16" ry="18" fill="#efebe9"/>
        <circle cx="142" cy="102" r="6.4" fill="#ffffff"/><circle cx="154" cy="102" r="6.4" fill="#ffffff"/>
        <circle cx="142" cy="102" r="3" fill="#212121"/><circle cx="154" cy="102" r="3" fill="#212121"/>
        <path d="M145 110 l3 4 l3 -4 Z" fill="#ffb300"/>
        <path d="M134 96 q4 -8 10 -8 M162 96 q-4 -8 -10 -8" stroke="#d7ccc8" stroke-width="4" fill="none"/>`
    case 'epaulet-emas':
      return `<path d="M52 118 C62 108 80 106 88 114 L84 128 C72 122 60 124 52 130 Z" fill="#ffd54a" stroke="#c49002"/>
        ${[0, 1, 2, 3, 4].map((i) => `<path d="M${56 + i * 7} 128 l0 12" stroke="#ffb300" stroke-width="3.4"/>`).join('')}
        <path d="M148 118 C138 108 120 106 112 114 L116 128 C128 122 140 124 148 130 Z" fill="#ffd54a" stroke="#c49002"/>
        ${[0, 1, 2, 3, 4].map((i) => `<path d="M${116 + i * 7} 128 l0 12" stroke="#ffb300" stroke-width="3.4"/>`).join('')}`
    case 'lencana-adiwiyata':
      return `<circle cx="124" cy="146" r="11" fill="#2e7d32" stroke="#ffd54a" stroke-width="2.8"/>
        <path d="M124 137 q8 8 0 17 q-8 -9 0 -17" fill="#ffffff"/>`
    case 'lencana-pahlawan-sampah':
      return `<path d="M124 132 L138 137 V152 C138 162 131 168 124 171 C117 168 110 162 110 152 V137 Z" fill="#43a047" stroke="#ffd54a" stroke-width="2.6"/>
        <path d="M124 140 a8 8 0 1 1 -7 11 M117 143 l0 8 l8 0" stroke="#ffffff" stroke-width="2.8" fill="none"/>`
    case 'lencana-streak-30':
      return `<circle cx="124" cy="148" r="14" fill="#fff8e1" stroke="#ffb300" stroke-width="3"/>
        <text x="124" y="154" font-size="14" font-weight="900" fill="#e65100" text-anchor="middle">30</text>
        <path d="M110 138 q-6 -8 2 -13 M138 138 q6 -8 -2 -13" stroke="#43a047" stroke-width="3.4" fill="none"/>`
    case 'selempang-diagonal':
      return `<path d="M122 116 L142 125 L88 182 L66 172 Z" fill="#2e7d32" stroke="#ffd54a" stroke-width="2.8"/>
        <text x="104" y="152" font-size="12" font-weight="800" fill="#ffffff" text-anchor="middle" transform="rotate(56 104 152)">Pilah Sampah</text>`
    case 'tali-id-card':
      return `<path d="M86 114 L100 156 L114 114" stroke="#2e7d32" stroke-width="5" fill="none"/>
        <rect x="86" y="156" width="28" height="38" rx="4" fill="#ffffff" stroke="rgba(38,48,31,.35)"/>
        <circle cx="100" cy="169" r="6.4" fill="#ffd9b3"/><path d="M92 184 q8 -7 16 0 v6 h-16 Z" fill="#2e7d32"/>
        <rect x="91" y="188" width="18" height="3" fill="#90a4ae"/>`
    case 'tas-dada':
      return `<path d="M70 118 L132 176 M130 118 L68 176" stroke="#37474f" stroke-width="6"/>
        <rect x="80" y="138" width="40" height="30" rx="8" fill="#263238"/>
        <path d="M84 148 h32" stroke="#90a4ae" stroke-width="3"/>
        <path d="M100 152 q6 6 0 12 q-6 -6 0 -12" fill="#66bb6a"/>`
    case 'rompi-relawan-hijau':
      return `<path d="M64 118 C80 110 120 110 136 118 C135 144 132 162 131 178 L69 178 C68 162 65 144 64 118 Z" fill="#43a047"/>
        <path d="M84 112 L100 138 L116 112 L122 118 L100 150 L78 118 Z" fill="#f5f5f0"/>
        <rect x="66" y="152" width="68" height="8" fill="#cfd8dc"/>
        <text x="100" y="146" font-size="8.2" font-weight="900" fill="#ffffff" text-anchor="middle">PETUGAS ADIWIYATA</text>`
    case 'ikat-pinggang-sekolah':
      return `<rect x="64" y="170" width="72" height="12" rx="3" fill="#212121"/>
        <rect x="89" y="171.6" width="22" height="9" rx="2" fill="none" stroke="#cfd8dc" stroke-width="2.8"/>`
    case 'tumbler-gantung':
      return `<rect x="64" y="170" width="72" height="12" rx="3" fill="#212121"/>
        <rect x="89" y="171.6" width="22" height="9" rx="2" fill="none" stroke="#cfd8dc" stroke-width="2.8"/>
        <rect x="128" y="192" width="19" height="38" rx="7" fill="#2e7d32"/>
        <rect x="130.4" y="185" width="14" height="9" rx="3.4" fill="#1b5e20"/>`
    case 'kotak-bekal-kain':
      return `<rect x="122" y="188" width="34" height="26" rx="5" fill="#ef9a9a"/>
        <path d="M122 196 h34 M122 205 h34 M133 188 v26 M145 188 v26" stroke="#ffffff" stroke-width="3"/>
        <path d="M132 188 q7 -10 14 0 q-7 5 -14 0" fill="#c62828"/>`
    case 'tas-pinggang':
      return `<rect x="64" y="170" width="72" height="10" rx="3" fill="#37474f"/>
        <rect x="78" y="178" width="44" height="24" rx="9" fill="#2e7d32"/>
        <path d="M84 188 h32" stroke="#a5d6a7" stroke-width="3"/>
        <path d="M100 192 q5 5 0 10 q-5 -5 0 -10" fill="#c8e6c9"/>`
    case 'sabuk-perkakas-kebun':
      return `<rect x="62" y="168" width="76" height="13" rx="3" fill="#6d4c41"/>
        <rect x="68" y="179" width="20" height="22" rx="3" fill="#8d6e63"/>
        <rect x="112" y="179" width="20" height="22" rx="3" fill="#8d6e63"/>
        <path d="M75 179 l4.6 -14 M82 179 l-2.4 -14" stroke="#90a4ae" stroke-width="3.4"/>`
    case 'sarung-pedang-kayu':
      return `<path d="M66 176 L44 216 L56 222 L76 184 Z" fill="#6d4c41"/>
        <rect x="66" y="162" width="10" height="20" rx="4" fill="#a1887f" transform="rotate(24 71 172)"/>`
    case 'kain-tenun-nusantara':
      return `<rect x="62" y="168" width="76" height="14" rx="3" fill="#8e24aa"/>
        ${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${70 + i * 12} 182 l6 10 l6 -10 Z" fill="#ffd54a"/>`).join('')}
        <path d="M126 182 C132 198 130 212 124 222 L112 216 C116 204 116 192 114 182 Z" fill="#8e24aa"/>`
    case 'rantai-gantungan-kunci':
      return `<path d="M128 178 q10 14 4 28" stroke="#90a4ae" stroke-width="3" fill="none"/>
        <path d="M132 206 q7 7 0 14 q-7 -7 0 -14" fill="#66bb6a"/>
        <circle cx="120" cy="214" r="6" fill="#ffd54a"/><circle cx="142" cy="220" r="6" fill="#42a5f5"/>`
    default:
      return ''
  }
}

/** Aksesoris slot Belakang: digambar di belakang badan dari depan;
 * dari belakang sebagian menimpa punggung (ransel/jubah/pedang/gitar). */
function aksesorisBelakangSvg(id: string, dariBelakang: boolean): string {
  switch (id) {
    case 'sayap-daun':
      return `<path d="M90 128 C44 92 12 102 4 142 C26 142 38 158 33 178 C54 168 76 176 90 190 Z" fill="rgba(165,214,167,.78)" stroke="#66bb6a" stroke-width="2.8"/>
        <path d="M110 128 C156 92 188 102 196 142 C174 142 162 158 167 178 C146 168 124 176 110 190 Z" fill="rgba(165,214,167,.78)" stroke="#66bb6a" stroke-width="2.8"/>`
    case 'sayap-malaikat':
      return `<path d="M90 122 C40 84 8 96 2 140 C24 138 34 152 30 172 C52 160 76 170 90 186 Z" fill="#f5f5f5" stroke="#b0bec5" stroke-width="2.6"/>
        <path d="M110 122 C160 84 192 96 198 140 C176 138 166 152 170 172 C148 160 124 170 110 186 Z" fill="#f5f5f5" stroke="#b0bec5" stroke-width="2.6"/>
        <path d="M84 140 C58 124 36 126 18 140 M116 140 C142 124 164 126 182 140" stroke="#cfd8dc" stroke-width="3" fill="none"/>`
    case 'ekor-rubah':
      return `<path d="M142 148 C186 152 206 192 194 236 C186 266 158 272 144 252 C128 226 130 174 142 148 Z" fill="#fb8c00"/>
        <path d="M194 236 C186 266 158 272 144 252 C138 242 135 228 135 212 C152 228 174 232 194 236 Z" fill="#ffffff"/>`
    case 'jubah-pahlawan':
      return `<path d="M58 116 C46 170 44 214 50 238 L150 238 C156 214 154 170 142 116 C120 106 80 106 58 116 Z" fill="#c62828"/>`
    case 'jubah-hutan':
      return `<path d="M56 110 C44 168 42 214 48 240 L152 240 C158 214 156 168 144 110 C122 100 78 100 56 110 Z" fill="#33691e"/>
        <path d="M64 130 C60 176 60 210 64 234 M136 130 C140 176 140 210 136 234" stroke="#558b2f" stroke-width="4" fill="none"/>`
    case 'ransel-daur-ulang':
      return dariBelakang
        ? `<rect x="56" y="112" width="88" height="96" rx="20" fill="#1b5e20"/>
            <rect x="74" y="132" width="52" height="54" rx="12" fill="#2e7d32"/>
            <path d="M100 144 q10 10 0 20 q-10 -10 0 -20" fill="#a5d6a7"/>
            <rect x="132" y="150" width="17" height="38" rx="7" fill="#43a047"/>`
        : `<rect x="52" y="118" width="16" height="72" rx="8" fill="#1b5e20"/>
            <rect x="132" y="118" width="16" height="72" rx="8" fill="#1b5e20"/>
            <path d="M64 122 L76 122 L76 178 L64 178 Z M124 122 L136 122 L136 178 L124 178 Z" fill="#2e7d32"/>`
    case 'pedang-kayu':
      return `<path d="M128 96 L168 176 L156 184 L118 108 Z" fill="#bcaaa4"/>
        <rect x="112" y="82" width="14" height="30" rx="6" fill="#6d4c41" transform="rotate(24 119 97)"/>
        <path d="M124 104 L160 176" stroke="#8d6e63" stroke-width="3"/>`
    case 'pedang-cahaya-hijau':
      return `<path d="M130 92 L174 182 L160 190 L118 104 Z" fill="#69f0ae" opacity="0.9"/>
        <rect x="112" y="78" width="13" height="32" rx="6" fill="#37474f" transform="rotate(24 118 94)"/>
        <circle cx="126" cy="104" r="6" fill="#00e676"/>`
    case 'gitar-akustik':
      return `<ellipse cx="128" cy="182" rx="34" ry="28" fill="#a1887f" transform="rotate(-24 128 182)"/>
        <circle cx="124" cy="180" r="11" fill="#4e342e"/>
        <rect x="140" y="104" width="13" height="66" rx="5" fill="#6d4c41" transform="rotate(24 146 137)"/>
        <path d="M112 160 q8 8 0 16 q-8 -8 0 -16" fill="#66bb6a"/>`
    default:
      return ''
  }
}

/** Versi tampak belakang sederhana untuk slot Kepala/Bahu/Pinggang:
 * tanpa logo, wajah hewan, gesper, atau tas yang menggantung di
 * depan. Null berarti gambar depan cukup sama dari belakang. */
function aksesorisTampakBelakangSvg(id: string): string | null {
  switch (id) {
    case 'topi-osis':
      return `<path d="M44 54 C44 14 70 2 100 2 C130 2 156 14 156 54 L156 58 L44 58 Z" fill="#f5f5f0" stroke="rgba(38,48,31,.3)" stroke-width="2"/>
        <path d="M100 4 L100 56 M66 14 C74 30 76 44 76 56 M134 14 C126 30 124 44 124 56" stroke="rgba(38,48,31,.16)" stroke-width="2.4" fill="none"/>
        <rect x="76" y="52" width="48" height="12" rx="5" fill="#78909c"/>
        <rect x="93" y="55" width="14" height="6" rx="3" fill="#546e7a"/>`
    case 'peci-hitam':
      return `<path d="M54 52 L60 14 C80 6 120 6 140 14 L146 52 C118 60 82 60 54 52 Z" fill="#212121"/>`
    case 'caping-petani':
      return `<path d="M100 -6 L178 46 C136 60 64 60 22 46 Z" fill="#d7b98a" stroke="#b08d57" stroke-width="2"/>
        <path d="M100 -6 L142 52 M100 -6 L58 52 M100 -6 L100 54" stroke="#b08d57" stroke-width="2.4"/>`
    case 'helm-sepeda':
      return `<path d="M46 56 C46 16 72 2 100 2 C128 2 154 16 154 56 L146 60 C120 50 80 50 54 60 Z" fill="#76ff03" stroke="#33691e" stroke-width="2"/>
        ${[-36, -18, 0, 18, 36].map((x) => `<rect x="${100 + x - 4}" y="16" width="8" height="26" rx="4" fill="#33691e"/>`).join('')}
        <rect x="82" y="50" width="36" height="8" rx="4" fill="#cfd8dc"/>`
    case 'telinga-kucing':
      return `<path d="M52 52 C62 16 138 16 148 52" stroke="#5d4037" stroke-width="7" fill="none"/>
        <path d="M56 40 L46 4 L84 26 Z" fill="#8d6e63"/>
        <path d="M144 40 L154 4 L116 26 Z" fill="#8d6e63"/>`
    case 'telinga-kelinci':
      return `<path d="M62 40 C50 2 58 -34 72 -36 C84 -34 84 6 78 38 Z" fill="#ffffff" stroke="rgba(38,48,31,.25)"/>
        <path d="M138 40 C150 2 142 -34 128 -36 C116 -34 116 6 122 38 Z" fill="#ffffff" stroke="rgba(38,48,31,.25)"/>
        <path d="M54 50 C66 22 134 22 146 50" stroke="#b0bec5" stroke-width="6" fill="none"/>`
    case 'mahkota-daun-emas':
      return `<path d="M50 50 C62 18 138 18 150 50" stroke="#c49002" stroke-width="5" fill="none"/>
        ${[-54, -36, -18, 0, 18, 36, 54]
          .map((a) => {
            const cx = 100 + Math.sin((a * Math.PI) / 180) * 49
            const cy = 48 - Math.cos((a * Math.PI) / 180) * 25
            return `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="7" ry="13" fill="#ffd54a" stroke="#c49002" transform="rotate(${a} ${cx.toFixed(1)} ${cy.toFixed(1)})"/>`
          })
          .join('')}`
    case 'burung-pleci':
      return `<ellipse cx="148" cy="112" rx="14" ry="11" fill="#9ccc65"/>
        <circle cx="158" cy="102" r="9" fill="#aed581"/>
        <path d="M137 115 q-15 5 -20 18 q13 2 23 -8 Z" fill="#7cb342"/>`
    case 'kucing-tidur':
      return `<ellipse cx="50" cy="118" rx="21" ry="12" fill="#fb8c00"/>
        <circle cx="36" cy="112" r="10.5" fill="#ffa726"/>
        <path d="M29 105 l-2.6 -9 l9 5 Z M43 104 l2.6 -9 l6.4 7.6 Z" fill="#fb8c00"/>
        <path d="M68 122 q12 10 7 25" stroke="#fb8c00" stroke-width="6" fill="none" stroke-linecap="round"/>`
    case 'beruang-mini':
      return `<circle cx="48" cy="104" r="13" fill="#a1887f"/><circle cx="38" cy="94" r="6" fill="#a1887f"/><circle cx="58" cy="94" r="6" fill="#a1887f"/>
        <ellipse cx="48" cy="124" rx="13" ry="15" fill="#a1887f"/>`
    case 'burung-hantu-mini':
      return `<ellipse cx="148" cy="106" rx="16" ry="18" fill="#efebe9"/>
        <path d="M134 96 q4 -8 10 -8 M162 96 q-4 -8 -10 -8" stroke="#d7ccc8" stroke-width="4" fill="none"/>`
    case 'tote-bag-daur-ulang':
      return `<path d="M128 128 C140 108 158 108 166 128" stroke="#8d6e63" stroke-width="4" fill="none"/>
        <path d="M122 128 L172 128 L166 182 L128 182 Z" fill="#efe3c8" stroke="rgba(38,48,31,.3)"/>`
    case 'ikat-pinggang-sekolah':
    case 'tumbler-gantung':
      return `<rect x="64" y="170" width="72" height="12" rx="3" fill="#212121"/>${
        id === 'tumbler-gantung'
          ? `<rect x="128" y="192" width="19" height="38" rx="7" fill="#2e7d32"/>
        <rect x="130.4" y="185" width="14" height="9" rx="3.4" fill="#1b5e20"/>`
          : ''
      }`
    case 'tas-pinggang':
      // Kantongnya di depan; dari belakang hanya talinya yang terlihat.
      return `<rect x="64" y="170" width="72" height="10" rx="3" fill="#37474f"/>`
    default:
      return null
  }
}

/** Set bonus yang aktif (3+ item satu tema sedang dipakai). */
export function setAktif(penampilan: Penampilan): { set: SetBonus; jumlah: number }[] {
  const dipakai = new Set(SLOT_AKSESORIS.map((s) => penampilan[s]).filter(Boolean))
  return SET_BONUS.map((set) => ({
    set,
    jumlah: set.item.filter((i) => dipakai.has(i.id)).length,
  })).filter((x) => x.jumlah >= 3)
}

let hitungGradien = 0

export interface OpsiAvatarSvg {
  /** Tampak belakang (tombol putar). */
  belakang?: boolean
  /** Mata sedang berkedip (idle). */
  kedip?: boolean
  /** Kelas CSS tambahan pada elemen svg. */
  kelas?: string
}

/** SVG avatar chibi detail utuh dari pilihan penampilan. */
export function svgAvatar(
  penampilanMentah: Penampilan,
  jenisKelamin: JenisKelamin | null,
  opsi: OpsiAvatarSvg = {},
): string {
  const p = normalisasiPenampilan(penampilanMentah, null, jenisKelamin)
  const gaya = gayaGambarPenampilan(p, jenisKelamin)
  const siswi = jenisKelamin === 'siswi'
  const belakang = opsi.belakang === true
  const kulit = gaya.kulit
  const kulitGelap = gelap(kulit, 0.88)
  const rambut = gaya.warnaRambut
  const lebar = gaya.tipeBadan === 'ramping' ? 0.88 : gaya.tipeBadan === 'berisi' ? 1.18 : 1
  const aks = gaya.aksesoris
  const id = `av${hitungGradien++}`
  const L: string[] = []

  L.push(`<ellipse cx="100" cy="240" rx="46" ry="7" fill="rgba(20,40,25,0.16)"/>`)

  // Lapisan belakang: sayap/ekor selalu di belakang badan; ransel,
  // jubah, pedang, gitar menimpa punggung saat tampak belakang.
  const belakangDiPunggung = ['ransel-daur-ulang', 'jubah-pahlawan', 'jubah-hutan', 'pedang-kayu', 'pedang-cahaya-hijau', 'gitar-akustik']
  if (aks.belakang && !(belakang && belakangDiPunggung.includes(aks.belakang))) {
    L.push(aksesorisBelakangSvg(aks.belakang, false))
  }

  const lapisan = lapisanRambut(gaya.rambut, rambut)
  if (!gaya.hijab && !belakang) L.push(lapisan.belakang)

  // Kaki + sepatu dua membulat terpisah.
  if (siswi) {
    L.push(`<rect x="80" y="198" width="15" height="30" rx="6" fill="${kulit}"/><rect x="105" y="198" width="15" height="30" rx="6" fill="${kulit}"/>
      <rect x="80" y="216" width="15" height="12" fill="#ffffff"/><rect x="105" y="216" width="15" height="12" fill="#ffffff"/>`)
  } else {
    L.push(`<path d="M${100 - 32 * lebar} 172 L${100 - 34 * lebar} 228 L94 228 L98 190 L102 190 L106 228 L${100 + 34 * lebar} 228 L${100 + 32 * lebar} 172 Z" fill="${gaya.bawah}"/>`)
  }
  for (const cx of [80, 120]) {
    L.push(`<path d="M${cx - 17} 240 C${cx - 18} 230 ${cx - 12} 225 ${cx} 225 C${cx + 12} 225 ${cx + 18} 230 ${cx + 17} 240 Z" fill="${gaya.sepatu}"/>
      <rect x="${cx - 17}" y="237" width="34" height="4.4" rx="2.2" fill="#eceff1"/>
      <ellipse cx="${cx - 6}" cy="230" rx="6" ry="2.6" fill="rgba(255,255,255,0.35)"/>`)
  }

  // Rok siswi.
  if (siswi) {
    L.push(`<path d="M${100 - 32 * lebar} 166 L${100 + 32 * lebar} 166 L${100 + 46 * lebar} 206 C${100 + 22 * lebar} 212 ${100 - 22 * lebar} 212 ${100 - 46 * lebar} 206 Z" fill="${gaya.bawah}" stroke="${GARIS}" stroke-width="1.6"/>`)
    for (const dx of [-28, -14, 0, 14, 28]) {
      L.push(`<path d="M${100 + dx * 0.74 * lebar} 172 L${100 + dx * 1.3 * lebar} 204" stroke="${gelap(gaya.bawah, 0.78)}" stroke-width="2.6" fill="none"/>`)
    }
  }

  // Lengan + tangan.
  const seragam = gaya.bajuId === 'seragam'
  const warnaLengan = seragam ? '#f7f7f2' : gaya.baju
  for (const s of [-1, 1]) {
    L.push(`<path d="M${100 + s * 34 * lebar} 124 C${100 + s * 48 * lebar} 130 ${100 + s * 50 * lebar} 156 ${100 + s * 47 * lebar} 178 L${100 + s * 33 * lebar} 182 C${100 + s * 32 * lebar} 160 ${100 + s * 31 * lebar} 140 ${100 + s * 28 * lebar} 130 Z"
      fill="${warnaLengan}" stroke="${GARIS}" stroke-width="1.6"/>`)
    L.push(`<path d="M${100 + s * 47 * lebar} 178 L${100 + s * 33 * lebar} 182 L${100 + s * 34 * lebar} 190 L${100 + s * 46 * lebar} 188 Z" fill="${seragam ? '#2e7d32' : gelap(gaya.baju, 0.8)}"/>`)
    L.push(`<circle cx="${100 + s * 40 * lebar}" cy="196" r="8" fill="${kulit}" stroke="${GARIS}" stroke-width="1.4"/>`)
  }

  // Torso.
  L.push(`<defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e6eae4"/></linearGradient></defs>`)
  L.push(`<path d="M${100 - 36 * lebar} 120 C${100 - 20 * lebar} 112 ${100 + 20 * lebar} 112 ${100 + 36 * lebar} 120
    C${100 + 35 * lebar} 144 ${100 + 32 * lebar} 160 ${100 + 31 * lebar} 176 L${100 - 31 * lebar} 176
    C${100 - 32 * lebar} 160 ${100 - 35 * lebar} 144 ${100 - 36 * lebar} 120 Z"
    fill="${seragam ? `url(#g${id})` : gaya.baju}" stroke="${GARIS}" stroke-width="1.8"/>`)

  if (!belakang) {
    // Detail pakaian non-seragam (diskalakan mengikuti lebar badan).
    const detail: string[] = []
    if (gaya.bajuId === 'kaos') {
      detail.push(`<circle cx="100" cy="146" r="11" fill="#ffffff" opacity="0.85"/><path d="M100 138 q7 7 0 15 q-7 -8 0 -15" fill="#2e7d32"/>`)
    } else if (gaya.bajuId === 'hoodie') {
      detail.push(`<path d="M78 118 C86 104 114 104 122 118 C114 126 86 126 78 118 Z" fill="#43a047"/>
        <path d="M94 124 l-3 18 M106 124 l3 18" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M82 158 h36 l-5 16 h-26 Z" fill="#43a047"/>`)
    } else if (gaya.bajuId === 'almamater') {
      detail.push(`<path d="M84 114 L100 140 L116 114 L124 120 L100 156 L76 120 Z" fill="#f5f5f0"/>
        <circle cx="122" cy="146" r="7" fill="#ffd54a" stroke="#c49002" stroke-width="1.8"/>`)
    } else if (gaya.bajuId === 'batik') {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          detail.push(`<circle cx="${80 + c * 14 + (r % 2) * 7}" cy="${132 + r * 16}" r="4.4" fill="none" stroke="#ffcc80" stroke-width="2"/>`)
        }
      }
    } else if (gaya.bajuId === 'pramuka') {
      detail.push(`<path d="M76 114 L124 114 L100 152 Z" fill="#ffffff"/><path d="M76 114 L100 152 L88 114 Z" fill="#c62828"/>
        <circle cx="100" cy="128" r="5" fill="#5d4037"/>`)
    }
    if (detail.length > 0) {
      L.push(`<g transform="translate(100 0) scale(${lebar} 1) translate(-100 0)">${detail.join('')}</g>`)
    }
    if (!gaya.tanpaDasi) {
      if (seragam) {
        for (const y of [148, 162]) L.push(`<circle cx="100" cy="${y}" r="2.6" fill="#90a4ae"/>`)
        L.push(`<path d="M${100 + 13 * lebar} 156 h17 v15 h-17 Z" fill="none" stroke="rgba(38,48,31,0.35)" stroke-width="2"/>`)
      }
      // Lencana kuning disembunyikan bila slot Depan terisi (tertutup).
      if (!aks.depan) {
        L.push(`<circle cx="${100 + 21 * lebar}" cy="146" r="7" fill="#ffd54a" stroke="#c49002" stroke-width="1.8"/>
          <circle cx="${100 + 18.6 * lebar}" cy="143.6" r="2.2" fill="#fff8e1"/>`)
      }
      L.push(`<rect x="${100 - 29 * lebar}" y="140" width="20" height="9" rx="2" fill="#37474f"/>
        <rect x="${100 - 27 * lebar}" y="143.4" width="16" height="2.6" rx="1.3" fill="#eceff1"/>`)
      L.push(`<path d="M${100 - 36 * lebar} 120 C${100 - 20 * lebar} 112 ${100 + 20 * lebar} 112 ${100 + 36 * lebar} 120 L${100 + 31 * lebar} 133 L${100 + 13 * lebar} 127 L100 142 L${100 - 13 * lebar} 127 L${100 - 31 * lebar} 133 Z" fill="${gaya.kerah}"/>`)
      // Dasi bawaan disembunyikan bila slot Leher terisi (syal menutupi dasi).
      if (!aks.leher) {
        L.push(siswi
          ? `<path d="M90 120 L100 132 L110 120 L107 154 L100 166 L93 154 Z" fill="#1e7a3c"/><path d="M93 134 L107 143 M94 146 L106 154" stroke="#ffffff" stroke-width="3.6"/><circle cx="100" cy="126" r="5.4" fill="#14532d"/>`
          : `<path d="M94 122 L106 122 L103 168 L100 176 L97 168 Z" fill="#5b6670"/><path d="M93 116 L107 116 L105 128 L95 128 Z" fill="#45505a"/>`)
      }
    }
  }

  // (Item punggung digambar setelah kepala di tampak belakang supaya
  // tidak tertutup rambut panjang siswi.)

  // Lapisan tengah: pinggang, leher, depan, bahu.
  if (aks.pinggang) L.push((belakang && aksesorisTampakBelakangSvg(aks.pinggang)) || aksesorisSvg(aks.pinggang))
  if (!belakang) {
    if (aks.leher) L.push(aksesorisSvg(aks.leher))
    if (aks.depan) L.push(aksesorisSvg(aks.depan))
  }
  if (aks.bahu) L.push((belakang && aksesorisTampakBelakangSvg(aks.bahu)) || aksesorisSvg(aks.bahu))

  // Leher + kepala besar.
  L.push(`<rect x="91" y="104" width="18" height="16" rx="6" fill="${kulitGelap}"/>`)
  if (belakang) {
    if (gaya.hijab) {
      L.push(hijabBelakangSvg(gaya.hijab.model, gaya.hijab.warna))
    } else if (gaya.rambut === 'botak') {
      L.push(`<ellipse cx="100" cy="63" rx="52" ry="50" fill="${kulit}" stroke="${GARIS}" stroke-width="1.5"/>
        <ellipse cx="82" cy="30" rx="17" ry="8" fill="rgba(255,255,255,0.55)" transform="rotate(-18 82 30)"/>`)
    } else {
      L.push(`<ellipse cx="100" cy="62" rx="54" ry="52" fill="${rambut}" stroke="${GARIS}" stroke-width="1.8"/>`)
      if (siswi && lapisan.belakang) {
        L.push(`<path d="M48 62 C45 112 50 146 58 168 L142 168 C150 146 155 112 152 62 C140 34 60 34 48 62 Z" fill="${rambut}"/>`)
      }
      if (lapisan.samping) L.push(lapisan.samping)
      L.push(`<path d="M64 36 C80 20 120 20 136 36" stroke="${terang(rambut, 1.6)}" stroke-width="5" fill="none" opacity="0.85"/>`)
    }
  } else {
    L.push(`<ellipse cx="49" cy="72" rx="6" ry="9" fill="${kulit}"/>
      <ellipse cx="151" cy="72" rx="6" ry="9" fill="${kulit}"/>`)
    L.push(`<defs><radialGradient id="k${id}" cx="0.38" cy="0.32" r="0.9">
      <stop offset="0" stop-color="${terang(kulit, 1.05)}"/><stop offset="1" stop-color="${kulit}"/></radialGradient></defs>`)
    L.push(`<ellipse cx="100" cy="63" rx="52" ry="50" fill="url(#k${id})" stroke="${GARIS}" stroke-width="1.5"/>`)
    if (gaya.mata !== 'tegas') L.push(alisSvg(gaya.alis, rambut))
    L.push(mataSvg(gaya.mata, siswi, opsi.kedip === true))
    L.push(`<path d="M101.6 82 q3.4 6 -0.8 8.8 q-2.6 1.8 -5.6 0.4" stroke="${kulitGelap}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`)
    L.push(ekspresiSvg(gaya.ekspresi, siswi))
    L.push(`<ellipse cx="64" cy="90" rx="10" ry="6" fill="rgba(255,140,125,0.32)"/>
      <ellipse cx="136" cy="90" rx="10" ry="6" fill="rgba(255,140,125,0.32)"/>`)
    if (aks.wajah) L.push(aksesorisSvg(aks.wajah))
    if (gaya.hijab) {
      L.push(hijabSvg(gaya.hijab.model, gaya.hijab.warna))
    } else {
      L.push(lapisan.samping)
      // Topi/helm menyembunyikan rambut atas saja.
      if (!(aks.kepala && TOPI_KEPALA.has(aks.kepala))) L.push(lapisan.atas)
    }
  }

  if (belakang && aks.belakang && belakangDiPunggung.includes(aks.belakang)) {
    L.push(aksesorisBelakangSvg(aks.belakang, true))
  }

  if (aks.kepala) L.push((belakang && aksesorisTampakBelakangSvg(aks.kepala)) || aksesorisSvg(aks.kepala))

  // Partikel set bonus (3+ item satu tema).
  if (setAktif(p).length > 0) {
    const bintang: [number, number, number][] = [
      [26, 60, 5],
      [176, 48, 6],
      [18, 140, 4],
      [184, 150, 5],
      [44, 8, 4],
      [160, 196, 4],
    ]
    L.push(
      `<g class="rg-partikel-set" fill="#ffd54a">${bintang
        .map(
          ([x, y, r]) =>
            `<path d="M${x} ${y - r} L${x + r * 0.32} ${y - r * 0.32} L${x + r} ${y} L${x + r * 0.32} ${y + r * 0.32} L${x} ${y + r} L${x - r * 0.32} ${y + r * 0.32} L${x - r} ${y} L${x - r * 0.32} ${y - r * 0.32} Z"/>`,
        )
        .join('')}</g>`,
    )
  }

  const skalaTinggi = gaya.tinggi === 'pendek' ? 0.94 : gaya.tinggi === 'tinggi' ? 1.05 : 1
  return `<svg viewBox="6 -8 188 260" class="${opsi.kelas ?? ''}" role="img" aria-hidden="true" focusable="false"><g transform="translate(100 244) scale(1 ${skalaTinggi}) translate(-100 -244)">${L.join('')}</g></svg>`
}
