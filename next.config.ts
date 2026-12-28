import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Gambar slider & dokumen disajikan dari route sendiri / Vercel Blob.
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '**.blob.vercel-storage.com' }],
    // Optimizer: AVIF/WebP untuk foto dokumentasi & slider di HP,
    // hasil optimasi di-cache minimal sehari (audit 20 Des 2026 #39).
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 86400,
  },
  // M-01: security headers. CSP disesuaikan dengan kebutuhan nyata
  // aplikasi: iframe video edukasi (youtube-nocookie), alur Google
  // OAuth, gambar dari Vercel Blob, widget Cloudflare Turnstile
  // di halaman masuk/daftar, dan tag GA4 (googletagmanager +
  // google-analytics). script-src/style-src masih 'unsafe-inline'
  // karena Next menyisipkan skrip/gaya inline dan belum ada nonce
  // per-request di middleware; img-src/media-src sudah dipersempit
  // ke host yang benar-benar dipakai (audit 20 Des 2026 #32).
  // connect-src memuat host WebSocket Main Bareng secara persis
  // (tanpa wildcard workers.dev): klien hanya membuka wss ke host
  // itu (lib/game/multiplayer-token.ts), tidak ada fetch https ke
  // sana, jadi padanan https tidak ditambahkan (audit 28 Des 2026
  // bagian 5 temuan 3).
  // Bila login/slider rusak setelah
  // deploy, periksa console browser untuk pelanggaran CSP.
  // Pindah domain (1 Des 2026): alamat Vercel lama dialihkan permanen
  // (308) ke domain utama, supaya indeks Google ikut pindah ke
  // www.adiwiyata55jkt.my.id. Redirect config jalan sebelum
  // middleware auth, jadi semua path di domain lama ikut pindah.
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'adiwiyata55-cwpr.vercel.app' }],
        destination: 'https://www.adiwiyata55jkt.my.id/:path*',
        permanent: true,
      },
    ]
  },
  async headers() {
    return [
      {
        // Audio dialog per baris: nama berkas mengandung hash teks +
        // sufiks versi (mis. -v2), jadi aman di-cache lama di HP
        // pemain selama setiap perbaikan isi audio menaikkan versi
        // nama berkasnya (lihat VERSI_AUDIO_DIALOG di suara-dialog.ts).
        // Suara baris yang pernah didengar tampil seketika.
        source: '/game/audio-dialog/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        // Aset publik bernama tetap (tanpa hash): cache sehari +
        // stale-while-revalidate seminggu, bukan revalidasi tiap
        // kunjungan dan bukan immutable supaya penggantian berkas
        // tetap menyebar (audit #37). Service worker menangani
        // salinan di perangkat dengan kebijakan yang sama.
        source: '/:aset(icons|dokumentasi)/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
        ],
      },
      {
        source: '/:berkas(adiwiyata-logo.png|adiwiyata-logo-128.png|youtube-logo.svg)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
        ],
      },
      {
        // Service worker harus selalu dicek versi barunya; jangan
        // sampai HP terjebak SW lama karena cache HTTP.
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
        ],
      },
      {
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' https://apis.google.com https://challenges.cloudflare.com https://www.googletagmanager.com",
              "style-src 'self' 'unsafe-inline'",
              // googletagmanager/google-analytics: piksel <img> GA4
              // (components/analytics-aman.tsx) — tanpa ini CSP memblokirnya
              // dan console error muncul (uji otomatis 28 Des 2026).
              "img-src 'self' data: blob: https://*.blob.vercel-storage.com https://i.ytimg.com https://lh3.googleusercontent.com https://www.googletagmanager.com https://www.google-analytics.com",
              "font-src 'self' data:",
              'frame-src https://www.youtube-nocookie.com https://accounts.google.com https://challenges.cloudflare.com',
              "connect-src 'self' https://*.blob.vercel-storage.com https://challenges.cloudflare.com https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com wss://adiwiyata-ruang-bareng.suparmanpak803.workers.dev",
              "media-src 'self' data: blob: https://*.blob.vercel-storage.com",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'none'",
              'upgrade-insecure-requests',
            ].join('; '),
          },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ]
  },
}

export default nextConfig
