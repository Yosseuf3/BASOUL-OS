# BASOUL OS — final production-readiness verification

Verified 2026-10-24. **PRODUCTION RELEASE: HOLD.** Registry publication recovery passed; complete runtime and security acceptance has not been established. No production release approval was requested or used.

## Verified deployment identity

| Resource | Verified identity and state |
|---|---|
| GitHub main | `b3f898233f057bd42b0414b3eee8e4a3b5ded8c2` |
| Preview | `dpl_Do6KCHBCDBLSGDj5Vcnw58X5hewi`, READY, exact expected source SHA |
| Preview URL | https://yosseuf-kvf4o8xwi-yosseuf-os.vercel.app/ |
| Protected Production | `dpl_BnYMfmsikTof1JU4H8V9PvUA7dCg`, READY; SHA `5977780ea5037cb1462984883c4ff38d9d5f769a` |
| Designated rollback | `dpl_AKVpBDkXtdE83XRcmgrwr69euGSj`, READY; SHA `84f60da03b79dd9a60412f04d5b2dc1d32a01bc8` |
| Production domain | `os.basoul.net`, verified on project `prj_uHdvrknlDGmNyvHNu0dzWEOPzSkA`; unchanged |

## Release-gate matrix

PASS applies only to the stated scope. BLOCKED means mandatory evidence is incomplete, not an observed application failure.

| Gate | Result | Evidence / missing evidence |
|---|---|---|
| GitHub CI | PASS | Exact main Web quality and Mobile quality completed successfully in run 40017958746. Active ruleset 19746250 still requires both checks from GitHub Actions integration 15368 with strict status policy. |
| Preview deployment | PASS | Live API readback READY; build logs say Deployment completed. No replacement deployment created during this verification. |
| CAD service health | BLOCKED | Container published and service/binding configuration exists; deployed private `/health` not executed. No public CAD route or verified isolated app context. |
| DWG ingestion | BLOCKED | Existing local real LibreDWG HTTP result passed (67 entities). Hosted ingestion not executed. |
| DXF ingestion | BLOCKED | Existing local real HTTP result passed (68 entities). Hosted ingestion not executed. |
| Web-to-CAD integration | BLOCKED | Configured CAD_GATEWAY_URL binding confirmed previously; runtime resolution, actual service request and response unverified. |
| Authentication | BLOCKED | Existing authenticated session resumed and displayed data; logout succeeded and reopening `/` returned to `/login`. Fresh login, refresh/expiry/revocation and API enforcement not fully exercised. |
| Organization isolation | BLOCKED | Workspace resolution and read-only project/task views worked; no verified pair of isolated organizations/roles for negative tenant tests or RLS proof. |
| Supabase connectivity | BLOCKED | Browser data loading is positive client-path evidence and both required Supabase variables are configured. Correct backend identity, deployed server path, schema compatibility and full authorization remain unverified. |
| Runtime stability | BLOCKED | No critical application error established during observed views. Last 15-minute runtime query returned no records, insufficient for stability acceptance; private daemon execution unobserved. |
| Rollback readiness | BLOCKED | Both retained deployments READY and isRollbackCandidate=true. No rollback drill; historical rollback VCR digest absent before cleanup, so recovery assurance remains outstanding. |
| Registry capacity | PASS | Closure follow-up: 48 ready images, complete pagination; two free slots after deleting exactly two proven unreferenced images. Temporary headroom, not a permanent retention solution. |

## Evidence and scope

