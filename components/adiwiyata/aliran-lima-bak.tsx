'use client'

// Penjelas aliran lima bak SMAN 55 Jakarta.
//
// Pola interaksinya (satu adegan SVG ter-pin, partikel mengalir antar
// wadah, kamera bergeser mengikuti langkah teks, buku aliran, lalu
// slider skenario) diadaptasi dari template gratis
// "Carbon Cycle Scroll Explainer" oleh VibeFather, berlisensi
// CC BY-NC 4.0. Kredit tampil kecil di kaki bagian ini. Seluruh isi,
// warna, dan gambar diganti milik Adiwiyata55: lima bak resmi sekolah
// (Organik, Anorganik termasuk plastik, Kertas, Residu, B3) dengan
// warna aslinya, palet hijau-krem kolam teratai, alur Masalah, Aksi,
// Bukti. Tanpa aset, font, atau gambar dari template; adegan digambar
// sebagai SVG di kode. Angka pada slider skenario adalah ilustrasi
// dan dilabeli begitu, bukan data sekolah. Tidak ada data yang
// disimpan di perangkat.

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { AlertTriangle, ArrowRight, Leaf, Recycle, Sprout, Trash2 } from 'lucide-react'
import styles from './aliran-lima-bak.module.css'

type Bak = {
  id: string
  nama: string
  warna: string
  warnaGelap: string
  ikon: typeof Leaf
  tag: string
  judul: string
  isi: string
  contoh: string
  aliran: string
  tujuan: string
  cx: number
}

// Warna persis sistem lima bak SMAN 55 (lihat DESIGN.md dan
// lib/apa-itu-adiwiyata/content/bak.ts). warnaGelap hanya untuk latar
// teks putih agar kontrasnya mencapai AA, sama seperti WARNA_TOMBOL_BAK.
const BAKS: Bak[] = [
  {
    id: 'organik', nama: 'Organik', warna: '#4d8a4f', warnaGelap: '#3a6b38', ikon: Sprout, cx: 92,
    tag: 'Bak hijau',
    judul: 'Sisa dapur kembali jadi tanah',
    isi: 'Sisa makanan, kulit buah, dan daun kering cepat membusuk. Di SMAN 55 sampah organik diolah menjadi kompos dan pupuk organik cair, dan sisa dapur kantin menjadi pakan larva maggot BSF.',
    contoh: 'Sisa nasi, kulit pisang, sisa sayur, daun kering',
    aliran: 'Kelas dan kantin menuju komposter dan biopond maggot',
    tujuan: 'Kompos, pupuk cair, dan pakan maggot',
  },
  {
    id: 'anorganik', nama: 'Anorganik', warna: '#3b7ea1', warnaGelap: '#2c6178', ikon: Recycle, cx: 246,
    tag: 'Bak biru, termasuk plastik',
    judul: 'Plastik masuk sini, bukan bak lain',
    isi: 'Botol dan kantong plastik, kaleng, serta kemasan yang bersih dan kering dikumpulkan ke Bank Sampah Sekolah untuk ditimbang, dicatat, lalu didaur ulang atau dimanfaatkan kembali.',
    contoh: 'Botol plastik, kantong plastik, kaleng minuman, bungkus snack bersih',
    aliran: 'Kelas dan kantin menuju Bank Sampah Sekolah',
    tujuan: 'Ditimbang, dicatat, dan didaur ulang',
  },
  {
    id: 'kertas', nama: 'Kertas', warna: '#c98a2e', warnaGelap: '#8a5f14', ikon: Leaf, cx: 400,
    tag: 'Bak cokelat keemasan',
    judul: 'Kertas kering masih berharga',
    isi: 'Kertas bekas, kardus, dan koran yang tetap kering bisa didaur ulang menjadi kertas lagi. Sekali basah atau kotor oleh sisa makanan, nilainya hilang, jadi pisahkan sejak dari meja kelas.',
    contoh: 'Kertas bekas, kardus, koran bekas, kantong kertas',
    aliran: 'Kelas menuju Bank Sampah Sekolah',
    tujuan: 'Didaur ulang menjadi kertas lagi',
  },
  {
    id: 'residu', nama: 'Residu', warna: '#7a7a7a', warnaGelap: '#5f5f5f', ikon: Trash2, cx: 554,
    tag: 'Bak abu',
    judul: 'Yang tidak bisa diolah lagi',
    isi: 'Tisu bekas, styrofoam, dan sedotan tidak bisa dikomposkan maupun didaur ulang, jadi residu berakhir di tempat pembuangan akhir. Cara terbaik menguranginya adalah dari sumbernya: bawa tumbler dan lunch box sendiri.',
    contoh: 'Tisu bekas, styrofoam, sedotan, masker bekas',
    aliran: 'Kelas dan kantin menuju TPS, lalu pembuangan akhir',
    tujuan: 'Tempat pembuangan akhir',
  },
  {
    id: 'b3', nama: 'B3', warna: '#a13b3b', warnaGelap: '#a13b3b', ikon: AlertTriangle, cx: 708,
    tag: 'Bak merah, bahan berbahaya dan beracun',
    judul: 'Kecil, tetapi jangan dicampur',
    isi: 'Baterai bekas, lampu neon, dan obat kedaluwarsa mengandung bahan berbahaya. Bila tercampur, isinya bisa mencemari tanah dan air, jadi pisahkan di bak merah dan serahkan kepada petugas agar ditangani secara khusus.',
    contoh: 'Baterai bekas, lampu neon, obat kedaluwarsa, kaleng semprot',
    aliran: 'Kelas dan laboratorium menuju penanganan khusus petugas',
    tujuan: 'Ditangani khusus, tidak dibuang sembarangan',
  },
]

