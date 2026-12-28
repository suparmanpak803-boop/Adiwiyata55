'use client'

// Modul Limbah B3: materi generik, skenario klik, kuis dinilai
// server. Skor tersimpan ikut akun bila sudah masuk; tamu tetap
// bisa belajar dan melihat skor sesinya tanpa disimpan.
import { useCallback, useEffect, useState } from 'react'
import { MATERI_B3, SKENARIO_B3, SOAL_B3 } from '@/lib/modul-b3'
import bak from '@/components/bak/bak.module.css'
import styles from './b3.module.css'

type Json = Record<string, any>

async function ambil(url: string): Promise<Json> {
  const r = await fetch(url, { cache: 'no-store' })
  const data = (await r.json().catch(() => ({}))) as Json
  if (!r.ok) throw new Error(data.error || 'Data belum dapat dimuat.')
  return data
}
async function kirim(url: string, body: Json): Promise<Json> {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const data = (await r.json().catch(() => ({}))) as Json
  if (!r.ok) throw new Error(data.error || 'Permintaan belum berhasil.')
  return data
}

export function ModulB3() {
  const [status, setStatus] = useState<Json | null>(null)
  const [galat, setGalat] = useState('')
  const [pesan, setPesan] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [skenarioDipilih, setSkenarioDipilih] = useState<Record<string, number>>({})
  const [jawaban, setJawaban] = useState<(number | null)[]>(() => SOAL_B3.map(() => null))
  const [hasil, setHasil] = useState<Json | null>(null)

  const muat = useCallback(async () => {
    try {
      setStatus(await ambil('/api/modul-b3'))
    } catch (e) {
      setGalat(e instanceof Error ? e.message : 'Status modul belum dapat dimuat.')
    }
  }, [])
  useEffect(() => { void muat() }, [muat])

  const skenarioTepat = SKENARIO_B3.filter((s) => {
    const dipilih = skenarioDipilih[s.kunci]
    return dipilih !== undefined && s.pilihan[dipilih]?.tepat
  }).length
  const semuaTerjawab = jawaban.every((j) => j !== null)

  async function kirimKuis() {
    setSibuk(true); setGalat(''); setPesan('')
    try {
      const data = await kirim('/api/modul-b3', { aksi: 'kuis', jawaban })
      setHasil(data)
      setPesan(data.tersimpan
        ? 'Skor tersimpan di akunmu. Kamu bisa mengulang kuis untuk memperbaiki skor terbaik.'
        : 'Skor ini hanya tampil di sesi ini karena kamu belum masuk. Masuk dulu bila ingin skor tersimpan di akun.')
      await muat()
    } catch (e) {
      setGalat(e instanceof Error ? e.message : 'Kuis belum dapat dinilai.')
    }
    setSibuk(false)
  }

  async function tandaiSaring(disaring: boolean) {
    setSibuk(true); setGalat(''); setPesan('')
    try {
      await kirim('/api/modul-b3', { aksi: 'saring', disaring })
      setPesan(disaring ? 'Materi ditandai sudah disaring guru.' : 'Tanda saring dilepas; materi kembali berstatus draf.')
      await muat()
    } catch (e) {
      setGalat(e instanceof Error ? e.message : 'Status saring belum dapat diubah.')
    }
    setSibuk(false)
  }

  const saring = status?.saring as Json | undefined
  const progres = status?.progresSaya as Json | null | undefined
  const rekap = status?.rekap as Json | null | undefined

  return (
    <main className={bak.wrap}>
      <section className={bak.hero}>
        <h1>Modul Limbah B3</h1>
        <p>Baterai, lampu, obat kedaluwarsa, oli, dan sampah elektronik adalah bak paling berbahaya. Kenali, jangan pegang sembarangan, dan serahkan ke bak B3 atau petugas. Bumi ini kita pinjam dari generasi mendatang.</p>
      </section>

      {/* Placeholder setinggi banner draf selama status dimuat, supaya
          kartu di bawahnya tidak bergeser saat banner muncul
          (CLS terukur 0,182 di lab, audit performa 28 Des 2026). */}
      {!status && !galat && (
        <div className={styles.bannerSaring} style={{ visibility: 'hidden' }} aria-hidden="true">
          <strong>Materi draf: perlu disaring guru sebelum dipakai resmi</strong>
          Isi modul ini materi lingkungan umum, bukan SOP sekolah. Guru perlu menyaringnya dulu sebelum dipakai sebagai bahan ajar resmi atau penilaian. Sampai disaring, pakai modul ini untuk belajar mandiri saja.
        </div>
      )}
      {saring && !saring.disaring && (
        <div className={styles.bannerSaring} role="note">
          <strong>Materi draf: perlu disaring guru sebelum dipakai resmi</strong>
          Isi modul ini materi lingkungan umum, bukan SOP sekolah. Guru perlu menyaringnya dulu sebelum dipakai sebagai bahan ajar resmi atau penilaian. Sampai disaring, pakai modul ini untuk belajar mandiri saja.
        </div>
      )}
      {saring?.disaring && (
        <div className={`${styles.bannerSaring} ${styles.bannerSudah}`} role="note">
          <strong>Materi sudah disaring guru{saring.tanggal ? ` pada ${saring.tanggal}` : ''}</strong>
          Materi lingkungan umum ini sudah ditandai guru/admin sebagai layak dipakai. Tetap ikuti arahan guru dan petugas di sekolah.
        </div>
      )}
      {status?.bolehSaring && (
        <section className={bak.kartu} aria-labelledby="saring-judul">
          <h2 id="saring-judul">Penyaringan guru</h2>
          <p className={bak.kecil}>Khusus guru/admin: baca seluruh materi, skenario, dan soal di halaman ini. Bila sudah sesuai, tandai sebagai sudah disaring supaya tanda draf hilang. Tanda bisa dilepas lagi kapan saja.</p>
          <div className={bak.baris}>
            <button type="button" className={bak.tombol} disabled={sibuk || Boolean(saring?.disaring)} onClick={() => void tandaiSaring(true)}>Tandai sudah disaring</button>
            <button type="button" className={`${bak.tombol} ${bak.tombolKedua}`} disabled={sibuk || !saring?.disaring} onClick={() => void tandaiSaring(false)}>Lepas tanda saring</button>
          </div>
          {rekap && (
            <p className={bak.kecil}>Rekap kuis (gabungan, tanpa nama siswa): {rekap.peserta ?? 0} peserta, rata-rata skor terbaik {rekap.rata_rata_terbaik ?? 0} dari {SOAL_B3.length}, {rekap.tuntas ?? 0} peserta mencapai skor 80 persen ke atas.</p>
          )}
        </section>
      )}

      {pesan && <p className={bak.pesan} role="status">{pesan}</p>}
      {galat && <p className={`${bak.pesan} ${bak.galat}`} role="alert">{galat}</p>}

      <section className={bak.kartu} aria-labelledby="materi-judul">
        <h2 id="materi-judul">Kenali lima jenis B3</h2>
        <p className={bak.kecil}>Prinsip untuk siswa: kenali jenisnya, jangan bongkar, bakar, atau buang ke saluran air. Bila ragu atau menemukan tumpahan dan serpihan, jauhi dan lapor guru atau petugas.</p>
        <div className={styles.gridMateri}>
          {MATERI_B3.map((m) => (
            <article className={styles.materiKartu} key={m.kunci}>
              <h3>{m.nama}</h3>
              <p><strong>Contoh:</strong> {m.contoh}</p>
              <p><strong>Kenapa berbahaya:</strong> {m.kenapa}</p>
              <h4>Yang dilakukan</h4>
              <ul>{m.lakukan.map((t) => <li key={t}>{t}</li>)}</ul>
              <h4>Yang jangan dilakukan</h4>
              <ul>{m.jangan.map((t) => <li key={t}>{t}</li>)}</ul>
            </article>
          ))}
        </div>
      </section>

      <section className={bak.kartu} aria-labelledby="skenario-judul">
        <h2 id="skenario-judul">Skenario: kamu yang memutuskan</h2>
        <p className={bak.kecil}>Pilih tindakan yang paling aman. Kamu boleh mencoba lagi sampai tepat. Skenario tepat: {skenarioTepat} dari {SKENARIO_B3.length}.</p>
        {SKENARIO_B3.map((s, i) => {
          const dipilih = skenarioDipilih[s.kunci]
          return (
            <article className={styles.skenario} key={s.kunci}>
              <h3>Skenario {i + 1}. {s.situasi}</h3>
              <div role="group" aria-label={`Pilihan skenario ${i + 1}`}>
                {s.pilihan.map((p, j) => (
                  <button
                    key={p.teks}
                    type="button"
                    className={`${styles.pilihanTombol} ${dipilih === j ? (p.tepat ? styles.pilihanTepat : styles.pilihanSalah) : ''}`}
                    aria-pressed={dipilih === j}
                    onClick={() => setSkenarioDipilih((prev) => ({ ...prev, [s.kunci]: j }))}
                  >
                    {p.teks}
                  </button>
                ))}
              </div>
              {dipilih !== undefined && (
                <p className={styles.umpan} role="status">
                  <strong>{s.pilihan[dipilih].tepat ? 'Tepat. ' : 'Belum tepat. '}</strong>
                  {s.pilihan[dipilih].umpan}
                </p>
              )}
            </article>
          )
        })}
      </section>

      <section className={bak.kartu} aria-labelledby="kuis-judul">
        <h2 id="kuis-judul">Kuis B3</h2>
        <p className={bak.kecil}>
          {SOAL_B3.length} soal singkat, dinilai di server.
          {status?.sudahMasuk
            ? ' Skor terbaikmu tersimpan ikut akun dan tampil di perangkat mana pun.'
            : ' Kamu belum masuk: skor hanya tampil di sesi ini dan tidak disimpan.'}
          {progres ? ` Skor terbaikmu ${progres.skor_terbaik} dari ${progres.total_soal}, ${progres.percobaan} kali percobaan.` : ''}
        </p>
        <form onSubmit={(e) => { e.preventDefault(); void kirimKuis() }}>
          {SOAL_B3.map((soal, i) => {
            const benar = hasil?.benar?.[i] as boolean | undefined
            return (
              <fieldset key={soal.kunci} className={`${styles.soal} ${hasil ? (benar ? styles.soalBenar : styles.soalSalah) : ''}`}>
                <legend>{i + 1}. {soal.soal}</legend>
                {soal.pilihan.map((p, j) => (
                  <label className={bak.centang} key={p}>
                    <input
                      type="radio"
                      name={`soal-${soal.kunci}`}
                      checked={jawaban[i] === j}
                      onChange={() => setJawaban((prev) => prev.map((v, k) => (k === i ? j : v)))}
                    />
                    {p}
                  </label>
                ))}
                {hasil && (
                  <p className={styles.penjelasan} role="status">
                    <strong>{benar ? 'Benar. ' : 'Belum tepat. '}</strong>
                    {soal.penjelasan}
                  </p>
                )}
              </fieldset>
            )
          })}
          {!semuaTerjawab && <p className={bak.kecil}>Jawab semua soal dulu untuk mengirim kuis.</p>}
          <button type="submit" className={bak.tombol} disabled={sibuk || !semuaTerjawab}>
            {sibuk ? 'Menilai...' : hasil ? 'Kirim ulang kuis' : 'Kirim kuis'}
          </button>
          {hasil && (
            <p className={styles.skorBesar} role="status">
              Skormu {hasil.skor} dari {hasil.totalSoal}
              {hasil.skor >= Math.ceil(SOAL_B3.length * 0.8) ? '. Kamu sudah paham dasar-dasar B3.' : '. Baca lagi materinya, lalu coba lagi.'}
            </p>
          )}
        </form>
      </section>

      <p className={bak.tautanBawah}>
        <a href="/bak">Lima Bak dan Kebiasaan</a> · <a href="/edukasi">Video Edukasi</a> · <a href="/privasi">Kebijakan Privasi</a>
      </p>
    </main>
  )
}