- GitHub checks: [Web quality](https://github.com/Yosseuf3/BASOUL-OS/actions/runs/40017958746/job/120634802922), [Mobile quality](https://github.com/Yosseuf3/BASOUL-OS/actions/runs/40017958746/job/120634803534). Existing exact-SHA evidence reused: clean install, release/foundation/accessibility checks, Web production audit (0 vulnerabilities), lint, TypeScript, 235/235 Web tests, Next production build and bundle analysis. CI uses placeholder Supabase build variables: it is not external-backend acceptance evidence.
- Mobile quality currently succeeds under the pre-existing owner-merged advisory exception expiring 2026-10-30. GHSA-86w9-cpqp-85rv remains unresolved. A green job is not a clean Android audit or Android release approval. No exception, finding or required check was changed.
- Live project environment metadata lists NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY for both Preview and Production; hiddenProductionEnvCount=0. Values were not decrypted or printed. Presence alone does not verify the intended project, key validity or backend schema. CAD_GATEWAY_URL is a runtime service binding, not a manually required project variable. No additional provider configuration was inferred.
- Actual browser session was authenticated at the start of inspection. Read-only dashboard, workspace selector, project list, existing project detail and its two tasks rendered successfully. No credentials/session tokens were inspected. The records' E2E-style names alone do not prove organizational isolation or authorize mutations. No task, file, organization or project was created/edited.
- Logout was explicitly exercised. The browser returned to the login screen; navigation to `/` remained at `/login`. Fresh login was not attempted without an approved test identity entered directly by its owner.
- Browser console showed asynchronous listener/message-channel errors, including a Vercel feedback frame. These are not sufficient to attribute a critical application defect, and were not silently counted as a clean console. No corresponding business-flow failure was observed.
- Runtime API initially rejected a one-hour window due to plan retention; corrected to 15 minutes, which returned no records. Neither the rejected query nor empty result proves absence of service failures.
- Registry publication evidence remains `✓ pushed ... in 6.8s`; digest `sha256:77141fd1aa22e5b01b170480103d3511b705915b427e1c2143f8de2faf25d9b6`, tag `b3f898233f05`. Live inventory confirms it remains ready. Previous cleanup removed exactly one proven unreferenced image; no additional deletion occurred here.
- Public LibreDWG fixture provenance, actual local CAD positive/negative HTTP results, protected image references, deletion receipt and historical rollback caveat are recorded in VERCEL_DEPLOYMENT_RECOVERY.md. They were not rerun or promoted to hosted PASS claims.
- Backend source inspection confirms active organization membership lookup and tenant-filtered project lookup before private CAD forwarding. This is contract inspection, not live RLS or authorization test evidence. No production SQL or business-data queries were executed through administrative tooling.

## Smallest safe corrective actions / owner actions

1. Identify an existing isolated test organization/project and non-privileged test account with verified permissions, then sign in directly in the Preview browser. Provide no credentials in chat. Verify at least two organizations/roles for the isolation cases. No customer records or admin/service-role test shortcuts.
2. Use that context to verify fresh login, session lifecycle, authorized and denied APIs, organization resolution and cross-tenant denial. Execute actual public LibreDWG DWG/DXF and malformed-file requests through the existing Web ingestion flow without saving records; obtain private health/daemon evidence through a supported authorized test path. If the UI necessarily persists results, require a verified disposable project first.
3. Verify intended Supabase project and schema/migration compatibility through approved non-production access; configuration presence and client-rendered data are insufficient for the deployed server path.
4. Restore publication headroom by reviewing current retained-deployment references before deleting another proven disposable image, or obtain an owner-approved supported quota increase. Never delete the current Preview, Production, rollback or an uncertain image. No paid change is authorized here.
5. Obtain Vercel recovery assurance for the designated rollback's historical image absence or authorize an appropriate non-production recovery exercise. Do not execute production rollback as a health check.
6. Re-evaluate all gates against the same source. Only after technical gates pass request explicit staged-production/release approval. No promotion is authorized by this report.

## Changes and preservation

Documentation only: this report and the separate POST_RELEASE_IMPROVEMENT_BACKLOG.md. No source/configuration changes, builds/deployments, commits, pushes, merges, image deletion, database writes, feature activation, signing changes or security-policy changes during this verification. Existing production/rollback, review branches and local work preserved. error.log SHA-256 remains `48493AE1A7D1C90A1A0114AC00A7686102CB4BC320301B7D4277C28284E51786`.

## Release blocker closure follow-up — 2026-10-24

This section supersedes the earlier no-deletion statement for the newly authorized closure pass. **HOLD remains in effect.** Previously passed build/CI/test suites were not rerun; no application code changed.

### Registry capacity closed

Fresh complete inventory returned 50 images and 61 retained deployments, both with no next cursor. Compared the catalog with the prior complete 60-deployment digest review: all previous deployment IDs remain, no earlier review request errors, exactly one new deployment (the current READY Preview). Retrieved its complete build events and confirmed neither cleanup candidate's digest appears; its published digest is the expected `77141fd1…`. Neither candidate has a retained deployment commit/tag match. Prior two Web-only deployments without CAD digests remain accounted for in the original review.

Deleted only these two old manifest images, using project/team-scoped VCR image deletion:

| Image | Digest | Tag | Created UTC |
|---|---|---|---|
| `image_VcNVOGhV3HsfVRhL4AJtfdWchWaW` | `sha256:02893cf705998115ad5156316223bf07378aa006fd4281323ecb10fc73215c8d` | `2f3e9013d487` | 2026-09-01T20:28:11.969Z |
| `image_TKRpA3FphSSmSdH279dcqf1W7BEF` | `sha256:84d9b577e4972d9e6fdc75d27e111f0bc71c5476389f5f9904d732a81d6d8de3` | `e4ed0de0e554` | 2026-09-01T20:43:16.115Z |

Both receipts report `deleted:true`. Readback: **48 images, two free slots**, pagination next null; Production digest `ea0d6b83…` and active Preview digest `77141fd1…` remain. No deployment, uncertain image, repository or rollback dependency was deleted. The designated rollback's historical digest absence predates all cleanup, as previously documented. Private reproducible evidence: `closure-deployments.json`, `closure-images.json`, `closure-preview-events.json`, `closure-cleanup-proof.json`, `closure-delete-1.json`, `closure-delete-2.json`, `closure-after-images.json` under `.git/basoul-local/`. Future cleanup must repeat current reference validation; no automated broad deletion was installed. Capacity alternatives are a separately approved supported quota increase or reviewed retention cleanup; no paid change made.

### Backend identity and fixture authority remain blocked

Supabase connector inventory returned only `drzsfeqtftvjbaruikcm` (BASOUL Accounting v1.8 Validation) and `qwvipqxjrfgdpaoumkns` (Accounting software), both INACTIVE. Names do not establish the Web backend or isolation. No restore, query of business/auth records or mutation was attempted on either.

Vercel public URL metadata/get operation still supplied no usable URL value. An alternative scoped CLI environment pull for Preview/main returned blank Supabase URL and anon-key fields. A deployment-specific pull was rejected with `Deployment is in READY state, expected INITIALIZING`; this is an API operation limitation, not a failed running deployment. These results cannot prove the running build used blank values, because existing browser data loading was observed previously. Current configuration correctness and deployed backend identity remain unverified. No anon-key value or browser session secret was printed. The newly generated environment file was removed after inspection; it is not a checkpoint artifact.

No known backend identity means there is no verified authority/isolation basis for enumerating users or creating fixtures. The smallest unblock is owner identification of the exact Preview Supabase project ref and accessible authorized non-production configuration, followed by a non-privileged test sign-in entered directly in the browser. Do not substitute either inactive accounting project or real customer records.

Minimal fixture prepared as a plan only: one explicitly disposable organization, one project scoped to it, two dedicated synthetic identities with distinct existing roles (member and viewer, subject to inspected permissions), and the public LibreDWG fixtures already hashed in the recovery report. Verify memberships and project ownership before any write. For a real cross-tenant denial case, also identify a separately controlled existing test tenant/project to which the tested identity has no membership; never use a customer tenant as a sentinel. Inspect actual remote schema and supported creation APIs before turning this plan into records. No accounts, memberships, projects, CAD records or migrations were created.

### Hosted CAD / RLS / runtime

Hosted health, DWG/DXF normalization, invalid-file rejection, Web binding execution, API authorization, schema/migration compatibility and cross-tenant RLS checks remain **BLOCKED**, not PASS or observed FAIL. The CAD service is binding-only; exposing it or using privileged credentials is not an acceptable test workaround. Existing local positive/negative fixture evidence remains separate and was not repeated. A new 15-minute scoped Preview runtime query returned no records, which does not demonstrate daemon startup or critical-error absence. No deployment was launched merely to generate evidence.

### Recovery and security

Fresh API readback confirms current Preview and both protected deployments still READY at their expected respective SHAs. Authenticated rollback-candidate listing again reports both protected production records `isRollbackCandidate:true`. Recovery procedure remains: validate a retained compatible deployment, obtain explicit release/rollback authority, use supported Vercel rollback/promotion and verify the alias/application; preserve the previous deployment and audit data. No actual production rollback or promotion was run. Platform eligibility is verified; image re-pull and schema-compatible recovery assurance remain **BLOCKED** pending platform evidence or an authorized non-production exercise.

Fresh GitHub advisory API result for GHSA-86w9-cpqp-85rv: not withdrawn; affected `node-forge <=1.4.0`; `first_patched_version:null`; advisory updated 2026-10-01T21:09:10Z. [Official advisory](https://github.com/advisories/GHSA-86w9-cpqp-85rv). Exact main's existing audit policy expires at **2026-10-30T00:00:00Z** (03:00 Cairo). The inherited four-HIGH finding remains unresolved; the exception is temporary acceptance, not remediation. No exception was extended, no audit finding suppressed and no cryptographic code changed.

### Final closure decision

Registry capacity is now PASS (two slots). All other matrix results above remain unchanged. Remaining mandatory evidence: verified isolated backend/identities and permissions; hosted CAD health/ingestion/binding and negative authorization; schema/RLS/tenant-isolation proof; runtime stability; recovery assurance. Android additionally retains the unresolved advisory and expiring exception. **PRODUCTION RELEASE: HOLD.** No source changes, commits, pushes, deployments, production database operations, signing changes, feature activation or UI work. Existing untracked files and error.log remain preserved.

## Backend identification and integration validation — 2026-10-24

### Deployed client backend identified

**Verified project reference: `okghyypmkymxvtsuvdvb`.** Public API hostname: `okghyypmkymxvtsuvdvb.supabase.co`.

Used the existing Vercel connector's authenticated read of the exact Preview `/login` HTML, then its referenced public JavaScript assets. Both of these deployed bundles contain that same Supabase hostname:

- `/_next/static/chunks/app/template-d15745baf31e44bb.js`
- `/_next/static/chunks/app/login/page-fb3e8054b72da7fc.js`

Origin: `https://yosseuf-kvf4o8xwi-yosseuf-os.vercel.app`. Read only the public endpoint identifier for reporting; no passwords, session tokens, anon-key values, service-role keys or database passwords were printed. No application session was extracted. The connector returned HTTP 200 for login HTML and both asset reads succeeded. Other referenced chunks yielded no Supabase hostname. This is direct evidence of the backend compiled into this Preview's client, unlike the previously unreadable environment values.

Repository tracing: `lib/supabase.ts` initializes the Web client with NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY; `lib/auth/authorized-workspace.ts` initializes the server client from the same variable names and checks getUser, active membership and requested organization. No hardcoded project ref was found in inspected source/configuration. Mobile separately uses EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY; its target is not inferred from the Web build. Runtime server environment values remain unverified: shared variable names do not prove identical deployed values. Deployment source still matches expected main SHA.

### Ownership/access is the exact blocker

Direct Supabase `get_project(id=okghyypmkymxvtsuvdvb)` returned **“You do not have permission to perform this action”** (MCP -32600). A fresh project inventory again listed only inactive accounting projects `drzsfeqtftvjbaruikcm` and `qwvipqxjrfgdpaoumkns`, neither matching the deployed client reference. Owning Supabase account and organization name/ID are therefore **UNVERIFIED**; do not attribute the project to the connected accounting organization.

Required access: connect the Supabase account/organization that owns **`okghyypmkymxvtsuvdvb`**, with authorized project metadata/schema inspection and the approved isolated test context. Owner may verify the project at `https://supabase.com/dashboard/project/okghyypmkymxvtsuvdvb`. No permission grant or account switch was performed automatically. No query or modification of another database.

No test organization/project IDs or non-privileged test identity permissions could be verified on this backend. No fixtures created; the fixture plan above remains unexecuted. Backend identification is PASS for the deployed client; ownership, schema/migration identity, RLS and test access remain BLOCKED.

### Actual hosted probes and release safety

- Credential-free `GET https://okghyypmkymxvtsuvdvb.supabase.co/auth/v1/health` returned **401**. This establishes an HTTP response at the identified endpoint and denial of this unauthenticated request; it does not prove Auth health with valid credentials, RLS, data access, ownership or schema compatibility.
- Existing Vercel authenticated read of Preview `/api/architecture/cad/ingest` returned **405 Method Not Allowed**, with x-matched-path `/api/architecture/cad/ingest`. This confirms the deployed Web route resolves and rejects GET; it is not CAD daemon health or POST/authorization validation.
- Hosted private CAD health, valid DWG/DXF, invalid-file POST, Web-to-CAD execution, full authentication lifecycle and tenant/RLS tests remain BLOCKED by unverified isolated identities/project and backend access. Local fixture results were not relabeled as hosted results. No public CAD route or authentication/RLS exception added.
- Re-read Preview, Production and rollback: all READY at their expected respective SHAs. Most recent authorized rollback listing remains positive for the protected records; no production rollback executed. Historical missing-registry-digest/recovery assurance limitation remains.
- Registry re-read: **48 images**, pagination next null; two-slot headroom remains. No additional cleanup or deployment.
- Preview runtime query window `2026-10-24T20:34:53.716Z` through `20:49:53.716Z` returned no records. Missing runtime evidence remains BLOCKED, not a verified clean runtime.

### Separate platform release decisions

**Web: HOLD** for hosted CAD/binding, authorization/RLS/schema acceptance and recovery evidence. The Android-only tooling advisory is not independently being used to veto a Web-only release. Existing repository policy still requires Web quality and Mobile quality, both previously passed for this SHA; these requirements were not removed or bypassed. No new source/dependency changes justify repeating completed suites.

**Android: HOLD** for unresolved GHSA-86w9-cpqp-85rv and release-specific evidence. Latest official advisory inspection reports node-forge <=1.4.0 affected, no first patched version, not withdrawn. Existing temporary policy expires 2026-10-30T00:00:00Z (03:00 Cairo). It was not extended or treated as a permanent fix. A separate supported remediation or independently reviewed design is needed; a Web release must not imply Android release approval.

Only this evidence document changed in this pass. No commits, pushes, production deployment, database mutation, fixture creation, feature activation, credential/signing change or UI implementation. **PRODUCTION RELEASE: HOLD.**

## P0 authorization correction prepared — 2026-10-25

Supabase read-only inspection is now available for the identified backend. Live pg_policies confirmed all four project_files policies have the parent-organization self-comparison reported by the owner. Private permission helpers and parent projects RLS remain in force, but do not enforce matching child/parent tenant IDs for a dual-organization user. Production aggregate mismatch count was zero at inspection; historical exploitation is unverified.

All 11 flagged public SECURITY DEFINER function definitions, ACLs and search_path settings were reviewed. Two additional confirmed fail-open NULL owner guards were found in create_organization_invitation and revoke_organization_invitation. Dedicated branch `codex/project-files-rls-security`, commit `a4a6c5b2f1cfb21fd27f259903d433d9a5ab7b61`, [Draft PR #177](https://github.com/Yosseuf3/BASOUL-OS/pull/177) prepares forward-only corrections with real PostgreSQL regressions and no privilege expansion. The other nine functions received definition/ACL review; full behavioral coverage is not claimed.

Both original defects were reproduced and corrected using synthetic fixtures in network-isolated disposable PostgreSQL containers. Real role-enforced SELECT/INSERT/UPDATE/DELETE, same/cross-organization, member/viewer/nonmember/suspended, legacy relationship, storage and invitation/audit assertions passed; both corrective SQL scripts were reapplied safely. Existing Web tests passed 235/235 before the additional dependency correction; lint passed with zero errors and 19 existing warnings.

A newly disclosed baseline Web production advisory GHSA-mrhx-c7xc-m3w5 affected zod@4.4.3. A parent-range-compatible transitive lock-only update to 4.6.7 is included; production lockfile audit returned zero vulnerabilities. Fresh installed-dependency and CI results must be verified for the final commit. This new Web finding is distinct from the unresolved Android node-forge advisory; no exception was added or extended.

**Production application explicitly NOT APPROVED.** Neither migration has been applied remotely. This branch does not promote Vercel or merge. Web release remains HOLD while the live authorization defects remain uncorrected and hosted/schema/RLS/recovery acceptance is incomplete. Review the exact approved SQL, schema/definition drift, grants and mismatch count before separately approving production application; then read back policy/function definitions and execute authorized isolated tenant validation. Do not roll back to the vulnerable comparisons.

Detailed root cause, all-11 review, related CAD/storage findings, fixture limitations, and production preflight/recovery procedure: `docs/operations/P0_PROJECT_FILES_RLS_REMEDIATION.md` in PR #177. Live architectural drawing/storage policies have explicit parent/path boundaries; review lineage has a tenant trigger. Project_notes project/file lineage remains a separate review gap. UI backlog remains deferred. Original local work and error.log preserved.

Final exact-commit results for PR #177 / a4a6c5b2f1cfb21fd27f259903d433d9a5ab7b61:

| Gate | Result |
|---|---|
| Clean patched install and local Web tests | PASS; 235/235 after Zod correction |
| Fresh installed Web production audit | PASS; 0 vulnerabilities |
| Real isolated PostgreSQL authorization regression | PASS locally on both engines and in GitHub CI |
| Web quality CI | PASS; includes TypeScript, production build and bundle checks |
| Mobile quality CI | FAIL; newly disclosed Zod advisory in unchanged Expo CLI's zod@3.25.76, not covered by existing exception |
| Overall required CI / integration eligibility | FAIL; existing Mobile required check remains enforced |
| Production migration application | BLOCKED; explicit approval not given; neither correction applied |
| Production release | HOLD |

Completed [CI run 40162911931](https://github.com/Yosseuf3/BASOUL-OS/actions/runs/40162911931): [Web quality PASS](https://github.com/Yosseuf3/BASOUL-OS/actions/runs/40162911931/job/121078029680), [Mobile quality FAIL](https://github.com/Yosseuf3/BASOUL-OS/actions/runs/40162911931/job/121078029995). Mobile path is expo@57.0.31 -> nested @expo/cli@57.0.32 -> zod@3.25.76 with declared ^3.25.76. Patched Zod 4.x is outside this range; a normal compatible update left mobile/package-lock.json unchanged. Do not force a major transitive replacement, hide this finding, extend exceptions or remove the required check. A supported compatible upstream/Expo remedy requires separate investigation and validation. Existing node-forge exception remains temporary and expires 2026-10-30T00:00:00Z.

Production dpl_BnYMfmsikTof1JU4H8V9PvUA7dCg and rollback dpl_AKVpBDkXtdE83XRcmgrwr69euGSj were re-read READY at their original SHAs after PR publication. No production policy/data or Vercel promotion changed. Dedicated worktree contains only the ten committed project files plus excluded untracked validation logs. Existing original worktree, AGENTS.md, CLAUDE.md and error.log remain intact; error.log hash unchanged.

## PR #177 Mobile final assessment — 2026-10-25

PR head is now `9b406bc14c5b9891981c1b9e0c8b917065f7421e`; new commit adds only the supported-remediation/containment assessment `docs/operations/PR_177_MOBILE_ZOD_REMEDIATION.md`. P0 SQL/functions, tests, manifests, root/Mobile lockfiles and the strict audit script are unchanged from a4a6c5b. No compatible supported dependency correction exists in inspected stable releases: Expo SDK 57.0.31 -> CLI 57.0.32 -> Zod ^3.25.76; newest Zod 3 remains 3.25.76 while first patched advisory version is 4.6.6. Root Web workspaces exclude Mobile; its independent lockfile prevents Web's Zod 4 update from fixing the Mobile CLI path.

Fresh root/Mobile installs passed; Web tests 235/235, Mobile-focused repository tests 51/51, both TypeScript checks, Expo Doctor 21/21 and actual PostgreSQL regression passed locally. A bounded 128-element diagnostic found Web 4.6.7 rejects the oversized bounded array before walking elements (0 visited), while CLI Zod 3 walks all 128; this is not a false-positive dismissal. CLI plugin/MCP call sites and narrow containment/source-patch limitations are documented, not implemented. These controls do not make raw audit clean or authorize release.

[Latest CI run 40164280506](https://github.com/Yosseuf3/BASOUL-OS/actions/runs/40164280506) is complete: Web quality PASS including production audit/build/bundle/PostgreSQL tests; Mobile quality FAIL at strict audit. Its TypeScript/Doctor steps are skipped after audit failure, not CI PASS. Mobile raw audit has five HIGH package entries (two advisories, Zod and node-forge), zero CRITICAL. Full Web dependency audit has six development-tooling HIGH entries (eslint dependency chain/brace-expansion/js-yaml/minimatch), separate from the passing production scope. No new override, suppression, exception or expiry extension. Existing node-forge acceptance ends 2026-10-30T00:00:00Z.

**PR merge HOLD; Production release HOLD.** A compatible supported upstream remedy or separately reviewed remediation design is required; never force Zod 4 into CLI's ^3 path. No production database migrations, deployment/promotion, signing changes, security-policy edits or UI work occurred. Tested P0 corrections remain unapplied pending explicit production migration approval. Independent hosted integration/recovery blockers remain as previously recorded.

## Security dependency resolution and owner decision — 2026-10-25

PR #177 head is `804812c0fcbe54767bcd5dbab62e5ffbd08607b9`. All six Web development HIGH package entries are now remediated, not excepted. Removed the existing incompatible root brace-expansion 1.1.18 override; normal parent resolution selects 1.1.21 for minimatch 3 and 5.0.12 (+ balanced-match 4.0.4) for minimatch 10. Updated js-yaml 4.3.1 -> 4.3.2 within its existing parent range. No ESLint major upgrade, broad new override or unrelated dependency changes. Fresh clean installation and full installed Web audit report **0 vulnerabilities in all scopes**. Mobile manifest/lock and security policy are unchanged.

Fresh validation: Web 235/235, Mobile-focused repository tests 51/51, both TypeScript checks, Expo Doctor 21/21, real isolated PostgreSQL authorization regression, lint, release/foundation/accessibility checks, Web production build and bundle checks passed. [CI 40176491105](https://github.com/Yosseuf3/BASOUL-OS/actions/runs/40176491105) completed: Web quality PASS, Mobile quality FAIL at the strict audit. Mobile typecheck/Doctor remain skipped in CI after failure; local results do not turn them into CI passes.

Raw Mobile audit remains five HIGH entries from two advisories: forge GHSA-86w9-cpqp-85rv and Zod GHSA-mrhx-c7xc-m3w5. No supported patched Zod 3 or SDK-57 CLI release identified. Latest certificate package 0.0.7 still depends on forge ^1.4.0 and is not a fix. No exception or expiration changed.

Actual Android production-mode minified JavaScript export with source maps succeeded (no bytecode/APK/EAS/signing operation). Of 691 source-map entries, 55 are Expo runtime; one CLI Metro require loader is included. No Zod, node-forge, certificate package or affected CLI plugin/signing implementation sources appeared. Bundle SHA-256 c4ecec0c565fff230f8f0a03a23d8b29b4844d1e2ab79612ffc76993d1574837. This narrows tested runtime exposure, not host-tooling severity or remote EAS safety.

Exact inventory for all eleven starting package findings, six underlying advisory IDs (including one MODERATE), affected ranges/paths, patched versions and exposure assessment is in PR #177 `docs/operations/PR_177_SECURITY_DEPENDENCY_DECISION.md`. It includes a **proposed, NOT APPROVED/IMPLEMENTED** CI/tooling-only Zod acceptance expiring 2026-10-28T00:00:00Z (03:00 Cairo), exact versions/topology, visible raw findings, hard fail on expiry/new risk and compensating controls. Required control evidence and explicit owner/security approval are prerequisites; no silent acceptance. Existing forge exception still ends 2026-10-30T00:00:00Z, without extension.

**Web dependencies: PASS; Web release: HOLD** for shared mandatory CI and outstanding hosted/SQL/recovery prerequisites. **Android release: HOLD** for unresolved HIGH findings and unverified release evidence. **PR merge: HOLD** while Mobile quality fails. P0 migration/function/test files are byte-identical to a4a6c5b. No production migrations, Production promotion, merge, EAS build, signing change, UI work or exception implementation. Original work/logs preserved.
