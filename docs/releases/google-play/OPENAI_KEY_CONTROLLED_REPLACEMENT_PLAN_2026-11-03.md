# Controlled OpenAI credential replacement — owner execution review

**PLAN ONLY. No execution authorization yet. Production HOLD.** No project/service account/key created; no provider control, Supabase secret or deployed function changed. No user files sent. BASOUL Accounting, Web AI credentials and other projects remain outside the change.

## 1. Final provenance attempt

Target update: Supabase project okghyypmkymxvtsuvdvb, OPENAI_API_KEY,2026-07-28T14:51:37.845Z. Previously captured safe metadata supplies name/time, not an OpenAI organization/project/key-record binding; value was not accessed.

Final bounded checks:

- Available local recovery/provisioning-record inventory contains no July28 provider-binding receipt. Filesystem dates are not treated as proof of original provisioning.
- Git history for July27–29 in supabase/scripts/.github was inspected for non-secret OpenAI org/project bindings and relevant provisioning commit metadata. No matching org/project/key-record linkage found. Historical drawing-pipeline commits are code history, not evidence of which provider key was installed.
- Authenticated Supabase **Account Audit Logs** was filtered to July28–29. The service returned **Date range specified exceeds the retention period of1 day**. No July28 event could be inspected. This is inaccessible historical evidence, not proof that the update never happened. Current Auth user-login logs are a different record type and were not substituted as secret-provisioning evidence.
- Organization Platform Audit Logs require Team/Enterprise per official documentation; this project is currently Free. No upgrade/support ticket was initiated, and upgrading is not asserted to recover expired history.

Conclusion: **old-key provenance remains OWNER VERIFICATION REQUIRED** within the available records and no-key-read constraint. Private evidence: provisioning-audit-retention-block-20261103.png. Do not continue speculative attribution by project name or timestamp.

## 2. Exact proposed target

| Item | Proposed target — not created |
| --- | --- |
| OpenAI organization | Personal, org-FG9HTAqq52RvZ5p5GYWTFiDX, subject to explicit execution approval and permission verification. This is a deliberate NEW-key target, not attribution of the old key. |
| New dedicated project | BASOUL OS |
| Dedicated service identity/key | basoul-os-architectural-analyze-v2; record the actual non-secret service-account/key-record ID assigned on creation. Do not invent IDs now. |
| Backend target | Supabase okghyypmkymxvtsuvdvb, function architectural-analyze-v2 only |
| New isolated secret | BASOUL_OS_ARCH_OPENAI_API_KEY |
| Non-secret switch | BASOUL_OS_ARCH_OPENAI_KEY_SLOT, explicit legacy or dedicated; missing/unrecognized value must fail closed |
| Existing secret/key | OPENAI_API_KEY stays untouched and unrevealed; old provider key is not revoked during testing |

Recommended isolation avoids overwriting the only stored old credential when its plaintext cannot be read for rollback. The scoped secret plus an explicit selector allow an owner-approved return to the previous credential without reading/copying it. No silent fallback from dedicated to unknown legacy if the new secret is missing.

Use the least supported project/key permissions required for Responses requests; do not create an organization Admin key or grant unrelated fine-tuning, file-management or other-project access. Any extra Models-read permission must be justified by the selected test, not granted by default. Verify the platform supports the proposed service-account/restricted-key route before creation; an unsupported route or new legal/payment prompt requires a separate decision, not a broader credential fallback.

## 3. Sharing controls and other-project impact

Desired effective state for the NEW project: optional API input/output improvement sharing **Disabled**; feedback and eval/fine-tuning sharing remain Disabled. Actual processing by OpenAI continues. Do not claim Zero Data Retention or automatic erasure from opt-out; drawing requests retain store:false. Do not change audit logging, unrelated retention/security controls or billing.

Current opened organization has all-project API input/output sharing enabled. If there is a supported project-only opt-out, verify that capability and use the narrowest control. If the available UI instead requires **Enabled for selected projects**, enumerate every current project immediately before the change and preserve each existing project's effective state. The observed Default project/YOSSEUF R1 are not a permanent exhaustive list.

**Important scope effect:** moving from all-project opt-in to a selected-project allowlist can also change inheritance for future projects. Even if all existing projects remain enabled, this is an organization-level representation/default change and needs that exact separate approval. Do not perform it under a claim that no organization setting is touched. If the owner rejects that scope and no project override exists, stop this option; a separate organization would require its own account/legal/billing review and is not implicitly approved.

