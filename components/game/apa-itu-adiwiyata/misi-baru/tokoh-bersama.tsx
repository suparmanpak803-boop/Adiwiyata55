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

/** Badan NPC adegan: satu proporsi, celana, dan bayangan untuk semua
 * bab. Prop per bab: payung (Bab 1), celemek (Bab 2/Hari), hijab
 * ramping sampai dada (Bab 3/5/Hari), topi caping (Bab 4 — tidak
 * digambar ganda bila tokohnya Pak Kebun, capingnya dari CiriTokoh;
 * celemek tidak lagi membawa topi kuning yang bertumpuk ikat kepala
 * Kang Kantin). */
export function NpcSvg({
  baju,
  rambut,
  kulit = '#f2c79b',
  tokoh,
  nama,
  suasana = 'biasa',
  payung = false,
  celemek = false,
  kerudung = false,
  hijab = false,
  hijabWarna,
  topi = false,
}: PropsNpcSvg) {
  const namaTokoh = tokoh ?? nama
  const berhijab = hijab || kerudung
  return (
    <svg viewBox="0 0 100 132" aria-hidden="true">
      {payung && (
        <g>
          <path d="M8 34 Q50 -6 92 34 Q71 24 50 34 Q29 24 8 34 Z" fill="#2e7fa8" />
          <path d="M50 16 L50 58" stroke="#5a4632" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      <ellipse cx="50" cy="126" rx="24" ry="5" fill="rgba(20,40,25,0.18)" />
      <rect x="37" y="94" width="11" height="26" rx="5" fill="#33475e" />
      <rect x="52" y="94" width="11" height="26" rx="5" fill="#33475e" />
      <ellipse cx="42.5" cy="122" rx="9" ry="5" fill="#26301f" />
      <ellipse cx="57.5" cy="122" rx="9" ry="5" fill="#26301f" />
      <path d="M36 120 Q42 117 49 120 M51 120 Q58 117 64 120" stroke="rgba(255,255,255,0.35)" strokeWidth="1.6" fill="none" />
      <path
        d="M29 60 Q50 51 71 60 L75 100 Q50 108 25 100 Z"
        fill={baju}
        stroke="rgba(90,70,50,0.3)"
        strokeWidth="1.2"
      />
      {celemek && <path d="M38 64 L62 64 L66 100 Q50 105 34 100 Z" fill="#fdf6e3" />}
      <path d="M42 57 L50 66 L58 57 L54 53 L50 58 L46 53 Z" fill="rgba(255,255,255,0.85)" />
      <rect x="19" y="62" width="11" height="30" rx="5.5" fill={baju} transform="rotate(8 24 62)" />
      <rect x="70" y="62" width="11" height="30" rx="5.5" fill={baju} transform="rotate(-8 76 62)" />
      <circle cx="20.5" cy="93" r="4.6" fill={kulit} />
      <circle cx="79.5" cy="93" r="4.6" fill={kulit} />
      <circle cx="50" cy="35" r="22" fill={kulit} stroke="rgba(90,70,50,0.35)" strokeWidth="1.2" />
      {berhijab ? (
        <path
          d="M50 10 Q74 12 73 38 Q72 58 64 82 L36 82 Q28 58 27 38 Q26 12 50 10 Z M50 19 Q65 20 64.5 37 Q64 52 50 53 Q36 52 35.5 37 Q35 20 50 19 Z"
          fill={hijabWarna ?? rambut}
          fillRule="evenodd"
        />
      ) : (
        <path d="M28 35 Q29 12 50 12 Q71 12 72 35 Q61 21 50 23 Q39 21 28 35 Z" fill={rambut} />
      )}
      {topi && namaTokoh !== 'Pak Kebun' && (
        <g>
          <ellipse cx="50" cy="17" rx="33" ry="8" fill="#c98a2e" />
          <path d="M35 17 Q50 0 65 17 Z" fill="#e0aa4e" />
        </g>
      )}
      <circle cx="43" cy="37" r="2.9" fill="#26301f" />
      <circle cx="57" cy="37" r="2.9" fill="#26301f" />
      <circle cx="44" cy="36" r="0.9" fill="#fff" />
      <circle cx="58" cy="36" r="0.9" fill="#fff" />
      {suasana === 'biasa' && (
        <path d="M45 46 Q50 50.5 55 46" stroke="#8a5a3b" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      )}
      <circle cx="36.5" cy="43.5" r="3.6" fill="#f4a9a0" opacity="0.6" />
      <circle cx="63.5" cy="43.5" r="3.6" fill="#f4a9a0" opacity="0.6" />
      <CiriTokoh tokoh={namaTokoh} suasana={suasana} />
    </svg>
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

/** Magi adegan: badan bersegmen + antena berujung daun seperti Magi
 * peta, warna dari WARNA_MAGI bersama. Keadaan Bab 3 (sakit mata X +
 * termometer, kenyang mulut terbuka, tumbuh daun kuning) dipertahankan
 * sebagai ekspresi, bukan badan berbeda. */
export function MagiSvg({
  kondisi = 'biasa',
  tumbuh = 0,
}: {
  kondisi?: KondisiMagiSvg
  tumbuh?: number
}) {
  const badan =
    kondisi === 'sakit'
      ? WARNA_MAGI.sakit
      : kondisi === 'lemas'
        ? WARNA_MAGI.lemas
        : kondisi === 'segar' || kondisi === 'mekar'
          ? WARNA_MAGI.terang
          : WARNA_MAGI.badan
  const daun =
    kondisi === 'sakit' ? WARNA_MAGI.daunSakit : kondisi === 'lemas' ? WARNA_MAGI.daunLemas : WARNA_MAGI.daun
  const terkulai = kondisi === 'lemas' || kondisi === 'sakit'
  const ujungAntenaY = terkulai ? 12 : 4
  return (
    <svg viewBox="0 0 100 110" aria-hidden="true">
      <ellipse cx="50" cy="102" rx="24" ry="5" fill="rgba(20,40,25,0.18)" />
      {(kondisi === 'mekar' || kondisi === 'segar') && (
        <circle cx="50" cy="58" r="42" fill="rgba(255,215,94,0.3)" />
      )}
      <path d="M50 14 Q82 34 80 68 Q78 98 50 98 Q22 98 20 68 Q18 34 50 14 Z" fill={badan} stroke="rgba(47,92,51,0.35)" strokeWidth="1.6" />
      <ellipse cx="50" cy="80" rx="17" ry="13" fill="rgba(255,255,255,0.28)" />
      <ellipse cx="38" cy="99" rx="8" ry="3.6" fill={daun} />
      <ellipse cx="62" cy="99" rx="8" ry="3.6" fill={daun} />
      <path d="M50 15 Q48 6 41 3 Q49 -1 52 7 Q56 -1 62 3 Q55 7 52 15 Z" fill={daun} />
      {/* Segmen larva tipis, sama seperti Magi di peta. */}
      <g stroke={WARNA_MAGI.segmen} strokeWidth="2.5" fill="none" strokeLinecap="round">
        <path d="M34 34 Q50 41 66 34" opacity="0.7" />
        <path d="M28 52 Q50 60 72 52" />
        <path d="M26 72 Q50 80 74 72" />
      </g>
      {/* Antena berujung daun; terkulai saat lemas/sakit. */}
      <g stroke={daun} strokeWidth="3" fill="none" strokeLinecap="round">
        <path d={`M42 16 Q36 8 30 ${ujungAntenaY}`} />
        <path d={`M58 16 Q64 8 70 ${ujungAntenaY}`} />
      </g>
      <ellipse cx="29" cy={ujungAntenaY} rx="6" ry="3.5" fill={daun} transform={`rotate(-30 29 ${ujungAntenaY})`} />
      <ellipse cx="71" cy={ujungAntenaY} rx="6" ry="3.5" fill={daun} transform={`rotate(30 71 ${ujungAntenaY})`} />
      {tumbuh >= 2 && kondisi !== 'sakit' && (
        <path d="M50 12 Q50 -2 62 -6 Q60 8 50 12 Z" fill="#f2b705" />
      )}
      {kondisi === 'mekar' && (
        <>
          <circle cx="50" cy="9" r="6" fill="#f4a9a0" />
          <circle cx="42" cy="13" r="5" fill="#f7c3bb" />
          <circle cx="58" cy="13" r="5" fill="#f7c3bb" />
          <circle cx="50" cy="11" r="3" fill="#ffd75e" />
        </>
      )}
      {kondisi === 'segar' && <circle cx="50" cy="10" r="4" fill="#f7c3bb" />}
      {kondisi === 'sakit' ? (
        <>
          <path d="M34 54 L44 60 M44 54 L34 60" stroke="#26301f" strokeWidth="3" strokeLinecap="round" />
          <path d="M56 54 L66 60 M66 54 L56 60" stroke="#26301f" strokeWidth="3" strokeLinecap="round" />
          <path d="M42 76 Q50 70 58 76" stroke="#5a6b4a" strokeWidth="3" fill="none" strokeLinecap="round" />
          <rect x="66" y="62" width="6" height="26" rx="3" fill="#fff" stroke="#a13b3b" strokeWidth="2" transform="rotate(24 69 75)" />
          <circle cx="74" cy="86" r="5" fill="#a13b3b" />
        </>
      ) : kondisi === 'lemas' ? (
        <>
          <path d="M34 58 Q39 54 44 58" stroke="#26301f" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M56 58 Q61 54 66 58" stroke="#26301f" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M42 74 Q50 68 58 74" stroke="#2f5c33" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="30" cy="66" r="5" fill="#f4a9a0" opacity="0.35" />
          <circle cx="70" cy="66" r="5" fill="#f4a9a0" opacity="0.35" />
        </>
      ) : (
        <>
          <circle cx="39" cy="56" r="4.5" fill="#26301f" />
          <circle cx="61" cy="56" r="4.5" fill="#26301f" />
          <circle cx="40.5" cy="54.5" r="1.5" fill="#fff" />
          <circle cx="62.5" cy="54.5" r="1.5" fill="#fff" />
          <path
            d={kondisi === 'kenyang' ? 'M40 68 Q50 80 60 68 Q50 74 40 68 Z' : 'M42 70 Q50 77 58 70'}
            stroke="#2f5c33"
            strokeWidth="3"
            fill={kondisi === 'kenyang' ? '#2f5c33' : 'none'}
            strokeLinecap="round"
          />
          <circle cx="30" cy="66" r="5" fill="#f4a9a0" opacity="0.7" />
          <circle cx="70" cy="66" r="5" fill="#f4a9a0" opacity="0.7" />
        </>
      )}
    </svg>
  )
}

/** Magi Hari Penilaian: wujudnya mengikuti aspek inovasi, memakai
 * MagiSvg bersama (mekar/segar/lemas), bukan gambar sendiri. */
export function MagiBerubahSvg({ inovasi = 40 }: { inovasi?: number }) {
  return <MagiSvg kondisi={inovasi >= 70 ? 'mekar' : inovasi >= 45 ? 'segar' : 'lemas'} />
}
