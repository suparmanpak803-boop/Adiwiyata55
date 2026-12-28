// Modul Limbah B3 (upgrade SMA nomor 4, 28 Des 2026).
// Konten publik aman-klien: materi generik, skenario, dan soal kuis
// TANPA kunci jawaban. Kunci ada di lib/modul-b3-server.ts yang hanya
// diimpor route API, jadi tidak ikut bundel peramban.
//
// Batas isi: materi lingkungan umum yang aman untuk siswa SMA.
// Bukan SOP sekolah dan bukan fakta khusus sekolah — tidak ada nama
// petugas, jadwal, atau lokasi bak khusus yang dikarang di sini.
// Halaman modul menandai jelas materi ini perlu disaring guru
// sebelum dipakai resmi. Prinsip keselamatan untuk siswa: kenali,
// jangan pegang sembarangan, jangan bongkar/bakar/buang ke saluran
// air, dan lapor guru atau petugas.
export type MateriB3 = {
  kunci: string
  nama: string
  contoh: string
  kenapa: string
  lakukan: string[]
  jangan: string[]
}

export const MATERI_B3: MateriB3[] = [
  {
    kunci: 'baterai',
    nama: 'Baterai bekas',
    contoh: 'Baterai AA/AAA, baterai kancing jam, baterai HP dan power bank yang sudah rusak atau kembung.',
    kenapa: 'Di dalam baterai ada bahan kimia dan logam yang bisa mencemari tanah dan air bila casing-nya rusak dan isinya bocor.',
    lakukan: [
      'Kumpulkan baterai bekas di wadah kering tertutup, terpisah dari sampah lain.',
      'Serahkan ke bak B3 atau titik pengumpulan limbah elektronik bila ada.',
      'Baterai kembung atau panas: jauhkan dari bahan mudah terbakar dan lapor guru atau petugas.',
    ],
    jangan: [
      'Jangan membuang baterai ke bak organik, anorganik, atau selokan.',
      'Jangan menusuk, membongkar, atau membakar baterai.',
      'Jangan mengecas baterai yang sudah kembung.',
    ],
  },
  {
    kunci: 'lampu',
    nama: 'Lampu bekas',
    contoh: 'Lampu neon (TL), lampu hemat energi (CFL), dan lampu LED yang sudah mati atau pecah.',
    kenapa: 'Lampu neon dan CFL mengandung sedikit uap merkuri. Bila pecah, serpihan dan uapnya tidak aman dihirup atau dipegang tangan kosong.',
    lakukan: [
      'Lampu mati yang utuh: bungkus agar tidak pecah, lalu serahkan ke bak B3 atau petugas.',
      'Lampu pecah di ruangan: jauhi area, buka jendela bila aman, dan lapor guru atau petugas.',
      'Serpihan dibersihkan petugas dengan alat, bukan tangan kosong.',
    ],
    jangan: [
      'Jangan menyapu serpihan lampu neon dengan tangan kosong.',
      'Jangan membuang lampu bekas ke bak residu atau anorganik.',
      'Jangan menghirup dekat-dekat area lampu neon yang baru pecah.',
    ],
  },
  {
    kunci: 'obat',
    nama: 'Obat kedaluwarsa',
    contoh: 'Tablet, sirup, salep, dan obat lain yang sudah lewat tanggal kedaluwarsa atau tidak dipakai lagi.',
    kenapa: 'Obat yang dibuang sembarangan bisa mencemari air dan tanah, dan bisa berbahaya bila ditemukan dan dipakai orang lain.',
    lakukan: [
      'Simpan obat kedaluwarsa terpisah dari obat yang masih dipakai, jauh dari jangkauan anak kecil.',
      'Kembalikan ke apotek atau fasilitas kesehatan yang menerima obat kedaluwarsa bila ada programnya.',
      'Bila tidak ada program pengembalian, tanyakan ke guru, petugas UKS, atau orang tua cara penyerahan yang aman di daerahmu.',
    ],
    jangan: [
      'Jangan membuang obat ke toilet, wastafel, atau selokan.',
      'Jangan memberikan obat kedaluwarsa ke orang lain.',
      'Jangan mencampur obat dengan sampah makanan.',
    ],
  },
  {
    kunci: 'oli',
    nama: 'Oli dan bahan kimia cair',
    contoh: 'Oli bekas kendaraan, sisa cat, tiner, dan cairan pembersih kuat.',
    kenapa: 'Satu tumpahan kecil oli bisa mencemari banyak air. Oli dan bahan kimia cair merusak tanah, saluran air, dan makhluk hidup di dalamnya.',
    lakukan: [
      'Oli bekas ditampung di wadah tertutup berlabel, tidak dicampur cairan lain.',
      'Serahkan oli bekas ke bengkel atau pengumpul yang menerima oli bekas.',
      'Tumpahan di sekolah: jauhi, jangan disiram ke selokan, dan lapor guru atau petugas.',
    ],
    jangan: [
      'Jangan menuang oli atau sisa cat ke selokan, tanah, atau bak sampah biasa.',
      'Jangan membakar oli bekas.',
      'Jangan memindahkan bahan kimia ke botol minuman tanpa label.',
    ],
  },
  {
    kunci: 'ewaste',
    nama: 'Sampah elektronik (e-waste)',
    contoh: 'HP rusak, kabel dan charger rusak, earphone mati, papan sirkuit, dan perangkat elektronik lain yang sudah tidak dipakai.',
    kenapa: 'Perangkat elektronik mengandung logam dan bahan berbahaya, tetapi juga bahan yang bisa didaur ulang bila ditangani tempat yang tepat.',
    lakukan: [
      'Kumpulkan e-waste terpisah dan serahkan ke titik pengumpulan limbah elektronik atau bak B3.',
      'Hapus data pribadi dari HP sebelum diserahkan untuk didaur ulang, dengan bantuan orang tua atau guru.',
      'Perangkat dengan baterai kembung diperlakukan seperti baterai rusak: jangan ditekan atau dibongkar.',
    ],
    jangan: [
      'Jangan membongkar HP atau baterai tanam sendiri.',
      'Jangan membuang e-waste ke bak anorganik biasa.',
      'Jangan membakar kabel untuk mengambil tembaganya.',
    ],
  },
]

