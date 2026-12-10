# Test evidence

Status: PARTIAL. Node v24.18.0; npm 12.0.2; Windows host. Lifecycle scripts were disabled on clean installs. No production credentials were copied into snapshots; checks scrubbed common provider/database environment variables. Local OS build uses documented synthetic public URL/key placeholders. Accounting requires Node >=22.13 <23; host Node 24 does not meet that root engine requirement, and no locked root install was possible.

## Reproduction commands

From this directory's repository root:

```powershell
node audit/2026-11-18/scan-source.mjs
node audit/2026-11-18/reproduce.mjs
node audit/2026-11-18/scene-postgres.mjs
node audit/2026-11-18/run-checks.mjs BASOUL-OS unit typecheck lint
node audit/2026-11-18/run-checks.mjs BASOUL-OS build-synthetic
node audit/2026-11-18/run-checks.mjs BASOUL-AI unit typecheck lint build
node audit/2026-11-18/run-checks.mjs BASOUL-Design-System build check typecheck unit
node audit/2026-11-18/run-checks.mjs yosseuf-hq unit typecheck lint validate build-synthetic
node audit/2026-11-18/run-checks.mjs YOSSEUF-R2-Research-Lab unit typecheck lint validate build
```

From source/BASOUL-OS: node scripts/test-project-files-rls.mjs. Docker PostgreSQL digest is pinned in that script; --network none and synthetic auth/users/projects fixtures are used; disposable containers stop in finally. Docker Desktop was started locally to enable these checks. No Supabase project was started.

## Command results

