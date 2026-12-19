'use client'

// Panel Ruang Ganti — dibuka dari lemari di peta rumah. Pratinjau
// avatar SVG chibi detail berubah langsung (idle napas + kedip acak,
// hormati prefers-reduced-motion), tombol putar depan/belakang dan
// zoom kepala/badan. Tab: Karakter, Rambut (gaya sesuai gender +
// warna), Mata, Ekspresi, Alis, Kulit & Badan (kulit 12, tipe badan,
// tinggi, hijab), Baju, Celana/Rok, Sepatu, 7 slot aksesoris katalog
// 56 item, Set bonus, dan Preset outfit (maks 5).
// Item gratis/sudah dimiliki langsung dipakai. Item berbayar:
// coba dulu, baru bayar — ketuk item = pratinjau mencobanya, lalu
// Bayar (Koin Hijau, atomik di reducer BELI_PENAMPILAN) atau Batal;
// tombol Bandingkan menukar pratinjau sebelum/sesudah. Koin kurang
// -> pesan jujur kebutuhan vs saldo. Item eksklusif tidak dijual dan
// saat ini belum bisa dibuka; syarat rencananya tampil di kartu dan
// itemnya boleh dicoba di pratinjau. Memakai set hanya menagih item
// yang terpakai bersamaan (satu per slot). Penampilan + preset ikut
// simpanan akun.

import { useEffect, useMemo, useState } from 'react'
import { Coins, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react'
import { PixelAvatar, namaSpritePemain } from './pixel-avatar'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { setAktif, svgAvatar } from '@/lib/apa-itu-adiwiyata/avatar-svg'
import {
  dimilikiItem,
  gayaRambutUntuk,
  itemSetTerpakai,
  KATALOG_PENAMPILAN,
  LABEL_RARITY,
  LABEL_SLOT,
  MODEL_HIJAB,
  normalisasiPenampilan,
  PILIHAN_TINGGI,
  SET_BONUS,
  SLOT_AKSESORIS,
  TIPE_BADAN,
  WARNA_HIJAB,
  WARNA_KULIT,
  type ItemPenampilan,
  type KategoriPenampilan,
  type Rarity,
  type SetBonus,
  type SlotAksesoris,
} from '@/lib/apa-itu-adiwiyata/content/penampilan'
import type { JenisKelamin, Penampilan } from '@/lib/apa-itu-adiwiyata/types'
import { klik, koin, playPop, salah } from './suara'

type TabId = 'karakter' | 'kulit-badan' | 'set' | 'preset' | KategoriPenampilan

const TAB: { id: TabId; label: string }[] = [
  { id: 'karakter', label: 'Karakter' },
  { id: 'rambut', label: 'Rambut' },
  { id: 'mata', label: 'Mata' },
  { id: 'ekspresi', label: 'Ekspresi' },
  { id: 'alis', label: 'Alis' },
  { id: 'kulit-badan', label: 'Kulit & Badan' },
  { id: 'baju', label: 'Baju' },
  { id: 'bawah', label: 'Celana/Rok' },
  { id: 'sepatu', label: 'Sepatu' },
  { id: 'kepala', label: 'Kepala' },
  { id: 'wajah', label: 'Wajah' },
  { id: 'leher', label: 'Leher' },
  { id: 'bahu', label: 'Bahu' },
  { id: 'depan', label: 'Depan' },
  { id: 'belakang', label: 'Belakang' },
  { id: 'pinggang', label: 'Pinggang' },
  { id: 'set', label: 'Set' },
  { id: 'preset', label: 'Preset' },
]

type FilterId = 'semua' | 'baru' | 'set' | 'dimiliki' | Rarity

const FILTER: { id: FilterId; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'baru', label: 'Baru' },
  { id: 'set', label: 'Set' },
  { id: 'dimiliki', label: 'Dimiliki' },
  { id: 'umum', label: 'Umum' },
  { id: 'langka', label: 'Langka' },
  { id: 'epik', label: 'Epik' },
  { id: 'legendaris', label: 'Legendaris' },
  { id: 'eksklusif', label: 'Eksklusif' },
]

/** Avatar pixel satu pilihan: sprite sama dengan peta/sampul. */
function AvatarMini({ jenisKelamin, penampilan }: { jenisKelamin: JenisKelamin | null; penampilan: Penampilan; belakang?: boolean }) {
  return (
    <span className="rg-mini rg-mini-pixel" aria-hidden="true">
      <PixelAvatar nama={namaSpritePemain(jenisKelamin, penampilan.hijab)} tinggi={76} ekspresi="senang" />
      {(penampilan.kepala || penampilan.wajah || penampilan.bahu || penampilan.belakang) && (
        <span className="rg-mini-item">{[penampilan.kepala, penampilan.wajah, penampilan.bahu, penampilan.belakang].filter(Boolean).length} item</span>
      )}
    </span>
  )
}

interface CobaItem {
  kategori: KategoriPenampilan
  item: ItemPenampilan
}

