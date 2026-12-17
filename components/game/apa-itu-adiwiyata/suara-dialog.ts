'use client'

// Suara dialog NPC. Jalur utama: audio natural Bahasa Indonesia yang
// dibuatkan per baris dialog statis (Supertonic 3, lisensi model
// OpenRAIL-M; lihat catatan regenerasi di manifest) dan di-host di
// /game/audio-dialog/, dimuat malas saat baris itu tampil, dengan
// preload satu baris ke depan supaya suara tidak tertinggal teks.
// Baris dinamis tanpa berkas audio jatuh ke speechSynthesis bawaan
// perangkat dengan profil nada/kecepatan per NPC. Suara berhenti
// setiap kali baris berganti atau dialog ditutup, jadi tidak pernah
// menumpuk. Toggle "Suara dialog" dan mute utama diatur pemanggil.

import { useEffect } from 'react'
import { AUDIO_DIALOG } from '@/lib/apa-itu-adiwiyata/content/audio-dialog-manifest'

export interface ProfilSuara {
  pitch: number
  rate: number
}

// Profil cadangan speechSynthesis untuk 20 NPC + Narator. Nada dijaga
// di rentang 0,75-1,35 supaya ucapan tetap jelas di voice Indonesia
// perangkat yang kualitasnya terbatas.
const PROFIL: Record<string, ProfilSuara> = {
  ibu: { pitch: 1.05, rate: 0.95 },
  magi: { pitch: 1.35, rate: 1.08 },
  'pak-plastik': { pitch: 0.75, rate: 0.92 },
  'kang-kantin': { pitch: 0.85, rate: 1.0 },
  'pak-kebun': { pitch: 0.8, rate: 0.88 },
  'mbak-rani': { pitch: 1.15, rate: 1.0 },
  'bu-sari': { pitch: 1.0, rate: 0.92 },
  dimas: { pitch: 1.2, rate: 1.05 },
  sinta: { pitch: 1.3, rate: 1.05 },
  'npc-tangkap-sampah': { pitch: 1.1, rate: 1.1 },
  'npc-kuis': { pitch: 1.25, rate: 1.05 },
  'npc-trashketball': { pitch: 0.95, rate: 1.08 },
  'npc-bank-sampah': { pitch: 0.95, rate: 1.08 },
  'npc-lingkungan-sehat': { pitch: 0.85, rate: 0.94 },
  'npc-edu-lingkungan': { pitch: 1.2, rate: 1.03 },
  'npc-inovasi-hijau': { pitch: 1.05, rate: 1.03 },
  'npc-kantin-hijau': { pitch: 1.1, rate: 0.98 },
  'npc-data-hijau': { pitch: 1.0, rate: 1.0 },
  'npc-eco-communication': { pitch: 1.15, rate: 1.04 },
  'npc-jejaring-hijau': { pitch: 0.9, rate: 0.98 },
  narator: { pitch: 0.95, rate: 0.97 },
  Magi: { pitch: 1.35, rate: 1.08 },
  'Pak Plastik': { pitch: 0.75, rate: 0.92 },
  Narator: { pitch: 0.95, rate: 0.97 },
  // Nama tampil tokoh cerita baru (bab, misi tambahan, Hari Penilaian).
  Ibu: { pitch: 1.05, rate: 0.95 },
  Dimas: { pitch: 1.2, rate: 1.05 },
  'Kang Kantin': { pitch: 0.85, rate: 1.0 },
  'Mbak Rani': { pitch: 1.15, rate: 1.0 },
  'Pak Kebun': { pitch: 0.8, rate: 0.88 },
  Sinta: { pitch: 1.3, rate: 1.05 },
  'Kak Naya': { pitch: 1.25, rate: 1.03 },
  'Bu Sari': { pitch: 1.0, rate: 0.92 },
  Penilai: { pitch: 1.0, rate: 0.94 },
  Raka: { pitch: 1.15, rate: 1.05 },
}

const PROFIL_BAWAAN: ProfilSuara = { pitch: 1.0, rate: 1.0 }

export function profilSuara(id: string): ProfilSuara {
  // Baris grup kelas tampil sebagai "Grup kelas · Nama".
  const nama = id.startsWith('Grup kelas · ') ? id.slice('Grup kelas · '.length) : id
  return PROFIL[nama] ?? PROFIL_BAWAAN
}

