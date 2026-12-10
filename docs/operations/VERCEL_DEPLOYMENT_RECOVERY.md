# Vercel deployment recovery — 2026-10-23

Initial inspection status (2026-10-23): blocked on authenticated registry management. **See the 2026-10-24 recovery follow-up below for the authenticated inventory, single-image cleanup and justified Preview retry.** No production deployment or alias has been changed.

## Verified source and policy

- Remote main is `b3f898233f057bd42b0414b3eee8e4a3b5ded8c2`, matching merged PR #176. Main Quality Gate run `40017958746` has successful Web quality and Mobile quality jobs. The PR's Vercel deployment failed independently of GitHub CI.
- The merge changes only dependency manifests/locks, the Mobile audit implementation and quality workflow relative to previous main. It does not change the CAD service or SQL. Local work remains on `codex/path-aware-release-gates` at `912b1b30ceb6ddc6b4ad0164285d0dd467f8e36a`; `tools/cad-ingestion` has no diff against intended main. Existing PR #174/#175 remain Draft/open.
- The owner-merged main now has a tooling exception until October 30. CI logs still report four HIGH entries and describe that exception. This task did not create/extend it, modify signing, or equate CI success with a clean Android audit.
- Ruleset 19746250 still requires Web quality and Mobile quality, strict, Actions integration 15368. No protection change.

## Root cause of latest completed failure

Deployment `dpl_8eA8CXE9LvqWe9rdWa4bqginLABy`, commit `c36de6d7a23133a1ca639b7b47255db29467846b`, failed publishing `vcr.vercel.com/yosseuf-os/yosseuf-os/cad_gateway:c36de6d7a231`.

Returned build events explicitly report:

```text
denied: repository has reached the maximum allowed number of images
The build tried to ensure the "cad_gateway" repository exists, but
Underlying error: buildah ... push ... exited with code 125
```

This establishes an image-count quota rejection at manifest publication, not a missing repository or a Python/Next compilation failure. It does not establish current numeric quota, current inventory, or absence of additional access issues. The exposed events include build start through failure; the connector returned 100 events for the all-events request, so a raw untruncated provider log archive is not claimed.

Current manual Preview `dpl_EBfabLdkAq1GaxsTRo5WB3ioo9hz`, URL `https://yosseuf-kvnov0mx2-yosseuf-os.vercel.app`, matches main `b3f8982...`. It progressed QUEUED → BUILDING without an agent retry. Latest inspected output is LibreDWG C compilation. No image-push success or failure for this build is claimed yet.

The latest 20 project records included this one active deployment and finished ERROR/READY history. Completed failures do not establish active build-slot congestion. Their registry/storage contribution cannot be determined without image inventory. Deleting deployments does not prove images will be removed; nothing was deleted.

## Registry access investigation

- Existing authenticated Vercel connector can inspect project/deployment metadata and logs, but exposes no Container Registry repository/image inventory or management method in this session.
- Official Vercel documentation identifies repository/image/permission APIs and `vercel vcr image ls`; these require registry-authorized authentication. No existing Vercel CLI/auth configuration was available. GitHub credentials were not repurposed or exposed.
- An unauthenticated registry tags request returned 401, which establishes authentication is required; it does not prove repository existence/nonexistence.
- Browser dashboard initially rendered project metadata, but navigation required fresh Vercel authentication. The existing GitHub sign-in flow reached GitHub's login form; no credentials were entered or extracted. The tab is retained for owner handoff. An asynchronous sign-in request was presented while local validation continued.
- Therefore current repository existence, image references/count, protected deployment image digests and ability of the caller to push/manage images remain UNVERIFIED. Creating another registry, deleting images, changing permissions or increasing paid capacity would be speculative without this inventory.

**One required owner action:** complete sign-in in the retained Vercel browser session with the existing account authorized to manage `cad_gateway` in team `team_VBfclN55jUH4c2bOGLjHPQE2`. Do not send credentials. Then registry inventory can establish exact safe cleanup candidates while retaining all production/rollback image references. If the platform denies an inventory-verified capacity repair, the owner must resolve that quota with Vercel; no paid change is authorized here.

## Configuration inspection

