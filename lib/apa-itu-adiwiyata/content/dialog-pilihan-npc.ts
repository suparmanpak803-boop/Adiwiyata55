// Pilihan dialog NPC ala visual novel. Di akhir obrolan, NPC penting
// mengajukan satu pertanyaan dan pemain memilih jawabannya. Tiap jawaban
// dibalas NPC dengan kalimat yang berbeda dan menambah kedekatan
// (save.dekatNpc). Jawaban yang paling nyambung memberi kedekatan 2,
// sisanya 1. Tidak ada jawaban yang salah dan tidak ada yang mengunci
// misi. Pilihan tersimpan di save.pilihanNpc; mengganti jawaban boleh,
// tapi kedekatan hanya dihitung sekali per NPC.
//
// Nada tiap NPC mengikuti karakternya: Ibu hangat, Magi ceria, Pak
// Plastik usil tapi sedang berubah, guru dan petugas lebih tenang,
// teman sebaya santai.

export interface OpsiDialogNpc {
  id: string
  /** Jawaban pemain (teks tombol). */
  teks: string
  /** Balasan NPC setelah jawaban ini dipilih. */
  balasan: string
  dekat: 1 | 2
}

export interface PilihanDialogNpc {
  pertanyaan: string
  opsi: [OpsiDialogNpc, OpsiDialogNpc, OpsiDialogNpc]
}

