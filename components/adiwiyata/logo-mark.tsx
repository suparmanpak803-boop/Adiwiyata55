// Logo tampil 40-64px: pakai berkas 128px (9 KB) bukan PNG asli
// 640px/500 KB (audit 20 Des 2026 #30). Berkas asli tetap ada untuk
// og:image dan tautan "lihat logo" ukuran penuh.
export function AdiwiyataLogoMark() {
  return <img className="adiwiyata-logo-image" src="/adiwiyata-logo-128.png" alt="Logo Adiwiyata SMAN 55 Jakarta" width={64} height={64} />
}
