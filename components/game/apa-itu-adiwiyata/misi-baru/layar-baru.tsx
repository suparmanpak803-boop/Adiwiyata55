'use client'

// Layar baru Fase 3 rombak misi, di balik feature flag misi baru:
// Peta Bab, Papan Kondisi Sekolah, HP Siswa, dan seksi Ensiklopedia
// enam aspek. Runner hanya merender layar ini bila flag aktif, jadi
// tanpa flag game live tidak berubah.

import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import {
  HUBUNGAN_ASPEK_PILAR,
  MISI_TAMBAHAN_BARU,
  SEKUTU_BAB,
  jurnalHidup,
  lencanaKebiasaanHidup,
  penjelasanKondisiHidup,
  pesanSekutuHidup,
  reaksiGrupKelasHidup,
  ringkasanProgresHidup,
} from '@/lib/apa-itu-adiwiyata/misi-baru/cerita-baru'
import {
  HUBUNGAN_PILAR_ASPEK,
  INFO_ASPEK,
  KEMAMPUAN_SEKUTU,
  TITIK_BAB_BARU,
  TITIK_PENILAIAN_BARU,
  TITIK_TAMBAHAN_BARU,
  keadaanMagi,
  kondisiAspek,
  type TitikBaru,
} from '@/lib/apa-itu-adiwiyata/misi-baru/titik-baru'
import { klik } from '../suara'
import './layar-baru.css'

function Kepala({ judul, sub, onExit }: { judul: string; sub: string; onExit: () => void }) {
  return (
    <div className="mb-layar-kepala">
      <div style={{ flex: 1, minWidth: 0 }}>
        <h2 className="mb-layar-judul">{judul}</h2>
        <p className="mb-layar-sub">{sub}</p>
      </div>
      <button
        type="button"
        className="mb-tombol-kembali"
        onClick={() => {
          klik()
          onExit()
        }}
      >
        Kembali
      </button>
    </div>
  )
}

/** Peta Bab: 6 bab + 8 misi tambahan + Hari Penilaian beserta status.
 * Titik bab berikutnya dan misi tambahan bisa dibuka dari sini;
 * bab selesai diulang lewat Galeri Ending (cuplikan). */
