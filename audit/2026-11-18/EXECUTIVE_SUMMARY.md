# BASOUL ecosystem audit

Final status: **PARTIAL**. All six requested canonical repositories were accessible. Coverage: **1310/1310 tracked files inventoried, 1273 text files automatically scanned, 37 binary assets hashed, 0 missing files**. Manual review was targeted, not every-line review of every source file. The local build/scanner environment differs from release CI, and production database state and authenticated store status could not be certified.

The most consequential confirmed defects are the dropped OS-to-AI organization header, AI legacy authority fallback/mixed configuration, shallow CAD/scene validation, gateway detail disclosure, and silent scene lost updates. Accounting cannot be rebuilt reproducibly from its web manifest (latest dependencies/no root lockfile), and essential production posting/period/credit-note function bodies are missing from version control. Dependency advisory matches include critical/high packages in several repositories; exploitability is separately unverified. See SECURITY_FINDINGS.csv for every ID, exact commit/location, evidence, remediation and acceptance test.

**Both requested security migrations pass actual local PostgreSQL authorization regression. Production application is BLOCKED:** database catalog and migration-history reads timed out, and the advisor endpoint reported hibernation despite an ACTIVE_HEALTHY project-list label. Queries stopped after that signal. Staging and legacy R1 list INACTIVE; neither was reactivated. No customer records or secret values were retrieved.

Local tests passed for all six suites. AI, Design System and R2 default builds completed; OS and HQ completed webpack/configuration diagnostic variants. Accounting web clean install/build remains blocked; mobile TypeScript checks completed where recorded. Existing canonical-head GitHub runs show success in all six repositories. Current advisory scans supersede any assumption that old successful CI means current security readiness. Full application coverage, full financial races/core invariants, authenticated stores, and production catalog drift remain incomplete.

Vercel production metadata, domain assignments, build-log evidence and rollback-candidate query were read. OS web reports 95cf6237e2cd463346294cb14293d8c4db5acca7 versus canonical 9aaa8cc6e22be2dc6abc512dfb918099d457c615. No candidate was returned by the rollback-candidate query; this is not proof that manual rollback is impossible or safe. EAS confirms existing Android build 34 from canonical OS commit; latest listed iOS production attempt errored. Four legacy repositories remain archived; retained legacy Vercel projects still exist and require governance review, not deletion.

Finding register counts (including advisory package/effect rows, not distinct exploits): {"CONFIRMED":111,"POTENTIAL":3,"BLOCKED":1,"FIXED":2,"NOT TESTED":1}. Status meanings: CONFIRMED = observed source/runtime/advisory condition; POTENTIAL = plausible impact with missing reachability/invariant evidence; HISTORICAL = prior-state evidence only; FIXED = verified corrected source/local behavior, not implicitly production; BLOCKED = required evidence unavailable; NOT TESTED = no adequate runtime/console test. No active issue is labelled HISTORICAL merely because a document is old.

All original assets, approved identity and pre-existing working-tree files were preserved. Only local audit artifacts, isolated source copies, dependencies and disposable test environments were created. No production records, resources, deployments, migrations, branches, PRs, keys, store submissions or paid builds were changed.

Start with [SOURCE_CODE_AUDIT.md](SOURCE_CODE_AUDIT.md), [DATABASE_RLS_AUDIT.md](DATABASE_RLS_AUDIT.md), [INFRASTRUCTURE_AUDIT.md](INFRASTRUCTURE_AUDIT.md), [TEST_EVIDENCE.md](TEST_EVIDENCE.md), and [RELEASE_READINESS_MATRIX.md](RELEASE_READINESS_MATRIX.md). Machine-readable inventory and findings are REPOSITORY_INVENTORY.json and SECURITY_FINDINGS.csv.

<!-- FINAL-AUDIT-OBSERVATIONS -->
## Final verification

424 unit tests passed across the six suites. Gitleaks completed its current-snapshot scan: one candidate was a documented non-secret UUID; no verified secret finding in that scope. Semgrep and Python advisory scanning remain BLOCKED by recorded tooling/dependency-resolution failures. Full financial core/concurrency suites, authenticated stores, full Git-history secrets and production catalog drift are not certified.

The source/manifest/workflow inventory includes 21 API route files, 30 dependency manifests and 22 workflows. The completed runtime reproductions, local PostgreSQL logs, exact-head CI evidence and full per-file ledger are packaged with all ten requested deliverables. Final source fields/ranges and unique finding IDs were validated. Status remains **PARTIAL**.

Next.js emitted a security-upgrade recommendation during a local OS build; it is retained in the diagnostic build log. No upgrade or remediation was performed. Critical/high dependency advisories in other repository lockfiles also require a separate reviewed remediation task. The Gitleaks report intentionally omits secret values.

Collection crossed into 2026-11-19 Cairo time; the audit directory retains its 2026-11-18 start date.
