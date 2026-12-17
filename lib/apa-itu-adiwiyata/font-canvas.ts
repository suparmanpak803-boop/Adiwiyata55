// Font label canvas game: memakai Fredoka/Nunito yang dimuat layout
// lewat next/font (variabel --font-game-display / --font-game-sans di
// elemen html), bukan system-ui, supaya label peta/Rumah/layar awal
// satu keluarga dengan pil HTML dan judul adegan (audit visual S2).
// Nama keluarga hasil next/font ber-hash, jadi dibaca dari variabel CSS
// sekali lalu disimpan; fallback nama font + system-ui bila variabel
// belum ada (mis. render pertama sebelum kelas font terpasang).

let keluargaDisplay: string | null = null
let keluargaSans: string | null = null

function bacaVariabel(nama: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback
  try {
    const nilai = getComputedStyle(document.documentElement).getPropertyValue(nama).trim()
    return nilai ? `${nilai}, ${fallback}` : fallback
  } catch {
    return fallback
  }
}

/** String font canvas label/judul (Fredoka), mis. fontLabelCanvas(12). */
export function fontLabelCanvas(px: number, bobot = 600): string {
  if (!keluargaDisplay) keluargaDisplay = bacaVariabel('--font-game-display', "'Fredoka', system-ui, sans-serif")
  return `${bobot} ${px}px ${keluargaDisplay}`
}

/** String font canvas isi kecil (Nunito), mis. fontIsiCanvas(12). */
export function fontIsiCanvas(px: number, bobot = 700): string {
  if (!keluargaSans) keluargaSans = bacaVariabel('--font-game-sans', "'Nunito', system-ui, sans-serif")
  return `${bobot} ${px}px ${keluargaSans}`
}