- Existing project: `prj_uHdvrknlDGmNyvHNu0dzWEOPzSkA`, team above, Next.js, Node 24.x. CI uses 22.13.1; drift is recorded but not the cause of a registry quota error. No unrelated setting changed.
- Deployment SSO protection is enabled for `all_except_custom_domains`; password protection disabled. Protection was not bypassed or disabled.
- Main's `vercel.json`: Web root `.`, real `cad_gateway` container root `tools/cad-ingestion`, Dockerfile.vercel entrypoint, CAD_GATEWAY_URL service binding, service-scoped ignore scripts and Web catch-all rewrite. `git.deploymentEnabled.main=false` remains intentionally unchanged to avoid unintended production deployment before Preview validation.
- Ignore script skips only verified docs/Mobile/workflow-only changes; missing/ambiguous Git metadata builds. It does not explain a completed container-push rejection.
- Production/Preview environment metadata contains public Supabase URL/key entries in both scopes. Values were not printed. Target database/API compatibility and correct external backend remain unverified; a placeholder CI build does not establish them.

## Actual local container validation

Built the unchanged main-equivalent Dockerfile as `basoul-cad-recovery:b3f8982`:

```text
sha256:3a61670aff4939c2419937d067d4c97e98eb8bbc134836b58424cad2182b3ff1
```

The build compiled pinned LibreDWG 0.14.8531 with its existing SHA-256 verification, installed the existing Python requirements, retained non-root UID 10001 and started actual Uvicorn on PORT=3000. No mocks or alternate CAD service.

Executed real HTTP requests inside a network-none, read-only container with temporary `/tmp`, no published ports, no databases/credentials and only read-only public fixtures. Results:

| Check | Result |
|---|---|
| Actual startup and GET /health | PASS; `ok=true`, `dwg=true` |
| DXF upload → normalization | PASS; HTTP 200, schema basoul.cad.v1, 68 entities |
| DWG upload → LibreDWG conversion → normalization | PASS; HTTP 200, schema basoul.cad.v1, 67 entities |
| Synthetic tenant context preserved | PASS |
| Unsupported extension | PASS, 415 |
| Empty file | PASS, 413 |
| Malformed DXF / DWG | PASS, 422 |
| Invalid project UUID | PASS, 400 |
| Health after malformed requests | PASS |
| Test process/container shutdown | PASS; no temporary service left running |
| Deployed Web → CAD binding / authenticated ingestion | NOT EXECUTED; Preview not READY and approved hosted test context unavailable |

Public fixtures came from LibreDWG upstream commit `a8ccb1f314d9feb2215be67d1f6f2a3d64b2c9a0`, paths `test/test-data/example_2000.dwg` and `.dxf`. Fixture files, hashes, build log and HTTP driver/results are retained privately under `.git/basoul-local/`. The container emitted missing-font warnings; these endpoint tests do not establish font-dependent geometry/text fidelity. The read-only test also produced a nonfatal ezdxf cache-directory warning. Neither was silently treated as a registry cause.

## Protected production, rollback and remaining gates

- Production `dpl_BnYMfmsikTof1JU4H8V9PvUA7dCg`: reverified READY, production target, old SHA `5977780ea5037cb1462984883c4ff38d9d5f769a`; preserved.
- Rollback `dpl_AKVpBDkXtdE83XRcmgrwr69euGSj`: reverified READY, production target, SHA `84f60da03b79dd9a60412f04d5b2dc1d32a01bc8`; preserved. This is retained-deployment evidence, not an executed rollback drill.
- Required remaining gates: main Preview must finish, registry must accept image, deployed gateway and Web binding must be tested with authorized fixtures; target backend/API compatibility, production env correctness, rollback eligibility and explicit production-release approval must be established before staging/promoting production.

No source/config fix or new PR was manufactured for an external quota problem. No identical deployment retry, force push, merge, deployment cleanup, production change, EAS operation, signing change, database mutation or feature activation. AGENTS.md, CLAUDE.md and error.log remain untouched. This recovery report is local/uncommitted; existing review branches and backups are preserved.

## Authenticated recovery follow-up — 2026-10-24

Owner completed browser sign-in and the separate official Vercel CLI device authorization. CLI 65.2.0 runs through the existing Node 22.13.1 wrapper. No credential/token/cookie was copied into repository source, arguments or reports. Registry access now works; permission absence is no longer the blocker.

### Inventory and proof before cleanup