export function PetaBabBaru({
  onExit,
  onMasukTitik,
  onBukaGaleri,
  onBukaPapan,
  onBukaHp,
}: {
  onExit: () => void
  onMasukTitik: (titik: TitikBaru) => void
  onBukaGaleri: () => void
  onBukaPapan: () => void
  onBukaHp: () => void
}) {
  const { save } = useCampaign()
  const cerita = save.ceritaBaru
  const babBerikut = cerita?.babBerikut ?? 1
  const babSelesai = new Set(cerita?.babSelesai ?? [])
  const tambahanSelesai = new Set(cerita?.misiTambahanSelesai ?? [])
  const magi = keadaanMagi(cerita)
  const ringkasan = ringkasanProgresHidup(cerita)

  return (
    <div className="mb-layar">
      <Kepala judul="Peta Bab" sub="Pekan Penilaian: enam bab, delapan misi tambahan, satu Hari Penilaian." onExit={onExit} />
      <section className="mb-kartu" aria-label="Ringkasan progres">
        <h3>Progresmu</h3>
        {ringkasan.baris.map((baris) => (
          <p key={baris} style={{ margin: '4px 0' }}>{baris}</p>
        ))}
        <p style={{ margin: '8px 0 0', fontWeight: 700 }}>{ringkasan.langkahBerikut}</p>
        <p className="mb-baris-kecil">
          Bab selesai bisa diulang lewat Galeri Ending. Mengulang tidak memberi hadiah dua
          kali, tetapi pilihan barumu mengubah keadaan sekolah dan ending berikutnya.
        </p>
      </section>
      <section className="mb-kartu" aria-label="Bab utama">
        <h3>Bab utama</h3>
        {TITIK_BAB_BARU.map((titik) => {
          const bab = titik.bab ?? 0
          const selesai = babSelesai.has(bab)
          const berikut = bab === babBerikut
          const info = INFO_ASPEK.find((a) => a.bab === bab)
          // Bab 1 menyimpan sekutu sebagai 'dimas' (huruf kecil).
          const sekutuIkut = (cerita?.sekutu ?? []).some(
            (nama) => nama.toLowerCase() === SEKUTU_BAB[bab].toLowerCase(),
          )
          return (
            <div className="mb-baris" key={titik.label}>
              <span className="mb-titik-warna" style={{ background: titik.warna }} aria-hidden="true" />
              <div className="mb-baris-isi">
                <div className="mb-baris-judul">{titik.label}</div>
                <div className="mb-baris-kecil">
                  {info?.nama} · sekutu {SEKUTU_BAB[bab]}
                  {sekutuIkut ? ' (sudah ikut)' : ''}
                </div>
                {sekutuIkut && (
                  <div className="mb-baris-kecil">Bantuan di bab itu: {KEMAMPUAN_SEKUTU[SEKUTU_BAB[bab]]}</div>
                )}
                {!selesai && !berikut && (
                  <div className="mb-baris-kecil">
                    Terbuka sesudah Bab {bab - 1} selesai. {SEKUTU_BAB[bab]} bisa diajak di bab ini.
                  </div>
                )}
                {berikut && (
                  <div className="mb-baris-kecil">
                    Ajak {SEKUTU_BAB[bab]} untuk bantuan di dalam bab, atau kerjakan sendiri
                    untuk Koin Daun pada penyelesaian pertama.
                  </div>
                )}
              </div>
              {berikut ? (
                <button
                  type="button"
                  className="mb-tombol-baris"
                  onClick={() => {
                    klik()
                    onMasukTitik(titik)
                  }}
                >
                  Ke titik bab
                </button>
              ) : (
                <span className={`mb-chip-status ${selesai ? 'selesai' : 'terkunci'}`}>
                  {selesai ? 'Selesai' : 'Terkunci'}
                </span>
              )}
            </div>
          )
        })}
        <div className="mb-baris">
          <span className="mb-titik-warna" style={{ background: TITIK_PENILAIAN_BARU.warna }} aria-hidden="true" />
          <div className="mb-baris-isi">
            <div className="mb-baris-judul">Hari Penilaian</div>
            <div className="mb-baris-kecil">Penilai berkeliling. Ending ditentukan pilihanmu selama ini.</div>
          </div>
          {babBerikut >= 7 ? (
            <button
              type="button"
              className="mb-tombol-baris"
              onClick={() => {
                klik()
                onMasukTitik(TITIK_PENILAIAN_BARU)
              }}
            >
              Ke titik penilaian
            </button>
          ) : (
            <span className="mb-chip-status terkunci">Sesudah Bab 6</span>
          )}
        </div>
      </section>

      <section className="mb-kartu" aria-label="Misi tambahan">
        <h3>Misi tambahan</h3>
        {TITIK_TAMBAHAN_BARU.map((titik) => {
          const misi = MISI_TAMBAHAN_BARU.find((m) => m.id === titik.misiId)
          const selesai = titik.misiId ? tambahanSelesai.has(titik.misiId) : false
          return (
            <div className="mb-baris" key={titik.label}>
              <span className="mb-titik-warna" style={{ background: titik.warna }} aria-hidden="true" />
              <div className="mb-baris-isi">
                <div className="mb-baris-judul">{misi?.judul}</div>
                <div className="mb-baris-kecil">
                  Aspek {INFO_ASPEK.find((a) => a.id === misi?.aspek)?.nama ?? misi?.aspek}
                  {misi?.aksiWarga ? ' · aksi warga di luar sekolah' : ''}
                </div>
              </div>
              {selesai ? (
                <span className="mb-chip-status selesai">Selesai</span>
              ) : (
                <button
                  type="button"
                  className="mb-tombol-baris"
                  onClick={() => {
                    klik()
                    onMasukTitik(titik)
                  }}
                >
                  Mulai
                </button>
              )}
            </div>
          )
        })}
      </section>

      <section className="mb-kartu" aria-label="Magi">
        <h3>{magi.label}</h3>
        <p>{magi.teks}</p>
        <p className="mb-baris-kecil">Petunjuk Magi: titik bab berikutnya juga terlihat di peta sekolah. Berjalanlah ke sana dengan avatarmu.</p>
      </section>

      <button type="button" className="mb-tombol-utama" onClick={() => { klik(); onBukaPapan() }}>
        Papan Kondisi Sekolah
      </button>
      <button type="button" className="mb-tombol-kedua" onClick={() => { klik(); onBukaHp() }}>
        HP Siswa
      </button>
      <button type="button" className="mb-tombol-kedua" onClick={() => { klik(); onBukaGaleri() }}>
        Galeri Ending
      </button>
    </div>
  )
}

