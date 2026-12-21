'use client'

// State global kampanye "Apa itu Adiwiyata": Context + useReducer.
// Progres dimuat dari SERVER setelah mount (simpanan ikut akun; tidak ada
// lagi simpanan lokal), lalu state bermain hidup di memori dan dikirim ke
// server saat momen penting, tiap 60 detik bila berubah, dan saat tab
// disembunyikan/ditutup (keepalive). Bila server tidak bisa dihubungi
// saat dibuka, game menampilkan gate butuh internet — TIDAK mulai dengan
// simpanan lokal.

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { syncSettings } from '@/components/game/apa-itu-adiwiyata/suara'
import { CHAPTER_ORDER } from './chapters'
import {
  beriMakanMaggot,
  bersihkanSampah,
  freshDunia,
  majukanDunia,
  panenKasgot,
  panenTanaman,
  siramTanaman,
  type DuniaHidup,
  type PetakId,
} from './dunia-hidup'
import {
  badgesDenganPerintis,
  badgesSesudahMulaiBaru,
  berhakLencanaPerintis,
  freshSave,
  hasProgress,
} from './storage'
import {
  bacaStatusSinkron,
  kirimSimpanan,
  langgananStatusSinkron,
  muatSimpananAwal,
  setPemasokSimpanan,
  setPenerimaGabungan,
  tandaiBelumTersimpan,
  type StatusSinkron,
} from './sync'
import {
  BEKAL_DARURAT_LAPAR,
  BEKAL_JATAH,
  BEKAL_JATAH_LUNCH_BOX,
  BEKAL_LAPAR,
  BEKAL_LAPAR_LUNCH_BOX,
  BUFF_GEAR_MS,
  buffAktif,
  ECO_SHOP,
  GEAR,
  HARGA_POHON_KOIN_DAUN,
  hargaDiskonDuta,
  KOSTUM,
  MAKANAN,
  MINUMAN,
  POHON_HIJAU,
  SKOR_MISI_PERTAMA,
  SKOR_PANEL_SURYA,
  SKOR_POHON,
} from './content/toko'
import { HADIAH_HARIAN, hadiahBerikutnya } from './content/hadiah-harian'
import {
  cariItemPenampilan,
  dimilikiItem,
  gayaRambutUntuk,
  normalisasiPenampilan,
  rambutBawaan,
  SET_BONUS,
  SLOT_AKSESORIS,
  type KategoriPenampilan,
  type SlotAksesoris,
} from './content/penampilan'
import { BATAS_KOIN_ARKADE_HARIAN } from './arkade'
import { hadiahLevel, hitungLevel } from './rpg'
import { PILIHAN_DIALOG_NPC } from './content/dialog-pilihan-npc'
import { HADIAH_TEKA_TEKI } from './content/teka-teki'
import { ID_KUCING_DIKENAL, ID_TUTUP_BOTOL_DIKENAL, normalisasiDaftarKecil } from './referensi-unbound'
import { hitungSetoran } from './content/bank-sampah'
import { HADIAH_PILAH_KOIN, HADIAH_PILAH_UANG } from './content/bak'
import { WASTE_ITEMS } from '@/lib/waste-items'
import {
  freshCeritaBaru,
  terapkanBab1,
  terapkanBabUmum,
  terapkanMisiTambahan,
  terapkanPenilaianBaru,
  ulangDariBab,
  type PilihanBab1,
  type PilihanBabUmum,
} from './misi-baru/cerita-baru'
import type { SekolahHijauSave } from '../sekolah-hijau/state'
import type { CampaignSave, Carryover, ChapterId, JenisKelamin, PakPlastikStatus, Penampilan, PetaAktif, Report, StageProgress, TongSampah, TugasKaderId } from './types'

/** Jeda minum dari kulkas: 30 menit waktu nyata antar tegukan. Dipakai
 * reducer (MINUM_KULKAS) dan UI Rumah (pesan sisa jeda). */
export const KULKAS_JEDA_MS = 30 * 60 * 1000

