# Sentry error monitoring (BASOUL OS)

Status: **active and verified** (updated 2026-12-21). Sentry was verified
and cleaned on 2026-12-21, the privacy page names Sentry, and Android
build 4.0.0 (36) shipped to Closed Alpha with source maps uploaded.
Alert-rule configuration and test-alert delivery are **not** yet
verified — the thresholds to apply are specified in
`MONITORING_AND_ALERTS.md`, and stage D3 closes only on a delivered
test alert recorded in `OPERATIONS_EVIDENCE.md`. The activation steps
below are retained as the rebuild/recovery reference; the SDKs still
stay fully dormant whenever no DSN is configured.

## What is wired

- Web (`@sentry/nextjs`): `instrumentation-client.ts` (browser),
  `sentry.server.config.ts` / `sentry.edge.config.ts` loaded from
  `instrumentation.ts` (Node/edge), `onRequestError` for server request
  errors, and `app/error.tsx` reporting via `captureException` only when a
  DSN is present. `next.config.mjs` wraps the existing config (security
  headers unchanged) with `withSentryConfig`; source maps upload **only**
  when `SENTRY_AUTH_TOKEN` is set.
- Mobile (`@sentry/react-native`): initialised in `mobile/src/config/sentry.ts`,
  imported by `mobile/App.tsx`, which wraps the root component only when a
  DSN is present. At prebuild/EAS build time the Sentry Expo config
  plugin configures the native projects for native crash capture and
  source-map upload, reading `SENTRY_ORG` / `SENTRY_PROJECT` /
  `SENTRY_AUTH_TOKEN` from the build environment; build 36 (2026-12-21)
  proved source-map upload end to end. Any change here must keep the
  `eas-cli` CI jobs green.
- Privacy defaults on both platforms: `sendDefaultPii: false` on mobile and, on web, the v11 `dataCollection` replacement with every category off (user info, cookies, headers, bodies, query params, stack-frame variables),
  `tracesSampleRate: 0` (errors only, no performance tracing), and a
  `beforeSend` scrubber that removes the user object, cookies,
  credential-bearing headers (Authorization, Cookie, API keys), request
  bodies, and query strings from event/breadcrumb URLs.

## Alerts

Thresholds, throttles, and the weekly crash-free review live in
`MONITORING_AND_ALERTS.md`. Incident handling for a spike is Runbook F
in `INCIDENT_RUNBOOKS.md`. Never widen data capture to make an alert
work, and never silence noise by deleting issues without a dated
change-log entry.

## Activation (recovery reference)

1. In the `basoul` Sentry organization, create a **new, separate project for
   BASOUL OS** (for example `basoul-os`). Never reuse another product's
   project or DSN — BASOUL OS events must not mix with any other product.
2. Web (Vercel project for os.basoul.net): set
   - `NEXT_PUBLIC_SENTRY_DSN` = the BASOUL OS project DSN
   - optionally `SENTRY_DSN` (server-only override; defaults to the public DSN)
   - for source maps: `SENTRY_AUTH_TOKEN`, `SENTRY_ORG=basoul`,
     `SENTRY_PROJECT=<basoul-os project slug>`
   then redeploy.
3. Mobile (EAS): add `"@sentry/react-native/expo"` to `expo.plugins` in
   `mobile/app.json` (native crash capture + source-map upload; verify the
   eas-cli CI jobs still pass, installing mobile dependencies first if a job
   cannot resolve the plugin), set `EXPO_PUBLIC_SENTRY_DSN` (same BASOUL OS project DSN) as
   an EAS environment variable for the build profile, plus `SENTRY_ORG`,
   `SENTRY_PROJECT` and `SENTRY_AUTH_TOKEN` as EAS secrets for source-map
   upload, then create a new EAS build. The DSN is embedded at build time, so
   an OTA update alone cannot activate it.
4. Verify: trigger a test error in a non-production build/preview and confirm
   it arrives in the BASOUL OS project with no user, cookie, Authorization
   header, or query string attached.

## Deactivation

Remove the DSN variables and redeploy/rebuild; the SDKs return to fully
dormant. Removing `SENTRY_AUTH_TOKEN` alone stops source-map upload.
