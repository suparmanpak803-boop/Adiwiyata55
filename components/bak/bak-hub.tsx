'use client'

// Hub Lima Bak: Timbangan, Foto Kegiatan Ringan, Buku Izin, Piket,
// Kartu Rumah. Semua otorisasi diputuskan server; UI hanya mengikuti
// bendera boleh* dari API.
import { useCallback, useEffect, useRef, useState } from 'react'
import styles from './bak.module.css'

type Json = Record<string, any>

async function ambil(url: string): Promise<Json> {
  const r = await fetch(url, { cache: 'no-store' })
  const data = (await r.json().catch(() => ({}))) as Json
  if (!r.ok) throw new Error(data.error || 'Data belum dapat dimuat.')
  return data
}
async function kirim(url: string, method: string, body: Json): Promise<Json> {
  const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const data = (await r.json().catch(() => ({}))) as Json
  if (!r.ok) throw new Error(data.error || 'Permintaan belum berhasil.')
  return data
}
const hariIni = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())

// Kecilkan foto di HP sebelum unggah: canvas re-encode maks 640px
// JPEG menghapus EXIF/lokasi dari berkas yang dikirim.
async function kecilkanFoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const skala = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * skala))
  canvas.height = Math.max(1, Math.round(bitmap.height * skala))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('HP tidak mendukung pengecilan foto.')
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  for (const mutu of [0.72, 0.58, 0.45]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', mutu))
    if (blob && blob.size <= 300 * 1024) return blob
    if (blob && mutu === 0.45) return blob
  }
  throw new Error('Foto belum dapat dikecilkan.')
}

const TAB = [
  { id: 'timbangan', label: 'Timbangan Lima Bak' },
  { id: 'foto', label: 'Foto Kegiatan' },
  { id: 'izin', label: 'Buku Izin Foto-Suara' },
  { id: 'piket', label: 'Piket Bak' },
  { id: 'kartu', label: 'Kartu Kebiasaan Rumah' },
] as const

