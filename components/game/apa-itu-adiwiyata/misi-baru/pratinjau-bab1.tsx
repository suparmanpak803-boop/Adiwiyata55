'use client'

// Pembungkus pratinjau lokal rombak misi (Fase 2 Bab 1, diperluas
// Fase 3) untuk penilaian tampilan dan tangkapan layar tanpa akun
// pengguna. Hanya dirender dari rute /game/pratinjau-bab1 yang
// bergerbang env server MISI_BARU_PRATINJAU=1 (mati secara bawaan,
// 404 di produksi). Tanpa login, simpanan server tidak pernah terisi:
// dispatch hanya mengubah state di memori dan kiriman ke server
// ditolak sesi, jadi tidak ada data akun sungguhan yang berubah.
// Ini simulator lokal, bukan HP fisik dan bukan login sungguhan.
//
// Parameter pratinjau (hanya di rute bergerbang env ini):
//   ?bab=2..6     mulai dari peta titik bab itu (bab sebelumnya selesai)
//   ?bab=7        sesudah Bab 6, titik Hari Penilaian di plaza
//   ?layar=galeri|peta-bab|papan|hp|penilaian
//   ?tambahan=<id misi tambahan>  langsung adegan misi tambahan itu
//   ?sampul=bab1..bab6|penilaian|<id misi tambahan>  langsung sampulnya,
//     dengan penampilan khas (hoodie, topi, kacamata, ransel) supaya
//     terbukti avatar Ruang Ganti pemain yang tampil di sampul
// Tanpa parameter: peta Gerbang, titik Bab 1, alur penuh seperti game.

