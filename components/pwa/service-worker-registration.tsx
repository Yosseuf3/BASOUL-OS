"use client";

import { useEffect } from "react";

// Registers the public service worker (installability + offline notice).
// The worker never caches authenticated pages or API data; see public/sw.js.
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((registration) => registration.update())
      .catch(() => {
        // Installability is progressive enhancement; the app works without it.
      });
  }, []);
  return null;
}
