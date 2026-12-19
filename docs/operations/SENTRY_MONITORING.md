# Sentry error monitoring (BASOUL OS)

Status: **integrated but dormant**. No DSN is configured yet, so the SDKs are
never initialised and nothing is sent anywhere. Activation is an environment
change plus a redeploy/rebuild — no code change.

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
  DSN is present. The `@sentry/react-native/expo` config plugin is
  deliberately **not** declared in `mobile/app.json` yet: existing CI jobs
  run `eas-cli` without installing mobile dependencies and cannot resolve
  the plugin, which fails those checks. Add it at activation (below); at
  prebuild/EAS build time it then configures the native Android/iOS projects
  for native crash capture and source-map upload, reading `SENTRY_ORG` /
  `SENTRY_PROJECT` / `SENTRY_AUTH_TOKEN` from the build environment.
- Privacy defaults on both platforms: `sendDefaultPii: false` on mobile and, on web, the v11 `dataCollection` replacement with every category off (user info, cookies, headers, bodies, query params, stack-frame variables),
  `tracesSampleRate: 0` (errors only, no performance tracing), and a
  `beforeSend` scrubber that removes the user object, cookies,
  credential-bearing headers (Authorization, Cookie, API keys), request
  bodies, and query strings from event/breadcrumb URLs.

## Activation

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
