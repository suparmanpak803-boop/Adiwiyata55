'use client'

import { useEffect, useMemo, useState } from 'react'
import useSWR from 'swr'
import { motion } from 'motion/react'
import { ArrowDown, ArrowUp, Download, Leaf, Medal, RefreshCw, ShieldCheck, Trophy } from 'lucide-react'
import { BarFill, CountUp, Reveal, WordReveal, fadeUpChild, revealViewport, staggerParent } from '@/components/animations'
import { MagiFace } from '@/components/adiwiyata/magi-face'
import { fetchJson } from '@/lib/api-client'
import './leaderboard.css'
import { DatePicker } from '@/components/date-picker'

// C9 (audit kill-game-slop): tab Pengguna/Kelas/Per Game membaca skor
// periode lama dan tidak ada permainan saat ini yang menulis skor baru
// ke sana (arkade di dunia memberi Koin Hijau, lihat tab Kampanye).
// Tabnya dipertahankan supaya data lama tidak hilang, tetapi labelnya
// jujur sebagai arsip — bukan peringkat hidup.
const tabs = [
  { id: 'kampanye', label: 'Kampanye' },
  { id: 'sampah', label: 'Sampah Kelas' },
  { id: 'pengguna', label: 'Pengguna (arsip)' },
  { id: 'kelas', label: 'Kelas (arsip)' },
  { id: 'game', label: 'Per Game (arsip)' },
  { id: 'riwayat', label: 'Riwayat' },
] as const
// Pilihan Per Game: Trashketball benar-benar dimainkan di dunia, jadi
// masuk daftar; skornya belum tercatat ke papan arsip ini. Empat game
// tanpa permainan ditandai apa adanya, pilihannya tetap ada supaya
// skor arsip lamanya (bila ada) masih bisa dilihat.
const games = [
  ['tangkap_sampah', 'Tangkap Sampah'],
  ['kuis_adiwiyata', 'Kuis Adiwiyata'],
  ['trashketball', 'Trashketball'],
  ['pilah_sampah', 'Pilah Sampah (belum ada permainan)'],
  ['memory_daur_ulang', 'Memori Daur Ulang (belum ada permainan)'],
  ['kebun_virtual', 'Kebun Virtual (belum ada permainan)'],
  ['lama_terurai', 'Lama Terurai (belum ada permainan)'],
] as const
const namaGame: Record<string, string> = {
  tangkap_sampah: 'Tangkap Sampah',
  kuis_adiwiyata: 'Kuis Adiwiyata',
  trashketball: 'Trashketball',
  pilah_sampah: 'Pilah Sampah',
  memory_daur_ulang: 'Memori Daur Ulang',
  kebun_virtual: 'Kebun Virtual',
  lama_terurai: 'Lama Terurai',
}
// C12: kunci mentah papan arsip (mis. "game:tangkap_sampah") tidak
// ditampilkan apa adanya ke pemain.
function labelPapanRiwayat(papan: string): string {
  if (papan === 'pengguna') return 'Pengguna (arsip periode lama)'
  if (papan === 'kelas') return 'Kelas (arsip periode lama)'
  if (papan === 'kampanye') return 'Kampanye'
  if (papan === 'sampah') return 'Sampah Kelas'
  if (papan.startsWith('game:')) {
    const kunci = papan.slice('game:'.length)
    return `Per Game (arsip): ${namaGame[kunci] ?? kunci.replaceAll('_', ' ')}`
  }
  return papan.replaceAll('_', ' ')
}
const wasteTypes = [['all', 'Semua jenis'], ['organic', 'Organik'], ['inorganic', 'Anorganik'], ['paper', 'Kertas'], ['residual', 'Residu'], ['hazardous', 'B3']] as const
const fetcher = (url: string) => fetchJson<LeaderboardPayload>(url, { cache: 'no-store' })
type LeaderboardPayload = {
  tab: string
  state: { reset_berikutnya: string | null; mulai: string }
  rows: Record<string, unknown>[]
  insufficient?: Record<string, unknown>[]
  summary?: { total_kg: number | string; jumlah_kelas: number }
  minimumDays?: number
  hariSekolah?: number
  currentUserId: string
  currentClass: string | null
  currentRank?: number | null
  period?: string
  metric?: string
  sort?: string
  settings?: { tampil_tersedikit: boolean; tampil_terbanyak: boolean; metrik_default: string } | null
}

