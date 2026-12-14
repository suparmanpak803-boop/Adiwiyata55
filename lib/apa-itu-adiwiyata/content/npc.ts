// Dialog NPC mode "Jelajah". Nada santai seperti dialog bab: Magi ramah,
// Pak Plastik lucu dan sedang berubah, yang lain hangat dan membantu.
// Tidak menggurui, tidak mengarang angka pasti atas nama sekolah.
import { CHAPTER_ORDER } from '../chapters'
import { DIALOG_MAGI_PAK_PLASTIK, DIALOG_PAK_PLASTIK } from './cerita'
import { DIALOG_TUGAS } from './tugas'
import { TUGAS } from '../tugas'
import type { CampaignSave, PakPlastikStatus, TugasKaderId } from '../types'

export interface DialogNpc {
  sapaan: string
  baris: string[]
  tips?: string
}

// Dialog NPC pemberi Misi Kader, dipetakan dari DIALOG_TUGAS (content/tugas.ts)
// lewat TUGAS (npcId per misi) supaya isinya tidak disalin ke mana-mana.
// content/tugas.ts hanya mengimpor tipe DialogNpc dari file ini, jadi tidak
// ada siklus impor runtime.
const DIALOG_TUGAS_NPC: Record<string, DialogNpc> = Object.fromEntries(
  (Object.keys(TUGAS) as TugasKaderId[]).map((tugasId) => [TUGAS[tugasId].npcId, DIALOG_TUGAS[tugasId]]),
)

