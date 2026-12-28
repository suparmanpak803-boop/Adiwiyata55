'use client'

// Halaman orang tua/wali: masuk dengan kode akses dari sekolah,
// lihat rekap kelas anak, centang konfirmasi preset, cetak lembar.
// Tanpa pesan bebas dan tanpa akun.
import { useState } from 'react'
import styles from './bak.module.css'

type Json = Record<string, any>

export function KartuRumah() {
  const [kode, setKode] = useState('')
  const [rekap, setRekap] = useState<Json | null>(null)
  const [pesan, setPesan] = useState('')
  const [galat, setGalat] = useState('')
  const [sibuk, setSibuk] = useState(false)

  async function panggil(body: Json) {
    setSibuk(true); setGalat(''); setPesan('')
    try {
      const r = await fetch('/api/kartu-rumah', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = (await r.json().catch(() => ({}))) as Json
      if (!r.ok) throw new Error(data.error || 'Kode belum dapat dipakai.')
      setRekap(data.rekap)
      return true
    } catch (e) {
      setGalat(e instanceof Error ? e.message : 'Kode belum dapat dipakai.')
      return false
    } finally { setSibuk(false) }
  }

  const catatan: Json[] = rekap?.catatanKelas ?? []
  const totalTumbler = catatan.reduce((a, r) => a + (Number(r.tumbler) || 0), 0)
  const totalLunchbox = catatan.reduce((a, r) => a + (Number(r.lunchbox) || 0), 0)

  return (
    <main className={styles.wrap}>
      <section className={styles.hero}>
        <h1>Kartu Kebiasaan Rumah</h1>
        <p>Untuk orang tua/wali: masukkan kode akses dari sekolah untuk melihat rekap kebiasaan kelas anak Anda dan mencentang konfirmasi dari rumah.</p>
      </section>
      {!rekap && (
        <section className={styles.kartu}>
          <form onSubmit={(e) => { e.preventDefault(); void panggil({ aksi: 'lihat', kode }) }}>
            <label className={styles.label} htmlFor="kode-kartu">Kode akses dari sekolah</label>
            <input id="kode-kartu" className={styles.input} value={kode} onChange={(e) => setKode(e.target.value.toUpperCase())} placeholder="XXXX-XXXX-XXXX" autoComplete="off" required />
            <button className={styles.tombol} disabled={sibuk} type="submit">Lihat rekap anak saya</button>
          </form>
          <p className={styles.kecil}>Kode hanya membuka rekap satu anak. Bila kode hilang atau bocor, minta sekolah mencabut dan membuat kode baru.</p>
        </section>
      )}
      {galat && <p className={`${styles.pesan} ${styles.galat}`} role="alert">{galat}</p>}
      {pesan && <p className={styles.pesan} role="status">{pesan}</p>}
      {rekap && (
        <section className={styles.kartu}>
          <h2>Rekap {rekap.namaDepan}{rekap.kelas ? ` — Kelas ${rekap.kelas}` : ''}</h2>
          <p className={styles.kecil}>Angka di bawah adalah rekap kelas anak Anda selama 28 hari terakhir (pencatatan kebiasaan di sekolah memang per kelas), bukan nilai per anak. Minggu berjalan mulai {rekap.minggu}.</p>
          <p>Catatan kelas: <strong>{catatan.length} hari</strong>. Kebiasaan membawa tumbler tercatat <strong>{totalTumbler}</strong> kali dan lunch box <strong>{totalLunchbox}</strong> kali di kelas ini.</p>
          {catatan.length > 0 ? (
            <table className={styles.tabel}>
              <thead><tr><th>Tanggal</th><th>Tumbler</th><th>Lunch box</th><th>Total sampah terpilah</th></tr></thead>
              <tbody>{catatan.map((r) => (
                <tr key={r.tanggal}><td>{r.tanggal}</td><td>{r.tumbler}</td><td>{r.lunchbox}</td>
                  <td>{(['organik', 'anorganik', 'kertas', 'residu', 'b3'].reduce((a, k) => a + Number(r[k] || 0), 0)).toLocaleString('id-ID')} kg</td></tr>
              ))}</tbody>
            </table>
          ) : <p>Belum ada catatan kelas 28 hari terakhir{rekap.kelas ? '' : ' karena kelas anak belum tercatat di akun'}.</p>}
          <h3>Konfirmasi dari rumah minggu ini</h3>
          {(rekap.preset ?? []).map((p: Json) => {
            const sudah = (rekap.konfirmasiMingguIni ?? []).includes(p.kunci)
            return (
              <label className={styles.centang} key={p.kunci}>
                <input type="checkbox" checked={sudah} disabled={sibuk || sudah}
                  onChange={() => { void panggil({ aksi: 'konfirmasi', kode, preset: p.kunci }).then((ok) => { if (ok) setPesan('Konfirmasi tersimpan. Terima kasih.') }) }} />
                {p.label}{sudah ? ' (sudah dikonfirmasi)' : ''}
              </label>
            )
          })}
          <div className={`${styles.baris} ${styles.sembunyiCetak}`}>
            <button type="button" className={styles.tombol} onClick={() => window.print()}>Cetak lembar rekap</button>
            <button type="button" className={`${styles.tombol} ${styles.tombolKedua}`} onClick={() => { setRekap(null); setKode('') }}>Keluar</button>
          </div>
        </section>
      )}
      <p className={styles.tautanBawah}><a href="/portal">Portal Adiwiyata SMAN 55 Jakarta</a> · <a href="/privasi">Kebijakan Privasi</a></p>
    </main>
  )
}