export type CampaignAction =
  | { type: 'LOAD'; save: CampaignSave }
  | { type: 'SET_NICKNAME'; nickname: string }
  /** Pilih karakter pemain (siswa/siswi). Bisa diganti kapan saja. */
  | { type: 'PILIH_KARAKTER'; jenisKelamin: 'siswa' | 'siswi' }
  | { type: 'START_NEW' }
  | { type: 'COMPLETE_STAGE'; chapterId: ChapterId; stageIndex: number; score: number }
  | { type: 'COMPLETE_CHAPTER'; chapterId: ChapterId }
  | { type: 'COMPLETE_TUGAS_STAGE'; tugasId: TugasKaderId; stageIndex: number; score: number }
  | { type: 'COMPLETE_TUGAS'; tugasId: TugasKaderId }
  | { type: 'EARN_COINS'; amount: number }
  | { type: 'UNLOCK_CARD'; cardId: string }
  | { type: 'EARN_BADGE'; badgeId: string }
  | { type: 'SET_CARRYOVER'; patch: Partial<Carryover> }
  | { type: 'SET_REPORT'; patch: Partial<Report> }
  | { type: 'ADD_SPECIES'; id: string }
  | { type: 'SET_MUTED'; muted: boolean }
  | { type: 'SET_VOLUME_MUSIK'; value: number }
  | { type: 'SET_VOLUME_EFEK'; value: number }
  | { type: 'SET_MODE_SATU_KETUKAN'; value: boolean }
  | { type: 'SET_HIDE_NAME'; hideName: boolean }
  | { type: 'DAILY_CHECKIN' }
  | { type: 'FINISH_CAMPAIGN' }
  | { type: 'MAJUKAN_DUNIA'; sekarang: number; adaMisiBelumSelesai: boolean }
  | {
      type: 'PERAWATAN_DUNIA'
      aksi: 'siram' | 'beriMakan' | 'bersihkan' | 'panen' | 'panenKasgot'
      petakId?: PetakId
      sekarang: number
    }
  | { type: 'PILIH_CERITA'; kunci: string; opsi: string; pakPlastik?: PakPlastikStatus }
  /** Hadiah koin arkade (F13, atomik): koin yang diminta dijepit ke sisa
   * batas harian (150 koin/hari gabungan Tangkap + Kuis + Trashketball),
   * total harian dicatat, dan skor terbaik game diperbarui (hanya naik). */
  | { type: 'ARKADE_KOIN'; game: 'tangkap' | 'kuis' | 'trashketball'; skor: number; koin: number }
  /** Kantin: uang (Rp) dan Koin Daun. */
  | { type: 'EARN_UANG'; amount: number }
  | { type: 'EARN_KOIN_DAUN'; amount: number }
  /** Pulihkan bar lapar/haus (dijepit 0-100). Dipakai air keran.
   * Bekal darurat TIDAK lewat sini lagi — aksinya sendiri
   * (PAKAI_BEKAL_DARURAT, 1x per hari kalender lokal). */
  | { type: 'PULIHKAN'; lapar?: number; haus?: number }
  /** Bekal darurat di layar lemas (atomik, 1x per hari kalender lokal):
   * lapar +20. Bila sudah dipakai di hari yang sama, tidak mengubah apa pun. */
  | { type: 'PAKAI_BEKAL_DARURAT'; hariIni: string }
  /** Beli barang toko (validasi dana + kepemilikan ganda di dalam reducer). */
  | { type: 'BELI'; jenis: 'makanan' | 'minuman' | 'gear' | 'kostum'; id: string }
  /** Beli item Eco-Shop (bayar Koin Hijau, validasi dana di dalam reducer).
   * Sepatu Eco-Runner dan Pin Duta bisa dibeli ulang untuk memperpanjang
   * buff 10 menit; Panel Surya sekali beli (skor +20 hanya pertama kali).
   * Ketiganya dicatat di flag save, bukan inventaris Koin Daun. */
  | { type: 'BELI_ECO'; id: string }
  /** Tanam 1 pohon (100 Koin Daun): pohon +1, rapor hijau +5. */
  | { type: 'TANAM_POHON' }
  /** Pakai kostum yang dimiliki (null = lepas, kembali ke seragam biasa). */
  | { type: 'PAKAI_KOSTUM'; id: string | null }
  /** Ruang Ganti: beli item penampilan (Koin Hijau) sekaligus memakainya.
   * Validasi di reducer: item tidak dikenal, eksklusif (tidak dijual),
   * sudah dimiliki, gratis, atau Koin Hijau kurang -> tidak mengubah
   * apa pun. */
  | { type: 'BELI_PENAMPILAN'; kategori: KategoriPenampilan; id: string }
  /** Ruang Ganti: pakai item penampilan yang gratis/sudah dimiliki.
   * id null hanya untuk slot aksesoris (melepas). Kategori baju ikut
   * menyinkronkan kostumDipakai supaya Toko/Profil tetap benar. */
  | { type: 'PAKAI_PENAMPILAN'; kategori: KategoriPenampilan; id: string | null }
  /** Ruang Ganti: atur pilihan bebas (warna kulit, tipe badan, tinggi,
   * hijab) — semuanya gratis. */
  | {
      type: 'ATUR_PENAMPILAN'
      patch: Partial<Pick<Penampilan, 'warnaKulit' | 'tipeBadan' | 'tinggi' | 'hijab'>>
    }
  /** Ruang Ganti: pakai set bonus lengkap — item yang belum dimiliki
   * dibeli sekaligus (atomik, Koin Hijau); koin kurang / ada item
   * eksklusif yang belum terbuka -> tidak mengubah apa pun. */
  | { type: 'PAKAI_SET_PENAMPILAN'; setId: string }
  /** Ruang Ganti: simpan penampilan sekarang sebagai preset (maks 5;
   * nama sama menimpa preset lama). */
  | { type: 'SIMPAN_PRESET_OUTFIT'; nama: string }
  /** Ruang Ganti: muat preset outfit — hanya item gratis/sudah dimiliki
   * yang diterapkan, sisanya tetap seperti sekarang. */
  | { type: 'MUAT_PRESET_OUTFIT'; indeks: number }
  /** Ruang Ganti: hapus preset outfit. */
  | { type: 'HAPUS_PRESET_OUTFIT'; indeks: number }
  /** Makan bekal gratis harian (jatah 1x/hari, 2x/hari bila punya Lunch Box). */
  | { type: 'PAKAI_BEKAL' }
  /** Klaim Hadiah Harian (atomik, 1x sehari — lihat content/hadiah-harian.ts).
   * Bila sudah klaim di hari yang sama, tidak mengubah apa pun. */
  | { type: 'KLAIM_HADIAH_HARIAN'; hariIni: string }
  /** Pindah peta: 'rumah' (titik awal) atau salah satu peta sekolah
   * (dunia Jelajah). Disimpan di save (provider autosave) supaya peta
   * terakhir terbuka lagi. */
  | { type: 'SET_PETA_AKTIF'; peta: PetaAktif }
  /** Uang saku Ibu (atomik, 1x per hari kalender lokal): Rp5.000 + sarapan
   * (lapar +40). Bila sudah diberi di hari yang sama, tidak mengubah apa pun. */
  | { type: 'TERIMA_UANG_SAKU'; hariIni: string }
  /** Istirahat kasur (B-7, atomik, 1x per hari kalender lokal): lapar +30
   * dan haus +30. Bila sudah istirahat di hari yang sama, tidak mengubah
   * apa pun — bukan hukuman, hanya batas harian. */
  | { type: 'ISTIRAHAT_KASUR'; hariIni: string }
  /** Minum dari kulkas (atomik, jeda 30 menit waktu nyata): haus +30.
   * Bila masih dalam jeda, tidak mengubah apa pun — bukan hukuman,
   * hanya jeda supaya kulkas tidak bisa di-spam untuk memenuhi bar. */
  | { type: 'MINUM_KULKAS'; sekarang: number }
  /** Pungut 1 sampah liar: sampahLiar -1 (dihitung seperti sebelumnya)
   * dan sampah masuk inventaris `sampahDibawa` sebagai ITEM spesifik
   * (slug ikon, mis. 'kulit-pisang') — TANPA koin langsung. Hadiah baru
   * didapat saat dipilah di Tempat Sampah Terpilah. */
  | { type: 'PUNGUT_SAMPAH'; item: string }
  /** Pilah 1 sampah yang dibawa ke bak (atomik): item ada di inventaris dan
   * bak sama dengan bak item itu (dari WASTE_ITEMS) -> jumlah item itu
   * berkurang 1, +5 Koin Hijau + Rp200; bak salah, item tidak dikenal,
   * atau jumlah 0 -> tidak mengubah apa pun (tanpa hukuman, pemain bisa
   * coba lagi). */
  | { type: 'PILAH_SAMPAH'; item: string; bak: TongSampah }
  /** Setor semua sampah yang dibawa ke Bank Sampah (atomik): hitung total
   * dari inventaris -> +Rp500 + 5 Koin Hijau per sampah -> kosongkan
   * inventaris seluruhnya; inventaris kosong -> tidak mengubah apa pun. */
  | { type: 'SETOR_BANK_SAMPAH' }
  /** Suara dialog NPC nyala/mati (tetap tunduk pada mute utama). */
  | { type: 'SET_SUARA_DIALOG'; value: boolean }
  /** Kurangi animasi cerita baru: pilihan akun, dibaca semua bab,
   * misi tambahan, dan Hari Penilaian (S7 audit 18 Des 2026). */
  | { type: 'SET_KURANGI_ANIMASI'; value: boolean }
  /** Jawab pilihan dialog NPC: pilihan tersimpan, kedekatan bertambah
   * sekali per NPC (nilai kedekatan dibaca dari data, bukan dari aksi).
   * Mengganti jawaban boleh, kedekatan tidak bertambah lagi. */
  | { type: 'PILIH_DIALOG_NPC'; npcId: string; opsiId: string }
  /** Klaim hadiah naik level (sekali per level, level harus sudah
   * dicapai progresnya). */
  | { type: 'KLAIM_HADIAH_LEVEL'; level: number }
  /** Selesaikan satu level Teka-Teki Bak (hadiah Koin Hijau sekali). */
  | { type: 'SELESAI_TEKA_TEKI'; id: string }
  | { type: 'DAFTAR_KECIL'; jenis: 'kucing' | 'tutupBotol'; id: string }
  /** Selesaikan Bab 1 cerita baru rombak misi (atomik): pilihan + skor
   * mini diterapkan ke ceritaBaru, hadiah Koin Hijau sekali per bab dan
   * Koin Daun penyelesaian pertama sendiri ditambahkan di sini.
   * Mengulang Bab 1 mengganti efek pilihan lama dari cuplikan awal bab,
   * tanpa hadiah lagi (lihat misi-baru/cerita-baru.ts). */
  | { type: 'SELESAI_BAB_BARU_1'; pilihan: PilihanBab1 }
  /** Selesaikan Bab 2-6 cerita baru (atomik, kontrak Fase 3): bab
   * hanya bisa selesai berurutan mengikuti babBerikut; ulangan bab
   * yang sudah selesai berarti ulang dari bab itu, dihitung ulang
   * dari cuplikan awal bab, tanpa hadiah lagi. Hadiah Koin Hijau
   * sekali per bab dan Koin Daun penyelesaian pertama sendiri
   * ditambahkan di sini (lihat misi-baru/cerita-baru.ts). */
  | { type: 'SELESAI_BAB_BARU'; bab: 2 | 3 | 4 | 5 | 6; pilihan: PilihanBabUmum }
  /** Selesaikan satu misi tambahan baru (atomik): +8 aspek sekali,
   * aksiWarga untuk gang/warung/dapur, hadiah koin sekali per misi. */
  | {
      type: 'SELESAI_MISI_TAMBAHAN_BARU'
      misi: 'pensi' | 'bank-sampah' | 'gang' | 'warung' | 'dapur' | 'hoaks' | 'barang-berbahaya' | 'perjalanan-botol'
    }
  /** Hari Penilaian sesudah Bab 6: ending ditentukan dari keadaan,
   * dicatat ke galeri, hadiah ending sekali per ending. */
  | { type: 'SELESAI_PENILAIAN_BARU' }
  /** Ulang dari satu bab: cuplikan keadaan cerita awal bab itu saja
   * yang dipulihkan; ekonomi, galeri, dan registri hadiah tidak ikut
   * mundur. */
  | { type: 'ULANG_DARI_BAB_BARU'; bab: number }
  /** Simpan state Sekolahku Hijau (aditif; field lama tidak disentuh). */
  | { type: 'SET_SEKOLAH_HIJAU'; state: SekolahHijauSave }

function touch(save: CampaignSave, patch: Partial<CampaignSave> = {}): CampaignSave {
  return { ...save, ...patch, updatedAt: new Date().toISOString() }
}

function clampReport(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)))
}

/** Jepit bar lapar/haus ke 0-100. */
function clampBar(value: number): number {
  if (Number.isNaN(value)) return 0
  return Math.max(0, Math.min(100, Math.round(value)))
}

/** Selisih hari kalender (tanggal lokal YYYY-MM-DD), 0 bila tanggal rusak. */
function selisihHariKalender(dari: string, sampai: string): number {
  const a = new Date(`${dari}T00:00:00`).getTime()
  const b = new Date(`${sampai}T00:00:00`).getTime()
  if (Number.isNaN(a) || Number.isNaN(b)) return 0
  return Math.max(0, Math.round((b - a) / 86_400_000))
}

/**
 * Drain lapar/haus tiap tahap selesai: lapar -10, haus -8 — atau -4 bila
 * buff Tumbler masih aktif (drain haus dibagi 2, dibulatkan ke bawah:
 * floor(8/2) = 4). Buff kedaluwarsa -> drain penuh lagi.
 */