export const DIALOG_NPC: Record<string, DialogNpc> = {
  magi: {
    sapaan: 'Hai! Aku Magi, larva maggot yang tinggal di Pos Maggot.',
    baris: [
      'Aku makan sisa nasi dan sayur dari kantin. Yang berminyak atau plastik bikin perutku rewel, jadi jangan dikasih itu ya.',
      'Kalau aku sehat, panenku bisa jadi pakan ikan dan pupuk buat kebun. Sisa makanan jadi kehidupan, itu tugasku.',
      'Kotakku harus pas: tidak terlalu basah, tidak terlalu panas, dan tidak bau. Kalau aku sampai sakit, tolong jangan buang aku.',
    ],
    tips: 'Sisa sayur dan buah yang bersih adalah pakan maggot paling bagus.',
  },
  'pak-plastik': {
    sapaan: 'Hehehe, aku Pak Plastik! Ketemu lagi, ya?',
    baris: [
      'Dulu aku yang mengusulkan bank sampah, tapi tidak ada yang ikut. Programnya mati, dan sejak itu aku pikir peduli itu sia-sia.',
      'Botolku itu sebenarnya masih berguna kalau dibersihkan dan dipilah ke bak yang benar.',
      'Kamu sudah main Tas Pagi? Isi tasmu dengan barang yang bisa dipakai ulang, biar aku tidak nambah-nambah.',
    ],
    tips: 'Botol plastik bersih masuk bak Anorganik, bukan bak Organik.',
  },
  'kang-kantin': {
    sapaan: 'Selamat datang di kantin! Makan dulu, pilah belakangan juga boleh.',
    baris: [
      'Di sini aturannya: sisa makanan ke bak Organik, botol bersih ke bak Anorganik, kardus dan koran ke bak Kertas.',
      'Bungkus berminyak jangan masuk bak hijau, nanti maggot-nya Magi bisa sakit.',
      'Kalau bingung, lihat baknya: warnanya beda-beda, tinggal ikuti saja.',
    ],
    tips: 'Kertas basah dan masker masuk bak Residu, bukan bak Anorganik.',
  },
  'pak-kebun': {
    sapaan: 'Halo, nak. Kebunnya lagi bagus-bagusnya ini.',
    baris: [
      'Kompos itu seperti masak: lapis cokelat, lapis hijau, diaduk, ditunggu. Tidak bisa diburu-buru.',
      'Kasgot dari maggot itu pupuk yang bagus. Tanaman di sini tumbuh karena itu.',
      'Cabai dan kangkung ini nanti kembali ke kantin. Begitu terus putarannya.',
    ],
    tips: 'Kompos yang bau biasanya kurang udara, aduk dan tambah bahan kering.',
  },
  'mbak-rani': {
    sapaan: 'Hai! Aku Mbak Rani, yang jagain air dan listrik sekolah.',
    baris: [
      'Keran menetes itu kelihatannya sepele, tapi setetes demi setetes bisa jadi ember penuh sehari.',
      'Lubang biopori bikin air hujan meresap ke tanah, jadi halaman tidak gampang banjir.',
      'Panel surya di sana itu yang bikin sebagian lampu sekolah menyala dari matahari.',
    ],
    tips: 'Lampu di kelas kosong dan AC terlalu dingin itu boros yang paling sering ketemu.',
  },
  'bu-sari': {
    sapaan: 'Selamat pagi, Nak. Ibu Sari, guru di sini.',
    baris: [
      'Tim Adiwiyata itu bukan datang untuk menakut-nakuti. Mereka datang melihat kebiasaan baik yang sudah jalan.',
      'Tim penilai menilai kebiasaan sehari-hari, bukan sekali bersih-bersih. Kamu sudah mulai duluan. Teruskan saja.',
      'Ibu bangga sama kalian yang mau belajar dari bab pertama sampai sekarang.',
    ],
    tips: 'Sekolah Adiwiyata itu soal kebiasaan sehari-hari.',
  },
  dimas: {
    sapaan: 'Eh, hai! Aku Dimas, kelas sebelah.',
    baris: [
      'Aku baru mulai bawa tumbler minggu ini, gara-gara lihat kamu bawa terus. Ternyata hemat juga, tidak beli minuman kemasan tiap hari.',
      'Tadi aku lihat Pak Plastik jalan-jalan di dekat gerbang. Dia lucu sih, tapi suka iseng.',
      'Kamu sudah sampai bab berapa? Aku masih belajar memilah, susah-susah gampang.',
    ],
    tips: 'Lunch box dari rumah itu lebih enak daripada jajan bungkus styrofoam.',
  },
  sinta: {
    sapaan: 'Hai! Aku Sinta, biasa jajan di kantin.',
    baris: [
      'Aku bawa tas kain ke mana-mana sekarang, gara-gara lihat tasmu. Muat banyak dan tidak gampang sobek.',
      'Kadang aku masih bingung bedain Residu dan Anorganik. Bungkus berminyak itu Residu, kan?',
      'Eh, iya kan? Kalau ragu, tanya Kang Kantin saja, dia tahu semua.',
    ],
    tips: 'Sedotan plastik sekali pakai itu gampang banget diganti: bawa sedotan sendiri atau minum langsung.',
  },
  // Penjaga dua game arkade di dunia.
  // Catatan B6: baris dan tips Kak Yoga di bawah diubah agar cocok dengan
  // mekanik Tangkap Sampah (tidak ada lemparan; poin beruntun naik).
  // Audio dialog untuk baris/tips yang berubah perlu dibuat ulang agar
  // suara sama persis dengan teksnya.
  'npc-tangkap-sampah': {
    sapaan: 'Halo, aku Kak Yoga!',
    baris: [
      'Ini arena Tangkap Sampah. Sampah berjatuhan dari langit — geser keranjangmu untuk menangkap jenis sampah yang diminta di keranjang.',
      'Satu menit, tiga nyawa. Tangkap beruntun biar skor makin besar.',
      'Hati-hati, ada sampah nyasar yang bukan sampah sekolah. Yang itu jangan ditangkap!',
    ],
    tips: 'Ingat lima bak kita: Organik, Anorganik, Kertas, Residu, dan B3. Tangkapan yang benar mulai sepuluh poin, dan tangkapan beruntun menaikkannya sampai dua puluh poin.',
  },
  'npc-kuis': {
    sapaan: 'Kak Dara di sini!',
    baris: [
      'Aku penjaga Kuis Adiwiyata. Di sini kita uji seberapa jauh kamu kenal sekolah hijau ini.',
      'Dua belas soal, dua puluh detik per soal. Jawab yang benar, kumpulkan Koin Hijau.',
      'Tenang, salah jawab juga tidak apa-apa. Setiap soal ada penjelasannya, jadi main sambil belajar.',
    ],
    tips: 'Kamu bisa main kuis berkali-kali. Rekor terbaikmu tersimpan, jadi coba kalahkan skor sendiri!',
  },
  // Penjaga game arkade ketiga di dunia.
  // Catatan B6: baris dan tips Kak Bimo di bawah diubah agar cocok dengan
  // mekanik Trashketball (yang dilempar sampah ronde itu dengan cara
  // ketapel, bukan bola kertas). Audio dialog untuk baris/tips yang
  // berubah perlu dibuat ulang agar suara sama persis dengan teksnya.
  'npc-trashketball': {
    sapaan: 'Halo, aku Kak Bimo!',
    baris: [
      'Ini lapangan Trashketball. Jawab dulu sampah itu masuk bak apa, baru lempar sampahnya ke bak itu.',
      'Sepuluh ronde. Jawaban benar sepuluh poin, lemparan masuk tambah sepuluh, dua puluh, atau tiga puluh — makin jauh garisnya, makin besar.',
      'Seret sampahnya ke belakang, lepas untuk melempar. Titik-titiknya menunjukkan arah lemparanmu.',
    ],
    tips: 'Garis Jauh memang menggoda, tapi sampah yang masuk dari Dekat tetap sepuluh poin. Pilih yang paling kamu yakin.',
  },
  // Pemberi Misi Kader (dialog dari DIALOG_TUGAS, lihat atas).
  ...DIALOG_TUGAS_NPC,
}