export function RuangGanti({ onTutup }: { onTutup: () => void }) {
  const { save, dispatch } = useCampaign()
  const [tab, setTab] = useState<TabId>('rambut')
  const [filter, setFilter] = useState<FilterId>('semua')
  const [pesan, setPesan] = useState<string | null>(null)
  const [coba, setCoba] = useState<CobaItem | null>(null)
  const [bandingkan, setBandingkan] = useState(false)
  const [cobaSet, setCobaSet] = useState<SetBonus | null>(null)
  const [belakang, setBelakang] = useState(false)
  const [zoomKepala, setZoomKepala] = useState(false)
  const [kedip, setKedip] = useState(false)
  const [namaPreset, setNamaPreset] = useState('')

  const penampilan = normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin)
  const inventaris = save.inventaris ?? []
  const koinHijau = save.coins ?? 0
  const jenisKelamin = save.jenisKelamin

  // Kedip acak 3-6 detik (diam bila prefers-reduced-motion).
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let hidup = true
    let timer: ReturnType<typeof setTimeout>
    const jadwal = () => {
      timer = setTimeout(
        () => {
          if (!hidup) return
          setKedip(true)
          setTimeout(() => hidup && setKedip(false), 140)
          jadwal()
        },
        3000 + Math.random() * 3000,
      )
    }
    jadwal()
    return () => {
      hidup = false
      clearTimeout(timer)
    }
  }, [])

  // Esc menutup panel (pola dialog game yang lain).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onTutup()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onTutup])

  // Pratinjau: item/set yang sedang dicoba, kecuali saat membandingkan.
  const penampilanPratinjau: Penampilan = useMemo(() => {
    if (bandingkan) return penampilan
    if (coba) return { ...penampilan, [coba.kategori]: coba.item.id }
    if (cobaSet) {
      const hasil = { ...penampilan }
      for (const { slot, item } of itemSetTerpakai(cobaSet, penampilan, inventaris).terpakai) {
        hasil[slot] = item.id
      }
      return hasil
    }
    return penampilan
    // penampilan adalah objek baru tiap render; kunci pada isinya.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(penampilan), inventaris.join(','), coba, cobaSet, bandingkan])

  const htmlPratinjau = useMemo(
    () => svgAvatar(penampilanPratinjau, jenisKelamin, { belakang, kedip, kelas: 'rg-svg-besar' }),
    [penampilanPratinjau, jenisKelamin, belakang, kedip],
  )

  const setBerjalan = setAktif(penampilan)

  const pilihItem = (kategori: KategoriPenampilan, item: ItemPenampilan) => {
    const dipakai = penampilan[kategori] === item.id
    if (dipakai) {
      if (SLOT_AKSESORIS.includes(kategori as SlotAksesoris)) {
        klik()
        setCoba(null)
        dispatch({ type: 'PAKAI_PENAMPILAN', kategori, id: null })
        setPesan(`Kamu melepas ${item.nama}.`)
      } else {
        klik()
      }
      return
    }
    if (dimilikiItem(inventaris, item)) {
      klik()
      setCoba(null)
      setCobaSet(null)
      dispatch({ type: 'PAKAI_PENAMPILAN', kategori, id: item.id })
      setPesan(`Kamu memakai ${item.nama}.`)
      return
    }
    if (item.harga === null) {
      // Eksklusif: boleh dicoba di pratinjau, tetapi belum bisa dibuka
      // atau dimiliki saat ini — tidak ada tombol Bayar untuknya.
      klik()
      setCobaSet(null)
      setBandingkan(false)
      setCoba({ kategori, item })
      setPesan(
        `Kamu sedang mencoba ${item.nama} di pratinjau. Item eksklusif ini belum bisa dibuka atau dimiliki saat ini. ${item.syaratBuka ?? ''}`,
      )
      return
    }
    // Coba dulu, baru bayar.
    klik()
    setCobaSet(null)
    setBandingkan(false)
    setCoba({ kategori, item })
    setPesan(`Kamu sedang mencoba ${item.nama}. Bayar ${item.harga} Koin Hijau untuk memilikinya, atau Batal.`)
  }

  const bayarCoba = () => {
    if (!coba || coba.item.harga === null) return
    if (koinHijau < coba.item.harga) {
      salah()
      setPesan(
        `Koin Hijaumu belum cukup untuk ${coba.item.nama}. Butuh ${coba.item.harga} Koin Hijau, kamu punya ${koinHijau}. Kumpulkan lagi dari misi, arkade, Teka-Teki Bak, hadiah harian, klaim naik level, dan Bank Sampah, ya.`,
      )
      return
    }
    koin()
    dispatch({ type: 'BELI_PENAMPILAN', kategori: coba.kategori, id: coba.item.id })
    setPesan(`Kamu membeli dan memakai ${coba.item.nama} (${coba.item.harga} Koin Hijau).`)
    setCoba(null)
  }

  const lepasSlot = (slot: SlotAksesoris) => {
    klik()
    setCoba(null)
    dispatch({ type: 'PAKAI_PENAMPILAN', kategori: slot, id: null })
    setPesan(`Aksesoris ${LABEL_SLOT[slot]} dilepas.`)
  }

  const labelStatus = (kategori: KategoriPenampilan, item: ItemPenampilan): string => {
    if (penampilan[kategori] === item.id) return 'Dipakai'
    if (coba?.item.id === item.id && coba.kategori === kategori) return 'Dicoba'
    if (item.harga === null) return 'Eksklusif · Belum bisa dibuka'
    if (item.harga === 0) return 'Gratis'
    if (dimilikiItem(inventaris, item)) return 'Sudah punya'
    return `${item.harga} Koin Hijau`
  }

  const lolosFilter = (item: ItemPenampilan): boolean => {
    if (filter === 'semua') return true
    if (filter === 'baru') return item.baru === true
    if (filter === 'set') return Boolean(item.tagSet)
    if (filter === 'dimiliki') return dimilikiItem(inventaris, item)
    return item.rarity === filter
  }

  const gridKategori = (kategori: KategoriPenampilan, daftar?: ItemPenampilan[]) => {
    const items = (daftar ?? KATALOG_PENAMPILAN[kategori]).filter(lolosFilter)
    return (
      <>
        {items.length === 0 && (
          <p className="aia-muted">Tidak ada item pada filter ini. Coba filter Semua.</p>
        )}
        <div className="rg-grid">
          {SLOT_AKSESORIS.includes(kategori as SlotAksesoris) &&
            penampilan[kategori] !== null &&
            filter === 'semua' && (
              <button
                type="button"
                className="rg-item"
                onClick={() => lepasSlot(kategori as SlotAksesoris)}
                aria-label={`Lepas aksesoris ${LABEL_SLOT[kategori as SlotAksesoris]}`}
              >
                <AvatarMini
                  jenisKelamin={jenisKelamin}
                  penampilan={{ ...penampilan, [kategori]: null }}
                  belakang={kategori === 'belakang'}
                />
                <strong>Tanpa {LABEL_SLOT[kategori as SlotAksesoris]}</strong>
                <small>Lepas</small>
              </button>
            )}
          {items.map((item) => {
            const dipakai = penampilan[kategori] === item.id
            const dicoba = coba?.item.id === item.id && coba.kategori === kategori
            const kelas = [
              'rg-item',
              dipakai ? 'rg-item--dipakai' : '',
              dicoba ? 'rg-item--dicoba' : '',
              item.rarity ? `rg-rarity-${item.rarity}` : '',
            ]
              .filter(Boolean)
              .join(' ')
            return (
              <button
                key={item.id}
                type="button"
                className={kelas}
                aria-pressed={dipakai || dicoba}
                aria-label={`${item.nama}, ${labelStatus(kategori, item)}${item.rarity ? `, ${LABEL_RARITY[item.rarity]}` : ''}`}
                onClick={() => pilihItem(kategori, item)}
              >
                <AvatarMini
                  jenisKelamin={jenisKelamin}
                  penampilan={
                    kategori === 'rambut' || kategori === 'warnaRambut'
                      ? // Pratinjau rambut tanpa topi OSIS/hijab supaya gaya
                        // rambutnya benar-benar terlihat beda (audit 18 Des).
                        { ...penampilan, kepala: null, hijab: null, [kategori]: item.id }
                      : { ...penampilan, [kategori]: item.id }
                  }
                  belakang={kategori === 'belakang'}
                />
                <strong>{item.nama}</strong>
                <small
                  className={
                    dipakai
                      ? 'rg-status-dipakai'
                      : item.harga !== null && item.harga > 0 && !dimilikiItem(inventaris, item)
                        ? 'rg-harga'
                        : undefined
                  }
                >
                  {item.rarity && item.rarity !== 'gratis' && item.rarity !== 'eksklusif'
                    ? `${LABEL_RARITY[item.rarity]} · `
                    : ''}
                  {labelStatus(kategori, item)}
                </small>
                {item.harga === null && item.syaratBuka && <small>{item.syaratBuka}</small>}
                {item.hargaKoinDaun !== undefined && !dimilikiItem(inventaris, item) && (
                  <small>
                    {item.harga} Koin Hijau di sini · {item.hargaKoinDaun} Koin Daun di Toko Kantin
                  </small>
                )}
              </button>
            )
          })}
        </div>
      </>
    )
  }

  const tabAksesoris = SLOT_AKSESORIS.includes(tab as SlotAksesoris)
  const filterTampil = tabAksesoris
    ? FILTER
    : FILTER.filter((f) => f.id === 'semua' || f.id === 'baru' || f.id === 'dimiliki')
  const barisFilter = (
    <div className="rg-filter" role="group" aria-label="Filter item">
      {filterTampil.map((f) => (
        <button
          key={f.id}
          type="button"
          aria-pressed={filter === f.id}
          className={filter === f.id ? 'rg-filter-btn rg-filter-btn--aktif' : 'rg-filter-btn'}
          onClick={() => {
            klik()
            setFilter(f.id)
          }}
        >
          {f.label}
        </button>
      ))}
    </div>
  )

  const pakaiSet = (set: SetBonus) => {
    // Hanya item yang terpakai bersamaan (satu per slot) yang dibeli
    // dan dipakai; item se-slot lain tidak ikut ditagih.
    const { terpakai, tidakIkut } = itemSetTerpakai(set, penampilan, inventaris)
    const belumPunya = terpakai.filter(({ item }) => !dimilikiItem(inventaris, item))
    const eksklusif = belumPunya.find(({ item }) => item.harga === null)
    if (eksklusif) {
      salah()
      setPesan(
        `${set.nama} belum bisa dipakai: ${eksklusif.item.nama} adalah item eksklusif yang belum bisa dibuka saat ini. ${eksklusif.item.syaratBuka ?? ''}`,
      )
      return
    }
    const total = belumPunya.reduce((n, { item }) => n + (item.harga ?? 0), 0)
    if (koinHijau < total) {
      salah()
      setPesan(
        `Koin Hijaumu belum cukup untuk ${set.nama}. Butuh ${total} Koin Hijau untuk item terpakai yang belum kamu punya (${belumPunya.map(({ item }) => item.nama).join(', ')}), kamu punya ${koinHijau}.`,
      )
      return
    }
    koin()
    setCoba(null)
    setCobaSet(null)
    for (const { slot, item } of terpakai) {
      if (dimilikiItem(inventaris, item)) {
        dispatch({ type: 'PAKAI_PENAMPILAN', kategori: slot, id: item.id })
      } else {
        dispatch({ type: 'BELI_PENAMPILAN', kategori: slot, id: item.id })
      }
    }
    const catatanTidakIkut =
      tidakIkut.length > 0
        ? ` Item se-slot lain (${tidakIkut.map((i) => i.nama).join(', ')}) tidak ikut dibeli atau dipakai; bisa dibeli terpisah di tab slotnya lalu diganti.`
        : ''
    setPesan(
      (total > 0
        ? `Kamu memakai ${terpakai.length} item ${set.nama} yang terpakai bersamaan (${total} Koin Hijau): ${terpakai.map(({ item }) => item.nama).join(', ')}. Gelar ${set.gelar} aktif.`
        : `Kamu memakai ${terpakai.length} item ${set.nama} yang terpakai bersamaan: ${terpakai.map(({ item }) => item.nama).join(', ')}. Gelar ${set.gelar} aktif.`) +
        catatanTidakIkut,
    )
  }

  const itemPresetTidakDiterapkan = (preset: (typeof penampilan.presetOutfit)[number]): string[] => {
    const kategori: KategoriPenampilan[] = [
      'rambut', 'warnaRambut', 'mata', 'ekspresi', 'alis', 'baju', 'bawah', 'sepatu',
      ...SLOT_AKSESORIS,
    ]
    const nama: string[] = []
    for (const k of kategori) {
      const id = preset.pilihan[k]
      if (!id) continue
      const it = KATALOG_PENAMPILAN[k].find((i) => i.id === id)
      if (!it) continue
      if (!dimilikiItem(inventaris, it)) nama.push(it.nama)
      else if (
        k === 'rambut' &&
        jenisKelamin &&
        !gayaRambutUntuk(jenisKelamin).some((i) => i.id === it.id)
      ) {
        nama.push(`${it.nama} (rambut karakter lain)`)
      }
    }
    return nama
  }

  const simpanPreset = () => {
    const nama = namaPreset.trim() || `Outfit ${penampilan.presetOutfit.length + 1}`
    if (
      penampilan.presetOutfit.length >= 5 &&
      !penampilan.presetOutfit.some((p) => p.nama === nama)
    ) {
      salah()
      setPesan('Preset outfit sudah penuh (maks 5). Hapus satu preset dulu, atau pakai nama yang sama untuk menimpa.')
      return
    }
    klik()
    dispatch({ type: 'SIMPAN_PRESET_OUTFIT', nama })
    setNamaPreset('')
    setPesan(
      coba || cobaSet
        ? `Preset "${nama}" disimpan dari penampilan aslimu. Item atau set yang sedang kamu coba di pratinjau tidak ikut tersimpan. Preset ikut simpanan akunmu.`
        : `Preset "${nama}" disimpan. Preset ikut simpanan akunmu.`,
    )
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ruang Ganti"
      className="rg-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        background: 'rgba(0,0,0,0.5)',
      }}
    >
      <section className="aia-card rg-panel" aria-labelledby="aia-ruang-ganti-title">
        <div className="rg-kepala">
          <div>
            <span className="aia-kicker">Di rumah · Lemari</span>
            <h2 id="aia-ruang-ganti-title" className="aia-section-title" style={{ margin: 0 }}>
              Ruang Ganti
            </h2>
          </div>
          <span className="aia-chip" aria-label={`Koin Hijau kamu ${koinHijau}`}>
            <Coins aria-hidden="true" style={{ width: 16, height: 16, verticalAlign: -3 }} /> {koinHijau} Koin Hijau
          </span>
          <button type="button" className="aia-icon-btn rg-tutup" onClick={onTutup} aria-label="Tutup Ruang Ganti">
            <X aria-hidden="true" />
          </button>
        </div>

        <div className="rg-isi">
          <div className="rg-pratinjau">
            <div className="rg-panggung">
              <div className={`rg-napas rg-pixel-besar${zoomKepala ? ' rg-zoom-kepala' : ''}`} role="img" aria-label="Pratinjau karakter pixelmu dengan penampilan yang dipilih">
                <PixelAvatar nama={namaSpritePemain(jenisKelamin, penampilanPratinjau.hijab)} tinggi={zoomKepala ? 300 : 230} jalan={!belakang} belakang={belakang} ekspresi="semangat" />
                <span className="rg-pixel-item-aktif">
                  {[penampilanPratinjau.kepala, penampilanPratinjau.wajah, penampilanPratinjau.leher, penampilanPratinjau.bahu, penampilanPratinjau.depan, penampilanPratinjau.belakang, penampilanPratinjau.pinggang].filter(Boolean).length} item terpasang
                </span>
              </div>
            </div>
            <div className="rg-pratinjau-tombol">
              <button
                type="button"
                className="rg-kecil-btn"
                aria-pressed={belakang}
                onClick={() => {
                  klik()
                  setBelakang((b) => !b)
                }}
              >
                <RotateCw aria-hidden="true" style={{ width: 16, height: 16 }} />
                {belakang ? 'Lihat Depan' : 'Lihat Belakang'}
              </button>
              <button
                type="button"
                className="rg-kecil-btn"
                aria-pressed={zoomKepala}
                onClick={() => {
                  klik()
                  setZoomKepala((z) => !z)
                }}
              >
                {zoomKepala ? (
                  <ZoomOut aria-hidden="true" style={{ width: 16, height: 16 }} />
                ) : (
                  <ZoomIn aria-hidden="true" style={{ width: 16, height: 16 }} />
                )}
                {zoomKepala ? 'Zoom Badan' : 'Zoom Kepala'}
              </button>
            </div>
            <p>{save.nickname || 'Karaktermu'} · {jenisKelamin === 'siswi' ? 'Siswi' : 'Siswa'}</p>
            <div className="rg-pixel-jalan" aria-label="Pratinjau sprite pixel di peta">
              <PixelAvatar nama={namaSpritePemain(jenisKelamin, penampilanPratinjau.hijab)} tinggi={72} jalan />
              <span>Sprite pixel di peta</span>
            </div>
            {setBerjalan.map(({ set }) => (
              <span key={set.id} className="aia-chip rg-gelar">
                Gelar: {set.gelar}
              </span>
            ))}
            {coba && (
              <div className="rg-coba" role="group" aria-label={`Mencoba ${coba.item.nama}`}>
                <strong>
                  Mencoba: {coba.item.nama}
                  {coba.item.rarity ? ` (${LABEL_RARITY[coba.item.rarity]})` : ''}
                </strong>
                {coba.item.deskripsi && <small>{coba.item.deskripsi}</small>}
                {coba.item.harga === null ? (
                  <small>
                    Item eksklusif ini belum bisa dibuka atau dimiliki saat ini. Kamu hanya
                    mencobanya di pratinjau. {coba.item.syaratBuka ?? ''}
                  </small>
                ) : (
                  <small>
                    Harga {coba.item.harga} Koin Hijau di Ruang Ganti · Saldo kamu {koinHijau} Koin
                    Hijau
                    {coba.item.hargaKoinDaun !== undefined &&
                      ` · Kostum lama ini juga dijual di Toko Kantin seharga ${coba.item.hargaKoinDaun} Koin Daun; membeli di salah satu tempat membuatnya dimiliki di keduanya`}
                  </small>
                )}
                <div className="rg-coba-tombol">
                  {coba.item.harga !== null && (
                    <button type="button" className="aia-btn aia-btn-aksi rg-bayar" onClick={bayarCoba}>
                      Bayar {coba.item.harga} Koin Hijau
                    </button>
                  )}
                  <button
                    type="button"
                    className="rg-kecil-btn"
                    aria-pressed={bandingkan}
                    onClick={() => {
                      klik()
                      setBandingkan((b) => !b)
                    }}
                  >
                    {bandingkan ? 'Lihat Sesudah' : 'Bandingkan'}
                  </button>
                  <button
                    type="button"
                    className="rg-kecil-btn"
                    onClick={() => {
                      klik()
                      setCoba(null)
                      setBandingkan(false)
                      setPesan('Batal mencoba. Penampilanmu tidak berubah.')
                    }}
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
            {cobaSet && (
              <div className="rg-coba" role="group" aria-label={`Mencoba set ${cobaSet.nama}`}>
                <strong>Mencoba set: {cobaSet.nama}</strong>
                <small>
                  Ini hanya pratinjau{' '}
                  {itemSetTerpakai(cobaSet, penampilan, inventaris).terpakai.length} item yang
                  terpakai bersamaan; belum dibeli dan belum dipakai. Gelar {cobaSet.gelar} baru
                  aktif setelah set dipakai.
                </small>
                <div className="rg-coba-tombol">
                  <button
                    type="button"
                    className="rg-kecil-btn"
                    onClick={() => {
                      klik()
                      setCobaSet(null)
                      setBandingkan(false)
                      setPesan('Batal mencoba set. Penampilanmu tidak berubah.')
                    }}
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="rg-kanan">
            <div className="rg-tab-bungkus">
            <div className="rg-tab" role="tablist" aria-label="Kategori penampilan">
              {TAB.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  className={tab === t.id ? 'rg-tab-btn rg-tab-btn--aktif' : 'rg-tab-btn'}
                  onClick={() => {
                    klik()
                    setTab(t.id)
                    if (!SLOT_AKSESORIS.includes(t.id as SlotAksesoris)) {
                      setFilter((f) =>
                        f === 'semua' || f === 'baru' || f === 'dimiliki' ? f : 'semua',
                      )
                    }
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <span className="rg-geser-isyarat" aria-hidden="true">Geser ›</span>
            </div>

            {pesan && (
              <p className="aia-muted rg-pesan" role="status" aria-live="polite">
                {pesan}
              </p>
            )}

            {tab === 'karakter' && (
              <>
                <p className="aia-muted" style={{ marginTop: 0 }}>
                  Karakter bisa diganti kapan saja di sini. Gaya rambut mengikuti karakter yang
                  dipilih; kepemilikan item tidak hilang.
                </p>
                <div className="rg-grid">
                  {(
                    [
                      { id: 'siswa' as const, nama: 'Siswa', deskripsi: 'Celana panjang' },
                      { id: 'siswi' as const, nama: 'Siswi', deskripsi: 'Rok' },
                    ]
                  ).map((pilihan) => {
                    const dipilih = jenisKelamin === pilihan.id
                    return (
                      <button
                        key={pilihan.id}
                        type="button"
                        className={dipilih ? 'rg-item rg-item--dipakai' : 'rg-item'}
                        aria-pressed={dipilih}
                        onClick={() => {
                          klik()
                          setCoba(null)
                          setCobaSet(null)
                          dispatch({ type: 'PILIH_KARAKTER', jenisKelamin: pilihan.id })
                          setPesan(`Karaktermu sekarang ${pilihan.nama}.`)
                        }}
                      >
                        <AvatarMini
                          jenisKelamin={pilihan.id}
                          penampilan={normalisasiPenampilan(penampilan, null, pilihan.id)}
                        />
                        <strong>{pilihan.nama}</strong>
                        <small className={dipilih ? 'rg-status-dipakai' : undefined}>
                          {dipilih ? 'Dipakai' : pilihan.deskripsi}
                        </small>
                      </button>
                    )
                  })}
                </div>
              </>
            )}

            {tab === 'rambut' && (
              <>
                {barisFilter}
                <h3 className="rg-subjudul">
                  Gaya Rambut {jenisKelamin === 'siswi' ? 'Siswi' : 'Siswa'}
                </h3>
                {gridKategori('rambut', gayaRambutUntuk(jenisKelamin))}
                <h3 className="rg-subjudul">Warna Rambut</h3>
                {gridKategori('warnaRambut')}
              </>
            )}

            {tab === 'kulit-badan' && (
              <>
                <h3 className="rg-subjudul">Warna Kulit</h3>
                <div className="rg-swatch-baris" role="group" aria-label="Warna kulit">
                  {WARNA_KULIT.map((warna, i) => (
                    <button
                      key={warna}
                      type="button"
                      className={penampilan.warnaKulit === i ? 'rg-swatch rg-swatch--dipakai' : 'rg-swatch'}
                      style={{ background: warna }}
                      aria-label={`Warna kulit ${i + 1}`}
                      aria-pressed={penampilan.warnaKulit === i}
                      onClick={() => {
                        klik()
                        dispatch({ type: 'ATUR_PENAMPILAN', patch: { warnaKulit: i } })
                        setPesan(`Warna kulit ${i + 1} dipakai.`)
                      }}
                    />
                  ))}
                </div>
                <h3 className="rg-subjudul">Tipe Badan</h3>
                <div className="rg-grid">
                  {TIPE_BADAN.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      className={penampilan.tipeBadan === b.id ? 'rg-item rg-item--dipakai' : 'rg-item'}
                      aria-pressed={penampilan.tipeBadan === b.id}
                      onClick={() => {
                        klik()
                        dispatch({ type: 'ATUR_PENAMPILAN', patch: { tipeBadan: b.id } })
                        setPesan(`Tipe badan ${b.nama} dipakai.`)
                      }}
                    >
                      <AvatarMini jenisKelamin={jenisKelamin} penampilan={{ ...penampilan, tipeBadan: b.id }} />
                      <strong>{b.nama}</strong>
                      <small>{penampilan.tipeBadan === b.id ? 'Dipakai' : 'Gratis'}</small>
                    </button>
                  ))}
                </div>
                <h3 className="rg-subjudul">Tinggi</h3>
                <div className="rg-grid">
                  {PILIHAN_TINGGI.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={penampilan.tinggi === t.id ? 'rg-item rg-item--dipakai' : 'rg-item'}
                      aria-pressed={penampilan.tinggi === t.id}
                      onClick={() => {
                        klik()
                        dispatch({ type: 'ATUR_PENAMPILAN', patch: { tinggi: t.id } })
                        setPesan(`Tinggi ${t.nama} dipakai.`)
                      }}
                    >
                      <AvatarMini jenisKelamin={jenisKelamin} penampilan={{ ...penampilan, tinggi: t.id }} />
                      <strong>{t.nama}</strong>
                      <small>{penampilan.tinggi === t.id ? 'Dipakai' : 'Gratis'}</small>
                    </button>
                  ))}
                </div>
                <h3 className="rg-subjudul">Hijab</h3>
                {jenisKelamin !== 'siswi' ? (
                  <p className="aia-muted">Hijab tersedia untuk karakter Siswi.</p>
                ) : (
                  <>
                    <div className="rg-grid">
                      <button
                        type="button"
                        className={!penampilan.hijab ? 'rg-item rg-item--dipakai' : 'rg-item'}
                        aria-pressed={!penampilan.hijab}
                        onClick={() => {
                          klik()
                          dispatch({ type: 'ATUR_PENAMPILAN', patch: { hijab: null } })
                          setPesan('Hijab dilepas.')
                        }}
                      >
                        <AvatarMini jenisKelamin={jenisKelamin} penampilan={{ ...penampilan, hijab: null }} />
                        <strong>Tanpa Hijab</strong>
                        <small>{!penampilan.hijab ? 'Dipakai' : 'Gratis'}</small>
                      </button>
                      {MODEL_HIJAB.map((m) => {
                        const dipakai = penampilan.hijab?.model === m.id
                        const warnaId = penampilan.hijab?.warna ?? 'putih'
                        return (
                          <button
                            key={m.id}
                            type="button"
                            className={dipakai ? 'rg-item rg-item--dipakai' : 'rg-item'}
                            aria-pressed={dipakai}
                            onClick={() => {
                              klik()
                              dispatch({
                                type: 'ATUR_PENAMPILAN',
                                patch: { hijab: { model: m.id, warna: warnaId } },
                              })
                              setPesan(`Hijab ${m.nama} dipakai.`)
                            }}
                          >
                            <AvatarMini
                              jenisKelamin={jenisKelamin}
                              penampilan={{ ...penampilan, hijab: { model: m.id, warna: warnaId } }}
                            />
                            <strong>{m.nama}</strong>
                            <small>{dipakai ? 'Dipakai' : 'Gratis'}</small>
                          </button>
                        )
                      })}
                    </div>
                    <h3 className="rg-subjudul">Warna Hijab</h3>
                    <div className="rg-swatch-baris" role="group" aria-label="Warna hijab">
                      {WARNA_HIJAB.map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          className={
                            penampilan.hijab?.warna === w.id ? 'rg-swatch rg-swatch--dipakai' : 'rg-swatch'
                          }
                          style={{ background: w.warna }}
                          aria-label={`Hijab warna ${w.nama}`}
                          aria-pressed={penampilan.hijab?.warna === w.id}
                          onClick={() => {
                            klik()
                            dispatch({
                              type: 'ATUR_PENAMPILAN',
                              patch: {
                                hijab: { model: penampilan.hijab?.model ?? 'segi-empat', warna: w.id },
                              },
                            })
                            setPesan(`Hijab warna ${w.nama} dipakai.`)
                          }}
                        />
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            {tab === 'set' && (
              <>
                <p className="aia-muted" style={{ marginTop: 0 }}>
                  Memakai 3 item atau lebih dari satu set bersamaan mengaktifkan partikel di
                  pratinjau ini dan di peta, serta gelar set di sini dan di Profil. Satu slot
                  hanya bisa memakai satu item, jadi memakai set hanya membeli item yang terpakai
                  bersamaan; item se-slot lain tidak ikut ditagih. Ketuk kartu untuk melihat
                  pratinjaunya.
                </p>
                <div className="rg-grid rg-grid--lebar">
                  {SET_BONUS.map((set) => {
                    const { terpakai, tidakIkut } = itemSetTerpakai(set, penampilan, inventaris)
                    const dimiliki = set.item.filter((i) => dimilikiItem(inventaris, i)).length
                    const belumPunya = terpakai.filter(({ item }) => !dimilikiItem(inventaris, item))
                    const total = belumPunya.reduce((n, { item }) => n + (item.harga ?? 0), 0)
                    const adaEksklusif = belumPunya.some(({ item }) => item.harga === null)
                    const sudahDipakaiSemua = terpakai.every(
                      ({ slot, item }) => penampilan[slot] === item.id,
                    )
                    const pratinjauSet = { ...penampilan }
                    for (const { slot, item } of terpakai) pratinjauSet[slot] = item.id
                    return (
                      <div key={set.id} className={sudahDipakaiSemua ? 'rg-item rg-item--dipakai' : 'rg-item'}>
                        <button
                          type="button"
                          className="rg-set-pratinjau"
                          aria-label={`Pratinjau ${set.nama}`}
                          onClick={() => {
                            klik()
                            setCoba(null)
                            setBandingkan(false)
                            setCobaSet(cobaSet?.id === set.id ? null : set)
                          }}
                        >
                          <AvatarMini jenisKelamin={jenisKelamin} penampilan={pratinjauSet} />
                          <strong>{set.nama}</strong>
                          <small>
                            Gelar {set.gelar} · {dimiliki}/{set.item.length} item dimiliki
                          </small>
                          <small>
                            Terpakai bersamaan: {terpakai.map(({ item }) => item.nama).join(', ')}
                          </small>
                          {tidakIkut.length > 0 && (
                            <small>
                              Tidak ikut dibeli atau dipakai (se-slot):{' '}
                              {tidakIkut.map((i) => i.nama).join(', ')}. Bisa dibeli terpisah di
                              tab slotnya lalu diganti.
                            </small>
                          )}
                        </button>
                        <button
                          type="button"
                          className="aia-btn aia-btn-aksi rg-set-tombol"
                          disabled={sudahDipakaiSemua}
                          onClick={() => pakaiSet(set)}
                        >
                          {sudahDipakaiSemua
                            ? 'Set Aktif — Sudah Dipakai'
                            : adaEksklusif
                              ? 'Ada Item Eksklusif Belum Bisa Dibuka'
                              : total > 0
                                ? `Pakai ${terpakai.length} Item Set (${total} Koin Hijau)`
                                : `Pakai ${terpakai.length} Item Set`}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </>
            )}

            {tab === 'preset' && (
              <>
                <p className="aia-muted" style={{ marginTop: 0 }}>
                  Simpan penampilan sekarang sebagai preset (maks 5). Preset ikut simpanan akun.
                  Saat dimuat, hanya item yang gratis atau sudah kamu miliki yang diterapkan;
                  item lain akan disebut namanya dan tidak diterapkan.
                </p>
                {(coba || cobaSet) && (
                  <p className="aia-muted" role="status">
                    Kamu sedang mencoba {coba ? coba.item.nama : cobaSet?.nama} di pratinjau.
                    Menyimpan preset akan menyimpan penampilan aslimu, bukan yang sedang dicoba.
                  </p>
                )}
                <div className="rg-preset-form">
                  <label htmlFor="rg-nama-preset">Nama preset</label>
                  <input
                    id="rg-nama-preset"
                    type="text"
                    value={namaPreset}
                    maxLength={30}
                    placeholder={`Outfit ${penampilan.presetOutfit.length + 1}`}
                    onChange={(e) => setNamaPreset(e.target.value)}
                  />
                  <button type="button" className="aia-btn aia-btn-aksi" onClick={simpanPreset}>
                    Simpan Preset
                  </button>
                </div>
                {penampilan.presetOutfit.length === 0 && (
                  <p className="aia-muted">Belum ada preset tersimpan.</p>
                )}
                <div className="rg-grid rg-grid--lebar">
                  {penampilan.presetOutfit.map((preset, i) => (
                    <div key={`${preset.nama}-${i}`} className="rg-item">
                      <AvatarMini
                        jenisKelamin={jenisKelamin}
                        penampilan={{ ...preset.pilihan, presetOutfit: penampilan.presetOutfit }}
                      />
                      <strong>{preset.nama}</strong>
                      <div className="rg-coba-tombol">
                        <button
                          type="button"
                          className="aia-btn aia-btn-aksi rg-set-tombol"
                          onClick={() => {
                            klik()
                            setCoba(null)
                            setCobaSet(null)
                            const tidakDiterapkan = itemPresetTidakDiterapkan(preset)
                            dispatch({ type: 'MUAT_PRESET_OUTFIT', indeks: i })
                            setPesan(
                              tidakDiterapkan.length > 0
                                ? `Preset "${preset.nama}" dimuat, kecuali ${tidakDiterapkan.join(', ')} yang belum kamu miliki sehingga tidak diterapkan.`
                                : `Preset "${preset.nama}" dimuat.`,
                            )
                          }}
                        >
                          Muat
                        </button>
                        <button
                          type="button"
                          className="rg-kecil-btn"
                          onClick={() => {
                            klik()
                            dispatch({ type: 'HAPUS_PRESET_OUTFIT', indeks: i })
                            setPesan(`Preset "${preset.nama}" dihapus.`)
                          }}
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {tab !== 'karakter' &&
              tab !== 'rambut' &&
              tab !== 'kulit-badan' &&
              tab !== 'set' &&
              tab !== 'preset' && (
                <>
                  {barisFilter}
                  {tab === 'mata' && (
                    <p className="aia-muted" style={{ marginTop: 0 }}>
                      Catatan: Mata Tegas menggambar alis tegasnya sendiri. Selama Mata Tegas
                      dipakai, pilihan alis di tab Alis tidak tampil.
                    </p>
                  )}
                  {tab === 'alis' && penampilan.mata === 'tegas' && (
                    <p className="aia-muted" style={{ marginTop: 0 }}>
                      Kamu sedang memakai Mata Tegas, jadi alis mengikuti Mata Tegas dan pilihan
                      alis di sini belum tampil. Ganti mata dulu bila ingin alis pilihanmu terlihat.
                    </p>
                  )}
                  {gridKategori(tab)}
                </>
              )}
          </div>
        </div>

        <div className="aia-actions">
          <button
            type="button"
            className="aia-btn aia-btn-aksi"
            onClick={() => {
              playPop()
              onTutup()
            }}
          >
            Selesai
          </button>
        </div>
      </section>
    </div>
  )
}
