# Infrastructure and governance audit

Status: PARTIAL. All infrastructure operations were read-only. Team: YOSSEUF-OS (team_VBfclN55jUH4c2bOGLjHPQE2). No deployments, builds, store submissions, domain changes, reactivation, migrations, resource deletions, secret reads or credential rotation occurred.

## Canonical GitHub evidence

| Repository | Main commit | Protected flag | Branches | Tags | Releases | Exact-head CI |
| --- | --- | --- | ---: | ---: | ---: | --- |
| Yosseuf3/BASOUL-OS | 9aaa8cc6e22be2dc6abc512dfb918099d457c615 | true | 72 | 15 | 14 | Quality Gate: success [run](https://github.com/Yosseuf3/BASOUL-OS/actions/runs/40765014270) |
| Yosseuf3/BASOUL-Accounting | 28820e1703613783f918b64dc4ce9015637ab7e8 | false | 30 | 2 | 2 | Accounting Mobile Quality: success [run](https://github.com/Yosseuf3/BASOUL-Accounting/actions/runs/36720279906); Accounting Quality: success [run](https://github.com/Yosseuf3/BASOUL-Accounting/actions/runs/36720279718) |
| Yosseuf3/BASOUL-AI | 0566689695f1290803a618618ecb8f215479b90b | false | 22 | 14 | 14 | CI: success [run](https://github.com/Yosseuf3/BASOUL-AI/actions/runs/32673094816) |
| Yosseuf3/BASOUL-Design-System | c9dc700e62d8de87ce10b9afc9fb0e6b5b3022d1 | false | 3 | 1 | 1 | Design System Quality: success [run](https://github.com/Yosseuf3/BASOUL-Design-System/actions/runs/33429472751) |
| Yosseuf3/yosseuf-hq | d3050901985784a87d181bb638d210dc566d7db7 | false | 13 | 3 | 3 | HQ Quality Gate: success [run](https://github.com/Yosseuf3/yosseuf-hq/actions/runs/33320013299) |
| Yosseuf3/YOSSEUF-R2-Research-Lab | 57add42ee2f98247b40e4e36441533825d6b01a5 | false | 4 | 1 | 1 | R2 validation: success [run](https://github.com/Yosseuf3/YOSSEUF-R2-Research-Lab/actions/runs/31347663284) |

Branch lists were requested at 100/page and returned below that bound where readable; canonical trees have truncated=false. Tags were captured through Git refs after direct /tags endpoint was rejected by connector allowlist. Annotated tag targets are preserved as Git object refs; not every release binary was downloaded or verified. Latest exact-head runs and first-page job/step summaries are saved in canonical-ci.json and ci-jobs-*.json. Historical run listing is a bounded sample; no CI was rerun.

OS ruleset 19746250 is active on main: deletion/non-fast-forward blocked, PR required, zero approving reviews required, strict Web quality and Mobile quality checks required, bypass actors empty. Mobile security is continue-on-error in shared quality workflow and is enforced separately by Android release security workflow. Therefore shared green CI alone is not an Android security release PASS. Other five repositories show protected=false in the branch API; ruleset reads return 403 feature/plan restrictions where recorded. Do not infer their inaccessible administrative configuration beyond the captured metadata. Actions generally use read-only contents permissions; release/experimental lockfile workflows elevate contents:write explicitly. Third-party actions use version tags rather than immutable commit hashes; this is a hardening opportunity, not evidence of compromise. No pull_request_target/untrusted shell execution exploit was demonstrated.

## Vercel production provenance

| Repository | Project | Deployment | Deployment commit | State | Compare |
| --- | --- | --- | --- | --- | --- |
| BASOUL-OS | yosseuf-os | dpl_6j5SThVvoM3Wruowvot5Czcuyy7z | 95cf6237e2cd463346294cb14293d8c4db5acca7 | READY | differs from main |
| BASOUL-Accounting | basoul-accounting | dpl_ppkcPga7utsUKhXdqYBeveqDFjip | 28820e1703613783f918b64dc4ce9015637ab7e8 | READY | matches main |
| BASOUL-AI | basoul-ai | dpl_mMNYK2NMzvSPZxLkDBQHR35PnHj6 | 0566689695f1290803a618618ecb8f215479b90b | READY | matches main |
| yosseuf-hq | yosseuf-hq | dpl_9CoFkwdoie2eD7ZqQzJwNA3eYdjV | d3050901985784a87d181bb638d210dc566d7db7 | READY | matches main |

Alias reads confirm os.basoul.net, accounting.basoul.net and ai.basoul.net target the deployment IDs above. HQ deployment aliases include yosseuf-hq.vercel.app; hq.basoul.net lookup returned 404 and is not a configured domain in the captured project list. No conclusion about global DNS is inferred from that exploratory lookup.

| Project | Domain assignment | Verified by Vercel | Redirect |
| --- | --- | --- | --- |
| yosseuf-os | os.basoul.net | true | none |
| yosseuf-os | yosseuf-os.vercel.app | true | none |
| basoul-accounting | accounting.basoul.net | true | none |
| basoul-accounting | basoul-accounting.vercel.app | true | none |
| basoul-ai | ai.basoul.net | true | none |
| basoul-ai | yosseuf-r1.vercel.app | true | none |
| yosseuf-hq | yosseuf-hq.vercel.app | true | none |
| yosseuf-os-v1 | yosseuf-os-v1.vercel.app | true | none |
| yosseuf-ai-core | yosseuf-ai-core.vercel.app | true | none |

The team rollbackCandidate=true query returned no candidates. Older READY deployments are preserved in evidence/vercel-deployments.json; readiness does not establish schema compatibility, rollback safety or current domain assignment. Do not automatically roll back to any of them. Source comparison of OS deployment 95cf6237e2cd463346294cb14293d8c4db5acca7 and main is separate from deployment health; later main changes include Android release preparation.

OS production build events were inspected read-only and retained in vercel-os-build-events.json. They corroborate commit 95cf623, successful compilation, TypeScript/static generation and Pascal import.meta warnings. Build-event history is bounded to returned records. Other production build/runtime logs were not exhaustively inspected. Customer-bearing runtime request/body logs were deliberately not fetched, so runtime incident absence is NOT TESTED. API environment values and secrets were not retrieved.

## Supabase access and hibernation

Authorized account lists production backend okghyypmkymxvtsuvdvb as ACTIVE_HEALTHY, staging ogqdfucxwjutkpoahezn as INACTIVE, and legacy R1 esazowqywfcrggxwqkxr as INACTIVE. Production metadata reads (catalogs and migration history) timed out. Security advisor then returned: Project 43574768 is currently hibernated and will wake on next supported request. Queries stopped after this signal. The conflicting production status is an access blocker, not a verified health result. No project was reactivated. See DATABASE_RLS_AUDIT.md. Accounting-specific production database mapping was not proven from project list alone.

## Mobile artifacts and store evidence

### BASOUL-OS / all

- cb8741e6-f369-4436-a684-9c0406b43675: ANDROID FINISHED; profile production; distribution STORE; version 4.0.0 build 34; commit 9aaa8cc6e22be2dc6abc512dfb918099d457c615; artifact-present=true.
- 112c0962-ed1e-4734-b81b-8577db7202ca: ANDROID FINISHED; profile preview; distribution INTERNAL; version 4.0.0 build 33; commit e22a74d0c121a9a98a5d2bcfcf2ff912ecb25aa3; artifact-present=true.
- ff4b3398-404f-4151-9484-3be0c8ddbb6d: ANDROID FINISHED; profile preview; distribution INTERNAL; version 4.0.0 build 32; commit 18219ccf4fa67d1b6be830b9ffdec99d835431f2; artifact-present=true.
- 9d43a4d3-f21f-4924-be1e-2953ad793912: ANDROID ERRORED; profile preview; distribution INTERNAL; version 4.0.0 build 32; commit 92419f05a4462a0af3b71b6ffd7baa7126110326; artifact-present=false.
- c9f4989a-20ff-45a2-ac19-8703b16b865c: ANDROID ERRORED; profile preview; distribution INTERNAL; version 4.0.0 build 32; commit 92419f05a4462a0af3b71b6ffd7baa7126110326; artifact-present=false.
- a860c944-be79-42d2-b5ba-a31609d00e4c: ANDROID FINISHED; profile preview; distribution INTERNAL; version 4.0.0 build 32; commit f0b0c25150b515665ec5a9efb5e41ae29d015bad; artifact-present=true.
- 133b645f-a25e-4e5b-a0ff-cdd4528a7eaf: ANDROID FINISHED; profile preview; distribution INTERNAL; version 4.0.0 build 32; commit 481972c5b35938e342de3ef1f7a1127d7b947ed8; artifact-present=true.
- 42f15c49-53ae-49f9-ba37-038d88332b41: ANDROID FINISHED; profile preview; distribution INTERNAL; version 4.0.0 build 32; commit 01cdf00ea594d74f5fae0537be9de37da1a93f6d; artifact-present=true.
- 4fe04b3f-3ba9-42d1-93e3-c2e8121bb683: ANDROID FINISHED; profile preview; distribution INTERNAL; version 4.0.0 build 32; commit 7d6b9502b00e39eb68c27f5b4bc2f51092b09f72; artifact-present=true.
- 8d734347-e024-4155-be77-8e5884f4fa0a: ANDROID FINISHED; profile preview; distribution INTERNAL; version 4.0.0 build 32; commit c87a1f63c3ab88dfb6572d0790fa1a333746a6c8; artifact-present=true.

### BASOUL-OS / ios

- 7f4fdbfc-e7d4-4d8e-a8c4-c667a335ba9b: IOS ERRORED; profile production; distribution STORE; version unreported build unreported; commit 289093b851957ae06d29e9d075f896de8e8b03ff; artifact-present=false.
- ebfb7811-7634-45c4-8811-3ae855226064: IOS FINISHED; profile development-simulator; distribution STORE; version 4.0.0-rc.1 build 32; commit cfbe0e5763c2619bb0070eb307978e2fd624a92a; artifact-present=true.
- 69e1e149-a293-453c-956b-1d012c6e2010: IOS FINISHED; profile development-simulator; distribution STORE; version 4.0.0-rc.1 build 32; commit 8b807d7942f7f0a9d432f483a69eda4d5886d70a; artifact-present=true.
- e92261ee-e822-4d66-9a78-ad50f3e69c39: IOS ERRORED; profile development; distribution INTERNAL; version unreported build unreported; commit 85c8a69bd86eeb08f13a6530da9e531769dc6e2f; artifact-present=false.

### BASOUL-Accounting / all

- 2a781356-a8be-4ab3-a246-ab2064b7da2b: ANDROID FINISHED; profile production-internal; distribution INTERNAL; version 0.2.0 build 2; commit 28820e1703613783f918b64dc4ce9015637ab7e8; artifact-present=true.
- 1b9caecc-7e61-410c-9b30-753c235913f6: ANDROID FINISHED; profile production; distribution STORE; version 0.2.0 build 2; commit 28820e1703613783f918b64dc4ce9015637ab7e8; artifact-present=true.
- 25e1b0c0-6793-4ac5-9859-32aa7dc7860c: ANDROID FINISHED; profile production-internal; distribution INTERNAL; version 0.2.0 build 2; commit 990ef6097e0aefd795112ca2fba19582362e4be7; artifact-present=true.
- bf934a24-f8d6-42af-9110-edc6cca26ae9: ANDROID FINISHED; profile production-internal; distribution INTERNAL; version 0.2.0 build 2; commit da5f71beefa8167cd5a7ac1ff7add5c1431e2f61; artifact-present=true.
- 41fd1438-0993-43a8-9f0c-e5aafc96d21b: ANDROID FINISHED; profile production-internal; distribution INTERNAL; version 0.2.0 build 2; commit ee7c85a3ad24986649f501876ae93bf58fdec3b5; artifact-present=true.
- 1c1964af-da69-400a-abf3-579e44d031da: ANDROID FINISHED; profile production-internal; distribution INTERNAL; version 0.2.0 build 2; commit c3d7c1990631beaf89c20197d90800b1ec4ba97d; artifact-present=true.
- ab2e6210-bc40-4034-82c2-0266c6524bed: ANDROID FINISHED; profile production-internal; distribution INTERNAL; version 0.1.0 build 1; commit 27e183be9e8161f165435f5d9cfb95d4eb15103d; artifact-present=true.
- a9cddeb1-0a4b-4b3f-8bab-d7a261ae79b1: ANDROID ERRORED; profile production-internal; distribution INTERNAL; version 0.1.0 build 1; commit 683b57150a149eafbbffeafa755196685be83abf; artifact-present=false.
- 5f7e2079-fea7-4839-aa02-01c1a2c098cc: ANDROID FINISHED; profile production; distribution STORE; version 0.1.0 build 1; commit eef0045a17cc9f4dedd06abfb7d3e91154ebb217; artifact-present=true.
- e2857e0f-38f4-489f-b50a-58364884f328: ANDROID FINISHED; profile production-internal; distribution INTERNAL; version 0.1.0 build 1; commit c861311ec324f554db5d8b56262f79129b3bdb3f; artifact-present=true.

Build lists are bounded to ten records per query. OS iOS was queried separately so Android history would not hide it. Accounting all-platform sample contains Android entries; no Accounting iOS conclusion is supported without a platform-specific query. EAS FINISHED plus artifact URL presence is metadata verification only: binary download hashes, signing identities, AAB/IPA contents, device acceptance, Play Console tracks/review and App Store Connect submissions were NOT TESTED. Public Play pages for com.yosseufradwan.os and net.basoul.accounting could not be fetched via the web tool; this does not prove unpublished status. Existing iOS simulator-profile records have distribution=STORE in returned metadata; do not reclassify them as a production store release. No EAS build or submission command was run.

## Archived repositories

| Repository | Archived | Exact main commit | Dependency manifest review |
| --- | --- | --- | --- |
| YOSSEUF-Platform | true | 489ac64efc75eb0f6fb34b7b48da78d1135c1cb3 | read |
| YOSSEUF-Program-Management | true | 894d79391dc9f2b9fbcb02cf27734bae9e09ae5c | package.json endpoint returned 404; dependency absence not established |
| YOSSEUF-OS-V1 | true | f4c998deb844c6a3d2e682362e7c8fffd72aeeef | read |
| yosseuf-ai-core | true | 979d913b6e4524f94d378f453b4b51c97d0ce8f3 | read |

Archived package manifests for Platform, OS V1 and AI Core were read; dependency versions are retained in evidence/archived-summary.json. PMO package.json returned 404, which is not proof of no manifests elsewhere. Full archived code, lockfile vulnerability scans and all historical branch consumers were NOT TESTED. HQ declares four archives non-authoritative and preserves lineage. Legacy yos seuf-os-v1 and yosseuf-ai-core Vercel projects/domains remain assigned (see exact names in table); retained deployment existence is not authorization to delete or disable them. Legacy Platform project is absent from the seven-project list; absence in that list is not a destructive action or exhaustive resource inventory.

## Remaining blockers

Production catalog/ledger drift; complete Accounting schema; authenticated stores; full artifact binary/signing validation; complete runtime logs without customer content; exhaustive release and historical-branch review. Repositories remained accessible even where shell network failed transiently; connector evidence was used instead. No blocked check was converted into PASS.

<!-- FINAL-AUDIT-OBSERVATIONS -->
## Final evidence reconciliation

Archived PMO recursive tree at 894d79391dc9f2b9fbcb02cf27734bae9e09ae5c was captured without truncation: 27 files, no recognized dependency manifest, and a validation workflow. This resolves the root package.json 404 into a scoped tree observation, not a claim about all historical branches. Source remains non-authoritative history.

Accounting EAS read was recovered after locked local mobile dependencies were installed. Existing canonical Android STORE and INTERNAL builds are FINISHED (see eas-all.json); no new build was triggered. OS/Accounting mobile TypeScript checks passed. Store review/rollout and binary signing/hash verification remain NOT TESTED.

OS selected production API/auth files equal canonical source despite the whole-commit mismatch (os-production-code-comparison.json). Static source equality and READY deployment state do not certify live database policy application. No candidate was returned by the rollback filter, so no rollback was attempted.
