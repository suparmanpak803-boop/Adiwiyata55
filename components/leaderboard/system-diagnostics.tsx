'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Activity, Database, RefreshCw, ShieldCheck } from 'lucide-react'
import { fetchJson } from '@/lib/api-client'
import type { HasilUjiTulisB2 } from '@/lib/b2'
import type { B2Usage } from '@/lib/b2-usage'
import './leaderboard.css'
import { MonthPicker } from '@/components/date-picker'

type DiagnosticData = {
  database: { connected: boolean; responseMs: number }
  tables: { label: string; table: string; ready: boolean }[]
  activePeriod: { id: string; startedAt: string | null } | null
  ukuranDatabase: { ukuranByte: number; batasByte: number; tabelTerbesar: { skema: string; tabel: string; ukuranByte: number }[] } | null
  cadanganTerakhir: { dijalankanPada: string; ukuranByte: number; jumlahTabel: number; status: string; catatan: string } | null
  pemakaianB2: B2Usage | null
}
type Envelope<T> = { galat: false; data: T }

type PratinjauRollover = {
  tahunAjaran: string
  sudahDijalankan: boolean
  adaCadangan: boolean
  sudahDipulihkan: boolean
  renames: { dari: string; ke: string }[]
  archives: string[]
  archivesX: string[]
  archivesXII: string[]
  arsipDipindah: { dari: string; ke: string }[]
  dilewati: string[]
  peranDiperbarui: number
  lulusanDiputus: number
  peranXDikosongkan: number
  cadangan: { kelasXI: number; kelasX: number; kelasXII: number }
}
type HasilRollover =
  | { ok: true; tahunAjaran: string; ringkasan: { dipromosikan: { dari: string; ke: string }[]; diarsipkan: string[]; arsipDipindah: { dari: string; ke: string }[]; dilewati: string[]; peranDiperbarui: number; lulusanDiputus: number; peranXDikosongkan: number; dipaksa: boolean } }
  | { ok: false; tahunAjaran: string; sudahDijalankan: boolean; error: string }
type HasilPulihkan =
  | { ok: true; tahunAjaran: string; kelasDipulihkan: number; peranDipulihkan: number }
  | { ok: false; tahunAjaran: string; error: string }

// Pesan uji tulis B2: penyebab ditulis dengan bahasa sederhana, tanpa
// nama env, endpoint, atau kode internal.
function pesanUjiTulisB2(alasan: Exclude<HasilUjiTulisB2, { ok: true }>['alasan']): string {
  switch (alasan) {
    case 'konfigurasi':
      return 'Pengaturan penyimpanan B2 belum lengkap. Lengkapi pengaturan B2, lalu coba lagi.'
    case 'tidak_ada_izin_tulis':
      return 'Kunci B2 tidak punya izin tulis ke bucket ini. Perbaiki di dashboard Backblaze B2: beri kunci aplikasi izin tulis untuk bucket ini, lalu perbarui kuncinya dan coba lagi.'
    case 'kredensial_salah':
      return 'Kunci B2 tidak dikenali. Periksa key ID dan secret di Vercel — salah salin atau kunci sudah dihapus/diganti di dashboard Backblaze B2. Perbarui keduanya lalu redeploy dan coba lagi.'
    case 'endpoint_tidak_cocok':
      return 'Alamat endpoint atau region B2 tidak cocok dengan bucket ini. Periksa B2_ENDPOINT dan B2_REGION di Vercel, lalu redeploy dan coba lagi.'
    case 'bucket_tidak_ditemukan':
      return 'Bucket B2 tidak ditemukan. Periksa nama bucket di pengaturan, lalu coba lagi.'
    default:
      return 'B2 belum dapat dihubungi. Periksa koneksi, lalu coba lagi.'
  }
}

const BATAS_HARI_CADANGAN = 10

function formatUkuran(byte: number): string {
  if (byte >= 1073741824) return `${(byte / 1073741824).toLocaleString('id-ID', { maximumFractionDigits: 2 })} GB`
  if (byte >= 1048576) return `${(byte / 1048576).toLocaleString('id-ID', { maximumFractionDigits: 2 })} MB`
  if (byte >= 1024) return `${(byte / 1024).toLocaleString('id-ID', { maximumFractionDigits: 1 })} KB`
  return `${byte.toLocaleString('id-ID')} B`
}

