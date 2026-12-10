# BASOUL OS Google Play execution checkpoint — 2026-10-30

Status: **INTERNAL TESTING ACTIVE; PRODUCTION HOLD**. This supersedes the preparation-state observations in FIRST_LAUNCH.md. No production submission, approval or public availability is claimed.

## Repository and quality evidence

- PR #185 merged normally after required checks: https://github.com/Yosseuf3/BASOUL-OS/pull/185
- Main and AAB source: `9aaa8cc6e22be2dc6abc512dfb918099d457c615`, rechecked October 30.
- Main quality run: https://github.com/Yosseuf3/BASOUL-OS/actions/runs/40765014270 — success; 277/277 tests, isolated PostgreSQL authorization regressions, Web/Mobile TypeScript, Expo Doctor 21/21, lint and production build passed. Runtime validation run 40764694619 passed. No code changes since this evidence require repeating the suites.
- Official node-forge 1.4.2; no obsolete postinstall patch or HIGH exception. braces 3.0.3 advisory GHSA-vfj7-8cjw-p6xm is withdrawn, not described as a patched version. The historical Build34 audit had seven inherited LOW entries; current November1 Mobile evidence is0 HIGH/CRITICAL,10 MODERATE,2 LOW (details below). Web production audit clean at the verified baseline; not rerun for documentation-only follow-up.
- Repository audit: 77 initial branches; seven conclusively integrated, unused branches removed with restoration SHAs recorded in docs/audits/REPOSITORY_AND_PLAY_LAUNCH_2026-10-28.md. 70 after cleanup; 71 including preparation branch. Six older open PRs and all uncertain/unique work retained.

## Production AAB

- EAS build: `cb8741e6-f369-4436-a684-9c0406b43675`, FINISHED, production profile, STORE distribution.
- Build: https://expo.dev/accounts/yosseufs-team/projects/yosseuf-os/builds/cb8741e6-f369-4436-a684-9c0406b43675
- Artifact: https://expo.dev/artifacts/eas/VdmY7TJVRx-Tnw0deLJZ3dSy7SZxBtmuIkFVIqqHmsg.aab
- Version 4.0.0 (34), package `com.yosseufradwan.os`, Expo SDK 57, minimum API 24, target API 36.
- SHA-256: `228079c4e3034b676deb52c925bf1048a56a9c14bd17fedab0ddd865675c5bac`; 47,770,958 bytes. Independent second download matched.
- Bundletool validation, ZIP CRCs and JAR signature verified. All 28 native 64-bit libraries satisfy 16 KB PT_LOAD alignment. Release manifest is not debuggable. Google accepted the original unmodified AAB.
- Inherited storage (maximum API 32) and SYSTEM_ALERT_WINDOW manifest permissions remain visible for privacy review; no claim that the artifact has no such permissions.

## Signing continuity resolved

Build 33 APK, production AAB 34 and existing EAS signing certificate share SHA-256:

`7540b24f6840365933b712c6e61ff0cbd6f6963208d64c62b2b305a118fb1aac`

After explicit owner authorization, the existing key was exported using Google's official PEPK encrypted transport and imported into this new OS app before rollout. Console readback confirms this same certificate for both App Signing and Upload. EAS credentials were not replaced. Google's initially generated certificate `286027efd609405a8fb312cfa8324080e9a19fd017b5d02de6577da9a78c7a46` is not the selected app-signing certificate. A separate upload key is supported but has not been configured. Private credentials and encrypted transfer artifacts are outside Git; no keys or passwords are included here.

## Google Play actual state

- Developer account BASOUL; separate OS app ID `4973381900776467689`.
- Console: https://play.google.com/console/u/0/developers/5528390616632723618/app/4973381900776467689/app-dashboard
- Internal track `4701093848060632570`, release 1: **Active / Available to internal testers / Not reviewed**, version 4.0.0 (34).
- Opt-in: https://play.google.com/apps/internaltest/4701093848060632570
- Dedicated two-person OS tester list selected; Accounting's list remains unselected and unchanged.
- Remaining upload warning: no deobfuscation mapping file. Native symbols are present; Console displayed no blocking upload errors.
- English and Arabic listing drafts saved; official icon and branded feature graphic uploaded. Genuine phone screenshots remain missing.
- Support `yosseuf.radwan@gmail.com`; website https://os.basoul.net; Business category.
- No-ads, not-government, no-health-features and no-financial-features declarations saved. Target audience 18+ approved by owner and saved. IARC questionnaire completed with explicit owner acceptance of its terms: ESRB Teen, ClassInd 12+, USK 12+, IARC Generic 12+, PEGI Parental guidance, Russia/South Korea 12+. Ratings reflect user content/interactions; target audience 18+ is a separate decision. No production release submission occurred.
- App Access saved by owner; Console readback confirms the reviewer row contains username, password and instructions, and Dashboard marks Sign in details complete. Password was not opened or recorded. This is saved configuration, not a new automated credential test.

## Reviewer and data safety

Existing reviewer `yosseufai@gmail.com` was verified signing in to Web and viewing only the synthetic test project. Its sole organization membership is MEMBER in the dedicated Google Play E2E test organization; the actual owner retains OWNER membership. A transaction-based authenticated RLS check verified sole-organization visibility, cross-organization project denial and no organization-management/delete permission. No customer records, Auth settings, RLS or schema were changed. Web login is not evidence of exact-AAB Play login.

Latest owner clarification: Build 34 physical-device success is confirmed directly by the owner, not ADB. Earlier explicit owner results cover the named functional smoke tests only. The response to the reviewer-identity question does not explicitly identify the login account or independently confirm that only the isolated organization appeared on that binary. Those two claims remain UNVERIFIED; no additional detailed tests, AI/CAD tests or device automation results are inferred.