import { useEffect, useRef, useState } from 'react'
import { CampaignProvider, useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { freshSave } from '@/lib/apa-itu-adiwiyata/storage'
import {
  SEKUTU_BAB,
  cuplikanDari,
  freshCeritaBaru,
  type CeritaBaruSave,
  type MisiTambahanBaruId,
} from '@/lib/apa-itu-adiwiyata/misi-baru/cerita-baru'
import { TITIK_BAB_BARU, type TitikBaru } from '@/lib/apa-itu-adiwiyata/misi-baru/titik-baru'
import type { PetaId } from '@/lib/apa-itu-adiwiyata/content/peta'
import { Jelajah } from '../jelajah'
import { Ensiklopedia } from '../ensiklopedia'
import { Rumah } from '../rumah'
import { RuangGanti } from '../ruang-ganti'
import { TokoKantin } from '../toko-kantin'
import { Leaderboard } from '../leaderboard'
import { Profil } from '../profil'
import { Bab1Gerbang } from './bab1-gerbang'
import { Bab2Kantin } from './bab2-kantin'
import { Bab3Magi } from './bab3-magi'
import { Bab4Kebun } from './bab4-kebun'
import { Bab5Air } from './bab5-air'
import { Bab6Lampu } from './bab6-lampu'
import { MisiTambahanBaru } from './misi-tambahan-baru'
import { GaleriEnding, HariPenilaian } from './hari-penilaian'
import { HpSiswaBaru, PapanKondisiBaru, PetaBabBaru } from './layar-baru'
import { TasPagi } from '../minigames/tas-pagi'
import { PilahSampah } from '../minigames/pilah-sampah'
import '../apa-itu-adiwiyata.css'

type LayarPratinjau =
  | 'peta'
  | 'bab'
  | 'tambahan'
  | 'penilaian'
  | 'galeri'
  | 'peta-bab'
  | 'papan'
  | 'hp'
  | 'ensiklopedia'
  | 'rumah'
  | 'ruang-ganti'
  | 'toko'
  | 'peringkat'
  | 'profil'
  | 'tangkap'
  | 'pilah'

/** Keadaan cerita benih simulator: bab sebelum `babBerikut` dianggap
 * selesai sungguhan (sekutu + pin), cuplikan tiap bab tersedia untuk
 * ulang dari bab, dan galeri punya satu ending contoh. */
function ceritaBenih(babBerikut: number): CeritaBaruSave {
  const cerita = freshCeritaBaru()
  cerita.mulai = babBerikut > 1
  cerita.babBerikut = Math.min(7, Math.max(1, babBerikut))
  for (let bab = 1; bab < cerita.babBerikut; bab++) {
    cerita.babSelesai.push(bab)
    cerita.hadiahBab.push(bab)
    cerita.sekutu.push(bab === 1 ? 'dimas' : SEKUTU_BAB[bab])
    cerita.pilihan[`bab${bab}-keputusan`] = 'beresin'
    cerita.pilihan[`bab${bab}-ajak`] = 'sekutu'
    cerita.pilihan[`bab${bab}-plastik`] = 'dengar'
    cerita.miniTerbaik[`bab${bab}`] = 15
  }
  cerita.pin = ['bersih', 'sampah', 'inovasi', 'hijau', 'air', 'energi'].slice(0, Math.max(0, cerita.babBerikut - 1))
  cerita.aspek = { bersih: 72, sampah: 68, hijau: 64, air: 66, energi: 62, inovasi: 70 }
  cerita.hatiPlastik = Math.min(6, Math.max(0, cerita.babBerikut - 1))
  for (let bab = 1; bab <= 6; bab++) cerita.cuplikan[String(bab)] = cuplikanDari(cerita)
  if (cerita.babBerikut >= 7) {
    cerita.endingDidapat = ['langkah-pertama']
    cerita.endingTerakhir = 'langkah-pertama'
    cerita.hadiahEnding = ['langkah-pertama']
    cerita.lencanaCerita = ['ending-langkah-pertama']
  }
  return cerita
}

function IsiPratinjau() {
  const { save, dispatch } = useCampaign()
  const [layar, setLayar] = useState<LayarPratinjau>('peta')
  // Audit playtest 17 Des 2026: pil layar pratinjau dilipat di balik
  // satu tombol Menu layar (seperti Menu produksi) dan lapisannya di
  // bawah modal Panduan, supaya tidak menimpa modal dan HUD HP ringan.
  const [menuLayarTerbuka, setMenuLayarTerbuka] = useState(false)
  const [babAktif, setBabAktif] = useState(1)
  const [tambahanAktif, setTambahanAktif] = useState<MisiTambahanBaruId>('pensi')
  const [pesan, setPesan] = useState<string | null>(null)
  const benihRef = useRef(false)

  // Benih simulator sekali dari parameter URL, lalu layar awalnya.
  useEffect(() => {
    if (benihRef.current) return
    benihRef.current = true
    const params = new URLSearchParams(window.location.search)
    const babParam = Number(params.get('bab') ?? '1')
    const babBerikut = Number.isFinite(babParam) ? Math.min(7, Math.max(1, babParam)) : 1
    const titikAwal = TITIK_BAB_BARU.find((t) => t.bab === Math.min(6, babBerikut))
    const benih = freshSave('Pratinjau')
    benih.jenisKelamin = 'siswa'
    benih.penampilan = {
      ...benih.penampilan,
      baju: 'hoodie',
      kepala: 'topi-osis',
      wajah: 'kacamata-bulat',
      belakang: 'ransel-daur-ulang',
      pinggang: 'ikat-pinggang-sekolah',
    }
    benih.ceritaBaru = ceritaBenih(babBerikut)
    benih.petaAktif = babBerikut >= 7 ? 'gerbang' : (titikAwal?.peta ?? 'gerbang')
    dispatch({ type: 'LOAD', save: benih })
    const layarParam = params.get('layar')
    const tambahanParam = params.get('tambahan') as MisiTambahanBaruId | null
    const sampulParam = params.get('sampul')
    if (sampulParam?.startsWith('bab')) {
      setBabAktif(Math.min(6, Math.max(1, Number(sampulParam.slice(3)) || 1)))
      setLayar('bab')
    } else if (sampulParam === 'penilaian') {
      setLayar('penilaian')
    } else if (sampulParam) {
      setTambahanAktif(sampulParam as MisiTambahanBaruId)
      setLayar('tambahan')
    } else if (tambahanParam) {
      setTambahanAktif(tambahanParam)
      setLayar('tambahan')
    } else if (layarParam === 'galeri' || layarParam === 'peta-bab' || layarParam === 'papan' || layarParam === 'hp' || layarParam === 'penilaian' || layarParam === 'ensiklopedia' || layarParam === 'rumah' || layarParam === 'ruang-ganti' || layarParam === 'toko' || layarParam === 'peringkat' || layarParam === 'profil' || layarParam === 'tangkap' || layarParam === 'pilah') {
      setLayar(layarParam)
    }
  }, [dispatch])

  const masukTitik = (titik: TitikBaru, dariPetaBab = false) => {
    setPesan(null)
    dispatch({ type: 'SET_PETA_AKTIF', peta: titik.peta })
    if (titik.jenis === 'bab' && titik.bab) {
      setBabAktif(titik.bab)
      if (dariPetaBab) {
        setPesan(`Berjalanlah ke titik ${titik.label} di peta, lalu ketuk titiknya.`)
        setLayar('peta')
      } else {
        setLayar('bab')
      }
      return
    }
    if (titik.jenis === 'tambahan' && titik.misiId) {
      setTambahanAktif(titik.misiId)
      setLayar('tambahan')
      return
    }
    if (dariPetaBab) {
      setPesan('Berjalanlah ke titik Hari Penilaian di plaza Gerbang, lalu ketuk titiknya.')
      setLayar('peta')
    } else {
      setLayar('penilaian')
    }
  }

  const kembaliPeta = (peta: PetaId, teks: string) => {
    dispatch({ type: 'SET_PETA_AKTIF', peta })
    setPesan(teks)
    setLayar('peta')
  }

  const ulangDariBab = (bab: number) => {
    dispatch({ type: 'ULANG_DARI_BAB_BARU', bab })
    const titik = TITIK_BAB_BARU.find((t) => t.bab === bab)
    if (titik) kembaliPeta(titik.peta, `Ulang dari ${titik.label}. Berjalanlah ke titiknya di peta.`)
  }

  const titikBab = TITIK_BAB_BARU.find((t) => t.bab === babAktif) ?? TITIK_BAB_BARU[0]
  const propsBab = {
    onExit: () => kembaliPeta(titikBab.peta, `Kembali ke peta. ${titikBab.label} bisa dilanjutkan dari titiknya.`),
    onSelesai: (hasil: 'selesai' | 'ditolak') =>
      kembaliPeta(
        titikBab.peta,
        hasil === 'ditolak'
          ? `${titikBab.label} belum bisa dicatat selesai. Tidak ada aspek atau hadiah yang berubah.`
          : `${titikBab.label} selesai. Kamu kembali ke peta.`,
      ),
  }

  return (
    <div className="aia-shell" data-layar={layar}>
      {pesan && layar === 'peta' && (
        <p
          role="status"
          style={{
            position: 'fixed',
            top: 12,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 40,
            margin: 0,
            padding: '10px 16px',
            borderRadius: 999,
            background: 'rgba(10, 35, 55, 0.9)',
            color: '#fff',
            fontWeight: 700,
            maxWidth: 'calc(100vw - 32px)',
            textAlign: 'center',
          }}
        >
          {pesan}
        </p>
      )}
      {layar === 'peta' && (
        <>
          <div style={{ position: 'fixed', top: 56, right: 12, zIndex: 40, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
            <button
              type="button"
              className="aia-btn aia-btn-primary"
              style={{ minHeight: 44 }}
              aria-expanded={menuLayarTerbuka}
              onClick={() => setMenuLayarTerbuka((v) => !v)}
            >
              Menu layar
            </button>
            {menuLayarTerbuka && (
              <nav aria-label="Layar cerita baru pratinjau" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(
                  [
                    ['peta-bab', 'Peta Bab'],
                    ['papan', 'Papan Kondisi'],
                    ['hp', 'HP Siswa'],
                    ['galeri', 'Galeri Ending'],
                  ] as [LayarPratinjau, string][]
                ).map(([tujuan, label]) => (
                  <button
                    key={tujuan}
                    type="button"
                    className="aia-btn aia-btn-primary"
                    style={{ minHeight: 44 }}
                    onClick={() => {
                      setMenuLayarTerbuka(false)
                      setLayar(tujuan)
                    }}
                  >
                    {label}
                  </button>
                ))}
              </nav>
            )}
          </div>
          <Jelajah
            petaId={save.petaAktif === 'rumah' ? 'gerbang' : save.petaAktif}
            masuk={null}
            onPindahPeta={(peta) => dispatch({ type: 'SET_PETA_AKTIF', peta })}
            onPlayChapter={() => setPesan('Pratinjau: misi lama tidak dibuka dari sini.')}
            onPlayTugas={() => setPesan('Pratinjau: misi lama tidak dibuka dari sini.')}
            onPlayTangkap={() => setPesan('Pratinjau: arkade tidak dibuka dari sini.')}
            onPlayKuis={() => setPesan('Pratinjau: arkade tidak dibuka dari sini.')}
            onPlayTrashketball={() => setPesan('Pratinjau: arkade tidak dibuka dari sini.')}
            onOpenPanduan={() => setPesan('Berjalanlah ke titik berdenyut di peta, lalu ketuk titiknya.')}
            mintaPanduanPeta={0}
            onOpenToko={() => setPesan('Pratinjau: toko tidak dibuka dari sini.')}
            onOpenEcoShop={() => setPesan('Pratinjau: toko tidak dibuka dari sini.')}
            onPulang={() => setPesan('Pratinjau: tetap di sekolah ya.')}
            titikBaru
            onMasukTitikBaru={(titik) => masukTitik(titik)}
          />
        </>
      )}
      {layar === 'bab' &&
        (babAktif === 2 ? (
          <Bab2Kantin {...propsBab} />
        ) : babAktif === 3 ? (
          <Bab3Magi {...propsBab} />
        ) : babAktif === 4 ? (
          <Bab4Kebun {...propsBab} />
        ) : babAktif === 5 ? (
          <Bab5Air {...propsBab} />
        ) : babAktif === 6 ? (
          <Bab6Lampu {...propsBab} />
        ) : (
          <Bab1Gerbang {...propsBab} />
        ))}
      {layar === 'tambahan' && (
        <MisiTambahanBaru
          misiId={tambahanAktif}
          onExit={() => kembaliPeta(save.petaAktif === 'rumah' ? 'gerbang' : save.petaAktif, 'Kembali ke peta.')}
          onSelesai={(hasil) =>
            kembaliPeta(
              save.petaAktif === 'rumah' ? 'gerbang' : save.petaAktif,
              hasil === 'ulang'
                ? 'Misi tambahan selesai dimainkan ulang, tanpa hadiah. Kamu kembali ke peta.'
                : hasil === 'ditolak'
                  ? 'Misi tambahan belum bisa dicatat selesai. Kamu kembali ke peta.'
                  : 'Misi tambahan selesai. Kamu kembali ke peta.',
            )
          }
        />
      )}
      {layar === 'penilaian' && (
        <HariPenilaian
          onExit={() => kembaliPeta('gerbang', 'Kembali ke plaza Gerbang.')}
          onSelesai={(hasil) =>
            hasil === 'ditolak'
              ? kembaliPeta('gerbang', 'Hari Penilaian belum dicatat karena Bab 6 belum tercatat selesai.')
              : setLayar('galeri')
          }
        />
      )}
      {layar === 'galeri' && <GaleriEnding onExit={() => setLayar('peta')} onUlangDariBab={ulangDariBab} />}
      {layar === 'peta-bab' && (
        <PetaBabBaru
          onExit={() => setLayar('peta')}
          onMasukTitik={(titik) => masukTitik(titik, true)}
          onBukaGaleri={() => setLayar('galeri')}
          onBukaPapan={() => setLayar('papan')}
          onBukaHp={() => setLayar('hp')}
        />
      )}
      {layar === 'papan' && <PapanKondisiBaru onExit={() => setLayar('peta-bab')} />}
      {layar === 'hp' && <HpSiswaBaru onExit={() => setLayar('peta-bab')} />}
      {layar === 'ensiklopedia' && <Ensiklopedia misiBaru />}
      {layar === 'rumah' && <Rumah onBerangkat={() => setLayar('peta')} onOpenPanduan={() => {}} mintaPanduanPeta={0} />}
      {layar === 'ruang-ganti' && <RuangGanti onTutup={() => setLayar('peta')} />}
      {layar === 'toko' && <TokoKantin onExit={() => setLayar('peta')} />}
      {layar === 'peringkat' && <Leaderboard />}
      {layar === 'profil' && <Profil onOpenPanduan={() => {}} onOpenToko={() => setLayar('toko')} />}
      {layar === 'tangkap' && <TasPagi chapterId="gerbang" stageIndex={1} onStageComplete={() => setLayar('peta')} />}
      {layar === 'pilah' && <PilahSampah chapterId="kantin" stageIndex={0} onStageComplete={() => setLayar('peta')} />}
    </div>
  )
}

export function PratinjauBab1() {
  return (
    <CampaignProvider>
      <IsiPratinjau />
    </CampaignProvider>
  )
}