const SKENARIO = [
  {
    label: 'Semua tercampur',
    dibuang: 10,
    keterangan: 'Sepuluh kantong ilustrasi tercampur jadi satu. Yang bisa dikomposkan dan didaur ulang ikut kotor, sehingga semuanya berakhir dibuang.',
  },
  {
    label: 'Sebagian terpilah',
    dibuang: 5,
    keterangan: 'Sebagian warga sekolah memilah, sebagian belum. Lima dari sepuluh kantong ilustrasi masih berakhir dibuang.',
  },
  {
    label: 'Terpilah penuh',
    dibuang: 2,
    keterangan: 'Semua memilah di lima bak. Dari sepuluh kantong ilustrasi, hanya residu dan B3 yang tetap perlu dibuang atau ditangani khusus.',
  },
]

const VIEWBOX_PENUH: [number, number, number, number] = [0, 0, 800, 520]

function viewBoxLangkah(langkah: number): [number, number, number, number] {
  if (langkah < 1 || langkah > BAKS.length) return VIEWBOX_PENUH
  const cx = BAKS[langkah - 1].cx
  const x = Math.min(Math.max(cx - 215, 0), 800 - 430)
  return [x, 96, 430, 280]
}

function jalurKeBak(cx: number) {
  return `M 400 118 C 400 196, ${cx} 196, ${cx} 292`
}

