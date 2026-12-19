'use client'

// Komponen tokoh bersama adegan misi-baru (Bab 1-6, Hari Penilaian,
// misi tambahan): satu NpcSvg, CiriTokoh, dan MagiSvg untuk semua bab,
// menggantikan salinan per berkas yang mulai berbeda antar bab (warna
// celana, bentuk hijab/celemek, bayangan, penutup kepala ganda — audit
// visual 18 Des 2026 S3/R7). Warna tokoh bernama diambil dari tabel
// identitas bersama (lib/.../content/identitas-tokoh.ts) yang juga
// dibaca peta Jelajah dan Rumah.
//
// Arah model v3 tenang: kepala NPC diperkecil mendekati proporsi
// pemain (diameter kepala sekitar sepertiga tinggi tokoh, bukan lagi
// lebih chibi daripada pemain), hijab ramping sampai dada seperti
// hijab pemain, garis tepi hangat tipis, mata berkilau + alis lembut
// selalu ada, tangan terlihat di ujung lengan. Magi bersegmen dan
// berantena daun seperti di peta.

import { identitasTokoh, WARNA_MAGI } from '@/lib/apa-itu-adiwiyata/content/identitas-tokoh'
import { PixelAvatar } from '../pixel-avatar'
import { jenisNpcPixel } from '@/lib/apa-itu-adiwiyata/pixel'

export type SuasanaNpc = 'senang' | 'sedih' | 'kaget' | 'biasa'

/** Definisi NPC adegan: identitas dari tabel bersama + prop per bab. */
export interface NpcAdegan {
  nama: string
  baju: string
  rambut: string
  kulit: string
  hijab: boolean
  hijabWarna?: string
  payung?: boolean
  celemek?: boolean
  kerudung?: boolean
  topi?: boolean
}

/** NPC adegan dari tabel identitas; prop khusus bab lewat `ekstra`. */
export function npcAdegan(nama: string, ekstra: Partial<NpcAdegan> = {}): NpcAdegan {
  const id = identitasTokoh(nama)
  return {
    nama,
    baju: id?.baju ?? '#2e7fa8',
    rambut: id?.rambut ?? '#26301f',
    kulit: id?.kulit ?? '#f2c79b',
    hijab: !!id?.hijab,
    hijabWarna: id?.hijab,
    ...ekstra,
  }
}

/** Ciri khas per tokoh + ekspresi, digambar di atas badan dasar.
 * Ekspresi (alis + mulut suasana) digambar paling akhir supaya tidak
 * tertutup janggut/celemek dan tidak bertumpuk mulut dasar (mulut
 * dasar di NpcSvg hanya tampil pada suasana 'biasa'). */