/** Nama tampil tokoh -> id NPC berkas audio. Dialog misi baru memakai
 * nama tampil (mis. 'Ibu', 'Penilai', 'Grup kelas · Sinta'); berkas
 * audionya memakai id kanonis yang sama dengan skrip pembuat audio. */
const ID_KANONIS: Record<string, string> = {
  Ibu: 'ibu',
  Magi: 'magi',
  'Pak Plastik': 'pak-plastik',
  Dimas: 'dimas',
  Sinta: 'sinta',
  'Kang Kantin': 'kang-kantin',
  'Mbak Rani': 'mbak-rani',
  'Pak Kebun': 'pak-kebun',
  'Bu Sari': 'bu-sari',
  'Kak Naya': 'kak-naya',
  Penilai: 'penilai',
  Raka: 'raka',
  'Teman Raka': 'teman-raka',
  'Hasil cek': 'hasil-cek',
  Narator: 'narator',
}

function normalisasiId(id: string): string {
  const nama = id.startsWith('Grup kelas · ') ? id.slice('Grup kelas · '.length) : id
  return ID_KANONIS[nama] ?? id
}

/** FNV-1a 64-bit atas 'npc|teks', 12 hex pertama. Harus sama persis
 * dengan hash_baris di skrip pembuat audio. */
export function hashBarisDialog(npcId: string, teks: string): string {
  let h = 0xcbf29ce484222325n
  for (const b of new TextEncoder().encode(`${npcId}|${teks}`)) {
    h ^= BigInt(b)
    h = (h * 0x100000001b3n) & 0xffffffffffffffffn
  }
  return h.toString(16).padStart(16, '0').slice(0, 12)
}

/** Versi berkas audio dialog. Nama berkas mengandung hash TEKS, bukan
 * hash isi audio, dan header cache-nya immutable setahun: setiap
 * perbaikan isi audio (mis. suara bersih 17 Des 2026 yang mengganti
 * rekaman pembaca prompt dengan nama sama) WAJIB menaikkan versi ini
 * dan mengganti nama berkas + manifest, supaya cache lama di HP
 * pemain tidak menyajikan rekaman lama lagi (audit kode S5). */
export const VERSI_AUDIO_DIALOG = 'v2'

/** URL audio natural baris ini bila berkasnya ada, selain itu null. */
export function urlAudioDialog(idNpc: string, teks: string): string | null {
  const id = normalisasiId(idNpc)
  const kunci = `${id}-${hashBarisDialog(id, teks.trim())}-${VERSI_AUDIO_DIALOG}`
  return AUDIO_DIALOG.has(kunci) ? `/game/audio-dialog/${kunci}.mp3` : null
}

// Elemen terpisah khusus preload baris berikutnya: tidak pernah
// diputar dari sini, hanya menghangatkan cache peramban.
let elemenPreload: HTMLAudioElement | null = null
let urlPreloadTerakhir: string | null = null

/** Muat duluan audio satu baris dialog (baris berikutnya) tanpa
 * memutarnya dan tanpa mengganggu baris yang sedang bersuara. */
export function preloadAudioDialog(idNpc: string, teks: string): void {
  if (typeof window === 'undefined') return
  const url = urlAudioDialog(idNpc, teks.trim())
  if (!url || url === urlPreloadTerakhir) return
  urlPreloadTerakhir = url
  try {
    if (!elemenPreload) {
      elemenPreload = new Audio()
      elemenPreload.preload = 'auto'
    }
    elemenPreload.src = url
    elemenPreload.load()
  } catch {
    // Preload gagal: barisnya tetap dimuat saat tampil nanti.
  }
}

// Satu elemen audio dipakai ulang untuk semua baris: baris baru selalu
// menghentikan baris lama, tidak pernah menumpuk.
let elemenAudio: HTMLAudioElement | null = null
let tokenPutar = 0

function hentikanAudio(): void {
  tokenPutar += 1
  if (elemenAudio) {
    elemenAudio.pause()
  }
}

let suaraCache: SpeechSynthesisVoice | null | undefined