export function BakHub({ sudahMasuk }: { sudahMasuk: boolean }) {
  const [tab, setTab] = useState<string>('timbangan')
  const [pesan, setPesan] = useState('')
  const [galat, setGalat] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [timbangan, setTimbangan] = useState<Json | null>(null)
  const [foto, setFoto] = useState<Json | null>(null)
  const [izin, setIzin] = useState<Json | null>(null)
  const [piket, setPiket] = useState<Json | null>(null)
  const [kartu, setKartu] = useState<Json | null>(null)
  const [cariSiswa, setCariSiswa] = useState('')
  const [antrean, setAntrean] = useState<{ nama: string; status: string }[]>([])
  const [kodeBaru, setKodeBaru] = useState('')
  const [kondisiPiket, setKondisiPiket] = useState<Record<string, Record<string, boolean>>>({})
  const formTimbang = useRef<HTMLFormElement>(null)
  const formFoto = useRef<HTMLFormElement>(null)

  const muat = useCallback(async (id: string) => {
    setGalat('')
    try {
      if (id === 'timbangan') setTimbangan(await ambil('/api/timbangan'))
      if (id === 'foto') setFoto(await ambil('/api/foto-kegiatan'))
      if (id === 'izin') setIzin(await ambil(`/api/izin-media?cari=${encodeURIComponent(cariSiswa)}`))
      if (id === 'piket') setPiket(await ambil('/api/piket'))
      if (id === 'kartu') setKartu(await ambil('/api/kartu-rumah'))
    } catch (e) {
      setGalat(e instanceof Error ? e.message : 'Data belum dapat dimuat.')
    }
  }, [cariSiswa])

  useEffect(() => { void muat(tab) }, [tab]) // eslint-disable-line react-hooks/exhaustive-deps

  async function aksi(fn: () => Promise<string>) {
    setSibuk(true); setPesan(''); setGalat('')
    try { setPesan(await fn()) } catch (e) { setGalat(e instanceof Error ? e.message : 'Belum berhasil.') }
    setSibuk(false)
  }

  const agregat = timbangan?.agregat30Hari as Json | null
  const totalTimbang = agregat ? ['organik', 'anorganik', 'kertas', 'residu', 'b3'].reduce((a, k) => a + (Number(agregat[k]) || 0), 0) : 0
  const siswaList: Json[] = izin?.siswa ?? []

  return (
    <main className={styles.wrap}>
      <section className={styles.hero}>
        <h1>Lima Bak, Kebiasaan Bersama</h1>
        <p>Timbangan komposisi sampah, foto kegiatan ringan yang menghormati izin, piket serah terima bak, dan kartu kebiasaan untuk orang tua. Bumi ini kita pinjam dari generasi mendatang.</p>
      </section>
      <nav className={styles.tabs} aria-label="Bagian Lima Bak">
        {TAB.map((t) => (
          <button key={t.id} type="button" className={`${styles.tab} ${tab === t.id ? styles.tabAktif : ''}`} aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </nav>
      {pesan && <p className={styles.pesan} role="status">{pesan}</p>}
      {galat && <p className={`${styles.pesan} ${styles.galat}`} role="alert">{galat}</p>}
      {!sudahMasuk && tab !== 'timbangan' && tab !== 'foto' && (
        <section className={styles.kartu}><h2>Masuk dulu</h2><p>Bagian ini untuk warga sekolah yang sudah masuk. <a href="/sign-in">Masuk ke portal</a>. Orang tua memakai <a href="/kartu-rumah">Kartu Kebiasaan Rumah</a> dengan kode dari sekolah.</p></section>
      )}

      {tab === 'timbangan' && (
        <section className={styles.kartu}>
          <h2>Timbangan Lima Bak, 30 hari terakhir</h2>
          <p className={styles.kecil}>Data gabungan sekolah tanpa nama siswa. Anorganik termasuk plastik. Catatan timbangan: {agregat?.catatan ?? 0}{agregat?.terakhir ? `, terakhir ${agregat.terakhir}` : ''}. Setoran kelas 30 hari terakhir tercatat {timbangan?.setoranKelas30Hari?.catatan ?? 0} kali.</p>
          {(timbangan?.bak ?? []).map((bak: Json) => {
            const nilai = Number(agregat?.[bak.kunci]) || 0
            const persen = totalTimbang > 0 ? Math.round((nilai / totalTimbang) * 100) : 0
            return (
              <div className={styles.batangBaris} key={bak.kunci}>
                <span>{bak.label}</span>
                <span className={styles.batangLuar}><span className={styles.batangDalam} style={{ display: 'block', width: `${persen}%`, background: bak.warna }} /></span>
                <strong>{nilai.toLocaleString('id-ID')} kg ({persen}%)</strong>
              </div>
            )
          })}
          {(timbangan?.trenResiduMingguan ?? []).length > 0 && (
            <>
              <h3>Tren Residu mingguan</h3>
              <table className={styles.tabel}><thead><tr><th>Minggu mulai</th><th>Residu</th><th>Total</th></tr></thead>
                <tbody>{(timbangan?.trenResiduMingguan ?? []).map((r: Json) => <tr key={r.minggu}><td>{r.minggu}</td><td>{Number(r.residu).toLocaleString('id-ID')} kg</td><td>{Number(r.total).toLocaleString('id-ID')} kg</td></tr>)}</tbody>
              </table>
            </>
          )}
          {timbangan?.bolehCatat && (
            <form ref={formTimbang} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void aksi(async () => {
              const body: Json = { tanggal: f.get('tanggal'), lokasi: f.get('lokasi') }
              for (const bak of timbangan?.bak ?? []) body[bak.kunci] = Number(String(f.get(bak.kunci) || '0').replace(',', '.'))
              await kirim('/api/timbangan', 'POST', body); await muat('timbangan'); return 'Timbangan tersimpan. Terima kasih sudah menimbang.'
            }) }}>
              <h3>Catat timbangan</h3>
              <div className={styles.grid2}>
                <div><label className={styles.label} htmlFor="tgl-timbang">Tanggal</label><input id="tgl-timbang" className={styles.input} type="date" name="tanggal" defaultValue={hariIni()} required /></div>
                <div><label className={styles.label} htmlFor="lok-timbang">Lokasi bak</label>
                  <select id="lok-timbang" className={styles.select} name="lokasi">{(timbangan?.lokasi ?? []).map((l: string) => <option key={l}>{l}</option>)}</select></div>
                {(timbangan?.bak ?? []).map((bak: Json) => (
                  <div key={bak.kunci}><label className={styles.label} htmlFor={`kg-${bak.kunci}`}>{bak.label} (kg)</label>
                    <input id={`kg-${bak.kunci}`} className={styles.input} name={bak.kunci} inputMode="decimal" defaultValue="0" required /></div>
                ))}
              </div>
              <button className={styles.tombol} disabled={sibuk} type="submit">Simpan timbangan</button>
            </form>
          )}
          {(timbangan?.catatan ?? []).length > 0 && (
            <><h3>Catatan terakhir</h3><table className={styles.tabel}><thead><tr><th>Tanggal</th><th>Lokasi</th><th>Total</th></tr></thead>
              <tbody>{(timbangan?.catatan ?? []).map((r: Json) => <tr key={r.id}><td>{r.tanggal}</td><td>{r.lokasi}</td><td>{(['organik','anorganik','kertas','residu','b3'].reduce((a, k) => a + Number(r[k] || 0), 0)).toLocaleString('id-ID')} kg</td></tr>)}</tbody></table></>
          )}
        </section>
      )}

      {tab === 'foto' && (
        <section className={styles.kartu}>
          <h2>Foto Kegiatan Ringan</h2>
          <p className={styles.kecil}>Foto dikecilkan di HP sebelum diunggah dan data lokasi (EXIF) dibuang. Galeri publik hanya menampilkan foto tanpa siswa, atau foto yang semua siswa di dalamnya punya izin foto aktif di Buku Izin. Foto lain tersembunyi dari publik.</p>
          {foto?.bolehUnggah && (
            <form ref={formFoto} onSubmit={(e) => { e.preventDefault(); const formEl = e.currentTarget; const f = new FormData(formEl)
              const berkas = (formEl.elements.namedItem('berkas') as HTMLInputElement).files
              if (!berkas?.length) { setGalat('Pilih foto dulu.'); return }
              const daftar = Array.from(berkas)
              setAntrean(daftar.map((b) => ({ nama: b.name, status: 'menunggu' })))
              void aksi(async () => {
                let berhasil = 0
                for (let i = 0; i < daftar.length; i++) {
                  setAntrean((a) => a.map((x, j) => j === i ? { ...x, status: 'mengecilkan dan mengunggah' } : x))
                  try {
                    const kecil = await kecilkanFoto(daftar[i])
                    const kirimForm = new FormData()
                    kirimForm.set('file', kecil, 'foto-kegiatan.jpg')
                    kirimForm.set('judul', String(f.get('judul') || ''))
                    kirimForm.set('tanggal', String(f.get('tanggal') || hariIni()))
                    kirimForm.set('tanpaSiswa', f.get('tanpaSiswa') ? 'true' : 'false')
                    const r = await fetch('/api/foto-kegiatan', { method: 'POST', body: kirimForm })
                    const data = (await r.json().catch(() => ({}))) as Json
                    if (!r.ok) throw new Error(data.error || 'Unggahan gagal.')
                    berhasil++
                    setAntrean((a) => a.map((x, j) => j === i ? { ...x, status: `terunggah (${Math.round(kecil.size / 1024)} KB)` } : x))
                  } catch (err) {
                    setAntrean((a) => a.map((x, j) => j === i ? { ...x, status: err instanceof Error ? err.message : 'gagal, coba lagi' } : x))
                  }
                }
                await muat('foto')
                return `${berhasil} dari ${daftar.length} foto terunggah. Tandai siswa di foto agar Buku Izin bisa memeriksa, atau tegaskan tidak ada siswa di foto.`
              }) }}>
              <label className={styles.label} htmlFor="judul-foto">Judul kegiatan</label>
              <input id="judul-foto" className={styles.input} name="judul" maxLength={80} placeholder="Contoh: Kerja bakti taman" />
              <div className={styles.grid2}>
                <div><label className={styles.label} htmlFor="tgl-foto">Tanggal</label><input id="tgl-foto" className={styles.input} type="date" name="tanggal" defaultValue={hariIni()} /></div>
                <div><label className={styles.label} htmlFor="berkas-foto">Pilih foto (boleh beberapa, diunggah bergiliran)</label>
                  <input id="berkas-foto" className={styles.input} type="file" name="berkas" accept="image/jpeg,image/png,image/webp" multiple /></div>
              </div>
              <label className={styles.centang}><input type="checkbox" name="tanpaSiswa" /> Foto ini tidak menampilkan siswa (misalnya hanya bak, taman, atau alat)</label>
              <button className={styles.tombol} disabled={sibuk} type="submit">Kecilkan dan unggah</button>
              {antrean.map((a, i) => <p className={styles.antrean} key={i}>{a.nama}: {a.status}</p>)}
            </form>
          )}
          <h3>Galeri</h3>
          {(foto?.foto ?? []).length === 0 && <p>Belum ada foto yang tampil. Foto tanpa izin siswa tetap tersembunyi dari publik.</p>}
          <div className={styles.galeri}>
            {(foto?.foto ?? []).map((f: Json) => (
              <article className={styles.fotoKartu} key={f.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/foto-kegiatan/file?id=${f.id}`} alt={f.judul || 'Foto kegiatan Adiwiyata'} loading="lazy" />
                <div className={styles.fotoIsi}>
                  <strong>{f.judul || 'Kegiatan Adiwiyata'}</strong><br />{f.tanggal}<br />
                  <span className={`${styles.lencana} ${f.tampil_publik ? '' : styles.lencanaSembunyi}`}>{f.tampil_publik ? 'Tampil publik' : 'Tersembunyi: izin belum lengkap'}</span>
                  {foto?.bolehUnggah && (
                    <>
                      {(f.siswa ?? []).map((s: Json) => (
                        <p key={s.id}>{s.nama || 'Siswa'} <button type="button" className={`${styles.tombol} ${styles.tombolKedua}`} disabled={sibuk} onClick={() => void aksi(async () => { await kirim('/api/foto-kegiatan', 'PATCH', { fotoId: f.id, siswaId: s.id, tandai: false }); await muat('foto'); return 'Penandaan dilepas.' })}>Lepas</button></p>
                      ))}
                      <label className={styles.label} htmlFor={`tandai-${f.id}`}>Tandai siswa di foto ini</label>
                      <select id={`tandai-${f.id}`} className={styles.select} defaultValue="" onChange={(e) => { const siswaId = e.target.value; if (!siswaId) return; e.target.value = ''; void aksi(async () => { await kirim('/api/foto-kegiatan', 'PATCH', { fotoId: f.id, siswaId, tandai: true }); await muat('foto'); return 'Siswa ditandai. Foto tampil publik hanya bila semua siswa tertandai berizin.' }) }}>
                        <option value="">Pilih siswa (muat daftar di Buku Izin dulu)</option>
                        {siswaList.map((s) => <option key={s.id} value={s.id}>{s.name}{s.class_name ? ` (${s.class_name})` : ''}</option>)}
                      </select>
                      <label className={styles.centang}><input type="checkbox" checked={Boolean(f.tanpa_siswa)} onChange={(e) => void aksi(async () => { await kirim('/api/foto-kegiatan', 'PATCH', { fotoId: f.id, tanpaSiswa: e.target.checked }); await muat('foto'); return 'Penegasan tanpa siswa diperbarui.' })} /> Tidak ada siswa di foto</label>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === 'izin' && sudahMasuk && (
        <section className={styles.kartu}>
          <h2>Buku Izin Foto-Suara</h2>
          <p className={styles.kecil}>Izin per siswa per jenis media. Tanpa izin berarti tersembunyi. Izin dicatat guru/admin dari persetujuan wali dan bisa dicabut kapan saja; pencabutan langsung menyembunyikan foto terkait dari galeri publik.</p>
          {izin?.bolehKelola ? (
            <>
              <div className={styles.baris}>
                <input className={styles.input} style={{ maxWidth: 320 }} value={cariSiswa} onChange={(e) => setCariSiswa(e.target.value)} placeholder="Cari nama siswa" aria-label="Cari nama siswa" />
                <button type="button" className={`${styles.tombol} ${styles.tombolKedua}`} onClick={() => void muat('izin')}>Cari</button>
              </div>
              <table className={styles.tabel}><thead><tr><th>Siswa</th><th>Izin foto</th><th>Izin suara</th></tr></thead>
                <tbody>{siswaList.map((s) => (
                  <tr key={s.id}><td>{s.name}{s.class_name ? ` (${s.class_name})` : ''}</td>
                    {(['foto', 'suara'] as const).map((jenis) => (
                      <td key={jenis}><label className={styles.centang}><input type="checkbox" checked={Boolean(jenis === 'foto' ? s.izin_foto : s.izin_suara)} disabled={sibuk}
                        onChange={(e) => void aksi(async () => { await kirim('/api/izin-media', 'POST', { siswaId: s.id, jenis, diizinkan: e.target.checked }); await muat('izin'); return `Izin ${jenis} ${s.name} ${e.target.checked ? 'diberikan' : 'dicabut'}.` })} /> {jenis === 'foto' ? 'Foto' : 'Suara'}</label></td>
                    ))}
                  </tr>))}
                </tbody></table>
              {siswaList.length === 0 && <p>Belum ada siswa yang cocok.</p>}
            </>
          ) : izin?.izinSaya ? (
            <>
              <p>Izinmu saat ini: foto <strong>{izin.izinSaya.foto ? 'diizinkan' : 'tidak diizinkan'}</strong>, suara <strong>{izin.izinSaya.suara ? 'diizinkan' : 'tidak diizinkan'}</strong>.</p>
              <p className={styles.kecil}>Pemberian izin dicatat guru/admin dari persetujuan wali. Kamu bisa mencabut izinmu sendiri kapan saja di sini.</p>
              <div className={styles.baris}>
                <button type="button" className={`${styles.tombol} ${styles.tombolKedua}`} disabled={sibuk || !izin.izinSaya.foto} onClick={() => void aksi(async () => { await kirim('/api/izin-media', 'POST', { siswaId: izin.userId, jenis: 'foto', diizinkan: false }); await muat('izin'); return 'Izin foto dicabut. Foto terkait tersembunyi dari publik.' })}>Cabut izin foto</button>
                <button type="button" className={`${styles.tombol} ${styles.tombolKedua}`} disabled={sibuk || !izin.izinSaya.suara} onClick={() => void aksi(async () => { await kirim('/api/izin-media', 'POST', { siswaId: izin.userId, jenis: 'suara', diizinkan: false }); await muat('izin'); return 'Izin suara dicabut.' })}>Cabut izin suara</button>
              </div>
            </>
          ) : <p>Memuat izin...</p>}
        </section>
      )}

      {tab === 'piket' && sudahMasuk && (
        <section className={styles.kartu}>
          <h2>Piket Serah Terima Bak</h2>
          <p className={styles.kecil}>Jadwal piket per kelas, centang kondisi dari daftar preset, lalu guru/admin memverifikasi. Log bisa diekspor untuk laporan.</p>
          {piket?.bolehJadwal && (
            <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void aksi(async () => { await kirim('/api/piket', 'POST', { aksi: 'jadwal', tanggal: f.get('tanggal'), kelas: f.get('kelas') }); await muat('piket'); return 'Jadwal piket tersimpan.' }) }}>
              <div className={styles.grid2}>
                <div><label className={styles.label} htmlFor="tgl-piket">Tanggal piket</label><input id="tgl-piket" className={styles.input} type="date" name="tanggal" defaultValue={hariIni()} required /></div>
                <div><label className={styles.label} htmlFor="kelas-piket">Kelas piket</label>
                  <select id="kelas-piket" className={styles.select} name="kelas">{(piket.kelas ?? []).map((k: string) => <option key={k}>{k}</option>)}</select></div>
              </div>
              <button className={styles.tombol} disabled={sibuk} type="submit">Simpan jadwal</button>
            </form>
          )}
          {piket?.bolehVerifikasi && <p><a href="/api/piket?ekspor=1">Unduh log piket (CSV)</a></p>}
          {(piket?.jadwal ?? []).map((j: Json) => (
            <article key={j.id} className={styles.kartu} style={{ boxShadow: 'none' }}>
              <h3>{j.tanggal} — Kelas {j.kelas}</h3>
              <span className={`${styles.lencana} ${j.status === 'terverifikasi' ? '' : styles.lencanaSembunyi}`}>{j.status === 'terverifikasi' ? 'Terverifikasi guru' : j.status === 'ditolak' ? 'Ditolak guru, isi ulang' : j.status === 'menunggu' ? 'Menunggu verifikasi guru' : 'Belum diisi'}</span>
              {(piket?.kondisiPreset ?? []).map((p: Json) => {
                const nilai = kondisiPiket[j.id]?.[p.kunci] ?? Boolean(j.kondisi?.[p.kunci])
                return (
                  <label className={styles.centang} key={p.kunci}>
                    <input type="checkbox" checked={nilai} disabled={j.status === 'terverifikasi' || !piket?.bolehJadwal}
                      onChange={(e) => setKondisiPiket((s) => ({ ...s, [j.id]: { ...(s[j.id] ?? j.kondisi ?? {}), [p.kunci]: e.target.checked } }))} /> {p.label}
                  </label>
                )
              })}
              <div className={styles.baris}>
                {piket?.bolehJadwal && j.status !== 'terverifikasi' && (
                  <button type="button" className={styles.tombol} disabled={sibuk} onClick={() => void aksi(async () => { await kirim('/api/piket', 'POST', { aksi: 'serah', jadwalId: j.id, kondisi: kondisiPiket[j.id] ?? j.kondisi ?? {} }); await muat('piket'); return 'Serah terima tersimpan, menunggu verifikasi guru.' })}>Simpan serah terima</button>
                )}
                {piket?.bolehVerifikasi && j.status === 'menunggu' && (
                  <>
                    <button type="button" className={styles.tombol} disabled={sibuk} onClick={() => void aksi(async () => { await kirim('/api/piket', 'PATCH', { jadwalId: j.id, status: 'terverifikasi' }); await muat('piket'); return 'Piket terverifikasi.' })}>Verifikasi</button>
                    <button type="button" className={`${styles.tombol} ${styles.tombolKedua}`} disabled={sibuk} onClick={() => void aksi(async () => { await kirim('/api/piket', 'PATCH', { jadwalId: j.id, status: 'ditolak' }); await muat('piket'); return 'Piket ditolak, petugas mengisi ulang.' })}>Tolak</button>
                  </>
                )}
              </div>
            </article>
          ))}
          {(piket?.jadwal ?? []).length === 0 && <p>Belum ada jadwal piket dua minggu terakhir.</p>}
        </section>
      )}

      {tab === 'kartu' && sudahMasuk && (
        <section className={styles.kartu}>
          <h2>Kartu Kebiasaan Rumah</h2>
          <p className={styles.kecil}>Orang tua/wali membuka <a href="/kartu-rumah">halaman Kartu Kebiasaan Rumah</a> dengan kode akses, melihat rekap kelas anaknya, dan mencentang konfirmasi preset. Tanpa pesan bebas. Kode berlaku 90 hari, bisa dicabut kapan saja, dan kode baru mencabut kode lama.</p>
          {kodeBaru && <><p className={styles.kodeBesar}>{kodeBaru}</p><p className={styles.kecil}>Kode hanya ditampilkan sekali ini. Berikan ke orang tua/wali lewat jalur aman, jangan ditempel di tempat umum.</p></>}
          <div className={styles.baris}>
            <button type="button" className={styles.tombol} disabled={sibuk} onClick={() => void aksi(async () => { const k = await ambil('/api/kartu-rumah'); const hasil = await kirim('/api/kartu-rumah', 'POST', { aksi: 'buat', siswaId: k.userId }); setKodeBaru(hasil.kode); await muat('kartu'); return 'Kode baru dibuat. Kode lama, bila ada, sudah dicabut.' })}>Buat kode untuk saya</button>
          </div>
          {kartu?.bolehKelolaSemua && (
            <>
              <label className={styles.label} htmlFor="kartu-siswa">Buat kode untuk siswa (guru/admin)</label>
              <select id="kartu-siswa" className={styles.select} defaultValue="" onChange={(e) => { const siswaId = e.target.value; if (!siswaId) return; e.target.value = ''; void aksi(async () => { const hasil = await kirim('/api/kartu-rumah', 'POST', { aksi: 'buat', siswaId }); setKodeBaru(hasil.kode); await muat('kartu'); return 'Kode siswa dibuat. Berikan ke wali lewat jalur aman.' }) }}>
                <option value="">Pilih siswa (muat daftar di Buku Izin dulu)</option>
                {siswaList.map((s) => <option key={s.id} value={s.id}>{s.name}{s.class_name ? ` (${s.class_name})` : ''}</option>)}
              </select>
            </>
          )}
          {(kartu?.kode ?? []).length > 0 && (
            <table className={styles.tabel}><thead><tr><th>Dibuat</th><th>Kedaluwarsa</th><th>Status</th><th></th></tr></thead>
              <tbody>{(kartu?.kode ?? []).map((k: Json) => (
                <tr key={k.id}><td>{String(k.dibuat_pada).slice(0, 10)}</td><td>{String(k.kedaluwarsa_pada).slice(0, 10)}</td>
                  <td>{k.dicabut_pada ? 'Dicabut' : 'Aktif'}</td>
                  <td>{!k.dicabut_pada && <button type="button" className={`${styles.tombol} ${styles.tombolKedua}`} disabled={sibuk} onClick={() => void aksi(async () => { await kirim('/api/kartu-rumah', 'POST', { aksi: 'cabut', kodeId: k.id }); await muat('kartu'); return 'Kode dicabut.' })}>Cabut</button>}</td></tr>
              ))}</tbody></table>
          )}
        </section>
      )}
      <p className={styles.tautanBawah}><a href="/b3">Modul Limbah B3</a> · <a href="/portal">Kembali ke portal Adiwiyata</a> · <a href="/privasi">Kebijakan Privasi</a></p>
    </main>
  )
}
