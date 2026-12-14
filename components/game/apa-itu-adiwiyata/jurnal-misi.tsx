'use client'

// Jurnal misi + level pemain (RPG ringan). Level dihitung dari progres
// yang sudah ada, jadi pemain lama langsung kelihatan levelnya. Hadiah
// naik level diklaim manual di sini, sekali per level. Daftar misi
// aktif dan selesai diringkas di bawahnya; rincian tiap misi tetap ada
// di daftar misi di bawah jurnal ini.

import { Check, Flag, Gift, Lock, Sparkles } from 'lucide-react'
import { CHAPTERS, CHAPTER_ORDER } from '@/lib/apa-itu-adiwiyata/chapters'
import { TUGAS } from '@/lib/apa-itu-adiwiyata/tugas'
import { TUGAS_ORDER } from '@/lib/apa-itu-adiwiyata/types'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { statusMisi, statusTugas } from '@/lib/apa-itu-adiwiyata/misi'
import { hadiahLevel, hitungLevel, LEVEL_MAKS } from '@/lib/apa-itu-adiwiyata/rpg'
import { koin as suaraKoin, klik, naikLevel } from './suara'

export function JurnalMisi() {
  const { save, dispatch } = useCampaign()
  const status = hitungLevel(save)
  const belumKlaim: number[] = []
  for (let l = 2; l <= status.level; l += 1) {
    if (!(save.hadiahLevel ?? []).includes(l)) belumKlaim.push(l)
  }

  const misiTersedia = [
    ...CHAPTER_ORDER.filter((id) => statusMisi(save, id) === 'tersedia').map((id) => ({
      kunci: `bab-${id}`,
      judul: CHAPTERS[id].judul,
      tahap: save.chapters[id].stages.filter((s) => s.status === 'done').length,
    })),
    ...TUGAS_ORDER.filter((id) => statusTugas(save, id) === 'tersedia').map((id) => ({
      kunci: `tugas-${id}`,
      judul: TUGAS[id].judul,
      tahap: save.tugas[id].stages.filter((s) => s.status === 'done').length,
    })),
  ]
  // B3: misi yang belum dimulai (0 tahap selesai) bukan "sedang berjalan".
  // Misi Tambahan selalu tersedia sejak awal, jadi tanpa pemisahan ini
  // pemain baru melihat sembilan misi seolah sedang dikerjakan.
  const misiBerjalan = misiTersedia.filter((misi) => misi.tahap > 0)
  const misiBelumDimulai = misiTersedia.filter((misi) => misi.tahap === 0)
  const misiSelesai = [
    ...CHAPTER_ORDER.filter((id) => statusMisi(save, id) === 'selesai').map((id) => CHAPTERS[id].judul),
    ...TUGAS_ORDER.filter((id) => statusTugas(save, id) === 'selesai').map((id) => TUGAS[id].judul),
  ]
  const misiTerkunci = CHAPTER_ORDER.filter((id) => statusMisi(save, id) === 'terkunci').map(
    (id) => CHAPTERS[id].judul,
  )

  return (
    <section className="aia-card" aria-label="Jurnal misi dan level">
      <span className="aia-kicker">Jurnal misi</span>
      <h2 className="aia-section-title" style={{ marginTop: 0 }}>
        Level {status.level} · {status.gelar}
      </h2>
      <div className="aia-progress-row">
        <div
          className="aia-progress"
          role="progressbar"
          aria-valuenow={status.xpDiLevel}
          aria-valuemin={0}
          aria-valuemax={Math.max(1, status.xpNaikLevel)}
          aria-label="Pengalaman menuju level berikut"
        >
          <span style={{ width: `${Math.round(status.progres * 100)}%` }} />
        </div>
        <span>
          {status.level >= LEVEL_MAKS
            ? `${status.xp} XP, level tertinggi`
            : `${status.xpDiLevel}/${status.xpNaikLevel} XP ke level ${status.level + 1}`}
        </span>
      </div>
      <p className="aia-muted" style={{ marginTop: 8 }}>
        Pengalaman bertambah dari tahap misi yang selesai, lencana, spesies yang kamu temukan, dan
        teka-teki. Misi yang sudah selesai tidak perlu diulang untuk naik level.
      </p>

      {belumKlaim.length > 0 && (
        <div className="aia-jurnal-hadiah">
          {belumKlaim.map((l) => {
            const hadiah = hadiahLevel(l)
            return (
              <button
                key={l}
                type="button"
                className="aia-btn aia-btn-aksi"
                style={{ minHeight: 44 }}
                onClick={() => {
                  klik()
                  naikLevel()
                  suaraKoin()
                  dispatch({ type: 'KLAIM_HADIAH_LEVEL', level: l })
                }}
              >
                <Gift aria-hidden="true" /> Klaim hadiah level {l}: {hadiah.koinHijau} Koin Hijau
                dan {hadiah.koinDaun} Koin Daun
              </button>
            )
          })}
        </div>
      )}

      <h3 className="aia-jurnal-judul">
        <Flag aria-hidden="true" /> Sedang berjalan ({misiBerjalan.length})
      </h3>
      {misiBerjalan.length === 0 ? (
        <p className="aia-muted">
          Belum ada misi yang sedang berjalan. Pilih satu dari daftar Tersedia di bawah untuk mulai.
        </p>
      ) : (
        <ul className="aia-jurnal-daftar">
          {misiBerjalan.map((misi) => (
            <li key={misi.kunci}>
              <span>{misi.judul}</span>
              <span className="aia-chip open">Tahap {misi.tahap}/3</span>
            </li>
          ))}
        </ul>
      )}

      <h3 className="aia-jurnal-judul">
        <Flag aria-hidden="true" /> Tersedia ({misiBelumDimulai.length})
      </h3>
      {misiBelumDimulai.length === 0 ? (
        <p className="aia-muted">Tidak ada misi baru yang tersedia saat ini.</p>
      ) : (
        <ul className="aia-jurnal-daftar">
          {misiBelumDimulai.map((misi) => (
            <li key={misi.kunci}>
              <span>{misi.judul}</span>
              <span className="aia-chip open">Belum dimulai</span>
            </li>
          ))}
        </ul>
      )}

      <h3 className="aia-jurnal-judul">
        <Check aria-hidden="true" /> Sudah selesai ({misiSelesai.length})
      </h3>
      {misiSelesai.length === 0 ? (
        <p className="aia-muted">Belum ada misi yang selesai. Mulai dari misi pertamamu di gerbang.</p>
      ) : (
        <ul className="aia-jurnal-daftar">
          {misiSelesai.map((judul) => (
            <li key={judul}>
              <span>{judul}</span>
              <span className="aia-chip done">Selesai</span>
            </li>
          ))}
        </ul>
      )}

      {misiTerkunci.length > 0 && (
        <>
          <h3 className="aia-jurnal-judul">
            <Lock aria-hidden="true" /> Belum terbuka ({misiTerkunci.length})
          </h3>
          <ul className="aia-jurnal-daftar">
            {misiTerkunci.map((judul) => (
              <li key={judul}>
                <span>{judul}</span>
                <span className="aia-chip">Terkunci</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="aia-muted" style={{ marginTop: 10 }}>
        <Sparkles aria-hidden="true" style={{ width: 16, height: 16, verticalAlign: -2 }} />{' '}
        Ngobrol dengan warga sekolah juga menambah pengalaman. Jawabanmu ke mereka diingat.
      </p>
    </section>
  )
}