function formatNumber(value: unknown, digits = 0) {
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: digits }).format(Number(value ?? 0))
}
function formatDate(value: string | null | undefined) {
  if (!value) return 'Belum dijadwalkan'
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(value)) + ' WIB'
}
// Ambang penanda kebiasaan membawa tumbler dan lunch box — SAMA dengan
// badge monitoring (Hijau ≥80%, Kuning 50–79%, Merah <50%). Hanya
// penanda visual di sel tabel; ambang dan data tidak berubah.
function tingkatKepatuhan(nilai: number): 'hijau' | 'kuning' | 'merah' {
  if (nilai >= 80) return 'hijau'
  if (nilai >= 50) return 'kuning'
  return 'merah'
}
const labelTingkatKepatuhan = { hijau: 'Hijau', kuning: 'Kuning', merah: 'Merah' } as const
// Validasi tanggal kalender (YYYY-MM-DD yang benar-benar ada) —
// lib/hari-sekolah bersifat server-only, jadi diperiksa lokal di sini.
function tanggalIsoValid(value: string): boolean {
  const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!cocok) return false
  const tanggal = new Date(Date.UTC(Number(cocok[1]), Number(cocok[2]) - 1, Number(cocok[3])))
  return tanggal.getUTCFullYear() === Number(cocok[1]) && tanggal.getUTCMonth() === Number(cocok[2]) - 1 && tanggal.getUTCDate() === Number(cocok[3])
}

function csvCell(value: unknown) {
  const text = String(value ?? '')
  // Prefix ' supaya sel berawalan =, +, - atau @ tidak dijalankan
  // sebagai formula saat CSV dibuka di Excel.
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text
  return `"${safe.replaceAll('"', '""')}"`
}

function downloadCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return
  const columns = ['peringkat', 'nama_tampil', 'nama', 'kode_kelas', 'skor', 'total_kg', 'kg_per_siswa', 'hari_sekolah', 'rata_per_hari_sekolah', 'organic', 'inorganic', 'paper', 'residual', 'hazardous', 'kepatuhan', 'days', 'tren_persen']
  const present = columns.filter((column) => rows.some((row) => column in row))
  const csv = [present.join(','), ...rows.map((row) => present.map((key) => csvCell(row[key])).join(','))].join('\r\n')
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'leaderboard-adiwiyata.csv'
  link.click()
  URL.revokeObjectURL(url)
}