Deployed architectural-analyze-v2 calls OpenAI Responses with store:false. Documents/images, identity and organization content require truthful Data Safety and privacy disclosures; store:false alone is not a complete retention policy. Do not declare no collection or no external processing.

## Mandatory remaining gates

| Gate | Result | Required evidence/action |
| --- | --- | --- |
| Required CI and AAB integrity | PASS | Linked exact-source evidence above |
| Signing continuity and Play upload | PASS | Console readback and accepted build 34 |
| Actual Play-distributed device smoke tests | PASS — owner-confirmed | Owner explicitly confirmed installation/update of 4.0.0 (34) from Play Internal Testing on a physical Android device; installation, launch, login, command center, projects, organization refresh, notifications, account, sign-out/sign-in, session persistence and network recovery passed. Not ADB or agent-executed testing; no Build 33 results reused |
| Privacy policy | BLOCKED | Owner-approved public HTTPS policy URL and truthful retention/deletion/provider details; in-app policy access also required and currently absent |
| App Access | PASS — saved configuration | Console confirms saved username/password/instructions; isolated reviewer Web access was independently verified earlier. Owner's Build 34 test does not identify which identity was used, so exact reviewer login on AAB remains unverified |
| Listing screenshots | BLOCKED | Authentic current application phone captures, no fabricated screens |
| Content rating / audience | PASS — saved | IARC Completed; owner-approved target audience 18+ saved; not a production review approval |
| Data Safety | BLOCKED | Owner expressly withheld final approval pending technical retention/deletion and provider evidence; no final declaration submitted |
| Production eligibility | BLOCKED | Console requires at least 12 closed testers continuously for 14 days, then production-access application; internal testing does not qualify |
| Public production submission | NOT SUBMITTED | Resolve gates and eligibility first |

Production website returned HTTP 200 on October 30. No Vercel deployment/domain or production database schema/Auth/RLS changes were made. BASOUL Accounting app record, signing and tracks were not modified. Existing GitHub Build 33 release remains published and unchanged. This checkpoint does not authorize or claim public Google Play launch.

## Follow-up preparation

Owner confirmed no approved privacy URL currently exists and requested a bilingual draft at /privacy for approval before publication. app/privacy/page.tsx and PRIVACY_OWNER_REVIEW.md contain the review copy and evidence/decision checklist. The page remains local and explicitly marked draft, not effective; /privacy alone is added to the public session allowlist. No deployment or Play privacy URL submission occurred. No mobile source or binary changed. Actual provider retention/deletion terms and legal operator remain owner decisions; source inspection cannot establish them.

Console Dashboard readback: five of eleven setup tasks complete before financial declaration, six after it and seven after IARC; audience subsequently saved. Closed testing explicitly says finish app setup first, production inactive, zero closed testers, Apply for production disabled. Existing Closed testing - Alpha track 4699938105928316980 has no release. Its tester configuration was safely prepared using only the existing two-person OS list and approved support feedback email; Accounting's 17-person list remains unchecked. Track readback shows Inactive, Select testers complete, 1/4 track tasks complete, countries not selected, release review/send locked. No duplicate track/internal release or new AAB was created. At least ten additional authorized closed-test participants and selected test countries are still needed, with 12 continuous opt-ins for14 days after a real closed rollout. Production submission cannot occur until setup and mandatory closed testing/eligibility are satisfied.

Read-only retention review found no general scheduled purge/TTL, no pg_cron/pg_partman, and a memory expiry function that marks records expired without deletion. Live auth.users dependencies include CASCADE and RESTRICT, so account erasure needs a reviewed shared-data/storage workflow. Supabase Backups UI confirms Free Plan excludes scheduled backups; the offered seven-day Pro retention is not current configuration. No legal retention requirement or period has been established. Full commitment-to-evidence table: PRIVACY_OWNER_REVIEW.md.

Privacy branch: codex/google-play-privacy-readiness-20261030. Local draft only, not committed/pushed/deployed. Targeted TypeScript and six signup regressions passed; targeted lint passed. A Web production build with loopback placeholder client configuration passed (no backend access), including /privacy, with existing Pascal import.meta warnings. Subsequent disclosure-copy additions were checked with TypeScript/lint; no new backend behavior. Initial build without client configuration failed on missing environment variables, not page compilation. A local browser-server start was rejected by execution policy; browser runtime verification of the draft remains NOT TESTED. No policy bypass attempted.

## Final readiness classification

Latest direct Dashboard readback confirms **8 of11 app-setup tasks complete**. Remaining setup buttons are Privacy policy, Data safety and Store listing. Production is Inactive, Apply for production disabled, and zero closed testers are opted in. Dashboard says complete app setup before starting the closed test; its review/send tasks remain locked. These are current Console blockers, not inferred failures of the already accepted internal binary.

- Independently verified: required CI/artifact/signature evidence, original AAB accepted by Play, active internal test release, saved App Access configuration, IARC Completed, adult target audience saved, Alpha tester configuration, read-only database catalog/backup-plan findings.
- Owner-confirmed only: Build 34 Play installation and the expressly listed physical-device functional smoke tests. No ADB/device telemetry collected.
- Not tested/approved: exact reviewer identity and sole-organization access on the Play binary; effective public privacy page/in-app access; safe account-deletion fulfillment and its timing; provider retention/processing terms; final Data Safety; genuine store screenshots; closed-track rollout/12-person 14-day eligibility; production access and final publication approval.
- Decisions still required: legal operator and jurisdiction, approved retention/deletion/backup procedure supported by implementation, privacy wording approval, closed-test countries and sufficient authorized participants. Do not request final release approval until these technical/setup prerequisites are met.
- Production remains HOLD / NOT SUBMITTED. Internal testing success, saved IARC and owner smoke results do not imply Google production review or approval. No new deployment, binary, production migration or public release was initiated by this clarification.