| Repository | Step | Exit | Start UTC | End UTC | Evidence |
| --- | --- | ---: | --- | --- | --- |
| BASOUL-OS | audit | 1 | 2026-11-18T21:19:17.168Z | 2026-11-18T21:21:50.613Z | evidence/BASOUL-OS/audit.log |
| BASOUL-OS | build | 1 | 2026-11-18T21:21:15.754Z | 2026-11-18T21:23:18.719Z | evidence/BASOUL-OS/build.log |
| BASOUL-OS | build-synthetic | 0 | 2026-11-18T21:28:36.719Z | 2026-11-18T21:29:24.505Z | evidence/BASOUL-OS/build-synthetic.log |
| BASOUL-OS | check:release | 0 | 2026-11-18T21:29:24.506Z | 2026-11-18T21:29:25.355Z | evidence/BASOUL-OS/check-release.log |
| BASOUL-OS | lint | 0 | 2026-11-18T21:18:10.137Z | 2026-11-18T21:18:46.252Z | evidence/BASOUL-OS/lint.log |
| BASOUL-OS | mobile-audit | 1 | 2026-11-18T21:31:52.332Z | 2026-11-18T21:32:26.417Z | evidence/BASOUL-OS/mobile-audit.log |
| BASOUL-OS | mobile-install | 0 | 2026-11-18T21:33:15.200Z | 2026-11-18T21:34:09.038Z | evidence/BASOUL-OS/mobile-install.log |
| BASOUL-OS | mobile-typecheck | 0 | 2026-11-18T21:34:09.039Z | 2026-11-18T21:34:14.714Z | evidence/BASOUL-OS/mobile-typecheck.log |
| BASOUL-OS | typecheck | 0 | 2026-11-18T21:17:45.732Z | 2026-11-18T21:18:10.136Z | evidence/BASOUL-OS/typecheck.log |
| BASOUL-OS | unit | 0 | 2026-11-18T21:17:28.025Z | 2026-11-18T21:17:45.731Z | evidence/BASOUL-OS/unit.log |
| BASOUL-OS | validate:a11y | 0 | 2026-11-18T21:29:28.400Z | 2026-11-18T21:29:29.290Z | evidence/BASOUL-OS/validate-a11y.log |
| BASOUL-OS | validate:foundation | 0 | 2026-11-18T21:29:27.403Z | 2026-11-18T21:29:28.399Z | evidence/BASOUL-OS/validate-foundation.log |
| BASOUL-OS | validate:yvl-product | 0 | 2026-11-18T21:29:26.400Z | 2026-11-18T21:29:27.401Z | evidence/BASOUL-OS/validate-yvl-product.log |
| BASOUL-OS | validate:yvl | 0 | 2026-11-18T21:29:25.356Z | 2026-11-18T21:29:26.399Z | evidence/BASOUL-OS/validate-yvl.log |
| BASOUL-Accounting | audit | 1 | 2026-11-18T21:19:14.762Z | 2026-11-18T21:19:18.072Z | evidence/BASOUL-Accounting/audit.log |
| BASOUL-Accounting | install | 1 | 2026-11-18T21:16:56.482Z | 2026-11-18T21:17:00.673Z | evidence/BASOUL-Accounting/install.log |
| BASOUL-Accounting | mobile-audit | 1 | 2026-11-18T21:28:21.275Z | 2026-11-18T21:28:37.907Z | evidence/BASOUL-Accounting/mobile-audit.log |
| BASOUL-Accounting | mobile-install | 0 | 2026-11-18T21:33:37.884Z | 2026-11-18T21:34:13.565Z | evidence/BASOUL-Accounting/mobile-install.log |
| BASOUL-Accounting | mobile-typecheck | 0 | 2026-11-18T21:34:13.566Z | 2026-11-18T21:34:18.226Z | evidence/BASOUL-Accounting/mobile-typecheck.log |
| BASOUL-Accounting | unit | 0 | 2026-11-18T21:21:44.402Z | 2026-11-18T21:21:45.555Z | evidence/BASOUL-Accounting/unit.log |
| BASOUL-AI | audit | 1 | 2026-11-18T21:19:12.435Z | 2026-11-18T21:22:08.293Z | evidence/BASOUL-AI/audit.log |
| BASOUL-AI | build | 0 | 2026-11-18T21:22:38.519Z | 2026-11-18T21:23:10.528Z | evidence/BASOUL-AI/build.log |
| BASOUL-AI | install | 0 | 2026-11-18T21:17:00.019Z | 2026-11-18T21:21:30.515Z | evidence/BASOUL-AI/install.log |
| BASOUL-AI | lint | 0 | 2026-11-18T21:22:04.491Z | 2026-11-18T21:22:38.505Z | evidence/BASOUL-AI/lint.log |
| BASOUL-AI | typecheck | 0 | 2026-11-18T21:21:46.373Z | 2026-11-18T21:22:04.490Z | evidence/BASOUL-AI/typecheck.log |
| BASOUL-AI | unit | 0 | 2026-11-18T21:21:44.356Z | 2026-11-18T21:21:46.372Z | evidence/BASOUL-AI/unit.log |
| BASOUL-Design-System | audit | 1 | 2026-11-18T21:19:08.211Z | 2026-11-18T21:19:21.728Z | evidence/BASOUL-Design-System/audit.log |
| BASOUL-Design-System | build | 0 | 2026-11-18T21:21:44.408Z | 2026-11-18T21:21:47.459Z | evidence/BASOUL-Design-System/build.log |
| BASOUL-Design-System | check | 0 | 2026-11-18T21:21:47.461Z | 2026-11-18T21:21:49.523Z | evidence/BASOUL-Design-System/check.log |
| BASOUL-Design-System | install | 0 | 2026-11-18T21:17:05.868Z | 2026-11-18T21:17:51.667Z | evidence/BASOUL-Design-System/install.log |
| BASOUL-Design-System | typecheck | 0 | 2026-11-18T21:21:49.525Z | 2026-11-18T21:21:56.800Z | evidence/BASOUL-Design-System/typecheck.log |
| BASOUL-Design-System | unit | 0 | 2026-11-18T21:21:56.802Z | 2026-11-18T21:21:57.372Z | evidence/BASOUL-Design-System/unit.log |
| yosseuf-hq | audit | 1 | 2026-11-18T21:19:05.140Z | 2026-11-18T21:22:06.372Z | evidence/yosseuf-hq/audit.log |
| yosseuf-hq | build | 1 | 2026-11-18T21:22:38.660Z | 2026-11-18T21:22:50.552Z | evidence/yosseuf-hq/build.log |
| yosseuf-hq | build-synthetic | 0 | 2026-11-18T21:24:09.013Z | 2026-11-18T21:25:09.184Z | evidence/yosseuf-hq/build-synthetic.log |
| yosseuf-hq | install | 0 | 2026-11-18T21:16:53.751Z | 2026-11-18T21:21:34.497Z | evidence/yosseuf-hq/install.log |
| yosseuf-hq | lint | 0 | 2026-11-18T21:21:56.762Z | 2026-11-18T21:22:24.236Z | evidence/yosseuf-hq/lint.log |
| yosseuf-hq | typecheck | 0 | 2026-11-18T21:21:45.357Z | 2026-11-18T21:21:56.761Z | evidence/yosseuf-hq/typecheck.log |
| yosseuf-hq | unit | 0 | 2026-11-18T21:21:44.333Z | 2026-11-18T21:21:45.356Z | evidence/yosseuf-hq/unit.log |
| yosseuf-hq | validate | 0 | 2026-11-18T21:22:24.237Z | 2026-11-18T21:22:36.468Z | evidence/yosseuf-hq/validate.log |
| YOSSEUF-R2-Research-Lab | audit | 1 | 2026-11-18T21:19:09.900Z | 2026-11-18T21:22:26.265Z | evidence/YOSSEUF-R2-Research-Lab/audit.log |
| YOSSEUF-R2-Research-Lab | build | 0 | 2026-11-18T21:23:20.042Z | 2026-11-18T21:23:27.170Z | evidence/YOSSEUF-R2-Research-Lab/build.log |
| YOSSEUF-R2-Research-Lab | install | 0 | 2026-11-18T21:17:02.388Z | 2026-11-18T21:21:38.494Z | evidence/YOSSEUF-R2-Research-Lab/install.log |
| YOSSEUF-R2-Research-Lab | lint | 0 | 2026-11-18T21:22:43.649Z | 2026-11-18T21:23:18.987Z | evidence/YOSSEUF-R2-Research-Lab/lint.log |
| YOSSEUF-R2-Research-Lab | typecheck | 0 | 2026-11-18T21:22:28.499Z | 2026-11-18T21:22:43.648Z | evidence/YOSSEUF-R2-Research-Lab/typecheck.log |
| YOSSEUF-R2-Research-Lab | unit | 0 | 2026-11-18T21:22:28.097Z | 2026-11-18T21:22:28.498Z | evidence/YOSSEUF-R2-Research-Lab/unit.log |
| YOSSEUF-R2-Research-Lab | validate | 0 | 2026-11-18T21:23:18.987Z | 2026-11-18T21:23:20.041Z | evidence/YOSSEUF-R2-Research-Lab/validate.log |

