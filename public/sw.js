/* Service worker Adiwiyata55. Hand-rolled, tanpa dependensi. */
/* Scope: "/". Kebijakan cache ada di bawah, per aturan. */

const CACHE_NAME = "adiwiyata55-v1";
const CACHE_PREFIX = "adiwiyata55-";

/* install: langsung aktif, tidak menunggu tab lama ditutup. */
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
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

/* Aset statis yang boleh di-cache: build Next, gambar, logo, dan ikon. */
function isStaticAsset(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/images/") ||
    pathname.startsWith("/icons/") ||
    pathname === "/adiwiyata-logo.png"
  );
}

/* Navigasi: jaringan dulu, cache hanya sebagai cadangan bila jaringan gagal. */
/* Tidak ada halaman offline khusus dan navigasi tidak pernah ditulis ke cache. */
async function handleNavigation(request, fetchError) {
  const cached = await caches.match(request);
  if (cached) {
    return cached;
  }
  throw fetchError;
}

/* Aset statis: cache dulu, jaringan hanya bila belum ada di cache. */
/* Hanya respons ok yang disimpan, supaya galat tidak ikut tersimpan. */
async function handleStaticAsset(request) {
  const cached = await caches.match(request);
  if (cached) {
    return cached;
  }
  const response = await fetch(request);
  if (response && response.ok) {
    const copy = response.clone();
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, copy);
  }
  return response;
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

  /* Navigasi halaman: network-first dengan cadangan cache. */
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch((error) => handleNavigation(request, error)),
    );
    return;
  }

  /* Aset statis berversi: cache-first. */
  if (isStaticAsset(url.pathname)) {
    event.respondWith(handleStaticAsset(request));
    return;
  }

  /* Selain itu: network-only, tidak pernah di-cache. */
});