/** Papan Kondisi Sekolah: enam aspek sebagai keadaan visual kasar
 * (kumuh/biasa/asri) tanpa angka dan tanpa membocorkan syarat ending,
 * plus lencana kebiasaan nyata dari pin dan lencana cerita. */
export function PapanKondisiBaru({ onExit }: { onExit: () => void }) {
  const { save } = useCampaign()
  const cerita = save.ceritaBaru
  const lencana = lencanaKebiasaanHidup(cerita)
  const magi = keadaanMagi(cerita)
  return (
    <div className="mb-layar">
      <Kepala judul="Papan Kondisi Sekolah" sub="Keadaan sekolah mengikuti pilihanmu. Bukan angka, bukan syarat." onExit={onExit} />
      <p className="mb-baris-kecil" style={{ margin: '0 0 10px' }}>
        Tiap tempat berubah mengikuti babnya: dibereskan sungguhan membuatnya asri,
        jalan pintas memoles permukaannya, dan menunda membiarkannya kumuh. Misi
        tambahan ikut membantu tempat terkait.
      </p>
      <div className="mb-grid-aspek">
        {INFO_ASPEK.map((info) => {
          const kondisi = kondisiAspek(cerita?.aspek[info.id] ?? 40)
          return (
            <article className="mb-aspek" key={info.id} aria-label={`${info.nama}: ${kondisi}`}>
              <div className={`mb-aspek-visual ${kondisi}`} aria-hidden="true">
                <span>{info.lokasi}</span>
              </div>
              <div className="mb-baris-judul">{info.nama}</div>
              <div className="mb-baris-kecil">
                Keadaan: <strong>{kondisi}</strong> · Bab {info.bab}
              </div>
              <div className="mb-baris-kecil">{penjelasanKondisiHidup(info.id, kondisi, cerita)}</div>
              <div className="mb-baris-kecil">Kebiasaan nyata: {info.kebiasaan}</div>
            </article>
          )
        })}
      </div>
      <section className="mb-kartu" aria-label="Magi" style={{ marginTop: 14 }}>
        <h3>{magi.label}</h3>
        <p>{magi.teks}</p>
      </section>
      <section className="mb-kartu" aria-label="Lencana kebiasaan nyata">
        <h3>Lencana kebiasaan nyata</h3>
        <p className="mb-baris-kecil" style={{ marginTop: 0 }}>
          {lencana.filter((l) => l.didapat).length} dari {lencana.length} didapat. Pin
          kenangan hanya didapat bila babnya dibereskan sungguhan.
        </p>
        {lencana.map((l) => (
          <div className="mb-baris" key={l.id} style={l.didapat ? undefined : { opacity: 0.75 }}>
            <div className="mb-baris-isi">
              <div className="mb-baris-judul">{l.judul}</div>
              <div className="mb-baris-kecil">{l.cara}</div>
              <div className="mb-baris-kecil">Coba di dunia nyata: {l.kebiasaan}</div>
            </div>
            <span className={`mb-chip-status ${l.didapat ? 'selesai' : 'terkunci'}`}>
              {l.didapat ? 'Didapat' : 'Belum'}
            </span>
          </div>
        ))}
      </section>
    </div>
  )
}

/** HP Siswa: grup kelas bereaksi pilihan terakhir, pesan sekutu, dan
 * jurnal misi. */
export function HpSiswaBaru({ onExit }: { onExit: () => void }) {
  const { save } = useCampaign()
  const cerita = save.ceritaBaru
  return (
    <div className="mb-layar">
      <Kepala judul="HP Siswa" sub="Grup kelas bereaksi pilihanmu. Pesan sekutu dan jurnal misi juga di sini." onExit={onExit} />
      <section className="mb-kartu" aria-label="Grup kelas">
        <h3>Grup kelas</h3>
        {reaksiGrupKelasHidup(cerita).map((pesan, i) => (
          <div className="mb-gelembung" key={`${pesan.dari}-${i}`}>
            <strong>{pesan.dari}</strong>
            <p>{pesan.teks}</p>
          </div>
        ))}
      </section>
      <section className="mb-kartu" aria-label="Pesan sekutu">
        <h3>Pesan sekutu</h3>
        {pesanSekutuHidup(cerita).length === 0 ? (
          <p>Belum ada sekutu. Ajak warga sekolah di bab berikutnya; mereka membantumu di dalam bab itu.</p>
        ) : (
          pesanSekutuHidup(cerita).map((pesan) => (
            <div className="mb-gelembung" key={pesan.dari}>
              <strong>{pesan.dari}</strong>
              <p>{pesan.teks}</p>
              {pesan.bantuan && <p className="mb-baris-kecil">Bantuannya: {pesan.bantuan}</p>}
            </div>
          ))
        )}
      </section>
      <section className="mb-kartu" aria-label="Jurnal misi">
        <h3>Jurnal misi</h3>
        {jurnalHidup(cerita).map((entri, i) => (
          <div className="mb-baris" key={i}>
            <div className="mb-baris-isi">
              <div className="mb-baris-judul" style={{ fontWeight: 700 }}>{entri}</div>
            </div>
          </div>
        ))}
      </section>
    </div>
  )
}