export function CiriTokoh({ tokoh, suasana = 'biasa' }: { tokoh?: string; suasana?: SuasanaNpc }) {
  const mulut =
    suasana === 'senang' ? (
      <path d="M43 45 Q50 53 57 45 Q50 49.5 43 45 Z" fill="#8a5a3b" />
    ) : suasana === 'sedih' ? (
      <path d="M45 50 Q50 45.5 55 50" stroke="#8a5a3b" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    ) : suasana === 'kaget' ? (
      <ellipse cx="50" cy="48" rx="3.6" ry="4.6" fill="#8a5a3b" />
    ) : null
  const alis =
    suasana === 'sedih' ? (
      <>
        <path d="M37.5 30 L45.5 33" stroke="#4a3226" strokeWidth="2" strokeLinecap="round" />
        <path d="M62.5 30 L54.5 33" stroke="#4a3226" strokeWidth="2" strokeLinecap="round" />
      </>
    ) : (
      <>
        <path d="M37.5 31 Q42 28.5 46.5 31" stroke="#4a3226" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M53.5 31 Q58 28.5 62.5 31" stroke="#4a3226" strokeWidth="2" fill="none" strokeLinecap="round" />
      </>
    )
  return (
    <g aria-hidden="true">
      {tokoh === 'Ibu' && (
        <>
          <circle cx="50" cy="11" r="7.5" fill="#4a3226" />
          <path d="M35 64 L65 64 L69 100 L31 100 Z" fill="#fdf6e3" opacity="0.92" />
          <circle cx="43" cy="79" r="3.2" fill="#e76f51" />
          <circle cx="57" cy="87" r="3.2" fill="#2e7fa8" />
          <circle cx="50" cy="93" r="2.8" fill="#f2b705" />
        </>
      )}
      {tokoh === 'Raka' || tokoh === 'Kak Raka' ? (
        <g transform="rotate(-9 50 18)">
          <path d="M29 22 Q50 5 71 22 L71 26 L29 26 Z" fill="#16324f" />
          <rect x="63" y="22" width="20" height="6" rx="3" fill="#16324f" />
        </g>
      ) : null}
      {tokoh === 'Dimas' && (
        <>
          <path d="M31 58 L71 96" stroke="#8a5a3b" strokeWidth="6" strokeLinecap="round" />
          <rect x="60" y="87" width="20" height="17" rx="4" fill="#2e7fa8" />
          <ellipse cx="41" cy="124" rx="11" ry="4" fill="#7ec8e8" opacity="0.75" />
          <ellipse cx="59" cy="124" rx="11" ry="4" fill="#7ec8e8" opacity="0.75" />
        </>
      )}
      {(tokoh === 'Pak Kebun' || tokoh === 'Pak Plastik') && (
        <path
          d="M39 47 Q50 66 61 47 Q57 61 50 63 Q43 61 39 47 Z"
          fill={tokoh === 'Pak Kebun' ? '#9a9a9a' : '#6b6b6b'}
          opacity="0.92"
        />
      )}
      {tokoh === 'Pak Kebun' && (
        <>
          <ellipse cx="50" cy="17" rx="33" ry="8" fill="#c98a2e" />
          <path d="M35 17 Q50 0 65 17 Z" fill="#e0aa4e" />
          <path d="M78 76 L90 110" stroke="#8a5a3b" strokeWidth="5" strokeLinecap="round" />
          <path d="M84 106 L97 106 L93 122 L86 122 Z" fill="#93a9b5" />
        </>
      )}
      {tokoh === 'Pak Plastik' && (
        <>
          <path d="M29 20 Q50 6 71 20 L71 25 L29 25 Z" fill="#7a8a99" />
          <g transform="translate(76 72) rotate(14)">
            <rect x="-5" y="0" width="10" height="24" rx="4" fill="#bfe3f2" stroke="#2e7fa8" strokeWidth="1.6" />
            <rect x="-3" y="-6" width="6" height="7" rx="2" fill="#2e7fa8" />
            <rect x="-5" y="9" width="10" height="7" fill="#f2b705" opacity="0.85" />
          </g>
        </>
      )}
      {tokoh === 'Kang Kantin' && (
        <>
          <rect x="31" y="13" width="38" height="10" rx="5" fill="#a13b3b" />
          <circle cx="69" cy="18" r="4.5" fill="#a13b3b" />
          <rect x="80" y="68" width="17" height="5" rx="2.5" fill="#93a9b5" transform="rotate(24 80 68)" />
        </>
      )}
      {tokoh === 'Mbak Rani' && (
        <>
          <circle cx="21" cy="93" r="7" fill="#f2b705" />
          <circle cx="79" cy="93" r="7" fill="#f2b705" />
          <path d="M38 76 Q50 68 62 76 L60 90 Q50 84 40 90 Z" fill="#7fb069" />
        </>
      )}
      {tokoh === 'Sinta' && (
        <>
          <circle cx="43" cy="37" r="8" fill="none" stroke="#16324f" strokeWidth="2.2" />
          <circle cx="57" cy="37" r="8" fill="none" stroke="#16324f" strokeWidth="2.2" />
          <path d="M51 37 L49 37" stroke="#16324f" strokeWidth="2.2" />
          <rect x="66" y="74" width="19" height="25" rx="3" fill="#fdf6e3" stroke="#2e7fa8" strokeWidth="2" transform="rotate(7 75 86)" />
          <path d="M70 82 L82 82 M70 88 L82 88" stroke="#2e7fa8" strokeWidth="2" />
        </>
      )}
      {tokoh === 'Kak Naya' && (
        <>
          <path d="M27 32 Q24 72 32 90 L39 90 Q33 58 34 32 Z" fill="#26301f" />
          <path d="M73 32 Q76 72 68 90 L61 90 Q67 58 66 32 Z" fill="#26301f" />
          <rect x="76" y="78" width="9" height="18" rx="3" fill="#f2b705" transform="rotate(-16 80 87)" />
          <circle cx="86" cy="76" r="5" fill="#ffe89a" />
        </>
      )}
      {tokoh === 'Penilai' && (
        <>
          <circle cx="43" cy="37" r="8" fill="none" stroke="#3a3a3a" strokeWidth="2.2" />
          <circle cx="57" cy="37" r="8" fill="none" stroke="#3a3a3a" strokeWidth="2.2" />
          <circle cx="50" cy="11" r="7" fill="#3a3a3a" />
          <rect x="64" y="70" width="22" height="30" rx="3" fill="#fdf6e3" stroke="#8a5a3b" strokeWidth="2.4" transform="rotate(6 75 85)" />
          <path d="M69 80 L82 80 M69 87 L82 87 M69 94 L78 94" stroke="#93a9b5" strokeWidth="2" />
        </>
      )}
      {tokoh === 'Bu Sari' && (
        <>
          <circle cx="50" cy="11" r="7.5" fill="#26301f" />
          <path d="M35 64 L65 64 L69 100 L31 100 Z" fill="#2e7fa8" opacity="0.92" />
          <circle cx="50" cy="81" r="5" fill="#ffd75e" />
        </>
      )}
      {alis}
      {mulut}
    </g>
  )
}