function drainTahap(save: CampaignSave): { lapar: number; haus: number } {
  const punyaTumbler = (save.inventaris ?? []).includes('tumbler') && buffAktif(save, 'tumbler')
  return {
    lapar: clampBar((save.lapar ?? 100) - 10),
    haus: clampBar((save.haus ?? 100) - (punyaTumbler ? 4 : 8)),
  }
}

/** Bonus Tas Kain: +5 Koin Hijau tiap tahap selesai (di luar pengali
 * streak) — hanya bila buff Tas Kain masih aktif. */
function bonusTasKain(save: CampaignSave): number {
  return (save.inventaris ?? []).includes('tas-kain') && buffAktif(save, 'tas-kain') ? 5 : 0
}

function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0
  return Math.max(0, Math.min(1, value))
}

// Tanggal lokal YYYY-MM-DD (dipakai streak harian; jangan pakai UTC karena
// hari berganti tengah malam waktu setempat).
function hariLokal(d: Date): string {
  const bulan = String(d.getMonth() + 1).padStart(2, '0')
  const tanggal = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${bulan}-${tanggal}`
}

function reducer(save: CampaignSave, action: CampaignAction): CampaignSave {
  switch (action.type) {
    case 'LOAD':
      return action.save
    case 'SET_NICKNAME':
      return touch(save, { nickname: action.nickname.trim().slice(0, 20) })
    case 'PILIH_KARAKTER': {
      // Rambut di luar daftar gender baru jatuh ke bawaan gender itu
      // (kepemilikan tidak dihapus); hijab hanya untuk siswi.
      const penampilan = normalisasiPenampilan(save.penampilan, save.kostumDipakai, action.jenisKelamin)
      return touch(save, { jenisKelamin: action.jenisKelamin, penampilan })
    }
    case 'START_NEW': {
      // Progres baru, tapi nama panggilan, karakter, dan pengaturan (suara
      // + mode satu-ketukan) dipertahankan — termasuk kedua volume (C-20).
      // Sejak rilis Fase 4 ceritaBaru dan lencana Perintis juga
      // dipertahankan melewati START_NEW sebagai kenangan akun (galeri
      // ending di dalam ceritaBaru ikut bertahan). Selain itu,
      // menghapus ceritaBaru di sini membuka farming hadiah bab lewat
      // reset. Lencana lain tetap direset seperti sebelumnya.
      const fresh = freshSave(save.nickname)
      return touch(fresh, {
        muted: save.muted,
        volumeMusik: save.volumeMusik,
        volumeEfek: save.volumeEfek,
        modeSatuKetukan: save.modeSatuKetukan,
        suaraDialog: save.suaraDialog !== false,
        ...(typeof save.kurangiAnimasi === 'boolean'
          ? { kurangiAnimasi: save.kurangiAnimasi }
          : {}),
        jenisKelamin: save.jenisKelamin ?? null,
        // S8: penampilan Ruang Ganti + preset outfit adalah hasil
        // kustomisasi pemain, bukan progres misi: keduanya bertahan
        // melewati reset. Inventaris tetap direset seperti sebelumnya,
        // jadi item berbayar di dalam preset harus dibeli lagi sebelum
        // preset itu bisa dimuat penuh (dialog menyebut ini).
        penampilan: normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin),
        badges: badgesSesudahMulaiBaru(save),
        ...(save.ceritaBaru ? { ceritaBaru: save.ceritaBaru } : {}),
        ...(save.sekolahHijau ? { sekolahHijau: save.sekolahHijau } : {}),
      })
    }
    case 'COMPLETE_STAGE': {
      const chapter = save.chapters[action.chapterId]
      // F2: replay hanya membayar SELISIH skor terbaik, bukan skor penuh
      // lagi. Pertama kali: terbaik lama 0, jadi selisih = skor (sama
      // seperti sebelumnya). Skor tidak naik -> 0 koin (termasuk tanpa
      // bonus Tas Kain). Skor terbaik tetap diperbarui seperti biasa.
      const terbaikLama = chapter.stages[action.stageIndex]?.bestScore ?? 0
      const selisih = Math.max(0, action.score - terbaikLama)
      const stages = chapter.stages.map((stage, i): StageProgress => {
        if (i === action.stageIndex) {
          return { status: 'done', bestScore: Math.max(stage.bestScore, action.score) }
        }
        if (i === action.stageIndex + 1 && stage.status === 'locked') {
          return { ...stage, status: 'open' }
        }
        return stage
      }) as [StageProgress, StageProgress, StageProgress]
      const key = `${action.chapterId}:${action.stageIndex}`
      const drain = drainTahap(save)
      return touch(save, {
        // Pengali streak: hari ke-5 berturut-turut menggandakan Koin Hijau
        // dari SELISIH skor terbaik (skor terbaik tetap memakai skor mentah).
        // Bonus Tas Kain +5 hanya bila ada selisih yang dibayar.
        coins:
          save.coins + selisih * (save.streak.multiplierActive ? 2 : 1) + (selisih > 0 ? bonusTasKain(save) : 0),
        lapar: drain.lapar,
        haus: drain.haus,
        chapters: { ...save.chapters, [action.chapterId]: { ...chapter, stages } },
        bestScores: { ...save.bestScores, [key]: Math.max(save.bestScores[key] ?? 0, action.score) },
      })
    }
    case 'COMPLETE_CHAPTER': {
      const chapter = save.chapters[action.chapterId]
      // Skor Adiwiyata +5 HANYA saat pertama kali selesai: chapter.done
      // masih false di sini; ulangan (done sudah true) tidak menambah skor.
      const skorBaru = chapter.done ? 0 : SKOR_MISI_PERTAMA
      const chaptersBaru = {
        ...save.chapters,
        [action.chapterId]: { ...chapter, done: true, badgeEarned: true },
      }
      return touch(save, {
        chapters: chaptersBaru,
        skorAdiwiyata: (save.skorAdiwiyata ?? 0) + skorBaru,
        // Bab lama terakhir yang selesai langsung membuka Perintis di
        // sesi ini juga (idempoten, tanpa koin); jalur malasnya tetap
        // normalisasiSave saat simpanan dimuat.
        badges: badgesDenganPerintis(
          save.badges,
          berhakLencanaPerintis({ chapters: chaptersBaru, completedAt: save.completedAt }),
        ),
      })
    }
    case 'COMPLETE_TUGAS_STAGE': {
      // Cermin COMPLETE_STAGE untuk Misi Kader — aturan selisih skor
      // terbaik (F2) yang sama berlaku di sini.
      const tugas = save.tugas[action.tugasId]
      const terbaikLama = tugas.stages[action.stageIndex]?.bestScore ?? 0
      const selisih = Math.max(0, action.score - terbaikLama)
      const stages = tugas.stages.map((stage, i): StageProgress => {
        if (i === action.stageIndex) {
          return { status: 'done', bestScore: Math.max(stage.bestScore, action.score) }
        }
        if (i === action.stageIndex + 1 && stage.status === 'locked') {
          return { ...stage, status: 'open' }
        }
        return stage
      }) as [StageProgress, StageProgress, StageProgress]
      const key = `tugas:${action.tugasId}:${action.stageIndex}`
      const drain = drainTahap(save)
      return touch(save, {
        coins:
          save.coins + selisih * (save.streak.multiplierActive ? 2 : 1) + (selisih > 0 ? bonusTasKain(save) : 0),
        lapar: drain.lapar,
        haus: drain.haus,
        tugas: { ...save.tugas, [action.tugasId]: { ...tugas, stages } },
        bestScores: { ...save.bestScores, [key]: Math.max(save.bestScores[key] ?? 0, action.score) },
      })
    }
    case 'COMPLETE_TUGAS': {
      const tugas = save.tugas[action.tugasId]
      return touch(save, {
        tugas: { ...save.tugas, [action.tugasId]: { ...tugas, done: true, badgeEarned: true } },
      })
    }
    case 'EARN_COINS':
      return touch(save, { coins: save.coins + Math.max(0, action.amount) })
    case 'UNLOCK_CARD':
      return save.unlockedCards.includes(action.cardId)
        ? save
        : touch(save, { unlockedCards: [...save.unlockedCards, action.cardId] })
    case 'EARN_BADGE':
      return save.badges.includes(action.badgeId)
        ? save
        : touch(save, { badges: [...save.badges, action.badgeId] })
    case 'SET_CARRYOVER':
      return touch(save, { carryover: { ...save.carryover, ...action.patch } })
    case 'SET_REPORT': {
      const report: Report = {
        sampah: clampReport(action.patch.sampah ?? save.report.sampah),
        energi: clampReport(action.patch.energi ?? save.report.energi),
        air: clampReport(action.patch.air ?? save.report.air),
        hijau: clampReport(action.patch.hijau ?? save.report.hijau),
        biodiversitas: clampReport(action.patch.biodiversitas ?? save.report.biodiversitas),
      }
      return touch(save, { report })
    }
    case 'ADD_SPECIES':
      return save.species.includes(action.id) ? save : touch(save, { species: [...save.species, action.id] })
    case 'SET_MUTED':
      return touch(save, { muted: action.muted })
    case 'SET_SUARA_DIALOG':
      return touch(save, { suaraDialog: action.value })
    case 'SET_KURANGI_ANIMASI':
      return touch(save, { kurangiAnimasi: action.value })
    case 'PILIH_DIALOG_NPC': {
      const pilihan = PILIHAN_DIALOG_NPC[action.npcId]
      const opsi = pilihan?.opsi.find((o) => o.id === action.opsiId)
      if (!pilihan || !opsi) return save
      const sudahPernah = action.npcId in (save.pilihanNpc ?? {})
      return touch(save, {
        pilihanNpc: { ...(save.pilihanNpc ?? {}), [action.npcId]: action.opsiId },
        dekatNpc: sudahPernah
          ? (save.dekatNpc ?? {})
          : {
              ...(save.dekatNpc ?? {}),
              [action.npcId]: (save.dekatNpc?.[action.npcId] ?? 0) + opsi.dekat,
            },
      })
    }
    case 'KLAIM_HADIAH_LEVEL': {
      const { level } = hitungLevel(save)
      if (action.level < 2 || action.level > level) return save
      if ((save.hadiahLevel ?? []).includes(action.level)) return save
      const hadiah = hadiahLevel(action.level)
      return touch(save, {
        hadiahLevel: [...(save.hadiahLevel ?? []), action.level],
        coins: save.coins + hadiah.koinHijau,
        koinDaun: (save.koinDaun ?? 0) + hadiah.koinDaun,
      })
    }
    case 'SELESAI_TEKA_TEKI': {
      const hadiah = HADIAH_TEKA_TEKI[action.id]
      if (!hadiah || (save.tekaTekiSelesai ?? []).includes(action.id)) return save
      return touch(save, {
        tekaTekiSelesai: [...(save.tekaTekiSelesai ?? []), action.id],
        coins: save.coins + hadiah,
      })
    }
    case 'DAFTAR_KECIL': {
      // Koleksi kenangan Daftar Kecilku: kosmetik, tanpa koin, sekali
      // per id dikenal (validasi id di referensi-unbound + server).
      const dikenal = action.jenis === 'kucing' ? ID_KUCING_DIKENAL : ID_TUTUP_BOTOL_DIKENAL
      if (!dikenal.has(action.id)) return save
      const sekarang = normalisasiDaftarKecil(save.daftarKecil)
      if (sekarang[action.jenis].includes(action.id)) return save
      return touch(save, {
        daftarKecil: { ...sekarang, [action.jenis]: [...sekarang[action.jenis], action.id] },
      })
    }
    case 'SELESAI_BAB_BARU_1': {
      // Satu aksi atomik: terapkan pilihan Bab 1 ke ceritaBaru (atau
      // keadaan awal bila belum mulai) dan tambahkan hadiahnya dalam
      // langkah yang sama. Hadiah hanya pada penyelesaian pertama;
      // ulangan dihitung ulang dari cuplikan awal bab.
      const hasil = terapkanBab1(save.ceritaBaru ?? freshCeritaBaru(), action.pilihan)
      if (!hasil.diterima) return save
      return touch(save, {
        ceritaBaru: hasil.cerita,
        coins: save.coins + hasil.hadiahKoin,
        koinDaun: (save.koinDaun ?? 0) + hasil.hadiahDaun,
      })
    }
    case 'SELESAI_BAB_BARU': {
      // Bab 2-6, atomik seperti Bab 1. Bab yang belum gilirannya
      // (tidak berurutan) ditolak logika cerita: save tidak berubah.
      if (!save.ceritaBaru) return save
      const hasil = terapkanBabUmum(save.ceritaBaru, action.bab, action.pilihan)
      if (!hasil.diterima) return save
      return touch(save, {
        ceritaBaru: hasil.cerita,
        coins: save.coins + hasil.hadiahKoin,
        koinDaun: (save.koinDaun ?? 0) + hasil.hadiahDaun,
      })
    }
    case 'SELESAI_MISI_TAMBAHAN_BARU': {
      // Misi tambahan sekali saja; ulangan ditolak logika cerita.
      // Boleh sebelum Bab 1: keadaan cerita awal dibuat di sini.
      const hasil = terapkanMisiTambahan(save.ceritaBaru ?? freshCeritaBaru(), action.misi)
      if (!hasil.diterima) return save
      return touch(save, {
        ceritaBaru: hasil.cerita,
        coins: save.coins + hasil.hadiahKoin,
      })
    }
    case 'SELESAI_PENILAIAN_BARU': {
      // Hari Penilaian: ending dari keadaan, galeri dicatat, hadiah
      // sekali per ending. Bab 6 belum selesai -> tidak berubah.
      if (!save.ceritaBaru) return save
      const hasil = terapkanPenilaianBaru(save.ceritaBaru)
      if (!hasil.diterima) return save
      return touch(save, {
        ceritaBaru: hasil.cerita,
        coins: save.coins + hasil.hadiahKoin,
      })
    }
    case 'ULANG_DARI_BAB_BARU': {
      // Hanya cuplikan keadaan cerita yang dipulihkan; koin, galeri,
      // dan registri hadiah tidak ikut mundur. Bab tanpa cuplikan
      // atau belum gilirannya: save tidak berubah.
      if (!save.ceritaBaru) return save
      const cerita = ulangDariBab(save.ceritaBaru, action.bab)
      if (cerita === save.ceritaBaru) return save
      return touch(save, { ceritaBaru: cerita })
    }
    case 'SET_VOLUME_MUSIK':
      return touch(save, { volumeMusik: clamp01(action.value) })
    case 'SET_VOLUME_EFEK':
      return touch(save, { volumeEfek: clamp01(action.value) })
    case 'SET_MODE_SATU_KETUKAN':
      return touch(save, { modeSatuKetukan: action.value })
    case 'SET_HIDE_NAME':
      return touch(save, { hideName: action.hideName })
    case 'DAILY_CHECKIN': {
      // Streak harian: hari ini sudah dihitung -> tidak berubah; kemarin
      // main -> lanjutkan; selain itu mulai dari 1. Pengali x2 aktif saat
      // streak mencapai 5 hari.
      const hariIni = hariLokal(new Date())
      if (save.streak.lastDay === hariIni) return save
      const kemarin = hariLokal(new Date(Date.now() - 86_400_000))
      const hitung = save.streak.lastDay === kemarin ? save.streak.count + 1 : 1
      return touch(save, {
        streak: { count: hitung, lastDay: hariIni, multiplierActive: hitung >= 5 },
      })
    }
    case 'FINISH_CAMPAIGN':
      // Tamat kampanye lama membuka Perintis (idempoten, tanpa koin).
      return touch(save, {
        completedAt: new Date().toISOString(),
        badges: badgesDenganPerintis(save.badges, true),
      })
    case 'MAJUKAN_DUNIA': {
      // majukanDunia murni: 0 hari berlalu mengembalikan referensi dunia
      // yang sama, dan reducer tidak menulis save dalam kasus itu.
      // Daftar peristiwa TIDAK disimpan di save — UI yang butuh teks
      // peristiwa memanggil majukanDunia() langsung dari save.dunia
      // sebelum dispatch (hasilnya identik, lihat dunia-hidup.ts).
      const duniaLama = save.dunia ?? freshDunia()
      const hasil = majukanDunia(duniaLama, action.sekarang, action.adaMisiBelumSelesai)
      if (hasil.dunia === duniaLama) return save
      // Drain harian: tiap hari berlalu lapar -5 dan haus -5 (maks 30 hari,
      // sama seperti majukanDunia). Hanya bar yang berkurang — tidak ada
      // progres atau koin yang hilang.
      const hariBerlalu = Math.min(
        30,
        selisihHariKalender(duniaLama.hariTerakhirKunjung, hariLokal(new Date(action.sekarang))),
      )
      return touch(save, {
        dunia: hasil.dunia,
        lapar: clampBar((save.lapar ?? 100) - 5 * hariBerlalu),
        haus: clampBar((save.haus ?? 100) - 5 * hariBerlalu),
      })
    }
    case 'PERAWATAN_DUNIA': {
      // Satu dispatch: fungsi murni + koin hasilnya ditambahkan di sini.
      // Pesan toast TIDAK dikembalikan reducer — UI memanggil fungsi murni
      // yang sama dari save.dunia sebelum dispatch (lihat dunia-hidup.ts).
      const duniaLama = save.dunia ?? freshDunia()
      let hasil: { dunia: DuniaHidup; koin: number; pesan: string }
      switch (action.aksi) {
        case 'siram':
          hasil = action.petakId
            ? siramTanaman(duniaLama, action.petakId, action.sekarang)
            : { dunia: duniaLama, koin: 0, pesan: '' }
          break
        case 'beriMakan':
          hasil = beriMakanMaggot(duniaLama, action.sekarang)
          break
        case 'bersihkan':
          hasil = bersihkanSampah(duniaLama)
          break
        case 'panen':
          hasil = action.petakId
            ? panenTanaman(duniaLama, action.petakId, action.sekarang)
            : { dunia: duniaLama, koin: 0, pesan: '' }
          break
        case 'panenKasgot':
          hasil = action.petakId
            ? panenKasgot(duniaLama, action.petakId, action.sekarang)
            : { dunia: duniaLama, koin: 0, pesan: '' }
          break
      }
      // Aksi yang tidak mengubah apa pun (koin 0 + referensi sama) tidak
      // menulis save — mis. panen tanaman yang belum siap.
      if (hasil.dunia === duniaLama && hasil.koin === 0) return save
      return touch(save, { dunia: hasil.dunia, coins: save.coins + hasil.koin })
    }
    case 'PILIH_CERITA': {
      // Pilihan terakhir menimpa pilihan sebelumnya di kunci yang sama;
      // status Pak Plastik hanya berubah bila opsi membawa fieldnya.
      const cerita = { ...(save.cerita ?? {}), [action.kunci]: action.opsi }
      return touch(save, {
        cerita,
        ...(action.pakPlastik ? { pakPlastik: action.pakPlastik } : {}),
      })
    }
    case 'ARKADE_KOIN': {
      // F13: koin arkade dibatasi 150/hari gabungan ketiga game. Batas
      // dihitung ulang di sini (sumber kebenaran) dari tanggal + total
      // hari ini yang tersimpan — pemanggil boleh mengirim koin yang
      // sudah dijepit, tapi kelebihan tetap dipotong di sini. Hari baru
      // memulai hitungan dari 0. Skor terbaik tetap diperbarui walau
      // koin yang diberikan 0 (batas sudah tercapai).
      const hariIni = hariLokal(new Date())
      const sudah = save.arkadeTanggal === hariIni ? (save.arkadeKoinHariIni ?? 0) : 0
      const koin = Math.max(0, Math.min(Math.max(0, action.koin), BATAS_KOIN_ARKADE_HARIAN - sudah))
      const arkade = save.arkade ?? { tangkap: 0, kuis: 0, trashketball: 0 }
      return touch(save, {
        coins: save.coins + koin,
        arkadeTanggal: hariIni,
        arkadeKoinHariIni: sudah + koin,
        arkade: { ...arkade, [action.game]: Math.max(arkade[action.game] ?? 0, Math.max(0, action.skor)) },
      })
    }
    case 'EARN_UANG':
      return touch(save, { uang: (save.uang ?? 0) + Math.max(0, action.amount) })
    case 'EARN_KOIN_DAUN':
      return touch(save, { koinDaun: (save.koinDaun ?? 0) + Math.max(0, action.amount) })
    case 'PULIHKAN':
      return touch(save, {
        lapar: clampBar((save.lapar ?? 100) + (action.lapar ?? 0)),
        haus: clampBar((save.haus ?? 100) + (action.haus ?? 0)),
      })
    case 'PAKAI_BEKAL_DARURAT': {
      // Satu aksi atomik — cek tanggal + pulihkan + catat tanggal dalam
      // satu langkah, supaya bekal darurat tidak bisa dipakai dua kali
      // di hari yang sama (batas 1x/hari, F3 yang diubah user).
      if ((save.bekalDaruratTanggal ?? null) === action.hariIni) return save
      return touch(save, {
        lapar: clampBar((save.lapar ?? 100) + BEKAL_DARURAT_LAPAR),
        bekalDaruratTanggal: action.hariIni,
      })
    }
    case 'BELI': {
      // Validasi di dalam reducer: dana kurang atau sudah dimiliki -> no-op.
      // Harga makanan/minuman memakai diskon Duta 25% bila buff Pin Duta
      // masih aktif dan tidak lemas (sama seperti yang ditampilkan Toko
      // Kantin: saat lemas diskon tidak berlaku, harga penuh yang ditagih).
      // Gear BISA dibeli ulang: pembelian yang berhasil memperbarui batas
      // akhir buff ke sekarang+10 menit (beli ulang saat masih aktif pun
      // memperpanjang dari sekarang, bukan menumpuk).
      const inventaris = save.inventaris ?? []
      const lemas = (save.lapar ?? 100) <= 0 || (save.haus ?? 100) <= 0
      const hargaKantin = (harga: number) =>
        save.pinDuta && buffAktif(save, 'pin-duta') && !lemas ? hargaDiskonDuta(harga) : harga
      if (action.jenis === 'makanan') {
        const item = MAKANAN.find((m) => m.id === action.id)
        if (!item || (save.uang ?? 0) < hargaKantin(item.harga)) return save
        return touch(save, {
          uang: (save.uang ?? 0) - hargaKantin(item.harga),
          lapar: clampBar((save.lapar ?? 100) + item.lapar),
        })
      }
      if (action.jenis === 'minuman') {
        const item = MINUMAN.find((m) => m.id === action.id)
        if (!item || (save.uang ?? 0) < hargaKantin(item.harga)) return save
        return touch(save, {
          uang: (save.uang ?? 0) - hargaKantin(item.harga),
          haus: clampBar((save.haus ?? 100) + item.haus),
        })
      }
      if (action.jenis === 'gear') {
        const item = GEAR.find((g) => g.id === action.id)
        if (!item || (save.koinDaun ?? 0) < item.hargaKoinDaun) return save
        return touch(save, {
          koinDaun: (save.koinDaun ?? 0) - item.hargaKoinDaun,
          inventaris: inventaris.includes(item.id) ? inventaris : [...inventaris, item.id],
          buffBerakhir: { ...(save.buffBerakhir ?? {}), [item.id]: Date.now() + BUFF_GEAR_MS },
        })
      }
      const item = KOSTUM.find((k) => k.id === action.id)
      if (!item || inventaris.includes(item.id) || (save.koinDaun ?? 0) < item.hargaKoinDaun) return save
      return touch(save, {
        koinDaun: (save.koinDaun ?? 0) - item.hargaKoinDaun,
        inventaris: [...inventaris, item.id],
      })
    }
    case 'BELI_ECO': {
      // Validasi di dalam reducer: item tidak dikenal atau Koin Hijau
      // kurang -> no-op. Sepatu Eco-Runner dan Pin Duta BISA dibeli ulang:
      // pembelian yang berhasil memperbarui batas akhir buff ke
      // sekarang+10 menit. Panel Surya tetap sekali beli (skor +20 sudah
      // masuk saat pembelian pertama, tidak boleh masuk dua kali).
      const item = ECO_SHOP.find((e) => e.id === action.id)
      if (!item || (save.coins ?? 0) < item.hargaKoinHijau) return save
      const koinSisa = save.coins - item.hargaKoinHijau
      const perbaruiBuff = (id: string): Record<string, number> => ({
        ...(save.buffBerakhir ?? {}),
        [id]: Date.now() + BUFF_GEAR_MS,
      })
      if (item.id === 'sepatu-eco') {
        return touch(save, { coins: koinSisa, sepatuEco: true, buffBerakhir: perbaruiBuff('sepatu-eco') })
      }
      if (item.id === 'pin-duta') {
        return touch(save, { coins: koinSisa, pinDuta: true, buffBerakhir: perbaruiBuff('pin-duta') })
      }
      if (item.id === 'panel-surya') {
        if (save.panelSurya) return save
        return touch(save, {
          coins: koinSisa,
          panelSurya: true,
          skorAdiwiyata: (save.skorAdiwiyata ?? 0) + SKOR_PANEL_SURYA,
        })
      }
      return save
    }
    case 'TANAM_POHON': {
      if ((save.koinDaun ?? 0) < HARGA_POHON_KOIN_DAUN) return save
      return touch(save, {
        koinDaun: (save.koinDaun ?? 0) - HARGA_POHON_KOIN_DAUN,
        pohonDitanam: (save.pohonDitanam ?? 0) + 1,
        report: { ...save.report, hijau: clampReport(save.report.hijau + POHON_HIJAU) },
        skorAdiwiyata: (save.skorAdiwiyata ?? 0) + SKOR_POHON,
      })
    }
    case 'PAKAI_KOSTUM': {
      if (action.id !== null && !(save.inventaris ?? []).includes(action.id)) return save
      // Sinkronkan penampilan.baju: sumber kebenaran gambar sejak Ruang
      // Ganti, supaya memakai kostum dari Toko/Profil tetap tampil.
      const penampilan = normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin)
      return touch(save, {
        kostumDipakai: action.id,
        penampilan: { ...penampilan, baju: action.id ?? 'seragam' },
      })
    }
    case 'BELI_PENAMPILAN': {
      // Beli + langsung pakai, atomik, bayar Koin Hijau (coins). Item
      // gratis/eksklusif tidak lewat sini; sudah dimiliki (termasuk
      // kepemilikan era Koin Daun) / Koin Hijau kurang -> tidak
      // mengubah apa pun (pesan jujur ditampilkan panel).
      const item = cariItemPenampilan(action.kategori, action.id)
      if (!item || item.harga === null || item.harga === 0) return save
      const inventaris = save.inventaris ?? []
      if (dimilikiItem(inventaris, item)) return save
      if (save.coins < item.harga) return save
      const penampilan: Penampilan = {
        ...normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin),
      }
      ;(penampilan as unknown as Record<string, string | null>)[action.kategori] = item.id
      return touch(save, {
        coins: save.coins - item.harga,
        inventaris: [...inventaris, item.inventarisId],
        penampilan,
        ...(action.kategori === 'baju'
          ? { kostumDipakai: KOSTUM.some((k) => k.id === item.id) ? item.id : null }
          : {}),
      })
    }
    case 'PAKAI_PENAMPILAN': {
      const penampilan: Penampilan = {
        ...normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin),
      }
      if (action.id === null) {
        // Melepas hanya untuk slot aksesoris.
        if (!SLOT_AKSESORIS.includes(action.kategori as SlotAksesoris)) return save
        ;(penampilan as unknown as Record<string, string | null>)[action.kategori] = null
        return touch(save, { penampilan })
      }
      const item = cariItemPenampilan(action.kategori, action.id)
      if (!item || !dimilikiItem(save.inventaris ?? [], item)) return save
      // Rambut harus dari daftar gender pemain.
      if (
        action.kategori === 'rambut' &&
        save.jenisKelamin &&
        !gayaRambutUntuk(save.jenisKelamin).some((i) => i.id === item.id)
      ) {
        return save
      }
      ;(penampilan as unknown as Record<string, string | null>)[action.kategori] = item.id
      return touch(save, {
        penampilan,
        ...(action.kategori === 'baju'
          ? { kostumDipakai: KOSTUM.some((k) => k.id === item.id) ? item.id : null }
          : {}),
      })
    }
    case 'ATUR_PENAMPILAN': {
      const penampilan = normalisasiPenampilan(
        { ...save.penampilan, ...action.patch },
        save.kostumDipakai,
        save.jenisKelamin,
      )
      return touch(save, { penampilan })
    }
    case 'PAKAI_SET_PENAMPILAN': {
      const set = SET_BONUS.find((x) => x.id === action.setId)
      if (!set || set.item.length === 0) return save
      const inventaris = save.inventaris ?? []
      const belumPunya = set.item.filter((i) => !dimilikiItem(inventaris, i))
      // Item eksklusif tidak dijual: set tidak bisa dibeli lengkap
      // sebelum item itu terbuka lewat aktivitas.
      if (belumPunya.some((i) => i.harga === null)) return save
      const total = belumPunya.reduce((n, i) => n + (i.harga ?? 0), 0)
      if (save.coins < total) return save
      const penampilan: Penampilan = {
        ...normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin),
      }
      for (const it of set.item) {
        const slot = SLOT_AKSESORIS.find((s) => it.inventarisId.startsWith(`${s}:`))
        if (slot) penampilan[slot] = it.id
      }
      return touch(save, {
        coins: save.coins - total,
        inventaris: [...inventaris, ...belumPunya.map((i) => i.inventarisId)],
        penampilan,
      })
    }
    case 'SIMPAN_PRESET_OUTFIT': {
      const nama = action.nama.trim().slice(0, 30)
      if (!nama) return save
      const penampilan = normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin)
      const { presetOutfit, ...pilihan } = penampilan
      const tanpaNamaSama = presetOutfit.filter((p) => p.nama !== nama)
      if (tanpaNamaSama.length >= 5) return save
      return touch(save, {
        penampilan: { ...penampilan, presetOutfit: [...tanpaNamaSama, { nama, pilihan }] },
      })
    }
    case 'MUAT_PRESET_OUTFIT': {
      const penampilan = normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin)
      const preset = penampilan.presetOutfit[action.indeks]
      if (!preset) return save
      const inventaris = save.inventaris ?? []
      const hasil: Penampilan = { ...penampilan }
      const kategori: KategoriPenampilan[] = [
        'rambut',
        'warnaRambut',
        'mata',
        'ekspresi',
        'alis',
        'baju',
        'bawah',
        'sepatu',
        ...SLOT_AKSESORIS,
      ]
      for (const k of kategori) {
        const id = preset.pilihan[k]
        if (id === null) {
          if (SLOT_AKSESORIS.includes(k as SlotAksesoris)) {
            ;(hasil as unknown as Record<string, string | null>)[k] = null
          }
          continue
        }
        const it = cariItemPenampilan(k, id)
        if (it && dimilikiItem(inventaris, it)) {
          ;(hasil as unknown as Record<string, string | null>)[k] = it.id
        }
      }
      if (
        save.jenisKelamin &&
        !gayaRambutUntuk(save.jenisKelamin).some((i) => i.id === hasil.rambut)
      ) {
        hasil.rambut = rambutBawaan(save.jenisKelamin)
      }
      hasil.warnaKulit = preset.pilihan.warnaKulit
      hasil.tipeBadan = preset.pilihan.tipeBadan
      hasil.tinggi = preset.pilihan.tinggi
      hasil.hijab = save.jenisKelamin === 'siswi' ? preset.pilihan.hijab : null
      return touch(save, {
        penampilan: hasil,
        kostumDipakai: KOSTUM.some((k) => k.id === hasil.baju) ? hasil.baju : null,
      })
    }
    case 'HAPUS_PRESET_OUTFIT': {
      const penampilan = normalisasiPenampilan(save.penampilan, save.kostumDipakai, save.jenisKelamin)
      if (!penampilan.presetOutfit[action.indeks]) return save
      return touch(save, {
        penampilan: {
          ...penampilan,
          presetOutfit: penampilan.presetOutfit.filter((_, i) => i !== action.indeks),
        },
      })
    }
    case 'KLAIM_HADIAH_HARIAN': {
      // Satu aksi atomik: cek klaim ganda + terapkan hadiah + catat tanggal
      // dalam satu langkah, supaya hadiah tidak bisa diklaim dua kali.
      // DAILY_CHECKIN (streak) tidak diutak-atik — sistem ini berdiri sendiri.
      const { siklus, bisaKlaim } = hadiahBerikutnya(
        save.hadiahTerakhir ?? null,
        save.hadiahSiklus ?? 1,
        action.hariIni,
      )
      if (!bisaKlaim) return save
      const hadiah = HADIAH_HARIAN[siklus - 1]
      if (!hadiah) return save
      return touch(save, {
        coins: save.coins + (hadiah.koinHijau ?? 0),
        uang: (save.uang ?? 0) + (hadiah.uang ?? 0),
        koinDaun: (save.koinDaun ?? 0) + (hadiah.koinDaun ?? 0),
        lapar: hadiah.pulihkan ? 100 : save.lapar,
        haus: hadiah.pulihkan ? 100 : save.haus,
        hadiahTerakhir: action.hariIni,
        hadiahSiklus: siklus,
      })
    }
    case 'SET_PETA_AKTIF':
      return touch(save, { petaAktif: action.peta })
    case 'TERIMA_UANG_SAKU': {
      // Satu aksi atomik: cek tanggal + beri uang dan sarapan + catat tanggal
      // dalam satu langkah, supaya tidak bisa diklaim dua kali di hari sama.
      if ((save.ibuTanggal ?? null) === action.hariIni) return save
      return touch(save, {
        uang: (save.uang ?? 0) + 5000,
        lapar: clampBar((save.lapar ?? 100) + 40),
        ibuTanggal: action.hariIni,
      })
    }
    case 'ISTIRAHAT_KASUR': {
      // B-7: satu aksi atomik — cek tanggal + pulihkan + catat tanggal
      // dalam satu langkah, supaya kasur tidak bisa dipakai dua kali
      // di hari yang sama.
      if ((save.kasurTanggal ?? null) === action.hariIni) return save
      return touch(save, {
        lapar: clampBar((save.lapar ?? 100) + 30),
        haus: clampBar((save.haus ?? 100) + 30),
        kasurTanggal: action.hariIni,
      })
    }
    case 'MINUM_KULKAS': {
      // Satu aksi atomik — cek timestamp + pulihkan + catat timestamp
      // dalam satu langkah, supaya kulkas tidak bisa di-spam: minum kedua
      // dalam 30 menit tidak mengubah apa pun.
      const terakhir = save.kulkasTerakhir ?? null
      if (terakhir !== null && action.sekarang - terakhir < KULKAS_JEDA_MS) return save
      return touch(save, {
        haus: clampBar((save.haus ?? 100) + 30),
        kulkasTerakhir: action.sekarang,
      })
    }
    case 'PUNGUT_SAMPAH': {
      const duniaLama = save.dunia ?? freshDunia()
      if (duniaLama.sampahLiar <= 0) return save
      // Item tidak dikenal (bukan dari WASTE_ITEMS) tidak disimpan — tas
      // hanya berisi item yang bisa dipilah.
      if (!WASTE_ITEMS.some((w) => w.icon === action.item)) return save
      const dibawa = { ...(save.sampahDibawa ?? {}) }
      dibawa[action.item] = (dibawa[action.item] ?? 0) + 1
      return touch(save, {
        dunia: { ...duniaLama, sampahLiar: duniaLama.sampahLiar - 1 },
        sampahDibawa: dibawa,
      })
    }
    case 'PILAH_SAMPAH': {
      const dibawa = { ...(save.sampahDibawa ?? {}) }
      const jumlah = dibawa[action.item] ?? 0
      // Bak item ini (satu-satunya sumber kebenaran: WASTE_ITEMS).
      const bakBenar = WASTE_ITEMS.find((w) => w.icon === action.item)?.bin
      if (jumlah <= 0 || !bakBenar || action.bak !== bakBenar) return save
      // Pilah 1 item per ketukan (bukan seluruh tumpukan sekaligus).
      if (jumlah <= 1) delete dibawa[action.item]
      else dibawa[action.item] = jumlah - 1
      return touch(save, {
        sampahDibawa: dibawa,
        coins: save.coins + HADIAH_PILAH_KOIN,
        uang: (save.uang ?? 0) + HADIAH_PILAH_UANG,
      })
    }
    case 'SETOR_BANK_SAMPAH': {
      const { jumlah, uang, koin } = hitungSetoran(save.sampahDibawa ?? {})
      if (jumlah <= 0) return save
      return touch(save, {
        sampahDibawa: {},
        coins: save.coins + koin,
        uang: (save.uang ?? 0) + uang,
      })
    }
    case 'PAKAI_BEKAL': {
      // Jatah bekal harian: 1x/hari, 2x/hari bila buff Lunch Box masih
      // aktif (buff kedaluwarsa -> kembali 1x/hari dan +30 lapar).
      // Tanggal berganti -> hitungan hari itu mulai dari 0 lagi.
      const hariIni = hariLokal(new Date())
      const punyaLunchBox = (save.inventaris ?? []).includes('lunch-box') && buffAktif(save, 'lunch-box')
      const jatah = punyaLunchBox ? BEKAL_JATAH_LUNCH_BOX : BEKAL_JATAH
      const dipakaiHariIni = save.bekalTanggal === hariIni ? (save.bekalDipakai ?? 0) : 0
      if (dipakaiHariIni >= jatah) return save
      const pulih = punyaLunchBox ? BEKAL_LAPAR_LUNCH_BOX : BEKAL_LAPAR
      return touch(save, {
        lapar: clampBar((save.lapar ?? 100) + pulih),
        bekalTanggal: hariIni,
        bekalDipakai: dipakaiHariIni + 1,
      })
    }
    case 'SET_SEKOLAH_HIJAU':
      return touch(save, { sekolahHijau: action.state })
    default:
      return save
  }
}

interface CampaignContextValue {
  save: CampaignSave
  dispatch: React.Dispatch<CampaignAction>
  /** True setelah simpanan server selesai dimuat (mount pertama). */
  hydrated: boolean
  /** Status sinkronisasi simpanan ke server (server-saja) — dibaca HUD. */
  statusSinkron: StatusSinkron
  /** Gate buka game: non-null bila game belum boleh mulai (butuh
   * internet / server belum bisa dihubungi / belum login). */
  gate: { alasan: 'offline' | 'tidak-tersedia' | 'belum-login' } | null
  /** Coba lagi memuat simpanan server (tombol "Coba lagi" di gate). */
  muatUlang: () => void
  /** Kirim simpanan terkini sekarang juga (flush) dan tunggu hasilnya —
   * dipakai dialog Keluar supaya kiriman terakhir selesai sebelum
   * navigasi (audit A2). Mengembalikan status sinkron sesudahnya. */
  simpanSekarang: () => Promise<StatusSinkron>
}

/**
 * Aksi yang memicu kirim cepat ke server — momen penting saja, BUKAN
 * tiap state berubah: tahap/misi selesai, hadiah diklaim (harian dan
 * naik level), barang dibeli (kantin, Eco-Shop, tanam pohon, dan
 * penampilan Ruang Ganti termasuk pakai set berbayar), koin arkade,
 * pilah/setor/pungut sampah, perawatan dunia berkoin, selesai
 * Teka-Teki Bak, pilihan dialog NPC, pilihan cerita, uang saku Ibu,
 * preset outfit disimpan, tamat, dan mulai dari awal. Aksi ekonomi
 * dan pilihan yang tidak bisa diulang ini masuk tonggak supaya tidak
 * menunggu interval 60 detik di memori (audit A1). Pengaturan dan
 * ganti penampilan gratis tetap lewat interval 60 detik / sembunyikan
 * tab, tetapi pil statusnya tetap berubah segera saat dispatch.
 * START_NEW memakai `paksa` supaya reset juga naik ke server (kalau
 * tidak, server menyimpan progres lama dan bisa mengembalikannya).
 */
const AKSI_TONGGAK = new Set<CampaignAction['type']>([
  'COMPLETE_STAGE',
  'COMPLETE_CHAPTER',
  'COMPLETE_TUGAS_STAGE',
  'COMPLETE_TUGAS',
  'KLAIM_HADIAH_HARIAN',
  'KLAIM_HADIAH_LEVEL',
  'BELI',
  'BELI_ECO',
  'BELI_PENAMPILAN',
  'PAKAI_SET_PENAMPILAN',
  'SIMPAN_PRESET_OUTFIT',
  'TANAM_POHON',
  'ARKADE_KOIN',
  'EARN_COINS',
  'EARN_UANG',
  'EARN_KOIN_DAUN',
  'PERAWATAN_DUNIA',
  'PUNGUT_SAMPAH',
  'PILAH_SAMPAH',
  'SETOR_BANK_SAMPAH',
  'SELESAI_TEKA_TEKI',
  'SELESAI_BAB_BARU_1',
  'SELESAI_BAB_BARU',
  'SELESAI_MISI_TAMBAHAN_BARU',
  'SELESAI_PENILAIAN_BARU',
  'ULANG_DARI_BAB_BARU',
  'PILIH_DIALOG_NPC',
  'PILIH_CERITA',
  'TERIMA_UANG_SAKU',
  'ISTIRAHAT_KASUR',
  'EARN_BADGE',
  'UNLOCK_CARD',
  'ADD_SPECIES',
  'FINISH_CAMPAIGN',
  'START_NEW',
  'SET_SEKOLAH_HIJAU',
])

const CampaignContext = createContext<CampaignContextValue | null>(null)

export function CampaignProvider({ children }: { children: ReactNode }) {
  const [save, dispatchAsli] = useReducer(reducer, undefined, () => freshSave())
  const [hydrated, setHydrated] = useState(false)
  const saveRef = useRef(save)
  saveRef.current = save

  // --- Sinkronisasi server (server-saja) ---
  // Status dibaca HUD; dispatch dibungkus supaya aksi tonggak (misi
  // selesai, hadiah diklaim, barang dibeli, ...) menjadwalkan satu
  // kiriman ke server. Tidak ada lagi autosave lokal: state bermain
  // hanya di memori, simpanan hanya di akun.
  const [statusSinkron, setStatusSinkron] = useState<StatusSinkron>(bacaStatusSinkron())
  const [gate, setGate] = useState<{ alasan: 'offline' | 'tidak-tersedia' | 'belum-login' } | null>(null)
  useEffect(() => langgananStatusSinkron(setStatusSinkron), [])
  const mintaKirimRef = useRef<{ paksa: boolean; segera: boolean } | null>(null)
  const timerKirimRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  /** Reset "Mulai dari Awal" yang belum dikonfirmasi server: kiriman
   * berikutnya (tonggak, interval, sembunyikan tab, flush Keluar)
   * wajib memakai `paksa`, kalau tidak simpanan segar tanpa progres
   * tidak pernah naik dan progres lama kembali. Dibersihkan hanya
   * setelah server mengonfirmasi kiriman paksa itu. */
  const paksaBelumTerkirimRef = useRef(false)
  const dispatch = useCallback(
    (action: CampaignAction) => {
      if (AKSI_TONGGAK.has(action.type)) {
        // Penyelesaian bab/misi/penilaian dan tahap lama dikirim
        // segera tanpa jeda 2 detik: pemain yang langsung menutup
        // tab atau memuat ulang sesudah panel hasil tidak boleh
        // kehilangan penyelesaian itu.
        const segera =
          action.type.startsWith('SELESAI_') ||
          action.type.startsWith('COMPLETE_') ||
          action.type === 'FINISH_CAMPAIGN'
        mintaKirimRef.current = { paksa: action.type === 'START_NEW', segera }
        if (action.type === 'START_NEW') paksaBelumTerkirimRef.current = true
      }
      // Audit A1: pil status berubah jadi belum tersimpan SEGERA saat
      // dispatch, bukan menunggu kiriman tonggak (jeda 2 detik) atau
      // interval 60 detik. LOAD dikecualikan (itu simpanan server yang
      // baru dimuat). Aksi pengaturan pada simpanan yang masih kosong
      // tanpa progres tidak ditandai: belum ada baris server dan
      // keadaan kosong memang keadaan tersimpan yang dirancang.
      if (
        action.type !== 'LOAD' &&
        (AKSI_TONGGAK.has(action.type) || hasProgress(saveRef.current))
      ) {
        tandaiBelumTersimpan()
      }
      dispatchAsli(action)
    },
    [dispatchAsli],
  )

  // Flush simpanan terkini sekarang juga (dialog Keluar, audit A2):
  // batalkan timer tonggak yang menunggu, kirim versi terbaru, dan
  // kembalikan status sesudahnya. Pemanggil membatasi waktu tunggunya
  // sendiri supaya pemain tidak terkunci bila jaringan menggantung.
  const simpanSekarang = useCallback(async (): Promise<StatusSinkron> => {
    if (timerKirimRef.current !== null) {
      clearTimeout(timerKirimRef.current)
      timerKirimRef.current = null
    }
    mintaKirimRef.current = null
    const paksa = paksaBelumTerkirimRef.current
    const hasil = await kirimSimpanan(saveRef.current, { paksa })
    if (paksa && (hasil.hasil === 'tersimpan' || hasil.hasil === 'sudah-terkini')) {
      paksaBelumTerkirimRef.current = false
    }
    return bacaStatusSinkron()
  }, [])

  // Kirim yang dijadwalkan aksi tonggak: dijeda 2 detik (supaya beberapa
  // aksi berurutan — mis. pilah beberapa sampah — jadi satu kiriman) dan
  // memakai saveRef supaya yang dikirim selalu versi terbaru.
  useEffect(() => {
    if (!hydrated || !mintaKirimRef.current) return
    const { paksa, segera } = mintaKirimRef.current
    mintaKirimRef.current = null
    if (timerKirimRef.current !== null) {
      if (!segera) return
      // Kiriman penyelesaian tidak menunggu timer tonggak lama.
      clearTimeout(timerKirimRef.current)
      timerKirimRef.current = null
    }
    timerKirimRef.current = setTimeout(() => {
      timerKirimRef.current = null
      // Baca penanda paksa saat timer berbunyi, bukan saat dijadwalkan:
      // START_NEW bisa datang selagi timer tonggak lama menunggu, dan
      // kiriman ini tetap wajib paksa.
      const paksaKirim = paksa || paksaBelumTerkirimRef.current
      void kirimSimpanan(saveRef.current, { paksa: paksaKirim }).then((hasil) => {
        if (paksaKirim && (hasil.hasil === 'tersimpan' || hasil.hasil === 'sudah-terkini')) {
          paksaBelumTerkirimRef.current = false
        }
      })
    }, segera ? 0 : 2_000)
  }, [save, hydrated])

  // Pemuatan awal (server-saja + migrasi lokal satu kali): muat simpanan
  // server, terapkan hasilnya, lalu tandai hydrated. Bila server tidak
  // bisa dihubungi / offline / belum login, tampilkan gate — game BELUM
  // boleh mulai, dan kunci lokal TIDAK dihapus (lihat sync.ts).
  // `muatUlang` dipakai tombol "Coba lagi" di gate.
  const dibatalkanRef = useRef(false)
  useEffect(() => {
    dibatalkanRef.current = false
    return () => {
      dibatalkanRef.current = true
    }
  }, [])
  const muatUlang = useCallback(() => {
    setGate(null)
    void muatSimpananAwal().then((keputusan) => {
      if (dibatalkanRef.current) return
      if (keputusan.hasil === 'ok') {
        dispatch({ type: 'LOAD', save: keputusan.save })
        setHydrated(true)
      } else {
        setGate({ alasan: keputusan.alasan })
      }
    })
  }, [dispatch])
  useEffect(() => {
    muatUlang()
  }, [muatUlang])

  // Percobaan ulang terjadwal memakai simpanan terkini dari provider ini.
  useEffect(() => {
    setPemasokSimpanan(() => saveRef.current)
    // Simpanan server lebih baru ditangani diam diam di latar:
    // gabungannya langsung dipakai layar ini, tanpa panel penjelasan.
    setPenerimaGabungan((saveGabungan) => {
      dispatchAsli({ type: 'LOAD', save: saveGabungan })
    })
    return () => setPenerimaGabungan(null)
  }, [dispatchAsli])

  // Kirim tiap 60 detik bila ada perubahan sejak kiriman terakhir
  // (kirimSimpanan sendiri tidak memanggil jaringan bila tidak ada yang
  // berubah — jadi interval ini murah).
  useEffect(() => {
    const interval = setInterval(() => {
      const paksa = paksaBelumTerkirimRef.current
      void kirimSimpanan(saveRef.current, { paksa }).then((hasil) => {
        if (paksa && (hasil.hasil === 'tersimpan' || hasil.hasil === 'sudah-terkini')) {
          paksaBelumTerkirimRef.current = false
        }
      })
    }, 60_000)
    return () => clearInterval(interval)
  }, [])

  // Check-in harian sekali per buka: hitung streak berurutan (berjalan
  // setelah save dimuat, karena butuh nilai lastDay yang tersimpan).
  const checkinRef = useRef(false)
  useEffect(() => {
    if (!hydrated || checkinRef.current) return
    checkinRef.current = true
    dispatch({ type: 'DAILY_CHECKIN' })
  }, [hydrated])

  // Lencana streak: dibuka saat streak mencapai 5 hari berturut-turut.
  useEffect(() => {
    if (hydrated && save.streak.count >= 5 && !save.badges.includes('streak-5-hari')) {
      dispatch({ type: 'EARN_BADGE', badgeId: 'streak-5-hari' })
    }
  }, [hydrated, save.streak.count, save.badges])

  // Sinkronkan pengaturan suara ke AudioManager setiap kali berubah
  // (termasuk saat pertama dimuat dari server).
  useEffect(() => {
    syncSettings({ musik: save.volumeMusik, efek: save.volumeEfek, muted: save.muted })
  }, [save.volumeMusik, save.volumeEfek, save.muted])

  // Usaha terakhir menyimpan ke server saat tab disembunyikan/ditutup
  // (POST keepalive — sempat terkirim saat tab ditutup), dan kirim ulang
  // simpanan memori begitu online lagi (sekali, via jalur kirim biasa —
  // tanpa antrean lokal). Bila tab ditutup saat offline, progres yang
  // belum tersimpan hilang (konsekuensi yang sudah disetujui user).
  useEffect(() => {
    const kirimSegera = () => {
      void kirimSimpanan(saveRef.current, {
        segera: true,
        paksa: paksaBelumTerkirimRef.current,
      })
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        kirimSegera()
      }
    }
    const onOnline = () => {
      const paksa = paksaBelumTerkirimRef.current
      void kirimSimpanan(saveRef.current, { paksa }).then((hasil) => {
        if (paksa && (hasil.hasil === 'tersimpan' || hasil.hasil === 'sudah-terkini')) {
          paksaBelumTerkirimRef.current = false
        }
      })
    }
    window.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', kirimSegera)
    window.addEventListener('online', onOnline)
    return () => {
      window.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', kirimSegera)
      window.removeEventListener('online', onOnline)
    }
  }, [])

  // Nilai konteks dimemoisasi: konsumen hanya dirender ulang bila
  // simpanan/status/gate benar-benar berubah, bukan tiap render
  // provider (audit performa 18 Des 2026).
  const nilaiKonteks = useMemo<CampaignContextValue>(
    () => ({ save, dispatch, hydrated, statusSinkron, gate, muatUlang, simpanSekarang }),
    [save, dispatch, hydrated, statusSinkron, gate, muatUlang, simpanSekarang],
  )
  return <CampaignContext.Provider value={nilaiKonteks}>{children}</CampaignContext.Provider>
}

export function useCampaign(): CampaignContextValue {
  const ctx = useContext(CampaignContext)
  if (!ctx) throw new Error('useCampaign harus dipakai di dalam CampaignProvider')
  return ctx
}

/** Bab terbuka bila bab sebelumnya sudah selesai; Gerbang selalu terbuka. */
export function selectChapterUnlocked(save: CampaignSave, chapterId: ChapterId): boolean {
  const index = CHAPTER_ORDER.indexOf(chapterId)
  if (index <= 0) return true
  return save.chapters[CHAPTER_ORDER[index - 1]].done
}

/** Kedelapan Misi Kader tersedia sejak awal; tidak berantai seperti bab utama. */
export function selectTugasUnlocked(save: CampaignSave, tugasId: TugasKaderId): boolean {
  void save
  void tugasId
  return true
}

/**
 * Kurangi animasi yang berlaku untuk pemain ini: pilihan akun bila
 * sudah pernah memilih, selain itu prefers-reduced-motion perangkat.
 * Dipakai semua bab, misi tambahan, Hari Penilaian, dan Profil
 * supaya pilihannya sama di mana pun (S7).
 */
export function kurangiAnimasiEfektif(save: Pick<CampaignSave, 'kurangiAnimasi'>): boolean {
  if (typeof save.kurangiAnimasi === 'boolean') return save.kurangiAnimasi
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}
