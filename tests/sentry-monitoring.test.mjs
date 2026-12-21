import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const webInitFiles = [
  "instrumentation-client.ts",
  "sentry.server.config.ts",
  "sentry.edge.config.ts",
];
const mobileInitFile = "mobile/src/config/sentry.ts";
const allSentryFiles = [
  ...webInitFiles,
  "instrumentation.ts",
  "lib/sentry-scrub.ts",
  mobileInitFile,
  "app/error.tsx",
  "next.config.mjs",
  "mobile/App.tsx",
  "mobile/app.json",
  ".env.example",
  "mobile/.env.example",
  "docs/operations/SENTRY_MONITORING.md",
];

test("web Sentry initialisation is conditional on a DSN from the environment", () => {
  assert.match(read("instrumentation-client.ts"), /process\.env\.NEXT_PUBLIC_SENTRY_DSN/);
  for (const file of ["sentry.server.config.ts", "sentry.edge.config.ts"]) {
    assert.match(read(file), /process\.env\.SENTRY_DSN \?\? process\.env\.NEXT_PUBLIC_SENTRY_DSN/);
  }
  for (const file of webInitFiles) {
    const source = read(file);
    assert.match(source, /if \(dsn\) \{\s*Sentry\.init\(/, file);
    assert.match(source, /enabled: Boolean\(dsn\)/, file);
  }
  const instrumentation = read("instrumentation.ts");
  assert.match(instrumentation, /NEXT_RUNTIME === "nodejs"/);
  assert.match(instrumentation, /NEXT_RUNTIME === "edge"/);
  assert.match(instrumentation, /onRequestError = Sentry\.captureRequestError/);
});

test("mobile Sentry initialisation is conditional on EXPO_PUBLIC_SENTRY_DSN", () => {
  const source = read(mobileInitFile);
  assert.match(source, /process\.env\.EXPO_PUBLIC_SENTRY_DSN/);
  assert.match(source, /if \(dsn\) \{\s*Sentry\.init\(/);
  assert.match(source, /enabled: Boolean\(dsn\)/);
  // Root component is wrapped only when enabled; otherwise returned as-is.
  assert.match(source, /sentryEnabled \? Sentry\.wrap\(rootComponent\) : rootComponent/);
  assert.match(read("mobile/App.tsx"), /export default wrapWithSentry\(App\);/);
  // The Expo config plugin is deliberately not declared yet: CI jobs that run
  // eas-cli without installing mobile dependencies cannot resolve it. It is
  // declared at activation time (see docs/operations/SENTRY_MONITORING.md).
  const appJson = JSON.parse(read("mobile/app.json"));
  const sentryPlugin = (appJson.expo.plugins ?? []).find((plugin) => (Array.isArray(plugin) ? plugin[0] : plugin) === "@sentry/react-native/expo");   assert.ok(sentryPlugin);   assert.equal(sentryPlugin[1]?.organization, "basoul");   assert.equal(sentryPlugin[1]?.project, "basoul-os");
});

test("privacy defaults: no default PII, no tracing, scrubbing before send", () => {
  // Mobile SDK still exposes sendDefaultPii; @sentry/nextjs v11 removed it in
  // favour of dataCollection, so web must switch every category off instead.
  assert.match(read(mobileInitFile), /sendDefaultPii: false/);
  for (const file of webInitFiles) {
    const source = read(file);
    for (const setting of [
      /userInfo: false/,
      /cookies: false/,
      /httpHeaders: false/,
      /httpBodies: \[\]/,
      /urlQueryParams: false/,
      /stackFrameVariables: false/,
    ]) {
      assert.match(source, setting, file);
    }
  }
  for (const file of [...webInitFiles, mobileInitFile]) {
    const source = read(file);
    assert.match(source, /tracesSampleRate: 0/, file);
    assert.match(source, /beforeSend: scrubSentryEvent/, file);
  }
  for (const file of ["lib/sentry-scrub.ts", mobileInitFile]) {
    const source = read(file);
    assert.match(source, /delete event\.user/, file);
    assert.match(source, /delete event\.request\.cookies/, file);
    assert.match(source, /delete event\.request\.query_string/, file);
    assert.match(source, /"authorization"/, file);
    assert.match(source, /"cookie"/, file);
    assert.match(source, /stripQueryString/, file);
  }
});

test("error boundary reports only when a DSN is configured", () => {
  const source = read("app/error.tsx");
  assert.match(source, /if \(process\.env\.NEXT_PUBLIC_SENTRY_DSN\) Sentry\.captureException\(error\)/);
});

test("source-map upload is gated on SENTRY_AUTH_TOKEN and headers are preserved", () => {
  const config = read("next.config.mjs");
  assert.match(config, /upload: Boolean\(process\.env\.SENTRY_AUTH_TOKEN\)/);
  assert.match(config, /authToken: process\.env\.SENTRY_AUTH_TOKEN/);
  assert.match(config, /tunnelRoute: false/);
  for (const header of [
    "X-Content-Type-Options",
    "X-Frame-Options",
    "Referrer-Policy",
    "Permissions-Policy",
    "Cross-Origin-Opener-Policy",
  ]) {
    assert.match(config, new RegExp(header), header);
  }
});

test("no hard-coded DSN and no other product's Sentry project is referenced", () => {
  for (const file of allSentryFiles) {
    const source = read(file);
    assert.doesNotMatch(source, /https:\/\/[0-9a-f]{16,}@[^\s"']*sentry/i, file);
    assert.doesNotMatch(source, /ingest\.[a-z0-9.-]*sentry\.io/i, file);
    assert.doesNotMatch(source, /basoul-accounting/i, file);
  }
  // DSN variables are documented empty (dormant by default).
  assert.match(read(".env.example"), /^NEXT_PUBLIC_SENTRY_DSN=$/m);
  assert.match(read("mobile/.env.example"), /^EXPO_PUBLIC_SENTRY_DSN=$/m);
});

test("Sentry dependencies are declared for web and mobile", () => {
  const web = JSON.parse(read("package.json"));
  const mobile = JSON.parse(read("mobile/package.json"));
  assert.ok(web.dependencies["@sentry/nextjs"]);
  assert.ok(mobile.dependencies["@sentry/react-native"]);
});