## Compliance execution follow-up — November1,2026

Current November1 Dashboard readback: **8/11 setup complete**, remaining Privacy policy, Data safety and Store listing. Closed setup shows3/5 steps prepared, but review/send remains locked; **0 closed testers opted in**, no completed continuous interval, Production Inactive and Apply for production disabled. This supersedes assumptions based only on the earlier screenshots.

Expanded test-track readback on November1 confirms Internal testing Active / Not reviewed, Closed testing Inactive, Open testing Inactive. Source credential-pattern review across ten scoped files found no private keys, secret API keys or credential-bearing database URLs; this is a targeted review, not a guarantee from a single pattern scan. Existing untracked app.json remains excluded; no private backup/request/tester register is added to Git.

### Actual work completed since the earlier checkpoint

- Existing Alpha track4699938105928316980 now targets **Saudi Arabia and Egypt only**, saved and read back as Targeted(2). Its existing OS-only two-person list remains selected; Accounting's list is untouched. Countries are closed-track configuration, not production availability.
- Exactly one Alpha draft release1 was prepared using accepted34(4.0.0) from Google's artifact library; bilingual release notes saved. No EAS rebuild, duplicate upload, new package, signing change, review submission or closed rollout occurred.
- Actual Alpha review showed two blocking messages: complete Dashboard setup, and Add a full description to save. English399-character and Arabic306-character full descriptions exist in the saved listing draft; the effective listing is not finalized. One warning concerns the missing deobfuscation mapping file. Native symbols are present. No mapping file was fabricated.
- Store review exposes an AI asset declaration. Owner requested provenance evidence rather than guessing. STORE_ASSET_PROVENANCE.md documents exact paths, initial commits, byte hashes, deterministic resize/composition reproduction, visual inspection, missing original AI/rights evidence and channel-format observations. No AI declaration was selected and no original artwork changed.
- Data Safety is **PARTIAL DRAFT SAVED**, not completed or submitted. It records actual collection, HTTPS transit, current Mobile's lack of signup/redirect and account creation on the separate website. Final sharing, provider retention and optional deletion commitments remain unanswered/unapproved.
- Read-only reviewer recheck: account exists and email confirmed; exactly one active MEMBER membership in the designated isolated test organization, zero other active memberships. Earlier Web login evidence remains separate from unverified exact-reviewer Play login. No passwords/session tokens were read.
- Console account readback: Personal; public developer name BASOUL. Contact email/phone and developer email verified; package listed Registered. The identity surface displays existing legal details, but no explicit complete legal-verification badge was established; no identity/account settings were changed and no legal address/name was copied into this report.

### Prepared source changes and test evidence

- Local bilingual /privacy and /account-deletion review pages; public allowlist limited to these informational paths, unchanged API/data authorization.
- New shared Mobile PrivacyLinks in LoginScreen and AccountScreen: fixed public HTTPS URLs without account/session parameters, accessible controls and bilingual error handling. These are local candidates, NOT part of published Build34. Both pages and the operational request process must be approved/published before shipping links.
- Empty private participation and privacy-request register templates prepared outside Git, zero fabricated participants or requests. No invitation email sent. See CLOSED_TESTING_OPERATIONS.md for opt-in evidence, scenarios and image checklist.
- New local checks: Web lint and six signup regressions PASS; Web production build including both draft routes PASS with loopback placeholder configuration and existing Pascal import.meta warnings; Mobile TypeScript PASS,51 Mobile tests PASS, Android Metro/Hermes export PASS (685 modules). No physical-device claim is made for these unbuilt source changes. Local browser-server verification remains NOT TESTED following the earlier execution-policy rejection; no bypass attempted.
- Current canonical main remains9aaa8cc6e22be2dc6abc512dfb918099d457c615; its Quality Gate40765014270 was rechecked successful. That hosted CI verifies the existing Build34 baseline, not this uncommitted compliance branch. No commits/pushes/deployments in this follow-up.
- **Fresh November1 strict Mobile audit:0 HIGH/CRITICAL,10 MODERATE,2 LOW; no exceptions.** This supersedes the historical seven-LOW count as a current risk inventory. Direct advisories include glob GHSA-3g3m-2fjr-6pw4, minimatch GHSA-g3hv-75wg-m249 and deepmerge GHSA-gcqx-w48m-w2h4; other rows inherit parent exposure. Scanner suggestions include a major Expo58 upgrade; none was applied automatically. A passing HIGH gate is not a clean audit or risk acceptance for lower severities.

The initial audit process handle was unavailable after session restart, so it was not claimed as PASS; the November1 command was rerun and returned exit0 with complete metadata. Detailed JSON was separately captured to identify the changed lower-severity inventory. No dependency, lockfile or gate was altered.

### Remaining release boundary

Privacy/deletion wording and actual retention/fulfillment procedure remain unapproved. Source contains no destructive production deletion service and no invented legal retention term. Real phone screenshots, original artwork provenance/rights/AI classification and effective provider processing terms remain unresolved. Current Build34 has no in-app privacy/request links; deploying the approved scoped candidate later requires a new validated binary with the next unused versionCode (normally35), preserving versionName/package/signing. No build is initiated solely to move tracks.

Closed-track participation remains zero confirmed opt-ins and no completed testing interval; a saved two-person list is not12 actual opted-in testers. Production access application and production submission are explicitly NOT AUTHORIZED. Continue only after the applicable evidence/approvals are present; do not count internal-test days toward the required14-day closed test.

## Owner-approved audit follow-up — November 1, 2026

The owner approved the existing asset audit, not a legal-rights or AI-origin declaration. Production remains **HOLD**. No identity redesign, logo replacement, asset regeneration, new binary, publication or production-access request was performed.