- Repository exists: `cad_gateway`, ID `repo_Ayfvl3SyH4P7ljzIL64ZsRMXmb5A`, correct project/team. Authenticated CLI and REST inventory both returned **50 ready manifest images**, with complete pagination (no next cursor); 49 tagged and one untagged. Repository sharing list returned no shared-team grants.
- Queried the complete project deployment catalog: **60 retained records**, pagination next null. Retrieved build events for all 60 without request errors and extracted actual `cad_gateway@sha256:...` references, separately from commit/tag matches.
- Two READY records without a container digest were individually inspected: `dpl_2GvAd2d7HjDU1DnZwR4xVK5n2rKc` and `dpl_GySgbrc7Md7tHxxuvzxEasp8BKP6`. Their deployment metadata has no services, and their logs describe Web-only builds. They were not silently treated as unknown CAD consumers.
- Twenty-nine inventory images had no observed digest reference in the retrieved retained-deployment logs. This count was a candidate set, not permission for bulk deletion. The untagged image was not automatically selected as garbage.
- Full inventory, tags, digests, creation dates, retained-deployment references and matching results are recorded in `.git/basoul-local/cad-reference-review.json`; SHA-256 `BF4DDEC401CFBDA6020F8060198CC70605A8624F22BF73B1EF2C4FFA85A082A6`. Raw source catalogs/events are retained privately beside it, never staged with credentials or environment payloads.

### Exactly one image deleted

| Field | Verified value |
|---|---|
| Image ID | `image_2PQ5SHa1zFGgfBhwCdRJl3KziNpM` |
| Digest | `sha256:48dbfe54adcb6d4f897c386f7e8a062eea0cfbb27f8a5233356697835db6e30a` |
| Tag | `84e1dbb3364f` |
| Created | 2026-09-05T19:51:32.733Z |
| Retained deployment digest references | None observed in the complete 60-deployment review |
| Retained deployment commit/tag matches | None |
| Production digest | Different: `sha256:ea0d6b83f6104beb7d0e95bf0ca782542505fa1964b0d64f455bc45ec555c8f9` |
| Designated rollback historical digest | Different: `sha256:243620f8c444e59564eb9bed2468c88c1c892c735b0933429eff4c54a25cdd95` |

Used scoped `vercel vcr image delete` for that image only, within the owner's explicit disposable-image cleanup authorization. API response reports `deleted:true`; immediate inventory readback returned **49 images**, deleted ID absent. No repository, deployment, tag on another image, shared blob, production image or rollback image was deleted. Cleanup receipt is private `.git/basoul-local/cad-cleanup-result.json`, SHA-256 `D69A2EB7463713688F5139F0A2DC54BD3C7BC4159018DE8DC7326F42BE9FFE73`.

### Preview retry and protected resources

Original Preview `dpl_EBfabLdkAq1GaxsTRo5WB3ioo9hz` reached **ERROR**, with the same explicit maximum-image-count rejection for `cad_gateway:b3f898233f05`. Main was reverified unchanged at the intended SHA. After verified capacity readback, initiated exactly one scoped redeploy with `--environment preview --no-wait`.

New Preview: **`dpl_Do6KCHBCDBLSGDj5Vcnw58X5hewi`**, URL `https://yosseuf-kvf4o8xwi-yosseuf-os.vercel.app`, source `b3f898233f057bd42b0414b3eee8e4a3b5ded8c2`. Initially BUILDING; terminal result and deployed test evidence will be appended after verification. This is a justified retry after a concrete capacity change, not an identical blind retry. No main Git-deployment flag or production alias was enabled.

Authenticated CLI resolves the previous connector-only rollback-list 403. The returned production catalog marks both protected deployments READY and the designated rollback as `isRollbackCandidate:true`. However, direct lookup of the rollback's historical VCR digest returns image not found, consistent with its absence from current inventory. That absence predates this cleanup; no rollback image was deleted here. Platform eligibility is positive metadata, but does not by itself prove container re-pull/recovery. No rollback was executed and no claim that the existing deployment is broken is made. Production promotion remains held pending the required recovery assurance and explicit release approval.

Local actual DWG/DXF HTTP results above remain valid and were not rerun. The owner explicitly authorized skipping authenticated browser testing if no existing isolated test account/organization/project could be verified. None was available; no test records or accounts were created, no customer organization or privileged application account was used, and no authentication or RLS bypass was attempted.

### Final verification — registry recovery PASS; complete release verification BLOCKED

