# BASOUL Accounting Android RC Gate

## Current status

The Android Preview release candidate has completed the mandatory authenticated runtime gate successfully.

- Android package: `net.basoul.accounting`.
- Android `versionCode`: 1.
- EAS project: `@yosseuf/basoul-accounting-mobile`.
- EAS project ID: `dd22950d-5cf3-42b4-af27-082e2f162839`.
- EAS-managed Android signing: configured and retained.
- Verified Preview build: `61e5fcb7-e943-47f8-823b-07d11d51244c`.
- Runtime target: Pixel_10 Android Emulator / Android 17.
- Authenticated Android Runtime Gate: PASS.

## Verified mobile scope

- Expo SDK 57 / React Native 0.86 mobile application.
- Auth session persistence and canonical organization membership validation.
- Tenant isolation validation.
- Read-only operational surfaces: dashboard, customers, suppliers, sales invoices, purchase invoices, receipts.
- Read-only financial reports hub: trial balance, income statement, AR/AP aging, cash flow, inventory valuation.
- Arabic / RTL layouts and common screen sizes.
- Cold start, background/foreground, kill/relaunch session restoration.
- Safe offline/error handling.
- Mobile quality workflow: TypeScript + Expo Doctor.
- Web/Accounting quality remains isolated and required.

## Build profiles

- EAS `preview`: internal APK.
- EAS `production`: Android App Bundle (`.aab`).
- Local app version source.

The Android Preview GitHub Actions workflow is manual-only and requires `EXPO_TOKEN` when explicitly dispatched. Project initialization and signing bootstrap are already complete and must not be repeated as part of normal PR validation.

## Remaining production-release inputs

1. Approved production PNG/adaptive-icon foreground asset.
2. Explicit authorization before production AAB / Google Play release preparation or submission.

Public build configuration must use only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`/publishable key. Never use a service-role key in the mobile application.

## Not authorized by this branch

- Supabase Production migrations or RLS/Auth changes.
- Financial/accounting writes from the mobile client.
- Google Play submission.
- Signing credential rotation.
- Android package identifier changes.

Copyright © 2026 ELSHENAWY RADWAN. All rights reserved.
