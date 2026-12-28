'use client'

// Halaman hapus akun mandiri. Janji persisnya mengikuti /privasi dan
// lib/retensi-privasi.ts: tenggang 30 hari dan bisa dibatalkan selama
// tenggang; sesudahnya data aplikasi dianonimkan (profil dikosongkan,
// foto profil dan bukti kader dihapus, data game dihapus, nama pada
// catatan program diganti), sedangkan akun login Neon Auth TIDAK ikut
// terhapus dari sini dan dihapus terpisah lewat admin sekolah.
// Halaman ini tidak menjanjikan lebih dari itu.
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'

type StatusHapusAkun = {
  status: 'menunggu' | 'dibatalkan' | 'dianonimkan'
  dimintaPada: string
  jadwalPada: string
} | null

const KONFIRMASI = 'HAPUS AKUN SAYA'

function formatTanggal(value: string): string {
  const tanggal = new Date(value)
  if (Number.isNaN(tanggal.getTime())) return value
  const teks = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(tanggal)
  return `${teks} WIB`
}

const gaya = {
  halaman: {
    minHeight: '100vh',
    background: '#F7F4D5',
    color: '#0A3323',
    padding: '32px 18px 64px',
  },
  wadah: {
    maxWidth: 720,
    margin: '0 auto',
  },
  kartu: {
    background: '#0A3323',
    color: '#F7F4D5',
    borderRadius: 26,
    padding: 'clamp(22px, 5vw, 40px)',
    boxShadow: '0 18px 45px rgba(47, 82, 58, 0.18)',
  },
  eyebrow: {
    color: '#D3968C',
    fontSize: 14,
    fontWeight: 800,
    letterSpacing: '0.14em',
    textTransform: 'uppercase' as const,
    margin: '0 0 10px',
  },
  judul: {
    fontSize: 'clamp(30px, 7vw, 44px)',
    lineHeight: 1.12,
    margin: '0 0 16px',
  },
  teks: {
    fontSize: 16,
    lineHeight: 1.75,
    margin: '0 0 14px',
  },
  daftar: {
    fontSize: 16,
    lineHeight: 1.75,
    margin: '0 0 14px',
    paddingLeft: 22,
  },
  statusKotak: {
    background: 'rgba(247, 244, 213, 0.10)',
    border: '1px solid rgba(247, 244, 213, 0.35)',
    borderRadius: 18,
    padding: '16px 18px',
    margin: '20px 0',
  },
  statusJudul: {
    fontSize: 18,
    fontWeight: 800,
    lineHeight: 1.4,
    margin: '0 0 8px',
  },
  label: {
    display: 'block',
    fontSize: 15,
    fontWeight: 700,
    lineHeight: 1.5,
    margin: '20px 0 8px',
  },
  input: {
    width: '100%',
    minHeight: 52,
    boxSizing: 'border-box' as const,
    borderRadius: 14,
    border: '2px solid rgba(247, 244, 213, 0.55)',
    background: '#F7F4D5',
    color: '#0A3323',
    fontSize: 16,
    fontWeight: 700,
    letterSpacing: '0.04em',
    padding: '12px 14px',
  },
  centangBaris: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 12,
    minHeight: 44,
    margin: '18px 0 4px',
    cursor: 'pointer',
  },
  centang: {
    width: 24,
    height: 24,
    flex: 'none' as const,
    marginTop: 2,
    accentColor: '#839958',
    cursor: 'pointer',
  },
  centangTeks: {
    fontSize: 15,
    lineHeight: 1.6,
  },
  tombolHapus: {
    width: '100%',
    minHeight: 52,
    border: 0,
    borderRadius: 999,
    background: '#D3968C',
    color: '#0A3323',
    fontSize: 16,
    fontWeight: 800,
    padding: '12px 20px',
    marginTop: 20,
    cursor: 'pointer',
  },
  tombolBatal: {
    width: '100%',
    minHeight: 52,
    border: '2px solid #F7F4D5',
    borderRadius: 999,
    background: 'transparent',
    color: '#F7F4D5',
    fontSize: 16,
    fontWeight: 800,
    padding: '12px 20px',
    marginTop: 16,
    cursor: 'pointer',
  },
  tombolMasuk: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: 999,
    background: '#F7F4D5',
    color: '#0A3323',
    fontSize: 16,
    fontWeight: 800,
    padding: '12px 28px',
    marginTop: 8,
    textDecoration: 'none',
  },
  galat: {
    background: '#F6DEDE',
    color: '#7A1F1F',
    borderRadius: 14,
    fontSize: 15,
    fontWeight: 700,
    lineHeight: 1.6,
    padding: '14px 16px',
    margin: '18px 0 0',
  },
  berhasil: {
    background: '#DCE3C9',
    color: '#0A3323',
    borderRadius: 14,
    fontSize: 15,
    fontWeight: 700,
    lineHeight: 1.6,
    padding: '14px 16px',
    margin: '18px 0 0',
  },
  tautanBaris: {
    display: 'flex',
    flexWrap: 'wrap' as const,
    gap: '8px 24px',
    marginTop: 28,
  },
  tautan: {
    display: 'inline-flex',
    alignItems: 'center',
    minHeight: 44,
    color: '#F7F4D5',
    fontSize: 15,
    fontWeight: 700,
  },
} satisfies Record<string, React.CSSProperties>

