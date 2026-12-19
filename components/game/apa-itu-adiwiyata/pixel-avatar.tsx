'use client'

// Avatar pixel DOM bersama: sampul, dialog, Ruang Ganti, profil.
// Sprite sheet 4 kolom x 4 baris, sel 64x80. Animasi langkah/idle
// memakai steps() supaya tetap pixel, bukan geser halus blur.

export type NamaSpriteDom = 'cewek' | 'cowok' | 'hijab' | 'magi' | 'npc'

export function PixelAvatar({
  nama,
  tinggi = 96,
  jalan = false,
  kelas = '',
  label,
  ekspresi = 'biasa',
  belakang = false,
}: {
  nama: NamaSpriteDom
  tinggi?: number
  jalan?: boolean
  kelas?: string
  label?: string
  belakang?: boolean
  ekspresi?: 'biasa' | 'senang' | 'kaget' | 'sedih' | 'kesal' | 'berpikir' | 'tertawa' | 'lelah' | 'semangat' | 'berhasil' | 'gagal'
}) {
  const tanda = ekspresi === 'berhasil' ? '★' : ekspresi === 'gagal' || ekspresi === 'kesal' ? 'x' : ekspresi === 'kaget' ? '!' : ekspresi === 'berpikir' ? '?' : ekspresi === 'lelah' ? 'Z' : ekspresi === 'sedih' ? '…' : ekspresi === 'biasa' ? '' : '♪'
  const lebar = Math.round((tinggi * 64) / 80)
  return (
    <span
      className={`aia-pixel-avatar aia-pixel-avatar--${ekspresi}${jalan ? ' aia-pixel-avatar--jalan' : ''} ${kelas}`}
      style={{ width: lebar, height: tinggi }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <span
        className="aia-pixel-avatar-sheet"
        style={{
          width: lebar * 4,
          height: tinggi * 4,
          backgroundImage: `url(/pixel-game/${nama}.png)`,
          backgroundSize: `${lebar * 4}px ${tinggi * 4}px`,
          transform: jalan ? undefined : `translate(${-lebar}px, ${belakang ? -tinggi * 3 : 0}px)`,
        }}
      />
      {tanda && <span className="aia-pixel-ekspresi" aria-hidden="true">{tanda}</span>}
    </span>
  )
}

export function namaSpritePemain(jenisKelamin: string | null | undefined, hijab: unknown): NamaSpriteDom {
  if (jenisKelamin === 'siswa') return 'cowok'
  return hijab ? 'hijab' : 'cewek'
}