function suaraIndonesia(): SpeechSynthesisVoice | null {
  if (suaraCache !== undefined) return suaraCache
  try {
    const daftar = window.speechSynthesis.getVoices()
    if (daftar.length === 0) {
      // Daftar voice dimuat asinkron di Chrome: tunggu voiceschanged
      // sekali, jangan kunci cache pada hasil kosong.
      window.speechSynthesis.addEventListener(
        'voiceschanged',
        () => {
          suaraCache = undefined
        },
        { once: true },
      )
      return null
    }
    suaraCache =
      daftar.find((v) => v.lang.toLowerCase().startsWith('id')) ??
      daftar.find((v) => v.lang.toLowerCase().includes('indonesia')) ??
      null
    return suaraCache
  } catch {
    return null
  }
}

function bacakanCadangan(idNpc: string, teks: string, volume: number): void {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const bersih = teks.trim()
    if (!bersih) return
    window.speechSynthesis.cancel()
    const profil = profilSuara(idNpc)
    // Pecah per kalimat supaya jeda antar kalimat terasa manusiawi dan
    // utterance panjang tidak terpotong di sebagian peramban.
    const kalimat = bersih.match(/[^.!?]+[.!?]+["']?\s*|[^.!?]+$/g) ?? [bersih]
    for (const k of kalimat) {
      const ucapan = new SpeechSynthesisUtterance(k.trim())
      ucapan.pitch = profil.pitch
      ucapan.rate = profil.rate
      ucapan.volume = Math.max(0, Math.min(1, volume))
      const suara = suaraIndonesia()
      if (suara) {
        ucapan.voice = suara
        ucapan.lang = suara.lang
      } else {
        ucapan.lang = 'id-ID'
      }
      window.speechSynthesis.speak(ucapan)
    }
  } catch {
    // Suara gagal di perangkat ini: dialog tetap terbaca sebagai teks.
  }
}

/** Hentikan suara dialog yang sedang berjalan (audio natural maupun
 * cadangan). Aman dipanggil kapan saja. */
export function hentikanSuaraDialog(): void {
  hentikanAudio()
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  } catch {
    // Perangkat tanpa speechSynthesis: diam saja.
  }
}

/** Bacakan satu baris dialog sebagai NPC tertentu: audio natural bila
 * berkasnya ada, selain itu speechSynthesis. Baris sebelumnya selalu
 * dihentikan dulu supaya suara tidak menumpuk. */
export function bacakanDialog(idNpc: string, teks: string, volume = 1): void {
  const bersih = teks.trim()
  if (!bersih || typeof window === 'undefined') return
  hentikanSuaraDialog()
  const url = urlAudioDialog(idNpc, bersih)
  if (!url) {
    bacakanCadangan(idNpc, bersih, volume)
    return
  }
  const token = ++tokenPutar
  try {
    if (!elemenAudio) {
      elemenAudio = new Audio()
      elemenAudio.preload = 'auto'
    }
    elemenAudio.src = url
    elemenAudio.volume = Math.max(0, Math.min(1, volume))
    elemenAudio.onerror = () => {
      if (token === tokenPutar) bacakanCadangan(idNpc, bersih, volume)
    }
    void elemenAudio.play().catch(() => {
      if (token === tokenPutar) bacakanCadangan(idNpc, bersih, volume)
    })
  } catch {
    bacakanCadangan(idNpc, bersih, volume)
  }
}

/**
 * Bacakan baris dialog yang sedang tampil. `kunci` berubah tiap baris
 * berganti (mis. `${npcId}:${indeks}`), jadi suara lama berhenti dan
 * baris baru dibacakan. Saat komponen lepas atau `aktif` mati, suara
 * dihentikan.
 */
export function useSuaraDialog(
  kunci: string | null,
  idNpc: string,
  teks: string | null,
  aktif: boolean,
  volume = 1,
  berikutnya?: { idNpc: string; teks: string } | null,
): void {
  const berikutnyaId = berikutnya?.idNpc ?? null
  const berikutnyaTeks = berikutnya?.teks ?? null
  useEffect(() => {
    if (!aktif || !kunci || !teks) {
      hentikanSuaraDialog()
      return
    }
    bacakanDialog(idNpc, teks, volume)
    // Preload baris berikutnya selagi baris ini bersuara (audit kode S6).
    if (berikutnyaId && berikutnyaTeks) preloadAudioDialog(berikutnyaId, berikutnyaTeks)
    return () => hentikanSuaraDialog()
    // teks sengaja tidak jadi dependensi: kunci sudah mewakili barisnya,
    // dan teks yang sama di baris berbeda tetap harus dibacakan ulang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kunci, idNpc, aktif, volume, berikutnyaId, berikutnyaTeks])
}
