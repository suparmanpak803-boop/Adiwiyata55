'use client'

// Error global mandiri identitas situs hijau-krem (audit #36);
// tidak memuat CSS game karena layout akar sendiri yang gagal.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="id">
      <body style={{ margin: 0, background: '#F7F4D5', color: '#0A3323', fontFamily: 'system-ui, sans-serif' }}>
        <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '48px 20px', boxSizing: 'border-box' }}>
          <section role="alert" style={{ width: 'min(560px, 100%)', background: '#FFFFFF', border: '2px solid #0A3323', borderRadius: 20, boxShadow: '8px 8px 0 #DCE3C9', padding: '32px 28px', boxSizing: 'border-box' }}>
            <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.14em', color: '#335141' }}>ADIWIYATA SMAN 55 JAKARTA</span>
            <h1 style={{ margin: '14px 0 10px', fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 32, lineHeight: 1.15 }}>Halaman belum dapat dimuat</h1>
            <p style={{ margin: 0, fontSize: 16, lineHeight: 1.7, color: '#335141' }}>Terjadi gangguan saat mengambil data. Coba muat ulang bagian ini.</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 24 }}>
              <button type="button" onClick={reset} style={{ minHeight: 44, padding: '0 20px', borderRadius: 999, border: 'none', background: '#0A3323', color: '#F7F4D5', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>Coba lagi</button>
              <a href="/" style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center', padding: '0 20px', borderRadius: 999, border: '2px solid #0A3323', color: '#0A3323', fontWeight: 700, textDecoration: 'none' }}>Kembali ke beranda</a>
            </div>
          </section>
        </main>
      </body>
    </html>
  )
}
