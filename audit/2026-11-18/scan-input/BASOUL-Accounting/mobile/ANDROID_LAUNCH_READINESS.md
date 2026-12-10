# BASOUL Accounting Android Launch Readiness

## Target
Prepare the Android application for an explicit production-release decision without performing a production AAB build or Google Play submission.

## Verified baseline
- Package: `net.basoul.accounting`
- EAS project: `@yosseuf/basoul-accounting-mobile`
- EAS project ID: `dd22950d-5cf3-42b4-af27-082e2f162839`
- EAS-managed signing: configured and retained
- Android Preview Runtime Gate v1: PASS
- Accounting mutations on mobile: read-only
- Supabase Production/Auth/RLS changes: none

## Beta 2 code gates
- [x] Persist selected organization per authenticated user.
- [x] Restore a stored organization only after active canonical membership validation.
- [x] Clear invalid stored organization context.
- [x] Prevent stale section data during navigation/organization changes.
- [x] Separate auth, membership, and data loading states.
- [x] Add safe Arabic retry/error handling for operational sections.
- [x] Add retry/error hardening for all six financial reports.
- [x] Add basic accessibility roles/labels to primary mobile controls.
- [x] Resolve canonical organization display/legal-name fields without changing authorization IDs.
- [x] Add high/critical production-dependency audit to `release:check`.

## Visual identity
Canonical source of truth: `Yosseuf3/BASOUL-OS/brand/basoul/`.

The brand package explicitly locks the supplied files byte-for-byte. The approved Android/app-icon master is:
`brand/basoul/assets/app-icons/BASOUL_App_Icon_1024.png`.

Pinned canonical source commit:
`867c50bd26d7fec1b9932a7eb8018a0210c149ab`

Integrity contract:
- Bytes: `303016`
- SHA-256: `8e02fee509d0aebc42d5f0f6f27802fbb9f491c076631bc87bc694639dbfd50d`

- [x] Canonical approved source located.
- [x] Reproducible byte-for-byte sync into `mobile/assets/` implemented before launch/build checks.
- [x] Byte-size and SHA-256 integrity verification implemented.
- [x] Expo `icon` and Android adaptive icon foreground bound to the approved asset.
- [ ] Verify launcher/splash rendering on emulator and physical hardware.

Do not redraw, regenerate, recolor, crop, or reinterpret the approved asset.

## Preview build execution path
A non-build GitHub Actions probe verified that repository Actions currently **does not have `EXPO_TOKEN` configured**. The temporary probe workflow was removed after verification and is not part of the release branch.

For the Beta 2 Preview gate, use an already authenticated Expo/EAS environment (Codex/local) with the existing EAS project, package identifier, and managed signing credentials. Do not create or rotate credentials and do not change package/EAS identity. This is the same supported path previously used to produce the verified Android Preview builds.

GitHub `android-preview.yml` remains manual-only for future use if `EXPO_TOKEN` is intentionally configured later.

## Exact Beta 2 Preview gate
Before production release approval:
- [ ] CI PASS.
- [ ] Accounting Quality PASS.
- [ ] Mobile TypeScript PASS.
- [ ] Expo Doctor PASS.
- [ ] Mobile high/critical dependency audit PASS.
- [ ] Approved icon sync/integrity PASS.
- [ ] Build exact signed Preview APK using existing EAS project/package/signing.
- [ ] Record source commit, EAS build ID, APK URL, and SHA-256.
- [ ] Valid/invalid login PASS.
- [ ] Logout/relogin and session restoration PASS.
- [ ] Tenant isolation PASS including rejected cross-organization access.
- [ ] Dashboard/contacts/invoices/receipts PASS.
- [ ] Trial Balance, Income Statement, AR Aging, AP Aging, Cash Flow, Inventory Valuation PASS.
- [ ] RTL, safe areas, scrolling, keyboard, small/common display sizes PASS.
- [ ] Offline → online recovery PASS.
- [ ] Background/foreground and kill/relaunch PASS.
- [ ] Read-only financial boundary PASS.

## Physical-device gate
- [ ] Install the exact Beta 2 Preview APK on at least one physical Android device.
- [ ] Re-run authenticated tenant-isolation/read-only/lifecycle/RTL checks.
- [ ] Capture evidence tied to the exact APK SHA-256.

## Production gate — explicit approval required
The following are intentionally **not** authorized by Beta 2 stabilization:
- Production Supabase migrations/Auth/RLS changes.
- Enabling financial/accounting writes from mobile.
- Android package ID changes.
- Signing-key creation/rotation.
- Production AAB build/release preparation.
- Google Play submission or rollout.

When every Preview/physical-device gate above is complete, the allowed status is:
`READY FOR PRODUCTION RELEASE APPROVAL`.

Copyright © 2026 ELSHENAWY RADWAN. All rights reserved.