export default function HalamanHapusAkun() {
  const [memuat, setMemuat] = useState(true)
  const [belumMasuk, setBelumMasuk] = useState(false)
  const [status, setStatus] = useState<StatusHapusAkun>(null)
  const [tenggangHari, setTenggangHari] = useState(30)
  const [konfirmasi, setKonfirmasi] = useState('')
  const [paham, setPaham] = useState(false)
  const [mengirim, setMengirim] = useState(false)
  const [membatalkan, setMembatalkan] = useState(false)
  const [galat, setGalat] = useState<string | null>(null)
  const [berhasil, setBerhasil] = useState<string | null>(null)

  const muatStatus = useCallback(async () => {
    const res = await fetch('/api/privasi/hapus-akun', { cache: 'no-store' })
    if (res.status === 401) {
      setBelumMasuk(true)
      return
    }
    const body = (await res.json().catch(() => null)) as
      | { status?: StatusHapusAkun; tenggangHari?: number; error?: string }
      | null
    if (!res.ok) {
      throw new Error(body?.error ?? 'Status penghapusan akun belum dapat dimuat. Coba lagi nanti.')
    }
    setBelumMasuk(false)
    setStatus(body?.status ?? null)
    if (typeof body?.tenggangHari === 'number') setTenggangHari(body.tenggangHari)
  }, [])

  useEffect(() => {
    let aktif = true
    muatStatus()
      .catch((error: unknown) => {
        if (aktif) {
          setGalat(
            error instanceof Error
              ? error.message
              : 'Status penghapusan akun belum dapat dimuat. Periksa koneksi, lalu coba lagi.',
          )
        }
      })
      .finally(() => {
        if (aktif) setMemuat(false)
      })
    return () => {
      aktif = false
    }
  }, [muatStatus])

  const mintaHapus = async () => {
    setGalat(null)
    setBerhasil(null)
    setMengirim(true)
    try {
      const res = await fetch('/api/privasi/hapus-akun', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ konfirmasi }),
      })
      const body = (await res.json().catch(() => null)) as
        | { status?: StatusHapusAkun; tenggangHari?: number; error?: string }
        | null
      if (res.status === 401) {
        setBelumMasuk(true)
        return
      }
      if (!res.ok) {
        // Pesan server ditampilkan apa adanya, termasuk penolakan
        // akun Admin dan batas jumlah permintaan.
        setGalat(body?.error ?? 'Permintaan belum dapat dicatat. Coba lagi nanti.')
        return
      }
      setStatus(body?.status ?? null)
      if (typeof body?.tenggangHari === 'number') setTenggangHari(body.tenggangHari)
      setKonfirmasi('')
      setPaham(false)
      setBerhasil(
        'Permintaan penghapusan akun tercatat. Kamu masih bisa membatalkannya selama masa tenggang di halaman ini.',
      )
    } catch {
      setGalat('Permintaan belum dapat dicatat. Periksa koneksi, lalu coba lagi.')
    } finally {
      setMengirim(false)
    }
  }

  const batalkan = async () => {
    setGalat(null)
    setBerhasil(null)
    setMembatalkan(true)
    try {
      const res = await fetch('/api/privasi/hapus-akun', { method: 'DELETE' })
      const body = (await res.json().catch(() => null)) as { error?: string } | null
      if (res.status === 401) {
        setBelumMasuk(true)
        return
      }
      if (!res.ok) {
        setGalat(body?.error ?? 'Pembatalan belum dapat dicatat. Coba lagi nanti.')
        return
      }
      await muatStatus()
      setBerhasil('Permintaan penghapusan akun dibatalkan. Akunmu tetap aktif.')
    } catch {
      setGalat('Pembatalan belum dapat dicatat. Periksa koneksi, lalu coba lagi.')
    } finally {
      setMembatalkan(false)
    }
  }

  const bolehMinta = konfirmasi === KONFIRMASI && paham && !mengirim

  return (
    <main style={gaya.halaman} id="isi-utama" tabIndex={-1}>
      <div style={gaya.wadah}>
        <section style={gaya.kartu} aria-labelledby="hapus-akun-judul">
          <p style={gaya.eyebrow}>Adiwiyata SMAN 55 Jakarta</p>
          <h1 id="hapus-akun-judul" style={gaya.judul}>
            Hapus Akun
          </h1>

          {memuat ? (
            <p style={gaya.teks} role="status">
              Memuat status akunmu...
            </p>
          ) : belumMasuk ? (
            <>
              <p style={gaya.teks}>
                Kamu belum masuk, jadi permintaan penghapusan akun belum
                bisa diajukan atau dibatalkan dari halaman ini. Masuk dulu
                dengan akun yang ingin kamu hapus, lalu kembali ke halaman
                ini.
              </p>
              <Link href="/sign-in" style={gaya.tombolMasuk}>
                Masuk
              </Link>
            </>
          ) : (
            <>
              <p style={gaya.teks}>
                Penghapusan akun tidak terjadi seketika. Sesudah kamu
                meminta, ada masa tenggang {tenggangHari} hari dan selama
                masa itu permintaanmu bisa dibatalkan di halaman ini.
                Sesudah tenggang lewat, data akunmu di aplikasi ini
                dianonimkan.
              </p>
              <ul style={gaya.daftar}>
                <li>
                  Profil dikosongkan, foto profil dan foto bukti kader
                  dihapus, dan data game termasuk progres serta Koin Hijau
                  ikut terhapus.
                </li>
                <li>
                  Catatan program yang masih diperlukan, seperti setoran
                  sampah antarkelas dan isi laporan, dipertahankan dalam
                  bentuk anonim atau gabungan; namamu pada catatan itu
                  diganti.
                </li>
                <li>
                  Akun loginmu (nama dan email untuk masuk) tidak ikut
                  terhapus dari halaman ini. Penghapusan akun login
                  dilakukan terpisah lewat admin sekolah, jadi hubungi
                  admin atau email resmi sekolah bila ingin akun loginmu
                  juga dihapus.
                </li>
                <li>
                  Salinan di Spreadsheet, Google Form/Drive, berkas
                  cadangan, dan arsip tidak otomatis terhapus oleh
                  permintaan ini; pengelola berusaha menghapus atau
                  menganonimkan salinan yang dikendalikan sekolah
                  mengikuti permintaanmu.
                </li>
              </ul>

              <div style={gaya.statusKotak} aria-live="polite">
                {status?.status === 'menunggu' ? (
                  <>
                    <p style={gaya.statusJudul}>
                      Permintaan penghapusan sedang menunggu
                    </p>
                    <p style={gaya.teks}>
                      Diminta pada {formatTanggal(status.dimintaPada)}.
                      Data akunmu dijadwalkan dianonimkan sesudah{' '}
                      {formatTanggal(status.jadwalPada)}. Selama belum
                      lewat tanggal itu, kamu bisa membatalkannya dengan
                      tombol di bawah.
                    </p>
                  </>
                ) : status?.status === 'dianonimkan' ? (
                  <>
                    <p style={gaya.statusJudul}>Akun ini sudah dianonimkan</p>
                    <p style={gaya.teks}>
                      Data akunmu di aplikasi ini sudah dianonimkan
                      sesudah permintaan pada{' '}
                      {formatTanggal(status.dimintaPada)}. Untuk
                      penghapusan akun login, hubungi admin sekolah.
                    </p>
                  </>
                ) : status?.status === 'dibatalkan' ? (
                  <>
                    <p style={gaya.statusJudul}>
                      Permintaan sebelumnya dibatalkan
                    </p>
                    <p style={gaya.teks}>
                      Permintaan penghapusan pada{' '}
                      {formatTanggal(status.dimintaPada)} sudah
                      dibatalkan dan akunmu tetap aktif. Kamu bisa
                      mengajukan permintaan baru di bawah bila berubah
                      pikiran.
                    </p>
                  </>
                ) : (
                  <>
                    <p style={gaya.statusJudul}>
                      Belum ada permintaan penghapusan
                    </p>
                    <p style={gaya.teks}>
                      Akunmu aktif dan tidak ada penghapusan yang
                      terjadwal.
                    </p>
                  </>
                )}
              </div>

              {status?.status === 'menunggu' && (
                <button
                  type="button"
                  style={{
                    ...gaya.tombolBatal,
                    opacity: membatalkan ? 0.6 : 1,
                    cursor: membatalkan ? 'wait' : 'pointer',
                  }}
                  disabled={membatalkan}
                  onClick={() => void batalkan()}
                >
                  {membatalkan
                    ? 'Membatalkan...'
                    : 'Batalkan permintaan penghapusan'}
                </button>
              )}

              {(status === null || status.status === 'dibatalkan') && (
                <>
                  <label style={gaya.label} htmlFor="konfirmasi-hapus-akun">
                    Ketik {KONFIRMASI} untuk meminta penghapusan akun
                  </label>
                  <input
                    id="konfirmasi-hapus-akun"
                    style={gaya.input}
                    type="text"
                    value={konfirmasi}
                    disabled={mengirim}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    placeholder={KONFIRMASI}
                    onChange={(e) => setKonfirmasi(e.target.value)}
                  />
                  <label style={gaya.centangBaris} htmlFor="paham-hapus-akun">
                    <input
                      id="paham-hapus-akun"
                      style={gaya.centang}
                      type="checkbox"
                      checked={paham}
                      disabled={mengirim}
                      onChange={(e) => setPaham(e.target.checked)}
                    />
                    <span style={gaya.centangTeks}>
                      Saya paham permintaan ini baru berlaku sesudah
                      tenggang {tenggangHari} hari, bisa saya batalkan
                      selama tenggang, sesudahnya data aplikasi saya
                      dianonimkan dan data game terhapus, dan akun login
                      saya hanya dihapus terpisah lewat admin sekolah.
                    </span>
                  </label>
                  <button
                    type="button"
                    style={{
                      ...gaya.tombolHapus,
                      opacity: bolehMinta ? 1 : 0.55,
                      cursor: bolehMinta ? 'pointer' : 'not-allowed',
                    }}
                    disabled={!bolehMinta}
                    onClick={() => void mintaHapus()}
                  >
                    {mengirim ? 'Mencatat permintaan...' : 'Minta hapus akun'}
                  </button>
                </>
              )}
            </>
          )}

          {galat && (
            <p style={gaya.galat} role="alert">
              {galat}
            </p>
          )}
          {berhasil && (
            <p style={gaya.berhasil} role="status">
              {berhasil}
            </p>
          )}

          <nav style={gaya.tautanBaris} aria-label="Tautan lain">
            <Link href="/portal" style={gaya.tautan}>
              Kembali ke portal
            </Link>
            <Link href="/privasi" style={gaya.tautan}>
              Kebijakan Privasi
            </Link>
          </nav>
        </section>
      </div>
    </main>
  )
}
