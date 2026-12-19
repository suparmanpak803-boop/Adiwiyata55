import type { Metadata } from 'next'
import Link from 'next/link'

// 404 identitas situs hijau-krem (audit 20 Des 2026 #36), bukan gaya
// game. Gaya inline supaya halaman ini tidak bergantung globals.css
// besar dan tetap terbaca di HP 360px.
export const metadata: Metadata = {
  title: 'Halaman tidak ditemukan',
  robots: { index: false, follow: false },
}

export default function NotFound() {
  return (
    <main
      style={{
        minHeight: '70vh',
        display: 'grid',
        placeItems: 'center',
        padding: '48px 20px',
        background: '#F7F4D5',
        color: '#0A3323',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <section
        role="alert"
        style={{
          width: 'min(560px, 100%)',
          background: '#FFFFFF',
          border: '2px solid #0A3323',
          borderRadius: 20,
          boxShadow: '8px 8px 0 #DCE3C9',
          padding: '32px 28px',
          boxSizing: 'border-box',
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.14em', color: '#335141' }}>
          ADIWIYATA SMAN 55 JAKARTA
        </span>
        <h1 style={{ margin: '14px 0 10px', fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 34, lineHeight: 1.15 }}>
          Halaman tidak ditemukan
        </h1>
        <p style={{ margin: 0, fontSize: 16, lineHeight: 1.7, color: '#335141' }}>
          Alamat yang kamu buka tidak ada atau sudah dipindahkan. Periksa kembali alamatnya, atau
          kembali ke beranda.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 24 }}>
          <Link
            href="/"
            style={{
              minHeight: 44,
              display: 'inline-flex',
              alignItems: 'center',
              padding: '0 20px',
              borderRadius: 999,
              background: '#0A3323',
              color: '#F7F4D5',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            Kembali ke beranda
          </Link>
          <Link
            href="/edukasi"
            style={{
              minHeight: 44,
              display: 'inline-flex',
              alignItems: 'center',
              padding: '0 20px',
              borderRadius: 999,
              border: '2px solid #0A3323',
              color: '#0A3323',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            Video edukasi
          </Link>
        </div>
      </section>
    </main>
  )
}