export const PILIHAN_DIALOG_NPC: Record<string, PilihanDialogNpc> = {
  ibu: {
    pertanyaan: 'Bekalmu sudah masuk tas? Tumblernya juga?',
    opsi: [
      {
        id: 'sudah-bu',
        teks: 'Sudah, Bu. Dua-duanya.',
        balasan: 'Pintar. Ibu tidak perlu khawatir kamu jajan minuman kemasan lagi.',
        dekat: 2,
      },
      {
        id: 'tumbler-saja',
        teks: 'Tumbler sudah. Bekalnya ketinggalan di meja.',
        balasan: 'Ambil dulu sana. Ibu tunggu, jangan lari-lari di tangga.',
        dekat: 1,
      },
      {
        id: 'nanti-saja',
        teks: 'Nanti saja, Bu, masih pagi.',
        balasan: 'Nanti itu biasanya jadi lupa. Ambil sekarang, Ibu temani sampai pintu.',
        dekat: 1,
      },
    ],
  },
  magi: {
    pertanyaan: 'Kamu pernah jijik lihat aku makan sisa nasi?',
    opsi: [
      {
        id: 'tidak-magi',
        teks: 'Tidak. Kamu kan lagi kerja.',
        balasan: 'Hehe, kerja. Aku suka kata itu. Sisa makanan masuk, pupuk keluar.',
        dekat: 2,
      },
      {
        id: 'dulu-iya',
        teks: 'Dulu iya. Sekarang biasa saja.',
        balasan: 'Tidak apa-apa, banyak yang begitu awalnya. Lama-lama malah pada nengok kotaknya.',
        dekat: 1,
      },
      {
        id: 'sedikit',
        teks: 'Sedikit. Tapi aku tahan.',
        balasan: 'Berani juga kamu. Nanti kalau panen, kamu yang pertama aku kasih tahu.',
        dekat: 1,
      },
    ],
  },
  'pak-plastik': {
    pertanyaan: 'Menurutmu aku ini masih bisa berubah, tidak?',
    opsi: [
      {
        id: 'bisa-pak',
        teks: 'Bisa. Buktinya botolmu sudah masuk bak yang benar.',
        balasan: 'Hehe. Kamu ingat saja hal kecil begitu. Ya sudah, aku coba terus.',
        dekat: 2,
      },
      {
        id: 'pelan-pelan',
        teks: 'Pelan-pelan saja, Pak. Tidak usah buru-buru.',
        balasan: 'Pelan-pelan ya. Dulu aku berhenti karena merasa sendirian. Sekarang ada yang nemenin.',
        dekat: 2,
      },
      {
        id: 'terserah-bapak',
        teks: 'Terserah Bapak saja.',
        balasan: 'Jawaban aman. Tapi aku tahu kamu sebenarnya berharap aku berubah.',
        dekat: 1,
      },
    ],
  },
  'kang-kantin': {
    pertanyaan: 'Kamu lihat tidak, bak di kantin sekarang lebih rapi?',
    opsi: [
      {
        id: 'lihat-kang',
        teks: 'Lihat. Antrean pilahnya juga lebih cepat.',
        balasan: 'Nah itu. Dulu orang main lempar saja. Sekarang pada mikir dulu sebelum buang.',
        dekat: 2,
      },
      {
        id: 'masih-ada-salah',
        teks: 'Masih ada yang salah bak, Kang.',
        balasan: 'Iya, masih ada. Tapi jauh berkurang. Kamu bantu ingatkan temanmu ya.',
        dekat: 1,
      },
      {
        id: 'tidak-perhatikan',
        teks: 'Tidak terlalu kuperhatikan.',
        balasan: 'Coba perhatikan besok. Bedanya kelihatan kok, apalagi bak hijau.',
        dekat: 1,
      },
    ],
  },
  'pak-kebun': {
    pertanyaan: 'Tanaman cabai di bedengan itu, kamu tahu siapa yang menyiram pagi ini?',
    opsi: [
      {
        id: 'saya-pak',
        teks: 'Saya, Pak. Sebelum masuk kelas.',
        balasan: 'Pantas daunnya segar. Bapak kira hujan semalam. Terima kasih ya, nak.',
        dekat: 2,
      },
      {
        id: 'tidak-tahu',
        teks: 'Tidak tahu, Pak. Bukan saya.',
        balasan: 'Berarti ada yang diam-diam peduli. Bagus itu, kebun ini memang butuh banyak tangan.',
        dekat: 1,
      },
      {
        id: 'hujan',
        teks: 'Hujan semalam mungkin, Pak.',
        balasan: 'Hujan memang turun, tapi tanahnya basah merata. Ada yang menyiram, Bapak yakin.',
        dekat: 1,
      },
    ],
  },
  'mbak-rani': {
    pertanyaan: 'Keran di dekat toilet itu masih menetes tidak?',
    opsi: [
      {
        id: 'sudah-kututup',
        teks: 'Sudah kututup rapat kemarin, Mbak.',
        balasan: 'Serius? Pantas ember di bawahnya kering. Makasih ya, itu hemat banyak air.',
        dekat: 2,
      },
      {
        id: 'masih-mbak',
        teks: 'Masih, Mbak. Pelan sekali tetesnya.',
        balasan: 'Pelan-pelan juga jadi ember. Nanti aku cek lagi, mungkin karetnya sudah aus.',
        dekat: 1,
      },
      {
        id: 'belum-lihat',
        teks: 'Belum kulihat lagi, Mbak.',
        balasan: 'Kalau lewat sana, tolong tengok sebentar. Kabari aku kalau masih menetes.',
        dekat: 1,
      },
    ],
  },
  'bu-sari': {
    pertanyaan: 'Kamu masih ingat kenapa kamu mau mulai duluan waktu itu?',
    opsi: [
      {
        id: 'capek-diam',
        teks: 'Capek diam saja, Bu. Rasanya tidak enak.',
        balasan: 'Ibu paham. Dan lihat sekarang, teman-temanmu ikut bergerak karena kamu mulai.',
        dekat: 2,
      },
      {
        id: 'disuruh-magi',
        teks: 'Magi yang menyuruh, Bu.',
        balasan: 'Magi memang pandai membujuk. Tapi yang melangkah tetap kamu sendiri.',
        dekat: 1,
      },
      {
        id: 'tidak-ingat',
        teks: 'Tidak ingat lagi, Bu. Jalan saja.',
        balasan: 'Kadang memang begitu. Yang penting kamu tidak berhenti di tengah.',
        dekat: 1,
      },
    ],
  },
  dimas: {
    pertanyaan: 'Tumblerku ketinggalan lagi. Pinjam punyamu boleh?',
    opsi: [
      {
        id: 'boleh-isi',
        teks: 'Boleh, isi di dispenser saja.',
        balasan: 'Makasih. Besok aku taruh tumblerku di dekat sepatu, biar tidak lupa lagi.',
        dekat: 2,
      },
      {
        id: 'beli-saja',
        teks: 'Beli air kemasan sekali ini saja.',
        balasan: 'Sekali ini saja ya. Botolnya nanti kubawa pulang, tidak kubuang sembarangan.',
        dekat: 1,
      },
      {
        id: 'tidak-boleh',
        teks: 'Tidak boleh, nanti kamu lupa terus.',
        balasan: 'Kejam juga kamu. Tapi ada benarnya sih. Ya sudah, aku minum di keran air minum.',
        dekat: 1,
      },
    ],
  },
  sinta: {
    pertanyaan: 'Bungkus berminyak itu masuk Residu, kan? Aku masih suka ragu.',
    opsi: [
      {
        id: 'betul-sinta',
        teks: 'Betul. Yang berminyak masuk Residu.',
        balasan: 'Oke, sekarang aku yakin. Kemarin aku hampir masukkan ke bak hijau, untung ingat Magi.',
        dekat: 2,
      },
      {
        id: 'tanya-kang',
        teks: 'Tanya Kang Kantin saja biar pasti.',
        balasan: 'Iya juga ya. Dia yang paling hafal isi bak di kantin.',
        dekat: 1,
      },
      {
        id: 'organik-mungkin',
        teks: 'Organik mungkin? Kan dari makanan.',
        balasan: 'Hmm, kata Kang Kantin sih bukan. Minyaknya yang bikin maggot sakit.',
        dekat: 1,
      },
    ],
  },
  'npc-tangkap-sampah': {
    pertanyaan: 'Main Tangkap Sampah lagi? Skor terakhirmu lumayan, lho.',
    opsi: [
      {
        id: 'gas-yoga',
        teks: 'Gas. Kali ini aku kejar rekor.',
        balasan: 'Nah, semangat itu yang aku suka. Ingat, sampah nyasar jangan ditangkap.',
        dekat: 2,
      },
      {
        id: 'istirahat-dulu',
        teks: 'Istirahat dulu, Kak. Tanganku pegal.',
        balasan: 'Santai saja. Arena ini tidak ke mana-mana, aku juga tetap di sini.',
        dekat: 1,
      },
      {
        id: 'tips-dulu',
        teks: 'Kasih tips dulu dong, Kak.',
        balasan: 'Tangkap beruntun tanpa putus. Skornya naik lebih cepat daripada yang kamu kira.',
        dekat: 1,
      },
    ],
  },
  'npc-kuis': {
    pertanyaan: 'Soal kuis kemarin ada yang bikin kamu mikir lama tidak?',
    opsi: [
      {
        id: 'soal-b3',
        teks: 'Soal B3. Aku hampir salah jawab.',
        balasan: 'Banyak yang terkecoh di situ. Baterai dan lampu neon memang pasangan yang tricky.',
        dekat: 2,
      },
      {
        id: 'gampang-semua',
        teks: 'Gampang semua, Kak.',
        balasan: 'Percaya diri sekali. Nanti kubuatkan soal yang lebih susah khusus buat kamu.',
        dekat: 1,
      },
      {
        id: 'lupa-kak',
        teks: 'Lupa, Kak. Sudah lewat.',
        balasan: 'Main lagi saja kalau begitu. Rekormu masih bisa dikalahkan.',
        dekat: 1,
      },
    ],
  },
  'npc-trashketball': {
    pertanyaan: 'Lemparan dari garis Jauh kemarin masuk tidak?',
    opsi: [
      {
        id: 'masuk-bimo',
        teks: 'Masuk, Kak. Sekali doang tapi.',
        balasan: 'Sekali itu cukup buat sombong seminggu. Latihan lagi yuk, biar jadi dua kali.',
        dekat: 2,
      },
      {
        id: 'nyaris',
        teks: 'Nyaris. Kena pinggir baknya.',
        balasan: 'Pinggir itu tanda sudah dekat. Seret bolanya sedikit lebih pelan lain kali.',
        dekat: 1,
      },
      {
        id: 'main-aman',
        teks: 'Aku main aman dari garis Dekat.',
        balasan: 'Pilihan bijak. Poin kecil yang pasti masuk lebih baik daripada gaya tapi meleset.',
        dekat: 1,
      },
    ],
  },
  'npc-bank-sampah': {
    pertanyaan: 'Botol yang kamu setor kemarin sudah bersih semua?',
    opsi: [
      {
        id: 'sudah-dibilas',
        teks: 'Sudah kubilas sebelum disetor.',
        balasan: 'Bagus. Botol bersih harganya lebih baik dan tidak bikin gudang bau.',
        dekat: 2,
      },
      {
        id: 'sebagian',
        teks: 'Sebagian masih ada sisa minumannya.',
        balasan: 'Lain kali bilas dulu ya. Sedikit usaha, tapi bedanya terasa di timbangan.',
        dekat: 1,
      },
      {
        id: 'tidak-tahu',
        teks: 'Tidak tahu, langsung kusetor saja.',
        balasan: 'Cek dulu sebelum setor. Yang kotor biasanya ditolak atau dihargai murah.',
        dekat: 1,
      },
    ],
  },
  'npc-lingkungan-sehat': {
    pertanyaan: 'Genangan di dekat selokan itu sudah kering belum?',
    opsi: [
      {
        id: 'sudah-kering',
        teks: 'Sudah. Kemarin kubantu bersihkan daunnya.',
        balasan: 'Pantas airnya jalan lagi. Nyamuk jadi tidak punya tempat bertelur di situ.',
        dekat: 2,
      },
      {
        id: 'masih-ada',
        teks: 'Masih ada sedikit, Kak.',
        balasan: 'Sedikit juga cukup buat nyamuk. Nanti kita bersihkan bareng sepulang sekolah.',
        dekat: 1,
      },
      {
        id: 'belum-cek',
        teks: 'Belum kucek lagi.',
        balasan: 'Tolong cek kalau lewat ya. Genangan kecil sering luput dari perhatian.',
        dekat: 1,
      },
    ],
  },
  'npc-edu-lingkungan': {
    pertanyaan: 'Poster pilah sampah di mading itu kamu yang buat?',
    opsi: [
      {
        id: 'iya-kak',
        teks: 'Iya, Kak. Gambar baknya kubuat besar-besar.',
        balasan: 'Pantas adik kelas pada berhenti membaca. Warna baknya jelas sekali.',
        dekat: 2,
      },
      {
        id: 'bareng-teman',
        teks: 'Bareng teman sekelas, Kak.',
        balasan: 'Kerja bareng memang hasilnya beda. Sampaikan terima kasihku ke temanmu.',
        dekat: 1,
      },
      {
        id: 'bukan-saya',
        teks: 'Bukan saya, Kak.',
        balasan: 'Oh, kukira kamu. Gayanya mirip gambar di tasmu soalnya.',
        dekat: 1,
      },
    ],
  },
  'npc-inovasi-hijau': {
    pertanyaan: 'Eco enzyme buatan kelasmu sudah jadi belum?',
    opsi: [
      {
        id: 'sudah-jadi',
        teks: 'Sudah, Kak. Baunya seperti jeruk.',
        balasan: 'Itu tanda berhasil. Yang gagal biasanya bau busuk, bukan bau jeruk.',
        dekat: 2,
      },
      {
        id: 'masih-fermentasi',
        teks: 'Masih fermentasi, belum boleh dibuka.',
        balasan: 'Sabar ya. Dibuka terlalu cepat bisa meletup, aku pernah mengalaminya.',
        dekat: 1,
      },
      {
        id: 'gagal-kak',
        teks: 'Gagal, Kak. Baunya tidak enak.',
        balasan: 'Tidak apa-apa, percobaan pertama memang sering begitu. Coba lagi, gulanya jangan pelit.',
        dekat: 1,
      },
    ],
  },
  'npc-kantin-hijau': {
    pertanyaan: 'Menu kantin hari ini, kamu bawa lunch box atau jajan?',
    opsi: [
      {
        id: 'lunch-box',
        teks: 'Bawa lunch box dari rumah.',
        balasan: 'Enak dan tidak ada bungkus yang dibuang. Ibu kamu pasti senang bekalnya habis.',
        dekat: 2,
      },
      {
        id: 'jajan-sedikit',
        teks: 'Jajan sedikit, bungkusnya kupilah.',
        balasan: 'Boleh saja jajan. Yang penting bungkusnya tidak berakhir di bak yang salah.',
        dekat: 1,
      },
      {
        id: 'belum-makan',
        teks: 'Belum makan, nanti saja.',
        balasan: 'Jangan ditunda terlalu lama. Perut kosong bikin susah konsentrasi di kelas.',
        dekat: 1,
      },
    ],
  },
  'npc-data-hijau': {
    pertanyaan: 'Data sampah kelasmu minggu ini sudah kamu catat?',
    opsi: [
      {
        id: 'sudah-kak',
        teks: 'Sudah. Organiknya turun minggu ini.',
        balasan: 'Turun itu bagus, artinya bekal dari rumah makin banyak. Catatanmu rapi sekali.',
        dekat: 2,
      },
      {
        id: 'belum-sempat',
        teks: 'Belum sempat, Kak.',
        balasan: 'Catat hari ini juga masih bisa. Data yang bolong bikin grafiknya susah dibaca.',
        dekat: 1,
      },
      {
        id: 'catatan-hilang',
        teks: 'Catatanku hilang, Kak.',
        balasan: 'Aduh. Mulai lagi dari minggu ini saja, tidak usah mengarang angka yang lama.',
        dekat: 1,
      },
    ],
  },
  'npc-eco-communication': {
    pertanyaan: 'Kamu berani tidak, mengajak kelas sebelah ikut pilah sampah?',
    opsi: [
      {
        id: 'berani-kak',
        teks: 'Berani. Mulai dari teman sebangkuku dulu.',
        balasan: 'Itu cara yang benar. Satu orang dulu, nanti yang lain ikut sendiri.',
        dekat: 2,
      },
      {
        id: 'malu-kak',
        teks: 'Masih malu, Kak.',
        balasan: 'Wajar. Aku dulu juga begitu. Mulai dari ngobrol biasa saja, jangan langsung ceramah.',
        dekat: 1,
      },
      {
        id: 'mereka-sudah',
        teks: 'Mereka sudah pilah sendiri kok.',
        balasan: 'Serius? Berarti kebiasaannya sudah menyebar. Kamu pasti ikut andil di situ.',
        dekat: 1,
      },
    ],
  },
  'npc-jejaring-hijau': {
    pertanyaan: 'Sekolah sebelah mengajak tukar bibit. Menurutmu bagaimana?',
    opsi: [
      {
        id: 'setuju-kak',
        teks: 'Setuju. Bibit cabai kita lagi banyak.',
        balasan: 'Pas sekali. Mereka punya bibit tomat yang kita belum punya.',
        dekat: 2,
      },
      {
        id: 'tanya-pak-kebun',
        teks: 'Tanya Pak Kebun dulu, Kak.',
        balasan: 'Bijak. Beliau yang tahu bibit mana yang siap pindah tangan.',
        dekat: 1,
      },
      {
        id: 'nanti-dulu',
        teks: 'Nanti dulu, kebun kita belum rapi.',
        balasan: 'Tidak harus sempurna dulu kok. Tapi kalau memang belum siap, tidak apa-apa.',
        dekat: 1,
      },
    ],
  },
}

/** Label kedekatan dari total poin seorang NPC. */
export function labelDekat(poin: number): string {
  if (poin >= 2) return 'Akrab'
  if (poin >= 1) return 'Mulai akrab'
  return 'Baru kenal'
}
