'use client'

import { useEffect, useRef, useState, useTransition, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { BarFill, CountUp, WordReveal, fadeUpChild, revealViewport, staggerParent } from '@/components/animations'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ExternalLink, Leaf, Recycle, Users } from 'lucide-react'
import type { SpreadsheetSummary } from '@/app/actions/deposits'
import { fetchJson } from '@/lib/api-client'
import { DatePicker } from '@/components/date-picker'

const chartColors = ['#0A3323', '#8dbb78', '#d7e8a5', '#5f8d73', '#c99b61']

// Format label nilai grafik: angka Indonesia + satuan kg.
// Warna label memakai var(--ink-soft) supaya terbaca di atas latar kartu:
// terang #335141 di atas #FFFFFF = 8,77:1, gelap #C3D1A8 di atas #335141 = 5,43:1.
const formatKgLabel = (value: string | number | boolean | null | undefined) => {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? `${numeric.toLocaleString('id-ID', { maximumFractionDigits: 1 })} kg` : ''
}

// Label irisan Pie: nama + nilai, ditempatkan di luar irisan supaya
// tetap di atas latar kartu dan tidak menutupi warna irisan.
function renderPieLabel({ cx, cy, midAngle, outerRadius, name, value }: { cx?: number; cy?: number; midAngle?: number; outerRadius?: number; name?: string; value?: number | string }) {
  const centerX = Number(cx ?? 0)
  const centerY = Number(cy ?? 0)
  const radius = Number(outerRadius ?? 0) + 14
  const angle = -Number(midAngle ?? 0) * Math.PI / 180
  const x = centerX + radius * Math.cos(angle)
  const y = centerY + radius * Math.sin(angle)
  const cos = Math.cos(angle)
  return (
    <text x={x} y={y} fill="var(--ink-soft)" fontSize={11} textAnchor={cos > 0.1 ? 'start' : cos < -0.1 ? 'end' : 'middle'} dominantBaseline="central">
      {`${name ?? ''}: ${Number(value ?? 0).toFixed(1)} kg`}
    </text>
  )
}