/** Seksi Ensiklopedia enam aspek (hanya dirender bila flag aktif).
 * Kartu 4 Pilar lama tidak dihapus; hubungan sementara dijelaskan. */
export function EnsiklopediaAspekBaru() {
  const { save } = useCampaign()
  // Kartu aspek terbuka sesudah babnya dimainkan, sama seperti kartu
  // Ensiklopedia lama. Registri hadiahBab dipakai supaya kartu yang
  // sudah terbuka tidak terkunci lagi saat ulang dari bab.
  const babPernahDimainkan = new Set(save.ceritaBaru?.hadiahBab ?? [])
  const jumlahTerbuka = INFO_ASPEK.filter((info) => babPernahDimainkan.has(info.bab)).length
  const babBerikut = save.ceritaBaru?.babBerikut ?? 1
  return (
    <section aria-label="Enam aspek perilaku ramah lingkungan">
      <article className="aia-card">
        <strong>Enam aspek perilaku ramah lingkungan</strong>
        <p>
          {jumlahTerbuka} dari {INFO_ASPEK.length} kartu aspek terbuka. Cerita Pekan
          Penilaian mengikuti enam aspek ini, satu per bab; kartu terbuka sesudah
          babnya kamu mainkan, sama seperti kartu lainnya di halaman ini, dan tidak
          terkunci lagi saat kamu mengulang bab.
        </p>
        <p>{HUBUNGAN_PILAR_ASPEK}</p>
        <p>
          Cara membacanya: kartu 4 Pilar Adiwiyata di bawah menjelaskan rangka
          programnya, kartu enam aspek di sini menjelaskan perilaku sehari-hari yang
          mengisi rangka itu. Tiap kartu aspek menyebut pilar yang paling terkait.
          Fakta dunia nyata dicek ke sumber resmi; angka yang belum terverifikasi
          ditandai jelas dan tidak diklaim sebagai fakta.
        </p>
        {jumlahTerbuka < INFO_ASPEK.length && babBerikut >= 1 && babBerikut <= 6 && (
          <p>
            <strong>Kartu berikutnya:</strong> selesaikan Bab {babBerikut} untuk membuka
            kartu aspeknya.
          </p>
        )}
      </article>
      {INFO_ASPEK.map((info) => {
        const hubungan = HUBUNGAN_ASPEK_PILAR[info.id]
        if (!babPernahDimainkan.has(info.bab)) {
          return (
            <article className="aia-card" key={info.id} aria-label={`${info.nama} (terkunci)`}>
              <strong>
                Bab {info.bab} · {info.nama}
              </strong>
              <p>{hubungan.godaanTerkunci}</p>
              <p>
                Mainkan Bab {info.bab} cerita Pekan Penilaian di {info.lokasi} untuk
                membuka kartu ini. Pilar terkaitnya: {hubungan.pilar}.
              </p>
              <span className="aia-chip">Terkunci</span>
            </article>
          )
        }
        return (
          <article className="aia-card" key={info.id}>
            <strong>
              Bab {info.bab} · {info.nama}
            </strong>
            <p>{info.isi}</p>
            <p>
              <strong>Hubungannya dengan 4 Pilar:</strong> {hubungan.pilar}.{' '}
              {hubungan.penjelasan}
            </p>
            <p>
              <strong>Fakta:</strong> {info.fakta}
            </p>
            {!info.terverifikasi && (
              <p>
                <span className="mb-belum">Belum terverifikasi</span> Angka penghematan
                pada kartu ini belum dicek ke sumber resmi, jadi jangan dipakai sebagai
                klaim. Bagian aspeknya sendiri mengikuti kerangka resmi di sumber bawah.
              </p>
            )}
            <p className="mb-sumber">Sumber: {info.sumber}</p>
            <p>Kebiasaan nyata: {info.kebiasaan}</p>
          </article>
        )
      })}
    </section>
  )
}