export type SkenarioB3 = {
  kunci: string
  situasi: string
  pilihan: { teks: string; tepat: boolean; umpan: string }[]
}

export const SKENARIO_B3: SkenarioB3[] = [
  {
    kunci: 'baterai-kelas',
    situasi: 'Baterai jam dinding kelas sudah mati dan kamu yang melepasnya. Di dekatmu ada lima bak sampah.',
    pilihan: [
      { teks: 'Buang ke bak anorganik, kan baterai itu logam', tepat: false, umpan: 'Belum tepat. Baterai bekas masuk bak B3, bukan anorganik, karena isinya bahan kimia dan logam berbahaya.' },
      { teks: 'Masukkan ke bak B3', tepat: true, umpan: 'Tepat. Baterai bekas adalah limbah B3 dan dikumpulkan terpisah di bak B3.' },
      { teks: 'Simpan di laci meja sampai ada yang mengambil', tepat: false, umpan: 'Belum tepat. Baterai bekas yang disimpan lama bisa bocor. Kumpulkan di bak B3.' },
    ],
  },
  {
    kunci: 'lampu-pecah',
    situasi: 'Lampu neon di kelas jatuh dan pecah. Serpihannya berserakan di lantai dekat mejamu.',
    pilihan: [
      { teks: 'Sapu cepat dengan tangan dan tisu supaya kelas bersih lagi', tepat: false, umpan: 'Berbahaya. Serpihan lampu neon mengandung merkuri dan tajam. Jangan dipegang tangan kosong.' },
      { teks: 'Jauhi area, buka jendela bila aman, lapor guru atau petugas', tepat: true, umpan: 'Tepat. Jauhi serpihan, beri udara segar, dan petugas yang membersihkan dengan alat yang aman.' },
      { teks: 'Tiup serpihannya ke pojok ruangan', tepat: false, umpan: 'Berbahaya. Meniup menyebarkan debu dan uap merkuri ke udara yang dihirup teman-temanmu.' },
    ],
  },
  {
    kunci: 'obat-rumah',
    situasi: 'Di rumah ada sirup obat yang sudah kedaluwarsa. Ibumu bertanya sebaiknya dibuang ke mana.',
    pilihan: [
      { teks: 'Tuang ke toilet lalu siram', tepat: false, umpan: 'Belum tepat. Obat yang masuk saluran air bisa mencemari air. Jangan dibuang ke toilet atau selokan.' },
      { teks: 'Simpan terpisah, lalu kembalikan ke apotek atau fasilitas kesehatan yang menerima obat kedaluwarsa', tepat: true, umpan: 'Tepat. Pengembalian ke apotek atau fasilitas kesehatan adalah jalan paling aman bila programnya ada.' },
      { teks: 'Campur ke sampah dapur supaya tidak terlihat', tepat: false, umpan: 'Belum tepat. Obat tercampur sampah biasa bisa ditemukan orang lain dan mencemari lingkungan.' },
    ],
  },
  {
    kunci: 'oli-bengkel',
    situasi: 'Kakakmu mengganti oli motor di rumah. Oli bekasnya ada di ember terbuka.',
    pilihan: [
      { teks: 'Tuang ke selokan, nanti juga mengalir', tepat: false, umpan: 'Berbahaya. Oli di selokan mencemari air dan membahayakan makhluk hidup. Satu ember oli bisa mencemari sangat banyak air.' },
      { teks: 'Pindahkan ke wadah tertutup berlabel dan serahkan ke bengkel yang menerima oli bekas', tepat: true, umpan: 'Tepat. Oli bekas ditampung tertutup dan diserahkan ke bengkel atau pengumpul oli bekas.' },
      { teks: 'Bakar di halaman supaya habis', tepat: false, umpan: 'Berbahaya. Membakar oli menghasilkan asap beracun dan mencemari udara serta tanah.' },
    ],
  },
  {
    kunci: 'hp-rusak',
    situasi: 'HP lamamu rusak total dan baterainya terlihat kembung. Kamu ingin membuangnya.',
    pilihan: [
      { teks: 'Bongkar sendiri untuk mengambil baterainya', tepat: false, umpan: 'Berbahaya. Baterai kembung bisa bocor atau terbakar bila dibongkar atau ditekan. Jangan dibongkar sendiri.' },
      { teks: 'Jangan ditekan atau dicas, simpan di tempat aman, serahkan sebagai e-waste ke titik pengumpulan atau bak B3', tepat: true, umpan: 'Tepat. HP rusak adalah e-waste, dan baterai kembung harus ditangani hati-hati oleh petugas pengumpulan.' },
      { teks: 'Buang ke bak residu bersama tisu kotor', tepat: false, umpan: 'Belum tepat. HP rusak masuk e-waste atau bak B3, bukan residu.' },
    ],
  },
  {
    kunci: 'kaleng-cat',
    situasi: 'Sesudah mengecat pagar sekolah, ada kaleng cat yang masih berisi sisa cat dan tiner.',
    pilihan: [
      { teks: 'Tuang sisa cat ke tanah di belakang sekolah', tepat: false, umpan: 'Berbahaya. Sisa cat dan tiner mencemari tanah dan air tanah.' },
      { teks: 'Tutup rapat kalengnya dan serahkan ke petugas untuk dikumpulkan sebagai B3', tepat: true, umpan: 'Tepat. Kaleng cat dan tiner adalah B3; tutup rapat dan serahkan ke petugas.' },
      { teks: 'Pindahkan tiner ke botol air mineral supaya ringkas', tepat: false, umpan: 'Berbahaya. Bahan kimia di botol minuman tanpa label bisa tertukar dan terminum orang lain.' },
    ],
  },
]