### Evidence recovered and independent work completed

- Extended read-only provenance recovery covered six related repositories and relevant history. The earliest recovered master family is the supplied PNG import in PR43 / d273ed0408a14222e52780af6396e97ba8b08d47. That is import evidence, not original creation. Accounting's identical icon was added later; its project was not modified. No native BASOUL vector/design master, designer attribution, creation-tool record or asset-specific license was recovered. Original origin/AI involvement/rights remain UNKNOWN. Known later resize/composition is reproducible and distinct from original creation. See STORE_ASSET_PROVENANCE.md.
- Privacy and account-deletion review remains grounded in the commitment-to-evidence table in PRIVACY_OWNER_REVIEW.md. No general TTL, adopted safe account-erasure workflow or verified fixed retention period was found. Raw Auth deletion can encounter shared-data cascades/restrictions and does not establish storage erasure. Free-plan backup offerings must not be described as configured seven-day retention. Bilingual pages and Data Safety remain drafts; no unapproved legal commitment was submitted.
- The reviewer account's email is confirmed, with exactly one active MEMBER membership in the isolated test organization and zero other active organization memberships. This read-only check does not establish that the exact reviewer identity was used in the owner's Play Build34 smoke test. No password was inspected.
- ADB inventory found no connected test device; no authentic Build34 phone captures were available in the examined local inventory. Older Build32/login or Web images were not substituted. The owner-confirmed Build34 physical-device results remain recorded only within their stated scope.
- Alpha uses the existing accepted Build34 draft, Saudi Arabia and Egypt, and the existing two-person OS-only list. It remains inactive/unsubmitted, with zero confirmed closed opt-ins. At least12 continuous participants for14 days are required by the current Console; no internal-test days are counted.
- Detailed current security assessment is in ANDROID_MODERATE_SECURITY_ASSESSMENT.md: **0 HIGH/CRITICAL,10 MODERATE,2 LOW**, unchanged strict HIGH gate passes. Ten MODERATE rows comprise two root advisories (glob/minimatch) plus inherited parents. Patched majors14.0.2/11.0.1 are outside the SDK57 consumers' current ranges; no supported in-range parent fix was identified. A successful current-candidate Android export's677 mapped sources contain none of glob/minimatch/deepmerge. This supports tooling exposure, not proof about every historical binary or absence of build risk. No override, exception, dependency change or automatic SDK58 upgrade was applied.

### Owner interventions still needed

| Decision/evidence | Safe options and recommendation |
| --- | --- |
| Original supplied brand reference: creator, commercial rights/license and AI creation/editing history | Provide the original source package or creator statement covering the root artwork and derivatives. Keep the approved identity and UNKNOWN classification until evidence exists; do not guess the Console declaration. |
| Operational/legal privacy commitments | Review the existing evidence table and approve the actual operator, retention categories/periods or criteria, legal/security retention basis, provider terms and a workable identity-verified deletion procedure. A tracked manual request process is a candidate, not an already verified service. Approve final bilingual wording before publication/Data Safety completion. |
| Genuine Build34 captures and exact reviewer access | Connect an authorized isolated-test Android device for capture, or provide local paths to genuine existing Build34 images. Verify the reviewer identity sees only the isolated organization on that exact Play binary. Never send a password or customer screenshots. |
| Closed-test participants | Authorize enough real OS testers to reach at least12 actual continuous opt-ins, retain a private participation record, then fulfill the required14-day interval after a real rollout. Current two-person configuration is not eligibility. |

No additional security exception is requested for MODERATE findings: they remain visible residual tooling risks under unchanged gates. No claim of production readiness, effective privacy publication, closed rollout, production eligibility or public availability is made. Accounting, production domains, database policies/data, signing and existing releases remain unchanged by this follow-up.

## Original-logo owner confirmation — November 1, 2026

The owner explicitly confirmed the original BASOUL logo was created using ChatGPT. Current provenance is **ChatGPT — Owner Confirmed**, superseding the earlier UNKNOWN classification for AI origin only. This is owner testimony, separate from Git/byte-level derivative evidence. App icon, Play icon and feature graphic are derivatives of that identity; the verified later Sharp resize/composition used no generative AI. Original conversation/model/date, input licenses, exclusive copyright and trademark clearance are not thereby verified. Identity files are unchanged.

Official OpenAI Terms of Use were opened and reviewed: output assignment is subject to applicable law, user input rights and compliance; similar outputs and third-party rights remain possible. Commercial reuse is not a grant of trademark exclusivity or a non-infringement guarantee. Historical applicable contract/account/region remain unverified. Official Google Play guidance requires asset-specific visual self-declarations. Sources and caveats: STORE_ASSET_PROVENANCE.md.

Actual Console action: selected **Label assets as created or edited using AI**, checked only app-icon-512.png and feature-graphic-1024x500.png, used Label assets and submit, then reopened the labeling panel and observed both checked. Saved the listing as draft, not a production review submission. Screenshot evidence retained privately as play-ai-owner-confirmed-20261101.png. No future screenshot was pre-classified. No new image, binary, signing change or release was created.

Independent blockers remain unchanged: privacy/operator/retention/deletion procedure and provider terms await approval; Data Safety remains partial draft; current Build34 lacks prepared in-app privacy/request links; no ADB device is attached and authentic Build34 phone screenshots are unavailable. Reviewer backend isolation is verified separately from unverified exact-reviewer Play login. Alpha draft remains prepared for Saudi Arabia/Egypt using accepted34, not rolled out; no fabricated testers/participation or production-access application. Existing owner-confirmed Build34 smoke evidence is preserved as owner-confirmed, not automated testing. No reason to repeat full regressions or create a build for this documentation/asset-label update.