Verify the new project is excluded before issuing/using its key; no test traffic while it inherits unintended sharing. Record organization/project/non-secret key ID, controls, actor and time in a private provenance register. Key material travels only through the separately approved secure provisioning route, never chat, Git, clipboard logs or public artifacts.

## 4. Services affected and live-source guard

Current deployed-function inspection:

| Function | Version | Direct OPENAI_API_KEY reference | Intended change |
| --- | --- | --- | --- |
| architectural-analyze-v2 |10 | Yes | Credential selection only, plus any narrowly required safe-error normalization |
| architectural-analyze |8 | No in inspected deployed source | None |
| organization-admin |3 | No in inspected deployed source | None |

The existing secret is project-scoped; this table is a bounded deployed-code check, not proof no external workflow could ever use the credential. Keeping the original secret untouched avoids that wider replacement risk. Web BASOUL AI has a separate credential boundary and is not rotated by this plan. Its provenance/no-sharing state remains a separate issue for the unified policy; do not declare the entire ecosystem remediated by changing this one function.

Pin the actual live v10 bundle **d33372ec7267a997084cffc439c8584b34ff63b6d7c31ac17e51b64648b8afea**, JWT verification enabled. Repository function source differs from the live engine. **Never deploy the repository's older implementation as the credential fix.** Before any change, preserve/download the supported live rollback artifact/source/import configuration and verify an executable recovery path in isolation; stop on drift or unresolved dependency reproducibility. No RLS/schema/Auth-policy/model/geometry/tenant-contract change is part of the plan.

Candidate behavior for review: explicit selector maps legacy to existing OPENAI_API_KEY and dedicated to the new scoped secret; missing/invalid selector or selected secret returns a safe configuration failure, with no automatic fallback. Never log/return either key or raw provider errors containing credential fragments. Tests must inspect the actual candidate diff against the live baseline, not merely pass repository tests for a different engine.

## 5. Ordered test and cutover procedure — future authorization required

1. Confirm exact approved target permissions, current project list/sharing state, token balance/quotas, test-cost authorization and rollback artifact before creating anything.
2. Create the dedicated project, apply/verify the approved narrow opt-out, then create its dedicated credential through a secure route. Record only non-secret provenance. Preserve old key/secret.
3. Prepare the candidate from the verified live source and rehearse on an isolated non-production backend whose identity/schema is confirmed. Use a dedicated authorized test identity/organization/project; no reviewer/customer identity assumed. Provisioning of these fixtures must be included in execution approval.
4. Prepare one artificial single-page PDF floor plan with a visible SYNTHETIC BASOUL OS TEST label and simple walls/openings, no client/person/location data. Its local hash, MIME/type/size and expected result schema become test evidence. **Fixture not uploaded or run now.** Test using normal authentication and RLS; do not invoke with an authorization bypass to obtain PASS.
5. Validate successful drawing analysis and result ownership, expected structured output/error handling, unauthorized denial, cross-tenant denial, no credential/content leakage, selected-mode behavior and no automatic legacy fallback. Stub invalid-key/config failures locally; do not intentionally break a live credential. Test rollback to legacy in isolation while both credentials remain valid.
6. Only after rehearsal/review gates, separately authorize installing the new scoped secret/selector and the small live-function candidate. Initialize the selector explicitly to legacy before the selector-aware deployment, preserving current behavior. Verify baseline before switching dedicated. Preserve JWT, CORS, input/output, model, permissions and engine logic. Account for in-flight requests; do not claim instantaneous conversion of past/in-flight traffic.
7. After approved cutover, verify the deployed candidate and effective slot, plus one specifically approved synthetic hosted run through normal Auth/RLS. Any creation of synthetic rows/objects in the live isolated test organization needs explicit target/scope approval; no real business data. If such hosted testing is not authorized/possible, report hosted validation BLOCKED, not PASS from staging alone.
8. Record sanitized provider request/usage metadata, output/result IDs privately, error/security checks and unchanged other services. Do not use OpenAI health alone as proof of file analysis. No old-key revocation, cleanup/deletion, Android rebuild or Alpha activation is authorized by this test plan alone.

## 6. Rollback

For a dedicated-key cutover failure, explicitly set the scoped selector back to legacy under the approved rollback authorization. Original OPENAI_API_KEY remains stored and usable without being read. Verify normal authenticated synthetic operation and unchanged related services. Returning to legacy also returns to its **unknown privacy provenance**, so keep Alpha/Production HOLD; do not report privacy remediation after rollback.

