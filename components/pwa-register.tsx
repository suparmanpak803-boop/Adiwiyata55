"use client";

import { useEffect } from "react";

/* Mendaftarkan service worker. Tidak me-render apa pun. */
export default function PwaRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    navigator.serviceWorker.register("/sw.js").catch((error) => {
      console.error("Gagal mendaftarkan service worker:", error);
    });
  }, []);

  return null;
}
