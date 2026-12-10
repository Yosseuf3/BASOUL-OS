# BASOUL Accounting Android Beta 2.1 — Final Runtime Gate

Execute this gate against the exact branch head selected for the Beta 2.1 Release Candidate. Do not substitute another APK/build/commit.

## Hard safety boundary
- Validation Supabase only for authenticated runtime testing.
- Production Supabase/Auth/RLS/migrations/accounting data are strictly forbidden.
- Do not enable mobile accounting mutations.
- Do not rotate signing credentials.
- Do not change package `net.basoul.accounting`.
- Do not create a production AAB or submit to Google Play during this gate.
- Do not expose temporary passwords, Supabase privileged keys, EAS tokens, or signing material in logs/evidence.

## Explicit Validation Auth authorization
The project owner has explicitly authorized a **Validation-only** credential reset solely to complete the Android authenticated runtime gate.

Authorized scope:
- Validation project ref: `drzsfeqtftvjbaruikcm` only.
- Existing test user: `basoul.android.validation@example.invalid`.
- Existing Auth user ID: `d0e6f695-9fd7-449c-b6a9-8afed7a6b267`.
- Keep the existing app-user / ORG_A membership / `viewer` role unchanged.
- Use the official Supabase Auth Admin API (`supabase.auth.admin.updateUserById`) from a trusted server/local environment with an existing Validation service-role secret.
- Generate a strong temporary password at runtime; never commit, print, paste, persist, or expose it in logs or evidence.
- Use the temporary password only for valid login → logout → relogin → session-restore testing.
- After testing, remove the temporary password from shell history/files/clipboard/process environment where feasible.

Not authorized:
- Creating a new user unless the existing test user is unexpectedly missing.
- Any Production Auth mutation.
- Any Auth configuration change.
- Any RLS/policy/schema/migration change.
- Any role or organization-membership elevation.
- Any direct SQL manipulation of `auth.users.encrypted_password` or other Auth internals.

Before the reset, verify the existing user still maps to ORG_A and only the `viewer` role. After the reset, verify those facts again.

## Required Beta 2.1 source
Build a NEW Preview APK from the exact current Beta 2.1 RC head selected after all code/CI gates pass. Build `17d8c778-d755-4824-975a-4d8906b89a2a` is failed runtime evidence and must not be reused as the final RC.

## Build preflight
From `mobile/`:
1. `npm ci --include=dev --no-audit --no-fund`
2. `npm run launch:check`
3. Confirm package: `net.basoul.accounting`.
4. Confirm EAS project ID: `dd22950d-5cf3-42b4-af27-082e2f162839`.
5. Confirm approved icon was synced from BASOUL-OS commit `867c50bd26d7fec1b9932a7eb8018a0210c149ab`.
6. Confirm approved icon SHA-256: `8e02fee509d0aebc42d5f0f6f27802fbb9f491c076631bc87bc694639dbfd50d`.
7. Confirm Preview public Supabase configuration targets Validation, not Production.
8. Confirm only publishable/anon public Supabase credentials are bundled; never service-role.

## Build
Use the existing EAS project, package identifier, and managed signing credentials:
`npm run build:android:preview`

Record without exposing secrets:
- Source commit SHA.
- EAS Build ID.
- Build status.
- APK artifact URL.
- APK SHA-256.
- Android package/version/versionCode.
- Signing credential reuse status (do not reveal key material).

## Static/native package inspection
Inspect the exact generated APK before runtime testing:
- Package is `net.basoul.accounting`.
- Version metadata matches source.
- Launcher/adaptive icon exists and resolves.
- Enumerate Android manifest permissions.
- Flag unexpected location, camera, microphone, SMS, call-log, contacts, advertising-ID, or other sensitive permissions.
- Confirm no service-role or privileged credential string is packaged.

## Emulator gate
Target: Pixel_10 Android Emulator / Android 17 unless superseded by a documented equivalent.

Clean install the exact APK and verify:
1. Launch without crash.
2. Approved BASOUL launcher/adaptive icon visually renders correctly.
3. Valid Validation login PASS using the authorized temporary credential.
4. Invalid login returns safe Arabic feedback.
5. Logout and relogin PASS.
6. Force-stop/relaunch restores authenticated session.
7. Selected organization is restored only when still an active canonical membership.
8. Invalid/stale cached organization cannot bypass membership validation.
9. Organization label is usable and authorization still uses canonical UUID.
10. Cross-organization access/isolation PASS.
11. Dashboard PASS.
12. Customers PASS.
13. Suppliers PASS.
14. Sales invoices PASS.
15. Purchase invoices including due date PASS.
16. Receipts use inflow payments only PASS.
17. Trial Balance PASS and balanced where expected.
18. Income Statement PASS.
19. AR Aging PASS.
20. AP Aging PASS.
21. Cash Flow PASS.
22. Inventory Valuation PASS.
23. Privacy Policy is discoverable inside the app.
24. Privacy web link opens the intended BASOUL Accounting privacy URL.
25. Arabic/RTL PASS.
26. 1080×2424 and 720×1600 layouts PASS with no clipped primary UI/content and scrolling available.
27. Keyboard/safe-area/scrolling/touch-target checks PASS.
28. Background → foreground PASS.
29. Kill → relaunch PASS.
30. Offline handling shows safe Arabic errors, no raw exception.
31. Offline → online data/report recovery occurs automatically without app restart or manual retry.
32. Rapid section/org changes do not show stale prior-tenant data.
33. No create/edit/delete/post/payment/accounting mutation controls exposed.
34. No fatal Android or React Native errors in logcat.

## Physical-device gate
If a physical Android device is available, install the same APK SHA-256 and repeat the critical subset: launcher icon, login/session restore, tenant isolation, organization context restore, main data sections, reports hub, RTL/scroll/keyboard/safe areas, offline recovery, lifecycle, read-only boundary, and fatal-runtime checks.

If physical hardware is unavailable, record `PHYSICAL DEVICE GATE: NOT EXECUTED` rather than claiming PASS. This does not alter emulator evidence.

## Evidence
Capture screenshots/logs for launcher icon/home screen, login, organization context after restore, dashboard, contacts, invoices, reports, privacy, offline/recovery, 720×1600, 1080×2424, and clean runtime logcat. Never capture or expose the temporary password or privileged keys.

## Required final output
Return one exact decision:

`ANDROID BETA 2.1 PREVIEW GATE: PASS`

or

`ANDROID BETA 2.1 PREVIEW GATE: FAIL / BLOCKED`

Include source commit, EAS Build ID, APK SHA-256, gate matrix, and any blocker. Do not merge PR #83 and do not produce/submit a production AAB as part of this gate.

Copyright © 2026 ELSHENAWY RADWAN. All rights reserved.