export function MonitoringDashboard({ summary: initialSummary, initialError, classes, role, initialClassName }: {
  summary: SpreadsheetSummary | null
  initialError: string | null
  classes: { name: string; grade: string; rombel: string }[]
  role: 'admin' | 'petugas' | 'pengunjung'
  // Filter kelas awal (mis. dari riwayat kelas di profil): diterapkan
  // diam-diam saat mount untuk semua peran, tanpa membuka kontrol
  // filter kelas untuk non-admin.
  initialClassName?: string | null
}) {
  const [summary, setSummary] = useState(initialSummary)
  const [error, setError] = useState(initialError)
  const [pending, startTransition] = useTransition()
  const [filters, setFilters] = useState({ from: '', to: '', grade: 'all', classNames: initialClassName ? [initialClassName] : [] as string[] })
  // Keterangan filter awal tampil selama kelas awal masih terpilih.
  const [initialFilterActive, setInitialFilterActive] = useState(Boolean(initialClassName))
  const totalKg = summary?.totalKg ?? 0
  const entryCount = summary?.recordCount ?? 0
  const classRows = summary?.byClass ?? []
  const classRankRows = classRows.filter((item) => ['X', 'XI', 'XII'].includes(item.grade))
  const wasteRows = Object.entries(summary?.totalsByType ?? {}).map(([name, value]) => ({ name, value }))
  const monthRows = Object.entries(summary?.byMonth ?? {}).sort(([a], [b]) => a.localeCompare(b)).map(([month, value]) => ({ month, value }))
  const gradeRows = summary?.byGrade ?? []
  const weekLabels = Array.from(new Set((summary?.weeklyByGrade ?? []).map((item) => item.week))).sort()
  const weeklyRows = weekLabels.map((week) => ({
    week,
    X: summary?.weeklyByGrade.find((item) => item.week === week && item.grade === 'X')?.totalKg ?? 0,
    XI: summary?.weeklyByGrade.find((item) => item.week === week && item.grade === 'XI')?.totalKg ?? 0,
    XII: summary?.weeklyByGrade.find((item) => item.week === week && item.grade === 'XII')?.totalKg ?? 0,
  }))
  // Label Line hanya pada titik terakhir tiap seri: label di semua titik
  // akan saling menumpuk bila tren mingguan panjang dan ketiga seri berdekatan.
  // Posisi x/y sudah dihitung Recharts (di atas titik, position="top").
  const lastWeekIndex = weeklyRows.length - 1
  function renderLastPointLabel({ x, y, value, index }: { x?: number | string; y?: number | string; value?: string | number | boolean | null; index?: number }) {
    if (index !== lastWeekIndex) return null
    const numeric = Number(value ?? 0)
    if (!Number.isFinite(numeric)) return null
    return (
      <text x={Number(x ?? 0)} y={Number(y ?? 0)} fill="var(--ink-soft)" fontSize={11} textAnchor="middle">
        {`${numeric.toLocaleString('id-ID', { maximumFractionDigits: 1 })} kg`}
      </text>
    )
  }
  const classFilterOptions = filters.grade === 'all' ? classes : classes.filter((item) => item.grade === filters.grade)
  const weightRanking = classRankRows.slice().sort((a, b) => b.totalKg - a.totalKg || a.className.localeCompare(b.className))
  const complianceRanking = classRankRows.filter((item) => item.entries > 0).slice().sort((a, b) => b.compliancePercent - a.compliancePercent || a.className.localeCompare(b.className))

  // Muat ringkasan dengan satu set filter; dipakai saat menerapkan
  // filter dari form maupun saat filter awal dipasang ketika mount.
  function fetchSummary(next: { from: string; to: string; grade: string; classNames: string[] }) {
    setError(null)
    startTransition(async () => {
      try {
        const params = new URLSearchParams()
        if (next.from) params.set('from', next.from)
        if (next.to) params.set('to', next.to)
        if (next.grade !== 'all') params.set('grade', next.grade)
        if (next.classNames.length) params.set('classNames', next.classNames.join(','))
        const result = await fetchJson<{ success?: boolean; error?: string } & Partial<SpreadsheetSummary>>(`/api/submit?${params.toString()}`, { cache: 'no-store' })
        if (!result.success) throw new Error(result.error || 'Rekap Spreadsheet belum dapat dimuat. Periksa koneksi, lalu muat ulang halaman.')
        setSummary(result as SpreadsheetSummary)
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Rekap Spreadsheet belum dapat dimuat. Periksa koneksi, lalu muat ulang halaman.')
      }
    })
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    fetchSummary(filters)
  }

  // Filter kelas awal: muat ringkasan yang sudah difilter saat mount.
  const initialClassRef = useRef(initialClassName ?? null)
  useEffect(() => {
    const initial = initialClassRef.current
    if (initial) fetchSummary({ from: '', to: '', grade: 'all', classNames: [initial] })
    // Hanya saat mount: filter awal tidak berubah selama komponen hidup.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Kembali menampilkan semua kelas: hapus filter kelas awal lalu muat
  // ulang ringkasan tanpa filter kelas.
  function clearInitialFilter() {
    const next = { ...filters, classNames: [] as string[] }
    setFilters(next)
    setInitialFilterActive(false)
    fetchSummary(next)
  }


  return (
    <section className="directory-page monitoring-page" aria-labelledby="monitoring-title">
      <div className="directory-heading">
        <div><span className="eyebrow">DATA LINGKUNGAN · GOOGLE SHEETS</span><h1 id="monitoring-title" aria-label="Dashboard Monitoring"><WordReveal text="Dashboard Monitoring" /></h1><p>Rekap setoran dan kebiasaan membawa tumbler dan lunch box yang tercatat.</p></div>
        <div className="monitoring-actions">{summary?.spreadsheetUrl && role !== 'pengunjung' && <a className="text-button spreadsheet-link" href={summary.spreadsheetUrl} target="_blank" rel="noreferrer"><ExternalLink aria-hidden="true" /> Buka Spreadsheet</a>}</div>
      </div>
      <form className="monitoring-filters" onSubmit={applyFilters} aria-label="Filter rekap kelas">
        <label className="deposit-field"><span>Dari tanggal</span><DatePicker clearable label="Dari tanggal" max={filters.to || undefined} onChange={(value) => setFilters((current) => ({ ...current, from: value }))} value={filters.from} /></label>
        <label className="deposit-field"><span>Sampai tanggal</span><DatePicker clearable label="Sampai tanggal" min={filters.from || undefined} onChange={(value) => setFilters((current) => ({ ...current, to: value }))} value={filters.to} /></label>
        {role === 'admin' && <>
          <label className="deposit-field"><span>Tingkat</span><select value={filters.grade} onChange={(event) => setFilters((current) => ({ ...current, grade: event.target.value, classNames: [] }))}><option value="all">Semua tingkat</option><option value="X">X</option><option value="XI">XI</option><option value="XII">XII</option></select></label>
          <fieldset className="monitoring-class-filter"><legend>Kelas <small>(pilih satu atau lebih)</small></legend><div className="monitoring-class-options" data-lenis-prevent>{classFilterOptions.map((item) => <label key={item.name} className="monitoring-class-chip"><input type="checkbox" checked={filters.classNames.includes(item.name)} onChange={(event) => setFilters((current) => ({ ...current, classNames: event.target.checked ? [...current.classNames, item.name] : current.classNames.filter((name) => name !== item.name) }))} /><span>{item.name}</span></label>)}</div></fieldset>
        </>}
        <button className="primary-button" type="submit" disabled={pending}>{pending ? 'Memuat…' : 'Terapkan filter'}</button>
      </form>
      {initialFilterActive && filters.classNames.length > 0 && <p className="monitoring-footnote">Menampilkan kelas {filters.classNames.join(', ')}. <button className="text-button" type="button" onClick={clearInitialFilter}>Tampilkan semua</button></p>}
      {error && <div className="sheets-error" role="alert"><strong>Belum dapat terhubung ke Google Sheets</strong><span>{error}</span>{role === 'admin' && <details><summary>Panduan konfigurasi untuk Admin</summary><ol><li>Buat Google Spreadsheet dan buka Extensions → Apps Script.</li><li>Salin kode dari folder <code>apps-script/Code.gs</code> ke editor Apps Script.</li><li>Tambahkan <code>SHEETS_SECRET_TOKEN</code> di Script Properties Apps Script.</li><li>Pilih Deploy → New deployment → Web app; Execute as: Me, Access: Anyone, lalu Deploy.</li><li>Salin URL deployment dan token ke menu <strong>Pengaturan Sheets</strong> di portal Admin.</li></ol></details>}</div>}
      <motion.div className="monitoring-kpis" variants={staggerParent} initial="hidden" whileInView="show" viewport={revealViewport}>
        <motion.article className="monitoring-kpi" variants={fadeUpChild} whileHover={{ y: -4 }}><span><Recycle aria-hidden="true" /></span><small>Total sampah terpilah</small><strong><CountUp value={totalKg} decimals={2} /><em> kg</em></strong></motion.article>
        <motion.article className="monitoring-kpi" variants={fadeUpChild} whileHover={{ y: -4 }}><span><Leaf aria-hidden="true" /></span><small>Baris setoran di Spreadsheet</small><strong><CountUp value={entryCount} /><em> baris</em></strong></motion.article>
        <motion.article className="monitoring-kpi" variants={fadeUpChild} whileHover={{ y: -4 }}><span><Users aria-hidden="true" /></span><small>Kelas berpartisipasi</small><strong><CountUp value={classRankRows.filter((row) => row.entries > 0).length} /><em> kelas</em></strong></motion.article>
        <motion.article className="monitoring-kpi" variants={fadeUpChild} whileHover={{ y: -4 }}><span><Leaf aria-hidden="true" /></span><small>Wadah guna ulang dicatat</small><strong><CountUp value={classRows.reduce((total, row) => total + row.tumbler + row.lunchbox, 0)} /><em> penggunaan</em></strong></motion.article>
      </motion.div>
      <motion.section className="grade-summary-grid" aria-label="Ringkasan per tingkat" variants={staggerParent} initial="hidden" whileInView="show" viewport={revealViewport}>
        {gradeRows.map((item) => <motion.article className="grade-summary-card" key={item.grade} variants={fadeUpChild} whileHover={{ y: -4 }}><span className="eyebrow">TINGKAT {item.grade}</span><strong><CountUp value={item.totalKg} decimals={2} /><small> kg</small></strong><span>Kebiasaan membawa tumbler dan lunch box <b><CountUp value={Math.round(item.compliancePercent)} suffix="%" /></b></span><BarFill ratio={item.compliancePercent / 100} /></motion.article>)}
      </motion.section>
      <div className="monitoring-chart-grid">
        <article className="monitoring-chart-card"><div className="subsection-heading"><div><span className="eyebrow">KOMPOSISI SAMPAH</span><h2>Total per jenis</h2></div></div>{wasteRows.length ? <div className="chart-frame"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={wasteRows} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius="75%" label={renderPieLabel}>{wasteRows.map((row, index) => <Cell key={row.name} fill={chartColors[index % chartColors.length]} />)}</Pie><Tooltip formatter={(value) => `${Number(value).toLocaleString('id-ID')} kg`} /></PieChart></ResponsiveContainer></div> : <p className="chart-empty">Belum ada data jenis sampah.</p>}</article>
        <article className="monitoring-chart-card"><div className="subsection-heading"><div><span className="eyebrow">TREN BULANAN</span><h2>Total berat per bulan</h2></div></div>{monthRows.length ? <div className="chart-frame"><ResponsiveContainer width="100%" height="100%"><BarChart data={monthRows} margin={{ top: 24, right: 20, left: 5, bottom: 5 }}><CartesianGrid strokeDasharray="3 3" stroke="var(--line)" /><XAxis dataKey="month" tick={{ fill: 'var(--ink-soft)', fontSize: 10 }} /><YAxis tick={{ fill: 'var(--ink-soft)', fontSize: 10 }} /><Tooltip formatter={(value) => `${Number(value).toLocaleString('id-ID')} kg`} /><Bar dataKey="value" name="Berat" fill={chartColors[0]} radius={[5, 5, 0, 0]}><LabelList dataKey="value" position="top" formatter={formatKgLabel} fill="var(--ink-soft)" fontSize={11} /></Bar></BarChart></ResponsiveContainer></div> : <p className="chart-empty">Belum ada data bulanan.</p>}</article>
      </div>
      <div className="monitoring-chart-grid grade-trend-grid">
        <article className="monitoring-chart-card"><div className="subsection-heading"><div><span className="eyebrow">PERBANDINGAN TINGKAT</span><h2>Total sampah terpilah</h2></div></div>{gradeRows.length ? <div className="chart-frame"><ResponsiveContainer width="100%" height="100%"><BarChart data={gradeRows} margin={{ top: 24, right: 20, left: 5, bottom: 5 }}><CartesianGrid strokeDasharray="3 3" stroke="var(--line)" /><XAxis dataKey="grade" tick={{ fill: 'var(--ink-soft)', fontSize: 11 }} /><YAxis tick={{ fill: 'var(--ink-soft)', fontSize: 10 }} /><Tooltip formatter={(value) => `${Number(value).toLocaleString('id-ID')} kg`} /><Bar dataKey="totalKg" name="Sampah terpilah" fill={chartColors[0]} radius={[5, 5, 0, 0]}><LabelList dataKey="totalKg" position="top" formatter={formatKgLabel} fill="var(--ink-soft)" fontSize={11} /></Bar></BarChart></ResponsiveContainer></div> : <p className="chart-empty">Belum ada data tingkat.</p>}</article>
        <article className="monitoring-chart-card"><div className="subsection-heading"><div><span className="eyebrow">TREN MINGGUAN</span><h2>Sampah terpilah per tingkat</h2></div></div>{weeklyRows.length ? <div className="chart-frame"><ResponsiveContainer width="100%" height="100%"><LineChart data={weeklyRows} margin={{ top: 24, right: 45, left: 0, bottom: 5 }}><CartesianGrid strokeDasharray="3 3" stroke="var(--line)" /><XAxis dataKey="week" tick={{ fill: 'var(--ink-soft)', fontSize: 9 }} /><YAxis tick={{ fill: 'var(--ink-soft)', fontSize: 10 }} /><Tooltip formatter={(value) => `${Number(value).toLocaleString('id-ID')} kg`} /><Legend /><Line type="monotone" dataKey="X" stroke={chartColors[0]} strokeWidth={2} dot={false}><LabelList dataKey="X" position="top" content={renderLastPointLabel} /></Line><Line type="monotone" dataKey="XI" stroke={chartColors[1]} strokeWidth={2} dot={false}><LabelList dataKey="XI" position="top" content={renderLastPointLabel} /></Line><Line type="monotone" dataKey="XII" stroke={chartColors[4]} strokeWidth={2} dot={false}><LabelList dataKey="XII" position="top" content={renderLastPointLabel} /></Line></LineChart></ResponsiveContainer></div> : <p className="chart-empty">Belum ada tren mingguan.</p>}</article>
      </div>
      <div className="monitoring-rank-grid">
        <article className="monitoring-table-wrap"><div className="subsection-heading"><div><span className="eyebrow">PERINGKAT SELURUH KELAS</span><h2>Sampah terpilah terbanyak</h2></div></div>{weightRanking.length ? <div className="monitoring-table-scroll" data-lenis-prevent><table className="monitoring-table"><thead><tr><th scope="col">Peringkat</th><th scope="col">Kelas</th><th scope="col">Total berat</th></tr></thead><tbody>{weightRanking.map((row, index) => <tr key={row.className}><td><span className={`rank-chip${index < 3 ? ' rank-highlight' : ''}`}>{String(index + 1).padStart(2, '0')}</span></td><th scope="row">{row.className}</th><td><strong>{row.totalKg.toLocaleString('id-ID', { maximumFractionDigits: 2 })} kg</strong></td></tr>)}</tbody></table></div> : <p className="chart-empty">Belum ada data sampah terpilah.</p>}</article>
        <article className="monitoring-table-wrap"><div className="subsection-heading"><div><span className="eyebrow">PERINGKAT SELURUH KELAS</span><h2>Kebiasaan membawa tumbler dan lunch box</h2></div></div>{complianceRanking.length ? <div className="monitoring-table-scroll" data-lenis-prevent><table className="monitoring-table"><thead><tr><th scope="col">Peringkat</th><th scope="col">Kelas</th><th scope="col">Persentase kebiasaan membawa tumbler dan lunch box</th></tr></thead><tbody>{complianceRanking.map((row, index) => <tr key={row.className}><td><span className={`rank-chip${index < 3 ? ' rank-highlight' : ''}`}>{String(index + 1).padStart(2, '0')}</span></td><th scope="row">{row.className}</th><td><strong>{Math.round(row.compliancePercent)}%</strong></td></tr>)}</tbody></table></div> : <p className="chart-empty">Belum ada data kebiasaan membawa tumbler dan lunch box.</p>}</article>
      </div>
      <section className="grade-ranking-section"><div className="subsection-heading"><div><span className="eyebrow">PERINGKAT TERPISAH</span><h2>Peringkat per tingkat</h2></div></div><div className="grade-ranking-grid">{['X', 'XI', 'XII'].map((grade) => {
        const rows = classRankRows.filter((item) => item.grade === grade).slice().sort((a, b) => b.totalKg - a.totalKg || a.className.localeCompare(b.className))
        return <article className="grade-ranking-card" key={grade}><h3>Tingkat {grade}</h3><div className="monitoring-table-scroll" data-lenis-prevent><table className="monitoring-table"><thead><tr><th scope="col">#</th><th scope="col">Kelas</th><th scope="col">Berat</th><th scope="col">Kebiasaan membawa tumbler dan lunch box</th></tr></thead><tbody>{rows.map((row, index) => <tr key={row.className}><td><span className={`rank-chip${index < 3 ? ' rank-highlight' : ''}`}>{String(index + 1).padStart(2, '0')}</span></td><th scope="row">{row.className}</th><td>{row.totalKg.toLocaleString('id-ID', { maximumFractionDigits: 1 })} kg</td><td>{Math.round(row.compliancePercent)}%</td></tr>)}</tbody></table></div></article>
      })}</div></section>
      <p className="monitoring-footnote">Persentase ini dihitung dari laporan harian yang mencatat setidaknya satu siswa membawa tumbler atau lunch box. Rekap bersumber dari Google Sheets; rekap tiap petugas hanya menampilkan kelas penugasannya.</p>
    </section>
  )
}
