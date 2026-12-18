'use client'

// Ensiklopedia Adiwiyata: kartu info yang terbuka setelah topiknya dimainkan.
// Kartu terkunci menampilkan gembok dan bab yang membukanya.
import { useState } from 'react'
import dynamic from 'next/dynamic'
import { BookOpen, ChevronDown, ChevronUp, Lock } from 'lucide-react'
import { CHAPTERS } from '@/lib/apa-itu-adiwiyata/chapters'
import { KARTU_ENSIKLOPEDIA } from '@/lib/apa-itu-adiwiyata/content/ensiklopedia'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { klik } from './suara'

/** Seksi enam aspek cerita baru, dimuat malas dan hanya dirender bila
 * feature flag misi baru aktif. Kartu 4 Pilar lama tidak dihapus. */
const EnsiklopediaAspekBaru = dynamic(
  () => import('./misi-baru/layar-baru').then((m) => m.EnsiklopediaAspekBaru),
  { ssr: false },
)

export function Ensiklopedia({ misiBaru = false }: { misiBaru?: boolean }) {
  const { save } = useCampaign()
  const [terbukaId, setTerbukaId] = useState<string | null>(null)

  const jumlahTerbuka = KARTU_ENSIKLOPEDIA.filter((k) => save.unlockedCards.includes(k.id)).length

  const persen = KARTU_ENSIKLOPEDIA.length > 0 ? Math.round((jumlahTerbuka / KARTU_ENSIKLOPEDIA.length) * 100) : 0
  return (
    <div className="aia-stack">
      <header className="ens-kepala">
        <h2 className="aia-section-title ens-judul">
          <BookOpen aria-hidden="true" /> Ensiklopedia
        </h2>
        <div className="ens-progres" aria-label={`Kartu terbuka ${jumlahTerbuka} dari ${KARTU_ENSIKLOPEDIA.length}`}>
          <span className="aia-chip done">{jumlahTerbuka}/{KARTU_ENSIKLOPEDIA.length} kartu terbuka</span>
          <span className="aia-progress ens-bar" role="progressbar" aria-valuenow={persen} aria-valuemin={0} aria-valuemax={100} aria-label="Progres kartu ensiklopedia">
            <span style={{ width: `${persen}%` }} />
          </span>
        </div>
        <details className="ens-rincian">
          <summary>Tentang ensiklopedia ini</summary>
          <p className="aia-muted" style={{ margin: '6px 0 0' }}>
            {misiBaru
              ? `Dua kelompok kartu: enam aspek perilaku ramah lingkungan dari cerita Pekan Penilaian di atas, lalu ${jumlahTerbuka} dari ${KARTU_ENSIKLOPEDIA.length} kartu pengetahuan Adiwiyata (termasuk 4 Pilar) di bawah. Keduanya terbuka dengan memainkan bab terkait.`
              : `${jumlahTerbuka} dari ${KARTU_ENSIKLOPEDIA.length} kartu terbuka. Mainkan bab terkait untuk membuka kartu baru.`}
          </p>
        </details>
      </header>

      {misiBaru && <EnsiklopediaAspekBaru />}
      {misiBaru && (
        <p className="aia-muted" style={{ margin: '4px 0 0' }}>
          Kartu pengetahuan Adiwiyata, termasuk 4 Pilar yang menjadi rangka enam aspek
          di atas:
        </p>
      )}
      {KARTU_ENSIKLOPEDIA.map((kartu) => {
        const terbuka = save.unlockedCards.includes(kartu.id)
        const sedangDibuka = terbukaId === kartu.id
        if (!terbuka) {
          return (
            <article key={kartu.id} className="aia-card" aria-label={`${kartu.judul} (terkunci)`}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <span className="aia-bab-icon" aria-hidden="true">
                  <Lock />
                </span>
                <div className="aia-bab-body">
                  <strong>{kartu.judul}</strong>
                  <p>Mainkan misi {CHAPTERS[kartu.babTerkait].judul} untuk membuka kartu ini.</p>
                  <span className="aia-chip">Terkunci</span>
                </div>
              </div>
            </article>
          )
        }
        return (
          <article key={kartu.id} className="aia-card">
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <span className="aia-bab-icon" aria-hidden="true">
                <BookOpen />
              </span>
              <div className="aia-bab-body">
                <strong>{kartu.judul}</strong>
                <p>{kartu.ringkasan}</p>
                {sedangDibuka && <p style={{ color: 'var(--foreground)' }}>{kartu.isi}</p>}
                <div className="aia-actions" style={{ marginTop: 8 }}>
                  <button
                    type="button"
                    className="aia-btn aia-btn-ghost"
                    aria-expanded={sedangDibuka}
                    onClick={() => {
                      klik()
                      setTerbukaId(sedangDibuka ? null : kartu.id)
                    }}
                  >
                    {sedangDibuka ? 'Tutup' : 'Baca kartu'}
                    {sedangDibuka ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
                  </button>
                </div>
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}
