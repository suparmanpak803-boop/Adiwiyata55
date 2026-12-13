'use client'

// Pilihan dialog NPC ala visual novel, tampil di akhir obrolan NPC.
// Pemain memilih jawaban, NPC membalas dengan kalimat yang berbeda
// (dibacakan dengan suara NPC itu), dan kedekatan bertambah sekali.
// Jawaban yang sudah dipilih tetap bisa diganti kapan pun pemain
// mengobrol lagi, kedekatannya saja yang tidak bertambah dua kali.

import { useEffect, useState } from 'react'
import { Heart } from 'lucide-react'
import { labelDekat, PILIHAN_DIALOG_NPC } from '@/lib/apa-itu-adiwiyata/content/dialog-pilihan-npc'
import { useCampaign } from '@/lib/apa-itu-adiwiyata/context'
import { klik } from './suara'
import { bacakanDialog, hentikanSuaraDialog } from './suara-dialog'

export function PilihanDialogNpc({ npcId, namaNpc }: { npcId: string; namaNpc: string }) {
  const { save, dispatch } = useCampaign()
  const pilihan = PILIHAN_DIALOG_NPC[npcId]
  const tersimpan = save.pilihanNpc?.[npcId]
  const [dipilih, setDipilih] = useState<string | null>(tersimpan ?? null)

  useEffect(() => {
    setDipilih(save.pilihanNpc?.[npcId] ?? null)
    // Hanya saat NPC berganti; pilihan yang baru diklik tidak direset.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [npcId])

  if (!pilihan) return null
  const opsiDipilih = pilihan.opsi.find((o) => o.id === dipilih)
  const poinDekat = save.dekatNpc?.[npcId] ?? 0

  return (
    <section className="aia-pilihan-npc" aria-label={`Pilihan jawaban untuk ${namaNpc}`}>
      <p className="aia-pilihan-npc-tanya">
        {namaNpc}: {pilihan.pertanyaan}
      </p>
      {opsiDipilih ? (
        <>
          <p className="aia-pilihan-npc-balasan">{opsiDipilih.balasan}</p>
          <p className="aia-muted aia-pilihan-npc-dekat">
            <Heart aria-hidden="true" style={{ width: 16, height: 16, verticalAlign: -2 }} />{' '}
            {labelDekat(poinDekat)} dengan {namaNpc}
          </p>
          <button
            type="button"
            className="aia-btn aia-btn-ghost"
            style={{ minHeight: 44 }}
            onClick={() => {
              klik()
              hentikanSuaraDialog()
              setDipilih(null)
            }}
          >
            Ganti jawaban
          </button>
        </>
      ) : (
        <div className="aia-pilihan-npc-opsi" role="group" aria-label="Pilih jawabanmu">
          {pilihan.opsi.map((opsi) => (
            <button
              key={opsi.id}
              type="button"
              className="aia-btn aia-btn-block aia-pilihan-npc-btn"
              onClick={() => {
                klik()
                dispatch({ type: 'PILIH_DIALOG_NPC', npcId, opsiId: opsi.id })
                setDipilih(opsi.id)
                if (!save.muted && save.suaraDialog !== false) {
                  bacakanDialog(npcId, opsi.balasan, save.volumeEfek)
                }
              }}
            >
              {opsi.teks}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