- Replacement Preview `dpl_Do6KCHBCDBLSGDj5Vcnw58X5hewi` reached **READY**, source exactly `b3f898233f057bd42b0414b3eee8e4a3b5ded8c2`. It remains Preview; no production promotion or domain reassignment occurred.
- Vercel build log: `✓ pushed sha256:77141fd1aa22… in 6.8s`, followed by the full image reference and `Build Completed in /vercel/output [11m]`. This is direct evidence that freeing one image slot resolved the observed publication failure.
- Published digest: `sha256:77141fd1aa22e5b01b170480103d3511b705915b427e1c2143f8de2faf25d9b6`; image ID `image_ZU8bOSTJkwTzxKjjUSMakUPyJdJg`; tag `b3f898233f05`; created `2026-10-24T14:19:07.225Z`; ready linux/amd64 manifest, 125766346 bytes. Complete inventory readback now contains 50 images. Capacity is consumed again; future publications require another separately proven disposal or an owner-supported quota increase. No further images were deleted.
- Deployment metadata contains both `web` and container-runtime `cad_gateway`, and the Web binding `{type:service, service:cad_gateway, format:url, env:CAD_GATEWAY_URL}`. This confirms deployed configuration, not successful runtime resolution or a CAD request.
- Normal browser access using the owner's existing Vercel session rendered the actual BASOUL login page in Arabic and English. No application credentials were entered. Public Web rendering PASS; authenticated business journeys NOT EXECUTED.
- Deployed private CAD startup/health, DWG/DXF ingestion and Web-to-CAD connectivity remain **UNVERIFIED**. Scoped Preview daemon-log queries returned no records; absence of logs is not a health PASS. The private service has no approved public route, and a verified isolated application test context is unavailable. No proxy, token extraction, protection bypass or access expansion was introduced to manufacture test access.
- Protected Production `dpl_BnYMfmsikTof1JU4H8V9PvUA7dCg` and rollback `dpl_AKVpBDkXtdE83XRcmgrwr69euGSj` both re-read **READY** after cleanup/retry. Rollback metadata eligibility and historical-registry caveat above remain unchanged. No rollback drill was executed.
- No application or configuration source changes, commits, pushes, merges, production deployments, database writes, EAS/signing changes or security-policy changes. Only this local report changed; private evidence remains under `.git/basoul-local/`. `AGENTS.md`, `CLAUDE.md` and `error.log` were preserved; error.log SHA-256 remains `48493AE1A7D1C90A1A0114AC00A7686102CB4BC320301B7D4277C28284E51786`.

**Decision:** the actual registry publication incident is resolved and Preview is READY. Overall release readiness remains **BLOCKED** pending an authorized isolated hosted CAD test context, deployed health/ingestion/binding evidence, rollback recovery assurance, the outstanding release gates and explicit production-release approval. Do not promote this Preview based only on build/READY or local CAD results.

## Capacity closure — 2026-10-24

Subsequent owner-authorized blocker closure reviewed the complete current 61-deployment catalog against the previous 60-deployment reference review plus complete new Preview logs. Deleted exactly two additional proven unreferenced old images: `image_VcNVOGhV3HsfVRhL4AJtfdWchWaW` and `image_TKRpA3FphSSmSdH279dcqf1W7BEF`. Both receipts report deleted=true. Complete readback is **48 images / 50 limit**, leaving two slots. Current Preview and Production image digests remain present. All three protected deployment records remain READY; rollback eligibility remains true. No additional deployment, promotion, database write, uncertain-image deletion or source change.

Full candidate digests, tags, dates, reference proof, current release-gate matrix and remaining backend/CAD/recovery blockers are recorded in `FINAL_PRODUCTION_READINESS_VERIFICATION.md`, release blocker closure follow-up. Registry capacity is now PASS with limited headroom; overall release remains HOLD. Historical 50-image statements above describe pre-cleanup states.

## Verified recovery and integration — 2026-10-26

**Registry/deployment recovery: PASS. Production release: HOLD.**

PR #177 was merged through normal protection as
`95cf6237e2cd463346294cb14293d8c4db5acca7`. Its tested head is
`85c93db36552a982025772b168e849382235e667`; source trees are identical.
Recovery commits were 9f1f3a7 (CAD health/error boundary and strict pre-EAS audit)
and 85c93db (notification/audit timestamp ordering). No UI redesign occurred.

- Final Preview: **dpl_AGKsxtiiwinPwWawHoTFWTh6r9dU**, READY,
  https://yosseuf-ofmi5m56l-yosseuf-os.vercel.app .
- CAD image publication verified in complete events:
  `sha256:f64ea12a6ca1ef3684e516adf10612a6e8ef48f5fab4cc39f2624c5728c2206d`.
- Hosted authenticated validation **20/20 PASS**: private CAD health, DWG67 /
  DXF68 entities, invalid format rejection, organization/workspace/project/task /
  notification/audit reads, organization switching, cross-tenant and anonymous
  denial, membership revocation with the existing session and authorized
  restoration, owner invitation/revocation and NULL-member invitation denial.