For a candidate-code defect, use the previously verified original deployment recovery artifact/configuration; source-only redeployment with unpinned dependency drift is not assumed equivalent. Record actual new deployment version/hash rather than claiming the numeric version rewound to10. Retain the new and old credentials until a later separately approved retirement decision. Do not delete test data or revoke keys automatically.

## 7. Costs, risks and acceptance

- No subscription upgrade, new paid hosting or billing-setting change is proposed. API tokens, Edge invocations and test Storage use may still be billable under existing plans; do not call the migration free.
- Disabling optional improvement sharing may remove complimentary-token eligibility for affected traffic. Check actual rates, balance and owner-approved test spend before calls; no cost estimate is invented here.
- Current live analysis makes **three OpenAI requests per valid analysis run**. Bound the initial hosted test to one approved synthetic run; review failures before extra retries. Project budget alerts must not be treated as a proven hard spending cap.
- Risks: key copied to wrong project, inherited sharing, permission/quota/model-access failure, dependency/source drift, selector misconfiguration, in-flight old requests and misleading account-wide privacy claims. The gates above address each without reading the old secret.
- Acceptance requires verified new provenance/controls, normal-auth synthetic analysis PASS, isolation/error/rollback rehearsal PASS and unchanged unrelated services. No gate is marked PASS in this plan merely because the owner preliminarily approved the direction.

## 8. Privacy/Data Safety work kept separate

Confirmed now: actual collected categories and file transfer, platform-specific data flows, operator/contact, technical logs, purpose-based retention and internal backup goal. Pending: effective source-key controls until binding or an approved verified replacement; reportable sharing for affected transfers; final wording/effective date; public HTTPS pages and future35 binary validation. Deferred deletion test remains NOT VERIFIED, not a claim of completed erasure and not a newly invented account-creation requirement for sign-in-only Android.

No No-sharing/No-collection/training-exclusion statement is finalized from this plan. Unified Web policy remains in scope; the separate Web AI key is not silently treated as fixed. See UNIFIED_PRIVACY_OWNER_REVIEW_2026-11-03.md for ready text versus unresolved text.

## Approval needed next

Approve or revise this exact target, scoped sharing/default effect, secure credential route, isolated fixture scope, bounded test costs and switch/rollback deployment authority. Until that separate execution approval, do not create projects/keys, change sharing/secrets or deploy code.

Sources: https://supabase.com/docs/guides/security/platform-audit-logs (history availability), https://supabase.com/docs/guides/functions/secrets (project secret handling). Neither source proves ownership of the old credential.

## Phase 1 execution update — 2026-11-03

Supersedes earlier plan-only creation status: BASOUL OS project was created in Personal (org-FG9HTAqq52RvZ5p5GYWTFiDX), project proj_8fmckiNFmDxM9x9BNZTLfA9j. Current org API input/output sharing remains Enabled for all projects. A project-only override was not verified; the available selected-project organization control requires separate approval because future-project inheritance changes. No sharing change, key creation, production secret switch or hosted test occurred. Synthetic PNG fixture prepared locally only. See OPENAI_CONTROLLED_REPLACEMENT_PHASE1_2026-11-03.md. Unified privacy / Data Safety no-sharing claims remain unapproved and unproven for the active credentials. Production HOLD.

## Scoped sharing applied and persisted — 2026-11-03

Supersedes the earlier browser blocker and sharing-approval pending status. Following explicit owner approval, the browser native UI fallback succeeded. Full project list after clearing Active filter contained exactly Default project, YOSSEUF R1 and BASOUL OS. Before change, API input/output sharing was All projects. Saved Selected projects with only Default project (proj_DLEnoWNqeKy41XbFxVOPZLCb) and YOSSEUF R1 (proj_fCVd6ahnEix79GQgMvaedrSO). BASOUL OS (proj_8fmckiNFmDxM9x9BNZTLfA9j) was excluded. Reloaded the page and verified the same persisted list; feedback and eval/fine-tuning sharing remained Disabled. PASS for the new project's optional improvement-sharing opt-out. Future projects are not assumed automatically included.

Private proof: E:\Codex\Backups\BASOUL-OS\play-launch-20261028\openai-scoped-sharing-saved-20261103.png.

No API key created at this checkpoint. Secure target picker is the next step, not proof of creation or least-privilege permissions. Plaintext env-file writes remain unauthorized; confirm direct secure storage before credential issuance. Existing production key provenance remains unknown and unchanged. This new-project setting does not establish current production or Web BASOUL AI no-sharing behavior. No ZDR claim, hosted test, Production secret switch, Build 35 or policy publication. Production HOLD.
