# BASOUL Accounting Android Beta 2 Roadmap

## Baseline

- Main baseline: `0f28f91bee497dc49651a2c475f6628e88253755` (PR #76 merged).
- Android package: `net.basoul.accounting`.
- Expo SDK 57 / React Native 0.86 / React 19.2.3.
- EAS project: `@yosseuf/basoul-accounting-mobile`.
- Authenticated Android Preview Runtime Gate: PASS on Pixel_10 / Android 17.
- Mobile accounting mutations remain read-only.

## Post-merge verification

The merge commit is present on `main`. Push-triggered mobile/accounting quality runs after the merge are required to remain green before Beta 2 implementation advances.

## Beta 2 execution sequence

### 1. Organization context continuity — #77

- Persist the last selected organization locally.
- Restore it only after canonical active memberships are loaded.
- Clear any stored organization that is no longer authorized.
- Keep tenant authorization server/data-boundary driven; local state is convenience only.
- Prefer a human-readable organization label in UI when available from the canonical source.

### 2. Loading, refresh, and offline hardening — #78

- Remove ambiguous global loading coupling where practical.
- Avoid stale data when switching sections or organizations.
- Add explicit retry/refresh paths.
- Preserve safe Arabic error messages and prevent raw network errors from leaking.

### 3. Physical-device and accessibility gate — #79

- Test the exact Beta 2 Preview APK on physical Android hardware.
- Re-run authenticated session, tenant isolation, RTL, lifecycle, scrolling, keyboard, and offline gates.
- Verify primary touch targets and basic accessibility behavior.

### 4. Production visual assets — #80

- Recover the approved BASOUL visual asset from the canonical source; do not recreate it when recoverable.
- Add production launcher/adaptive icon assets.
- Verify common Android density rendering.
- Preserve package, EAS project, and signing identity.

### 5. Exact Beta 2 Preview release gate — #81

- Build one exact internal Preview APK using the existing EAS project/signing.
- Record source commit, EAS build ID, APK URL, and SHA-256.
- Re-run login, invalid login, logout/relogin, session restore, tenant isolation, dashboard, customers, suppliers, sales, purchases, receipts, all six reports, RTL, lifecycle, offline handling, and read-only boundary.
- Final decision must be `ANDROID BETA 2 PREVIEW GATE: PASS` or `FAIL / BLOCKED`.

## Definition of Done

Beta 2 is complete only when:

- CI: PASS.
- Accounting Quality: PASS.
- Mobile Quality: PASS.
- TypeScript: PASS.
- Expo Doctor: PASS.
- Authenticated runtime gate: PASS.
- Tenant isolation: PASS.
- Read-only accounting boundary: PASS.
- Physical-device gate: PASS.
- Approved Android icon/visual asset gate: PASS or explicitly deferred for Preview only.

## Protected boundaries

This roadmap does **not** authorize:

- Supabase Production migrations, RLS, Auth, or production data changes.
- Enabling financial/accounting mutations in the mobile client.
- Android package identifier changes.
- EAS project ownership changes.
- Signing key rotation.
- Production AAB generation.
- Google Play submission.

Any of those requires separate explicit approval.

Copyright © 2026 ELSHENAWY RADWAN. All rights reserved.
