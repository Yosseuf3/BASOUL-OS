"use client";

export function PrintButton({ label }: { label: string }) {
  return <button type="button" className="button printAction" onClick={() => window.print()}>{label}</button>;
}
