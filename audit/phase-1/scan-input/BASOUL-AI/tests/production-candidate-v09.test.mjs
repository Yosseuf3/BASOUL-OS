import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("release candidate freezes all existing subsystems and APIs", async () => {
  const source = await read("packages/production/certification.ts");
  for (const name of ["conversation", "memory", "personality", "vision", "agency", "companion", "dashboard", "operations", "daily-brief", "knowledge", "calendar", "tasks", "files", "goals"]) assert.match(source, new RegExp(`\\"${name}\\"`));
  for (const route of ["agency", "companion", "conversation", "health", "memory", "multimodal", "operations", "personality", "vision"]) assert.match(source, new RegExp(`/api/${route}`));
});

test("performance budgets cover every production metric", async () => {
  const source = await read("packages/production/budgets.ts");
  for (const metric of ["startup", "clientBundle", "hydration", "render", "sessionMemory", "dashboardLoad", "searchLatency", "retrievalLatency", "firstToken", "firstAudio", "visualAnalysis"]) assert.match(source, new RegExp(metric));
  assert.match(source, /evaluatePerformanceBudgets/);
});

test("reliability certification covers failure and recovery", async () => {
  const source = await read("packages/production/reliability.ts");
  for (const scenario of ["provider-outage", "database-outage", "network-interruption", "partial-failure", "timeout", "rollback", "recovery", "cache-invalidation", "degraded-mode"]) assert.match(source, new RegExp(scenario));
  assert.match(source, /maximumAttempts/);
  assert.match(source, /dataLossAllowed: false/);
});

test("security certification covers the production threat boundary", async () => {
  const source = await read("packages/production/security.ts");
  for (const control of ["dependency-audit", "secret-scan", "least-privilege-permissions", "privacy-boundaries", "prompt-injection-isolation", "visual-prompt-injection-isolation", "memory-ownership-isolation", "connector-read-only-default"]) assert.match(source, new RegExp(control));
});

test("health exposes a no-store feature-freeze contract", async () => {
  const source = await read("app/api/health/route.ts");
  assert.match(source, /featureFreeze: true/);
  assert.match(source, /API_VERSION/);
  assert.match(source, /cache-control.*no-store/);
});

test("production health reports every required subsystem", async () => {
  const source = await read("app/api/health/route.ts");
  for (const component of ["application", "provider", "memory", "knowledge", "agency", "vision", "dashboard", "operations", "companion"]) assert.match(source, new RegExp(`${component}:`));
  assert.match(source, /PRODUCTION_RELEASE/);
});

test("accessible loading and recovery boundaries are present", async () => {
  const error = await read("app/error.tsx");
  const loading = await read("app/loading.tsx");
  assert.match(error, /aria-labelledby/);
  assert.match(error, /Retry safely/);
  assert.match(loading, /aria-busy="true"/);
  assert.match(loading, /aria-live="polite"/);
});

test("production response headers reduce browser attack surface", async () => {
  const source = await read("next.config.ts");
  for (const header of ["X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy", "X-Frame-Options"]) assert.match(source, new RegExp(header));
});

test("frozen documentation set is complete", async () => {
  for (const doc of ["ARCHITECTURE_BOOK.md", "API.md", "USER_GUIDE.md", "ADMINISTRATOR_GUIDE.md", "DEPLOYMENT.md", "OPERATIONS_RUNBOOK.md", "BACKUP_GUIDE.md", "RECOVERY_GUIDE.md", "SECURITY_GUIDE.md", "PRIVACY_GUIDE.md", "WHITEPAPER.md", "API_FREEZE.md", "PRODUCTION_CERTIFICATION.md"]) assert.ok((await read(`docs/${doc}`)).length > 200, doc);
});