export interface PropsNpcSvg {
  baju: string
  rambut: string
  kulit?: string
  /** Nama tokoh untuk CiriTokoh; `nama` diterima sebagai alias supaya
   * hasil npcAdegan() bisa di-spread langsung. */
  tokoh?: string
  nama?: string
  suasana?: SuasanaNpc
  payung?: boolean
  celemek?: boolean
  /** Alias lama Bab 3 untuk hijab; bentuknya sama persis. */
  kerudung?: boolean
  hijab?: boolean
  hijabWarna?: string
  topi?: boolean
}

/** NPC adegan pixel: sprite per jenis, warna baju peran, aksesori,
 * dan tanda ekspresi. Konsisten dengan NPC peta Jelajah. */
export function NpcSvg({ baju, tokoh, nama, suasana = 'biasa', payung = false, celemek = false, kerudung = false, hijab = false, topi = false }: PropsNpcSvg) {
  const namaTokoh = tokoh ?? nama ?? 'NPC'
  const berhijab = hijab || kerudung
  const sprite = berhijab ? 'hijab' : jenisNpcPixel(namaTokoh)
  const tanda = suasana === 'senang' ? '♪' : suasana === 'kaget' ? '!' : suasana === 'sedih' ? '…' : ''
  return (
    <span className={`mb-npc-pixel mb-npc-pixel--${suasana}`} aria-hidden="true">
      {payung && <span className="mb-npc-payung" />}
      <PixelAvatar nama={sprite} tinggi={132} jalan={suasana === 'senang'} />
      <span className="mb-npc-baju" style={{ background: celemek ? '#fdf6e3' : baju }} />
      {topi && <span className="mb-npc-topi" />}
      {tanda && <span className="mb-npc-ekspresi">{tanda}</span>}
    </span>
  )
}

export type KondisiMagiSvg =
  | 'biasa'
  | 'segar'
  | 'lemas'
  | 'mekar'
  | 'sehat'
  | 'kenyang'
  | 'sakit'

/** Magi adegan pixel: sprite sama dengan peta, keadaan terbaca dari
 * tanda ekspresi dan gerak melayang. */
export function MagiSvg({ kondisi = 'biasa', tumbuh = 0 }: { kondisi?: KondisiMagiSvg; tumbuh?: number }) {
  const tanda = kondisi === 'mekar' || kondisi === 'segar' || kondisi === 'sehat' ? '♪' : kondisi === 'lemas' ? 'Z' : kondisi === 'sakit' ? 'x' : kondisi === 'kenyang' ? '♪' : ''
  return (
    <span className={`mb-magi-pixel mb-magi-pixel--${kondisi}`} aria-hidden="true">
      <PixelAvatar nama="magi" tinggi={110} jalan={kondisi === 'mekar' || kondisi === 'segar'} />
      {tumbuh >= 2 && <span className="mb-magi-tunas" />}
      {tanda && <span className="mb-npc-ekspresi">{tanda}</span>}
    </span>
  )
}

/** Magi Hari Penilaian: wujudnya mengikuti aspek inovasi, memakai
 * MagiSvg bersama (mekar/segar/lemas), bukan gambar sendiri. */
export function MagiBerubahSvg({ inovasi = 40 }: { inovasi?: number }) {
  return <MagiSvg kondisi={inovasi >= 70 ? 'mekar' : inovasi >= 45 ? 'segar' : 'lemas'} />
}
