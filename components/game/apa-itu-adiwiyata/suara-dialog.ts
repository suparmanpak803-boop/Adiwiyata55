'use client'

// Suara dialog NPC memakai speechSynthesis bawaan perangkat. Tiap NPC
// punya nada (pitch) dan kecepatan sendiri supaya bisa dibedakan walau
// suara dasarnya sama. Bahasa Indonesia (id-ID) dipilih bila perangkat
// punya; bila tidak ada, suara bawaan perangkat dipakai apa adanya dan
// tidak ada error. Suara berhenti setiap kali baris berganti atau dialog
// ditutup, jadi tidak pernah menumpuk.

import { useEffect } from 'react'

export interface ProfilSuara {
  pitch: number
  rate: number
}

const PROFIL: Record<string, ProfilSuara> = {
  ibu: { pitch: 1.05, rate: 0.95 },
  magi: { pitch: 1.6, rate: 1.08 },
  'pak-plastik': { pitch: 0.65, rate: 0.92 },
  'kang-kantin': { pitch: 0.85, rate: 1.0 },
  'pak-kebun': { pitch: 0.75, rate: 0.88 },
  'mbak-rani': { pitch: 1.15, rate: 1.0 },
  'bu-sari': { pitch: 1.0, rate: 0.92 },
  dimas: { pitch: 1.2, rate: 1.05 },
  sinta: { pitch: 1.3, rate: 1.05 },
  'npc-tangkap-sampah': { pitch: 1.1, rate: 1.1 },
  'npc-kuis': { pitch: 1.25, rate: 1.05 },
  'npc-trashketball': { pitch: 0.95, rate: 1.08 },
  Narator: { pitch: 0.95, rate: 0.98 },
  Magi: { pitch: 1.6, rate: 1.08 },
  'Pak Plastik': { pitch: 0.65, rate: 0.92 },
}

const PROFIL_BAWAAN: ProfilSuara = { pitch: 1.0, rate: 1.0 }

export function profilSuara(id: string): ProfilSuara {
  return PROFIL[id] ?? PROFIL_BAWAAN
}

function suaraIndonesia(): SpeechSynthesisVoice | null {
  try {
    const daftar = window.speechSynthesis.getVoices()
    return (
      daftar.find((v) => v.lang.toLowerCase().startsWith('id')) ??
      daftar.find((v) => v.lang.toLowerCase().includes('indonesia')) ??
      null
    )
  } catch {
    return null
  }
}

/** Hentikan suara dialog yang sedang berjalan. Aman dipanggil kapan saja. */
export function hentikanSuaraDialog(): void {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  } catch {
    // Perangkat tanpa speechSynthesis: diam saja.
  }
}

/** Bacakan satu baris dialog sebagai NPC tertentu. Baris sebelumnya
 * selalu dihentikan dulu supaya suara tidak menumpuk. */
export function bacakanDialog(idNpc: string, teks: string, volume = 1): void {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const bersih = teks.trim()
    if (!bersih) return
    window.speechSynthesis.cancel()
    const ucapan = new SpeechSynthesisUtterance(bersih)
    const profil = profilSuara(idNpc)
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
  } catch {
    // Suara gagal di perangkat ini: dialog tetap terbaca sebagai teks.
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
): void {
  useEffect(() => {
    if (!aktif || !kunci || !teks) {
      hentikanSuaraDialog()
      return
    }
    bacakanDialog(idNpc, teks, volume)
    return () => hentikanSuaraDialog()
    // teks sengaja tidak jadi dependensi: kunci sudah mewakili barisnya,
    // dan teks yang sama di baris berbeda tetap harus dibacakan ulang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kunci, idNpc, aktif, volume])
}
