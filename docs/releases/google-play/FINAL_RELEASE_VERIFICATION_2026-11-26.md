# Final Closed Alpha verification — 2026-11-26

Decision: **NO-GO pending missing execution evidence**, not a confirmed runtime failure. Production HOLD.

## Exact artifacts
- Existing EAS35: b6530064-1b46-447e-8be7-ae83416c8da3; source5a4894572ce20caa062e339150704f7f5ec48a8d.
- AAB unchanged: SHA25684ffa65b29cbdf893c0a856913fcc6ecd4257476c5a5976853df1004ca5a5b36.
- Generated APK: E:/Codex/Backups/BASOUL-OS/build35-20261125/BASOUL-OS-4.0.0-build35-local-test.apk.
- APK SHA256:a6e1d4495141696551b335db7548d0b85aceb8de15b7b95563fa0ab4223d8211.
- Official bundletool1.18.3 universal conversion, existing unchanged keystore, credentials passed only through child environment/memory; no credential printed, rotated or copied into application source.
- apksigner verification PASS (v2/v3, one signer), same certificate7540b24f6840365933b712c6e61ff0cbd6f6963208d64c62b2b305a118fb1aac.
- Manifestcom.yosseufradwan.os /4.0.0 /35 /min24 /target36; not debuggable.
- Payload17/17 identical: Hermes bundle,2DEX files,14ARM64 libraries;0 mismatches.
- This is a locally generated test APK, not a Google Play-delivered APK. No rebuild or Play-protection manipulation.

## Gate matrix
| Gate | Result | Actual evidence |
|---|---|---|
| Exact AAB-derived installable APK |PASS|Conversion/signature/identity/payload checks above|
| Physical-device35 authentication, session persistence, navigation |BLOCKED|ADB started successfully but device list empty; no install attempted;34 results not reused|
| Device35 privacy/deletion link opening |BLOCKED|Links exist in exact AAB and public pages HTTP200; native opening needs device|
| Local technical account deletion |PASS, limited scope|Real isolated GoTrue/Storage/PostgREST APIs and PostgreSQL, described below|
| End-to-end manual deletion operation |BLOCKED|Public inbox receipt and independent registered-mailbox challenge/reply not exercised; no separate owner-controlled test mailbox supplied|
| MODERATE vulnerability review |PASS assessment;3 findings remain|One advisory and2 inherited parents; no suppression or exception|
| Data Safety consistency |PASS saved correction|9 types completed; Photos/Files shared; public URLs; optional UGC correction saved and final Save confirmed; no submission|
| Production Web |PASS scoped|os.basoul.net HTTP200/TLS valid; Vercel deploymentREADY|
| Production private CAD health |BLOCKED|Public CAD probe401 confirms auth boundary, not private CAD health; no authorized application test session available|
| Live authenticated RLS regression |BLOCKED|No test login available; Management SQL timed out twice; local fixture pass is not live-production evidence|

## Actual isolated technical deletion execution
Started only existing disposable Docker fixtures on basoul-pr173-auth-network (Internal=true), tmpfs storage/database; no external targets accepted by harness. Reused PostgreSQL17.6/GoTruev2.196.0/PostgRESTv14.17/Storagev1.81.0. Bootstrap used canonical historical fixtures, then applied the two exact P0 migration files from the Build35 source **locally only**. This is not a full production schema replica.

Created a new dedicated synthetic.invalid Auth identity, different from the reviewer; assigned member to synthetic organizationA only. Actual password sign-in succeeded. Authenticated REST exposedA and deniedB; anonymous access denied. Registered a synthetic file, uploaded/retrieved it through real Storage HTTP and confirmed its database reference.

Under explicit isolated test-operator authority: removed only that object and its metadata, revoked membership, globally signed out, confirmed refresh rejection, deleted that new Auth identity through the actual local admin API, then confirmed no Auth/session/file rows, sign-in denial, old user-read denial and object-download denial. Project/task/organization hashes before and after matched. All five temporary services stopped; images/containers/networks retained.

This proves technical fulfillment components, **not** real mailbox ownership, public-inbox handling, all user-data categories or provider/backup erasure. No fabricated email evidence or CLOSED request was recorded. The offline manual workflow helper was not mistaken for a delivered-email service. Public/cross-provider operational acceptance remains open.

Reproducible harness and sanitized generation log are retained outside Git beside this report. No real user or organization was deleted.

## Three MODERATE rows
- Actual path: expo57.0.34 -> @expo/fingerprint0.20.17 -> minimatch10.2.6. The other CLI path uses glob14.0.6 -> minimatch11.0.9.
- One underlying GHSA-g3hv-75wg-m249 /CVE-2026-118764, plus inheritedexpo andfingerprint audit rows. Vulnerable>=7,<11.0.1; patched11.0.1.
- CPU/memory amplification requires attacker-controlled glob patterns with optimizationLevel>=2. Official fingerprint source uses {dot:true}; minimatch defaults to1. A bounded local spy test of the actual fingerprint helper created2matchers at level1 with0 calls into vulnerable firstPhasePreProcess.
- Identified exposure is Node configuration/fingerprinting/build tooling. No affected Mobile runtime import was found by the strict source gate; this is source/path analysis, not proof from device execution.
- The published patched major is outside fingerprint's10.x dependency range; no override/downgrade/new build was introduced. Fresh audit retains3MODERATE and0HIGH/CRITICAL. Existing mandatory HIGH gate unchanged. Residual tooling risk remains visible; not a permanent risk acceptance.
- Primary source: https://github.com/advisories/GHSA-g3hv-75wg-m249 .

## Backend, production and declarations
- Verified production backendokghyypmkymxvtsuvdvb, YOSSEUF Platform Backend, Tokyo region, ACTIVE_HEALTHY. Stagingogqdfucxwjutkpoahezn isINACTIVE; not resumed or charged.
- Exact AAB contains expected backend URL and a public publishable-key configuration. Its Auth health returned200. Anonymous projects?select=id&limit=0 returned401/PostgreSQL42501 PERMISSION_DENIED, not INVALID_API_KEY; no business rows requested or disclosed. This does not prove authenticated RLS.
- Current os.basoul.net deploymentdpl_6j5SThVvoM3Wruowvot5Czcuyy7z isREADY, targetproduction, commit95cf6237e2cd463346294cb14293d8c4db5acca7. No promotion/configuration change.
- Error/fatal runtime-log grouping returned no groups in the inspected30-minute window. Scope-limited evidence only, not a guarantee of stability or CAD health.
- Privacy and deletion URLs returned200 with TLS verification. Data Safety9types and purposes read in Console; Photos and Files/docs shared for functionality. User-entered content had been marked required contrary to the documented optional-authoring evidence; corrected only that field toOptional, saved category/draft/final, and saw Your change has been saved. No ephemeral-processing or fixed-erasure promise added.
- Production data, RLS/Auth settings, existing keys, Accounting and Web/CAD deployments unchanged. No new features, EAS build, financial action, invitation, public release or Alpha submission in this verification.

## Smallest remaining interventions
1. Connect the authorized physical phone for the prepared35 update and exact-binary smoke checks; owner enters reviewer credentials directly.
2. Supply/approve a separate owner-controlled isolated deletion-test mailbox and perform or explicitly authorize the exact challenge exchange. Never use reviewer/customer accounts. Production fulfillment is not authorized by this report.
3. Provide an authorized test Web session for a read-only private CAD probe and live authenticated organization/RLS verification; do not extract session tokens or weaken access controls.

Do not submit Closed Alpha as fully validated until the mandatory gaps above are closed or a precise owner release decision defines a different acceptance scope. Production staysHOLD.