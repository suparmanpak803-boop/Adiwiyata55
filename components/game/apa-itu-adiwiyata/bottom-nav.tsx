'use client'

import { BookOpen, Flag, Map, Trophy, User } from 'lucide-react'

export type AiaTab = 'peta' | 'misi' | 'ensiklopedia' | 'peringkat' | 'profil'

const TABS: { id: AiaTab; label: string; Icon: typeof Map }[] = [
  { id: 'peta', label: 'Jelajah', Icon: Map },
  { id: 'misi', label: 'Misi', Icon: Flag },
  { id: 'ensiklopedia', label: 'Ensiklopedia', Icon: BookOpen },
  { id: 'peringkat', label: 'Peringkat', Icon: Trophy },
  { id: 'profil', label: 'Profil', Icon: User },
]

export function BottomNav({ tab, onChange }: { tab: AiaTab; onChange: (tab: AiaTab) => void }) {
  return (
    <nav className="aia-bottom-nav" aria-label="Navigasi kampanye">
      {TABS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          className={`aia-nav-btn${tab === id ? ' active' : ''}`}
          aria-current={tab === id ? 'page' : undefined}
          onClick={() => onChange(id)}
        >
          <Icon aria-hidden="true" />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  )
}

/**
 * Bar ikon vertikal mode full-layar (sisi kanan peta, rata tengah
 * vertikal) — memakai data TABS yang sama dengan BottomNav, jadi daftar
 * tab tidak diduplikasi. Dipakai HANYA di layar peta: Jelajah menutup
 * panel, Misi/Ensiklopedia/Peringkat/Profil membuka panel slide-in di
 * atas peta (bukan pindah layar). Di HP hanya ikon, tanpa label.
 */
export function NavKanan({ tabAktif, onPilih }: { tabAktif: AiaTab; onPilih: (tab: AiaTab) => void }) {
  return (
    <nav className="aia-nav-kanan" aria-label="Navigasi kampanye">
      {TABS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          className={`aia-nav-kanan-btn${tabAktif === id ? ' active' : ''}`}
          aria-current={tabAktif === id ? 'page' : undefined}
          aria-label={label}
          onClick={() => onPilih(id)}
        >
          <Icon aria-hidden="true" />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  )
}
