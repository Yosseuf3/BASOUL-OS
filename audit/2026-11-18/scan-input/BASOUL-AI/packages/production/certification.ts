export const PRODUCTION_RELEASE = "v1.0.1" as const;
export const API_VERSION = "2026-08-02" as const;
export const FROZEN_SUBSYSTEMS = ["conversation", "memory", "personality", "vision", "agency", "companion", "dashboard", "operations", "daily-brief", "knowledge", "calendar", "tasks", "files", "goals"] as const;
export const FROZEN_API_ROUTES = ["GET /api/health", "POST /api/agency", "POST /api/companion", "POST /api/conversation", "GET|POST|DELETE /api/memory", "POST /api/multimodal", "POST /api/operations", "GET|PATCH /api/personality", "POST /api/vision"] as const;
export type CertificationInput = Readonly<{ build: boolean; tests: boolean; accessibility: boolean; security: boolean; performance: boolean; documentation: boolean; deployment: boolean; blockers: readonly string[] }>;
export function certifyProductionCandidate(input: CertificationInput) {
  const gates = { build: input.build, tests: input.tests, accessibility: input.accessibility, security: input.security, performance: input.performance, documentation: input.documentation, deployment: input.deployment, blockers: input.blockers.length === 0 } as const;
  return { ready: Object.values(gates).every(Boolean), gates, blockers: [...input.blockers] } as const;
}

export const RELEASE_CANDIDATE = PRODUCTION_RELEASE;
