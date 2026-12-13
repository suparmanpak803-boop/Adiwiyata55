'use client'

// Pilihan dialog NPC ala visual novel, tampil sebagai keadaan tersendiri
// di akhir obrolan NPC (Baca -> Pilih -> Aksi, perbaikan dialog HP
// 14 Des 2026). Komponen ini terkendali dari parent lewat prop `fase`:
// - 'pilih': pertanyaan NPC + tombol jawaban menggantikan area teks.
// - 'aksi': balasan NPC + label kedekatan (tombol utama dan tautan
//   "Ganti jawaban" dirender parent supaya hanya satu aksi utama).
// Pemain memilih jawaban, NPC membalas dengan kalimat yang berbeda
// (dibacakan dengan suara NPC itu), dan kedekatan bertambah sekali.
// Jawaban yang sudah dipilih tetap bisa diganti kapan pun pemain
// mengobrol lagi, kedekatannya saja yang tidak bertambah dua kali.

import { Heart } from 'lucide-react'
import { labelDekat, PILIHAN_DIALOG_NPC } from '@/lib/apa-itu-adiwiyata/content/dialog-pilihan-npc'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { klik } from './suara'
import { bacakanDialog } from './suara-dialog'

/** true bila NPC punya pertanyaan pilihan jawaban. */
export function npcPunyaPilihan(npcId: string): boolean {
  return !!PILIHAN_DIALOG_NPC[npcId]
}

/**
 * Pecah satu baris dialog panjang menjadi potongan maksimal ~100
 * karakter (per kalimat, lalu per klausa koma) supaya di HP teks
 * dialog tidak lebih dari 3 baris per tampilan; potongan berikutnya
 * tampil dengan ketukan Lanjut berikutnya. Baris pendek tidak berubah.
 */
export function pecahBarisDialog(baris: string[]): string[] {
  const hasil: string[] = []
  for (const teks of baris) {
    if (teks.length <= 100) {
      hasil.push(teks)
      continue
    }
    const kalimat = teks.match(/[^.!?]+[.!?]+["']?\s*|[^.!?]+$/g) ?? [teks]
    let potong = ''
    const dorong = () => {
      if (potong.trim()) hasil.push(potong.trim())
      potong = ''
    }
    for (const k of kalimat) {
      const bagian = k.trim()
      if (!bagian) continue
      if (bagian.length > 100) {
        dorong()
        // Kalimat tunggal yang sangat panjang: pecah per klausa koma.
        let sisa = bagian
        while (sisa.length > 100) {
          const koma = sisa.lastIndexOf(',', 100)
          const spasi = sisa.lastIndexOf(' ', 100)
          const batas = koma > 40 ? koma + 1 : spasi > 40 ? spasi : 100
          hasil.push(sisa.slice(0, batas).trim())
          sisa = sisa.slice(batas).trim()
        }
        if (sisa) hasil.push(sisa)
      } else if ((potong + ' ' + bagian).trim().length <= 100) {
        potong = (potong + ' ' + bagian).trim()
      } else {
        dorong()
        potong = bagian
      }
    }
    dorong()
  }
  return hasil.length > 0 ? hasil : baris
}

export function PilihanDialogNpc({
  npcId,
  namaNpc,
  fase,
  onSelesaiPilih,
}: {
  npcId: string
  namaNpc: string
  fase: 'pilih' | 'aksi'
  onSelesaiPilih?: () => void
}) {
  const { save, dispatch } = useCampaign()
  const pilihan = PILIHAN_DIALOG_NPC[npcId]
  if (!pilihan) return null
  const opsiDipilih = pilihan.opsi.find((o) => o.id === save.pilihanNpc?.[npcId])
  const poinDekat = save.dekatNpc?.[npcId] ?? 0

  if (fase === 'aksi') {
    if (!opsiDipilih) return null
    return (
      <section aria-label={`Balasan ${namaNpc}`}>
        <p className="aia-dialog-teks aia-pilihan-npc-balasan">{opsiDipilih.balasan}</p>
        <p className="aia-muted aia-pilihan-npc-dekat">
          <Heart aria-hidden="true" style={{ width: 16, height: 16, verticalAlign: -2 }} />{' '}
          {labelDekat(poinDekat)} dengan {namaNpc}
        </p>
      </section>
    )
  }

  return (
    <section aria-label={`Pilihan jawaban untuk ${namaNpc}`}>
      <p className="aia-pilihan-npc-tanya">{pilihan.pertanyaan}</p>
      <div className="aia-pilihan-npc-opsi" role="group" aria-label="Pilih jawabanmu">
        {pilihan.opsi.map((opsi) => (
          <button
            key={opsi.id}
            type="button"
            className="aia-btn aia-btn-block aia-pilihan-npc-btn"
            onClick={() => {
              klik()
              dispatch({ type: 'PILIH_DIALOG_NPC', npcId, opsiId: opsi.id })
              if (!save.muted && save.suaraDialog !== false) {
                bacakanDialog(npcId, opsi.balasan, save.volumeEfek)
              }
              onSelesaiPilih?.()
            }}
          >
            {opsi.teks}
          </button>
        ))}
      </div>
    </section>
  )
}