**Release: HOLD.** AI-origin evidence gap is resolved by owner confirmation; exclusive rights/legal clearance are not asserted. Remaining owner interventions: approve operational privacy/deletion commitments and final wording; provide real Build34 captures/device and exact reviewer-account test evidence; authorize sufficient closed testers. Final public release approval is still withheld.

## Three remaining execution paths — November 1, 2026

Owner accepted closure of the asset audit; no repeat provenance investigation was performed. Production HOLD continues.

| Path | Completed now | Still blocked / owner action |
| --- | --- | --- |
| Privacy/deletion | Rechecked source deletion paths and live public/private retention-function catalog; prepared RETENTION_AND_DELETION_DECISIONS.md with category/actual duration/deletion/exception/evidence matrix and specific alternatives/recommendations. Existing bilingual draft pages remain accurate and unpublished | No actual complete account deletion service; even request fulfillment is proposed, not adopted. Approve the concrete operating choices/operator and provider facts before effective policy/Data Safety. No production deletion or fabricated legal period |
| Genuine images/reviewer | Started existing emulator non-destructively; verified boot, SDK/ABI and installed package version. Read-only requested-reviewer check: confirmed email, exactly1 active member membership in isolated org,0 other active orgs | Emulator has Build33, not34; capture surface also unavailable. No substitute images. Exact reviewer login on Play34 and authentic phone images NOT VERIFIED. Short owner steps in CLOSED_TESTING_OPERATIONS.md |
| Alpha | Rechecked exactly Egypt+Saudi Arabia, OS-only2person list checked, Accounting list unchecked, accepted34 draft and bilingual notes. Recorded actual Console-displayed closed-test links | Inactive draft, review blocked by Dashboard setup and effective full-description validation; links disabled pending publication. No actual closed participants recorded. Need sufficient approved people and12 continuous opt-ins for14 days under Console evidence; no production-access request |

Actual displayed closed opt-in destination: https://play.google.com/apps/testing/com.yosseufradwan.os — **not yet active/verified usable**. The internal-test URL is not the Alpha opt-in link. No AAB rebuild is required solely for track movement; current compliance source links, if later approved/shipped, require their own validated binary and cannot inherit Build34 smoke results.

No application/dependency/security-gate changes in this execution; no unnecessary regression suite repeated. Documentation diff whitespace check performed. No production/Accounting mutations, new signing material, emails, new AAB, deployment, public submission or production-access request.

## Manual-request implementation after owner operating approval — November 1, 2026

Owner adopted manual identity-verified requests, temporary owner-operator, yosseuf.radwan@gmail.com, provisional internal30-day target (not published SLA), shared-record preservation and no invented provider retention. Prior requests for approval of those exact operating choices are superseded.

### Implemented locally

- Public allowlisted /account-deletion now renders an accessible bilingual form to prepare a constrained, encoded email draft without login. No automatic send, account lookup, existence disclosure, storage or deletion. It explicitly distinguishes draft preparation from sending/registration/verification. Direct support-email fallback is visible; no passwords/login OTPs or customer documents requested. It remains unpublished and full browser runtime is NOT TESTED under the existing server-execution policy boundary.
- Internal operating procedure ACCOUNT_DELETION_OPERATIONS.md defines receipt, private request ID/register, duplicate handling, registered-mailbox challenge, scope review, internal target tracking, shared-data blockers, receipts, retries, provider pending and closure criteria. A version2 private register was prepared outside Git with0 data rows. No real request or completed fulfillment was invented.
- Bilingual privacy draft reflects the approved manual model, temporary operator and still-incomplete operational validation; no30-day public promise. Provider review distinguishes official defaults from actual account controls and Free-plan configuration. Data Safety remains partial/unsubmitted; no unsupported No sharing, zero retention or successful deletion claim.

### Tests and material blocker

- Actual draft builder/form focused tests:5/5 PASS, including invalid/header-injection input, constrained scope, destination encoding, stale success-link clearing and no automatic transmission. One initial VM-only cross-realm Error harness mismatch was corrected; no product behavior was weakened.
- Repository regression:281/281 PASS before adding the fifth focused component test; the final focused suite5/5 passed afterward. TypeScript and targeted lint PASS. Production build status is recorded below after command completion; no hosted runtime claim follows from compilation.
- Docker Desktop was safely started with existing configuration. A dedicated postgres:17 container ran network-isolated with no published ports, temporary in-memory data and synthetic example.invalid accounts. SQL rehearsal PASS: same-organization read, cross-organization denial, revoked membership denial, personal-only account/metadata-object erasure, unchanged shared records, RESTRICT blocker and destructive CASCADE reproduction rolled back. All rehearsal changes rolled back; temporary container stopped/auto-removed. This is a minimal PostgreSQL structural fixture, NOT a full GoTrue/Storage/email/provider end-to-end test.
- Read-only live FK metadata confirms required user_id with CASCADE on projects/tasks/files/activity and RESTRICT on organization creator/inviter, plus NO ACTION on scenes. A generic Auth deletion would not satisfy owner-approved shared-history preservation. No arbitrary reassignment, schema/security change or production delete was executed. Shared-author requests remain BLOCKED_SHARED_DATA until a compatible independently reviewed design is approved/tested.
- External support-inbox receipt/challenge/reply, actual local Auth+Storage fulfillment and provider-copy disposition remain NOT VERIFIED. Do not classify the whole deletion service as complete from passing helper/SQL tests. The reviewer account was not deleted.

### Alpha and listing execution

Reopened listing, verified existing English399-character and Arabic306-character descriptions, attempted normal Save without submitting for review. Google rejected saving with **Upload at least2 phone or tablet screenshots** and Your changes couldn't be saved. This identifies the actual listing-finalization blocker; saved prose is not missing by inspection. Original artwork and AI labels were preserved. No fake screenshots, duplicate listing or unrelated changes. Screenshot receipt: play-listing-missing-phone-images-20261101.png.

