"use client";
import { useEffect } from "react";
export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("R1 route recovery", { digest: error.digest ?? "unavailable" }); }, [error]);
  return <main className="recovery-shell" role="main"><section className="recovery-card" aria-labelledby="recovery-title"><p className="eyebrow">DEGRADED MODE</p><h1 id="recovery-title">R1 could not finish loading this view.</h1><p>Your data was not changed. Retry the view, or return later if a provider is unavailable.</p><button type="button" onClick={reset}>Retry safely</button></section></main>;
}