export type SoalB3 = {
  kunci: string
  soal: string
  pilihan: string[]
  penjelasan: string
}

export const SOAL_B3: SoalB3[] = [
  {
    kunci: 'baterai-bak',
    soal: 'Baterai bekas sebaiknya dibuang ke bak apa?',
    pilihan: ['Bak organik', 'Bak anorganik', 'Bak B3', 'Bak kertas'],
    penjelasan: 'Baterai bekas adalah limbah B3 karena mengandung bahan kimia dan logam berbahaya.',
  },
  {
    kunci: 'b3-arti',
    soal: 'B3 adalah singkatan dari apa?',
    pilihan: ['Bahan Bekas Berguna', 'Bahan Berbahaya dan Beracun', 'Bak Besar Bersama', 'Bahan Bakar Bersih'],
    penjelasan: 'B3 singkatan dari Bahan Berbahaya dan Beracun.',
  },
  {
    kunci: 'lampu-neon-pecah',
    soal: 'Lampu neon pecah di kelas. Langkah pertama yang paling aman adalah...',
    pilihan: ['Menyapu serpihan dengan tangan kosong', 'Menjauhi area dan melapor ke guru atau petugas', 'Meniup serpihan ke pojok', 'Menginjak serpihan supaya rata'],
    penjelasan: 'Serpihan lampu neon mengandung merkuri. Jauhi area dan lapor guru atau petugas.',
  },
  {
    kunci: 'obat-kedaluwarsa',
    soal: 'Obat kedaluwarsa sebaiknya...',
    pilihan: ['Dituang ke toilet', 'Diberikan ke tetangga yang sakit', 'Dikembalikan ke apotek atau fasilitas kesehatan yang menerimanya', 'Dicampur sampah dapur'],
    penjelasan: 'Obat kedaluwarsa dikembalikan lewat apotek atau fasilitas kesehatan bila ada programnya, bukan ke saluran air.',
  },
  {
    kunci: 'oli-bekas',
    soal: 'Oli bekas kendaraan sebaiknya...',
    pilihan: ['Dituang ke selokan', 'Ditampung tertutup dan diserahkan ke bengkel atau pengumpul oli bekas', 'Dibakar di halaman', 'Dicampur ke bak organik'],
    penjelasan: 'Oli bekas ditampung di wadah tertutup berlabel dan diserahkan ke bengkel atau pengumpul.',
  },
  {
    kunci: 'baterai-kembung',
    soal: 'Baterai HP terlihat kembung. Yang TIDAK boleh dilakukan adalah...',
    pilihan: ['Menjauhkannya dari bahan mudah terbakar', 'Melapor ke guru atau orang tua', 'Menusuk atau mengecasnya', 'Menyimpannya di tempat aman sebelum diserahkan'],
    penjelasan: 'Baterai kembung jangan ditusuk, ditekan, dibongkar, atau dicas; bisa bocor atau terbakar.',
  },
  {
    kunci: 'ewaste',
    soal: 'HP rusak dan charger mati termasuk jenis sampah apa?',
    pilihan: ['Organik', 'Kertas', 'Residu', 'Sampah elektronik (e-waste), dikumpulkan sebagai B3'],
    penjelasan: 'Perangkat elektronik rusak adalah e-waste dan dikumpulkan terpisah sebagai B3.',
  },
  {
    kunci: 'campur-b3',
    soal: 'Mengapa limbah B3 tidak boleh dicampur sampah biasa?',
    pilihan: ['Supaya bak terlihat rapi', 'Karena bahan berbahayanya bisa mencemari tanah dan air serta membahayakan petugas', 'Karena B3 lebih berat', 'Karena warnanya berbeda'],
    penjelasan: 'Bahan berbahaya B3 bisa bocor dan mencemari tanah, air, dan membahayakan orang yang menangani sampah.',
  },
  {
    kunci: 'label-wadah',
    soal: 'Sisa tiner dipindah ke botol air mineral tanpa label. Itu berbahaya karena...',
    pilihan: ['Botolnya jadi kotor', 'Bisa tertukar dengan minuman dan terminum orang lain', 'Tiner jadi encer', 'Botol plastik meleleh seketika'],
    penjelasan: 'Bahan kimia tidak boleh disimpan di wadah makanan/minuman tanpa label karena bisa tertukar.',
  },
  {
    kunci: 'cuci-tangan',
    soal: 'Sesudah memegang baterai bekas atau kaleng cat untuk dimasukkan ke bak B3, sebaiknya...',
    pilihan: ['Langsung makan', 'Cuci tangan dengan sabun', 'Mengusap tangan ke seragam', 'Tidak perlu apa-apa'],
    penjelasan: 'Cuci tangan dengan sabun sesudah menangani limbah B3.',
  },
]

export const TOTAL_SOAL_B3 = SOAL_B3.length