export function LeaderboardPage({ initialTab = 'kampanye', initialInitials = false }: { initialTab?: string; initialInitials?: boolean }) {
  // Tab awal adalah papan yang hidup (Kampanye), bukan arsip periode lama.
  const [tab, setTab] = useState(tabs.some((item) => item.id === initialTab) ? initialTab : 'kampanye')
  const [grade, setGrade] = useState('all')
  const [game, setGame] = useState<string>(games[0][0])
  const [scope, setScope] = useState('angkatan')
  const [wastePeriod, setWastePeriod] = useState('')
  const [wasteType, setWasteType] = useState('all')
  const [metric, setMetric] = useState('')
  const [sort, setSort] = useState('terbanyak')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [showInitials, setShowInitials] = useState(initialInitials)
  const [savingPrivacy, setSavingPrivacy] = useState(false)
  const [privacyMessage, setPrivacyMessage] = useState('')
  const params = useMemo(() => {
    const query = new URLSearchParams({ tab, grade })
    if (tab === 'game') query.set('game', game)
    if (tab === 'sampah') {
      query.set('scope', scope); query.set('type', wasteType); query.set('sort', sort)
      if (wastePeriod) query.set('period', wastePeriod)
      if (metric) query.set('metric', metric)
      if (grade !== 'all') query.set('grade', grade)
      if (wastePeriod === 'custom') { query.set('from', customFrom); query.set('to', customTo) }
    }
    return query.toString()
  }, [tab, grade, game, scope, wastePeriod, wasteType, metric, sort, customFrom, customTo])
  // Rentang kustom yang belum lengkap/tidak valid tidak boleh diam-diam
  // jatuh ke data bulan ini (perilaku server): tahan pengambilan data
  // dan tampilkan pesan sampai kedua tanggal terisi dengan benar.
  const isCustomPeriod = tab === 'sampah' && wastePeriod === 'custom'
  const customError = !isCustomPeriod ? '' : !customFrom || !customTo
    ? 'Pilih tanggal "Dari" dan "Sampai" untuk melihat rentang kustom.'
    : !tanggalIsoValid(customFrom) || !tanggalIsoValid(customTo)
      ? 'Tanggal rentang kustom tidak valid.'
      : customFrom > customTo
        ? 'Tanggal "Dari" tidak boleh setelah tanggal "Sampai".'
        : ''
  // Refresh otomatis hanya untuk papan yang hidup (Kampanye dan Sampah
  // Kelas). Papan arsip dan Riwayat tidak berubah sendiri, jadi tidak
  // disegarkan berkala seolah-olah peringkat hidup.
  const { data, error, isLoading, mutate } = useSWR<LeaderboardPayload>(customError ? null : `/api/leaderboard?${params}`, fetcher, { refreshInterval: tab === 'kampanye' || tab === 'sampah' ? 60_000 : 0, revalidateOnFocus: true, keepPreviousData: true })
  const rows = customError ? [] : data?.rows ?? []
  // C12: kolom Lencana hanya tampil bila ada baris yang benar-benar
  // punya lencana (tab Kampanye dan Kelas tidak punya data lencana).
  const adaLencana = rows.some((row) => Array.isArray(row.lencana) && row.lencana.length > 0)
  // C10: keadaan kosong menyebut tabnya sendiri, bukan pesan generik
  // "periode ini" untuk semua tab.
  const pesanKosong =
    tab === 'kampanye'
      ? 'Belum ada saldo Koin Hijau yang tercatat. Mainkan game "Apa itu Adiwiyata" untuk mengumpulkan Koin Hijau.'
      : tab === 'sampah'
        ? 'Belum ada data pemilahan sampah kelas yang cukup pada periode yang dipilih.'
        : tab === 'riwayat'
          ? 'Belum ada arsip peringkat dari periode yang sudah direset.'
          : tab === 'game'
            ? `Belum ada skor arsip untuk ${namaGame[game] ?? 'game ini'}. Skor permainan saat ini tidak masuk ke papan arsip ini.`
            : tab === 'kelas'
              ? 'Belum ada skor arsip pemain, jadi rata-rata kelas belum bisa dihitung.'
              : 'Belum ada skor arsip pengguna dari periode lama.'
  // Urutan efektif dari server (tindak lanjut D-08): bila urutan yang
  // diminta dinonaktifkan admin, server memakai urutan satunya dan
  // mengembalikannya di data.sort — selaraskan pemilih dengan itu.
  const effectiveSort = data?.sort
  useEffect(() => {
    if (tab === 'sampah' && (effectiveSort === 'terbanyak' || effectiveSort === 'tersedikit') && effectiveSort !== sort) setSort(effectiveSort)
  }, [tab, effectiveSort, sort])
  const maxSkor = useMemo(() => rows.reduce((max, row) => Math.max(max, Number(row.skor ?? 0)), 0), [rows])
  const maxTotalKg = useMemo(() => rows.reduce((max, row) => Math.max(max, Number(row.total_kg ?? 0)), 0), [rows])
  // Metrik efektif tab Sampah Kelas (sama dengan pemilih + balasan server):
  // podium memakai metrik ini supaya selaras dengan urutan tabel.
  const metrikSampah = metric || data?.metric || 'total'
  const nilaiPodiumSampah = (row: Record<string, unknown>): { value: number; decimals: number; label: string } => {
    if (metrikSampah === 'per_siswa') return { value: Number(row.kg_per_siswa ?? 0), decimals: 2, label: 'kg/siswa' }
    if (metrikSampah === 'rata-rata' && row.rata_per_hari_sekolah != null) return { value: Number(row.rata_per_hari_sekolah), decimals: 1, label: 'kg/hari sekolah' }
    return { value: Number(row.total_kg ?? 0), decimals: 1, label: 'kg' }
  }
  const showWasteSort = sort === 'terbanyak' ? data?.settings?.tampil_terbanyak !== false : data?.settings?.tampil_tersedikit !== false

  async function savePrivacy(value: boolean) {
    setShowInitials(value); setSavingPrivacy(true); setPrivacyMessage('')
    try {
      await fetchJson('/api/leaderboard/preferences', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tampilInisial: value }) })
      setPrivacyMessage('Pilihan privasi tersimpan.')
    } catch (err) {
      setShowInitials(!value)
      setPrivacyMessage(err instanceof Error ? err.message : 'Pilihan privasi gagal disimpan.')
    } finally { setSavingPrivacy(false) }
  }

  return (
    <main className="leaderboard-page">
      <header className="leaderboard-header">
        <svg className="leaderboard-leaves" viewBox="0 0 200 130" aria-hidden="true">
          <path d="M148 128C158 92 172 58 198 22" fill="none" stroke="#839958" strokeWidth="3" strokeLinecap="round" opacity=".5" />
          <path d="M198 22C172 8 140 12 130 34C154 48 184 42 198 22Z" fill="#839958" opacity=".5" />
          <path d="M172 66C148 54 120 60 112 80C134 92 162 86 172 66Z" fill="#105666" opacity=".45" />
          <path d="M152 100C130 92 108 100 102 116C122 126 146 118 152 100Z" fill="#D3968C" opacity=".5" />
        </svg>
        <a href="/" className="leaderboard-back">← Kembali ke beranda</a>
        <div className="leaderboard-title-row"><span className="leaderboard-mark"><Trophy aria-hidden="true" /></span><div><span className="eyebrow">ADIWIYATA · AKSI NYATA</span><h1 aria-label="Leaderboard"><WordReveal text="Leaderboard" /></h1><p>Apresiasi untuk warga sekolah yang terus bergerak menjaga bumi.</p></div></div>
        {/* C10: ringkasan periode/reset hanya untuk tab arsip yang memang
            berperiode. Kampanye, Sampah Kelas, dan Riwayat tidak memakai
            reset leaderboard game, jadi tidak menampilkan tanggal reset
            yang bisa dibaca seolah saldo Koin Hijau ikut ter-reset.
            Tab arsip pun tidak menjanjikan hitung mundur reset: isinya
            skor lama dan skor baru tidak dicatat di sana (C9). */}
        {(tab === 'pengguna' || tab === 'kelas' || tab === 'game') && <div className="leaderboard-summary"><div><span>Arsip periode lama sejak</span><strong>{data?.state?.mulai ? formatDate(data.state.mulai) : 'Memuat periode…'}</strong></div><div><span>Skor baru</span><strong>Tidak dicatat di papan arsip ini</strong></div></div>}
      </header>

      <nav className="leaderboard-tabs" aria-label="Jenis leaderboard" role="tablist" data-lenis-prevent>
        {tabs.map((item) => <button type="button" role="tab" aria-selected={tab === item.id} className={tab === item.id ? 'active' : ''} key={item.id} onClick={() => { setTab(item.id); if (item.id === 'sampah' && grade === 'all') setGrade('X'); if (item.id !== 'sampah' && grade !== 'all') setGrade('all') }}>{item.label}</button>)}
      </nav>

      <section className="leaderboard-content" aria-live="polite">
        <div className="leaderboard-tools">
          {(tab === 'pengguna' || tab === 'kelas' || tab === 'game' || tab === 'kampanye') && <label>Tingkat<select value={grade} onChange={(event) => setGrade(event.target.value)}><option value="all">Semua tingkat</option><option value="X">Kelas X</option><option value="XI">Kelas XI</option><option value="XII">Kelas XII</option></select></label>}
          {tab === 'game' && <label>Pilih game<select value={game} onChange={(event) => setGame(event.target.value)}>{games.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>}
          {tab === 'sampah' && <>
            <label>Lingkup<select value={scope} onChange={(event) => { setScope(event.target.value); if (event.target.value === 'semua') setGrade('all'); else if (grade === 'all') setGrade('X') }}><option value="angkatan">Per angkatan</option><option value="semua">Seluruh angkatan</option></select></label>
            {scope === 'angkatan' && <label>Angkatan<select value={grade === 'all' ? 'X' : grade} onChange={(event) => setGrade(event.target.value)}><option value="X">Kelas X</option><option value="XI">Kelas XI</option><option value="XII">Kelas XII</option></select></label>}
            <label>Periode<select value={wastePeriod || data?.period || 'bulan_ini'} onChange={(event) => setWastePeriod(event.target.value)}><option value="bulan_ini">Bulan ini</option><option value="minggu_ini">Minggu ini</option><option value="semester_ini">Semester ini</option><option value="30_hari">30 hari terakhir</option><option value="custom">Rentang kustom</option></select></label>
            <label>Jenis sampah<select value={wasteType} onChange={(event) => setWasteType(event.target.value)}>{wasteTypes.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
            <label>Metrik<select value={metric || data?.metric || 'total'} onChange={(event) => setMetric(event.target.value)}><option value="total">Total (kg)</option><option value="per_siswa">Per siswa (kg/siswa)</option><option value="rata-rata">Rata-rata (kg/hari sekolah)</option></select></label>
            <label>Urutan<select value={sort} onChange={(event) => setSort(event.target.value)}><option value="terbanyak">Terbanyak</option><option value="tersedikit">Tersedikit</option></select></label>
            {(wastePeriod || data?.period) === 'custom' && <><label>Dari<DatePicker clearable label="Dari tanggal" onChange={setCustomFrom} value={customFrom} /></label><label>Sampai<DatePicker clearable label="Sampai tanggal" onChange={setCustomTo} value={customTo} /></label></>}
          </>}
          {tab !== 'sampah' && tab !== 'riwayat' && tab !== 'kampanye' && <span className="leaderboard-period-label">Arsip periode lama</span>}
          <button type="button" className="leaderboard-refresh" onClick={() => void mutate()} aria-label="Muat ulang leaderboard"><RefreshCw aria-hidden="true" /> Perbarui</button>
        </div>

        {tab === 'pengguna' && <div className="privacy-setting"><label><input type="checkbox" checked={showInitials} disabled={savingPrivacy} onChange={(event) => void savePrivacy(event.target.checked)} /> Tampilkan sebagai inisial</label><span>{privacyMessage}</span></div>}
        {tab === 'sampah' && data?.summary && <Reveal className="waste-summary"><div><span>Total terkumpul</span><strong><CountUp value={Number(data.summary.total_kg)} decimals={1} /> kg</strong></div><div><span>Kelas dengan data</span><strong><CountUp value={Number(data.summary.jumlah_kelas)} /></strong></div><div><span>Minimal hari input</span><strong><CountUp value={data.minimumDays ?? 3} /> hari</strong></div><div><span>Hari sekolah periode ini</span><strong>{data.hariSekolah == null ? '-' : <><CountUp value={data.hariSekolah} /> hari</>}</strong></div></Reveal>}
        {tab === 'sampah' && <p className="leaderboard-note"><ShieldCheck aria-hidden="true" /> Peringkat ini berdasarkan data pemilahan sampah asli dan tidak terpengaruh reset leaderboard game.</p>}
        {tab === 'kampanye' && <p className="leaderboard-note"><Trophy aria-hidden="true" /> Peringkat berdasarkan saldo Koin Hijau saat ini di simpanan game &ldquo;Apa itu Adiwiyata&rdquo; pemain yang sudah masuk — bukan total Koin Hijau yang pernah dikumpulkan. Membelanjakan Koin Hijau, misalnya di Ruang Ganti atau Eco-Shop, menurunkan saldo dan bisa menurunkan peringkat. Saldo yang sama mendapat peringkat yang sama. Nama yang tampil adalah nama panggilan game; pemain yang menyembunyikan namanya tampil sebagai &ldquo;Anonim&rdquo;. Peringkat ini tidak terpengaruh reset leaderboard game.</p>}
        {tab === 'pengguna' && <p className="leaderboard-note"><ShieldCheck aria-hidden="true" /> Papan arsip periode lama: poin di sini adalah total poin dari skor game lama yang tercatat pada periode itu. Permainan saat ini tidak menambah poin ke papan ini — Koin Hijau dari game sekarang ada di tab Kampanye. Skor yang sama mendapat peringkat yang sama.</p>}
        {tab === 'kelas' && <p className="leaderboard-note"><ShieldCheck aria-hidden="true" /> Papan arsip periode lama. Angka kelas adalah rata-rata poin arsip hanya dari pemain kelas itu yang punya skor arsip (bukan rata-rata seluruh siswa kelas), dibulatkan ke satu angka desimal. Rata-rata yang sama mendapat peringkat yang sama.</p>}
        {tab === 'game' && <p className="leaderboard-note"><ShieldCheck aria-hidden="true" /> Papan arsip periode lama: skor terbaik lama per game. Tangkap Sampah, Kuis Adiwiyata, dan Trashketball yang dimainkan di dunia sekarang memberi Koin Hijau ke simpanan game (tab Kampanye), bukan skor ke papan ini. Game bertanda &ldquo;belum ada permainan&rdquo; memang belum bisa dimainkan; pilihannya dipertahankan hanya untuk melihat skor arsip lamanya bila ada.</p>}
        {tab === 'riwayat' && <p className="leaderboard-note"><ShieldCheck aria-hidden="true" /> Arsip peringkat dari periode leaderboard game yang sudah direset, dicampur dari beberapa papan. Kolom Papan menunjukkan asal tiap baris.</p>}

        {isLoading && <div className="leaderboard-state">Memuat peringkat terbaru…</div>}
        {error && <div className="leaderboard-state is-error" role="alert">{error.message}<button onClick={() => void mutate()}>Coba lagi</button></div>}
        {customError && <div className="leaderboard-state" role="alert">{customError}</div>}
        {!isLoading && !error && !customError && rows.length === 0 && <div className="leaderboard-state leaderboard-state--empty"><svg className="leaderboard-empty-art" viewBox="0 0 96 96" aria-hidden="true"><ellipse cx="48" cy="84" rx="24" ry="5" fill="#839958" opacity=".35" /><path d="M48 84C48 70 48 60 48 50" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /><path d="M48 56C36 54 26 46 24 32C38 32 46 42 48 56Z" fill="#839958" /><path d="M48 56C60 54 70 46 72 32C58 32 50 42 48 56Z" fill="#D3968C" /><path d="M48 50C42 40 44 28 48 20C52 28 54 40 48 50Z" fill="#839958" opacity=".85" /></svg><p>{pesanKosong}</p>{tab === 'kampanye' ? <a className="game-play" href="/game">Main game</a> : tab === 'sampah' ? <a className="game-play" href="/">Ke portal setoran</a> : <button type="button" className="game-play" onClick={() => setTab('kampanye')}>Lihat tab Kampanye</button>}</div>}
        {!isLoading && !error && !customError && rows.length > 0 && <>
          {tab !== 'riwayat' && <>
            <div className="podium-cheer" aria-hidden="true"><span className="podium-cheer-bubble">Terus semangat, ya!</span><span className="podium-cheer-magi"><MagiFace mood="happy" /></span></div>
            <motion.div className="leaderboard-podium" aria-label="Tiga peringkat teratas" variants={staggerParent} initial="hidden" whileInView="show" viewport={revealViewport}>{rows.slice(0, 3).map((row, index) => {
            const peringkatPodium = Number(row.peringkat ?? index + 1)
            const namaPodium = tab === 'sampah' ? String(row.class_name ?? row.kode_kelas ?? '') : String(row.nama_tampil ?? row.nama ?? row.kode_kelas ?? '')
            const nilaiSampah = tab === 'sampah' ? nilaiPodiumSampah(row) : null
            return <motion.article className={`podium-card place-${peringkatPodium}`} key={`${peringkatPodium}-${index}`} variants={fadeUpChild} whileHover={{ y: -4 }}>{peringkatPodium === 1 && <span className="podium-trophy"><Trophy aria-hidden="true" /></span>}<span className="podium-medal"><Medal aria-hidden="true" /></span><strong>#{peringkatPodium}</strong><b title={namaPodium}>{namaPodium}</b><span>{nilaiSampah ? <><CountUp value={nilaiSampah.value} decimals={nilaiSampah.decimals} /> {nilaiSampah.label}</> : tab === 'kelas' ? <><CountUp value={Number(row.skor)} decimals={1} /> poin rata-rata arsip</> : tab === 'kampanye' ? <><CountUp value={Number(row.skor)} /> saldo Koin Hijau</> : <><CountUp value={Number(row.skor)} /> poin arsip</>}</span></motion.article>
          })}</motion.div>
            <div className="leaderboard-podium-base" aria-hidden="true"><span className="podium-step podium-step--1" /><span className="podium-step podium-step--2" /><span className="podium-step podium-step--3" /></div>
          </>}
          <div className="leaderboard-table-wrap" data-lenis-prevent><table className="leaderboard-table"><thead><tr>{tab === 'sampah' ? <><th scope="col">Peringkat</th><th scope="col">Kelas</th><th scope="col">Total (kg)</th><th scope="col">Per siswa (kg/siswa)</th><th scope="col">Rata-rata (kg/hari sekolah)</th><th scope="col">Organik (kg)</th><th scope="col">Anorganik (kg)</th><th scope="col">Kertas (kg)</th><th scope="col">Residu (kg)</th><th scope="col">B3 (kg)</th><th scope="col">Kebiasaan membawa tumbler dan lunch box</th><th scope="col">Hari input</th><th scope="col">Tren</th></> : tab === 'riwayat' ? <><th scope="col">Tanggal arsip</th><th scope="col">Papan</th><th scope="col">Peringkat</th><th scope="col">Nama / kelas</th><th scope="col">Skor</th></> : <><th scope="col">Peringkat</th><th scope="col">Nama / kelas</th>{adaLencana && <th scope="col">Lencana</th>}<th scope="col">{tab === 'kampanye' ? 'Saldo Koin Hijau saat ini' : tab === 'kelas' ? 'Poin rata-rata arsip' : 'Poin arsip'}</th></>}</tr></thead><motion.tbody variants={staggerParent} initial="hidden" whileInView="show" viewport={revealViewport}>{rows.map((row, index) => {
            const isOwn = tab === 'sampah' ? row.kode_kelas === data?.currentClass : row.milik_saya === true
            const badgeList = Array.isArray(row.lencana) ? row.lencana as { badge_key: string; nama: string }[] : []
            const peringkatBaris = Number(row.peringkat ?? index + 1)
            // Sorotan 3 besar hanya untuk papan peringkat (bukan arsip riwayat,
            // yang mencampur beberapa papan sehingga #1 bisa muncul berkali-kali).
            const isTopTiga = tab !== 'riwayat' && peringkatBaris >= 1 && peringkatBaris <= 3
            const kelasBaris = `${isOwn ? 'is-own' : ''}${isTopTiga ? ` rank-${peringkatBaris}` : ''}`.trim()
            const nilaiKepatuhan = Number(row.kepatuhan ?? 0)
            const tingkatBaris = tingkatKepatuhan(nilaiKepatuhan)
            return <motion.tr layout variants={fadeUpChild} transition={{ layout: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } }} className={kelasBaris} key={`${String(row.peringkat ?? index)}-${String(row.kode_kelas ?? row.created_at ?? '')}-${index}`}>
              {tab === 'sampah' ? <><td><span className={isTopTiga ? `rank-chip rank-chip--${peringkatBaris}` : undefined}>#{String(row.peringkat)}</span></td><th scope="row">{String(row.class_name ?? row.kode_kelas)}</th><td><CountUp value={Number(row.total_kg)} decimals={1} /> kg<BarFill ratio={maxTotalKg > 0 ? Number(row.total_kg) / maxTotalKg : 0} /></td><td>{formatNumber(row.kg_per_siswa, 2)} kg</td><td>{row.rata_per_hari_sekolah == null ? '-' : `${formatNumber(row.rata_per_hari_sekolah, 1)} kg/hari sekolah`}</td><td>{formatNumber(row.organic, 1)}</td><td>{formatNumber(row.inorganic, 1)}</td><td>{formatNumber(row.paper, 1)}</td><td>{formatNumber(row.residual, 1)}</td><td>{formatNumber(row.hazardous, 1)}</td><td><span>{formatNumber(nilaiKepatuhan, 1)}%<span className={`tumbler-badge tumbler-badge--${tingkatBaris}`}>{labelTingkatKepatuhan[tingkatBaris]}</span></span><BarFill ratio={nilaiKepatuhan / 100} fillClassName={tingkatBaris === 'hijau' ? 'anim-bar-fill' : `anim-bar-fill tumbler-fill--${tingkatBaris}`} /></td><td>{formatNumber(row.days)}</td><td>{row.tren_persen == null ? '-' : `${Number(row.tren_persen) > 0 ? '▲' : Number(row.tren_persen) < 0 ? '▼' : '='} ${formatNumber(Math.abs(Number(row.tren_persen)), 1)}%`}</td></> : tab === 'riwayat' ? <><td>{formatDate(String(row.created_at))}</td><td>{labelPapanRiwayat(String(row.papan))}</td><td>#{String(row.peringkat)}</td><th scope="row">{String(row.nama_tampil ?? row.nama ?? row.kode_kelas ?? '')}</th><td><CountUp value={Number(row.skor)} /></td></> : <><td><span className={isTopTiga ? `rank-chip rank-chip--${peringkatBaris}` : undefined}>#{String(row.peringkat)}</span></td><th scope="row">{String(row.nama_tampil ?? row.nama ?? row.kode_kelas ?? '')}{tab === 'kelas' && row.jumlah_pemain_berskor != null ? <small className="table-subtitle">dari {formatNumber(row.jumlah_pemain_berskor)} pemain berskor arsip</small> : row.kode_kelas && tab !== 'kelas' ? <small className="table-subtitle">{String(row.kode_kelas)}</small> : null}{isOwn && <small className="table-subtitle">Peringkatmu</small>}</th>{adaLencana && <td>{badgeList.length ? badgeList.map((badge) => badge.nama).join(', ') : '-'}</td>}<td><CountUp value={Number(row.skor)} decimals={tab === 'kelas' ? 1 : 0} /><BarFill ratio={maxSkor > 0 ? Number(row.skor) / maxSkor : 0} /></td></>}
            </motion.tr>
          })}</motion.tbody></table></div>
          {tab === 'sampah' && (data?.insufficient?.length ?? 0) > 0 && <section className="insufficient-data"><h2>Belum ada data cukup</h2><p>Kelas dengan jumlah hari input di bawah batas minimal tidak ikut diperingkat.</p><ul>{data?.insufficient?.map((row) => <li key={String(row.class_name)}>{String(row.class_name)} <span>{formatNumber(row.days)} / {data.minimumDays} hari{row.tanpa_jumlah_siswa ? ' · jumlah siswa belum diisi' : ''}</span></li>)}</ul></section>}
          {tab === 'sampah' && rows.length > 0 && <div className="leaderboard-export"><button type="button" className="leaderboard-refresh" onClick={() => downloadCsv(rows)}><Download aria-hidden="true" /> Ekspor CSV</button></div>}
        </>}
        {data?.currentRank && (tab === 'pengguna' || tab === 'kampanye') && <p className="current-rank">Peringkatmu: #{data.currentRank}</p>}
        {tab === 'sampah' && <div className="waste-rank-controls"><span>{sort === 'terbanyak' ? <ArrowDown aria-hidden="true" /> : <ArrowUp aria-hidden="true" />} {showWasteSort ? `Urutan ${sort}` : 'Tampilan ini dinonaktifkan Admin'}</span></div>}
      </section>
      <footer className="leaderboard-footer"><Leaf aria-hidden="true" /> Aksi kecil hari ini, dampak besar untuk bumi.</footer>
    </main>
  )
}