Alpha remains inactive draft using accepted34, Saudi Arabia/Egypt only, OS2-person list, no actual closed opt-ins/start date. Its links remain disabled pending a real rollout. The owner authorizes closed activation after gates pass, but privacy/public resource/Data Safety/listing requirements have not passed, so activation was not attempted. No production-access application.

### Minimum external interventions

1. Support operator: perform a non-destructive TEST ONLY request/challenge/reply from an isolated test mailbox, without authorizing erasure of a production account; provide receipt/verification outcome without secrets. Full fulfillment must run against isolated Auth/Storage, never the production reviewer or customers.
2. Approve the next scoped shared-record handling design after review: safe anonymized/ownership-preserving unlink compatible with required FKs, rather than raw Auth cascade. No active schema/security change is authorized by that design preparation alone.
3. Provide exact Build34 reviewer login/sole-test-org evidence and at least2 genuine phone captures; use approved reviewer account and no customer data. Existing concise checklist remains in CLOSED_TESTING_OPERATIONS.md.
4. Confirm public legal operator identity and effective provider/backup/request-register retention facts still missing from the policy; approve only the final evidenced wording, not an invented deadline. Provide sufficient approved closed-test participants privately; list membership is not opt-in.

**Overall: PARTIAL / production HOLD.** No production data, RLS/Auth settings, Accounting, package/signing, new AAB, production deployment or public release changed.

Final build receipt: Web production build PASS, including /account-deletion and /privacy, using loopback placeholder Supabase client configuration with no production backend access; existing Pascal import.meta warnings remain. No new dependency/lockfile/security exception. Build success does not establish public hosting, real-mailbox delivery or operational deletion readiness.

## Owner-authorized shared tester list — November 1

Executed only OS configuration change: selected the existing BASOUL Accounting Internal Testers email list for OS Alpha and saved; Google success confirmation observed. Source17 unique syntactically valid addresses privately inventoried outside Git with restricted ACL. Existing OS2 overlap, so17 unique candidates total, not19. Accounting's original list/content/track selections and release remain unchanged; read-only source track confirms its17-user list still selected and OS list unselected.

OS country readback remains exactly Saudi Arabia/Egypt. Latest Dashboard:8/11 setup; privacy/Data Safety/store listing missing, **0 actual closed opt-ins**,12 required for14 continuous days, no start date, Production Inactive. Link tested directly returns App not available; Alpha remains inactive Build34 draft. OS-specific invitations/individual consent and country/account eligibility remain UNVERIFIED; no unsolicited invitations sent or fictitious participation recorded. A read-only email search did not return evidence before being stopped, not evidence of absence.

No nominal list-size deficit (17 vs12; buffer5). Actual opt-in deficit12 must first be addressed using the existing authorized candidates once setup/rollout and voluntary agreement permit. No request for additional external testers solely because only two were previously listed. Evidence, link state and next sequence: TESTER_LIST_REUSE_2026-11-01.md. Production HOLD; no new AAB, Accounting mutation, public release or production-access application.

## Final activation follow-up — November 2, 2026 (Africa/Cairo)

Owner authorized only compliant closed activation, individual publisher capacity,17-person list,18+ audience and Saudi Arabia/Egypt; production HOLD and no invitation sending. Latest direct Dashboard still8/11,0 closed opt-ins; privacy/Data Safety/listing gates remain. No activation timestamp or14-day cohort start exists.

Additional actual Console work: saved Data Safety **draft only** with six evidence-supported types: Email address, User IDs, Photos, Files and docs, App interactions, Other user-generated content. Google confirmed Your changes have been saved. Per-type collection/sharing/purpose handling is not completed; optional deletion answer remains unasserted because full fulfillment is unverified. No claim of no sharing, ephemeral processing or90-day erasure was selected. Six types are a partial inventory, not a complete SDK/provider data-safety clearance. Draft proof: play-data-types-draft-saved-20261101.png.

