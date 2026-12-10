# Regression test evidence

STATUS: PARTIAL. Current authoritative accounting schema is BLOCKED. All database execution in this phase used a fresh network-isolated historical fixture with synthetic data. No current production schema clone was obtained; no financial SQL correction, new migration or production database request was made.

| Check | Result | Evidence |
| --- | --- | --- |
| Phase 2 input integrity | 372 file hashes and ZIP sidecar hash verified; five commits verified as ancestors | phase2-input-validation.json; baseline.json |
| Current main | 28820e1703613783f918b64dc4ce9015637ab7e8 via GitHub connector | baseline.json |
| Fresh historical database suite | 41 checks: 39 pass, 2 fail; nonzero exit retained | historical-concurrency/results.json; transcripts.json; source-manifest.json |
| Existing root suite | 25 tests pass / 0 fail | root-unit.log |
| Clean install/typecheck/build | PASS under Node22.23.5/npm10.9.9, synthetic public configuration | quality-results.json; root-*.log |
| Lock reproducibility | Clean install leaves lock hash unchanged | lock-reproducibility.json |
| Root full and production audits | Both exit 0 / zero advisories | root-audit.log; root-production-audit.log |
| Current-schema financial/concurrency tests | NOT TESTED: no verified current schema clone | accounting-project-access.json |
| Source preservation | 34 migrations and all non-delta tracked files unchanged; three existing worktrees retained | final-integrity.json; preserved-after.json |

Financial historical regressions cover journal balance in base/transaction currency, rejection/atomic rollback of unbalanced posting, sales/purchase posting, synthetic VAT rounding, receipts and supplier payments, credit notes, purchase stock reversal, overpayment, duplicate posting/reversal, closed-period rejection, posted-document/journal immutability, audit attribution and tenant boundaries. No new financial behavior is implemented.

Reproduce from ca9c7f8f86a73347224c3e6009d28834e464b439: npm ci --ignore-scripts, npm test, npm run typecheck, npm run build with synthetic public configuration, and npm run test:accounting-db:historical. Historical command requires --historical, creates a fresh labelled network-none container using postgres@sha256:b8faeff7712663c2773a190181e1246e37e364b887611c04658c28b44e2408fe (PostgreSQL 17.11), restores hash-verified historical schema and captured routine ACLs, applies only source migrations locally, and stops its container. Management reports Accounting engine package 17.6.1.166; the diagnostic environment is not claimed to be an exact current production clone.

The two failing assertions are reversal-before-direct-allocation and posting-before-period-close-obeys-commit-contract. Close-first success is qualified by measured posting-before-close commit order, not by assuming request-start order. No failed assertion was suppressed. Build-generated next-env.d.ts was restored to its exact initial checkout bytes; no generated application source delta remains.