OS clean install: npm ci --ignore-scripts --no-audit --no-fund, exit 0, 529 packages; initial offline attempt lacked cached zod. Original build failed on sandbox EPERM, retry compiled then required public Supabase configuration. Synthetic build compiled; first run surfaced a Next.js security advisory, retained in build-synthetic.log.previous-*; same-command retry completed. No security upgrade was executed. HQ default Turbopack build inferred the enclosing repository and failed on its proxy plus public font fetch; local webpack retry completed. These diagnostic variants are not byte-for-byte reproducible release builds.

## Unit results and coverage

| Repository | Tests | Passed | Failed | Loaded-file line / branch / function coverage |
| --- | ---: | ---: | ---: | --- |
| BASOUL-OS | 277 | 277 | 0 | 85.62 |    79.29 |   82.91 | |
| BASOUL-Accounting | 25 | 25 | 0 | 100.00 |   100.00 |  100.00 | |
| BASOUL-AI | 103 | 103 | 0 | 100.00 |   100.00 |  100.00 | |
| BASOUL-Design-System | 7 | 7 | 0 | 100.00 |   100.00 |  100.00 | |
| yosseuf-hq | 7 | 7 | 0 | 100.00 |   100.00 |  100.00 | |
| YOSSEUF-R2-Research-Lab | 5 | 5 | 0 | 100.00 |   100.00 |  100.00 | |

Node coverage includes only loaded files, including test files. Many suites transpile source into VM strings or assert SQL/source regexes; those application bodies are not included in the coverage denominator. Accounting/AI 100% loaded-file coverage must not be represented as 100% product coverage. Browser end-to-end, device acceptance, full accessibility/RTL visual checks and full financial posting concurrency suites were NOT TESTED.

## Runtime security evidence

- evidence/reproductions.json: eight route/config defects plus cross-repository header failure and four denied synthetic tenant-authority cases, all evaluated without production requests.
- evidence/BASOUL-OS/postgres-rls.log: original RLS and NULL-owner gaps reproduced; corrected migrations reapplied twice and all existing authorization assertions passed.
- evidence/scene-postgres.log: malformed graph persisted under real authenticated RLS; two concurrent edits both committed, final B replaced A.
- evidence/dependency-audit-summary.json: root/mobile advisory outcomes. Root Accounting audit blocked without lock; mobile audit independent.
- evidence/sast-result.json: pinned scanner version, actual outcome and limitations.

## Evidence integrity

CHECKSUMS.sha256 enumerates delivered reports and evidence. Canonical Git trees and branch commits are saved; full JSON evidence may include public profile/contact metadata, never customer table rows. No production secret stores, keys or environment values were requested.

<!-- FINAL-AUDIT-OBSERVATIONS -->
## Final scanner and preservation checks

- Unit suites: 424 tests passed across six repositories (277 OS, 25 Accounting, 103 AI, 7 Design System, 7 HQ, 5 R2). This does not include every requested financial/browser/device test.
- Gitleaks 8.24.3 completed: 1 candidate, triaged to a non-secret documented Auth user UUID; 0 verified secret findings. Scanner scanned 3.81 MB across canonical text copies; full Git history NOT TESTED. Report schema excludes secret/match values.
- Semgrep: BLOCKED, first import error followed by package-resolution failure. Python pip-audit: first invocation rejected --disable-pip without hashed requirements/no-deps; corrected retry could not install scanner packages. Python dependency advisory coverage remains BLOCKED. These are tool blockers, not application defects or SAST PASS.
- Final source findings: all mandatory fields populated, IDs unique, line ranges checked against the exact source snapshots.
- Source content matches all canonical Git blobs accounting for line endings. Original root git status retained its pre-existing untracked files and added only audit/. No tracked changes were introduced.
- Audit began on 2026-11-18 and finished after local Cairo midnight on 2026-11-19; folder name denotes the start date.

Docker image IDs/digests and requested scanner versions are in evidence/TOOLCHAIN.json. All scanner failures and diagnostic build variants remain in evidence; no failure is silently converted to PASS.
