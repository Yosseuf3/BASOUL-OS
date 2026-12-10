"use client";
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <html lang="en"><body><main className="recovery-shell"><section className="recovery-card" aria-labelledby="global-recovery-title"><p className="eyebrow">RECOVERY MODE</p><h1 id="global-recovery-title">R1 is temporarily unavailable.</h1><p>No operation will continue in the background.</p><button type="button" onClick={reset}>Try again</button></section></main></body></html>;
}