- Actual historical staging Auth/RLS HTTP **14/14 PASS**, including file CRUD and
  mismatched project/file relationships. Staging was resumed, not recreated.
- Both P0 migrations applied to staging only; RLS/ACL readback and transactional
  reapply/rollback PASS. Production migration remains unapproved/unapplied.
- PR CI: clean installation/audit, lint, TypeScript, **268/268** tests, actual
  PostgreSQL regression, production build and bundle budgets PASS. Mobile quality
  and Expo Doctor **21/21 PASS**. Post-merge run40354289589 completed: Web quality
  PASS, Mobile quality PASS; Android security FAIL remains visible and blocks
  Android release under the separate strict release/build controls.
- Preview error/fatal log query returned zero entries in the inspected window;
  this is scoped runtime evidence, not load testing or production certification.

Later retrospective retrieval of the complete older test window was blocked by
Hobby runtime-log retention (HTTP400). The earlier captured zero-error summary
remains private evidence, but does not prove the unavailable window. A fresh
read-only smoke check and immediate log capture are used for current operational
evidence; no fixture mutation or unnecessary deployment is required.
Fresh smoke completed **9/9 PASS** on the same deployed85c93db source. Immediate
error/fatal query for2026-10-26T15:47:52Z–16:02:52Z returned zero records with no
excluded intervals. This closes the current scoped runtime check, while the
older full-window retention limitation remains accurately recorded.

Quota was reconfirmed as the maximum image count, not missing repository access.
Five old tagged images were removed in bounded steps after complete reference
reviews of70,72 and74 retained deployments. Every receipt confirms deleted:true;
no uncertain image, retained deployment or protected dependency was removed.
Final inventory **49/50**, no next page. Full proofs and receipts are private in
`.git/basoul-local/release-recovery-20261025/`. The last two deletions were
image_8Mm1tWCxMxcIQoRpze9toSexlIU7 (digest3efa34834912..., tag `ac9d15953f07`)
and image_1RDKODPyOEJvAN0o29D9isHodN9O (digestcdeeed734ea9...,
tag `a0ceceee2422`). Automatic CAD skipping is not operationally proven: even the
Web/test/docs-only fix rebuilt the container. Recheck capacity before later
deployments; do not treat the ignore classifier tests as hosted skip evidence.

Only this PR branch's Preview Supabase configuration was changed to verified
staging **ogqdfucxwjutkpoahezn**. Disposable organization A:
36fe90a8-a0bd-49c3-a938-6e7159f7b09b; project A:
c750dca8-2687-4bda-b493-8d0930d49dd2. Organization B:
598c91c2-f874-44df-8060-713e99810421; project B:
0fd41fa4-8e10-48c4-b715-254d2836f7c5. Accounts are newly provisioned synthetic
owner/viewer identities. No customer records or external email recipients were
used; credentials/sessions were never printed or committed. Fixture provisioning
used admin credentials; all application/authorization tests used normal Auth/RLS.

Production domain still points to **dpl_BnYMfmsikTof1JU4H8V9PvUA7dCg**.
Protected rollback **dpl_AKVpBDkXtdE83XRcmgrwr69euGSj** remains READY. No promotion,
production migration, production data mutation, signing change or EAS build ran.
Actual production rollback/reprovisioning was NOT TESTED. Its historical CAD
digest was already absent before this cleanup, so READY alone is not recovery
proof. Main Git deployment remains disabled by existing configuration.

Remaining production conditions: verify a recoverable backup (current physical
backup list is empty and PITR disabled; an external backup may exist), approve
the exact two P0 migrations on **okghyypmkymxvtsuvdvb**, verify application/readback
after approved execution, verify recovery readiness, then obtain final promotion
approval. Never bulk-apply unrelated pending migrations or restore vulnerable
policies as a routine rollback.

Android release remains BLOCKED: strict audit reports five HIGH entries from
node-forge and Expo CLI's Zod3. No compatible upstream fix was found; no exception
was added/extended. Existing exceptions expire2026-10-30T00:00:00Z. The historical
APK status is for commit78f9e1c..., not this release candidate. New APK/device
validation is blocked by security. Web and Android release decisions stay separate.

Local logs, backups, AGENTS.md, CLAUDE.md and error.log were preserved. The existing
untracked status of this operations report is preserved; published review
evidence is in PR #177 and docs/operations/RELEASE_RECOVERY_2026_10_25.md.
