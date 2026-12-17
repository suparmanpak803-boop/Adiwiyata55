// Inset aman perangkat (poni, bilah gestur) untuk koordinat canvas.
// env(safe-area-inset-*) tidak bisa dibaca langsung dari JS, jadi
// diukur sekali lewat elemen probe tersembunyi lalu disimpan.
// Joystick canvas memakai ini supaya tidak tertutup area sistem
// (temuan Claude Code 17 Des 2026).
export type InsetAman = { atas: number; kanan: number; bawah: number; kiri: number }

let cache: InsetAman | null = null

export function insetAman(): InsetAman {
  if (cache) return cache
  if (typeof document === 'undefined') return { atas: 0, kanan: 0, bawah: 0, kiri: 0 }
  const probe = document.createElement('div')
  probe.style.cssText =
    'position:fixed;visibility:hidden;pointer-events:none;' +
    'padding-top:env(safe-area-inset-top);padding-right:env(safe-area-inset-right);' +
    'padding-bottom:env(safe-area-inset-bottom);padding-left:env(safe-area-inset-left)'
  document.body.appendChild(probe)
  const gaya = getComputedStyle(probe)
  cache = {
    atas: parseFloat(gaya.paddingTop) || 0,
    kanan: parseFloat(gaya.paddingRight) || 0,
    bawah: parseFloat(gaya.paddingBottom) || 0,
    kiri: parseFloat(gaya.paddingLeft) || 0,
  }
  probe.remove()
  return cache
}
