export const SECURITY_CONTROLS = ["dependency-audit", "secret-scan", "least-privilege-permissions", "privacy-boundaries", "prompt-injection-isolation", "visual-prompt-injection-isolation", "memory-ownership-isolation", "connector-read-only-default"] as const;
export type SecurityControl = (typeof SECURITY_CONTROLS)[number];
export function certifySecurityControls(verified: readonly SecurityControl[]) {
  const included = new Set(verified);
  const missing = SECURITY_CONTROLS.filter((control) => !included.has(control));
  return { passed: missing.length === 0, missing } as const;
}