export function AliranLimaBak() {
  const [langkahAktif, setLangkahAktif] = useState(0)
  const [skenario, setSkenario] = useState(1)
  const [gerakDikurangi, setGerakDikurangi] = useState(false)
  const [adeganTerlihat, setAdeganTerlihat] = useState(true)
  const [viewBox, setViewBox] = useState<[number, number, number, number]>(VIEWBOX_PENUH)
  const langkahRefs = useRef<(HTMLElement | null)[]>([])
  const adeganRef = useRef<HTMLDivElement | null>(null)
  const viewBoxRef = useRef(viewBox)

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const perbarui = () => setGerakDikurangi(media.matches)
    perbarui()
    media.addEventListener('change', perbarui)
    return () => media.removeEventListener('change', perbarui)
  }, [])

  // Langkah yang sedang di tengah layar menjadi langkah aktif;
  // kamera adegan mengikutinya.
  useEffect(() => {
    const pengamat = new IntersectionObserver(
      (entri) => {
        // Dari langkah yang terlihat, yang pusatnya paling dekat
        // pusat layar menjadi aktif, supaya kamera tidak terlambat
        // atau melompat saat gulir cepat di HP.
        const tengah = window.innerHeight / 2
        let terbaik: { indeks: number; jarak: number } | null = null
        for (const e of entri) {
          if (!e.isIntersecting) continue
          const indeks = Number((e.target as HTMLElement).dataset.langkah)
          if (!Number.isFinite(indeks)) continue
          const kotak = e.boundingClientRect
          const jarak = Math.abs(kotak.top + kotak.height / 2 - tengah)
          if (!terbaik || jarak < terbaik.jarak) terbaik = { indeks, jarak }
        }
        if (terbaik) setLangkahAktif(terbaik.indeks)
      },
      { rootMargin: '-35% 0px -35% 0px' },
    )
    for (const el of langkahRefs.current) if (el) pengamat.observe(el)
    return () => pengamat.disconnect()
  }, [])

  // Partikel berhenti saat adegan di luar layar atau tab disembunyikan.
  useEffect(() => {
    const el = adeganRef.current
    if (!el) return
    let terlihat = true
    const sinkron = () => setAdeganTerlihat(terlihat && !document.hidden)
    const pengamat = new IntersectionObserver((entri) => {
      terlihat = entri[0]?.isIntersecting ?? false
      sinkron()
    })
    pengamat.observe(el)
    document.addEventListener('visibilitychange', sinkron)
    return () => {
      pengamat.disconnect()
      document.removeEventListener('visibilitychange', sinkron)
    }
  }, [])

  // Kamera: viewBox digeser halus ke bak yang sedang dibahas.
  // Pada gerak dikurangi, kamera langsung berpindah tanpa animasi.
  useEffect(() => {
    const tujuan = viewBoxLangkah(langkahAktif)
    if (gerakDikurangi) {
      viewBoxRef.current = tujuan
      setViewBox(tujuan)
      return
    }
    const awal = viewBoxRef.current
    let bingkai = 0
    const mulai = performance.now()
    const durasi = 650
    const gerak = (sekarang: number) => {
      const t = Math.min((sekarang - mulai) / durasi, 1)
      const e = 1 - Math.pow(1 - t, 3)
      const kini = awal.map((nilai, i) => nilai + (tujuan[i] - nilai) * e) as [number, number, number, number]
      viewBoxRef.current = kini
      setViewBox(kini)
      if (t < 1) bingkai = requestAnimationFrame(gerak)
    }
    bingkai = requestAnimationFrame(gerak)
    return () => cancelAnimationFrame(bingkai)
  }, [langkahAktif, gerakDikurangi])

  const partikelJalan = !gerakDikurangi && adeganTerlihat
  const skenarioAktif = SKENARIO[skenario]

  const lompatKeLangkah = (indeks: number) => {
    langkahRefs.current[indeks]?.scrollIntoView({ behavior: gerakDikurangi ? 'auto' : 'smooth', block: 'center' })
  }

  return (
    <section className={styles.bagian} aria-labelledby="aliran-lima-bak-judul">
      <div className={styles.kepala}>
        <span className={styles.eyebrow}>Masalah, Aksi, Bukti</span>
        <h2 id="aliran-lima-bak-judul">Ke mana sampah sekolah pergi?</h2>
        <p>
          Ikuti aliran sampah dari kelas dan kantin ke lima bak resmi SMAN 55 Jakarta. Gulir ke bawah:
          adegan kolam teratai tetap di tempat, dan kamera berpindah dari satu bak ke bak berikutnya.
        </p>
        <div className={styles.chipBaris} aria-hidden="true">
          <span>5 bak resmi</span>
          <span>Plastik masuk Anorganik</span>
          <span>Angka skenario berlabel ilustrasi</span>
        </div>
      </div>

      <div className={styles.panggung}>
        <div className={styles.adeganKolom}>
          <div className={styles.adegan} ref={adeganRef}>
            <svg
              className={styles.svg}
              viewBox={viewBox.join(' ')}
              preserveAspectRatio="xMidYMid slice"
              role="img"
              aria-label="Ilustrasi aliran sampah dari kelas dan kantin menuju lima bak: Organik hijau, Anorganik biru termasuk plastik, Kertas cokelat keemasan, Residu abu, dan B3 merah, di tepi kolam teratai."
            >
              <rect x="0" y="0" width="800" height="520" fill="#F7F4D5" />
              <circle cx="684" cy="84" r="40" fill="#D3968C" opacity="0.85" />
              <ellipse cx="128" cy="86" rx="72" ry="20" fill="#DCE3C9" />
              <ellipse cx="560" cy="64" rx="56" ry="16" fill="#DCE3C9" />
              <path d="M0 210 Q 200 150 420 196 T 800 186 V520 H0 Z" fill="#DCE3C9" />
              <path d="M0 268 Q 260 216 520 252 T 800 244 V520 H0 Z" fill="#839958" opacity="0.55" />

              {/* Sumber sampah */}
              <g>
                <rect x="298" y="52" width="204" height="66" rx="18" fill="#0A3323" />
                <text x="400" y="82" textAnchor="middle" fill="#F7F4D5" fontSize="19" fontWeight="700">Kelas dan kantin</text>
                <text x="400" y="104" textAnchor="middle" fill="#DCE3C9" fontSize="14">tempat sampah dihasilkan</text>
              </g>

              {/* Jalur aliran dan partikel */}
              {BAKS.map((bak, i) => {
                const aktif = langkahAktif === i + 1
                const redup = langkahAktif >= 1 && langkahAktif <= BAKS.length && !aktif
                return (
                  <g key={bak.id} opacity={redup ? 0.55 : 1}>
                    <path
                      d={jalurKeBak(bak.cx)}
                      fill="none"
                      stroke={bak.warna}
                      strokeWidth={aktif ? 4 : 2.5}
                      strokeDasharray={gerakDikurangi ? '7 7' : '2 7'}
                      strokeLinecap="round"
                      opacity="0.75"
                    />
                    {gerakDikurangi && (
                      <path d={`M ${bak.cx - 8} 282 L ${bak.cx} 296 L ${bak.cx + 8} 282`} fill="none" stroke={bak.warnaGelap} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                    )}
                    {partikelJalan &&
                      [0, 1, 2, 3].map((n) => (
                        <circle key={n} r={aktif ? 6 : 4.5} fill={bak.warna}>
                          <animateMotion dur={`${3.4 + i * 0.35}s`} begin={`${-n * (0.85 + i * 0.09)}s`} repeatCount="indefinite" path={jalurKeBak(bak.cx)} />
                        </circle>
                      ))}
                  </g>
                )
              })}

              {/* Lima bak */}
              {BAKS.map((bak, i) => {
                const aktif = langkahAktif === i + 1
                const redup = langkahAktif >= 1 && langkahAktif <= BAKS.length && !aktif
                return (
                  <g key={bak.id} opacity={redup ? 0.75 : 1}>
                    {aktif && <rect x={bak.cx - 58} y="288" width="116" height="138" rx="20" fill="none" stroke="#105666" strokeWidth="4" />}
                    <rect x={bak.cx - 48} y="296" width="96" height="16" rx="8" fill={bak.warnaGelap} />
                    <path d={`M ${bak.cx - 42} 312 L ${bak.cx + 42} 312 L ${bak.cx + 34} 410 Q ${bak.cx + 33} 420 ${bak.cx + 23} 420 L ${bak.cx - 23} 420 Q ${bak.cx - 33} 420 ${bak.cx - 34} 410 Z`} fill={bak.warna} />
                    <rect x={bak.cx - 30} y="336" width="60" height="34" rx="9" fill="#FFFFFF" opacity="0.92" />
                    <text x={bak.cx} y="359" textAnchor="middle" fill={bak.warnaGelap} fontSize={bak.nama.length > 7 ? 14 : 17} fontWeight="800">
                      {bak.nama}
                    </text>
                  </g>
                )
              })}

              {/* Kolam teratai di kaki adegan */}
              <ellipse cx="400" cy="492" rx="430" ry="52" fill="#105666" />
              <ellipse cx="400" cy="484" rx="430" ry="46" fill="#1a6b7d" />
              {[
                [96, 486, 34], [238, 500, 26], [392, 490, 38], [556, 502, 28], [690, 488, 34],
              ].map(([cx, cy, r], i) => (
                <g key={i}>
                  <ellipse cx={cx} cy={cy} rx={r} ry={r * 0.38} fill="#4d8a4f" />
                  <path d={`M ${cx} ${cy} L ${cx + r} ${cy - r * 0.3} L ${cx + r * 0.55} ${cy + r * 0.34} Z`} fill="#1a6b7d" />
                </g>
              ))}
              <g transform="translate(392 468)">
                <path d="M0 14 C -16 2 -18 -12 -8 -22 C -2 -12 2 -12 8 -22 C 18 -12 16 2 0 14 Z" fill="#D3968C" />
                <path d="M0 14 C -6 4 -6 -8 0 -18 C 6 -8 6 4 0 14 Z" fill="#F7F4D5" />
              </g>
            </svg>
            <div className={styles.legenda} role="group" aria-label="Lompat ke penjelasan bak">
              {BAKS.map((bak, i) => (
                <button
                  key={bak.id}
                  type="button"
                  className={langkahAktif === i + 1 ? `${styles.legendaChip} ${styles.legendaAktif}` : styles.legendaChip}
                  style={{ '--warna-bak': bak.warna, '--warna-bak-gelap': bak.warnaGelap } as CSSProperties}
                  aria-pressed={langkahAktif === i + 1}
                  onClick={() => lompatKeLangkah(i + 1)}
                >
                  <span className={styles.legendaTitik} aria-hidden="true" />
                  {bak.nama}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.langkahKolom}>
          <article
            className={langkahAktif === 0 ? `${styles.langkah} ${styles.langkahAktif}` : styles.langkah}
            data-langkah="0"
            ref={(el) => { langkahRefs.current[0] = el }}
          >
            <span className={styles.langkahTag}>Masalah</span>
            <h3>Sampah tercampur, semua jadi residu</h3>
            <p>
              Kulit pisang yang tercampur botol plastik dan baterai bekas tidak bisa lagi dikomposkan
              dengan aman. Sekali tercampur, sampah yang sebenarnya masih berguna ikut kotor dan
              berakhir dibuang. Karena itu pemilahan dimulai di titik sampah dihasilkan: kelas dan kantin.
            </p>
          </article>

          {BAKS.map((bak, i) => {
            const Ikon = bak.ikon
            return (
              <article
                key={bak.id}
                className={langkahAktif === i + 1 ? `${styles.langkah} ${styles.langkahAktif}` : styles.langkah}
                data-langkah={i + 1}
                ref={(el) => { langkahRefs.current[i + 1] = el }}
                style={{ '--warna-bak': bak.warna, '--warna-bak-gelap': bak.warnaGelap } as CSSProperties}
              >
                <span className={styles.langkahTag}>
                  <Ikon aria-hidden="true" />
                  Aksi, bak {bak.nama} · {bak.tag}
                </span>
                <h3>{bak.judul}</h3>
                <p>{bak.isi}</p>
                <p className={styles.contoh}>
                  <strong>Contoh isi:</strong> {bak.contoh}.
                </p>
              </article>
            )
          })}

          <article
            className={langkahAktif === BAKS.length + 1 ? `${styles.langkah} ${styles.langkahAktif} ${styles.langkahBukti}` : `${styles.langkah} ${styles.langkahBukti}`}
            data-langkah={BAKS.length + 1}
            ref={(el) => { langkahRefs.current[BAKS.length + 1] = el }}
          >
            <span className={styles.langkahTag}>Bukti</span>
            <h3>Kebiasaan kecil yang tercatat</h3>
            <p>
              Setiap kelas mencatat setoran sampah hariannya, dan Bank Sampah Sekolah menimbang serta
              mencatat sampah yang masuk. Jadi memilah bukan sekadar membuang ke bak yang benar,
              melainkan kebiasaan yang bisa dipantau bersama dari hari ke hari.
            </p>
            <p className={styles.pinjamBumi}>Bumi ini kita pinjam dari generasi mendatang.</p>
          </article>
        </div>
      </div>

      <div className={styles.bukuAliran}>
        <div className={styles.bukuKepala}>
          <span className={styles.eyebrow}>Buku aliran</span>
          <h3>Lima aliran, lima tujuan</h3>
          <p>Setiap bak punya tujuan akhir yang berbeda. Inilah alasan warna bak tidak boleh tertukar.</p>
        </div>
        <ul className={styles.bukuBaris}>
          {BAKS.map((bak) => {
            const Ikon = bak.ikon
            return (
              <li key={bak.id} style={{ '--warna-bak': bak.warna, '--warna-bak-gelap': bak.warnaGelap } as CSSProperties}>
                <span className={styles.bukuIkon}><Ikon aria-hidden="true" /></span>
                <span className={styles.bukuNama}>{bak.nama}</span>
                <span className={styles.bukuAliranTeks}>{bak.aliran}</span>
                <span className={styles.bukuTujuan}>{bak.tujuan}</span>
              </li>
            )
          })}
        </ul>
      </div>

      <div className={styles.skenario}>
        <div className={styles.skenarioKepala}>
          <span className={styles.eyebrow}>Lab skenario · Ilustrasi</span>
          <h3>Geser, lalu lihat bedanya</h3>
          <p>
            Angka di bawah ini ilustrasi dari sepuluh kantong sampah khayalan, bukan data SMAN 55.
            Tujuannya hanya menunjukkan arah perubahan bila kebiasaan memilah menyebar.
          </p>
        </div>
        <div className={styles.skenarioBadan}>
          <div className={styles.skenarioBaca}>
            <strong aria-hidden="true">{skenarioAktif.dibuang} dari 10</strong>
            <span>kantong ilustrasi berakhir dibuang atau ditangani khusus</span>
            <div className={styles.kantongBaris} aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => (
                <span key={i} className={i < skenarioAktif.dibuang ? `${styles.kantong} ${styles.kantongDibuang}` : styles.kantong} />
              ))}
            </div>
            <p>{skenarioAktif.keterangan}</p>
          </div>
          <div className={styles.skenarioKontrol}>
            <label htmlFor="skenario-lima-bak">Kebiasaan memilah warga sekolah (ilustrasi)</label>
            <input
              id="skenario-lima-bak"
              type="range"
              min={0}
              max={2}
              step={1}
              value={skenario}
              onChange={(e) => setSkenario(Number(e.target.value))}
              aria-valuetext={`${skenarioAktif.label}: ${skenarioAktif.dibuang} dari 10 kantong ilustrasi berakhir dibuang`}
            />
            <div className={styles.skenarioLabel}>
              {SKENARIO.map((item, i) => (
                <button
                  key={item.label}
                  type="button"
                  className={skenario === i ? styles.skenarioLabelAktif : undefined}
                  aria-pressed={skenario === i}
                  onClick={() => setSkenario(i)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className={styles.penutup}>
        <p>
          Mulai dari bak terdekat: pisahkan sisa makanan, plastik, dan kertas sejak dari tanganmu.
          Tonton juga cara memilah sampah di video edukasi, atau masuk portal untuk mencatat setoran kelasmu.
        </p>
        <div className={styles.penutupTombol}>
          <Link href="/edukasi" className={styles.tombolUtama}>
            Video edukasi memilah sampah <ArrowRight aria-hidden="true" />
          </Link>
          <Link href="/sign-in" className={styles.tombolKedua}>
            Masuk portal Adiwiyata
          </Link>
        </div>
        <p className={styles.kredit}>
          Pola penjelas gulir bagian ini diadaptasi dari template{' '}
          <a href="https://vibefather.ai/t/carbon-cycle-scroll-explainer" target="_blank" rel="noreferrer">
            Carbon Cycle Scroll Explainer oleh VibeFather
          </a>{' '}
          dengan lisensi{' '}
          <a href="https://creativecommons.org/licenses/by-nc/4.0/" target="_blank" rel="noreferrer">
            CC BY-NC 4.0
          </a>
          . Isi, warna, dan gambar adalah milik Adiwiyata SMAN 55 Jakarta.
        </p>
      </div>
    </section>
  )
}
