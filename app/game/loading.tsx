import { PenandaMuat } from '@/components/game/apa-itu-adiwiyata/penanda-muat'

// Layar muat rute /game: penanda Magi yang sama dengan muat bab,
// misi, dan progres kampanye, supaya perpindahan ke game seragam
// dan tidak kosong atau berkedip.
export default function Loading() {
  return <PenandaMuat judul="Adiwiyata Simulator" />
}