Binary compliance dependency confirmed against current [Google User Data policy](https://support.google.com/googleplay/android-developer/answer/10144311?hl=en): every app requires privacy policy access within the app as well as a public linked resource. Exact Build34 source has no prepared privacy/request links; those are unshipped local candidates. Thus successful Build34 tests/artifact acceptance do not prove closed-release privacy compliance. A new validated binary with next unused code is necessary if adding those links is the chosen fix, after approved pages are public; no build initiated while prerequisites unresolved. This is a documented compliance fix, not an unnecessary track-change rebuild. No reliance on signup absence to bypass the general privacy-link requirement.

Owner will connect a physical Build34 phone. November2 initial ADB inventory returned no device; instructions issued for USB data cable/debugging and the device's authorization prompt. No installed-version or screenshot PASS is recorded before the actual connection. Owner also has an outstanding non-destructive inbox/ownership-verification test request; no real mail was sent by this execution and no operational result inferred.

Connection follow-up: Windows PnP reports a Nova7 portable/MTP device with statusOK, but repeated bounded ADB checks return no transport and no ADB interface is exposed. This establishes USB file-transfer visibility only, not authorized debugging. No device identifier, session or password was extracted. Owner must enable USB debugging and accept authorization on the unlocked device before exact installed-version checks, isolated reviewer verification or capture can proceed. No driver replacement/reset/wipe was attempted.

Subsequent owner-authorized USB diagnosis resolved connection: ADB Interface/WINUSB problem0 appeared; restarted only the explicit SDK ADB server, then repeated checks returned authorized device and successful read-only shell. No active binary conflict/driver failure found; precise attribution between new phone-side authorization/interface availability and daemon re-enumeration is not proven. USB diagnosis PASS. Exact installed package on the currently attached Nova7 is **4.0.0(32)**, installercom.android.packageinstaller, Android10/API29; Google Play packagecom.android.vending was not returned. Therefore this phone is not currently verified Play Build34 and no current screenshots/reviewer test PASS follows. No uninstall/update, data wipe, reset, key deletion or driver replacement. Details: ANDROID_USB_DIAGNOSTIC_2026-11-02.md. Prior no-ADB statements above are chronological and superseded for connection only; production/Alpha HOLD persists.

Build34 update preflight completed read-only: installed APK32 signature verifies and SHA256 matches published32 baselineb7988e469fa7cab82f3c3f2d496041c258fd9f29c08285940c115a8fb5c806a7. Signer7540b24f6840365933b712c6e61ff0cbd6f6963208d64c62b2b305a118fb1aac matches retained approved Build34 continuity receipt. No signing mismatch observed; no successful update claim. Native Play Store and Play Services packages absent in inspection, blocking the requested Play Internal Testing route on this phone. Owner must provide an existing supported Play device/profile and perform the Play update under their Google credentials; no alternative artifact install authorized/performed. Exact reviewer/device images remain NOT VERIFIED. See PHONE_BUILD34_UPDATE_PREFLIGHT_2026-11-02.md. No phone app data/settings/signing, Accounting or Production changed.

Owner subsequently authorized investigating a trusted local Build32->34 update and explicitly requires approval before installation. Fresh EAS inventory finds original Build34 AAB only, no original APK34 in examined EAS/releases/local evidence. Google Play Signed universal APK34 was downloaded and verified, but contains Google-added pairip installer checking and is not recommended on the no-Play phone. No protection changed or bypassed.

Prepared a different local-test APK from original unchanged AAB34 with officially hash-verified Google bundletool1.18.3, existing unchanged EAS key and process-only en_US Java locale. Candidate SHA256619b37c817ad9c3b35f7bd6d3d55999557641b17363e00b93749549a1c9a90a0; package/version34/signature/minSDK/ABI PASS;17 payload entries match original, no uses-permission delta versus32. Sensitive EAS display declined and temporary credentials moved outside Git/restricted; no remote key/config change. No new EAS build or source compilation.

**INSTALLATION NOT PERFORMED; owner approval pending.** Current phone remains32. Review BUILD34_ADB_INSTALL_APPROVAL.md for exact artifact/source, preliminary data-preserving update compatibility and proposed SDK adb -d install -r action. Runtime, reviewer login and screenshots remain NOT VERIFIED. Any future result must be tagged ADB sideload, not Play-distributed installation. Existing privacy/Data Safety/closed rollout blockers remain; no customer/Accounting/Production mutation or invitation sending.

Owner subsequently explicitly approved the exact candidate/hash. Prechecks rerun PASS; invoked one adb -d install -r command. At the latest execution observation it remains pending and package metadata still32; no Success/failure exit yet and no duplicate/fallback. Owner asked to inspect/unlock the phone and handle a BASOUL OS installer prompt if present; mirror phone region black despite Awake/displayON, not proof of any specific phone dialog. Session data was not read. Post-update/version34/runtime/reviewer/screenshots gates remain NOT VERIFIED. See BUILD34_LOCAL_ADB_EXECUTION_2026-11-02.md. Earlier pending-approval statements are superseded for authorization only; no installation PASS is inferred.

Subsequent actual completion: owner approved the phone update prompt; the single install command returned **Success/exit0**. Installed4.0.0(34), UID/data directory/original install timestamp unchanged. Native dashboard, one synthetic project, account, notification empty state and test-org refresh executed successfully. Current reviewer email verified visually; only isolated test org/member displayed. Session persisted after app-only stop/relaunch and owner unlock; no credential extraction. Before-update session content baseline remains unverified. Fresh login after deliberate standard logout is pending owner entry; login page was actually observed and agent stopped UI intervention during entry.

Three real local34 store-review assets prepared, visually reviewed and not uploaded: phone-build34-local-adb-dashboard.png, phone-build34-local-adb-projects.png, phone-build34-local-adb-notifications.png under docs/releases/google-play/assets. Native originals1080x2400 and deterministic1080x1920 framed copies have private hash receipts; no generated/reinvented screen or customer/account-email content. Local ADB label applies to every new result; no Google Play installation or Alpha participation claim. Short-session crash buffers for3 observed app PIDs read successfully with0 fatal markers; UID filter unsupported and no ANR/long-term assurance inferred.

Details: BUILD34_LOCAL_ADB_EXECUTION_2026-11-02.md. Production HOLD; no new EAS build, signing change, business-data/RLS/Accounting mutation, Alpha rollout or invitation send. Previous no-device/version32/no-capture statements are historical and superseded by these exact local results, not by assumptions about Play distribution.

November 2 fresh-login closure: owner entered credentials directly and confirmed completion. Actual native Account displayed `yosseufai@gmail.com`; organization refresh retained only the isolated Google Play E2E Test organization/member, followed by successful return to the synthetic dashboard. SDK reconfirmed4.0.0(34). Fresh reviewer login and observed sole-test-org UI PASS, superseding the pending entry above. Method remains Local ADB Installation; no exhaustive cross-tenant negative test, Play opt-in or Alpha activation claim. Privacy/deletion/Data Safety and release gates remain unresolved independently; Production HOLD.

November2 closed-test completion work: the3 real34 images were uploaded and accepted; store listing saved **Ready to send for review**, dashboard now **9/11**, remaining Privacy/Data Safety. No submission or Alpha activation. New manual-verification offline controls4/4 and Mobile privacy-link behavior3/3 tests PASS; both TypeScript checks PASS, Expo Doctor21/21 PASS. Strict Mobile audit PASS0 HIGH/CRITICAL,10 MODERATE/2 LOW, no exceptions. An initially unbounded audit invocation hung and was terminated at its exact npm-audit child; the unchanged mandatory gate passed with bounded network fetch settings. No scanner evidence bypassed. Root lint ignores Mobile files, so its ignored-file warnings are not a Mobile lint PASS; focused JS/privacy-page lint PASS.

Owner now authorizes conditional Build35 (version4.0.0/code35) after policy approval/publication and checks; local manifest updated, package/signing/EAS identity unchanged. No new binary or Play replacement yet. Purpose-based retention and90-day register review adopted; actual Console legal-name field incorporated into local bilingual draft. Provider-copy lifecycle, full operational deletion and final wording still unresolved. Dedicated non-reviewer test mailbox awaits owner identification; no real deletion authorized. Prepared private test-email handoff, no messages sent. Fourth screenshot blocked by ADB **no devices found**; previous34 results remain accepted. See CLOSED_TESTING_READINESS_2026-11-02.md. Production HOLD.

November3 update: owner defers fourth image and dedicated deletion test identity; do not continue treating either as a current Alpha blocker. Read-only deployed-function/backend/plan/aggregate-log audit completed; positive hosted location/fingerprint/diagnostic processing corrected the Console draft from6 to9 data types. Save confirmed; final sharing/deletion declarations remain unsubmitted. Current manual encrypted recovery copies verified by file inventory and existing restore receipts only; no restore rerun or data opening. Final proposed bilingual Android policy and evidence/decision packet prepared. Public policy still unapproved/unpublished;35 build remains conditional, Alpha inactive and no invitations/production-access request. See PRIVACY_DATA_SAFETY_AUDIT_2026-11-03.md and PRIVACY_FINAL_PROPOSED_AR_EN_2026-11-03.md.

Subsequent November3 owner decisions: policy scope is **unified**, replacing the Android-only recommendation; manual-copy30-day internal target approved without automatic/public deadline. Full known recovery inventory/privatev2 prepared, all8 payload hashes match old index; existing restore evidence reused. Review dueNovember18/targetNovember25; no deletion job/reminder claimed. Web AI source matched to current production alias deployment, runtime OpenAI selection verified by safe health GET; no user generation/files sent. The opened OpenAI Personal org has all-project API input/output sharing enabled and per-call logging, but connection of its projects to either BASOUL credential remains unproven. No key material or account setting changed. See UNIFIED_PRIVACY_OWNER_REVIEW_2026-11-03.md for ready text, conflicts and exact owner verification. Production HOLD; policy final approval and35/Alpha gates remain.

Current specific approval/evidence boundaries: final retention criteria/provider lifecycle and effective policy wording remain unadopted; manual deletion has local helper/SQL evidence but no real-mailbox/GoTrue/Storage end-to-end proof. Shared-author FK treatment still needs a reviewed preservation design; no production/schema/security changes authorized by general activation approval. Individual publisher status is now owner-confirmed and must not be re-requested as a generic unresolved entity choice. No names/addresses from private legal identity are copied into public policy by inference.


## Phase 1 execution update — 2026-11-03

Supersedes earlier plan-only creation status: BASOUL OS project was created in Personal (org-FG9HTAqq52RvZ5p5GYWTFiDX), project proj_8fmckiNFmDxM9x9BNZTLfA9j. Current org API input/output sharing remains Enabled for all projects. A project-only override was not verified; the available selected-project organization control requires separate approval because future-project inheritance changes. No sharing change, key creation, production secret switch or hosted test occurred. Synthetic PNG fixture prepared locally only. See OPENAI_CONTROLLED_REPLACEMENT_PHASE1_2026-11-03.md. Unified privacy / Data Safety no-sharing claims remain unapproved and unproven for the active credentials. Production HOLD.

## Scoped sharing applied and persisted — 2026-11-03

Supersedes the earlier browser blocker and sharing-approval pending status. Following explicit owner approval, the browser native UI fallback succeeded. Full project list after clearing Active filter contained exactly Default project, YOSSEUF R1 and BASOUL OS. Before change, API input/output sharing was All projects. Saved Selected projects with only Default project (proj_DLEnoWNqeKy41XbFxVOPZLCb) and YOSSEUF R1 (proj_fCVd6ahnEix79GQgMvaedrSO). BASOUL OS (proj_8fmckiNFmDxM9x9BNZTLfA9j) was excluded. Reloaded the page and verified the same persisted list; feedback and eval/fine-tuning sharing remained Disabled. PASS for the new project's optional improvement-sharing opt-out. Future projects are not assumed automatically included.

Private proof: E:\Codex\Backups\BASOUL-OS\play-launch-20261028\openai-scoped-sharing-saved-20261103.png.

No API key created at this checkpoint. Secure target picker is the next step, not proof of creation or least-privilege permissions. Plaintext env-file writes remain unauthorized; confirm direct secure storage before credential issuance. Existing production key provenance remains unknown and unchanged. This new-project setting does not establish current production or Web BASOUL AI no-sharing behavior. No ZDR claim, hosted test, Production secret switch, Build 35 or policy publication. Production HOLD.

## November4 execution checkpoint

See ALPHA_RELEASE_EXECUTION_2026-11-04.md. Privacy/request pages and mobile35links are implemented in commit0ce3912cf64af9a5a51869a28e138501adfaf4fe / PR186. Required Web/Mobile CI, security, PostgreSQL and runtime exports PASS; Preview remains BUILDING at last inspection. Public URLs still404; no EAS35/Alpha activation or final Data Safety. Computer Use stopped on an enforced Windows URL-verification limitation; no workaround attempted. OpenAI replacement stopped by owner. Production HOLD;0actualoptins,17listed. Deferred screenshot/deletion mailbox are not reinstated as launch gates.
