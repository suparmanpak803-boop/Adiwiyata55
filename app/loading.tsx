// Skeleton ringan halaman publik (audit 20 Des 2026 #36). Rute game
// punya loading sendiri; segmen lain memakai ini. Tanpa animasi
// berkedip berlebihan dan tanpa emoji; teks status untuk pembaca layar.
export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Memuat halaman"
      style={{
        minHeight: '70vh',
        padding: '48px 20px',
        background: '#F7F4D5',
        color: '#0A3323',
        fontFamily: 'system-ui, sans-serif',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ width: 'min(1080px, 100%)', margin: '0 auto' }}>
        <p style={{ fontSize: 14, fontWeight: 700, letterSpacing: '0.14em', color: '#335141' }}>
          ADIWIYATA SMAN 55 JAKARTA
        </p>
        <div
          aria-hidden="true"
          style={{ height: 44, width: 'min(520px, 85%)', borderRadius: 12, background: '#DCE3C9', marginTop: 18 }}
        />
        <div
          aria-hidden="true"
          style={{ height: 20, width: 'min(680px, 95%)', borderRadius: 8, background: '#DCE3C9', marginTop: 18 }}
        />
        <div
          aria-hidden="true"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))',
            gap: 16,
            marginTop: 32,
          }}
        >
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                height: 180,
                borderRadius: 20,
                border: '2px solid #D8D5B0',
                background: '#FFFFFF',
              }}
            />
          ))}
        </div>
        <p role="status" style={{ fontSize: 16, color: '#335141', marginTop: 28 }}>
          Memuat halaman, sebentar ya.
        </p>
      </div>
    </main>
  )
}
