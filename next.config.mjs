import { withSentryConfig } from "@sentry/nextjs/config";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Build typecheck uses the shimmed tsconfig (see
  // features/architecture/pascal-editor-shim.ts); bundling still resolves
  // the real @pascal-app/editor package below.
  typescript: {
    tsconfigPath: "./tsconfig.typecheck.json",
  },
  transpilePackages: [
    "@yosseuf/shared-types",
    "@basoul/shared-types",
    "@yosseuf/decision-engine",
    "@basoul/decision-engine",
    "@yosseuf/event-bus",
    "@basoul/event-bus",
    "@yosseuf/core",
    "@basoul/core",
    "@yosseuf/services",
    "@basoul/services",
    "@yosseuf/intelligence",
    "@basoul/intelligence",
    "@yosseuf/ui-tokens",
    "@basoul/ui-tokens",
    "@yosseuf/platform",
    "@basoul/platform",
    "@pascal-app/editor",
  ],
  // The /welcome share images read the approved primary logo asset from
  // disk at request time; make sure it is traced into those routes.
  outputFileTracingIncludes: {
    "/welcome/opengraph-image": [
      "./brand/basoul/assets/primary-logo/BASOUL_Primary_Logo_Master.png",
    ],
    "/welcome/twitter-image": [
      "./brand/basoul/assets/primary-logo/BASOUL_Primary_Logo_Master.png",
    ],
  },
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      ],
    }];
  },
};

// Sentry build integration. Source maps are uploaded only when
// SENTRY_AUTH_TOKEN is present; without it (and without a DSN) monitoring
// stays dormant and the build behaves as before.
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.SENTRY_AUTH_TOKEN,
  telemetry: false,
  // No managed tunnel route: the generated app/sentry-tunnel/route.js breaks
  // Next's type check in this repo (allowJs is off), and events can go
  // directly to Sentry once a DSN is configured.
  tunnelRoute: false,
  sourcemaps: {
    upload: Boolean(process.env.SENTRY_AUTH_TOKEN),
  },
});
