// Kebijakan privasi final, disetujui pemilik 18 Desember 2026:
// data lulusan 12 bulan lalu dianonimkan, penghapusan akun gabungan
// mandiri dan admin dengan tenggang 30 hari, foto laporan dihapus
// 12 bulan sesudah selesai dan foto yatim 30 hari, data game ikut akun.
// Penanggung jawab data ditulis sebagai kontak resmi sekolah, tanpa
// nama orang yang belum dipastikan pemilik.
import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Kebijakan Privasi',
  description:
    'Kebijakan privasi situs Adiwiyata SMAN 55 Jakarta: data akun, profil, setoran sampah, laporan, laporan kader, game, Tanya Magi, analitik, penyimpanan, dan pilihan pengguna.',
  robots: { index: true, follow: true },
  alternates: { canonical: 'https://www.adiwiyata55jkt.my.id/privasi' },
}

const gaya = {
  halaman: {
    minHeight: '100vh',
    background: '#F7F4D5',
    color: '#0A3323',
    padding: '32px 18px 64px',
  },
  wadah: {
    maxWidth: 860,
    margin: '0 auto',
  },
  kartu: {
    background: '#FFFFFF',
    border: '1px solid #D8D5B0',
    borderRadius: 24,
    padding: 'clamp(22px, 5vw, 44px)',
    boxShadow: '0 18px 45px rgba(47, 82, 58, 0.10)',
  },
  eyebrow: {
    color: '#8A4A44',
    fontSize: 14,
    fontWeight: 800,
    letterSpacing: '0.14em',
    textTransform: 'uppercase' as const,
    margin: '0 0 10px',
  },
  judul: {
    fontSize: 'clamp(32px, 7vw, 52px)',
    lineHeight: 1.08,
    margin: '0 0 16px',
    color: '#0A3323',
  },
  pembuka: {
    fontSize: 17,
    lineHeight: 1.75,
    margin: '0 0 28px',
  },
  bagian: {
    borderTop: '1px solid #e2e8d8',
    paddingTop: 24,
    marginTop: 24,
  },
  subjudul: {
    fontSize: 24,
    lineHeight: 1.3,
    margin: '0 0 12px',
    color: '#0A3323',
  },
  teks: {
    lineHeight: 1.75,
    margin: '0 0 14px',
  },
  daftar: {
    lineHeight: 1.75,
    margin: '0 0 14px',
    paddingLeft: 22,
  },
  catatan: {
    background: '#eef6e9',
    border: '1px solid #cfe0c3',
    borderRadius: 14,
    padding: '14px 16px',
    lineHeight: 1.7,
    margin: '16px 0',
  },
  tautan: {
    color: '#1f6b3a',
    fontWeight: 700,
  },
} satisfies Record<string, React.CSSProperties>

