/* Service worker Adiwiyata55. Hand-rolled, tanpa dependensi. */
/* Scope: "/". Kebijakan cache ada di bawah, per aturan. */
/* v2 (audit 20 Des 2026 #36/#37): aset bernama tetap memakai
   stale-while-revalidate supaya penggantian berkas menyebar, dan
   navigasi luring jatuh ke /offline.html statis. Halaman HTML
   (termasuk portal sesudah login) TIDAK pernah ditulis ke cache,
   jadi perangkat bersama tidak menyajikan halaman akun orang lain. */

const CACHE_NAME = "adiwiyata55-v13";
const CACHE_PREFIX = "adiwiyata55-";
const OFFLINE_URL = "/offline.html";

/* install: simpan halaman luring, lalu langsung aktif. */
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.add(OFFLINE_URL))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

/* activate: hapus cache lama situs ini, lalu ambil alih semua klien. */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

/* Chunk build Next bernama hash: cache-first aman selamanya. */
function isBuildAsset(pathname) {
  return pathname.startsWith("/_next/static/");
}

/* Aset publik bernama tetap: stale-while-revalidate. */
function isPublicAsset(pathname) {
  return (
    pathname.startsWith("/images/") ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/dokumentasi/") ||
    pathname === "/adiwiyata-logo.png" ||
    pathname === "/adiwiyata-logo-128.png" ||
    pathname === "/youtube-logo.svg"
  );
}

async function simpan(request, response) {
  if (response && response.ok) {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response.clone());
  }
  return response;
}

/* Navigasi: jaringan dulu; luring jatuh ke halaman offline statis. */
async function handleNavigation() {
  const cached = await caches.match(OFFLINE_URL);
  if (cached) return cached;
  return new Response("Belum ada koneksi. Periksa internet, lalu coba lagi.", {
    status: 503,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

async function handleBuildAsset(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  return simpan(request, await fetch(request));
}

/* Sajikan salinan lama seketika, perbarui di latar; tanpa salinan,
   tunggu jaringan seperti biasa. */
async function handlePublicAsset(event) {
  const cached = await caches.match(event.request);
  const jaringan = fetch(event.request)
    .then((response) => simpan(event.request, response))
    .catch(() => cached);
  if (cached) {
    event.waitUntil(jaringan.catch(() => undefined));
    return cached;
  }
  return jaringan;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;

  /* Hanya tangani GET. POST, PUT, dan lainnya diteruskan apa adanya. */
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  /* Hanya same-origin. Request lintas origin diteruskan apa adanya. */
  if (url.origin !== self.location.origin) {
    return;
  }

  /* API dan semua yang lain: network-only, tidak pernah di-cache. */
  /* Auth, setoran, Turnstile, dan data lain tidak boleh tersaji basi. */
  if (url.pathname.startsWith("/api/")) {
    return;
  }

  /* Navigasi halaman: network-first, fallback offline statis. */
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => handleNavigation()));
    return;
  }

  if (isBuildAsset(url.pathname)) {
    event.respondWith(handleBuildAsset(request));
    return;
  }

  if (isPublicAsset(url.pathname)) {
    event.respondWith(handlePublicAsset(event));
    return;
  }

  /* Selain itu: network-only, tidak pernah di-cache. */
});
