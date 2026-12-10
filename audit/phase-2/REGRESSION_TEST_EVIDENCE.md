# Regression test evidence

Status: PARTIAL. Isolated local source execution only. The PostgreSQL financial model uses the exact historical 2026-08-24 metadata capture, its captured routine ACLs, 12 subsequent canonical migrations and two P2 authorization guards. It is not an attestation of current production definitions, data or permissions.

| Check | Result | Evidence |
| --- | --- | --- |
| Two clean root installs | PASS; lock SHA-256 unchanged 90b80deb9888636ec8e2dd49740cc8bc6dbcf2588832fc501370e9bd3a4e2c28 | root-clean-install.log; root-second-clean-install.log; lock-reproducibility.json |
| Existing root tests | 25 passed / 0 failed | root-final-unit.log |
| Typecheck | PASS | root-final-typecheck.log |
| Local production build | PASS, Next 16.4.6 / Node 22.23.5 | root-build.log; quality-results.json |
| Root full/prod dependency audit | Both zero advisories, exit 0 | root-audit.log; root-production-audit.log |
| Canonical-only empty replay | BLOCKED: missing organizations table | canonical-20260816223419_zatca_phase1_foundation.sql.log |
| Historical financial/security suite | 37 pass / 2 fail; intentional nonzero exit | db-authoritative-acl-rehearsal/results.json; transcripts.json |
| Original migrations/assets | 32 migrations and 7 protected files unchanged | migration-identity-integrity.json |
| Original worktrees | Three preserved worktrees, tracked bytes/heads unchanged | preserved-worktrees-after.json |
| Patch check | PASS reverse apply --check | final-integrity-checks.json |
| Captured routine ACL witness | anon=false, authenticated=false, service_role=true for next-document-number | captured-acl-runtime-witness.json |

Reproduce from final commit e88a4e05f3137d6babdc8ea8998a8179b4bd8e48: Node 22.23.5/npm 10.9.9; npm ci --ignore-scripts; npm run typecheck; npm test; npm run build with synthetic public configuration; npm audit --json and --omit=dev; npm run test:accounting-db:historical. The database command creates its own labelled network-none PostgreSQL 17.11 container pinned by digest, publishes no ports, uses synthetic identities, records results and stops the container. No cloud service/build is invoked. Fixture SQL hashes are checked and .gitattributes preserves their bytes across Windows checkouts.

Before/after: db-acceptance reproduces inactive membership and cross-tenant allocation failures; db-final-after-fix shows membership fixed; db-authoritative-acl-rehearsal is final authority after both guards and captured ACL restoration. Other db-run-* directories retain fixture-development failures (invalid test membership status, startup readiness race, missing currency, initially incorrect inventory expense fixture). db-after-fix was an intermediate run before a correctly located script populated the guard; its source-manifest records that input. These are not final product failure claims. The final stock reversal test passes.

An initial offline lock generation failed cache availability; online resolution was followed by two successful reproducible clean installs. Exact selected versions are in root-version-selection.json and the committed lock. Next 16.4.6/React 19.3.1 are P1-tested patches; other direct versions reflect existing Accounting installed versions, with Node22 type definitions.

Correction to Phase 1 wording: Accounting root does have a build script. It lacked a root lock, so a clean root build was not established there; P2 builds it successfully. This correction does not alter the preserved Phase 1 artifacts. Lint has no declared root script. Native mobile/store builds, hosted runtime checks and production schema tests are NOT TESTED in P2; mobile/identity source is unchanged. No paid build.