/**
 * Sapaan yang berubah mengikuti progres (R7, Gelombang 3) — relatedness
 * tanpa multiplayer. Menggantikan sapaan statis DIALOG_NPC hanya bila ada
 * varian progres untuk NPC itu; selain itu kembalikan null supaya pemanggil
 * memakai sapaan asli. Magi tetap menasehati maksimal 1 kalimat.
 * Memakai data progres yang sudah ada (misi utama selesai) — tanpa field
 * save baru. Pak Plastik tidak disentuh: sapaannya sudah berubah lewat
 * dialogDenganIngatan (status Cerita Bercabang).
 */
export function sapaanProgres(id: string, save: CampaignSave): string | null {
  const misiSelesai = CHAPTER_ORDER.filter((c) => save.chapters[c].done).length
  if (misiSelesai === 0) return null
  switch (id) {
    case 'magi':
      return misiSelesai >= 6
        ? 'Kamu benar-benar penjaga sekolah sekarang. Magi bangga!'
        : 'Hai lagi! Sekolah sudah lebih hijau sejak kamu datang.'
    case 'dimas':
      return misiSelesai >= 3
        ? 'Kamu sudah jauh! Aku masih belajar memilah, susah-susah gampang.'
        : 'Eh, kamu! Aku dengar kamu sudah menyelesaikan misi. Keren!'
    case 'bu-sari':
      return misiSelesai >= 6
        ? 'Selamat pagi, Pahlawan Adiwiyata. Ibu bangga sekali.'
        : 'Selamat pagi, Nak. Ibu dengar kabar baik tentangmu dari tim.'
    case 'kang-kantin':
      return 'Selamat datang lagi! Kantin makin rapi sejak kamu memilah.'
    case 'pak-kebun':
      return 'Halo lagi, nak. Kebunmu sudah mulai kelihatan hasilnya.'
    default:
      return null
  }
}

/**
 * Dialog NPC dengan ingatan alur Pak Plastik (Cerita Bercabang).
 * - id 'pak-plastik' + status bukan 'netral': sapaan + baris dari
 *   DIALOG_PAK_PLASTIK[status] (tips asli tetap dipakai).
 * - id 'magi' + status bukan 'netral': dialog Magi yang sudah ada ditambah
 *   baris DIALOG_MAGI_PAK_PLASTIK[status] (tips tetap).
 * - id lain, atau status 'netral': DIALOG_NPC[id] apa adanya.
 * Bila id tidak dikenal, kembalikan sapaan generik seperti fallback di jelajah.
 */
export function dialogDenganIngatan(id: string, pakPlastik: PakPlastikStatus): DialogNpc {
  const dasar = DIALOG_NPC[id]
  if (!dasar) return { sapaan: 'Halo!', baris: ['Senang bertemu denganmu!'] }
  if (pakPlastik === 'netral') return dasar
  if (id === 'pak-plastik') {
    return { ...DIALOG_PAK_PLASTIK[pakPlastik], tips: dasar.tips }
  }
  if (id === 'magi') {
    return { ...dasar, baris: [...dasar.baris, ...DIALOG_MAGI_PAK_PLASTIK[pakPlastik]] }
  }
  return dasar
}
