# Regression evidence

Phase 1 source remediation only. Status: PARTIAL. No push, PR, deployment, production SQL, database wake, credential rotation, store submission, paid build or purchase. Findings are tied to exact baseline lines; resulting commit/file hashes and full patches provide final-source locations.

Final successful suites:

| Suite | Result | Evidence |
| --- | --- | --- |
| OS | 286 tests; typecheck/build PASS; lint exit 0 with 24 existing warnings | OS-final-results.json; BASOUL-OS-final-test.log; BASOUL-OS-root-followup-lint.log |
| Accounting root | 25 node tests PASS; no root lock/typecheck/lint/build scripts | Accounting-root-unit-tests.log |
| AI | 103 tests; clean install/typecheck/lint/build PASS | initial-quality-results.json; BASOUL-AI-root-*.log |
| Design system | 7 tests; clean install/typecheck/build/check PASS | initial-quality-results.json; contract-validation.json |
| HQ | 7 tests; clean install/typecheck/lint/build/validate PASS | initial-quality-results.json; contract-validation.json |
| R2 | 5 tests; final clean install/typecheck/lint/build PASS | followup-quality-results.json; YOSSEUF-R2-Research-Lab-root-followup-*.log |
| Mobile security | 12 OS + 12 Accounting synthetic crypto/signing tests PASS | BASOUL-OS-mobile-followup-security-patches.log; Accounting-mobile-crypto-regression.log |
| Python | 10 tests; hashed clean install/pip check PASS; audit zero | python-final-results.json; python-final-regression.log; python-after-audit.json |
| RLS | Real PostgreSQL synthetic-role regression PASS | database-regression.log |
| Mobile export | 4 local Android/iOS Metro/Hermes exports PASS | BASOUL-OS-metro-results.json; BASOUL-Accounting-metro-results.json |
| Preservation | 102 protected files hash-identical; six reverse patch checks PASS | identity-and-asset-integrity.json; patch-verification.json |

467 unit/security tests across the listed test suites pass; PostgreSQL role scenarios and Metro exports are additional checks. OS route tests use mocked auth/upstream; Python synthetic DXF uses the actual bounded worker. No live production/customer tests. Cross-repository validators: eight successful checks in contract-validation.json. Existing Python conversion fixtures and CAD assertions included in OS test suite.

Failed/non-green gates retained: baseline CAD 5/9 failure; initial Accounting auto-selected reanimated peer conflict corrected to Expo bundled versions; initial Python Alpine resolution and Debian network timeout superseded by successful final run. Final mobile and R2 full dependency audits remain nonzero as documented. Accounting root npm ci cannot run without lock (BLOCKED); generic mobile lint/test/build scripts absent (NOT TESTED), with explicit crypto regressions, typechecks and exports run instead. Native signed AAB/IPA builds, signing attestation/store review status and production end-to-end checks NOT TESTED in P1.

Lock reproducibility evidence includes successful ci for every modified locked scope plus final committed hashes. Test coverage percentages and complexity thresholds were not remeasured in P1; no new claim. No EAS or paid native build. Reproduction scripts and raw per-step logs are included; one-time setup/commit scripts should be reviewed before reuse because branch creation intentionally refuses overwrite.