export default function HalamanPrivasi() {
  return (
    <main className="privasi-page" style={gaya.halaman} id="isi-utama" tabIndex={-1}>
      <div style={gaya.wadah}>
        <article style={gaya.kartu}>
          <p style={gaya.eyebrow}>Adiwiyata SMAN 55 Jakarta</p>
          <h1 style={gaya.judul}>Kebijakan Privasi</h1>
          <p style={gaya.pembuka}>
            Situs ini dipakai untuk informasi program lingkungan sekolah,
            pencatatan setoran sampah kelas, laporan dan saran, laporan
            kinerja kader, video edukasi, peringkat, game “Adiwiyata
            Simulator”, dan asisten tanya-jawab Magi. Halaman ini
            menjelaskan data yang benar-benar dikumpulkan situs, alasan
            pemakaiannya, tempat penyimpanannya, dan pilihan pengguna.
            Kebijakan ini berlaku sejak 18 Desember 2026.
          </p>

          <section style={gaya.bagian}>
            <h2 style={gaya.subjudul}>Kontak sekolah</h2>
            <p style={gaya.teks}>
              Jl. Potlot II No. 2, Duren Tiga, Pancoran, Jakarta Selatan
              12760
              <br />
              Telepon: <a style={gaya.tautan} href="tel:+62217996120">(021) 7996120</a>
              <br />
              Email:{' '}
              <a style={gaya.tautan} href="mailto:sman55jaksel@gmail.com">
                sman55jaksel@gmail.com
              </a>
            </p>
            <p style={gaya.teks}>
              Penanggung jawab data pribadi situs ini adalah SMAN 55
              Jakarta melalui kontak resmi sekolah di atas. Permintaan
              mengenai data pribadi, termasuk memeriksa, memperbaiki, dan
              menghapus akun atau data, dikirim ke email sekolah tersebut
              atau disampaikan melalui admin situs. Sebagian pengguna
              adalah siswa yang mungkin berusia di bawah 18 tahun; orang
              tua atau wali dapat mendampingi siswa dan ikut menghubungi
              sekolah mengenai data anaknya melalui kontak yang sama.
            </p>
          </section>

          <section style={gaya.bagian}>
            <h2 style={gaya.subjudul}>Akun dan profil</h2>
            <p style={gaya.teks}>
              Akun dikelola melalui Neon Auth. Situs memakai nama akun,
              alamat email, penanda akun internal, dan sesi masuk. Untuk
              akun email, kata sandi, kode verifikasi email, dan pemulihan
              kata sandi dikelola oleh Neon Auth dan tidak ditampilkan
              kepada admin situs. Pengguna juga dapat masuk dengan Google;
              prosesnya dilakukan melalui Google dan Neon Auth, dan situs
              tidak meminta kata sandi Google.
            </p>
            <p style={gaya.teks}>
              Data profil yang dapat tersimpan mengikuti akun meliputi nama
              tampilan, foto profil atau avatar preset, kelas, nomor absen
              siswa 1–36, jenis pengguna siswa/guru/Staff TU, peran
              pengunjung/petugas/admin, kelas tanggung jawab dan masa
              berlaku petugas, pilihan tema terang/gelap, pilihan tampil
              sebagai inisial pada papan peringkat lama, dan status
              diblokir dari peringkat bila diterapkan admin. Jenis pengguna
              hanya label identitas dan tidak memberi izin tambahan; jenis
              pengguna dan peran hanya diubah admin.
            </p>
            <p style={gaya.teks}>
              Foto profil yang diunggah dipotong di perangkat, lalu
              disimpan di Backblaze B2 privat dan disajikan melalui server
              kepada pemilik akun yang sedang masuk. Mengganti foto atau
              memilih avatar preset membuat situs berusaha menghapus berkas
              foto lama; bila penghapusan gagal, berkas lama dapat
              tertinggal tak terpakai di penyimpanan privat sampai
              dibersihkan. Salinan sementara foto/kelas profil juga dapat
              berada di penyimpanan lokal perangkat.
            </p>
          </section>

          <section style={gaya.bagian}>
            <h2 style={gaya.subjudul}>Setoran sampah kelas</h2>
            <p style={gaya.teks}>
              Petugas dan admin mencatat tanggal, kelas atau lokasi umum,
              berat sampah organik, anorganik, kertas, residu, dan B3,
              jumlah siswa yang membawa tumbler dan lunch box, jumlah siswa
              kelas pembanding, serta nama dan penanda akun penyimpan
              terakhir. Satu catatan tanggal dan kelas yang sama dapat
              ditimpa petugas/admin lain setelah konfirmasi.
            </p>
            <p style={gaya.teks}>
              Data setoran disimpan di basis data Neon dan dikirim ke Google
              Spreadsheet sekolah melalui Google Apps Script. Kiriman ke
              Spreadsheet meliputi tanggal, kelas, jenis dan berat sampah,
              keterangan tumbler/lunch box, catatan bebas petugas, dan nama
              petugas pengirim. Data ini dipakai untuk rekap, peringkat
              sampah antarkelas, statistik profil petugas, serta arsip Excel
              bulanan dan tahun ajaran.
            </p>
          </section>

          <section style={gaya.bagian}>
            <h2 style={gaya.subjudul}>Laporan, saran, dan foto</h2>
            <p style={gaya.teks}>
              Laporan yang dikirim pengguna masuk meliputi penanda akun,
              nama pelapor bila tidak anonim, kategori, lokasi, judul, isi,
              urgensi, waktu kirim, nomor tiket, status, penanggung jawab,
              tanggapan, catatan internal, riwayat status, komentar,
              penilaian bintang, dan maksimal tiga foto lampiran. Sidik
              digital isi laporan disimpan untuk mencegah kiriman berulang.
            </p>
            <p style={gaya.catatan}>
              Pilihan anonim menyembunyikan nama pelapor dari panel
              petugas/admin, ekspor, dan Spreadsheet, tetapi laporan tetap
              terhubung ke penanda akun pengirim di basis data agar pelapor
              dapat melihat laporan, menerima notifikasi, berkomentar, dan
              terkena batas jumlah laporan. Pengelola teknis dengan akses
              langsung ke basis data secara teknis dapat menghubungkan
              laporan anonim dengan akun pengirim.
            </p>
            <p style={gaya.teks}>
              Admin dapat melihat semua laporan. Petugas hanya dapat membuka
              laporan yang ditugaskan kepadanya. Foto laporan disimpan di
              Backblaze B2 privat dan hanya disajikan kepada pengunggah,
              admin, atau petugas penanggung jawab. Foto lama dari masa
              transisi mungkin masih berada di Vercel Blob dan dibaca dengan
              pemeriksaan izin yang sama.
            </p>
            <p style={gaya.teks}>
              Laporan disinkronkan ke Google Spreadsheet melalui Apps
              Script, meliputi nomor tiket, kategori, lokasi, judul, isi,
              urgensi, status, nama pelapor non-anonim, waktu dibuat,
              waktu selesai, dan penilaian. Foto, komentar, catatan
              internal, dan penanda akun tidak ikut dalam sinkronisasi itu.
              Admin/petugas berwenang juga dapat mengekspor laporan ke CSV
              atau Excel. Notifikasi status dan tanggapan tersimpan
              mengikuti akun.
            </p>
          </section>

          <section style={gaya.bagian}>
            <h2 style={gaya.subjudul}>Laporan kinerja kader</h2>
            <p style={gaya.teks}>
              Laporan kader hanya untuk petugas yang sudah masuk dan dikirim
              langsung ke Google Form, bukan disimpan sebagai laporan di
              basis data situs. Data yang dikirim meliputi tanggal/waktu,
              nama petugas, kelas, kategori kader, tugas yang ditandai
              terlaksana, catatan, dan tautan bukti.
            </p>
            <p style={gaya.teks}>
              Bukti dapat berupa tautan Google Drive/Google Docs atau foto
              yang diunggah melalui situs. Foto bukti disimpan di Backblaze
              B2 privat; situs menyimpan nama berkas acak, penanda akun
              pengunggah, dan waktu unggah, lalu tautan sajian foto ikut
              terkirim ke Google Form. Foto bukti dapat dibuka oleh
              pengunggah, admin, dan petugas lain yang sudah masuk bila
              mempunyai tautannya. Menghapus pratinjau foto sebelum laporan
              dikirim hanya menghapusnya dari formulir perangkat; berkas
              yang sudah terunggah belum mempunyai tombol hapus di situs.
            </p>
          </section>

          <section style={gaya.bagian}>
            <h2 style={gaya.subjudul}>Game, Koin Hijau, dan peringkat</h2>
            <p style={gaya.teks}>
              Progres game tersimpan mengikuti akun. Simpanan dapat memuat
              nama panggilan tokoh, pilihan menyembunyikan nama, pilihan
              tokoh siswa/siswi dan penampilan Ruang Ganti termasuk model
              dan warna hijab tokoh bila dipilih, bab/misi/skor/pilihan
              cerita/akhir cerita/lencana, saldo Koin Hijau dan barang
              dalam game, rangkaian hari bermain, tanggal hadiah dan
              kegiatan dalam game, keadaan dunia game, skor arkade dalam
              simpanan, serta pengaturan suara dan cara main.
            </p>
            <p style={gaya.teks}>
              Peringkat Kampanye menampilkan nama panggilan game atau
              “Anonim”, saldo Koin Hijau saat ini, peringkat, dan kode kelas
              bila ada. Nama asli, email, dan penanda akun pengguna lain
              tidak dikirim ke tampilan peringkat itu. Situs juga masih
              membaca papan peringkat lama yang dapat memuat nama akun atau
              inisial, kelas, skor/poin, lencana, dan arsip periode lama;
              kode saat ini tidak menulis skor baru ke tabel lama tersebut.
              Kenaikan Koin Hijau yang dianggap tidak wajar dapat ditolak
              dan dicatat bersama saldo lama, saldo baru, dan batas
              hitungannya.
            </p>
            <p style={gaya.teks}>
              Ruang Main Bareng adalah ruang privat 2-8 pemain berkode
              untuk akun yang emailnya terverifikasi. Selama berada di
              ruang, pemain lain hanya melihat nama depan, warna dan
              hijab avatar pilihan, posisi avatar, emote preset, dan
              kontribusi misi bersama. Email, kelas, nomor absen, foto,
              dan lokasi tidak dikirim ke pemain lain. Tidak ada chat
              bebas, pesan suara, gambar, atau tautan. Keadaan ruang
              hanya hidup di memori server ruang selama ruang dipakai
              dan hilang saat ruang kedaluwarsa paling lama 2 jam;
              hasil misi bersama saat ini hanya skor tim di ruang itu
              dan tidak menambah Koin Hijau. Pembuat ruang dapat
              mengeluarkan pemain, pemain dapat menyembunyikan atau
              melaporkan pemain lain di ruang yang sama.
            </p>
          </section>

          <section style={gaya.bagian}>
            <h2 style={gaya.subjudul}>Tanya Magi</h2>
            <p style={gaya.teks}>
              Pertanyaan Magi maksimal 500 karakter dan dibatasi jumlahnya
              per menit dan per hari. Isi pertanyaan dikirim ke QzRouter
              bersama instruksi sistem Magi untuk menghasilkan jawaban.
              Situs tidak mengirim nama, email, kelas, atau riwayat
              percakapan sebelumnya, dan isi pertanyaan tidak disimpan
              sebagai riwayat di basis data situs.
            </p>
            <p style={gaya.teks}>
              Bila QzRouter gagal dan kunci cadangan sudah diatur admin,
              pertanyaan yang sama dapat dikirim ke 100milionseek sebagai
              penyedia cadangan. Log server mencatat penanda akun, penyedia, model, panjang
              pertanyaan, dan jumlah token, tanpa menulis isi pertanyaan.
              Penyedia AI tetap menerima isi pertanyaan untuk memproses
              jawaban, jadi jangan menulis data pribadi, kata sandi, nomor
              telepon, atau alamat rumah di pertanyaan Magi.
            </p>
          </section>

          <section style={gaya.bagian}>
            <h2 style={gaya.subjudul}>Data pendukung dan dokumen publik</h2>
            <p style={gaya.teks}>
              Admin dapat menyimpan nama kelas, jumlah siswa, nama wali
              kelas, nama petugas kelas, struktur petugas, konten halaman,
              video edukasi, soal kuis, gambar slider, pengaturan situs,
              tautan Spreadsheet laporan, dan nomor WhatsApp tujuan tombol
              hubungi laporan urgensi tinggi bila diaktifkan. Nama wali
              kelas dan petugas kelas pada data setoran hanya dikirim ke
              tampilan admin/petugas.
            </p>
            <p style={gaya.teks}>
              Dokumen Adiwiyata yang diunggah admin disimpan di Vercel Blob
              dengan akses publik, beserta judul, deskripsi, kategori,
              jenis dan ukuran berkas, waktu unggah, dan penanda akun
              pengunggah. Dokumen pribadi atau rahasia tidak boleh diunggah
              sebagai dokumen publik.
            </p>
          </section>

          <section style={gaya.bagian}>
            <h2 style={gaya.subjudul}>Keamanan, analitik, dan perangkat</h2>
            <p style={gaya.teks}>
              Untuk mencegah penyalahgunaan, situs menyimpan alamat IP dan
              hitungan permintaan untuk batas laju, sidik digital email
              untuk percobaan masuk yang gagal, catatan aktivitas terbatas,
              catatan hasil cadangan, dan log server hosting. Alamat IP dan
              token sekali pakai diteruskan ke Cloudflare Turnstile saat
              verifikasi anti-bot masuk/daftar.
            </p>
            <p style={gaya.teks}>
              Situs memasang Google Analytics 4 dan Vercel Analytics untuk
              memahami kunjungan dan pemakaian halaman. Kode situs tidak
              mengirim isi laporan, pertanyaan Magi, kata sandi, atau data
              formulir sebagai peristiwa analitik khusus. Layanan analitik
              dapat menerima data kunjungan dan perangkat/peramban serta
              memakai cookie atau penanda serupa. Video edukasi disematkan
              dari YouTube dengan domain youtube-nocookie; penanda dan judul
              video yang ditonton juga dapat dikirim ke Apps Script untuk
              pencatatan tontonan tanpa nama/email penonton.
            </p>
            <p style={gaya.teks}>
              Cookie sesi menjaga pengguna tetap masuk. Penyimpanan lokal
              peramban dapat memuat antrean setoran yang belum terkirim saat
              koneksi terputus, salinan sementara profil, posisi/pilihan
              tombol Magi, tanda tutorial game sudah dilihat, dan simpanan
              game lama sebelum migrasi ke akun.
            </p>
            <p style={gaya.teks}>
              Penyimpanan perangkat hanya untuk penanda panduan pengunjung yang sudah dilihat, pilihan tema tamu, dan antrean sinkron setoran milik akun yang sedang masuk; penanda itu bukan data akun dan dapat dihapus lewat pengaturan peramban. Analitik tidak dimuat di halaman masuk, daftar, lupa kata sandi, dan reset kata sandi. Pengguna dapat membatasi cookie dan penanda analitik melalui
              pengaturan perambannya. Memblokir cookie sesi dapat membuat
              pengguna tidak dapat tetap masuk ke akunnya.
            </p>
          </section>

          <section style={gaya.bagian}>
            <h2 style={gaya.subjudul}>Tempat penyimpanan dan penerima data</h2>
            <ul style={gaya.daftar}>
              <li>Neon: basis data utama dan Neon Auth untuk akun/sesi.</li>
              <li>Backblaze B2: foto profil, foto laporan, dan foto bukti kader privat.</li>
              <li>Vercel: hosting, Vercel Analytics, dan Vercel Blob untuk dokumen publik serta kemungkinan foto laporan lama.</li>
              <li>Google: masuk Google, Spreadsheet/Apps Script, Google Form/Drive, Google Analytics 4, dan YouTube.</li>
              <li>Cloudflare Turnstile: verifikasi anti-bot masuk/daftar.</li>
              <li>QzRouter dan, bila diatur serta diperlukan, 100milionseek: jawaban Tanya Magi.</li>
              <li>Google Drive tujuan cadangan/arsip: berkas cadangan basis data dan arsip Excel yang diunduh pekerjaan terjadwal di luar kode situs.</li>
            </ul>
            <p style={gaya.teks}>
              Cadangan basis data memuat hampir semua tabel aplikasi dan data
              akun yang aman diekspor, termasuk profil, laporan, progres
              game, dan catatan aktivitas. Tabel sesi, verifikasi, dan akun
              kredensial Neon Auth tidak ikut, dan kolom berbau kata
              sandi/token/hash pada tabel pengguna disaring. Berkas cadangan
              tetap harus diperlakukan sebagai berkas rahasia. Arsip Excel
              bulanan berisi setoran per tanggal/kelas tanpa nama murid;
              arsip tahunan berisi daftar kelas, rekap sampah, dan peringkat
              akhir yang dapat memuat nama, kelas, dan skor papan lama.
            </p>
            <p style={gaya.teks}>
              Situs tidak menjual data pribadi. Data dibagikan kepada
              penyedia di atas untuk menjalankan fitur, atau bila diwajibkan
              hukum/permintaan resmi yang sah. Akses pengelola teknis ke
              basis data, penyimpanan berkas, hosting, Spreadsheet, dan
              berkas cadangan dibatasi kepada orang yang ditunjuk sekolah
              untuk mengelola situs ini.
            </p>
          </section>

          <section style={gaya.bagian}>
            <h2 style={gaya.subjudul}>Siapa yang dapat melihat data</h2>
            <p style={gaya.teks}>
              Pengunjung publik dapat melihat konten dan dokumen yang
              diterbitkan. Pengguna masuk dapat melihat profil, laporan,
              notifikasi, dan progres gamenya sendiri. Petugas melihat data
              sesuai tugasnya, termasuk laporan yang ditugaskan kepadanya.
              Admin mengelola akun, kelas, setoran, semua laporan, dokumen,
              konten, peringkat, diagnostik, arsip, dan pengaturan.
              Pengelola teknis dengan akses Neon, B2, Vercel, Google, atau
              berkas cadangan dapat melihat data sesuai akses layanan
              tersebut, sehingga akses harus dibatasi kepada orang yang
              ditunjuk.
            </p>
          </section>

          <section style={gaya.bagian}>
            <h2 style={gaya.subjudul}>Berapa lama data disimpan</h2>
            <p style={gaya.teks}>
              Akun dan profil disimpan selama akun aktif. Sesudah siswa
              lulus atau keluar dari sekolah, data akunnya disimpan paling
              lama 12 bulan, lalu dianonimkan: nama, email, foto, dan
              penanda identitas lain dihapus atau diganti, sedangkan data
              program yang sudah berbentuk gabungan antarkelas dapat
              dipertahankan untuk riwayat Adiwiyata. Pada pergantian tahun
              ajaran, kelas XI naik menjadi XII, kelas X dan XII lama
              diarsipkan, dan keterikatan kelas siswa X serta lulusan XII
              dikosongkan; lulusan sesudah itu masuk masa simpan 12 bulan
              di atas.
            </p>
            <p style={gaya.teks}>
              Data game mengikuti akun: progres, Koin Hijau, barang, dan
              penampilan tokoh disimpan selama akun aktif dan ikut
              terhapus atau teranonimkan bersama akun, bukan direset tiap
              tahun ajaran.
            </p>
            <p style={gaya.teks}>
              Foto laporan dihapus paling lama 12 bulan sesudah laporan
              selesai. Foto yang sudah terunggah tetapi tidak terhubung ke
              laporan atau bukti apa pun (foto yatim) dihapus paling lama
              30 hari sesudah diunggah. Isi laporan dan komentar dapat
              dipertahankan lebih lama sebagai catatan program, dan
              dianonimkan bersama akun pelapornya.
            </p>
            <p style={gaya.teks}>
              Setoran sampah tetap menjadi riwayat program di basis data,
              Spreadsheet, dan arsip Excel dalam bentuk data per tanggal
              dan kelas. Laporan kinerja kader tetap berada di Google
              Form/Drive pemilik form sampai dibersihkan pengelola. Arsip
              peringkat lama dapat dipertahankan sebagai riwayat, dan nama
              pada arsip itu ikut dianonimkan bersama akunnya. Catatan
              aktivitas dan baris batas laju dibersihkan berkala oleh
              pengelola.
            </p>
          </section>

          <section style={gaya.bagian}>
            <h2 style={gaya.subjudul}>Pilihan dan hak pengguna</h2>
            <p style={gaya.teks}>
              Pengguna dapat mengubah nama tampilan, kelas/nomor absen sesuai
              jenis pengguna, tema, dan foto profil/avatar; memilih laporan
              anonim dengan batasan di atas; menyembunyikan nama panggilan
              game di Peringkat Kampanye; dan memilih tampil sebagai inisial
              pada papan peringkat lama. Pengguna juga dapat meminta bantuan
              admin/sekolah untuk memeriksa, memperbaiki, atau menghapus data
              yang tidak dapat diubah sendiri.
            </p>
            <p style={gaya.teks}>
              Penghapusan akun dapat diminta sendiri oleh pemilik akun
              maupun melalui admin sekolah, dengan tenggang 30 hari
              sebelum penghapusan permanen. Selama tenggang itu permintaan
              dapat dibatalkan oleh pemilik akun; sesudah tenggang lewat,
              akun, profil, foto profil, dan data game dihapus, sedangkan
              catatan program yang masih diperlukan dipertahankan dalam
              bentuk anonim atau gabungan. Pemilik akun yang sudah masuk
              dapat mengajukan atau membatalkan permintaan itu di{' '}
              <Link style={gaya.tautan} href="/akun/hapus">
                halaman Hapus Akun
              </Link>
              . Permintaan memeriksa,
              memperbaiki, membatasi, atau menghapus data lain dikirim ke
              email resmi sekolah atau melalui admin, dan sekolah dapat
              meminta verifikasi identitas secukupnya sebelum memprosesnya
              agar data tidak diubah atau dihapus atas permintaan orang
              lain.
            </p>
            <p style={gaya.teks}>
              Penghapusan dari basis data utama tidak otomatis menghapus
              salinan di Spreadsheet, Google Form/Drive, berkas cadangan,
              arsip Excel, atau ekspor yang sudah diunduh petugas
              berwenang. Untuk salinan yang dikendalikan sekolah, pengelola
              berusaha menghapus atau menganonimkan data pribadi yang sama
              mengikuti permintaan penghapusan; salinan yang sudah berada
              di luar kendali sekolah tidak dapat ditarik kembali.
            </p>
          </section>

          <section style={gaya.bagian}>
            <h2 style={gaya.subjudul}>Keamanan dan kehati-hatian</h2>
            <p style={gaya.teks}>
              Situs memakai masuk akun, pemeriksaan peran, batas laju,
              Turnstile, penyimpanan foto privat dengan pemeriksaan izin,
              dan pemeriksaan jenis berkas unggahan. Tidak ada sistem yang
              dapat dijanjikan bebas risiko. Jaga kata sandi dan akun
              Google/email, jangan bagikan kode verifikasi, dan berhati-hati
              menulis atau memotret data pribadi. Foto dapat memuat wajah,
              nama pada seragam/papan, lokasi, atau keterangan lain yang
              terlihat.
            </p>
            <p style={gaya.teks}>
              Dugaan kebocoran data atau penyalahgunaan akun dilaporkan ke
              email resmi sekolah di atas. Perubahan kebijakan ini
              diumumkan pada halaman ini beserta tanggal berlakunya yang
              baru.
            </p>
            <p style={gaya.teks}>
              <Link style={gaya.tautan} href="/portal">
                Kembali ke portal Adiwiyata
              </Link>
            </p>
          </section>
        </article>
      </div>
    </main>
  )
}