function formatWaktuWIB(iso: string): string {
  return new Date(iso).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function statusUkuran(persen: number): { label: string; kelas: 'ready' | 'warning' | 'missing' } {
  if (persen >= 90) return { label: 'Kritis', kelas: 'missing' }
  if (persen >= 70) return { label: 'Waspada', kelas: 'warning' }
  return { label: 'Aman', kelas: 'ready' }
}

export function SystemDiagnostics() {
  const { data, error, isLoading, mutate } = useSWR<Envelope<DiagnosticData>>('/api/admin/diagnostik', (url: string) => fetchJson<Envelope<DiagnosticData>>(url, { cache: 'no-store' }))
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [pratinjau, setPratinjau] = useState<PratinjauRollover | null>(null)
  const [jalankanSiap, setJalankanSiap] = useState(false)
  const [paksaSiap, setPaksaSiap] = useState(false)
  const [pulihkanSiap, setPulihkanSiap] = useState(false)
  const [hasilUjiB2, setHasilUjiB2] = useState<HasilUjiTulisB2 | null>(null)
  const [bulanArsip, setBulanArsip] = useState(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` })

  const ukuran = data?.data.ukuranDatabase ?? null
  const persenUkuran = ukuran ? (ukuran.ukuranByte / ukuran.batasByte) * 100 : 0
  const status = statusUkuran(persenUkuran)
  const cadangan = data?.data.cadanganTerakhir ?? null
  const cadanganTerlambat = cadangan ? Date.now() - new Date(cadangan.dijalankanPada).getTime() > BATAS_HARI_CADANGAN * 24 * 3600 * 1000 : false
  const pemakaianB2 = data?.data.pemakaianB2 ?? null
  const persenB2 = pemakaianB2?.ok ? (pemakaianB2.ukuranByte / pemakaianB2.batasByte) * 100 : 0
  const statusB2 = statusUkuran(persenB2)

  async function repairTables() {
    setBusy(true); setNotice('')
    try {
      const result = await fetchJson<Envelope<{ statementsOk: number; statementsFailed: number; failures: { statement: string; error: string }[]; missingTables: string[] }>>('/api/admin/diagnostik', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ aksi: 'perbaiki_tabel' }),
      })
      const summary = result.data
      setNotice(summary.statementsFailed === 0
        ? `Tabel diperbaiki: ${summary.statementsOk} pernyataan berhasil. ${summary.missingTables.length === 0 ? 'Semua tabel wajib kini tersedia, silakan coba game lagi.' : `Masih hilang: ${summary.missingTables.join(', ')}.`}`
        : `Perbaikan sebagian: ${summary.statementsOk} berhasil, ${summary.statementsFailed} gagal. ${summary.failures[0]?.error ?? ''}`)
      await mutate()
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : 'Tabel belum dapat diperbaiki.')
    } finally { setBusy(false) }
  }

  async function createDefaults() {
    setBusy(true); setNotice('')
    try {
      const result = await fetchJson<Envelope<{ questionsAdded: number; itemsAdded: number; missionsAdded: number; videosAdded: number }>>('/api/admin/diagnostik', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ aksi: 'buat_data_awal' }),
      })
      const added = result.data
      setNotice(`Data awal disiapkan: ${added.questionsAdded} soal, ${added.itemsAdded} item, ${added.missionsAdded} misi baru.`)
      await mutate()
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : 'Data awal belum dapat dibuat.')
    } finally { setBusy(false) }
  }

  async function tambahMediaKegiatan() {
    setBusy(true); setNotice('')
    try {
      const result = await fetchJson<Envelope<{ slidesDitambah: number; dokumenDitambah: number }>>('/api/admin/diagnostik', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ aksi: 'tambah_media_kegiatan' }),
      })
      const added = result.data
      setNotice(added.slidesDitambah === 0 && added.dokumenDitambah === 0
        ? 'Semua media kegiatan sudah ada, tidak ada yang ditambah.'
        : `Media kegiatan ditambahkan: ${added.slidesDitambah} slide beranda dan ${added.dokumenDitambah} dokumen & arsip baru.`)
      await mutate()
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : 'Media kegiatan belum dapat ditambahkan.')
    } finally { setBusy(false) }
  }

  async function lihatPratinjauTahunAjaran() {
    setBusy(true); setNotice(''); setJalankanSiap(false); setPaksaSiap(false); setPulihkanSiap(false)
    try {
      const result = await fetchJson<Envelope<PratinjauRollover>>('/api/admin/diagnostik', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ aksi: 'pratinjau_tahun_ajaran' }),
      })
      setPratinjau(result.data)
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : 'Pratinjau belum dapat dimuat.')
    } finally { setBusy(false) }
  }

  async function jalankanTahunAjaran(paksa: boolean) {
    setBusy(true); setNotice('')
    try {
      const result = await fetchJson<Envelope<HasilRollover>>('/api/admin/diagnostik', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ aksi: 'jalankan_tahun_ajaran', paksa }),
      })
      const hasil = result.data
      if (!hasil.ok) {
        setNotice(hasil.error)
      } else {
        const ringkasan = hasil.ringkasan
        setNotice(`Pergantian tahun ajaran ${hasil.tahunAjaran} selesai${ringkasan.dipaksa ? ' (paksa)' : ''}: ${ringkasan.dipromosikan.length} kelas dipromosikan, ${ringkasan.diarsipkan.length} kelas diarsipkan, ${ringkasan.lulusanDiputus} akun lulusan diputus dari kelas, ${ringkasan.peranXDikosongkan} peran X dikosongkan, ${ringkasan.peranDiperbarui} peran diperbarui.`)
        setPratinjau(null)
      }
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : 'Pergantian tahun ajaran belum dapat dijalankan.')
    } finally { setBusy(false); setJalankanSiap(false); setPaksaSiap(false) }
  }

  async function pulihkanCadanganXI() {
    setBusy(true); setNotice('')
    try {
      const result = await fetchJson<Envelope<HasilPulihkan>>('/api/admin/diagnostik', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ aksi: 'pulihkan_cadangan_tahun_ajaran' }),
      })
      const hasil = result.data
      if (!hasil.ok) {
        setNotice(hasil.error)
      } else {
        setNotice(`Cadangan XI tahun ajaran ${hasil.tahunAjaran} dipulihkan: ${hasil.kelasDipulihkan} kelas dikembalikan ke XI dan ${hasil.peranDipulihkan} peran siswa dikembalikan.`)
        await lihatPratinjauTahunAjaran()
      }
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : 'Cadangan belum dapat dipulihkan.')
    } finally { setBusy(false); setPulihkanSiap(false) }
  }

  // Uji tulis B2: PUT objek uji kecil lalu hapus lagi. Kartu pemakaian di
  // atas hanya membuktikan B2 bisa dibaca (ListObjects); uji ini yang
  // membuktikan foto profil benar-benar bisa disimpan (izin tulis).
  async function ujiTulisB2() {
    setBusy(true); setNotice(''); setHasilUjiB2(null)
    try {
      const result = await fetchJson<Envelope<HasilUjiTulisB2>>('/api/admin/diagnostik', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ aksi: 'uji_tulis_b2' }),
      })
      setHasilUjiB2(result.data)
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : 'Uji tulis B2 belum dapat dijalankan.')
    } finally { setBusy(false) }
  }

  async function unduhArsipExcel(url: string, namaBawaan: string) {
    setBusy(true); setNotice('')
    try {
      const response = await fetch(url, { cache: 'no-store' })
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { pesan?: string } | null
        throw new Error(body?.pesan ?? `Ekspor gagal (${response.status}).`)
      }
      const blob = await response.blob()
      const disposition = response.headers.get('content-disposition') ?? ''
      const cocok = /filename="([^"]+)"/.exec(disposition)
      const namaFile = cocok?.[1] ?? namaBawaan
      const urlUnduh = URL.createObjectURL(blob)
      const tautan = document.createElement('a')
      tautan.href = urlUnduh
      tautan.download = namaFile
      document.body.appendChild(tautan)
      tautan.click()
      tautan.remove()
      URL.revokeObjectURL(urlUnduh)
      setNotice(`Arsip Excel berhasil diunduh (${namaFile}).`)
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : 'Arsip Excel belum dapat diunduh.')
    } finally { setBusy(false) }
  }

  async function eksporArsipExcel() {
    await unduhArsipExcel('/api/admin/arsip-excel', 'Arsip Adiwiyata55.xlsx')
  }

  async function eksporArsipBulanan() {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(bulanArsip)) { setNotice('Pilih bulan yang valid (tahun-bulan).'); return }
    await unduhArsipExcel(`/api/admin/arsip-excel?bulan=${bulanArsip}`, `Setoran Sampah ${bulanArsip}.xlsx`)
  }

  return (
    <main className="admin-game-page">
      <a className="leaderboard-back" href="/">← Kembali ke portal</a>
      <header className="admin-game-header"><span className="leaderboard-mark"><Activity aria-hidden="true" /></span><div><span className="eyebrow">PANEL ADMINISTRATOR</span><h1>Diagnostik sistem</h1><p>Periksa koneksi dan ukuran database, pemakaian penyimpanan B2, tabel yang diperlukan, cadangan terakhir, dan periode leaderboard aktif.</p><a className="leaderboard-back" href="/admin/game#konten">Kelola konten permainan →</a></div></header>
      {isLoading && <div className="leaderboard-state">Memeriksa sistem…</div>}
      {error && <div className="leaderboard-state is-error" role="alert">{error.message}<button type="button" onClick={() => void mutate()}>Coba lagi</button></div>}
      {data && <>
        <section className="admin-setting-card diagnostics-summary">
          <div><Database aria-hidden="true" /><span>Koneksi database</span><strong>{data.data.database.connected ? 'Terhubung' : 'Tidak terhubung'}</strong></div>
          <div><Activity aria-hidden="true" /><span>Waktu respons</span><strong>{data.data.database.responseMs} ms</strong></div>
          <div><ShieldCheck aria-hidden="true" /><span>Periode leaderboard</span><strong>{data.data.activePeriod ? 'Aktif' : 'Belum tersedia'}</strong></div>
        </section>
        <section className="admin-setting-card diagnostics-tables"><div className="admin-setting-heading"><div><span className="eyebrow">KESEHATAN SKEMA</span><h2>Status tabel wajib</h2></div><button className="leaderboard-refresh" type="button" onClick={() => void mutate()}><RefreshCw aria-hidden="true" /> Periksa ulang</button></div>
          <div className="leaderboard-table-wrap"><table className="leaderboard-table"><thead><tr><th scope="col">Tabel</th><th scope="col">Status</th></tr></thead><tbody>{data.data.tables.map((item) => <tr key={item.label}><th scope="row">{item.label}</th><td><span className={item.ready ? 'diagnostic-status ready' : 'diagnostic-status missing'}>{item.ready ? 'Tersedia' : 'Belum tersedia'}</span>{!item.ready && <small className="table-subtitle">Periksa migrasi: {item.table}</small>}</td></tr>)}</tbody></table></div>
        </section>
        <section className="admin-setting-card diagnostics-tables"><div className="admin-setting-heading"><div><span className="eyebrow">UKURAN DATABASE</span><h2>Ukuran database & tabel terbesar</h2></div></div>
          {ukuran ? <>
            <p>Ukuran database <strong>{formatUkuran(ukuran.ukuranByte)}</strong> dari batas paket gratis Neon 1 GB ({persenUkuran.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%) — <span className={`diagnostic-status ${status.kelas}`}>{status.label}</span></p>
            <p>Batas: Aman di bawah 70%, Waspada 70–89%, Kritis 90% ke atas. Bila kritis, tulis data bisa gagal — segera pindahkan gambar slider ke penyimpanan file atau naikkan paket Neon.</p>
            <div className="leaderboard-table-wrap"><table className="leaderboard-table"><thead><tr><th scope="col">Tabel</th><th scope="col">Ukuran</th></tr></thead><tbody>{ukuran.tabelTerbesar.map((item) => <tr key={`${item.skema}.${item.tabel}`}><th scope="row">{item.skema}.{item.tabel}</th><td>{formatUkuran(item.ukuranByte)}</td></tr>)}</tbody></table></div>
          </> : <p className="admin-content-warning is-warning" role="status">Ukuran database belum dapat dimuat.</p>}
        </section>
        <section className="admin-setting-card diagnostics-tables"><div className="admin-setting-heading"><div><span className="eyebrow">PEMAKAIAN B2</span><h2>Pemakaian B2</h2></div></div>
          {pemakaianB2?.ok ? <>
            <p>Isi bucket <strong>{formatUkuran(pemakaianB2.ukuranByte)}</strong> ({pemakaianB2.jumlahObjek.toLocaleString('id-ID')} objek) dari jatah gratis Backblaze B2 10 GB ({persenB2.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%) — <span className={`diagnostic-status ${statusB2.kelas}`}>{statusB2.label}</span></p>
            <p>Batas: Aman di bawah 70%, Waspada 70–89%, Kritis 90% ke atas. Bila kritis, unggah foto baru bisa gagal — segera hapus foto laporan lama atau naikkan paket B2.</p>
            <div className="leaderboard-table-wrap"><table className="leaderboard-table"><thead><tr><th scope="col">Isi</th><th scope="col">Ukuran</th><th scope="col">Objek</th></tr></thead><tbody>{pemakaianB2.perPrefix.map((item) => <tr key={item.prefix}><th scope="row">{item.label}</th><td>{formatUkuran(item.ukuranByte)}</td><td>{item.jumlahObjek.toLocaleString('id-ID')}</td></tr>)}</tbody></table></div>
            <p>Diukur {formatWaktuWIB(pemakaianB2.diukurPada)}; diperbarui paling cepat tiap 5 menit.</p>
          </> : <p className="admin-content-warning is-warning" role="status">{pemakaianB2 && !pemakaianB2.ok && pemakaianB2.alasan === 'konfigurasi' ? 'Pengaturan penyimpanan B2 belum lengkap, pemakaian bucket belum dapat dimuat.' : 'Penyimpanan B2 belum dapat dihubungi, pemakaian bucket belum dapat dimuat. Coba periksa ulang.'}{pemakaianB2 && !pemakaianB2.ok && pemakaianB2.kode ? ` Kode: ${pemakaianB2.kode}.` : ''}</p>}
          <div>
            <p>Pemakaian di atas hanya membuktikan B2 bisa dibaca. Uji tulis memastikan foto profil benar-benar bisa disimpan ke B2: menulis satu berkas uji kecil, lalu menghapusnya lagi.</p>
            <button className="admin-save-button" type="button" disabled={busy} onClick={() => void ujiTulisB2()}>{busy ? 'Menguji…' : 'Uji tulis B2'}</button>
            {hasilUjiB2 && (hasilUjiB2.ok
              ? <p className="admin-content-notice" role="status">Tulis ke B2 berhasil — foto profil seharusnya bisa diunggah.</p>
              : <p className="admin-content-warning is-warning" role="status">{pesanUjiTulisB2(hasilUjiB2.alasan)}{hasilUjiB2.kode ? ` Kode: ${hasilUjiB2.kode}.` : ''}</p>)}
          </div>
        </section>
        <section className="admin-setting-card diagnostics-tables"><div className="admin-setting-heading"><div><span className="eyebrow">PEMANTAUAN CADANGAN</span><h2>Cadangan database terakhir</h2></div></div>
          {cadangan ? <>
            <p>Cadangan terakhir dibuat <strong>{formatWaktuWIB(cadangan.dijalankanPada)}</strong> — ukuran file {formatUkuran(cadangan.ukuranByte)}, {cadangan.jumlahTabel} tabel, status: {cadangan.status}{cadangan.catatan ? ` (${cadangan.catatan})` : ''}.</p>
            {cadanganTerlambat && <p className="admin-content-warning is-warning" role="status">Cadangan terakhir sudah lebih dari {BATAS_HARI_CADANGAN} hari lalu (jadwal mingguan). Periksa pekerjaan terjadwal cadangan dan sambungan Google Drive.</p>}
          </> : <p className="admin-content-warning is-warning" role="status">Belum pernah ada cadangan yang tercatat. Jalankan cadangan lewat pekerjaan terjadwal; bila tabel backup_log belum ada, ketuk “Perbaiki Tabel” di bawah.</p>}
          <p>Catatan ini hanya membuktikan cadangan dibuat oleh aplikasi, bukan bahwa file sudah sampai di Google Drive — itu urusan pekerjaan terjadwal luar yang mengunduh dan mengunggah.</p>
        </section>
        {!data.data.activePeriod && <p className="admin-content-warning is-warning" role="status">Periode leaderboard belum tersedia. Tombol data awal akan menyiapkannya dengan aman.</p>}
      </>}
      {notice && <p className="admin-content-notice" role="status">{notice}</p>}
      <section className="admin-setting-card diagnostics-seed"><div><span className="eyebrow">PERBAIKAN SKEMA</span><h2>Perbaiki tabel yang hilang</h2><p>Menjalankan ulang seluruh migrasi pada database yang dipakai aplikasi ini. Tabel dan data yang sudah ada tidak diubah; tabel yang hilang dibuat beserta data awalnya.</p></div><button className="admin-save-button" type="button" disabled={busy} onClick={() => void repairTables()}>{busy ? 'Memperbaiki…' : 'Perbaiki Tabel'}</button></section>
      <section className="admin-setting-card diagnostics-seed"><div><span className="eyebrow">INISIALISASI AMAN</span><h2>Buat data awal</h2><p>Menambahkan nilai pengaturan bawaan dan contoh soal, item sampah, serta misi yang belum ada. Data yang sudah tersedia tidak ditimpa.</p><p>Video edukasi sengaja tidak diisi dengan tautan yang belum diverifikasi; tambahkan sumber resmi melalui Kelola Konten.</p></div><button className="admin-save-button" type="button" disabled={busy} onClick={() => void createDefaults()}>{busy ? 'Menyiapkan…' : 'Buat Data Awal'}</button></section>
      <section className="admin-setting-card diagnostics-seed"><div><span className="eyebrow">TAHUN AJARAN</span><h2>Pergantian tahun ajaran</h2><p>Setiap awal tahun ajaran: kelas XI naik ke XII (orangnya tetap sama) dan kelas XII yang lulus diarsipkan. Kelas X lama ikut diarsipkan: siswa kelas X diacak ulang ke kelas XI berdasarkan jurusan (rolling), jadi peran siswa X dikosongkan untuk ditetapkan ulang admin setelah hasil rolling keluar. Sebelum XI naik, diambil salinan pengaman (cadangan) kelas XI beserta perannya, yang bisa dipulihkan bila promosi ternyata salah. Data dan riwayat tetap tersimpan, tidak dihapus. Setoran sampah tidak disentuh. Otomatis berjalan tiap 12 Juli 00:00 WIB; tombol di bawah hanya untuk menjalankan manual.</p><p>Pembaruan sheet Master_Kelas tetap manual: tambah kelas X baru dan kelas XI hasil rolling, nonaktifkan kelas XII di sheet, lalu isi jumlah siswa kelas baru lewat pengelolaan kelas.</p>
        {pratinjau && <div className="diagnostics-preview"><p><strong>Tahun ajaran {pratinjau.tahunAjaran}</strong>{pratinjau.sudahDijalankan ? ', sudah pernah dijalankan.' : ''}</p><p>Dipromosikan: {pratinjau.renames.length} kelas ({pratinjau.renames.map((item) => `${item.dari} → ${item.ke}`).join(', ') || '-'})</p><p>Diarsipkan (lulus): {pratinjau.archivesXII.length} kelas ({pratinjau.archivesXII.join(', ') || '-'})</p><p>Diarsipkan (kelas X lama): {pratinjau.archivesX.length} kelas ({pratinjau.archivesX.join(', ') || '-'})</p>{pratinjau.arsipDipindah.length > 0 && <p>Nama arsip dipindah: {pratinjau.arsipDipindah.map((item) => `${item.dari} → ${item.ke}`).join(', ')}</p>}{pratinjau.dilewati.length > 0 && <p>Dilewati: {pratinjau.dilewati.join(', ')}</p>}<p>Peran diperbarui: {pratinjau.peranDiperbarui} · Akun lulusan diputus dari kelas: {pratinjau.lulusanDiputus} · Peran X dikosongkan: {pratinjau.peranXDikosongkan}</p>{!pratinjau.sudahDijalankan && <p>Cadangan yang akan diambil: {pratinjau.cadangan.kelasXI} baris kelas XI, {pratinjau.cadangan.kelasX} baris kelas X, {pratinjau.cadangan.kelasXII} baris kelas XII (hanya data kelas, tanpa daftar murid).</p>}{pratinjau.adaCadangan && <p>Cadangan tersedia untuk tahun ajaran ini{pratinjau.sudahDipulihkan ? ', sudah pernah dipulihkan.' : '.'}</p>}</div>}
      </div><button className="admin-save-button" type="button" disabled={busy} onClick={() => void lihatPratinjauTahunAjaran()}>{busy ? 'Memuat…' : 'Lihat Pratinjau'}</button>
        {pratinjau && !pratinjau.sudahDijalankan && <button className="admin-save-button" type="button" disabled={busy} onClick={() => { if (!jalankanSiap) { setJalankanSiap(true); return } void jalankanTahunAjaran(false) }}>{busy ? 'Menjalankan…' : jalankanSiap ? 'Ketuk lagi untuk menjalankan' : 'Jalankan Pergantian Tahun Ajaran'}</button>}
        {pratinjau && pratinjau.sudahDijalankan && !pratinjau.sudahDipulihkan && <p>Pergantian tahun ajaran ini sudah dijalankan dan tidak dapat dijalankan ulang, termasuk dengan paksa, karena kelas XII hasil promosi akan ikut terarsip dan cadangan pemulihan tertimpa. Bila promosi ternyata salah, pulihkan cadangan XI dulu.</p>}
        {pratinjau && pratinjau.sudahDijalankan && pratinjau.sudahDipulihkan && <><p>Cadangan XI sudah dipulihkan. Jalankan ulang (paksa) hanya mempromosikan lagi kelas yang tercatat pada rollover awal; kelas baru yang ditambah sesudahnya tidak disentuh dan cadangan asli tidak ditimpa.</p><button className="admin-save-button" type="button" disabled={busy} onClick={() => { if (!paksaSiap) { setPaksaSiap(true); return } void jalankanTahunAjaran(true) }}>{busy ? 'Menjalankan…' : paksaSiap ? 'Ketuk lagi untuk menjalankan ulang (paksa)' : 'Jalankan Ulang (Paksa)'}</button></>}
        {pratinjau && pratinjau.adaCadangan && !pratinjau.sudahDipulihkan && <><p>Salinan pengaman kelas XI tersedia. Pulihkan hanya bila promosi XI ke XII ternyata salah, kelas dikembalikan ke XI dan peran di kelas XII dikembalikan ke XI berdasarkan nama kelas. Peran siswa X tidak ikut dipulihkan: tidak ada data perorangan yang disimpan, jadi peran X ditetapkan ulang admin setelah rolling.</p><button className="admin-save-button" type="button" disabled={busy} onClick={() => { if (!pulihkanSiap) { setPulihkanSiap(true); return } void pulihkanCadanganXI() }}>{busy ? 'Memulihkan…' : pulihkanSiap ? 'Ketuk lagi untuk memulihkan cadangan XI' : 'Pulihkan cadangan XI'}</button></>}
        <p>Unduh arsip tahun ajaran berjalan sebagai file Excel (daftar kelas, rekap sampah per kelas, dan peringkat akhir). File yang sama juga diambil pekerjaan terjadwal untuk diunggah ke Drive tiap pergantian tahun ajaran.</p>
        <button className="admin-save-button" type="button" disabled={busy} onClick={() => void eksporArsipExcel()}>{busy ? 'Menyiapkan…' : 'Ekspor arsip Excel'}</button>
        <p>Unduh arsip satu bulan sebagai file Excel (rekap sampah per kelas dan data setoran mentah bulan itu, tanpa nama murid). File yang sama juga diambil pekerjaan terjadwal untuk diunggah ke Drive tiap tanggal 1.</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <MonthPicker disabled={busy} label="Bulan arsip" onChange={setBulanArsip} value={bulanArsip} />
          <button className="admin-save-button" type="button" disabled={busy} onClick={() => void eksporArsipBulanan()}>{busy ? 'Menyiapkan…' : 'Unduh arsip bulan'}</button>
        </div>
      </section>
    </main>
  )
}
