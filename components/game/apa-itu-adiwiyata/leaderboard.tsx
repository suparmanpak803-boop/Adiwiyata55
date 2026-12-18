'use client'

// Leaderboard kampanye — peringkat BERSAMA dari server (Fase 4).
// Data diambil dari GET /api/game/leaderboard (SALDO Koin Hijau saat
// ini dari game_saves + nama panggilan game; hideName -> "Anonim").
// Bukan total yang pernah dikumpulkan: belanja menurunkan saldo dan
// bisa menurunkan peringkat, dan teks di bawah menyatakannya (C11).
// TANPA data dummy: bila server tidak terjangkau / belum masuk,
// yang tampil hanya skor pemain sendiri dari simpanan di memori,
// dengan keterangan jujur — bukan peringkat palsu.
import { useCallback, useEffect, useState } from 'react'
import { Eye, EyeOff, RefreshCw, Trophy } from 'lucide-react'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'

type BarisPeringkat = {
  peringkat: number
  namaTampil: string
  koin: number
  kodeKelas: string | null
  saya: boolean
}

type BalasanPeringkat = {
  rows: BarisPeringkat[]
  peringkatSaya: number | null
  koinSaya: number | null
}

export function Leaderboard() {
  const { save, dispatch } = useCampaign()
  // Pilihan sembunyikan nama tersimpan di save kampanye (server).
  const sembunyikanNama = save.hideName
  const namaSaya = save.nickname.trim() || 'Kamu'
  const [status, setStatus] = useState<'memuat' | 'ok' | 'gagal'>('memuat')
  const [data, setData] = useState<BalasanPeringkat | null>(null)
  const [pesanGagal, setPesanGagal] = useState('')

  const muat = useCallback(async () => {
    setStatus('memuat')
    try {
      const res = await fetch('/api/game/leaderboard', { cache: 'no-store' })
      if (res.status === 401) {
        setPesanGagal('Kamu belum masuk, jadi peringkat bersama belum bisa dimuat.')
        setStatus('gagal')
        return
      }
      if (!res.ok) {
        let pesan = 'Peringkat bersama belum bisa dimuat. Coba lagi sebentar.'
        try {
          const badan = (await res.json()) as { error?: string }
          if (typeof badan.error === 'string' && badan.error) pesan = badan.error
        } catch {
          // Badan bukan JSON — pakai pesan umum di atas.
        }
        setPesanGagal(pesan)
        setStatus('gagal')
        return
      }
      const json = (await res.json()) as BalasanPeringkat
      setData(json)
      setStatus('ok')
    } catch {
      setPesanGagal('Tidak ada koneksi ke server. Periksa internetmu, lalu muat ulang.')
      setStatus('gagal')
    }
  }, [])

  useEffect(() => {
    void muat()
  }, [muat])

  return (
    <div className="aia-stack">
      <div className="pr-kepala">
        <h3 className="aia-section-title" style={{ margin: 0 }}>Peringkat individu</h3>
        <span className="aia-chip done">Saldomu: {save.coins} Koin Hijau</span>
      </div>
      <p className="aia-muted" style={{ margin: 0 }}>
        Berdasarkan <strong>saldo</strong> Koin Hijau saat ini — belanja bisa menurunkan peringkat.
      </p>
      <details className="pr-rincian">
        <summary>Aturan peringkat</summary>
        <p className="aia-muted" style={{ margin: '6px 0 0' }}>
          Peringkat berdasarkan saldo Koin Hijau saat ini di simpanan game semua pemain yang sudah
          masuk — bukan total yang pernah dikumpulkan. Membelanjakan Koin Hijau, misalnya di Ruang
          Ganti atau Eco-Shop, menurunkan saldo dan bisa menurunkan peringkat. Saldo yang sama
          mendapat peringkat yang sama. Nama yang tampil adalah nama panggilan game; pemain yang
          menyembunyikan namanya tampil sebagai &ldquo;Anonim&rdquo;.
        </p>
      </details>
      <div className="pr-tombol">
        <button
          type="button"
          className="aia-btn aia-btn-ghost"
          aria-pressed={sembunyikanNama}
          onClick={() => dispatch({ type: 'SET_HIDE_NAME', hideName: !save.hideName })}
        >
          {sembunyikanNama ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
          {sembunyikanNama ? 'Tampilkan namaku' : 'Sembunyikan namaku'}
        </button>
        <button type="button" className="aia-btn aia-btn-ghost" onClick={() => void muat()} disabled={status === 'memuat'}>
          <RefreshCw aria-hidden="true" />
          {status === 'memuat' ? 'Memuat…' : 'Muat ulang'}
        </button>
      </div>

      {status === 'memuat' && (
        <div aria-label="Memuat peringkat bersama">
          <p className="aia-muted">Memuat peringkat bersama…</p>
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="aia-skeleton-baris" aria-hidden="true" />
          ))}
        </div>
      )}

      {status === 'ok' && data && (
        <>
          {data.rows.length === 0 ? (
            <p className="aia-muted">
              Belum ada saldo Koin Hijau di peringkat bersama. Mainkan misi untuk mengumpulkan
              Koin Hijau dan jadilah yang pertama.
            </p>
          ) : (
            <ol className="aia-peringkat-daftar">
              {data.rows.map((baris) => (
                <li
                  key={`${baris.peringkat}-${baris.namaTampil}`}
                  className={`aia-peringkat-baris${baris.saya ? ' is-saya' : ''}`}
                >
                  <span className="aia-peringkat-nomor" aria-label={`Peringkat ${baris.peringkat}`}>
                    {baris.peringkat <= 3 ? <Trophy aria-hidden="true" /> : null}
                    {baris.peringkat}.
                  </span>
                  <span className="aia-peringkat-nama">
                    <strong>
                      {baris.namaTampil}
                      {baris.saya ? ' (kamu)' : ''}
                    </strong>
                    {baris.kodeKelas ? <small className="aia-muted">{baris.kodeKelas}</small> : null}
                  </span>
                  <span className="aia-peringkat-koin">{baris.koin} saldo Koin Hijau</span>
                </li>
              ))}
            </ol>
          )}
          {data.peringkatSaya != null && (
            <p className="aia-muted">
              Peringkatmu: #{data.peringkatSaya}
              {data.koinSaya != null ? ` · saldo ${data.koinSaya} Koin Hijau` : ''}
            </p>
          )}
        </>
      )}

      {status === 'gagal' && (
        <>
          <p className="aia-muted">
            Belum bisa memuat peringkat bersama — {pesanGagal} Menampilkan skormu sendiri.
          </p>
          <article className="aia-card" style={{ borderColor: 'var(--green)', borderWidth: 2 }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <span className="aia-bab-icon" aria-hidden="true">
                <Trophy />
              </span>
              <div className="aia-bab-body">
                <strong>{sembunyikanNama ? 'Anonim' : namaSaya} (kamu)</strong>
                <p>Saldo {save.coins} Koin Hijau</p>
              </div>
            </div>
          </article>
        </>
      )}

      <p className="aia-muted">
        Mainkan misi untuk mengumpulkan Koin Hijau. Saldo terbarumu masuk peringkat setelah
        simpananmu tersimpan di akunmu.
      </p>
    </div>
  )
}
