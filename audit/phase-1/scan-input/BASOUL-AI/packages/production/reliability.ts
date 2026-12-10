export type FailureScenario = Readonly<{ id: string; expected: "fallback" | "degraded" | "retry" | "rollback" | "recover" | "invalidate"; maximumAttempts: number; dataLossAllowed: false }>;
export const FAILURE_CERTIFICATION: readonly FailureScenario[] = [
  { id: "provider-outage", expected: "fallback", maximumAttempts: 2, dataLossAllowed: false },
  { id: "database-outage", expected: "degraded", maximumAttempts: 1, dataLossAllowed: false },
  { id: "network-interruption", expected: "retry", maximumAttempts: 2, dataLossAllowed: false },
  { id: "partial-failure", expected: "degraded", maximumAttempts: 1, dataLossAllowed: false },
  { id: "timeout", expected: "fallback", maximumAttempts: 2, dataLossAllowed: false },
  { id: "rollback", expected: "rollback", maximumAttempts: 1, dataLossAllowed: false },
  { id: "recovery", expected: "recover", maximumAttempts: 2, dataLossAllowed: false },
  { id: "cache-invalidation", expected: "invalidate", maximumAttempts: 1, dataLossAllowed: false },
  { id: "degraded-mode", expected: "degraded", maximumAttempts: 1, dataLossAllowed: false },
] as const;
export function certifyFailureCoverage(ids: readonly string[]) {
  const covered = new Set(ids);
  const missing = FAILURE_CERTIFICATION.filter((scenario) => !covered.has(scenario.id)).map((scenario) => scenario.id);
  return { passed: missing.length === 0, missing } as const;
}
