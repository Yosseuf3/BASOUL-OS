# BASOUL Accounting Mobile

Native Expo / React Native application layer for BASOUL Accounting.

## Android Preview status

**Preview runtime gate passed.**

Verified baseline:

- Mobile TypeScript: PASS.
- Expo Doctor: PASS (21/21).
- Accounting TypeScript/tests/build/audit: PASS.
- Root CI / web build: PASS.
- Authenticated Android Runtime Gate: PASS on Pixel_10 / Android 17.
- Package: `net.basoul.accounting`.
- EAS project: `@yosseuf/basoul-accounting-mobile`.
- EAS project ID: `dd22950d-5cf3-42b4-af27-082e2f162839`.
- EAS-managed Android signing: configured and reused successfully.
- Verified Preview build: `61e5fcb7-e943-47f8-823b-07d11d51244c`.

## Release candidate scope

- Expo SDK 57 + React Native 0.86 + TypeScript.
- Expo Router navigation.
- Persistent Supabase Auth session using AsyncStorage.
- Canonical identity bootstrap aligned with the web application: `auth.users` → `app_users` → active `organization_users`.
- Existing `user_roles` → `roles(code)` discovery per organization.
- Multi-organization selection.
- Read-only dashboard using canonical accounting tables.
- Read-only customers and suppliers from `contacts`.
- Read-only sales and purchase invoices.
- Read-only receipts from `payments` with `direction = inflow`.
- Financial reports hub using the same canonical accounting sources as web: trial balance, income statement, receivables/payables aging, cash-flow summary, and inventory valuation.
- Tenant isolation by `organization_id` plus membership validation before report loading.
- Arabic-first RTL-friendly BASOUL UI.
- Android `versionCode = 1`.

## Android build profiles

`eas.json` contains:

- `preview`: internal distribution + APK for direct device/emulator installation.
- `production`: Android App Bundle (`.aab`) for Google Play.
- `cli.appVersionSource = local` so source control remains the version source until an explicit versioning decision.

Commands:

```bash
npm run release:check
npm run build:android:preview
npm run build:android:production
```

The GitHub Android Preview workflow is intentionally manual (`workflow_dispatch`) and requires the repository `EXPO_TOKEN` secret. EAS project bootstrap and signing initialization are complete and are not repeated by the workflow.

Public mobile Supabase configuration must continue to use only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`/publishable key. Never place a Supabase service-role key in the mobile application.

## Remaining production-release inputs

- Approved production PNG/adaptive-icon foreground asset.
- Explicit approval before production AAB / Google Play release work.

## Safety boundary

The mobile release candidate remains read-only for accounting mutations. Financial posting, invoice creation/editing, payment creation, inventory adjustments, and other accounting writes remain behind the existing canonical web/database boundaries.

No Supabase Production migration, Auth/RLS change, signing rotation, Android package identifier change, or Play Store submission is authorized by this branch.

Copyright © 2026 ELSHENAWY RADWAN. All rights reserved.
